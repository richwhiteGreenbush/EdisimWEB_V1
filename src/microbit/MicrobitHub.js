// THE ONE MICRO:BIT a page knows about, whether it is a real board on a USB cable or the
// on-screen one. Programs in all three apps read from it and write to it and never learn which.
//
// Both kinds feed it the same protocol lines (protocol.js), so the on-screen board is not a
// separate code path to keep in step: it is a second source of the same text. It holds the latest
// readings, turns button, gesture and tilt changes into EVENTS that hats listen for, and sends
// display and sound commands to whatever is attached.
//
// Pure apart from timers: no DOM and no USB here (UsbTransport.js and MicrobitPanel.js are those),
// so the check tool drives it in node.

import {
  parseLine, tiltFromAccel, frameCommand, scrollCommand, noteCommand, soundCommand, wantCommand,
  iconFrame, scrollSeconds, CLEAR, HELLO, LINK_VERSION, TILT_ON, TILT_OFF, barFrame,
} from './protocol.js';

const TILTS = ['left', 'right', 'forward', 'back'];

// The board's gesture names, as the blocks name them. `logoup`/`logodown` are the board standing
// on an edge, which is what Scratch's "moved" is closest to.
const GESTURE_NAMES = {
  shake: 'shaken', freefall: 'dropped', face_up: 'face up', face_down: 'face down',
  '3g': 'jumped', '6g': 'jumped', '8g': 'jumped', loud: 'loud',
  up: 'logo up', down: 'logo down', left: 'moved', right: 'moved',
};

export class MicrobitHub {
  // The timer defaults are wrapped: a bare setTimeout stored on this object and called as
  // this.setTimer(...) runs with `this` = the hub, which a browser refuses ("Illegal invocation").
  constructor({ now = () => performance.now(), setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id) } = {}) {
    this.now = now;
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.listeners = new Map();
    this.transport = null; // a real board: { write(line), status }
    this.virtualActive = false; // the on-screen board is showing
    this.usbStatus = 'none'; // none | connecting | connected | paused | disconnected
    this.linkVersion = 0; // the Edusim Link version a real board said hello with; 0 = not heard
    this.reset();
  }

  reset() {
    this.x = 0; this.y = 0; this.z = -1024;
    this.roll = 0; this.pitch = 0; this.strength = 1024;
    this.heading = 0;
    this.temperature = 21;
    this.light = 128;
    this.sound = 0;
    this.buttons = { A: false, B: false, AB: false, L: false, P0: false, P1: false, P2: false };
    this.tilted = { left: false, right: false, forward: false, back: false };
    this.display = new Array(25).fill(0);
    this.wants = { L: false, C: false, S: false };
    this.lastFrame = '';
    this.scroll = { text: '', until: 0 };
    this.pendingFrame = null;
    this.frameTimer = null;
  }

  // --- Listening ------------------------------------------------------------------------------

  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
    return () => this.listeners.get(type)?.delete(fn);
  }

  emit(type, data) {
    for (const fn of [...(this.listeners.get(type) ?? [])]) {
      try { fn(data); } catch (err) { console.error('micro:bit listener failed:', err); }
    }
  }

  // Is anything there to read from? A real board that has said hello, or the on-screen one.
  get available() {
    return this.ready || this.virtualActive;
  }

  // A real board running the Edusim Link, connected right now.
  get ready() {
    return this.usbStatus === 'connected' && this.linkVersion > 0;
  }

  get outOfDate() {
    return this.ready && this.linkVersion < LINK_VERSION;
  }

  // --- Input: lines from either source ---------------------------------------------------------

  // `fromVirtual` lines are ignored while a real board is attached, so a student cannot have the
  // on-screen tilt fight the real one 20 times a second.
  receiveLine(line, { fromVirtual = false } = {}) {
    if (fromVirtual && this.ready) return;
    const msg = parseLine(line);
    if (!msg) return;
    switch (msg.type) {
      case 'hello': {
        const first = !this.linkVersion;
        this.linkVersion = msg.version;
        // A board that restarted (unplugged, reflashed) has forgotten what it was asked for.
        for (const [k, on] of Object.entries(this.wants)) if (on) this.write(wantCommand(k, true));
        if (this.lastFrame) this.write(this.lastFrame);
        if (first) this.emit('status', this.statusInfo());
        return;
      }
      case 'button': {
        if (this.buttons[msg.name] === msg.down) return;
        this.buttons[msg.name] = msg.down;
        this.emit('input', { kind: 'button', name: msg.name, down: msg.down });
        if (msg.down) this.emit('event', { kind: 'button', value: msg.name });
        return;
      }
      case 'gesture': {
        const name = GESTURE_NAMES[msg.name];
        if (name) this.emit('event', { kind: 'gesture', value: name });
        return;
      }
      case 'accel': {
        this.x = msg.x; this.y = msg.y; this.z = msg.z;
        const t = tiltFromAccel(msg.x, msg.y, msg.z);
        this.roll = t.roll; this.pitch = t.pitch; this.strength = t.strength;
        this.updateTilts();
        this.emit('input', { kind: 'accel' });
        return;
      }
      case 'compass':
        this.heading = msg.heading;
        return;
      case 'env':
        this.temperature = msg.temp;
        if (msg.light >= 0) this.light = msg.light;
        if (msg.sound >= 0) this.sound = msg.sound;
        this.emit('input', { kind: 'env' });
        return;
      default:
    }
  }

  // Tilt events fire on the CROSSING, never on the value (the whenWorld rule), with a gap
  // between the two thresholds so a board held at the edge does not chatter.
  updateTilts() {
    const angle = { left: -this.roll, right: this.roll, forward: this.pitch, back: -this.pitch };
    for (const dir of TILTS) {
      const was = this.tilted[dir];
      const now = was ? angle[dir] > TILT_OFF : angle[dir] > TILT_ON;
      if (now === was) continue;
      this.tilted[dir] = now;
      if (now) this.emit('event', { kind: 'gesture', value: `tilted ${dir}` });
    }
  }

  // --- Reading ------------------------------------------------------------------------------

  // One reader for every sensor block in both apps. Names are the 3D block's option values; the
  // Stages runtime maps its own menus onto them. Light, compass and sound are switched on at the
  // board the first time anything reads them.
  read(sensor) {
    switch (sensor) {
      case 'roll': return round1(this.roll);
      case 'pitch': return round1(this.pitch);
      case 'strength': return Math.round(this.strength);
      case 'x': return this.x;
      case 'y': return this.y;
      case 'z': return this.z;
      case 'heading': this.want('C'); return this.heading;
      case 'temperature': return this.temperature;
      case 'light': this.want('L'); return this.light;
      case 'sound': this.want('S'); return this.sound;
      case 'A': case 'B': case 'AB': case 'L': case 'P0': case 'P1': case 'P2':
        return this.buttons[sensor] ? 1 : 0;
      case 'logo': return this.buttons.L ? 1 : 0;
      default: return 0;
    }
  }

  isPressed(name) {
    if (name === 'any') return this.buttons.A || this.buttons.B;
    if (name === 'logo') return this.buttons.L;
    return !!this.buttons[name];
  }

  isTilted(dir) {
    if (dir === 'any') return TILTS.some((d) => this.tilted[d]);
    return !!this.tilted[dir];
  }

  // Scratch's "tilt angle": how far toward that side, in degrees, negative the other way.
  tiltAngle(dir) {
    switch (dir) {
      case 'left': return round1(-this.roll);
      case 'right': return round1(this.roll);
      case 'forward': case 'front': return round1(this.pitch);
      case 'back': return round1(-this.pitch);
      default: return 0;
    }
  }

  want(what) {
    if (this.wants[what]) return;
    this.wants[what] = true;
    this.write(wantCommand(what, true));
    // The microphone and the compass are hardware a student can see working (the mic LED lights;
    // the compass asks for its calibration game), so the panel says why.
    this.emit('want', what);
  }

  // A new project or world: stop asking for the costly sensors and clear the display.
  releaseWants() {
    for (const k of Object.keys(this.wants)) {
      if (this.wants[k]) this.write(wantCommand(k, false));
      this.wants[k] = false;
    }
  }

  // --- Output -------------------------------------------------------------------------------

  write(line) {
    if (line && this.transport && this.usbStatus === 'connected') this.transport.write(line);
  }

  // Frames are coalesced to at most one every 40ms: a forever loop drawing a bar every frame
  // would otherwise send 60 lines a second to a board that redraws far slower than that.
  showFrame(dots) {
    this.display = Array.from({ length: 25 }, (_, i) => Math.max(0, Math.min(9, Number(dots[i]) || 0)));
    this.scroll = { text: '', until: 0 };
    this.emit('display', { frame: this.display.slice() });
    const line = frameCommand(this.display);
    if (line === this.lastFrame) return;
    this.lastFrame = line;
    this.pendingFrame = line;
    if (this.frameTimer) return;
    this.write(line);
    this.pendingFrame = null;
    this.frameTimer = this.setTimer(() => {
      this.frameTimer = null;
      if (this.pendingFrame) {
        const next = this.pendingFrame;
        this.pendingFrame = null;
        this.write(next);
      }
    }, 40);
  }

  showIcon(name) {
    const frame = iconFrame(name);
    if (frame) this.showFrame(frame);
  }

  showBar(value, max) {
    this.showFrame(barFrame(value, max));
  }

  plot(x, y, on = true, brightness = 9) {
    const xi = Math.round(Number(x)); const yi = Math.round(Number(y));
    if (!(xi >= 0 && xi < 5 && yi >= 0 && yi < 5)) return;
    const next = this.display.slice();
    next[yi * 5 + xi] = on ? brightness : 0;
    this.showFrame(next);
  }

  // A scroll that is still running is not restarted by the same text: `display text` inside a
  // forever loop shows the text, once, rather than its first letter forever.
  scrollText(text) {
    const t = String(text ?? '');
    const now = this.now();
    if (this.scroll.text === t && now < this.scroll.until) return;
    this.scroll = { text: t, until: now + scrollSeconds(t) * 1000 };
    this.display = new Array(25).fill(0);
    this.lastFrame = '';
    this.emit('display', { scroll: t });
    this.write(scrollCommand(t));
  }

  showNumber(n) {
    const v = Number(n) || 0;
    const text = Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
    if (text.length === 1) {
      // One digit fits, so it stays put rather than scrolling.
      this.showFrame(DIGITS[text]);
    } else {
      this.scrollText(text);
    }
  }

  clear() {
    this.display = new Array(25).fill(0);
    this.scroll = { text: '', until: 0 };
    this.lastFrame = '';
    this.emit('display', { frame: this.display.slice() });
    this.write(CLEAR);
  }

  playNote(hz, seconds) {
    this.emit('sound', { hz, seconds });
    this.write(noteCommand(hz, seconds));
  }

  playSound(name) {
    const line = soundCommand(name);
    if (!line) return;
    this.emit('sound', { name });
    this.write(line);
  }

  // --- Transport ----------------------------------------------------------------------------

  attach(transport) {
    this.transport = transport;
  }

  setUsbStatus(status) {
    if (status !== 'connected') this.linkVersion = 0;
    this.usbStatus = status;
    if (status === 'connected') this.write(HELLO);
    this.emit('status', this.statusInfo());
  }

  setVirtualActive(on) {
    if (this.virtualActive === on) return;
    this.virtualActive = on;
    this.emit('status', this.statusInfo());
  }

  statusInfo() {
    return {
      usb: this.usbStatus, ready: this.ready, linkVersion: this.linkVersion,
      outOfDate: this.outOfDate, virtual: this.virtualActive,
    };
  }
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

// Single digits as frames, so a one-digit number stays on the display.
const D = (s) => [...s.replace(/\s+/g, '').replace(/#/g, '9').replace(/\./g, '0')].map(Number);
const DIGITS = {
  0: D('.##.. #..#. #..#. #..#. .##..'),
  1: D('..#.. .##.. ..#.. ..#.. .###.'),
  2: D('###.. ...#. .##.. #.... ####.'),
  3: D('####. ...#. ..#.. #..#. .##..'),
  4: D('..##. .#.#. #..#. ##### ...#.'),
  5: D('##### #.... ####. ....# ####.'),
  6: D('...#. ..#.. .###. #...# .###.'),
  7: D('##### ...#. ..#.. .#... #....'),
  8: D('.###. #...# .###. #...# .###.'),
  9: D('.###. #...# .###. ..#.. .#...'),
};
