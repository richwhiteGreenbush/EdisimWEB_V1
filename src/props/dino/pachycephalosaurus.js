// Pachycephalosaurus: about 15 feet long, on two legs, with ten inches of solid bone on top of its head.
import * as THREE from 'three';
import { ellipsoidP, curveP, sphereP, boxP, onSurface, fieldNormal } from '../../models/ModelKit.js';
import {
  Sculpt, loft, skin, toenail, eyePair, once, weigh, gait, animal, skins, mergeParts, smoothNoise3, carve, headFrame, shades,
  mix, mixInto, sstep, clamp01, lin, now_and_then, lookAt,
} from './kit.js';

const NECK = [6.2, 3.3]; const SKULL = [7.35, 6.0]; const DOWN = 0.3; const EYE = [0.1, 1.05]; const JAW = [-0.5, 0.4];
const frame = headFrame(SKULL, DOWN, 1.12);

function sculptIt(hide, dome) {
  const HIDE = [0.3, 0.3, 0.3]; const DARK = lin(0x17110c);
  const torso = loft([
    [-9.8, 5.5, 0.04, 0.04, 0.04],
    [-8.2, 5.6, 0.16, 0.18, 0.19],
    [-6, 5.75, 0.34, 0.38, 0.42],
    [-4, 5.95, 0.62, 0.68, 0.88],
    [-2.2, 6.05, 1.02, 0.98, 1.4],
    [-0.4, 5.95, 1.32, 1.12, 1.72],
    [1.4, 5.85, 1.42, 1.1, 1.72],
    [2.9, 5.95, 1.16, 1.0, 1.4],
    [4.0, 6.4, 0.8, 0.82, 1.0],
    [5.0, 7.0, 0.62, 0.64, 0.74],
    [5.8, 7.3, 0.55, 0.55, 0.62],
    [6.3, 7.35, 0.42, 0.42, 0.45],
  ]);
  const s = new Sculpt(0.122);
  s.add(torso, HIDE);
  const nails = []; const legs = [];
  for (const side of [1, -1]) {
    const f = side * 0.55;
    const hip = [side * 0.85, 5.7, -0.4]; const knee = [side * 1.18, 3.9, 0.9 + f * 0.5]; const ank = [side * 1.1, 1.95, -0.55 + f]; const foot = [side * 1.1, 0.55, 0.15 + f];
    s.add(ellipsoidP([side * 0.92, 5.3, -0.3], [0.6, 1.4, 1.25], [0.1, 0, side * 0.08]), HIDE, { k: 0.5 });
    s.add(curveP([hip, [side * 1.14, 4.8, 0.25 + f * 0.2], knee], [1.0, 0.85, 0.52], 12), HIDE, { k: 0.4 });
    s.add(curveP([knee, [side * 1.14, 2.95, 0.05 + f * 0.8], ank], [0.52, 0.42, 0.27], 12), HIDE, { k: 0.25 });
    s.add(ellipsoidP([side * 1.18, 3.3, -0.02 + f * 0.7], [0.36, 0.72, 0.44], [-0.55, 0, 0]), HIDE, { k: 0.25 });
    s.add(curveP([ank, [side * 1.1, 1.2, -0.3 + f], foot], [0.28, 0.25, 0.3], 10), HIDE, { k: 0.16 });
    for (const [a, L] of [[-0.42, 0.72], [0, 0.95], [0.42, 0.72]]) {
      const tip = [foot[0] + Math.sin(a) * L, 0.17, foot[2] + 0.1 + Math.cos(a) * L];
      s.add(curveP([[foot[0], 0.42, foot[2]], tip], [0.28, 0.16], 6), HIDE, { k: 0.1 });
      nails.push([[tip[0] + Math.sin(a) * 0.1, 0.15, tip[2] + Math.cos(a) * 0.1], a, 0.17]);
    }
    legs.push({ line: [hip, knee, ank, foot], r: 0.75, beat: side > 0 ? 0 : 0.5 });
    s.add(curveP([[side * 1.0, 5.4, 3.0], [side * 1.22, 4.75, 2.8], [side * 1.14, 4.35, 3.35]], [0.34, 0.2, 0.13], 10), HIDE, { k: 0.25 });
    for (const o of [-0.12, 0, 0.12]) s.add(curveP([[side * 1.14, 4.35, 3.35], [side * 1.1 + o, 4.12, 3.6]], [0.1, 0.04], 4), HIDE, { k: 0.05 });
    s.sub(curveP([[side * 1.25, 6.0, 0.9], [side * 1.5, 5.2, 1.1], [side * 1.3, 4.6, 1.1]], 0.05, 8), null, { k: 0.2 });
  }
  s.sub(boxP([0, -1, 0], [8, 1, 24]));
  const c1 = shades(hide); const c2 = shades(dome);
  const FLANK = c1(-0.005, 0.12, 0); const BACK = c1(-0.03, 0.14, -0.2); const PALE = c1(0.02, 0.14, 0.26); const FOOT = c1(-0.02, 0, -0.26); const BONE = c2(0, 0.08, 0); const BONE2 = c2(-0.03, 0.2, -0.22); const BLUE = lin(0x2f6f78);
  const paint = (x, y, z, nx, ny, nz, rgb) => {
    const big = smoothNoise3(x * 0.9 + 1, y * 0.9, z * 0.9); const fine = smoothNoise3(x * 3.4, y * 3.4, z * 3.4 + 4);
    const zc = Math.max(-9.6, Math.min(6.2, z)); const c = torso.centre(zc); const h = (y - c) / (y > c ? torso.above(zc) : torso.below(zc));
    for (let i = 0; i < 3; i++) rgb[i] = mix(FLANK[i], BACK[i], clamp01(sstep(h, -0.1, 0.7) + (big - 0.5) * 0.4));
    mixInto(rgb, BACK, sstep(smoothNoise3(x * 1.7, y * 1.7 + 8, z * 1.7), 0.56, 0.68) * sstep(h, -0.6, 0.1) * 0.85); // spots
    mixInto(rgb, BACK, sstep(Math.sin(z * 4.2), 0.2, 0.7) * sstep(-z, 3, 5) * 0.8);
    const under = 1 - sstep(ny, -0.7, 0.1); const low = sstep(y, 3.2, 4.6) * (1 - sstep(h, -0.85, -0.2)) * (1 - 0.8 * sstep(Math.abs(nx), 0.6, 0.95));
    mixInto(rgb, PALE, clamp01(Math.max(under * 0.85, low * 0.9)));
    mixInto(rgb, FOOT, (1 - sstep(y, 0.3, 2.0)) * 0.7);
    const m = 0.86 + 0.28 * fine; rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const body = mergeParts([{ geometry: skin(s, paint, 1.0), keepColor: true }, ...nails.map(([at, a, r]) => toenail(at, a, r, 0x2c261d))]);

  const lip = (z) => mix(-0.52, -0.5, sstep(z, 1, 2.4));
  const h = new Sculpt(0.066);
  h.add(loft([[-0.5, -0.1, 0.42, 0.42, 0.42], [0.2, 0, 0.62, 0.6, 0.62], [0.9, -0.02, 0.62, 0.6, 0.66], [1.5, -0.14, 0.45, 0.46, 0.54], [2.1, -0.26, 0.31, 0.32, 0.4], [2.6, -0.38, 0.22, 0.2, 0.24], [2.8, -0.44, 0.1, 0.1, 0.1]]), HIDE);
  h.add(ellipsoidP([0, 0.62, 0.62], [0.64, 0.74, 0.86], [0.12, 0, 0]), BONE, { k: 0.12, ck: 0.05 });
  const bare = h.snapshot();
  const knob = (p, r, long) => { const at = onSurface(bare, p, -r * 0.2); const n = fieldNormal(bare, at); h.add(curveP([at, [at[0] + n[0] * r * long, at[1] + n[1] * r * long, at[2] + n[2] * r * long]], [r, r * 0.35], 4), BONE2, { k: 0.03, ck: 0.04 }); };
  for (const side of [1, -1]) {
    for (let i = 0; i < 7; i++) { const a = mix(0.05, 1.45, i / 6); knob([side * Math.cos(a) * 0.9, 0.18 + 0.05 * Math.sin(i * 2), 0.35 - Math.sin(a) * 1.0], 0.13, 1.5); }
    for (let i = 0; i < 4; i++) knob([side * (0.72 - i * 0.12), -0.12 - 0.04 * i, -0.1 - i * 0.12], 0.09, 1.2);
    for (let i = 0; i < 6; i++) knob([side * (0.34 - i * 0.03), 0.42 - i * 0.12, 1.45 + i * 0.2], 0.075, 1.6);
    h.sub(ellipsoidP([side * 0.21, -0.22, 2.4], [0.07, 0.07, 0.11]), DARK, { k: 0.04, ck: 0.05 });
    h.sub(sphereP([side * 0.63, EYE[0], EYE[1]], 0.17), DARK, { k: 0.05 });
    h.add(curveP([[side * 0.58, 0.22, 0.78], [side * 0.68, 0.3, 1.06], [side * 0.5, 0.22, 1.36]], 0.06, 8), HIDE, { k: 0.07 });
    h.add(ellipsoidP([side * 0.4, -0.42, 0.75], [0.22, 0.34, 0.5]), HIDE, { k: 0.2 });
  }
  carve(h, (z) => lip(z) - 0.6 * (1 - sstep(z, 0.8, 1.5)), 1, [-0.8, -1.2, 0.8, 0.8, 0, 3], 0.05);
  const face = (x, y, z, nx, ny, nz, rgb) => {
    const fine = smoothNoise3(x * 5, y * 5, z * 5); const m = 0.86 + 0.28 * fine;
    if (Math.abs(rgb[0] - 0.3) < 0.08 && Math.abs(rgb[2] - 0.3) < 0.08) {
      for (let i = 0; i < 3; i++) rgb[i] = mix(PALE[i], mix(FLANK[i], BACK[i], 0.4), sstep(y, -0.55, 0.05));
      mixInto(rgb, BLUE, (1 - sstep(Math.hypot(z - EYE[1], y - EYE[0]), 0.2, 0.42)) * 0.8);
    } else if (rgb[0] > 0.25) mixInto(rgb, BONE2, (1 - sstep(ny, -0.1, 0.6)) * 0.6 + sstep(fine, 0.6, 0.8) * 0.2);
    rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const j = new Sculpt(0.07);
  j.add(loft([[0.3, -0.5, 0.3, 0.25, 0.25], [1.0, -0.56, 0.36, 0.25, 0.25], [1.9, -0.56, 0.27, 0.2, 0.2], [2.5, -0.52, 0.16, 0.12, 0.14], [2.7, -0.5, 0.07, 0.05, 0.05]]), HIDE);
  carve(j, (z) => lip(z) - 0.02, -1, [-0.6, -0.65, 0, 0.6, 0, 3], 0.04);
  const eyes = eyePair(0.545, EYE, 0.155, { iris: 0xe0a030, lid: BACK, gaze: [0.85, 0, 0.5] });
  return {
    body, head: frame.hang(skin(h, face, 1.7, 0.03)), jaw: frame.hang(skin(j, face, 1.7, 0.03)), wet: frame.hang(eyes.wet), lids: frame.hang(eyes.lids),
    data: {
      legs: gait(body, legs),
      neck: weigh(body, (x, y, z) => (z > 2.9 && y > 5.6 ? sstep(z, 3.0, 5.8) : 0)),
      tail: weigh(body, (x, y, z) => (y > 4 ? clamp01((-z - 2.6) / 7.2) : 0)),
      breathe: weigh(body, (x, y, z) => (y > 4 ? sstep(z, -0.2, 1) * (1 - sstep(z, 2, 3.2)) : 0)),
    },
  };
}

export function pachycephalosaurus({ scale = 1, hide = 0x9c7c53, dome = 0xd0b98b, seed = 23, faces = 'x' } = {}) {
  const kept = once(`pachy|${hide}|${dome}`, () => sculptIt(hide, dome));
  const phase = (seed * 0.618) % 1;
  return animal(kept, {
    neck: { pivot: NECK, weights: kept.data.neck }, skull: SKULL, jaw: frame.point(JAW), eyes: frame.point(EYE),
    tail: { weights: kept.data.tail, length: 7.2, sway: 1.0, speed: 1.4, lag: 1.7 },
    breathe: { weights: kept.data.breathe, amount: 0.05, speed: 2.2 }, lidOpen: -1.5, legs: kept.data.legs,
  }, skins({ seed: 23, grid: 20, big: 0.1, bump: 0.7 }), (pose, t, dt, eye) => {
    // A quick, nervous animal: it looks in jerks, bobs its head, and lowers the dome at anyone close.
    const near = 1 - sstep(eye.far, 12, 24); const at = eye.dz > -2 ? lookAt(eye, 0.8) : 0;
    const hop = Math.floor(t / 1.9); const idle = Math.sin(hop * 2.4) * 0.62;
    pose.ease = 6; pose.yaw = mix(idle, at, near) * 0.5; pose.turn = mix(idle, at, near) * 0.5;
    const dip = now_and_then(t, 7, 2.2, 2);
    pose.pitch = 0.1 - 0.5 * dip * near; pose.nod = 0.1 - 0.5 * dip * near + 0.05 * Math.sin(t * 2.2);
    pose.tilt = 0.16 * Math.sin(hop * 1.7); pose.jaw = 0.02 + 0.16 * now_and_then(t, 11, 0.8, 5);
  }, { scale, faces, phase, name: 'pachycephalosaurus' });
}
