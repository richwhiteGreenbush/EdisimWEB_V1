import * as THREE from 'three';
import { buildProp } from '../props/index.js';
import { uuid } from '../Uuid.js';
import { restTransform, rebaseRestPose } from '../RootMotion.js';
import { PRIMITIVE_SPAWN_DISTANCE, WORLD_BOUND_RADIUS } from '../config.js';
import { MODEL_BY_ID, modelCategory } from './catalog.js';
import { STARTER_PROGRAMS } from './programs.js';

// The record behind everything placed from the Model Database:
//
//   { kind: 'catalog-model', model: id, connections: [], transform, program?, programIdle? }
//
// Parameters, not geometry, like every other kind: the id says what to build, so a model costs
// a world file about two hundred bytes and never touches `files`. It is its own kind rather
// than a flag on `preset-prop` because a kind is what ConstructionManager hangs a hammer on,
// and every preset prop in every world having one would be several hundred hammers.

// One chunk per family, so the models that are not already world props cost a normal boot
// nothing at all. HiFi imports this file too, and Vite splits both the same way.
const BUILDER_CHUNKS = {
  life: () => import('./builders/Life.js'),
  space: () => import('./builders/Space.js'),
  lab: () => import('./builders/Lab.js'),
  machines: () => import('./builders/Machines.js'),
  landmarks: () => import('./builders/Landmarks.js'),
  artifacts: () => import('./builders/Artifacts.js'),
  arts: () => import('./builders/Arts.js'),
  body2: () => import('./builders/Body2.js'),
  life2: () => import('./builders/Life2.js'),
  space2: () => import('./builders/Space2.js'),
  lab2: () => import('./builders/Lab2.js'),
  math: () => import('./builders/MathModels.js'),
  machines2: () => import('./builders/Machines2.js'),
  landmarks2: () => import('./builders/Landmarks2.js'),
  artifacts2: () => import('./builders/Artifacts2.js'),
  arts2: () => import('./builders/Arts2.js'),
  organic3: () => import('./builders/Organic3.js'),
  science3: () => import('./builders/Science3.js'),
  math3: () => import('./builders/Math3.js'),
  heritage3: () => import('./builders/Heritage3.js'),
  world3: () => import('./builders/World3.js'),
  organic4: () => import('./builders/Organic4.js'),
  science4: () => import('./builders/Science4.js'),
  math4: () => import('./builders/Math4.js'),
  heritage4: () => import('./builders/Heritage4.js'),
  world4: () => import('./builders/World4.js'),
  organic5: () => import('./builders/Organic5.js'),
  science5: () => import('./builders/Science5.js'),
  math5: () => import('./builders/Math5.js'),
  heritage5: () => import('./builders/Heritage5.js'),
  world5: () => import('./builders/World5.js'),
  villagehomes: () => import('./builders/VillageHomes.js'),
  villagecraft: () => import('./builders/VillageCraft.js'),
  villageworks: () => import('./builders/VillageWorks.js'),
  villagelivestock: () => import('./builders/VillageLivestock.js'),
  villagecrops: () => import('./builders/VillageCrops.js'),
  physicslab: () => import('./builders/PhysicsLab.js'),
  chemlab: () => import('./builders/ChemLab.js'),
  earthlab: () => import('./builders/EarthLab.js'),
  skylab: () => import('./builders/SkyLab.js'),
  biolab: () => import('./builders/BioLab.js'),
  geoland: () => import('./builders/GeoLand.js'),
  geoland2: () => import('./builders/GeoLand2.js'),
  geoearth: () => import('./builders/GeoEarth.js'),
  citiesamerica: () => import('./builders/CitiesAmerica.js'),
  citieseurope: () => import('./builders/CitiesEurope.js'),
  mathlab: () => import('./builders/MathLab.js'),
  engineeringlab: () => import('./builders/EngineeringLab.js'),
  fieldlab: () => import('./builders/FieldLab.js'),
  georeef: () => import('./builders/GeoReef.js'),
  giza: () => import('./builders/Giza.js'),
  beaverdam: () => import('./builders/BeaverDam.js'),
  tranquility: () => import('./builders/Tranquility.js'),
  jezero: () => import('./builders/Jezero.js'),
  chladni: () => import('./builders/Chladni.js'),
  citiesvenice: () => import('./builders/CitiesVenice.js'),
  carboncycle: () => import('./builders/CarbonCycle.js'),
  thunderstorm: () => import('./builders/Thunderstorm.js'),
  cityhomes: () => import('./builders/CityHomes.js'),
  citycivic: () => import('./builders/CityCivic.js'),
  cityvehicles: () => import('./builders/CityVehicles.js'),
  citycars: () => import('./builders/CityCars.js'),
  citystreets: () => import('./builders/CityStreets.js'),
  cityworks: () => import('./builders/CityWorks.js'),
  futurehomes: () => import('./builders/FutureHomes.js'),
  futurecivic: () => import('./builders/FutureCivic.js'),
  futurevehicles: () => import('./builders/FutureVehicles.js'),
  futurerobots: () => import('./builders/FutureRobots.js'),
  futurestreets: () => import('./builders/FutureStreets.js'),
  futureworks: () => import('./builders/FutureWorks.js'),
};

// `skirt: false` leaves a seated piece's foundation at its authored depth. Only the picture tool asks
// for that: its backdrop is empty, so a skirt that the ground hides in a world shows there as a slab.
export async function buildCatalogModel(id, { skirt = true } = {}) {
  const entry = MODEL_BY_ID.get(id);
  if (!entry) throw new Error(`Unknown catalogue model: "${id}"`);
  let object3D;
  if (entry.prop) {
    object3D = buildProp(entry.prop, entry.options ?? {});
  } else {
    const { BUILDERS } = await BUILDER_CHUNKS[entry.builder]();
    const builder = BUILDERS[id];
    if (!builder) throw new Error(`No builder for catalogue model: "${id}"`);
    object3D = builder(entry.options ?? {});
  }
  if (entry.seat && skirt) deepenFoundation(object3D);
  object3D.userData.catalogModel = id;
  return object3D;
}

// THE CITY KIT'S STREETS AND BUILDINGS ARE SEATED ON THE HIGHEST GROUND UNDER THEM (`seat: true` on a
// card), not on the ground at their origin. A prop is grounded once, at one point, and My World's
// gentle hills rise about a foot within a 40ft square (measured: median 0.94ft, worst 2.25ft), so a
// road seated at its centre had grass growing up through the asphalt at both ends, and a fire station
// had a lawn in its engine bay. Seated on the high point nothing pokes through; the cost is that the
// downhill side stands proud, which is what a road bed on a slope does anyway. SKIRT is how far proud
// it can stand without a gap: every vertex a builder put at its foundation's bottom (y = -0.4, the
// kit's rule) is carried down to -SKIRT, so the foundation walls and slab edges simply reach deeper.
const SKIRT = 2.5;
const MAX_LIFT = SKIRT - 0.4;
// Only the static meshes straight under the root, untransformed, are touched. A part that moves lives in
// an inner group with its own origin, and stretching what hangs below THAT origin turned the drone
// port's circling drone's parcel into an eleven-foot bar.
const isIdentity = (node) => node.position.lengthSq() === 0 && node.rotation.x === 0 && node.rotation.y === 0
  && node.rotation.z === 0 && node.scale.x === 1 && node.scale.y === 1 && node.scale.z === 1;
function deepenFoundation(object3D) {
  object3D.children.forEach((node) => {
    if (!node.isMesh || !isIdentity(node) || !node.geometry?.attributes?.position) return;
    const position = node.geometry.attributes.position;
    let moved = false;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < -0.33) { position.setY(i, -SKIRT); moved = true; }
    }
    if (!moved) return;
    position.needsUpdate = true;
    node.geometry.computeBoundingBox();
    node.geometry.computeBoundingSphere();
  });
}

// Where a model stands vertically at (x, z) turned by `yaw`: the ground at its origin plus any hover,
// or for a seated piece the highest ground under its footprint, no more than MAX_LIFT above the origin.
export function seatHeight(entry, object3D, x, z, yaw, groundHeightAt) {
  const atOrigin = groundHeightAt(x, z);
  if (!entry?.seat) return atOrigin + (entry?.hover ?? 0);
  const box = unscaledBox(object3D);
  const scale = object3D.scale.x || 1;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  let high = atOrigin;
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= steps; j++) {
      const lx = THREE.MathUtils.lerp(box.min.x + 0.5, box.max.x - 0.5, i / steps) * scale;
      const lz = THREE.MathUtils.lerp(box.min.z + 0.5, box.max.z - 0.5, j / steps) * scale;
      high = Math.max(high, groundHeightAt(x + lx * cos + lz * sin, z - lx * sin + lz * cos));
    }
  }
  return Math.min(high, atOrigin + MAX_LIFT);
}

function unscaledBox(object3D) {
  const box = new THREE.Box3();
  const child = new THREE.Box3();
  const toRoot = new THREE.Matrix4();
  object3D.updateMatrixWorld(true);
  const inverse = new THREE.Matrix4().copy(object3D.matrixWorld).invert();
  object3D.traverse((node) => {
    if (!node.isMesh || !node.geometry) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    toRoot.multiplyMatrices(inverse, node.matrixWorld);
    child.copy(node.geometry.boundingBox).applyMatrix4(toRoot);
    box.union(child);
  });
  return box;
}

// How far back a thing of this size has to stand to arrive in the frame. fov 70 is VERTICAL,
// so this solves height and width separately and takes the larger, and the margin keeps it off
// the bezel. A tall model is the case that decides most of these: the Saturn V at 25ft has to
// stand well back or its top is above the screen.
export function framingDistance({ width, height, depth, eye, aspect }) {
  const halfV = THREE.MathUtils.degToRad(35) * 0.85;
  const halfH = Math.atan(Math.tan(THREE.MathUtils.degToRad(35)) * Math.max(aspect, 0.5)) * 0.85;
  const forTop = height > eye ? (height - eye) / Math.tan(halfV) : 0;
  const forWidth = width / 2 / Math.tan(halfH);
  return Math.max(PRIMITIVE_SPAWN_DISTANCE, forTop, forWidth) + depth / 2;
}

// What a new model should not land inside. Very wide or very low props are left out, since a
// street, a lawn or a path is somewhere you can legitimately put a thing. The student's own
// models are always listed, and separately, because landing inside their last model is worse
// than landing on a bench.
function obstacles(registry) {
  const scenery = [];
  const own = [];
  const blockers = [];
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  for (const item of registry.items.values()) {
    const kind = item.record?.kind;
    if (!item.object3D || kind === 'world-theme' || kind === 'world-spawn') continue;
    box.setFromObject(item.object3D);
    if (box.isEmpty()) continue;
    blockers.push({ object3D: item.object3D, box: box.clone() });
    box.getSize(size);
    const mine = kind === 'catalog-model' || kind === 'primitive';
    if (mine) own.push(box.clone());
    else if (size.x <= 70 && size.z <= 70 && size.y >= 1) scenery.push(box.clone());
  }
  return { scenery, own, blockers };
}

function overlapCount(boxes, x, z, radius) {
  let count = 0;
  for (const b of boxes) {
    const dx = Math.max(b.min.x - x, 0, x - b.max.x);
    const dz = Math.max(b.min.z - z, 0, z - b.max.z);
    if (dx * dx + dz * dz < radius * radius) count += 1;
  }
  return count;
}

// Whether the student could see a model standing here, by real rays against real meshes rather
// than bounding boxes: a tree's box reaches the ground and its canopy does not, and a gate's box
// is solid where its arch is open. Five rays: three across the model's middle, two higher up.
const sightRay = new THREE.Raycaster();
function openSightlines({ camera, blockers, x, z, ground, height, radius }) {
  const eye = camera.position;
  const toward = new THREE.Vector3(x - eye.x, 0, z - eye.z).normalize();
  const across = new THREE.Vector3(toward.z, 0, -toward.x);
  const low = ground + Math.min(height / 2, eye.y - ground);
  const high = ground + height * 0.75;
  const target = new THREE.Vector3();
  const direction = new THREE.Vector3();
  let open = 0;
  sightRay.camera = camera;
  for (const [side, y] of [[0, low], [-0.7, low], [0.7, low], [-0.35, high], [0.35, high]]) {
    target.set(x + across.x * radius * side, y, z + across.z * radius * side);
    direction.subVectors(target, eye);
    sightRay.far = Math.max(0.1, direction.length() - radius * 0.6);
    sightRay.set(eye, direction.normalize());
    const near = [];
    for (const blocker of blockers) {
      if (sightRay.ray.intersectsBox(blocker.box)) near.push(blocker.object3D);
    }
    const hit = near.length && sightRay.intersectObjects(near, true).some((h) => h.object.isMesh);
    if (!hit) open += 1;
  }
  return open;
}

// NOT the golden-angle spiral. That is tuned to a small n, and past SPAWN_SPACING*sqrt(n) =
// distance it wraps behind the student, who then reads "placed" over an empty view.
//
// THE RULE IS THAT THE STUDENT CAN SEE IT, ahead of everything else. The first version looked
// for the nearest EMPTY ground, and a populated world's nearest empty ground for anything big was
// 120ft off behind a building: in the Park the Parthenon, the castle and five others all landed
// out of sight while the toast said "placed". So each spot is scored by what is wrong with it,
// worst first: hidden, then outside the frame, then inside the student's own models, then on top
// of scenery. A model overlapping a bench is fixed with the gizmo; a model nobody can find is not.
//
// The cheap scores are worked out first and the rays are only cast in that order, because a good
// spot is usually among the first few and a raycast against merged props is not free.
//
// WHERE NOTHING AHEAD WILL DO, IT LOOKS ALL ROUND. Students arrive in front of something (a gate, a building,
// a map board), so from the spot where they are most likely to try a big model there may be no clear ground
// ahead at any distance. With `mayTurn` the answer can carry `turn`, the bearing of a clear spot to the side or
// behind, and the caller turns the student to face it.
export function findPlacementSpot({ camera, registry, distance, radius, height = 0, groundHeightAt, mayTurn = false }) {
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
  dir.normalize();
  let heading = Math.atan2(dir.x, dir.z);
  const { scenery, own, blockers } = obstacles(registry);
  const bound = WORLD_BOUND_RADIUS - radius;
  const halfView = Math.atan(Math.tan(THREE.MathUtils.degToRad(35)) * Math.max(camera.aspect, 0.5));

  const candidates = (bearingFrom, offs = [0, 12, -12, 24, -24, 36, -36], rings = [1, 1.2, 1.45, 1.75, 2.1, 2.5]) => {
    const list = [];
    for (const [ringIndex, ring] of rings.entries()) {
      for (const off of offs) {
        const reach = distance * ring;
        const bearing = bearingFrom + THREE.MathUtils.degToRad(off);
        const x = camera.position.x + Math.sin(bearing) * reach;
        const z = camera.position.z + Math.cos(bearing) * reach;
        if (Math.hypot(x, z) > bound) continue;
        const outside = THREE.MathUtils.degToRad(Math.abs(off)) + Math.atan(radius / reach) > halfView;
        const crowd = Math.min(overlapCount(scenery, x, z, radius), 4);
        const cost = (outside ? 200 : 0)
          + overlapCount(own, x, z, radius) * 300
          + crowd * 30
          + ringIndex * 30
          + Math.abs(off) / 2;
        list.push({ x, z, cost, bearing, outside, crowd });
      }
    }
    return list;
  };

  let list = candidates(heading);
  if (!list.length) {
    // Standing at the edge of the world looking out, every spot ahead is out of bounds, so the
    // model goes back toward the middle, where the student can walk to it.
    heading = Math.atan2(-camera.position.x, -camera.position.z);
    list = candidates(heading);
  }
  if (!list.length) return { x: camera.position.x, z: camera.position.z };

  const seen = (spot) => openSightlines({ camera, blockers, x: spot.x, z: spot.z, ground: groundHeightAt ? groundHeightAt(spot.x, spot.z) : 0, height, radius });
  const pick = (spots) => {
    let best = null;
    for (const spot of spots.sort((a, b) => a.cost - b.cost)) {
      if (best && spot.cost >= best.score) break;
      const open = seen(spot);
      const score = spot.cost + (5 - open) * 200;
      if (!best || score < best.score) best = { ...spot, open, score };
      if (open === 5) break;
    }
    return best;
  };
  const ahead = pick(list);
  if (!mayTurn || (ahead.open >= 4 && !ahead.outside && !ahead.crowd)) return { x: ahead.x, z: ahead.z };
  // With clear ground to be had by turning, standing in the scenery costs more than it did: a castle in a park gate
  // can be seen, and looks like a mistake.
  const total = (spot) => spot.score + spot.crowd * (radius > 7 ? 110 : 40);
  // The student will be facing whichever of these is chosen, so none of them is outside the frame. The cost of
  // turning is the angle turned through, which keeps it to a small turn when there is a choice.
  const round = [];
  for (const turn of [48, -48, 72, -72, 96, -96, 120, -120, 150, -150, 180]) {
    for (const spot of candidates(heading + THREE.MathUtils.degToRad(turn), [0], [1, 1.2, 1.45])) round.push({ ...spot, cost: spot.cost + 60 + Math.abs(turn) / 2 });
  }
  const aside = pick(round);
  return aside && total(aside) < total(ahead) ? { x: aside.x, z: aside.z, turn: aside.bearing } : { x: ahead.x, z: ahead.z };
}

export async function placeCatalogModel({ id, scene, camera, registry, groundHeightAt, mayTurn = false }) {
  const entry = MODEL_BY_ID.get(id);
  const object3D = await buildCatalogModel(id);
  const scale = entry.scale ?? 1;
  object3D.scale.setScalar(scale);

  const size = unscaledBox(object3D).getSize(new THREE.Vector3()).multiplyScalar(scale);
  const yawOff = entry.yaw ?? 0;
  const wide = Math.abs(size.x * Math.cos(yawOff)) + Math.abs(size.z * Math.sin(yawOff));
  const deep = Math.abs(size.x * Math.sin(yawOff)) + Math.abs(size.z * Math.cos(yawOff));
  const eye = camera.position.y - groundHeightAt(camera.position.x, camera.position.z);
  const distance = framingDistance({ width: wide, height: size.y, depth: deep, eye, aspect: camera.aspect });
  const radius = Math.max(wide, deep) / 2 + 1;
  const { x, z, turn } = findPlacementSpot({ camera, registry, distance, radius, height: size.y, groundHeightAt, mayTurn });

  // A prop's origin is its base centre, so ground height plus any hover is the whole of
  // seating it. Parts below the origin are meant to be there: an ankle in the dirt, a skirt of
  // rock that hides the join with uneven ground.
  const facing = Math.atan2(camera.position.x - x, camera.position.z - z);
  const snap = entry.grid === 'row' ? Math.PI : Math.PI / 2;
  object3D.rotation.y = (entry.grid ? Math.round(facing / snap) * snap : facing) + yawOff;
  object3D.position.set(x, seatHeight(entry, object3D, x, z, object3D.rotation.y, groundHeightAt), z);
  scene.add(object3D);

  const record = catalogModelRecord(entry, {
    position: object3D.position.toArray(),
    rotation: [object3D.rotation.x, object3D.rotation.y, object3D.rotation.z],
    scale: object3D.scale.toArray(),
  });
  return { object3D, record, tick: object3D.userData.tick, turn };
}

// One model's record, wherever it is going to stand: the panel's placement above, or the inspect
// space (src/InspectSpace.js).
export function catalogModelRecord(entry, transform) {
  const record = {
    id: uuid(),
    kind: 'catalog-model',
    createdAt: Date.now(),
    model: entry.id,
    connections: [],
    transform,
  };
  if (entry.program) {
    record.program = STARTER_PROGRAMS[entry.program]();
    record.programIdle = true;
    // `go back to start` has to mean where the student left it, and not wherever it was when
    // somebody last pressed Save in the middle of a lift-off. See the Math blocks notes.
    record.homeFromRecord = true;
  }
  return record;
}

// Stretching has no undo in this app, so the catalogue's own size is one button away. Turning
// about the vertical is kept, since which way a model faces is where the student put it; any
// tip is undone, and it sits back on the ground at its own hover height.
export function resetCatalogModel({ item, groundHeightAt, worldStore }) {
  const entry = MODEL_BY_ID.get(item.record?.model);
  if (!entry) return;
  const { object3D, record } = item;
  const rest = restTransform(object3D);
  const scale = entry.scale ?? 1;
  object3D.scale.setScalar(scale);
  const position = [rest.position[0], seatHeight(entry, object3D, rest.position[0], rest.position[2], rest.rotation[1], groundHeightAt), rest.position[2]];
  record.transform = { position, rotation: [0, rest.rotation[1], 0], scale: [scale, scale, scale] };
  object3D.position.fromArray(position);
  object3D.rotation.set(0, rest.rotation[1], 0);
  object3D.scale.setScalar(scale);
  rebaseRestPose(object3D, record.transform);
  worldStore?.saveObject(record);
}

// A sign is a separate ordinary prop, because anything printed on the model itself would
// stretch with it. It stands beside the model on the student's side and faces them.
export async function placeInfoSign({ item, camera, groundHeightAt, worldStore }) {
  const entry = MODEL_BY_ID.get(item.record?.model);
  if (!entry) return null;
  const box = new THREE.Box3().setFromObject(item.object3D);
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const toCamera = new THREE.Vector3(camera.position.x - centre.x, 0, camera.position.z - centre.z);
  if (toCamera.lengthSq() < 1e-6) toCamera.set(0, 0, 1);
  toCamera.normalize();
  const right = new THREE.Vector3(toCamera.z, 0, -toCamera.x);
  const reach = Math.max(size.x, size.z) / 2 + 2.5;
  const x = centre.x + right.x * reach + toCamera.x * 2;
  const z = centre.z + right.z * reach + toCamera.z * 2;

  const category = modelCategory(entry.category);
  const record = {
    id: uuid(),
    kind: 'preset-prop',
    createdAt: Date.now(),
    prop: 'info-placard',
    options: {
      title: entry.title,
      eyebrow: category.label,
      accent: category.accent,
      body: `${entry.facts[0]} Real size: ${entry.realSize}.`,
    },
    transform: {
      position: [x, groundHeightAt(x, z), z],
      rotation: [0, Math.atan2(camera.position.x - x, camera.position.z - z), 0],
      scale: [1, 1, 1],
    },
  };
  await worldStore.rehydrateOne(record);
  await worldStore.saveObject(record);
  return record;
}

// Geometry in the world right now. A budget the student can see, rather than one they discover
// when the lesson starts to stutter. Every mesh is also drawn into the shadow map, so this is
// about half of what the GPU actually draws.
export function worldTriangles(registry) {
  let total = 0;
  for (const item of registry.items.values()) {
    item.object3D?.traverse((node) => {
      if (!node.isMesh || !node.geometry) return;
      const { index, attributes } = node.geometry;
      total += (index ? index.count : attributes.position?.count ?? 0) / 3;
    });
  }
  return Math.round(total);
}
