import * as THREE from 'three';
import { seededRandom } from '../../PropKit.js';
import { revolve, mergeParts, outlineArea } from '../LoftKit.js';
import { tube, lin, mix, outward } from '../../models/ModelKit.js';

// The U.S. Capitol at a quarter of its real size, as TWO props: the building, and the dome that
// stands on it, because the world's first activity lifts the dome off and lowers it back.
//
// Adapted from the Model Database's `us-capitol`, which is one piece at 1/20. Both start from the same
// table of figures, so if a height is corrected there, correct it here. The prop faces the Mall:
// its WEST front is on +Z.
//
// The table: the plan, the 288ft height, the 135ft dome and the 19.5ft statue are published figures. The
// heights of the levels between are a reading of the elevations.
const CP = {
  S: 1 / 20, BASE: 0,
  BLOCKS: [
    { x: [-176, 176], z: [-95, 95] }, // the central block
    { x: [-90, 90], z: [-175, -95] }, // its west projection
    { x: [176, 220], z: [-60, 70], mirror: true }, // the connecting corridors
    { x: [220, 375], z: [-120, 120], mirror: true }, // Senate and House wings
  ],
  WALL: 80, PODIUM: 28, COL_TOP: 66, ENT_TOP: 74,
  // The dome, walking up its outside: [radius, height].
  DRUM: 75, DRUM_TOP: 112, PERI_FLOOR: 116, PERI_R: 67, PERI_WALL: 57, PERI_TOP: 152, ENT: 160, ATTIC_R: 54, ATTIC_TOP: 186, SHELL_R: 50, SHELL_Y: 191, SHELL_H: 56,
  THOLOS_FLOOR: 249.5, THOLOS_TOP: 260.5, STATUE: 268.5, TOP: 288,
  // Counted against the published figures as I recall them: 36 columns round the peristyle, 24 on the
  // East Central Portico. The wings' and the 12 of the tholos are a representative reading.
  N_PERI: 36, N_RIB: 36, N_THOLOS: 12, N_CENTRE: 24, N_WING: 16, N_WEST: 10, N_END: 10,
};
const cpY = (t) => CP.BASE + t * CP.S;
const cpF = (t) => t * CP.S;

// The zones of the one facade atlas, in canvas rows. u repeats, v does not.
const CPZ = {
  W: 256, H: 2048, wallTop: 0, wallBot: 1024, peri: [1024, 1300], attic: [1300, 1500], shell: [1500, 1950], rail: [1950, 1998], blank: 2020,
};
const cpWallV = (t) => 1 - (CPZ.wallBot - t * 12.8) / CPZ.H;
const cpZoneV = (zone, t) => 1 - (zone[0] + (zone[1] - zone[0]) * (1 - t)) / CPZ.H;
const CP_BLANK_V = 1 - CPZ.blank / CPZ.H;


function dropDegenerate(g) {
  const pos = g.attributes.position;
  const old = g.index.array;
  const keep = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i < old.length; i += 3) {
    a.fromBufferAttribute(pos, old[i]);
    b.fromBufferAttribute(pos, old[i + 1]);
    c.fromBufferAttribute(pos, old[i + 2]);
    if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-16) keep.push(old[i], old[i + 1], old[i + 2]);
  }
  g.setIndex(keep);
  return g;
}

// A surface of revolution about +Y from `[r, y]` or `[r, y, 'h']` points (h doubles the point, which
// keeps a hard edge), running axis to axis. Its direction is measured, because `revolve` takes its
// winding from it.
function spin(points, { segments = 24 } = {}) {
  const flat = points.map((p) => [p[0], p[1]]);
  const pts = outlineArea(flat) > 0 ? [...points].reverse() : points;
  const out = [];
  for (const p of pts) {
    out.push([p[0], p[1]]);
    if (p[2]) out.push([p[0], p[1]]);
  }
  return outward(dropDegenerate(revolve(out, { segments })));
}

class Soup {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }

  quad(a, b, c, d, uv, col) {
    const ab = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const ad = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    let nx = ab[1] * ad[2] - ab[2] * ad[1];
    let ny = ab[2] * ad[0] - ab[0] * ad[2];
    let nz = ab[0] * ad[1] - ab[1] * ad[0];
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const cols = Array.isArray(col[0]) ? col : [col, col, col, col];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const v = [a, b, c, d][i];
      this.p.push(v[0], v[1], v[2]);
      this.n.push(nx, ny, nz);
      this.u.push(uv[i][0], uv[i][1]);
      this.c.push(cols[i][0], cols[i][1], cols[i][2]);
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}


function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function texOf(canvas, space) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = space;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Every UV on the one plain patch of the atlas, for solids that carry their colour in their vertices.
function blankUV(g) {
  const uv = new Float32Array(g.attributes.position.count * 2);
  for (let i = 0; i < uv.length; i += 2) { uv[i] = 0.5; uv[i + 1] = CP_BLANK_V; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

function capitolAtlas() {
  const { W, H } = CPZ;
  const { canvas, ctx } = makeCanvas(W, H);
  const rng = seededRandom(1793);
  ctx.fillStyle = '#f2efe6';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 1400; i++) {
    const v = 226 + Math.round(rng() * 26);
    ctx.fillStyle = `rgba(${v},${v - 2},${v - 8},0.45)`;
    ctx.fillRect(rng() * W, rng() * H, 6 + rng() * 34, 3 + rng() * 14);
  }
  const T = (t) => CPZ.wallBot - t * 12.8;
  const GLASS = '#29323b';
  const SH = 'rgba(70,64,54,0.55)';
  // Rusticated basement.
  for (let t = 0; t < 28; t += 2.6) {
    ctx.fillStyle = SH;
    ctx.fillRect(0, T(t) - 1.5, W, 3);
    const off = Math.round(t / 2.6) % 2 ? 0 : 64;
    for (let k = 0; k < 2; k++) ctx.fillRect(off + k * 128, T(t + 2.6), 2, 2.6 * 12.8);
  }
  const arch = (cx, y0, y1, w, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y1);
    ctx.lineTo(cx - w / 2, y0 + w / 2);
    ctx.arc(cx, y0 + w / 2, w / 2, Math.PI, 0);
    ctx.lineTo(cx + w / 2, y1);
    ctx.closePath();
    ctx.fill();
  };
  arch(128, T(21), T(6), 96, '#ded8ca');
  arch(128, T(20), T(6), 72, GLASS);
  ctx.fillStyle = '#cfc9ba';
  ctx.fillRect(127, T(19), 2.4, T(6) - T(19));
  // Belt course.
  ctx.fillStyle = '#fbf8f0';
  ctx.fillRect(0, T(30.4), W, 30);
  ctx.fillStyle = SH;
  ctx.fillRect(0, T(28) - 2, W, 3);
  ctx.fillRect(0, T(30.4), W, 2.4);
  // The main storey: pilasters on the bay edges, a tall pedimented window, a small one over it.
  for (const [x0, x1] of [[0, 22], [W - 22, W]]) {
    ctx.fillStyle = '#fbf8f0';
    ctx.fillRect(x0, T(63), x1 - x0, T(30.4) - T(63));
    ctx.fillStyle = 'rgba(70,64,54,0.35)';
    for (let k = 1; k < 3; k++) ctx.fillRect(x0 + (x1 - x0) * (k / 3), T(61), 1.4, T(32) - T(61));
  }
  ctx.fillStyle = 'rgba(70,64,54,0.5)';
  ctx.fillRect(22, T(63), 2.4, T(30.4) - T(63));
  ctx.fillRect(W - 24.4, T(63), 2.4, T(30.4) - T(63));
  const sash = (x, y0, y1, w, rows) => {
    ctx.fillStyle = '#d8d2c3';
    ctx.fillRect(x - 7, y0 - 7, w + 14, y1 - y0 + 12);
    ctx.fillStyle = SH;
    ctx.fillRect(x - 8, y1 + 4, w + 16, 3);
    ctx.fillStyle = GLASS;
    ctx.fillRect(x, y0, w, y1 - y0);
    ctx.fillStyle = '#cfc9ba';
    ctx.fillRect(x + w / 2 - 1.2, y0, 2.4, y1 - y0);
    for (let k = 1; k < rows; k++) ctx.fillRect(x, y0 + ((y1 - y0) * k) / rows, w, 2);
  };
  sash(80, T(50), T(35), 96, 4);
  ctx.fillStyle = '#fbf8f0';
  ctx.beginPath();
  ctx.moveTo(64, T(50.8)); ctx.lineTo(128, T(56)); ctx.lineTo(192, T(50.8)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = SH;
  ctx.lineWidth = 2;
  ctx.stroke();
  sash(92, T(62), T(57.4), 72, 1);
  // Entablature: architrave, frieze, dentils, then the cornice's own shadow.
  ctx.fillStyle = '#fbf8f0';
  ctx.fillRect(0, T(72), W, T(64) - T(72));
  ctx.fillStyle = SH;
  ctx.fillRect(0, T(64) - 2, W, 2);
  ctx.fillRect(0, T(66), W, 1.6);
  ctx.fillStyle = 'rgba(70,64,54,0.75)';
  ctx.fillRect(0, T(70) - 2, W, 4);
  ctx.fillStyle = 'rgba(70,64,54,0.5)';
  for (let k = 0; k < 16; k++) ctx.fillRect(k * 16, T(70) - 13, 5, 10);
  // Attic.
  ctx.fillStyle = SH;
  for (let k = 0; k < 2; k++) ctx.fillRect(0, T(74 + k * 3), W, 1.6);
  // --- the peristyle's wall, one tile to a column bay ---
  const [p0, p1] = CPZ.peri;
  arch(W / 2, p0 + 36, p1 - 26, 92, '#ded8ca');
  arch(W / 2, p0 + 46, p1 - 26, 70, GLASS);
  ctx.fillStyle = '#cfc9ba';
  ctx.fillRect(W / 2 - 1.2, p0 + 56, 2.4, p1 - p0 - 82);
  for (let k = 1; k < 5; k++) ctx.fillRect(W / 2 - 35, p0 + 46 + k * 40, 70, 2);
  ctx.fillStyle = SH;
  ctx.fillRect(0, p1 - 16, W, 2);
  // --- the attic drum: a pilaster at each edge, a small window ---
  const [a0, a1] = CPZ.attic;
  ctx.fillStyle = '#fbf8f0';
  ctx.fillRect(0, a0, 34, a1 - a0);
  ctx.fillRect(W - 34, a0, 34, a1 - a0);
  ctx.fillStyle = SH;
  ctx.fillRect(34, a0, 2, a1 - a0);
  ctx.fillRect(W - 36, a0, 2, a1 - a0);
  ctx.fillRect(0, a0 + 14, W, 2);
  ctx.fillRect(0, a1 - 14, W, 2);
  sash(W / 2 - 34, a0 + 50, a1 - 50, 68, 2);
  // --- the shell: raised bands and two tiers of lucarnes between the ribs ---
  const [s0, s1] = CPZ.shell;
  const SHT = s1 - s0;
  const band = (f) => {
    const y = s0 + SHT * f;
    ctx.fillStyle = 'rgba(70,64,54,0.5)';
    ctx.fillRect(0, y + 8, W, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, y, W, 8);
  };
  band(0.28);
  band(0.56);
  band(0.82);
  arch(W / 2, s0 + SHT * 0.615, s0 + SHT * 0.78, 58, GLASS);
  arch(W / 2, s0 + SHT * 0.33, s0 + SHT * 0.52, 46, GLASS);
  // --- the balusters, 6 to a tile ---
  const [r0, r1] = CPZ.rail;
  ctx.fillStyle = '#39362f';
  ctx.fillRect(0, r0, W, r1 - r0);
  ctx.fillStyle = '#f7f4eb';
  ctx.fillRect(0, r0, W, 11);
  ctx.fillRect(0, r1 - 8, W, 8);
  for (let k = 0; k < 6; k++) {
    const x = (k + 0.5) * (W / 6);
    ctx.fillRect(x - 11, r0 + 9, 22, r1 - r0 - 15);
  }
  const t = texOf(canvas, THREE.SRGBColorSpace);
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function cpRing(list, color, r0, y0, r1, y1, { sides = 72, tiles = 36, v0 = CP_BLANK_V, v1 = CP_BLANK_V, cx = 0, cz = 0, n0 = null, n1 = null } = {}) {
  const pos = []; const nor = []; const uv = []; const idx = [];
  const dy = y1 - y0; const dr = r1 - r0;
  const l = Math.hypot(dy, dr) || 1;
  const N0 = n0 ?? [dy / l, -dr / l];
  const N1 = n1 ?? [dy / l, -dr / l];
  for (let j = 0; j <= sides; j++) {
    const a = (j / sides) * Math.PI * 2;
    const c = Math.cos(a); const sn = Math.sin(a);
    pos.push(cx + c * r0, y0, cz + sn * r0, cx + c * r1, y1, cz + sn * r1);
    nor.push(c * N0[0], N0[1], sn * N0[0], c * N1[0], N1[1], sn * N1[0]);
    const u = (j / sides) * tiles;
    uv.push(u, v0, u, v1);
  }
  for (let j = 0; j < sides; j++) {
    const A = j * 2; const D = A + 1; const B = A + 2; const C = A + 3;
    idx.push(A, D, C, A, C, B);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  list.push({ geometry: g, color });
}

// Built at the table's 1/20 with the east front on +Z, then turned to face the Mall and brought to size.
// The size is baked into the vertices: a record's own scale replaces an Object3D's.
function finish(parts, scale, lift = 0) {
  const geometry = mergeParts(parts);
  geometry.translate(0, -lift, 0);
  geometry.rotateY(Math.PI);
  geometry.scale(scale / CP.S, scale / CP.S, scale / CP.S);
  const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, map: capitolAtlas(), roughness: 0.78, metalness: 0 }));
  m.castShadow = true;
  m.receiveShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

// The West Front, with everything below the dome.
export function capitolWestFront({ scale = 0.25 } = {}) {
  const stone = [];
  const walls = new Soup();
  const LIME = lin(0xe6e2d6); const WHITE = lin(0xe4e3db); const ROOF = lin(0x8d9196); const TREAD = lin(0xd2cdbf); const TERR = lin(0xc4bfb0);
  const BLANK = [[0.5, CP_BLANK_V], [0.51, CP_BLANK_V], [0.51, CP_BLANK_V], [0.5, CP_BLANK_V]];
  // A block's four walls in model feet, each face's v taken from the true heights t0..t1, and its top.
  const faces = (x0, x1, t0, t1, z0, z1, { top = ROOF, col = LIME, bay = 1, noBack = false, vmap = cpWallV } = {}) => {
    const y0 = cpY(t0); const y1 = cpY(t1);
    const v0 = vmap(t0); const v1 = vmap(t1);
    const quadF = (a, b, c, d, len) => {
      const n = Math.max(1, Math.round(len / bay));
      walls.quad(a, b, c, d, [[0, v0], [n, v0], [n, v1], [0, v1]], col);
    };
    quadF([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], x1 - x0);
    if (!noBack) quadF([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], x1 - x0);
    quadF([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], z1 - z0);
    quadF([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], z1 - z0);
    if (top) walls.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], BLANK, top);
  };
  // A balustrade along a run: a thin wall, painted with balusters on both faces.
  const railV = (t) => cpZoneV(CPZ.rail, t);
  const rail = (x0, z0, x1, z1, tBase, h = 6, thick = 0.09) => {
    const y0 = cpY(tBase); const y1 = cpY(tBase + h);
    const dx = x1 - x0; const dz = z1 - z0;
    const len = Math.hypot(dx, dz) || 1;
    const nx = (dz / len) * thick * 0.5; const nz = (-dx / len) * thick * 0.5;
    const n = Math.max(1, Math.round(len / 0.7));
    const V0 = railV(0); const V1 = railV(1);
    const face = (ax, az, bx, bz) => walls.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [[0, V0], [n, V0], [n, V1], [0, V1]], LIME);
    face(x0 + nx, z0 + nz, x1 + nx, z1 + nz);
    face(x1 - nx, z1 - nz, x0 - nx, z0 - nz);
    walls.quad([x0 + nx, y1, z0 + nz], [x0 - nx, y1, z0 - nz], [x1 - nx, y1, z1 - nz], [x1 + nx, y1, z1 + nz], BLANK, LIME);
    walls.quad([x0 + nx, y0, z0 + nz], [x1 + nx, y0, z1 + nz], [x1 - nx, y0, z1 - nz], [x0 - nx, y0, z0 - nz], BLANK, LIME);
  };
  const railBox = (x0, x1, z0, z1, tBase) => {
    rail(x0, z1, x1, z1, tBase);
    rail(x1, z0, x0, z0, tBase);
    rail(x1, z1, x1, z0, tBase);
    rail(x0, z0, x0, z1, tBase);
  };

  // --- the masses, straight from the table ---------------------------------------------------------
  for (const b of CP.BLOCKS) {
    for (const sx of b.mirror ? [-1, 1] : [1]) {
      const xa = cpF(sx > 0 ? b.x[0] : -b.x[1]); const xb = cpF(sx > 0 ? b.x[1] : -b.x[0]);
      const za = cpF(b.z[0]); const zb = cpF(b.z[1]);
      faces(xa, xb, 0, CP.WALL, za, zb);
      railBox(xa, xb, za, zb, CP.WALL);
    }
  }
  // Low lead roofs behind the balustrades, each with its long skylight.
  const roofBlock = (x0, x1, z0, z1, h) => {
    const y0 = cpY(CP.WALL); const y1 = cpY(CP.WALL + h);
    const inset = 0.5;
    walls.quad([x0 + inset, y0, z1 - inset], [x1 - inset, y0, z1 - inset], [x1 - inset - 1.2, y1, z1 - inset - 1.2], [x0 + inset + 1.2, y1, z1 - inset - 1.2], BLANK, ROOF);
    walls.quad([x1 - inset, y0, z0 + inset], [x0 + inset, y0, z0 + inset], [x0 + inset + 1.2, y1, z0 + inset + 1.2], [x1 - inset - 1.2, y1, z0 + inset + 1.2], BLANK, ROOF);
    walls.quad([x1 - inset, y0, z1 - inset], [x1 - inset, y0, z0 + inset], [x1 - inset - 1.2, y1, z0 + inset + 1.2], [x1 - inset - 1.2, y1, z1 - inset - 1.2], BLANK, ROOF);
    walls.quad([x0 + inset, y0, z0 + inset], [x0 + inset, y0, z1 - inset], [x0 + inset + 1.2, y1, z1 - inset - 1.2], [x0 + inset + 1.2, y1, z0 + inset + 1.2], BLANK, ROOF);
    walls.quad([x0 + inset + 1.2, y1, z1 - inset - 1.2], [x1 - inset - 1.2, y1, z1 - inset - 1.2], [x1 - inset - 1.2, y1, z0 + inset + 1.2], [x0 + inset + 1.2, y1, z0 + inset + 1.2], BLANK, ROOF);
  };
  roofBlock(cpF(220), cpF(375), cpF(-120), cpF(120), 9);
  roofBlock(cpF(-375), cpF(-220), cpF(-120), cpF(120), 9);
  roofBlock(cpF(-176), cpF(176), cpF(-95), cpF(95), 5);

  // --- porticoes ------------------------------------------------------------------------------------
  const COL_R = cpF(1.75);
  const colH = cpF(CP.COL_TOP - CP.PODIUM);
  const colG = (() => {
    const h = colH; const r = COL_R;
    const g = spin([[0, 0], [r * 1.5, 0, 'h'], [r * 1.5, h * 0.025, 'h'], [r * 1.18, h * 0.04], [r, h * 0.06], [r * 0.97, h * 0.42], [r * 0.86, h * 0.86], [r * 1.02, h * 0.885, 'h'], [r * 1.42, h * 0.96], [r * 1.6, h * 0.97, 'h'], [r * 1.6, h, 'h'], [0, h]], { segments: 10 });
    return g;
  })();
  blankUV(colG);
  let columns = 0;
  const column = (x, z) => {
    stone.push({ geometry: colG, color: 0xeeeadf, position: [x, cpY(CP.PODIUM), z] });
    columns += 1;
  };
  const entablature = (x0, x1, z0, z1, { railOn = true, sides = [1, 1, 1, 1] } = {}) => {
    const entV = (t) => cpWallV(CP.COL_TOP - 2 + (t - CP.COL_TOP));
    faces(x0, x1, CP.COL_TOP, CP.ENT_TOP, z0, z1, { top: LIME, noBack: false, vmap: entV });
    if (railOn) {
      if (sides[0]) rail(x0, z1, x1, z1, CP.ENT_TOP);
      if (sides[1]) rail(x1, z1, x1, z0, CP.ENT_TOP);
      if (sides[3]) rail(x0, z0, x0, z1, CP.ENT_TOP);
    }
  };
  const podium = (x0, x1, z0, z1) => faces(x0, x1, 0, CP.PODIUM, z0, z1, { top: TREAD, noBack: true });
  // A pediment: tympanum set back, raking cornices projecting from it, a roof falling back to the wall.
  const pediment = (x0, x1, zFront, zBack, rise) => {
    const cx = (x0 + x1) / 2;
    const y0 = cpY(CP.ENT_TOP); const yA = cpY(CP.ENT_TOP + rise);
    const inset = 0.05;
    walls.quad([x0 + 0.2, y0, zFront - inset], [x1 - 0.2, y0, zFront - inset], [cx, yA - 0.1, zFront - inset], [cx, yA - 0.1, zFront - inset], BLANK, lin(0xc9c4b6));
    const rake = (ax, ay, bx, by) => {
      const thick = 0.14;
      const d = 0.07;
      const A0 = [ax, ay, zFront + d]; const B0 = [bx, by, zFront + d];
      const A1 = [ax, ay + thick, zFront + d]; const B1 = [bx, by + thick, zFront + d];
      const A2 = [ax, ay + thick, zBack]; const B2 = [bx, by + thick, zBack];
      const A3 = [ax, ay, zFront - 0.2]; const B3 = [bx, by, zFront - 0.2];
      const fwd = bx > ax;
      const Q = (a, b, c, e, col) => (fwd ? walls.quad(a, b, c, e, BLANK, col) : walls.quad(e, c, b, a, BLANK, col));
      Q(A0, B0, B1, A1, WHITE);
      Q(A1, B1, B2, A2, ROOF);
      Q(A3, B3, B0, A0, lin(0xb9b4a6));
    };
    rake(x0 - 0.08, y0, cx, yA);
    rake(cx, yA, x1 + 0.08, y0);
    walls.quad([x0, y0, zFront], [x1, y0, zFront], [x1, y0 + 0.14, zFront], [x0, y0 + 0.14, zFront], BLANK, WHITE);
    walls.quad([x1, y0, zBack], [x0, y0, zBack], [cx, yA, zBack], [cx, yA, zBack], BLANK, lin(0xc9c4b6));
  };
  // Steps as treads and risers, with a cheek each side stepping down with them.
  const stairs = (cx, halfW, zTop, zBot, t0, t1, n, cheek = 0.42) => {
    const x0 = cx - halfW; const x1 = cx + halfW;
    for (let i = 0; i < n; i++) {
      const y0 = cpY(mix(t1, t0, i / n)); const y1 = cpY(mix(t1, t0, (i + 1) / n));
      const za = mix(zTop, zBot, i / n); const zb = mix(zTop, zBot, (i + 1) / n);
      const dir = Math.sign(zBot - zTop);
      // The riser falling from y0 to y1 at za... the tread at y1 runs from za to zb.
      if (dir > 0) {
        walls.quad([x0, y1, za], [x1, y1, za], [x1, y0, za], [x0, y0, za], BLANK, lin(0xb5b0a2));
        walls.quad([x0, y1, zb], [x1, y1, zb], [x1, y1, za], [x0, y1, za], BLANK, TREAD);
      } else {
        walls.quad([x1, y1, za], [x0, y1, za], [x0, y0, za], [x1, y0, za], BLANK, lin(0xb5b0a2));
        walls.quad([x0, y1, za], [x1, y1, za], [x1, y1, zb], [x0, y1, zb], BLANK, TREAD);
      }
    }
    // Cheek walls.
    const yT = cpY(t1) + 0.06; const yB = cpY(t0);
    for (const sx of [-1, 1]) {
      const xa = sx < 0 ? x0 - cheek : x1; const xb = sx < 0 ? x0 : x1 + cheek;
      const out = (a, b, c, e) => (Math.sign(zBot - zTop) > 0 ? walls.quad(a, b, c, e, BLANK, TERR) : walls.quad(e, c, b, a, BLANK, TERR));
      out([xb, yB, zBot], [xb, yB, zTop], [xb, yT, zTop], [xb, yB + 0.1, zBot]);
      out([xa, yB, zTop], [xa, yB, zBot], [xa, yB + 0.1, zBot], [xa, yT, zTop]);
      out([xa, yB + 0.1, zBot], [xb, yB + 0.1, zBot], [xb, yT, zTop], [xa, yT, zTop]);
      out([xa, yB, zBot], [xb, yB, zBot], [xb, yB + 0.1, zBot], [xa, yB + 0.1, zBot]);
    }
  };

  // East Central Portico: two rows of eight under the pediment and four more each side.
  {
    const SP = cpF(16);
    const zFace = cpF(95);
    const zF = cpF(136); const zFl = cpF(122);
    podium(cpF(-128), cpF(128), zFace, zFl + 0.2);
    podium(cpF(-72), cpF(72), zFl + 0.2, zF + 0.2);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * SP;
      column(x, zF - 0.14);
      column(x, zFl - 0.14);
    }
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) column(sx * (4.5 + k) * SP, zFl - 0.14);
    if (columns !== CP.N_CENTRE) throw new Error(`central portico has ${columns} columns`);
    entablature(cpF(-128), cpF(-72), zFace, zFl + 0.05, { sides: [1, 0, 0, 1] });
    entablature(cpF(72), cpF(128), zFace, zFl + 0.05, { sides: [1, 1, 0, 0] });
    entablature(cpF(-72), cpF(72), zFace, zF + 0.05, { railOn: false });
    pediment(cpF(-72), cpF(72), zF + 0.05, zFace, 24);
    stairs(0, cpF(66), zF + 0.2, cpF(214), 0, CP.PODIUM, 20);
  }
  // Each wing's east portico: eight under a pediment, four each side.
  for (const sx of [-1, 1]) {
    const cx = sx * cpF(297.5);
    const SP = cpF(9.7);
    const zFace = cpF(120);
    const zF = cpF(153); const zFl = cpF(141);
    podium(cx - cpF(77), cx + cpF(77), zFace, zFl + 0.2);
    podium(cx - cpF(41), cx + cpF(41), zFl + 0.2, zF + 0.2);
    for (let i = 0; i < 8; i++) column(cx + (i - 3.5) * SP, zF - 0.14);
    for (const ex of [-1, 1]) for (let k = 0; k < 4; k++) column(cx + ex * (4.5 + k) * SP, zFl - 0.14);
    entablature(cx - cpF(77), cx - cpF(41), zFace, zFl + 0.05, { sides: [1, 0, 0, 1] });
    entablature(cx + cpF(41), cx + cpF(77), zFace, zFl + 0.05, { sides: [1, 1, 0, 0] });
    entablature(cx - cpF(41), cx + cpF(41), zFace, zF + 0.05, { railOn: false });
    pediment(cx - cpF(41), cx + cpF(41), zF + 0.05, zFace, 15);
    stairs(cx, cpF(34), zF + 0.2, cpF(206), 0, CP.PODIUM, 16);
    // The wing's far end: ten columns on a shallow podium, no pediment.
    const xe = sx * cpF(375);
    const SPE = cpF(14);
    const xa = Math.min(xe, xe + sx * cpF(16)); const xb = Math.max(xe, xe + sx * cpF(16));
    faces(xa, xb, 0, CP.PODIUM, cpF(-74), cpF(74), { top: TREAD });
    for (let i = 0; i < CP.N_END; i++) column(xe + sx * cpF(12), (i - 4.5) * SPE);
    const entV = (t) => cpWallV(CP.COL_TOP - 2 + (t - CP.COL_TOP));
    faces(xa, xb, CP.COL_TOP, CP.ENT_TOP, cpF(-74), cpF(74), { top: LIME, vmap: entV });
    rail(xe + sx * cpF(16), cpF(-74), xe + sx * cpF(16), cpF(74), CP.ENT_TOP);
  }
  // The west front's colonnade.
  {
    const zW = cpF(-175);
    const SP = cpF(16);
    faces(cpF(-90), cpF(90), 0, CP.PODIUM, zW - cpF(16), zW, { top: TREAD });
    for (let i = 0; i < CP.N_WEST; i++) column((i - (CP.N_WEST - 1) / 2) * SP, zW - cpF(12));
    const entV = (t) => cpWallV(CP.COL_TOP - 2 + (t - CP.COL_TOP));
    faces(cpF(-90), cpF(90), CP.COL_TOP, CP.ENT_TOP, zW - cpF(16), zW, { top: LIME, vmap: entV });
    rail(cpF(-90), zW - cpF(16), cpF(90), zW - cpF(16), CP.ENT_TOP);
  }
  const buildingColumns = columns;
  const expectBuilding = CP.N_CENTRE + 2 * CP.N_WING + 2 * CP.N_END + CP.N_WEST;
  if (buildingColumns !== expectBuilding) throw new Error(`capitol has ${buildingColumns} building columns, expected ${expectBuilding}`);

  // --- the west terrace, its two flights, and the plaza ---------------------------------------------
  const TERRACE = 21;
  const tx = cpF(310); const tz0 = cpF(-232); const tz1 = cpF(-175);
  faces(-tx, tx, 0, TERRACE, tz0, tz1, { top: lin(0xbcb7a8), col: TERR });
  rail(-tx, tz0, -cpF(92), tz0, TERRACE);
  rail(cpF(92), tz0, tx, tz0, TERRACE);
  rail(tx, tz0, tx, tz1, TERRACE);
  rail(-tx, tz1, -tx, tz0, TERRACE);
  stairs(0, cpF(78), tz0, cpF(-284), 0, TERRACE, 15);

  stone.push({ geometry: walls.geometry(), keepColor: true });
  return finish(stone, scale);
}

// The cast-iron dome, its peristyle, the tholos and the Statue of Freedom. Its origin is the roof it stands
// on, CP.WALL up: at the default quarter size that is 20ft.
export const CAPITOL_ROOF = CP.WALL;
export function capitolGreatDome({ scale = 0.25 } = {}) {
  const stone = [];
  const DY = cpY;
  const R = cpF;
  const ring = (r0, t0, r1, t1, opts) => cpRing(stone, 0xe6e5dd, R(r0), DY(t0), R(r1), DY(t1), opts);
  const zone = (z, a, b) => ({ v0: cpZoneV(z, a), v1: cpZoneV(z, b) });
  // The lower drum on the roof, then the gallery floor.
  ring(CP.DRUM + 6, CP.WALL + 4, CP.DRUM + 6, CP.WALL + 8);
  ring(CP.DRUM + 6, CP.WALL + 8, CP.DRUM, CP.WALL + 9);
  ring(CP.DRUM, CP.WALL + 9, CP.DRUM, CP.DRUM_TOP);
  ring(CP.DRUM, CP.DRUM_TOP, CP.DRUM + 3, CP.DRUM_TOP + 2);
  ring(CP.DRUM + 3, CP.DRUM_TOP + 2, CP.DRUM + 3, CP.PERI_FLOOR);
  ring(CP.DRUM + 3, CP.PERI_FLOOR, CP.PERI_WALL, CP.PERI_FLOOR);
  // The drum's buttress brackets.
  for (let j = 0; j < CP.N_PERI; j++) {
    const a = (j / CP.N_PERI) * Math.PI * 2;
    const bracket = new THREE.BoxGeometry(R(4), R(CP.DRUM_TOP - CP.WALL - 9), R(4));
    const m = new THREE.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * R(CP.DRUM + 1.4), DY((CP.DRUM_TOP + CP.WALL + 9) / 2), Math.sin(a) * R(CP.DRUM + 1.4));
    stone.push({ geometry: blankUV(bracket.applyMatrix4(m)), color: 0xeeede6 });
  }
  // The peristyle: the wall with its bays of windows, and the ring of columns in front.
  ring(CP.PERI_WALL, CP.PERI_FLOOR, CP.PERI_WALL, CP.PERI_TOP, zone(CPZ.peri, 0, 1));
  const periH = R(CP.PERI_TOP - CP.PERI_FLOOR);
  const pr = R(2);
  const periG = blankUV(spin([[0, 0], [pr * 1.45, 0, 'h'], [pr * 1.45, periH * 0.03, 'h'], [pr * 1.1, periH * 0.05], [pr, periH * 0.08], [pr * 0.88, periH * 0.85], [pr * 1.02, periH * 0.88, 'h'], [pr * 1.45, periH * 0.965], [pr * 1.6, periH * 0.975, 'h'], [pr * 1.6, periH, 'h'], [0, periH]], { segments: 10 }));
  for (let j = 0; j < CP.N_PERI; j++) {
    const a = (j / CP.N_PERI) * Math.PI * 2;
    stone.push({ geometry: periG, color: 0xeae9e1, position: [Math.cos(a) * R(CP.PERI_R), DY(CP.PERI_FLOOR), Math.sin(a) * R(CP.PERI_R)] });
  }
  // Its entablature, carried right out over the columns, with the gallery railing on top.
  const entR = CP.PERI_R + 3.5;
  ring(CP.PERI_WALL, CP.PERI_TOP, entR, CP.PERI_TOP);
  ring(entR, CP.PERI_TOP, entR, CP.ENT - 2, { v0: cpWallV(64), v1: cpWallV(70) , tiles: 72 });
  ring(entR, CP.ENT - 2, entR + 1.2, CP.ENT);
  ring(entR + 1.2, CP.ENT, CP.ATTIC_R, CP.ENT);
  ring(entR - 0.4, CP.ENT, entR - 0.4, CP.ENT + 6, { v0: cpZoneV(CPZ.rail, 0), v1: cpZoneV(CPZ.rail, 1), tiles: 72, sides: 144 });
  ring(entR - 0.4, CP.ENT + 6, entR - 1.2, CP.ENT + 6);
  // The attic drum and its cornice.
  ring(CP.ATTIC_R, CP.ENT, CP.ATTIC_R, CP.ATTIC_TOP, zone(CPZ.attic, 0, 1));
  ring(CP.ATTIC_R, CP.ATTIC_TOP, CP.ATTIC_R + 3, CP.ATTIC_TOP + 2);
  ring(CP.ATTIC_R + 3, CP.ATTIC_TOP + 2, CP.ATTIC_R + 3, CP.SHELL_Y);
  ring(CP.ATTIC_R + 3, CP.SHELL_Y, CP.SHELL_R, CP.SHELL_Y);
  // The shell, as tall as it is wide, painted by bay and ribbed in real geometry.
  const shellAt = (th) => {
    const c = Math.cos(th); const sn = Math.sin(th);
    return { r: CP.SHELL_R * c ** 0.9, t: CP.SHELL_Y + CP.SHELL_H * sn };
  };
  const TH_END = (76 * Math.PI) / 180;
  const ROWS = 22;
  for (let i = 0; i < ROWS; i++) {
    const a = (i / ROWS) * TH_END; const b = ((i + 1) / ROWS) * TH_END;
    const A = shellAt(a); const B = shellAt(b);
    const nAt = (th) => {
      const d = 0.002;
      const p = shellAt(th + d); const q = shellAt(th - d);
      const dt = p.t - q.t; const dr = p.r - q.r;
      const l = Math.hypot(dt, dr);
      return [dt / l, -dr / l];
    };
    const V = (th) => cpZoneV(CPZ.shell, th / TH_END);
    ring(A.r, A.t, B.r, B.t, { v0: V(a), v1: V(b), n0: nAt(a), n1: nAt(b) });
  }
  for (let j = 0; j < CP.N_RIB; j++) {
    const ang = (j / CP.N_RIB) * Math.PI * 2;
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const th = (i / 14) * TH_END;
      const q = shellAt(th);
      const rr = R(q.r) + 0.012;
      pts.push([Math.cos(ang) * rr, DY(q.t), Math.sin(ang) * rr]);
    }
    stone.push({ geometry: blankUV(tube(pts, [0.058, 0.05, 0.04, 0.03, 0.02], { sides: 5, steps: 14, round: 1 })), color: 0xf0efe8 });
  }
  // The tholos on top of it all.
  const capB = shellAt(TH_END);
  ring(capB.r, capB.t, capB.r + 3.5, capB.t + 1.5);
  ring(capB.r + 3.5, capB.t + 1.5, capB.r + 3.5, CP.THOLOS_FLOOR);
  ring(capB.r + 3.5, CP.THOLOS_FLOOR, 7.4, CP.THOLOS_FLOOR);
  ring(7.4, CP.THOLOS_FLOOR, 7.4, CP.THOLOS_TOP);
  const thR = R(0.9); const thH = R(CP.THOLOS_TOP - CP.THOLOS_FLOOR);
  const thG = blankUV(spin([[0, 0], [thR * 1.4, 0, 'h'], [thR * 1.4, thH * 0.04, 'h'], [thR, thH * 0.08], [thR * 0.9, thH * 0.86], [thR * 1.5, thH * 0.97, 'h'], [thR * 1.5, thH, 'h'], [0, thH]], { segments: 8 }));
  for (let j = 0; j < CP.N_THOLOS; j++) {
    const a = ((j + 0.5) / CP.N_THOLOS) * Math.PI * 2;
    stone.push({ geometry: thG, color: 0xeae9e1, position: [Math.cos(a) * R(11), DY(CP.THOLOS_FLOOR), Math.sin(a) * R(11)] });
  }
  ring(7.4, CP.THOLOS_TOP, 13, CP.THOLOS_TOP);
  ring(13, CP.THOLOS_TOP, 13, CP.THOLOS_TOP + 1.3);
  ring(13, CP.THOLOS_TOP + 1.3, 14, CP.THOLOS_TOP + 1.8);
  ring(14, CP.THOLOS_TOP + 1.8, 10.5, CP.THOLOS_TOP + 2);
  // A small cap dome, then a little globe the figure stands on.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * (Math.PI / 2); const b = ((i + 1) / 6) * (Math.PI / 2);
    ring(10.5 * Math.cos(a) ** 1.0, CP.THOLOS_TOP + 2 + 3.6 * Math.sin(a), Math.max(0.1, 10.5 * Math.cos(b)), CP.THOLOS_TOP + 2 + 3.6 * Math.sin(b), { sides: 28, tiles: 12 });
  }
  const globe = new THREE.SphereGeometry(R(1.6), 14, 8);
  stone.push({ geometry: blankUV(globe), color: 0x54462f, position: [0, DY(CP.STATUE - 1.3), 0] });
  // The Statue of Freedom as this scale can honestly show her: a small generic robed figure, helmeted,
  // with a staff-like sword in one hand and a shield in the other, and no attempt at a likeness.
  const FIG = 0x54462f;
  const FH = R(CP.TOP - CP.STATUE);
  const fY = DY(CP.STATUE);
  stone.push({
    geometry: blankUV(spin([[0, 0], [FH * 0.135, 0], [FH * 0.135, 0.02], [FH * 0.11, FH * 0.14], [FH * 0.1, FH * 0.3], [FH * 0.085, FH * 0.46], [FH * 0.07, FH * 0.54], [FH * 0.095, FH * 0.64], [FH * 0.075, FH * 0.71], [FH * 0.03, FH * 0.74], [0, FH * 0.75]], { segments: 14 })),
    color: FIG, position: [0, fY, 0],
  });
  // A round helmeted head, and a crest of feathers fanned across the top of it rather than one spike.
  const head = new THREE.SphereGeometry(FH * 0.06, 10, 7);
  stone.push({ geometry: blankUV(head), color: FIG, position: [0, fY + FH * 0.8, 0] });
  for (let k = -2; k <= 2; k++) {
    const a = k * 0.32;
    const tipX = Math.sin(a) * FH * 0.14; const tipY = FH * 0.8 + Math.cos(a) * FH * 0.2;
    stone.push({ geometry: blankUV(tube([[0, fY + FH * 0.82, 0], [tipX * 0.55, fY + FH * 0.92, 0], [tipX, fY + tipY, 0]], [0.016, 0.018, 0], { sides: 5, steps: 6, round: 0 })), color: FIG });
  }
  stone.push({ geometry: blankUV(tube([[FH * 0.06, fY + FH * 0.68, 0], [FH * 0.17, fY + FH * 0.55, 0.01], [FH * 0.19, fY + FH * 0.42, 0.02]], 0.016, { sides: 6, steps: 8 })), color: FIG });
  stone.push({ geometry: blankUV(tube([[-FH * 0.06, fY + FH * 0.68, 0], [-FH * 0.16, fY + FH * 0.56, 0.01], [-FH * 0.19, fY + FH * 0.42, 0.02]], 0.016, { sides: 6, steps: 8 })), color: FIG });
  // A sheathed sword hanging from one hand, a shield resting at the other side.
  stone.push({ geometry: blankUV(tube([[FH * 0.19, fY + FH * 0.42, 0.02], [FH * 0.21, fY + FH * 0.08, 0.02]], 0.011, { sides: 6, steps: 3 })), color: FIG });
  const shield = new THREE.CylinderGeometry(FH * 0.11, FH * 0.11, 0.012, 14);
  shield.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  stone.push({ geometry: blankUV(shield), color: FIG, position: [-FH * 0.22, fY + FH * 0.3, 0.02] });

  return finish(stone, scale, cpY(CP.WALL));
}
