import * as THREE from 'three';
import { mesh, standard, group, seededRandom, relief } from '../../PropKit.js';
import { smoothNoise3 } from '../LoftKit.js';
import { tube, lathe, lin, mix, sstep, Sculpt, sphereP, curveP, polygonize, tintVertices, grainBump, organMesh } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { gridSurface, railTable, outwardOf } from './shared.js';

// ---------------------------------------------------------------------------------------------
// Villi: the lining of the small intestine, waving
// ---------------------------------------------------------------------------------------------

// Every villus is bent afresh each frame from its own root, so the patch moves the way a field of grass
// does, and nothing lifts off the lining. One mesh, and only positions and normals are rewritten.
export function villiPatch({ count = 44, radius = 6, seed = 11 } = {}) {
  const rng = seededRandom(seed);
  const g = group();
  const LOW = lin(0xb0525c), MIDC = lin(0xe48a86), TIP = lin(0xffc9b4);
  const slab = gridSurface(72, 16, (u, v, out) => {
    const a = u * Math.PI * 2;
    const r = (v < 0.8 ? (v / 0.8) * 0.98 : 0.98 + 0.12 * Math.sin(((v - 0.8) / 0.2) * Math.PI / 2)) * radius;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const pit = smoothNoise3(x * 1.1, 2, z * 1.1);
    out.p = [x, v < 0.8 ? 0.5 + (pit - 0.5) * 0.3 * sstep(1 - v, 0.2, 0.4) : 0.5 * Math.cos(((v - 0.8) / 0.2) * Math.PI / 2) - 0.02, z];
    out.uv = [x * 0.3, z * 0.3]; out.wrapU = 0;
    out.c = LOW.map((k, i) => mix(k * 0.7, MIDC[i], pit * 0.6));
  }, { closedU: true, facing: [0, 200, 0] });
  g.add(organMesh([{ geometry: slab, keepColor: true }], { roughness: 0.4, ...relief('hide', { seed: 21, repeat: 1, strength: 0.3 }) }));

  const SIDES = 12, ROWS = 14;
  // Rows crowd together toward the tip, so that it is round and not a pencil point.
  const T = [];
  for (let j = 0; j <= ROWS; j++) T.push(j <= 8 ? (j / 8) * 0.8 : 0.8 + 0.2 * Math.sin(((j - 8) / (ROWS - 8)) * (Math.PI / 2)));
  const roots = [];
  for (let tries = 0; roots.length < count && tries < count * 30; tries++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * radius * 0.9;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (roots.some((r) => Math.hypot(r.x - x, r.z - z) < radius * (tries < count * 15 ? 0.17 : 0.1))) continue;
    roots.push({ x, z, h: 1.9 + rng() * 1.5, w: 0.34 + rng() * 0.12, f: x * 0.5 + z * 0.35, lean: (rng() - 0.5) * 0.4, k: rng() });
  }
  const per = SIDES * ROWS + 1;
  const pos = new Float32Array(roots.length * per * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), idx = [];
  const shape = (t) => (t < 0.8 ? mix(1.12, 0.9, t / 0.8) : 0.9 * Math.sqrt(Math.max(0, 1 - ((t - 0.8) / 0.2) ** 2)));
  roots.forEach((r, n) => {
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < SIDES; i++) {
      const o = (n * per + j * SIDES + i) * 3, t = T[j];
      const c = t < 0.5 ? LOW.map((k, q) => mix(k, MIDC[q], t * 2)) : MIDC.map((k, q) => mix(k, TIP[q], t * 2 - 1));
      const m = 0.92 + r.k * 0.18;
      col.set(c.map((k) => k * m), o);
      if (j < ROWS - 1) { const a = n * per + j * SIDES + i, b = n * per + j * SIDES + ((i + 1) % SIDES); idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES); }
      else idx.push(n * per + j * SIDES + i, n * per + ROWS * SIDES, n * per + j * SIDES + ((i + 1) % SIDES));
    }
    col.set(TIP, (n * per + ROWS * SIDES) * 3);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geometry.setIndex(idx);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), radius + 4);
  const cos = [], sin = [];
  for (let i = 0; i < SIDES; i++) { cos.push(Math.cos((i / SIDES) * Math.PI * 2)); sin.push(Math.sin((i / SIDES) * Math.PI * 2)); }
  const write = (time) => {
    for (let n = 0; n < roots.length; n++) {
      const r = roots[n];
      // A villus also shortens and stretches by itself, which is how it pumps fat away.
      const h = r.h * (1 + 0.07 * Math.sin(time * 1.1 + r.k * 6));
      const bx = r.lean + 0.55 * Math.sin(time * 0.9 - r.f), bz = 0.34 * Math.sin(time * 0.7 - r.f * 1.3 + 1);
      for (let j = 0; j <= ROWS; j++) {
        const t = T[j], x = r.x + bx * t * t, z = r.z + bz * t * t, y = 0.35 + h * t;
        if (j === ROWS) {
          const o = (n * per + ROWS * SIDES) * 3;
          pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; nor[o] = 0; nor[o + 1] = 1; nor[o + 2] = 0;
          break;
        }
        const w = r.w * shape(t), up = t > 0.8 ? Math.tan(Math.min(1.45, ((t - 0.8) / 0.2) * 1.4)) : 0.08;
        for (let i = 0; i < SIDES; i++) {
          const o = (n * per + j * SIDES + i) * 3, l = 1 / Math.sqrt(1 + up * up);
          pos[o] = x + cos[i] * w; pos[o + 1] = y; pos[o + 2] = z + sin[i] * w;
          nor[o] = cos[i] * l; nor[o + 1] = up * l; nor[o + 2] = sin[i] * l;
        }
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
  };
  write(0);
  const fingers = mesh(geometry, standard({ vertexColors: true, roughness: 0.36, emissive: 0x5a1a20, emissiveIntensity: 0.3 }));
  fingers.castShadow = false;
  g.add(fingers);
  let time = 0;
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += Math.min(dt, 0.1); write(time); } };
  return g;
}

// ---------------------------------------------------------------------------------------------
// Alveoli: where air meets blood. The sacs breathe on an inner group
// ---------------------------------------------------------------------------------------------
export function alveoliCluster({ height = 10, seed = 7 } = {}) {
  const rng = seededRandom(seed);
  const g = group();
  const c = 0.18;
  const s = new Sculpt(c);
  const AIR = lin(0xe9c4c0), SAC = lin(0xf2a3a4);
  const top = height - 2.2;
  // One airway that divides, and a bunch of sacs budding off each end: one skin, so there is no join to see.
  s.add(curveP([[0, 0.75, 0], [0, 2.4, 0], [0, 4.4, 0]], [0.62, 0.55, 0.5]), AIR);
  const bunches = [[-2.35, top - 0.6, 0.35], [2.4, top - 0.2, -0.4], [0.1, top + 1.0, 0.5]];
  const sacs = [];
  for (const [i, b] of bunches.entries()) {
    s.add(curveP([[0, 4.1, 0], [b[0] * 0.55, mix(4.4, b[1], 0.42), b[2] * 0.6], [b[0], b[1] - 0.8, b[2]]], [0.46, 0.4, 0.36]), AIR, { k: 0.25 });
    for (let k = 0; k < 24; k++) {
      const y = 1 - (2 * (k + 0.5)) / 24, r = Math.sqrt(1 - y * y), a = k * 2.399963 + i;
      const q = [b[0] + Math.cos(a) * r * 1.42, b[1] + y * 1.3, b[2] + Math.sin(a) * r * 1.42];
      const R = 0.56 + rng() * 0.15;
      sacs.push([q, R]);
      s.add(sphereP(q, R), SAC, { k: 0.05, ck: 0.2 });
    }
  }
  const skin = polygonize(s, {
    uvScale: 1.2,
    tint: (x, y, z, nx, ny, nz, rgb) => {
      const n = smoothNoise3(x * 2.1, y * 2.1, z * 2.1);
      for (let i = 0; i < 3; i++) rgb[i] *= 0.86 + n * 0.28;
    },
  });
  // Capillaries lie ON the sacs: every strand is a run of points pressed out to the surface along a ray from
  // the middle of its bunch. Blue on the way in, red once it has crossed.
  const press = (b, dir) => {
    let d = 3.4;
    for (let i = 0; i < 40; i++) {
      let best = 9;
      for (const [q, R] of sacs) best = Math.min(best, Math.hypot(b[0] + dir[0] * d - q[0], b[1] + dir[1] * d - q[1], b[2] + dir[2] * d - q[2]) - R);
      if (best < 0.01) break;
      d -= Math.max(0.01, best * 0.8);
      if (d < 0.6) break;
    }
    return [b[0] + dir[0] * (d + 0.05), b[1] + dir[1] * (d + 0.05), b[2] + dir[2] * (d + 0.05)];
  };
  const nets = [];
  const IN = lin(0x3a62d6), OUT = lin(0xe23a30);
  for (const [i, b] of bunches.entries()) {
    for (let k = 0; k < 7; k++) {
      const tilt = -1.0 + (k / 6) * 2.0, turn = k * 0.9 + i;
      const pts = [];
      for (let j = 0; j <= 18; j++) {
        const a = turn + (j / 18) * Math.PI * 1.25, y = Math.sin(tilt * 0.8 + 0.42 * Math.sin(a * 2 + k)), r = Math.sqrt(Math.max(0.04, 1 - y * y));
        pts.push(press(b, [Math.cos(a) * r, y, Math.sin(a) * r]));
      }
      const geometry = tube(pts, [0.12, 0.085, 0.07, 0.085, 0.12], { sides: 6, steps: 36, round: 1 });
      const x0 = pts[0][0], x1 = pts[18][0];
      nets.push({ geometry: tintVertices(geometry, (x, y, z, out) => { const t = sstep((x - x0) / ((x1 - x0) || 1), 0.25, 0.75); for (let q = 0; q < 3; q++) out[q] = mix(IN[q], OUT[q], t); }), keepColor: true });
    }
  }
  const lung = new THREE.Group();
  lung.position.y = 4.2;
  const body = organMesh([{ geometry: skin, keepColor: true }], { roughness: 0.36, bumpMap: grainBump(17, { dots: 1200 }), bumpScale: 0.25, emissive: 0x4a1a20, emissiveIntensity: 0.25 });
  const net = organMesh(nets, { roughness: 0.3, emissive: 0x30101a, emissiveIntensity: 0.4 });
  body.position.y = net.position.y = -4.2;
  body.castShadow = net.castShadow = false;
  lung.add(body, net);
  g.add(lung);
  const foot = lathe([[0, 0], [1.7, 0], [1.65, 0.16], [1.1, 0.34], [0.72, 0.7], [0.6, 1.3], [0, 1.3]], 36);
  g.add(organMesh([{ geometry: foot, color: 0xc98f96 }], { roughness: 0.45 }));
  let time = 0;
  g.userData.tick = {
    update(dt) {
      if (reducedMotion()) return;
      time += Math.min(dt, 0.1);
      const k = 1 + 0.045 * Math.sin(time * 1.5);
      lung.scale.set(k, 1 + (k - 1) * 0.6, k);
    },
  };
  return g;
}

// ---------------------------------------------------------------------------------------------
// One of a kidney's filters: a knot of vessels in a cup, and the tube that drains it
// ---------------------------------------------------------------------------------------------
export function kidneyFilter({ height = 12, seed = 4 } = {}) {
  const rng = seededRandom(seed);
  const g = group();
  const C = [-2.4, height - 3.2, 0];
  const RED = 0xe23a30, DIM = 0xb23a52, CUP = 0xf0cf9a, PIPE = 0xf4b740;
  const parts = [];
  // The knot: loops of capillary that leave the pole, wander over a ball and come back to it.
  const pole = new THREE.Vector3(-AXIS.d[0], -AXIS.d[1], -AXIS.d[2]);
  const e1 = new THREE.Vector3(...AXIS.s), e2 = new THREE.Vector3(...AXIS.u);
  for (let k = 0; k < 13; k++) {
    const pts = [], turn = (k / 13) * Math.PI * 2, reach = 1.5 + rng() * 1.1, size = 1.05 + rng() * 0.55;
    for (let j = 0; j <= 20; j++) {
      const t = j / 20, h = 0.12 + Math.sin(t * Math.PI) * reach, a = turn + t * 1.5 + 0.35 * Math.sin(t * 14 + k);
      const r = size * (0.82 + 0.18 * Math.sin(t * Math.PI)) + 0.14 * Math.sin(t * 17 + k * 2);
      const d = pole.clone().multiplyScalar(Math.cos(h)).addScaledVector(e1, Math.sin(h) * Math.cos(a)).addScaledVector(e2, Math.sin(h) * Math.sin(a)).multiplyScalar(r);
      pts.push([C[0] + d.x, C[1] + d.y, C[2] + d.z]);
    }
    parts.push({ geometry: tube(pts, 0.2, { sides: 7, steps: 40, round: 1 }), color: k % 3 ? 0xe23a30 : 0xf0604c });
  }
  // A small artery stands beside it. The wide branch goes in, the narrower one comes out and carries on down
  // to wrap the hairpin, and ends in the vein: that is where almost everything is taken back.
  const at0 = (k) => [C[0] + pole.x * k, C[1] + pole.y * k, C[2] + pole.z * k];
  parts.push({ geometry: tube([[-7.3, -0.4, 0.4], [-7.4, height * 0.5, 0.5], [-7.2, height - 0.6, 0.4], [-6.7, height + 0.9, 0.3]], [0.85, 0.78, 0.74, 0.7], { sides: 20, steps: 40, round: 4 }), color: RED });
  parts.push({ geometry: tube([[-7.2, height - 2.6, 0.45], [-6.2, height - 1.7, 1.1], at0(2.4), at0(1.05)], [0.46, 0.44, 0.42, 0.38], { sides: 14, steps: 34 }), color: RED });
  const low = [[C[0] - 0.2, C[1] + 1.5, 1.3], [C[0] + 1.6, C[1] + 1.9, 1.5], [0.7, C[1] - 0.6, 1.4], [0.4, C[1] - 3.2, 0.8]];
  const wrap = [];
  for (let j = 0; j <= 26; j++) { const t = j / 26, a = t * Math.PI * 7; wrap.push([1.75 + Math.cos(a + Math.PI) * 1.15, mix(C[1] - 3.6, 1.5, t), Math.sin(a + Math.PI) * 0.75]); }
  const out = tube([at0(1.05), at0(1.9), ...low, ...wrap, [1.2, 0.9, 1.3], [-1.2, 0.8, 1.6], [-3.6, 1.1, 1.2], [-5.3, 1.9, 0.9]], [0.28, 0.27, 0.26, 0.24, 0.22, 0.2, 0.2, 0.22, 0.26, 0.3], { sides: 8, steps: 190 });
  const VEIN = lin(0x3558c8), ART = lin(DIM);
  tintVertices(out, (x, y, z, c) => { const t = sstep(C[1] - y, 1.5, height - 5.5); for (let q = 0; q < 3; q++) c[q] = mix(ART[q], VEIN[q], t); });
  parts.push({ geometry: out, keepColor: true });
  parts.push({ geometry: tube([[-5.5, -0.4, 0.9], [-5.55, height * 0.45, 0.9], [-5.9, height * 0.72, 0.5], [-6.0, height - 1.2, -0.5]], [0.92, 0.86, 0.8, 0.74], { sides: 20, steps: 36, round: 4 }), color: 0x3558c8 });

  // The cup: a real wall with an open side toward the visitor, so the knot is seen inside it.
  const cup = gridSurface(52, 26, (u, v, out) => {
    const inside = v > 0.5;
    const t = inside ? (1 - v) * 2 : v * 2; // 0 at the back, 1 at the rim
    const b = 0.12 + t * 1.72, a = u * Math.PI * 2;
    const r = (inside ? 2.02 : 2.3) - Math.sin(Math.max(0, t - 0.9) * 10 * Math.PI / 2) * (inside ? -0.13 : 0.13);
    // The axis of the bowl points at the way out, down and to the right; its mouth is up and to the front.
    const ax = AXIS, x = Math.sin(b) * Math.cos(a), y = Math.sin(b) * Math.sin(a), z = Math.cos(b);
    const d = [ax.s[0] * x + ax.u[0] * y + ax.d[0] * z, ax.s[1] * x + ax.u[1] * y + ax.d[1] * z, ax.s[2] * x + ax.u[2] * y + ax.d[2] * z];
    out.p = [C[0] + d[0] * r, C[1] + d[1] * r, C[2] + d[2] * r];
    out.uv = [u * 4, v * 3]; out.wrapU = 4;
    out.c = lin(inside ? 0xf7e2b8 : CUP);
  }, { closedU: true });
  parts.push({ geometry: outwardOf(cup), keepColor: true });
  const start = [C[0] + AXIS.d[0] * 2.05, C[1] + AXIS.d[1] * 2.05, C[2] + AXIS.d[2] * 2.05];
  // The tubule: first coils, the long hairpin down and up, second coils, then the drain.
  const line = [start, [0.2, C[1] - 1.6, -0.3], [1.2, C[1] - 0.6, -0.8], [0.7, C[1] + 0.7, -0.2], [1.9, C[1] + 1.1, 0.6], [2.4, C[1] - 0.1, 0.4], [1.5, C[1] - 1.6, 0.3],
    [1.1, C[1] - 4.2, 0.2], [1.2, 1.7, 0.1], [1.75, 1.05, 0], [2.3, 1.8, 0], [2.5, C[1] - 3.4, 0], [3.0, C[1] - 1.2, -0.3], [3.9, C[1] - 0.2, 0.3], [3.4, C[1] + 1.2, 0.2], [4.5, C[1] + 1.6, -0.2], [5.1, C[1] + 0.3, 0], [5.2, C[1] - 3, 0], [5.2, 2.2, 0], [5.2, -0.3, 0]];
  const n = line.length - 1;
  const radii = line.map((_, i) => (i === 0 ? 0.62 : i < 7 ? 0.4 : i < 11 ? 0.22 : i < 16 ? 0.34 : 0.5));
  const drain = tube(line, radii, { sides: 12, steps: n * 9, round: 2 });
  const body = organMesh(parts, { roughness: 0.34, emissive: 0x3a1014, emissiveIntensity: 0.3 });
  body.castShadow = false;
  g.add(body);
  const glass = new THREE.Mesh(drain, standard({ color: PIPE, transparent: true, opacity: 0.55, roughness: 0.15, depthWrite: false, emissive: 0x8a5410, emissiveIntensity: 0.4 }));
  glass.renderOrder = 1;
  g.add(glass);

  // What is being saved (blue) leaves the tube on the way; what is waste (gold) goes all the way down.
  const table = railTable(line, 0.4);
  const N = 40;
  const bead = new THREE.SphereGeometry(0.17, 9, 6);
  const V = bead.attributes.position.count, P = new Float32Array(N * V * 3), Q = new Float32Array(N * V * 3), K = new Float32Array(N * V * 3), idx = [];
  const WATER = lin(0x4fc3ff), WASTE = lin(0xffc531);
  for (let i = 0; i < N; i++) {
    const waste = i % 8 === 0;
    for (let k = 0; k < V; k++) K.set(waste ? WASTE : WATER, (i * V + k) * 3);
    Q.set(bead.attributes.normal.array, i * V * 3);
    for (const j of bead.index.array) idx.push(i * V + j);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(K, 3));
  geometry.setIndex(idx);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(1, height / 2, 0), height);
  const at = { p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() };
  const src = bead.attributes.position.array;
  const write = (time) => {
    for (let i = 0; i < N; i++) {
      const waste = i % 8 === 0, L = table.length;
      const d = ((i / N) * L + time * 2.4) % L;
      table.at(d, at);
      let k = Math.min(1, d / 2, (L - d) / 2), x = at.p.x, y = at.p.y, z = at.p.z;
      if (!waste) {
        const leave = L * (0.3 + 0.5 * ((i * 0.618) % 1));
        const away = d - leave;
        if (away > 0) { k *= Math.max(0, 1 - away / 5); z += Math.min(away, 5) * 0.42; }
      }
      k = Math.max(0.001, k);
      for (let v = 0, o = i * V * 3; v < V * 3; v += 3, o += 3) { P[o] = x + src[v] * k; P[o + 1] = y + src[v + 1] * k; P[o + 2] = z + src[v + 2] * k; }
    }
    geometry.attributes.position.needsUpdate = true;
  };
  write(0);
  const beads = new THREE.Mesh(geometry, standard({ vertexColors: true, roughness: 0.3, emissive: 0x404858, emissiveIntensity: 0.7 }));
  g.add(beads);
  let time = 0;
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += Math.min(dt, 0.1); write(time); } };
  return g;
}
const AXIS = (() => {
  const d = new THREE.Vector3(0.66, -0.42, -0.8).normalize(), s = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize(), u = new THREE.Vector3().crossVectors(d, s);
  return { d: d.toArray(), s: s.toArray(), u: u.toArray() };
})();

// ---------------------------------------------------------------------------------------------
// The signal in the Model Database's neuron, in that model's own feet so that it lies on the axon
// ---------------------------------------------------------------------------------------------

// It does not slide: it jumps from one gap in the insulation to the next, which is why it is so fast.
export function nerveSignal() {
  const axon = [[-1.41, 4.2, 0.03], [-0.55, 4.05, 0.16], [1.0, 3.92, -0.14], [2.6, 4.1, 0.1], [3.85, 3.86, -0.06], [4.42, 3.8, -0.02]];
  const table = railTable(axon, 0.1);
  const g = group();
  const glow = (color, k) => { const m = standard({ color, emissive: new THREE.Color(color), emissiveIntensity: k, roughness: 0.4 }); m.userData.isGlow = true; return m; };
  const spark = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.075, 10, 30), glow(0xfff27a, 2.4));
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), glow(0xffffff, 2.2));
  spark.add(ring, core);
  g.add(spark);
  const at = { p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() };
  const Z = new THREE.Vector3(0, 0, 1);
  const JUMPS = 6;
  const write = (time) => {
    const cycle = (time % 3.2) / 2.2;
    spark.visible = cycle < 1;
    if (cycle >= 1) return;
    const f = cycle * JUMPS, i = Math.floor(f), k = f - i;
    const e = k < 0.55 ? 0 : sstep(k, 0.55, 1);
    table.at(((i + e) / JUMPS) * table.length, at);
    spark.position.copy(at.p);
    spark.quaternion.setFromUnitVectors(Z, at.t.normalize());
    const swell = 1 + 0.35 * Math.sin(Math.min(1, k / 0.55) * Math.PI);
    spark.scale.setScalar(swell);
  };
  write(0.4);
  let time = 0;
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += Math.min(dt, 0.1); write(time); } };
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.raycast = () => {}; } });
  return g;
}
