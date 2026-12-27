import * as THREE from 'three';
import { group, mesh, seededRandom, standard } from '../../PropKit.js';
import { Sculpt, curveP, ellipsoidP, polygonize, sphereP } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { Shell, TAU, TILE, alive, bent, cells, clamp01, coralMaterial, curve, fbm, jitter, lin, living, mix, mix3, mul3, noise, pixels, sharedTexture, spline, sstep, stand, tileNoise } from './kit.js';

// The big animals and the ones that sit still. Everything faces +Z. A swimming one is laid down once in
// each of a few poses and then swims through them (living, bent), and one with a `circuit` goes round it
// inside its own object, whose root never moves.

const still = reducedMotion;
const between = (rng, a, b) => a + rng() * (b - a);

/**
 * A fin or a flipper: a closed blade between a leading and a trailing edge that meet at the tip, thickest a
 * third of the way back. The edges are control points, root first.
 */
function blade(sh, lead, trail, thick, normal, { rows = 9, chord = 6, color, project = null, uv = null } = {}) {
  const L = curve(lead, 1, rows).P; const T = curve(trail, 1, rows).P; const m = chord * 2;
  // Row 0 is the root drawn in to a point, so the end inside the body is closed too.
  const at = (r, c) => {
    const f = c <= chord ? c / chord : 2 - c / chord; const side = c <= chord ? 1 : -1; const g = 0.5 - 0.5 * Math.cos(f * Math.PI);
    const t = thick * (1 - 0.86 * (r / rows)) * Math.pow(Math.sin(Math.PI * Math.pow(clamp01(g), 0.62)), 0.8) * side * (r === rows ? 0 : 1);
    return [0, 1, 2].map((i) => mix(L[r][i], T[r][i], g) + normal[i] * t);
  };
  const back = (r) => Math.max(0, r - 1);
  sh.grid(rows + 1, m, (r, c) => (r ? at(r - 1, c) : [0, 1, 2].map((i) => (L[0][i] + T[0][i]) / 2)), {
    wrap: true, flip: 'auto', project, uv: uv && ((r, c, f) => uv(back(r), c, f)), color: color && ((r, c, x, y, z, nx, ny, nz) => color(back(r) / rows, c <= chord ? c / chord : 2 - c / chord, x, y, z, nx, ny, nz)),
  });
}
/** A body laid along Z from stations { z, w, up, dn, y, x }: rounder than an ellipse by `round`, one smooth closed skin. */
function hull(sh, stations, { rows = 40, sides = 24, round = 1, color, project = null } = {}) {
  const get = (k) => stations.map((s) => s[k] ?? 0); const Z = get('z'); const W = get('w'); const U = get('up'); const D = get('dn'); const Y = get('y'); const X = get('x');
  const at = (r, c) => {
    const s = r / rows; const a = (c / sides) * TAU; const cx = Math.cos(a); const sy = Math.sin(a);
    const w = Math.max(0, spline(W, s)); const h = Math.max(0, spline(sy > 0 ? U : D, s));
    return [spline(X, s) + Math.sign(cx) * Math.pow(Math.abs(cx), round) * w, spline(Y, s) + Math.sign(sy) * Math.pow(Math.abs(sy), round) * h, spline(Z, s)];
  };
  sh.grid(rows, sides, at, { wrap: true, flip: 'auto', color, project });
  return (s, a) => at(s * rows, (a / TAU) * sides);
}
const circuitOf = (radius, speed, tilt = 0) => (root, inner, time) => {
  const a = time * (speed / Math.max(1, radius));
  inner.position.set(Math.cos(a) * radius - radius, Math.sin(time * 0.35) * 0.5, Math.sin(a) * radius * 0.8);
  // Heading along the tangent, leaning into the turn.
  inner.rotation.set(0, Math.atan2(-Math.sin(a), Math.cos(a) * 0.8), -tilt, 'YXZ');
};

// ---------------------------------------------------------------------------
// Reef shark
// ---------------------------------------------------------------------------

function sharkSkin() {
  return sharedTexture('sea-shark', 1024, 512, (ctx, w, h) => {
    const n = tileNoise(141); const m = tileNoise(149);
    pixels(ctx, w, h, (x, y, out) => {
      const z = (x / w) * 9.4 - 4.9; const Y = 1.6 - (y / h) * 3.2; // feet from the body's own centre line
      const wav = (n(x / 40, y / 40, 64, 64) - 0.5) * 0.12 + Math.sin(z * 2.2 + 0.6) * 0.05;
      // Grey over white with a hard line between them, dropping under the eye and lifting over the pectoral.
      const line = -0.12 + 0.1 * Math.exp(-(((z - 1.2) / 0.8) ** 2)) - 0.1 * sstep(z, 2.4, 3.4) + 0.12 * sstep(-z, 1.4, 3.2);
      const white = 1 - sstep(Y - line + wav, -0.045, 0.045);
      const fleck = 0.94 + (m(x / 5, y / 5, 256, 128) - 0.5) * 0.13 + (n(x / 60, y / 30, 32, 32) - 0.5) * 0.14;
      let k = mix(fleck, 1, white * 0.6) * (0.84 + 0.16 * clamp01(1 - Y)); let r = mix(126, 255, white); let g = mix(134, 254, white); let b = mix(136, 246, white);
      r *= k; g *= k; b *= k; k = 1;
      for (let i = 0; i < 5; i++) { // gill slits
        const gz = 2.18 - i * 0.17 + Y * 0.13; const d = Math.abs(z - gz); const on = (1 - sstep(Math.abs(Y - 0.02), 0.2 - i * 0.012, 0.27)); k *= 1 - 0.75 * (1 - sstep(d, 0.012, 0.034)) * on; k += 0.12 * (1 - sstep(Math.abs(z - gz - 0.045), 0.01, 0.03)) * on;
      }
      k *= 1 - 0.22 * (1 - sstep(Math.abs(Y - 0.06), 0.004, 0.02)) * sstep(z, -3.4, -2.6) * sstep(-z, -1.7, -1.3); // the line along its side
      out[0] = clamp01((r * k) / 255) * 255; out[1] = clamp01((g * k) / 255) * 255; out[2] = clamp01((b * k) / 255) * 255;
    });
  }, { wrap: false });
}

export function reefShark({ length = 8.5, seed = 5, back = 0x76786f, belly = 0xf8f5ea, circuit = 0, speed = 3.2 } = {}) {
  const AXIS = 1.3; const own = back !== 0x76786f ? lin(back).map((v, i) => v / lin(0x76786f)[i]) : [1, 1, 1];
  const project = (x, y, z) => [(z + 4.9) / 9.4, 0.5 + (y - AXIS) / 3.2];
  const pale = lin(belly).map((v, i) => v / lin(0xf8f5ea)[i]);
  // Fins take plain back, or plain belly, from the same painting.
  const plain = (r, c) => [(-1.4 + c * 0.05 + 4.9) / 9.4, 0.5 + (0.3 + r * 0.02) / 3.2]; const plainWhite = (r, c) => [(0.4 + c * 0.05 + 4.9) / 9.4, 0.5 - (0.5 + r * 0.01) / 3.2];
  const wave = (z) => 0.36 * Math.pow(clamp01((3.4 - z) / 7.6), 2.1) + 0.02;
  const build = (phase) => {
    const sh = new Shell((x, y, z) => { const k = wave(z); const a = phase + z * 0.86; return [x + k * Math.sin(a), y, z]; });
    const tone = () => own;
    const skin = hull(sh, [
      { z: 4.12, w: 0.0, up: 0.0, dn: 0.0, y: AXIS + 0.02 }, { z: 4.0, w: 0.31, up: 0.17, dn: 0.13, y: AXIS + 0.02 }, { z: 3.6, w: 0.48, up: 0.32, dn: 0.25, y: AXIS + 0.02 }, { z: 2.95, w: 0.57, up: 0.44, dn: 0.4, y: AXIS },
      { z: 2.2, w: 0.66, up: 0.6, dn: 0.53, y: AXIS }, { z: 1.3, w: 0.72, up: 0.74, dn: 0.62, y: AXIS }, { z: 0.3, w: 0.7, up: 0.76, dn: 0.62, y: AXIS }, { z: -0.75, w: 0.56, up: 0.62, dn: 0.52, y: AXIS },
      { z: -1.75, w: 0.37, up: 0.42, dn: 0.36, y: AXIS + 0.02 }, { z: -2.6, w: 0.2, up: 0.25, dn: 0.21, y: AXIS + 0.04 }, { z: -3.2, w: 0.115, up: 0.17, dn: 0.14, y: AXIS + 0.06 }, { z: -3.5, w: 0.06, up: 0.14, dn: 0.12, y: AXIS + 0.08 }, { z: -3.62, w: 0, up: 0.02, dn: 0.02, y: AXIS + 0.09 },
    ], { rows: 58, sides: 30, round: 0.92, project, color: tone });
    const finTone = (t, f) => mul3(own, 1.04 - 0.62 * sstep(t, 0.74, 1) - 0.2 * sstep(f, 0.8, 1));
    const upright = { uv: plain, color: finTone };
    // First dorsal: tall, swept, its back edge hollowed.
    blade(sh, [[0, AXIS + 0.58, 1.12], [0, AXIS + 1.1, 0.62], [0, AXIS + 1.66, 0.02], [0, AXIS + 2.0, -0.62]], [[0, AXIS + 0.58, -0.5], [0, AXIS + 0.94, -0.42], [0, AXIS + 1.42, -0.42], [0, AXIS + 2.0, -0.62]], 0.12, [1, 0, 0], { rows: 12, ...upright });
    blade(sh, [[0, AXIS + 0.34, -1.72], [0, AXIS + 0.56, -1.98], [0, AXIS + 0.66, -2.26]], [[0, AXIS + 0.26, -2.18], [0, AXIS + 0.44, -2.2], [0, AXIS + 0.66, -2.26]], 0.05, [1, 0, 0], { rows: 6, ...upright });
    blade(sh, [[0, AXIS - 0.28, -1.86], [0, AXIS - 0.54, -2.08], [0, AXIS - 0.68, -2.38]], [[0, AXIS - 0.2, -2.26], [0, AXIS - 0.4, -2.26], [0, AXIS - 0.68, -2.38]], 0.05, [1, 0, 0], { rows: 6, ...upright });
    // The tail: the upper lobe half as long again as the lower, or it is a tuna.
    blade(sh, [[0, AXIS + 0.02, -3.0], [0, AXIS + 0.44, -3.46], [0, AXIS + 1.06, -4.04], [0, AXIS + 1.62, -4.66]], [[0, AXIS + 0.0, -3.58], [0, AXIS + 0.22, -3.76], [0, AXIS + 0.82, -4.16], [0, AXIS + 1.62, -4.66]], 0.085, [1, 0, 0], { rows: 12, ...upright });
    blade(sh, [[0, AXIS + 0.14, -3.04], [0, AXIS - 0.24, -3.46], [0, AXIS - 0.58, -3.76], [0, AXIS - 0.86, -4.1]], [[0, AXIS + 0.12, -3.6], [0, AXIS - 0.04, -3.72], [0, AXIS - 0.42, -3.86], [0, AXIS - 0.86, -4.1]], 0.075, [1, 0, 0], { rows: 9, ...upright });
    for (const s of [-1, 1]) {
      const under = { uv: (r, c) => (c > 6 || c === 0 ? plainWhite(r, c) : plain(r, c)), color: (t, f, x, y, z, nx, ny) => (ny < 0 ? mul3(pale, 1 - 0.75 * sstep(t, 0.86, 1)) : finTone(t, f)) };
      // Pectorals held out and a little down like wings: it cannot stop, so it is always flying.
      blade(sh, [[s * 0.46, AXIS - 0.26, 1.72], [s * 1.1, AXIS - 0.44, 1.3], [s * 1.86, AXIS - 0.68, 0.62], [s * 2.42, AXIS - 0.9, -0.18]], [[s * 0.46, AXIS - 0.3, 0.72], [s * 0.96, AXIS - 0.46, 0.5], [s * 1.66, AXIS - 0.68, 0.14], [s * 2.42, AXIS - 0.9, -0.18]], 0.085, [s * 0.28, 0.96, 0], { rows: 12, ...under });
      blade(sh, [[s * 0.2, AXIS - 0.36, -0.92], [s * 0.5, AXIS - 0.54, -1.2], [s * 0.68, AXIS - 0.64, -1.52]], [[s * 0.16, AXIS - 0.3, -1.4], [s * 0.36, AXIS - 0.44, -1.5], [s * 0.68, AXIS - 0.64, -1.52]], 0.045, [s * 0.4, 0.9, 0], { rows: 6, ...under });
      // The eye: a gold ring round a slit, set in the flank behind the snout.
      const e = skin(0.215, s > 0 ? 0.24 : Math.PI - 0.24);
      sh.ball(e[0] - s * 0.018, e[1], e[2], 0.05, 0.078, 0.082, { segments: 14, rows: 9, tile: TILE.plain, color: (r, c, x, y, z) => { const d = Math.hypot((y - e[1]) / 0.078, (z - e[2]) / 0.082); return Math.abs(z - e[2]) < 0.02 && d < 0.75 ? [0.005, 0.005, 0.008] : d < 0.82 ? [0.62, 0.55, 0.3] : [0.03, 0.03, 0.03]; } });
      const nose = skin(0.095, s > 0 ? -0.62 : Math.PI + 0.62); sh.ball(nose[0], nose[1], nose[2], 0.035, 0.02, 0.04, { segments: 8, rows: 4, color: () => [0.02, 0.02, 0.02] });
    }
    // The mouth: a wide dark bow under the snout, with a row of small teeth along each edge of it.
    const N = 26; const lip = (i, z) => { const a = -Math.PI / 2 + mix(-0.98, 0.98, i / N); const zz = 3.44 - 0.62 * Math.pow(Math.abs(i / N * 2 - 1), 1.8) + z; const s = findStation(skin, zz); const q = skin(s, a); return [q[0], q[1] - 0.012, q[2]]; };
    sh.grid(2, N, (r, c) => lip(c, (r - 1) * 0.05 * (1 - Math.abs(c / N * 2 - 1) ** 3)), { both: true, color: (r) => (r === 1 ? [0.02, 0.008, 0.008] : [0.3, 0.1, 0.09]) });
    for (let i = 2; i < N - 1; i++) { const q = lip(i, 0.045); sh.tube([q, [q[0], q[1] - 0.06, q[2] - 0.012]], [0.019, 0], { sides: 3, tile: TILE.plain, tip: 0, root: true, color: () => [1.2, 1.18, 1.08] }); }
    return sh;
  };
  const map = sharkSkin();
  const m = living(build, standard({ map, vertexColors: true, roughness: 0.5, metalness: 0 }), { freq: 2.4 * (circuit ? speed / 3.2 : 0.8), harmonics: 1, samples: 6, phase: seed });
  const inner = group(m); inner.scale.setScalar(length / 8.5);
  const go = circuit ? circuitOf(circuit, speed, 0.12) : null; const root = group(inner);
  if (go) go(root, inner, seed * 3);
  return alive(root, (dt, time) => { m.userData.pose(time); if (go) go(root, inner, time + seed * 3); }, { still });
}
/** The fraction along a hull at which it reaches `z`, by halving. */
function findStation(skin, z) { let a = 0; let b = 0.6; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (skin(m, 0)[2] > z) a = m; else b = m; } return a; }

// ---------------------------------------------------------------------------
// Moray
// ---------------------------------------------------------------------------

export function morayEel({ length = 6, seed = 11, skin = 0xc7a24e, gape = 0.42 } = {}) {
  const hide = lin(skin); const pale = mix3(hide, [0.95, 0.9, 0.62], 0.42); const dark = mul3(hide, 0.34); const gum = lin(0xd98a8a); const throat = lin(0x4a1518);
  const spine = [[-0.85, 0.42, -2.7], [-0.55, 0.5, -1.8], [-0.22, 0.66, -0.9], [0.06, 0.94, 0], [0.2, 1.32, 0.85], [0.18, 1.68, 1.55], [0.1, 1.94, 2.15]];
  const girth = [0.16, 0.34, 0.45, 0.48, 0.45, 0.4, 0.37];
  const H = [0.08, 2.0, 2.3]; // where the head begins
  const s = new Sculpt(0.052);
  s.add(curveP(spine, girth, 40), hide);
  // A moray's skull is deep behind the eyes with jaw muscle and narrows to a blunt blade.
  s.add(ellipsoidP([H[0], H[1] + 0.12, H[2] + 0.12], [0.36, 0.42, 0.62], [-0.2, 0, 0]), hide, { k: 0.3 });
  s.add(curveP([[H[0], H[1] + 0.13, H[2] + 0.3], [H[0], H[1] + 0.2, H[2] + 0.85], [H[0], H[1] + 0.19, H[2] + 1.32]], [0.29, 0.2, 0.115]), hide, { k: 0.2 });
  const drop = Math.sin(gape); const jaw = [[H[0], H[1] - 0.08, H[2] + 0.16], [H[0], H[1] - 0.16 - drop * 0.42, H[2] + 0.68], [H[0], H[1] - 0.12 - drop * 0.86, H[2] + 1.16]];
  s.add(curveP(jaw, [0.23, 0.145, 0.085]), hide, { k: 0.12 });
  // The mouth itself, opened between the two and running back into the throat.
  s.sub(curveP([[H[0], H[1] + 0.02, H[2] - 0.05], [H[0], H[1] + 0.0 - drop * 0.12, H[2] + 0.45], [H[0], H[1] + 0.0 - drop * 0.34, H[2] + 1.2]], [0.07, 0.115, 0.13]), gum, { k: 0.05, ck: 0.06 });
  for (const q of [-1, 1]) {
    s.add(sphereP([H[0] + q * 0.165, H[1] + 0.27, H[2] + 0.78], 0.075), hide, { k: 0.07 });
    s.add(curveP([[H[0] + q * 0.06, H[1] + 0.25, H[2] + 1.36], [H[0] + q * 0.08, H[1] + 0.31, H[2] + 1.45]], [0.03, 0.022]), pale, { k: 0.03 });
    s.sub(sphereP([H[0] + q * 0.36, H[1] - 0.05, H[2] - 0.12], 0.055), dark, { k: 0.05 }); // the one round gill hole
  }
  const geo = polygonize(s, {
    uvScale: 2.2,
    tint: (x, y, z, nx, ny, nz, c) => {
      if (c[0] > c[1] * 1.5) { const deep = sstep(H[2] + 0.75 - z, 0, 0.7); for (let i = 0; i < 3; i++) c[i] = mix(c[i], throat[i], deep); return; }
      // Leopard blotches over the back, gone on the pale throat.
      const spot = sstep(fbm(x * 3.4 + seed, y * 3.4, z * 3.4), 0.06, 0.2) * 0.6 + sstep(noise(x * 9, y * 9, z * 9 + seed), 0.25, 0.5) * 0.3; const under = clamp01(-ny * 1.1 - 0.05) * 0.8;
      for (let i = 0; i < 3; i++) c[i] = mix(mix(c[i], dark[i], spot), pale[i], under);
    },
  });
  const extra = new Shell();
  // One fin all the way down the back: a moray has no others.
  const S = curve(spine, girth, 34);
  extra.grid(3, 34, (r, c) => { const p = S.P[c]; const R = S.R[c]; const u = c / 34; const h = R * 0.8 + (r / 3) * (0.07 + 0.36 * Math.sin(Math.min(1, u * 1.08 + 0.05) * Math.PI)); return [p[0], p[1] + h, p[2] - (r / 3) * 0.16]; }, { both: true, tile: TILE.plain, color: (r, c) => mix3(mul3(hide, 0.62 + 0.14 * (c % 2)), pale, r === 3 ? 0.8 : 0.1) });
  const eye = (q) => { const c = [H[0] + q * 0.205, H[1] + 0.285, H[2] + 0.8]; extra.ball(c[0], c[1], c[2], 0.05, 0.058, 0.058, { segments: 12, rows: 8, color: (r, k, x, y, z) => { const d = Math.hypot(y - c[1], z - c[2]) / 0.058; return d < 0.5 ? [0.004, 0.004, 0.01] : d < 0.92 ? [0.9, 0.86, 0.62] : [0.02, 0.02, 0.02]; } }); };
  eye(-1); eye(1);
  const teeth = (row, sign, n, x0, z0, z1) => { for (let i = 0; i < n; i++) for (const q of [-1, 1]) { const t = i / (n - 1); const z = mix(z0, z1, t); const p = row(t); extra.tube([[p[0] + q * mix(x0, 0.035, t * t), p[1], z], [p[0] + q * mix(x0, 0.03, t * t) * 0.9, p[1] + sign * mix(0.07, 0.12, t), z - 0.02]], [0.018, 0], { sides: 4, tip: 0, tile: TILE.plain, color: () => [1.1, 1.08, 0.96] }); } };
  teeth((t) => [H[0], H[1] + 0.06 + 0.035 * t, 0], -1, 8, 0.15, H[2] + 0.55, H[2] + 1.3);
  teeth((t) => [H[0], H[1] - 0.075 - drop * mix(0.3, 0.86, t), 0], 1, 7, 0.11, H[2] + 0.55, H[2] + 1.14);
  // It breathes by opening and closing its mouth, and sways where it is not held by the rock.
  const hinge = [H[1] - 0.02, H[2] + 0.12];
  const bend = (x, y, z, a, o) => {
    const line = H[1] + 0.0 - drop * mix(0, 0.36, clamp01((z - hinge[1]) / 1.1)); const inJaw = sstep(z, hinge[1], hinge[1] + 0.35) * sstep(line - y, -0.02, 0.06);
    if (inJaw > 0) { const w = inJaw * (0.13 * Math.sin(a * 1) - 0.03); const dy = y - hinge[0]; const dz = z - hinge[1]; y = hinge[0] + dy * Math.cos(w) - dz * Math.sin(w); z = hinge[1] + dy * Math.sin(w) + dz * Math.cos(w); }
    const f = sstep(z, -1.2, 3.4); o[0] = x + f * 0.24 * Math.sin(a + 0.8 - z * 0.35); o[1] = y + f * 0.05 * Math.sin(a * 2); o[2] = z;
  };
  const opts = { freq: 1.25, samples: 8, phase: seed };
  const body = bent(geo, bend, standard({ vertexColors: true, roughness: 0.42, metalness: 0 }), opts);
  const bits = bent(extra.geometry(), bend, coralMaterial({ bumpScale: 0.3, roughness: 0.4 }), opts);
  const root = group(body, bits); const inner = group(...root.children); inner.scale.setScalar(length / 6);
  return alive(group(inner), (dt, time) => { body.userData.pose(time); bits.userData.pose(time); }, { still, far: 130 });
}

// ---------------------------------------------------------------------------
// Octopus
// ---------------------------------------------------------------------------

export function octopus({ span = 6.5, seed = 17, skin = 0xb08b63 } = {}) {
  const rng = seededRandom(seed); const hide = lin(skin); const pale = mix3(hide, [1, 0.88, 0.74], 0.5); const deep = mul3(hide, 0.4); const rust = mix3(hide, lin(0xa8401c), 0.55);
  const s = new Sculpt(0.062);
  // The head in front with the eyes on it, and the great soft bag of the mantle behind and above.
  s.add(ellipsoidP([0, 0.72, 0.1], [0.52, 0.5, 0.56]), hide);
  s.add(curveP([[0, 0.86, -0.1], [0, 1.3, -0.52], [0, 1.58, -1.1], [0, 1.46, -1.66]], [0.42, 0.62, 0.66, 0.36]), hide, { k: 0.34 });
  for (const q of [-1, 1]) { s.add(ellipsoidP([q * 0.36, 1.14, 0.26], [0.21, 0.25, 0.25]), hide, { k: 0.16 }); s.add(curveP([[q * 0.26, 1.38, 0.2], [q * 0.34, 1.5, 0.3]], [0.07, 0.03]), rust, { k: 0.08 }); }
  s.add(curveP([[0.34, 0.86, -0.4], [0.56, 0.78, -0.34], [0.72, 0.72, -0.2]], [0.17, 0.13, 0.11]), pale, { k: 0.1 }); // the siphon
  // Eight arms, each doing something of its own.
  const arms = []; const L = 2.75;
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU + (rng() - 0.5) * 0.16; const curl = (i % 2 ? 1 : -1) * between(rng, 0.7, 1.9); const lift = i === 0 || i === 7 ? between(rng, 0.5, 0.75) : between(rng, 0.05, 0.3); const reach = L * between(rng, 0.92, 1.12);
    const P = []; let x = Math.sin(a) * 0.34; let z = Math.cos(a) * 0.34; let b = a; const n = 9;
    for (let k = 0; k <= n; k++) {
      const t = k / n; const y = mix(0.56, 0.13, sstep(t, 0, 0.3)) + lift * Math.sin(clamp01((t - 0.3) / 0.7) * Math.PI * 0.9) * (t > 0.3 ? 1 : 0);
      P.push([x, y, z]); const step = reach / n; b += (curl * (t > 0.35 ? 2.1 : 0.35)) / n; x += Math.sin(b) * step; z += Math.cos(b) * step;
    }
    const R = P.map((_, k) => mix(0.24, 0.028, Math.pow(k / n, 0.72))); const c = curve(P, R, 46);
    arms.push(c); s.add(curveP(P, R, 46), hide, { k: 0.14 });
  }
  // The web that joins them at the root, which is what makes it an octopus and not a spider.
  for (let i = 0; i < 8; i++) {
    const A = arms[i].P; const B = arms[(i + 1) % 8].P; const mid = (k, dy) => [(A[k][0] + B[k][0]) / 2, Math.max(0.1, (A[k][1] + B[k][1]) / 2 + dy), (A[k][2] + B[k][2]) / 2];
    s.add(curveP([A[3], mid(5, -0.02), B[3]], [0.12, 0.09, 0.12]), pale, { k: 0.2 }); s.add(curveP([A[8], mid(9, -0.06), B[8]], [0.07, 0.045, 0.07]), pale, { k: 0.2 }); s.add(curveP([A[12], mid(11, -0.08), B[12]], [0.05, 0.03, 0.05]), pale, { k: 0.16 });
  }
  s.map((d, x, y, z) => d - 0.022 * sstep(noise(x * 5.2, y * 5.2, z * 5.2 + seed), 0.15, 0.6) * sstep(y, 0.3, 0.7), [-1.2, 0.3, -2.6, 1.2, 2.6, 1.2]);
  const geo = polygonize(s, {
    uvScale: 1.6,
    tint: (x, y, z, nx, ny, nz, c) => {
      const under = clamp01(-ny * 1.4 - 0.1); const blot = sstep(fbm(x * 1.7 + seed, y * 1.7, z * 1.7), -0.05, 0.28); const fine = noise(x * 11, y * 11, z * 11); const vein = 1 - sstep(Math.abs(noise(x * 4.4 - seed, y * 4.4, z * 4.4)), 0.02, 0.13);
      for (let i = 0; i < 3; i++) { let v = mix(c[i], rust[i], blot * 0.72); v = mix(v, deep[i], vein * 0.42); v *= 1 + fine * 0.13; c[i] = mix(v, pale[i], under * 0.85); }
    },
  });
  const extra = new Shell();
  for (const q of [-1, 1]) {
    const c = [q * 0.475, 1.17, 0.33]; const out = [q * 0.84, 0.1, 0.53]; const m = stand(c, out, 1, 0);
    // Gold, with the bar an octopus has instead of a round pupil, and it keeps that bar level however it lies.
    extra.grid(10, 20, (r, k) => { if (r === 10) return [0, -0.03, 0]; const p = (r / 9) * 1.9; const a = (k / 20) * TAU; return [Math.cos(a) * Math.sin(p) * 0.135, Math.cos(p) * 0.1, Math.sin(a) * Math.sin(p) * 0.135]; }, {
      wrap: true, matrix: m, color: (r, k, x, y, z) => { const h = Math.hypot(x - c[0], z - c[2]) * Math.sign((x - c[0]) * out[2] - (z - c[2]) * out[0]); const v = y - c[1]; return r > 7 ? [0.02, 0.01, 0.01] : Math.abs(v) < 0.026 && Math.abs(h) < 0.088 ? [0.004, 0.003, 0.006] : mix3([0.95, 0.66, 0.16], [0.5, 0.2, 0.05], sstep(r, 3, 7)); },
    });
  }
  for (const arm of arms) for (let k = 7; k < 44; k += 1.6) for (const q of [-1, 1]) {
    const i = Math.floor(k); const p = arm.P[i]; const n = arm.P[i + 1]; const r = arm.R[i]; if (r < 0.03) continue; const tx = n[0] - p[0]; const tz = n[2] - p[2]; const l = Math.hypot(tx, tz) || 1; const o = q * r * 0.52;
    extra.lathe([[0, -0.012], [r * 0.24, 0.012], [r * 0.34, 0.03], [r * 0.38, -0.01], [0, -0.04]], 7, { matrix: new THREE.Matrix4().compose(new THREE.Vector3(p[0] + (-tz / l) * o, p[1] - r * 0.83, p[2] + (tx / l) * o), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new THREE.Vector3(1, 1, 1)), tile: TILE.plain, color: (row) => (row === 0 ? mul3(pale, 0.4) : mul3(pale, 1.05)) });
  }
  const bend = (x, y, z, a, o) => {
    const r = Math.hypot(x, z + (z < -0.4 && y > 0.7 ? 2 : 0)); const bag = sstep(y, 0.75, 1.3) * sstep(-z, -0.1, 0.8); const far = y < 1 || z > 0.2 ? sstep(r, 0.6, 3) * (1 - bag) : 0; const g = Math.atan2(x, z);
    // The mantle fills and empties; the arms never stop feeling about.
    const breath = 1 + bag * 0.055 * Math.sin(a * 2); const t = far * 0.17 * Math.sin(a + g * 2 - r * 0.9); const lift = far * 0.11 * (1 + Math.sin(a * 1 + g * 3 - r * 1.1)) * sstep(r, 1, 2.6);
    const X = x * breath; const Z = (z + 0.9 * bag) * breath - 0.9 * bag; o[0] = X * Math.cos(t) + Z * Math.sin(t); o[1] = (y - 1.3 * bag) * breath + 1.3 * bag + lift; o[2] = Z * Math.cos(t) - X * Math.sin(t);
  };
  const opts = { freq: 1.05, phase: seed, every: 2 };
  const body = bent(geo, bend, standard({ vertexColors: true, roughness: 0.62, metalness: 0 }), opts);
  const bits = bent(extra.geometry(), bend, coralMaterial({ bumpScale: 0.2, roughness: 0.35 }), opts);
  const inner = group(body, bits); inner.scale.setScalar(span / 6.5);
  return alive(group(inner), (dt, time) => { body.userData.pose(time); bits.userData.pose(time); }, { still, far: 110 });
}

// ---------------------------------------------------------------------------
// Green turtle
// ---------------------------------------------------------------------------

function turtleSkin() {
  // Left half: the shell seen from above (nose to the top). Right half: the scales of its head and flippers.
  return sharedTexture('sea-turtle-skin', 1024, 512, (ctx, w, h) => {
    const n = tileNoise(151); const m = tileNoise(157);
    const seeds = []; // the scutes: five down the middle, four pairs beside them, and the small ones round the rim
    for (let i = 0; i < 5; i++) seeds.push([0, -0.74 + i * 0.37, 1]);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) seeds.push([s * 0.5, -0.52 + i * 0.36, 1]);
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU; seeds.push([Math.sin(a) * 0.985, Math.cos(a) * 0.985, 0]); }
    pixels(ctx, w, h, (x, y, out) => {
      const fine = (n(x / 6, y / 6, 128, 128) - 0.5);
      if (x < w / 2) {
        const u = (x / (w / 2)) * 2.2 - 1.1; const v = 1.1 - (y / h) * 2.2; let d1 = 9; let d2 = 9; let who = null;
        for (const s of seeds) { const d = Math.hypot((u - s[0]) * (s[2] ? 0.9 : 1.6), v - s[1]) + (s[2] ? 0 : 0.12); if (d < d1) { d2 = d1; d1 = d; who = s; } else if (d < d2) d2 = d; }
        const a = Math.atan2(v - who[1], u - who[0]); const ray = 0.5 + 0.5 * Math.sin(a * 15 + (m(u * 9 + 9, v * 9 + 9, 64, 64) - 0.5) * 5 + who[0] * 9); const edge = sstep(d2 - d1, 0.012, 0.05);
        const k = 0.55 + 0.45 * ray * sstep(d1, 0.02, 0.14) + fine * 0.2; out[0] = mix(238, mix(96, 206, k), edge); out[1] = mix(222, mix(62, 158, k), edge); out[2] = mix(166, mix(30, 72, k), edge);
      } else {
        const u = (x - w / 2) / (w / 2); const v = y / h; const c = cells(u * 15, v * 15, 15, 15, 161, 0.7); const edge = sstep(c.d2 - c.d1, 0.05, 0.2); const k = 0.85 + c.id * 0.16 + fine * 0.16;
        out[0] = mix(240, 104 * k, edge); out[1] = mix(228, 92 * k, edge); out[2] = mix(182, 62 * k, edge);
      }
      for (let i = 0; i < 3; i++) out[i] = Math.max(0, Math.min(255, out[i]));
    });
  }, { wrap: false });
}

export function greenTurtle({ length = 3.6, seed = 163, circuit = 0, speed = 2.1 } = {}) {
  // `length` is the shell's. Lengths below are in shells: 1 long, 0.8 wide.
  const cream = lin(0xf3e6bd); const top = (x, y, z) => [0.25 + x / 0.8 / 1.1 * 0.25 * 1, 0.5 + (z / 0.5) / 1.1 * 0.5];
  const scale = (x, y, z) => [0.52 + clamp01(x * 1.6 + y * 0.5 + 0.5) * 0.46, 0.02 + clamp01(z * 1.7 - 0.5) * 0.96];
  const white = [0.76, 0.5];
  const build = (phase) => {
    const sh = new Shell(); const hang = Math.sin(phase); const twist = Math.cos(phase);
    const outline = (a) => { const c = Math.cos(a); const s = Math.sin(a); return [0.4 * s * (1 - 0.08 * c), 0.5 * c * (c < 0 ? 1.03 : 0.97)]; };
    // The shell over, the pale plate under, one closed solid with a rim.
    const R = 14; const C = 44;
    sh.grid(R, C, (r, c) => {
      const a = (c / C) * TAU; const o = outline(a); const up = r <= 9; const t = up ? r / 9 : 1 - (r - 9) / 5; const rim = up ? 1 : 0.985; const y = up ? 0.2 * Math.pow(Math.max(0, 1 - t ** 2.3), 0.62) + 0.012 * Math.cos(o[0] * t * 18) * (1 - t) : -0.075 * Math.pow(Math.max(0, 1 - t ** 3), 0.5) - 0.006;
      return [o[0] * t * rim, y + (r === 9 ? 0.012 : 0), o[1] * t * rim];
    }, { wrap: true, flip: 'auto', project: (x, y, z) => (y > -0.004 ? top(x, y, z) : white), color: (r, c, x, y, z) => (r <= 9 ? [1.12, 1.12, 1.12] : mul3(cream, r === 10 ? 1.1 : 1.25)) });
    // Head on a short neck, watching where it is going.
    hull(sh, [{ z: 0.79, w: 0, up: 0, dn: 0, y: 0.055 }, { z: 0.77, w: 0.03, up: 0.035, dn: 0.045, y: 0.055 }, { z: 0.72, w: 0.062, up: 0.066, dn: 0.062, y: 0.06 }, { z: 0.63, w: 0.083, up: 0.084, dn: 0.066, y: 0.06 }, { z: 0.54, w: 0.075, up: 0.066, dn: 0.06, y: 0.05 }, { z: 0.44, w: 0.09, up: 0.06, dn: 0.065, y: 0.035 }, { z: 0.34, w: 0.1, up: 0.05, dn: 0.06, y: 0.03 }], { rows: 22, sides: 18, project: scale, color: (r, c, x, y) => (y < 0.03 ? mul3(cream, 1) : [1, 1, 1]) });
    for (const s of [-1, 1]) {
      sh.ball(s * 0.066, 0.088, 0.668, 0.014, 0.024, 0.024, { segments: 10, rows: 7, color: (r, c, x, y, z) => (Math.hypot(y - 0.088, z - 0.668) < 0.018 ? [0.004, 0.004, 0.006] : [0.05, 0.04, 0.03]) });
      sh.ball(s * 0.078, 0.095, 0.675, 0.004, 0.006, 0.006, { segments: 5, rows: 3, color: () => [1.6, 1.6, 1.6] });
      // Front flippers: long wings that row it along, down hard and up feathered.
      const root = [s * 0.27, 0.0, 0.31]; const lift = hang * 0.62 + 0.06; const feather = twist * 0.42;
      const place = (d, h, z) => { // d out along the flipper, h up from it, z forward
        const z1 = z * Math.cos(feather * d * 1.4) - h * Math.sin(feather * d * 1.4); const h1 = z * Math.sin(feather * d * 1.4) + h * Math.cos(feather * d * 1.4); const bendUp = lift * (0.6 + d * 0.8);
        return [root[0] + s * (d * Math.cos(bendUp) - h1 * Math.sin(bendUp)), root[1] + d * Math.sin(bendUp) + h1 * Math.cos(bendUp), root[2] + z1];
      };
      const L = curve([[0, 0, 0.09], [0.16, 0, 0.13], [0.38, 0, 0.03], [0.6, 0, -0.18], [0.7, 0, -0.33]], 1, 13).P; const T = curve([[0, 0, -0.1], [0.16, 0, -0.07], [0.36, 0, -0.15], [0.54, 0, -0.27], [0.7, 0, -0.33]], 1, 13).P;
      sh.grid(13, 12, (r, c) => {
        const f = c <= 6 ? c / 6 : 2 - c / 6; const g = 0.5 - 0.5 * Math.cos(f * Math.PI); const e = c <= 6 ? 1 : -1; const h = r === 13 ? 0 : 0.03 * (1 - 0.75 * r / 13) * Math.pow(Math.sin(Math.PI * Math.pow(g, 0.6)), 0.8) * e;
        return place(mix(L[r][0], T[r][0], g), h, mix(L[r][2], T[r][2], g));
      }, { wrap: true, flip: 'auto', uv: (r, c) => { const f = c <= 6 ? c / 6 : 2 - c / 6; return [0.76 + 0.22 * f, 0.05 + 0.9 * r / 13]; }, color: (r, c) => (c > 0 && c < 6 ? [1, 1, 1] : c === 0 || c === 6 ? [1.4, 1.35, 1.2] : mul3(cream, 0.95)) });
      // Back ones, which only steer.
      const k = twist * 0.1; blade(sh, [[s * 0.2, -0.02, -0.33], [s * 0.31, -0.03 + k * 0.3, -0.44], [s * 0.34, -0.04 + k, -0.62]], [[s * 0.1, -0.02, -0.42], [s * 0.17, -0.03 + k * 0.4, -0.55], [s * 0.34, -0.04 + k, -0.62]], 0.02, [0, 1, 0], { rows: 7, chord: 4, uv: (r, c) => [0.78 + 0.02 * c, 0.1 + r * 0.1], color: () => [1, 1, 1] });
    }
    blade(sh, [[0.02, -0.01, -0.46], [0.01, -0.02, -0.52], [0, -0.03, -0.58]], [[-0.02, -0.01, -0.46], [-0.01, -0.02, -0.52], [0, -0.03, -0.58]], 0.015, [0, 1, 0], { rows: 4, chord: 3, uv: () => white, color: () => mul3(cream, 0.5) });
    return sh;
  };
  const m = living(build, standard({ map: turtleSkin(), vertexColors: true, roughness: 0.55, metalness: 0 }), { freq: 1.45, samples: 8, phase: seed });
  const inner = group(m); inner.scale.setScalar(length); m.position.y = 0.42; const root = group(inner); const go = circuit ? circuitOf(circuit, speed, 0.16) : null;
  if (go) go(root, inner, seed);
  return alive(root, (dt, time) => { m.userData.pose(time); m.position.y = 0.42 - 0.03 * Math.sin(time * 1.45 + seed + 0.6); if (go) go(root, inner, time + seed); }, { still });
}

// ---------------------------------------------------------------------------
// Manta ray
// ---------------------------------------------------------------------------

export function mantaGlide({ span = 13, seed = 167, circuit = 0, speed = 3.6 } = {}) {
  const ink = lin(0x1a222c); const white = lin(0xf6f8f6);
  const build = (phase) => {
    const sh = new Shell((x, y, z) => { const d = Math.abs(x) * 2; const k = Math.pow(d, 1.6); return [x * (1 - 0.1 * k * Math.sin(phase - d * 0.9) ** 2), y + k * 0.17 * Math.sin(phase - d * 0.95), z]; });
    // Wing tip to wing tip in half-spans, front edge and back edge as curves of how far out you are.
    const U = 40; const V = 14; const front = (d) => 0.25 - 0.02 * d - 0.34 * d * d * d - 0.05 * Math.exp(-(((d - 0.0) / 0.12) ** 2)); const back = (d) => -0.26 + 0.12 * Math.sin(Math.min(1, d * 1.6) * Math.PI) * 0.9 + 0.12 * d * d;
    for (const side of [1, -1]) sh.grid(V, U, (r, c) => {
      const u = (c / U) * 2 - 1; const s = Math.sign(u) * Math.pow(Math.abs(u), 0.9); const d = Math.abs(s); const f = r / V; const g = 0.5 - 0.5 * Math.cos(f * Math.PI); const z = mix(front(d), Math.min(front(d), back(d)), g);
      const body = 0.062 * Math.exp(-((d / 0.24) ** 2)) + 0.024 * (1 - d); const h = body * Math.pow(Math.sin(Math.PI * Math.pow(g, 0.7)), 0.7) * (d > 0.999 ? 0 : 1); return [s * 0.5, side * h * (side < 0 ? 0.62 : 1), z];
    }, { flip: side < 0, uv: (r, c) => [0.94, (r + c) * 0.02], color: (r, c, x, y, z) => {
      const d = Math.abs(x) * 2; if (side < 0) { const spot = sstep(noise(x * 26 + seed, 1, z * 26), 0.42, 0.52) * sstep(-z, -0.05, 0.05) * (1 - sstep(d, 0.4, 0.6)); const gill = Math.abs(d - 0.13 - z * 0.1) < 0.045 && z > -0.02 && z < 0.14 ? 0.5 + 0.5 * Math.sin(z * 200) : 0; return mix3(white, ink, Math.max(spot, gill * 0.8, sstep(d, 0.86, 1) * 0.7)); }
      const cape = band2(z - 0.02 * noise(x * 12, 0, 4) - 0.6 * (d - 0.24) ** 2 * -1, 0.11, 0.17) * sstep(d, 0.1, 0.2) * (1 - sstep(d, 0.44, 0.6)); return mul3(mix3(ink, white, cape * 0.85), 1 + 0.25 * noise(x * 30, 2, z * 30)); } });
    for (const s of [-1, 1]) { blade(sh, [[s * 0.115, 0.005, 0.2], [s * 0.12, -0.006, 0.28], [s * 0.095, -0.03, 0.35]], [[s * 0.07, 0.0, 0.2], [s * 0.085, -0.014, 0.28], [s * 0.095, -0.03, 0.35]], 0.012, [0, 1, 0.2], { rows: 6, chord: 3, uv: () => [0.94, 0.2], color: () => ink }); sh.ball(s * 0.125, 0.008, 0.185, 0.012, 0.012, 0.014, { color: () => [0.005, 0.005, 0.005] }); }
    sh.tube([[0, 0.01, -0.22], [0, 0.012, -0.4], [0, 0.004, -0.62], [0, -0.01, -0.84]], [0.014, 0.008, 0.005, 0.002], { sides: 6, tile: TILE.plain, color: () => ink });
    blade(sh, [[0, 0.03, -0.17], [0, 0.055, -0.21], [0, 0.062, -0.25]], [[0, 0.02, -0.25], [0, 0.036, -0.25], [0, 0.062, -0.25]], 0.006, [1, 0, 0], { rows: 4, chord: 3, uv: () => [0.94, 0.3], color: () => ink });
    return sh;
  };
  const m = living(build, coralMaterial({ bumpScale: 0.2, roughness: 0.42 }), { freq: 1.1, samples: 8, phase: seed });
  const inner = group(m); inner.scale.setScalar(span); m.position.y = 0.12; const root = group(inner); const go = circuit ? circuitOf(circuit, speed, 0.2) : null;
  if (go) go(root, inner, seed);
  return alive(root, (dt, time) => { m.userData.pose(time); if (go) go(root, inner, time + seed); }, { still });
}
const band2 = (v, a, b) => sstep(v, a - 0.02, a + 0.01) * (1 - sstep(v, b - 0.01, b + 0.02));

// ---------------------------------------------------------------------------
// Jellyfish
// ---------------------------------------------------------------------------

export function jellyfishDrift({ count = 6, size = 1.5, radius = 6, height = 12, color = 0xf3a7d8, seed = 173 } = {}) {
  const rng = seededRandom(seed); const tone = lin(color);
  const jellies = Array.from({ length: count }, (_, i) => { const a = i * 2.39996 + rng(); const d = radius * Math.sqrt((i + 0.4) / count); return { x: Math.sin(a) * d, z: Math.cos(a) * d, y: mix(0.25, 1, rng()) * height, s: size * mix(0.6, 1.25, rng()), p: rng() * TAU, lean: (rng() - 0.5) * 0.5, yaw: rng() * TAU, c: jitter(rng, color, 0.05, 0.1, 0.05) }; });
  const build = (phase) => {
    const sh = new Shell();
    for (const j of jellies) {
      const pulse = Math.sin(phase + j.p); const wide = 1 + 0.13 * pulse; const tall = 1 - 0.12 * pulse; const m = stand([j.x, j.y + pulse * 0.16 * j.s, j.z], [Math.sin(j.yaw), 0, Math.cos(j.yaw)], Math.abs(j.lean), j.yaw, j.s);
      const rib = (a) => 1 + 0.025 * Math.cos(a * 8);
      sh.lathe([[0, 0.62], [0.2, 0.6], [0.4, 0.5], [0.55, 0.33], [0.62, 0.12], [0.6 - 0.05 * pulse, -0.03], [0.55 - 0.06 * pulse, 0.02], [0.5, 0.2], [0.3, 0.38], [0, 0.44]].map(([r, y]) => [r * wide, y * tall]), 20, { matrix: m, radial: rib, color: (r, c) => mix3(j.c, [1, 1, 1], r < 5 ? 0.3 + 0.3 * (c % 4 === 0 ? 1 : 0) : 0.1) });
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; const w = (t) => 0.13 * Math.sin(phase + j.p - t * 4 + k) * t; sh.tube([0, 0.3, 0.6, 0.85, 1].map((t) => [Math.cos(a) * (0.1 + 0.06 * t) + w(t), 0.36 - t * 1.5, Math.sin(a) * (0.1 + 0.06 * t) + w(t + 0.3)]), [0.06, 0.1, 0.09, 0.05, 0.01], { sides: 5, tile: TILE.velvet, perTile: 0.4, matrix: m, color: (t) => mix3(j.c, [1, 0.95, 1], 0.5 - t * 0.3) }); }
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; const R = 0.59 * wide; const w = (t) => 0.1 * Math.sin(phase + j.p - t * 5 + k * 1.7) * t; sh.tube([0, 0.35, 0.7, 1].map((t) => [Math.cos(a) * (R - 0.06 * t) + w(t), -0.02 - t * (1.7 + 0.5 * (k % 3)), Math.sin(a) * (R - 0.06 * t) + w(t + 0.4)]), [0.014, 0.011, 0.008, 0.003], { sides: 3, tile: TILE.plain, tip: 0, matrix: m, color: () => mul3(j.c, 1.1) }); }
    }
    return sh;
  };
  const m = living(build, coralMaterial({ transparent: true, opacity: 0.78, alphaTest: 0, bumpScale: 0.2, roughness: 0.25, emissive: new THREE.Color(tone[0], tone[1], tone[2]), emissiveIntensity: 0.28, side: THREE.DoubleSide }), { freq: 1.7, harmonics: 1, samples: 6, shadow: false });
  return alive(group(m), (dt, time) => { m.userData.pose(time); m.position.set(Math.sin(time * 0.09) * 1.6, Math.sin(time * 0.13) * 1.1, Math.cos(time * 0.07) * 1.6); m.rotation.y = time * 0.02; }, { still });
}

// ---------------------------------------------------------------------------
// Seahorse and crab
// ---------------------------------------------------------------------------

export function seahorse({ height = 1.3, color = 0xf0a01e, seed = 179 } = {}) {
  const tone = lin(color); const pale = mix3(tone, [1, 0.97, 0.8], 0.55); const dark = mul3(tone, 0.42);
  // One unit tall, standing on its tail, which holds a stem.
  const spine = [[0, 0.055, 0.1], [0, 0.02, 0.05], [0, 0.03, -0.015], [0, 0.1, -0.045], [0, 0.2, -0.03], [0, 0.32, 0.015], [0, 0.46, 0.055], [0, 0.6, 0.045], [0, 0.72, -0.005], [0, 0.81, -0.025], [0, 0.885, 0.01]];
  const girth = [0.012, 0.018, 0.024, 0.03, 0.036, 0.055, 0.088, 0.09, 0.058, 0.044, 0.056];
  const build = (phase) => {
    const sh = new Shell((x, y, z) => { const w = 0.022 * sstep(y, 0.12, 0.9); return [x + w * Math.sin(phase), y, z + w * 0.6 * Math.cos(phase)]; });
    const S = curve(spine, girth, 66);
    sh.tube(S.P, S.R.map((r, i) => r * (i % 3 === 0 ? 1.13 : 0.94)), { sides: 10, squash: 0.74, up: [0, 0, 1], tile: TILE.plain, root: true, tip: 0.9, color: (t, f, x, y, z, nx, ny, nz) => mul3(mix3(tone, pale, clamp01(nz) * 0.75), Math.round(t * 66) % 3 === 0 ? 1.12 : 0.74) });
    sh.tube([[0, 0.885, 0.02], [0, 0.868, 0.09], [0, 0.848, 0.165], [0, 0.842, 0.19]], [0.046, 0.024, 0.02, 0.028], { sides: 9, tile: TILE.plain, tip: 0.5, color: shade2(tone, pale) });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; sh.tube([[0, 0.92, -0.01], [Math.sin(a) * 0.02, 0.965, -0.015 + Math.cos(a) * 0.02], [Math.sin(a) * 0.036, 1.0, -0.018 + Math.cos(a) * 0.034]], [0.018, 0.011, 0.003], { sides: 5, tile: TILE.plain, color: () => pale }); }
    for (const s of [-1, 1]) {
      sh.ball(s * 0.04, 0.898, 0.044, 0.014, 0.018, 0.018, { segments: 9, rows: 6, color: (r, c, x, y, z) => (Math.hypot(y - 0.898, z - 0.044) < 0.009 ? [0.004, 0.004, 0.004] : [1.1, 0.95, 0.5]) });
      sh.grid(1, 4, (r, c) => [s * (0.045 + r * 0.03), 0.845 + (c / 4 - 0.5) * (0.03 + r * 0.035), -0.02 - r * 0.028 + r * 0.008 * Math.sin(phase * 1 + c * 2)], { both: true, color: () => pale });
    }
    sh.grid(2, 9, (r, c) => { const t = c / 9; return [r * 0.012 * Math.sin(phase * 2 + c * 1.7), 0.44 + t * 0.2, -0.03 - r * 0.045 * Math.sin(Math.PI * clamp01(t * 0.9 + 0.08)) - (t < 0.5 ? 0.0 : 0.012)]; }, { both: true, color: (r, c) => mix3(pale, dark, r === 2 ? 0.1 : 0.5 * (c % 2)) });
    return sh;
  };
  const m = living(build, coralMaterial({ bumpScale: 0.4, roughness: 0.5 }), { freq: 1.6, samples: 8});
  m.scale.setScalar(height);
  return alive(group(m), (dt, time) => { m.userData.pose(time + seed); m.position.y = Math.sin(time * 0.9) * 0.02 * height; }, { still, far: 60 });
}
const shade2 = (a, b) => (t, f, x, y, z, nx, ny) => mul3(mix3(a, b, clamp01(-ny) * 0.6), 0.8 + 0.25 * clamp01(ny + 0.4));

export function reefCrab({ size = 1.1, color = 0xd8381e, travel = 2.6, seed = 181 } = {}) {
  const tone = lin(color); const pale = mix3(tone, [1, 0.86, 0.66], 0.6); const dark = mul3(tone, 0.4);
  const build = (phase) => {
    const sh = new Shell();
    sh.grid(8, 24, (r, c) => { const p = (r / 8) * Math.PI; const a = (c / 24) * TAU; const x = Math.cos(a); const z = Math.sin(a); const w = 0.5 * (1 + 0.05 * Math.cos(a * 10)) * (z > 0 ? 1.04 : 0.86); return [x * Math.sin(p) * w, 0.32 + Math.cos(p) * (r < 4 ? 0.15 : 0.1), z * Math.sin(p) * 0.33]; }, { wrap: true, flip: 'auto', tile: TILE.wart, reps: 3, vAt: (r) => r * 0.07, color: (r, c, x, y, z, nx, ny) => mul3(mix3(tone, pale, clamp01(-ny) * 0.9), 0.85 + 0.35 * noise(x * 7, y * 7, z * 7)) });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const step = phase + i * 1.7 + (s > 0 ? 0 : Math.PI); const up = Math.max(0, Math.sin(step)) * 0.1; const slide = Math.cos(step) * 0.1; const z = 0.12 - i * 0.12; const fan = (i - 1.2) * -0.12;
        const foot = [s * (0.92 - Math.abs(i - 1.5) * 0.06) + slide, 0.02 + up, z * 1.9 + fan]; const knee = [s * 0.68 + slide * 0.5, 0.5 + up * 0.8, z * 1.5 + fan * 0.6];
        sh.tube([[s * 0.38, 0.3, z], knee], [0.05, 0.042], { sides: 6, tile: TILE.plain, tip: 0.8, color: () => tone }); sh.tube([knee, [mix(knee[0], foot[0], 0.55), mix(knee[1], foot[1], 0.5), mix(knee[2], foot[2], 0.55)], foot], [0.042, 0.034, 0.008], { sides: 6, tile: TILE.plain, color: (t) => mix3(tone, dark, t) });
      }
      // One claw bigger than the other, both held up in front.
      const big = s > 0 ? 1.25 : 0.95; const wave = 0.05 * Math.sin(phase + (s > 0 ? 0 : 2)); const e = [s * 0.62, 0.34, 0.36]; const w = [s * 0.5, 0.42 + wave, 0.56];
      sh.tube([[s * 0.36, 0.3, 0.2], e, w], [0.06, 0.065, 0.06], { sides: 7, tile: TILE.plain, tip: 0.8, color: () => tone });
      const palm = [s * 0.36, 0.45 + wave, 0.72]; sh.ball((w[0] + palm[0]) / 2, palm[1], (w[2] + palm[2]) / 2, 0.13 * big, 0.1 * big, 0.12 * big, { segments: 12, rows: 8, tile: TILE.wart, color: (r, c, x, y, z, nx, ny) => mix3(tone, pale, clamp01(-ny)) });
      for (const q of [1, -1]) sh.tube([[palm[0] + s * 0.03, palm[1] + q * 0.05 * big, palm[2] + 0.02], [palm[0] - s * 0.05, palm[1] + q * (0.085 + wave * 0.4) * big, palm[2] + 0.12 * big], [palm[0] - s * 0.13, palm[1] + q * 0.02 * big, palm[2] + 0.2 * big]], [0.055 * big, 0.042 * big, 0.01], { sides: 7, tile: TILE.plain, tip: 0.9, color: (t) => mix3(tone, dark, sstep(t, 0.4, 0.9)) });
      sh.tube([[s * 0.12, 0.4, 0.27], [s * 0.14, 0.52, 0.32]], [0.028, 0.024], { sides: 6, tile: TILE.plain, tip: 0, color: () => tone }); sh.ball(s * 0.14, 0.55, 0.325, 0.042, 0.048, 0.042, { segments: 8, rows: 6, color: (r) => (r < 2 ? [0.25, 0.25, 0.28] : [0.01, 0.01, 0.012]) });
    }
    return sh;
  };
  const m = living(build, coralMaterial({ bumpScale: 0.8, roughness: 0.4 }), { freq: 9, samples: 8});
  m.scale.setScalar(size);
  let steps = 0;
  return alive(group(m), (dt, time) => {
    // Sideways a little way, a stop to think, and sideways back.
    const u = ((time + seed) % 11) / 11; const go = u < 0.32 ? u / 0.32 : u < 0.5 ? 1 : u < 0.82 ? 1 - (u - 0.5) / 0.32 : 0; const moving = u < 0.32 || (u >= 0.5 && u < 0.82);
    m.position.x = (sstep(go, 0, 1) - 0.5) * travel; if (moving) { steps += dt; m.userData.pose(steps); }
  }, { still, far: 80 });
}
