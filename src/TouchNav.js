import { ICONS } from './MenuIcons.js';
import { MAX_PITCH } from './config.js';

// The on-screen walking controls, in the two forms Rich approved on 2026-12-26:
//
//   touch first (a tablet or a phone)  a round pad under the right thumb, and a look control under
//                                      the left one
//   mouse first (a laptop)             four small keys in the shape of the arrow keys, which light up
//                                      when the real ones are pressed
//
// WALKING NEVER TOUCHES PlayerController. Both forms dispatch the same synthetic keydown/keyup a
// keyboard produces, so the keyboard, these, a camera rig that steers with the arrows (Drive, Fly) and
// a hosted Stages game all run on one path. LOOKING has no key to press, so that one control writes
// `player.pitch`, as PlayerController's own look-drag does.

const KEYS = { u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight' };
const NAMES = { u: 'Walk forward', d: 'Walk backward', l: 'Turn left', r: 'Turn right' };
// Eight directions round the pad, clockwise from the right: the four arrows, and the four corners
// between them, which hold two at once so a student can walk and turn together.
const SECTORS = ['r', 'dr', 'd', 'dl', 'l', 'ul', 'u', 'ur'];
const LOOK_SPEED = 1.1; // radians a second
const LEVEL_SPEED = 4;

const touchQuery = window.matchMedia('(pointer: coarse)');
export const isTouchFirst = () => touchQuery.matches;

const isTyping = (target) => target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;

// The pad's face, 220 units across and centred on 0,0. Left and right are drawn as TURNS, because
// that is what they do: a straight arrow promises a sidestep.
function padFace(lit = []) {
  const OUT = 106;
  const IN = 33;
  const GAP = 4.5;
  const point = (r, a) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  const petal = (key, degrees, arrow) => {
    const mid = (degrees * Math.PI) / 180;
    const a = Math.PI / 4 - GAP / OUT;
    const b = Math.PI / 4 - GAP / IN;
    return `<g data-key="${key}"${lit.includes(key) ? ' class="is-held"' : ''}>
      <path class="tn-petal" d="M${point(IN, mid - b)}L${point(OUT, mid - a)}A${OUT} ${OUT} 0 0 1 ${point(OUT, mid + a)}L${point(IN, mid + b)}A${IN} ${IN} 0 0 0 ${point(IN, mid - b)}Z"/>
      <path class="tn-arrow" d="${arrow}"/></g>`;
  };
  return `<circle r="110" fill="#1e2a3a"/>
    ${petal('u', -90, 'M0 -52V-88M-17 -73L0 -90L17 -73')}${petal('d', 90, 'M0 54V88M-17 73L0 90L17 73')}
    ${petal('l', 180, 'M-52 21C-50 -4 -62 -13 -86 -11M-76 -25L-91 -10L-75 4')}${petal('r', 0, 'M52 21C50 -4 62 -13 86 -11M76 -25L91 -10L75 4')}
    <circle r="25" fill="#ffe07a" stroke="#fffdf7" stroke-width="3"/>
    <g transform="translate(-18 -20) scale(.8)" fill="#1e2a3a"><path d="M12 6c5-1 8 4 7 10-1 4-2 6-1 10H8c1-4-1-7-2-11-1-5 2-8 6-9zM8 30h10c0 5-2 8-5 8s-5-3-5-8z"/><path transform="translate(22 8)" d="M8 6c5 1 7 4 6 9-1 4-3 7-2 11H2c1-4 0-6-1-10C0 10 3 5 8 6zM2 30h10c0 5-2 8-5 8s-5-3-5-8z"/></g>`;
}

// The Help card's picture of whichever form this student has.
export function walkPicture(touch) {
  if (touch) return `<svg class="tn-face" viewBox="-116 -116 232 232" aria-hidden="true">${padFace(['u'])}</svg>`;
  return `<svg viewBox="0 0 120 92" aria-hidden="true"><g fill="#fff" stroke="#1e2a3a" stroke-width="3"><rect x="43" y="8" width="34" height="34" rx="8" fill="#ffe07a"/><rect x="5" y="47" width="34" height="34" rx="8"/><rect x="43" y="47" width="34" height="34" rx="8"/><rect x="81" y="47" width="34" height="34" rx="8"/></g>
    <g stroke="#1e2a3a" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M60 34V17M53 24l7-7 7 7M30 64H14M21 57l-7 7 7 7M60 55v17M53 65l7 7 7-7M90 64h16M99 57l7 7-7 7"/></g></svg>`;
}

export class TouchNav {
  constructor({ player }) {
    this.player = player;
    this.held = new Set(); // which of u, d, l, r these controls are holding down
    this.walkPointer = null; // the one finger on the pad (or on a key)
    this.lookPointer = null;
    this.lookDirection = 0; // 1 up, -1 down, 0 not held
    this.leveling = false;

    this.root = document.createElement('div');
    this.root.id = 'touch-nav';
    document.body.appendChild(this.root);
    this.build();

    // A convertible Chromebook changes its answer when it is folded into a tablet.
    touchQuery.addEventListener('change', () => this.build());

    const release = (e) => {
      if (e.pointerId === this.walkPointer) this.letGo();
      if (e.pointerId === this.lookPointer) this.stopLooking();
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    // Leaving the page swallows the release, and a student would come back still walking.
    window.addEventListener('blur', () => { this.letGo(); this.stopLooking(); this.lightKeys(null); });
    window.addEventListener('keydown', (e) => { if (!isTyping(e.target)) this.lightKeys(e.code, true); });
    window.addEventListener('keyup', (e) => this.lightKeys(e.code, false));
  }

  build() {
    this.letGo();
    this.stopLooking();
    const touch = isTouchFirst();
    // The stylesheet reads this to move everything else that lives in the bottom corners.
    document.body.dataset.nav = touch ? 'touch' : 'keys';
    this.root.innerHTML = touch
      ? `<div id="nav-look" role="group" aria-label="Look up and down">
          <button type="button" data-look="1" aria-label="Look up">${ICONS.up}</button>
          <button type="button" data-look="0" aria-label="Look straight ahead">${ICONS.look}</button>
          <button type="button" data-look="-1" aria-label="Look down">${ICONS.down}</button></div>
        <div id="nav-pad" role="group" aria-label="Walk and turn"><svg class="tn-face" viewBox="-113 -113 226 226" aria-hidden="true"><circle r="112" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="4"/>${padFace()}</svg></div>`
      : `<div id="nav-keys" role="group" aria-label="Walk and turn">${[['u', 'kup'], ['l', 'turnL'], ['d', 'kdown'], ['r', 'turnR']]
        .map(([key, icon]) => `<button type="button" data-key="${key}" aria-label="${NAMES[key]}" title="${NAMES[key]}">${ICONS[icon]}</button>`).join('')}</div>`;
    if (touch) this.wireTouch();
    else this.wireKeys();
  }

  // ONE CONTROL, NOT FOUR BUTTONS. Which way the finger is from the middle decides what is held, so a
  // thumb slides from walking to turning without lifting and without having to find another button.
  wireTouch() {
    const pad = this.root.querySelector('#nav-pad');
    const read = (e) => {
      const box = pad.getBoundingClientRect();
      const x = e.clientX - box.left - box.width / 2;
      const y = e.clientY - box.top - box.height / 2;
      if (Math.hypot(x, y) < box.width * 0.1) return this.hold('');
      const turn = (Math.atan2(y, x) + Math.PI * 2) % (Math.PI * 2);
      return this.hold(SECTORS[Math.round(turn / (Math.PI / 4)) % 8]);
    };
    pad.addEventListener('pointerdown', (e) => {
      if (this.walkPointer !== null) return;
      e.preventDefault();
      this.walkPointer = e.pointerId;
      // Capture keeps the thumb's when it slides off the edge. It can throw for a pointer the browser
      // does not consider active, which must never stop the press itself from counting.
      try { pad.setPointerCapture(e.pointerId); } catch { /* the window listeners still release it */ }
      read(e);
    });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === this.walkPointer) read(e); });

    const look = this.root.querySelector('#nav-look');
    look.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('button');
      if (!btn || this.lookPointer !== null) return;
      e.preventDefault();
      this.lookPointer = e.pointerId;
      this.lookDirection = Number(btn.dataset.look);
      this.leveling = this.lookDirection === 0;
      btn.classList.add('is-held');
      this.runLook();
    });
    for (const el of [pad, look]) el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  wireKeys() {
    this.root.querySelector('#nav-keys').addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('button');
      if (!btn || e.button !== 0 || this.walkPointer !== null) return;
      e.preventDefault();
      this.walkPointer = e.pointerId;
      this.hold(btn.dataset.key);
    });
  }

  // `keys` is a string of the directions to hold: '' for none, 'ur' for forward and right.
  hold(keys) {
    const next = new Set(keys);
    for (const k of this.held) if (!next.has(k)) window.dispatchEvent(new KeyboardEvent('keyup', { code: KEYS[k], key: KEYS[k] }));
    for (const k of next) if (!this.held.has(k)) window.dispatchEvent(new KeyboardEvent('keydown', { code: KEYS[k], key: KEYS[k] }));
    this.held = next;
    for (const el of this.root.querySelectorAll('[data-key]')) el.classList.toggle('is-held', next.has(el.dataset.key));
  }

  letGo() {
    this.walkPointer = null;
    if (this.held.size) this.hold('');
  }

  // The drawn keys follow the real ones. `null` puts them all out.
  lightKeys(code, on = false) {
    for (const el of this.root.querySelectorAll('#nav-keys [data-key]')) {
      if (code === null || KEYS[el.dataset.key] === code) el.classList.toggle('is-held', on);
    }
  }

  // Runs only while a look is held or the view is coming level, so it costs nothing the rest of the time.
  runLook() {
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { player } = this;
      if (this.lookDirection) {
        player.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, player.pitch + this.lookDirection * LOOK_SPEED * dt));
      } else if (this.leveling) {
        const left = Math.abs(player.pitch) - LEVEL_SPEED * dt;
        player.pitch = left > 0 ? Math.sign(player.pitch) * left : 0;
        this.leveling = left > 0;
      }
      if (this.lookDirection || this.leveling) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  stopLooking() {
    this.lookPointer = null;
    this.lookDirection = 0;
    for (const el of this.root.querySelectorAll('[data-look]')) el.classList.remove('is-held');
  }
}
