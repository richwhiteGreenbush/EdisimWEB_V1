// `bird-flock`: a small flock wheeling overhead. One mesh, rewritten each frame, so forty birds are one draw.
import * as THREE from 'three';
import { mesh, standard, group, seededRandom, randomIn } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';

const TAU = Math.PI * 2;

// One bird, wingspan 2, nose to +z: [x, y, z, how far out the wing it is, shade]. Triangles are doubled below.
const BODY = [[0, 0.02, 0.62], [0.09, 0, 0.3], [0, 0.1, 0.28], [-0.09, 0, 0.3], [0, -0.09, 0.26], [0.1, 0, -0.1], [0, 0.09, -0.1], [-0.1, 0, -0.1], [0, -0.09, -0.12], [0.02, 0, -0.42], [-0.02, 0, -0.42], [0.17, 0.0, -0.74], [-0.17, 0.0, -0.74]];
const BODY_TRIS = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [1, 5, 6], [1, 6, 2], [2, 6, 7], [2, 7, 3], [3, 7, 8], [3, 8, 4], [4, 8, 5], [4, 5, 1], [5, 9, 6], [7, 6, 10], [5, 8, 9], [7, 10, 8], [6, 9, 10], [8, 10, 9], [9, 11, 12], [9, 12, 10]];
const WING = [[0.07, 0.02, 0.27], [0.07, 0.02, -0.12], [0.48, 0.03, 0.31], [0.5, 0.03, -0.1], [0.8, 0.02, 0.18], [0.78, 0.02, -0.09], [1.0, 0, -0.1]];
const WING_TRIS = [[0, 2, 1], [1, 2, 3], [2, 4, 3], [3, 4, 5], [4, 6, 5]];

/**
 * Birds circling at `height` round a loop `radius` across the prop's origin. `span` is a wingspan in feet.
 * kind only sets the colours: 'gull', 'dove', 'crow', 'goose', or pass [back, belly, tip].
 */
export function birdFlock({ count = 12, radius = 38, height = 46, span = 2.6, seed = 3, speed = 1, kind = 'gull', spread = 9 } = {}) {
  const rng = seededRandom(seed);
  const looks = { gull: [0xb9c0c6, 0xffffff, 0x2f3338], dove: [0xf2efe8, 0xffffff, 0xe2ddd2], crow: [0x23252b, 0x30333a, 0x15161a], goose: [0x6d5a45, 0xd9d0bf, 0x2a241e], swallow: [0x2a3f63, 0xf0dcc4, 0x1b2436] };
  const [back, belly, tip] = (Array.isArray(kind) ? kind : looks[kind] ?? looks.gull).map((c) => new THREE.Color(c));
  const tris = [];
  const put = (a, b, c) => tris.push([a, b, c], [a, c, b]);
  const verts = BODY.map((v) => [...v, 0]);
  BODY_TRIS.forEach((t) => put(...t));
  for (const s of [-1, 1]) { const o = verts.length; WING.forEach(([x, y, z]) => verts.push([x * s, y, z, s])); WING_TRIS.forEach(([a, b, c]) => put(o + a, o + b, o + c)); }
  const V = tris.length * 3, N = count * V;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), order = tris.flat();
  tris.forEach((t, i) => {
    const under = i % 2 === 1 ? 1 : 0;
    t.forEach((v, k) => {
      const [x, , z] = verts[v], wing = verts[v][3] !== 0;
      const c = (wing ? (Math.abs(x) > 0.86 ? tip : under ? belly : back) : verts[v][1] < 0 ? belly : back);
      for (let b = 0; b < count; b++) { const o = (b * V + i * 3 + k) * 3; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; }
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, height, 0), radius * 1.35 + spread * 2);
  const flock = mesh(geometry, standard({ vertexColors: true, roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 0.06 }));
  flock.receiveShadow = false;
  flock.castShadow = false;
  const birds = Array.from({ length: count }, (_, i) => ({ lag: 0.018 * i + rng() * 0.05, side: randomIn(rng, -1, 1) * spread * 0.6, up: randomIn(rng, -1, 1) * spread * 0.3, size: randomIn(rng, 0.86, 1.14) * span * 0.5, beat: randomIn(rng, 7.2, 9), phase: rng() * TAU, rest: rng() * 9 }));
  // The loop: a wandering oval that never repeats on the beat of a clock.
  const path = (t, out) => out.set(Math.cos(t) * radius * (1 + 0.16 * Math.sin(t * 0.62)), height + Math.sin(t * 1.7) * height * 0.09, Math.sin(t) * radius * 0.78 * (1 + 0.14 * Math.cos(t * 0.41)));
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), F = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), W = verts.map(() => new THREE.Vector3()), UP = new THREE.Vector3(0, 1, 0), E1 = new THREE.Vector3(), E2 = new THREE.Vector3();
  const fly = (time) => {
    const rate = (13 * speed) / radius;
    for (let b = 0; b < count; b++) {
      const d = birds[b], t = time * rate - d.lag * (38 / radius) * 3;
      path(t, P); path(t + 0.02, Q);
      F.subVectors(Q, P).normalize();
      R.crossVectors(UP, F).normalize();
      P.addScaledVector(R, d.side + Math.sin(time * 0.5 + d.phase) * 1.4).y += d.up + Math.sin(time * 0.8 + d.phase * 2) * 0.8;
      // Banked into the turn; flapping, then a glide.
      U.crossVectors(F, R).addScaledVector(R, -0.36).normalize();
      R.crossVectors(U, F).normalize();
      const glide = Math.min(1, Math.max(0, Math.sin(time * 0.55 + d.rest) * 3 - 1.3));
      const beat = Math.sin(time * d.beat + d.phase), inner = beat * 0.55 * (1 - glide) + 0.14, outer = Math.sin(time * d.beat + d.phase - 0.8) * 0.75 * (1 - glide) + 0.02;
      for (let i = 0; i < verts.length; i++) {
        let [x, y, z, wing] = verts[i];
        if (wing) { const a = Math.abs(x), n = Math.min(a, 0.49), m = a - n; x = wing * (Math.cos(inner) * n + Math.cos(inner + outer) * m); y += Math.sin(inner) * n + Math.sin(inner + outer) * m; }
        W[i].copy(P).addScaledVector(R, x * d.size).addScaledVector(U, y * d.size).addScaledVector(F, z * d.size);
      }
      for (let k = 0; k < V; k += 3) {
        const A = W[order[k]], B = W[order[k + 1]], C = W[order[k + 2]];
        E1.subVectors(B, A); E2.subVectors(C, A); E1.cross(E2).normalize();
        const o = (b * V + k) * 3;
        pos[o] = A.x; pos[o + 1] = A.y; pos[o + 2] = A.z; pos[o + 3] = B.x; pos[o + 4] = B.y; pos[o + 5] = B.z; pos[o + 6] = C.x; pos[o + 7] = C.y; pos[o + 8] = C.z;
        for (let q = 0; q < 9; q += 3) { nor[o + q] = E1.x; nor[o + q + 1] = E1.y; nor[o + q + 2] = E1.z; }
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
  };
  let time = seed * 11;
  fly(time);
  const g = group(flock);
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += dt; fly(time); } };
  return g;
}
