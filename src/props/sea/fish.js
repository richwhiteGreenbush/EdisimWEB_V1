import { group, seededRandom, standard } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { Shell, TAU, alive, clamp01, mix, noise, pixels, sharedTexture, spline, sstep, swarm, cells } from './kit.js';

// Reef fish. A fish is its outline and its pattern, so each species is one row of numbers for the outline
// and one function that paints its side. The painting is laid on from the side by the same numbers the body
// is built from, so a stripe is where the stripe is. A whole school is one mesh (see swarm in kit.js).
//
// Lengths are fractions of the fish: +0.5 is the nose, STALK the narrow of the tail, -0.62 the tail's tips.

const STALK = -0.36;
const CELL = 256; const GRID = 4;
// Every fish sits in its own square of one picture, 1.24 of its length each way.
const SPAN = 1.24;

const S = {
  clownfish: { top: [0.01, 0.1, 0.165, 0.2, 0.205, 0.19, 0.15, 0.1, 0.075], bot: [0.02, 0.09, 0.15, 0.19, 0.2, 0.185, 0.145, 0.095, 0.07], wide: 0.092, tail: 'round', dorsal: [0.24, 0.92, 0.1, 0.11], anal: [0.6, 0.92, 0.1] },
  tang: { top: [0.01, 0.14, 0.215, 0.25, 0.255, 0.24, 0.19, 0.095, 0.05], bot: [0.02, 0.12, 0.19, 0.235, 0.245, 0.235, 0.185, 0.09, 0.048], wide: 0.066, tail: 'square', dorsal: [0.16, 0.95, 0.06, 0.09], anal: [0.42, 0.95, 0.075] },
  yellow: { top: [0.01, 0.1, 0.23, 0.3, 0.31, 0.29, 0.22, 0.1, 0.05], bot: [0.02, 0.09, 0.2, 0.28, 0.3, 0.28, 0.21, 0.1, 0.048], wide: 0.06, tail: 'square', dorsal: [0.18, 0.95, 0.09, 0.13], anal: [0.42, 0.95, 0.12] },
  butterfly: { top: [0.012, 0.045, 0.15, 0.28, 0.335, 0.33, 0.255, 0.11, 0.05], bot: [0.018, 0.045, 0.13, 0.25, 0.31, 0.31, 0.24, 0.1, 0.048], wide: 0.052, tail: 'square', dorsal: [0.28, 0.97, 0.05, 0.12], anal: [0.5, 0.97, 0.11] },
  angelfish: { top: [0.015, 0.12, 0.225, 0.295, 0.315, 0.305, 0.25, 0.125, 0.065], bot: [0.02, 0.11, 0.2, 0.265, 0.29, 0.285, 0.23, 0.115, 0.06], wide: 0.072, tail: 'round', dorsal: [0.24, 0.98, 0.05, 0.13], anal: [0.48, 0.98, 0.12] },
  parrotfish: { top: [0.05, 0.125, 0.17, 0.185, 0.185, 0.17, 0.142, 0.105, 0.08], bot: [0.055, 0.115, 0.155, 0.175, 0.175, 0.16, 0.135, 0.1, 0.075], wide: 0.1, tail: 'moon', dorsal: [0.22, 0.94, 0.06, 0.06], anal: [0.56, 0.94, 0.05] },
  snapper: { top: [0.01, 0.105, 0.165, 0.185, 0.175, 0.155, 0.12, 0.075, 0.052], bot: [0.02, 0.085, 0.125, 0.14, 0.135, 0.125, 0.1, 0.066, 0.048], wide: 0.078, tail: 'fork', dorsal: [0.22, 0.92, 0.085, 0.05], anal: [0.62, 0.9, 0.06] },
  anthias: { top: [0.01, 0.09, 0.14, 0.155, 0.15, 0.13, 0.1, 0.064, 0.045], bot: [0.015, 0.08, 0.12, 0.135, 0.13, 0.115, 0.09, 0.06, 0.042], wide: 0.06, tail: 'lyre', dorsal: [0.2, 0.92, 0.11, 0.08], anal: [0.6, 0.9, 0.09] },
  damsel: { top: [0.01, 0.11, 0.175, 0.2, 0.195, 0.17, 0.12, 0.07, 0.048], bot: [0.015, 0.1, 0.155, 0.18, 0.18, 0.155, 0.115, 0.066, 0.046], wide: 0.068, tail: 'fork', dorsal: [0.22, 0.92, 0.07, 0.09], anal: [0.56, 0.92, 0.09] },
  sergeant: { top: [0.01, 0.12, 0.205, 0.245, 0.24, 0.21, 0.15, 0.08, 0.056], bot: [0.02, 0.11, 0.18, 0.215, 0.215, 0.19, 0.14, 0.076, 0.054], wide: 0.072, tail: 'fork', dorsal: [0.24, 0.94, 0.07, 0.08], anal: [0.56, 0.94, 0.085] },
  idol: { top: [0.012, 0.04, 0.17, 0.32, 0.35, 0.31, 0.21, 0.1, 0.05], bot: [0.018, 0.04, 0.15, 0.28, 0.33, 0.29, 0.2, 0.095, 0.048], wide: 0.05, tail: 'square', dorsal: [0.34, 0.98, 0.5, 0.07], anal: [0.44, 0.98, 0.15], plume: true },
  silver: { top: [0.008, 0.055, 0.082, 0.095, 0.095, 0.082, 0.06, 0.036, 0.022], bot: [0.012, 0.055, 0.085, 0.1, 0.1, 0.085, 0.06, 0.036, 0.022], wide: 0.036, tail: 'fork', dorsal: [0.42, 0.66, 0.07, 0.03], anal: [0.62, 0.86, 0.04] },
};
export const FISH = Object.keys(S);
const order = FISH;

const along = (z) => clamp01((0.5 - z) / (0.5 - STALK)); // 0 at the nose, 1 at the tail stalk
const topAt = (f, s) => Math.max(0, spline(f.top, s)); const botAt = (f, s) => Math.max(0, spline(f.bot, s));

// ---------------------------------------------------------------------------
// Pictures: (z, y) on the fish's side to a colour. `q` is -1 on the belly, +1 on the back, past that on a fin
// ---------------------------------------------------------------------------

const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const over = (o, c, k) => { for (let i = 0; i < 3; i++) o[i] = mix(o[i], c[i], clamp01(k)); };
const band = (v, a, b, soft = 0.012) => sstep(v, a - soft, a + soft) * (1 - sstep(v, b - soft, b + soft));
const INK = rgb(0x14161e); const PALE = rgb(0xfbfaf2);

const PAINT = {
  clownfish(z, y, q, o) {
    over(o, rgb(0xf4641a), 1); over(o, rgb(0xffa23c), sstep(q, 0.1, -0.9) * 0.6);
    const bars = [[0.23 + y * y * 1.2, 0.045], [-0.02 + (0.05 - Math.min(0.05, Math.abs(y) * 0.45)) , 0.05], [-0.315, 0.028]];
    for (const [at, half] of bars) { over(o, INK, band(z, at - half - 0.022, at + half + 0.022, 0.006)); over(o, PALE, band(z, at - half, at + half, 0.006)); }
    if (Math.abs(q) > 1 || z < STALK - 0.02) over(o, INK, sstep(Math.max(Math.abs(q) - 1, 0), 0.42, 0.5) + sstep(-z, 0.555, 0.575));
  },
  tang(z, y, q, o) {
    over(o, rgb(0x1a55e6), 1); over(o, rgb(0x3f86ff), sstep(q, 0.2, -1) * 0.6);
    // The painter's palette: a black sweep from the eye along the back to the tail, with a thumb hole in it.
    const sweep = band(y + 0.02 * Math.sin(z * 9), 0.03 - (z < 0 ? 0.0 : 0), 0.19, 0.012) * band(z, -0.4, 0.34, 0.03);
    const hole = 1 - sstep(Math.hypot((z - 0.02) / 0.15, (y - 0.05) / 0.065), 0.85, 1.05);
    over(o, INK, sweep * (1 - hole)); over(o, INK, band(y - z * 0.1, -0.04, 0.05, 0.012) * band(z, -0.4, -0.12, 0.03));
    if (z < STALK + 0.03) { const w = Math.abs(y); over(o, rgb(0xffd21e), sstep(-z, 0.33 + w * 0.5, 0.36 + w * 0.5) ); over(o, INK, sstep(w, 0.15, 0.17)); }
    if (Math.abs(q) > 1 && z > STALK) over(o, INK, sstep(Math.abs(q) - 1, 0.2, 0.3) * 0.9);
  },
  yellow(z, y, q, o) { over(o, rgb(0xffd400), 1); over(o, rgb(0xfff27a), sstep(q, 0.3, -0.8) * 0.45); over(o, rgb(0xe8a800), sstep(Math.abs(q), 1, 1.5) * 0.4); over(o, PALE, band(z, -0.36, -0.31, 0.008) * band(y, -0.012, 0.012, 0.006)); },
  butterfly(z, y, q, o) {
    over(o, rgb(0xfdf6e2), 1); over(o, rgb(0xffc81a), sstep(-z + y * 0.3, 0.02, 0.24)); over(o, rgb(0xffc81a), sstep(Math.abs(q), 1.0, 1.1));
    const v = z * 0.72 + y * (y > 0.02 ? 1 : -1) * 0.9; over(o, rgb(0x6a6f88), (0.5 + 0.5 * Math.sin(v * 92)) ** 4 * band(z, -0.2, 0.24, 0.05) * 0.75 * (Math.abs(q) < 1 ? 1 : 0));
    over(o, INK, band(z - y * 0.12, 0.27, 0.335, 0.008)); if (z < STALK) over(o, INK, band(z, -0.5, -0.475, 0.006)); if (Math.abs(q) > 1) over(o, INK, sstep(Math.abs(q), 1.5, 1.56) * 0.8);
  },
  angelfish(z, y, q, o) {
    over(o, rgb(0x1f3fae), 1);
    const line = Math.sin((y - z * 0.22 + 0.4 * z * z) * 118); over(o, rgb(0xffd62a), sstep(line, 0.05, 0.5) * sstep(-z, -0.22, -0.16) * (z > STALK ? 1 : 0));
    over(o, rgb(0x7fb8ff), band(z + y * y, 0.2, 0.225, 0.006)); over(o, rgb(0x101c4a), band(z + y * y, 0.225, 0.29, 0.008) * sstep(y, -0.3, -0.2)); over(o, rgb(0x4f9cf0), band(z, 0.29, 0.31, 0.006));
    over(o, rgb(0xe8eef0), sstep(z, 0.4, 0.44)); over(o, rgb(0x16235c), band(z, 0.31, 0.4, 0.01) * band(y, 0.02, 0.1, 0.012));
    if (z < STALK) over(o, rgb(0xffb81a), 1); if (q < -1 && z > STALK) { over(o, rgb(0x14286e), 1); over(o, rgb(0x5fb0ff), 0.5 + 0.5 * Math.sin(y * 150)); }
  },
  parrotfish(z, y, q, o) {
    over(o, rgb(0x1fb8b0), 1); over(o, rgb(0x4fd8a0), sstep(q, 0.3, -0.7) * 0.7);
    const c = cells(z * 24 + 40, y * 24 + 40, 4096, 4096, 7, 0.25); over(o, rgb(0xf47a9c), (1 - sstep(c.d2 - c.d1, 0.04, 0.24)) * 0.75 * band(z, STALK, 0.24, 0.03) * (Math.abs(q) < 1 ? 1 : 0));
    over(o, rgb(0xff8a5c), sstep(z, 0.23, 0.29) * 0.85); over(o, rgb(0x14a8c0), sstep(z, 0.23, 0.27) * (band(y - z * 0.2, -0.03, -0.012, 0.005) + band(y + z * 0.25, 0.07, 0.09, 0.005) + band(y - z * 0.1, -0.09, -0.07, 0.005)));
    over(o, rgb(0xf4f0dc), sstep(z, 0.455, 0.47)); if (Math.abs(q) > 1 && z > STALK) over(o, rgb(0xff6f96), band(Math.abs(q), 1.12, 1.26, 0.03)); if (z < STALK) over(o, rgb(0xffa03c), band(Math.abs(y), 0.05, 0.1, 0.012) + band(z, -0.55, -0.53, 0.006));
  },
  snapper(z, y, q, o) {
    over(o, rgb(0xffcc1e), 1); over(o, PALE, sstep(y, -0.03, -0.1) * (q > -1 ? 0.92 : 0));
    for (const at of [0.125, 0.072, 0.018, -0.036]) { const v = y - at - z * 0.05; over(o, rgb(0x1c3f8c), band(v, -0.0125, 0.0125, 0.004) * band(z, -0.36, 0.42, 0.02) * (q < 1 ? 1 : 0)); over(o, rgb(0x5fc0ff), band(v, -0.0075, 0.0075, 0.003) * band(z, -0.36, 0.41, 0.02) * (q < 1 ? 1 : 0)); }
  },
  anthias(z, y, q, o) { over(o, rgb(0xff6a3c), 1); over(o, rgb(0xff9ab0), sstep(q, 0.2, -0.8)); over(o, rgb(0xd84ad0), band(y + (z - 0.36) * 0.22, -0.035, 0.0, 0.008) * sstep(z, 0.02, 0.2)); if (Math.abs(q) > 1 || z < STALK) over(o, rgb(0xffb428), 0.45 + 0.4 * sstep(Math.abs(y), 0.1, 0.2)); },
  damsel(z, y, q, o) { over(o, rgb(0x1f5cf0), 1); over(o, rgb(0x46c8ff), 0.35 + 0.3 * noise(z * 30, y * 30, 2)); over(o, rgb(0xffd020), sstep(-z - y * 0.1, 0.26, 0.32)); if (q < -1) over(o, rgb(0xffd020), 0.7 * sstep(-z, 0.0, 0.1)); },
  sergeant(z, y, q, o) { over(o, rgb(0xe4f2ee), 1); over(o, rgb(0xffe04a), sstep(q, 0.1, 0.8) * 0.95); for (let i = 0; i < 5; i++) over(o, INK, band(z, 0.2 - i * 0.125 - 0.028, 0.2 - i * 0.125 + 0.022, 0.008) * (z > STALK - 0.01 ? 0.92 : 0) * sstep(q, -0.95, -0.4)); if (z < STALK || Math.abs(q) > 1) over(o, rgb(0x7c8c94), 0.6); },
  idol(z, y, q, o) {
    over(o, PALE, 1); over(o, rgb(0xffd83a), sstep(-z, 0.06, 0.2)); over(o, INK, band(z - y * 0.1, 0.14, 0.31, 0.01)); over(o, INK, band(z - y * 0.05, -0.3, -0.13, 0.01)); over(o, rgb(0xff9a2a), band(z, 0.34, 0.42, 0.012) * sstep(y, 0.0, 0.025));
    if (z < STALK) { over(o, INK, 1); over(o, PALE, band(z, -0.53, -0.51, 0.006)); } if (q > 1.35) over(o, PALE, 1);
  },
  silver(z, y, q, o) { over(o, rgb(0xeaf6fb), 1); over(o, rgb(0x4f8ea8), sstep(q, 0.25, 0.7)); over(o, rgb(0xffffff), band(q, -0.1, 0.25, 0.1)); over(o, rgb(0xa8c8d4), sstep(-q, 0.4, 1) * 0.6); if (z < STALK || Math.abs(q) > 1) over(o, rgb(0x9fc4d2), 0.9); },
};
const EYE = { clownfish: [0.35, 0.04, 0.032], tang: [0.36, 0.075, 0.026], yellow: [0.33, 0.07, 0.024], butterfly: [0.31, 0.05, 0.03], angelfish: [0.35, 0.06, 0.026], parrotfish: [0.34, 0.055, 0.024], snapper: [0.37, 0.045, 0.034], anthias: [0.37, 0.03, 0.03], damsel: [0.36, 0.04, 0.034], sergeant: [0.36, 0.05, 0.032], idol: [0.27, 0.075, 0.026], silver: [0.385, 0.012, 0.03] };

function fishAtlas() {
  return sharedTexture('sea-fish', CELL * GRID, CELL * GRID, (ctx, w, h) => {
    pixels(ctx, w, h, (px, py, out) => {
      const kind = order[Math.floor(py / CELL) * GRID + Math.floor(px / CELL)];
      if (!kind) { out[0] = out[1] = out[2] = 255; return; }
      const f = S[kind];
      const z = ((px % CELL) / CELL - 0.5) * SPAN; const y = (0.5 - (py % CELL) / CELL) * SPAN;
      const s = along(z); const half = y > 0 ? topAt(f, s) : botAt(f, s); const q = y / Math.max(0.02, half);
      out[0] = out[1] = out[2] = 200;
      PAINT[kind](z, y, q, out);
      const body = Math.abs(q) <= 1.02 && z > STALK;
      let k = 1;
      if (body) {
        const c = cells(z * 34 + y * 12 + 60, y * 40 + 60, 4096, 4096, 11, 0.12); // scales
        k *= 0.95 + 0.08 * sstep(c.d1, 0.5, 0.1); k *= 1 - 0.16 * sstep(q, 0.4, 1) - 0.1 * sstep(-q, 0.6, 1);
        const gill = Math.hypot((z - 0.36) / 0.75, y); k *= 1 - 0.26 * band(gill, 0.17, 0.182, 0.006) * (z < 0.32 ? 1 : 0);
        if (z > 0.41) k *= 1 - 0.7 * band(y + 0.016 - (0.5 - z) * 0.07, -0.0045, 0.0045, 0.003);
      } else k *= 0.86 + 0.18 * Math.sin(z < STALK ? Math.atan2(y, z + 0.28) * 70 : (z * 1.0 + Math.abs(y) * 0.35) * 190); // fin rays
      for (let i = 0; i < 3; i++) out[i] *= k;
      const [ez, ey, er] = EYE[kind]; const d = Math.hypot(z - ez, y - ey) / er;
      if (d < 1.5) { over(out, INK, (1 - sstep(d, 1.1, 1.3)) * 0.7); over(out, kind === 'silver' ? PALE : rgb(0xf6d890), 1 - sstep(d, 0.92, 1.02)); over(out, rgb(0x06080c), 1 - sstep(d, 0.58, 0.68)); over(out, [255, 255, 255], 1 - sstep(Math.hypot(z - ez - er * 0.25, y - ey - er * 0.3) / er, 0.16, 0.26)); }
      for (let i = 0; i < 3; i++) out[i] = Math.max(0, Math.min(255, out[i]));
    });
  }, { wrap: false });
}

// ---------------------------------------------------------------------------
// Bodies
// ---------------------------------------------------------------------------

const templates = new Map();
/** A fish one unit long, nose at +Z, with the wave its tail beats with. `rows` and `sides` set how round it is. */
export function fishTemplate(kind, rows = 9, sides = 8) {
  const key = `${kind}:${rows}:${sides}`;
  if (templates.has(key)) return templates.get(key);
  const f = S[kind]; const sh = new Shell(); const cell = order.indexOf(kind);
  const uvOf = (z, y) => [((cell % GRID) + clamp01(z / SPAN + 0.5)) / GRID, 1 - (Math.floor(cell / GRID) + clamp01(0.5 - y / SPAN)) / GRID];
  const start = () => sh.count;
  // UVs come from where a point is, seen from the side, whatever part it belongs to.
  const lay = (from) => { for (let i = from; i < sh.count; i++) { const t = uvOf(sh.p[i * 3 + 2], sh.p[i * 3 + 1]); sh.u[i * 2] = t[0]; sh.u[i * 2 + 1] = t[1]; } };
  let from = start();
  sh.grid(rows, sides, (r, c) => {
    const s = r === 0 ? 0 : Math.pow(r / rows, 0.86); const a = (c / sides) * TAU; const z = mix(0.5, STALK, s);
    const fat = f.wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + s * 0.9)), 0.62) * (r ? 1 : 0.3); const y = Math.sin(a);
    // A fish is a lens, not a barrel: keeled at the back and belly.
    return [Math.cos(a) * fat * Math.pow(Math.abs(Math.cos(a)), 0.25), y > 0 ? y * topAt(f, s) : y * botAt(f, s), z];
  }, { wrap: true, flip: true });
  lay(from);
  const fin = (rowsF, colsF, at) => { from = start(); sh.grid(rowsF, colsF, at, { both: true }); lay(from); };
  // The tail, hinged inside the stalk.
  const reach = { round: [0.17, 0.22, 0.14], square: [0.19, 0.2, 0.17], fork: [0.21, 0.24, 0.1], moon: [0.18, 0.23, 0.13], lyre: [0.27, 0.27, 0.1] }[f.tail];
  const T = kind === 'silver' ? 2 : 4;
  fin(1 + (T > 2), T, (r, c) => { const e = (c / T) * 2 - 1; const k = r / (1 + (T > 2)); const edge = f.tail === 'round' ? mix(reach[0] + 0.05, reach[2], e * e) : mix(reach[2], reach[0], Math.abs(e) ** 1.5); return [0, e * mix(f.top[8] * 0.9, reach[1] * 0.86, k ** 0.8), STALK + 0.03 - edge * k * 1.05]; });
  const strip = (range, height, side, n) => fin(1, n, (r, c) => {
    const s = mix(range[0], range[1], c / n); const z = mix(0.5, STALK, s); const base = side > 0 ? topAt(f, s) : botAt(f, s);
    const h = height(c / n); return [0, side * (base * (r ? 1 : 0.86) + (r ? h : 0)), z - (r ? h * 0.35 : 0)];
  });
  const n = kind === 'silver' ? 1 : 5;
  if (f.plume) strip(f.dorsal, (t) => (t < 0.05 ? 0.12 : 0) + 0.34 * Math.exp(-(((t - 0.2) / 0.12) ** 2)) + 0.05, 1, 7);
  else strip(f.dorsal, (t) => mix(f.dorsal[2], f.dorsal[3], t) * Math.pow(Math.sin(Math.PI * clamp01(t * 0.86 + 0.09)), 0.55), 1, n);
  strip(f.anal, (t) => f.anal[2] * Math.pow(Math.sin(Math.PI * clamp01(t * 0.8 + 0.16)), 0.6), -1, kind === 'silver' ? 1 : 3);
  if (kind !== 'silver') {
    for (const side of [-1, 1]) {
      const y = -botAt(f, 0.36) * 0.25; const x = f.wide * 0.92;
      from = start();
      sh.grid(1, 2, (r, c) => [side * (x + r * 0.06), y + (c - 1) * mix(0.025, 0.06, r) - r * 0.02, 0.17 - r * 0.13], { both: true });
      // A pectoral takes the colour of the flank behind it.
      for (let i = from; i < sh.count; i++) { const t = uvOf(kind === 'tang' ? -0.5 : 0.1, kind === 'tang' ? 0.02 : sh.p[i * 3 + 1]); sh.u[i * 2] = t[0]; sh.u[i * 2 + 1] = t[1]; }
      const b = botAt(f, 0.42); from = start();
      sh.grid(1, 1, (r, c) => [side * (0.02 + r * 0.02), -b * 0.92 - r * 0.1, 0.12 - c * 0.07 - r * 0.07], { both: true }); lay(from);
    }
  }
  const p = Float32Array.from(sh.p); const count = p.length / 3; const amp = new Float32Array(count);
  const stiff = ['tang', 'yellow', 'butterfly', 'angelfish', 'idol'].includes(kind);
  for (let i = 0; i < count; i++) amp[i] = (stiff ? 0.05 : 0.075) * Math.pow(clamp01((0.5 - p[i * 3 + 2]) / 1.1), stiff ? 2.6 : 1.8);
  const tpl = { p, n: Float32Array.from(sh.n), u: Float32Array.from(sh.u), c: Float32Array.from(sh.c), i: Uint32Array.from(sh.i), count, amp, k: 5.2, freq: kind === 'silver' ? 13 : 7.5 };
  templates.set(key, tpl);
  return tpl;
}

export function fishMaterial(params = {}) { return standard({ map: fishAtlas(), vertexColors: true, roughness: 0.42, metalness: 0, ...params }); }

/**
 * A shoal of one species going round a long loop together: `heading` is the way it is going as the world
 * opens, `scatter` how ragged it is. The origin is the BOTTOM of the water it uses.
 */
export function reefFishSchool({ species = 'tang', count = 9, length = 0.9, radius = 4, rise = 3.5, seed = 89, heading = 0, scatter = 0.5, speed = 1 } = {}) {
  const kind = S[species] ? species : 'clownfish'; const rng = seededRandom(seed);
  const cs = Math.cos(heading); const sn = Math.sin(heading); const w = (1.5 * speed * Math.sqrt(length)) / Math.max(1.5, radius);
  const tpl = count > 60 ? fishTemplate(kind, 6, 6) : fishTemplate(kind);
  const fish = Array.from({ length: count }, () => {
    const lag = (rng() - 0.5) * (1.1 + scatter * 2.4); const q = mix(0.42, 1.08, Math.sqrt(rng())); const y = length * 0.5 + rng() * rise; const p = rng() * TAU; const bob = 0.12 + rng() * 0.2; const e = mix(0.45, 0.75, rng());
    const tone = mix(1.0, 1.22, rng());
    return {
      tpl, size: length * mix(0.8, 1.2, rng()), phase: p, beat: mix(0.85, 1.2, rng()), tint: [tone, tone, tone],
      path(t, o) {
        const a = t * w + lag + 0.09 * Math.sin(t * 0.7 + p); const lz = Math.sin(a) * radius * q; const lx = Math.cos(a) * radius * e * q;
        o[0] = lx * cs + lz * sn; o[1] = y + Math.sin(t * 0.8 + p) * bob; o[2] = -lx * sn + lz * cs;
      },
    };
  });
  const m = swarm(fish, fishMaterial(), { shadow: length >= 1.8 });
  return alive(group(m), (dt) => m.userData.update(dt), { still: reducedMotion });
}

/** Clownfish, who never leave home: each one bobs about its own small patch over the tentacles. */
export function clownfishSchool({ count = 7, radius = 2.4, height = 2.2, seed = 97, length = 0.62 } = {}) {
  const rng = seededRandom(seed); const tpl = fishTemplate('clownfish', 11, 10);
  const fish = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * TAU + rng() * 0.6; const d = radius * mix(0.35, 0.95, rng()); const cx = Math.sin(a) * d; const cz = Math.cos(a) * d; const cy = height * mix(0.62, 1.35, rng());
    const r = mix(0.3, 0.62, rng()) * Math.min(1.4, radius * 0.4); const v = mix(0.55, 0.95, rng()) * (rng() < 0.5 ? -1 : 1); const p = rng() * TAU;
    return {
      tpl, size: length * (i ? mix(0.62, 1.05, rng()) : 1.3), phase: p, beat: mix(1, 1.5, rng()),
      path(t, o) { const b = t * v + p; o[0] = cx + Math.cos(b) * r + Math.sin(b * 0.37) * 0.2; o[1] = cy + Math.sin(b * 1.7) * 0.22; o[2] = cz + Math.sin(b) * r * 0.8; },
    };
  });
  const m = swarm(fish, fishMaterial(), {});
  return alive(group(m), (dt) => m.userData.update(dt), { still: reducedMotion, far: 120 });
}

/**
 * Hundreds of small silver fish turning as one. The ball leans and stretches round a slow loop, and every
 * fish keeps its own place in it, so the whole flank flashes together when it turns.
 */
export function silverSchool({ count = 340, length = 1.05, radius = 9, height = 12, loop = 11, seed = 131 } = {}) {
  const rng = seededRandom(seed); const tpl = fishTemplate('silver', 5, 5);
  const fish = Array.from({ length: count }, (_, i) => {
    const f = (i + 0.5) / count; const u = f * TAU * 1.0 + (rng() - 0.5) * 0.3; const tube = Math.sqrt(rng()); const v = rng() * TAU; const p = rng() * TAU; const lag = (rng() - 0.5) * 0.12;
    return {
      tpl, size: length * mix(0.85, 1.15, rng()), phase: p, beat: mix(0.9, 1.15, rng()),
      path(t, o) {
        // A ring of fish chasing itself, fat on one side and drawn thin on the other, tipping as it goes.
        const a = u + t * 0.42 + lag; const swell = 0.76 + 0.24 * Math.sin(a - t * 0.23); const thick = radius * 0.34 * tube * swell;
        const R = radius + Math.cos(v) * thick + Math.sin(t * 0.31) * 0.8; const cx = Math.cos(t * 0.07) * loop * 0.5; const cz = Math.sin(t * 0.07) * loop * 0.5;
        o[0] = cx + Math.sin(a) * R; o[2] = cz + Math.cos(a) * R; o[1] = height + Math.sin(v) * thick * 0.8 + Math.sin(a * 2 + t * 0.19) * radius * 0.22 + Math.sin(a + 1) * radius * 0.2;
      },
    };
  });
  const m = swarm(fish, fishMaterial({ roughness: 0.24, emissive: 0x6fa0b4, emissiveIntensity: 0.4 }), {});
  return alive(group(m), (dt) => m.userData.update(dt), { still: reducedMotion });
}

/** One big fish of any species, for beside a path. */
export function reefFish({ species = 'parrotfish', length = 2.4, radius = 3, height = 3, seed = 137 } = {}) {
  const kind = S[species] ? species : 'parrotfish'; const tpl = fishTemplate(kind, 14, 14); const p = seed % 7;
  const m = swarm([{ tpl, size: length, phase: p, beat: 0.7, path(t, o) { const a = t * 0.9 / Math.max(1, radius) + p; o[0] = Math.cos(a) * radius; o[1] = height + Math.sin(t * 0.5 + p) * 0.35; o[2] = Math.sin(a) * radius * 0.7; } }], fishMaterial(), { shadow: true });
  return alive(group(m), (dt) => m.userData.update(dt), { still: reducedMotion });
}
