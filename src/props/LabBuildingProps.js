import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom, randomIn, relief } from '../PropKit.js';
import { revolve, put, mergeParts } from './LoftKit.js';

// THE LABORATORY's building (per Rich, 2026-11-28): a walk-in school science laboratory, a
// PROP_BUILDERS key placed by laboratoryLayout() and shown in the Model Database through a `prop:`
// entry in src/models/catalogLab.js. Keys are PERSISTED: add only.
//
// A bright modern school lab at LIFE SIZE, in feet: 90 x 60ft outside, 88 x 58ft inside, 15.5ft to
// the ceiling, origin at the base centre, the entrance in the middle of the +Z wall. It is a hero
// a student WALKS INTO, so it follows the Greenbush Science Center's rules (GreenbushProps.js):
//
//  * THE FLOOR IS AT GROUND LEVEL (its top is at y = 0.1). PlayerController walks on the terrain
//    and never on props, so a raised floor would put a student's eyes below it. Stand the building
//    on FLAT ground: terrain rising inside the footprint pokes up through the floor.
//  * THERE IS NO CSG, so every opening is BUILT: each wall is a run of piers, sills and headers
//    round its doors and windows (`wallRun`), and the glass sits IN the opening, so a window is a
//    real window from both sides and the sun comes through it.
//  * THE DOORWAY READS AS OPEN: narrow sidelights at the jambs, a transom over, eight feet of
//    nothing in the middle, and the two glass leaves standing swung open on the step outside.
//  * INTERIOR LIGHT IS A SHADOW-MAP PROBLEM. The roof and the ceiling cast no shadow, so the sun
//    reaches the floor exactly as the museum's skylight and Greenbush's hall do. The ceiling is a
//    pale tiled sheet with a little emissive in it and 35 emissive light panels, because a downward
//    face is lit only by the hemisphere and would otherwise render black. NO POINT LIGHTS by
//    default (the Model Database's budget is zero); `lights: n` hides up to six real ones in the
//    ceiling panels for a world that wants them.
//
// SIX MESHES, whatever is inside: shell (walls, lining, trim), roof (no shadow), furniture, metal
// (sinks, taps, pipes), glass (the one transparent mesh, no shadow) and boards (one canvas atlas
// for the floor, the ceiling, the light panels, the whiteboard, the periodic table, the sign and
// the posters, with a half-size emissive atlas beside it).
//
// House rules: feet at scale 1, origin at base centre, fresh materials and textures per call,
// seededRandom never Math.random, no ShaderMaterial (HiFi's bridge has to read all of it).

// ---------------------------------------------------------------------------
// Plan, in building-local feet
// ---------------------------------------------------------------------------

const OX = 45;            // outer half-width (x)
const OZ = 30;            // outer half-depth (z)
const IX = 44;            // inner face of the side walls
const IZ = 29;            // inner face of the front and back walls
const LINE = 0.3;         // interior lining, the inner 0.3ft of every wall
const FOUND = -0.8;       // walls run this far below ground, so a slight slope shows no daylight
const FLOOR = 0.1;        // top of the floor
const CEIL = 15.5;        // underside of the ceiling
const TOP = 18;           // top of the parapet
const BENCH = 3;          // every bench top in the room
const PORTAL_Z = 32;      // face of the teal entrance portal, which stands 2ft proud of the wall

const DOOR = { a0: -6, a1: 6, b0: FOUND, b1: 10 };
const FRONT_WINDOWS = [16.5, 25.5, 34.5].flatMap((c) => [-c, c]).map((c) => ({ a0: c - 3.5, a1: c + 3.5, b0: 3.5, b1: 9.5 }));
const BACK_WINDOWS = [-32, -16, 0, 16, 32].map((c) => ({ a0: c - 5, a1: c + 5, b0: 12.3, b1: 14.6 }));
const WEST_WINDOWS = [-2, 6, 14].map((c) => ({ a0: c - 3, a1: c + 3, b0: 5.5, b1: 11 }));
const EAST_WINDOWS = [-11, -3, 5].map((c) => ({ a0: c - 3, a1: c + 3, b0: 5.5, b1: 11 }));

const ISLANDS = [];
for (const cz of [-12, 2]) for (const cx of [-28, -11, 11, 28]) ISLANDS.push({ cx, cz });
const ISLAND_LEN = 12;
const ISLAND_DEPTH = 4.5;
const DEMO = { cx: 0, cz: -23, len: 14, depth: 3.5 };
const WEST_BENCH = { z0: -6, z1: 18 };
const EAST_BENCH = { z0: -15, z1: 6 };
const SHELVES = { z0: -27, z1: -9, units: 3 };
const SHOWER = { x: -41.6, z: 24 };

// Where the world layout puts the other helper's apparatus. Building-local feet; `yaw` is the
// rotY that turns a tool authored facing +Z to face the way a student meets it.
export const LAB_SPOTS = (() => {
  const bench = [];
  ISLANDS.forEach(({ cx, cz }, i) => {
    const o = Math.sign(cx);       // the island's outer end, where its sink is
    const name = `island ${i < 4 ? 'back' : 'front'} row ${['far west', 'west', 'east', 'far east'][i % 4]}`;
    bench.push({ x: cx + o * 0.6, z: cz + 0.3, yaw: 0, label: `${name}, middle` });
    bench.push({ x: cx - o * 3.6, z: cz + 0.3, yaw: 0, label: `${name}, aisle end` });
  });
  bench.push({ x: -4, z: DEMO.cz, yaw: 0, label: 'demonstration bench, left' });
  bench.push({ x: 0.5, z: DEMO.cz, yaw: 0, label: 'demonstration bench, middle' });
  bench.push({ x: -42.7, z: 0, yaw: Math.PI / 2, label: 'west wall bench, south' });
  bench.push({ x: -42.7, z: 10, yaw: Math.PI / 2, label: 'west wall bench, north' });
  bench.push({ x: 42.7, z: -9, yaw: -Math.PI / 2, label: 'east wall bench, back' });
  bench.push({ x: 42.7, z: -1, yaw: -Math.PI / 2, label: 'east wall bench, front' });
  return {
    benchTop: BENCH,
    bench,
    floor: [
      { x: 41.8, z: -22, yaw: -Math.PI / 2, label: 'against the east wall, back corner (a fume hood)' },
      { x: 41.8, z: 14, yaw: -Math.PI / 2, label: 'against the east wall, middle' },
      { x: 41.8, z: 23.5, yaw: -Math.PI / 2, label: 'against the east wall, by the door (a safety station)' },
      { x: -22, z: 17, yaw: 0, label: 'open floor, west, near the door' },
      { x: 22, z: 17, yaw: 0, label: 'open floor, east, near the door' },
      { x: 33, z: -25.5, yaw: 0, label: 'against the back wall, east of the periodic table' },
    ],
    door: { x: 0, z: PORTAL_Z, width: 8, height: 8 },
    inside: { x0: -IX, x1: IX, z0: -IZ, z1: IZ, floor: FLOOR, ceiling: CEIL },
  };
})();

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------

const C = {
  render: 0xf1f2ee,
  renderShade: 0xe2e4df,
  base: 0x474c53,
  coping: 0xc9ccd0,
  portal: 0x1a9a92,
  portalDeep: 0x137a74,
  canopy: 0xf2c230,
  frame: 0x2f353b,
  sill: 0xd3d6d8,
  lining: 0xf6f3ec,
  skirting: 0x4c5158,
  epoxy: 0x2a2e33,
  toe: 0x34383d,
  shelf: 0xe9e4d8,
  shelfFrame: 0x6b7480,
  steel: 0xb9c0c6,
  steelDark: 0x7d868e,
  well: 0x1e2226,
  brass: 0xc79a3a,
  gas: 0x3a7bd5,
  white: 0xf7f7f4,
  red: 0xd8343a,
  green: 0x1f9a54,
  concrete: 0xc8c5bd,
  mat: 0x3b3f44,
  roof: 0x9aa0a6,
  roofDark: 0x6f767d,
  glass: 0xbfe2ec,
};
// One cabinet colour per island, and the same family everywhere else: the room is meant to be
// the brightest place in the world, and every colour in it comes from this list.
const BRIGHT = [0x1aa79c, 0xf08a3c, 0x8a5cf5, 0xf2c230, 0xe0455f, 0x3d8bf2, 0x3fb37f, 0xd2447c];
const BOTTLES = [0x8a4b1c, 0x2a5bd7, 0x2f9e5b, 0xd63a3a, 0xf2c230, 0x8a5cf5, 0xd9eef2, 0xf08a3c, 0x1aa79c, 0x5b3a1a];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// A rectangular solid from two opposite corners -- every wall, pier, sill and cabinet goes
// through here, so nothing converts a centre and a half-extent by hand.
function boxAt(list, colour, [x0, y0, z0], [x1, y1, z1], extra = null) {
  put(list, new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), colour,
    [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], null, extra);
}

// A WALL WITH HOLES IN IT, as piers between the openings and a sill and a header in each.
// `axis` is the direction the wall runs; `t0..t1` its thickness across. Openings are
// { a0, a1, b0, b1 }: along the wall, then up it.
function wallRun(list, colour, { axis, a0, a1, y0, y1, t0, t1, openings = [] }) {
  const box = (aa0, bb0, aa1, bb1) => {
    if (aa1 - aa0 < 1e-3 || bb1 - bb0 < 1e-3) return;
    if (axis === 'x') boxAt(list, colour, [aa0, bb0, t0], [aa1, bb1, t1]);
    else boxAt(list, colour, [t0, bb0, aa0], [t1, bb1, aa1]);
  };
  const holes = openings.filter((o) => o.a1 > a0 && o.a0 < a1).sort((p, q) => p.a0 - q.a0);
  let a = a0;
  for (const o of holes) {
    box(a, y0, Math.max(a, o.a0), y1);
    box(Math.max(a0, o.a0), y0, Math.min(a1, o.a1), Math.max(y0, o.b0));
    box(Math.max(a0, o.a0), Math.min(y1, o.b1), Math.min(a1, o.a1), y1);
    a = Math.min(a1, o.a1);
  }
  box(a, y0, a1, y1);
}

// `revolve` decides its winding from the profile's direction, and a profile written bottom-up
// comes out INSIDE OUT (measured in SeattleProps) -- so it is reversed here, and a profile that
// does not start and end on the axis is closed onto it, or it is an open tube.
function lathe(profile, segments) {
  const out = [...profile];
  if (out[0][0] > 1e-4) out.unshift([0, out[0][1]]);
  const last = out[out.length - 1];
  if (last[0] > 1e-4) out.push([0, last[1]]);
  return revolve(out.reverse(), { segments });
}

// A bent pipe as one closed solid: three's own TubeGeometry (wound outward, unlike LoftKit.tube)
// with a ball on each end, since a tube is a sleeve and an open end shows the hole through it.
function pipe(list, colour, points, radius, { segments = 14, sides = 8 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  put(list, new THREE.TubeGeometry(curve, segments, radius, sides, false), colour);
  for (const p of [points[0], points[points.length - 1]]) {
    put(list, new THREE.SphereGeometry(radius * 1.02, sides, Math.max(4, sides >> 1)), colour, p);
  }
}

// ---------------------------------------------------------------------------
// The atlas: one map canvas, one emissive canvas at half size, regions in map pixels
// ---------------------------------------------------------------------------

const ATLAS = 2048;
const REGION = {
  floor: [0, 0, 2048, 1344],
  table: [0, 1344, 1024, 560],
  sign: [0, 1904, 1024, 144],
  board: [1024, 1344, 1024, 368],
  ceiling: [1024, 1712, 448, 336],
  light: [1472, 1712, 64, 64],
  exit: [1536, 1712, 192, 72],
  shower: [1728, 1712, 320, 72],
  method: [1536, 1784, 256, 264],
  safety: [1792, 1784, 256, 264],
};
// How much each region glows, as a grey level on the emissive canvas (0..255). A board in a room
// lit from one side reads only if it carries a little of its own light; the floor carries none.
const GLOW = { floor: 0, table: 70, sign: 0, board: 60, ceiling: 140, light: 255, exit: 230, shower: 120, method: 60, safety: 60 };

// Lays a box's texture coordinates over one region of the atlas, projected along the face a
// student looks at, so the five faces they never see take the edge texels and nothing else.
function atlasBox(list, region, [x0, y0, z0], [x1, y1, z1], face) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const [rx, ry, rw, rh] = REGION[region];
  const pad = 3;
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    let s;
    let t;
    if (face === '+z') { s = (x - x0) / (x1 - x0); t = (y1 - y) / (y1 - y0); }
    else if (face === '-z') { s = (x1 - x) / (x1 - x0); t = (y1 - y) / (y1 - y0); }
    else if (face === '+x') { s = (z1 - z) / (z1 - z0); t = (y1 - y) / (y1 - y0); }
    else if (face === '-x') { s = (z - z0) / (z1 - z0); t = (y1 - y) / (y1 - y0); }
    else { s = (x - x0) / (x1 - x0); t = (z - z0) / (z1 - z0); }
    const px = rx + pad + clamp(s) * (rw - pad * 2);
    const py = ry + pad + clamp(t) * (rh - pad * 2);
    uv.setXY(i, px / ATLAS, 1 - py / ATLAS);
  }
  put(list, g, 0xffffff);
}

function font(px, weight = 'bold') {
  return `${weight} ${Math.round(px)}px "Helvetica Neue", Arial, sans-serif`;
}

// Text shrunk to fit its width -- every board in this project that drew at a fixed size has
// eventually been handed a line that ran off its edge.
function fitText(ctx, text, x, y, maxWidth, px, weight = 'bold') {
  let size = px;
  ctx.font = font(size, weight);
  while (size > 8 && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = font(size, weight);
  }
  ctx.fillText(text, x, y);
}

function paintAtlas(ctx, rng) {
  // --- the floor: pale vinyl tiles flecked with colour, a teal runner from the door to the
  // demonstration bench, a hazard square under the safety shower and an inlaid atom by the door.
  {
    const [rx, ry, rw, rh] = REGION.floor;
    const fx = (x) => rx + ((x + IX) / (IX * 2)) * rw;
    const fz = (z) => ry + ((z + IZ) / (IZ * 2)) * rh;
    const tile = 2;
    for (let i = 0; i * tile < IX * 2; i++) {
      for (let j = 0; j * tile < IZ * 2; j++) {
        const x = -IX + i * tile;
        const z = -IZ + j * tile;
        const inRunner = x >= -4 && x < 4 && z >= -20;
        let colour;
        if (inRunner) colour = (i + j) % 2 === 0 ? '#1aa79c' : '#5cc8c0';
        else if (rng() < 0.07) colour = ['#f2c230', '#f08a3c', '#8a5cf5', '#3d8bf2', '#3fb37f', '#e0455f'][Math.floor(rng() * 6)];
        else {
          const k = Math.round(222 + rng() * 14);
          colour = `rgb(${k},${k},${k - 4})`;
        }
        ctx.fillStyle = colour;
        ctx.fillRect(fx(x), fz(z), fx(x + tile) - fx(x), fz(z + tile) - fz(z));
      }
    }
    ctx.strokeStyle = 'rgba(90,96,104,0.45)';
    ctx.lineWidth = 1.4;
    for (let x = -IX; x <= IX; x += tile) { ctx.beginPath(); ctx.moveTo(fx(x), ry); ctx.lineTo(fx(x), ry + rh); ctx.stroke(); }
    for (let z = -IZ; z <= IZ; z += tile) { ctx.beginPath(); ctx.moveTo(rx, fz(z)); ctx.lineTo(rx + rw, fz(z)); ctx.stroke(); }
    // Safety shower: the yellow-and-black square a real one stands in.
    const [sx0, sx1, sz0, sz1] = [fx(-IX), fx(SHOWER.x + 2.4), fz(SHOWER.z - 2.4), fz(SHOWER.z + 2.4)];
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx0, sz0, sx1 - sx0, sz1 - sz0);
    ctx.clip();
    ctx.fillStyle = '#f2c230';
    ctx.fillRect(sx0, sz0, sx1 - sx0, sz1 - sz0);
    ctx.strokeStyle = '#1e2226';
    ctx.lineWidth = 9;
    for (let d = -200; d < 300; d += 26) { ctx.beginPath(); ctx.moveTo(sx0 + d, sz0); ctx.lineTo(sx0 + d + 120, sz1); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = '#f7f7f4';
    ctx.fillRect(sx0 + 14, sz0 + 14, sx1 - sx0 - 28, sz1 - sz0 - 28);
    ctx.fillStyle = '#1f9a54';
    ctx.fillRect(sx0 + 22, sz0 + 22, sx1 - sx0 - 44, sz1 - sz0 - 44);
    // The atom inlay, between the door and the first row of islands.
    const ax = fx(0);
    const az = fz(17);
    const ar = 4.2 * (rw / (IX * 2));
    ctx.fillStyle = '#f7f4ea';
    ctx.beginPath(); ctx.arc(ax, az, ar * 1.12, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 7;
    ['#8a5cf5', '#f08a3c', '#3d8bf2'].forEach((colour, i) => {
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.ellipse(ax, az, ar, ar * 0.36, (i * Math.PI) / 3, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.fillStyle = '#e0455f';
    ctx.beginPath(); ctx.arc(ax, az, ar * 0.16, 0, Math.PI * 2); ctx.fill();
  }

  // --- the ceiling: 2 x 4ft acoustic tiles.
  {
    const [rx, ry, rw, rh] = REGION.ceiling;
    ctx.fillStyle = '#eeece6';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = '#b9bbbd';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 44; i++) { const x = rx + (i / 44) * rw; ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x, ry + rh); ctx.stroke(); }
    for (let i = 0; i <= 14.5; i++) { const y = ry + (i / 14.5) * rh; ctx.beginPath(); ctx.moveTo(rx, y); ctx.lineTo(rx + rw, y); ctx.stroke(); }
  }

  // --- a light panel is white, and glows.
  {
    const [rx, ry, rw, rh] = REGION.light;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx, ry, rw, rh);
  }

  // --- the exterior sign.
  {
    const [rx, ry, rw, rh] = REGION.sign;
    ctx.fillStyle = '#163c5c';
    ctx.fillRect(rx, ry, rw, rh);
    BRIGHT.forEach((colour, i) => {
      ctx.fillStyle = `#${colour.toString(16).padStart(6, '0')}`;
      ctx.fillRect(rx + (i / BRIGHT.length) * rw, ry + rh - 14, rw / BRIGHT.length, 14);
    });
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitText(ctx, 'LABORATORY', rx + rw / 2, ry + rh / 2 - 6, rw - 80, 104);
  }

  // --- the whiteboard, with today's lesson on it.
  {
    const [rx, ry, rw, rh] = REGION.board;
    ctx.fillStyle = '#f4f6f8';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#2a5bd7';
    fitText(ctx, "Today's Lab: Density & Reactions", rx + 40, ry + 64, rw * 0.62, 44);
    ctx.fillStyle = '#1e2226';
    fitText(ctx, 'density = mass ÷ volume', rx + 40, ry + 140, rw * 0.5, 38, 'normal');
    ctx.fillStyle = '#d63a3a';
    fitText(ctx, '2H₂ + O₂  →  2H₂O', rx + 40, ry + 210, rw * 0.5, 38, 'normal');
    ctx.fillStyle = '#2f9e5b';
    fitText(ctx, '1. Predict   2. Test   3. Record', rx + 40, ry + 290, rw * 0.55, 32, 'normal');
    // A graph and a beaker, drawn the way a teacher draws them.
    ctx.strokeStyle = '#1e2226';
    ctx.lineWidth = 4;
    const gx = rx + rw * 0.66;
    const gy = ry + rh - 50;
    ctx.beginPath(); ctx.moveTo(gx, ry + 50); ctx.lineTo(gx, gy); ctx.lineTo(gx + 220, gy); ctx.stroke();
    ctx.strokeStyle = '#2a5bd7';
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 200, ry + 80); ctx.stroke();
    ctx.fillStyle = '#d63a3a';
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(gx + i * 45, gy - i * 42 + (i % 2 ? 6 : -5), 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#8a5cf5';
    ctx.lineWidth = 4;
    const bx = rx + rw * 0.9;
    ctx.beginPath(); ctx.moveTo(bx - 38, ry + 140); ctx.lineTo(bx - 38, ry + 250); ctx.lineTo(bx + 38, ry + 250); ctx.lineTo(bx + 38, ry + 140); ctx.stroke();
    ctx.fillStyle = 'rgba(138,92,245,0.35)';
    ctx.fillRect(bx - 36, ry + 195, 72, 53);
  }

  // --- the periodic table. The category colours ARE the chart: its shape reads from across the
  // room long before a symbol does.
  {
    const [rx, ry, rw, rh] = REGION.table;
    ctx.fillStyle = '#12161a';
    ctx.fillRect(rx, ry, rw, rh);
    const cat = {
      alkali: '#e0455f', alkaline: '#f2a541', tm: '#3d8bf2', post: '#7f8c99', metalloid: '#3fb37f',
      nonmetal: '#a8cc39', halogen: '#f7c948', noble: '#8a5cf5', lan: '#e8663f', act: '#d2447c',
    };
    const pad = 26;
    const cw = (rw - pad * 2) / 18;
    const ch = (rh - pad * 2 - 44) / 9.4;
    const cell = (g, p, colour, sym) => {
      const x = rx + pad + (g - 1) * cw;
      const y = ry + pad + 40 + (p - 1) * ch;
      ctx.fillStyle = colour;
      ctx.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
      if (!sym) return;
      ctx.fillStyle = 'rgba(10,12,15,0.85)';
      ctx.font = font(ch * 0.46);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym, x + cw / 2, y + ch / 2);
    };
    const row = (p, syms) => {
      syms.forEach((s, i) => {
        if (s === null) return;
        const g = i + 1;
        let c = cat.tm;
        if (g === 1) c = p === 1 ? cat.nonmetal : cat.alkali;
        else if (g === 2) c = cat.alkaline;
        else if (g === 18) c = cat.noble;
        else if (g === 17) c = cat.halogen;
        else if (g >= 13) {
          const metalloids = ['B', 'Si', 'Ge', 'As', 'Sb', 'Te'];
          const nonmetals = ['C', 'N', 'O', 'P', 'S', 'Se'];
          c = metalloids.includes(s) ? cat.metalloid : nonmetals.includes(s) ? cat.nonmetal : cat.post;
        }
        cell(g, p, c, s);
      });
    };
    const blank = (n) => Array(n).fill(null);
    row(1, ['H', ...blank(16), 'He']);
    row(2, ['Li', 'Be', ...blank(10), 'B', 'C', 'N', 'O', 'F', 'Ne']);
    row(3, ['Na', 'Mg', ...blank(10), 'Al', 'Si', 'P', 'S', 'Cl', 'Ar']);
    row(4, ['K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr']);
    row(5, ['Rb', 'Sr', 'Y', 'Zr', 'Nb', 'Mo', 'Tc', 'Ru', 'Rh', 'Pd', 'Ag', 'Cd', 'In', 'Sn', 'Sb', 'Te', 'I', 'Xe']);
    row(6, ['Cs', 'Ba', '', 'Hf', 'Ta', 'W', 'Re', 'Os', 'Ir', 'Pt', 'Au', 'Hg', 'Tl', 'Pb', 'Bi', 'Po', 'At', 'Rn']);
    row(7, ['Fr', 'Ra', '', 'Rf', 'Db', 'Sg', 'Bh', 'Hs', 'Mt', 'Ds', 'Rg', 'Cn', 'Nh', 'Fl', 'Mc', 'Lv', 'Ts', 'Og']);
    // The two strips pulled out below, offset as on a real chart.
    ['La', 'Ce', 'Pr', 'Nd', 'Pm', 'Sm', 'Eu', 'Gd', 'Tb', 'Dy', 'Ho', 'Er', 'Tm', 'Yb', 'Lu'].forEach((s, i) => cell(3 + i, 8.4, cat.lan, s));
    ['Ac', 'Th', 'Pa', 'U', 'Np', 'Pu', 'Am', 'Cm', 'Bk', 'Cf', 'Es', 'Fm', 'Md', 'No', 'Lr'].forEach((s, i) => cell(3 + i, 9.4, cat.act, s));
    ctx.fillStyle = '#f2f4f7';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    fitText(ctx, 'THE PERIODIC TABLE OF THE ELEMENTS', rx + pad, ry + pad + 26, rw - pad * 2, 30);
  }

  // --- small signs.
  const plate = (region, bg, fg, text, px) => {
    const [rx, ry, rw, rh] = REGION[region];
    ctx.fillStyle = bg;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitText(ctx, text, rx + rw / 2, ry + rh / 2 + 2, rw - 24, px);
  };
  plate('exit', '#1f9a54', '#ffffff', 'EXIT', 54);
  plate('shower', '#1f9a54', '#ffffff', 'SAFETY SHOWER', 40);

  // --- two posters: the scientific method, and lab safety.
  const poster = (region, title, colour, lines) => {
    const [rx, ry, rw, rh] = REGION[region];
    ctx.fillStyle = '#fbfaf5';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = colour;
    ctx.fillRect(rx, ry, rw, 52);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitText(ctx, title, rx + rw / 2, ry + 27, rw - 20, 26);
    const step = (rh - 64) / lines.length;
    lines.forEach(([text, dot], i) => {
      const y = ry + 60 + step * (i + 0.5);
      ctx.fillStyle = dot;
      ctx.beginPath(); ctx.arc(rx + 26, y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = font(15);
      ctx.fillText(String(i + 1), rx + 26, y + 1);
      ctx.fillStyle = '#1e2226';
      ctx.textAlign = 'left';
      fitText(ctx, text, rx + 46, y + 1, rw - 58, 21);
      ctx.textAlign = 'center';
    });
  };
  poster('method', 'THE SCIENTIFIC METHOD', '#8a5cf5', [
    ['Ask a question', '#e0455f'], ['Do some research', '#f08a3c'], ['Make a hypothesis', '#f2c230'],
    ['Test it', '#3fb37f'], ['Analyze the data', '#3d8bf2'], ['Share what you found', '#8a5cf5'],
  ]);
  poster('safety', 'LAB SAFETY', '#e0455f', [
    ['Wear your goggles', '#e0455f'], ['Tie back long hair', '#f08a3c'], ['No food or drink', '#f2c230'],
    ['Know where the exits are', '#3fb37f'], ['Tell your teacher', '#3d8bf2'],
  ]);
}

function paintGlow(ctx) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const k = ctx.canvas.width / ATLAS;
  for (const [name, level] of Object.entries(GLOW)) {
    if (!level) continue;
    const [rx, ry, rw, rh] = REGION[name];
    ctx.fillStyle = `rgb(${level},${level},${level})`;
    ctx.fillRect(rx * k, ry * k, rw * k, rh * k);
  }
  // The sign's letters glow and its panel does not, so it reads at dusk as well as at noon.
  const [rx, ry, rw, rh] = REGION.sign;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 104 * k;
  ctx.font = font(size);
  while (size > 8 && ctx.measureText('LABORATORY').width > (rw - 80) * k) { size -= 1; ctx.font = font(size); }
  ctx.fillText('LABORATORY', (rx + rw / 2) * k, (ry + rh / 2 - 6) * k);
}

// ---------------------------------------------------------------------------
// The building
// ---------------------------------------------------------------------------

export function laboratoryBuilding({ seed = 31, lights = 0 } = {}) {
  const rng = seededRandom(seed);
  const shell = [];
  const roof = [];
  const furniture = [];
  const metal = [];
  const glass = [];
  const boards = [];

  // --- walls: a white render skin with a pale lining inside, both built round the same holes.
  const walls = [
    { axis: 'x', a0: -OX + 0.7, a1: OX - 0.7, skin: [IZ + LINE, OZ], line: [IZ, IZ + LINE], open: [DOOR, ...FRONT_WINDOWS], la: [-IX, IX] },
    { axis: 'x', a0: -OX + 0.7, a1: OX - 0.7, skin: [-OZ, -IZ - LINE], line: [-IZ - LINE, -IZ], open: BACK_WINDOWS, la: [-IX, IX] },
    { axis: 'z', a0: -OZ, a1: OZ, skin: [-OX, -IX - LINE], line: [-IX - LINE, -IX], open: WEST_WINDOWS, la: [-IZ - LINE, IZ + LINE] },
    { axis: 'z', a0: -OZ, a1: OZ, skin: [IX + LINE, OX], line: [IX, IX + LINE], open: EAST_WINDOWS, la: [-IZ - LINE, IZ + LINE] },
  ];
  for (const w of walls) {
    wallRun(shell, C.render, { axis: w.axis, a0: w.a0, a1: w.a1, y0: FOUND, y1: TOP, t0: w.skin[0], t1: w.skin[1], openings: w.open });
    wallRun(shell, C.lining, { axis: w.axis, a0: w.la[0], a1: w.la[1], y0: FLOOR, y1: CEIL, t0: w.line[0], t1: w.line[1], openings: w.open });
    // Above the ceiling the lining's place is taken by plain wall, so the parapet is solid.
    wallRun(shell, C.renderShade, { axis: w.axis, a0: w.la[0], a1: w.la[1], y0: CEIL, y1: TOP, t0: w.line[0], t1: w.line[1], openings: w.open });
  }

  // --- the teal entrance portal, 2ft proud of the front wall and taller than the parapet.
  wallRun(shell, C.portal, { axis: 'x', a0: -12, a1: 12, y0: FOUND, y1: 21, t0: OZ, t1: PORTAL_Z, openings: [DOOR] });
  boxAt(shell, C.portalDeep, [-12.25, 21, OZ - 0.2], [12.25, 21.4, PORTAL_Z + 0.25]);
  // The door's frame, the two sidelights, the transom, and the threshold carrying the floor out.
  boxAt(shell, C.frame, [-6, FLOOR, PORTAL_Z - 1.2], [-5.7, 10, PORTAL_Z - 0.8]);
  boxAt(shell, C.frame, [5.7, FLOOR, PORTAL_Z - 1.2], [6, 10, PORTAL_Z - 0.8]);
  for (const s of [-1, 1]) boxAt(shell, C.frame, [s * 4.2 - 0.14, FLOOR, PORTAL_Z - 1.2], [s * 4.2 + 0.14, 10, PORTAL_Z - 0.8]);
  boxAt(shell, C.frame, [-6, 8.0, PORTAL_Z - 1.2], [6, 8.35, PORTAL_Z - 0.8]);
  boxAt(shell, C.frame, [-6, 9.7, PORTAL_Z - 1.2], [6, 10, PORTAL_Z - 0.8]);
  for (const s of [-1, 1]) boxAt(glass, C.glass, [s * 5.7, FLOOR, PORTAL_Z - 1.04], [s * 4.34, 8.0, PORTAL_Z - 0.96]);
  boxAt(glass, C.glass, [-5.7, 8.35, PORTAL_Z - 1.04], [5.7, 9.7, PORTAL_Z - 0.96]);
  boxAt(shell, C.mat, [-5.7, FOUND, IZ - 0.4], [5.7, FLOOR + 0.02, PORTAL_Z]);
  // THE DOORS STAND OPEN: two glass leaves swung out flat against the line of the jambs, so the
  // opening is a gap a student walks through rather than a dark pane they walk up to.
  for (const s of [-1, 1]) {
    const x = s * 4.05;
    const z0 = PORTAL_Z + 0.1;
    const z1 = PORTAL_Z + 3.9;
    boxAt(furniture, C.frame, [x - 0.1, FLOOR, z0], [x + 0.1, 0.5, z1]);
    boxAt(furniture, C.frame, [x - 0.1, 7.6, z0], [x + 0.1, 8.0, z1]);
    boxAt(furniture, C.frame, [x - 0.1, 0.5, z0], [x + 0.1, 7.6, z0 + 0.3]);
    boxAt(furniture, C.frame, [x - 0.1, 0.5, z1 - 0.3], [x + 0.1, 7.6, z1]);
    boxAt(glass, C.glass, [x - 0.04, 0.5, z0 + 0.3], [x + 0.04, 7.6, z1 - 0.3]);
    boxAt(metal, C.steel, [x + s * 0.12, 3.3, z0 + 0.5], [x + s * 0.26, 3.5, z1 - 0.5]);
  }
  // The canopy: a yellow slab out over the step on two white posts, with a concrete apron under it.
  // Its soffit is white, not yellow: a downward face is lit only by the ground bounce, and a
  // yellow one renders as a brown ceiling over the one doorway the student is meant to walk to.
  boxAt(shell, C.white, [-9, 10.8, PORTAL_Z], [9, 11.3, 40]);
  boxAt(shell, C.canopy, [-9.1, 11.3, PORTAL_Z], [9.1, 11.7, 40.1]);
  boxAt(shell, C.canopy, [-9.1, 10.6, 39.7], [9.1, 11.3, 40.1]);
  for (const s of [-1, 1]) put(shell, new THREE.CylinderGeometry(0.28, 0.28, 10.8 - FOUND, 14), C.white, [s * 8.2, (10.8 + FOUND) / 2, 39.2]);
  boxAt(shell, C.concrete, [-10, FOUND, PORTAL_Z], [10, 0.08, 41.5]);
  // An atom over the sign: three orbits and a nucleus, the one shape everybody reads as "science".
  ['#8a5cf5', '#f08a3c', '#f2c230'].forEach((hex, i) => {
    put(shell, new THREE.TorusGeometry(1.75, 0.13, 6, 40), new THREE.Color(hex).getHex(),
      [0, 18.6, PORTAL_Z + 0.35], [0, 0, (i * Math.PI) / 3], { scale: [1, 0.38, 1] });
  });
  put(shell, new THREE.SphereGeometry(0.42, 14, 8), 0xe0455f, [0, 18.6, PORTAL_Z + 0.35]);
  atlasBox(boards, 'sign', [-11, 12.4, PORTAL_Z], [11, 15.8, PORTAL_Z + 0.1], '+z');

  // --- windows: glass in the opening, a dark frame and mullion proud of the outside, a sill
  // projecting under it, and a sill board inside.
  const glaze = (axis, o, out, tMid) => {
    const sgn = Math.sign(out);
    const at = (a, y, t) => (axis === 'x' ? [a, y, t] : [t, y, a]);
    const span = (a0, y0, t0, a1, y1, t1, list, colour) => boxAt(list, colour, at(a0, y0, t0), at(a1, y1, t1));
    const tOut = out;
    span(o.a0, o.b0, tMid - 0.04, o.a1, o.b1, tMid + 0.04, glass, C.glass);
    const f = 0.28;
    for (const [a0, a1] of [[o.a0, o.a0 + f], [o.a1 - f, o.a1], [(o.a0 + o.a1) / 2 - f / 2, (o.a0 + o.a1) / 2 + f / 2]]) {
      span(a0, o.b0, tOut - sgn * 0.5, a1, o.b1, tOut + sgn * 0.2, shell, C.frame);
    }
    span(o.a0, o.b1 - f, tOut - sgn * 0.5, o.a1, o.b1, tOut + sgn * 0.2, shell, C.frame);
    span(o.a0 - 0.3, o.b0 - 0.25, tOut - sgn * 0.5, o.a1 + 0.3, o.b0 + 0.05, tOut + sgn * 0.55, shell, C.sill);
  };
  const innerSill = (axis, o, tIn) => {
    const sgn = Math.sign(tIn);
    const at = (a, y, t) => (axis === 'x' ? [a, y, t] : [t, y, a]);
    boxAt(shell, C.white, at(o.a0 - 0.2, o.b0 - 0.12, tIn + sgn * 0.4), at(o.a1 + 0.2, o.b0 + 0.02, tIn - sgn * 0.45));
  };
  for (const o of FRONT_WINDOWS) { glaze('x', o, OZ, IZ + 0.5); innerSill('x', o, IZ); }
  for (const o of BACK_WINDOWS) { glaze('x', o, -OZ, -IZ - 0.5); innerSill('x', o, -IZ); }
  for (const o of WEST_WINDOWS) { glaze('z', o, -OX, -IX - 0.5); innerSill('z', o, -IX); }
  for (const o of EAST_WINDOWS) { glaze('z', o, OX, IX + 0.5); innerSill('z', o, IX); }

  // --- outside trim: a dark base course, a coping, coloured spandrels under the front and side
  // windows, and a band of periodic-table tiles running right round the parapet.
  const P = 0.15;
  boxAt(shell, C.base, [-OX - P, FOUND, OZ], [-12, 1.2, OZ + P]);
  boxAt(shell, C.base, [12, FOUND, OZ], [OX + P, 1.2, OZ + P]);
  boxAt(shell, C.base, [-12.15, FOUND, PORTAL_Z], [-6, 1.2, PORTAL_Z + P]);
  boxAt(shell, C.base, [6, FOUND, PORTAL_Z], [12.15, 1.2, PORTAL_Z + P]);
  boxAt(shell, C.base, [-OX - P, FOUND, -OZ - P], [OX + P, 1.2, -OZ]);
  boxAt(shell, C.base, [-OX - P, FOUND, -OZ], [-OX, 1.2, OZ]);
  boxAt(shell, C.base, [OX, FOUND, -OZ], [OX + P, 1.2, OZ]);
  boxAt(shell, C.coping, [-OX - 0.25, TOP, -OZ - 0.25], [OX + 0.25, TOP + 0.35, -OZ + 1.1]);
  boxAt(shell, C.coping, [-OX - 0.25, TOP, OZ - 1.1], [OX + 0.25, TOP + 0.35, OZ + 0.25]);
  boxAt(shell, C.coping, [-OX - 0.25, TOP, -OZ + 1.1], [-OX + 1.1, TOP + 0.35, OZ - 1.1]);
  boxAt(shell, C.coping, [OX - 1.1, TOP, -OZ + 1.1], [OX + 0.25, TOP + 0.35, OZ - 1.1]);
  FRONT_WINDOWS.forEach((o, i) => boxAt(shell, BRIGHT[(i * 3) % BRIGHT.length], [o.a0, 1.5, OZ], [o.a1, 3.1, OZ + 0.14]));
  [...WEST_WINDOWS].forEach((o, i) => boxAt(shell, BRIGHT[(i * 3 + 1) % BRIGHT.length], [-OX - 0.14, 3.0, o.a0], [-OX, 5.0, o.a1]));
  [...EAST_WINDOWS].forEach((o, i) => boxAt(shell, BRIGHT[(i * 3 + 2) % BRIGHT.length], [OX, 3.0, o.a0], [OX + 0.14, 5.0, o.a1]));
  const tiles = (along0, along1, place) => {
    const n = Math.floor((along1 - along0) / 2.9);
    const step = (along1 - along0) / n;
    for (let i = 0; i < n; i++) place(along0 + i * step + 0.18, along0 + (i + 1) * step - 0.18, BRIGHT[Math.floor(rng() * BRIGHT.length)]);
  };
  const BAND = [15.9, 17.5];
  tiles(-OX + 0.6, -12.6, (a, b, c) => boxAt(shell, c, [a, BAND[0], OZ], [b, BAND[1], OZ + 0.12]));
  tiles(12.6, OX - 0.6, (a, b, c) => boxAt(shell, c, [a, BAND[0], OZ], [b, BAND[1], OZ + 0.12]));
  tiles(-OX + 0.6, OX - 0.6, (a, b, c) => boxAt(shell, c, [a, BAND[0], -OZ - 0.12], [b, BAND[1], -OZ]));
  tiles(-OZ + 0.6, OZ - 0.6, (a, b, c) => boxAt(shell, c, [-OX - 0.12, BAND[0], a], [-OX, BAND[1], b]));
  tiles(-OZ + 0.6, OZ - 0.6, (a, b, c) => boxAt(shell, c, [OX, BAND[0], a], [OX + 0.12, BAND[1], b]));

  // --- inside the walls: a dark skirting, and one bright band per wall up near the ceiling.
  const SK = 0.08;
  const skirt = (a, b) => boxAt(shell, C.skirting, a, b);
  skirt([-IX, FLOOR, -IZ], [IX, 0.55, -IZ + SK]);
  skirt([-IX, FLOOR, IZ - SK], [-6.2, 0.55, IZ]);
  skirt([6.2, FLOOR, IZ - SK], [IX, 0.55, IZ]);
  skirt([-IX, FLOOR, -IZ], [-IX + SK, 0.55, IZ]);
  skirt([IX - SK, FLOOR, -IZ], [IX, 0.55, IZ]);
  const HB = [11.4, 11.9];
  boxAt(shell, 0x8a5cf5, [-IX, HB[0], -IZ], [IX, HB[1], -IZ + SK]);
  boxAt(shell, 0xe0455f, [-IX, HB[0], IZ - SK], [IX, HB[1], IZ]);
  boxAt(shell, 0xf2c230, [-IX, HB[0], -IZ + SK], [-IX + SK, HB[1], IZ - SK]);
  boxAt(shell, 0x1aa79c, [IX - SK, HB[0], -IZ + SK], [IX, HB[1], IZ - SK]);

  // --- floor and ceiling: both on the atlas. The roof above them casts no shadow.
  // The floor is a slab down to the foundation, so a Model Database placement that seats the
  // building on the high side of a slope (`seat` on its card) has no gap under the downhill edge.
  atlasBox(boards, 'floor', [-IX, FOUND, -IZ], [IX, FLOOR, IZ], '+y');
  atlasBox(boards, 'ceiling', [-IX, CEIL, -IZ], [IX, CEIL + 0.1, IZ], '-y');
  const panels = [];
  for (const x of [-33, -22, -11, 0, 11, 22, 33]) {
    for (const z of [-22, -12, -2, 8, 18]) {
      atlasBox(boards, 'light', [x - 1, CEIL - 0.06, z - 2], [x + 1, CEIL, z + 2], '-y');
      panels.push([x, z]);
    }
  }
  boxAt(roof, C.roof, [-IX - LINE, CEIL + 0.1, -IZ - LINE], [IX + LINE, CEIL + 1.0, IZ + LINE]);
  // Roof furniture: an air handler and the fume-hood exhaust stacks a real lab carries.
  boxAt(roof, C.roofDark, [-22, CEIL + 1.0, -14], [-8, CEIL + 4.6, -4]);
  boxAt(roof, C.coping, [-22.3, CEIL + 4.6, -14.3], [-7.7, CEIL + 5.0, -3.7]);
  for (const z of [-24, -19]) {
    put(roof, new THREE.CylinderGeometry(0.7, 0.8, 8, 16), C.steelDark, [38, CEIL + 5.0, z]);
    put(roof, new THREE.CylinderGeometry(0.95, 0.95, 0.5, 16), C.steelDark, [38, CEIL + 9.2, z]);
  }

  // --- the back wall: whiteboard, periodic table, scientific method.
  atlasBox(boards, 'board', [-9, 3.2, -IZ], [9, 9.6, -IZ + 0.12], '+z');
  boxAt(shell, C.steel, [-9.25, 3.0, -IZ], [9.25, 3.2, -IZ + 0.2]);
  boxAt(shell, C.steel, [-9.25, 9.6, -IZ], [9.25, 9.8, -IZ + 0.2]);
  boxAt(shell, C.steel, [-9.25, 3.2, -IZ], [-9, 9.6, -IZ + 0.2]);
  boxAt(shell, C.steel, [9, 3.2, -IZ], [9.25, 9.6, -IZ + 0.2]);
  boxAt(shell, C.steelDark, [-8.5, 2.95, -IZ], [8.5, 3.05, -IZ + 0.55]);
  atlasBox(boards, 'table', [12, 3.6, -IZ], [26, 11.0, -IZ + 0.12], '+z');
  boxAt(shell, C.frame, [11.8, 3.4, -IZ], [26.2, 11.2, -IZ + 0.08]);
  atlasBox(boards, 'method', [-25, 4.0, -IZ], [-18, 11.0, -IZ + 0.1], '+z');
  // Inside the front wall: a safety poster, the exit sign over the door, and a fire extinguisher.
  atlasBox(boards, 'safety', [7.4, 3.6, IZ - 0.1], [11.6, 8.0, IZ], '-z');
  atlasBox(boards, 'exit', [-1.6, 10.3, IZ - 0.14], [1.6, 11.2, IZ], '-z');
  put(furniture, lathe([[0.36, 0], [0.38, 1.9], [0.3, 2.15], [0.14, 2.3], [0.14, 2.55]], 14), C.red, [-8.2, 2.6, IZ - 0.5]);
  boxAt(furniture, C.frame, [-8.6, 2.5, IZ - 0.12], [-7.8, 2.65, IZ]);
  pipe(metal, C.frame, [[-8.06, 5.1, IZ - 0.5], [-7.7, 5.0, IZ - 0.35], [-7.6, 3.8, IZ - 0.3]], 0.05, { segments: 8, sides: 6 });

  // --- island benches: black epoxy tops on colourful cabinets, a sink and a gooseneck tap at the
  // outer end, gas cocks along the back edge, and four stools on the students' side.
  ISLANDS.forEach(({ cx, cz }, i) => {
    const colour = BRIGHT[i % BRIGHT.length];
    const o = Math.sign(cx);
    const hl = ISLAND_LEN / 2;
    const hd = ISLAND_DEPTH / 2;
    boxAt(furniture, C.epoxy, [cx - hl, BENCH - 0.15, cz - hd], [cx + hl, BENCH, cz + hd]);
    boxAt(furniture, colour, [cx - hl + 0.2, 0.45, cz - hd + 0.2], [cx + hl - 0.2, BENCH - 0.15, cz + hd - 0.2]);
    boxAt(furniture, C.toe, [cx - hl + 0.45, FLOOR, cz - hd + 0.45], [cx + hl - 0.45, 0.45, cz + hd - 0.45]);
    // Door and drawer lines on both long faces, and a pull on each door.
    for (const side of [-1, 1]) {
      const zf = cz + side * (hd - 0.2);
      for (let k = 1; k < 4; k++) {
        const x = cx - hl + 0.2 + (k * (ISLAND_LEN - 0.4)) / 4;
        boxAt(furniture, C.toe, [x - 0.04, 0.55, zf - 0.02], [x + 0.04, BENCH - 0.3, zf + side * 0.03]);
      }
      boxAt(furniture, C.toe, [cx - hl + 0.3, 2.15, zf - 0.02], [cx + hl - 0.3, 2.21, zf + side * 0.03]);
      for (let k = 0; k < 4; k++) {
        const x = cx - hl + 0.2 + ((k + 0.5) * (ISLAND_LEN - 0.4)) / 4;
        boxAt(metal, C.steel, [x - 0.35, 2.45, zf], [x + 0.35, 2.55, zf + side * 0.1]);
      }
    }
    // The sink, a steel rim proud of the top with a dark well inside it.
    const sx = cx + o * 4.4;
    boxAt(metal, C.steel, [sx - 0.9, BENCH - 0.1, cz - 0.85], [sx + 0.9, BENCH + 0.06, cz + 0.85]);
    boxAt(metal, C.well, [sx - 0.72, BENCH - 0.3, cz - 0.67], [sx + 0.72, BENCH + 0.07, cz + 0.67]);
    pipe(metal, C.steel, [[sx, BENCH, cz - 1.15], [sx, BENCH + 1.0, cz - 1.15], [sx, BENCH + 1.45, cz - 0.85], [sx, BENCH + 1.2, cz - 0.45], [sx, BENCH + 0.85, cz - 0.4]], 0.07);
    for (const s of [-1, 1]) {
      put(metal, new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8), C.steel, [sx + s * 0.32, BENCH + 0.3, cz - 1.15]);
      boxAt(metal, s < 0 ? C.red : C.gas, [sx + s * 0.32 - 0.16, BENCH + 0.46, cz - 1.2], [sx + s * 0.32 + 0.16, BENCH + 0.54, cz - 1.1]);
    }
    // Gas cocks for burners, beside the two places a burner would stand.
    for (const gx of [cx + o * 0.6, cx - o * 3.6]) {
      boxAt(metal, C.brass, [gx - 0.18, BENCH, cz - hd + 0.15], [gx + 0.18, BENCH + 0.32, cz - hd + 0.4]);
      put(metal, new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8), C.brass, [gx, BENCH + 0.22, cz - hd + 0.6], [Math.PI / 2, 0, 0]);
      boxAt(furniture, C.gas, [gx - 0.05, BENCH + 0.32, cz - hd + 0.2], [gx + 0.05, BENCH + 0.52, cz - hd + 0.34]);
    }
    // An electrical outlet in the middle of the back edge.
    boxAt(furniture, C.white, [cx - o * 1.5 - 0.3, BENCH, cz - hd + 0.12], [cx - o * 1.5 + 0.3, BENCH + 0.4, cz - hd + 0.3]);
    for (const dx of [-0.6, -0.2, 0.2, 0.6]) stool(furniture, metal, cx + dx * 7.5, cz + hd + 1.0, colour);
  });

  // --- the demonstration bench, facing the class, with the teacher's sink at its east end.
  {
    const { cx, cz, len, depth } = DEMO;
    const hl = len / 2;
    const hd = depth / 2;
    boxAt(furniture, C.epoxy, [cx - hl, BENCH - 0.15, cz - hd], [cx + hl, BENCH, cz + hd]);
    boxAt(furniture, C.white, [cx - hl + 0.15, 0.45, cz - hd + 0.15], [cx + hl - 0.15, BENCH - 0.15, cz + hd - 0.15]);
    boxAt(furniture, C.toe, [cx - hl + 0.4, FLOOR, cz - hd + 0.4], [cx + hl - 0.4, 0.45, cz + hd - 0.4]);
    // The face toward the class is a row of colour, so the front of the room reads from the door.
    BRIGHT.forEach((c, k) => {
      const x0 = cx - hl + 0.35 + (k * (len - 0.7)) / BRIGHT.length;
      boxAt(furniture, c, [x0 + 0.05, 0.7, cz + hd - 0.15], [x0 + (len - 0.7) / BRIGHT.length - 0.05, BENCH - 0.4, cz + hd - 0.05]);
    });
    const sx = cx + 5.2;
    boxAt(metal, C.steel, [sx - 0.8, BENCH - 0.1, cz - 0.7], [sx + 0.8, BENCH + 0.06, cz + 0.7]);
    boxAt(metal, C.well, [sx - 0.62, BENCH - 0.3, cz - 0.52], [sx + 0.62, BENCH + 0.07, cz + 0.52]);
    pipe(metal, C.steel, [[sx, BENCH, cz - 1.0], [sx, BENCH + 1.0, cz - 1.0], [sx, BENCH + 1.45, cz - 0.7], [sx, BENCH + 1.2, cz - 0.32], [sx, BENCH + 0.85, cz - 0.28]], 0.07);
    for (const gx of [cx - 4, cx + 0.5]) {
      boxAt(metal, C.brass, [gx - 0.18, BENCH, cz - hd + 0.12], [gx + 0.18, BENCH + 0.32, cz - hd + 0.36]);
      boxAt(furniture, C.gas, [gx - 0.05, BENCH + 0.32, cz - hd + 0.16], [gx + 0.05, BENCH + 0.52, cz - hd + 0.3]);
    }
    stool(furniture, metal, cx - 2, cz - hd - 1.3, 0x3d8bf2);
  }

  // --- wall benches with cupboards, along the two side walls under the windows.
  const wallBench = (side, z0, z1, colourBase) => {
    const xw = side * IX;
    const xf = side * (IX - 2.5);
    const lo = Math.min(xw, xf);
    const hi = Math.max(xw, xf);
    boxAt(furniture, C.epoxy, [lo, BENCH - 0.15, z0], [hi, BENCH, z1]);
    boxAt(furniture, C.epoxy, [side > 0 ? IX - 0.15 : -IX, BENCH, z0], [side > 0 ? IX : -IX + 0.15, BENCH + 0.6, z1]);
    const doors = Math.round((z1 - z0) / 2);
    for (let k = 0; k < doors; k++) {
      const a = z0 + (k * (z1 - z0)) / doors;
      const b = z0 + ((k + 1) * (z1 - z0)) / doors;
      const c = BRIGHT[(colourBase + k) % BRIGHT.length];
      const face = side * (IX - 2.3);
      boxAt(furniture, c, [Math.min(face, xw), 0.45, a + 0.05], [Math.max(face, xw), BENCH - 0.15, b - 0.05]);
      boxAt(metal, C.steel, [face - side * 0.1, 2.45, (a + b) / 2 - 0.35], [face, 2.55, (a + b) / 2 + 0.35]);
    }
    boxAt(furniture, C.toe, [Math.min(side * (IX - 2.05), xw), FLOOR, z0 + 0.1], [Math.max(side * (IX - 2.05), xw), 0.45, z1 - 0.1]);
  };
  wallBench(-1, WEST_BENCH.z0, WEST_BENCH.z1, 2);
  wallBench(1, EAST_BENCH.z0, EAST_BENCH.z1, 5);

  // --- tall open shelving along the west wall, full of coloured chemical bottles.
  {
    const { z0, z1, units } = SHELVES;
    const x0 = -IX;
    const x1 = -IX + 1.6;
    const levels = [0.5, 2.1, 3.7, 5.3, 6.9];
    boxAt(furniture, C.shelf, [x0, FLOOR, z0], [x0 + 0.1, 8.6, z1]);
    for (let u = 0; u <= units; u++) {
      const z = z0 + (u * (z1 - z0)) / units;
      boxAt(furniture, C.shelfFrame, [x0, FLOOR, z - 0.1], [x1, 8.6, z + 0.1]);
    }
    boxAt(furniture, C.shelfFrame, [x0, 8.5, z0 - 0.1], [x1, 8.65, z1 + 0.1]);
    for (const y of levels) boxAt(furniture, C.shelf, [x0 + 0.1, y - 0.1, z0 + 0.1], [x1, y, z1 - 0.1]);
    // Bottles at eye level, cartons of supplies on the top and bottom shelves.
    const unitW = (z1 - z0) / units;
    levels.forEach((y, li) => {
      for (let u = 0; u < units; u++) {
        const ua = z0 + u * unitW + 0.25;
        const ub = z0 + (u + 1) * unitW - 0.25;
        if (li === 0 || li === levels.length - 1) {
          let z = ua;
          while (z < ub - 0.6) {
            const w = Math.min(ub - z, randomIn(rng, 0.8, 1.4));
            const h = randomIn(rng, 0.6, 1.25);
            boxAt(furniture, BRIGHT[Math.floor(rng() * BRIGHT.length)], [x0 + 0.25, y, z], [x0 + randomIn(rng, 1.2, 1.5), y + h, z + w - 0.08]);
            z += w;
          }
          continue;
        }
        let z = ua;
        for (;;) {
          const r = randomIn(rng, 0.15, 0.23);
          if (z + r * 2 > ub) break;
          bottle(furniture, BOTTLES[Math.floor(rng() * BOTTLES.length)], -IX + 0.85 + randomIn(rng, -0.15, 0.15), y, z + r, r, randomIn(rng, 0.65, 1.2));
          z += r * 2 + randomIn(rng, 0.05, 0.16);
        }
      }
    });
  }
  // A short reagent shelf at the back of each wall bench, with a few bottles of its own.
  for (const [side, z0, z1] of [[-1, WEST_BENCH.z1 - 4.5, WEST_BENCH.z1 - 0.3], [1, EAST_BENCH.z1 - 4.5, EAST_BENCH.z1 - 0.3]]) {
    const xw = side * IX;
    const xs = side * (IX - 0.9);
    boxAt(furniture, C.shelf, [Math.min(xw, xs), BENCH + 1.4, z0], [Math.max(xw, xs), BENCH + 1.5, z1]);
    for (let z = z0 + 0.3; z < z1 - 0.3; z += 0.55) {
      bottle(furniture, BOTTLES[Math.floor(rng() * BOTTLES.length)], side * (IX - 0.45), BENCH + 1.5, z, 0.17, randomIn(rng, 0.6, 0.85));
    }
  }

  // --- the safety shower: a pipe up the wall, an arm out, a green head and a pull handle, standing
  // in its own hatched square on the floor.
  {
    const { x, z } = SHOWER;
    pipe(metal, C.green, [[-IX + 0.3, FLOOR, z], [-IX + 0.3, 8.6, z], [-IX + 0.35, 8.85, z], [x, 8.9, z], [x, 8.4, z]], 0.12, { segments: 18 });
    put(metal, lathe([[0.18, 0], [0.8, 0.45], [0.8, 0.6], [0.2, 0.62]], 18).rotateX(Math.PI), C.green, [x, 8.35, z]);
    put(metal, new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), C.steel, [x + 0.7, 6.6, z]);
    put(metal, new THREE.TorusGeometry(0.32, 0.06, 6, 3), C.green, [x + 0.7, 5.25, z], [0, Math.PI / 2, Math.PI / 2]);
    atlasBox(boards, 'shower', [-IX, 9.4, z + 0.8], [-IX + 0.1, 10.3, z + 4.6], '+x');
  }

  // --- the meshes.
  const shellGeometry = mergeAll(shell);
  const shellMesh = mesh(shellGeometry, standard({
    vertexColors: true, roughness: 0.82, metalness: 0.02,
    ...relief('stone', { seed, repeat: 40, strength: 0.18 }),
  }));
  const roofMesh = mesh(mergeAll(roof), standard({ vertexColors: true, roughness: 0.8, metalness: 0.05 }));
  // THE ROOF CASTS NO SHADOW, which is the only thing that decides whether the sun reaches the
  // floor of a room in three.js: there is no light transmission, so a roof that does not cast is
  // a roof the sun comes through.
  roofMesh.castShadow = false;
  const furnitureMesh = mesh(mergeAll(furniture), standard({ vertexColors: true, roughness: 0.55, metalness: 0.05 }));
  const metalMesh = mesh(mergeAll(metal), standard({ vertexColors: true, roughness: 0.38, metalness: 0.45 }));
  const glassMesh = mesh(mergeAll(glass), standard({
    vertexColors: true, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.26, depthWrite: false,
  }));
  glassMesh.castShadow = false;
  glassMesh.receiveShadow = false;
  const map = canvasTexture(ATLAS, ATLAS, (ctx) => paintAtlas(ctx, seededRandom(seed + 5)));
  const glow = canvasTexture(ATLAS / 2, ATLAS / 2, (ctx) => paintGlow(ctx));
  const boardMesh = mesh(mergeAll(boards), standard({
    map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.7, metalness: 0,
  }));
  // The floor and the ceiling are both in here, and the ceiling must not cast or the room is dark.
  boardMesh.castShadow = false;

  const root = group(shellMesh, roofMesh, furnitureMesh, metalMesh, glassMesh, boardMesh);
  // OPTIONAL real lights, hidden in ceiling panels: off by default, because a placed Model
  // Database model carries none, and each one is a forward-pass cost on integrated graphics.
  const LIGHT_AT = [[-11, -2], [11, -2], [0, 18], [0, -22], [-33, 8], [33, 8]];
  for (const [x, z] of LIGHT_AT.slice(0, Math.max(0, Math.min(6, lights | 0)))) {
    const light = new THREE.PointLight(0xfff3e2, 70, 40, 2);
    light.position.set(x, CEIL - 0.7, z);
    root.add(light);
  }
  root.userData.labSpots = LAB_SPOTS;
  return root;
}

const mergeAll = (list) => mergeParts(list);

// A lab stool: a coloured seat on a steel post with a foot ring and a round base.
function stool(furniture, metal, x, z, colour) {
  put(furniture, new THREE.CylinderGeometry(0.62, 0.58, 0.22, 16), colour, [x, 2.45, z]);
  put(furniture, new THREE.CylinderGeometry(0.56, 0.62, 0.08, 16), C.toe, [x, 2.3, z]);
  put(metal, new THREE.CylinderGeometry(0.09, 0.09, 2.2, 8), C.steelDark, [x, 1.25, z]);
  put(metal, new THREE.TorusGeometry(0.46, 0.04, 5, 12), C.steelDark, [x, 0.95, z], [Math.PI / 2, 0, 0]);
  put(metal, new THREE.CylinderGeometry(0.62, 0.7, 0.12, 14), C.steelDark, [x, FLOOR + 0.06, z]);
}

// A chemical bottle: a coloured body with a white label band, a shoulder, a neck and a cap. The
// label is two extra profile rows each side so its edge is a line and not a smear.
function bottle(list, colour, x, y, z, r, h) {
  const g = lathe([
    [r, 0], [r, h * 0.3], [r, h * 0.302], [r * 1.003, h * 0.6], [r, h * 0.602], [r, h * 0.7],
    [r * 0.42, h * 0.82], [r * 0.42, h * 0.9], [r * 0.5, h * 0.9], [r * 0.5, h],
  ], 8);
  const body = new THREE.Color(colour);
  const cap = new THREE.Color(0x2a2e33);
  put(list, g, colour, [x, y, z], null, {
    keepColor: true,
    tint: (p) => {
      if (p.y > h * 0.301 && p.y < h * 0.601) return [0.92, 0.92, 0.88];
      if (p.y > h * 0.899) return [cap.r, cap.g, cap.b];
      return [body.r, body.g, body.b];
    },
  });
}

export const LAB_BUILDING = {
  'lab-building': (options) => laboratoryBuilding(options),
};
