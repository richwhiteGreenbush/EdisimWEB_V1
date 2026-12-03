// THE EDUSIM LINK PROTOCOL: what a micro:bit running microbit/edusim-link/main.py says and
// understands. This file and main.py are the two halves of it; change them together and bump
// LINK_VERSION and main.py's VERSION together (tools/build-microbit-hex.mjs refuses otherwise).
//
// One short line of text per message, over USB serial at 115200 baud. Text rather than bytes so
// it can be read in any serial monitor and so it would cross Bluetooth UART unchanged.
//
//   board -> Edusim
//     HI edusim-link 1      hello, with the protocol version
//     B A 1  /  B A 0       button down / up: A, B, AB, L (the logo), P0, P1, P2
//     G shake               a gesture: shake, up, down, left, right, face_up, face_down,
//                           freefall, 3g, 6g, 8g, and loud (the microphone, when asked for)
//     A x y z               acceleration in milli-g, about 20 times a second
//     C 271                 compass heading (only while asked for)
//     E t l s               temperature in C, light 0-255, sound 0-255 (-1 when not asked for)
//
//   Edusim -> board
//     H                     say hello
//     D <25 digits 0-9>     show a frame of dots, row by row
//     X <text>              scroll text (40 characters at most)
//     K                     clear the display
//     P <hz> <ms>           play a note (hz 0 stops)
//     F <name>              play a built-in sound (SOUNDS below)
//     W L|C|S 0|1           ask for light / compass / sound, or stop
//
// This module is pure: no DOM, no USB. The hub, the on-screen board and the check tool all use it.

export const LINK_VERSION = 1;

export const BUTTONS = ['A', 'B', 'AB', 'L', 'P0', 'P1', 'P2'];

// The V2's built-in expressive sounds, as MicroPython names them.
export const SOUNDS = ['giggle', 'happy', 'hello', 'mysterious', 'sad', 'slide',
  'soaring', 'spring', 'twinkle', 'yawn'];

// Parses one line from the board. Anything that is not the protocol (a MicroPython traceback, a
// half line after a reset) comes back null and is ignored.
export function parseLine(raw) {
  const line = String(raw ?? '').trim();
  if (!line) return null;
  const parts = line.split(/\s+/);
  const nums = parts.slice(1).map(Number);
  switch (parts[0]) {
    case 'HI':
      if (parts[1] !== 'edusim-link') return null;
      return { type: 'hello', version: Number(parts[2]) || 0 };
    case 'B':
      if (!BUTTONS.includes(parts[1]) || !/^[01]$/.test(parts[2] ?? '')) return null;
      return { type: 'button', name: parts[1], down: parts[2] === '1' };
    case 'G':
      if (!parts[1] || !/^[a-z0-9_]+$/.test(parts[1])) return null;
      return { type: 'gesture', name: parts[1] };
    case 'A':
      if (nums.length !== 3 || nums.some((n) => !Number.isFinite(n))) return null;
      return { type: 'accel', x: nums[0], y: nums[1], z: nums[2] };
    case 'C':
      if (!Number.isFinite(nums[0])) return null;
      return { type: 'compass', heading: nums[0] };
    case 'E':
      if (nums.length !== 3 || nums.some((n) => !Number.isFinite(n))) return null;
      return { type: 'env', temp: nums[0], light: nums[1], sound: nums[2] };
    default:
      return null;
  }
}

// --- Commands -----------------------------------------------------------------------------

export const HELLO = 'H';
export const CLEAR = 'K';

// 25 brightnesses (0 to 9, or anything truthy for 9) as one D line.
export function frameCommand(dots) {
  let code = '';
  for (let i = 0; i < 25; i++) {
    const v = Number(dots[i]) || 0;
    code += String(Math.max(0, Math.min(9, Math.round(v))));
  }
  return `D ${code}`;
}

// The board's font is ASCII, so anything else becomes a space, and a newline would end the line.
export function cleanText(text) {
  return String(text ?? '').replace(/[^\x20-\x7e]/g, ' ').slice(0, 40);
}

export function scrollCommand(text) {
  return `X ${cleanText(text)}`;
}

export function noteCommand(hz, seconds) {
  const h = Math.max(0, Math.min(20000, Math.round(Number(hz) || 0)));
  const ms = Math.max(0, Math.min(10000, Math.round((Number(seconds) || 0) * 1000)));
  return `P ${h} ${ms}`;
}

export function soundCommand(name) {
  return SOUNDS.includes(name) ? `F ${name}` : null;
}

export function wantCommand(what, on) {
  return `W ${what} ${on ? 1 : 0}`;
}

// MIDI note number to hertz, for Stages' "play note 60" (Scratch's numbering: 60 is middle C).
export function midiToHz(note) {
  return 440 * 2 ** ((Number(note) - 69) / 12);
}

// --- Tilt ---------------------------------------------------------------------------------
//
// THE ONE PLACE TILT IS WORKED OUT, so if a real board shows a sign the wrong way round it is
// fixed here and nowhere else. The convention:
//   roll  = left-right, POSITIVE when the right-hand edge dips
//   pitch = forward-back, POSITIVE when the top edge (the end with the USB socket and the logo)
//           dips away from the student
// A micro:bit lying flat, face up, reads about (0, 0, -1024): the accelerometer reports gravity
// in the board's own frame, so an edge that dips gains a positive component along its axis.
// Measured on a board this needs confirming (plan, section 11); the on-screen board is built
// from this same function so the two always agree with each other.

const DEG = 180 / Math.PI;

export function tiltFromAccel(x, y, z) {
  return {
    roll: Math.atan2(x, Math.hypot(y, z)) * DEG,
    pitch: Math.atan2(y, Math.hypot(x, z)) * DEG,
    strength: Math.hypot(x, y, z),
  };
}

// The inverse, for the on-screen board: what a real board would read at this roll and pitch.
export function accelFromTilt(roll, pitch, g = 1024) {
  const r = roll / DEG;
  const p = pitch / DEG;
  const x = Math.sin(r);
  const y = Math.sin(p);
  const z = -Math.sqrt(Math.max(0, 1 - x * x - y * y));
  return { x: Math.round(x * g), y: Math.round(y * g), z: Math.round(z * g) };
}

// A tilt counts as "tilted" past this many degrees, and stops counting below the lower number, so
// a board held right at the edge does not chatter between the two.
export const TILT_ON = 25;
export const TILT_OFF = 15;

// --- Icons --------------------------------------------------------------------------------
//
// Drawn here rather than named for the board, so the on-screen micro:bit and a real one show
// exactly the same picture, and an icon is a D frame like any other. The names are PERSISTED in
// saved programs: add only.

const ROWS = (s) => s.replace(/\s+/g, '').replace(/#/g, '9').replace(/\./g, '0').replace(/\+/g, '5');

export const ICONS = {
  heart: ROWS('.#.#. ##### ##### .###. ..#..'),
  smallheart: ROWS('..... .#.#. .###. ..#.. .....'),
  happy: ROWS('..... .#.#. ..... #...# .###.'),
  sad: ROWS('..... .#.#. ..... .###. #...#'),
  smile: ROWS('..... ..... ..... #...# .###.'),
  confused: ROWS('..... .#.#. ..... .#.#. #.#.#'),
  angry: ROWS('#...# .#.#. ..... ##### #.#.#'),
  asleep: ROWS('..... ##.## ..... .###. .....'),
  surprised: ROWS('.#.#. ..... ..#.. .#.#. ..#..'),
  silly: ROWS('#...# ..... ##### ...## ...##'),
  yes: ROWS('..... ....# ...#. #.#.. .#...'),
  no: ROWS('#...# .#.#. ..#.. .#.#. #...#'),
  arrowN: ROWS('..#.. .###. #.#.# ..#.. ..#..'),
  arrowNE: ROWS('..### ...## ..#.# .#... #....'),
  arrowE: ROWS('..#.. ...#. ##### ...#. ..#..'),
  arrowSE: ROWS('#.... .#... ..#.# ...## ..###'),
  arrowS: ROWS('..#.. ..#.. #.#.# .###. ..#..'),
  arrowSW: ROWS('....# ...#. #.#.. ##... ###..'),
  arrowW: ROWS('..#.. .#... ##### .#... ..#..'),
  arrowNW: ROWS('###.. ##... #.#.. ...#. ....#'),
  square: ROWS('##### #...# #...# #...# #####'),
  smallsquare: ROWS('..... .###. .#.#. .###. .....'),
  diamond: ROWS('..#.. .#.#. #...# .#.#. ..#..'),
  triangle: ROWS('..... ..#.. .#.#. ##### .....'),
  target: ROWS('..#.. .###. ##.## .###. ..#..'),
  chessboard: ROWS('.#.#. #.#.# .#.#. #.#.# .#.#.'),
  dot: ROWS('..... ..... ..#.. ..... .....'),
  pen: ROWS('...## ..### .###. ###.. #....'),
  house: ROWS('..#.. .###. ##### .#.#. .###.'),
  rabbit: ROWS('#.#.. #.#.. ####. ##.#. ####.'),
  duck: ROWS('.##.. ###.. .#### .###. .....'),
  ghost: ROWS('.###. #.#.# ##### ##### #.#.#'),
  skull: ROWS('.###. #.#.# ##### .###. .###.'),
  umbrella: ROWS('.###. ##### ..#.. #.#.. ###..'),
  snake: ROWS('##... ##.## .#.#. .###. .....'),
  butterfly: ROWS('##.## ##### ..#.. ##### ##.##'),
  stickfigure: ROWS('..#.. ##### ..#.. .#.#. #...#'),
  music: ROWS('..#.. ..##. ..#.# ###.. ###..'),
  sun: ROWS('#.#.# .###. ##### .###. #.#.#'),
  rain: ROWS('.###. ##### ..... #.#.# .#.#.'),
  lightning: ROWS('...#. ..#.. .###. ..#.. .#...'),
  rocket: ROWS('..#.. .###. .###. ##### #.#.#'),
  tick: ROWS('..... ....# ...#. #.#.. .#...'),
  full: ROWS('##### ##### ##### ##### #####'),
};

export const ICON_NAMES = Object.keys(ICONS);

// The dots for a number from 0 to 25 as a bar, filled row by row from the bottom. What
// `show bar` uses: a strength or a light level is far easier to read as a bar than as digits
// scrolling past.
export function barFrame(value, max) {
  const n = Math.max(0, Math.min(25, Math.round((Number(value) || 0) / (Number(max) || 1) * 25)));
  const dots = new Array(25).fill(0);
  for (let i = 0; i < n; i++) {
    const row = 4 - Math.floor(i / 5);
    dots[row * 5 + (i % 5)] = 9;
  }
  return dots;
}

export function iconFrame(name) {
  const code = ICONS[name];
  return code ? [...code].map(Number) : null;
}

// How long the board takes to scroll this text, in seconds. MicroPython moves one column every
// 150ms and a character is about five columns plus a gap; the hub uses it to avoid restarting a
// scroll that is still going, which is what a `display text` left inside a forever loop asks for.
export function scrollSeconds(text) {
  return (cleanText(text).length * 6 + 5) * 0.15;
}
