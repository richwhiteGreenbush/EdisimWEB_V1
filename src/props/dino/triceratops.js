// Triceratops horridus, at life size: about 29 feet long, and nearly a third of that is head.
//
// It reads from the head backwards: a frill of solid bone standing up behind the eyes, two long horns
// over them and a stub on the nose, a beak like a parrot's, all of it carried LOW. Behind that is a
// barrel on four pillars, highest over the hips, with the elbows bowed a little out.
import * as THREE from 'three';
import { ellipsoidP, curveP, sphereP, boxP, tube } from '../../models/ModelKit.js';
import {
  Sculpt, loft, skin, smoothPart, eyeball, eyelid, once, weigh, gait, animal, skins, mergeParts, smoothNoise3,
  mix, mixInto, sstep, clamp01, lin, tintVertices, now_and_then, lookAt,
} from './kit.js';

const NECK = [8.35, 6.7]; const SKULL = [9.1, 8.7]; const DOWN = 0.3; // the skull is hung nose down by this
const JAW = [-1.0, 0.9]; const EYE = [0.42, 1.95]; const EYE_X = 1.36;

// From the skull's own frame (origin at the back of the skull, +Z down the nose) to the animal's.
const place = ([y, z], s = 1) => [SKULL[0] + (y * Math.cos(DOWN) - z * Math.sin(DOWN)) * s, SKULL[1] + (z * Math.cos(DOWN) + y * Math.sin(DOWN)) * s];

const FRILL = { at: [0.75, 0.35], lean: 0.94, mid: 1.75, long: 2.75, wide: 3.35 };

function sculptIt(hide, frill, baby, coarse) {
  const HIDE = [0.3, 0.3, 0.3]; const HORN = lin(0x6e6350);
  const q = coarse ? 1.5 : 1;
  const torso = loft([
    [-14.8, 4.0, 0.06, 0.06, 0.06],
    [-13.2, 4.75, 0.34, 0.38, 0.38],
    [-11.4, 5.75, 0.7, 0.78, 0.85],
    [-9.4, 6.85, 1.15, 1.25, 1.55],
    [-7.4, 7.75, 1.85, 1.85, 2.35],
    [-5.2, 7.95, 2.6, 2.5, 2.8],
    [-2.6, 7.65, 3.05, 2.72, 3.4],
    [0, 7.35, 3.3, 2.65, 3.65],
    [2.6, 7.25, 3.15, 2.5, 3.35],
    [4.8, 7.4, 2.6, 2.35, 2.75],
    [6.4, 7.85, 2.0, 1.95, 2.15],
    [7.8, 8.4, 1.62, 1.55, 1.75],
    [8.9, 8.9, 1.4, 1.35, 1.45],
    [9.6, 9.1, 1.0, 1.0, 1.0],
  ]);
  const s = new Sculpt(0.228 * q);
  s.add(torso, HIDE);
  const hoofs = []; const legs = [];
  for (const side of [1, -1]) {
    const f = side > 0 ? 0.5 : -0.6; // a slow walk: the feet are never square
    // Hind leg: a great slab of thigh, a knee pointing forward, a short straight shin.
    const hip = [side * 1.9, 7.6, -5.0]; const knee = [side * 2.35, 4.7, -3.8 - f * 0.5]; const ank = [side * 2.25, 1.9, -5.0 - f]; const foot = [side * 2.3, 0.75, -4.6 - f];
    s.add(ellipsoidP([side * 2.0, 6.6, -4.7], [1.2, 2.5, 2.05], [0.12, 0, side * 0.08]), HIDE, { k: 1.0 });
    s.add(curveP([hip, [side * 2.35, 5.9, -4.25 - f * 0.2], knee], [1.7, 1.45, 1.02], 14), HIDE, { k: 0.7 });
    s.add(curveP([knee, [side * 2.32, 3.3, -4.55 - f * 0.8], ank, foot], [1.02, 0.86, 0.72, 0.84], 16), HIDE, { k: 0.45 });
    s.add(ellipsoidP([side * 2.32, 0.5, -4.45 - f], [0.98, 0.58, 1.1]), HIDE, { k: 0.35 });
    for (const [a, r] of [[-0.75, 0.3], [-0.26, 0.36], [0.24, 0.36], [0.72, 0.3]]) hoofs.push([[side * 2.32 + Math.sin(a) * 0.86, 0.3, -4.45 - f + Math.cos(a) * 0.98], a, r]);
    // Foreleg: the shoulder blade a long plate under the skin, the elbow held off the ribs.
    const g = -f; const sh = [side * 2.0, 6.6, 4.9]; const elb = [side * 2.75, 4.3, 4.15 + g * 0.3]; const wr = [side * 2.42, 1.75, 4.75 + g]; const hand = [side * 2.5, 0.65, 5.0 + g];
    s.add(ellipsoidP([side * 2.05, 7.3, 4.2], [0.75, 2.2, 1.15], [-0.55, 0, side * 0.12]), HIDE, { k: 0.8 });
    s.add(curveP([sh, [side * 2.5, 5.4, 4.4 + g * 0.1], elb], [1.45, 1.22, 0.92], 14), HIDE, { k: 0.7 });
    s.add(curveP([elb, [side * 2.6, 3.0, 4.5 + g * 0.6], wr, hand], [0.92, 0.8, 0.62, 0.74], 16), HIDE, { k: 0.4 });
    s.add(ellipsoidP([side * 2.52, 0.45, 5.12 + g], [0.88, 0.52, 0.9]), HIDE, { k: 0.32 });
    for (const [a, r] of [[-0.62, 0.32], [0, 0.34], [0.62, 0.32]]) hoofs.push([[side * 2.52 + Math.sin(a) * 0.76, 0.28, 5.12 + g + Math.cos(a) * 0.8], a, r]);
    legs.push({ line: [hip, knee, ank, foot], r: 1.5, beat: side > 0 ? 0 : 0.5 }, { line: [sh, elb, wr, hand], r: 1.35, beat: side > 0 ? 0.25 : 0.75 });
    // Folds: behind the elbow, in front of the thigh, and the wrinkles over the knee.
    s.sub(curveP([[side * 2.5, 7.2, 2.7], [side * 3.1, 5.8, 2.9], [side * 2.9, 4.5, 3.1]], 0.1, 10), null, { k: 0.45 });
    s.sub(curveP([[side * 2.9, 7.4, -2.5], [side * 3.3, 5.9, -2.5], [side * 2.9, 4.7, -2.7]], 0.1, 10), null, { k: 0.45 });
    for (const dy of [0.55, 0.05, -0.5]) s.sub(curveP([[side * 1.7, 4.5 + dy, -2.9 - f * 0.5], [side * 2.4, 4.6 + dy, -2.72 - f * 0.5], [side * 3.0, 4.6 + dy, -3.1 - f * 0.5]], 0.035, 8), null, { k: 0.16 });
  }
  s.map((d, x, y, z) => {
    if (d > 0.4 || d < -0.4) return d;
    let e = 0;
    if (z > -3.6 && z < 3.2 && y > 5.2 && y < 9.2) e += 0.03 * sstep(z, -3.6, -2.2) * (1 - sstep(z, 1.6, 3.2)) * Math.sin(z * 3.1 - (y - 7) * 0.7) * sstep(Math.abs(x), 1.8, 2.8);
    if (z > 5.6 && z < 9) e += 0.06 * Math.sin(z * 4.4 + y * 1.4) * (1 - sstep(z, 8, 9)) * sstep(z, 5.6, 6.4);
    return d + e;
  }, [-4, 4, -4, 4, 11.5, 9.2]);
  // Low bosses in rows down the back, each one half sunk.
  for (let i = 0; i < 26; i++) {
    const z = mix(5.4, -10.8, i / 25);
    for (const u of [0, 0.55, -0.55, 1.05, -1.05]) {
      if (u && z < -8.4) continue;
      const zz = z + (Math.abs(u) > 0.8 ? 0 : 0.32) + 0.12 * Math.sin(i * 9.1 + u * 5);
      const r = (u ? 0.15 : 0.18) * (0.75 + 0.5 * smoothNoise3(i * 1.7, u * 3, 2)) * (z < -7 ? 0.7 : 1);
      s.add(ellipsoidP([torso.width(zz) * Math.sin(u) * 0.985, torso.centre(zz) + torso.above(zz) * Math.cos(u) * 0.985, zz], [r * 1.25, r * 0.85, r * 1.5], [0, 0, -u]), HIDE, { k: 0.1 });
    }
  }
  s.sub(boxP([0, -1, 0], [8, 1, 24]));

  const base = new THREE.Color(hide).getHSL({});
  const shade = (dh, ds, dl) => lin(new THREE.Color().setHSL(base.h + dh, clamp01(base.s + ds), clamp01(base.l + dl)));
  const FLANK = shade(-0.015, 0.09, 0); const BACK = shade(-0.03, 0.1, -0.16); const DARK = shade(-0.055, 0.12, -0.28); const PALE = shade(-0.06, 0.24, 0.2); const FOOT = shade(-0.04, -0.02, -0.2);
  const paint = (x, y, z, nx, ny, nz, rgb) => {
    const big = smoothNoise3(x * 0.42 + 5, y * 0.42, z * 0.42); const fine = smoothNoise3(x * 1.8, y * 1.8, z * 1.8 + 7);
    const zc = Math.max(-14.6, Math.min(9.4, z)); const c = torso.centre(zc);
    const h = (y - c) / (y > c ? torso.above(zc) : torso.below(zc));
    for (let i = 0; i < 3; i++) rgb[i] = mix(FLANK[i], BACK[i], clamp01(sstep(h, -0.1, 0.9) + (big - 0.5) * 0.55));
    // Dark saddles broken into blotches, fading down the ribs.
    const wave = Math.sin(z * 1.15 + 2.6 * smoothNoise3(z * 0.4 + 3, y * 0.4, x * 0.3));
    mixInto(rgb, DARK, sstep(wave + (big - 0.5) * 1.3, 0.25, 0.85) * sstep(h, -0.6, 0.5) * 0.78);
    const under = 1 - sstep(ny, -0.7, 0.1); const low = y > 2.6 ? sstep(y, 2.6, 4.4) * (1 - sstep(h, -0.95, -0.3)) * (Math.abs(z + 4.4) < 2.1 || Math.abs(z - 4.6) < 1.9 ? 1 - sstep(Math.abs(x), 1.4, 1.9) : 1) : 0;
    const inner = sstep(-nx * Math.sign(x), 0.3, 0.9) * 0.5 * (1 - sstep(y, 5, 7));
    mixInto(rgb, PALE, clamp01(Math.max(under * 0.8, low * 0.85, inner)) * (0.72 + 0.28 * fine));
    mixInto(rgb, FOOT, (1 - sstep(y, 0.8, 3.6)) * 0.75);
    const m = 0.84 + 0.32 * fine; rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const bodyParts = [{ geometry: skin(s, paint, 0.46), keepColor: true }];
  for (const [at, a, r] of hoofs) bodyParts.push(hoof(at, a, r));
  const body = mergeParts(bodyParts);

  // --- The head, in its own frame --------------------------------------------------------------
  const lip = (z) => mix(-1.02, -0.86, sstep(z, 1.6, 5.4)) + 0.05 * Math.sin(z * 1.3);
  const skull = loft([
    [-0.9, 0.05, 1.1, 1.05, 1.1],
    [0.4, 0.1, 1.45, 1.25, 1.35],
    [1.7, 0.1, 1.5, 1.2, 1.4],
    [2.8, -0.05, 1.12, 1.12, 1.3],
    [3.9, -0.2, 0.82, 1.08, 1.15],
    [4.8, -0.35, 0.62, 0.95, 1.0],
    [5.6, -0.55, 0.44, 0.72, 0.85],
    [6.2, -0.8, 0.25, 0.45, 0.6],
  ]);
  const F = { ...FRILL }; if (baby) { F.long = 1.75; F.wide = 2.35; F.mid = 1.0; }
  const ce = Math.cos(F.lean); const se = Math.sin(F.lean);
  // Frill coordinates: p up the shield, n out of its front.
  const toP = (y, z) => [(y - F.at[0]) * ce - (z - F.at[1]) * se, (z - F.at[1]) * ce + (y - F.at[0]) * se];
  const fromP = (p, n) => [F.at[0] + p * ce + n * se, F.at[1] - p * se + n * ce];
  const sag = (x, p) => -0.075 * x * x + 0.06 * (p - F.mid) * Math.abs(p - F.mid) * (p > F.mid ? 1 : 0.2);
  const shield = {
    box: [-F.wide - 0.5, -2.5, -4.6, F.wide + 0.5, 5, 2.2],
    f: (x, y, z) => {
      const [p, n] = toP(y, z);
      const ex = x / F.wide; const ep = (p - F.mid) / F.long;
      const rr = Math.hypot(ex, ep);
      const rim = (rr - 1) * Math.min(F.wide, F.long);
      const th = mix(0.3, 0.13, sstep(rr, 0.2, 0.9)) + 0.09 * Math.exp(-(((rr - 0.97) / 0.07) ** 2));
      const sheet = Math.abs(n - sag(x, p)) - th;
      const k = 0.12; const m = Math.max(k - Math.abs(rim - sheet), 0) / k;
      return Math.max(rim, sheet) + m * m * k * 0.25;
    },
  };
  const h = new Sculpt(0.128 * q);
  h.add(skull, HIDE);
  h.add(shield, HIDE, { k: 0.55 });
  h.add(curveP([[0, fromP(-0.2, 0.2)[0], fromP(-0.2, 0.2)[1]], [0, fromP(F.mid, 0.1)[0], fromP(F.mid, 0.1)[1]], [0, fromP(F.mid + F.long * 0.75, 0.05)[0], fromP(F.mid + F.long * 0.75, 0.05)[1]]], [0.45, 0.2, 0.1], 12), HIDE, { k: 0.5 });
  const H = baby ? 0.3 : 1;
  for (const side of [1, -1]) {
    // Cheek horn, brow boss, the bulge of the jaw muscle, and the cheek that hides the teeth.
    h.add(curveP([[side * 1.15, -0.35, 1.5], [side * 1.56, -0.95, 1.2], [side * 1.86, -1.42, 0.95]], [0.62, 0.42, 0.12], 10), HIDE, { k: 0.35 });
    h.add(ellipsoidP([side * 0.86, 0.98, 1.95], [0.5, 0.5, 0.66], [0.3, 0, 0]), HIDE, { k: 0.35 });
    h.add(ellipsoidP([side * 0.74, -0.85, 2.9], [0.42, 0.5, 1.1]), HIDE, { k: 0.35 });
    h.add(ellipsoidP([side * 0.72, -1.25, 1.75], [0.46, 0.72, 1.25], [0.12, 0, 0]), HIDE, { k: 0.35 });
    // The nostril is huge.
    h.sub(ellipsoidP([side * 0.72, -0.05, 4.75], [0.3, 0.3, 0.42], [0.2, 0, 0]), lin(0x1a120e), { k: 0.14, ck: 0.1 });
  }
  h.add(ellipsoidP([0, 0.72, 4.35], [0.42, 0.4, 0.62]), HIDE, { k: 0.35 });
  h.map((d, x, y, z) => {
    if (z < 2.0) return d;
    const cut = lip(z) - 1.5 * (1 - sstep(z, 2.0, 3.7)) - y;
    const k = 0.1; const m = Math.max(k - Math.abs(d - cut), 0) / k;
    return Math.max(d, cut) + m * m * k * 0.25;
  }, [-1.8, -2.6, 2.0, 1.8, 0.4, 6.6]);
  // The upper beak, hooked down over the lower.
  h.add(curveP([[0, -0.05, 5.3], [0, -0.42, 6.0], [0, -0.95, 6.36], [0, -1.42, 6.34]], [0.5, 0.38, 0.23, 0.06], 14), HORN, { k: 0.2, ck: 0.06 });
  h.add(curveP([[0.36, -0.85, 5.25], [0.3, -0.95, 5.85], [0, -1.12, 6.28], [-0.3, -0.95, 5.85], [-0.36, -0.85, 5.25]], 0.13, 16), HORN, { k: 0.14, ck: 0.06 });
  // Epoccipitals: the row of small bones round the frill's edge.
  const teeth = baby ? 13 : 17;
  for (let i = 0; i < teeth; i++) {
    const a = mix(-0.62, Math.PI + 0.62, i / (teeth - 1));
    const x = Math.cos(a) * F.wide; const p = F.mid + Math.sin(a) * F.long;
    const [y0, z0] = fromP(F.mid + Math.sin(a) * F.long * 0.9, sag(x * 0.9, p)); const [y1, z1] = fromP(F.mid + Math.sin(a) * F.long * 1.055, sag(x * 1.03, p) - 0.02);
    h.add(curveP([[x * 0.9, y0, z0], [x * 1.05, y1, z1]], [baby ? 0.24 : 0.38, baby ? 0.09 : 0.13], 5), HORN, { k: 0.16, ck: 0.16 });
  }
  const field = h.snapshot();
  const EYES = [1, -1].map((side) => [side * EYE_X, EYE[0], EYE[1]]);
  const er = baby ? 0.28 : 0.235;
  EYES.forEach((e, i) => {
    const side = i ? -1 : 1;
    h.sub(sphereP([e[0] + side * 0.12, e[1], e[2] + 0.03], er * 1.08), lin(0x1c140e), { k: 0.06 });
    h.add(curveP([[e[0] - side * 0.02, e[1] + 0.12, e[2] - 0.4], [e[0] + side * 0.12, e[1] + 0.29, e[2]], [e[0] - side * 0.04, e[1] + 0.14, e[2] + 0.42]], 0.085, 10), HIDE, { k: 0.12 });
    h.add(curveP([[e[0], e[1] - 0.1, e[2] - 0.32], [e[0] + side * 0.13, e[1] - 0.25, e[2]], [e[0], e[1] - 0.1, e[2] + 0.34]], 0.06, 10), HIDE, { k: 0.09 });
  });
  const FR = new THREE.Color(frill).getHSL({});
  const fr = (dh, ds, dl) => lin(new THREE.Color().setHSL(FR.h + dh, clamp01(FR.s + ds), clamp01(FR.l + dl)));
  const F1 = fr(0, 0.12, 0.05); const F2 = fr(-0.045, 0.3, -0.06); const F3 = fr(0.03, 0.05, 0.24); const F4 = fr(-0.03, 0.1, -0.24);
  const headPaint = (x, y, z, nx, ny, nz, rgb) => {
    const was = rgb[0]; if (rgb[0] < 0.1) return; // nostril and socket
    const fine = smoothNoise3(x * 3, y * 3 + 2, z * 3); const big = smoothNoise3(x * 0.8 + 2, y * 0.8, z * 0.8);
    const m = 0.84 + 0.32 * fine;
    if (Math.abs(was - 0.3) > 0.08) { rgb[0] *= m; rgb[1] *= m; rgb[2] *= m; return; }
    const [p, n] = toP(y, z);
    const rr = Math.hypot(x / F.wide, (p - F.mid) / F.long);
    const plate = z < 0.9 ? sstep(p, 0.15, 0.95) : 0;
    for (let i = 0; i < 3; i++) rgb[i] = mix(PALE[i], mix(FLANK[i], BACK[i], big), sstep(y, -1.3, 0.35));
    mixInto(rgb, DARK, (1 - sstep(Math.hypot(z - EYE[1], (y - EYE[0]) * 1.1), 0.2, 0.75)) * 0.7);
    mixInto(rgb, DARK, sstep(Math.sin(z * 2.6 + big * 5), 0.4, 0.9) * sstep(y, -0.4, 0.8) * 0.35);
    if (plate > 0) {
      // The front of the shield is a billboard: a dark edge, a bright field, and two pale eyes in it.
      const front = sstep(n - sag(x, p), -0.05, 0.05);
      const c = [0, 0, 0];
      for (let i = 0; i < 3; i++) c[i] = mix(F1[i], F2[i], clamp01(sstep(rr, 0.25, 0.8) + (big - 0.5) * 0.5));
      // Bars fanning out from the brow, as an antelope's face is barred, over two dusky patches.
      const fan = Math.atan2(x, p + 1.6);
      const patch = Math.hypot((Math.abs(x) - F.wide * 0.46) / 1.0, (p - F.mid * 1.15) / 1.15);
      mixInto(c, F3, (1 - sstep(patch, 0.75, 1.25)) * 0.75);
      mixInto(c, F4, (1 - sstep(patch + (big - 0.5) * 0.5, 0.25, 0.7)) * 0.8);
      mixInto(c, F4, sstep(Math.sin(fan * 19 + 2.4 * (big - 0.5)), 0.45, 0.85) * sstep(rr, 0.35, 0.75) * 0.6);
      mixInto(c, F4, sstep(rr, 0.8, 0.95) * 0.75);
      const back = [0, 0, 0]; for (let i = 0; i < 3; i++) back[i] = mix(BACK[i], F4[i], 0.3);
      mixInto(back, c, front);
      mixInto(rgb, back, plate);
    }
    rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const headParts = [{ geometry: skin(h, headPaint, 0.8, 0.04), keepColor: true }];
  // Horns: smooth growth-ringed cones rooted deep in the bosses.
  const L = (v) => [v[0], 1.0 + (v[1] - 1.0) * H, 1.95 + (v[2] - 1.95) * H];
  for (const side of [1, -1]) headParts.push(horn([L([side * 0.84, 0.85, 1.75]), L([side * 1.02, 1.8, 2.7]), L([side * 1.32, 2.7, 4.2]), L([side * 1.3, 3.7, 6.0])], [0.54, 0.44, 0.3, 0], coarse ? 10 : 16, coarse ? 14 : 24));
  headParts.push(horn([[0, 0.75, 4.35], [0, 0.95 + 0.55 * H, 4.65], [0, 1.05 + 0.85 * H, 5.0]], [0.42, 0.3, 0], coarse ? 8 : 14, coarse ? 7 : 12));

  // --- The lower jaw ---------------------------------------------------------------------------
  const under = loft([
    [0.7, -1.2, 0.5, 0.5, 0.5],
    [1.8, -1.3, 0.72, 0.6, 0.62],
    [3.0, -1.3, 0.72, 0.6, 0.62],
    [4.2, -1.28, 0.54, 0.55, 0.52],
    [5.2, -1.22, 0.34, 0.42, 0.42],
    [5.85, -1.05, 0.17, 0.2, 0.24],
  ]);
  const j = new Sculpt(0.13 * q);
  j.add(under, HIDE);
  j.add(curveP([[0, -1.35, 4.9], [0, -1.2, 5.6], [0, -0.92, 6.05]], [0.36, 0.26, 0.08], 10), HORN, { k: 0.18, ck: 0.06 });
  j.map((d, x, y, z) => { const cut = y - (lip(z) - 0.03); const k = 0.08; const m = Math.max(k - Math.abs(d - cut), 0) / k; return Math.max(d, cut) + m * m * k * 0.25; }, [-1.5, -1.5, 0, 1.5, 0.2, 5.4]);
  const jawPaint = (x, y, z, nx, ny, nz, rgb) => {
    const m = 0.84 + 0.32 * smoothNoise3(x * 3, y * 3 + 2, z * 3);
    if (Math.abs(rgb[0] - 0.3) < 0.08) for (let i = 0; i < 3; i++) rgb[i] = mix(PALE[i], FLANK[i], 0.3 * sstep(y, -1.6, -1));
    rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const jawG = skin(j, jawPaint, 0.8, 0.04);
  const wet = mergeParts(EYES.flatMap((e, i) => eyeball(e, er, [i ? -1 : 1, -0.02, 0.32], { iris: 0xd08a2c, ring: 0x4a240a, slit: 1, glint: [i ? 0.3 : -0.3, 0.5] })));
  const lids = mergeParts(EYES.map((e, i) => ({ ...eyelid([0, 0, 0], er * 1.1), color: new THREE.Color(...DARK), rotation: [0, i ? -1.05 : 1.05, 0], position: e })));

  // Out of the skull's frame, into the animal's.
  const G = baby ? 1.38 : 1.14;
  const hang = (g) => { g.scale(G, G, G); g.rotateX(DOWN); g.translate(0, SKULL[0], SKULL[1]); return g; };
  return {
    body, head: hang(mergeParts(headParts)), jaw: hang(jawG), wet: hang(wet), lids: hang(lids),
    data: {
      G, legs: gait(body, legs),
      neck: weigh(body, (x, y, z) => (z > 5.2 && y > 5.2 ? sstep(z + (y - 8) * 0.25, 5.4, 8.8) : 0)),
      tail: weigh(body, (x, y, z) => (y > 2.9 ? clamp01((-z - 6.6) / 8.2) : 0)),
      breathe: weigh(body, (x, y, z) => (y > 4.3 && Math.abs(x) > 1 ? sstep(z, -3.8, -1.8) * (1 - sstep(z, 1.4, 3.4)) * (1 - 0.8 * sstep(y, 8.4, 10)) : 0)),
    },
  };
}

function hoof(at, a, r) {
  const g = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  g.scale(r * 0.92, r * 1.15, r * 1.05); g.rotateX(0.45); g.rotateY(a);
  g.translate(at[0], at[1] - 0.12, at[2]);
  const A = lin(0x5c5140); const B = lin(0x2c251c);
  tintVertices(g, (x, y, z, c) => { const t = sstep(y, 0.05, 0.6); for (let i = 0; i < 3; i++) c[i] = mix(B[i], A[i], t); });
  return smoothPart(g);
}

function horn(points, radii, sides, steps) {
  const g = tube(points, radii, { sides, steps, round: 0 });
  const o = points[0]; const end = points[points.length - 1];
  const L = Math.hypot(end[0] - o[0], end[1] - o[1], end[2] - o[2]);
  const ROOT = lin(0x5a4a38); const MID = lin(0xb9a582); const TIP = lin(0x2b2118);
  tintVertices(g, (x, y, z, c) => {
    const t = Math.hypot(x - o[0], y - o[1], z - o[2]) / L;
    const ring = 0.86 + 0.14 * Math.sin(t * 46 + 2 * smoothNoise3(x * 3, y * 3, z * 3)) * (1 - t);
    for (let i = 0; i < 3; i++) c[i] = mix(mix(ROOT[i], MID[i], sstep(t, 0.12, 0.4)), TIP[i], sstep(t, 0.6, 0.98)) * ring;
  });
  return smoothPart(g);
}

export function triceratops({ scale = 1, hide = 0x93977a, frill = 0xa07f56, seed = 5, faces = 'x', baby = false, detail = 'near' } = {}) {
  const coarse = baby || detail === 'far';
  const kept = once(`trike|${hide}|${frill}|${baby}|${coarse}`, () => sculptIt(hide, frill, baby, coarse));
  const phase = (seed * 0.618) % 1; const G = kept.data.G;
  return animal(kept, {
    neck: { pivot: NECK, weights: kept.data.neck }, skull: SKULL, jaw: place(JAW, G), eyes: place(EYE, G), rest: 0,
    tail: { weights: kept.data.tail, length: 8.2, sway: baby ? 1.7 : 1.15, speed: baby ? 1.7 : 0.95, lag: 1.4 },
    breathe: { weights: kept.data.breathe, amount: 0.11, speed: baby ? 2.4 : 1.4 }, lidOpen: -1.5, legs: kept.data.legs,
  }, skins({ seed: 5, grid: 18, big: 0.16, bump: 1.0, rough: 0.82 }), (pose, t, dt, eye) => {
    // Head down cropping ferns for a while, then up for a look round.
    const T = 17 + 4 * phase; const u = ((t + phase * T) % T) / T;
    const graze = sstep(u, 0.06, 0.16) * (1 - sstep(u, 0.62, 0.7));
    const near = (1 - sstep(eye.far, 20, 34)) * (1 - graze * 0.7);
    const at = eye.dz > -3 ? lookAt(eye, 0.55) : 0;
    const idle = 0.26 * Math.sin(t * 0.33 + phase * 6) + 0.12 * Math.sin(t * 0.81);
    pose.yaw = mix(idle, at, near) * 0.55; pose.turn = mix(idle, at, near) * 0.45;
    pose.pitch = -0.3 * graze + 0.05 * (1 - graze); pose.nod = -0.3 * graze + 0.1 * (1 - graze) + 0.035 * graze * Math.sin(t * 2.1);
    pose.tilt = 0.09 * Math.sin(t * 0.47 + 1) * (1 - graze * 0.4);
    const chew = clamp01(graze + now_and_then(t, 9, 4, phase * 5));
    pose.jaw = chew * 0.05 * (1 + Math.sin(t * 5.2)); pose.jawEase = 16;
  }, { scale, faces, phase, name: 'triceratops' });
}
