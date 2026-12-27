import { prop, model, block, facing, ctrlStep, moveStep, activity, browserStation } from './kit.js';
import { seededRandom } from '../PropKit.js';

// ---------------------------------------------------------------------------
// Dinosaur Island
// ---------------------------------------------------------------------------

// Off the boat, up the beach, and there is a Tyrannosaurus on a rock with a volcano smoking behind it. A loop of nine
// stops goes round the valley from there: the horned herd, a nest, an armoured one, a long-neck at its lagoon, a
// stegosaur, the volcano over the water, the dig, and a grove of the first flowers.
//
// Everything here shared the last of the Cretaceous with Tyrannosaurus except the Stegosaurus, and its card says so.
const EARTH = '#a8683a', LEAF = '#4f8f3a', GOLD = '#d39a2c', RUST = '#b8502f', LAKE = '#2f8f96', PLUM = '#7a5aa0', FIRE = '#cf4a26', SAND = '#b08a4a', ROSE = '#c8567e';

const STOPS = [
  { title: 'T. rex Ridge', icon: '🦖', color: RUST, view: [0, 110, 0, 72, 9] },
  { title: 'Three-Horn Meadow', icon: '🌿', color: LEAF, view: [54, 90, 90, 91, 5], via: [[28, 107]] },
  { title: 'The Nest', icon: '🥚', color: GOLD, view: [76, 37, 96, 31, 3] },
  { title: 'Armoured Corner', icon: '🛡️', color: EARTH, view: [71, -13, 96, -11, 4] },
  { title: 'Long-Neck Lagoon', icon: '🦕', color: LAKE, view: [46, -64, 108, -78, 14] },
  { title: 'Stegosaurus Glade', icon: '🍃', color: PLUM, view: [4, -106, 0, -140, 6] },
  { title: 'Volcano Lookout', icon: '🌋', color: FIRE, view: [-60, -112, -78, -188, 24] },
  { title: 'The Fossil Dig', icon: '🦴', color: SAND, view: [-98, -46, -122, -47, 0] },
  { title: 'First Flowers', icon: '🌸', color: ROSE, view: [-78, 30, -110, 38, 7] },
];
const HOME = [[-60, 82], [-37, 118], [-21, 140]];
const SPAWN = { x: 0, z: 146, yaw: 0 };
const REX = [0, 72], NEST = [97, 31], LAGOON = [112, -78], DIG = [-122, -47], VOLCANO = [-150, -430], STROLL = [-18, -14, 38];

export default function dinosaurLayout() {
  const items = [];

  // `ahead` and `right` are feet from a stop, looking the way it looks.
  const from = (n, ahead, right) => {
    const [x, z, lx, lz] = STOPS[n - 1].view, l = Math.hypot(lx - x, lz - z), dx = (lx - x) / l, dz = (lz - z) / l;
    return [x + dx * ahead - dz * right, z + dz * ahead + dx * right];
  };
  const toward = (n, x, z) => facing(x, z, STOPS[n - 1].view[0], STOPS[n - 1].view[1]);
  const placard = (n, ahead, right, eyebrow, title, accent, body) => {
    const [x, z] = from(n, ahead, right);
    items.push(prop('info-placard', x, z, { rotY: toward(n, x, z), options: { eyebrow, title, accent, body } }));
  };

  // --- The island ------------------------------------------------------------------------------------
  items.push(prop('island-floor', 0, 0, {
    options: {
      open: [-2.72],
      patches: [
        { x: 0, z: 74, r: 40, kind: 'dirt' }, { x: 0, z: 112, r: 24, kind: 'dirt', k: 0.6 }, { x: 92, z: 92, r: 36, kind: 'dirt', k: 0.65 }, { x: 103, z: 25, r: 30, kind: 'dirt' },
        { x: 100, z: -13, r: 26, kind: 'mud', k: 0.7 }, { x: 112, z: -78, r: 70, kind: 'mud' }, { x: 0, z: -138, r: 26, kind: 'moss' }, { x: -122, z: -47, r: 36, kind: 'dirt' }, { x: -76, z: -150, r: 34, kind: 'rock', k: 0.8 },
        { x: -112, z: 38, r: 30, kind: 'moss' }, { x: 34, z: 8, r: 20, kind: 'mud', k: 0.8 }, { x: 24, z: -24, r: 19, kind: 'mud', k: 0.75 }, { x: -34, z: 6, r: 26, kind: 'moss' },
      ],
    },
  }));
  items.push(prop('island-sea', 0, 0));
  items.push(prop('island-boat', 0, 151));
  items.push(prop('island-volcano', VOLCANO[0], VOLCANO[1], { options: { height: 190, radius: 205 } }));

  // --- 1. Tyrannosaurus ------------------------------------------------------------------------------
  items.push(prop('rock-shelf', REX[0], REX[1], { options: { width: 50, depth: 25, height: 2.4, seed: 3 } }));
  items.push(prop('tyrannosaurus', REX[0] - 1, REX[1], { y: 2.32, rotY: -0.16 }));
  placard(1, 14, -13.5, 'Tyrannosaurus rex', 'Thirteen feet at the hip', RUST, 'Nearly three times your height at the hip, and forty feet nose to tail. The biggest teeth found are about the size of a banana — and built like railway spikes, for crushing bone rather than slicing.');
  placard(1, 14, 14.5, 'Where you are', 'The last days of the dinosaurs', GOLD, 'Everything here lived about 66 million years ago, right at the end of the Cretaceous — with one exception. The Stegosaurus at stop 6 is a visitor from a much older time. Most famous dinosaurs never met each other.');

  // --- 2. Triceratops --------------------------------------------------------------------------------
  // The one to program walks sixteen feet up its lane and back, so nothing else stands in the lane.
  items.push(prop('triceratops', 89, 100, { rotY: Math.PI, options: { faces: 'z' }, objectName: 'trike' }));
  items.push(prop('triceratops', 117, 59, { rotY: -0.9, options: { faces: 'z', seed: 11, detail: 'far', hide: 0x8a8468, frill: 0x94603e } }));
  items.push(prop('triceratops', 111, 91, { rotY: -1.9, options: { faces: 'z', baby: true, scale: 0.36, seed: 21 } }));
  placard(2, 14, 14, 'Triceratops', 'Three horns and a shield', LEAF, 'The frill is bone, and the brow horns are over three feet long. They were probably used against rivals as much as against predators — plenty of frills carry healed wounds from other Triceratops.');
  {
    const [x, z] = from(2, 18, -14.5);
    items.push(activity(x, z, {
      number: 1, accent: '#2f8f5b', rotY: toward(2, x, z),
      title: 'Set the Triceratops grazing',
      target: 'Click the biggest Triceratops → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('glide 16 feet over 6 seconds', 1),
        ctrlStep('wait 3 seconds', 1),
        ctrlStep('repeat 18 times', 1),
        moveStep('rotate 10 degrees', 2),
      ],
      tip: 'It walks sixteen feet, stops to chew, turns round and walks back. Eighteen small turns of ten degrees make a half turn you can watch. What happens to its path if you rotate 5 instead?',
    }));
  }

  // --- 3. The nest -----------------------------------------------------------------------------------
  items.push(prop('dino-nest', NEST[0], NEST[1], { rotY: facing(...NEST, 76, 37) }));
  items.push(prop('edmontosaurus', 118, 29, { rotY: Math.PI / 2 + 0.3 }));
  items.push(prop('dino-hatchling', 90, 38.5, { rotY: -1.5, options: { seed: 3 } }));
  items.push(prop('dino-hatchling', 91, 24.5, { rotY: -0.4, options: { seed: 8 } }));
  placard(3, 12, -10.5, 'Edmontosaurus and its nest', 'Dinosaur parents', GOLD, 'Dinosaurs built nests, sat on their eggs and looked after what hatched. So do the birds outside your window — and birds are not just "descended from" dinosaurs. They ARE dinosaurs, the one branch that survived.');

  // --- 4. Ankylosaurus -------------------------------------------------------------------------------
  items.push(prop('ankylosaurus', 95, -10, { rotY: 2.2 }));
  placard(4, 13, -11, 'Ankylosaurus', 'A living tank', EARTH, 'Armour plates set into the skin, spikes along both flanks, and a solid bone club on the tail heavy enough to break a leg. Even its eyelids were armoured.');

  // --- 5. The lagoon ---------------------------------------------------------------------------------
  items.push(prop('dino-lagoon', LAGOON[0], LAGOON[1], { options: { width: 86, depth: 84, seed: 2 } }));
  items.push(prop('alamosaurus', LAGOON[0] + 6, LAGOON[1] - 4, { y: 0.1, rotY: -0.22 }));
  items.push(prop('dragonflies', 66, -66, { options: { count: 3, radius: 7, height: 4.2, seed: 1 } }));
  items.push(prop('quetzalcoatlus', 96, -34, { y: 44, rotY: -2.36, options: { faces: 'z' }, objectName: 'ptero' }));
  placard(5, 13, -11.5, 'Alamosaurus', 'One of the last giants', LAKE, 'A long neck reaches leaves that no other plant-eater can. Its bones and T. rex bones have been found in the same rocks in Utah, so the two may well have met. Scientists still disagree about how long it grew.');
  placard(5, 11, 12.5, 'Look up', 'That is not a dinosaur', PLUM, 'Quetzalcoatlus is a pterosaur — a flying cousin, not a dinosaur. Its wings are skin stretched on one enormous finger. Standing on the ground it was as tall as a giraffe.');
  {
    const [x, z] = from(5, 2, -18);
    items.push(activity(x, z, {
      number: 2, accent: '#6b3fa0', rotY: facing(x, z, 46, -64),
      title: 'Put the Quetzalcoatlus on patrol',
      target: 'Look up to the right, click the pterosaur → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('glide 6 feet over 0.4 seconds straight', 1),
        moveStep('rotate 10 degrees', 1),
      ],
      tip: 'Thirty-six turns of ten degrees make a circle, about seventy feet across. A wingspan of 33 feet does not flap much — it soars, slow and steady. Add move up by 0.5 to make it ride a thermal.',
    }));
  }

  // --- 6. Stegosaurus --------------------------------------------------------------------------------
  items.push(model('stegosaurus', 0, -138, { rotY: facing(0, -138, 4, -106), scale: 1.45, motion: { kind: 'breathe', speed: 0.6 } }));
  placard(6, 14, -12, 'Out of its time', 'Stegosaurus was already ancient', PLUM, 'This one is a visitor. More time separates Stegosaurus from T. rex than separates T. rex from you. The Age of Dinosaurs lasted so long that its own history had ancient history.');

  // --- 7. The volcano --------------------------------------------------------------------------------
  {
    const [x, z] = from(7, 26, 0);
    items.push(prop('lookout-rail', x, z, { rotY: toward(7, x, z), options: { width: 30 } }));
  }
  placard(7, 15, -13, 'What happens next', 'The worst day on Earth', FIRE, 'An asteroid about six miles across strikes near what is now Mexico. Within hours the sky is on fire; within years the cold and dark end three quarters of all species. Everything you can see from here goes — except the birds.');

  // --- 8. The dig ------------------------------------------------------------------------------------
  items.push(prop('fossil-dig', DIG[0], DIG[1], { rotY: Math.PI / 2 }));
  items.push(prop('field-camp', -143, -47, { rotY: Math.PI / 2 }));
  items.push(model('fossil-formation', -108, -73, { rotY: facing(-108, -73, -96, -50), scale: 0.72 }));
  items.push(model('rock-strata-block', -112, -19, { rotY: facing(-112, -19, -94, -42) }));
  placard(8, 13, -11, 'The dig', 'How anyone knows any of this', SAND, 'The string grid is not decoration. Every bone is drawn and measured inside its own square before it is lifted, because where a bone sat tells you as much as the bone does.');

  // --- 9. The grove ----------------------------------------------------------------------------------
  items.push(prop('pachycephalosaurus', -100, 38, { rotY: 0.35 }));
  items.push(prop('ginkgo-tree', -119, 34, { options: { seed: 5 } }));
  items.push(prop('magnolia-shrub', -106, 50, { options: { seed: 3 } }));
  items.push(prop('magnolia-shrub', -92, 54, { options: { seed: 8 } }));
  items.push(prop('magnolia-shrub', -102, 23, { options: { seed: 14 } }));
  items.push(prop('dragonflies', -98, 42, { options: { count: 2, radius: 6, height: 4.6, seed: 2 } }));
  placard(9, 13, -11.5, 'Something new', 'The first flowers', ROSE, 'Flowering plants were a recent invention in the Cretaceous. Magnolias are among the oldest kinds still alive, so T. rex walked past flowers a lot like these.');
  placard(9, 13, 12, 'Pachycephalosaurus', 'Ten inches of solid skull', EARTH, 'The dome on its head is bone up to ten inches thick, probably for shoving contests with rivals rather than head-on charges.');

  // --- The middle of the valley, and the sky ---------------------------------------------------------
  // One more duck-bill, always walking: three feet and four and a half degrees at a time is a circle round the
  // middle, 76 feet across. No green arrow over it, since it is scenery that happens to be a program.
  items.push(prop('edmontosaurus', STROLL[0] + STROLL[2], STROLL[1], {
    rotY: Math.PI, options: { faces: 'z', seed: 27 }, homeFromRecord: true, programQuiet: true,
    program: [block('forever', {}, [block('glide', { feet: 3, seconds: 0.85, ease: 'straight' }), block('rotate', { degrees: 4.5 })])],
  }));
  items.push(prop('dino-tracks', 38, 18, { rotY: 0.35, options: { count: 9, stride: 7, seed: 5 } }));
  items.push(prop('pterosaur-flock', -40, -40, { options: { count: 3, radius: 62, height: 74, seed: 2 } }));
  items.push(...browserStation(13, 143, { faceX: SPAWN.x, faceZ: SPAWN.z }));

  jungle(items);

  return {
    theme: 'dinosaur', spawn: SPAWN, items,
    trail: {
      surface: 'gravel', width: 6, posts: 'timber', mapSide: -1, ground: '#9ec46a', loop: true, via: HOME, stops: STOPS,
      floorAt: () => 0.14,
      features: [
        { x: 0, z: 200, w: 260, d: 82, color: '#6fc3cf' }, { x: 0, z: 153, w: 190, d: 16, color: '#ecd9a4' }, { x: LAGOON[0], z: LAGOON[1], r: 42, color: '#6fc3cf' }, { x: 0, z: 72, w: 50, d: 25, color: '#c9b48c' },
        { x: -122, z: -47, w: 18, d: 24, color: '#d8bd86' }, { x: -112, z: 38, r: 22, color: '#d9a8bd' }, { x: 0, z: -138, r: 20, color: '#7fae50' }, { x: 103, z: 25, r: 18, color: '#d8bd86' },
      ],
    },
  };
}

// ---------------------------------------------------------------------------
// The jungle
// ---------------------------------------------------------------------------

// Three layers: a wall of conifers and tree ferns behind everything, single plants framing each stop, and ferns at the
// path's edge. Placed by rule, so that nothing stands on the path or between a stop and what it looks at.
function jungle(items) {
  const rng = seededRandom(41);
  for (const [i, a] of [0.92, 1.24, 1.56, 1.9, 2.22, 2.54, 2.88, -3.06, -2.36, -2.06, -1.74, -1.42, -1.1, -0.84].entries()) {
    const r = a > 1.7 && a < 2.4 ? 182 : a < -1.7 && a > -2.1 ? 177 : 164, // further out behind the lagoon and the camp
       x = Math.sin(a) * r, z = Math.cos(a) * r;
    items.push(prop('jungle-wall', x, z, { rotY: facing(x, z, 0, 0), options: { width: 60, depth: 24, height: 44 + (i % 3) * 5, seed: i + 1 } }));
  }
  const way = [[SPAWN.x, SPAWN.z], ...STOPS.flatMap((s) => [...(s.via || []), [s.view[0], s.view[1]]]), ...HOME, [SPAWN.x, SPAWN.z]];
  const toLine = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  const offPath = (x, z) => Math.min(...way.slice(1).map((p, i) => toLine(x, z, way[i], p)));
  const solid = [[0, 72, 29], [89, 92, 19], [117, 59, 16], [111, 91, 7], [97, 31, 13], [118, 29, 18], [95, -10, 16], [36, 12, 6], [30, -6, 6], [22, -28, 6], [112, -78, 53], [0, -138, 15], [-76, -140, 18], [-122, -47, 17], [-143, -47, 16], [-108, -73, 12], [-112, -19, 11], [-104, 40, 27], [-100, 38, 9], [-119, 34, 7], [-106, 50, 8], [-92, 54, 8], [-102, 23, 8], [0, 146, 24]];
  const signs = items.filter((i) => i.prop === 'info-placard' || i.prop === 'activity-board').map((i) => [i.x, i.z]);
  const placed = [];
  const free = (x, z, r, tall) => offPath(x, z) > r + 7
    && solid.every(([sx, sz, sr]) => Math.hypot(x - sx, z - sz) > sr + r * 0.6)
    && signs.every(([sx, sz]) => Math.hypot(x - sx, z - sz) > r + 5)
    && placed.every(([px, pz, pr]) => Math.hypot(x - px, z - pz) > (pr + r) * 0.8)
    && STOPS.every((s) => { const [vx, vz, lx, lz] = s.view, l = Math.hypot(lx - vx, lz - vz), dx = (lx - vx) / l, dz = (lz - vz) / l, along = (x - vx) * dx + (z - vz) * dz, off = Math.abs(-(x - vx) * dz + (z - vz) * dx); return along < -6 || along > l + 14 || off > r + (tall ? 5 + along * 0.7 : 14); })
    // The first view: the Tyrannosaurus, the long-neck behind it to the right and the volcano to the left.
    && !(tall === 2 && z < SPAWN.z && Math.abs(x) < r + (SPAWN.z - z) * 0.5 && z > -60)
    && Math.abs(Math.hypot(x - STROLL[0], z - STROLL[1]) - STROLL[2]) > r + 7
    && z < 134 - Math.abs(x) * 0.1;
  const scatter = (count, r, tall, near, far, make) => {
    for (let tries = 0, n = 0; n < count && tries < 1500; tries++) {
      const a = rng() * Math.PI * 2, q = Math.sqrt(near * near + rng() * (far * far - near * near)), x = Math.round(Math.sin(a) * q * 10) / 10, z = Math.round(Math.cos(a) * q * 10) / 10;
      if (!free(x, z, r, tall)) continue;
      placed.push([x, z, r]); items.push(make(x, z, n)); n++;
    }
  };
  // Two pairs lean in over the beach and frame the arrival.
  for (const [x, z, h, s] of [[-51, 125, 21, 3], [-58, 113, 15, 7], [41, 122, 19, 5], [50, 117, 24, 9]]) { items.push(prop('tree-fern', x, z, { rotY: s, options: { height: h, seed: s } })); placed.push([x, z, 6]); }
  scatter(5, 10, 2, 92, 146, (x, z, i) => prop('araucaria-tree', x, z, { rotY: i, options: { height: 38 + (i * 5) % 13, seed: 60 + i * 7 } }));
  scatter(13, 6, 2, 30, 146, (x, z, i) => prop('tree-fern', x, z, { rotY: i * 1.7, options: { height: 12 + (i * 5) % 11, seed: 20 + i * 3 } }));
  scatter(16, 4, 1, 12, 146, (x, z, i) => prop('cycad', x, z, { rotY: i * 2.1, options: { seed: 80 + i * 5 } }));
  scatter(38, 4, false, 6, 146, (x, z, i) => prop('fern-patch', x, z, { rotY: i, options: { seed: 200 + i * 3 } }));
  scatter(5, 6, false, 20, 140, (x, z, i) => prop('jungle-rocks', x, z, { rotY: i * 1.3, options: { seed: 9 + i * 4 } }));
  for (const [x, z, s] of [[68, -50, 1], [62, -88, 2], [82, -118, 3], [84, -40, 4], [140, -38, 5]]) items.push(prop('horsetail-patch', x, z, { rotY: s, options: { seed: s * 7 } }));
}
