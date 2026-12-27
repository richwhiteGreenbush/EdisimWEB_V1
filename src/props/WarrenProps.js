import * as THREE from 'three';
import {
  standard, mesh, group, mergedMesh, canvasTexture, roughenSphere, seededRandom, relief,
} from '../PropKit.js';
import { mergeParts } from './LoftKit.js';
import {
  Sculpt, polygonize, ellipsoidP, curveP, boxP, segsP, tube as closedTube, tintVertices, onSurface, lin, mix, sstep, organMesh,
} from '../models/ModelKit.js';
import { hollowPlan, cutBank, grassBowl, tuft } from './CutBank.js';
import { leafTexture, leafPuff } from './Foliage.js';
import { reducedMotion } from '../Settings.js';

// "A Rabbit's Den" -- a warren in a chalk-downland bank, cut open so the tunnels and the
// nesting chamber are visible, with the meadow above it.
//
// EVERYTHING IS AT ABOUT 4x LIFE SIZE. A rabbit is 16 inches long, which at true scale is
// a knee-high object a student cannot walk round or read any detail on, and the burrow it
// lives in is a four-inch hole. At 4x the rabbit is about 5ft nose to tail -- a proper
// walk-around model at roughly the size of a large dog -- and the cutaway is a room. This
// is the same bargain A Bug's Life makes, and much gentler: at the 60x that world uses,
// grass is a tower and the sky is gone.
//
// THE HERO IS THE RABBIT and most of the detail budget is in `rabbit()`. What follows the
// goose's lesson in ParkProps: a species is a LIST OF FIELD MARKS, not a silhouette, and
// three spheres in the right arrangement is a blob. For a rabbit the marks are, in order
// of how much each one buys: the long ears with their pale inner surface; the huge
// hind foot lying flat along the ground rather than standing on a toe; the powerful haunch
// that sits ABOVE the line of the back; the eye set high and far to the SIDE of the head;
// and the split lip under a blunt nose.
//
// House rules from PropKit.js apply: feet at scale 1, origin at base centre, fresh
// materials per call, seededRandom rather than Math.random.

const FUR_BACK = 0x8b7355;      // agouti brown-grey
const FUR_DARK = 0x5f4e3a;
const NOSE_PINK = 0xb98c85;
const CHALK = 0xcfc7b0;

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function ball(radius, detail = 12) {
  return new THREE.SphereGeometry(radius, Math.max(6, detail), Math.max(3, detail >> 1));
}

// ---------------------------------------------------------------------------
// 1. The rabbit
// ---------------------------------------------------------------------------

// `pose` decides what the body is doing, and it changes real geometry rather than just tilting the group:
//   'sit'   -- upright on the haunches, ears up. The alert pose, and the one that shows every field mark.
//   'feed'  -- head down, body level, ears back.
//   'kit'   -- a young one: smaller, rounder, with ears that are too short for its head,
//              which is exactly how you tell a young rabbit from a small adult.
//
// The animal is ONE sculpted surface, so no limb can come away from the body, and the coat's colours are
// a tint over it. Only the ears, eyes, nose and whiskers are separate: the ears because they move.
const RABBIT_POSES = {
  sit: {
    spine: [[0, 0.98, -1.3], [0, 1.28, -0.78], [0, 1.66, -0.12], [0, 1.94, 0.4]], girth: [0.6, 0.9, 0.8, 0.52],
    head: [0, 2.78, 0.82], pitch: 0.16, neck: [[0, 1.8, 0.3], [0, 2.3, 0.56], [0, 2.7, 0.7]],
    elbow: [[0.36, 1.72, 0.42], [0.34, 1.0, 0.6], [0.3, 0.2, 0.74]], ear: { length: 1.95, back: 0.16, out: 0.2 },
  },
  feed: {
    spine: [[0, 0.94, -1.3], [0, 1.24, -0.7], [0, 1.2, 0.1], [0, 1.02, 0.7]], girth: [0.6, 0.92, 0.8, 0.54],
    head: [0, 0.98, 1.42], pitch: 0.62, neck: [[0, 1.12, 0.5], [0, 1.08, 0.95], [0, 1.0, 1.3]],
    elbow: [[0.4, 1.0, 0.62], [0.4, 0.56, 0.72], [0.36, 0.17, 0.98]], ear: { length: 1.8, back: 1.15, out: 0.26 },
  },
};

function furTexture(seed) {
  const rng = seededRandom(seed);
  const texture = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e4e4e4'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { // short hairs, all lying roughly one way
      const v = Math.round(178 + rng() * 77), x = rng() * w, y = rng() * h, a = 1.2 + rng() * 0.7, l = 5 + rng() * 9;
      ctx.strokeStyle = `rgba(${v},${v},${v},0.6)`; ctx.lineWidth = 0.8 + rng();
      for (const ox of [0, x > w - 12 ? -w : w]) for (const oy of [0, y > h - 16 ? -h : h]) {
        ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); ctx.stroke();
      }
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// One ear standing up from the origin, its hollow facing +Z: a closed blade whose edges curl forward.
function earGeometry(length, width) {
  const geometry = closedTube([[0, -0.16, 0], [0, length * 0.3, -0.02], [0, length * 0.7, 0], [0, length, 0.05]], [width * 0.5, width * 0.95, width, width * 0.12], {
    sides: 16, steps: 18, round: 2, section: () => [0.2, 1], frame: () => [0, 0, 1],
  });
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + (p.getX(i) ** 2 / width) * 0.75);
  geometry.computeVertexNormals();
  const n = geometry.attributes.normal, back = lin(FUR_BACK), pink = lin(0xd9a99c), dark = lin(FUR_DARK);
  return tintVertices(geometry, (x, y, z, out, i) => {
    const inner = sstep(n.getZ(i), 0.1, 0.6) * (1 - sstep(Math.abs(x), width * 0.62, width * 0.86)) * sstep(y, 0, length * 0.14);
    const tip = sstep(y, length * 0.84, length) * 0.7 + sstep(Math.abs(x), width * 0.8, width) * 0.35;
    for (let c = 0; c < 3; c++) out[c] = mix(mix(back[c], dark[c], Math.min(1, tip)), pink[c], inner);
  });
}

export function rabbit({ length = 5.2, pose = 'sit', seed = 7 } = {}) {
  const g = group();
  const kit = pose === 'kit';
  const P = RABBIT_POSES[pose === 'feed' ? 'feed' : 'sit'];
  // Everything below is authored for an adult 5.2ft long; a kit is that at 0.58, with a baby's proportions.
  const S = (length / 5.2) * (kit ? 0.58 : 1);
  const big = kit ? 1.2 : 1; // a young animal's head is too large for it
  const hx = Math.cos(P.pitch), hs = Math.sin(P.pitch);
  const H = (x, y, z) => [x * big, P.head[1] + (y * hx - z * hs) * big, P.head[2] + (y * hs + z * hx) * big];
  const R = [P.pitch, 0, 0];
  const E = (at, radii, rot) => ellipsoidP(at, radii.map((r) => r * big), rot);
  const back = FUR_BACK, sides = [-1, 1];

  const s = new Sculpt(0.062);
  s.add(curveP(P.spine, P.girth), back);
  s.add(curveP(P.neck, [0.56, 0.48, 0.42]), back, { k: 0.4 });
  for (const sx of sides) {
    // The haunch: a drumstick that stands proud of the flank and rises to the line of the back.
    s.add(ellipsoidP([sx * 0.5, 1.02, -0.72], [0.4, 0.82, 0.84], [0.35, 0, 0]), back, { k: 0.3 });
    s.add(curveP([[sx * 0.62, 0.62, -0.2], [sx * 0.62, 0.3, -0.72], [sx * 0.62, 0.17, -0.62]], [0.26, 0.2, 0.17]), back, { k: 0.2 });
    // THE HIND FOOT, long and flat on the ground: the most rabbit-specific piece of the animal.
    s.add(segsP([[sx * 0.62, 0.16, -0.7], [sx * 0.64, 0.15, 0.1], [sx * 0.62, 0.14, 0.62]], [0.16, 0.16, 0.15]), back, { k: 0.16 });
    s.add(ellipsoidP([sx * 0.61, 0.14, 0.7], [0.19, 0.13, 0.26]), back, { k: 0.1 });
    s.add(curveP(P.elbow.map(([x, y, z]) => [sx * x, y, z]), [0.3, 0.2, 0.15]), back, { k: 0.26 });
    const [px, , pz] = P.elbow[2];
    s.add(ellipsoidP([sx * px, 0.13, pz + 0.1], [0.16, 0.13, 0.24]), back, { k: 0.1 });
  }
  // Head: a long skull, full cheeks, and a blunt muzzle. A tapering snout is a rodent, not a rabbit.
  s.add(E(H(0, 0, 0), [0.4, 0.42, 0.54], R), back, { k: 0.2 });
  s.add(E(H(0, -0.13, 0.4), [0.27, 0.26, 0.3], R), back, { k: 0.2 });
  for (const sx of sides) {
    s.add(E(H(sx * 0.2, -0.16, 0.16), [0.24, 0.27, 0.32], R), back, { k: 0.18 });
    s.add(E(H(sx * 0.1, -0.2, 0.58), [0.13, 0.12, 0.13], R), back, { k: 0.08 });
    s.sub(E(H(sx * 0.4, 0.09, 0.2), [0.09, 0.13, 0.15], R), null, { k: 0.1 }); // the socket the eye sits in
  }
  s.sub(segsP([H(0, -0.19, 0.74), H(0, -0.3, 0.68)], [0.02, 0.02]), null, { k: 0.05 }); // the split lip
  // The scut, held up against the rump.
  s.add(ellipsoidP([0, 1.02, -1.86], [0.3, 0.34, 0.26], [-0.4, 0, 0]), back, { k: 0.12 });

  const brown = lin(FUR_BACK), warm = lin(0x9c7d56), pale = lin(0xe2d5bd), grey = lin(0x6f5c45), white = lin(0xf6f1e6);
  const skin = polygonize(s, { uvScale: 0.9 });
  const nrm = skin.attributes.normal;
  const eyeAt = sides.map((sx) => H(sx * 0.36, 0.1, 0.2)), muzzle = H(0, -0.2, 0.6);
  tintVertices(skin, (x, y, z, out, i) => {
    const down = sstep(-nrm.getY(i), 0.15, 0.75), top = sstep(nrm.getY(i), 0.1, 0.9);
    const speck = 0.93 + 0.1 * Math.sin(x * 23 + z * 17) * Math.sin(y * 19 - z * 13);
    const chest = sstep(z, P.head[2] - 0.75, P.head[2] - 0.35) * (1 - sstep(Math.abs(x), 0.24, 0.46)) * (1 - sstep(y, P.head[1] - 0.72, P.head[1] - 0.42)) * 0.65;
    const ring = Math.max(...eyeAt.map((e) => 1 - sstep(Math.hypot(x - e[0], y - e[1], z - e[2]), 0.18 * big, 0.3 * big)));
    const lips = 1 - sstep(Math.hypot(x - muzzle[0], y - muzzle[1], z - muzzle[2]), 0.16 * big, 0.38 * big);
    const scut = sstep(-z, 1.68, 1.82) * sstep(0.9 - nrm.getY(i), 0.1, 0.5);
    const foot = 1 - sstep(y, 0.1, 0.34);
    for (let c = 0; c < 3; c++) {
      let v = mix(warm[c], mix(brown[c], grey[c], 0.55), top) * speck;
      v = mix(v, pale[c], Math.max(down * 0.9, chest, ring * 0.85, lips * 0.7, foot * 0.45));
      out[c] = mix(v, white[c], scut);
    }
  });
  skin.scale(S, S, S);
  const fur = furTexture(seed);
  g.add(mesh(skin, standard({ vertexColors: true, map: fur, bumpMap: fur, bumpScale: 0.7, roughness: 0.96 })));

  // Eyes high and far round the SIDES of the skull: a rabbit sees nearly all the way round itself.
  const field = s.snapshot(), bits = [];
  for (const sx of sides) {
    const at = onSurface(field, H(sx * 0.5, 0.11, 0.21), -0.05 * big);
    bits.push({ geometry: new THREE.SphereGeometry(0.135 * big, 20, 14), color: 0x1c1512, position: at });
    bits.push({ geometry: new THREE.SphereGeometry(0.034 * big, 8, 6), color: 0xf4f1ea, position: [at[0] + sx * 0.105 * big, at[1] + 0.07 * big, at[2] + 0.045 * big] });
    for (let i = 0; i < 4; i++) {
      const from = H(sx * 0.17, -0.18 + i * 0.03, 0.6);
      bits.push({ geometry: closedTube([from, H(sx * (0.5 + i * 0.05), -0.22 + i * 0.1, 0.78), H(sx * (0.98 - i * 0.05), -0.34 + i * 0.2, 0.74)], [0.013, 0.009, 0.003], { sides: 4, steps: 7, round: 0 }), color: 0xf1ead9 });
    }
  }
  bits.push({ geometry: new THREE.SphereGeometry(0.085 * big, 14, 10).scale(1.15, 0.75, 0.6), color: NOSE_PINK, position: onSurface(field, H(0, -0.1, 0.78), -0.015) });
  const gloss = mergeParts(bits);
  gloss.scale(S, S, S);
  g.add(mesh(gloss, standard({ vertexColors: true, roughness: 0.28 })));

  // Each ear turns on its own root, one at a time, which is what a listening rabbit does.
  const ears = sides.map((sx) => {
    const ear = organMesh([{ geometry: earGeometry((kit ? 0.8 : P.ear.length) * S, 0.27 * big * S), keepColor: true }], { roughness: 0.92 });
    ear.position.set(...H(sx * 0.17, 0.33, -0.16).map((v) => v * S));
    ear.rotation.set(P.pitch - P.ear.back * (kit ? 0.6 : 1), sx * 0.45, -sx * P.ear.out, 'YXZ');
    g.add(ear);
    return ear;
  });
  if (!reducedMotion()) {
    const rest = ears.map((ear) => [ear.rotation.x, ear.rotation.y]);
    let t = seed * 1.7;
    g.userData.tick = {
      update(dt) {
        t += dt;
        for (let i = 0; i < 2; i++) {
          const beat = Math.max(0, Math.sin(t * 0.9 + i * 2.4 + seed)) ** 6; // a turn now and then, not a wave
          ears[i].rotation.y = rest[i][1] + beat * (i ? 0.75 : -0.75);
          ears[i].rotation.x = rest[i][0] + beat * 0.1 * Math.sin(t * 21);
        }
      },
    };
  }
  return g;
}

// ---------------------------------------------------------------------------
// 2. The warren, cut open
// ---------------------------------------------------------------------------

const RUN = 1.75; // half the height of a run, for an animal 2.9ft tall at this scale

export function warrenCutaway({ width = 40, height = 20, depth = 14, seed = 11 } = {}) {
  const W = (f) => width * f, H = (f) => height * f, FRONT = depth * 0.5;
  const nest = { x: W(-0.19), y: H(0.17), rx: 5.6, ry: 3.1, deep: 3.4 };
  const plan = hollowPlan([
    { r: RUN, p: [[W(-0.36), H(1.08)], [W(-0.33), H(0.84)], [W(-0.24), H(0.58)], [W(-0.13), H(0.47)]] },   // the way in
    { r: RUN, p: [[W(-0.13), H(0.47)], [W(0.02), H(0.41)], [W(0.16), H(0.44)], [W(0.3), H(0.52)]] },        // the main run
    { r: RUN * 0.92, p: [[W(0.3), H(0.52)], [W(0.36), H(0.62)], [W(0.375), H(0.88)]] },                      // a bolt hole, stopping short of the turf
    { r: RUN * 0.92, p: [[W(-0.08), H(0.45)], [W(-0.11), H(0.33)], [W(-0.17), H(0.2)]] },                    // down to the nest
    { r: RUN * 0.8, p: [[W(0.16), H(0.44)], [W(0.24), H(0.31)], [W(0.35), H(0.24)]] },                       // a blind end
  ], [nest]);
  const { parts, rng, done } = cutBank({ width, height, depth, seed, plan });

  // The nest: a bowl of dry grass, fur over it, and the kits, newborn and nearly bare.
  const nz = FRONT - 1.2, floor = nest.y - nest.ry * 0.66;
  grassBowl(parts, rng, { x: nest.x, y: floor, z: nz, size: 1, count: 120, straw: [0xc9b176, 0xb39a5e, 0xd9c690, 0x9c8650] });
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2, r = 0.35 + rng() * 0.45;
    const puff = roughenSphere(new THREE.SphereGeometry(0.3 + rng() * 0.25, 9, 7), { amount: 0.3, flatten: 0.5, phase: i });
    parts.push({ geometry: puff, color: i % 2 ? 0xe9e0cf : 0xd6c8ae, position: [nest.x + Math.cos(a) * r * 3, floor + 0.32, nz + Math.sin(a) * r * 1.1] });
  }
  for (let i = 0; i < 4; i++) {
    const kx = nest.x - 1.75 + i * 1.12, ky = floor + 0.78 + (i % 2) * 0.16, kz = nz + 0.45 - (i % 2) * 0.55, s = i % 2 ? -1 : 1;
    const c = i % 2 ? 0xc09a86 : 0xcfa793;
    parts.push({ geometry: closedTube([[kx - s * 0.62, ky - 0.05, kz], [kx, ky + 0.1, kz], [kx + s * 0.5, ky, kz + 0.1], [kx + s * 0.95, ky - 0.05, kz + 0.2]], [0.3, 0.46, 0.4, 0.2], { sides: 16, steps: 14, round: 4 }), color: c });
    for (const e of [0, 0.16]) parts.push({ geometry: closedTube([[kx + s * 0.52, ky + 0.3, kz + 0.1 + e], [kx + s * 0.24, ky + 0.44, kz + 0.14 + e], [kx, ky + 0.42, kz + 0.18 + e]], [0.07, 0.11, 0.04], { sides: 8, steps: 6, round: 2 }), color: 0xb98a78 });
    parts.push({ geometry: new THREE.SphereGeometry(0.07, 8, 6), color: 0x8a5a4e, position: [kx + s * 1.12, ky - 0.03, kz + 0.23] });
  }
  return done();
}

// A way in from open ground. It cannot go below the turf, so it is what a used one looks like anyway:
// a low mound of dug earth with the mouth in its front, trodden smooth, and the spoil thrown out ahead.
export function burrowEntrance({ radius = 3.4, seed = 21 } = {}) {
  const rng = seededRandom(seed), R = radius;
  const s = new Sculpt(R * 0.055);
  s.add(ellipsoidP([0, -R * 0.12, -R * 0.35], [R * 1.25, R * 0.95, R * 1.2]), 0);
  s.add(ellipsoidP([-R * 0.7, -R * 0.1, -R * 0.1], [R * 0.7, R * 0.6, R * 0.8]), 0, { k: R * 0.3 });
  s.add(ellipsoidP([R * 0.1, -R * 0.16, R * 1.3], [R * 1.1, R * 0.3, R * 1.05]), 0, { k: R * 0.35 }); // the spoil
  s.sub(curveP([[0, R * 0.46, R * 1.5], [0, R * 0.41, R * 0.6], [R * 0.06, R * 0.36, -R * 0.1], [R * 0.16, R * 0.33, -R * 0.62]], [R * 0.36, R * 0.38, R * 0.32, R * 0.26]), null, { k: R * 0.1 });
  s.sub(boxP([0, -R * 1.62, 0], [R * 3, R * 1.5, R * 4])); // nothing kept far under the turf
  const earth = polygonize(s, { uvScale: 0.5 });
  const n = earth.attributes.normal, soil = lin(0x9a7449), dark = lin(0x2a1c11), grass = lin(0x6f9434), pale = lin(0xb9986a);
  tintVertices(earth, (x, y, z, out, i) => {
    const deep = (1 - sstep(z, -R * 0.1, R * 0.8)) * (1 - sstep(Math.hypot(x - R * 0.06, y - R * 0.36), R * 0.36, R * 0.43));
    const turf = sstep(n.getY(i), 0.35, 0.75) * sstep(-z, -R * 0.35, R * 0.2) * (1 - deep);
    const speck = 0.88 + 0.16 * Math.sin(x * 7.3 + z * 5.1) * Math.sin(z * 8.7 - y * 6);
    for (let c = 0; c < 3; c++) out[c] = mix(mix(mix(soil[c], pale[c], sstep(z, R * 0.7, R * 1.9) * 0.7), grass[c], turf), dark[c], deep) * speck;
  });
  const g = group(mesh(earth, standard({ vertexColors: true, roughness: 0.98, ...relief('soil', { seed, repeat: 2, strength: 0.8 }) })));
  const parts = [];
  for (let i = 0; i < 34; i++) { // clods and flints in the spoil
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()), r = R * (0.03 + rng() * 0.05);
    parts.push({ geometry: roughenSphere(new THREE.IcosahedronGeometry(r, 2), { amount: 0.35, flatten: 0.7, phase: i }), color: [0x8b7355, 0x6b563c, 0xcfc7b0][i % 3], position: [Math.cos(a) * d * R * 1.05, R * 0.14 * (1 - d) + r * 0.3, R * 1.35 + Math.sin(a) * d * R * 0.95] });
  }
  for (let i = 0; i < 26; i++) { const a = Math.PI * (0.05 + 0.9 * (i / 25)); tuft(parts, rng, [Math.cos(a) * R * 1.12, 0.05, -R * 0.35 - Math.sin(a) * R * 1.05], R * 0.3, 4, [0x86a844, 0x6c8f34, 0x5b7d2b]); }
  g.add(mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.95 })));
  return g;
}

// ---------------------------------------------------------------------------
// 3. Meadow planting
// ---------------------------------------------------------------------------

// A clump of meadow grass with seed heads. Denser than it looks necessary -- StormProps'
// wheat proved that a thin scatter of blades reads as stubble, not as grass.
export function meadowClump({ radius = 7, count = 240, height = 2.6, seed = 31 } = {}) {
  const rng = seededRandom(seed);
  const parts = [], greens = [0x86a844, 0x6f9236, 0xa3bf5c, 0x5f8230, 0xb7b468];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * radius, h = height * (0.55 + rng() * 0.8) * (1 - 0.3 * (r / radius) ** 3);
    const x = Math.cos(a) * r, z = Math.sin(a) * r, b = rng() * Math.PI * 2, lean = 0.1 + rng() * 0.28;
    const tip = [x + Math.cos(b) * lean * h, h * 0.96, z + Math.sin(b) * lean * h];
    parts.push({ geometry: closedTube([[x, -0.15, z], [x + Math.cos(b) * lean * h * 0.3, h * 0.55, z + Math.sin(b) * lean * h * 0.3], tip], [0.05, 0.045, 0.008], { sides: 4, steps: 4, round: 0 }), color: greens[Math.floor(rng() * greens.length)] });
    if (i % 6 === 0) parts.push({ geometry: closedTube([tip, [tip[0] + Math.cos(b) * 0.1, tip[1] + h * 0.13, tip[2] + Math.sin(b) * 0.1], [tip[0] + Math.cos(b) * 0.3, tip[1] + h * 0.22, tip[2] + Math.sin(b) * 0.3]], [0.03, 0.085, 0.02], { sides: 6, steps: 5, round: 1 }), color: 0xcdb876 });
  }
  const m = mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.95 }));
  m.castShadow = false;
  return group(m);
}

// One flower head: a lens whose rim is cut into petals, facing +Y, coloured from the middle out.
function bloomGeometry(r, petals, ray, eye, cup) {
  const cols = petals * (petals > 6 ? 3 : 6), rings = [0, 0.18, 0.36, 0.7, 1, 0.7, 0];
  const P = [], C = [], I = [], a0 = lin(ray), b0 = lin(eye);
  rings.forEach((t, k) => {
    const under = k > 4;
    for (let c = 0; c < cols; c++) {
      const a = (c / cols) * Math.PI * 2, notch = Math.abs(Math.cos((a * petals) / 2)) ** 0.5;
      const q = r * t * (t > 0.4 ? 1 - (1 - notch) * 0.42 * ((t - 0.4) / 0.6) : 1);
      const dome = t < 0.34 ? 0.2 * (1 - (t / 0.34) ** 2) : 0;
      P.push(Math.cos(a) * q, r * (cup * t * t + (under ? -0.07 * (1 - t) - 0.015 : dome)), Math.sin(a) * q);
      const m = under ? 0 : 1 - sstep(t, 0.3, 0.42), shade = (under ? 0.62 : 0.86 + 0.14 * notch) * (t < 0.3 && !under ? 0.85 + t : 1);
      for (let i = 0; i < 3; i++) C.push(mix(a0[i], b0[i], m) * shade);
    }
  });
  for (let k = 0; k < rings.length - 1; k++) for (let c = 0; c < cols; c++) {
    const p = k * cols + c, q = k * cols + ((c + 1) % cols);
    I.push(p, q, q + cols, p, q + cols, p + cols);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

// Buttercups, dandelions and daisies -- what a rabbit actually eats, and the only strong colour in
// an otherwise green world.
export function meadowFlowers({ radius = 6, count = 34, seed = 41 } = {}) {
  const rng = seededRandom(seed);
  const parts = [], greens = [0x5f8a34, 0x4f7a2c, 0x77a040];
  const kinds = [bloomGeometry(1, 5, 0xf8cf1c, 0xd99a12, 0.34), bloomGeometry(1, 11, 0xffd21f, 0xf0a812, 0.1), bloomGeometry(1, 11, 0xffffff, 0xf6c21c, 0.08)];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * radius, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const h = 1.1 + rng() * 1.5, b = rng() * Math.PI * 2, lean = rng() * 0.5, r = 0.27 + rng() * 0.15;
    const top = [x + Math.cos(b) * lean, h, z + Math.sin(b) * lean];
    parts.push({ geometry: closedTube([[x, -0.1, z], [x + Math.cos(b) * lean * 0.3, h * 0.55, z + Math.sin(b) * lean * 0.3], top], [0.055, 0.045, 0.04], { sides: 5, steps: 5, round: 0 }), color: greens[i % 3] });
    // Heads tip toward the light and a little toward wherever the stem leans.
    parts.push({ geometry: kinds[i % 3], keepColor: true, position: top, scale: [r, r, r], rotation: [0.25 + rng() * 0.4, rng() * 6, (rng() - 0.5) * 0.5] });
    for (let l = 0; l < 3; l++) {
      const q = b + l * 2.1, L = 0.55 + rng() * 0.45;
      parts.push({ geometry: closedTube([[x, 0.02, z], [x + Math.cos(q) * L * 0.5, 0.24, z + Math.sin(q) * L * 0.5], [x + Math.cos(q) * L, 0.1, z + Math.sin(q) * L]], [0.05, 0.13, 0.02], { sides: 5, steps: 4, round: 0, section: () => [1, 0.25], frame: () => [0, 1, 0] }), color: greens[(i + l) % 3] });
    }
    if (i % 2) tuft(parts, rng, [x + rng() - 0.5, 0, z + rng() - 0.5], 0.9, 4, [0x86a844, 0x6f9236, 0x5f8230]);
  }
  const m = mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.8 }));
  m.castShadow = false;
  return group(m);
}

// A bramble thicket -- cover, which is the single thing a warren site is actually chosen
// for. A mound of leaves with the canes arching out of it, and a few blackberries.
export function brambleThicket({ radius = 8, canes = 16, seed = 51 } = {}) {
  const rng = seededRandom(seed);
  const leaves = [], wood = [], fruit = [];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.39996, d = Math.sqrt((i + 0.3) / 13) * radius * 0.72, r = radius * (0.3 - 0.1 * (d / radius)) * (0.85 + rng() * 0.3);
    leafPuff(leaves, rng, [Math.cos(a) * d, r * 0.62, Math.sin(a) * d], r, 0.82, i * 1.3, 0x2f4d1f, 0x7ea043);
  }
  for (let c = 0; c < canes; c++) {
    const a = (c / canes) * Math.PI * 2 + rng() * 0.3, reach = radius * (0.75 + rng() * 0.4), rise = 3 + rng() * 2.6, s = radius * 0.25;
    const at = (t, y) => [Math.cos(a) * (s + (reach - s) * t), y, Math.sin(a) * (s + (reach - s) * t)];
    wood.push({ geometry: closedTube([at(0, 1), at(0.35, rise), at(0.75, rise * 0.85), at(1, 0.3)], [0.09, 0.08, 0.06, 0.035], { sides: 6, steps: 16, round: 1 }), color: 0x84604a });
    for (let i = 0; i < 9; i++) {
      const t = 0.2 + i * 0.085, [x, y, z] = at(t, rise * Math.sin(Math.PI * (0.18 + t * 0.72)) + 0.2), q = a + (i % 2 ? 1.2 : -1.2), L = 0.7;
      wood.push({ geometry: closedTube([[x, y, z], [x + Math.cos(q) * L * 0.35, y + 0.05, z + Math.sin(q) * L * 0.35], [x + Math.cos(q) * L, y - 0.04, z + Math.sin(q) * L]], [0.03, 0.2, 0.02], { sides: 6, steps: 7, round: 0, section: () => [1, 0.14], frame: () => [0, 1, 0] }), color: i % 3 ? 0x5f8a34 : 0x79a03f });
      if (c % 3 === 0 && i % 3 === 0) for (let b = 0; b < 7; b++) fruit.push({ geometry: new THREE.SphereGeometry(0.1, 7, 5), color: b % 2 ? 0x2a1a38 : 0x3d2348, position: [x + Math.cos(b * 2.4) * 0.12, y - 0.25 - (b % 3) * 0.09, z + Math.sin(b * 2.4) * 0.12] });
    }
  }
  const map = leafTexture(seed);
  return group(
    mesh(mergeParts(leaves), standard({ vertexColors: true, map, bumpMap: map, bumpScale: 4, roughness: 0.9 })),
    mesh(mergeParts([...wood, ...fruit]), standard({ vertexColors: true, roughness: 0.6 })),
  );
}

// A hawthorn: the tree that grows on chalk downland, wind-shaped and low. The trunk leans and the crown
// is swept one way by the prevailing wind; a symmetrical one reads as a garden tree.
export function hawthornTree({ height = 22, seed = 61 } = {}) {
  const rng = seededRandom(seed), H = height;
  const wood = [], leaves = [], fork = [H * 0.07, H * 0.34, 0];
  wood.push({ geometry: closedTube([[0, -0.4, 0], [H * 0.012, H * 0.12, H * 0.01], [H * 0.03, H * 0.23, -H * 0.012], fork], [H * 0.05, H * 0.034, H * 0.03, H * 0.028], { sides: 12, steps: 14, round: 2 }), color: 0x86735c });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rng() * 0.6, out = H * (0.14 + rng() * 0.1), up = H * (0.16 + rng() * 0.12);
    wood.push({ geometry: closedTube([[fork[0], fork[1] - H * 0.03, fork[2]], [fork[0] + Math.cos(a) * out * 0.5 + H * 0.03, fork[1] + up * 0.45, Math.sin(a) * out * 0.5], [fork[0] + Math.cos(a) * out + H * 0.07, fork[1] + up, Math.sin(a) * out]], [H * 0.021, H * 0.014, H * 0.007], { sides: 8, steps: 9, round: 1 }), color: 0x86735c });
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39996, f = Math.sqrt((i + 0.4) / 22), d = f * H * 0.27, r = H * (0.115 - 0.045 * f) * (0.8 + rng() * 0.4);
    leafPuff(leaves, rng, [fork[0] + H * 0.09 + Math.cos(a) * d * 1.2, fork[1] + H * (0.36 - 0.2 * f + (i % 4) * 0.04), Math.sin(a) * d], r, 0.8, seed + i, 0x44682a, 0x9cc258);
  }
  const map = leafTexture(seed);
  return group(
    mesh(mergeParts(wood), standard({ vertexColors: true, roughness: 0.95, ...relief('bark', { seed, repeat: 4, strength: 0.8 }) })),
    mesh(mergeParts(leaves), standard({ vertexColors: true, map, bumpMap: map, bumpScale: 4, roughness: 0.92 })),
  );
}

// A butterfly -- the world's animated object. Two wing pairs and a body, built small and
// bright so it reads against the grass when it moves.
export function butterfly({ span = 1.6, color = 0xe8843c, seed = 71 } = {}) {
  const g = group();
  const parts = [];

  // Body.
  parts.push({ geometry: (() => { const b = ball(span * 0.09, 8); b.scale(0.7, 0.7, 2.2); return b; })(), position: [0, 0, 0], color: 0x2e2820 });
  // Antennae.
  for (const sx of [-1, 1]) {
    const a = new THREE.CylinderGeometry(0.012, 0.016, span * 0.28, 4);
    a.rotateX(-0.5);
    a.rotateZ(sx * 0.35);
    a.translate(sx * span * 0.04, span * 0.1, span * 0.2);
    parts.push({ geometry: a, color: 0x2e2820 });
  }
  // Wings: fore and hind, angled up in a shallow V so they read as wings from the side too.
  for (const sx of [-1, 1]) {
    const fore = ball(span * 0.32, 8);
    fore.scale(1, 0.08, 0.7);
    fore.rotateZ(sx * -0.35);
    fore.translate(sx * span * 0.3, span * 0.1, span * 0.06);
    parts.push({ geometry: fore, color });

    const hind = ball(span * 0.22, 8);
    hind.scale(1, 0.08, 0.75);
    hind.rotateZ(sx * -0.3);
    hind.translate(sx * span * 0.24, span * 0.05, -span * 0.16);
    parts.push({ geometry: hind, color });

    // Wing spots, the thing that makes it a butterfly rather than a leaf.
    parts.push({ geometry: (() => { const s = ball(span * 0.07, 6); s.scale(1, 0.1, 1); return s; })(), position: [sx * span * 0.38, span * 0.13, span * 0.08], color: 0x2e2820 });
  }

  g.add(mergedMesh(parts, { color: 0xffffff, roughness: 0.7, metalness: 0.05 }));
  // Lifted clear of the ground: this thing flies, and its origin being its base centre
  // would otherwise drag it through the grass.
  g.position.y = 0;
  return g;
}

// A chalk boulder with a flat top -- rabbits use these as lookouts, and it gives the
// meadow something with a hard edge among all the soft planting.
export function chalkBoulder({ radius = 3, seed = 81 } = {}) {
  const g = group();
  const geo = ball(radius, 14);
  roughenSphere(geo, { amount: 0.22, flatten: 0.62, phase: seed });
  geo.scale(1.25, 0.7, 1);
  geo.translate(0, radius * 0.5, 0);
  g.add(mesh(geo, standard({
    color: CHALK, roughness: 0.95,
    ...relief('stone', { seed, repeat: 3, strength: 0.85 }),
  })));
  return g;
}
