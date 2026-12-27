// What every animal on Dinosaur Island is built and brought to life with.
//
// An animal is SCULPTED once as a field (ModelKit's Sculpt) and kept as plain arrays, so three
// Triceratops cost one sculpt; every build still gets geometry, materials and textures of its own.
// It is then RIGGED. The skull, the jaw and the eyelids are groups that turn. The neck, the tail and
// the breathing flanks are the one unbroken skin, bent a few vertices at a time in `tick`, because a
// neck cut into separate pieces shows every cut. Nothing here ever moves the root.
//
// Animals are written facing +Z. The six that existed before face +X in every saved world, so that
// is still what they do unless a layout asks for `faces: 'z'`, which "move forward" needs.
import * as THREE from 'three';
import { mergeParts, smoothNoise3 } from '../LoftKit.js';
import { mesh, standard, canvasTexture, seededRandom } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { Sculpt, polygonize, clamp01, mix, mixInto, sstep, lin, tintVertices } from '../../models/ModelKit.js';

export { smoothNoise3, mergeParts, Sculpt, clamp01, mix, mixInto, sstep, lin, tintVertices };

// ---------------------------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------------------------

function hermite(xs, ys, size = 256) {
  const n = xs.length;
  const m = ys.map((_, i) => {
    const a = Math.max(0, i - 1); const b = Math.min(n - 1, i + 1);
    return (ys[b] - ys[a]) / (xs[b] - xs[a]);
  });
  const x0 = xs[0]; const x1 = xs[n - 1];
  const table = new Float64Array(size + 1);
  let k = 0;
  for (let i = 0; i <= size; i++) {
    const x = mix(x0, x1, i / size);
    while (k < n - 2 && x > xs[k + 1]) k += 1;
    const h = xs[k + 1] - xs[k];
    const t = clamp01((x - xs[k]) / h); const t2 = t * t; const t3 = t2 * t;
    table[i] = (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1];
  }
  return (x) => {
    const f = clamp01((x - x0) / (x1 - x0)) * size;
    const i = Math.min(size - 1, Math.floor(f));
    return table[i] + (table[i + 1] - table[i]) * (f - i);
  };
}

// A body whose section changes along Z. Stations run from the tail end up as
// [z, centre y, half width, above, below, squareness]: 2 is an ellipse, 3 and up a boxy skull.
export function loft(stations) {
  const zs = stations.map((s) => s[0]);
  const col = (i, d) => hermite(zs, stations.map((s) => s[i] ?? d));
  const centre = col(1); const width = col(2); const above = col(3); const below = col(4);
  const boxy = stations.some((s) => s[5] && s[5] !== 2) ? col(5, 2) : null;
  const z0 = zs[0]; const z1 = zs[zs.length - 1];
  const wide = Math.max(...stations.map((s) => s[2])) * 1.05;
  return {
    centre, width, above, below,
    box: [-wide, Math.min(...stations.map((s) => s[1] - s[4])) - 0.1, z0, wide, Math.max(...stations.map((s) => s[1] + s[3])) + 0.1, z1],
    f: (x, y, z) => {
      const t = z < z0 ? z0 : z > z1 ? z1 : z;
      const dy = y - centre(t);
      const rw = Math.max(1e-3, width(t));
      const rh = Math.max(1e-3, dy > 0 ? above(t) : below(t));
      let q;
      if (boxy) {
        const n = boxy(t);
        q = (Math.abs(x / rw) ** n + Math.abs(dy / rh) ** n) ** (1 / n);
      } else q = Math.hypot(x / rw, dy / rh);
      const d = (q - 1) * Math.min(rw, rh);
      const over = z < z0 ? z0 - z : z > z1 ? z - z1 : 0;
      return over > 0 ? Math.hypot(Math.max(d, 0), over) : d;
    },
  };
}

// UVs laid per triangle along its dominant axis, so a scale stays the same size everywhere and no
// seam in the pattern can be found (Life2.js, where it was worked out).
export function boxUV(geometry, scale) {
  const P = geometry.attributes.position; const N = geometry.attributes.normal; const C = geometry.attributes.color;
  const idx = geometry.index;
  const pos = []; const nor = []; const col = []; const uv = []; const out = [];
  const seen = new Map();
  const put = (v, axis) => {
    const key = v * 3 + axis;
    let at = seen.get(key);
    if (at !== undefined) return at;
    at = pos.length / 3;
    seen.set(key, at);
    const x = P.getX(v); const y = P.getY(v); const z = P.getZ(v);
    pos.push(x, y, z);
    nor.push(N.getX(v), N.getY(v), N.getZ(v));
    if (C) col.push(C.getX(v), C.getY(v), C.getZ(v)); else col.push(1, 1, 1);
    if (axis === 0) uv.push(z * scale, y * scale);
    else if (axis === 2) uv.push(x * scale, y * scale);
    else uv.push(x * scale, z * scale);
    return at;
  };
  const a = new THREE.Vector3(); const ab = new THREE.Vector3(); const ac = new THREE.Vector3();
  for (let t = 0; t < idx.count; t += 3) {
    const i0 = idx.getX(t); const i1 = idx.getX(t + 1); const i2 = idx.getX(t + 2);
    a.fromBufferAttribute(P, i0);
    ab.fromBufferAttribute(P, i1).sub(a); ac.fromBufferAttribute(P, i2).sub(a);
    ab.cross(ac);
    const ax = Math.abs(ab.x); const ay = Math.abs(ab.y); const az = Math.abs(ab.z);
    const axis = ax >= ay && ax >= az ? 0 : az >= ay ? 2 : 1;
    out.push(put(i0, axis), put(i1, axis), put(i2, axis));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(out);
  return g;
}

// Skin from a sculpt. `uv` is tiles of the scale map per foot.
export const skin = (sculpt, tint, uv, reach = 0.08) => boxUV(polygonize(sculpt, { tint, uvScale: 1, extraReach: reach }), uv);

// Claws, teeth and horn share the skin's mesh by sitting on ONE texel of its map: no scales on a tooth.
export function smoothPart(geometry, color) {
  const uv = geometry.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 2), 2);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.5);
  geometry.setAttribute('uv', uv);
  return color === undefined ? { geometry, keepColor: true } : { geometry, color };
}

// An eye: a wet ball whose iris and pupil are paint, aimed along `gaze`, with one hard glint. Without
// the glint a dark pupil reads as a hole in the face.
export function eyeball(at, r, gaze, { iris = 0xc98a1f, ring = 0x4a2a08, white = 0x2a2018, slit = 1, glint = [0.35, 0.55] } = {}) {
  const g = new THREE.SphereGeometry(r, 22, 16);
  const d = new THREE.Vector3(...gaze).normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(d).normalize();
  const up = new THREE.Vector3().crossVectors(d, side);
  const I = lin(iris); const RING = lin(ring); const W = lin(white);
  tintVertices(g, (x, y, z, c) => {
    const f = (x * d.x + y * d.y + z * d.z) / r;
    const u = (x * side.x + y * side.y + z * side.z) / r / slit; const v = (x * up.x + y * up.y + z * up.z) / r;
    const p = f < 0 ? 2 : Math.hypot(u, v);
    const k = p < 0.4 ? 0 : p < 0.86 ? 1 : 2;
    const glow = clamp01((p - 0.38) / 0.4);
    for (let i = 0; i < 3; i++) c[i] = k === 0 ? 0.004 : k === 1 ? mix(I[i] * 1.25, RING[i], glow * glow) : W[i];
  });
  g.translate(...at);
  const s = new THREE.SphereGeometry(r * 0.13, 8, 6);
  const n = d.clone().addScaledVector(side, glint[0]).addScaledVector(up, glint[1]).normalize().multiplyScalar(r * 0.95);
  s.translate(at[0] + n.x, at[1] + n.y, at[2] + n.z);
  return [{ geometry: g, keepColor: true }, { geometry: s, color: 0xffffff }];
}

// A closed eyelid cap over a ball at `at`, authored CLOSED; the rig turns it up out of the way.
export function eyelid(at, r, tint) {
  const g = new THREE.SphereGeometry(r, 18, 9, 0, Math.PI, 0, Math.PI * 0.56);
  g.rotateX(0.3);
  g.translate(...at);
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2).fill(0.5), 2));
  return { geometry: g, color: tint };
}

// ---------------------------------------------------------------------------------------------
// The skin's own texture: polygon scales of mixed sizes with a crease between every pair.
// ---------------------------------------------------------------------------------------------
const scaleCanvases = new Map();

function drawScales(ctx, size, seed, grid, big) {
  const rng = seededRandom(seed);
  const cx = new Float32Array(grid * grid); const cy = new Float32Array(grid * grid);
  const cr = new Float32Array(grid * grid); const cv = new Float32Array(grid * grid);
  for (let i = 0; i < grid * grid; i++) {
    cx[i] = (i % grid) + 0.15 + rng() * 0.7; cy[i] = Math.floor(i / grid) + 0.15 + rng() * 0.7;
    cr[i] = rng() < big ? 0.75 + rng() * 0.35 : rng() * 0.3; cv[i] = rng();
  }
  const image = ctx.createImageData(size, size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const u = (px / size) * grid; const v = (py / size) * grid;
      const gu = Math.floor(u); const gv = Math.floor(v);
      let d1 = 1e9; let d2 = 1e9; let who = 0;
      for (let b = -2; b <= 2; b++) {
        for (let a = -2; a <= 2; a++) {
          const iu = gu + a; const iv = gv + b;
          const k = (((iv % grid) + grid) % grid) * grid + (((iu % grid) + grid) % grid);
          const dx = u - (cx[k] - (k % grid) + iu); const dy = v - (cy[k] - Math.floor(k / grid) + iv);
          const d = Math.sqrt(dx * dx + dy * dy) - cr[k];
          if (d < d1) { d2 = d1; d1 = d; who = k; } else if (d < d2) d2 = d;
        }
      }
      const crease = clamp01((d2 - d1) / 0.3);
      const dome = clamp01(1 - (d1 + cr[who]) / (0.8 + cr[who]));
      const h = 128 + 86 * Math.sqrt(crease) + 26 * dome + 15 * (cv[who] - 0.5);
      const o = (py * size + px) * 4;
      image.data[o] = image.data[o + 1] = image.data[o + 2] = Math.min(255, h); image.data[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

export function scaleMap(seed = 1, { grid = 20, big = 0.1, size = 384 } = {}) {
  const key = `${seed}|${grid}|${big}|${size}`;
  let canvas = scaleCanvases.get(key);
  let texture;
  if (canvas) {
    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
  } else {
    texture = canvasTexture(size, size, (ctx) => drawScales(ctx, size, seed, grid, big));
    scaleCanvases.set(key, texture.image);
  }
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// ---------------------------------------------------------------------------------------------
// One sculpt, many animals
// ---------------------------------------------------------------------------------------------
const sculpted = new Map();

// `make()` returns named geometries plus plain data; both are kept as arrays and handed back as copies.
export function once(key, make) {
  let kept = sculpted.get(key);
  if (!kept) {
    const made = make();
    kept = { data: made.data ?? {}, parts: {} };
    for (const [name, g] of Object.entries(made)) {
      if (!g?.isBufferGeometry) continue;
      const attributes = {};
      for (const [a, attr] of Object.entries(g.attributes)) attributes[a] = [attr.array, attr.itemSize];
      kept.parts[name] = { attributes, index: g.index?.array ?? null };
    }
    sculpted.set(key, kept);
  }
  const out = { data: kept.data };
  for (const [name, { attributes, index }] of Object.entries(kept.parts)) {
    const g = new THREE.BufferGeometry();
    for (const [a, [array, size]] of Object.entries(attributes)) g.setAttribute(a, new THREE.BufferAttribute(array.slice(), size));
    if (index) g.setIndex(new THREE.BufferAttribute(index.slice(), 1));
    out[name] = g;
  }
  return out;
}

// Which vertices a weight function touches, as two flat arrays.
export function weigh(geometry, fn) {
  const p = geometry.attributes.position; const n = geometry.attributes.normal;
  const at = []; const w = [];
  for (let i = 0; i < p.count; i++) {
    const k = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    if (k > 0.002) { at.push(i); w.push(k); }
  }
  return { at: Uint32Array.from(at), w: Float32Array.from(w) };
}

// The skin of each leg, for a walk. `legs` is [{ line: [hip, knee, ankle, foot], r, beat }]: everything
// within r of the line and well below the hip swings about it, `beat` of a stride after the first.
export function gait(geometry, legs) {
  return legs.map(({ line, r, beat }) => {
    const hip = line[0]; const drop = hip[1];
    return {
      hip: [hip[1], hip[2]], beat, drop,
      ...weigh(geometry, (x, y, z) => {
        if (y > hip[1] || x * hip[0] < 0) return 0;
        let d = 1e9;
        for (let i = 1; i < line.length; i++) {
          const a = line[i - 1]; const b = line[i];
          const vx = b[0] - a[0]; const vy = b[1] - a[1]; const vz = b[2] - a[2];
          const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy + (z - a[2]) * vz) / (vx * vx + vy * vy + vz * vz)));
          d = Math.min(d, Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t, z - a[2] - vz * t));
        }
        const toe = line[line.length - 1]; // the toes reach further from the foot than a leg is thick
        if (y < drop * 0.2) d = Math.min(d, Math.hypot(x - toe[0], z - toe[2]) / 2.4);
        return (1 - sstep(d, r, r * 1.35)) * sstep(drop - y, drop * 0.22, drop * 0.66);
      }),
    };
  });
}

const here = new THREE.Vector3();
const NEAR = 60; // feet: closer than this an animal moves every other frame, further every fourth
const FAR = 170; // and past this it holds still, since nobody can see it breathe
const PLAIN = 105; // from here out it is drawn with a fifth of its triangles
const SHADE = 145; // nor its shadow, which costs as much to draw as the animal

// A second set of triangles over the same vertices, about a fifth as many, for when the animal is across the valley:
// every corner moves to the first vertex in its cell, and what collapses is left out.
const thinned = new Map();
function thin(key, geometry) {
  key = `${key}|${geometry.attributes.position.count}`;
  if (!thinned.has(key)) {
    const p = geometry.attributes.position; const ix = geometry.index.array; let edge = 0; const n = Math.min(900, ix.length);
    for (let i = 0; i < n; i += 3) edge += Math.hypot(p.getX(ix[i]) - p.getX(ix[i + 1]), p.getY(ix[i]) - p.getY(ix[i + 1]), p.getZ(ix[i]) - p.getZ(ix[i + 1]));
    const cell = (edge / (n / 3)) * 2.1; const first = new Map(); const to = new Uint32Array(p.count);
    for (let i = 0; i < p.count; i++) { const k = ((Math.round(p.getX(i) / cell) + 512) * 1024 + Math.round(p.getY(i) / cell) + 512) * 1024 + Math.round(p.getZ(i) / cell) + 512; if (!first.has(k)) first.set(k, i); to[i] = first.get(k); }
    const out = []; for (let i = 0; i < ix.length; i += 3) { const a = to[ix[i]]; const b = to[ix[i + 1]]; const c = to[ix[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
    thinned.set(key, new Uint32Array(out));
  }
  return new THREE.BufferAttribute(thinned.get(key), 1);
}

// Puts a sculpted animal together. `rig` says where it bends (all in the sculpt's own feet):
//   neck: { pivot: [y, z], weights }     the skin from the shoulders to the skull
//   skull: [y, z]   jaw: [y, z]   eyes: [y, z]     what the head, the jaw and the lids turn about
//   tail: { weights, length }   breathe: { weights }
// `live(pose, t, dt, eye)` writes what the animal wants to be doing; the rig eases toward it.
export function animal(parts, rig, materials, live, { scale = 1, faces = 'x', phase = 0, name = 'animal' } = {}) {
  const s = scale;
  const root = new THREE.Group(); root.name = name;
  const inner = new THREE.Group();
  inner.rotation.y = faces === 'z' ? 0 : Math.PI / 2;
  root.add(inner);
  const V = (p) => new THREE.Vector3(0, p[0] * s, p[1] * s);
  const sized = (g, about) => { if (about) g.translate(0, -about[0], -about[1]); if (s !== 1) g.scale(s, s, s); return g; };

  const body = mesh(sized(parts.body), materials.hide);
  body.name = 'body';
  inner.add(body);
  const P = body.geometry.attributes.position; const N = body.geometry.attributes.normal;
  P.setUsage(THREE.DynamicDrawUsage); N.setUsage(THREE.DynamicDrawUsage);
  const p0 = P.array.slice(); const n0 = N.array.slice();
  body.geometry.computeBoundingSphere(); body.geometry.boundingSphere.radius *= 1.06;

  const neckAt = rig.neck.pivot; const skullAt = rig.skull;
  const neck = new THREE.Group(); neck.rotation.order = 'YXZ'; neck.position.copy(V(neckAt)); inner.add(neck);
  const head = new THREE.Group(); head.rotation.order = 'YXZ';
  head.position.copy(V(skullAt)).sub(neck.position); neck.add(head);
  const headMesh = mesh(sized(parts.head, skullAt), materials.hide); headMesh.name = 'head'; head.add(headMesh);
  if (parts.wet) { const wet = mesh(sized(parts.wet, skullAt), materials.wet); wet.name = 'wet'; wet.castShadow = false; head.add(wet); }
  const jaw = new THREE.Group();
  if (parts.jaw) {
    jaw.position.copy(V(rig.jaw)).sub(V(skullAt)); head.add(jaw);
    const jm = mesh(sized(parts.jaw, rig.jaw), materials.hide); jm.name = 'jaw'; jaw.add(jm);
  }
  const lids = new THREE.Group();
  if (parts.lids) {
    lids.position.copy(V(rig.eyes)).sub(V(skullAt)); head.add(lids);
    const lm = mesh(sized(parts.lids, rig.eyes), materials.hide); lm.name = 'lids'; lm.castShadow = false; lids.add(lm);
  }

  const pose = { yaw: 0, pitch: 0, turn: 0, nod: 0, tilt: 0, jaw: rig.rest ?? 0, sway: 1, breath: 1, ease: 2.2, jawEase: 9 };
  const now = { yaw: 0, pitch: 0, turn: 0, nod: 0, tilt: 0, jaw: rig.rest ?? 0 };
  const lidOpen = rig.lidOpen ?? -1.45;
  let t = phase * 7.3; let breath = phase; let blinkAt = t + 1.5 + phase; let frame = Math.floor(phase * 97); let owed = 0;
  const eye = { dx: 0, dy: 0, dz: 0, far: 1e9 };
  const legs = rig.legs ?? []; let was = null; let stride = 0; let walk = 0; // steps taken, and how much of a walk this is

  const show = () => {
    neck.rotation.set(-now.pitch, now.yaw, 0);
    head.rotation.set(-now.nod, now.turn, now.tilt);
    jaw.rotation.x = now.jaw;
    const c = (t - blinkAt) / 0.22;
    lids.rotation.x = c > 0 && c < 1 ? mix(lidOpen, 0, Math.sin(c * Math.PI)) : lidOpen;
  };

  const bend = () => {
    const p = P.array; const n = N.array;
    const b = rig.breathe;
    const puff = Math.sin(breath) * (b.amount ?? 0.06) * s * pose.breath;
    for (let i = 0; i < b.weights.at.length; i++) {
      const o = b.weights.at[i] * 3; const k = b.weights.w[i] * puff;
      p[o] = p0[o] + n0[o] * k; p[o + 1] = p0[o + 1] + n0[o + 1] * k; p[o + 2] = p0[o + 2] + n0[o + 2] * k;
    }
    const nw = rig.neck.weights; const py = neckAt[0] * s; const pz = neckAt[1] * s;
    for (let i = 0; i < nw.at.length; i++) {
      const o = nw.at[i] * 3; const w = nw.w[i];
      const a = now.pitch * w; const y = now.yaw * w;
      const sa = a - (a * a * a) / 6; const ca = 1 - (a * a) / 2; const sy = y - (y * y * y) / 6; const cy = 1 - (y * y) / 2;
      const X = p0[o]; const Y = p0[o + 1] - py; const Z = p0[o + 2] - pz;
      const Z1 = Z * ca - Y * sa;
      p[o] = X * cy + Z1 * sy; p[o + 1] = Y * ca + Z * sa + py; p[o + 2] = Z1 * cy - X * sy + pz;
      const nz = n0[o + 2] * ca - n0[o + 1] * sa;
      n[o] = n0[o] * cy + nz * sy; n[o + 1] = n0[o + 1] * ca + n0[o + 2] * sa; n[o + 2] = nz * cy - n0[o] * sy;
    }
    const tail = rig.tail;
    if (tail) {
      const A = tail.sway * s * pose.sway; const T = t * (tail.speed ?? 0.9); const lag = tail.lag ?? 1.7; const L = tail.length * s;
      for (let i = 0; i < tail.weights.at.length; i++) {
        const o = tail.weights.at[i] * 3; const w = tail.weights.w[i];
        const a = T - lag * w;
        const sn = Math.sin(a); const cs = Math.cos(a);
        p[o] = p0[o] + A * w * w * sn;
        p[o + 1] = p0[o + 1] + A * 0.22 * w * w * Math.sin(a * 0.63 + 1);
        const slope = (A * (2 * w * sn - w * w * lag * cs)) / L; // dx / d(distance back)
        n[o + 2] = n0[o + 2] + slope * n0[o];
      }
    }
    if (walk > 0) {
      const swing = 0.3 * walk;
      for (const leg of legs) {
        const q = (stride + leg.beat) * Math.PI * 2; const a = swing * Math.sin(q); const up = Math.max(0, Math.cos(q)) * leg.drop * 0.11 * walk * s;
        const hy = leg.hip[0] * s; const hz = leg.hip[1] * s;
        for (let i = 0; i < leg.at.length; i++) {
          const o = leg.at[i] * 3; const k = leg.w[i] * a; const Y = p0[o + 1] - hy; const Z = p0[o + 2] - hz;
          const sn = k - (k * k * k) / 6; const cs = 1 - (k * k) / 2;
          p[o + 1] = hy + Y * cs + Z * sn + up * leg.w[i] * leg.w[i]; p[o + 2] = hz + Z * cs - Y * sn;
        }
      }
    }
    P.needsUpdate = true; N.needsUpdate = true;
  };

  lids.rotation.x = lidOpen;
  live(pose, t, 0, eye); // the pose it is first seen in
  for (const k of Object.keys(now)) now[k] = pose[k];
  show(); bend();

  const casters = []; root.traverse((n) => { if (n.isMesh && n.castShadow) casters.push(n); }); let shaded = true;
  const near = [body, headMesh].filter((m) => m.geometry.index).map((m) => ({ m, fine: m.geometry.index, plain: thin(`${name}|${m.name}|${s}`, m.geometry) })); let plain = false;
  root.userData.tick = {
    update(dt, camera) {
      if (camera) {
        const q = body.matrixWorld.elements; const d = Math.hypot(camera.position.x - q[12], camera.position.z - q[14]);
        if (d > SHADE + (shaded ? 8 : 0) === shaded) { shaded = !shaded; for (const m of casters) m.castShadow = shaded; }
        if (d > PLAIN - (plain ? 6 : 0) !== plain) { plain = !plain; for (const q of near) q.m.geometry.setIndex(plain ? q.plain : q.fine); }
      }
      if (reducedMotion()) return;
      owed += Math.min(dt, 0.1); frame += 1;
      const e = body.matrixWorld.elements;
      if (camera) here.set(camera.position.x - e[12], 0, camera.position.z - e[14]);
      const far = camera ? here.length() : 0;
      if (far > FAR || frame % (far < NEAR ? 2 : 4)) return;
      const step = owed; owed = 0; t += step;
      if (legs.length) {
        // Something is moving the whole animal, a program most likely: then it walks, in step with the ground.
        const go = was ? ((e[12] - was[0]) * e[8] + (e[14] - was[1]) * e[10]) / (Math.hypot(e[8], e[10]) || 1) : 0;
        if (!was) was = [0, 0];
        was[0] = e[12]; was[1] = e[14];
        const moving = Math.abs(go) > 0.004 && Math.abs(go) < 6;
        if (moving) stride += go / (legs[0].drop * s * 1.25);
        walk = moving ? Math.min(1, walk + step * 2.5) : Math.max(0, walk - step * 2);
        if (walk === 0 && stride) { stride = 0; for (const leg of legs) for (let i = 0; i < leg.at.length; i++) { const o = leg.at[i] * 3; P.array[o + 1] = p0[o + 1]; P.array[o + 2] = p0[o + 2]; } }
      }
      if (camera) {
        // Where the student is, in the animal's own frame.
        const l = Math.hypot(e[0], e[2]) || 1;
        eye.dx = (here.x * e[0] + here.z * e[2]) / l; eye.dz = (here.x * e[8] + here.z * e[10]) / (Math.hypot(e[8], e[10]) || 1);
        eye.dy = camera.position.y - e[13]; eye.far = far;
      }
      live(pose, t, step, eye);
      const k = 1 - Math.exp(-pose.ease * step); const kj = 1 - Math.exp(-pose.jawEase * step);
      now.yaw += (pose.yaw - now.yaw) * k; now.pitch += (pose.pitch - now.pitch) * k;
      now.turn += (pose.turn - now.turn) * k; now.nod += (pose.nod - now.nod) * k; now.tilt += (pose.tilt - now.tilt) * k;
      now.jaw += (pose.jaw - now.jaw) * kj;
      breath += step * (rig.breathe.speed ?? 1.5) * (0.85 + 0.15 * pose.breath);
      if (t > blinkAt + 0.24) blinkAt = t + 2.2 + 3.6 * wobble(t * 1.7 + phase);
      show(); bend();
    },
  };
  return root;
}

// A repeatable 0 to 1 for "how long until the next one", from a time.
export const wobble = (x) => { const v = Math.sin(x * 12.9898) * 43758.5453; return v - Math.floor(v); };

// 0, then up to 1 and back, once every `every` seconds, for `last` of them.
export function now_and_then(t, every, last, offset = 0) {
  const q = (t + offset) % every;
  return q < last ? sstep(q, 0, last * 0.25) * (1 - sstep(q, last * 0.7, last)) : 0;
}

// The bearing of the student from an animal's nose, held to what a neck can turn.
export const lookAt = (eye, most) => Math.max(-most, Math.min(most, Math.atan2(eye.dx, eye.dz)));

// The two materials one animal is made of. Its own parts share them; no other animal does.
export function skins({ seed = 1, grid, big, bump = 0.9, rough = 0.78, gloss = 0.16 } = {}) {
  const map = scaleMap(seed, { grid, big });
  return {
    hide: standard({ vertexColors: true, map, bumpMap: map, bumpScale: bump, roughness: rough, metalness: 0 }),
    wet: standard({ vertexColors: true, roughness: gloss, metalness: 0 }),
  };
}

// Cuts a sculpt off along a height that depends on z, with a softened lip. keep: 1 above, -1 below.
export function carve(sculpt, at, keep, box, k = 0.09) {
  return sculpt.map((d, x, y, z) => {
    const cut = (at(z) - y) * keep;
    const m = Math.max(k - Math.abs(d - cut), 0) / k;
    return Math.max(d, cut) + m * m * k * 0.25;
  }, box);
}

// A head modelled level in its own frame (origin at the back of the skull, +Z down the nose) and hung
// on the neck nose down. `point` carries a pivot across, `hang` a finished geometry.
export function headFrame(skull, down, grow = 1) {
  const c = Math.cos(down); const s = Math.sin(down);
  return {
    point: ([y, z]) => [skull[0] + (y * c - z * s) * grow, skull[1] + (z * c + y * s) * grow],
    hang: (g) => { g.scale(grow, grow, grow); g.rotateX(down); g.translate(0, skull[0], skull[1]); return g; },
  };
}

// Paint offsets from one of the two colours a record can choose, so a recoloured animal stays one animal.
export function shades(hex) {
  const b = new THREE.Color(hex).getHSL({});
  return (dh, ds, dl) => lin(new THREE.Color().setHSL(b.h + dh, clamp01(b.s + ds), clamp01(b.l + dl)));
}

export function toenail(at, turn, r, color = 0x3b3226) {
  const g = new THREE.SphereGeometry(1, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62);
  g.scale(r * 0.9, r * 1.05, r * 1.05); g.rotateX(0.42); g.rotateY(turn); g.translate(at[0], at[1] - r * 0.35, at[2]);
  return smoothPart(g, color);
}

// A pair of eyes with lids, for a head in its own frame. Returns the wet mesh and the lids.
export function eyePair(x, [y, z], r, { gaze = [1, 0, 0.35], lid = [0.02, 0.02, 0.02], ...look } = {}) {
  const sides = [1, -1];
  return {
    wet: mergeParts(sides.flatMap((side) => eyeball([side * x, y, z], r, [side * gaze[0], gaze[1], gaze[2]], { glint: [side * -0.3, 0.5], ...look }))),
    lids: mergeParts(sides.map((side) => ({ ...eyelid([0, 0, 0], r * 1.09), color: new THREE.Color(...lid), rotation: [0, side * 1.08, 0], position: [side * x, y, z] }))),
  };
}
