import * as THREE from 'three';
import {
  standard, mesh, group, mergeColored, mergedMesh, relief, canvasTexture, signPanel, taperedTube,
  seededRandom, randomIn, roughenSphere,
} from '../PropKit.js';
import { extrudeOutline, revolve, roundedOutline, solidLoft, mergeParts, smoothNoise3, put } from './LoftKit.js';
import { wallTile, plasterTile, column, pantiles, masonryMesh as wall, ovalBowl } from './Masonry.js';
import { reducedMotion } from '../Settings.js';

// Ancient Pompeii, 24 August AD 79 -- the town as the ash starts to fall.
//
// The thing this world has to get right is that Pompeii is NOT a ruin here. Every picture
// a student has seen is of broken stumps of wall in bright sunshine; the whole point of
// the place is that it was an ordinary working town on an ordinary afternoon. So the
// buildings stand, the shop counters are stocked, the street is intact -- and Vesuvius is
// going up behind them. The ruin is the consequence, not the subject.
//
// House rules: feet at scale 1, origin at base centre, fresh materials per call,
// seededRandom never Math.random. See PropKit.js.

const TUFF = 0xc9bb9f;      // the grey-yellow volcanic stone the town is built from
const TUFF_DARK = 0xa2937c;
const PLASTER = 0xe9dcc3;
const POMPEIIAN_RED = 0x9e3b28; // the famous fresco red
const ASH = 0x8e8578;
const DARK = 0x231b14;

const box = (parts, w, h, d, color, x, y, z, rotation = null) => put(parts, new THREE.BoxGeometry(w, h, d), color, [x, y, z], rotation);

/** An earthenware wine jar: pointed foot, two handles, a stopper. Base at `at`, `tall` feet high. */
function amphora(parts, at, tall = 3, lean = [0, 0, 0], color = 0xb5784c) {
  const own = [];
  const k = tall / 3;
  put(own, revolve([[0.02, 0], [0.09, 0.06], [0.2, 0.5], [0.5, 1.25], [0.56, 1.7], [0.42, 2.12], [0.17, 2.35], [0.15, 2.72], [0.22, 2.82], [0.21, 2.95], [0.02, 2.97]].reverse(), { segments: 14 }), color);
  for (const s of [-1, 1]) {
    put(own, taperedTube([[s * 0.15, 2.74, 0], [s * 0.42, 2.7, 0], [s * 0.47, 2.4, 0], [s * 0.36, 2.08, 0]], [0.055, 0.06, 0.06, 0.06], { tubularSegments: 8, radialSegments: 6 }), color);
  }
  put(parts, mergeParts(own), 0xffffff, at, lean, { keepColor: true, scale: [k, k, k] });
}

// ---------------------------------------------------------------------------
// Vesuvius
// ---------------------------------------------------------------------------

// The eruption column is the whole silhouette of this world, and its shape is a specific,
// named thing: a PLINIAN column -- named after Pliny the Younger, who watched this exact
// eruption from across the bay and wrote it down. He described it as an umbrella pine,
// and that is exactly right: a narrow vertical trunk of gas going up fast, which stops
// dead where the atmosphere stops it rising and spreads out flat into a wide canopy.
//
// A plume that just widens steadily as it rises is a bonfire, not a Plinian column. The
// flat-topped umbrella is the identifying feature and the reason Pliny's name is on it.
export function vesuvius({ height = 88, baseRadius = 96, seed = 3, columnHeight = 150 } = {}) {
  const g = group();
  const rng = seededRandom(seed);

  // Vesuvius in AD 79 had ONE peak, not today's broken caldera with Monte Somma beside it: the
  // summit we see now is the hole this eruption left. A volcano's side is a curve, steepest at the
  // top and running out for miles at the bottom; a straight-sided cone is a party hat.
  const around = 96, up = 40;
  const position = [], color = [], index = [], uv = [];
  const wood = new THREE.Color(0x4f6a3a), vine = new THREE.Color(0x7d8a4a), rock = new THREE.Color(0x7a6a5a), scorched = new THREE.Color(0x4a3f38);
  const c = new THREE.Color();
  for (let j = 0; j <= up; j++) {
    const t = j / up;
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      const gully = Math.abs(Math.sin(a * 9 + smoothNoise3(x * 2, t * 3, z * 2) * 4)) * 0.6 + smoothNoise3(x * 6 + seed, t * 5, z * 6) * 0.7;
      const bite = Math.sin(Math.min(1, t * 1.15) * Math.PI);
      const r = baseRadius * (0.075 + 0.925 * (1 - t) ** 1.55) * (1 - gully * 0.1 * bite);
      const y = height * t * (1 - (1 - t) * 0.04) + (j === up ? smoothNoise3(x * 3, 1, z * 3) * height * 0.03 : 0);
      position.push(x * r, y, z * r);
      uv.push((i / around) * 14, t * 7);
      const patch = smoothNoise3(x * r * 0.05, y * 0.08, z * r * 0.05);
      if (t < 0.5) c.lerpColors(patch > 0.5 ? vine : wood, wood, t);
      else c.lerpColors(wood, rock, Math.min(1, (t - 0.5) * 3 + patch * 0.4));
      if (t > 0.82) c.lerp(scorched, (t - 0.82) * 5);
      c.multiplyScalar(1.08 - gully * 0.32);
      color.push(c.r, c.g, c.b);
      if (j && i) { const q = j * (around + 1) + i, p = q - around - 1; index.push(p - 1, q - 1, p, p, q - 1, q); }
    }
  }
  const cone = new THREE.BufferGeometry();
  cone.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  cone.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  cone.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  cone.setIndex(index);
  cone.computeVertexNormals();
  const mountain = mesh(cone, standard({ vertexColors: true, roughness: 0.98, ...relief('stone', { seed, repeat: 1, strength: 0.6 }) }));
  mountain.castShadow = false;
  g.add(mountain);

  // --- The column ---------------------------------------------------------
  // Two sizes of puff on every mass: big smooth spheres alone read as a bunch of balloons.
  const cloud = (list, x, y, z, r, tone, phase, flat = 1) => {
    const lump = (px, py, pz, q, k) => list.push({
      geometry: roughenSphere(new THREE.SphereGeometry(q, 16, 11), { amount: 0.2, flatten: flat, phase: phase + k }),
      color: new THREE.Color(tone).multiplyScalar(0.94 + rng() * 0.12).getHex(), position: [px, py, pz],
    });
    lump(x, y, z, r, 0);
    for (let k = 0; k < 5; k++) {
      const a = rng() * Math.PI * 2, e = (rng() - 0.35) * 1.3;
      lump(x + Math.cos(a) * Math.cos(e) * r * 0.72, y + Math.sin(e) * r * 0.72 * flat, z + Math.sin(a) * Math.cos(e) * r * 0.72, r * randomIn(rng, 0.36, 0.56), k + 1);
    }
  };
  const top = height * 0.94, trunkTop = columnHeight * 0.62;
  const trunk = [], canopy = [];
  for (let i = 0; i < 15; i++) {
    const t = i / 14, r = 6 + t * 10;
    cloud(trunk, Math.sin(i * 2.3) * r * 0.28, top + t * trunkTop, Math.cos(i * 1.9) * r * 0.28, r, i < 3 ? 0x574a40 : i < 8 ? 0x7c7064 : 0xa39a8d, i * 1.7);
  }
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * columnHeight * 0.55, r = randomIn(rng, 13, 24);
    cloud(canopy, Math.cos(a) * d, randomIn(rng, -6, 12), Math.sin(a) * d * 0.8, r, [0xb5ada0, 0x9b9185, 0xc9c1b4, 0x877d71][i % 4], i * 2.1, 0.5);
  }
  const ash = (list) => { const m = mergedMesh(list, { roughness: 1 }); m.castShadow = false; m.receiveShadow = false; return m; };
  const stem = ash(trunk), crown = ash(canopy);
  crown.position.y = top + trunkTop;
  g.add(stem, crown);
  // It boils: the trunk turns one way as the cloud above it slides the other.
  g.userData.tick = {
    t: 0,
    update(dt) {
      if (reducedMotion()) return;
      this.t += dt;
      stem.rotation.y = this.t * 0.05;
      crown.rotation.y = -this.t * 0.012;
      crown.scale.y = 1 + Math.sin(this.t * 0.35) * 0.05;
    },
  };
  return g;
}

// ---------------------------------------------------------------------------
// The town
// ---------------------------------------------------------------------------

// Pompeii's streets are the best-preserved Roman roads anywhere, and two details make
// them instantly recognisable: deep CART RUTS worn into the basalt, and raised STEPPING
// STONES across the road at junctions -- because the street doubled as the drain, and you
// crossed it without stepping in it. The gaps between the stones are exactly a cart axle
// wide, which is why carts could still pass.
//
// `road` is the paved carriageway; whatever is left of `width` is raised footway.
export function pompeiiStreet({ length = 60, width = 15, seed = 11, crossing = true, road = width * 0.72 } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  // Many-sided slabs off one shared lattice, so every joint is the same hair's width.
  const cols = Math.max(4, Math.round(road / 2.4)), rows = Math.round(length / 2.7);
  const cw = road / cols, rl = length / rows;
  const knot = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    const inX = c > 0 && c < cols, inZ = r > 0 && r < rows;
    knot.push([-road / 2 + c * cw + (inX ? randomIn(rng, -0.28, 0.28) * cw : 0), -length / 2 + r * rl + (inZ ? randomIn(rng, -0.28, 0.28) * rl : 0)]);
  }
  const at = (r, c) => knot[r * (cols + 1) + c];
  const position = [], color = [];
  const tones = [0x6a6660, 0x757069, 0x5e5a55, 0x807a71].map((c) => new THREE.Color(c));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const ring = [];
    const quad = [at(r, c), at(r + 1, c), at(r + 1, c + 1), at(r, c + 1)];
    quad.forEach((p, i) => {
      const n = quad[(i + 1) % 4];
      ring.push([p[0] * 0.86 + n[0] * 0.14, p[1] * 0.86 + n[1] * 0.14], [p[0] * 0.16 + n[0] * 0.84, p[1] * 0.16 + n[1] * 0.84]);
    });
    const mx = quad.reduce((a, p) => a + p[0], 0) / 4, mz = quad.reduce((a, p) => a + p[1], 0) / 4;
    const top = 0.4 + rng() * 0.07;
    const tone = tones[Math.floor(rng() * 4)].clone().multiplyScalar(0.9 + rng() * 0.2);
    const side = tone.clone().multiplyScalar(0.55);
    const inset = (p, by) => { const d = Math.hypot(p[0] - mx, p[1] - mz) || 1; const k = 1 - by / d; return [mx + (p[0] - mx) * k, mz + (p[1] - mz) * k]; };
    const put3 = (x, y, z, t) => { position.push(x, y, z); color.push(t.r, t.g, t.b); };
    const lower = ring.map((p) => inset(p, 0.05)), upper = ring.map((p) => inset(p, 0.24));
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      put3(mx, top + 0.03, mz, tone); put3(upper[i][0], top, upper[i][1], tone); put3(upper[j][0], top, upper[j][1], tone);
      put3(upper[i][0], top, upper[i][1], tone); put3(lower[i][0], top - 0.2, lower[i][1], side); put3(lower[j][0], top - 0.2, lower[j][1], side);
      put3(upper[i][0], top, upper[i][1], tone); put3(lower[j][0], top - 0.2, lower[j][1], side); put3(upper[j][0], top, upper[j][1], tone);
    }
  }
  const slabs = new THREE.BufferGeometry();
  slabs.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  slabs.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  slabs.computeVertexNormals();
  parts.push({ geometry: slabs, color: 0xffffff, keepColor: true });
  box(parts, road, 0.26, length, 0x3d3a36, 0, 0.13, 0);
  for (const s of [-1, 1]) {
    // The rut: a worn, darker groove at one fixed gauge.
    for (let i = 0; i < rows * 2; i++) box(parts, 0.42 + rng() * 0.16, 0.02, length / rows / 2, 0x46423c, s * 2.2 + randomIn(rng, -0.05, 0.05), 0.475, -length / 2 + (i + 0.5) * (length / rows / 2));
    // Kerb stones, then the footway behind them, a good foot above the road.
    const walk = (width - road) / 2, kerbs = Math.round(length / 4.2);
    for (let i = 0; i < kerbs; i++) {
      const l = length / kerbs;
      box(parts, 0.8, 1 + rng() * 0.08, l - 0.09, [0xb9ad98, 0xa99d88, 0xc5b9a3][i % 3], s * (road / 2 + 0.4), 0.5, -length / 2 + (i + 0.5) * l);
    }
    if (walk > 0.9) box(parts, walk - 0.8, 0.96, length, 0xb7a68c, s * (road / 2 + 0.8 + (walk - 0.8) / 2), 0.48, 0);
  }
  if (crossing) {
    for (let i = 0; i < 3; i++) {
      put(parts, solidLoft([{ d: 0, w: 1.05, h: 1.75 }, { d: 0.75, w: 1.05, h: 1.75 }, { d: 0.98, w: 0.95, h: 1.62 }, { d: 1.05, w: 0.7, h: 1.3 }], { axis: 'y', sides: 16, samples: 10 }), 0x8b857b, [-3.7 + i * 3.7, 0, length * 0.22]);
    }
  }
  return group(wall(parts, plasterTile({ seed, grain: 1.6 }), { tile: 7, grime: 0.12, foot: 0.4 }));
}

// A Pompeian townhouse seen from the street: open shops either side of a tall door, a
// blank upper floor with a few small windows, and a tiled roof. Roman houses face INWARD
// onto their courtyards, so a street front has hardly any openings.
export function pompeiiVilla({ width = 26, depth = 20, height = 16, seed = 17, shops = true } = {}) {
  const rng = seededRandom(seed);
  const parts = [], wood = [], front = depth / 2, recess = 3.4, thick = 1.1;
  const plaster = [PLASTER, 0xe6cfa6, 0xecdccb, 0xdcc3a0][seed % 4], dado = [0x9e3b28, 0xb7722f, 0x8a3a30, 0x6f7f6a][(seed >> 1) % 4];
  const openH = Math.min(8.4, height * 0.56), shopW = shops ? width * 0.25 : 0, doorW = Math.min(4.2, width * 0.15);

  // The house itself, then a front wall standing `recess` ahead of it with real openings through it.
  box(parts, width, height, depth - recess, plaster, 0, height / 2, -recess / 2);
  const holes = shops ? [[-width * 0.31, shopW], [0, doorW], [width * 0.31, shopW]] : [[0, doorW]];
  let x = -width / 2;
  for (const [cx, w] of [...holes, [width / 2 + 1, 2]]) {
    const right = Math.min(width / 2, cx - w / 2);
    box(parts, right - x, openH, thick, plaster, (x + right) / 2, openH / 2, front - thick / 2);
    box(parts, right - x + 0.12, 2.7, 0.16, dado, (x + right) / 2, 1.35, front + 0.04);
    box(parts, right - x + 0.16, 0.14, 0.2, 0xf1e6cf, (x + right) / 2, 2.76, front + 0.05);
    x = cx + w / 2;
  }
  box(parts, width, height - openH, thick, plaster, 0, (height + openH) / 2, front - thick / 2);
  for (const s of [-1, 1]) {
    box(parts, thick, height, recess, plaster, s * (width / 2 - thick / 2), height / 2, front - recess / 2);
    box(parts, 0.14, 2.7, depth, dado, s * (width / 2 + 0.03), 1.35, 0);
  }
  box(parts, width - 0.1, 0.4, recess, 0xc7b697, 0, openH + 0.2, front - recess / 2 - 0.3); // the ceiling over the shops

  // The door: a stone frame round two bronze-studded leaves, one standing open.
  const back = front - recess;
  box(parts, doorW, openH, 0.12, DARK, 0, openH / 2, back + 0.07);
  for (const s of [-1, 1]) {
    box(wood, doorW * 0.48, openH - 0.8, 0.24, 0x6b4226, s * doorW * 0.25, (openH - 0.8) / 2 + 0.1, front - 1.35);
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) put(wood, new THREE.SphereGeometry(0.11, 8, 6), 0xb98a3e, [s * doorW * 0.25 + k * doorW * 0.15, 1.1 + i * (openH - 2.2) / 3, front - 1.21]);
    box(parts, 0.6, openH, 0.4, 0xe9dfca, s * (doorW / 2 + 0.3), openH / 2, front + 0.2);
    box(parts, 0.85, 0.5, 0.6, 0xe9dfca, s * (doorW / 2 + 0.3), openH + 0.1, front + 0.25);
  }
  box(parts, doorW + 2.2, 0.55, 0.9, 0xe9dfca, 0, openH + 0.62, front + 0.35);
  box(parts, doorW + 1.2, 0.3, 1.6, 0xb7aa94, 0, 0.15, front + 0.5);

  // The shops: a painted back wall, a plastered counter, and something on it.
  if (shops) holes.forEach(([cx, w], k) => {
    if (k === 1) return;
    const paint = [0xc98b3a, 0x9e3b28, 0x5f7f86, 0xb9862f][(seed + k) % 4];
    box(parts, w + 0.6, openH, 0.12, paint, cx, openH / 2, back + 0.07);
    box(parts, w * 0.66, 3, 1.5, 0xe2d6bf, cx - w * 0.15, 1.5, front - 1.25);
    box(parts, w * 0.7, 0.24, 1.8, 0x9d9282, cx - w * 0.15, 3.1, front - 1.25);
    box(wood, w, 0.14, 0.8, 0x7a5230, cx, 5.6, back + 0.5);
    const goods = (seed + k) % 3;
    for (let i = 0; i < 4; i++) {
      const gx = cx - w * 0.38 + i * w * 0.16;
      if (goods === 0) put(parts, new THREE.SphereGeometry(0.42, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xb9793b, [gx, 3.22, front - 1.2]);
      else if (goods === 1) put(parts, revolve([[0.01, 0], [0.24, 0], [0.42, 0.3], [0.4, 0.6], [0.2, 0.82], [0.28, 0.95], [0.01, 0.95]].reverse(), { segments: 14 }), [0xb5653c, 0x8f4a30][i % 2], [gx, 3.22, front - 1.2]);
      else for (let j = 0; j < 4; j++) put(parts, new THREE.SphereGeometry(0.2, 8, 6), [0x8c2f3c, 0x7d9a3a, 0xc9552e, 0xd9a13a][i], [gx + (j % 2) * 0.32 - 0.16, 3.38 + (j === 3 ? 0.25 : 0), front - 1.35 + (j > 1 ? 0.3 : 0)]);
      amphora(parts, [cx - w * 0.4 + i * w * 0.27, 5.67, back + 0.5], 1.5 + (i % 2) * 0.2);
    }
    if ((seed + k) % 2) {
      // A striped cloth awning, sagging between two poles.
      for (let i = 0; i < 6; i++) {
        const strip = solidLoft([{ d: 0, w: w / 12 + 0.1, h: 0.05 }, { d: 2, w: w / 12 + 0.1, h: 0.05, b: -0.24 }, { d: 4.2, w: w / 12 + 0.1, h: 0.05 }], { sides: 8, samples: 8 });
        put(wood, strip, i % 2 ? 0xe9dcc0 : [0xb84a32, 0x3f7d8a, 0xc98b3a][seed % 3], [cx - w / 2 + (i + 0.5) * (w / 6), openH + 0.7, front], [0.42, 0, 0]);
      }
      for (const s of [-1, 1]) put(wood, new THREE.CylinderGeometry(0.09, 0.09, openH - 0.8, 8), 0x7a5230, [cx + s * w * 0.48, (openH - 0.8) / 2, front + 3.7]);
    }
  });

  // Upstairs: small shuttered windows, and on some houses a timber balcony over the street.
  const upper = openH + (height - openH) * 0.52;
  for (const wx of [-width * 0.31, width * 0.31, ...(width > 26 ? [0] : [])]) {
    box(parts, 2.5, 3.1, 0.2, 0xe9dfca, wx, upper, front + 0.05);
    box(parts, 1.8, 2.4, 0.2, DARK, wx, upper, front + 0.1);
    for (const s of [-1, 1]) box(wood, 0.95, 2.5, 0.12, [0x6d7f4c, 0x4f7480, 0x8a4a34][seed % 3], wx + s * 1.5, upper, front + 0.32, [0, s * 0.4, 0]);
  }
  if (seed % 3 === 0) {
    const y = openH + 1.3, w = width * 0.32;
    box(wood, w, 0.24, 2.6, 0x7a5230, 0, y, front + 1.3);
    for (let i = 0; i <= 8; i++) put(wood, new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), 0x8a5f38, [-w / 2 + i * (w / 8), y + 1.1, front + 2.5]);
    box(wood, w + 0.2, 0.16, 0.2, 0x8a5f38, 0, y + 2.25, front + 2.5);
    for (const s of [-1, 1]) box(wood, 0.24, 0.3, 3, 0x5e3d22, s * w * 0.42, y - 0.5, front + 1, [-0.5, 0, 0]);
  }

  // The roof: two tiled slopes, and the wall carried up into a gable at each end.
  const fall = depth * 0.17, run = depth / 2 + 1.5, ridge = height + fall * (run / (depth / 2)) * 0.98;
  pantiles(parts, { at: [0, ridge, 0], width: width + 1.6, run, fall: fall * run / (depth / 2), seed });
  pantiles(parts, { at: [0, ridge, 0], width: width + 1.6, run, fall: fall * run / (depth / 2), seed: seed + 1, turn: Math.PI });
  put(parts, extrudeOutline([[-depth / 2, 0], [depth / 2, 0], [0, fall]], width - 0.2), plaster, [0, height - 0.05, 0], [0, Math.PI / 2, 0]);
  const tiles = Math.round((width + 1.6) / 1.5);
  for (let i = 0; i < tiles; i++) put(parts, new THREE.CylinderGeometry(0.42, 0.46, 1.6, 10), [0xb4623c, 0xa5532f][i % 2], [-width / 2 - 0.8 + (i + 0.5) * ((width + 1.6) / tiles), ridge + 0.12, 0], [0, 0, Math.PI / 2]);
  // Rafters' ends under the eave.
  for (let i = 0; i < width / 2; i++) box(wood, 0.24, 0.24, 1.8, 0x5e3d22, -width / 2 + 1 + i * 2, height - 0.18, front + 0.4);

  const planks = mergedMesh(wood, { roughness: 0.85, ...relief('wood', { seed: seed + 2, repeat: 3 }) });
  return group(wall(parts, plasterTile({ seed, stain: 1.4 }), { tile: 11, grime: 0.1 + rng() * 0.04, foot: 4 }), planks);
}

// A thermopolium -- the Roman fast-food bar. An L-shaped masonry counter with round DOLIA
// (storage jars) sunk into its top, opening straight onto the street. There are about 80
// of these in Pompeii, and they are the clearest single sign that this was a town where
// ordinary people bought hot food on the way home rather than cooking it.
export function thermopolium({ length = 12, seed = 23 } = {}) {
  const rng = seededRandom(seed);
  const parts = [], counterH = 3.4, cuts = 1.32;
  // The real ones are painted: a bright red front with a picture of what is inside.
  const paint = canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b4452c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e3b04e'; ctx.fillRect(0, 0, w, 14); ctx.fillRect(0, h - 26, w, 26);
    ctx.strokeStyle = '#f0dcae'; ctx.lineWidth = 6;
    const n = 4, cell = w / n;
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) * cell;
      ctx.strokeRect(i * cell + 20, 30, cell - 40, h - 74);
      ctx.fillStyle = '#e3b04e'; ctx.fillRect(i * cell + 30, 40, cell - 60, h - 94);
      ctx.save(); ctx.translate(cx, h * 0.46);
      if (i % 2 === 0) { // a hen
        ctx.fillStyle = '#7a3a1e'; ctx.beginPath(); ctx.ellipse(-4, 8, 44, 30, -0.15, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(24, 4); ctx.quadraticCurveTo(34, -44, 48, -44); ctx.quadraticCurveTo(64, -40, 52, -20); ctx.lineTo(44, 18); ctx.fill();
        ctx.fillStyle = '#c93a22'; ctx.beginPath(); ctx.arc(48, -48, 9, 0, 7); ctx.arc(57, -30, 6, 0, 7); ctx.fill();
        ctx.fillStyle = '#5a2a16'; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-78, -52, -58, -6); ctx.lineTo(-40, 18); ctx.fill();
        ctx.strokeStyle = '#8a4a1a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-8, 36); ctx.lineTo(-8, 56); ctx.moveTo(10, 36); ctx.lineTo(10, 56); ctx.stroke();
        ctx.fillStyle = '#e3b04e'; ctx.beginPath(); ctx.moveTo(60, -38); ctx.lineTo(74, -33); ctx.lineTo(60, -29); ctx.fill();
      } else { // two wine jars
        ctx.fillStyle = '#96492a';
        for (const s of [-28, 28]) { ctx.beginPath(); ctx.moveTo(s - 9, -48); ctx.lineTo(s + 9, -48); ctx.lineTo(s + 8, -30); ctx.quadraticCurveTo(s + 32, -12, s + 20, 22); ctx.lineTo(s, 58); ctx.lineTo(s - 20, 22); ctx.quadraticCurveTo(s - 32, -12, s - 8, -30); ctx.fill(); ctx.strokeStyle = '#96492a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(s, -32, 18, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke(); }
      }
      ctx.restore(); ctx.strokeStyle = '#f0dcae'; ctx.lineWidth = 6;
    }
    const grit = seededRandom(seed);
    for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(235,215,180,${grit() * 0.22})`; ctx.beginPath(); ctx.arc(grit() * w, grit() * h, grit() * 5, 0, 7); ctx.fill(); }
  });

  // The counter is built round its jars: a rim ring of stone at each one, dark pot inside.
  const top = (w, d, x, z, jars) => {
    box(parts, w, counterH, d, 0xd8ccb6, x, counterH / 2, z);
    for (let i = 0; i < Math.round((w * d) / 0.9); i++) {
      const s = randomIn(rng, 0.4, 0.8);
      const px = x + randomIn(rng, -w / 2 + 0.3, w / 2 - 0.3), pz = z + randomIn(rng, -d / 2 + 0.3, d / 2 - 0.3);
      if (jars.some(([jx, jz]) => Math.hypot(px - jx, pz - jz) < 1.25)) continue;
      put(parts, new THREE.CylinderGeometry(s * 0.6, s * 0.6, 0.05, 5 + (i % 3)), [0xe9e3d6, 0x9aa39a, 0xc9b07f, 0xa9685a, 0x7f8a94][i % 5], [px, counterH + 0.31, pz], [0, i * 1.7, 0]);
    }
    box(parts, w + 0.4, 0.3, d + 0.4, 0xc8bda9, x, counterH + 0.15, z);
    for (const [jx, jz] of jars) {
      put(parts, revolve([[0.62, 0.0], [0.72, 0.3], [0.98, 0.3], [1.04, 0.14], [1.0, 0]], { segments: 24 }), 0xb06a44, [jx, counterH + 0.29, jz]);
      put(parts, new THREE.CylinderGeometry(0.7, 0.7, 0.02, 20), 0x2c1d14, [jx, counterH + 0.36, jz]);
      put(parts, new THREE.CylinderGeometry(0.64, 0.64, 0.02, 20), [0x7a3a1c, 0x9a6a2c, 0x5a2030, 0x6a5a2c][Math.floor(rng() * 4)], [jx, counterH + 0.38, jz]);
    }
  };
  const jars = Array.from({ length: 4 }, (_, i) => [-length / 2 + 1.7 + i * ((length - 3.4) / 3), 0]);
  top(length, 2.6, 0, 0, jars);
  top(2.7, 4.6, length / 2 - 1.35, -3.6, [[length / 2 - 1.35, -2.9], [length / 2 - 1.35, -4.8]]);
  // Bowls, a ladle, loaves scored into eight like the ones found in the ovens.
  for (let i = 0; i < 3; i++) {
    const bx = -length / 2 + 3.1 + i * ((length - 3.4) / 3);
    put(parts, revolve([[0.01, 0], [0.18, 0], [0.4, 0.26], [0.36, 0.26], [0.16, 0.08], [0.01, 0.08]].reverse(), { segments: 18 }), 0xb5653c, [bx, counterH + 0.31, 0.75]);
    put(parts, new THREE.SphereGeometry(0.5, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xb98245, [bx, counterH + 0.31, -0.7], [0, 0, 0], { scale: [1, 0.62, 1] });
    for (let k = 0; k < 4; k++) box(parts, 0.92, 0.04, 0.05, 0x7a4c22, bx, counterH + 0.6, -0.7, [0, k * Math.PI / 4, 0]);
  }
  for (let i = 0; i < 4; i++) amphora(parts, [-length / 2 - 1 - i * 0.9, 0, 0.9 - i * 0.62], 3.3, [-0.16, 0, 0.12 + i * 0.04]);

  // The front of a room behind it: a painted back wall, a shelf of jars, and a tiled lean-to.
  const wallZ = -6.4, wallH = 10.5;
  box(parts, length + 4, wallH, 0.7, 0xe3c188, 0, wallH / 2, wallZ);
  box(parts, length + 4.1, 3, 0.8, 0x8f3a28, 0, 1.5, wallZ + 0.04);
  box(parts, length + 4.1, 0.16, 0.86, 0xf3e6c8, 0, 3.05, wallZ + 0.04);
  for (const s of [-1, 1]) box(parts, 0.7, wallH - 0.6, 5, 0xe3c188, s * (length / 2 + 1.65), (wallH - 0.6) / 2, wallZ + 2.6);
  const wood = [];
  box(wood, length, 0.18, 1.1, 0x7a5230, 0, 6.4, wallZ + 0.9);
  for (let i = 0; i < 6; i++) { amphora(parts, [-length * 0.42 + i * length * 0.165, 6.5, wallZ + 0.9], 1.9 + (i % 2) * 0.3, [0, i, 0], [0xb5784c, 0xa5633a][i % 2]); }
  for (const s of [-1, 1]) { box(wood, 0.45, 9.2, 0.45, 0x6b4426, s * (length / 2 + 1.6), 4.6, 1.8); }
  box(wood, length + 4.4, 0.5, 0.5, 0x6b4426, 0, 9.1, 1.8);
  pantiles(parts, { at: [0, 11.4, wallZ - 0.5], width: length + 5, run: 9.6, fall: 2.1, seed });

  const front = signPanel(length, counterH - 0.1, paint);
  front.position.set(0, counterH / 2, cuts);
  return group(wall(parts, plasterTile({ seed }), { tile: 9 }), mergedMesh(wood, { roughness: 0.85, ...relief('wood', { seed, repeat: 3 }) }), front);
}

// The forum colonnade: a two-storey portico down one side of the town's main square.
export function forumColonnade({ bays = 7, spacing = 8, height = 15, seed = 29 } = {}) {
  const parts = [], paint = [];
  const width = bays * spacing, marble = 0xe6dcc7, upper = height * 0.6;
  for (let i = 0; i < 3; i++) box(parts, width + 4 + (2 - i) * 1.2, 0.47, 12 + (2 - i) * 1.2, 0xd4c7ae, 0, 0.235 + i * 0.47, 0);
  const floor = 1.4, front = 4;
  const order = (y, tall, radius) => {
    for (let i = 0; i <= bays; i++) column(parts, { at: [-width / 2 + i * spacing, y, front], height: tall, radius, color: marble });
  };
  const beam = (y) => { // architrave, frieze with triglyphs, cornice
    box(parts, width + 2.6, 1, 2, marble, 0, y + 0.5, front);
    box(parts, width + 2.5, 1.1, 1.8, 0xdccfb5, 0, y + 1.55, front);
    for (let i = 0; i <= bays * 3; i++) for (const k of [-0.24, 0, 0.24]) box(parts, 0.17, 1.05, 0.2, marble, -width / 2 + (i * spacing) / 3 + k, y + 1.55, front + 0.95);
    box(parts, width + 3.4, 0.36, 2.9, marble, 0, y + 2.28, front + 0.1);
    box(parts, width + 3.8, 0.22, 3.4, 0xf0e8d6, 0, y + 2.57, front + 0.1);
  };
  order(floor, height, 0.95);
  beam(floor + height);
  const deck = floor + height + 2.68;
  box(parts, width + 3, 0.4, 9.4, 0xb79c74, 0, deck - 0.5, -0.4);
  order(deck, upper, 0.66);
  beam(deck + upper);
  for (let i = 0; i < bays; i++) { // a low balustrade upstairs
    box(parts, spacing - 1.3, 0.24, 0.5, marble, -width / 2 + (i + 0.5) * spacing, deck + 2.5, front);
    for (let k = 0; k < 6; k++) put(parts, new THREE.CylinderGeometry(0.13, 0.16, 2.4, 8), marble, [-width / 2 + (i + 0.17 + k * 0.133) * spacing, deck + 1.2, front]);
  }
  // The back wall, painted in panels, with a statue niche in every other bay.
  const total = deck + upper + 2.6;
  box(parts, width + 3, total, 1.2, 0xe9d6b2, 0, total / 2, -4.6);
  for (const base of [floor, deck]) {
    box(paint, width + 3, 3, 0.1, 0x7f2f22, 0, base + 1.5, -3.94);
    for (let i = 0; i < bays; i++) {
      const cx = -width / 2 + (i + 0.5) * spacing, h = base === floor ? height - 6 : upper - 4;
      box(paint, spacing - 1.6, h, 0.1, i % 2 ? 0xc98b3a : 0xa63f2a, cx, base + 3.6 + h / 2, -3.93);
      box(paint, spacing - 2.3, h - 0.7, 0.1, i % 2 ? 0xdba552 : 0xb84e36, cx, base + 3.6 + h / 2, -3.9);
    }
  }
  pantiles(parts, { at: [0, total + 2.4, -5.6], width: width + 5, run: 12, fall: 2.3, seed });
  const m = wall(parts, plasterTile({ seed, stain: 1.2 }), { tile: 10, foot: 3 });
  return group(m, mergedMesh(paint, { roughness: 0.9, ...relief('stone', { seed: seed + 1, repeat: 3, strength: 0.4 }) }));
}

// A Roman temple, which is not a Greek one: it stands on a high podium, faces ONE way, and
// is climbed by a single flight of steps at the front. Pompeii's, at the head of the forum,
// was Jupiter's, and it is framed exactly by the mountain that ended the town.
export function romanTemple({ width = 28, depth = 40, podium = 8, height = 18, seed = 51 } = {}) {
  const parts = [], paint = [];
  const marble = 0xeee6d5, stone = 0xd6c9af, porch = depth * 0.42, half = width / 2;
  const nose = depth / 2, stairs = 9, back = -depth / 2;
  const floorLen = depth - stairs;
  box(parts, width, podium, floorLen, stone, 0, podium / 2, back + floorLen / 2);
  box(parts, width + 1.2, 0.9, floorLen + 1.2, marble, 0, 0.45, back + floorLen / 2);
  box(parts, width + 1, 0.8, floorLen + 0.6, marble, 0, podium - 0.4, back + floorLen / 2);
  const n = Math.round(podium / 0.72);
  for (let i = 0; i < n; i++) { const d = (stairs * (n - i)) / n; box(parts, width - 6, podium / n, d, i % 2 ? 0xe2d8c3 : 0xd9ceb7, 0, (i + 0.5) * (podium / n), nose - stairs + d / 2); }
  for (const s of [-1, 1]) {
    box(parts, 3, podium, stairs, stone, s * (half - 1.5), podium / 2, nose - stairs / 2);
    box(parts, 3.5, 0.7, stairs + 0.6, marble, s * (half - 1.5), podium - 0.3, nose - stairs / 2);
  }
  const r = width * 0.041, face = nose - stairs - r * 1.8;
  const xs = Array.from({ length: 6 }, (_, i) => -half + r * 2 + i * ((width - r * 4) / 5));
  for (const x of xs) column(parts, { at: [x, podium, face], height, radius: r, color: marble, order: 'corinthian' });
  for (const s of [0, 5]) for (let k = 1; k < 3; k++) column(parts, { at: [xs[s], podium, face - k * (porch / 2.6)], height, radius: r, color: marble, order: 'corinthian' });
  // The room for the god, with a tall bronze door.
  const cellaZ = face - porch, cellaD = cellaZ - back - 1;
  box(parts, width - r * 3, height, cellaD, 0xe7d8bd, 0, podium + height / 2, cellaZ - cellaD / 2);
  box(paint, width - r * 2.9, height * 0.3, 0.2, 0xa8412b, 0, podium + height * 0.15, cellaZ + 0.1);
  for (const s of [-1, 1]) box(paint, 0.2, height * 0.3, cellaD, 0xa8412b, s * (half - r * 1.45), podium + height * 0.15, cellaZ - cellaD / 2);
  box(parts, 8.4, height * 0.74, 0.7, marble, 0, podium + height * 0.37, cellaZ + 0.2);
  box(paint, 6.4, height * 0.68, 0.5, 0x4b5a48, 0, podium + height * 0.34, cellaZ + 0.45);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(paint, 2.3, height * 0.17, 0.2, 0x6f7f5e, s * 1.6, podium + height * (0.12 + i * 0.21), cellaZ + 0.72);
  // Entablature, pediment, roof.
  const y = podium + height, len = face - back + r * 2;
  const mid = back + len / 2 - 0.2;
  box(parts, width + 0.2, 1.3, len, marble, 0, y + 0.65, mid);
  box(paint, width + 0.1, 1.2, len - 0.1, 0xa8412b, 0, y + 1.9, mid);
  for (let i = 0; i < 26; i++) box(parts, 0.42, 0.42, len + 0.9, marble, -half + 0.4 + i * ((width - 0.8) / 25), y + 2.7, mid);
  box(parts, width + 2, 0.5, len + 2, marble, 0, y + 3.1, mid);
  const rise = width * 0.2, top = y + 3.35;
  put(parts, extrudeOutline([[-half, 0], [half, 0], [0, rise * 0.94]], len - 1.2), 0xdccba8, [0, top, mid]);
  for (const s of [-1, 1]) {
    const slope = Math.hypot(half + 1, rise);
    box(parts, slope, 0.7, 1.3, marble, s * (half + 1) / 2, top + rise / 2 + 0.2, mid + len / 2 + 0.2, [0, 0, -s * Math.atan2(rise, half + 1)]);
    pantiles(parts, { at: [0, top + rise + 0.2, mid], width: len + 1.4, run: half + 1.4, fall: rise * (half + 1.4) / (half + 1), seed: seed + s, turn: s * Math.PI / 2 });
  }
  put(paint, new THREE.CylinderGeometry(rise * 0.3, rise * 0.3, 0.5, 28), 0xd9a63c, [0, top + rise * 0.38, mid + len / 2 - 0.45], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) box(paint, 0.35, rise * 0.62, 0.3, 0xd9a63c, 0, top + rise * 0.38, mid + len / 2 - 0.5, [0, 0, (i / 12) * Math.PI]);
  const m = wall(parts, wallTile({ seed, rows: 5, cols: 3, joint: 2, depth: 0.16, vary: 0.05, size: 512 }), { tile: 12, foot: 5, grime: 0.08 });
  return group(m, mergedMesh(paint, { roughness: 0.8 }));
}

// The amphitheatre: Pompeii's is the oldest surviving stone amphitheatre anywhere, built
// about 70 BC -- a century and a half before the Colosseum. Built into an earthen bank
// rather than raised on vaults, which is why it survived. Two open passages at the ends of
// the long axis lead in, so a student can look straight through one at the arena.
export function amphitheatre({ radiusX = 40, radiusZ = 32, height = 14, seed = 31 } = {}) {
  const parts = [], dark = [];
  const tiers = 13, gap = 5;
  // The section, from the foot of the outside wall over the top and down the seats to the arena.
  const outer = 0xcfbd9b, seatTone = 0xd6c8ab, riserTone = 0xa0927a, painted = 0xa8432c;
  const section = [[1, 0, outer], [1, height * 0.9, outer], [1.012, height * 0.9, outer], [1.012, height * 0.97, outer], [1, height, outer], [0.965, height, outer]];
  const seat = (i) => 0.94 - (0.94 - 0.52) * (i / tiers);
  const rise = (i) => height * 0.93 - (height * 0.93 - 3.4) * (i / tiers);
  section.push([0.965, rise(0), seatTone]);
  for (let i = 0; i < tiers; i++) section.push([seat(i), rise(i), riserTone], [seat(i), rise(i + 1), seatTone]);
  section.push([0.52, rise(tiers), painted], [0.505, rise(tiers), painted], [0.505, 0, painted]);
  const point = (k, a) => [Math.cos(a) * radiusX * k, Math.sin(a) * radiusZ * k];
  parts.push({
    geometry: ovalBowl({ radiusX, radiusZ, section, gap, segments: 120, cut: 0xb09f82, aisle: (j, s) => (j > 6 && j < section.length - 4 && s % 10 === 4 ? 0xe9dfca : null) }),
    color: 0xffffff, keepColor: true,
  });

  // The blind arches all round the outside, standing forward of the wall so they cast.
  const arches = 44, archH = height * 0.72, archW = 3.6;
  const opening = [];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; opening.push([Math.cos(a) * archW / 2, archH - archW / 2 + Math.sin(a) * archW / 2]); }
  opening.push([-archW / 2, 0], [archW / 2, 0]);
  const holes = opening.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape([[-archW / 2 - 0.55, 0], [archW / 2 + 0.55, 0], [archW / 2 + 0.55, archH + 0.6], [-archW / 2 - 0.55, archH + 0.6]].map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(new THREE.Path(holes));
  const frame = new THREE.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: false, curveSegments: 10 });
  for (let i = 0; i < arches; i++) {
    const a = ((i + 0.5) / arches) * Math.PI * 2;
    if (Math.abs(Math.sin(a) * radiusZ) < gap + 3) continue;
    const [x, z] = point(1, a);
    const yaw = Math.atan2(Math.cos(a) / radiusX, Math.sin(a) / radiusZ);
    put(parts, frame, 0xded0b2, [x, 0, z], [0, yaw, 0]);
    put(dark, new THREE.ShapeGeometry(new THREE.Shape(holes), 8), 0x54432f, [x + Math.sin(yaw) * 0.12, 0, z + Math.cos(yaw) * 0.12], [0, yaw, 0]);
  }
  // The arena floor, and sand spilling out along both passages.
  put(parts, new THREE.CylinderGeometry(1, 1, 0.3, 72), 0xe0c793, [0, 0.12, 0], [0, 0, 0], { scale: [radiusX * 0.51, 1, radiusZ * 0.51] });
  box(parts, radiusX * 2.02, 0.26, gap * 1.9, 0xdac08b, 0, 0.12, 0);
  const m = wall(parts, wallTile({ seed, rows: 8, cols: 4, joint: 2, depth: 0.22, vary: 0.09 }), { tile: 9, foot: 4 });
  const shade = mergedMesh(dark, { roughness: 1 });
  shade.castShadow = false;
  return group(m, shade);
}

// A street-corner fountain: four slabs of lava clamped into a tank, and a carved block with
// the spout. No house in the poorer streets had its own water, so there was one of these at
// almost every crossroads.
export function streetFountain({ seed = 61 } = {}) {
  const parts = [], stone = 0x8d877c;
  box(parts, 8.6, 0.4, 7.4, 0x77726a, 0, 0.2, 0.2);
  for (const s of [-1, 1]) { box(parts, 0.7, 2.6, 5, stone, s * 2.95, 1.7, 0); box(parts, 6.6, 2.6, 0.7, 0x979084, 0, 1.7, s * 2.25); }
  for (const s of [-1, 1]) for (const k of [-1, 1]) box(parts, 0.9, 0.14, 0.3, 0x5a4a3a, s * 2.75, 3.03, k * 2.1, [0, s * k * 0.7, 0]);
  box(parts, 5.2, 0.3, 3.9, 0x4c4842, 0, 0.6, 0);
  // The spout block, with a face carved on it, hollow cheeks and all.
  put(parts, extrudeOutline(roundedOutline(1.05, 2.5, 0.5, 5), 1), 0xa59d90, [0, 3.1, -2.4]);
  const y = 4.4, z = -1.86;
  put(parts, new THREE.SphereGeometry(0.72, 20, 14), 0xb0a89a, [0, y, z], [0, 0, 0], { scale: [1, 1.12, 0.5] });
  for (const s of [-1, 1]) {
    put(parts, new THREE.SphereGeometry(0.13, 10, 8), 0x6a645a, [s * 0.27, y + 0.18, z + 0.32]);
    put(parts, new THREE.SphereGeometry(0.2, 10, 8), 0xb9b1a3, [s * 0.28, y + 0.38, z + 0.27], [0, 0, 0], { scale: [1.2, 0.45, 0.7] });
    for (let i = 0; i < 4; i++) put(parts, new THREE.SphereGeometry(0.26, 10, 8), 0xa0988a, [s * (0.3 + i * 0.16), y + 0.72 - i * i * 0.1, z + 0.02], [0, 0, 0], { scale: [1, 1, 0.6] });
  }
  put(parts, new THREE.ConeGeometry(0.16, 0.42, 8), 0xb9b1a3, [0, y + 0.05, z + 0.38]);
  put(parts, new THREE.TorusGeometry(0.2, 0.09, 8, 16), 0x9b9385, [0, y - 0.38, z + 0.32]);
  put(parts, new THREE.CylinderGeometry(0.12, 0.12, 0.7, 12), 0x7d5a30, [0, y - 0.38, z + 0.5], [Math.PI / 2, 0, 0]);

  const water = new THREE.PlaneGeometry(5.2, 3.8, 22, 16);
  water.rotateX(-Math.PI / 2);
  const surface = mesh(water, standard({ color: 0x6fb3c4, roughness: 0.12, metalness: 0.1 }));
  surface.position.y = 2.62;
  surface.castShadow = false;
  const jet = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, y - 0.38, z + 0.8), new THREE.Vector3(0, y - 0.42, z + 1.7), new THREE.Vector3(0, 2.6, z + 1.9)), 12, 0.1, 8), standard({ color: 0xcfeaf2, roughness: 0.15, emissive: 0x4a7f90, emissiveIntensity: 0.3 }));
  jet.castShadow = false;
  const p = water.attributes.position;
  surface.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const g = group(wall(parts, plasterTile({ seed, grain: 2 }), { tile: 5, foot: 1.5 }), surface, jet);
  const ripple = (t) => {
    for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i) - (z + 1.9)); p.setY(i, Math.sin(d * 5 - t * 7) * 0.05 / (0.6 + d)); }
    p.needsUpdate = true;
    water.computeVertexNormals();
  };
  ripple(0);
  g.userData.tick = { t: 0, update(dt) { if (reducedMotion()) return; this.t += dt; ripple(this.t); jet.scale.x = 1 + Math.sin(this.t * 23) * 0.12; } };
  return g;
}

// Paving for a square: big pale slabs, worn along the way everybody walked.
export function townSquare({ width = 60, depth = 80, color = 0xd9ccb2, seed = 71 } = {}) {
  const parts = [];
  box(parts, width, 0.3, depth, color, 0, 0.09, 0);
  const m = wall(parts, wallTile({ seed, rows: 5, cols: 4, joint: 5, depth: 0.42, vary: 0.17, uneven: 0.4, size: 1024, stain: 1 }), { tile: 20, grime: 0.05, foot: 0.01 });
  m.castShadow = false;
  return group(m);
}

// The plaster casts. In 1863 Giuseppe Fiorelli realised the voids in the ash were
// body-shaped, and poured plaster into them. These are the most affecting objects in
// archaeology and the reason most people know Pompeii at all.
//
// Built curled, which is what the real ones are: not dramatic poses, but people who lay
// down and covered their heads. The colour is plaster white, deliberately not flesh --
// these are casts of an absence, and making them look like bodies would be worse.
export function plasterCast({ pose = 'curled', seed = 37 } = {}) {
  const parts = [];
  const cast = 0xded5c4;
  const shade = 0xc2b8a4;

  if (pose === 'curled') {
    // Torso, curled on its side.
    const torso = taperedTube(
      [[-1.6, 0.9, 0], [-0.5, 1.15, 0.1], [0.7, 1.0, 0.05], [1.5, 0.7, 0]],
      [0.42, 0.66, 0.6, 0.38],
      { tubularSegments: 18, radialSegments: 12 },
    );
    parts.push({ geometry: torso, color: cast });
    // Head, tucked down.
    parts.push({ geometry: new THREE.SphereGeometry(0.46, 14, 12), color: cast, position: [1.85, 0.62, 0.05] });
    // Arms drawn up over the face -- the pose that makes these unbearable to look at.
    for (const side of [-1, 1]) {
      const arm = taperedTube(
        [[0.7, 1.1, side * 0.35], [1.3, 1.0, side * 0.45], [1.75, 0.85, side * 0.28]],
        [0.2, 0.17, 0.14], { tubularSegments: 10, radialSegments: 8 },
      );
      parts.push({ geometry: arm, color: shade });
    }
    // Legs drawn up.
    for (const side of [-1, 1]) {
      const leg = taperedTube(
        [[-1.4, 0.85, side * 0.28], [-0.7, 0.55, side * 0.42], [0.1, 0.42, side * 0.5]],
        [0.3, 0.26, 0.2], { tubularSegments: 12, radialSegments: 8 },
      );
      parts.push({ geometry: leg, color: shade });
    }
  } else {
    // Seated, hunched.
    parts.push({ geometry: new THREE.SphereGeometry(0.46, 14, 12), color: cast, position: [0, 2.5, 0.2] });
    const torso = taperedTube(
      [[0, 0.7, 0], [0, 1.5, 0.1], [0, 2.2, 0.15]],
      [0.55, 0.6, 0.42], { tubularSegments: 12, radialSegments: 12 },
    );
    parts.push({ geometry: torso, color: cast });
    for (const side of [-1, 1]) {
      const leg = taperedTube(
        [[side * 0.3, 0.7, 0], [side * 0.36, 0.4, 0.7], [side * 0.34, 0.28, 1.3]],
        [0.28, 0.24, 0.18], { tubularSegments: 10, radialSegments: 8 },
      );
      parts.push({ geometry: leg, color: shade });
    }
  }

  // The ash bed they lie in.
  parts.push({
    geometry: roughenSphere(new THREE.SphereGeometry(2.4, 14, 10), { amount: 0.16, flatten: 0.12 }),
    color: ASH,
    position: [0, 0.1, 0],
  });

  return group(mergedMesh(parts, { roughness: 0.96, ...relief('soil', { seed, repeat: 4 }) }));
}

// A painted wall panel in the Pompeian Fourth Style: deep red fields divided by slim
// architectural borders with a small framed scene in the middle. This is the decoration
// scheme the town is named for in art history.
export function frescoWall({ width = 14, height = 10, seed = 41 } = {}) {
  const texture = canvasTexture(1024, 768, (ctx, w, h) => {
    const rng = seededRandom(seed);
    const field = ['#a8402a', '#c8902f', '#26201d'][seed % 3], side = seed % 3 === 1 ? '#a8402a' : field, gold = '#e8bd66', cream = '#f3e6c6';
    ctx.fillStyle = cream; ctx.fillRect(0, 0, w, h);
    // The frieze: small birds and garlands on pale plaster.
    const garland = (x0, x1, y, drop) => {
      ctx.strokeStyle = '#4f7a35'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + drop, x1, y); ctx.stroke();
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, x = x0 + (x1 - x0) * t, yy = y + drop * 2 * t * (1 - t);
        ctx.fillStyle = ['#c9402e', '#e8bd66', '#5d8c3f'][i % 3]; ctx.beginPath(); ctx.arc(x, yy, 8, 0, 7); ctx.fill();
      }
    };
    for (let i = 0; i < 4; i++) garland(30 + i * (w - 60) / 4, 30 + (i + 1) * (w - 60) / 4, 26, 74);
    ctx.fillStyle = '#7f2c1f'; ctx.fillRect(0, h * 0.13, w, 12);
    // Three fields, two slender painted columns between them.
    const top = h * 0.16, foot = h * 0.78, a = w * 0.31, b = w * 0.69;
    ctx.fillStyle = side; ctx.fillRect(0, top, a, foot - top); ctx.fillRect(b, top, w - b, foot - top);
    ctx.fillStyle = field; ctx.fillRect(a, top, b - a, foot - top);
    ctx.fillStyle = '#1f1a18'; ctx.fillRect(0, foot, w, h - foot);
    ctx.strokeStyle = gold; ctx.lineWidth = 4;
    ctx.strokeRect(26, top + 22, a - 62, foot - top - 44); ctx.strokeRect(b + 36, top + 22, w - b - 62, foot - top - 44);
    for (const x of [a, b]) {
      ctx.fillStyle = cream; ctx.fillRect(x - 11, top, 22, foot - top);
      ctx.fillStyle = '#c9b78f'; ctx.fillRect(x + 3, top, 5, foot - top);
      ctx.fillStyle = gold; ctx.fillRect(x - 20, top, 40, 14); ctx.fillRect(x - 20, foot - 16, 40, 16);
      for (let y = top + 60; y < foot - 40; y += 64) { ctx.fillStyle = '#6f9a48'; ctx.beginPath(); ctx.ellipse(x - 6, y, 16, 6, 0.7, 0, 7); ctx.ellipse(x + 6, y + 26, 16, 6, -0.7, 0, 7); ctx.fill(); }
    }
    // The picture: a harbour with hills behind it, which is a subject they really painted and
    // copies no particular one.
    const px = w * 0.375, py = h * 0.27, pw = w * 0.25, ph = h * 0.34;
    const sky = ctx.createLinearGradient(0, py, 0, py + ph); sky.addColorStop(0, '#7fb6c4'); sky.addColorStop(0.6, '#dfe3c4'); sky.addColorStop(0.61, '#4f94a4'); sky.addColorStop(1, '#2f6f80');
    ctx.fillStyle = sky; ctx.fillRect(px, py, pw, ph);
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    ctx.fillStyle = '#8aa38c'; ctx.beginPath(); ctx.moveTo(px, py + ph * 0.61); ctx.quadraticCurveTo(px + pw * 0.3, py + ph * 0.2, px + pw * 0.62, py + ph * 0.61); ctx.fill();
    ctx.fillStyle = '#f0e2c0'; for (let i = 0; i < 5; i++) ctx.fillRect(px + pw * (0.6 + i * 0.075), py + ph * 0.4, 6, ph * 0.21); ctx.fillStyle = '#b85a38'; ctx.fillRect(px + pw * 0.57, py + ph * 0.35, pw * 0.38, 12);
    ctx.fillStyle = '#5a321c'; ctx.beginPath(); ctx.moveTo(px + pw * 0.12, py + ph * 0.72); ctx.quadraticCurveTo(px + pw * 0.32, py + ph * 0.9, px + pw * 0.54, py + ph * 0.7); ctx.lineTo(px + pw * 0.46, py + ph * 0.82); ctx.lineTo(px + pw * 0.2, py + ph * 0.83); ctx.fill();
    ctx.fillStyle = '#f0e2c0'; ctx.beginPath(); ctx.moveTo(px + pw * 0.33, py + ph * 0.32); ctx.lineTo(px + pw * 0.33, py + ph * 0.75); ctx.lineTo(px + pw * 0.16, py + ph * 0.72); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#2b211c'; ctx.lineWidth = 12; ctx.strokeRect(px, py, pw, ph); ctx.strokeStyle = gold; ctx.lineWidth = 4; ctx.strokeRect(px - 9, py - 9, pw + 18, ph + 18);
    // A bird on a branch in each side field.
    for (const [bx, dir] of [[w * 0.15, 1], [w * 0.85, -1]]) {
      ctx.save(); ctx.translate(bx, h * 0.45); ctx.scale(dir, 1);
      ctx.strokeStyle = '#7d9a4a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-60, 40); ctx.quadraticCurveTo(0, 20, 64, 38); ctx.stroke();
      for (let i = 0; i < 5; i++) { ctx.fillStyle = '#8fae58'; ctx.beginPath(); ctx.ellipse(-46 + i * 24, 38 - (i % 2) * 18, 12, 5, i, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#d8dfe0'; ctx.beginPath(); ctx.ellipse(0, 4, 30, 18, -0.3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(24, -14, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#5b8fa8'; ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(-52, 20); ctx.lineTo(-10, 14); ctx.fill();
      ctx.fillStyle = '#e0a03a'; ctx.beginPath(); ctx.moveTo(33, -16); ctx.lineTo(46, -12); ctx.lineTo(33, -9); ctx.fill();
      ctx.fillStyle = '#1f1a18'; ctx.beginPath(); ctx.arc(27, -16, 2.6, 0, 7); ctx.fill();
      ctx.restore();
    }
    // Plants along the black dado.
    for (let i = 0; i < 9; i++) for (let k = -3; k <= 3; k++) { ctx.strokeStyle = '#6f8f45'; ctx.lineWidth = 4; ctx.beginPath(); const gx = w * (i + 0.5) / 9; ctx.moveTo(gx, h); ctx.quadraticCurveTo(gx + k * 8, h - 46, gx + k * 20, h - 70 - (3 - Math.abs(k)) * 14); ctx.stroke(); }
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = `rgba(${rng() > 0.5 ? '40,30,24' : '245,232,205'},${0.02 + rng() * 0.05})`;
      ctx.beginPath(); ctx.arc(rng() * w, rng() * h, 2 + rng() * 14, 0, Math.PI * 2); ctx.fill();
    }
  });
  const parts = [];
  box(parts, width + 1, height + 1, 1.2, 0xd9c7a6, 0, (height + 1) / 2, -0.7);
  box(parts, width + 1.3, 0.5, 1.6, 0xe9dfca, 0, height + 1.2, -0.7);
  const face = signPanel(width, height, texture);
  face.position.set(0, (height + 1) / 2, -0.05);
  return group(wall(parts, plasterTile({ seed: seed + 2 }), { tile: 8 }), face);
}

// The floor just inside a front door: a guard dog in black and white tesserae, with the
// warning CAVE CANEM, "beware of the dog". Lies flat; +Z is the side it is read from.
export function dogMosaic({ width = 9, depth = 9, seed = 83 } = {}) {
  const size = 1024;
  const texture = canvasTexture(size, size, (ctx, w) => {
    const rng = seededRandom(seed);
    // Drawn small as plain shapes, then laid again in little stones.
    const small = document.createElement('canvas'); const n = 112; small.width = small.height = n;
    const s = small.getContext('2d');
    s.fillStyle = '#efe7d4'; s.fillRect(0, 0, n, n);
    s.strokeStyle = '#2a2724'; s.lineWidth = 4; s.strokeRect(5, 5, n - 10, n - 10); s.lineWidth = 1.5; s.strokeRect(10, 10, n - 20, n - 20);
    s.fillStyle = '#2a2724'; s.strokeStyle = '#2a2724'; s.lineCap = 'round'; s.lineJoin = 'round';
    s.beginPath(); s.moveTo(30, 54); s.quadraticCurveTo(50, 44, 68, 50); s.lineTo(76, 40); s.quadraticCurveTo(84, 32, 90, 38); s.lineTo(98, 43); s.lineTo(95, 48); s.lineTo(86, 49); s.quadraticCurveTo(80, 60, 74, 66); s.quadraticCurveTo(54, 70, 36, 67); s.quadraticCurveTo(26, 64, 30, 54); s.fill();
    s.beginPath(); s.moveTo(76, 40); s.lineTo(76, 28); s.lineTo(84, 36); s.fill();
    s.lineWidth = 6;
    for (const [x0, y0, x1, y1, x2, y2] of [[70, 62, 80, 70, 90, 66], [66, 64, 70, 76, 80, 80], [36, 62, 28, 72, 34, 82], [42, 64, 44, 76, 36, 84]]) { s.beginPath(); s.moveTo(x0, y0); s.lineTo(x1, y1); s.lineTo(x2, y2); s.stroke(); }
    s.lineWidth = 3.5; s.beginPath(); s.moveTo(30, 56); s.quadraticCurveTo(16, 50, 20, 34); s.stroke();
    s.strokeStyle = '#b5402a'; s.lineWidth = 3; s.beginPath(); s.moveTo(72, 46); s.lineTo(80, 55); s.stroke();
    s.fillStyle = '#efe7d4'; s.fillRect(85, 38, 2, 2);
    const src = s.getImageData ? s.getImageData(0, 0, n, n)?.data : null;
    ctx.fillStyle = '#b9ab90'; ctx.fillRect(0, 0, w, w);
    const cell = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4, k = 0.86 + rng() * 0.2;
      const c = src?.length ? [src[i], src[i + 1], src[i + 2]] : [239, 231, 212];
      ctx.fillStyle = `rgb(${c.map((v) => Math.min(255, Math.round(v * k))).join(',')})`;
      ctx.fillRect(x * cell + 0.8 + rng(), y * cell + 0.8 + rng(), cell - 2.2, cell - 2.2);
    }
    ctx.fillStyle = '#efe7d4'; ctx.fillRect(w * 0.2, w * 0.76, w * 0.6, w * 0.1);
    ctx.fillStyle = '#2a2724'; ctx.font = `900 ${w * 0.085}px "Trebuchet MS", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('CAVE CANEM', w / 2, w * 0.812, w * 0.6);
  });
  const g = group();
  const slab = new THREE.PlaneGeometry(width, depth);
  slab.rotateX(-Math.PI / 2);
  const face = mesh(slab, standard({ map: texture, bumpMap: texture, bumpScale: 0.6, roughness: 0.6 }));
  face.position.y = 0.36;
  face.castShadow = false;
  const parts = [];
  box(parts, width + 1.4, 0.34, depth + 1.4, 0xcabfa9, 0, 0.17, 0);
  g.add(face, wall(parts, plasterTile({ seed }), { tile: 6, foot: 0.01 }));
  return g;
}

// Ash falling. The fall on the first day was pumice -- light, dry, and it piled up like
// grey snow, which is what buried the ground floors. `scenery` lets a click pass straight through it.
export function ashFall({ radius = 26, height = 40, count = 220, seed = 43, scenery = false } = {}) {
  const rng = seededRandom(seed);
  const shape = new THREE.OctahedronGeometry(1, 0).toNonIndexed().attributes.position;
  const nv = shape.count, position = new Float32Array(count * nv * 3), color = new Float32Array(count * nv * 3), normal = new Float32Array(count * nv * 3);
  const flakes = [];
  const tones = [0xf0ebe2, 0xc9c1b4, 0xa59c8f].map((c) => new THREE.Color(c));
  const up = shape.array;
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * radius, size = randomIn(rng, 0.07, 0.17);
    flakes.push({ x: Math.cos(a) * r, y: rng() * height, z: Math.sin(a) * r, fall: randomIn(rng, 2.6, 4.8), sway: rng() * 7 });
    const t = tones[i % 3];
    for (let k = 0; k < nv; k++) {
      const o = (i * nv + k) * 3;
      normal[o] = up[k * 3]; normal[o + 1] = up[k * 3 + 1]; normal[o + 2] = up[k * 3 + 2];
      color[o] = t.r; color[o + 1] = t.g; color[o + 2] = t.b;
    }
    flakes[i].size = size;
  }
  const g = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', attribute);
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, height / 2, 0), Math.hypot(radius + 2, height / 2));
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-radius, 0, -radius), new THREE.Vector3(radius, height, radius));
  const place = (t) => {
    for (let i = 0; i < count; i++) {
      const f = flakes[i];
      const y = height - ((height - f.y + t * f.fall) % height), x = f.x + Math.sin(t * 0.8 + f.sway) * 0.7, z = f.z + Math.cos(t * 0.6 + f.sway) * 0.5;
      for (let k = 0; k < nv; k++) { const o = (i * nv + k) * 3; position[o] = x + up[k * 3] * f.size; position[o + 1] = y + up[k * 3 + 1] * f.size; position[o + 2] = z + up[k * 3 + 2] * f.size; }
    }
    attribute.needsUpdate = true;
  };
  place(0);
  const m = mesh(g, standard({ vertexColors: true, roughness: 1, emissive: 0x8a8478, emissiveIntensity: 0.25 }));
  m.castShadow = false;
  m.receiveShadow = false;
  if (scenery) m.raycast = () => {};
  const out = group(m);
  out.userData.tick = { t: 0, update(dt) { if (reducedMotion()) return; this.t += dt; place(this.t); } };
  return out;
}

// A small Plinian column to stand over a model volcano and be programmed: a trunk of ash
// going up and an umbrella of it on top, on the ground at its origin.
export function ashColumn({ height = 9, seed = 91 } = {}) {
  const rng = seededRandom(seed);
  const puffs = [], k = height / 9;
  const lump = (x, y, z, r, tone, phase, flat = 1) => puffs.push({
    geometry: roughenSphere(new THREE.SphereGeometry(r * k, 16, 12), { amount: 0.2, flatten: flat, phase }), color: tone, position: [x * k, y * k, z * k],
  });
  for (let i = 0; i < 11; i++) {
    const t = i / 10, r = 0.42 + t * 0.55;
    lump(Math.sin(i * 2.3) * 0.2, r * 0.8 + t * 5.6, Math.cos(i * 1.9) * 0.2, r, i < 3 ? 0x6a594c : i < 7 ? 0x8d8073 : 0xaaa194, i * 1.7);
  }
  for (let i = 0; i < 30; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * 3.6;
    lump(Math.cos(a) * d, 7.3 + randomIn(rng, -0.3, 0.7), Math.sin(a) * d, randomIn(rng, 0.7, 1.25), [0xc9c1b4, 0xaaa194, 0xdad3c7][i % 3], i * 2.1, 0.62);
  }
  return group(mergedMesh(puffs, { roughness: 1 }));
}

// Rows of vines on stakes. The slopes round Pompeii were covered in them, and there was a big
// vineyard inside the walls beside the amphitheatre: the ash had made the soil.
export function vineyard({ width = 24, depth = 20, rows = 5, seed = 95 } = {}) {
  const rng = seededRandom(seed);
  const parts = [], position = [], color = [], index = [];
  const greens = [0x5f8a34, 0x77a03e, 0x4c7530, 0x8fae4a].map((c) => new THREE.Color(c));
  const leaf = (x, y, z, size) => { // five-pointed and folded a little down its middle
    const yaw = rng() * 7, tip = randomIn(rng, -0.5, 0.9), t = greens[Math.floor(rng() * 4)], k = 0.8 + rng() * 0.3;
    const cx = Math.cos(yaw), sx = Math.sin(yaw), ct = Math.cos(tip), st = Math.sin(tip), n = position.length / 3;
    for (const [u, v, w, shade] of [[0, 0, 0, 0.8], [0.62, 0.35, 0.16, 1], [0.3, 0.9, 0.1, 1.05], [0, 1.15, 0, 1.1], [-0.3, 0.9, 0.1, 1.05], [-0.62, 0.35, 0.16, 1]]) {
      const a = u * size, b = v * size * ct - w * size * st, c = v * size * st + w * size * ct;
      position.push(x + a * cx + c * sx, y + b - size * 0.4, z - a * sx + c * cx);
      color.push(t.r * k * shade, t.g * k * shade, t.b * k * shade);
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3, n, n + 3, n + 4, n, n + 4, n + 5);
  };
  const plants = Math.round(width / 3);
  for (let r = 0; r < rows; r++) {
    const z = -depth / 2 + (r + 0.5) * (depth / rows);
    box(parts, width, 0.5, 2, 0x7a5f42, 0, 0.1, z);
    put(parts, new THREE.CylinderGeometry(0.05, 0.05, width, 6), 0x8a6a44, [0, 4.5, z], [0, 0, Math.PI / 2]);
    for (let i = 0; i < plants; i++) {
      const x = -width / 2 + (i + 0.5) * (width / plants);
      put(parts, new THREE.CylinderGeometry(0.09, 0.11, 5, 7), 0x9a7850, [x - 0.3, 2.5, z]);
      put(parts, taperedTube([[x, 0.2, z], [x + 0.15, 1.4, z + 0.1], [x - 0.1, 2.8, z - 0.05], [x + 0.1, 4.4, z]], [0.17, 0.13, 0.1, 0.06], { tubularSegments: 8, radialSegments: 6 }), 0x5e4630);
      for (let k = 0; k < 30; k++) leaf(x + randomIn(rng, -1.6, 1.6), 2.6 + rng() * 2.6, z + randomIn(rng, -0.55, 0.55), randomIn(rng, 0.42, 0.72));
      for (let k = 0; k < 2; k++) {
        const gx = x + randomIn(rng, -1, 1), gz = z + (k ? 0.5 : -0.5), gy = randomIn(rng, 2.2, 3);
        for (let q = 0; q < 5; q++) put(parts, new THREE.SphereGeometry(0.16, 6, 4), [0x4d2a5c, 0x61356e, 0x3f234f][q % 3], [gx + Math.cos(q * 2.4) * 0.13 * (1 - q / 9), gy - q * 0.1, gz + Math.sin(q * 2.4) * 0.13 * (1 - q / 9)]);
      }
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  leaves.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  leaves.setIndex(index);
  leaves.computeVertexNormals();
  return group(mergedMesh(parts, { roughness: 0.9 }), mesh(leaves, standard({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })));
}

// A garden wall: rubble below, whitewash above, a row of tiles along the top.
export function gardenWall({ length = 20, height = 5, seed = 97 } = {}) {
  const parts = [];
  box(parts, length, height, 1.1, 0xe9d9ba, 0, height / 2, 0);
  box(parts, length + 0.06, 1.7, 1.2, 0xa8442e, 0, 0.85, 0);
  for (const s of [0, Math.PI]) pantiles(parts, { at: [0, height + 0.42, 0], width: length + 0.5, run: 1.1, fall: 0.42, turn: s, seed });
  return group(wall(parts, plasterTile({ seed }), { tile: 9, foot: 3 }));
}
