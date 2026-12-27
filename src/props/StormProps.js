import * as THREE from 'three';
import {
  standard,
  mesh,
  box,
  cyl,
  group,
  mergedMesh,
  canvasTexture,
  signPanel,
  taperedTube,
  seededRandom,
  randomIn,
  relief,
} from '../PropKit.js';
import { billows } from './WaterProps.js';
import { reducedMotion } from '../Settings.js';

// "Inside a Twister" -- an EF4 on open wheat country, with the storm structure above it
// and the wreckage of a farmstead in its path.
//
// THE ONE THING THIS FILE IS ORGANISED AROUND: the funnel has to LOOK like it is turning.
//
// It is turned by an ordinary `forever { rotate }` program shipped on the record, so what
// actually happens every frame is `rotation.y += a bit`. And a surface of revolution spun
// about its own axis is PIXEL-IDENTICAL at every angle -- a smooth grey cone rotating at
// any speed is a smooth grey cone standing still. Every visual decision in tornadoFunnel()
// below exists to defeat that:
//
//   * the shell is corrugated into helical ribs, so there are edges that travel,
//   * the ribs are wound at different rates on each nested shell, so the layers shear
//     past one another the way real condensation does,
//   * two sub-vortices spiral around the outside at their own radius,
//   * the debris cloud at the base is a ring of individual chunks, not a haze.
//
// Take any one of those away and it still reads as rotating. Take them all away and the
// spin is invisible no matter how fast it is set.
//
// House rules from PropKit.js apply: feet at scale 1, origin at base centre, fresh
// materials per call, seededRandom rather than Math.random.

const FUNNEL_TOP = 0x8e94a0;      // condensation up near the cloud base -- pale, wet
const FUNNEL_MID = 0x6b7280;
const FUNNEL_DARK = 0x4a4f5a;     // where it is full of dirt
const DEBRIS_BROWN = 0x6b5a3e;
const CLOUD_DARK = 0x4e5563;
const CLOUD_MID = 0x6f7787;
const CLOUD_EDGE = 0x99a2b0;
const RAIN = 0x7f8b9c;
const WHEAT_LIT = 0xd6b45c;
const WHEAT_DEEP = 0x9a7f34;
const TIMBER = 0x9c8a6a;
const PAINT_WHITE = 0xf0e9d8;
const RUST = 0x7a4a30;
const STEEL = 0x555d68;
const TYRE = 0x24272c;
const CHASE_BLUE = 0x2f5f8f;

// ---------------------------------------------------------------------------
// Small shared helpers
// ---------------------------------------------------------------------------

function tube(points, radii, color, options) {
  return { geometry: taperedTube(points, radii, options), color };
}

function ball(radius, detail = 10) {
  return new THREE.SphereGeometry(radius, Math.max(6, detail), Math.max(3, detail >> 1));
}

// A box with rounded edges and corners, and true normals on them. `shape(v)` may bend it afterwards.
function rounded(w, h, d, r, shape = null) {
  const k = 3, n = 2 * k + 1;
  const g = new THREE.BoxGeometry(2, 2, 2, n, n, n);
  const pos = g.attributes.position, nor = g.attributes.normal, half = [w / 2, h / 2, d / 2], p = [0, 0, 0], q = [0, 0, 0];
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    [v.x, v.y, v.z].forEach((u, axis) => {
      const step = Math.round(((u + 1) / 2) * n), inner = half[axis] - r;
      q[axis] = step <= k ? -inner : inner;
      p[axis] = step <= k ? -Math.tan((1 - step / k) * Math.PI / 4) : Math.tan(((step - k - 1) / k) * Math.PI / 4);
    });
    const face = [nor.getX(i), nor.getY(i), nor.getZ(i)];
    v.set(...p.map((x, axis) => (face[axis] ? face[axis] : x))).normalize();
    nor.setXYZ(i, v.x, v.y, v.z);
    pos.setXYZ(i, q[0] + v.x * r, q[1] + v.y * r, q[2] + v.z * r);
  }
  if (shape) {
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); shape(v); pos.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
  }
  return g;
}

// A flat piece of wall or roof cut from an outline in feet, with real openings in it.
function cutBoard(outline, holes, thick) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [x, y, w, h] of holes) shape.holes.push(new THREE.Path([[x, y], [x, y + h], [x + w, y + h], [x + w, y]].map((q) => new THREE.Vector2(...q))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  return g;
}

// Boards or shingles as a near-white tile, so one drawing serves every colour. Its size is in feet.
function boardMap(kind, seed) {
  const rng = seededRandom(seed);
  const size = 256, feet = 4;
  const map = canvasTexture(size, size, (ctx) => {
    ctx.fillStyle = '#f4f2ee'; ctx.fillRect(0, 0, size, size);
    const course = kind === 'boards' ? size / 5 : size / (kind === 'siding' ? 8 : 6);
    for (let i = 0; i * course < size; i++) {
      const v = 214 + rng() * 40;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      if (kind === 'boards') {
        ctx.fillRect(i * course, 0, course, size);
        for (let j = 0; j < 12; j++) { ctx.fillStyle = `rgba(60,50,40,${0.05 + rng() * 0.09})`; ctx.fillRect(i * course + rng() * course, 0, 1 + rng() * 2, size); }
        ctx.fillStyle = 'rgba(20,14,10,0.75)'; ctx.fillRect(i * course, 0, 3, size);
      } else {
        ctx.fillRect(0, i * course, size, course);
        ctx.fillStyle = 'rgba(30,30,36,0.55)'; ctx.fillRect(0, (i + 1) * course - 4, size, 4);
        ctx.fillStyle = 'rgba(30,30,36,0.16)'; ctx.fillRect(0, (i + 1) * course - 9, size, 5);
        if (kind === 'shingles') for (let x = (i % 2) * 14; x < size; x += 28) { const t = rng() * 0.16; ctx.fillStyle = `rgba(20,16,14,${t})`; ctx.fillRect(x, i * course, 28, course); ctx.fillStyle = 'rgba(20,16,14,0.5)'; ctx.fillRect(x, i * course, 2, course); }
      }
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / feet, 1 / feet);
  return map;
}

// A road wheel lying across the car: tyre, rim and spokes. `side` is which way its face looks.
function wheel(list, x, y, z, r, w, side) {
  const tyre = new THREE.LatheGeometry([[r * 0.55, -w / 2], [r * 0.86, -w / 2], [r * 0.97, -w * 0.38], [r, -w * 0.2], [r, w * 0.2], [r * 0.97, w * 0.38], [r * 0.86, w / 2], [r * 0.66, w / 2], [r * 0.62, w * 0.3]].map((q) => new THREE.Vector2(...q)), 36);
  const add = (g, color) => { g.rotateZ(-side * Math.PI / 2); g.translate(x, y, z); list.push({ geometry: g, color }); };
  add(tyre, TYRE);
  add(new THREE.CylinderGeometry(r * 0.63, r * 0.63, w * 0.5, 32).translate(0, w * 0.05, 0), 0x4b525b);
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(r * 0.5, 0.08, r * 0.17).translate(r * 0.34, w * 0.33, 0).rotateY((i / 6) * Math.PI * 2), 0xc3c9d0);
  add(new THREE.CylinderGeometry(r * 0.15, r * 0.17, 0.16, 20).translate(0, w * 0.36, 0), 0xc3c9d0);
}

// ---------------------------------------------------------------------------
// 1. The funnel
// ---------------------------------------------------------------------------

// A corrugated shell of revolution whose ribs WIND as they rise.
//
// Built as an explicit indexed grid rather than with LatheGeometry, because a lathe can
// only take a profile -- it has no way to vary the radius with the angle, which is the
// entire point here. The radius at (angle, height) is the profile radius times a rib
// term whose phase depends on BOTH, and that phase shift with height is what makes the
// ribs a helix instead of a set of vertical flutes.
//
// Vertex-coloured rather than textured: the funnel is dirty and dark at the bottom and
// pale wet condensation at the top, and that gradient is most of what makes it read as a
// tornado rather than a grey cone. A colour map would have to tile round the seam and
// would fight the vertex colours anyway (a material with both multiplies them).
function helicalShell({
  height,
  topRadius,
  waistRadius,
  groundFlare = 1.0,
  ribs = 9,
  ribDepth = 0.11,
  turns = 1.4,
  segments = 40,
  rows = 34,
  colorLow = FUNNEL_DARK,
  colorHigh = FUNNEL_TOP,
  wobble = 0.06,
  seed = 3,
}) {
  const rng = seededRandom(seed);
  // A per-shell random phase so two shells built with the same numbers do not line their
  // ribs up and fuse into one thicker rib.
  const phase = randomIn(rng, 0, Math.PI * 2);

  const positions = [];
  const colors = [];
  const indices = [];
  const low = new THREE.Color(colorLow);
  const high = new THREE.Color(colorHigh);
  const c = new THREE.Color();

  for (let r = 0; r <= rows; r++) {
    const t = r / rows;                       // 0 at the ground, 1 at the cloud base
    const y = t * height;

    // The profile. A real funnel is widest where it meets the cloud, pinches to a waist,
    // and then FLARES again at the ground where it is picking material up -- that bottom
    // flare is the debris cloud and leaving it out is what makes a funnel look like a
    // traffic cone.
    const rise = t ** 1.55;
    let profile = waistRadius + (topRadius - waistRadius) * rise;
    const flare = Math.max(0, 1 - t / 0.16);
    profile += waistRadius * groundFlare * flare * flare * 1.9;

    // A slow lean, so the column is not a plumb line. Real funnels tilt with the storm's
    // inflow and a perfectly vertical one looks like a chimney.
    const leanX = Math.sin(t * 1.9) * height * 0.035;
    const leanZ = Math.sin(t * 2.7 + 1.1) * height * 0.022;

    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      // THE HELIX. `turns * t * 2π` is the phase shift with height: at turns = 1.4 a rib
      // wraps almost one and a half times from the ground to the cloud.
      const ribPhase = a * ribs + turns * t * Math.PI * 2 + phase;
      const rib = 1 + ribDepth * Math.sin(ribPhase);
      // A second, slower term so the outline is ragged rather than a clean scallop.
      const rough = 1 + wobble * Math.sin(a * 3 + t * 7.3 + phase * 1.7);
      const rad = profile * rib * rough;

      positions.push(
        Math.cos(a) * rad + leanX,
        y,
        Math.sin(a) * rad + leanZ,
      );

      // Dirty at the bottom, pale at the top, with the transition low down where the
      // debris actually is rather than halfway up.
      c.copy(low).lerp(high, Math.min(1, t ** 0.62));
      colors.push(c.r, c.g, c.b);
    }
  }

  const stride = segments + 1;
  for (let r = 0; r < rows; r++) {
    for (let s = 0; s < segments; s++) {
      const a0 = r * stride + s;
      const b0 = a0 + 1;
      const a1 = (r + 1) * stride + s;
      const b1 = a1 + 1;
      indices.push(a0, a1, b0, b0, a1, b1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// The tornado. Nested shells + sub-vortices + a debris ring, all in one Group whose origin
// is on the ground at its own axis -- so `rotate` spins it in place.
export function tornadoFunnel({
  height = 92,
  topRadius = 21,
  waistRadius = 5.2,
  seed = 11,
} = {}) {
  const g = group();
  const rng = seededRandom(seed);

  // --- The shells ---------------------------------------------------------
  // Three, wound at DIFFERENT rates. Same rate on every layer and they turn as one solid
  // object again, which is the thing this whole model is trying not to look like.
  const shells = [
    { scale: 1.00, opacity: 0.72, turns: 1.35, ribs: 9,  ribDepth: 0.13, low: FUNNEL_DARK, high: FUNNEL_MID },
    { scale: 0.88, opacity: 0.55, turns: 2.10, ribs: 7,  ribDepth: 0.16, low: 0x3d424c,   high: FUNNEL_TOP },
    { scale: 1.14, opacity: 0.30, turns: 0.85, ribs: 12, ribDepth: 0.09, low: 0x5b6270,   high: 0xa5adba },
  ];

  shells.forEach((s, i) => {
    const geometry = helicalShell({
      height,
      topRadius: topRadius * s.scale,
      waistRadius: waistRadius * s.scale,
      ribs: s.ribs,
      ribDepth: s.ribDepth,
      turns: s.turns,
      colorLow: s.low,
      colorHigh: s.high,
      seed: seed + i * 7,
      // The outermost shell is the loose dust sheath, so it is the raggedest.
      wobble: i === 2 ? 0.1 : 0.06,
    });
    const m = mesh(geometry, standard({
      vertexColors: true,
      roughness: 0.95,
      metalness: 0,
      transparent: true,
      opacity: s.opacity,
      // DoubleSide here, unlike the cell's organelles: a funnel is a hollow sheet of cloud
      // and you are meant to see its far wall through the near one. That is what gives it
      // depth, and it is also why the opacities are low -- three DoubleSide shells is six
      // layers, and at higher alpha the stack turns into a solid grey pillar.
      side: THREE.DoubleSide,
      depthWrite: false,
      ...relief('stone', { seed: seed + i, repeat: 4, strength: 0.6 }),
    }));
    // No shadow. A 92ft column that casts one lays a black stripe right across the wheat
    // the low sun is there to light, and three transparent shells would each cast it.
    m.castShadow = false;
    m.receiveShadow = false;
    g.add(m);
  });

  // --- Sub-vortices -------------------------------------------------------
  // Thin ropes spiralling up the outside. These are the single strongest rotation cue in
  // the model: they are narrow and off-axis, so when the group turns they visibly sweep
  // around the column rather than staying put the way a symmetric surface does.
  const ropes = [];
  for (let v = 0; v < 2; v++) {
    const pts = [];
    const radii = [];
    const base = v * Math.PI + randomIn(rng, -0.4, 0.4);
    const STEPS = 16;
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      const y = t * height * 0.82;
      const rise = t ** 1.55;
      const profile = waistRadius + (topRadius - waistRadius) * rise;
      const a = base + t * Math.PI * 3.1;
      const rad = profile * 1.16;
      pts.push([Math.cos(a) * rad, y + 1.5, Math.sin(a) * rad]);
      // Fat at the bottom, tapering out to nothing as it is absorbed into the main
      // circulation near the top.
      radii.push(Math.max(0.25, (1 - t) * waistRadius * 0.42));
    }
    ropes.push(tube(pts, radii, 0x5d646f, { tubularSegments: 40, radialSegments: 8 }));
  }
  const ropeMesh = mergedMesh(ropes, {
    color: 0xffffff,
    roughness: 0.95,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  ropeMesh.castShadow = false;
  g.add(ropeMesh);

  // --- Debris ring --------------------------------------------------------
  // Individual chunks orbiting the base at assorted radii and heights. Chunks and not a
  // haze, deliberately: a soft cloud of dust is symmetric and vanishes the moment it
  // rotates, whereas thirty distinguishable objects going round are unmistakable.
  const chunks = [];
  const flare = waistRadius * 2.9;
  for (let i = 0; i < 34; i++) {
    const a = randomIn(rng, 0, Math.PI * 2);
    const rad = flare * randomIn(rng, 0.55, 1.5);
    const y = randomIn(rng, 0.6, height * 0.3);
    // Higher chunks sit further out -- material thrown from the base spirals outward as
    // it rises, and a straight cylinder of debris looks like a fence.
    const spread = 1 + (y / (height * 0.3)) * 0.5;
    const size = randomIn(rng, 0.5, 2.3);
    const kind = Math.floor(randomIn(rng, 0, 3));
    let geometry;
    if (kind === 0) geometry = new THREE.BoxGeometry(size * 2.4, size * 0.24, size * 0.7);
    else if (kind === 1) geometry = new THREE.BoxGeometry(size, size * 0.8, size * 0.3);
    else geometry = ball(size * 0.5, 6);
    geometry.rotateX(randomIn(rng, 0, Math.PI));
    geometry.rotateY(randomIn(rng, 0, Math.PI));
    geometry.rotateZ(randomIn(rng, 0, Math.PI));
    geometry.translate(Math.cos(a) * rad * spread, y, Math.sin(a) * rad * spread);
    chunks.push({ geometry, color: i % 4 === 0 ? TIMBER : DEBRIS_BROWN });
  }
  const debrisMesh = mergedMesh(chunks, { color: 0xffffff, roughness: 0.9 });
  debrisMesh.castShadow = false;
  g.add(debrisMesh);

  return g;
}

// ---------------------------------------------------------------------------
// 2. The storm above it
// ---------------------------------------------------------------------------

// The underside of the supercell: a broad dark cloud base with a lowered, rotating wall
// cloud where the funnel comes out of it.
//
// castShadow is OFF and that is not an optimisation. This thing is two hundred feet
// across and hangs over the whole world; casting a shadow would put every object in the
// world into flat darkness and cancel the low warm sun the entire theme is built around.
// It is the museum skylight's rule at landscape scale.
export function supercellBase({
  span = 190,
  thickness = 16,
  wallCloud = true,
  seed = 21,
} = {}) {
  const rng = seededRandom(seed);
  const list = [];
  // The base itself: a raft of overlapping flattened puffs, lower toward the middle.
  for (let i = 0; i < 52; i++) {
    const a = randomIn(rng, 0, Math.PI * 2), rad = Math.sqrt(rng()) * span * 0.5;
    list.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, y: randomIn(rng, 0, thickness * 0.6) + (rad / span) * thickness * 0.8, r: randomIn(rng, span * 0.09, span * 0.16) });
  }
  // The wall cloud: a lowered, roughly circular block hanging below the base, which is
  // where a tornado actually descends from. Without it the funnel appears to grow out of
  // a flat ceiling, and the single most recognisable piece of supercell structure is gone.
  if (wallCloud) for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 * 2.6, rad = span * (0.05 + (i / 22) * 0.12);
    list.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, y: -thickness * (0.78 - (i / 22) * 0.62), r: randomIn(rng, span * 0.05, span * 0.075) });
  }
  const dark = new THREE.Color(0x434b59), mid = new THREE.Color(0x667082), edge = new THREE.Color(0xa7b0bd), c = new THREE.Color();
  const cloud = billows(list, rng, {
    flatten: 0.46, detail: 7,
    tint: (x, y, z, n) => {
      const d = Math.hypot(x, z) / (span * 0.5), low = Math.max(0, -y / thickness);
      // Bands wound round the middle: a storm like this one turns, and its base shows it.
      const wind = Math.sin(Math.atan2(z, x) * 2 - d * 9) * 0.5 + 0.5;
      const t = Math.min(1, Math.max(0, d * 0.75 + (n - 1) * 0.5 + wind * 0.16 - low * 0.2));
      return t < 0.5 ? c.copy(dark).lerp(mid, t * 2) : c.copy(mid).lerp(edge, t * 2 - 1);
    },
  });
  // Lit a little from within. The sun is below this cloud and the ground is dark, so without it the
  // underside, which is the only side anybody sees, came out as a heap of black boulders.
  const m = mesh(cloud, standard({ vertexColors: true, roughness: 1, emissive: 0x3d4553, emissiveIntensity: 0.75 }));
  m.castShadow = false;
  m.receiveShadow = false;
  return group(m);
}

// A curtain of rain trailing out of the storm. Vertical streaks on a translucent sheet.
//
// `fog: false` on the material, for the reason Under the Sea's light shafts needed it:
// three.js fogs a fragment BEFORE blending, so a fogged translucent fragment adds the fog
// colour onto a background that is already the fog colour, and the far end of the sheet
// turns into a bright wall.
export function rainCurtain({ width = 60, height = 55, seed = 33 } = {}) {
  const g = group();
  const texture = canvasTexture(256, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const rng = seededRandom(seed);
    for (let i = 0; i < 260; i++) {
      const x = randomIn(rng, 0, w);
      const y = randomIn(rng, 0, h);
      const len = randomIn(rng, h * 0.08, h * 0.3);
      ctx.strokeStyle = `rgba(190,205,220,${randomIn(rng, 0.05, 0.22).toFixed(3)})`;
      ctx.lineWidth = randomIn(rng, 1, 2.6);
      ctx.beginPath();
      ctx.moveTo(x, y);
      // A slight lean, because rain under a storm is being driven sideways.
      ctx.lineTo(x + len * 0.16, y + len);
      ctx.stroke();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  const m = mesh(new THREE.PlaneGeometry(width, height), standard({
    color: RAIN,
    map: texture,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 1,
    fog: false,
  }), 0, height / 2, 0);
  m.castShadow = false;
  m.receiveShadow = false;
  g.add(m);
  return g;
}

// ---------------------------------------------------------------------------
// 3. The chase vehicle
// ---------------------------------------------------------------------------

// A modern storm-chase SUV: roof rack, instrument mast, hail guards over the glass.
//
// The cabin is a FRAME -- belt rail, pillars, roof panel -- with the glass hung outside
// it, not a solid box with windows drawn on. That is the trap every vehicle in New York
// hit: at any body width the glass panels end up inside the box and the greenhouse reads
// as a painted black slab.
export function chaseVehicle({ length = 15, width = 6.4, color = CHASE_BLUE } = {}) {
  const g = group();
  const paint = [], dark = [], bits = [];
  const r = 1.35, L = length, W = width, floor = 1.05, belt = 3.75, roof = 5.95;
  const mid = -L * 0.07;
  // Body: one rounded hull, with the hood falling toward the nose and the sides tucked under.
  paint.push({ geometry: rounded(W, belt - floor, L, 0.5, (v) => {
    const nose = Math.max(0, (v.z / L - 0.18) / 0.32);
    if (v.y > 0) v.y -= nose * nose * 0.55;
    v.x *= 1 - nose * nose * 0.09 - Math.max(0, -v.y) * 0.045;
  }).translate(0, (belt + floor) / 2, 0), color });
  // The glasshouse is one dark raked block, and the roof and pillars are the paint round it.
  const rake = (v) => { const t = (v.y + 1.2) / 2.4; v.x *= 1 - t * 0.13; if (v.z > 0) v.z -= t * 1.5; else v.z += t * 0.55; };
  const H = roof - belt + 0.3, cabin = L * 0.56;
  dark.push({ geometry: rounded(W * 0.95, H, cabin, 0.35, rake).translate(0, belt - 0.15 + H / 2, mid), color: 0x1c2630 });
  paint.push({ geometry: rounded(W * 0.86, 0.34, cabin - 1.9, 0.16).translate(0, roof + 0.06, mid - 0.42), color });
  for (const side of [-1, 1]) for (const z of [-0.47, -0.13, 0.17, 0.47]) {
    const top = new THREE.Vector3(side * W * 0.418, roof, mid + (z > 0.4 ? z * cabin - 1.55 : z < -0.4 ? z * cabin + 0.6 : z * cabin));
    const foot = new THREE.Vector3(side * W * 0.482, belt - 0.1, mid + z * cabin);
    const d = top.clone().sub(foot);
    const post = new THREE.BoxGeometry(0.14, d.length(), 0.32).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    const c = foot.add(top).multiplyScalar(0.5);
    paint.push({ geometry: post.translate(c.x, c.y, c.z), color });
  }
  // Hail guards: mesh over the side glass. The detail that says this one drives INTO the storm.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 13; i++) bits.push({ geometry: new THREE.BoxGeometry(0.05, 1.75, 0.05).rotateZ(side * 0.16).translate(side * (W * 0.468), 4.86, mid - cabin * 0.4 + i * cabin * 0.058), color: 0x8a929c });
    for (const y of [4.1, 4.75, 5.4]) bits.push({ geometry: new THREE.BoxGeometry(0.05, 0.06, cabin * 0.72).translate(side * (W * 0.482 - (y - 4.1) * 0.16), y, mid - cabin * 0.05), color: 0x8a929c });
    // Sill, arches, wheels, door seams, handles, lamps.
    bits.push({ geometry: rounded(0.5, 0.5, L * 0.46, 0.16).translate(side * (W / 2 - 0.12), floor + 0.12, 0), color: 0x20262d });
    for (const z of [L * 0.31, -L * 0.31]) {
      const arch = new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.24, 36).rotateZ(Math.PI / 2).translate(side * (W / 2 - 0.09), r + 0.05, z);
      dark.push({ geometry: arch, color: 0x14181d });
      wheel(bits, side * (W / 2 - 0.2), r, z, r, 0.86, side);
    }
    for (const z of [0.17, -0.13]) dark.push({ geometry: new THREE.BoxGeometry(0.03, 2, 0.05).translate(side * W * 0.497, 2.7, mid + z * cabin), color: 0x101418 });
    for (const z of [0.08, -0.22]) bits.push({ geometry: rounded(0.12, 0.12, 0.6, 0.05).translate(side * W * 0.503, 3.35, mid + z * cabin), color: 0x20262d });
    bits.push({ geometry: rounded(0.75, 0.5, 0.45, 0.14).translate(side * (W / 2 + 0.25), 4.15, mid + cabin * 0.4), color: 0x20262d });
  }
  bits.push({ geometry: rounded(W * 0.92, 0.75, 0.7, 0.25).translate(0, 1.35, L / 2 - 0.05), color: 0x20262d });
  bits.push({ geometry: rounded(W * 0.94, 0.75, 0.6, 0.25).translate(0, 1.35, -L / 2 + 0.05), color: 0x20262d });
  for (let i = 0; i < 5; i++) dark.push({ geometry: new THREE.BoxGeometry(W * 0.44, 0.09, 0.12).translate(0, 2.05 + i * 0.17, L / 2 - 0.03), color: 0x101418 });
  // Roof rack, light bar, instrument mast.
  for (const side of [-1, 1]) bits.push({ geometry: new THREE.CylinderGeometry(0.07, 0.07, cabin * 0.62, 12).rotateX(Math.PI / 2).translate(side * W * 0.36, roof + 0.5, mid - 0.5), color: STEEL });
  for (const z of [-0.28, -0.02, 0.2]) bits.push({ geometry: new THREE.CylinderGeometry(0.06, 0.06, W * 0.74, 12).rotateZ(Math.PI / 2).translate(0, roof + 0.5, mid - 0.5 + z * cabin), color: STEEL });
  bits.push({ geometry: rounded(W * 0.7, 0.2, 0.5, 0.08).translate(0, roof + 0.32, mid + cabin * 0.24), color: 0x14181d });
  const mastZ = mid - cabin * 0.36, mastTop = roof + 5.6;
  bits.push({ geometry: new THREE.CylinderGeometry(0.09, 0.14, 5.4, 16).translate(0, roof + 2.9, mastZ), color: 0xaab1b9 });
  bits.push({ geometry: new THREE.CylinderGeometry(0.05, 0.05, 2.4, 10).rotateZ(Math.PI / 2).translate(0, mastTop - 1.1, mastZ), color: 0xaab1b9 });
  // The white louvred shield round the thermometer.
  for (let i = 0; i < 6; i++) bits.push({ geometry: new THREE.CylinderGeometry(0.2, 0.32, 0.1, 24).translate(1.1, mastTop - 1.65 + i * 0.13, mastZ), color: 0xeef1f4 });
  bits.push({ geometry: new THREE.ConeGeometry(0.13, 0.7, 16).rotateX(Math.PI / 2).translate(-1.1, mastTop - 0.85, mastZ + 0.45), color: 0xeef1f4 });
  bits.push({ geometry: new THREE.BoxGeometry(0.05, 0.6, 0.7).translate(-1.1, mastTop - 0.85, mastZ - 0.6), color: 0xd8443c });
  bits.push({ geometry: new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8).rotateX(Math.PI / 2).translate(-1.1, mastTop - 0.85, mastZ), color: 0xaab1b9 });

  g.add(mergedMesh(paint, { roughness: 0.32, metalness: 0.18 }));
  g.add(mergedMesh(dark, { roughness: 0.14, metalness: 0.2 }));
  g.add(mergedMesh(bits, { roughness: 0.55, metalness: 0.2 }));
  const lamps = [];
  for (let i = -2; i <= 2; i++) lamps.push({ geometry: rounded(W * 0.12, 0.26, 0.42, 0.1).translate(i * W * 0.135, roof + 0.52, mid + cabin * 0.24), color: i % 2 ? 0xff9a2e : 0xffc24a });
  for (const side of [-1, 1]) {
    lamps.push({ geometry: rounded(0.95, 0.5, 0.3, 0.14).translate(side * W * 0.345, 2.42, L / 2 - 0.12), color: 0xfff3d6 });
    lamps.push({ geometry: rounded(0.4, 0.95, 0.2, 0.08).translate(side * W * 0.43, 2.95, -L / 2 + 0.04), color: 0xe23a2e });
  }
  g.add(mergedMesh(lamps, { roughness: 0.3, emissive: 0x6b5030, emissiveIntensity: 0.7 }));
  // A three-cup anemometer, turning: the one weather instrument a person recognises on sight.
  const cups = [];
  for (let i = 0; i < 3; i++) {
    const cup = new THREE.LatheGeometry([[0, 0], [0.16, 0.04], [0.27, 0.16], [0.31, 0.32], [0.28, 0.32], [0.22, 0.17], [0, 0.07]].map((q) => new THREE.Vector2(...q)), 24);
    cup.rotateX(Math.PI / 2).translate(1.05, 0, 0);
    const arm = new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8).rotateZ(Math.PI / 2).translate(0.45, 0, 0);
    for (const geometry of [cup, arm]) cups.push({ geometry: geometry.rotateY((i / 3) * Math.PI * 2), color: geometry === arm ? 0xaab1b9 : 0xf2f4f7 });
  }
  const rotor = mergedMesh(cups, { roughness: 0.5, side: THREE.DoubleSide });
  rotor.position.set(0, mastTop + 0.1, mastZ);
  g.add(rotor);
  g.userData.tick = { update(dt) { if (!reducedMotion()) rotor.rotation.y -= Math.min(dt, 0.1) * 6; } };
  return g;
}

// ---------------------------------------------------------------------------
// 4. The wrecked farmstead
// ---------------------------------------------------------------------------

// A farmhouse with its roof taken off and one wall gone. The damage is the model -- an
// intact house next to a tornado is scenery, a broken one is evidence.
// THE HALF THAT IS STILL STANDING IS WHAT MAKES IT A HOUSE.
//
// The first version tore all four walls evenly and came out as a ring of grey battlements
// -- unmistakably a ruined castle, not a farmhouse. Damage on its own carries no identity:
// with no gable, no roof pitch, no chimney and no windows there was nothing left for the
// eye to recognise, and the ragged tops were regular enough to read as crenellations.
//
// So one END is kept intact, complete with its gable triangle, its chimney and a lit
// window, and the storm side is torn off from there. A student reads the whole house from
// the surviving half and then sees where the rest went. That asymmetry is also how a real
// tornado damages a building -- it does not sand a house evenly down to a stump.
export function wreckedFarmhouse({ width = 22, depth = 16, wallH = 10, seed = 44 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const W = width, D = depth, ridge = wallH + 6.5;
  const siding = [], trim = [], timber = [], inside = [];
  // How high the walls still stand, along the house from the end that survived.
  const left = (x) => { const t = Math.max(0, ((x + W / 2) / W - 0.4) / 0.6); return wallH * Math.max(0.1, 1 - t ** 1.25); };
  // A torn edge: clapboards let go one course at a time, so it steps in and out along them.
  const torn = (x0, x1, step = 0.8) => {
    const line = [];
    for (let x = x1; x > x0; x -= step * randomIn(rng, 0.6, 1.4)) { const y = Math.max(0.6, left(x) + (left(x) < wallH ? randomIn(rng, -1, 0.5) : 0)); if (line.length) line.push([x, line.at(-1)[1]]); line.push([x, y]); }
    return line;
  };
  const frame = (x, y, w, h, z, side) => { // a sash window, in trim, round an opening
    const t = 0.28, at = (gx, gy, gw, gh, out = 0.16) => trim.push({ geometry: new THREE.BoxGeometry(gw, gh, 0.22).translate(gx, gy, z + side * out), color: 0xffffff });
    at(x + w / 2, y + h + t / 2, w + t * 2.6, t); at(x + w / 2, y - t / 2, w + t * 3, t, 0.24);
    at(x - t / 2, y + h / 2, t, h); at(x + w + t / 2, y + h / 2, t, h); at(x + w / 2, y + h / 2, w, 0.14, 0);
  };
  const glass = [];
  for (const side of [1, -1]) {
    const holes = [[-W / 2 + 2.2, 3.2, 2.5, 4], [-W / 2 + 6.6, 3.2, 2.5, 4]];
    const edge = torn(-W / 2, W / 2);
    siding.push({ geometry: cutBoard([[-W / 2, 0], [W / 2, 0], ...edge, [-W / 2, edge.at(-1)[1]]], holes, 0.45).translate(0, 0, side * (D / 2 - 0.22)), color: PAINT_WHITE });
    holes.forEach(([x, y, w, h], i) => { frame(x, y, w, h, side * D / 2, side); if (i === 0) glass.push(new THREE.BoxGeometry(w, h, 0.06).translate(x + w / 2, y + h / 2, side * (D / 2 - 0.22))); });
    for (let x = -W / 2 + W * 0.42; x < W / 2; x += 1.33) { // the studs inside, taller than the boards they lost
      const h = Math.min(wallH, left(x) + randomIn(rng, 0.4, 3));
      timber.push({ geometry: new THREE.BoxGeometry(0.16, h, 0.4).rotateZ(randomIn(rng, -0.05, 0.05)).translate(x, h / 2, side * (D / 2 - 0.65)), color: 0xc9a56c });
    }
    trim.push({ geometry: new THREE.BoxGeometry(0.5, wallH, 0.5).translate(-W / 2 + 0.2, wallH / 2, side * (D / 2 - 0.18)), color: 0xffffff });
  }
  // The surviving end, gable and all. A triangle on a rectangle is a house at any distance.
  const end = cutBoard([[-D / 2, 0], [D / 2, 0], [D / 2, wallH], [0, ridge], [-D / 2, wallH]], [[-4.6, 3.2, 2.5, 4], [2.1, 3.2, 2.5, 4], [-1.1, wallH + 0.6, 2.2, 3]], 0.45);
  siding.push({ geometry: end.rotateY(-Math.PI / 2).translate(-W / 2 + 0.22, 0, 0), color: PAINT_WHITE });
  const before = trim.length;
  frame(-4.6, 3.2, 2.5, 4, 0, 1); frame(2.1, 3.2, 2.5, 4, 0, 1); frame(-1.1, wallH + 0.6, 2.2, 3, 0, 1);
  for (const part of trim.slice(before)) part.geometry.rotateY(-Math.PI / 2).translate(-W / 2, 0, 0);
  glass.push(new THREE.BoxGeometry(0.06, 4, 2.5).translate(-W / 2 + 0.22, 5.2, -3.35), new THREE.BoxGeometry(0.06, 3, 2.2).translate(-W / 2 + 0.22, wallH + 2.1, 0));

  // Rooms: a floor, and the partition that used to divide them, with its wallpaper to the weather.
  timber.push({ geometry: new THREE.BoxGeometry(W - 0.4, 0.5, D - 0.4).translate(0, 0.25, 0), color: 0xa9804c });
  const part = cutBoard([[-D / 2 + 0.6, 0.5], [D / 2 - 0.6, 0.5], [D / 2 - 0.6, 8.6], [3.4, 9.2], [3.1, 7.7], [0.6, 8], [-1, 9.4], [-4, 8.8], [-D / 2 + 0.6, 9.6]], [[-2.2, 0.6, 3, 6.6]], 0.35).rotateY(Math.PI / 2);
  inside.push({ geometry: part.translate(-W / 2 + W * 0.46, 0, 0), color: 0x8fb39a });
  trim.push({ geometry: new THREE.BoxGeometry(0.5, 7, 0.3).translate(-W / 2 + W * 0.46, 3.9, 2.35), color: 0xffffff }, { geometry: new THREE.BoxGeometry(0.5, 7, 0.3).translate(-W / 2 + W * 0.46, 3.9, -0.95), color: 0xffffff }, { geometry: new THREE.BoxGeometry(0.5, 0.35, 3.6).translate(-W / 2 + W * 0.46, 7.4, 0.7), color: 0xffffff });

  // What is left of the roof: both slopes over the end that stood, torn off along their edge.
  const roof = [];
  const run = Math.hypot(D / 2 + 0.9, (6.5 * (D / 2 + 0.9)) / (D / 2)), angle = Math.atan2(6.5, D / 2);
  for (const side of [1, -1]) {
    const line = [];
    for (let y = 0; y < run; y += 0.9) { const x = -W / 2 + W * 0.44 + randomIn(rng, -1.2, 1.4); if (line.length) line.push([line.at(-1)[0], y]); line.push([x, y]); }
    const slope = cutBoard([[-W / 2 - 0.8, 0], ...line, [line.at(-1)[0], run], [-W / 2 - 0.8, run]], [], 0.35);
    const ex = new THREE.Vector3(1, 0, 0), es = new THREE.Vector3(0, -Math.sin(angle), side * Math.cos(angle));
    slope.applyMatrix4(new THREE.Matrix4().makeBasis(ex, es, new THREE.Vector3().crossVectors(ex, es)).setPosition(0, ridge + 0.2, 0));
    roof.push({ geometry: slope, color: 0x8a5a45 });
    for (let i = 0; i < 6; i++) { // rafters running on past where the roof stops
      const len = i < 3 ? run : run * randomIn(rng, 0.35, 0.8);
      const beam = new THREE.BoxGeometry(0.2, len, 0.45).translate(0, len / 2, 0);
      beam.applyMatrix4(new THREE.Matrix4().makeBasis(ex, es, new THREE.Vector3().crossVectors(ex, es)).setPosition(-W / 2 + W * 0.42 + i * 1.7, ridge - 0.25 - i * i * 0.12, 0));
      timber.push({ geometry: beam, color: 0xc9a56c });
    }
  }
  timber.push({ geometry: new THREE.BoxGeometry(W * 0.62, 0.6, 0.25).translate(-W / 2 + W * 0.31, ridge - 0.2, 0), color: 0xc9a56c });
  // Chimney.
  const brick = [{ geometry: new THREE.BoxGeometry(2.4, ridge + 2.6, 2.4).translate(-W / 2 + 3.4, (ridge + 2.6) / 2, -D / 4), color: 0x9a5b48 }, { geometry: new THREE.BoxGeometry(2.9, 0.45, 2.9).translate(-W / 2 + 3.4, ridge + 2.5, -D / 4), color: 0x7d4838 }];

  const side = boardMap('siding', seed), tiles = boardMap('shingles', seed + 1), bricks = boardMap('shingles', seed + 2);
  bricks.repeat.set(2 / 4, 2 / 4);
  g.add(mergedMesh(siding, { map: side, bumpMap: side, bumpScale: 0.8, roughness: 0.85 }));
  g.add(mergedMesh(roof, { map: tiles, bumpMap: tiles, bumpScale: 0.8, roughness: 0.95 }));
  g.add(mergedMesh(brick, { map: bricks, roughness: 0.95 }));
  g.add(mergedMesh([...trim, ...inside], { roughness: 0.8 }));
  g.add(mergedMesh(timber, { roughness: 0.9, ...relief('wood', { seed, repeat: 2, strength: 0.5 }) }));
  g.add(mergedMesh(glass.map((geometry) => ({ geometry, color: 0x26323d })), { roughness: 0.15, metalness: 0.1 }));
  return g;
}

// A barn, leaning but up. Red, because a red barn on gold wheat under a slate sky is the
// whole colour story of this world in one object.
export function prairieBarn({ width = 26, depth = 18, wallH = 12, lean = 0.06, seed = 51 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const W = width, D = depth, kneeX = W * 0.31, kneeY = wallH + 5.4, ridge = wallH + 8.4;
  const boards = [], trim = [], timber = [], roof = [];
  const outline = [[-W / 2, 0], [W / 2, 0], [W / 2, wallH], [kneeX, kneeY], [0, ridge], [-kneeX, kneeY], [-W / 2, wallH]];
  const DW = W * 0.36, DH = wallH * 0.72;
  for (const side of [1, -1]) {
    // A few boards already gone on the front, and the big door standing half open.
    const holes = side > 0 ? [[-DW / 2, 0.15, DW, DH], [-1.7, wallH + 1, 3.4, 3.6], [W * 0.34, 3, 0.8, 5.5]] : [];
    boards.push({ geometry: cutBoard(outline, holes, 0.4).translate(0, 0, side * (D / 2 - 0.2)), color: 0xc4513c });
    boards.push({ geometry: cutBoard([[-D / 2, 0], [D / 2, 0], [D / 2, wallH], [-D / 2, wallH]], [[-4, 4, 2.6, 2.8], [2, 4, 2.6, 2.8]], 0.4).rotateY(Math.PI / 2).translate(side * (W / 2 - 0.2), 0, 0), color: 0xc4513c });
  }
  const bar = (x0, y0, x1, y1, z, w = 0.45, color = 0xffffff) => {
    const l = Math.hypot(x1 - x0, y1 - y0);
    trim.push({ geometry: new THREE.BoxGeometry(l, w, 0.18).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, z), color });
  };
  for (const side of [1, -1]) {
    const z = side * (D / 2 + 0.06);
    for (const x of [-1, 1]) { bar(x * W / 2, 0, x * W / 2, wallH, z, 0.6); bar(x * W / 2, wallH, x * kneeX, kneeY, z); bar(x * kneeX, kneeY, 0, ridge, z); }
  }
  const front = D / 2 + 0.06;
  bar(-DW / 2, 0, -DW / 2, DH, front); bar(DW / 2, 0, DW / 2, DH, front);
  bar(-1.7, wallH + 1, 1.7, wallH + 1, front, 0.3); bar(-1.7, wallH + 4.6, 1.7, wallH + 4.6, front, 0.3); bar(-1.7, wallH + 1, -1.7, wallH + 4.6, front, 0.3); bar(1.7, wallH + 1, 1.7, wallH + 4.6, front, 0.3);
  // The sliding doors, on their rail, with the white crosses every painted barn has.
  timber.push({ geometry: new THREE.BoxGeometry(W * 0.86, 0.3, 0.35).translate(0, DH + 0.55, D / 2 + 0.3), color: STEEL });
  for (const [x, tilt] of [[-DW * 0.86, 0], [DW * 0.52, 0.05]]) {
    const w = DW / 2 + 0.3, from = trim.length;
    bar(-w / 2, 0.2, w / 2, DH - 0.2, 0.2, 0.3); bar(-w / 2, DH - 0.2, w / 2, 0.2, 0.2, 0.3);
    for (const [a, b, c, d] of [[-w / 2, 0.2, w / 2, 0.2], [-w / 2, DH - 0.2, w / 2, DH - 0.2], [-w / 2, 0, -w / 2, DH], [w / 2, 0, w / 2, DH]]) bar(a, b, c, d, 0.2, 0.4);
    const door = cutBoard([[-w / 2, 0], [w / 2, 0], [w / 2, DH], [-w / 2, DH]], [], 0.22);
    boards.push({ geometry: door, color: 0xad4634 });
    for (const piece of [door, ...trim.slice(from).map((q) => q.geometry)]) piece.translate(0, -DH, 0).rotateZ(tilt).translate(x, DH + 0.35, D / 2 + 0.34);
  }
  // Gambrel roof: two pitches a side, with a corner of it peeled away to the rafters.
  const slab = (x0, y0, x1, y1, torn) => {
    const l = Math.hypot(x1 - x0, y1 - y0), Z = D / 2 + 1;
    const line = [[-Z, 0], [Z, 0], [Z, l]];
    if (torn) line.push([-Z + 7.5, l], [-Z + 6.8, l * 0.72], [-Z + 4.6, l * 0.66], [-Z + 4.1, l * 0.35], [-Z + 1.6, l * 0.3], [-Z, l * 0.22]); else line.push([-Z, l]);
    const ez = new THREE.Vector3(0, 0, 1), es = new THREE.Vector3(x1 - x0, y1 - y0, 0).normalize();
    const m = new THREE.Matrix4().makeBasis(ez, es, new THREE.Vector3().crossVectors(ez, es));
    roof.push({ geometry: cutBoard(line, [], 0.32).applyMatrix4(m.clone().setPosition(x0, y0 + 0.15, 0)), color: 0x6f6a66 });
    for (let z = -D / 2 + 0.8; z < D / 2; z += 2.3) timber.push({ geometry: new THREE.BoxGeometry(0.22, l, 0.4).translate(0, l / 2, 0).applyMatrix4(m.clone().setPosition(x0, y0 - 0.2, z)), color: 0xb08d5c });
  };
  for (const side of [1, -1]) {
    slab(side * (W / 2 + 0.7), wallH - 0.75, side * kneeX, kneeY, side < 0);
    slab(side * (kneeX + 0.15), kneeY - 0.05, 0, ridge, false);
  }
  // Inside: a dark floor and the hay it was built to keep.
  timber.push({ geometry: new THREE.BoxGeometry(W - 0.9, 0.3, D - 0.9).translate(0, 0.15, 0), color: 0x6b5638 });
  for (let i = 0; i < 9; i++) timber.push({ geometry: rounded(3, 1.5, 1.7, 0.2).rotateY(randomIn(rng, -0.1, 0.1)).translate(-W / 2 + 3 + (i % 3) * 3.1, 1.05 + Math.floor(i / 3) * 1.5, -D / 2 + 2 + Math.floor(i / 3) * 0.3), color: 0xc7a650 });
  // Cupola and vane.
  trim.push({ geometry: new THREE.BoxGeometry(2, 1.9, 2).translate(0, ridge + 0.7, 0), color: 0xffffff }, { geometry: new THREE.ConeGeometry(1.95, 1.5, 4).rotateY(Math.PI / 4).translate(0, ridge + 2.4, 0), color: 0x6f6a66 });

  const planks = boardMap('boards', seed), tiles = boardMap('shingles', seed + 1);
  const all = [
    mergedMesh(boards, { map: planks, bumpMap: planks, bumpScale: 0.8, roughness: 0.9 }),
    mergedMesh(roof, { map: tiles, bumpMap: tiles, bumpScale: 0.8, roughness: 0.95 }),
    mergedMesh(trim, { roughness: 0.8 }),
    mergedMesh(timber, { roughness: 0.92, ...relief('wood', { seed, repeat: 2, strength: 0.5 }) }),
  ];
  // The lean is the lesson: a gentle push over, growing with height, rather than a building laid on its side.
  for (const m of all) {
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) - pos.getY(i) * Math.tan(lean));
    m.geometry.computeVertexNormals();
    g.add(m);
  }
  return g;
}

// A grain silo, dented. Corrugated, because a smooth cylinder at this size is a tin can.
export function grainSilo({ height = 24, radius = 5, seed = 61 } = {}) {
  const g = group();
  // One corrugated skin from the footing to the peak, so the silhouette itself is ribbed.
  const wall = [];
  const ribs = Math.round(height / 0.85), per = 6;
  for (let i = 0; i <= ribs * per; i++) wall.push(new THREE.Vector2(radius + Math.cos((i / per) * Math.PI * 2) * 0.1, (i / (ribs * per)) * height));
  const skin = new THREE.LatheGeometry(wall, 72);
  const pos = skin.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { // the side the storm hit is pushed in
    v.fromBufferAttribute(pos, i);
    const a = Math.atan2(v.z, v.x) - 2.4, away = Math.atan2(Math.sin(a), Math.cos(a));
    const dent = 1.35 * Math.exp(-((away / 0.42) ** 2) - (((v.y - height * 0.52) / (height * 0.16)) ** 2));
    const k = (Math.hypot(v.x, v.z) - dent) / Math.hypot(v.x, v.z);
    pos.setXYZ(i, v.x * k, v.y, v.z * k);
  }
  skin.computeVertexNormals();
  const parts = [{ geometry: skin, color: 0xc3c9d0 }];
  parts.push({ geometry: new THREE.LatheGeometry([[radius + 0.5, height - 0.15], [radius + 0.5, height + 0.05], [1.1, height + radius * 0.52], [1.1, height + radius * 0.52 + 0.5], [0, height + radius * 0.52 + 0.65]].map((q) => new THREE.Vector2(...q)), 48), color: 0xaab1b9 });
  for (let i = 0; i < 24; i++) { // standing seams on the roof
    const l = Math.hypot(radius - 0.6, radius * 0.52), a = (i / 24) * Math.PI * 2;
    parts.push({ geometry: new THREE.BoxGeometry(l, 0.14, 0.08).rotateZ(-Math.atan2(radius * 0.52, radius - 0.6)).translate((radius + 1.6) / 2, height + radius * 0.27, 0).rotateY(a), color: 0x98a0a9 });
  }
  parts.push({ geometry: new THREE.CylinderGeometry(radius + 0.45, radius + 0.55, 0.7, 48).translate(0, 0.35, 0), color: 0x9b9789 });
  for (const x of [-0.7, 0.7]) parts.push({ geometry: new THREE.CylinderGeometry(0.06, 0.06, height, 8).translate(x, height / 2, radius + 0.45), color: 0x7e868f });
  for (let y = 1; y < height; y += 1.1) parts.push({ geometry: new THREE.CylinderGeometry(0.045, 0.045, 1.4, 8).rotateZ(Math.PI / 2).translate(0, y, radius + 0.45), color: 0x7e868f });
  parts.push({ geometry: rounded(2.4, 3.4, 0.4, 0.12).translate(2.9, 3, radius * 0.82), color: 0x8a929b });
  g.add(mergedMesh(parts, { roughness: 0.5, metalness: 0.3 }));
  return g;
}

// The farm water-pump windmill: a lattice tower and a multi-blade fan. Iconic on the
// plains, and its fan is a second thing in the world that reads as spinning.
export function farmWindmill({ height = 26, blades = 16, seed = 71 } = {}) {
  const g = group();
  const parts = [];
  const baseW = 4.2;
  const topW = 1.1;

  // Four legs plus cross bracing. The bracing is what makes it a lattice tower rather
  // than four sticks.
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [lx, lz] of legs) {
    const geometry = new THREE.BoxGeometry(0.22, height, 0.22);
    const from = new THREE.Vector3(lx * baseW / 2, 0, lz * baseW / 2);
    const to = new THREE.Vector3(lx * topW / 2, height, lz * topW / 2);
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const dir = to.clone().sub(from);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(quat));
    geometry.translate(mid.x, mid.y, mid.z);
    parts.push({ geometry, color: STEEL });
  }
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    const y = t * height;
    const w = baseW + (topW - baseW) * t;
    for (const sz of [-1, 1]) {
      parts.push({ geometry: new THREE.BoxGeometry(w, 0.16, 0.16), position: [0, y, sz * w / 2], color: STEEL });
    }
    for (const sx of [-1, 1]) {
      parts.push({ geometry: new THREE.BoxGeometry(0.16, 0.16, w), position: [sx * w / 2, y, 0], color: STEEL });
    }
  }

  // The fan. Many narrow blades on a hub -- a four-blade fan is a different machine. It turns, and it
  // turns fast: this is a windmill with a tornado across the road.
  const hubY = height + 1.6, fan = [];
  parts.push({ geometry: rounded(0.8, 0.9, 1.9, 0.2).translate(0, hubY, -0.7), color: 0x7d858e });
  fan.push({ geometry: new THREE.CylinderGeometry(0.5, 0.5, 0.5, 24).rotateX(Math.PI / 2), color: 0x7d858e });
  for (let i = 0; i < blades; i++) {
    const blade = new THREE.CylinderGeometry(1.3, 1.3, 2.5, 6, 1, true, -0.32, 0.64).translate(0, 0, -1.3).rotateY(0.55);
    const pos = blade.attributes.position;
    for (let k = 0; k < pos.count; k++) pos.setX(k, pos.getX(k) * (0.7 + (pos.getY(k) + 1.25) * 0.2));
    fan.push({ geometry: blade.translate(0, 2.5, 0).rotateZ((i / blades) * Math.PI * 2), color: i % 8 ? 0xd3d8de : 0xc2564a });
  }
  for (const r of [1.5, 3]) fan.push({ geometry: new THREE.TorusGeometry(r, 0.05, 8, 48), color: 0x8a929b });
  for (let i = 0; i < 8; i++) fan.push({ geometry: new THREE.CylinderGeometry(0.05, 0.05, 3, 8).translate(0, 1.5, 0).rotateZ((i / 8) * Math.PI * 2), color: 0x8a929b });
  const rotor = mergedMesh(fan, { roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide });
  rotor.position.set(0, hubY, 0.45);
  g.add(rotor);
  g.userData.tick = { update(dt) { if (!reducedMotion()) rotor.rotation.z -= Math.min(dt, 0.1) * 5; } };
  // Tail vane.
  const tail = cutBoard([[-6.2, -1.3], [-3.2, -0.6], [-3.2, 0.6], [-6.2, 1.3], [-5.6, 0]], [], 0.1).rotateY(-Math.PI / 2);
  parts.push({ geometry: tail.translate(0, hubY, 0), color: 0xc2564a }, { geometry: new THREE.CylinderGeometry(0.09, 0.09, 3, 10).rotateX(Math.PI / 2).translate(0, hubY, -2.4), color: STEEL });

  const m = mergedMesh(parts, {
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.42,
    ...relief('metal', { seed, repeat: 4, strength: 0.5 }),
  });
  g.add(m);
  return g;
}

// ---------------------------------------------------------------------------
// 5. The Doppler radar truck
// ---------------------------------------------------------------------------

// A flatbed with a parabolic dish on a turntable -- the thing that actually measures a
// tornado's wind speed, and therefore the object in this world that has the strongest
// claim to being the science.
//
// The dish is a SHALLOW cap opening toward the storm. Mars's relay dish is the cautionary
// tale: too deep a sweep is a bowl whose convex back reads as a solid ball on a stick, and
// a cap is authored around its sphere's pole, so the sphere centre has to be offset by
// exactly the radius or the dish floats clear of the mast it is bolted to.
export function dopplerTruck({ length = 18, width = 7, dishRadius = 6 } = {}) {
  const g = group();
  const parts = [], glass = [];
  const L = length, W = width, r = 1.5, deck = 3.2;
  // Frame and flatbed.
  parts.push({ geometry: new THREE.BoxGeometry(W * 0.4, 0.8, L * 0.96).translate(0, 2, 0), color: 0x2a3038 });
  parts.push({ geometry: rounded(W, 0.6, L * 0.68, 0.12).translate(0, deck - 0.2, -L * 0.16), color: 0x4a545f });
  // Cab over the front axle: one rounded box, its windscreen raked, with a dark band of glass.
  const cabL = L * 0.27, cabZ = L / 2 - cabL / 2;
  const lean = (v) => { if (v.z > 0 && v.y > 0) v.z -= v.y * 0.35; v.x *= 1 - Math.max(0, v.y) * 0.03; };
  parts.push({ geometry: rounded(W * 0.96, 5.2, cabL, 0.4, lean).translate(0, 4.3, cabZ), color: 0xe9ecef });
  glass.push({ geometry: rounded(W * 0.975, 1.7, cabL * 0.62, 0.3, (v) => { if (v.z > 0) v.z -= (v.y + 0.85) * 0.35; v.x *= 0.985 - (v.y + 0.85) * 0.02; }).translate(0, 5.4, cabZ + cabL * 0.17), color: 0x18222c });
  parts.push({ geometry: new THREE.BoxGeometry(W * 0.98, 0.35, cabL * 1.005).translate(0, 3.6, cabZ), color: 0x2f6fae });
  parts.push({ geometry: rounded(W * 0.98, 0.8, 0.6, 0.2).translate(0, 1.7, L / 2), color: 0x2a3038 });
  for (const side of [-1, 1]) {
    for (const z of [L * 0.35, -L * 0.2, -L * 0.38]) { glass.push({ geometry: new THREE.CylinderGeometry(r * 1.16, r * 1.16, 0.2, 32).rotateZ(Math.PI / 2).translate(side * (W / 2 - 0.12), r + 0.1, z), color: 0x12161b }); wheel(parts, side * (W / 2 - 0.25), r, z, r, 0.95, side); }
    parts.push({ geometry: rounded(0.3, 1.1, 0.5, 0.1).translate(side * (W / 2 + 0.45), 5.2, L / 2 - 0.7), color: 0x2a3038 });
    // Outriggers, down: the legs that steady it while the dish turns.
    for (const z of [-L * 0.29, L * 0.04]) {
      parts.push({ geometry: new THREE.BoxGeometry(2.4, 0.35, 0.5).translate(side * (W / 2 + 0.9), 2.5, z), color: 0xd8a33c });
      parts.push({ geometry: new THREE.CylinderGeometry(0.17, 0.17, 2.3, 16).translate(side * (W / 2 + 2), 1.4, z), color: 0xc3c9d0 });
      parts.push({ geometry: new THREE.CylinderGeometry(0.75, 0.85, 0.22, 24).translate(side * (W / 2 + 2), 0.13, z), color: 0x2a3038 });
    }
  }
  // The equipment cabin behind the driver, and the pedestal.
  parts.push({ geometry: rounded(W * 0.86, 3.4, L * 0.17, 0.16).translate(0, deck + 1.8, L * 0.12), color: 0xd3d8de });
  for (let i = 0; i < 5; i++) glass.push({ geometry: new THREE.BoxGeometry(W * 0.87, 0.1, 1.6).translate(0, deck + 1.3 + i * 0.28, L * 0.12), color: 0x4a545f });
  const dz = -L * 0.22, pivot = deck + 3.4;
  parts.push({ geometry: new THREE.LatheGeometry([[0, 0], [1.9, 0], [1.9, 0.5], [1.2, 0.8], [0.9, 1.9], [0, 1.9]].map((q) => new THREE.Vector2(...q)), 40).translate(0, deck, dz), color: 0x7d858e });
  g.add(mergedMesh(parts, { roughness: 0.45, metalness: 0.18 }));
  g.add(mergedMesh(glass, { roughness: 0.2, metalness: 0.15 }));

  // The antenna. It looks FORWARD, over the cab at the storm, and sweeps across it and back.
  const R = dishRadius, ant = [];
  const deep = R * 0.27, front = [], N = 14;
  for (let i = 0; i <= N; i++) front.push(new THREE.Vector2((i / N) * R, deep * (i / N) ** 2));
  const curve = [...front.map((q) => new THREE.Vector2(q.x, q.y - 0.16)), new THREE.Vector2(R + 0.1, deep - 0.05), new THREE.Vector2(R + 0.1, deep + 0.08), ...front.slice().reverse()];
  const aim = (geometry, color) => ant.push({ geometry: geometry.rotateX(Math.PI / 2 - 0.2), color }); // opens toward +Z and 11 degrees up
  aim(new THREE.LatheGeometry(curve, 64), 0xe9ecef);
  for (let i = 0; i < 12; i++) aim(new THREE.BoxGeometry(0.1, 0.5, R * 0.9).translate(0, 0, R * 0.47).rotateX(-0.2).translate(0, -0.05, 0).rotateY((i / 12) * Math.PI * 2), 0x9aa3ad);
  aim(new THREE.CylinderGeometry(1.1, 0.8, 1.3, 24).translate(0, -0.75, 0), 0x7d858e);
  const focus = (R * R) / (4 * deep);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2, from = new THREE.Vector3(Math.cos(a) * R * 0.8, deep * 0.64, Math.sin(a) * R * 0.8), to = new THREE.Vector3(0, focus * 0.92, 0), d = to.clone().sub(from);
    aim(new THREE.CylinderGeometry(0.07, 0.07, d.length(), 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...from.add(to).multiplyScalar(0.5).toArray()), 0xaab1b9);
  }
  aim(new THREE.CylinderGeometry(0.3, 0.45, 0.9, 20).translate(0, focus * 0.95, 0), 0x2a3038);
  ant.push({ geometry: new THREE.CylinderGeometry(0.8, 0.9, 2.2, 28).translate(0, -0.9, -1.6), color: 0x7d858e }, { geometry: rounded(2.6, 1, 1.5, 0.2).translate(0, 0, -1.4), color: 0x7d858e });
  const antenna = mergedMesh(ant, { roughness: 0.5, metalness: 0.12 });
  antenna.position.set(0, pivot + R * 0.55, dz);
  g.add(antenna);
  parts.length = 0;
  g.add(mesh(new THREE.CylinderGeometry(0.75, 0.85, R * 0.55 + 0.4, 28), standard({ color: 0x7d858e, roughness: 0.5 }), 0, pivot - 1.4 + R * 0.275, dz - 1.6));
  let time = 0;
  g.userData.tick = { update(dt) { if (!reducedMotion()) { time += Math.min(dt, 0.1); antenna.rotation.y = Math.sin(time * 0.5) * 0.7; } } };
  return g;
}

// A deployable ground probe -- the squat armoured pod chasers leave in a tornado's path to
// measure pressure from inside it. Low, heavy and finned so the wind pushes it DOWN.
export function stormProbe({ radius = 2.2, height = 1.6 } = {}) {
  const g = group();
  const parts = [];
  parts.push({ geometry: new THREE.CylinderGeometry(radius, radius * 1.25, height, 16), position: [0, height / 2, 0], color: 0xd8a33c });
  const cap = new THREE.SphereGeometry(radius, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.scale(1, 0.42, 1);
  cap.translate(0, height, 0);
  parts.push({ geometry: cap, color: 0xd8a33c });
  // Fins.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const geometry = new THREE.BoxGeometry(radius * 1.1, 0.28, 0.2);
    geometry.translate(radius * 0.9, height * 0.28, 0);
    geometry.rotateY(a);
    parts.push({ geometry, color: 0x3a424c });
  }
  // Instrument stub on top.
  parts.push({ geometry: new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8), position: [0, height + 0.55, 0], color: STEEL });

  g.add(mergedMesh(parts, { color: 0xffffff, roughness: 0.6, metalness: 0.3 }));
  return g;
}

// ---------------------------------------------------------------------------
// Landscape and damage
// ---------------------------------------------------------------------------

// A patch of standing wheat. Many thin blades merged to one mesh -- the Park's flower beds'
// lesson: anything placed by the hundred must be one draw call.
export function wheatPatch({ radius = 9, count = 130, height = 3.2, seed = 81 } = {}) {
  const rng = seededRandom(seed);
  // Standing wheat is a mass with a lit top, not separate poles. So a clump of thirty stalks, ears and all,
  // is painted once and planted on crossed cards: many times the crop for a fraction of the triangles.
  const map = canvasTexture(512, 384, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const back = i < 18, x = randomIn(rng, 16, w - 40), top = randomIn(rng, h * 0.05, h * (back ? 0.26 : 0.2)), bend = randomIn(rng, 10, 34);
      const tone = (a) => (back ? `rgb(${150 + a},${116 + a},${48 + a * 0.5})` : `rgb(${204 + a},${166 + a},${78 + a * 0.6})`), jitter = rng() * 24;
      ctx.strokeStyle = tone(jitter - 22); ctx.lineWidth = randomIn(rng, 2.4, 3.8);
      ctx.beginPath(); ctx.moveTo(x, h); ctx.quadraticCurveTo(x, h * 0.5, x + bend, top + 46); ctx.stroke();
      if (i % 3 === 0) { ctx.beginPath(); ctx.moveTo(x + 1, h * 0.62); ctx.quadraticCurveTo(x + 24, h * 0.42, x + 46, h * 0.58); ctx.stroke(); }
      for (let k = 0; k < 8; k++) { // the ear: paired grains, and the beard above them
        const t = k / 7, ex = x + bend + t * 11, ey = top + 48 - t * 46;
        ctx.fillStyle = tone(jitter - 6 + (k % 2) * 14);
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(ex + s * 4.2, ey, 3.8, 6.8, s * 0.5 + 0.2, 0, 7); ctx.fill(); }
        ctx.strokeStyle = tone(jitter + 8); ctx.lineWidth = 1.5;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(ex + s * 4, ey); ctx.lineTo(ex + s * 12 + 5, ey - 19); ctx.stroke(); }
      }
    }
  });
  const pos = [], nor = [], uv = [], col = [], index = [], c = new THREE.Color();
  const cards = Math.round(count * 0.5 + radius * radius * 0.35);
  for (let i = 0; i < cards; i++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * radius, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const turn = rng() * Math.PI, w = randomIn(rng, 2, 3), h = height * randomIn(rng, 0.86, 1.18), flip = rng() > 0.5;
    const dx = Math.cos(turn) * w / 2, dz = Math.sin(turn) * w / 2, lean = h * 0.1, shade = randomIn(rng, 0.8, 1.08);
    // Both faces of the card, each with its normals up: the crop is lit from the sky whichever side is seen.
    for (const face of [1, -1]) {
      const at = pos.length / 3;
      for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
        pos.push(x + dx * s * face + t * lean, t * h, z + dz * s * face);
        nor.push(0, 1, 0);
        uv.push(((s * face * (flip ? -1 : 1)) + 1) / 2, t);
        c.setScalar(shade * (0.5 + t * 0.5)); // dark down in the crop
        col.push(c.r, c.g, c.b);
      }
      index.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  const m = mesh(g, standard({ map, vertexColors: true, alphaTest: 0.4, roughness: 0.9 }));
  m.castShadow = false;
  return group(m);
}

// Scattered wreckage: planks, sheet metal, a wheel, fence pickets.
export function debrisField({ radius = 12, count = 26, seed = 91 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = randomIn(rng, 0, Math.PI * 2);
    const rad = Math.sqrt(randomIn(rng, 0, 1)) * radius;
    const kind = Math.floor(randomIn(rng, 0, 4));
    let geometry;
    let color = TIMBER;
    if (kind === 0) {
      geometry = new THREE.BoxGeometry(randomIn(rng, 3, 8), 0.22, 0.7);
    } else if (kind === 1) {
      geometry = new THREE.BoxGeometry(randomIn(rng, 2.5, 5), 0.1, randomIn(rng, 2, 4));
      color = 0x9aa1a9;                                  // sheet metal
    } else if (kind === 2) {
      geometry = new THREE.TorusGeometry(0.72, 0.28, 14, 30).rotateX(Math.PI / 2 + randomIn(rng, -0.3, 0.3)).translate(0, 0.15, 0);
      color = TYRE;
    } else {
      geometry = new THREE.BoxGeometry(randomIn(rng, 1.8, 3.6), 0.14, 0.42);
      color = PAINT_WHITE;
    }
    // Lying at all angles, and mostly LYING -- debris after a tornado is flat on the
    // ground, not standing up.
    geometry.rotateY(randomIn(rng, 0, Math.PI * 2));
    geometry.rotateZ(randomIn(rng, -0.5, 0.5));
    geometry.translate(Math.cos(a) * rad, randomIn(rng, 0.1, 0.6), Math.sin(a) * rad);
    parts.push({ geometry, color });
  }
  g.add(mergedMesh(parts, { color: 0xffffff, roughness: 0.9, ...relief('wood', { seed, repeat: 3, strength: 0.5 }) }));
  return g;
}

// A power pole, upright or snapped. `broken` shears it partway up and drops the top.
// `wire` hangs two cables from its crossarm along +X: a number is the way to the next pole, and 'down'
// lets them fall to the ground, which is what they do when the next pole has gone.
export function powerPole({ height = 20, broken = false, seed = 101, wire = null } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const parts = [];
  const breakAt = broken ? height * randomIn(rng, 0.35, 0.6) : height;

  parts.push({
    geometry: new THREE.CylinderGeometry(0.32, 0.42, breakAt, 10),
    position: [0, breakAt / 2, 0],
    color: 0x6b5a44,
  });

  if (broken) {
    // The top, lying on the ground beside the stump with its crossarm still on it.
    const fallen = height - breakAt;
    const geometry = new THREE.CylinderGeometry(0.28, 0.32, fallen, 10);
    geometry.rotateZ(Math.PI / 2 - 0.12);
    geometry.translate(fallen / 2 + 1.2, 0.4, randomIn(rng, -1.5, 1.5));
    parts.push({ geometry, color: 0x6b5a44 });
    parts.push({
      geometry: new THREE.BoxGeometry(0.35, 0.35, 6),
      position: [fallen * 0.85, 0.7, 0],
      color: 0x6b5a44,
    });
  } else {
    parts.push({ geometry: new THREE.BoxGeometry(0.35, 0.35, 7), position: [0, height - 1.4, 0], color: 0x6b5a44 });
    for (const sz of [-1, 1]) {
      parts.push({ geometry: new THREE.CylinderGeometry(0.12, 0.2, 0.55, 16), position: [0, height - 0.95, sz * 2.9], color: 0x8fa3b4 });
      parts.push({ geometry: new THREE.BoxGeometry(0.14, 0.14, 3.3).rotateX(sz * 0.75), position: [0, height - 2.5, sz * 1.25], color: 0x6b5a44 });
      if (wire) {
        const span = wire === 'down' ? height * 0.95 : wire, line = [];
        for (let k = 0; k <= 8; k++) { const t = k / 8; line.push([t * span, wire === 'down' ? Math.max(0.12, (height - 0.7) * (1 - t) ** 1.9) : height - 0.7 - Math.sin(t * Math.PI) * 1.6, sz * 2.9 + (wire === 'down' ? Math.sin(t * 5 + sz) * t * 1.6 : 0)]); }
        parts.push(tube(line, line.map(() => 0.05), 0x22262b, { tubularSegments: 40, radialSegments: 6 }));
      }
    }
  }

  g.add(mergedMesh(parts, { color: 0xffffff, roughness: 0.92, ...relief('bark', { seed, repeat: 4, strength: 0.7 }) }));
  return g;
}

// A round hay bale. Cheap, and half a dozen of them scattered across the wheat is what
// makes the field read as farmed rather than as wild grass.
export function hayBale({ radius = 2.4, width = 3.2, seed = 111 } = {}) {
  const rng = seededRandom(seed);
  // Straw wound round and round: long streaks on the outside, a spiral on each end.
  const wound = canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c9a855'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { const v = rng(); ctx.strokeStyle = `rgba(${v > 0.5 ? '240,214,140' : '112,84,34'},${0.15 + rng() * 0.35})`; ctx.lineWidth = 1 + rng() * 1.6; const x = rng() * w, y = rng() * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20 + rng() * 70, y + (rng() - 0.5) * 9); ctx.stroke(); }
    for (let i = 1; i < 9; i++) { ctx.fillStyle = 'rgba(86,72,40,0.45)'; ctx.fillRect(0, (i / 9) * h, w, 1.6); } // the twine
  });
  const spiral = canvasTexture(384, 384, (ctx, w) => {
    ctx.fillStyle = '#b8964a'; ctx.fillRect(0, 0, w, w);
    for (let k = 0; k < 3400; k++) { const t = rng() * 13, a = t * Math.PI * 2, d = (t / 13) * w * 0.5 + (rng() - 0.5) * 7, l = 0.06 + rng() * 0.12; ctx.strokeStyle = `rgba(${rng() > 0.45 ? '236,206,128' : '92,68,28'},${0.2 + rng() * 0.4})`; ctx.lineWidth = 1 + rng() * 1.6; ctx.beginPath(); ctx.arc(w / 2, w / 2, Math.max(1, d), a, a + l); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(70,50,20,0.55)'; ctx.lineWidth = 3; ctx.beginPath();
    for (let t = 0; t < 13; t += 0.02) { const a = t * Math.PI * 2, d = (t / 13) * w * 0.5; ctx.lineTo(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d); }
    ctx.stroke();
  });
  wound.wrapS = THREE.RepeatWrapping;
  wound.repeat.set(3, 1);
  const e = 0.22, hw = width / 2;
  const roll = new THREE.LatheGeometry([[radius - e, -hw], [radius - e * 0.3, -hw + e * 0.3], [radius, -hw + e], [radius * 1.012, 0], [radius, hw - e], [radius - e * 0.3, hw - e * 0.3], [radius - e, hw]].map((q) => new THREE.Vector2(...q)), 56);
  const ends = [1, -1].map((s) => new THREE.CircleGeometry(radius - e, 48).rotateX(-s * Math.PI / 2).translate(0, s * hw, 0));
  const lay = (x) => x.rotateZ(Math.PI / 2).translate(0, radius * 0.985, 0);
  return group(
    mesh(lay(roll), standard({ map: wound, bumpMap: wound, bumpScale: 1.2, roughness: 1 })),
    mergedMesh(ends.map((geometry) => ({ geometry: lay(geometry), color: 0xffffff })), { map: spiral, bumpMap: spiral, bumpScale: 1.2, roughness: 1 }),
  );
}

// A snapped tree -- trunk standing, crown gone, remaining branches all swept one way.
// The sweep is the point: it records which way the wind went.
export function snappedTree({ height = 14, seed = 121 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const parts = [];
  const trunkH = height * randomIn(rng, 0.5, 0.72);
  parts.push({
    geometry: new THREE.CylinderGeometry(0.5, 0.95, trunkH, 12),
    position: [0, trunkH / 2, 0],
    color: 0x5c4a36,
  });
  // A splintered top rather than a flat cut.
  for (let i = 0; i < 5; i++) {
    const a = randomIn(rng, 0, Math.PI * 2);
    const geometry = new THREE.ConeGeometry(0.22, randomIn(rng, 1, 2.6), 5);
    geometry.translate(Math.cos(a) * 0.3, trunkH + 0.8, Math.sin(a) * 0.3);
    parts.push({ geometry, color: 0x8a7452 });
  }
  for (let i = 0; i < 4; i++) {
    const y = trunkH * randomIn(rng, 0.35, 0.85);
    const len = randomIn(rng, 2.5, 5);
    const geometry = new THREE.CylinderGeometry(0.14, 0.26, len, 7);
    geometry.rotateZ(Math.PI / 2);
    geometry.translate(len / 2, 0, 0);
    // Every branch swept the same way.
    geometry.rotateZ(randomIn(rng, -0.35, 0.05));
    geometry.rotateY(randomIn(rng, -0.6, 0.6));
    geometry.translate(0, y, 0);
    parts.push({ geometry, color: 0x5c4a36 });
  }
  g.add(mergedMesh(parts, { color: 0xffffff, roughness: 0.92, ...relief('bark', { seed, repeat: 4, strength: 0.8 }) }));
  return g;
}

// ---------------------------------------------------------------------------
// The EF scale board
// ---------------------------------------------------------------------------

// A chart, not a model -- the same split Fantastic Voyage draws between organs you walk
// round and systems you read. Wind speed against damage is a RELATIONSHIP, and no amount
// of walking around a funnel shows it.
export function efScaleBoard({ width = 11, postHeight = 3.6, highlight = 4 } = {}) {
  const g = group();
  const height = width * 0.72;

  const ROWS = [
    ['EF0', '65–85 mph', 'Branches broken, shingles off'],
    ['EF1', '86–110 mph', 'Roofs stripped, mobile homes pushed'],
    ['EF2', '111–135 mph', 'Roofs gone, large trees snapped'],
    ['EF3', '136–165 mph', 'Whole storeys destroyed, trains overturned'],
    ['EF4', '166–200 mph', 'Well-built houses levelled, cars thrown'],
    ['EF5', 'over 200 mph', 'Houses swept away, steel structures bent'],
  ];

  const texture = canvasTexture(1024, 736, (ctx, w, h) => {
    ctx.fillStyle = '#f3efe4';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#232a33';
    ctx.fillRect(0, 0, w, 104);
    ctx.fillStyle = '#f3efe4';
    ctx.font = 'bold 54px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('THE ENHANCED FUJITA SCALE', 34, 70);

    const top = 128;
    const rowH = (h - top - 34) / ROWS.length;
    ROWS.forEach((row, i) => {
      const y = top + i * rowH;
      const isHere = i === highlight;
      // The banding is doing real work: six rows of identical cream is a table nobody
      // reads, and the highlighted row is what connects the chart to the funnel outside.
      ctx.fillStyle = isHere ? '#d8452f' : (i % 2 ? '#e6e0d2' : '#efe9dc');
      ctx.fillRect(24, y, w - 48, rowH - 6);

      ctx.fillStyle = isHere ? '#fff3ee' : '#2b3038';
      ctx.font = 'bold 46px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(row[0], 44, y + rowH * 0.62);
      ctx.font = 'bold 34px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(row[1], 150, y + rowH * 0.62);
      ctx.font = '30px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(row[2], 380, y + rowH * 0.62);

      if (isHere) {
        ctx.font = 'bold 28px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('◀ THIS ONE', w - 200, y + rowH * 0.62);
      }
    });
  });

  const panel = signPanel(width, height, texture, { emissive: 0x6b6252, emissiveIntensity: 0.22 });
  panel.position.y = postHeight + height / 2;
  g.add(panel);

  // A solid dark backing board. A big flat panel seen from behind is a black slab, which
  // is what anatomyChart() puts a backing on for and what the Mars cabinet taught.
  const back = box(width * 1.03, height * 1.03, 0.3, standard({ color: 0x2b3038, roughness: 0.85 }),
    0, postHeight + height / 2, -0.18);
  g.add(back);

  // Posts OUTSIDE the panel, not inset. An activity board's text is left-aligned and starts
  // a few inches in, so an inset post stands in front of the first character of every line.
  const postMat = standard({ color: 0x3b424b, roughness: 0.7, metalness: 0.3 });
  for (const sx of [-1, 1]) {
    g.add(cyl(0.19, 0.24, postHeight + height * 0.5, postMat, sx * (width * 0.53), (postHeight + height * 0.5) / 2, -0.18));
  }
  return g;
}
