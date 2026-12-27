// Tyrannosaurus rex, at life size: about 40 feet of it, 13 at the hip.
//
// What makes it a T. rex, in the order the eye asks for it: the back held LEVEL with the tail out behind
// as a counterweight; a thigh as deep as the chest on a leg that is all calf below it; a short S of a neck
// under a skull that is wide and deep at the back and narrow in front, so both eyes look forward; and two
// fingers on an arm shorter than the student's.
import * as THREE from 'three';
import { ellipsoidP, curveP, sphereP, boxP, segsP, onSurface, tube } from '../../models/ModelKit.js';
import {
  Sculpt, loft, skin, smoothPart, eyeball, eyelid, once, weigh, gait, animal, skins, mergeParts, smoothNoise3,
  mix, mixInto, sstep, clamp01, lin, tintVertices, now_and_then, lookAt,
} from './kit.js';

const NECK = [12.1, 9.4]; const SKULL = [14.55, 14.0]; const JAW = [13.72, 14.75]; const EYE = [15.2, 16.42]; const EYE_X = 1.02; const GROW = 1.17;
const after = (p) => [SKULL[0] + (p[0] - SKULL[0]) * GROW, SKULL[1] + (p[1] - SKULL[1]) * GROW];

function sculptIt(back, belly) {
  const HIDE = [0.3, 0.3, 0.3];
  const torso = loft([
    [-21.4, 11.25, 0.05, 0.05, 0.05],
    [-19.6, 11.25, 0.24, 0.26, 0.28],
    [-16.5, 11.3, 0.48, 0.54, 0.6],
    [-13, 11.45, 0.8, 0.9, 1.05],
    [-10, 11.65, 1.12, 1.22, 1.5],
    [-7, 11.85, 1.5, 1.52, 2.1],
    [-4.4, 11.9, 1.82, 1.72, 2.5],
    [-2, 11.75, 1.95, 1.75, 2.35],
    [0.2, 11.5, 1.95, 1.8, 2.2],
    [2.4, 11.15, 2.25, 2.05, 3.2],
    [4.6, 10.95, 2.65, 2.3, 3.8],
    [6.6, 11.05, 2.62, 2.4, 3.4],
    [8.2, 11.5, 2.35, 2.3, 2.65],
    [9.6, 12.2, 1.98, 2.05, 2.25],
    [11, 13.1, 1.74, 1.82, 1.95],
    [12.3, 13.9, 1.62, 1.66, 1.75],
    [13.4, 14.35, 1.5, 1.52, 1.6],
    [14.2, 14.5, 1.2, 1.24, 1.25],
  ]);
  const s = new Sculpt(0.241);
  s.add(torso, HIDE);
  const legs = [
    // side, hip, knee, ankle, ball of the foot: one foot planted ahead, one about to leave the ground.
    [1, [1.55, 10.5, -0.3], [1.95, 7.35, 2.5], [1.8, 3.55, 0.95], [1.8, 0.95, 1.95], 0],
    [-1, [-1.55, 10.5, -0.5], [-1.98, 7.2, 0.95], [-1.85, 3.95, -1.75], [-1.85, 1.15, -1.35], 0.32],
  ];
  const claws = []; const walkers = [];
  for (const [side, hip, knee, ankle, ball, heel] of legs) {
    const mid = (a, b, t, o = [0, 0, 0]) => [mix(a[0], b[0], t) + o[0], mix(a[1], b[1], t) + o[1], mix(a[2], b[2], t) + o[2]];
    // The thigh is one flat sheet of muscle from the whole length of the hip down to the knee.
    s.add(ellipsoidP([side * 1.62, 10.6, -0.7], [1.12, 2.7, 2.95], [0.1, 0, side * 0.1]), HIDE, { k: 1.1 });
    s.add(curveP([hip, mid(hip, knee, 0.45, [side * 0.2, 0, -0.15]), mid(hip, knee, 0.8, [side * 0.06, 0, -0.1]), knee], [2.25, 1.95, 1.5, 1.05], 16), HIDE, { k: 0.8 });
    // The long tail muscle that pulls the leg back, running from the tail's root into the thigh.
    s.add(curveP([[side * 0.95, 11.1, -5.2], [side * 1.5, 10.1, -2.7], mid(hip, knee, 0.5, [side * 0.1, 0, -1.0])], [1.05, 1.5, 1.2], 14), HIDE, { k: 0.9 });
    // Shin, with the calf's belly high up behind it.
    s.add(curveP([knee, mid(knee, ankle, 0.35), mid(knee, ankle, 0.75), ankle], [1.08, 0.96, 0.66, 0.6], 14), HIDE, { k: 0.5 });
    s.add(ellipsoidP(mid(knee, ankle, 0.27, [side * 0.12, 0, -0.45]), [0.86, 1.6, 1.05], [side > 0 ? -0.38 : -0.7, 0, 0]), HIDE, { k: 0.6 });
    s.add(curveP([ankle, mid(ankle, ball, 0.5, [0, 0, -0.05]), ball], [0.66, 0.56, 0.64], 12), HIDE, { k: 0.35 });
    s.add(ellipsoidP([ankle[0], ankle[1] + 0.05, ankle[2] - 0.34], [0.5, 0.62, 0.42]), HIDE, { k: 0.3 }); // heel
    s.add(ellipsoidP([ball[0], ball[1] - 0.38, ball[2] + 0.1], [0.9, 0.56, 0.95]), HIDE, { k: 0.4 });
    for (const [turn, len, fat] of [[-0.44, 2.0, 0.42], [0, 2.5, 0.47], [0.44, 2.0, 0.42]]) {
      const a = turn * 1.0 + side * 0.06; const dx = Math.sin(a); const dz = Math.cos(a);
      const lift = heel * 0.9;
      const J = (d, y) => [ball[0] + dx * d, y, ball[2] + 0.15 + dz * d];
      const tip = J(len, 0.3);
      s.add(curveP([J(0.1, 0.72 + lift), J(len * 0.45, 0.52 + lift * 0.35), J(len * 0.75, 0.38), tip], [0.58, fat * 1.04, fat, fat * 0.74], 12), HIDE, { k: 0.22 });
      // Two pads under each toe.
      s.add(ellipsoidP(J(len * 0.5, 0.26 + lift * 0.25), [fat * 0.98, 0.26, 0.42], [0, a, 0]), HIDE, { k: 0.12 });
      s.add(ellipsoidP(J(len * 0.88, 0.24), [fat * 0.9, 0.24, 0.36], [0, a, 0]), HIDE, { k: 0.12 });
      claws.push([[tip[0], tip[1] + 0.06, tip[2]], [dx, 0, dz], 0.95, 0.25]);
    }
    // The little first toe, clear of the ground on the inside.
    const h0 = [ball[0] - side * 0.36, ball[1] + 0.42, ball[2] - 0.3];
    const h1 = [h0[0] - side * 0.28, h0[1] - 0.42, h0[2] + 0.1];
    s.add(curveP([h0, h1], [0.24, 0.16], 6), HIDE, { k: 0.15 });
    claws.push([h1, [-side * 0.4, -0.2, 0.6], 0.42, 0.12]);

    walkers.push({ line: [hip, knee, ankle, ball], r: 1.55, beat: side > 0 ? 0 : 0.5 });

    // Chest, shoulder and the famous arm.
    s.add(ellipsoidP([side * 1.35, 10.5, 7.5], [0.85, 1.5, 1.35], [0.25, 0, side * 0.15]), HIDE, { k: 0.9 });
    const sh = [side * 1.95, 9.85, 8.15]; const el = [side * 2.28, 8.72, 7.72]; const wr = [side * 2.12, 8.32, 8.62];
    s.add(curveP([sh, mid(sh, el, 0.5, [side * 0.1, 0, 0]), el], [0.62, 0.46, 0.32], 8), HIDE, { k: 0.45 });
    s.add(curveP([el, mid(el, wr, 0.4, [side * 0.05, 0, 0]), wr], [0.34, 0.33, 0.24], 8), HIDE, { k: 0.16 });
    for (const [o, len] of [[0.13, 0.5], [-0.14, 0.4]]) {
      const f = [wr[0] + side * o, wr[1] - 0.14, wr[2] + len];
      s.add(curveP([wr, f], [0.2, 0.13], 6), HIDE, { k: 0.08 });
      claws.push([f, [side * o * 0.5, -0.5, 0.8], 0.42, 0.105]);
    }
  }
  // The keel of the belly and the pubis pushing down behind it: the underline is never one curve.
  s.add(ellipsoidP([0, 8.75, 3.0], [1.1, 0.75, 1.9]), HIDE, { k: 1.2 });
  // Ribs under the skin, folds round the neck and across the flank in front of the thigh.
  s.map((d, x, y, z) => {
    if (d > 0.4 || d < -0.4) return d;
    let e = 0;
    if (z > 2.4 && z < 8 && y > 8.6 && y < 12.6) e += 0.026 * sstep(z, 2.4, 3.4) * (1 - sstep(z, 6.8, 8)) * Math.sin(z * 4.4 - (y - 11) * 0.9) * sstep(Math.abs(x), 1.2, 2);
    if (z > 8.6 && z < 13) e += 0.045 * Math.sin(z * 4.6 + y * 2.2) * sstep(z, 8.6, 9.4) * (1 - sstep(z, 12, 13)) * (1 - sstep(y - torso.centre(z), 0.3, 1.2));
    return d + e;
  }, [-3, 6, 2, 3, 16, 13.4]);
  for (const side of [1, -1]) {
    s.sub(curveP([[side * 2.0, 12.3, 1.5], [side * 2.5, 10.8, 2.5], [side * 2.35, 9.2, 3.0]], 0.09, 10), null, { k: 0.4 });
    // The thigh's own outline: where it meets the belly, and the hollow behind it.
    s.sub(curveP([[side * 2.3, 9.6, 2.75], [side * 2.75, 8.6, 2.85], [side * 2.6, 7.9, 2.7]], 0.12, 8), null, { k: 0.4 });
    s.sub(curveP([[side * 2.0, 10.9, -3.6], [side * 2.5, 9.6, -2.35], [side * 2.4, 8.2, -1.5]], 0.12, 10), null, { k: 0.5 });
    s.sub(curveP([[side * 1.9, 11.9, 6.4], [side * 2.45, 10.6, 6.2], [side * 2.2, 9.4, 6.8]], 0.07, 10), null, { k: 0.34 });
  }
  // A row of low scales along the spine, sunk into it.
  const spine = [];
  for (let i = 0; i < 34; i++) {
    const z = mix(12.6, -15.5, i / 33);
    spine.push([[0, torso.centre(z) + torso.above(z) - 0.02, z], mix(0.15, 0.08, Math.abs(i / 33 - 0.35) * 1.4)]);
  }
  for (const [c, r] of spine) s.add(ellipsoidP(c, [r * 0.55, r * 1.15, r * 1.7]), HIDE, { k: 0.12 });
  s.sub(boxP([0, -1, 0], [6, 1, 24]));

  // --- Paint -----------------------------------------------------------------------------------
  const BACK = lin(back); const BELLY = lin(belly);
  const hsl = new THREE.Color(back).getHSL({});
  const shade = (dh, ds, dl) => lin(new THREE.Color().setHSL(hsl.h + dh, clamp01(hsl.s + ds), clamp01(hsl.l + dl)));
  const FLANK = shade(0.015, 0.1, 0.1); const BAND = shade(-0.015, 0.06, -0.15); const RUST = shade(-0.055, 0.22, 0.02); const FOOT = shade(0, -0.08, -0.12);
  const paint = (x, y, z, nx, ny, nz, rgb) => {
    const big = smoothNoise3(x * 0.4 + 9, y * 0.4, z * 0.4);
    const fine = smoothNoise3(x * 1.7, y * 1.7 + 3, z * 1.7);
    const zc = Math.max(-21, Math.min(14.2, z));
    const c = torso.centre(zc);
    const h = (y - c) / (y > c ? torso.above(zc) : torso.below(zc)); // 1 the spine, -1 the keel
    for (let i = 0; i < 3; i++) rgb[i] = mix(FLANK[i], BACK[i], clamp01(sstep(h, -0.5, 0.75) + (big - 0.5) * 0.5));
    // Broken bars from the spine down the flank, tightening into rings along the tail.
    const wave = Math.sin(z * mix(1.5, 2.0, sstep(-z, 2, 14)) + 3.2 * smoothNoise3(z * 0.5, y * 0.35, x * 0.25) + 0.35 * y);
    const reach = mix(sstep(h, -0.35, 0.6), 0.9, sstep(-z, 6, 13));
    mixInto(rgb, BAND, sstep(wave, 0.15, 0.7) * reach * 0.8 * (0.6 + 0.4 * fine));
    mixInto(rgb, RUST, sstep(-wave, 0.45, 0.95) * sstep(h, -0.5, 0.2) * 0.35 * big);
    // The pale underside comes from which way the skin faces, so the inside of a leg is pale as well.
    const under = 1 - sstep(ny, -0.75, 0.05);
    const inner = sstep(-nx * Math.sign(x), 0.25, 0.9) * (1 - sstep(y, 9, 11)) * 0.5;
    const chest = z > -16 && z < 14.5 ? sstep(y, 6, 7.6) * (1 - sstep(h, -0.85, -0.12)) * (1 - 0.85 * sstep(Math.abs(nx), 0.55, 0.95) * (z < 3 ? 1 : 0.3)) : 0;
    mixInto(rgb, BELLY, clamp01(Math.max(under * 0.85, inner, chest * 0.9)) * (0.78 + 0.22 * fine));
    const fold = Math.abs(x) > 1.6 && y > 7.4 && y < 11.5 ? 1 - sstep(Math.abs(z - (2.75 - (y - 9) * 0.32)), 0.05, 0.55) : 0;
    mixInto(rgb, BAND, fold * 0.45);
    mixInto(rgb, FOOT, (1 - sstep(y, 0.7, 4.2)) * 0.72);
    const m = 0.86 + 0.28 * fine;
    rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const bodyParts = [{ geometry: skin(s, paint, 0.5), keepColor: true }];
  for (const [at, dir, L, r] of claws) bodyParts.push(claw(at, dir, L, r));
  const body = mergeParts(bodyParts);

  // --- The skull ---------------------------------------------------------------------------------
  // The mouth's corner sits LOW, under the eye, and the lip bows down over the biggest teeth: turned up it is a grin.
  const lip = (z) => mix(13.2, 13.72, sstep(z, 14.4, 19.4)) - 0.13 * Math.exp(-(((z - 17.9) / 0.8) ** 2));
  const skull = loft([
    [12.7, 14.15, 1.18, 1.18, 1.25],
    [13.6, 14.35, 1.3, 1.36, 1.35, 2.1],
    [14.5, 14.45, 1.52, 1.5, 1.25, 2.4],
    [15.4, 14.4, 1.58, 1.46, 1.2, 2.6],
    [16.3, 14.25, 1.34, 1.4, 1.2, 2.6],
    [17.1, 14.15, 1.06, 1.26, 1.1, 2.5],
    [18, 14.1, 0.95, 1.16, 1.0, 2.5],
    [18.8, 14.05, 0.86, 1.04, 0.9, 2.5],
    [19.4, 13.95, 0.68, 0.78, 0.74, 2.3],
    [19.8, 13.86, 0.32, 0.38, 0.4],
  ]);
  const h = new Sculpt(0.104);
  h.add(skull, HIDE);
  for (const side of [1, -1]) {
    // Jaw muscle swelling out behind the eye, brow horn over it, the ridge from brow to nostril.
    h.add(ellipsoidP([side * 1.12, 14.2, 14.95], [0.62, 0.95, 0.85]), HIDE, { k: 0.4 });
    h.add(ellipsoidP([side * 0.95, 15.52, 16.45], [0.26, 0.17, 0.66], [0.16, side * 0.24, side * -0.3]), HIDE, { k: 0.2 });
    h.add(ellipsoidP([side * 1.14, 15.38, 15.62], [0.24, 0.24, 0.42]), HIDE, { k: 0.24 });
    // The cheek, which hangs over the corner of the mouth and closes it.
    h.add(ellipsoidP([side * 1.18, 13.3, 14.8], [0.38, 0.86, 0.8], [0.45, 0, side * 0.08]), HIDE, { k: 0.35 });
    h.add(curveP([[side * 0.74, 15.42, 16.9], [side * 0.5, 15.18, 17.7], [side * 0.4, 14.98, 18.6]], [0.17, 0.15, 0.12], 10), HIDE, { k: 0.2 });
    // The hollow in front of the eye.
    h.sub(ellipsoidP([side * 1.22, 14.72, 17.3], [0.3, 0.34, 0.72], [0, side * 0.12, 0]), null, { k: 0.3 });
    // The upper lip's rolled edge, bulging where the biggest teeth are rooted.
    const L = [];
    for (let i = 0; i <= 9; i++) { const z = mix(15.2, 19.3, i / 9); L.push([side * skull.width(z) * 0.93, lip(z) + 0.14, z]); }
    h.add(curveP(L, 0.14, 24), HIDE, { k: 0.16 });
  }
  h.add(ellipsoidP([0, 15.15, 18.1], [0.42, 0.2, 1.2]), HIDE, { k: 0.3 });
  // Everything below the lip comes away, and the roof of the mouth is hollowed out behind it.
  h.map((d, x, y, z) => {
    if (z < 14.6) return d;
    const cut = lip(z) - 1.5 * (1 - sstep(z, 14.7, 15.75)) - y; // positive under the lip
    const k = 0.1; const m = Math.max(k - Math.abs(d - cut), 0) / k;
    return Math.max(d, cut) + m * m * k * 0.25;
  }, [-2.2, 11.6, 14.6, 2.2, 14.6, 20.4]);
  const FLESH = lin(0x9b4a45); const THROAT = lin(0x3a1512);
  h.sub(segsP([[0, 13.0, 15.3], [0, 13.2, 17], [0, 13.32, 18.3], [0, 13.45, 19.0]], [0.9, 0.68, 0.58, 0.42]), FLESH, { k: 0.08, ck: 0.05 });
  const skullField = h.snapshot();
  const EYES = [1, -1].map((side) => [side * EYE_X, EYE[0], EYE[1]]);
  EYES.forEach((e, i) => {
    const side = i ? -1 : 1;
    h.sub(sphereP([e[0] + side * 0.12, e[1], e[2] + 0.08], 0.245), lin(0x1c120c), { k: 0.06 });
    h.add(curveP([[e[0] + side * 0.24, e[1] + 0.2, e[2] - 0.32], [e[0] + side * 0.26, e[1] + 0.27, e[2] + 0.02], [e[0] + side * 0.02, e[1] + 0.2, e[2] + 0.36]], 0.075, 10), HIDE, { k: 0.1 });
    h.add(curveP([[e[0] + side * 0.26, e[1] - 0.16, e[2] - 0.26], [e[0] + side * 0.24, e[1] - 0.25, e[2] + 0.02], [e[0] + side * 0.04, e[1] - 0.2, e[2] + 0.32]], 0.055, 10), HIDE, { k: 0.08 });
    const n = onSurface(skullField, [side * 0.6, 14.62, 18.95]);
    h.sub(ellipsoidP(n, [0.13, 0.12, 0.2], [0.3, 0, 0]), lin(0x140c08), { k: 0.06, ck: 0.05 });
    const ear = onSurface(skullField, [side * 1.6, 14.62, 14.35]);
    h.sub(ellipsoidP(ear, [0.12, 0.2, 0.12]), lin(0x140c08), { k: 0.05, ck: 0.05 });
  });
  const headPaint = (x, y, z, nx, ny, nz, rgb) => {
    if (rgb[0] < 0.2 || rgb[1] < 0.24) return; // socket, nostril, mouth
    const fine = smoothNoise3(x * 3.1, y * 3.1, z * 3.1); const big = smoothNoise3(x * 0.9 + 4, y * 0.9, z * 0.9);
    const up = sstep(y - skull.centre(Math.min(19.7, z)), -0.7, 0.9);
    for (let i = 0; i < 3; i++) rgb[i] = mix(FLANK[i], BACK[i], up);
    // A dark mask through the eye and a rusty crown, on skin that is otherwise the body's.
    const d = Math.hypot((z - EYE[1]) * 0.55, y - EYE[0]);
    mixInto(rgb, RUST, sstep(ny, 0.1, 0.8) * sstep(z, 15.4, 16.6) * 0.75);
    mixInto(rgb, BAND, (1 - sstep(d, 0.28, 0.75)) * 0.8);
    mixInto(rgb, BAND, sstep(Math.sin(z * 2.9 + big * 4 + y), 0.35, 0.8) * up * 0.45);
    mixInto(rgb, BELLY, (1 - sstep(y - lip(z), 0.0, 0.42)) * (z > 15 ? 0.5 : 0) + (1 - sstep(ny, -0.8, -0.1)) * (z < 15 ? 0.85 : 0.3));
    const m = 0.84 + 0.32 * fine;
    rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const headParts = [{ geometry: skin(h, headPaint, 0.85, 0.04), keepColor: true }];

  // --- The lower jaw -----------------------------------------------------------------------------
  const under = loft([
    [14.0, 13.3, 0.85, 0.6, 0.85],
    [14.9, 13.05, 1.2, 0.8, 1.05, 2.1],
    [16, 13.0, 1.1, 0.8, 0.95, 2.1],
    [17.2, 13.1, 0.9, 0.7, 0.8, 2.1],
    [18.2, 13.24, 0.76, 0.6, 0.64, 2.1],
    [18.9, 13.38, 0.58, 0.44, 0.48, 2],
    [19.35, 13.5, 0.26, 0.24, 0.26],
  ]);
  const j = new Sculpt(0.118);
  j.add(under, HIDE);
  j.map((d, x, y, z) => {
    const cut = y - (lip(z) - 0.02);
    const k = 0.1; const m = Math.max(k - Math.abs(d - cut), 0) / k;
    return Math.max(d, cut) + m * m * k * 0.25;
  }, [-2, 12.9, 13, 2, 14.8, 20]);
  j.sub(segsP([[0, 13.4, 15.0], [0, 13.42, 16.6], [0, 13.5, 18.2], [0, 13.6, 18.75]], [0.98, 0.68, 0.5, 0.36]), THROAT, { k: 0.08, ck: 0.05 });
  j.add(curveP([[0, 12.85, 15.0], [0, 13.06, 16.4], [0, 13.22, 17.6], [0, 13.34, 18.3]], [0.62, 0.52, 0.4, 0.22], 14), FLESH, { k: 0.12, ck: 0.05 });
  const jawPaint = (x, y, z, nx, ny, nz, rgb) => {
    if (rgb[0] > rgb[1] * 1.5) return;
    const fine = smoothNoise3(x * 3.1, y * 3.1, z * 3.1);
    const low = 1 - sstep(y, 12.7, 13.4);
    for (let i = 0; i < 3; i++) rgb[i] = mix(FLANK[i], BELLY[i], clamp01(low * 0.9 + 0.12));
    mixInto(rgb, BAND, sstep(Math.sin(z * 3.4 + 2 * smoothNoise3(z, y * 2, 0)), 0.5, 0.9) * (1 - low) * 0.4);
    const m = 0.84 + 0.32 * fine;
    rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const jawParts = [{ geometry: skin(j, jawPaint, 0.85, 0.04), keepColor: true }];

  // --- Teeth: thick curved spikes, longest a third of the way back from the nose, none alike -------
  const wet = [];
  for (const side of [1, -1]) {
    for (let i = 0; i < 12; i++) {
      const t = i / 11; const z = mix(19.25, 15.6, t);
      const L = (0.34 + 0.5 * Math.sin(clamp01(t * 1.5 + 0.18) * Math.PI)) * (i % 2 ? 0.78 : 1) * (t > 0.7 ? 0.7 : 1);
      const x = side * skull.width(z) * mix(0.62, 0.84, sstep(t, 0, 0.35));
      wet.push(tooth([x, lip(z) + 0.2, z], [side * 0.03, -1, -0.12], L * 0.85 + 0.14, 0.05 + L * 0.12));
    }
    for (let i = 0; i < 10; i++) {
      const t = i / 9; const z = mix(18.95, 15.9, t);
      const L = (0.24 + 0.24 * Math.sin(clamp01(t * 1.4 + 0.2) * Math.PI)) * (i % 2 ? 1 : 0.76);
      const x = side * under.width(z) * mix(0.55, 0.8, sstep(t, 0, 0.35));
      jawParts.push({ ...smoothPart(tooth([x, lip(z) - 0.24, z], [0, 1, -0.08], L * 0.85 + 0.14, 0.05 + L * 0.13).geometry), keepColor: true });
    }
  }
  EYES.forEach((e, i) => { const side = i ? -1 : 1; wet.push(...eyeball(e, 0.215, [side * 0.8, 0.02, 0.62], { iris: 0xd9952a, ring: 0x5a2d08, glint: [side * -0.3, 0.5] })); });
  const LID = shade(-0.02, 0.02, -0.08);
  const lids = mergeParts(EYES.map((e) => ({ ...eyelid(e, 0.232, 0xffffff), color: new THREE.Color(...LID) })));

  // The whole skull is grown about the back of the neck: five feet of it, on an animal forty long.
  const grown = (g, about) => { g.translate(0, -SKULL[0], -SKULL[1]); g.scale(GROW, GROW, GROW); g.translate(0, SKULL[0], SKULL[1]); return g; };
  // The seam of the skull is buried in the neck, so the two skins are the same colour where they meet.
  const wn = (x, y, z) => sstep(Math.hypot(Math.max(0, z - 8.8), Math.max(0, y - 12) * 0.6), 0, 4.6) * (z > 8.8 ? 1 : 0);
  return {
    body, head: grown(mergeParts(headParts)), jaw: grown(mergeParts(jawParts)), wet: grown(mergeParts(wet)), lids: grown(lids),
    data: {
      legs: gait(body, walkers),
      neck: weigh(body, wn),
      tail: weigh(body, (x, y, z) => clamp01((-z - 4.5) / 17)),
      breathe: weigh(body, (x, y, z) => (y > 7.4 && Math.abs(x) < 2.7 ? sstep(z, 0.8, 3.6) * (1 - sstep(z, 6.4, 8.8)) * (1 - 0.75 * sstep(y, 11.4, 13.2)) : 0)),
    },
  };
}

// A curved claw growing out of a toe.
function claw(at, dir, L, r) {
  const d = new THREE.Vector3(...dir).normalize();
  const P = (t, drop) => [at[0] + d.x * L * t, at[1] + d.y * L * t - drop, at[2] + d.z * L * t];
  const g = tube([P(-0.25, 0), P(0.2, -0.03), P(0.65, 0.06), P(1, 0.24)], [r * 0.9, r, r * 0.62, 0], { sides: 9, steps: 8, round: 1 });
  const A = lin(0x4a4034); const B = lin(0x171310);
  tintVertices(g, (x, y, z, c) => { const t = clamp01(Math.hypot(x - at[0], z - at[2]) / L); for (let i = 0; i < 3; i++) c[i] = mix(A[i], B[i], t); });
  return smoothPart(g);
}

export function tooth(at, dir, L, r) {
  const d = new THREE.Vector3(...dir).normalize();
  const P = (t, back) => [at[0] + d.x * L * t, at[1] + d.y * L * t, at[2] + d.z * L * t - back * L];
  const g = tube([P(0, 0), P(0.4, 0), P(0.75, 0.05), P(1, 0.14)], [r, r * 0.92, r * 0.58, 0], { sides: 6, steps: 4, round: 0 });
  const A = lin(0xb49a68); const B = lin(0xf0e6cc);
  tintVertices(g, (x, y, z, c) => { const t = sstep(Math.hypot(x - at[0], y - at[1], z - at[2]) / L, 0.1, 0.6); for (let i = 0; i < 3; i++) c[i] = mix(A[i], B[i], t); });
  return { geometry: g, keepColor: true };
}

export function tyrannosaurus({ scale = 1, back = 0x6b5f3a, belly = 0xc6b487, seed = 3, faces = 'x' } = {}) {
  const kept = once(`rex|${back}|${belly}`, () => sculptIt(back, belly));
  const phase = (seed * 0.618) % 1;
  return animal(kept, {
    neck: { pivot: NECK, weights: kept.data.neck }, skull: SKULL, jaw: after(JAW), eyes: after(EYE), rest: 0.05,
    tail: { weights: kept.data.tail, length: 17, sway: 2.1, speed: 0.75, lag: 1.9 },
    breathe: { weights: kept.data.breathe, amount: 0.1, speed: 1.25 }, legs: kept.data.legs,
  }, skins({ seed: 3, bump: 1.1, rough: 0.74 }), (pose, t, dt, eye) => {
    // It scans, and when somebody comes close it looks at them. Now and then it opens its jaws.
    const scan = 0.34 * Math.sin(t * 0.31) + 0.2 * Math.sin(t * 0.19 + 2);
    const near = 1 - sstep(eye.far, 38, 60);
    const at = eye.dz > -4 ? lookAt(eye, 0.62) : 0;
    pose.yaw = mix(scan, at, near) * 0.62; pose.turn = mix(scan, at, near) * 0.38;
    const roar = now_and_then(t, 14, 2.6, 3);
    pose.pitch = 0.05 * Math.sin(t * 0.4) - 0.16 * near + 0.16 * roar;
    pose.nod = 0.04 * Math.sin(t * 0.27 + 1) - 0.14 * near + 0.1 * roar;
    pose.tilt = 0.05 * Math.sin(t * 0.23);
    pose.jaw = 0.05 + 0.03 * Math.sin(t * 1.25) + 0.5 * roar;
    pose.breath = 1 + roar;
  }, { scale, faces, phase, name: 'tyrannosaurus' });
}
