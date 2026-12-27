// Ankylosaurus magniventris, the biggest of the armoured dinosaurs: about 27 feet long and wider than a
// car, with bone set in the skin of its back in rows, horns at the corners of its skull and a tail that
// ends in a club. Everything about it is LOW and WIDE, and a narrow one is a crocodile.
import * as THREE from 'three';
import { ellipsoidP, curveP, sphereP, boxP, onSurface, fieldNormal } from '../../models/ModelKit.js';
import {
  Sculpt, loft, skin, smoothPart, eyeball, eyelid, once, weigh, gait, animal, skins, mergeParts, smoothNoise3,
  mix, mixInto, sstep, clamp01, lin, now_and_then, lookAt,
} from './kit.js';

const NECK = [3.5, 5.0]; const SKULL = [3.45, 7.0]; const JAW = [3.05, 7.5]; const EYE = [3.72, 9.0]; const EYE_X = 0.92;

function sculptIt(hide, armor) {
  const HIDE = [0.3, 0.3, 0.3]; const BONE = [0.62, 0.62, 0.62];
  const torso = loft([
    [-14.6, 2.75, 0.4, 0.34, 0.34],
    [-12.5, 2.8, 0.42, 0.36, 0.36],
    [-10, 2.95, 0.58, 0.5, 0.52],
    [-8, 3.15, 1.0, 0.8, 0.95],
    [-6.2, 3.45, 2.0, 1.25, 1.55],
    [-4.2, 3.6, 3.35, 1.85, 1.95],
    [-1.6, 3.55, 4.2, 2.15, 2.1],
    [1.0, 3.5, 4.1, 2.0, 2.05],
    [3.2, 3.5, 3.2, 1.65, 1.8],
    [4.8, 3.5, 2.05, 1.3, 1.4],
    [6.0, 3.45, 1.35, 1.0, 1.1],
    [7.0, 3.42, 1.05, 0.88, 0.95],
    [7.6, 3.4, 0.7, 0.6, 0.6],
  ]);
  const s = new Sculpt(0.196);
  s.add(torso, HIDE);
  const hoofs = []; const legs = [];
  for (const side of [1, -1]) {
    const f = side * 0.4;
    const hip = [side * 2.4, 3.4, -3.8]; const knee = [side * 2.95, 2.2, -3.1 + f * 0.4]; const foot = [side * 2.8, 0.55, -3.75 + f];
    s.add(curveP([hip, knee, [side * 2.85, 1.2, -3.6 + f], foot], [1.45, 1.05, 0.74, 0.78], 16), HIDE, { k: 0.7 });
    s.add(ellipsoidP([side * 2.82, 0.42, -3.6 + f], [0.86, 0.48, 0.95]), HIDE, { k: 0.3 });
    for (const [a, r] of [[-0.55, 0.28], [0, 0.32], [0.55, 0.28]]) hoofs.push([[side * 2.82 + Math.sin(a) * 0.76, 0.24, -3.6 + f + Math.cos(a) * 0.86], a, r]);
    const g = -f; const sh = [side * 2.3, 3.2, 3.2]; const elb = [side * 3.1, 2.0, 2.9 + g * 0.3]; const hand = [side * 2.85, 0.5, 3.7 + g];
    s.add(curveP([sh, elb, [side * 2.9, 1.1, 3.35 + g], hand], [1.25, 0.88, 0.62, 0.66], 16), HIDE, { k: 0.6 });
    s.add(ellipsoidP([side * 2.87, 0.38, 3.82 + g], [0.76, 0.44, 0.8]), HIDE, { k: 0.28 });
    legs.push({ line: [hip, knee, foot], r: 1.25, beat: side > 0 ? 0 : 0.5 }, { line: [sh, elb, hand], r: 1.1, beat: side > 0 ? 0.25 : 0.75 });
    for (const [a, r] of [[-0.6, 0.24], [0, 0.28], [0.6, 0.24]]) hoofs.push([[side * 2.87 + Math.sin(a) * 0.66, 0.22, 3.82 + g + Math.cos(a) * 0.72], a, r]);
  }
  // The club: two great lumps fused round the last bones of the tail.
  for (const side of [1, -1]) s.add(ellipsoidP([side * 0.78, 2.72, -14.7], [0.92, 0.72, 1.35], [0, side * 0.22, 0]), BONE, { k: 0.3, ck: 0.3 });
  s.add(ellipsoidP([0, 2.75, -15.4], [0.6, 0.55, 0.62]), BONE, { k: 0.3, ck: 0.3 });
  const bare = s.snapshot();
  // Osteoderms: keeled plates set in the hide, each standing on the skin where the skin really is.
  const plate = (x, y, z, r, keel, peak) => {
    const at = onSurface(bare, [x, y, z], -r * 0.12); const n = fieldNormal(bare, at);
    const N3 = new THREE.Vector3(...n); const back = new THREE.Vector3(0, 0.08, -1); back.addScaledVector(N3, -back.dot(N3)).normalize();
    const tip = [at[0] + n[0] * r * peak + back.x * r * 0.7, at[1] + n[1] * r * peak + back.y * r * 0.7, at[2] + n[2] * r * peak + back.z * r * 0.7];
    const fore = [at[0] - back.x * r * 0.75, at[1] - back.y * r * 0.75, at[2] - back.z * r * 0.75];
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(N3, back), N3, back));
    const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
    s.add(ellipsoidP(at, [r * 0.82, r * 0.36, r], [e.x, e.y, e.z]), BONE, { k: 0.06, ck: 0.05 });
    s.add(curveP([fore, [at[0] + n[0] * r * 0.32, at[1] + n[1] * r * 0.32, at[2] + n[2] * r * 0.32], tip], [r * 0.2, r * 0.42, r * keel], 7), BONE, { k: 0.12, ck: 0.05 });
  };
  for (let i = 0; i < 12; i++) {
    const z = mix(4.2, -6.4, i / 11); const w = torso.width(z); const a = torso.above(z); const c = torso.centre(z);
    for (const [u, r] of [[0.24, 0.42], [0.7, 0.5], [1.12, 0.52]]) {
      if (z < -5 && u > 1) continue;
      const zz = z + (u > 0.5 && u < 1 ? -0.44 : 0);
      for (const side of [1, -1]) plate(side * w * Math.sin(u), c + a * Math.cos(u), zz, r * (z > 3 || z < -4.6 ? 0.76 : 1) * (0.9 + 0.2 * smoothNoise3(i * 2.1, u * 7, side)), 0.1, 0.62);
    }
  }
  // The flank's row are spikes, and they point out and back.
  for (let i = 0; i < 9; i++) {
    const z = mix(4.4, -6.2, i / 8); const w = torso.width(z);
    for (const side of [1, -1]) {
      const at = onSurface(bare, [side * w, torso.centre(z) + 0.35, z], -0.12); const L = 0.95 * (1 - 0.45 * Math.abs(i / 8 - 0.35));
      s.add(curveP([at, [at[0] + side * L * 0.6, at[1] + 0.06, at[2] - L * 0.22], [at[0] + side * L * 1.05, at[1] + 0.16, at[2] - L * 0.72]], [0.46, 0.28, 0.06], 8), BONE, { k: 0.14, ck: 0.06 });
    }
  }
  for (let i = 0; i < 7; i++) {
    const z = mix(-7, -12.4, i / 6);
    for (const side of [1, -1]) { const at = onSurface(bare, [side * torso.width(z), torso.centre(z) + 0.1, z], -0.06); s.add(curveP([at, [at[0] + side * 0.42, at[1] + 0.06, at[2] - 0.3]], [0.26, 0.05], 5), BONE, { k: 0.08, ck: 0.05 }); }
    plate(0, torso.centre(z) + torso.above(z), z - 0.3, 0.3, 0.12, 0.6);
  }
  // Half collars of bone over the neck.
  for (const [z, r] of [[5.1, 0.36], [6.15, 0.3]]) {
    const pts = []; for (let i = 0; i <= 8; i++) { const a = mix(-1.35, 1.35, i / 8); pts.push([Math.sin(a) * torso.width(z) * 1.0, torso.centre(z) + Math.cos(a) * torso.above(z) * 1.02, z]); }
    s.add(curveP(pts, r, 24), BONE, { k: 0.1, ck: 0.05 });
    for (const a of [-1.2, -0.45, 0.45, 1.2]) plate(Math.sin(a) * (torso.width(z) + r * 0.7), torso.centre(z) + Math.cos(a) * (torso.above(z) + r * 0.7), z, 0.36, 0.1, 0.9);
  }
  s.sub(boxP([0, -1, 0], [8, 1, 24]));

  const base = new THREE.Color(hide).getHSL({}); const bone = new THREE.Color(armor).getHSL({});
  const shade = (b, dh, ds, dl) => lin(new THREE.Color().setHSL(b.h + dh, clamp01(b.s + ds), clamp01(b.l + dl)));
  const FLANK = shade(base, -0.01, 0.12, -0.02); const BACK = shade(base, -0.03, 0.16, -0.12); const PALE = shade(base, 0.02, 0.2, 0.2); const FOOT = shade(base, 0, 0.02, -0.24);
  const B1 = shade(bone, 0.0, 0.12, 0.03); const B2 = shade(bone, -0.03, 0.1, -0.2);
  const colour = (rgb, x, y, z, ny, h) => {
    const plateness = sstep(rgb[0], 0.38, 0.54);
    const big = smoothNoise3(x * 0.5 + 5, y * 0.5, z * 0.5); const fine = smoothNoise3(x * 2.1, y * 2.1, z * 2.1 + 7);
    for (let i = 0; i < 3; i++) rgb[i] = mix(FLANK[i], BACK[i], clamp01(sstep(h, -0.1, 0.55) + (big - 0.5) * 0.7));
    mixInto(rgb, PALE, clamp01(Math.max((1 - sstep(ny, -0.7, 0.05)) * 0.8, 1 - sstep(h, -0.9, -0.25))) * (0.7 + 0.3 * fine));
    if (plateness > 0) {
      const c = [0, 0, 0]; for (let i = 0; i < 3; i++) c[i] = mix(B2[i], B1[i], clamp01(sstep(ny, -0.4, 0.75) * 0.8 + (fine - 0.5) * 0.7 + 0.1));
      mixInto(rgb, c, plateness);
    }
    const m = 0.84 + 0.32 * fine; rgb[0] *= m; rgb[1] *= m; rgb[2] *= m;
  };
  const paint = (x, y, z, nx, ny, nz, rgb) => {
    const zc = Math.max(-14.4, Math.min(7.4, z)); const c = torso.centre(zc);
    colour(rgb, x, y, z, ny, (y - c) / (y > c ? torso.above(zc) : torso.below(zc)));
    mixInto(rgb, FOOT, (1 - sstep(y, 0.4, 1.7)) * 0.7);
  };
  const bodyParts = [{ geometry: skin(s, paint, 0.6), keepColor: true }];
  for (const [at, a, r] of hoofs) {
    const g = new THREE.SphereGeometry(1, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62); g.scale(r * 0.9, r, r); g.rotateX(0.4); g.rotateY(a); g.translate(at[0], at[1] - 0.1, at[2]);
    bodyParts.push({ ...smoothPart(g, 0x3b3226) });
  }

  // --- Head: a wide flat wedge, plated over, with a horn at each back corner ------------------
  const lip = (z) => mix(2.88, 3.0, sstep(z, 8, 10.4));
  const skull = loft([
    [6.3, 3.4, 0.8, 0.7, 0.75],
    [7.1, 3.5, 1.22, 0.88, 0.95, 2.3],
    [8.0, 3.52, 1.4, 0.88, 0.95, 2.5],
    [9.0, 3.42, 1.2, 0.8, 0.85, 2.5],
    [9.9, 3.28, 0.98, 0.7, 0.7, 2.5],
    [10.6, 3.12, 0.78, 0.5, 0.5, 2.4],
    [11.0, 2.98, 0.42, 0.24, 0.25],
  ]);
  const h = new Sculpt(0.105);
  h.add(skull, HIDE);
  for (const side of [1, -1]) {
    h.add(curveP([[side * 1.0, 3.95, 7.4], [side * 1.45, 4.2, 6.95], [side * 1.85, 4.35, 6.35]], [0.46, 0.32, 0.06], 8), BONE, { k: 0.16, ck: 0.06 });
    h.add(curveP([[side * 1.15, 2.95, 7.7], [side * 1.55, 2.62, 7.35], [side * 1.85, 2.4, 6.85]], [0.42, 0.28, 0.06], 8), BONE, { k: 0.16, ck: 0.06 });
    h.add(curveP([[side * 0.82, 4.18, 8.4], [side * 1.02, 4.1, 9.0], [side * 0.92, 3.88, 9.5]], [0.2, 0.18, 0.12], 8), BONE, { k: 0.12, ck: 0.06 });
    h.sub(ellipsoidP([side * 0.74, 3.12, 10.45], [0.18, 0.14, 0.2]), lin(0x17110c), { k: 0.08, ck: 0.05 });
  }
  const roof = h.snapshot();
  for (const [x, z, r] of [[0, 7.5, 0.42], [0.62, 7.95, 0.36], [0, 8.35, 0.4], [0.5, 8.85, 0.3], [0, 9.2, 0.36], [0.46, 9.65, 0.28], [0, 9.95, 0.3], [0.36, 10.3, 0.22]]) {
    for (const side of x ? [1, -1] : [1]) { const at = onSurface(roof, [side * x, 4.4, z], -0.05); h.add(ellipsoidP(at, [r, 0.15, r * 1.05]), BONE, { k: 0.05, ck: 0.05 }); }
  }
  h.map((d, x, y, z) => { if (z < 7.6) return d; const cut = lip(z) - 0.9 * (1 - sstep(z, 7.6, 8.4)) - y; const k = 0.08; const m = Math.max(k - Math.abs(d - cut), 0) / k; return Math.max(d, cut) + m * m * k * 0.25; }, [-1.7, 1.8, 7.6, 1.7, 3.5, 11.2]);
  h.add(curveP([[0.62, 3.0, 10.35], [0.4, 2.92, 10.86], [0, 2.9, 11.02], [-0.4, 2.92, 10.86], [-0.62, 3.0, 10.35]], 0.15, 16), lin(0x4a3f30), { k: 0.12, ck: 0.05 });
  const EYES = [1, -1].map((side) => [side * EYE_X, EYE[0], EYE[1]]);
  EYES.forEach((e, i) => {
    const side = i ? -1 : 1;
    h.sub(sphereP([e[0] + side * 0.12, e[1], e[2] + 0.02], 0.185), lin(0x17110c), { k: 0.05 });
  });
  const headPaint = (x, y, z, nx, ny, nz, rgb) => { if (rgb[0] < 0.12) return; colour(rgb, x, y, z, ny, (y - 3.3) / 0.9); };
  const j = new Sculpt(0.125);
  j.add(loft([[7.2, 2.85, 0.7, 0.4, 0.5], [8.2, 2.75, 1.0, 0.45, 0.5], [9.3, 2.75, 0.85, 0.42, 0.42], [10.2, 2.82, 0.66, 0.35, 0.34], [10.75, 2.86, 0.34, 0.2, 0.2]]), HIDE);
  j.map((d, x, y, z) => { const cut = y - (lip(z) - 0.02); const k = 0.06; const m = Math.max(k - Math.abs(d - cut), 0) / k; return Math.max(d, cut) + m * m * k * 0.25; }, [-1.4, 2.5, 7, 1.4, 3.4, 11]);
  const wet = mergeParts(EYES.flatMap((e, i) => eyeball(e, 0.17, [i ? -1 : 1, 0.05, 0.35], { iris: 0xc48a34, glint: [i ? 0.3 : -0.3, 0.5] })));
  const LID = new THREE.Color(...BACK);
  const lids = mergeParts(EYES.map((e, i) => ({ ...eyelid([0, 0, 0], 0.187), color: LID, rotation: [0, i ? -1.1 : 1.1, 0], position: e })));
  const body = mergeParts(bodyParts);
  return {
    body, head: skin(h, headPaint, 1.0, 0.04), jaw: skin(j, (x, y, z, nx, ny, nz, rgb) => colour(rgb, x, y, z, ny, -1), 1.0, 0.04), wet, lids,
    data: {
      legs: gait(body, legs),
      neck: weigh(body, (x, y, z) => (z > 4.2 && Math.abs(x) < 2.2 && y > 1.7 ? sstep(z, 4.4, 6.9) : 0)),
      tail: weigh(body, (x, y, z) => clamp01((-z - 6.2) / 9)),
      breathe: weigh(body, (x, y, z) => (y > 1.6 ? sstep(z, -4.6, -2.4) * (1 - sstep(z, 1.6, 3.4)) * sstep(Math.abs(x), 1.4, 3) : 0)),
    },
  };
}

export function ankylosaurus({ scale = 1, hide = 0x847768, armor = 0x9c9280, seed = 7, faces = 'x' } = {}) {
  const kept = once(`ankylo|${hide}|${armor}`, () => sculptIt(hide, armor));
  const phase = (seed * 0.618) % 1;
  return animal(kept, {
    neck: { pivot: NECK, weights: kept.data.neck }, skull: SKULL, jaw: JAW, eyes: EYE,
    tail: { weights: kept.data.tail, length: 9, sway: 2.0, speed: 0.8, lag: 0.9 },
    breathe: { weights: kept.data.breathe, amount: 0.08, speed: 1.3 }, lidOpen: -1.5, legs: kept.data.legs,
  }, skins({ seed: 11, grid: 18, big: 0.14, bump: 1.0, rough: 0.84 }), (pose, t, dt, eye) => {
    const near = 1 - sstep(eye.far, 18, 32); const at = eye.dz > -2 ? lookAt(eye, 0.5) : 0;
    const idle = 0.3 * Math.sin(t * 0.37) + 0.1 * Math.sin(t * 0.9 + 1);
    pose.yaw = mix(idle, at, near) * 0.6; pose.turn = mix(idle, at, near) * 0.4;
    const crop = now_and_then(t, 12, 7, phase * 12) * (1 - near);
    pose.pitch = -0.16 * crop + 0.05 * near; pose.nod = -0.2 * crop;
    pose.jaw = 0.03 + 0.05 * crop * (1 + Math.sin(t * 5)); pose.jawEase = 16;
    pose.sway = 1 + near * 0.5; // somebody close: the club starts to swing
  }, { scale, faces, phase, name: 'ankylosaurus' });
}
