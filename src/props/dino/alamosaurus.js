// Alamosaurus, a titanosaur: the long-necked giant of the last days of the dinosaurs in North America.
// Drawn here about 80 feet long. Four straight pillars, a body like a ship, a neck held well up, and a
// head that is absurdly small for all of it, which is the first thing everyone says.
import * as THREE from 'three';
import { ellipsoidP, curveP, sphereP, boxP, onSurface } from '../../models/ModelKit.js';
import {
  Sculpt, loft, skin, toenail, eyePair, once, weigh, gait, animal, skins, mergeParts, smoothNoise3, carve, headFrame, shades,
  mix, mixInto, sstep, clamp01, lin, now_and_then, } from './kit.js';
import { tooth } from './tyrannosaurus.js';

const NECK = [16.4, 9.5]; const SKULL = [33.4, 27.4]; const DOWN = 0.28; const EYE = [0.42, 1.25]; const JAW = [-0.55, 0.5];
const frame = headFrame(SKULL, DOWN, 1.5);
const NECK_LINE = [[0, 16.0, 9.0], [0, 19.6, 13.6], [0, 24.6, 18.4], [0, 29.4, 22.6], [0, 32.8, 26.0], [0, 33.5, 27.9]];
const TAIL_LINE = [[0, 13.6, -9.5], [0, 12.8, -15.5], [0, 10.6, -23], [0, 8.3, -31], [0, 7.2, -39], [0, 7.6, -47]];

function sculptIt(hide, belly) {
  const HIDE = [0.3, 0.3, 0.3]; const DARK = lin(0x17110c); const BONE = [0.62, 0.62, 0.62];
  const torso = loft([
    [-12, 13.4, 1.7, 1.8, 1.9],
    [-9.4, 13.7, 3.0, 2.7, 3.4],
    [-6, 13.6, 4.1, 3.3, 4.9],
    [-2, 13.2, 4.75, 3.5, 5.8],
    [2, 13.1, 4.7, 3.4, 5.7],
    [5.5, 13.7, 4.0, 3.1, 4.8],
    [8.4, 14.9, 2.9, 2.7, 3.6],
    [11, 16.5, 2.0, 2.1, 2.5],
  ]);
  const s = new Sculpt(0.37);
  s.add(torso, HIDE);
  s.add(curveP(NECK_LINE, [2.5, 1.9, 1.5, 1.22, 1.06, 0.8], 36), HIDE, { k: 1.4 });
  s.add(curveP(TAIL_LINE, [2.3, 1.75, 1.15, 0.66, 0.36, 0.1], 36), HIDE, { k: 1.4 });
  const nails = []; const legs = [];
  for (const side of [1, -1]) {
    const f = side * 1.1;
    const hip = [side * 2.7, 13, -7]; const knee = [side * 3.2, 7.6, -5.9 + f * 0.5]; const ank = [side * 3.15, 2.8, -7.1 + f]; const foot = [side * 3.15, 0.9, -6.8 + f];
    s.add(ellipsoidP([side * 2.8, 11.6, -6.8], [1.7, 3.9, 2.9], [0.1, 0, side * 0.06]), HIDE, { k: 1.5 });
    s.add(curveP([hip, [side * 3.15, 10, -6.3 + f * 0.2], knee], [2.5, 2.15, 1.6], 14), HIDE, { k: 1.1 });
    s.add(curveP([knee, [side * 3.2, 5, -6.6 + f * 0.8], ank, foot], [1.6, 1.4, 1.2, 1.45], 16), HIDE, { k: 0.7 });
    for (const [a, r] of [[-0.35, 0.52], [0.1, 0.5], [0.55, 0.42]]) nails.push([[foot[0] + Math.sin(a * side) * 1.3, 0.42, foot[2] + Math.cos(a) * 1.35], a * side, r]);
    legs.push({ line: [hip, knee, ank, foot], r: 2.3, beat: side > 0 ? 0 : 0.5 });
    const g = -f; const sh = [side * 2.8, 13.0, 6.2]; const elb = [side * 3.35, 8.0, 5.6 + g * 0.4]; const wr = [side * 3.1, 3.0, 6.3 + g]; const hand = [side * 3.1, 0.7, 6.4 + g];
    s.add(ellipsoidP([side * 2.8, 13.0, 6.0], [1.3, 3.6, 1.9], [-0.35, 0, side * 0.1]), HIDE, { k: 1.3 });
    s.add(curveP([sh, [side * 3.3, 10.5, 5.8 + g * 0.1], elb], [2.1, 1.8, 1.35], 14), HIDE, { k: 1.0 });
    s.add(curveP([elb, [side * 3.2, 5.4, 5.9 + g * 0.7], wr, hand], [1.35, 1.15, 1.0, 1.2], 16), HIDE, { k: 0.6 });
    legs.push({ line: [sh, elb, wr, hand], r: 2.0, beat: side > 0 ? 0.25 : 0.75 });
    s.sub(curveP([[side * 3.6, 14.2, 3.0], [side * 4.6, 11.8, 3.4], [side * 4.0, 9.6, 3.6]], 0.18, 10), null, { k: 0.8 });
    s.sub(curveP([[side * 3.6, 14.4, -3.6], [side * 4.6, 12.0, -3.4], [side * 4.0, 9.6, -3.4]], 0.18, 10), null, { k: 0.8 });
  }
  const bare = s.snapshot();
  // Titanosaurs carried bone in the skin: a scatter of low bosses along the back.
  for (let i = 0; i < 15; i++) {
    const z = mix(8, -12, i / 14);
    for (const u of [-0.75, -0.25, 0.25, 0.75]) {
      const w = torso.width(z); const zz = z + (Math.abs(u) > 0.5 ? 0.6 : 0) + 0.3 * Math.sin(i * 7 + u * 9);
      const at = onSurface(bare, [w * Math.sin(u), torso.centre(zz) + torso.above(zz) * Math.cos(u), zz], -0.1); const r = 0.42 * (0.7 + 0.6 * smoothNoise3(i * 1.9, u * 4, 3));
      s.add(ellipsoidP(at, [r, r * 0.62, r * 1.2], [0, 0, -u]), BONE, { k: 0.16, ck: 0.14 });
    }
  }
  s.map((d, x, y, z) => {
    if (d > 0.7 || d < -0.7) return d;
    // Skin over the neck bones: a row of soft folds that follow the neck round.
    const up = y - 14 + (z - 9) * 0.95;
    return d + 0.045 * Math.sin(up * 1.9) * sstep(up, 2, 6) * (1 - sstep(up, 30, 34));
  }, [-3, 14, 8, 3, 36, 29]);
  s.sub(boxP([0, -1, 0], [12, 1, 60]));
  const c1 = shades(hide); const c2 = shades(belly);
  const FLANK = c1(0, 0.06, 0.02); const BACK = c1(-0.02, 0.08, -0.13); const DUSK = c1(-0.05, 0.12, -0.24); const PALE = c2(0, 0.06, 0); const FOOT = c1(-0.02, 0, -0.2); const WARM = c1(-0.06, 0.22, 0.02);
  const hue = (x, y, z, nx, ny, nz, rgb) => {
    const boss = sstep(rgb[0], 0.4, 0.55);
    const big = smoothNoise3(x * 0.22 + 1, y * 0.22, z * 0.22); const mid = smoothNoise3(x * 0.6 + 7, y * 0.6, z * 0.6); const fine = smoothNoise3(x * 1.6, y * 1.6, z * 1.6 + 4);
    const up = sstep(ny + (big - 0.5) * 0.9, -0.5, 0.65);
    for (let i = 0; i < 3; i++) rgb[i] = mix(FLANK[i], BACK[i], up);
    mixInto(rgb, DUSK, sstep(mid + (ny - 0.2) * 0.35, 0.58, 0.82) * 0.42); // giraffe-soft patches
    mixInto(rgb, WARM, sstep(smoothNoise3(x * 0.35, y * 0.35 + 9, z * 0.35), 0.5, 0.8) * 0.4);
    mixInto(rgb, PALE, clamp01((1 - sstep(ny, -0.75, 0.05)) * 0.9) * (0.75 + 0.25 * fine));
    mixInto(rgb, DUSK, boss * 0.5);
    mixInto(rgb, FOOT, (1 - sstep(y, 1, 5)) * 0.6);
    const m = 0.84 + 0.32 * fine; rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const body = mergeParts([{ geometry: skin(s, hue, 0.36), keepColor: true }, ...nails.map(([at, a, r]) => toenail(at, a, r))]);

  const lip = (z) => mix(-0.5, -0.62, sstep(z, 1, 2.6));
  const h = new Sculpt(0.075);
  h.add(loft([[-0.55, 0, 0.55, 0.6, 0.6], [0.3, 0.12, 0.72, 0.72, 0.8], [1.1, 0.12, 0.68, 0.72, 0.85], [1.9, -0.1, 0.5, 0.5, 0.65], [2.5, -0.28, 0.5, 0.36, 0.5], [3.0, -0.42, 0.42, 0.26, 0.34], [3.2, -0.48, 0.2, 0.12, 0.14]]), HIDE);
  for (const side of [1, -1]) {
    h.sub(sphereP([side * 0.7, EYE[0], EYE[1]], 0.17), DARK, { k: 0.05 });
    h.add(curveP([[side * 0.6, 0.55, 0.95], [side * 0.72, 0.64, 1.25], [side * 0.56, 0.54, 1.55]], 0.07, 8), HIDE, { k: 0.1 });
    h.sub(ellipsoidP([side * 0.2, 0.18, 2.1], [0.09, 0.1, 0.18], [0.5, 0, 0]), DARK, { k: 0.05, ck: 0.06 });
    h.add(ellipsoidP([side * 0.44, -0.45, 0.9], [0.24, 0.42, 0.7]), HIDE, { k: 0.25 });
  }
  carve(h, (z) => lip(z) - 0.7 * (1 - sstep(z, 1.0, 1.9)), 1, [-0.9, -1.4, 1.0, 0.9, 0, 3.4], 0.06);
  const face = (x, y, z, nx, ny, nz, rgb) => { if (rgb[0] > 0.2) hue(x * 2, y * 2 + 60, z * 2, nx, ny + 0.15, nz, rgb); };
  const j = new Sculpt(0.085);
  j.add(loft([[0.3, -0.55, 0.36, 0.3, 0.3], [1.2, -0.66, 0.42, 0.3, 0.3], [2.2, -0.68, 0.4, 0.22, 0.24], [2.85, -0.68, 0.34, 0.14, 0.18], [3.08, -0.68, 0.16, 0.06, 0.08]]), HIDE);
  carve(j, (z) => lip(z) - 0.02, -1, [-0.7, -0.8, 0, 0.7, 0, 3.4], 0.05);
  const eyes = eyePair(0.6, EYE, 0.155, { iris: 0x9a5c22, lid: BACK });
  const pegs = [];
  for (let i = 0; i < 9; i++) { const a = mix(-1.15, 1.15, i / 8); pegs.push(tooth([Math.sin(a) * 0.38, -0.5, 2.62 + Math.cos(a) * 0.42], [Math.sin(a) * 0.1, -1, 0.12], 0.26, 0.045)); }
  return {
    body, head: frame.hang(skin(h, face, 0.9, 0.04)), jaw: frame.hang(skin(j, face, 0.9, 0.04)), wet: frame.hang(mergeParts([{ geometry: eyes.wet, keepColor: true }, ...pegs])), lids: frame.hang(eyes.lids),
    data: {
      legs: gait(body, legs),
      neck: weigh(body, (x, y, z) => (z > 8 && y > 13.5 ? sstep(((z - 9) / 18.6 + (y - 16) / 17.4) / 2, 0, 1) : 0)),
      tail: weigh(body, (x, y, z) => (y > 4.6 ? clamp01((-z - 10) / 37) : 0)),
      breathe: weigh(body, (x, y, z) => (y > 7.4 ? sstep(z, -4.5, -2) * (1 - sstep(z, 2, 5)) * sstep(Math.abs(x), 1.6, 3.6) : 0)),
    },
  };
}

export function alamosaurus({ scale = 1, hide = 0xa99f82, belly = 0xd8cba4, seed = 29, faces = 'z' } = {}) {
  const kept = once(`alamo|${hide}|${belly}`, () => sculptIt(hide, belly));
  const phase = (seed * 0.618) % 1;
  return animal(kept, {
    neck: { pivot: NECK, weights: kept.data.neck }, skull: SKULL, jaw: frame.point(JAW), eyes: frame.point(EYE),
    tail: { weights: kept.data.tail, length: 37, sway: 5, speed: 0.5, lag: 2.6 },
    breathe: { weights: kept.data.breathe, amount: 0.16, speed: 0.85 }, lidOpen: -1.5, legs: kept.data.legs,
  }, skins({ seed: 29, grid: 20, big: 0.12, bump: 1.4, rough: 0.82 }), (pose, t) => {
    // Slowly: a neck this long takes half a minute to go from the treetops to the water and back.
    const T = 44; const u = ((t + 6) % T) / T; const drink = sstep(u, 0.42, 0.6) * (1 - sstep(u, 0.8, 0.96));
    pose.ease = 0.9; pose.yaw = 0.3 * Math.sin(t * 0.17) + 0.12 * Math.sin(t * 0.31 + 1); pose.turn = 0.35 * Math.sin(t * 0.23 + 2);
    pose.pitch = 0.05 * Math.sin(t * 0.2) - 0.72 * drink; pose.nod = 0.06 * Math.sin(t * 0.4) - 0.15 * drink;
    pose.jaw = 0.03 + 0.07 * (1 - drink) * (1 + Math.sin(t * 3)) * now_and_then(t, 15, 9, 3); pose.jawEase = 12;
  }, { scale, faces, phase, name: 'alamosaurus' });
}
