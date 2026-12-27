// Edmontosaurus, a duck-billed dinosaur: about 37 feet long, on all fours to feed.
//
// Deep through the body and flat through the tail, hind legs twice the forelegs, the back arched over the
// hips and the neck dropping in a curve to a long low head. Fossils of its skin are why the hide is pebbled
// and barred, and why it has a soft comb on its head: that comb was found, not guessed.
import * as THREE from 'three';
import { ellipsoidP, curveP, sphereP, boxP } from '../../models/ModelKit.js';
import {
  Sculpt, loft, skin, toenail, eyePair, once, weigh, gait, animal, skins, mergeParts, smoothNoise3, carve, headFrame, shades,
  mix, mixInto, sstep, clamp01, lin, now_and_then, lookAt,
} from './kit.js';

const NECK = [9.6, 7.4]; const SKULL = [10.2, 11.7]; const DOWN = 0.5; const EYE = [0.36, 1.45]; const JAW = [-0.55, 0.55];
const frame = headFrame(SKULL, DOWN, 1.12);

function sculptIt(hide, stripe) {
  const HIDE = [0.3, 0.3, 0.3]; const HORN = lin(0x4b4234); const DARK = lin(0x17110c);
  const torso = loft([
    [-20, 8.7, 0.08, 0.1, 0.1],
    [-17.5, 9.0, 0.28, 0.5, 0.52],
    [-14, 9.4, 0.52, 1.0, 1.05],
    [-10.5, 9.8, 0.85, 1.42, 1.55],
    [-7, 10.0, 1.42, 1.75, 2.15],
    [-4, 9.85, 2.15, 2.0, 2.9],
    [-1, 9.5, 2.55, 2.1, 3.3],
    [2, 9.1, 2.6, 2.0, 3.15],
    [4.6, 8.9, 2.2, 1.75, 2.55],
    [6.6, 9.15, 1.62, 1.45, 1.85],
    [8.4, 9.7, 1.25, 1.22, 1.45],
    [10, 10.15, 1.05, 1.05, 1.2],
    [11.4, 10.3, 0.95, 0.95, 1.05],
    [12.2, 10.2, 0.7, 0.7, 0.75],
  ]);
  const s = new Sculpt(0.225);
  s.add(torso, HIDE);
  const nails = []; const legs = [];
  for (const side of [1, -1]) {
    const f = side * 0.75;
    const hip = [side * 1.6, 9.3, -3.2]; const knee = [side * 2.05, 5.7, -1.5 + f * 0.5]; const ank = [side * 1.95, 2.6, -3.3 + f]; const foot = [side * 1.95, 0.8, -2.5 + f];
    s.add(ellipsoidP([side * 1.65, 8.6, -3.1], [1.05, 2.5, 2.1], [0.18, 0, side * 0.08]), HIDE, { k: 0.9 });
    s.add(curveP([hip, [side * 2.0, 7.3, -2.1 + f * 0.2], knee], [1.75, 1.45, 0.95], 14), HIDE, { k: 0.7 });
    s.add(curveP([knee, [side * 2.0, 4.1, -2.55 + f * 0.8], ank], [0.95, 0.8, 0.55], 12), HIDE, { k: 0.45 });
    s.add(ellipsoidP([side * 2.05, 4.75, -2.5 + f * 0.7], [0.66, 1.25, 0.8], [-0.5, 0, 0]), HIDE, { k: 0.4 });
    s.add(curveP([ank, [side * 1.95, 1.6, -2.9 + f], foot], [0.56, 0.52, 0.66], 10), HIDE, { k: 0.3 });
    for (const [a, L] of [[-0.42, 1.05], [0, 1.35], [0.42, 1.05]]) {
      const tip = [foot[0] + Math.sin(a) * L, 0.34, foot[2] + 0.2 + Math.cos(a) * L];
      s.add(curveP([[foot[0], 0.72, foot[2]], tip], [0.56, 0.4], 6), HIDE, { k: 0.2 });
      nails.push([[tip[0] + Math.sin(a) * 0.14, 0.3, tip[2] + Math.cos(a) * 0.14], a, 0.36]);
    }
    const g = -f * 0.8; const sh = [side * 1.6, 7.6, 5.0]; const elb = [side * 2.05, 5.3, 4.3 + g * 0.3]; const wr = [side * 1.85, 2.0, 4.9 + g]; const hand = [side * 1.85, 0.5, 5.2 + g];
    s.add(ellipsoidP([side * 1.55, 7.9, 4.7], [0.7, 1.7, 1.0], [-0.4, 0, side * 0.1]), HIDE, { k: 0.7 });
    s.add(curveP([sh, [side * 1.98, 6.4, 4.5 + g * 0.1], elb], [1.05, 0.82, 0.58], 12), HIDE, { k: 0.5 });
    s.add(curveP([elb, [side * 1.95, 3.6, 4.6 + g * 0.6], wr, hand], [0.58, 0.46, 0.36, 0.42], 14), HIDE, { k: 0.3 });
    nails.push([[hand[0], 0.24, hand[2] + 0.2], 0, 0.42]);
    legs.push({ line: [hip, knee, ank, foot], r: 1.35, beat: side > 0 ? 0 : 0.5 }, { line: [sh, elb, wr, hand], r: 0.95, beat: side > 0 ? 0.3 : 0.8 });
    s.sub(curveP([[side * 1.9, 9.0, 2.9], [side * 2.5, 7.6, 3.1], [side * 2.2, 6.4, 3.4]], 0.09, 10), null, { k: 0.4 });
    s.sub(curveP([[side * 2.3, 9.4, -0.9], [side * 2.7, 8.0, -0.8], [side * 2.4, 6.7, -0.7]], 0.1, 10), null, { k: 0.45 });
  }
  // The frill of low skin segments down the spine.
  for (let i = 0; i < 44; i++) {
    const z = mix(10.6, -17, i / 43);
    s.add(ellipsoidP([0, torso.centre(z) + torso.above(z) + 0.02, z], [0.09, 0.22 * (1 - 0.4 * i / 43), 0.33]), HIDE, { k: 0.1 });
  }
  s.map((d, x, y, z) => (d > 0.4 || d < -0.4 ? d : d + (z > 6.4 && z < 11.6 ? 0.045 * Math.sin(z * 5 + y * 1.6) * sstep(z, 6.4, 7.4) * (1 - sstep(z, 10.6, 11.6)) : 0.022 * sstep(z, -2.4, -1) * (1 - sstep(z, 2, 3.6)) * Math.sin(z * 3.6 - y * 0.8) * sstep(Math.abs(x), 1.4, 2.2))), [-3, 6, -2.4, 3, 12, 11.6]);
  s.sub(boxP([0, -1, 0], [8, 1, 24]));
  const c1 = shades(hide); const c2 = shades(stripe);
  const FLANK = c1(-0.01, 0.14, -0.03); const BACK = c1(-0.03, 0.18, -0.2); const PALE = c1(0.01, 0.2, 0.17); const BAR = c2(-0.03, 0.14, -0.13); const FOOT = c1(-0.02, 0.05, -0.28); const RUST = c1(-0.055, 0.34, -0.1);
  const paint = (x, y, z, nx, ny, nz, rgb) => {
    const big = smoothNoise3(x * 0.42 + 1, y * 0.42, z * 0.42); const fine = smoothNoise3(x * 1.9, y * 1.9, z * 1.9 + 4);
    const zc = Math.max(-19.8, Math.min(12, z)); const c = torso.centre(zc); const h = (y - c) / (y > c ? torso.above(zc) : torso.below(zc));
    for (let i = 0; i < 3; i++) rgb[i] = mix(FLANK[i], BACK[i], clamp01(sstep(h, -0.2, 0.8) + (big - 0.5) * 0.5));
    const wave = Math.sin(z * mix(1.9, 2.3, sstep(-z, 3, 14)) + 2.2 * smoothNoise3(z * 0.5, y * 0.4 + 5, 0) - y * 0.35);
    mixInto(rgb, BAR, sstep(wave, 0.1, 0.55) * mix(sstep(h, -0.7, 0.2), 0.95, sstep(-z, 6, 12)) * 0.8);
    const under = 1 - sstep(ny, -0.7, 0.05); const low = sstep(y, 5, 7) * (1 - sstep(h, -0.95, -0.35)) * (1 - 0.8 * sstep(Math.abs(nx), 0.6, 0.95));
    mixInto(rgb, PALE, clamp01(Math.max(under * 0.85, low * 0.9)) * (0.74 + 0.26 * fine));
    mixInto(rgb, FOOT, (1 - sstep(y, 0.7, 3.4)) * 0.7);
    const m = 0.86 + 0.28 * fine; rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const body = mergeParts([{ geometry: skin(s, paint, 0.55), keepColor: true }, ...nails.map(([at, a, r]) => toenail(at, a, r))]);

  const lip = (z) => mix(-0.95, -1.16, sstep(z, 1.2, 4.9));
  const h = new Sculpt(0.092);
  h.add(loft([
    [-0.6, 0, 0.55, 0.62, 0.65], [0.4, 0.05, 0.8, 0.82, 1.0], [1.3, 0.05, 0.82, 0.84, 1.2], [2.2, -0.1, 0.56, 0.7, 1.1], [3.2, -0.42, 0.42, 0.54, 0.85],
    [4.0, -0.72, 0.52, 0.4, 0.6], [4.7, -0.98, 0.66, 0.28, 0.4], [5.15, -1.16, 0.44, 0.16, 0.2],
  ]), HIDE);
  h.add(ellipsoidP([0, 0.95, 0.35], [0.24, 0.62, 0.85], [-0.25, 0, 0]), RUST, { k: 0.16, ck: 0.14 });
  for (const side of [1, -1]) {
    h.add(ellipsoidP([side * 0.55, -0.7, 1.1], [0.32, 0.62, 0.9]), HIDE, { k: 0.3 });
    h.sub(ellipsoidP([side * 0.42, -0.45, 3.5], [0.16, 0.16, 0.6], [0.28, side * -0.08, 0]), DARK, { k: 0.12, ck: 0.12 });
    h.sub(sphereP([side * 0.86, EYE[0], EYE[1]], 0.2), DARK, { k: 0.06 });
    h.add(curveP([[side * 0.74, 0.5, 1.12], [side * 0.86, 0.62, 1.45], [side * 0.7, 0.5, 1.8]], 0.075, 8), HIDE, { k: 0.1 });
  }
  carve(h, (z) => lip(z) - 1.1 * (1 - sstep(z, 1.2, 2.4)), 1, [-1.1, -2.4, 1.2, 1.1, 0.2, 5.5]);
  h.add(curveP([[0.6, -1.05, 4.35], [0.48, -1.16, 4.95], [0, -1.22, 5.2], [-0.48, -1.16, 4.95], [-0.6, -1.05, 4.35]], 0.14, 18), HORN, { k: 0.12, ck: 0.12 });
  const face = (x, y, z, nx, ny, nz, rgb) => {
    const fine = smoothNoise3(x * 3, y * 3, z * 3); const m = 0.84 + 0.32 * fine;
    if (Math.abs(rgb[0] - 0.3) < 0.1 && Math.abs(rgb[2] - 0.3) < 0.1) {
      for (let i = 0; i < 3; i++) rgb[i] = mix(PALE[i], mix(FLANK[i], BACK[i], 0.6), sstep(y + z * 0.16, -0.8, 0.5));
      mixInto(rgb, BAR, (1 - sstep(Math.abs(y - EYE[0] + (z - EYE[1]) * 0.12), 0.08, 0.34)) * sstep(z, -0.2, 0.6) * (1 - sstep(z, 2.4, 3.4)) * 0.8);
      mixInto(rgb, HORN, sstep(z, 3.6, 4.6) * 0.75);
    }
    rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const j = new Sculpt(0.1);
  j.add(loft([[0.4, -1.0, 0.45, 0.4, 0.4], [1.4, -1.12, 0.5, 0.4, 0.45], [2.8, -1.18, 0.38, 0.35, 0.34], [4.0, -1.2, 0.46, 0.25, 0.24], [4.75, -1.24, 0.42, 0.16, 0.14], [4.95, -1.26, 0.2, 0.08, 0.08]]), HIDE);
  carve(j, (z) => lip(z) - 0.03, -1, [-0.8, -1.35, 0.2, 0.8, 0, 5.2], 0.06);
  const eyes = eyePair(0.76, EYE, 0.185, { iris: 0xc9852c, lid: BACK });
  return {
    body, head: frame.hang(skin(h, face, 1.0, 0.04)), jaw: frame.hang(skin(j, face, 1.0, 0.04)), wet: frame.hang(eyes.wet), lids: frame.hang(eyes.lids),
    data: {
      legs: gait(body, legs),
      neck: weigh(body, (x, y, z) => (z > 5.6 && y > 7 ? sstep(z, 5.8, 11.2) : 0)),
      tail: weigh(body, (x, y, z) => (y > 6 ? clamp01((-z - 5.5) / 14.5) : 0)),
      breathe: weigh(body, (x, y, z) => (y > 5.8 ? sstep(z, -2.4, -0.6) * (1 - sstep(z, 2.4, 4.4)) * sstep(Math.abs(x), 0.9, 2) : 0)),
    },
  };
}

export function edmontosaurus({ scale = 1, hide = 0xa89873, stripe = 0x7a6b45, seed = 11, faces = 'x' } = {}) {
  const kept = once(`edmonto|${hide}|${stripe}`, () => sculptIt(hide, stripe));
  const phase = (seed * 0.618) % 1;
  return animal(kept, {
    neck: { pivot: NECK, weights: kept.data.neck }, skull: SKULL, jaw: frame.point(JAW), eyes: frame.point(EYE),
    tail: { weights: kept.data.tail, length: 14.5, sway: 1.5, speed: 0.8, lag: 1.6 },
    breathe: { weights: kept.data.breathe, amount: 0.09, speed: 1.4 }, lidOpen: -1.5, legs: kept.data.legs,
  }, skins({ seed: 17, grid: 22, big: 0.08, bump: 0.8, rough: 0.8 }), (pose, t, dt, eye) => {
    const T = 19; const u = ((t + phase * T) % T) / T; const feed = sstep(u, 0.05, 0.17) * (1 - sstep(u, 0.6, 0.7));
    const near = (1 - sstep(eye.far, 22, 38)) * (1 - feed); const at = eye.dz > -3 ? lookAt(eye, 0.75) : 0;
    const idle = 0.42 * Math.sin(t * 0.41 + 2);
    pose.yaw = mix(idle, at, near) * 0.62; pose.turn = mix(idle, at, near) * 0.38;
    pose.pitch = -0.62 * feed + 0.12 * (1 - feed); pose.nod = 0.06 * Math.sin(t * 0.7) + 0.2 * (1 - feed);
    pose.jaw = 0.02 + 0.06 * feed * (1 + Math.sin(t * 6)) + 0.18 * now_and_then(t, 23, 1.6, 6); pose.jawEase = 16;
  }, { scale, faces, phase, name: 'edmontosaurus' });
}
