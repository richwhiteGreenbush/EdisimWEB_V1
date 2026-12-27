import * as THREE from 'three';
import { standard, group, relief, taperedTube, seededRandom } from '../../PropKit.js';
import { mergeParts, outlineArea, revolve } from '../LoftKit.js';
import { outward } from '../../models/ModelKit.js';

// The two things at the water's edge: the landing stage and the little dug-out boats.

function paint(list, params) {
  const m = new THREE.Mesh(mergeParts(list), standard({ vertexColors: true, ...params }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const box = (list, color, w, h, d, x, y, z, rotation = null) => list.push({ geometry: new THREE.BoxGeometry(w, h, d), color, position: [x, y, z], rotation });
const cylinder = (list, color, r0, r1, h, x, y, z, rotation = null, sides = 12) => list.push({ geometry: new THREE.CylinderGeometry(r1, r0, h, sides), color, position: [x, y, z], rotation });
function turned(points, segments) {
  const pts = outlineArea(points) > 0 ? [...points].reverse() : points;
  return outward(revolve(pts, { segments }));
}

// A timber landing: a wide ramp up from the bank to a deck level with a packet's freight deck, on piles, with
// the capstan, the mooring posts and a few barrels. The river is on -Z. Steamboats did not use piers --
// they nosed straight into the bank and ran a stage out, which is why it is a ramp and not a dock.
const WOODS = [0x9c7d56, 0x8d6f4b, 0xa98a61, 0x81664a];
export function leveeLanding({ width = 46, seed = 17 } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  const top = 4.6;
  const W = width / 2;
  // The deck, planked across, from the water's edge back to the head of the ramp.
  for (let z = -11.4; z < -2; z += 0.94) box(parts, WOODS[Math.floor(rng() * 4)], width, 0.3, 0.88, 0, top - 0.15 + rng() * 0.03, z);
  // The ramp: forty planks down to the grass.
  const run = 17;
  const pitch = Math.atan2(top, run);
  const n = 19;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    box(parts, WOODS[Math.floor(rng() * 4)], width * 0.62, 0.3, (Math.hypot(top, run) / n) * 0.94, 0, top * (1 - t) - 0.12, -2 + run * t, [pitch, 0, 0]);
    // Cleats, so nobody slides on it with a quarter-ton bale.
    if (i % 2) box(parts, 0x5f4a33, width * 0.6, 0.14, 0.2, 0, top * (1 - t) + 0.08, -2 + run * t, [pitch, 0, 0]);
  }
  // The earth bank either side of the ramp, grassed over by the deck.
  for (const s of [-1, 1]) {
    const w = width * 0.19;
    const wedge = new THREE.BufferGeometry();
    const x0 = s * W * 0.62; const x1 = s * W * 0.62 + s * w;
    const P = [[x0, 0, -2], [x1, 0, -2], [x1, 0, 9], [x0, 0, 9], [x0, top - 0.3, -2], [x1, top - 0.3, -2]];
    const tris = [[0, 1, 2], [0, 2, 3], [4, 5, 2], [4, 2, 3], [0, 1, 5], [0, 5, 4], [0, 3, 4], [1, 2, 5]];
    const centre = [(x0 + x1) / 2, 1, 1.5];
    const pos = [];
    for (const t of tris) {
      const [a, b, c] = t.map((k) => new THREE.Vector3(...P[k]));
      const nrm = b.clone().sub(a).cross(c.clone().sub(a));
      const out = a.clone().add(b).add(c).divideScalar(3).sub(new THREE.Vector3(...centre));
      for (const v of nrm.dot(out) >= 0 ? [a, b, c] : [a, c, b]) pos.push(v.x, v.y, v.z);
    }
    wedge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wedge.computeVertexNormals();
    parts.push({ geometry: wedge, color: 0x7f8a4c });
  }
  // Piles and the timber face along the water.
  for (let i = 0; i <= 8; i++) cylinder(parts, 0x5b4732, 0.55, 0.5, 6.4, -W + 0.6 + (i * (width - 1.2)) / 8, top - 3.4, -11.6);
  for (const y of [1.2, 2.9, 4.1]) box(parts, 0x6b543b, width, 0.8, 0.3, 0, y, -11.2);
  for (const s of [-1, 1]) for (const z of [-7.4, -2.4]) cylinder(parts, 0x5b4732, 0.5, 0.46, 6, s * (W - 0.6), top - 3.2, z);
  // Mooring posts, wrapped with line, and the capstan.
  for (const s of [-1, 1]) {
    const x = s * width * 0.36;
    parts.push({ geometry: turned([[0, 0], [0.75, 0], [0.7, 2.6], [0.95, 2.9], [0.95, 3.3], [0.5, 3.7], [0, 3.75]], 14), color: 0x4a3a2a, position: [x, top, -9.4] });
    for (let k = 0; k < 4; k++) parts.push({ geometry: new THREE.TorusGeometry(0.8, 0.13, 6, 18), color: 0xcdbb8d, position: [x, top + 0.9 + k * 0.25, -9.4], rotation: [Math.PI / 2, 0, 0] });
  }
  parts.push({ geometry: turned([[0, 0], [1.5, 0], [1.5, 0.35], [0.85, 0.9], [0.8, 1.9], [1.25, 2.4], [1.3, 3], [0, 3.2]], 16), color: 0x3a3630, position: [-4.6, top, -8.6] });
  for (let k = 0; k < 4; k++) cylinder(parts, 0x8d6f4b, 0.11, 0.09, 3.4, -4.6 + Math.cos((k * Math.PI) / 2 + 0.4) * 1.9, top + 2.75, -8.6 + Math.sin((k * Math.PI) / 2 + 0.4) * 1.9, [0, -((k * Math.PI) / 2 + 0.4), Math.PI / 2], 8);
  // Barrels, waiting to go aboard.
  for (const [x, z, lie] of [[12.5, -4.6, 0], [15.2, -4.2, 0], [13.9, -6.8, 0], [-15.5, -5, 1]]) {
    const barrel = [];
    barrel.push({ geometry: turned([[0, 0], [0.92, 0], [1.16, 0.8], [1.22, 1.55], [1.16, 2.3], [0.92, 3.1], [0, 3.1]], 18), color: 0x9a6f42 });
    for (const [y, r] of [[0.35, 1.05], [1.05, 1.22], [2.05, 1.22], [2.75, 1.05]]) barrel.push({ geometry: new THREE.CylinderGeometry(r, r, 0.2, 18), color: 0x4a453c, position: [0, y, 0] });
    const one = mergeParts(barrel);
    if (lie) { one.translate(0, -1.55, 0); one.rotateZ(Math.PI / 2); one.rotateY(0.5); one.translate(0, 1.22, 0); }
    parts.push({ geometry: one, keepColor: true, position: [x, top, z] });
  }
  // A handrail up one side of the ramp.
  for (const s of [-1, 1]) {
    const x = s * width * 0.31;
    for (let i = 0; i <= 4; i++) cylinder(parts, 0x6b543b, 0.17, 0.15, 3.4, x, top * (1 - i / 4.4) + 1.5, -2 + (run * i) / 4.4, null, 8);
    parts.push({ geometry: taperedTube([[x, top + 3.1, -2], [x, top * 0.54 + 3.1, -2 + run * 0.455], [x, top * 0.09 + 3.1, -2 + run * 0.91]], [0.16, 0.16, 0.16], { tubularSegments: 4, radialSegments: 8 }), color: 0x6b543b });
  }
  return group(paint(parts, { roughness: 0.92, ...relief('wood', { seed, repeat: 6 }) }));
}

// A pirogue: one cypress log, hollowed. The hull is one closed ring of points carried from end to end --
// down one outside, up the other, and back round the inside -- so it is a real hollow with a real
// thickness. Its floor stands above the water it floats in, which is half a foot up from the river bed.
export function pirogue({ length = 14, seed = 29 } = {}) {
  const parts = [];
  const rows = 30;
  const arc = 10;
  const pos = [];
  const ring = arc * 2 + 2;
  for (let j = 0; j <= rows; j++) {
    const t = (j / rows) * 2 - 1;
    const e = Math.abs(t);
    const half = length * 0.094 * (1 - e ** 2.6) ** 0.8 + 0.09;
    const rim = 1.42 + 0.55 * e ** 3;
    const keel = 0.16 + 0.7 * e ** 5;
    const floor = Math.min(rim - 0.05, 0.62 + 0.55 * e ** 4);
    const wall = Math.min(0.15, half * 0.45);
    const z = (t * length) / 2;
    for (let i = 0; i <= arc; i++) {
      const a = Math.PI * (i / arc);
      pos.push(Math.cos(a) * half, rim - Math.sin(a) ** 0.55 * (rim - keel), z);
    }
    for (let i = arc; i >= 0; i--) {
      const a = Math.PI * (i / arc);
      pos.push(Math.cos(a) * (half - wall), rim - Math.sin(a) ** 0.5 * (rim - floor), z);
    }
  }
  const idx = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < ring; i++) {
      const a = j * ring + i; const b = j * ring + ((i + 1) % ring);
      idx.push(a, b, b + ring, a, b + ring, a + ring);
    }
  }
  for (const j of [0, rows]) {
    const o = j * ring;
    for (let i = 0; i < arc; i++) {
      const q = [o + i, o + i + 1, o + ring - 2 - i, o + ring - 1 - i];
      if (j) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hull.setIndex(idx);
  hull.computeVertexNormals();
  parts.push({
    geometry: outward(hull),
    keepColor: true,
    tint: ({ x, y, z }) => {
      const grain = 0.86 + 0.14 * Math.sin(z * 2.1 + Math.sin(x * 9) * 1.4);
      const wet = y < 0.75 ? 0.62 : 1;
      return [0.36 * grain * wet, 0.21 * grain * wet, 0.105 * grain * wet];
    },
  });
  for (const z of [-0.24, 0.02, 0.27]) box(parts, 0xa17a4c, length * 0.168, 0.13, 0.85, 0, 1.24, z * length);
  // The pole and a paddle, laid down the length of her, and a cane fish basket.
  parts.push({ geometry: taperedTube([[0.5, 1.5, -length * 0.46], [0.42, 1.46, 0], [0.3, 1.52, length * 0.44]], [0.08, 0.1, 0.08], { tubularSegments: 8, radialSegments: 8 }), color: 0xc4a36c });
  parts.push({ geometry: taperedTube([[-0.5, 1.42, -length * 0.1], [-0.52, 1.42, length * 0.12], [-0.54, 1.42, length * 0.3]], [0.07, 0.07, 0.07], { tubularSegments: 4, radialSegments: 8 }), color: 0xb98d55 });
  box(parts, 0xb98d55, 0.5, 0.08, 1.5, -0.55, 1.42, length * 0.33, [0, 0.03, 0]);
  parts.push({ geometry: turned([[0, 0], [0.5, 0], [0.68, 0.5], [0.62, 0.95], [0.5, 0.98], [0.44, 0.7], [0, 0.6]], 14), color: 0xcaa566, position: [0, 0.68, -length * 0.13] });
  return group(paint(parts, { roughness: 0.88, ...relief('wood', { seed, repeat: 4 }) }));
}
