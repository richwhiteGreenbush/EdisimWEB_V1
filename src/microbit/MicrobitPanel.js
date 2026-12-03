// The micro:bit panel: connect a real board, put the Edusim Link on it, or use the on-screen
// micro:bit. One DOM panel, with its own injected styles (the ShareDialog pattern), used by the 3D
// app, HiFi and Edusim Stages alike.
//
// It floats bottom-right above every app's own chrome but below toasts (z-index 37: over the
// Program panel's 35/36, under the drag ghost's 40 and the toast host's 50), and folds down to a
// small pill. It is hidden in VR, where DOM cannot be seen (body.vr-active), though a board
// connected beforehand keeps working in there.

import { usbSupported } from './UsbTransport.js';
import { accelFromTilt, SOUNDS } from './protocol.js';
import { textColumns } from './font.js';

const CSS = `
.mbx-root{position:fixed;right:12px;bottom:12px;z-index:37;font:14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d2330}
body.vr-active .mbx-root{display:none}
.mbx-root[hidden],.mbx-root [hidden]{display:none!important}
.mbx-pill{display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;border:0;background:#1d2330;color:#fff;font:inherit;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3)}
.mbx-dot{width:11px;height:11px;border-radius:50%;background:#9aa3b2;flex:none}
.mbx-dot.ok{background:#34c759}.mbx-dot.warn{background:#ffb020}.mbx-dot.virtual{background:#4c97ff}
.mbx-panel{width:300px;max-height:calc(100vh - 24px);overflow:auto;background:#fff;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.35)}
.mbx-head{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#1d2330;color:#fff;border-radius:14px 14px 0 0;position:sticky;top:0}
.mbx-head strong{flex:1}
.mbx-head button{background:transparent;border:0;color:#fff;font-size:20px;line-height:1;cursor:pointer;padding:0 4px}
.mbx-body{padding:10px 12px 12px}
.mbx-msg{margin:0 0 8px}
.mbx-note{margin:6px 0 0;font-size:12.5px;color:#5a6272}
.mbx-actions{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
.mbx-btn{border:0;border-radius:8px;padding:7px 11px;font:inherit;font-weight:700;cursor:pointer;background:#0f9fa8;color:#fff}
.mbx-btn.alt{background:#e8ecf2;color:#1d2330}
.mbx-btn:disabled{opacity:.5;cursor:default}
.mbx-link{font-size:12.5px;color:#0b6f76}
.mbx-bar{height:8px;border-radius:4px;background:#e8ecf2;overflow:hidden;margin:6px 0}
.mbx-bar i{display:block;height:100%;width:0;background:#0f9fa8;transition:width .2s}
.mbx-board{margin-top:10px;border-top:1px solid #e8ecf2;padding-top:10px}
.mbx-board h4{margin:0 0 6px;font-size:13px}
.mbx-board.off{opacity:.55}
.mbx-board.off .mbx-live{pointer-events:none}
.mbx-row{display:flex;gap:10px;align-items:center}
.mbx-svg{width:170px;height:auto;touch-action:none;user-select:none}
.mbx-svg .hit{cursor:pointer}
.mbx-tilt{width:96px;height:96px;border-radius:12px;background:#eef2f7;position:relative;touch-action:none;cursor:grab;flex:none}
.mbx-tilt::before,.mbx-tilt::after{content:"";position:absolute;background:#cfd6e0}
.mbx-tilt::before{left:50%;top:6px;bottom:6px;width:1px}
.mbx-tilt::after{top:50%;left:6px;right:6px;height:1px}
.mbx-knob{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#0f9fa8;left:50%;top:50%;box-shadow:0 2px 5px rgba(0,0,0,.3)}
.mbx-small{font-size:11.5px;color:#5a6272;text-align:center;margin-top:3px}
.mbx-quick{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.mbx-sliders label{display:grid;grid-template-columns:86px 1fr 34px;align-items:center;gap:6px;font-size:12.5px;margin:3px 0}
.mbx-sliders input{width:100%}
.mbx-sliders summary{cursor:pointer;font-size:12.5px;font-weight:700;margin-top:4px}
`;

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  const el = document.createElement('style');
  el.textContent = CSS;
  document.head.appendChild(el);
}

const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null) el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) el.append(kid);
  return el;
};

const SVG = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

export class MicrobitPanel {
  constructor({ hub, usb, hexUrl, toast }) {
    this.hub = hub;
    this.usb = usb;
    this.hexUrl = hexUrl;
    this.toast = toast ?? (() => {});
    this.expanded = false;
    this.busy = false;
    this.flashing = null; // fraction while flashing
    this.helloTimer = null;
    this.noLink = false; // connected but no hello came back
    this.tilt = { roll: 0, pitch: 0 };
    this.notes = new Set();
    this.audio = null;
    style();
    this.build();
    this.drawFrame(hub.display);
    hub.on('status', () => this.onStatus());
    hub.on('display', (d) => this.onDisplay(d));
    hub.on('sound', (snd) => this.onSound(snd));
    hub.on('want', (what) => { this.notes.add(what); this.render(); });
    this.render();
  }

  build() {
    this.root = h('div', { class: 'mbx-root', hidden: '' });
    this.pill = h('button', { class: 'mbx-pill', type: 'button', onclick: () => this.open() },
      this.pillDot = h('span', { class: 'mbx-dot' }), 'micro:bit');

    this.dot = h('span', { class: 'mbx-dot' });
    this.msg = h('p', { class: 'mbx-msg' });
    this.connectBtn = h('button', { class: 'mbx-btn', type: 'button', onclick: () => this.connect() }, 'Connect');
    this.setupBtn = h('button', { class: 'mbx-btn alt', type: 'button', onclick: () => this.setup() }, 'Set up micro:bit');
    this.disconnectBtn = h('button', { class: 'mbx-btn alt', type: 'button', onclick: () => this.usb.disconnect() }, 'Disconnect');
    this.bar = h('div', { class: 'mbx-bar', hidden: '' }, this.barFill = h('i'));
    this.download = h('a', { class: 'mbx-link', href: this.hexUrl, download: 'edusim-link.hex' },
      'Download the Edusim Link file instead');
    this.notesEl = h('div');

    this.panel = h('div', { class: 'mbx-panel', role: 'dialog', 'aria-label': 'micro:bit' },
      h('div', { class: 'mbx-head' }, this.dot, h('strong', {}, 'micro:bit'),
        h('button', { type: 'button', title: 'Fold away', 'aria-label': 'Fold away', onclick: () => this.close() }, '–')),
      h('div', { class: 'mbx-body' },
        this.msg,
        h('div', { class: 'mbx-actions' }, this.connectBtn, this.setupBtn, this.disconnectBtn),
        this.bar,
        this.download,
        this.notesEl,
        this.buildBoard()));

    this.root.append(this.pill, this.panel);
    document.body.appendChild(this.root);
  }

  // --- The on-screen micro:bit ----------------------------------------------------------------

  buildBoard() {
    const svg = s('svg', { viewBox: '0 0 200 150', class: 'mbx-svg mbx-live', role: 'img', 'aria-label': 'on-screen micro:bit' });
    svg.append(s('rect', { x: 2, y: 2, width: 196, height: 146, rx: 14, fill: '#2b2f38' }));
    // The logo, a touch pad.
    const logo = s('ellipse', { cx: 100, cy: 16, rx: 14, ry: 8, fill: 'none', stroke: '#d7b65d', 'stroke-width': 3, class: 'hit' });
    this.hold(logo, 'L');
    svg.append(logo);
    this.leds = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const led = s('rect', { x: 66 + c * 14, y: 30 + r * 14, width: 6, height: 10, rx: 1.5, fill: '#4a2222' });
        this.leds.push(led);
        svg.append(led);
      }
    }
    for (const [name, x] of [['A', 30], ['B', 170]]) {
      const g = s('g', { class: 'hit' });
      g.append(s('rect', { x: x - 16, y: 50, width: 32, height: 32, rx: 4, fill: '#4b505c' }));
      g.append(s('circle', { cx: x, cy: 66, r: 10, fill: '#1d2330' }));
      const t = s('text', { x, y: 98, fill: '#fff', 'font-size': 13, 'font-weight': 700, 'text-anchor': 'middle' });
      t.textContent = name;
      g.append(t);
      this.hold(g, name);
      svg.append(g);
    }
    // The edge connector's three big pins (touching one with GND held is a press).
    [['P0', '0', 34], ['P1', '1', 78], ['P2', '2', 122], [null, 'GND', 166]].forEach(([pin, label, x]) => {
      const g = s('g', pin ? { class: 'hit' } : {});
      g.append(s('rect', { x: x - 17, y: 112, width: 34, height: 32, rx: 3, fill: '#c9a24a' }));
      const t = s('text', { x, y: 133, fill: '#2b2f38', 'font-size': 12, 'font-weight': 700, 'text-anchor': 'middle' });
      t.textContent = label;
      g.append(t);
      if (pin) this.hold(g, pin);
      svg.append(g);
    });

    const knob = h('div', { class: 'mbx-knob' });
    const pad = h('div', { class: 'mbx-tilt mbx-live', title: 'Drag to tilt the micro:bit' }, knob);
    this.knob = knob;
    this.dragTilt(pad);

    const shake = h('button', { class: 'mbx-btn alt', type: 'button', onclick: () => this.shake() }, 'Shake');
    const level = h('button', { class: 'mbx-btn alt', type: 'button', onclick: () => this.setTilt(0, 0) }, 'Level');
    const clap = h('button', { class: 'mbx-btn alt', type: 'button', onclick: () => this.clap() }, 'Clap');
    const drop = h('button', { class: 'mbx-btn alt', type: 'button', onclick: () => this.send('G freefall') }, 'Drop');

    const slider = (label, min, max, value, fn) => {
      const out = h('span', {}, String(value));
      const input = h('input', {
        type: 'range', min, max, value,
        oninput: (e) => { out.textContent = e.target.value; fn(Number(e.target.value)); },
      });
      return h('label', {}, label, input, out);
    };
    this.env = { temp: 21, light: 128, sound: 0 };
    const sendEnv = () => this.send(`E ${this.env.temp} ${this.env.light} ${this.env.sound}`);
    const sliders = h('details', { class: 'mbx-sliders mbx-live' },
      h('summary', {}, 'More sensors'),
      slider('Light', 0, 255, 128, (v) => { this.env.light = v; sendEnv(); }),
      slider('Temperature', -10, 50, 21, (v) => { this.env.temp = v; sendEnv(); }),
      slider('Sound level', 0, 255, 0, (v) => { this.env.sound = v; sendEnv(); }),
      slider('Compass', 0, 359, 0, (v) => this.send(`C ${v}`)));

    this.boardEl = h('div', { class: 'mbx-board' },
      h('h4', {}, 'On-screen micro:bit'),
      h('div', { class: 'mbx-row' }, svg,
        h('div', {}, pad, h('div', { class: 'mbx-small' }, 'drag to tilt'))),
      h('div', { class: 'mbx-quick mbx-live' }, shake, clap, drop, level),
      sliders,
      this.boardNote = h('p', { class: 'mbx-note' }));
    return this.boardEl;
  }

  send(line) {
    this.hub.receiveLine(line, { fromVirtual: true });
  }

  // Press and hold: down on pointerdown, up on release, wherever the pointer ends up.
  hold(el, name) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.send(`B ${name} 1`);
      if ((name === 'A' && this.hub.buttons.B) || (name === 'B' && this.hub.buttons.A)) this.send('B AB 1');
      const up = () => {
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (name === 'A' || name === 'B') this.send('B AB 0');
        this.send(`B ${name} 0`);
      };
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
  }

  dragTilt(pad) {
    const move = (e) => {
      const r = pad.getBoundingClientRect();
      const fx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const fy = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      // Up the pad is the top edge dipping away: forward.
      this.setTilt(fx * 60, -fy * 60);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pad.setPointerCapture?.(e.pointerId);
      move(e);
      const onMove = (ev) => move(ev);
      const onUp = () => {
        pad.removeEventListener('pointermove', onMove);
        pad.removeEventListener('pointerup', onUp);
        pad.removeEventListener('pointercancel', onUp);
      };
      pad.addEventListener('pointermove', onMove);
      pad.addEventListener('pointerup', onUp);
      pad.addEventListener('pointercancel', onUp);
    });
  }

  setTilt(roll, pitch) {
    this.tilt = { roll, pitch };
    this.knob.style.left = `${50 + (roll / 60) * 42}%`;
    this.knob.style.top = `${50 - (pitch / 60) * 42}%`;
    const a = accelFromTilt(roll, pitch);
    this.send(`A ${a.x} ${a.y} ${a.z}`);
  }

  // A second of hard, random acceleration, the way a real shake reads, then back to the tilt it
  // was at. The strength reading is what the Shake Table world graphs.
  shake() {
    this.send('G shake');
    let n = 0;
    const timer = setInterval(() => {
      if (++n > 20) {
        clearInterval(timer);
        this.setTilt(this.tilt.roll, this.tilt.pitch);
        return;
      }
      const k = 2400 * (1 - n / 24);
      const r = () => Math.round((Math.random() * 2 - 1) * k);
      this.send(`A ${r()} ${r()} ${-1024 + r()}`);
    }, 50);
  }

  clap() {
    this.send('G loud');
    this.send(`E ${this.env.temp} ${this.env.light} 220`);
    setTimeout(() => this.send(`E ${this.env.temp} ${this.env.light} ${this.env.sound}`), 400);
  }

  // --- The display ------------------------------------------------------------------------------

  onDisplay(d) {
    clearInterval(this.scrollTimer);
    if (d.frame) return this.drawFrame(d.frame);
    if (d.scroll != null) {
      const cols = textColumns(d.scroll);
      let start = 0;
      const step = () => {
        const frame = new Array(25).fill(0);
        for (let c = 0; c < 5; c++) {
          const bits = cols[start + c] ?? 0;
          for (let r = 0; r < 5; r++) if (bits & (16 >> r)) frame[r * 5 + c] = 9;
        }
        this.drawFrame(frame);
        if (++start > cols.length - 5) clearInterval(this.scrollTimer);
      };
      step();
      this.scrollTimer = setInterval(step, 150);
    }
  }

  drawFrame(frame) {
    frame.forEach((v, i) => {
      const k = v / 9;
      this.leds[i].setAttribute('fill', k > 0 ? `rgb(${Math.round(120 + 135 * k)},${Math.round(30 * k)},${Math.round(20 * k)})` : '#4a2222');
    });
  }

  // The on-screen board makes its own sounds only when no real one is attached; a real board
  // plays them on its own speaker.
  onSound(snd) {
    if (this.hub.ready || !this.hub.virtualActive) return;
    try {
      this.audio ??= new (window.AudioContext || window.webkitAudioContext)();
      const ctx = this.audio;
      const tone = (hz, at, dur) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'square';
        o.frequency.value = hz;
        g.gain.setValueAtTime(0.06, ctx.currentTime + at);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + at);
        o.stop(ctx.currentTime + at + dur + 0.02);
      };
      if (snd.hz) tone(snd.hz, 0, Math.max(0.05, Math.min(3, snd.seconds || 0.3)));
      else if (snd.name && SOUNDS.includes(snd.name)) {
        const base = { giggle: 660, happy: 523, hello: 440, mysterious: 220, sad: 392, slide: 300,
          soaring: 494, spring: 350, twinkle: 880, yawn: 330 }[snd.name];
        const steps = snd.name === 'sad' || snd.name === 'yawn' ? [1, 0.84, 0.7] : [1, 1.26, 1.5];
        steps.forEach((m, i) => tone(base * m, i * 0.1, 0.12));
      }
    } catch { /* no audio is not an error */ }
  }

  // --- Connecting -----------------------------------------------------------------------------

  async connect() {
    if (this.busy) return;
    this.busy = true;
    this.render();
    try {
      await this.usb.connect();
    } catch (err) {
      if (err?.code !== 'no-device-selected') this.toast(friendly(err));
    } finally {
      this.busy = false;
      this.render();
    }
  }

  async setup() {
    if (this.busy) return;
    this.busy = true;
    this.flashing = 0;
    this.render();
    try {
      await this.usb.flash((f) => { this.flashing = f; this.render(); });
      this.toast('The Edusim Link is on your micro:bit.');
    } catch (err) {
      if (err?.code !== 'no-device-selected') this.toast(friendly(err));
    } finally {
      this.busy = false;
      this.flashing = null;
      this.render();
    }
  }

  onStatus() {
    clearTimeout(this.helloTimer);
    // Connected but silent: the board is running something else (or nothing), so offer Set up.
    if (this.hub.usbStatus === 'connected' && !this.hub.ready) {
      this.helloTimer = setTimeout(() => { this.noLink = !this.hub.ready; this.render(); }, 2500);
    } else {
      this.noLink = false;
    }
    if (this.hub.ready) this.setTilt(0, 0);
    this.render();
  }

  open() {
    this.root.hidden = false;
    this.expanded = true;
    this.hub.setVirtualActive(true);
    this.render();
  }

  close() {
    this.expanded = false;
    this.hub.setVirtualActive(false);
    this.render();
  }

  // The folded pill, for a project or world that uses a micro:bit: there, but not in the way.
  showPill() {
    this.root.hidden = false;
    this.render();
  }

  render() {
    const hub = this.hub;
    const usbOk = usbSupported();
    const status = hub.usbStatus;
    let text;
    let dot = '';
    if (this.flashing != null) {
      text = 'Putting the Edusim Link on your micro:bit. Keep the cable in…';
      dot = 'warn';
    } else if (!usbOk) {
      text = 'This browser cannot reach a micro:bit over USB. Use Chrome or Edge on a Chromebook, Windows or Mac. The on-screen micro:bit below works anywhere.';
    } else if (hub.ready && hub.outOfDate) {
      text = 'Connected. A newer Edusim Link is available: press Set up micro:bit to update it.';
      dot = 'warn';
    } else if (hub.ready) {
      text = 'Connected. Your programs can use your micro:bit now.';
      dot = 'ok';
    } else if (status === 'connected' && this.noLink) {
      text = 'Connected, but this micro:bit is not running the Edusim Link yet. Press Set up micro:bit (about 30 seconds).';
      dot = 'warn';
    } else if (status === 'connected' || status === 'connecting' || this.busy) {
      text = 'Connecting…';
      dot = 'warn';
    } else if (status === 'paused') {
      text = 'Paused while this tab is hidden. It reconnects when you come back.';
      dot = 'warn';
    } else {
      text = 'Plug your micro:bit in with its USB cable, then press Connect. The first time, press Set up micro:bit to put the Edusim Link on it.';
    }
    if (!dot && hub.virtualActive) dot = 'virtual';
    this.msg.textContent = text;
    for (const d of [this.dot, this.pillDot]) d.className = `mbx-dot ${dot}`;

    const connected = status === 'connected';
    this.connectBtn.hidden = !usbOk || connected;
    this.setupBtn.hidden = !usbOk || (hub.ready && !hub.outOfDate);
    this.disconnectBtn.hidden = !connected;
    for (const b of [this.connectBtn, this.setupBtn, this.disconnectBtn]) b.disabled = this.busy;
    this.download.hidden = !usbOk ? false : hub.ready;
    this.bar.hidden = this.flashing == null;
    this.barFill.style.width = `${Math.round((this.flashing ?? 0) * 100)}%`;

    this.notesEl.replaceChildren(...[...this.notes].map((what) => h('p', { class: 'mbx-note' }, NOTES[what])).filter(Boolean));

    this.boardEl.classList.toggle('off', hub.ready);
    this.boardNote.textContent = hub.ready
      ? 'Your real micro:bit is connected, so this one only shows what is on its display.'
      : 'Click A, B, the logo or a pin; drag the square to tilt it.';

    this.pill.hidden = this.expanded;
    this.panel.hidden = !this.expanded;
  }
}

const NOTES = {
  C: 'The compass is on. The first time, the micro:bit asks you to tilt it until every dot is lit: that is it calibrating.',
  S: 'The micro:bit\'s microphone light is on: it is measuring how loud it is. Only a number from 0 to 255 is sent. No sound is recorded.',
  L: 'The light sensor is on. The micro:bit measures light with its own display.',
};

function friendly(err) {
  switch (err?.code) {
    case 'device-in-use': return 'Another tab or app is using the micro:bit. Close it, then try again.';
    case 'device-disconnected': return 'The micro:bit was unplugged.';
    case 'unsupported': return 'This browser cannot reach a micro:bit. Use Chrome or Edge.';
    case 'disabled':
    case 'permission-denied': return 'This computer does not allow web pages to use USB devices. Ask your teacher or IT team.';
    case 'timeout': return 'The micro:bit did not answer. Unplug it, plug it back in and try again.';
    default: return `Could not reach the micro:bit${err?.message ? `: ${err.message}` : '.'}`;
  }
}
