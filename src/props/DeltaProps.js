import * as THREE from 'three';
import {
  standard, mesh, box, cyl, group, mergeColored, mergedMesh, relief,
  canvasTexture, signPanel, taperedTube, seededRandom, randomIn, roughenSphere,
} from '../PropKit.js';

// The Delta River Boat -- a sternwheel packet at a Mississippi landing, about 1870, at
// golden hour.
//
// The boat is the world. Everything else is there to give it somewhere to be: the levee it
// is tied to, the cypress swamp behind, the cargo it came for. So the steamer is built at
// close to true size -- a middling packet was around 180ft, and this one is 120 -- and it
// is the one object a student is meant to walk the whole length of.
//
// Three things make a sternwheeler read correctly, and all three are commonly got wrong:
// the hull is almost FLAT-BOTTOMED and draws only a few feet (these boats worked water "too
// thick to drink and too thin to plough"); the decks are open galleries with turned posts,
// not solid walls; and the twin chimneys are TALL and stand forward, near the bow, not
// amidships -- because the boilers are forward and the engines are aft, driving the wheel.
//
// House rules: feet at scale 1, origin at base centre, fresh materials per call,
// seededRandom never Math.random. See PropKit.js.

const WHITE = 0xe8e2d4;
const WHITE_SHADE = 0xd0c9ba;
const HULL = 0x4a3f31;
const RED = 0x9a3226;
const IRON = 0x33312c;
const TIMBER = 0x6b5842;

// ---------------------------------------------------------------------------
// The steamer
// ---------------------------------------------------------------------------

export { paddleSteamer } from './delta/PaddleSteamer.js';

// ---------------------------------------------------------------------------
// The landing
// ---------------------------------------------------------------------------

// A cotton bale: a compressed block wrapped in jute and bound with iron bands. Stacked on
// the levee they are what the boat came for, and a Delta landing is mostly bales.
export function cottonBales({ count = 14, seed = 11 } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const layer = Math.floor(i / 5);
    const w = 4.4, h = 2.6, d = 2.4;
    const x = (i % 5) * (w + 0.3) - 2 * (w + 0.3) + randomIn(rng, -0.2, 0.2);
    const z = randomIn(rng, -0.6, 0.6) + layer * 0.4;
    const y = layer * (h + 0.12) + h / 2;
    const rotY = randomIn(rng, -0.08, 0.08);
    parts.push({ geometry: new THREE.BoxGeometry(w, h, d), color: [0xbdb096, 0xc9bfa6, 0xafa288][i % 3], position: [x, y, z], rotation: [0, rotY, 0] });
    // Iron bands -- six to a bale, and they are what stops it reading as a hay block.
    for (const t of [-0.3, 0, 0.3]) {
      parts.push({
        geometry: new THREE.BoxGeometry(w * 0.05, h * 1.03, d * 1.03),
        color: 0x4a453c,
        position: [x + Math.cos(rotY) * w * t, y, z - Math.sin(rotY) * w * t],
        rotation: [0, rotY, 0],
      });
    }
    // Cotton bursting out of the corners.
    if (i % 3 === 0) {
      parts.push({
        geometry: roughenSphere(new THREE.SphereGeometry(0.35, 8, 6), { amount: 0.4 }),
        color: 0xf0ece0,
        position: [x + w * 0.44, y + h * 0.3, z + d * 0.4],
      });
    }
  }
  return group(mergedMesh(parts, { roughness: 0.95, ...relief('weave', { seed, repeat: 5 }) }));
}

export { leveeLanding, pirogue } from './delta/Landing.js';

// A bald cypress -- the tree of the Delta swamp. Three features and nothing else matters:
// a hugely FLARED buttressed base, the "knees" standing up out of the water around it, and
// a thin flat-topped crown draped in Spanish moss.
export function cypressTree({ height = 42, seed = 23, moss = true } = {}) {
  const parts = [];
  const rng = seededRandom(seed);
  const bark = 0x6b5a48;
  const barkDark = 0x53463a;

  // The trunk: a very wide flare for the first fifth, then almost parallel.
  const trunk = taperedTube(
    [
      [0, 0, 0],
      [0, height * 0.08, 0],
      [0, height * 0.2, 0],
      [randomIn(rng, -0.4, 0.4), height * 0.55, randomIn(rng, -0.4, 0.4)],
      [randomIn(rng, -0.7, 0.7), height * 0.86, randomIn(rng, -0.7, 0.7)],
    ],
    [height * 0.1, height * 0.06, height * 0.038, height * 0.026, height * 0.016],
    { tubularSegments: 22, radialSegments: 14 },
  );
  parts.push({ geometry: trunk, color: bark });

  // Buttress fins round the base -- a cypress's flare is fluted, not a smooth cone.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rng() * 0.3;
    const fin = taperedTube(
      [
        [Math.cos(a) * height * 0.1, 0, Math.sin(a) * height * 0.1],
        [Math.cos(a) * height * 0.06, height * 0.09, Math.sin(a) * height * 0.06],
        [Math.cos(a) * height * 0.03, height * 0.2, Math.sin(a) * height * 0.03],
      ],
      [height * 0.022, height * 0.014, height * 0.007],
      { tubularSegments: 8, radialSegments: 6 },
    );
    parts.push({ geometry: fin, color: barkDark });
  }

  // The knees -- pneumatophores. Nobody is certain what they do, which is worth a placard.
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const d = height * randomIn(rng, 0.12, 0.3);
    const kh = height * randomIn(rng, 0.03, 0.075);
    const knee = taperedTube(
      [[Math.cos(a) * d, 0, Math.sin(a) * d], [Math.cos(a) * d * 1.03, kh * 0.6, Math.sin(a) * d * 1.03], [Math.cos(a) * d * 1.02, kh, Math.sin(a) * d * 1.02]],
      [height * 0.016, height * 0.011, height * 0.004],
      { tubularSegments: 7, radialSegments: 7 },
    );
    parts.push({ geometry: knee, color: barkDark });
  }

  // Branches and a flat, sparse crown -- a cypress is not a lollipop.
  const foliage = [];
  const branches = 7;
  for (let i = 0; i < branches; i++) {
    const t = 0.58 + (i / branches) * 0.4;
    const a = (i / branches) * Math.PI * 2 + rng();
    const len = height * randomIn(rng, 0.13, 0.24) * (1 - (t - 0.58) * 0.8);
    const y = height * t;
    const br = taperedTube(
      [[0, y, 0], [Math.cos(a) * len * 0.5, y + height * 0.02, Math.sin(a) * len * 0.5], [Math.cos(a) * len, y + height * 0.015, Math.sin(a) * len]],
      [height * 0.012, height * 0.007, height * 0.003],
      { tubularSegments: 8, radialSegments: 6 },
    );
    parts.push({ geometry: br, color: barkDark });
    // Needle sprays -- flattened, so the crown is a layer rather than a ball.
    for (let s = 0; s < 3; s++) {
      const sd = len * (0.4 + s * 0.28);
      const spray = roughenSphere(new THREE.SphereGeometry(height * randomIn(rng, 0.035, 0.06), 10, 8), { amount: 0.3, flatten: 0.42 });
      foliage.push({
        geometry: spray,
        color: [0x5c7a4a, 0x6b8a52, 0x4e6b3e][s % 3],
        position: [Math.cos(a) * sd, y + height * 0.018, Math.sin(a) * sd],
      });
    }
  }

  // Spanish moss: hanging strands. It is not a parasite and not a moss -- it is an
  // air plant related to the pineapple, which is a fact worth a sign.
  if (moss) {
    for (let i = 0; i < 22; i++) {
      const a = rng() * Math.PI * 2;
      const d = height * randomIn(rng, 0.08, 0.22);
      const y = height * randomIn(rng, 0.6, 0.92);
      const drop = height * randomIn(rng, 0.06, 0.18);
      const strand = taperedTube(
        [
          [Math.cos(a) * d, y, Math.sin(a) * d],
          [Math.cos(a) * d * 1.05, y - drop * 0.5, Math.sin(a) * d * 1.05],
          [Math.cos(a) * d * 1.02, y - drop, Math.sin(a) * d * 1.02],
        ],
        [height * 0.012, height * 0.009, height * 0.004],
        { tubularSegments: 8, radialSegments: 5 },
      );
      foliage.push({ geometry: strand, color: [0x9a9a7c, 0x8a8a6e, 0xa8a68a][i % 3] });
    }
  }

  return group(
    mergedMesh(parts, { roughness: 0.94, ...relief('bark', { seed, repeat: 5 }) }),
    mergedMesh(foliage, { roughness: 0.92, flatShading: false }),
  );
}


// A channel marker: the day board that told a pilot where the safe water was. River
// navigation was memory work -- Mark Twain's whole point in Life on the Mississippi is
// that a pilot had to know the shape of a river that changed every season.
export function channelMarker({ height = 14, seed = 31, red = true } = {}) {
  const g = group();
  const post = standard({ color: 0x5f5040, roughness: 0.9, ...relief('wood', { seed, repeat: 4 }) });
  g.add(cyl(0.3, 0.4, height, post, 0, height / 2, 0, 10));
  const board = red
    ? mesh(new THREE.CylinderGeometry(0, 2.0, 3.4, 3), standard({ color: 0xb5382a, roughness: 0.85 }), 0, height - 1.6, 0.2)
    : mesh(new THREE.BoxGeometry(3.0, 3.0, 0.24), standard({ color: 0x2f6b3a, roughness: 0.85 }), 0, height - 1.6, 0.2);
  if (!red) board.rotation.z = Math.PI / 4;
  g.add(board);
  return g;
}

// Reeds and river grass along the bank.
export function reedBed({ radius = 8, count = 90, seed = 37 } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * radius;
    const h = randomIn(rng, 3, 7);
    const lean = randomIn(rng, -0.22, 0.22);
    parts.push({
      geometry: new THREE.CylinderGeometry(0.03, 0.07, h, 4),
      color: [0x7d8a52, 0x6b7a48, 0x8e9a60, 0xa89a68][i % 4],
      position: [Math.cos(a) * d, h / 2, Math.sin(a) * d],
      rotation: [lean, 0, randomIn(rng, -0.22, 0.22)],
    });
    // Seed heads on some.
    if (i % 4 === 0) {
      parts.push({
        geometry: new THREE.CylinderGeometry(0.11, 0.06, 0.9, 5),
        color: 0x8a7550,
        position: [Math.cos(a) * d + lean * h * 0.5, h + 0.35, Math.sin(a) * d],
      });
    }
  }
  return group(mergedMesh(parts, { roughness: 0.95, flatShading: true }));
}
