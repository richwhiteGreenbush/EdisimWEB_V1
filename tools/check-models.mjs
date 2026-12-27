// Regression check for the Model Database (src/models/).
//
//   node tools/check-models.mjs            every model
//   node tools/check-models.mjs violin     one or more, by id
//
// Builds every model in node and holds it to the catalogue's rules. It sees what a count can
// see, and that is only half the job: an unjoined limb produces no open edge at all, so looking
// at each model through tools/model-pictures.mjs --shot is still required.
//
//   THE CATALOGUE  every id unique, every field present, every starter program real.
//   BUDGET         triangles, meshes, transparent meshes, point lights. A student may place
//                  fifteen of these in a world that is already full.
//   OUTSIDE OUT    a closed mesh's signed volume must be positive. Inside-out geometry under a
//                  FrontSide material does not vanish, it renders as the far inner wall lit by
//                  inverted normals, which reads as a torn shell. Fantastic Voyage's lungs do
//                  exactly this, which is why they are not reused here.
//   OPEN EDGES     counted by welded position over two cell sizes, the check-andes method. A
//                  count above the recorded baseline is a new hole.
//   THE HOUSE RULES  origin at the base centre, root scale of 1 (a record's transform replaces
//                  it), rebuilt identically every time, and nothing shared between two builds,
//                  because PlacedRegistry disposes a removed object's materials outright.
const canvasContext = new Proxy({}, {
  get(target, key) {
    if (key === 'measureText') return (text) => ({ width: String(text).length * 9 });
    if (key === 'createLinearGradient' || key === 'createRadialGradient' || key === 'createConicGradient') return () => ({ addColorStop() {} });
    if (key === 'createPattern') return () => ({});
    if (key === 'createImageData') return (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
    if (key === 'getImageData') return (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
    if (key in target) return target[key];
    return () => {};
  },
  set(target, key, value) { target[key] = value; return true; },
});
globalThis.document = {
  createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => canvasContext, addEventListener() {}, setAttribute() {}, appendChild() {} }),
  createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {} }),
  body: { appendChild() {} },
};
globalThis.HTMLCanvasElement = class {};
globalThis.window = globalThis;
globalThis.Image = class { addEventListener() {} set src(value) {} };
try { globalThis.localStorage = { getItem: () => null, setItem() {} }; } catch { /* node 22 has its own */ }

const { MODELS, MODEL_CATEGORIES, GRADE_BANDS, searchModels } = await import('../src/models/catalog.js');
const { STARTER_PROGRAMS } = await import('../src/models/programs.js');
const { buildCatalogModel } = await import('../src/models/index.js');

const DEFAULT_BUDGET = { triangles: 60000, meshes: 6, transparent: 1 };
// Models reused from a world, at what they measured when they were adopted. Each is over the
// default for a reason that belongs to the world it came from, and a rise is still a failure.
const BUDGET = {
  colosseum: { triangles: 65000 },
  'taj-mahal': { meshes: 9 },
  '1948-taxi': { meshes: 9, transparent: 3 },
};
// Recorded when each model was adopted, after looking at it from every side: tube rims buried in
// sockets, wires with no ends in view, label planes, flat-shaded block faces. They were judged by
// eye rather than traced edge by edge, so this catches a NEW hole and does not certify an old one.
// Raise a number only after looking at the model and confirming the rise is not a visible gap.
const OPEN_EDGES = {
  'human-heart': 0,
  'human-brain': 0,
  'human-lungs': 0,
  'animal-cell': 218,
  'dna-helix': 48,
  'human-skeleton': 0,
  'tyrannosaurus-rex': 1624,
  'triceratops': 1332,
  'octopus': 1373,
  'reef-shark': 0,
  'monarch-butterfly': 298,
  'sunflower': 148,
  'honey-bee': 0,
  'leopard-frog': 0,
  'cutaway-volcano': 0,
  'earth-layers': 622,
  'solar-system-orrery': 598,
  'lunar-module': 488,
  'mars-rover': 844,
  'saturn-v': 2632,
  'amethyst-geode': 288,
  'carbon-atom': 96,
  'water-molecule': 16,
  'salt-crystal': 1804,
  'newtons-cradle': 346,
  'compound-microscope': 304,
  'gear-train': 156,
  'classroom-robot': 0,
  'da-vinci-ornithopter': 724,
  '1948-taxi': 8,
  'steam-locomotive': 1368,
  'wright-flyer': 546,
  'printing-press': 290,
  'great-sphinx': 634,
  'pyramid-of-giza': 30,
  'colosseum': 5040,
  'statue-of-liberty': 848,
  'taj-mahal': 636,
  'parthenon': 11192,
  'medieval-castle': 426,
  'armillary-sphere': 256,
  'rosetta-stone': 680,
  'viking-longship': 2601,
  'greek-amphora': 0,
  'abacus': 0,
  'covered-wagon': 194,
  'grand-piano': 37,
  'violin': 41,
  'djembe': 10,
  'artists-easel': 92,
  'human-eye': 2542,
  'human-ear': 2939,
  'tooth-section': 4999,
  'skin-section': 1263,
  'digestive-system': 20,
  'plant-cell': 210,
  'flower-anatomy': 0,
  'tree-trunk-section': 824,
  'woolly-mammoth': 0,
  'stegosaurus': 0,
  'bald-eagle': 0,
  'emperor-penguin': 0,
  'saturn-planet': 144,
  'hubble-telescope': 552,
  'voyager-probe': 96,
  'rock-strata-block': 1044,
  'plate-boundary-block': 1241,
  'water-cycle-diorama': 1534,
  'lab-glassware': 1077,
  'simple-circuit': 44,
  'bar-magnet-field': 796,
  'glass-prism': 0,
  'pulley-system': 124,
  'platonic-solids': 24,
  'pythagorean-theorem': 11,
  'nautilus-shell': 5184,
  'mobius-strip': 4,
  'model-t-ford': 298,
  'penny-farthing': 0,
  'montgolfier-balloon': 0,
  'edison-phonograph': 96,
  'watt-steam-engine': 0,
  'eiffel-tower': 38280,
  'great-wall': 5166,
  'leaning-tower-of-pisa': 19042,
  'stonehenge': 1610,
  'el-castillo': 6024,
  'trebuchet': 0,
  'liberty-bell': 0,
  'knight-armor': 356,
  'samurai-armor': 482,
  'cuneiform-tablet': 0,
  'inca-quipu': 0,
  'acoustic-guitar': 286,
  'concert-harp': 0,
  'trumpet': 16,
  'sitar': 0,
  'theatre-masks': 1328,
  'globe-theatre': 28,
  'illuminated-manuscript': 566,
  'neuron': 220,
  'human-kidney': 2165,
  'arm-muscles': 0,
  'venus-flytrap': 0,
  'giant-panda': 0,
  'blue-whale': 0,
  'ant-colony': 2799,
  'space-station': 544,
  'sputnik-1': 0,
  'hurricane-model': 1243,
  'periodic-table': 0,
  'galileo-telescope': 0,
  'sierpinski-pyramid': 4,
  'galton-board': 20,
  'fraction-wall': 388,
  'typewriter': 12,
  'wind-turbine': 0,
  'water-mill': 26,
  'golden-gate-bridge': 16823,
  'petra-treasury': 367,
  'sydney-opera-house': 3601,
  'roman-chariot': 0,
  'ming-vase': 0,
  'potters-wheel': 428,
  'drum-kit': 592,
  'bone-section': 2188,
  'blood-vessel': 0,
  'beehive-cutaway': 80,
  'seed-germination': 862,
  'african-elephant': 0,
  'james-webb-telescope': 0,
  'limestone-cave': 1669,
  'space-shuttle': 0,
  'electric-motor': 0,
  'tesla-coil': 0,
  'balance-scale': 298,
  'conic-sections': 1184,
  'base-ten-blocks': 3248,
  'tower-of-hanoi': 4,
  'candlestick-telephone': 64,
  'turtle-submarine': 292,
  'clipper-ship': 573,
  'angkor-wat': 12823,
  'great-zimbabwe': 1428,
  'empire-state-building': 5688,
  'brass-astrolabe': 704,
  'sod-house': 30256,
  'marimba': 1248,
  'koto': 0,
  'saxophone': 0,
  'human-skull': 1431,
  'human-spine': 2812,
  'bacteriophage': 1832,
  'giraffe': 12164,
  'polar-bear': 748,
  'sun-cutaway': 718,
  'moon-phases': 448,
  'glacier-block': 1734,
  'newtons-reflector': 112,
  'hydraulic-lift': 872,
  'diamond-graphite': 12,
  'klein-bottle': 4,
  'tangram': 4,
  'himeji-castle': 17598,
  'djenne-mosque': 176,
  'us-capitol': 1462,
  'shaduf': 340,
  'greek-trireme': 696,
  'kora': 96,
  'steelpan': 312,
  'thatched-cottage': 164,
  'log-cabin': 1208,
  'adobe-house': 110,
  'stilt-house': 146,
  'red-barn': 520,
  'schoolhouse': 920,
  'blacksmith-forge': 309,
  'village-bakery': 917,
  'grain-windmill': 1014,
  'market-stall': 411,
  'dairy-cow': 529,
  'sheep': 228,
  'farm-pig': 421,
  'hen-and-chicks': 90,
  'draft-horse': 238,
  'goat': 387,
  'three-sisters-garden': 10328,
  'vegetable-garden': 5991,
  'rice-paddy': 14952,
  'apple-tree': 438,
  'electron-orbitals': 72,
  'states-of-matter': 752,
  'distillation-still': 304,
  'weather-station': 22604,
  'soil-profile': 1690,
  'ocean-zones': 188,
  'fossil-formation': 3152,
  'black-hole': 144,
  'comet': 872,
  'solar-eclipse': 216,
  'earth-magnetosphere': 444,
  'darwins-finches': 663,
  'mushroom-mycelium': 196,
  // World Geography. A landscape block's ground, cut faces and water are three meshes that share an
  // edge by construction, and the terraces are strips laid side by side, so each counts as open.
  'world-globe': 0,
  'latitude-longitude-globe': 0,
  'map-projection': 296,
  'climate-zones-globe': 8,
  'compass-rose': 160,
  'contour-map-hill': 1836,
  'river-delta': 1774,
  'river-meanders': 1780,
  'himalaya-relief': 1858,
  'grand-canyon': 1922,
  'sahara-oasis': 1662,
  'norway-fjord': 1922,
  'coral-atoll': 1620,
  'rainforest-layers': 892,
  'rice-terraces': 10116,
  // City Dioramas. A building has no floor, a bar has no end caps and the land is a top sheet whose
  // quay wall is a separate strip, none of which can be seen, so each counts as open.
  'new-york-diorama': 7700,
  'boston-diorama': 6800,
  'london-diorama': 7750,
  'paris-diorama': 8000,
  'moscow-diorama': 6300,
  // The ground and the water are surfaces that meet along a shared edge, and a fish's fin is a plate.
  'great-barrier-reef': 1111,
  'giza-plateau-diorama': 841,
  // A beaver pond's two water sheets, the open rim of the lodge's room that meets the face's hole,
  // and a terrain sheet meeting its walls; label and sign planes are surfaces rather than solids.
  'beaver-dam': 2564,
  'tranquility-base': 1680,
  'jezero-crater': 2188,
  'carbon-cycle': 1376,
  'thunderstorm-cutaway': 920,
  'venice-diorama': 11500,
  // Math, engineering and field models. Flat printed discs, water sheets and label backs are surfaces
  // rather than solids, and the engine, bridges and aqueduct are parts sunk into one another.
  'pascals-triangle': 0,
  'unit-circle': 0,
  'archimedes-volumes': 0,
  'pi-wheel': 0,
  'binary-counter': 0,
  'four-stroke-engine': 683,
  'difference-engine': 2224,
  'bridge-types': 1328,
  'roman-aqueduct': 1556,
  'ziggurat-of-ur': 664,
  'frog-life-cycle': 96,
  'pond-ecosystem': 461,
  'hydroelectric-dam': 615,
  'seasons-orbit': 96,
  'knee-joint': 0,
  // Build a City. Every solid is closed; the cars' counts are window, decal and wheel-well patches
  // lying on their bodies, and the water tower's are its cut-out lettering bands.
  'row-house': 0, 'apartment-building': 0, 'office-tower': 0, 'corner-grocery': 0, 'city-diner': 0, 'post-office': 0,
  'fire-station': 0, 'police-station': 0, 'city-hospital': 0, 'city-hall': 0, 'public-library': 0, 'elementary-school': 0,
  'city-bus': 0, 'school-bus': 0, 'fire-engine': 0, 'garbage-truck': 0,
  'police-car': 992, 'city-ambulance': 656, 'city-taxi': 1294, 'delivery-truck': 204,
  'road-straight': 0, 'road-intersection': 0, 'traffic-light': 0, 'street-lamp': 0, 'fire-hydrant': 0, 'bus-stop': 0,
  'city-park': 0, 'recycling-bins': 0, 'solar-panel-array': 0, 'water-tower': 228,
  // Build a Future City. The open edges are glass shells and canopies (the biodome's rim, the robo-bus's
  // doorway), decal patches lying on bodies, and the air tower's ribbons, all surfaces rather than solids.
  'vertical-farm-tower': 0, 'forest-tower': 0, 'printed-dome-home': 0, 'floating-home': 0, 'solar-skyscraper': 0, 'biodome-garden': 26,
  'future-school': 0, 'zero-waste-center': 0, 'fusion-power-plant': 0, 'spaceport-pad': 0, 'hyperloop-station': 0,
  'air-taxi': 0, 'self-driving-pod': 6, 'maglev-train': 32, 'delivery-drone': 0, 'robo-bus': 144,
  'helper-robot': 76, 'sweeper-robot': 0, 'hover-scooter': 4, 'cargo-airship': 8,
  'smart-road': 0, 'smart-intersection': 0, 'maglev-track': 0, 'hyperloop-tube': 0, 'ev-charging-hub': 0,
  'drone-port': 0, 'wind-tree': 0, 'air-cleaning-tower': 258, 'hologram-kiosk': 0, 'rain-garden-plaza': 0,
};
// Reused models keep what their own world established; these rules bind what is built for here.
const REUSED_SKIP = new Set(['outside', 'origin']);

const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--')).flatMap((a) => a.split(/[\s,]+/)).filter(Boolean);
const unknown = wanted.filter((id) => !MODELS.some((m) => m.id === id));
if (unknown.length) { console.error(`No such model: ${unknown.join(', ')}`); process.exit(1); } // it used to check nothing and pass
let failures = 0;
const fail = (id, message) => { failures += 1; console.log(`FAIL ${id}: ${message}`); };

// --- the table -------------------------------------------------------------------------
const seen = new Set();
const categoryKeys = new Set(MODEL_CATEGORIES.map((c) => c.key));
for (const m of MODELS) {
  if (seen.has(m.id)) fail(m.id, 'duplicate id');
  seen.add(m.id);
  if (!/^[a-z0-9-]+$/.test(m.id)) fail(m.id, 'an id must be lowercase-with-dashes');
  if (!categoryKeys.has(m.category)) fail(m.id, `unknown category ${m.category}`);
  if (!!m.prop === !!m.builder) fail(m.id, 'needs exactly one of prop or builder');
  for (const field of ['title', 'blurb', 'realSize', 'shownAt', 'tryThis']) if (!m[field]) fail(m.id, `no ${field}`);
  if (!(m.facts?.length >= 2)) fail(m.id, 'needs at least two facts');
  if (!(m.aliases?.length >= 3)) fail(m.id, 'needs at least three search aliases');
  if (!(m.subjects?.length >= 1)) fail(m.id, 'needs a subject');
  if (!m.grades?.length || m.grades.some((g) => !GRADE_BANDS.includes(g))) fail(m.id, 'bad grades');
  if (m.program && !STARTER_PROGRAMS[m.program]) fail(m.id, `no starter program ${m.program}`);
  if (!(m.scale > 0)) fail(m.id, 'needs a positive scale');
}
for (const category of MODEL_CATEGORIES) {
  if (!MODELS.some((m) => m.category === category.key)) fail(category.key, 'an empty category');
}
for (const [query, id] of [['giza plateau', 'giza-plateau-diorama'], ['heit el-ghurab', 'giza-plateau-diorama'], ['great pyramid', 'pyramid-of-giza'], ['great barrier reef', 'great-barrier-reef'], ['bleaching', 'great-barrier-reef'], ['babbage', 'difference-engine'], ['pont du gard', 'roman-aqueduct'], ['food chain', 'pond-ecosystem'], ['solstice', 'seasons-orbit'], ['crankshaft', 'four-stroke-engine'], ['meniscus', 'knee-joint'], ['manhattan', 'new-york-diorama'], ['kremlin', 'moscow-diorama'], ['haussmann', 'paris-diorama'], ['landfill', 'boston-diorama'], ['thames', 'london-diorama'], ['nile', 'river-delta'], ['mercator', 'map-projection'], ['everest', 'himalaya-relief'], ['mitochondria', 'animal-cell'], ['t rex', 'tyrannosaurus-rex'], ['rex', 'tyrannosaurus-rex'], ['oregon trail', 'covered-wagon'], ['h2o', 'water-molecule'], ['hieroglyphs', 'rosetta-stone'], ['cochlea', 'human-ear'], ['ice age', 'woolly-mammoth'], ['euler', 'platonic-solids'], ['khipu', 'inca-quipu'], ['shakespeare', 'globe-theatre']]) {
  if (searchModels(query)[0]?.id !== id) fail(`search "${query}"`, `first result is ${searchModels(query)[0]?.id}`);
}
if (searchModels('xyzzy').length) fail('search "xyzzy"', 'should find nothing');

// --- the geometry ----------------------------------------------------------------------
function openEdges(geometry, cell) {
  const pos = geometry.attributes.position;
  const idx = geometry.index;
  const key = (i) => `${Math.round(pos.getX(i) / cell)},${Math.round(pos.getY(i) / cell)},${Math.round(pos.getZ(i) / cell)}`;
  const seenEdges = new Map();
  const n = idx ? idx.count : pos.count;
  const at = (k) => (idx ? idx.getX(k) : k);
  for (let t = 0; t < n; t += 3) {
    const a = key(at(t));
    const b = key(at(t + 1));
    const c = key(at(t + 2));
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      if (p === q) continue;
      const e = p < q ? `${p}|${q}` : `${q}|${p}`;
      seenEdges.set(e, (seenEdges.get(e) || 0) + 1);
    }
  }
  let open = 0;
  for (const v of seenEdges.values()) if (v === 1) open += 1;
  return open;
}

function signedVolume(geometry) {
  const p = geometry.attributes.position;
  const idx = geometry.index;
  const n = idx ? idx.count : p.count;
  let volume = 0;
  for (let i = 0; i < n; i += 3) {
    const a = idx ? idx.getX(i) : i;
    const b = idx ? idx.getX(i + 1) : i + 1;
    const c = idx ? idx.getX(i + 2) : i + 2;
    const ax = p.getX(a), ay = p.getY(a), az = p.getZ(a);
    const bx = p.getX(b), by = p.getY(b), bz = p.getZ(b);
    const cx = p.getX(c), cy = p.getY(c), cz = p.getZ(c);
    volume += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
  }
  return volume;
}

function measure(object3D) {
  object3D.updateMatrixWorld(true);
  const out = { triangles: 0, meshes: 0, transparent: 0, lights: 0, open: 0, bad: [], min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], hash: 0, materials: [], textures: [], geometries: [] };
  object3D.traverse((node) => {
    if (node.isLight) out.lights += 1;
    if (!node.isMesh) return;
    out.meshes += 1;
    const g = node.geometry;
    const p = g.attributes.position;
    out.triangles += (g.index ? g.index.count : p.count) / 3;
    out.geometries.push(g);
    out.open += Math.min(openEdges(g, 1 / 512), openEdges(g, 1 / 300));
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    if (materials.some((m) => m.transparent)) out.transparent += 1;
    for (const m of materials) {
      out.materials.push(m);
      if (m.isShaderMaterial || m.onBeforeCompile?.toString().includes('customProgramCacheKey')) out.bad.push('custom shader');
      for (const value of Object.values(m)) if (value?.isTexture) out.textures.push(value);
    }
    if (!materials.some((m) => m.side === 2) && signedVolume(g) * node.matrixWorld.determinant() < -1e-3) out.bad.push('inside out');
    g.computeBoundingBox();
    const b = g.boundingBox.clone().applyMatrix4(node.matrixWorld);
    for (const [i, axis] of ['x', 'y', 'z'].entries()) {
      out.min[i] = Math.min(out.min[i], b.min[axis]);
      out.max[i] = Math.max(out.max[i], b.max[axis]);
    }
    for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 400))) {
      out.hash = (out.hash * 31 + Math.round(p.getX(i) * 1000) + Math.round(p.getY(i) * 7000) + Math.round(p.getZ(i) * 13000)) % 2147483647;
    }
  });
  return out;
}

const rows = [];
let sum = 0;
for (const entry of MODELS) {
  if (wanted.length && !wanted.includes(entry.id)) continue;
  let a;
  let b;
  try {
    a = await buildCatalogModel(entry.id);
    b = await buildCatalogModel(entry.id);
  } catch (err) {
    fail(entry.id, `does not build: ${err.message}`);
    continue;
  }
  const m = measure(a);
  const n = measure(b);
  const budget = { ...DEFAULT_BUDGET, ...BUDGET[entry.id] };
  if (m.triangles > budget.triangles) fail(entry.id, `${Math.round(m.triangles)} triangles over the ${budget.triangles} budget`);
  if (m.meshes > budget.meshes) fail(entry.id, `${m.meshes} meshes over the ${budget.meshes} budget`);
  if (m.transparent > budget.transparent) fail(entry.id, `${m.transparent} transparent meshes over the ${budget.transparent} budget`);
  if (m.lights) fail(entry.id, `${m.lights} point lights`);
  const reused = !!entry.prop;
  if (m.bad.includes('custom shader')) fail(entry.id, 'a custom shader cannot cross to HiFi');
  if (!reused && m.bad.includes('inside out')) fail(entry.id, 'a mesh is inside out (negative signed volume)');
  if (a.scale.x !== 1 || a.scale.y !== 1 || a.scale.z !== 1) fail(entry.id, 'the root must keep scale 1: a record’s transform replaces it');
  const w = m.max[0] - m.min[0];
  const d = m.max[2] - m.min[2];
  const h = m.max[1] - m.min[1];
  if (!reused) {
    if (Math.abs((m.max[0] + m.min[0]) / 2) > w * 0.2 + 0.05 || Math.abs((m.max[2] + m.min[2]) / 2) > d * 0.2 + 0.05) fail(entry.id, 'origin is not near the base centre');
    // A seated city piece's foundation is carried down to -2.5 on purpose (seatHeight() in index.js).
    if (m.min[1] > 0.2 || m.min[1] < -(entry.seat ? 2.6 : Math.max(0.5, h * 0.05))) fail(entry.id, `base is at y=${m.min[1].toFixed(2)}, not on the origin`);
  }
  if (m.hash !== n.hash) fail(entry.id, 'two builds differ: use seededRandom, never Math.random');
  const shared = (list, other) => list.filter((x) => other.includes(x)).length;
  if (shared(m.geometries, n.geometries)) fail(entry.id, 'two builds share a geometry');
  if (shared(m.materials, n.materials)) fail(entry.id, 'two builds share a material');
  if (shared(m.textures, n.textures)) fail(entry.id, 'two builds share a texture');
  const baseline = OPEN_EDGES[entry.id];
  if (baseline !== undefined && m.open > baseline) fail(entry.id, `${m.open} open edges, baseline ${baseline}`);
  sum += m.triangles;
  rows.push(`${entry.id.padEnd(24)} ${String(Math.round(m.triangles / 100) / 10).padStart(6)}k ${String(m.meshes).padStart(3)}m ${String(m.transparent).padStart(2)}t ${String(m.open).padStart(5)} open  ${w.toFixed(1)} x ${h.toFixed(1)} x ${d.toFixed(1)} ft${reused ? '  (reused)' : ''}`);
}
console.log(rows.join('\n'));
if (!wanted.length) console.log(`\n${MODELS.length} models, ${Math.round(sum / 1000)}k triangles if one of each were placed.`);
console.log(failures ? `\n${failures} failure(s).` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
