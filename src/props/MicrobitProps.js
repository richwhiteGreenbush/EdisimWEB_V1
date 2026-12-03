import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, relief, seededRandom } from '../PropKit.js';
import { extrudeOutline, roundedOutline, revolve, mergeParts, put, xformed } from './LoftKit.js';

// micro:bit Lab -- the props for the world that holds the two 3D micro:bit projects (Tilt Rover and
// Shake Table). See edusim-microbit-plan.md, section 6, and the layout in WorldPresets.js.
//
// The Tilt Rover reuses the Robot Challenge World's `robot` as it is; only its pad is new, because
// the figure-eight it has to carry is twice the size of any of that world's marks. The Shake Table is
// FOUR kinds of object, and that split is the whole design of the station:
//
//   `shake-table`        the fixed base: footing, rails and the shaker box. It carries the program that
//                        READS the micro:bit, and it never moves (its program moves nothing).
//   `shake-table-deck`   the platform. It FOLLOWS the shaker: one shared number, `shake`.
//   `mb-model-building`  three buildings standing on the deck. Each is its own record, so each can be
//                        given its own program: the base-isolator challenge is one of them moving half
//                        as much as the deck.
//   `mb-seismo-pen`      the pen on the seismograph, which draws `shake` as a trace with the marker.
//
// WHY THE DECK IS NOT THE THING THAT READS THE BOARD: everything on the table has to move in step,
// frame for frame, or a building jumps half a foot off the deck it is standing on. A program steps at
// the speed of its own blocks (one frame per move, one per LED block, one per pass of `forever`), so a
// deck that also drew the LED bar would run three frames a pass while a building ran two, and they
// would drift apart. So the shaker does the reading and the LEDs, and the deck and every building run
// the SAME two-frame loop, started by the same cue in the same frame: they cannot drift.
//
// House rules: feet at scale 1, origin at base centre, fresh materials per call, seededRandom never
// Math.random. See PropKit.js and LoftKit.js.

// ---------------------------------------------------------------------------
// Numbers the layout and the programs share
// ---------------------------------------------------------------------------

// The rover pad. The figure-eight is two circles of radius `radius` whose centres sit on the pad's
// long (local X) axis, crossing at the origin, where the rover starts facing local +Z: a circle
// centred at (R, 0) passes through the origin with its tangent along Z, so driving off the start
// line and steering either way puts the rover on one of the two loops.
export const PAD = { length: 34, width: 20, radius: 7, top: 0.19 };

// The shake table. Rails run along the base's local X; the deck is authored along ITS local Z (the
// way it moves, since `move forward` is +Z) and the layout turns it a quarter so the two agree.
export const TABLE = {
  length: 20, depth: 8,
  railTop: 1.5, // the deck stands here
  deckLength: 13, deckWidth: 7,
  deckTop: 0.6, // above the deck's own origin, so buildings stand at railTop + deckTop
  spots: [-4.5, 0, 4.5], // the three buildings, along the deck's length
};

// The seismograph's paper, and the pen's rows on it. The pen draws `ROWS` lines from the top down,
// `steps` moves of `step` feet each, every line one `gap` below the last: a drum recorder's sheet.
export const SEISMO = {
  width: 13, paperBottom: 1.6, paperTop: 9.0, paperZ: 0.3,
  rows: 4, gap: 1.6, firstRow: 7.7, left: -5.6, step: 1 / 30, steps: 336,
  gain: 0.6, // feet of trace per foot of table movement
};
SEISMO.rowLength = SEISMO.step * SEISMO.steps;

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------

// The board's own teal (the block category's colour, #0f9fa8) carries the world, so a student
// learns it as "the micro:bit colour" before they open a program.
export const MB = {
  teal: 0x0f9fa8,
  tealDeep: 0x0b7a81,
  gold: 0xd9a93b,
  board: 0x1c2a33,
  led: 0xff3b30,
  concrete: 0xbdb8ad,
  concreteDark: 0xa39e93,
  paint: 0xf4f1e8,
  steel: 0x8d959c,
  steelDark: 0x4a5158,
  hazard: 0xf2c230,
  ink: 0x22262b,
  paper: 0xf3eedf,
  rover: '#e0452e',
};

const hex = (c) => `#${new THREE.Color(c).getHexString()}`;

// ---------------------------------------------------------------------------
// Local helpers
// ---------------------------------------------------------------------------

// `revolve` decides its winding from the profile's direction, so a profile written bottom-up comes
// out inside out; see RobotProps.lathed and SeattleProps for the measurement.
function lathed(profile, opts) {
  return revolve([...profile].reverse(), opts);
}

// A flat plate laid on the ground and turned in plan. Baked as a matrix in the order wanted, never
// as a part Euler: mergeParts composes Rx*Ry*Rz and tips a turned plate out of the paving (RobotProps).
function laid(geometry, rotY = 0) {
  return xformed(geometry, new THREE.Matrix4().makeRotationY(rotY)
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
}

function box(list, w, h, d, color, x, y, z) {
  put(list, new THREE.BoxGeometry(w, h, d), color, [x, y, z]);
}

function cylinder(list, rTop, rBottom, h, color, x, y, z, rot = null, sides = 16) {
  put(list, new THREE.CylinderGeometry(rTop, rBottom, h, sides), color, [x, y, z], rot);
}

function solid(parts, params = {}) {
  return mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.7, metalness: 0.08, ...params }));
}

// A printed plane: a canvas on a quad, its map doubling as the emissive map so it stays legible at
// any sun angle. Text is FITTED, never drawn at a guessed size: this project has had that bug five
// times (cardTexture, standingSign, welcomeBoard, the chalk blackboard, tutorialBoard).
function printed(width, height, draw, { pixelsPerFoot = 110, glow = 0.35 } = {}) {
  const texture = canvasTexture(Math.round(width * pixelsPerFoot), Math.round(height * pixelsPerFoot), draw);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    standard({ map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.6, metalness: 0.02 }));
  plane.castShadow = false;
  plane.receiveShadow = false;
  return plane;
}

function fit(ctx, text, weight, size, room) {
  let px = size;
  ctx.font = `${weight} ${px}px "Helvetica Neue", Arial, sans-serif`;
  while (px > 10 && ctx.measureText(text).width > room) {
    px -= 2;
    ctx.font = `${weight} ${px}px "Helvetica Neue", Arial, sans-serif`;
  }
  return px;
}

// A label plate: a dark face with one line of large type and an optional small one under it.
function labelPlate(width, height, title, subtitle = '', { accent = MB.teal, glow = 0.35 } = {}) {
  return printed(width, height, (ctx, w, h) => {
    ctx.fillStyle = '#1b2026';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = hex(accent);
    ctx.fillRect(0, h - h * 0.08, w, h * 0.08);
    ctx.fillStyle = '#f4f6f8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const big = fit(ctx, title, '800', Math.round(h * (subtitle ? 0.42 : 0.6)), w * 0.9);
    ctx.fillText(title, w / 2, subtitle ? h * 0.36 : h * 0.48);
    if (subtitle) {
      ctx.fillStyle = 'rgba(244,246,248,0.78)';
      fit(ctx, subtitle, '500', Math.round(Math.min(big * 0.5, h * 0.22)), w * 0.9);
      ctx.fillText(subtitle, w / 2, h * 0.72);
    }
  }, { glow });
}

// ---------------------------------------------------------------------------
// The rover pad
// ---------------------------------------------------------------------------

// A test pad with a painted figure-eight. Built like RobotProps.robotPad (a two-tone slab, the marks
// as geometry rather than a texture, since a 0.5ft line on a 34ft slab is a handful of texels and
// mips to nothing), but twice the size: a rover steered by hand needs room to get it wrong.
//
// THE TWO LOOPS CROSS, and two coplanar paint rings z-fight wherever they overlap. The second loop
// sits 0.01ft higher than the first, which is invisible from anywhere a student stands and removes
// the shimmer at the crossing entirely.
export function roverPad({ seed = 5, length = PAD.length, width = PAD.width, radius = PAD.radius, accent = MB.teal } = {}) {
  const parts = [];
  const TOP = PAD.top;
  const hl = length / 2;
  const hw = width / 2;
  const slab = (halfW, halfD, thick, y, color, ease) => {
    put(parts, laid(extrudeOutline(roundedOutline(halfW, halfD, ease, 3), thick)), color, [0, y - thick / 2, 0]);
  };
  slab(hl + 0.45, hw + 0.45, 0.3, TOP - 0.06, 0xd2cec2, 0.9);
  slab(hl, hw, 0.34, TOP, 0xc3bdae, 0.7);

  const ring = (cx, cz, r, w, color, lift = 0) => {
    const r0 = r - w / 2;
    const r1 = r + w / 2;
    put(parts, lathed([[r0, 0], [r1, 0], [r1, 0.05], [r0, 0.05], [r0, 0]], { segments: 96 }), color,
      [cx, TOP + 0.005 + lift, cz]);
  };
  const bar = (x, z, len, rot, w, color, lift = 0) => {
    put(parts, laid(extrudeOutline(roundedOutline(len / 2, w / 2, w / 2.2, 2), 0.05), rot), color, [x, TOP + 0.02 + lift, z]);
  };
  const chevron = (x, z, rot, color) => {
    put(parts, laid(extrudeOutline([[0, 0.9], [0.62, -0.1], [0.34, -0.42], [0, 0.16], [-0.34, -0.42], [-0.62, -0.1]], 0.05), rot),
      color, [x, TOP + 0.06, z]);
  };

  // The figure-eight.
  ring(-radius, 0, radius, 0.5, accent);
  ring(radius, 0, radius, 0.5, accent, 0.01);
  // Chevrons round each loop, pointing the way a rover goes that leaves the start line forward and
  // steers RIGHT first: round the left-hand loop, back through the crossing, then round the right-hand
  // one. Which way is not the challenge; going all the way round both is.
  //
  // A point on a loop is c + R(cos a, sin a) in (x, z). The rover starts at a = 0 on the left loop
  // heading +Z, so it goes round that loop with a INCREASING; it enters the right loop at a = pi still
  // heading +Z, so round that one a DECREASES. A chevron's point is its outline's +Y, which laid()
  // sends to +Z, so pointing it along (tx, tz) takes the yaw atan2(tx, tz).
  for (const [cx, dir, angles] of [[-radius, 1, [0.5, 1, 1.5]], [radius, -1, [0.5, 0, -0.5]]]) {
    for (const k of angles) {
      const a = k * Math.PI;
      const tx = dir * -Math.sin(a);
      const tz = dir * Math.cos(a);
      chevron(cx + Math.cos(a) * radius, Math.sin(a) * radius, Math.atan2(tx, tz), MB.paint);
    }
  }
  // The start: a white bar across the crossing and a ring round the spot the rover stands on.
  bar(0, 0, 3.6, 0, 0.42, MB.paint, 0.04);
  ring(0, 0, 1.3, 0.34, MB.paint, 0.05);

  // Scale ticks along the near edge, one every two feet, so a student can say how big their
  // initials came out.
  for (let x = -hl + 1; x <= hl - 1 + 1e-6; x += 2) {
    bar(x, hw - 0.9, (Math.round(x) % 10 === 0) ? 1.2 : 0.7, Math.PI / 2, 0.16, MB.paint);
  }

  // Corner studs: they are what stop a slab reading as a rug.
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    cylinder(parts, 0.26, 0.3, 0.16, MB.steel, sx * (hl - 0.7), TOP + 0.05, sz * (hw - 0.7), null, 14);
  }

  const objects = [mesh(mergeParts(parts), standard({
    vertexColors: true, roughness: 0.88, metalness: 0.04,
    ...relief('stone', { seed, repeat: 9, strength: 0.5 }),
  }))];
  objects[0].castShadow = false;
  objects[0].receiveShadow = true;

  // The name plate, tipped up at the near-left corner, off the painted path.
  const plate = labelPlate(5.6, 1.5, 'TILT ROVER', 'tilt to drive  ·  A pen down  ·  B pen up', { accent });
  plate.position.set(-(hl - 4.2), TOP + 0.62, hw - 0.35);
  plate.rotation.x = -0.42;
  objects.push(plate);
  return group(...objects);
}

// ---------------------------------------------------------------------------
// The shake table
// ---------------------------------------------------------------------------

// The fixed half: a concrete footing, two rails on pedestals, and the shaker box at one end with a
// connecting rod reaching toward the deck. The program that reads the micro:bit rides on THIS object,
// so a student clicks the machine that makes the shaking, not the thing being shaken.
export function shakeTable({ accent = MB.teal } = {}) {
  const parts = [];
  const L = TABLE.length;
  const D = TABLE.depth;
  // Footing.
  box(parts, L, 0.5, D, MB.concrete, 0, 0.25, 0);
  box(parts, L + 0.3, 0.12, D + 0.3, MB.concreteDark, 0, 0.06, 0);
  // Rails on pedestals, along X. The rail top is TABLE.railTop, where the deck's bogies stand.
  for (const z of [-2.4, 2.4]) {
    for (let x = -6.5; x <= 6.5 + 1e-6; x += 2.6) box(parts, 0.7, 0.7, 0.9, MB.steelDark, x, 0.85, z);
    box(parts, 14.6, 0.16, 0.7, MB.steelDark, 0, 1.28, z);
    box(parts, 14.6, 0.14, 0.34, MB.steel, 0, TABLE.railTop - 0.07, z);
    // End stops.
    for (const sx of [-1, 1]) box(parts, 0.3, 0.5, 0.6, MB.hazard, sx * 7.45, 1.55, z);
  }
  // A hazard stripe round the footing's top edge: a moving machine is fenced off by paint.
  for (const z of [-D / 2 + 0.2, D / 2 - 0.2]) box(parts, L - 0.4, 0.04, 0.3, MB.hazard, 0, 0.52, z);

  const objects = [solid(parts, { roughness: 0.75, ...relief('metal', { seed: 3, repeat: 4, strength: 0.25 }) })];
  const plate = labelPlate(5.2, 0.42, 'SHAKE TABLE', '', { accent });
  plate.position.set(-2.5, 0.25, D / 2 + 0.16);
  objects.push(plate);
  return group(...objects);
}

// The shaker: the motor box at the end of the table, and THE OBJECT THAT READS THE micro:bit. Its
// own record, so its green arrow floats over the machine a student is meant to press rather than in
// the middle of the buildings, where the arrow of a program on the whole table would sit. A teal box,
// a motor drum, a connecting rod toward the deck, and an LED face showing a bar, which is what the
// real board shows while it shakes. Faces +Z; the rod points along -X, toward the table.
export function shaker({ accent = MB.teal } = {}) {
  const parts = [];
  box(parts, 1.9, 3.2, 4.2, accent, 0, 1.6, 0);
  box(parts, 2.0, 0.18, 4.3, MB.tealDeep, 0, 3.29, 0);
  cylinder(parts, 0.55, 0.55, 1.6, MB.steel, 0, 3.92, 0, [Math.PI / 2, 0, 0], 20);
  // The rod stops short of the deck's resting edge, so a deck that moves never passes through it.
  cylinder(parts, 0.16, 0.16, 0.3, MB.steel, -1.1, 2.3, 0, [0, 0, Math.PI / 2], 12);
  box(parts, 0.3, 1.0, 1.0, MB.steelDark, -1.25, 2.3, 0);
  const objects = [solid(parts, { roughness: 0.6, ...relief('metal', { seed: 4, repeat: 3, strength: 0.2 }) })];
  const face = printed(1.7, 1.7, (ctx, w, h) => {
    ctx.fillStyle = '#16303a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4f6f8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fit(ctx, 'SHAKER', '800', Math.round(h * 0.18), w * 0.86);
    ctx.fillText('SHAKER', w / 2, h * 0.13);
    // A five-by-five bar, three rows lit: what the LEDs show while it shakes.
    const cell = h * 0.14;
    const x0 = w / 2 - cell * 2.5;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        ctx.fillStyle = r >= 2 ? '#ff4a3a' : '#3a2522';
        ctx.beginPath();
        ctx.arc(x0 + cell * (c + 0.5), h * 0.26 + cell * (r + 0.5), cell * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, { glow: 0.5 });
  face.position.set(0, 2.0, 2.1 + 0.005);
  objects.push(face);
  return group(...objects);
}

// The moving half: a steel plate on four bogies, hazard-striped round its edge, with a bolt grid on
// top. Authored along its own Z, the way it moves. Origin at the bottom of the bogies, which the
// layout stands on the rails.
export function shakeTableDeck() {
  const parts = [];
  const W = TABLE.deckWidth;
  const LEN = TABLE.deckLength;
  const top = TABLE.deckTop;
  for (const x of [-2.4, 2.4]) {
    for (const z of [-LEN / 2 + 1.4, LEN / 2 - 1.4]) {
      box(parts, 0.8, 0.26, 1.5, MB.steelDark, x, 0.13, z);
    }
  }
  box(parts, W, 0.34, LEN, 0x6f7a84, 0, top - 0.17, 0);
  // The hazard edge: alternate yellow and black blocks, a hair proud of the plate.
  const blocks = Math.round(LEN / 0.8);
  for (let i = 0; i < blocks; i++) {
    const z = -LEN / 2 + (i + 0.5) * (LEN / blocks);
    const c = i % 2 ? MB.ink : MB.hazard;
    for (const sx of [-1, 1]) box(parts, 0.36, 0.36, LEN / blocks, c, sx * (W / 2 - 0.16), top - 0.16, z);
  }
  for (let i = 0; i < 8; i++) {
    const x = -W / 2 + (i + 0.5) * (W / 8);
    for (const sz of [-1, 1]) box(parts, W / 8, 0.36, 0.36, i % 2 ? MB.hazard : MB.ink, x, top - 0.16, sz * (LEN / 2 - 0.16));
  }
  // Bolt grid: the plate is drilled every foot so a model can be fixed anywhere.
  for (let x = -2.5; x <= 2.5 + 1e-6; x += 1) {
    for (let z = -5.5; z <= 5.5 + 1e-6; z += 1) {
      cylinder(parts, 0.07, 0.07, 0.03, 0x3a4047, x, top + 0.005, z, null, 8);
    }
  }
  return group(solid(parts, { roughness: 0.55, metalness: 0.2, ...relief('metal', { seed: 9, repeat: 5, strength: 0.25 }) }));
}

// ---------------------------------------------------------------------------
// The model buildings
// ---------------------------------------------------------------------------

// Three model buildings at about 1:20, each a different shape on purpose: a tall slim tower, a
// squat block of flats and a house with a pitched roof. Built here rather than taken from the Build a
// City kit, because those pieces are life size, seat their foundations 2.5ft into the ground (which
// would hang below a raised deck), and are far more geometry than a model on a table needs.
// Square in plan and symmetrical, so the layout can turn them any way the deck needs.
export function modelBuilding({ style = 'tower', color = null, seed = 3 } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  const dark = 0x27313b;
  const base = (w) => box(parts, w + 0.4, 0.12, w + 0.4, 0x5a6168, 0, 0.06, 0);
  if (style === 'tower') {
    const w = 2.1;
    const H = 9;
    const body = color ?? 0x4f8fd6;
    base(w);
    box(parts, w, H, w, dark, 0, 0.12 + H / 2, 0);
    // A floor band every storey, proud of the glass: the horizontal lines are what read as "office
    // tower" from across the yard, not windows.
    for (let y = 0.12 + 0.75; y < H; y += 0.75) box(parts, w + 0.08, 0.12, w + 0.08, body, 0, y, 0);
    box(parts, w + 0.12, 0.3, w + 0.12, body, 0, 0.12 + H, 0);
    box(parts, 0.9, 0.5, 0.9, 0x8d959c, 0, 0.12 + H + 0.4, 0);
    cylinder(parts, 0.04, 0.05, 1.6, 0x8d959c, 0, 0.12 + H + 1.45, 0, null, 8);
  } else if (style === 'block') {
    const w = 3.2;
    const H = 4.4;
    const body = color ?? 0xc4673f;
    base(w);
    box(parts, w, H, w, body, 0, 0.12 + H / 2, 0);
    box(parts, w + 0.14, 0.2, w + 0.14, 0xe9e2d0, 0, 0.12 + H, 0);
    // Windows on all four faces, proud of the brick: four storeys of four.
    for (let floor = 0; floor < 4; floor++) {
      const y = 0.12 + 0.75 + floor * 1.0;
      for (let k = 0; k < 4; k++) {
        const t = -w / 2 + 0.4 + k * ((w - 0.8) / 3);
        box(parts, 0.42, 0.55, 0.06, dark, t, y, w / 2 + 0.02);
        box(parts, 0.42, 0.55, 0.06, dark, t, y, -w / 2 - 0.02);
        box(parts, 0.06, 0.55, 0.42, dark, w / 2 + 0.02, y, t);
        box(parts, 0.06, 0.55, 0.42, dark, -w / 2 - 0.02, y, t);
      }
    }
  } else {
    // The house: walls, a gable roof built as one closed prism, a door and four windows.
    const w = 2.8;
    const H = 1.9;
    const body = color ?? 0xf0e2b6;
    base(w);
    box(parts, w, H, w, body, 0, 0.12 + H / 2, 0);
    const rise = 1.3;
    const roof = extrudeOutline([[-w / 2 - 0.25, 0], [w / 2 + 0.25, 0], [0, rise]], w + 0.3);
    put(parts, roof, 0xa8433a, [0, 0.12 + H, 0]);
    cylinder(parts, 0.18, 0.18, 0.9, 0x8a5a44, 0.7, 0.12 + H + 0.75, 0.4, null, 10);
    for (const s of [-1, 1]) {
      box(parts, 0.55, 0.5, 0.06, dark, s * 0.75, 0.12 + 1.2, w / 2 + 0.02);
      box(parts, 0.55, 0.5, 0.06, dark, s * 0.75, 0.12 + 1.2, -w / 2 - 0.02);
    }
    box(parts, 0.55, 1.05, 0.06, 0x6b4a33, 0, 0.12 + 0.52, w / 2 + 0.02);
  }
  void rng;
  return group(solid(parts, { roughness: 0.7 }));
}

// ---------------------------------------------------------------------------
// The seismograph
// ---------------------------------------------------------------------------

// A drum recorder stood up as a wall: a sheet of paper between two rollers, a rail along the top for
// the pen's carriage, and a header. The sheet is printed with the pen's row lines, so a student can
// see where each line of the record starts. Faces +Z; the pen (`seismoPen`) moves in front of it.
export function seismograph({ accent = MB.teal } = {}) {
  const parts = [];
  const W = SEISMO.width;
  const bottom = SEISMO.paperBottom;
  const top = SEISMO.paperTop;
  const H = top - bottom;
  // Posts and feet.
  for (const sx of [-1, 1]) {
    box(parts, 0.5, top + 1.6, 0.5, MB.steelDark, sx * (W / 2 + 0.45), (top + 1.6) / 2, 0);
    box(parts, 0.9, 0.2, 2.4, MB.steelDark, sx * (W / 2 + 0.45), 0.1, 0.2);
  }
  // Backing board, then the two rollers the paper runs between.
  box(parts, W + 0.4, H + 0.6, 0.2, 0x39424b, 0, bottom + H / 2, 0);
  for (const y of [bottom - 0.05, top + 0.05]) {
    cylinder(parts, 0.3, 0.3, W + 0.6, 0xd7d2c4, 0, y, SEISMO.paperZ - 0.1, [0, 0, Math.PI / 2], 20);
  }
  // The pen's rail along the top, and the header panel.
  box(parts, W + 0.9, 0.18, 0.3, MB.steel, 0, top + 0.6, SEISMO.paperZ + 0.4);
  box(parts, W + 1.4, 1.1, 0.3, accent, 0, top + 1.55, 0);

  const objects = [solid(parts, { roughness: 0.65, ...relief('metal', { seed: 5, repeat: 4, strength: 0.2 }) })];

  // The paper. Row lines exactly where the pen draws them, and a light time grid.
  const paper = printed(W, H, (ctx, w, h) => {
    const ppf = w / W;
    ctx.fillStyle = hex(MB.paper);
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(80,110,130,0.18)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= W + 1e-6; x += 1) {
      ctx.beginPath(); ctx.moveTo(x * ppf, 0); ctx.lineTo(x * ppf, h); ctx.stroke();
    }
    ctx.textBaseline = 'middle';
    for (let r = 0; r < SEISMO.rows; r++) {
      const y = (top - (SEISMO.firstRow - r * SEISMO.gap)) * ppf;
      ctx.strokeStyle = 'rgba(40,70,90,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo((W / 2 + SEISMO.left) * ppf, y);
      ctx.lineTo((W / 2 + SEISMO.left + SEISMO.rowLength) * ppf, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(40,70,90,0.7)';
      ctx.font = `600 ${Math.round(ppf * 0.3)}px "Helvetica Neue", Arial, sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(String(r + 1), (W / 2 + SEISMO.left - 0.15) * ppf, y);
    }
    ctx.fillStyle = 'rgba(40,70,90,0.75)';
    ctx.textAlign = 'right';
    ctx.font = `italic 500 ${Math.round(ppf * 0.28)}px Georgia, serif`;
    ctx.fillText('time  →', w - 0.25 * ppf, h - 0.3 * ppf);
  }, { pixelsPerFoot: 80, glow: 0.25 });
  paper.position.set(0, bottom + H / 2, SEISMO.paperZ);
  objects.push(paper);

  const header = printed(W + 1.2, 0.95, (ctx, w, h) => {
    ctx.fillStyle = '#0d6f77';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4f6f8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fit(ctx, 'SEISMOGRAPH  ·  the pen draws how far the table moves', '800', Math.round(h * 0.5), w * 0.94);
    ctx.fillText('SEISMOGRAPH  ·  the pen draws how far the table moves', w / 2, h * 0.52);
  }, { glow: 0.4 });
  header.position.set(0, top + 1.55, 0.16);
  objects.push(header);
  return group(...objects);
}

// The pen. Its tip touches the paper along its own +X; the layout turns it a quarter so that +X
// points at the sheet and its forward (+Z) runs along the rows. The marker draws at the object's
// origin lifted by its radius, so the stylus is authored at that height and its tip is where the
// line comes out.
export function seismoPen({ color = MB.ink } = {}) {
  const parts = [];
  const y = 0.125;
  // Stylus: a cone tip and a barrel, pointing along +X.
  cylinder(parts, 0.0, 0.07, 0.3, color, 0.15, y, 0, [0, 0, Math.PI / 2], 12);
  cylinder(parts, 0.09, 0.09, 1.0, MB.teal, -0.5, y, 0, [0, 0, Math.PI / 2], 14);
  cylinder(parts, 0.1, 0.1, 0.12, MB.gold, -1.06, y, 0, [0, 0, Math.PI / 2], 14);
  // A small carriage block the barrel is clamped in.
  box(parts, 0.36, 0.42, 0.42, MB.steelDark, -0.75, y, 0);
  return group(solid(parts, { roughness: 0.4, metalness: 0.15 }));
}

// ---------------------------------------------------------------------------
// The clear button
// ---------------------------------------------------------------------------

// One button that wipes every marker line in the world: the rover's drawings and the seismograph's
// record. The Hall of Light has the same thing; this one says "marks", not "light".
export function marksClearButton({ accent = '#e8372c' } = {}) {
  const parts = [];
  box(parts, 1.3, 3.0, 1.3, 0x39424b, 0, 1.5, 0);
  box(parts, 1.5, 0.14, 1.5, MB.steelDark, 0, 3.07, 0);
  put(parts, lathed([[0, 3.14], [0.52, 3.14], [0.52, 3.3], [0.42, 3.42], [0, 3.46]], { segments: 28 }),
    new THREE.Color(accent).getHex());
  const plate = printed(1.1, 0.8, (ctx, w, h) => {
    ctx.fillStyle = '#15171b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4f1e8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fit(ctx, 'CLEAR', '800', Math.round(h * 0.34), w * 0.9);
    ctx.fillText('CLEAR', w / 2, h * 0.36);
    fit(ctx, 'all the marks', '600', Math.round(h * 0.2), w * 0.9);
    ctx.fillText('all the marks', w / 2, h * 0.72);
  }, { glow: 0.4 });
  plate.position.set(0, 2.3, 0.66);
  return group(solid(parts, { roughness: 0.4 }), plate);
}

// ---------------------------------------------------------------------------
// The giant micro:bit
// ---------------------------------------------------------------------------

// The board itself, about eighty times life size, standing at the end of the avenue as the world's
// landmark: from the gate it says what this place is about before a word is read. A real micro:bit is
// 52 x 42 mm. It shows a smile on its LEDs. No logo: the shape, the 5 x 5 lights, the two buttons and
// the gold edge connector are what a student recognises, and the logo is somebody's trademark.
export function giantMicrobit({ width = 14, lift = 2.2, icon = '00000 01010 00000 10001 01110' } = {}) {
  const parts = [];
  const H = width * (42 / 52);
  const T = 0.5;
  const cy = lift + H / 2;
  // Stand.
  for (const sx of [-1, 1]) box(parts, 0.6, lift + 0.6, 0.9, MB.steelDark, sx * width * 0.3, (lift + 0.6) / 2, -0.4);
  box(parts, width * 0.75, 0.25, 2.2, MB.steelDark, 0, 0.12, -0.4);
  // The board: a rounded plate, in the black of the real one.
  put(parts, extrudeOutline(roundedOutline(width / 2, H / 2, width * 0.06, 5), T), MB.board, [0, cy, 0]);
  // Edge connector along the bottom: gold strips, five of them wide (the three rings and GND / 3V).
  const strip = H * 0.2;
  for (let i = 0; i < 25; i++) {
    const x = -width / 2 + width * 0.06 + (i + 0.5) * ((width * 0.88) / 25);
    const wide = [2, 7, 12, 17, 22].includes(i);
    box(parts, wide ? 0.42 : 0.2, strip, T + 0.04, MB.gold, x, lift + strip / 2 + 0.05, 0);
  }
  // Buttons A and B: a square housing with a round black cap.
  for (const sx of [-1, 1]) {
    const x = sx * width * 0.36;
    box(parts, width * 0.1, width * 0.1, T + 0.2, 0x8d959c, x, cy + H * 0.02, 0);
    cylinder(parts, width * 0.03, width * 0.03, 0.2, 0x15181b, x, cy + H * 0.02, T / 2 + 0.17, [Math.PI / 2, 0, 0], 20);
  }
  const objects = [solid(parts, { roughness: 0.5, metalness: 0.1 })];
  // The LEDs: a printed 5 x 5 grid, lit ones glowing, and the A / B labels.
  const rows = icon.split(' ');
  const face = printed(width * 0.5, width * 0.5, (ctx, w, h) => {
    ctx.fillStyle = hex(MB.board);
    ctx.fillRect(0, 0, w, h);
    const cell = w / 5;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const on = rows[r]?.[c] === '1';
        ctx.fillStyle = on ? '#ff3b30' : '#3b2a2a';
        ctx.fillRect(c * cell + cell * 0.36, r * cell + cell * 0.22, cell * 0.28, cell * 0.56);
      }
    }
  }, { pixelsPerFoot: 60, glow: 0.9 });
  face.position.set(0, cy + H * 0.06, T / 2 + 0.01);
  objects.push(face);
  for (const [sx, letter] of [[-1, 'A'], [1, 'B']]) {
    const label = printed(1.1, 1.1, (ctx, w, h) => {
      ctx.fillStyle = hex(MB.board);
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f4f6f8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(h * 0.8)}px "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(letter, w / 2, h / 2);
    }, { glow: 0.4 });
    label.position.set(sx * width * 0.36, cy + H * 0.02 + width * 0.09, T / 2 + 0.01);
    objects.push(label);
  }
  return group(...objects);
}

// ---------------------------------------------------------------------------
// The yard
// ---------------------------------------------------------------------------

// The paving: an avenue from the gate to the landmark and an apron under each station. One prop, so
// there are no seams between separately placed slabs (The Neighborhood's rule), and laid a hair above
// the terrain on a dead-flat theme. Teal lane lines down both edges of the avenue.
export function labYard({ avenueWidth = 14, from = 70, to = -32, aprons = [] } = {}) {
  const parts = [];
  const thick = 0.06;
  const len = from - to;
  const mid = (from + to) / 2;
  box(parts, avenueWidth, thick, len, MB.concrete, 0, thick / 2, mid);
  for (const sx of [-1, 1]) box(parts, 0.35, thick, len - 2, MB.teal, sx * (avenueWidth / 2 - 0.6), thick / 2 + 0.006, mid);
  // Expansion joints every 6ft: what makes a grey strip read as paving.
  for (let z = to + 6; z < from; z += 6) box(parts, avenueWidth - 1.6, thick, 0.08, MB.concreteDark, 0, thick / 2 + 0.004, z);
  for (const a of aprons) box(parts, a.w, thick, a.d, MB.concreteDark, a.x, thick / 2 - 0.004, a.z);
  const m = solid(parts, { roughness: 0.92, ...relief('stone', { seed: 21, repeat: 16, strength: 0.4 }) });
  m.castShadow = false;
  m.receiveShadow = true;
  return group(m);
}
