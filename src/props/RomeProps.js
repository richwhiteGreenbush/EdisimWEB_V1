import * as THREE from 'three';
import {
  standard, mesh, group, mergedMesh, relief, canvasTexture, signPanel, taperedTube, seededRandom, randomIn,
} from '../PropKit.js';
import { solidLoft, mergeParts, tintGeometry, smoothNoise3, extrudeOutline, revolve, put } from './LoftKit.js';
import { wallTile, plasterTile, column, masonryMesh, partsMesh, ovalBowl, plate, holedWall, archPoints } from './Masonry.js';
import { reducedMotion } from '../Settings.js';

// The Flavian Amphitheatre -- the Colosseum -- and the corner of imperial Rome around it.
//
// SCALE. The real building is 615ft by 510ft and 157ft tall, which does not fit inside
// this app at all: WORLD_BOUND_RADIUS is 195ft, so a full-size Colosseum would be a wall
// the student could never walk around and never see whole. Everything here is therefore
// built at ROME = 1/3, the same compromise Ancient Egypt makes at 1/5, and the placards
// state the real dimensions so the reduction teaches rather than misleads.
//
// One number was chosen against the student rather than against the building: the ground
// arcade's arches come out about 8ft tall and 4.7ft wide, which a 5ft person walks through
// comfortably. That ratio (a person a little over half the height of the opening) is very
// close to the real one, so the arcade reads correctly even though the building does not.
//
// House rules: feet at scale 1, origin at base centre, fresh materials per call,
// seededRandom never Math.random. See PropKit.js.

const TRAVERTINE = 0xd8cbaa;
const TRAVERTINE_LIGHT = 0xe4d9bd;
const TRAVERTINE_SHADE = 0xbaac8c;
const TRAVERTINE_DARK = 0x9c8e70;
const TUFA = 0xa89878;
const BRICK = 0x9c6a4e;
const BRICK_DARK = 0x82563e;
const MARBLE = 0xe6e0d2;

// ---------------------------------------------------------------------------
// Local geometry helpers
// ---------------------------------------------------------------------------

// mergeColored applies a part's rotation as rotateX -> rotateY -> rotateZ, in that fixed
// order, and offers no way to compose two rotations about different axes in the order a
// caller wants. Everything in an arcade needs exactly that: a voussoir is rotated about Z
// to sit in its arch ring, and then the whole arch is swung about Y to face out of an
// elliptical wall. Doing it through the part fields applies the swing FIRST and produces a
// starburst of blocks flung off the building.
//
// So the arcade bakes a full Matrix4 into the geometry itself and hands mergeColored a
// part with no rotation at all -- the same escape hatch ParkProps.gooseSolid() uses, and
// for the same reason.
function xformed(geometry, color, matrix) {
  const g = geometry.clone();
  g.applyMatrix4(matrix);
  geometry.dispose();
  return { geometry: g, color };
}

// world = translate * rotateY(yaw) -- the frame of one bay in a curved wall.
function bayFrame(x, y, z, yaw) {
  return new THREE.Matrix4()
    .makeTranslation(x, y, z)
    .multiply(new THREE.Matrix4().makeRotationY(yaw));
}

// One bay of an arcade: a slab with a round-headed opening through it, and a raised ring round the head.
// One slab rather than piers, blocks and a filler, so there is nothing between them to gap.
function archBay(width, height, radius, spring, depth, ring = 0) {
  const n = 12;
  const out = [holedWall(width, height, depth, [{ w: radius * 2, h: spring, rise: radius }], n)];
  if (ring) {
    const arc = (r) => archPoints(r, r, n).map(([x, y]) => [x, y + spring]);
    out.push(plate([...arc(radius + ring), ...arc(radius).reverse()], ring * 0.5).translate(0, 0, depth / 2 + ring * 0.25));
  }
  return out;
}

// Points evenly spaced BY ARC LENGTH round an ellipse, with the outward normal at each.
//
// Even steps in the parametric angle are not even steps along the curve -- on this
// ellipse they bunch the bays at the ends of the long axis and stretch them at the sides,
// which on a building whose whole signature is eighty identical arches is the first thing
// anyone would notice. Cheap to do properly: walk a fine table once, then resample it.
function ellipseStations(a, b, count, samples = 2048) {
  const cum = [0];
  let total = 0;
  let px = a;
  let pz = 0;
  for (let i = 1; i <= samples; i++) {
    const t = (i / samples) * Math.PI * 2;
    const x = Math.cos(t) * a;
    const z = Math.sin(t) * b;
    total += Math.hypot(x - px, z - pz);
    cum.push(total);
    px = x;
    pz = z;
  }
  const stations = [];
  let cursor = 0;
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total;
    while (cursor < samples && cum[cursor + 1] < target) cursor++;
    const t = (cursor / samples) * Math.PI * 2;
    const x = Math.cos(t) * a;
    const z = Math.sin(t) * b;
    // Outward normal of x=a·cos t, z=b·sin t is proportional to (b·cos t, a·sin t).
    stations.push({ x, z, yaw: Math.atan2(Math.cos(t) * b, Math.sin(t) * a), t });
  }
  return { stations, perimeter: total };
}

// A flat elliptical annulus lying in the ground plane, and the wall that drops from its
// inner edge -- the tread and riser of one seating tier.
function ellipticalRing(innerA, outerA, ratio, y, color, segments = 72) {
  const parts = [];
  const tread = new THREE.RingGeometry(innerA, outerA, segments);
  tread.rotateX(-Math.PI / 2);
  tread.scale(1, 1, ratio);
  tread.translate(0, y, 0);
  parts.push({ geometry: tread, color });
  return parts;
}

// ---------------------------------------------------------------------------
// The Colosseum
// ---------------------------------------------------------------------------

// `ruinFrom`/`ruinTo` are the arc (in turns, 0..1) over which the OUTER four-storey
// facade still stands. That wall is the building's most famous fact: two thirds of it is
// gone, quarried for stone through the middle ages, and what survives is one continuous
// northern stretch. A Colosseum modelled intact is a Colosseum nobody recognises.
export function colosseum({
  radiusX = 100, radiusZ = 82, height = 50, bays = 80,
  ruinFrom = 0.30, ruinTo = 0.80, seed = 5, passage = 0,
} = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const stone = [];
  const inner = [];

  const { stations, perimeter } = ellipseStations(radiusX, radiusZ, bays);
  const bayWidth = perimeter / bays;

  // Four storeys. The attic is the tall solid one -- it carries no arcade at all, only
  // pilasters and small square windows, which is what makes the top of the building read
  // as a wall rather than as a fourth ring of holes.
  const storey = height * 0.22;
  const atticH = height - storey * 3;
  const wallDepth = radiusX * 0.052;

  // The arch is sized from the bay, not the other way round: pier = bay - 2·archRadius is
  // fixed, and padding the piers "so they overlap" narrows every opening while the ring
  // keeps its radius, leaving voussoirs apparently floating in the wall.
  const archR = bayWidth * 0.33;
  const springing = storey * 0.30;

  const pierW = (bayWidth - archR * 2) / 2;
  const bay = archBay(bayWidth * 1.02, storey, archR, springing, wallDepth, bayWidth * 0.09);

  const withinRuin = (turn) => {
    const t = ((turn % 1) + 1) % 1;
    return t >= ruinFrom && t <= ruinTo;
  };

  const inTheWay = (s) => passage > 0 && s.x > 0 && Math.abs(s.z) < passage + 2.6;
  for (let k = 0; k < bays; k++) {
    const s = stations[k];
    const turn = k / bays;
    // How much of this bay survives. The ends of the standing stretch are ragged rather
    // than sheared off square: a wall that stops dead at full height reads as a model that
    // was cut, not as a ruin.
    const distToEnd = Math.min(
      Math.abs(turn - ruinFrom), Math.abs(turn - ruinTo),
      Math.abs(turn + 1 - ruinTo), Math.abs(turn - 1 - ruinFrom),
    );
    let levels = withinRuin(turn) && !inTheWay(s) ? 4 : 0;
    if (levels === 4 && distToEnd < 0.035) levels = 2 + Math.floor(rng() * 2);
    else if (levels === 4 && distToEnd < 0.06) levels = 3 + Math.floor(rng() * 2);

    for (let lv = 0; lv < Math.min(levels, 3); lv++) {
      const base = lv * storey;
      const frame = bayFrame(s.x, base, s.z, s.yaw);
      const tone = [0xf0e5c9, 0xe8dcbe, 0xe0d2b2][lv];

      for (const g0 of bay) stone.push(xformed(g0.clone(), tone, frame));

      // The engaged half-column in front of each pier. These are the orders stacked in
      // the correct sequence -- Doric, Ionic, Corinthian -- which is the single most
      // taught thing about this facade, so the capitals get visibly different profiles.
      const colR = bayWidth * 0.075;
      const colH = storey * 0.84;
      const col = new THREE.CylinderGeometry(colR * 0.9, colR, colH, 12);
      stone.push(xformed(col, tone, frame.clone().multiply(
        new THREE.Matrix4().makeTranslation(-(archR + pierW / 2), colH / 2, wallDepth / 2),
      )));
      const capH = lv === 0 ? colR * 0.5 : colR * 0.9;
      const capR = lv === 0 ? colR * 1.15 : lv === 1 ? colR * 1.35 : colR * 1.5;
      const cap = new THREE.CylinderGeometry(capR, colR * 0.95, capH, 10);
      stone.push(xformed(cap, MARBLE, frame.clone().multiply(
        new THREE.Matrix4().makeTranslation(-(archR + pierW / 2), colH + capH / 2, wallDepth / 2),
      )));

      // Entablature band over the whole bay, tying the storey together.
      const ent = new THREE.BoxGeometry(bayWidth * 1.02, storey * 0.1, wallDepth * 1.3);
      stone.push(xformed(ent, tone, frame.clone().multiply(
        new THREE.Matrix4().makeTranslation(0, storey - storey * 0.05, 0),
      )));
    }

    // The attic: solid wall, flat pilasters, and a small square window every other bay.
    if (levels >= 4) {
      const frame = bayFrame(s.x, storey * 3, s.z, s.yaw);
      const wall = new THREE.BoxGeometry(bayWidth, atticH, wallDepth);
      stone.push(xformed(wall, 0xe2d5b6, frame.clone().multiply(
        new THREE.Matrix4().makeTranslation(0, atticH / 2, 0),
      )));
      const pil = new THREE.BoxGeometry(bayWidth * 0.16, atticH * 0.86, wallDepth * 0.2);
      stone.push(xformed(pil, 0xf0e5c9, frame.clone().multiply(
        new THREE.Matrix4().makeTranslation(-bayWidth / 2, atticH * 0.43, wallDepth * 0.55),
      )));
      if (k % 2 === 0) {
        const win = new THREE.BoxGeometry(bayWidth * 0.3, atticH * 0.24, wallDepth * 0.5);
        stone.push(xformed(win, 0x33291f, frame.clone().multiply(
          new THREE.Matrix4().makeTranslation(0, atticH * 0.52, wallDepth * 0.45),
        )));
      }
      // Corbels for the velarium masts. The awning was rigged from brackets exactly here
      // and worked by sailors seconded from the fleet at Misenum -- three sockets survive
      // in the real cornice for every bay.
      //
      // They have to be SHORT. A corbel is a bracket a foot or two proud of the wall, and
      // the first pass gave them the full wall depth and a half -- seven feet of stone
      // cantilevered into the air, which from the ground read as a row of diving boards
      // round the top of the building.
      const corbel = new THREE.BoxGeometry(bayWidth * 0.11, atticH * 0.07, wallDepth * 0.26);
      stone.push(xformed(corbel, TRAVERTINE, frame.clone().multiply(
        new THREE.Matrix4().makeTranslation(0, atticH * 0.94, wallDepth * 0.6),
      )));
      if (k % 4 === 0) {
        const mast = new THREE.CylinderGeometry(bayWidth * 0.028, bayWidth * 0.036, height * 0.13, 8);
        stone.push(xformed(mast, 0x6b543a, frame.clone().multiply(
          new THREE.Matrix4().makeTranslation(0, atticH + height * 0.065, wallDepth * 0.2),
        )));
      }
    }
  }

  // --- The second ring wall -----------------------------------------------
  // Inside the lost outer facade stands a lower wall that survives the whole way round.
  // It is what a visitor actually sees from three quarters of the approach, and without
  // it the building is a crescent rather than a ring.
  const innerA = radiusX * 0.86;
  const innerB = radiusZ * 0.86;
  const { stations: inner2 } = ellipseStations(innerA, innerB, bays);
  const innerBay = (perimeter * 0.86) / bays;
  const innerArch = archBay(innerBay * 1.02, storey, innerBay * 0.32, springing, wallDepth * 0.8, innerBay * 0.07);
  for (let k = 0; k < bays; k++) {
    const s = inner2[k];
    // Ragged: the top storey is missing over most of the circuit, and here and there a
    // whole bay has gone. Seeded, so a reload gives back the same ruin.
    const roll = rng();
    const levels = inTheWay(s) ? 0 : withinRuin(k / bays) ? 3 : roll < 0.12 ? 0 : roll < 0.55 ? 2 : 3;
    for (let lv = 0; lv < levels; lv++) {
      const frame = bayFrame(s.x, lv * storey, s.z, s.yaw);
      const tone = [0xd2c3a0, 0xc7b691, 0xcdbd99][lv];
      // The raised ring is left off where the outer wall stands in front of it.
      for (const g0 of withinRuin(k / bays) ? innerArch.slice(0, 1) : innerArch) inner.push(xformed(g0.clone(), tone, frame));
    }
  }

  // --- The cavea ----------------------------------------------------------
  // Seating in stepped elliptical tiers falling toward the arena. Rome sat by rank and
  // the rank was legislated: senators on the marble at the front, then knights, then
  // citizens, with women and the poor in the wooden gallery at the very top.
  const arenaA = radiusX * 0.47;
  const arenaB = radiusZ * 0.353;
  const ratio = radiusZ / radiusX;
  const tiers = 16;
  const caveaRise = storey * 2.5;
  const caveaTop = innerA * 0.97;

  // THE BANK HAS TO BE SOLID UNDERNEATH, and this is the one thing the first version of
  // this world got badly wrong. Treads and risers alone are a set of rings hanging in the
  // air: there is no collision anywhere in this app, so a student walks straight in under
  // them and finds themselves beneath thirty feet of seating looking up at the undersides
  // of the marble. A real cavea stands on a mass of vaulted concrete, and what that mass
  // does for us here is close the shape off.
  //
  // With a passage the whole bank is one closed section swept round the oval, cut back at the gate.
  const cavea = [];
  if (passage > 0) {
    const k = (a) => a / radiusX, y0 = 3.4;
    const section = [[k(caveaTop), 0, TUFA], [k(caveaTop), y0 + caveaRise + 1.6, TUFA], [k(caveaTop) - 0.018, y0 + caveaRise + 1.6, TRAVERTINE_SHADE]];
    for (let i = tiers; i > 0; i--) {
      const at = k(THREE.MathUtils.lerp(arenaA, caveaTop, i / tiers)) - (i === tiers ? 0.018 : 0), y = y0 + (i / tiers) * caveaRise;
      const tone = i <= 3 ? MARBLE : i <= 10 ? TRAVERTINE_LIGHT : 0xbfae8b;
      if (i === tiers) section.push([at, y, tone]);
      else section.push([at, y + caveaRise / tiers, new THREE.Color(tone).multiplyScalar(0.62).getHex()], [at, y, tone]);
    }
    section.push([k(arenaA), y0 + caveaRise / tiers, TRAVERTINE_SHADE], [k(arenaA), 0, TRAVERTINE_SHADE]);
    cavea.push({
      geometry: ovalBowl({
        radiusX, radiusZ, section, gap: passage, open: [true, false], segments: 144, cut: 0xa8977a,
        aisle: (j, s) => (j > 2 && j < section.length - 2 && s % 12 === 5 ? 0xf1e8d2 : null),
      }),
      color: 0xffffff, keepColor: true,
    });
  } else {
    // One open cone from the arena edge to the top, set a little below the step corners so
    // the treads still read as steps standing on it.
    const slope = new THREE.CylinderGeometry(caveaTop, arenaA, caveaRise, 72, 1, true);
    slope.scale(1, 1, ratio);
    slope.translate(0, 2.2 + caveaRise / 2 - 1.4, 0);
    inner.push({ geometry: slope, color: TUFA });
    // ...and the ring of substructure below the front row, so the bank meets the arena floor
    // in a wall rather than in a knife edge.
    const skirt = new THREE.CylinderGeometry(arenaA, arenaA, 3.6, 72, 1, true);
    skirt.scale(1, 1, ratio);
    skirt.translate(0, 1.8, 0);
    inner.push({ geometry: skirt, color: TRAVERTINE_DARK });

    for (let i = 0; i < tiers; i++) {
      const t0 = i / tiers;
      const t1 = (i + 1) / tiers;
      const a0 = THREE.MathUtils.lerp(arenaA, caveaTop, t0);
      const a1 = THREE.MathUtils.lerp(arenaA, caveaTop, t1);
      const y = 2.2 + t0 * caveaRise;
      const tone = i < 3 ? MARBLE : i < 10 ? TRAVERTINE_SHADE : TUFA;
      inner.push(...ellipticalRing(a0, a1, ratio, y, tone));
      // The riser under each tread, deliberately DARKER than the tread above it. Seen from
      // the arena a bank of seating is read almost entirely from the shadow line under each
      // row, and toned the same as its tread the whole cavea flattens into a smooth ramp.
      const riser = new THREE.CylinderGeometry(a0, a0, caveaRise / tiers + 0.1, 72, 1, true);
      riser.scale(1, 1, ratio);
      riser.translate(0, y - caveaRise / tiers / 2, 0);
      inner.push({ geometry: riser, color: new THREE.Color(tone).multiplyScalar(0.72).getHex() });
    }

    // Radial staircases dividing the bank into wedges. These are what a cavea actually looks
    // like -- the rows are cut by aisles every few yards, and the wedges between them (cunei)
    // are how a ticket told you where to sit. Without them a stepped ellipse still reads as a
    // ramp, because nothing crosses the horizontal lines.
    const aisles = 16;
    for (let i = 0; i < aisles; i++) {
      const t = (i / aisles) * Math.PI * 2;
      const steps = tiers;
      for (let s = 0; s < steps; s++) {
        const f = (s + 0.5) / steps;
        const a = THREE.MathUtils.lerp(arenaA, caveaTop, f);
        const y = 2.2 + f * caveaRise;
        const w = (caveaTop - arenaA) / steps * 1.3;
        const stair = new THREE.BoxGeometry(w, caveaRise / tiers * 0.55, radiusX * 0.055);
        stair.applyMatrix4(new THREE.Matrix4()
          .makeTranslation(Math.cos(t) * a, y + 0.3, Math.sin(t) * a * ratio)
          .multiply(new THREE.Matrix4().makeRotationY(-Math.atan2(Math.sin(t) * ratio, Math.cos(t)))));
        inner.push({ geometry: stair, color: s < 6 ? TRAVERTINE_LIGHT : TRAVERTINE });
      }
    }

    // The podium wall: the barrier between the front row and the arena floor. It was 12ft
    // high in reality and that is the point of it -- the senators sat directly above
    // whatever was in the arena. Travertine rather than white marble: at 2.6ft and running
    // right round the arena, a bright white band is the first thing the eye lands on from
    // anywhere inside the building, and it should be the last.
    const podium = new THREE.CylinderGeometry(arenaA, arenaA, 2.6, 72, 1, true);
    podium.scale(1, 1, arenaB / arenaA);
    podium.translate(0, 1.3, 0);
    inner.push({ geometry: podium, color: TRAVERTINE_SHADE });
  }

  const blocks = (n) => wallTile({ seed: seed + n, rows: 6, cols: 3, joint: 2, depth: 0.3, vary: 0.12, stain: 1.2 });
  g.add(masonryMesh(stone, blocks(0), { tile: radiusX * 0.11, foot: height * 0.12, grime: 0.13 }));
  g.add(masonryMesh([...inner, ...cavea], blocks(3), { tile: radiusX * 0.11, foot: height * 0.1, grime: 0.13, side: THREE.DoubleSide }));
  return g;
}

// The exposed substructure under the lost arena floor: a maze of brick service walls,
// with the modern partial deck over one end.
//
// It is built as walls STANDING ON the ground rather than as a pit, and that is not a
// shortcut -- PlayerController walks on the terrain and never on props, so an excavated
// floor would put a student's eyes below the deck they appear to be standing on. Walls
// rising out of the floor is also exactly what the hypogeum looks like today.
export function hypogeum({ radiusX = 47, radiusZ = 29, deck = 0.42, seed = 11 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const parts = [], wallH = 3.2, thick = 1.1;
  const tone = () => [BRICK, BRICK_DARK, 0xa87556, 0xb58a66][Math.floor(rng() * 4)];

  // The real plan: a straight corridor down the long axis, straight walls either side of it, and
  // curved galleries outside those. Every wall has thickness and a worn top, since it is looked down on.
  const block = (x, z, w, d, yaw = 0, h = wallH) => put(parts, new THREE.BoxGeometry(w, h, d), tone(), [x, h / 2, z], [0, yaw, 0]);
  for (const k of [0.97, 0.8, 0.63]) {
    const n = Math.round(64 * k);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2, x = Math.cos(a) * radiusX * k, z = Math.sin(a) * radiusZ * k;
      if (k < 0.9 && (i % 8 === 0 || rng() < 0.05)) continue; // a doorway, or a gap time made
      if (Math.abs(z) < (x < 0 ? 5 : 2.6)) continue; // the way in, at the gate end
      const dx = -Math.sin(a) * radiusX * k, dz = Math.cos(a) * radiusZ * k;
      block(x, z, (Math.hypot(dx, dz) * Math.PI * 2) / n + 0.35, thick, -Math.atan2(dz, dx), wallH * (k > 0.9 ? 1 : 0.86 + rng() * 0.14));
    }
  }
  for (const z of [-11, -7, -3.4, 3.4, 7, 11]) {
    const half = radiusX * 0.6 * Math.sqrt(Math.max(0, 1 - (z / (radiusZ * 0.62)) ** 2)), n = Math.max(2, Math.round(half / 3.4));
    for (let i = 0; i < n * 2; i++) if ((i + Math.round(z)) % 5) block(-half + (i + 0.5) * (half / n), z, half / n - 0.05, thick, 0, wallH * (0.84 + rng() * 0.16));
  }
  // Travertine blocks that carried the lifts, and rubble.
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2, k = 0.3 + rng() * 0.6;
    put(parts, new THREE.BoxGeometry(randomIn(rng, 1, 2), randomIn(rng, 0.6, 1.5), randomIn(rng, 1, 1.8)), rng() < 0.6 ? TUFA : BRICK, [Math.cos(a) * radiusX * k, 0.4, Math.sin(a) * radiusZ * k], [0, rng() * 3, 0]);
  }
  g.add(masonryMesh(parts, wallTile({ seed, rows: 14, cols: 6, joint: 2, depth: 0.34, vary: 0.2, stain: 1 }), { tile: 5, foot: 1.6, grime: 0.12 }));

  // The reconstructed deck over one end, which is how the arena is presented today. Its
  // planking runs the short way across, like a real floor laid on joists.
  const deckA = radiusX * deck, boards = [];
  const count = Math.max(6, Math.round((radiusZ * 2) / 1.5));
  for (let i = 0; i < count; i++) {
    const z = -radiusZ + ((i + 0.5) / count) * radiusZ * 2;
    const halfW = deckA * Math.sqrt(Math.max(0, 1 - (z / radiusZ) ** 2));
    if (halfW < 0.6) continue;
    const cuts = 1 + (i % 2);
    for (let c = 0; c < cuts; c++) put(boards, new THREE.BoxGeometry((halfW * 2) / cuts - 0.05, 0.35, 1.42), [0x9a784f, 0x8a6a44, 0xa5835a, 0x7f603d][(i * 3 + c) % 4], [radiusX - deckA - halfW + (c + 0.5) * ((halfW * 2) / cuts), wallH + 0.18, z]);
  }

  // One of the lifts: a cage on ropes round a capstan, coming up through a trapdoor and going down again.
  const lx = -radiusX * 0.5, lz = radiusZ * 0.27, shaft = 9.5;
  for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) put(boards, new THREE.BoxGeometry(0.34, shaft, 0.34), 0x6f5233, [lx + x, shaft / 2, lz + z]);
  for (const s of [-1, 1]) { put(boards, new THREE.BoxGeometry(4.2, 0.34, 0.34), 0x7d5f3e, [lx, shaft, lz + s * 1.9]); put(boards, new THREE.BoxGeometry(0.34, 0.34, 4.2), 0x7d5f3e, [lx + s * 1.9, shaft, lz]); }
  put(boards, new THREE.CylinderGeometry(0.3, 0.3, 4, 12), 0x5a4028, [lx, shaft + 0.4, lz], [Math.PI / 2, 0, 0]);
  g.add(mergedMesh(boards, { roughness: 0.88, ...relief('wood', { seed: seed + 1, repeat: 4 }) }));
  const cage = [], drum = [];
  put(cage, new THREE.BoxGeometry(3.3, 0.24, 3.3), 0x8a6a44, [0, 0.12, 0]);
  put(cage, new THREE.BoxGeometry(3.3, 0.2, 3.3), 0x7d5f3e, [0, 3.6, 0]);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { put(cage, new THREE.CylinderGeometry(0.07, 0.07, 3.4, 6), 0x4f3a26, [-1.5 + i * 0.5, 1.85, s * 1.55]); put(cage, new THREE.CylinderGeometry(0.07, 0.07, 3.4, 6), 0x4f3a26, [s * 1.55, 1.85, -1.5 + i * 0.5]); }
  put(drum, new THREE.CylinderGeometry(0.55, 0.62, 3, 14), 0x6f5233, [0, 1.5, 0]);
  put(drum, new THREE.CylinderGeometry(0.68, 0.68, 0.9, 14), 0xb79a68, [0, 1.7, 0]);
  for (const a of [0, Math.PI / 2]) put(drum, new THREE.CylinderGeometry(0.1, 0.1, 5, 8), 0x8a6a44, [0, 2.6, 0], [Math.PI / 2, a, 0]);
  const lift = mergedMesh(cage, { roughness: 0.85 }), capstan = mergedMesh(drum, { roughness: 0.85, ...relief('wood', { seed: seed + 2, repeat: 2 }) });
  lift.position.set(lx, 0.1, lz);
  capstan.position.set(lx - 5.2, 0, lz + 0.2);
  const rope = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), standard({ color: 0xb79a68, roughness: 1 }), lx, 0, lz);
  const hang = () => { const from = lift.position.y + 3.6; rope.scale.y = shaft + 0.3 - from; rope.position.y = (shaft + 0.3 + from) / 2; };
  hang();
  g.add(lift, capstan, rope);
  g.userData.tick = {
    t: 0,
    update(dt) {
      if (reducedMotion()) return;
      this.t += dt;
      const wave = THREE.MathUtils.clamp(Math.sin(this.t * 0.32) * 1.5, -1, 1); // it waits at the top and the bottom
      const y = 0.1 + (wave + 1) * 2.3;
      capstan.rotation.y += (y - lift.position.y) * 1.4;
      lift.position.y = y;
      hang();
    },
  };
  return g;
}

// ---------------------------------------------------------------------------
// The Arch of Constantine
// ---------------------------------------------------------------------------

// The triumphal arch that stands beside the Colosseum: three openings, a tall attic with
// the dedication, and eight columns. Most of its sculpture was cut off older monuments --
// the empire was reusing its own art by 315 AD, which is a more interesting fact about
// late Rome than anything the inscription says.
export function archOfConstantine({ width = 24, height = 26, depth = 8, seed = 7 } = {}) {
  const g = group();
  const parts = [], u = width / 34;
  const bigR = width * 0.145, sideR = width * 0.076, pier = (width - bigR * 2 - sideR * 4) / 4;
  const bodyH = height * 0.68, bandH = height * 0.07, atticH = height - bodyH - bandH;
  const openings = [
    { x: 0, r: bigR, spring: height * 0.36 },
    ...[-1, 1].map((s) => ({ x: s * (bigR + pier + sideR), r: sideR, spring: height * 0.23 })),
  ];

  // The body is one slab with three real openings through it.
  const body = new THREE.Shape([[-width / 2, 0], [width / 2, 0], [width / 2, bodyH], [-width / 2, bodyH]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (const o of openings) {
    const hole = new THREE.Path([new THREE.Vector2(o.x - o.r, 0), new THREE.Vector2(o.x - o.r, o.spring)]);
    hole.absarc(o.x, o.spring, o.r, Math.PI, 0, true);
    hole.lineTo(o.x + o.r, 0);
    hole.closePath();
    body.holes.push(hole);
  }
  const slab = new THREE.ExtrudeGeometry(body, { depth, bevelEnabled: false, curveSegments: 20 });
  slab.translate(0, 0, -depth / 2);
  put(parts, slab, MARBLE);

  const face = depth / 2, columns = [-1, 1].flatMap((s) => [s * (width / 2 - pier / 2), s * (bigR + pier / 2)]);
  for (const f of [1, -1]) {
    // A moulded ring round each arch, a keystone, and the ledge it springs from.
    for (const o of openings) {
      for (let i = 0; i < 17; i++) {
        const a = Math.PI * ((i + 0.5) / 17), w = o.r * 0.17;
        put(parts, new THREE.BoxGeometry(w, (Math.PI * (o.r + w / 2)) / 17 * 1.04, 0.3 * u), 0xf0e9da, [o.x + Math.cos(a) * (o.r + w / 2), o.spring + Math.sin(a) * (o.r + w / 2), f * (face + 0.14 * u)], [0, 0, a]);
      }
      put(parts, new THREE.BoxGeometry(o.r * 0.26, o.r * 0.4, 0.8 * u), 0xf4eee0, [o.x, o.spring + o.r * 1.16, f * (face + 0.3 * u)]);
      for (const s of [-1, 1]) put(parts, new THREE.BoxGeometry(pier * 0.5, 0.42 * u, 0.5 * u), 0xf0e9da, [o.x + s * (o.r + pier * 0.22), o.spring, f * (face + 0.1 * u)]);
    }
    // Yellow Numidian marble columns on tall pedestals, standing clear of the wall.
    for (const x of columns) {
      const plinth = height * 0.13, z = f * (face + 1.35 * u);
      put(parts, new THREE.BoxGeometry(pier * 0.8, plinth, 2.7 * u), 0xdfd6c4, [x, plinth / 2, z]);
      put(parts, new THREE.BoxGeometry(pier * 0.92, 0.5 * u, 3 * u), 0xf0e9da, [x, 0.25 * u, z]);
      put(parts, new THREE.BoxGeometry(pier * 0.92, 0.45 * u, 3 * u), 0xf0e9da, [x, plinth, z]);
      column(parts, { at: [x, plinth + 0.2 * u, z], height: bodyH - plinth - 0.2 * u, radius: 0.72 * u, color: 0xdcb878, order: 'corinthian', flutes: 16 });
      put(parts, new THREE.BoxGeometry(pier * 0.8, bandH, 2.9 * u), 0xebe3d3, [x, bodyH + bandH / 2, z]);
      put(parts, new THREE.BoxGeometry(pier * 0.96, bandH * 0.3, 3.4 * u), 0xf4eee0, [x, bodyH + bandH, z]);
      // A Dacian prisoner in his long cloak and soft cap, one over each column.
      const base = bodyH + bandH * 1.15, tall = atticH * 0.86;
      put(parts, new THREE.BoxGeometry(pier * 0.7, atticH * 0.12, 2.2 * u), 0xdfd6c4, [x, base + atticH * 0.06, z]);
      const y = base + atticH * 0.12;
      put(parts, solidLoft([
        { d: 0, w: tall * 0.15, h: tall * 0.12 }, { d: tall * 0.3, w: tall * 0.13, h: tall * 0.1 }, { d: tall * 0.55, w: tall * 0.15, h: tall * 0.11 },
        { d: tall * 0.72, w: tall * 0.17, h: tall * 0.1 }, { d: tall * 0.8, w: tall * 0.07, h: tall * 0.06 },
      ], { axis: 'y', sides: 28, samples: 20, warp: (s, v) => Math.sin(v * Math.PI * 18) * 0.05 * u }), 0xb9a48c, [x, y, z]);
      put(parts, new THREE.SphereGeometry(tall * 0.075, 14, 10), 0xe8dfcf, [x, y + tall * 0.87, z + f * 0.05 * u], [0, 0, 0], { scale: [0.9, 1.2, 1] });
      put(parts, new THREE.SphereGeometry(tall * 0.075, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xb9a48c, [x, y + tall * 0.9, z - f * 0.03 * u], [0, 0, 0], { scale: [1, 1.2, 1.1] });
      for (const s of [-1, 1]) put(parts, taperedTube([[x + s * tall * 0.15, y + tall * 0.7, z], [x + s * tall * 0.17, y + tall * 0.53, z + f * tall * 0.05], [x + s * tall * 0.02, y + tall * 0.46, z + f * tall * 0.12]], [tall * 0.04, tall * 0.035, tall * 0.03], { tubularSegments: 8, radialSegments: 8 }), 0xb9a48c);
    }
    put(parts, new THREE.BoxGeometry(width, bandH, depth * 0.06), 0xebe3d3, [0, bodyH + bandH / 2, f * face]);
    put(parts, new THREE.BoxGeometry(width * 1.02, bandH * 0.3, 1.4 * u), 0xf4eee0, [0, bodyH + bandH, f * (face + 0.3 * u)]);
  }
  put(parts, new THREE.BoxGeometry(width, bandH, depth), 0xebe3d3, [0, bodyH + bandH / 2, 0]);
  put(parts, new THREE.BoxGeometry(width * 0.97, atticH, depth * 0.94), MARBLE, [0, bodyH + bandH + atticH / 2, 0]);
  put(parts, new THREE.BoxGeometry(width * 1.01, atticH * 0.09, depth * 1.06), 0xf4eee0, [0, height - atticH * 0.045, 0]);
  g.add(masonryMesh(parts, wallTile({ seed, rows: 4, cols: 2, joint: 2, depth: 0.2, vary: 0.07, stain: 1.4 }), { tile: 9 * u, foot: 3, grime: 0.12, roughness: 0.82 }));

  // The carving, drawn as relief: roundels lifted from a monument of Hadrian's, a crowded frieze
  // under them, and panels of Marcus Aurelius beside the inscription.
  const relief1 = (w, h, draw) => canvasTexture(w, h, (ctx) => { ctx.fillStyle = '#cfc4b0'; ctx.fillRect(0, 0, w, h); draw(ctx, seededRandom(seed + w)); });
  const robed = (ctx, x, y, s, turn) => {
    for (const [dx, dy, tone] of [[s * 0.07, s * 0.05, '#8f826c'], [0, 0, '#efe7d6']]) {
      ctx.fillStyle = tone;
      ctx.beginPath(); ctx.moveTo(x + dx - s * 0.2, y + dy); ctx.quadraticCurveTo(x + dx - s * 0.26, y + dy - s * 0.55, x + dx - s * 0.12, y + dy - s * 0.74); ctx.lineTo(x + dx + s * 0.13, y + dy - s * 0.74); ctx.quadraticCurveTo(x + dx + s * 0.28, y + dy - s * 0.5, x + dx + s * 0.18, y + dy); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + dx + turn * s * 0.02, y + dy - s * 0.85, s * 0.085, s * 0.11, 0, 0, 7); ctx.fill();
      ctx.lineWidth = s * 0.07; ctx.strokeStyle = tone; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + dx + turn * s * 0.1, y + dy - s * 0.66); ctx.quadraticCurveTo(x + dx + turn * s * 0.28, y + dy - s * 0.6, x + dx + turn * s * 0.34, y + dy - s * 0.42 - (turn > 0 ? s * 0.3 : 0)); ctx.stroke();
    }
    ctx.strokeStyle = '#a89a82'; ctx.lineWidth = Math.max(1, s * 0.018);
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * s * 0.05, y - s * 0.62); ctx.quadraticCurveTo(x + i * s * 0.09, y - s * 0.3, x + i * s * 0.07, y - s * 0.02); ctx.stroke(); }
  };
  const crowd = relief1(1024, 192, (ctx, rng) => { ctx.fillStyle = '#b9ac95'; ctx.fillRect(0, 176, 1024, 16); for (let i = 0; i < 26; i++) robed(ctx, 24 + i * 39, 178, 150 + rng() * 14, rng() > 0.5 ? 1 : -1); });
  const roundel = relief1(256, 256, (ctx, rng) => { ctx.fillStyle = '#c4b8a2'; ctx.fillRect(0, 0, 256, 256); for (const [x, s] of [[70, 170], [128, 188], [188, 172]]) robed(ctx, x, 214, s, rng() > 0.5 ? 1 : -1); ctx.strokeStyle = '#efe7d6'; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(128, 128, 118, 0, 7); ctx.stroke(); });
  const panelArt = relief1(384, 384, (ctx, rng) => { for (const [x, y, s] of [[70, 250, 180], [170, 236, 190], [280, 250, 176], [110, 372, 220], [220, 372, 232], [320, 372, 214]]) robed(ctx, x, y, s, rng() > 0.5 ? 1 : -1); ctx.strokeStyle = '#efe7d6'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, 370, 370); });
  const tex = canvasTexture(1024, 320, (ctx, w, h) => {
    ctx.fillStyle = '#e8e1d2'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b9ad97'; ctx.lineWidth = 12; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#4a3d2c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Fitted to the panel: Roman inscriptions are long.
    [['IMP · CAES · FL · CONSTANTINO', 76, 62], ['MAXIMO · P · F · AVGVSTO', 160, 62], ['S · P · Q · R', 246, 58]].forEach(([text, y, size]) => { ctx.font = `bold ${size}px Georgia, "Times New Roman", serif`; ctx.fillText(text, w / 2, y, w - 80); });
  });
  const stone = (map) => standard({ map, bumpMap: map, bumpScale: 1.4, roughness: 0.85 });
  const art = [stone(tex), stone(crowd), stone(roundel), stone(panelArt)];
  const place = (geometry, material, x, y, z, yaw) => { const m = mesh(geometry, material, x, y, z); m.rotation.y = yaw; m.castShadow = false; g.add(m); };
  const flat = { ins: [], crowd: [], round: [], panel: [] };
  for (const f of [1, -1]) {
    const yaw = f > 0 ? 0 : Math.PI, mid = bodyH + bandH + atticH * 0.5, side = bigR + pier + sideR;
    const add = (list, geometry, x, y, z) => { geometry.rotateY(yaw); geometry.translate(x, y, z); list.push({ geometry, color: 0xffffff }); };
    add(flat.ins, new THREE.PlaneGeometry(bigR * 2 + pier * 0.3, atticH * 0.74), 0, mid, f * (depth * 0.47 + 0.06));
    for (const s of [-1, 1]) {
      add(flat.panel, new THREE.PlaneGeometry(sideR * 2, atticH * 0.74), s * side, mid, f * (depth * 0.47 + 0.06));
      add(flat.crowd, new THREE.PlaneGeometry(sideR * 2 + pier * 0.25, height * 0.075), s * side, height * 0.23 + sideR * 1.42 + height * 0.04, f * (face + 0.05));
      for (const k of [-1, 1]) add(flat.round, new THREE.CircleGeometry(sideR * 0.47, 28), s * side + k * sideR * 0.55, bodyH - sideR * 0.6, f * (face + 0.07));
    }
  }
  [flat.ins, flat.crowd, flat.round, flat.panel].forEach((list, i) => place(mergedMesh(list).geometry, art[i], 0, 0, 0, 0));
  return g;
}

// ---------------------------------------------------------------------------
// Figures and street furniture
// ---------------------------------------------------------------------------

// A gladiator, armed as a murmillo: big rectangular scutum, short gladius, and the
// crested helmet with the tiny grilled eyeholes that is the type's whole signature.
//
// Built facing +Z like every prop here, so `rotate` and `move forward` steer it.
export function gladiator({ height = 5.6, tunic = 0xb04a3a, seed = 3 } = {}) {
  const g = group();
  const skinParts = [], metal = [], cloth = [];
  const SKIN = [0xc08a62, 0xa8754e, 0xd19c74][seed % 3], SHADE = new THREE.Color(SKIN).multiplyScalar(0.82).getHex();
  const BRONZE = 0xd0a24a, DARK = 0x3a2e20, LEATHER = 0x6b4527;
  const tube = (list, points, radii, color, seg = 16, rad = 14) => put(list, taperedTube(points, radii, { tubularSegments: seg, radialSegments: rad }), color);
  const ball = (list, x, y, z, r, color, scale = [1, 1, 1]) => put(list, new THREE.SphereGeometry(r, 18, 12), color, [x, y, z], null, { scale });

  // Weight on the back (right) leg, the left one forward behind the shield. Authored 5.6ft tall.
  const hip = 2.72, body = (d, w, up, dn, a = 0, b = 0) => ({ d, w, up, dn, a, b });
  put(skinParts, solidLoft([
    body(hip - 0.1, 0.44, 0.3, 0.34), body(hip + 0.3, 0.42, 0.29, 0.28), body(hip + 0.62, 0.45, 0.32, 0.28), body(hip + 1.0, 0.56, 0.38, 0.31),
    body(hip + 1.32, 0.62, 0.35, 0.32), body(hip + 1.52, 0.46, 0.24, 0.26), body(hip + 1.64, 0.18, 0.17, 0.17), body(hip + 1.86, 0.15, 0.15, 0.15),
  ], { axis: 'y', sides: 32, samples: 30 }), SKIN);
  for (const s of [-1, 1]) {
    ball(skinParts, s * 0.24, hip + 1.08, 0.27, 0.23, SKIN, [1.05, 0.72, 0.5]);
    ball(skinParts, s * 0.63, hip + 1.32, 0, 0.21, SKIN, [1, 1.05, 1]);
    for (let i = 0; i < 3; i++) ball(skinParts, s * 0.11, hip + 0.82 - i * 0.17, 0.27 - i * 0.012, 0.1, SHADE, [1, 0.72, 0.4]);
  }
  const legs = [[0.27, hip, -0.02, 0.36, 1.5, 0.2, 0.42, 0.24], [-0.27, hip, 0, -0.34, 1.48, 0.42, -0.4, 0.78]];
  legs.forEach(([x, y, z, kx, ky, kz, fx, fz], i) => {
    tube(skinParts, [[x, y, z], [(x + kx) / 2 + (i ? -0.03 : 0.03), (y + ky) / 2 + 0.1, (z + kz) / 2 + 0.07], [kx, ky, kz], [(kx + fx) / 2, ky * 0.62, (kz + fz) / 2 - 0.08], [fx, 0.24, fz - 0.06]], [0.3, 0.27, 0.17, 0.19, 0.1], SKIN, 26);
    ball(skinParts, fx, 0.12, fz + 0.1, 0.15, SKIN, [0.9, 0.7, 2]);
    put(cloth, new THREE.BoxGeometry(0.3, 0.06, 0.66), LEATHER, [fx, 0.03, fz + 0.1]);
    for (let k = 0; k < 4; k++) put(cloth, new THREE.TorusGeometry(0.115 + k * 0.012, 0.018, 6, 16), LEATHER, [fx + (kx - fx) * k * 0.09, 0.28 + k * 0.17, fz - 0.05 + (kz - fz) * k * 0.09], [Math.PI / 2, 0, 0]);
    if (i) tube(metal, [[fx, 0.3, fz - 0.02], [(kx + fx) / 2, 0.85, (kz + fz) / 2 - 0.02], [kx, ky + 0.12, kz + 0.02]], [0.14, 0.215, 0.2], BRONZE, 14, 16);
  });
  // The loincloth and the broad bronze belt over it.
  put(cloth, solidLoft([body(hip - 0.95, 0.76, 0.52, 0.5), body(hip - 0.45, 0.68, 0.45, 0.46), body(hip + 0.05, 0.54, 0.37, 0.4), body(hip + 0.2, 0.46, 0.32, 0.34)], { axis: 'y', sides: 40, samples: 14, warp: (s, u) => Math.sin(u * Math.PI * 28) * 0.022 * (1 - s) }), tunic);
  put(cloth, extrudeOutline([[-0.2, 0], [0.2, 0], [0.05, -0.95], [-0.05, -0.95]], 0.05), tunic, [0, hip + 0.08, 0.42], [-0.16, 0, 0]);
  put(metal, solidLoft([body(hip + 0.06, 0.48, 0.34, 0.37), body(hip + 0.36, 0.45, 0.32, 0.33)], { axis: 'y', sides: 32, samples: 4 }), BRONZE);

  // Shield arm forward and bent, sword arm drawn back in its padded, plated sleeve.
  tube(skinParts, [[-0.62, 4.04, 0], [-0.82, 3.6, 0.12], [-0.72, 3.3, 0.5], [-0.5, 3.24, 0.82]], [0.17, 0.155, 0.12, 0.085], SKIN, 22);
  const sword = [[0.62, 4.04, 0], [0.95, 3.6, -0.16], [0.98, 3.24, 0.1], [0.94, 3.14, 0.52]];
  tube(skinParts, sword, [0.17, 0.15, 0.12, 0.09], SKIN, 22);
  const arm = new THREE.CatmullRomCurve3(sword.map((p) => new THREE.Vector3(...p))), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 12; i++) {
    const u = 0.05 + i * 0.073, p = arm.getPointAt(u), q = new THREE.Quaternion().setFromUnitVectors(up, arm.getTangentAt(u)), e = new THREE.Euler().setFromQuaternion(q);
    put(metal, new THREE.CylinderGeometry(0.2 - u * 0.075, 0.215 - u * 0.075, 0.13, 16), i % 2 ? BRONZE : 0xb98b3a, [p.x, p.y, p.z], [e.x, e.y, e.z]);
  }
  ball(skinParts, 0.94, 3.13, 0.58, 0.105, SKIN);

  // Helmet: a bronze bowl, a wide brim, a grille over the whole face and a tall crest.
  const hy = hip + 2.18;
  ball(skinParts, 0, hy, 0.02, 0.24, SKIN, [0.92, 1.15, 1]);
  put(metal, revolve([[0.01, 0.42], [0.16, 0.39], [0.28, 0.26], [0.325, 0.08], [0.33, -0.02], [0.52, -0.07], [0.54, -0.1], [0.33, -0.08], [0.32, -0.28], [0.29, -0.36], [0.24, -0.36], [0.24, -0.1], [0.01, -0.1]], { segments: 32 }), BRONZE, [0, hy + 0.06, 0], null, { scale: [0.94, 1, 1.08] });
  for (const s of [-1, 1]) {
    put(metal, new THREE.CylinderGeometry(0.105, 0.105, 0.03, 18), DARK, [s * 0.13, hy - 0.1, 0.35], [Math.PI / 2, 0, s * -0.32]);
    for (let k = -1; k <= 1; k++) { put(metal, new THREE.BoxGeometry(0.2, 0.018, 0.02), BRONZE, [s * 0.13, hy - 0.1 + k * 0.05, 0.375], [0, s * 0.32, 0]); put(metal, new THREE.BoxGeometry(0.018, 0.2, 0.02), BRONZE, [s * 0.13 + k * 0.05, hy - 0.1, 0.375], [0, s * 0.32, 0]); }
  }
  put(metal, new THREE.TorusGeometry(0.33, 0.045, 8, 24, Math.PI * 1.02), BRONZE, [0, hy + 0.12, 0], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 26; i++) { const a = -0.15 + (i / 25) * (Math.PI + 0.3); put(cloth, new THREE.ConeGeometry(0.075, 0.32, 7), i % 2 ? tunic : new THREE.Color(tunic).multiplyScalar(0.75).getHex(), [0, hy + 0.14 + Math.sin(a) * 0.47, Math.cos(a) * 0.47], [Math.PI / 2 - a, 0, 0]); }

  // The scutum: a section of a cylinder a man stands behind, not a flat board.
  const paint = canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = `#${new THREE.Color(tunic).getHexString()}`; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e7bd57'; ctx.lineWidth = 16; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#e7bd57';
    for (const sy of [-1, 1]) for (const sx of [-1, 1]) { ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(sx, sy); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(34 + i * 13, 62 + i * 34, 9, 42 - i * 5, 0.5 - i * 0.1, 0, 7); ctx.fill(); } ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(15, 120); ctx.lineTo(6, 122); ctx.lineTo(18, 200); ctx.lineTo(0, 150); ctx.fill(); ctx.restore(); }
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 44, 0, 7); ctx.fill();
    for (let i = 0; i < 40; i++) { ctx.strokeStyle = `rgba(30,16,8,${0.08 + (i % 5) * 0.03})`; ctx.lineWidth = 1.5; const x = (i * 71) % w, y = (i * 133) % h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18, y + (i % 7) * 7 - 20); ctx.stroke(); }
  });
  const shield = group();
  const arcR = 0.95, half = 0.92;
  const front = mesh(new THREE.CylinderGeometry(arcR, arcR, 2.9, 24, 1, true, -half, half * 2), standard({ map: paint, roughness: 0.6 }));
  const inside = [];
  put(inside, new THREE.CylinderGeometry(arcR - 0.05, arcR - 0.05, 2.9, 24, 1, true, -half, half * 2).scale(-1, 1, 1), 0x8a6a44);
  for (const s of [-1, 1]) {
    put(inside, new THREE.BoxGeometry(0.09, 2.94, 0.07), 0xb98b3a, [Math.sin(s * half) * (arcR - 0.02), 0, Math.cos(half) * (arcR - 0.02)], [0, s * half, 0]);
    put(inside, new THREE.TorusGeometry(arcR - 0.02, 0.045, 6, 24, half * 2), 0xb98b3a, [0, s * 1.45, 0], [Math.PI / 2, 0, Math.PI / 2 - half]);
  }
  put(inside, new THREE.SphereGeometry(0.2, 18, 12), 0xd0a24a, [0, 0, arcR - 0.06], null, { scale: [1, 1, 0.8] });
  shield.add(front, partsMesh(inside, { roughness: 0.6, metalness: 0.15 }));
  shield.position.set(-0.52, 2.55, 0.12);
  shield.rotation.set(0.05, -0.12, 0);
  // Gladius: a short stabbing sword, about 20 inches of blade.
  put(metal, extrudeOutline([[-0.075, 0], [0.075, 0], [0.065, 1.35], [0, 1.65], [-0.065, 1.35]], 0.035), 0xc9ccd0, [0.94, 3.13, 0.72], [Math.PI / 2, 0, 0]);
  ball(metal, 0.94, 3.13, 0.7, 0.11, 0xb98b3a, [1.3, 0.8, 0.45]);
  ball(metal, 0.94, 3.13, 0.38, 0.09, 0xb98b3a);

  const figure = group(partsMesh(skinParts, { roughness: 0.62 }), partsMesh(metal, { roughness: 0.36, metalness: 0.4 }), partsMesh(cloth, { roughness: 0.88 }), shield);
  figure.scale.setScalar(height / 5.6);
  g.add(figure);
  return g;
}

// The umbrella pine -- a bare trunk and a flat canopy carried high. It is the single most
// recognisable plant silhouette in Rome, and it only works if the trunk is genuinely
// naked for most of its height: a pine with foliage low down is any old conifer.
export function stonePine({ height = 34, seed = 9 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const parts = [];
  const trunkH = height * 0.66;

  const lean = randomIn(rng, -0.09, 0.09);
  const trunk = taperedTube(
    [[0, 0, 0], [lean * height * 0.2, trunkH * 0.4, lean * height * 0.1],
      [lean * height * 0.45, trunkH * 0.75, lean * height * 0.2], [lean * height * 0.6, trunkH, lean * height * 0.25]],
    [height * 0.032, height * 0.024, height * 0.019, height * 0.016],
    { tubularSegments: 12, radialSegments: 10 },
  );
  parts.push({ geometry: trunk, color: 0x8a6a4c });

  // Branches fan up and OUT to hold the canopy clear of the trunk.
  const tipX = lean * height * 0.6;
  const tipZ = lean * height * 0.25;
  const limbs = 7;
  for (let i = 0; i < limbs; i++) {
    const a = (i / limbs) * Math.PI * 2 + rng() * 0.4;
    const reach = height * randomIn(rng, 0.2, 0.3);
    parts.push({
      geometry: taperedTube(
        [[tipX, trunkH * 0.92, tipZ],
          [tipX + Math.cos(a) * reach * 0.5, trunkH + height * 0.09, tipZ + Math.sin(a) * reach * 0.5],
          [tipX + Math.cos(a) * reach, trunkH + height * 0.16, tipZ + Math.sin(a) * reach]],
        [height * 0.014, height * 0.009, height * 0.005],
        { tubularSegments: 8, radialSegments: 8 },
      ),
      color: 0x7d6047,
    });
  }
  g.add(mergedMesh(parts, { roughness: 0.95, ...relief('bark', { seed, repeat: 3 }) }));

  // The canopy: overlapping flattened domes, deliberately WIDE and SHALLOW. A round crown
  // makes it an ordinary pine; the parasol is the whole species. Many small puffs rather than a few
  // big ones, and lit from above by tint, so that it reads as needles and not as balloons.
  const crown = [], spread = height * 0.44;
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996, k = Math.sqrt((i + 0.4) / 34), blobR = height * randomIn(rng, 0.075, 0.115) * (1.1 - k * 0.25);
    const blob = new THREE.SphereGeometry(blobR, 14, 10), p = blob.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const f = 1 + (smoothNoise3(p.getX(v) * 1.9 + i * 7, p.getY(v) * 1.9, p.getZ(v) * 1.9) - 0.5) * 0.5;
      p.setXYZ(v, p.getX(v) * f, p.getY(v) * f * 0.56, p.getZ(v) * f);
    }
    blob.computeVertexNormals();
    crown.push({
      geometry: blob, color: [0x5d8042, 0x688c49, 0x527539][i % 3],
      position: [tipX + Math.cos(a) * spread * k, trunkH + height * (0.215 - 0.09 * k * k + randomIn(rng, -0.012, 0.012)), tipZ + Math.sin(a) * spread * k],
    });
  }
  const top = mergedMesh(crown, { roughness: 0.94 });
  const n = top.geometry.attributes.normal;
  let at = 0;
  tintGeometry(top.geometry, (p, c) => {
    const lift = 0.62 + 0.38 * Math.max(0, n.getY(at++) * 0.6 + 0.5), fleck = 0.8 + smoothNoise3(p.x * 2.6, p.y * 2.6, p.z * 2.6) * 0.42;
    return [c.r * lift * fleck, c.g * lift * fleck, c.b * lift * fleck];
  });
  g.add(top);
  return g;
}

/** One ragged spindle, fattest a third of the way up, with the upright tufts a cypress is made of. */
export function cypressSpindle(height, seed, { tone = 0x47673a, girth = height * 0.088, foot = height * 0.07 } = {}) {
  const c = new THREE.Color(tone);
  const spindle = solidLoft(
    [0.18, 0.7, 0.95, 1, 0.92, 0.72, 0.42, 0.06].map((k, i) => ({ d: foot + (i / 7) * (height - foot), w: girth * k, h: girth * k })),
    { axis: 'y', sides: 30, samples: 44, warp: (s, u) => {
      const y = s * height, a = u * Math.PI * 2;
      return (smoothNoise3(Math.cos(a) * 3 + seed, y * 0.42, Math.sin(a) * 3) - 0.5) * girth * 0.62 + Math.sin(a * 7 + Math.sin(y * 0.5) * 2) * girth * 0.06;
    } },
  );
  return tintGeometry(spindle, (p) => {
    const k = 0.7 + smoothNoise3(p.x * 2.4 + seed, p.y * 0.9, p.z * 2.4) * 0.65;
    return [c.r * k, c.g * k, c.b * k];
  });
}

// A cypress: the dark exclamation mark of every Italian view. Deliberately narrow -- the
// species is barely wider than a person for its whole height.
export function italianCypress({ height = 22, seed = 4 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const parts = [];
  parts.push({ geometry: new THREE.CylinderGeometry(height * 0.017, height * 0.03, height * 0.22, 10), color: 0x6b5540, position: [0, height * 0.11, 0] });
  put(parts, cypressSpindle(height, seed), 0xffffff, null, null, { keepColor: true });
  g.add(partsMesh(parts, { roughness: 0.95 }));
  return g;
}

// Fallen travertine: the blocks that did not get carted off to build a palace. Rome's
// ruins were an open quarry for a thousand years, and this is what is left of the two
// thirds of the outer wall that is missing.
export function travertineRubble({ spread = 12, count = 9, seed = 13 } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * spread;
    const w = randomIn(rng, 1.4, 3.6);
    parts.push({
      geometry: new THREE.BoxGeometry(w, randomIn(rng, 0.7, 1.9), randomIn(rng, 1.2, 2.8)),
      color: [TRAVERTINE, TRAVERTINE_SHADE, TUFA, TRAVERTINE_DARK][i % 4],
      position: [Math.cos(a) * r, randomIn(rng, 0.25, 0.7), Math.sin(a) * r],
      rotation: [randomIn(rng, -0.12, 0.12), rng() * Math.PI, randomIn(rng, -0.14, 0.14)],
    });
  }
  return group(mergedMesh(parts, { roughness: 0.96, ...relief('stone', { seed, repeat: 3 }) }));
}

// A row of standing columns with a scrap of entablature across the top -- the Forum, and
// every other Roman site, in one prop.
export function forumColumns({ count = 5, height = 24, spacing = 8, entablature = true, seed = 17 } = {}) {
  const rng = seededRandom(seed);
  const parts = [], r = height * 0.052, step = height * 0.05;
  for (let i = 0; i < 3; i++) put(parts, new THREE.BoxGeometry((count - 1) * spacing + r * (7 - i * 1.4), step * 0.5, r * (7 - i * 1.4)), TRAVERTINE_SHADE, [0, step * (0.25 + i * 0.5), 0]);
  const y = step * 1.5;
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * spacing;
    // Not all of them are whole: a row of identical intact columns is a drawing of a
    // reconstruction, not a ruin. Whatever still carries the entablature has to be standing.
    const broken = entablature ? i === count - 1 || (i === 0 && count > 5) : rng() < 0.5 || i === 1;
    if (!broken) { column(parts, { at: [x, y, 0], height, radius: r, color: MARBLE, order: 'corinthian' }); continue; }
    const h = height * randomIn(rng, 0.3, 0.62), n = 40, ring = [];
    put(parts, new THREE.CylinderGeometry(r * 1.34, r * 1.42, r * 0.5, 24), MARBLE, [x, y + r * 0.25, 0]);
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, d = r * (k % 2 ? 0.9 : 1); ring.push([Math.cos(a) * d, Math.sin(a) * d]); }
    const shaft = extrudeOutline(ring, h), p = shaft.attributes.position;
    for (let v = 0; v < p.count; v++) if (p.getZ(v) > 0) p.setZ(v, p.getZ(v) + (smoothNoise3(p.getX(v) * 1.7 + i, p.getY(v) * 1.7, seed) - 0.5) * r * 2.4);
    shaft.computeVertexNormals();
    put(parts, shaft, TRAVERTINE_LIGHT, [x, y + h / 2, 0], [-Math.PI / 2, 0, 0]);
  }
  if (entablature) {
    const from = count > 5 ? 1 : 0, to = count - 2, mid = ((from + to) / 2 - (count - 1) / 2) * spacing, span = (to - from) * spacing + r * 2.6, top = y + height;
    put(parts, new THREE.BoxGeometry(span, height * 0.045, r * 2.3), MARBLE, [mid, top + height * 0.0225, 0]);
    put(parts, new THREE.BoxGeometry(span + 0.2, height * 0.05, r * 2.5), TRAVERTINE_LIGHT, [mid, top + height * 0.07, 0]);
    put(parts, new THREE.BoxGeometry(span, height * 0.055, r * 2.2), TRAVERTINE, [mid, top + height * 0.12, 0]);
    for (let i = 0, n = Math.round(span / 0.9); i < n; i++) put(parts, new THREE.BoxGeometry(0.45, height * 0.02, r * 3), MARBLE, [mid - span / 2 + (i + 0.5) * (span / n), top + height * 0.157, 0]);
    put(parts, new THREE.BoxGeometry(span + r * 1.2, height * 0.03, r * 3.6), MARBLE, [mid, top + height * 0.182, 0]);
  }
  return group(masonryMesh(parts, plasterTile({ seed, stain: 1.6 }), { tile: 8, foot: 3, grime: 0.13, roughness: 0.86 }));
}

// The Capitoline she-wolf on a column: Romulus and Remus, and the founding story the city
// told about itself.
export function sheWolfColumn({ height = 13, seed = 21 } = {}) {
  const g = group();
  const stone = [], bronze = [];
  const S = height / 13, colH = height * 0.4;
  for (const [w, h, y, tone] of [[4.6, 0.6, 0.3, TRAVERTINE_SHADE], [3.9, 0.5, 0.85, MARBLE]]) put(stone, new THREE.BoxGeometry(w * S, h * S, w * S), tone, [0, y * S, 0]);
  column(stone, { at: [0, 1.1 * S, 0], height: colH, radius: 0.95 * S, color: MARBLE, order: 'corinthian' });
  const top = 1.1 * S + colH + 0.35 * S;
  put(stone, new THREE.BoxGeometry(2.3 * S, 0.7 * S, 5.4 * S), 0xd9cfbc, [0, top, 0]);
  g.add(masonryMesh(stone, plasterTile({ seed, stain: 1.4 }), { tile: 7, foot: 2 }));

  // The wolf, about the size of the real bronze: head turned to her left, ribs showing, standing four
  // square over the two boys. Everything here is one Group unit = one foot before `S`.
  const y0 = (top + 0.35 * S) / S, B = 0x6d7a54, D = 0x4f5a3e;
  const tube = (points, radii, tone = B, seg = 18, rad = 14) => put(bronze, taperedTube(points.map(([x, y, z]) => [x, y + y0, z]), radii, { tubularSegments: seg, radialSegments: rad }), tone);
  const ball = (x, y, z, r, scale = [1, 1, 1], tone = B) => put(bronze, new THREE.SphereGeometry(r, 16, 12), tone, [x, y + y0, z], null, { scale });
  tube([[0, 2.55, -1.95], [0, 2.75, -1.4], [0, 2.62, -0.5], [0, 2.66, 0.5], [0, 2.86, 1.3], [0, 3.15, 1.85]], [0.24, 0.55, 0.5, 0.62, 0.66, 0.42], B, 30, 20);
  tube([[0, 3.0, 1.45], [0.08, 3.5, 1.95], [0.3, 3.86, 2.2]], [0.5, 0.42, 0.34]);
  ball(0.44, 3.98, 2.3, 0.4, [1, 0.95, 1]);
  tube([[0.5, 3.95, 2.35], [0.86, 3.86, 2.5], [1.16, 3.78, 2.6]], [0.3, 0.2, 0.14]);
  ball(1.2, 3.82, 2.61, 0.09, [1, 1, 1], D);
  for (const z of [2.02, 2.52]) put(bronze, new THREE.ConeGeometry(0.15, 0.46, 10), B, [0.24, 4.42 + y0, z], [z > 2.3 ? 0.25 : -0.25, 0, 0.1]);
  for (const z of [2.12, 2.58]) ball(0.74, 4.06, z, 0.06, [1, 1, 1], 0x2c3222);
  for (let i = 0; i < 22; i++) { const a = i * 2.4, k = (i % 5) / 5; ball(Math.cos(a) * 0.44 + k * 0.16, 3.0 + k * 0.85, 1.55 + k * 0.55 + Math.sin(a) * 0.34, 0.14, [1, 1.5, 1], D); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) tube([[s * 0.4, 2.92, -0.25 + i * 0.26], [s * 0.6, 2.6, -0.2 + i * 0.26], [s * 0.4, 2.24, -0.14 + i * 0.26]], [0.04, 0.06, 0.04], B, 8, 6);
  for (const s of [-1, 1]) {
    tube([[s * 0.34, 2.8, -1.45], [s * 0.42, 1.95, -1.25], [s * 0.4, 1.2, -1.75], [s * 0.4, 0.2, -1.6]], [0.42, 0.34, 0.16, 0.13]);
    tube([[s * 0.36, 2.7, 1.3], [s * 0.4, 1.7, 1.42], [s * 0.4, 0.95, 1.4], [s * 0.4, 0.2, 1.46]], [0.36, 0.24, 0.17, 0.13]);
    ball(s * 0.4, 0.12, -1.46, 0.2, [1, 0.62, 1.5]); ball(s * 0.4, 0.12, 1.6, 0.2, [1, 0.62, 1.5]);
  }
  tube([[0, 2.75, -1.95], [0, 2.2, -2.35], [0.05, 1.3, -2.4], [0.1, 0.7, -2.2]], [0.16, 0.15, 0.13, 0.07]);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) put(bronze, new THREE.ConeGeometry(0.1, 0.3, 8), B, [s * 0.17, 2.0 + y0, -0.55 + i * 0.4], [Math.PI, 0, 0]);
  // Romulus and Remus: one kneeling, one sitting, both reaching up.
  for (const [z, turn, lean] of [[-0.35, 0.5, 0.1], [0.55, -0.6, -0.08]]) {
    const own = [];
    const limb = (points, radii) => put(own, taperedTube(points, radii, { tubularSegments: 10, radialSegments: 10 }), B);
    limb([[0, 0.24, 0], [0, 0.6, 0.02], [0, 0.98, 0]], [0.25, 0.26, 0.18]);
    put(own, new THREE.SphereGeometry(0.21, 14, 10), B, [0, 1.27, 0.03]);
    for (const s of [-1, 1]) { limb([[s * 0.18, 0.9, 0], [s * 0.3, 1.18, 0.12], [s * 0.18, 1.6, 0.16]], [0.08, 0.075, 0.06]); limb([[s * 0.13, 0.26, 0], [s * 0.26, 0.24, 0.42], [s * 0.2, 0.06, 0.12]], [0.14, 0.11, 0.07]); }
    put(bronze, mergeParts(own), 0xffffff, [lean, y0, z], [0, turn, 0], { keepColor: true });
  }
  const statue = partsMesh(bronze, { roughness: 0.42, metalness: 0.35 });
  statue.scale.setScalar(S);
  g.add(statue);
  return g;
}

// A nasone -- the cast-iron street fountain that still runs all over Rome, day and night,
// straight off the ancient aqueducts.
export function romanFountain({ height = 3.6, seed = 23 } = {}) {
  const g = group();
  const parts = [];
  parts.push({ geometry: new THREE.CylinderGeometry(1.15, 1.3, 0.35, 16), color: 0x8a8378, position: [0, 0.175, 0] });
  parts.push({ geometry: new THREE.CylinderGeometry(0.95, 1.0, 0.6, 16), color: 0x6f6a62, position: [0, 0.62, 0] });
  parts.push({ geometry: new THREE.CylinderGeometry(0.9, 0.9, 0.12, 16), color: 0x4d6a70, position: [0, 0.9, 0] });
  parts.push({ geometry: new THREE.CylinderGeometry(0.3, 0.36, height - 0.9, 14), color: 0x4a4640, position: [0, 0.9 + (height - 0.9) / 2, 0] });
  parts.push({ geometry: new THREE.CylinderGeometry(0.36, 0.3, 0.28, 14), color: 0x3f3b36, position: [0, height - 0.1, 0] });
  // The spout is the "big nose" the thing is named after -- a curved pipe, always running.
  const spout = new THREE.TorusGeometry(0.34, 0.075, 8, 14, Math.PI * 0.62);
  parts.push({ geometry: spout, color: 0x3f3b36, position: [0, height - 0.42, 0.3], rotation: [Math.PI / 2, 0, 1.4] });
  g.add(mergedMesh(parts, { roughness: 0.72, metalness: 0.3, ...relief('metal', { seed, repeat: 3 }) }));
  // Water: one thin, always-falling stream.
  const water = mesh(
    new THREE.CylinderGeometry(0.045, 0.07, height - 1.5, 8),
    standard({ color: 0xbfe4ee, transparent: true, opacity: 0.62, roughness: 0.2, metalness: 0.1 }),
    0, 0.9 + (height - 1.5) / 2, 0.62,
  );
  water.castShadow = false;
  g.add(water);
  return g;
}

// Basalt paving. Roman streets were laid in big polygonal blocks of volcanic basalt, and
// the irregular jigsaw is what makes them look Roman rather than merely cobbled.
export function basaltPaving({ width = 16, depth = 30, seed = 27 } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  const cell = 2.0;
  const cols = Math.max(2, Math.round(width / cell));
  const rows = Math.max(2, Math.round(depth / cell));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = (i - (cols - 1) / 2) * cell + randomIn(rng, -0.22, 0.22);
      const z = (j - (rows - 1) / 2) * cell + randomIn(rng, -0.22, 0.22);
      const s = randomIn(rng, 0.78, 1.06);
      parts.push({
        geometry: new THREE.CylinderGeometry(cell * 0.6 * s, cell * 0.58 * s, 0.22, rng() < 0.5 ? 5 : 6),
        color: [0x4c4a48, 0x565350, 0x434140, 0x5e5a56][(i + j) % 4],
        position: [x, 0.11, z],
        rotation: [0, rng() * Math.PI, 0],
      });
    }
  }
  return group(mergedMesh(parts, { roughness: 0.94, ...relief('stone', { seed, repeat: 5 }) }));
}

// A gladiators' practice yard: raked sand inside a rail, a wooden post to hack at, and a rack of
// wooden swords and wicker shields. Rome's biggest gladiator school stood right beside the Colosseum.
export function gladiatorYard({ radius = 26, seed = 41 } = {}) {
  const g = group(), rng = seededRandom(seed);
  const sand = tintGeometry(new THREE.CircleGeometry(radius, 72, 0, Math.PI * 2).rotateX(-Math.PI / 2), () => [1, 1, 1]);
  const rake = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e4cf9e'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) { ctx.strokeStyle = `rgba(${i % 2 ? '120,92,50' : '255,244,214'},${0.1 + rng() * 0.12})`; ctx.lineWidth = 1 + rng() * 2; ctx.beginPath(); ctx.arc(w / 2, h / 2, 6 + i * 3.3, rng() * 6, rng() * 6 + 5); ctx.stroke(); }
    for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(110,84,46,${rng() * 0.2})`; ctx.fillRect(rng() * w, rng() * h, 1.6, 1.6); }
  });
  const floor = mesh(sand, standard({ map: rake, bumpMap: rake, bumpScale: 0.5, roughness: 1 }), 0, 0.14, 0);
  floor.castShadow = false;
  g.add(floor);
  const wood = [], posts = 30, W = [0x8a6a44, 0x9a784f, 0x7a5a38];
  const spot = (i) => [Math.cos((i / posts) * Math.PI * 2) * radius, Math.sin((i / posts) * Math.PI * 2) * radius];
  for (let i = 0; i < posts; i++) {
    const [x, z] = spot(i), [x1, z1] = spot(i + 1);
    put(wood, new THREE.CylinderGeometry(0.2, 0.24, 3, 10), W[i % 3], [x, 1.5, z]);
    for (const y of [1.2, 2.5]) put(wood, new THREE.CylinderGeometry(0.11, 0.12, Math.hypot(x1 - x, z1 - z), 8).rotateZ(Math.PI / 2), W[(i + 1) % 3], [(x + x1) / 2, y, (z + z1) / 2], [0, -Math.atan2(z1 - z, x1 - x), 0]);
  }
  const px = -radius * 0.05, pz = radius * 0.62;
  put(wood, new THREE.CylinderGeometry(0.42, 0.5, 6, 14), 0x9a784f, [px, 3, pz]);
  put(wood, new THREE.CylinderGeometry(0.62, 0.62, 1.4, 16), 0xc9a870, [px, 4.1, pz]);
  // The rack.
  const rx = radius * 0.5, rz = -radius * 0.66;
  for (const s of [-1, 1]) put(wood, new THREE.BoxGeometry(0.3, 4.2, 0.3), 0x7a5a38, [rx + s * 3, 2.1, rz]);
  for (const y of [1.4, 3.6]) put(wood, new THREE.BoxGeometry(6.6, 0.22, 0.4), 0x8a6a44, [rx, y, rz]);
  for (let i = 0; i < 4; i++) { put(wood, new THREE.BoxGeometry(0.2, 2.3, 0.08), 0xc9a870, [rx - 2.5 + i * 0.7, 2.7, rz + 0.3], [-0.12, 0, 0]); put(wood, new THREE.BoxGeometry(0.62, 0.12, 0.16), 0x7a5a38, [rx - 2.5 + i * 0.7, 3.5, rz + 0.22]); }
  for (let i = 0; i < 2; i++) { put(wood, new THREE.CylinderGeometry(1.2, 1.2, 0.18, 28), 0xc2a066, [rx + 0.9 + i * 1.5, 1.6 + i * 0.2, rz + 0.5 + i * 0.14], [Math.PI / 2 - 0.2, 0, 0]); for (const k of [0.4, 0.8]) put(wood, new THREE.TorusGeometry(k, 0.05, 6, 24), 0x8f6f3e, [rx + 0.9 + i * 1.5, 1.6 + i * 0.2, rz + 0.62 + i * 0.14], [-0.2, 0, 0]); }
  g.add(partsMesh(wood, { roughness: 0.9, ...relief('wood', { seed, repeat: 2 }) }));
  return g;
}
