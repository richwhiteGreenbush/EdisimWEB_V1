import * as THREE from 'three';
import { standard, mesh, group, seededRandom } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { Sculpt, polygonize, sphereP, ellipsoidP, segsP, curveP, tube, grainBump } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { Soup, at, fbm, Limbs, layLeg, legRadii, footStep, stridePerCycle, stepWatcher, rgb, blend, scaled, shade, clamp, lerp, smooth, TAU, Nearby } from './kit.js';

// THE ANT, and the line of them.
//
// What makes it an ant, in the order each one buys it: the pinched waist with its upright scale; the
// ELBOWED antennae; a head broader at the back than the front, with toothed jaws; and legs on the middle
// section only, long and wiry, in the body's own colour. Everything is measured in units of a 5.5ft ant.

const CHITIN = 0x7a3d1f;
const UP = 1.42; // the height the body is carried at

// Feet as they stand, and the hips they hang from. Side +1 is the ant's left (+X).
const LEGS = [
  { hip: [0.2, 1.14, 0.56], foot: [1.18, 0, 1.72], femur: 0.98, shin: 1.06, foot2: 0.34, tripod: 0 },
  { hip: [0.22, 1.12, 0.14], foot: [1.62, 0, 0.02], femur: 1.04, shin: 1.1, foot2: 0.36, tripod: 0.5 },
  { hip: [0.18, 1.12, -0.24], foot: [1.3, 0, -1.98], femur: 1.3, shin: 1.42, foot2: 0.42, tripod: 0 },
];

function palette(color) {
  const base = color ?? CHITIN;
  return {
    mid: rgb(shade(base, 0.004, 0.12, 0.05)), head: rgb(shade(base, 0, 0.08, 0.0)), rear: rgb(shade(base, -0.01, -0.04, -0.13)),
    lip: rgb(shade(base, 0.02, 0.05, 0.13)), leg: rgb(shade(base, 0.006, 0.08, 0.03)), foot: rgb(shade(base, 0.015, 0.02, 0.12)), dark: rgb(0x1b100a),
  };
}

const bodies = new Map(); // sculpted once per look; every caller takes a copy

export function antBody({ color = CHITIN, soldier = false, cell = 0.062, queen = false } = {}) {
  const key = `${color}|${soldier}|${cell}|${queen}`;
  if (!bodies.has(key)) bodies.set(key, sculptAnt({ color, soldier, cell, queen }));
  return bodies.get(key).clone();
}

function sculptAnt({ color, soldier, cell, queen }) {
  const C = palette(color);
  const s = new Sculpt(cell);
  // Middle: three humps with a groove behind the second, and the six hips under it.
  s.add(ellipsoidP([0, 1.5, 0.58], [0.33, 0.31, 0.4], [0.18, 0, 0]), C.mid);
  s.add(ellipsoidP([0, 1.52, 0.2], [0.26, 0.27, 0.32]), C.mid, { k: 0.12 });
  s.add(ellipsoidP([0, 1.42, -0.2], [0.24, 0.25, 0.3], [-0.2, 0, 0]), C.mid, { k: 0.08 });
  for (const leg of LEGS) for (const sx of [-1, 1]) {
    s.add(segsP([[sx * leg.hip[0] * 0.55, 1.34, leg.hip[2] * 0.96], [sx * leg.hip[0], 1.14, leg.hip[2]]], [0.13, 0.1]), C.leg, { k: 0.07 });
  }
  // The waist: a thread with a scale standing on it.
  s.add(segsP([[0, 1.3, -0.4], [0, 1.24, -0.62], [0, 1.3, -0.86]], [0.1, 0.075, 0.1]), C.mid, { k: 0.05 });
  s.add(ellipsoidP([0, 1.42, -0.62], [0.17, 0.24, 0.075], [0.12, 0, 0]), C.mid, { k: 0.06 });
  // Neck and head. The head tips down, and its back corners are its widest part.
  const big = soldier ? 1.22 : 1;
  const hz = 1.36 + (big - 1) * 0.5, hy = 1.6;
  s.add(segsP([[0, 1.54, 0.86], [0, 1.58, 1.06]], [0.15, 0.13]), C.dark, { k: 0.05 });
  const tilt = [0.42, 0, 0];
  s.add(ellipsoidP([0, hy, hz], [0.42 * big, 0.33 * big, 0.5 * big], tilt), C.head, { k: 0.05 });
  for (const sx of [-1, 1]) s.add(ellipsoidP([sx * 0.2 * big, hy + 0.1, hz - 0.17 * big], [0.26 * big, 0.25 * big, 0.28 * big], tilt), C.head, { k: 0.14 });
  s.add(ellipsoidP([0, hy - 0.16 * big, hz + 0.36 * big], [0.25 * big, 0.17 * big, 0.2 * big], tilt), C.head, { k: 0.1 });
  // Rear. A blunt front face, a full belly and a pointed end.
  const L = queen ? 1.75 : 1, W = queen ? 1.25 : 1;
  const gz = -1.58 - (L - 1) * 0.85;
  s.add(ellipsoidP([0, 1.46, gz], [0.64 * W, 0.6 * W, 0.84 * L]), C.rear, { k: 0.05 });
  s.add(ellipsoidP([0, 1.38, gz - 0.62 * L], [0.3 * W, 0.28 * W, 0.42 * L]), C.rear, { k: 0.3 });
  // Its plates overlap like roof tiles: each swells toward its back edge and stops.
  const plate = 0.37 * L, z0 = -0.86;
  s.map((d, x, y, z) => {
    if (z > z0) return d;
    const f = ((z0 - z) / plate) % 1;
    return d - 0.034 * smooth(f, 0, 0.8) * (1 - smooth(f, 0.9, 1)) + 0.012;
  }, [-1.2, 0.3, gz - 2, 1.2, 2.6, z0 + 0.05]);
  const geometry = polygonize(s, {
    uvScale: 1.6, normalH: 0.5,
    tint: (x, y, z, nx, ny, nz, c) => {
      const k = 0.9 + 0.16 * ny;
      if (z < z0) {
        const f = ((z0 - z) / plate) % 1;
        const lip = smooth(f, 0.72, 0.86) * (1 - smooth(f, 0.95, 1));
        for (let i = 0; i < 3; i++) c[i] = lerp(c[i], C.lip[i], lip * 0.55);
      }
      for (let i = 0; i < 3; i++) c[i] *= k;
    },
  });
  const parts = [{ geometry, keepColor: true }];
  // Jaws: two curved blades that meet, with teeth along the inside.
  const jaw = (sx) => {
    const y = hy - 0.32 * big, z = hz + 0.44 * big;
    parts.push({
      geometry: tube([[sx * 0.24 * big, y + 0.06, z - 0.06], [sx * 0.29 * big, y - 0.01, z + 0.16 * big], [sx * 0.2 * big, y - 0.05, z + 0.36 * big], [sx * 0.03, y - 0.06, z + 0.42 * big]],
        [0.07 * big, 0.1 * big, 0.075 * big, 0.012], { sides: 8, steps: 9, section: () => [0.55, 1], frame: () => [0, 1, 0] }),
      color: new THREE.Color(...scaled(C.head, 0.62)),
    });
    for (let i = 0; i < 4; i++) {
      const t = i / 3;
      const p = [sx * lerp(0.19, 0.06, t) * big, y - 0.04, z + lerp(0.12, 0.34, t) * big];
      parts.push({ geometry: tube([p, [p[0] - sx * 0.09 * big, p[1], p[2] + 0.015]], [0.032 * big, 0], { sides: 5, steps: 1, straight: true }), color: new THREE.Color(...C.dark) });
    }
  };
  jaw(1); jaw(-1);
  // Compound eyes sit on the sides of the head, and carry one point of light each.
  for (const sx of [-1, 1]) {
    const eye = new THREE.SphereGeometry(0.135 * big, 14, 10); eye.scale(0.62, 0.95, 1.15);
    parts.push({ geometry: eye, color: 0x100b09, position: [sx * 0.385 * big, hy + 0.13 * big, hz + 0.05], rotation: [0.3, 0, sx * -0.2] });
    parts.push({ geometry: new THREE.SphereGeometry(0.026 * big, 6, 5), color: 0xf4f2ea, position: [sx * 0.455 * big, hy + 0.2 * big, hz + 0.1] });
  }
  return mergeParts(parts);
}

// ---------------------------------------------------------------------------
// The limbs of one ant: six legs and two antennae, laid into a Limbs mesh from `first`.
// ---------------------------------------------------------------------------

const FEELER = 9;
const feelerRadii = [0.05, 0.043, 0.042, 0.05, 0.04, 0.044, 0.048, 0.044, 0];
const _f = new Float64Array(FEELER * 3);
const _step = [0, 0];

export function antLimbSpecs(color, S = 1) {
  const C = palette(color);
  const leg = { radii: legRadii(0.062 * S), colors: [C.leg, C.leg, C.mid, C.mid, C.leg, scaled(C.leg, 0.8), C.leg, C.leg, C.foot, C.foot, C.foot] };
  const feeler = { radii: feelerRadii.map((r) => r * S), colors: [C.head, C.leg, C.leg, scaled(C.leg, 0.75), C.leg, C.foot, C.foot, C.foot, C.foot] };
  return [leg, leg, leg, leg, leg, leg, feeler, feeler];
}
const GEAR = LEGS.map((l) => ({ femur: l.femur, shin: l.shin, foot: l.foot2, hip: 0.13 }));

/**
 * Lays one ant's limbs. (x, y, z, yaw) is where its body is, `phase` how far through its step, `lift` how much
 * it is really walking (0 standing, 1 walking), `wave` a clock for the antennae.
 */
export function layAnt(limbs, first, S, x, y, z, yaw, phase, lift, wave, big = 1, slope = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const gear = GEAR;
  for (let i = 0; i < 6; i++) {
    const L = LEGS[i % 3], side = i < 3 ? 1 : -1;
    footStep(phase + L.tripod + (side > 0 ? 0 : 0.5), 1.05 * lift, 0.34 * lift, _step);
    const hx = L.hip[0] * side * S, hz = L.hip[2] * S, fx = L.foot[0] * side * S, fz = (L.foot[2] + _step[0]) * S;
    const g = gear[i % 3];
    if (g.S !== S) { g.S = S; const o = LEGS[i % 3]; g.femur = o.femur * S; g.shin = o.shin * S; g.foot = o.foot2 * S; g.hip = 0.13 * S; }
    layLeg(limbs, first + i, g, x + hx * c + hz * s, y + L.hip[1] * S + hz * slope, z - hx * s + hz * c, x + fx * c + fz * s, y + (0.03 + _step[1]) * S + fz * slope, z - fx * s + fz * c);
  }
  for (const side of [1, -1]) {
    const w = wave + (side > 0 ? 0 : 1.9);
    const swing = Math.sin(w * 2.3) * 0.16, dip = Math.sin(w * 3.7 + 1) * 0.16;
    const bx = side * 0.15 * big, by = 1.7, bz = 1.62 + (big - 1) * 0.7;
    const ex = side * (0.62 + swing * 0.5), ey = 2.18 + dip * 0.4, ez = bz + 0.52;
    const tx = side * (0.86 + swing), ty = 1.62 + dip, tz = bz + 1.42 + swing * 0.3;
    for (let i = 0; i < FEELER; i++) {
      let px, py, pz;
      if (i <= 3) { const t = i / 3; px = lerp(bx, ex, t); py = lerp(by, ey, t) + Math.sin(t * Math.PI) * 0.06; pz = lerp(bz, ez, t); } else {
        const t = (i - 3) / 5; px = lerp(ex, tx, t); py = lerp(ey, ty, t) + Math.sin(t * Math.PI) * 0.1; pz = lerp(ez, tz, t);
      }
      _f[i * 3] = x + (px * c + pz * s) * S; _f[i * 3 + 1] = y + (py + pz * slope) * S; _f[i * 3 + 2] = z + (-px * s + pz * c) * S;
    }
    limbs.set(first + (side > 0 ? 6 : 7), _f, c * 0.3 + s, 1.4, -s * 0.3 + c);
  }
}

const shell = (seed) => ({ vertexColors: true, roughness: 0.34, metalness: 0.06, bumpMap: grainBump(seed, { size: 128, dots: 900, min: 0.7, max: 1.6, contrast: 0.3 }), bumpScale: 0.25 });

export const ANT_STRIDE = stridePerCycle(1.05);

/**
 * One ant. Its legs step whenever it really travels, so a student's program makes it WALK rather than slide.
 */
export function ant({ length = 5.5, color = CHITIN, soldier = false, seed = 3, queen = false, detail = 1 } = {}) {
  const S = length / 5.5;
  const g = group();
  const material = standard(shell(seed));
  const body = mesh(antBody({ color, soldier, queen, cell: 0.084 / detail }), material);
  body.scale.setScalar(S);
  g.add(body);
  const limbs = new Limbs(antLimbSpecs(color, S), { sides: 8 });
  const legs = mesh(limbs.geometry, material);
  legs.frustumCulled = false;
  g.add(legs);
  const rng = seededRandom(seed);
  let wave = rng() * 20, phase = rng(), lift = 0;
  const big = soldier ? 1.22 : 1;
  const lay = () => { layAnt(limbs, 0, S, 0, 0, 0, 0, phase, 0.22 + lift * 0.78, wave, big); limbs.commit(); };
  lay();
  const watch = stepWatcher(g);
  g.userData.tick = {
    update(dt) {
      const m = watch.step();
      const went = m.ahead + Math.abs(m.turn) * 1.4 * S;
      const walking = Math.abs(went) > 0.002;
      if (!walking && reducedMotion()) return;
      wave += dt * (walking ? 1.5 : 1);
      lift = lerp(lift, walking ? 1 : 0, 1 - Math.exp(-dt * 9));
      phase += clamp(went, -0.5 * S, 0.5 * S) / (ANT_STRIDE * S);
      body.position.y = lift * Math.sin(phase * TAU * 2) * 0.03 * S;
      lay();
    },
  };
  return g;
}

// ---------------------------------------------------------------------------
// The line
// ---------------------------------------------------------------------------

const cargoKinds = ['leaf', 'crumb', 'petal', 'seed'];

function cargoPart(kind, seed) {
  const rng = seededRandom(seed);
  const at = [0, 1.9, 2.3];
  if (kind === 'crumb') {
    const s = new Sculpt(0.16);
    s.add(ellipsoidP([0, 0, 0], [0.62, 0.5, 0.56]), 0xe9cf98);
    for (let i = 0; i < 5; i++) s.add(sphereP([(rng() - 0.5) * 0.7, (rng() - 0.4) * 0.5, (rng() - 0.5) * 0.7], 0.3), i % 2 ? 0xf3deb0 : 0xd9b777, { k: 0.12 });
    return { geometry: polygonize(s), keepColor: true, position: [0, 1.78, 2.42] };
  }
  if (kind === 'seed') return { geometry: tube([[-0.55, 0, 0], [0, 0.05, 0], [0.62, 0, 0]], [0.06, 0.34, 0.02], { sides: 9, steps: 7 }), color: 0xc79a4e, position: [0, 1.62, 2.4], rotation: [0, 0.3, 0.12] };
  // A cut piece of leaf or a petal, held up like a sail.
  const n = 14, w = kind === 'leaf' ? 1.15 : 0.85, h = kind === 'leaf' ? 1.5 : 1.7;
  const P = [], I = [], U = [], C = [];
  const a = rgb(kind === 'leaf' ? 0x5c9a34 : 0xf0729c), b = rgb(kind === 'leaf' ? 0x86bd4c : 0xffc2d4);
  for (const side of [1, -1]) {
    const base = P.length / 3;
    P.push(0, h * 0.5, 0.06 * side + 0.12); U.push(0.5, 0.5); C.push(...b);
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * TAU, r = 1 + 0.08 * Math.sin(t * 3 + seed);
      const px = Math.cos(t) * w * r, py = h * 0.5 + Math.sin(t) * h * 0.5 * r;
      P.push(px, py, 0.02 * side + 0.16 * px * px * 0.5); U.push(0.5 + px / 3, py / 3); C.push(...a);
    }
    for (let i = 0; i < n; i++) if (side > 0) I.push(base, base + 1 + i, base + 2 + i); else I.push(base, base + 2 + i, base + 1 + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  return { geometry: g, keepColor: true, position: [at[0], 1.55, at[2]], rotation: [-0.5, (rng() - 0.5) * 1.2, (rng() - 0.5) * 0.5] };
}

/**
 * Ants going round a closed path for ever, legs and all. `points` are [x, z] or [x, z, y]; `load` is how far along
 * (0 to 1) they pick something up, and they put it down just before the end. Returns { object3D, update(dt) }.
 */
export function marchers({ points, count, S, speed = 4.4, load = 1, color = CHITIN, seed = 5, cell = 0.17, material }) {
  const rng = seededRandom(seed);
  const g = group();
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z, y = 0]) => new THREE.Vector3(x, y, z)), true, 'centripetal');
  curve.arcLengthDivisions = 400;
  const total = curve.getLength();
  const N = 600; // looked up rather than solved every frame
  const table = new Float32Array((N + 1) * 6);
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    curve.getPointAt((i / N) % 1, p); curve.getTangentAt((i / N) % 1, t);
    table.set([p.x, p.y, p.z, t.x, t.z, t.y / Math.max(0.3, Math.hypot(t.x, t.z))], i * 6);
  }
  const plain = antBody({ color, cell });
  const loaded = load < 1 ? cargoKinds.map((k, i) => mergeParts([{ geometry: plain, keepColor: true }, cargoPart(k, seed + i)])) : [];
  const limbs = new Limbs(Array.from({ length: count }, () => antLimbSpecs(color, S)).flat(), { sides: 4 });
  const legs = mesh(limbs.geometry, material);
  legs.frustumCulled = false;
  g.add(legs);
  const ants = [];
  for (let i = 0; i < count; i++) {
    const m = mesh(plain, material);
    m.scale.setScalar(S);
    m.rotation.order = 'YXZ';
    g.add(m);
    ants.push({ m, at: ((i + 0.3 + rng() * 0.4) / count) * total, mood: rng() * TAU, phase: rng(), wave: rng() * 30, kind: i % 4 });
  }
  let clock = 0;
  const update = (dt) => {
    clock += dt;
    for (let i = 0; i < count; i++) {
      const a = ants[i];
      // They hurry and hesitate, but never catch the one in front.
      const went = speed * (1 + 0.22 * Math.sin(clock * 0.6 + a.mood)) * dt;
      a.at = (a.at + went) % total; a.phase += went / (ANT_STRIDE * S); a.wave += dt * 1.6;
      const u = (a.at / total) * N, k = Math.min(N - 1, Math.floor(u)), f = u - k, o = k * 6, q = o + 6;
      const x = lerp(table[o], table[q], f), y = lerp(table[o + 1], table[q + 1], f), z = lerp(table[o + 2], table[q + 2], f);
      const yaw = Math.atan2(lerp(table[o + 3], table[q + 3], f), lerp(table[o + 4], table[q + 4], f)), slope = lerp(table[o + 5], table[q + 5], f);
      const geometry = a.at / total > load && a.at / total < 0.985 ? loaded[a.kind] : plain;
      if (a.m.geometry !== geometry) a.m.geometry = geometry;
      a.m.position.set(x, y + Math.sin(a.phase * TAU * 2) * 0.03 * S, z);
      a.m.rotation.set(-Math.atan(slope), yaw, 0);
      layAnt(limbs, i * 8, S, x, y, z, yaw, a.phase, 1, a.wave, 1, slope);
    }
    limbs.commit();
  };
  update(0);
  return { object3D: g, update };
}

/** One ant standing still, as parts for a bigger prop. */
export function posedAnt({ S = 1, color = CHITIN, phase = 0.2, wave = 0, cell = 0.125, queen = false, soldier = false, slope = 0 } = {}) {
  const limbs = new Limbs(antLimbSpecs(color, S), { sides: 5 });
  layAnt(limbs, 0, S, 0, 0, 0, 0, phase, 0.6, wave, soldier ? 1.22 : 1, slope);
  const body = antBody({ color, cell, queen, soldier });
  body.scale(S, S, S);
  if (slope) body.rotateX(-Math.atan(slope));
  return mergeParts([{ geometry: body, keepColor: true }, { geometry: limbs.geometry, keepColor: true }]);
}

/** The line of foragers. Scenery: it takes no clicks, so the ants a student programs are the single ones. */
export function antLine({ points = [[-3, -20], [3, -20], [3, 20], [-3, 20]], count = 14, length = 5, speed = 4.4, load = 0.5, color = CHITIN, seed = 5 } = {}) {
  const line = marchers({ points, count, S: length / 5.5, speed, load, color, seed, material: standard({ vertexColors: true, roughness: 0.38, metalness: 0.05 }) });
  line.object3D.traverse((n) => { n.raycast = () => {}; });
  line.object3D.userData.tick = { update(dt) { if (!reducedMotion()) line.update(Math.min(dt, 0.1)); } };
  return line.object3D;
}

// ---------------------------------------------------------------------------
// Aphids
// ---------------------------------------------------------------------------

function aphidParts(color, cell = 0.07) {
  const lite = cell > 0.1;
  const s = new Sculpt(cell);
  const base = rgb(color), pale = rgb(shade(color, 0.01, -0.05, 0.12)), dark = rgb(shade(color, 0, 0.05, -0.14));
  s.add(ellipsoidP([0, 0.72, -0.2], [0.5, 0.48, 0.68]), base);
  s.add(ellipsoidP([0, 0.68, 0.42], [0.34, 0.33, 0.4]), base, { k: 0.18 });
  s.add(ellipsoidP([0, 0.64, 0.82], [0.25, 0.22, 0.2]), dark, { k: 0.08 });
  s.add(segsP([[0, 0.66, -0.8], [0, 0.72, -1.05]], [0.12, 0.05]), dark, { k: 0.08 });
  s.map((d, x, y, z) => d + 0.016 * Math.max(0, Math.cos(z * 19)) ** 6, [-1, 0.6, -1.1, 1, 1.5, 0.5]);
  const parts = [{
    geometry: polygonize(s, { uvScale: 1.5, tint: (x, y, z, nx, ny, nz, c) => {
      const k = smooth(ny, -0.6, 0.9); for (let i = 0; i < 3; i++) c[i] = lerp(c[i] * 0.82, lerp(c[i], pale[i], 0.35), k);
    } }),
    keepColor: true,
  }];
  const D = new THREE.Color(...dark);
  for (const sx of [-1, 1]) {
    parts.push({ geometry: tube([[sx * 0.25, 1.0, -0.55], [sx * 0.33, 1.36, -0.8]], [0.055, 0.045], { sides: 7, steps: 2, straight: true }), color: D });
    parts.push({ geometry: new THREE.SphereGeometry(0.065, 8, 6), color: 0x3b0f12, position: [sx * 0.2, 0.74, 0.9] });
    parts.push({ geometry: tube([[sx * 0.1, 0.8, 0.96], [sx * 0.32, 1.12, 1.0], [sx * 0.62, 1.16, 0.4], [sx * 0.78, 1.02, -0.2]], [0.028, 0.022, 0.016, 0.004], { sides: lite ? 3 : 5, steps: lite ? 4 : 8 }), color: D });
    [[0.55, 0.62, 0.95], [0.1, 0.78, 0.12], [-0.3, 0.72, -0.85]].forEach(([hz, reach, fz]) => {
      parts.push({ geometry: tube([[sx * 0.2, 0.56, hz], [sx * reach * 0.72, 0.82, lerp(hz, fz, 0.45)], [sx * reach, 0.04, fz]], [0.045, 0.032, 0.014], { sides: lite ? 3 : 5, steps: lite ? 3 : 7 }), color: D });
    });
  }
  parts.push({ geometry: tube([[0, 0.56, 0.86], [0, 0.02, 0.7]], [0.035, 0.02], { sides: 5, steps: 1, straight: true }), color: D });
  return parts;
}

const herds = new Map();
export function aphidGeometry(color = 0x8fc44e, cell = 0.07) {
  const key = `${color}|${cell}`;
  if (!herds.has(key)) herds.set(key, mergeParts(aphidParts(color, cell)));
  return herds.get(key).clone();
}

export function aphid({ length = 2.6, color = 0x8fc44e, seed = 5 } = {}) {
  const g = group();
  const m = mesh(aphidGeometry(color), standard({ vertexColors: true, roughness: 0.42 }));
  m.scale.setScalar(length / 2.6);
  g.add(m);
  // Feeding, it rocks a little on its straw.
  let t = seededRandom(seed)() * 9;
  g.userData.tick = { update(dt) { if (reducedMotion()) return; t += dt; m.rotation.x = Math.sin(t * 1.3) * 0.03; } };
  return g;
}

/** A sappy stem with a herd of aphids feeding all the way up it, and an ant come to ask for honeydew. */
export function aphidStem({ height = 34, count = 15, color = 0x8fc44e, seed = 21 } = {}) {
  const rng = seededRandom(seed), H = height, s = new Soup(), g = group();
  const green = rgb(0x6f9c3c), red = rgb(0x9a5548), leaf = rgb(0x4d8a2e);
  const line = (t) => [Math.sin(t * 2.6) * H * 0.045, H * t, Math.sin(t * 1.7 + 1) * H * 0.03 - 0.6], thick = (t) => H * 0.03 * (1 - t * 0.55);
  s.stalk([0, 0.25, 0.5, 0.75, 1].map((t) => { const p = line(t); return t ? p : [p[0], -0.4, p[2]]; }), [0, 0.25, 0.5, 0.75, 1].map(thick), { sides: 14, steps: 26, color: (t) => blend(green, red, 0.25 + 0.35 * fbm(t * 9, 1, seed)) });
  for (let i = 0; i < 7; i++) {
    const t = 0.1 + i * 0.125, p = line(t), a = i * 2.39996 + 2.4, L = H * (0.34 - i * 0.025), cs = Math.cos(a), sn = Math.sin(a);
    s.sheet({ nu: 6, nv: 16, thick: 0.14, at: (u, v, out) => { const e = (u - 0.5) * 2, w = L * 0.17 * Math.sin(Math.PI * clamp(0.07 + v * 0.93, 0, 1)) ** 0.8 * (1 + 0.1 * Math.sin(v * 40) * Math.abs(e)), r = thick(t) * 0.7 + v * L; out.set(p[0] + r * cs - e * w * sn, p[1] + v * L * 0.55 - v * v * L * 0.75 + Math.abs(e) * w * 0.4, p[2] + r * sn + e * w * cs); }, color: (u, v, upper) => blend(scaled(leaf, upper ? 1 : 0.85), rgb(0xc9dc8c), (1 - Math.abs(u - 0.5) * 2) ** 6 * 0.7) });
  }
  // The flower they are draining, still in bud.
  const top = line(1); for (let i = 0; i < 26; i++) { const a = i * 2.39996, y = i / 26; s.add(new THREE.SphereGeometry(1, 6, 5), blend(rgb(0x7fae48), rgb(0xc86a98), y), at(top[0] + Math.cos(a) * H * 0.028 * (1 - y * 0.6), top[1] + y * H * 0.09, top[2] + Math.sin(a) * H * 0.028 * (1 - y * 0.6), 0, 0, 0, [H * 0.012, H * 0.022, H * 0.012])); }
  g.add(mesh(s.geometry(), standard({ vertexColors: true, roughness: 0.55, emissive: 0x28460c, emissiveIntensity: 0.6 })));
  const bodies = new Soup(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), up = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3(), basis = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    // Heads down, all round the side that faces out, straws in.
    const t = 0.12 + 0.62 * ((i + 0.5) / count), p = line(t), p2 = line(t + 0.01), a = Math.PI / 2 + Math.sin(i * 2.4) * 1.25, k = 0.62 + rng() * 0.45, down = i % 4 ? -1 : 1;
    up.set(p2[0] - p[0], p2[1] - p[1], p2[2] - p[2]).normalize().multiplyScalar(down); out.set(Math.cos(a), 0, Math.sin(a)); out.addScaledVector(up, -out.dot(up)).normalize(); side.crossVectors(out, up);
    basis.makeBasis(side, out, up); q.setFromRotationMatrix(basis);
    const r = thick(t) * 0.94; m.compose(new THREE.Vector3(p[0] + out.x * r, p[1] + out.y * r, p[2] + out.z * r), q, new THREE.Vector3(k, k, k)); bodies.add(aphidGeometry(i % 5 === 3 ? 0xa9c86a : color, 0.16), null, m);
  }
  const drop = new THREE.SphereGeometry(1, 10, 8);
  for (const i of [3, 8]) { const t = 0.12 + 0.62 * ((i + 0.5) / count) + 0.045, p = line(t), a = Math.PI / 2 + Math.sin(i * 2.4) * 1.25; bodies.add(drop, [1, 0.78, 0.32], at(p[0] + Math.cos(a) * (thick(t) + 1.0), p[1] + 0.3, p[2] + Math.sin(a) * (thick(t) + 1.0), 0, 0, 0, 0.3)); }
  // An aphid is a dot from across the meadow, and its shadow falls on the stem it is sitting on.
  const herd = mesh(bodies.geometry(), standard({ vertexColors: true, roughness: 0.36, emissive: 0x20340a, emissiveIntensity: 0.4 })); herd.castShadow = false;
  const seen = new Nearby(110, herd); g.add(seen);
  g.userData.tick = { update(dt, camera) { seen.look(camera); } };
  return g;
}
