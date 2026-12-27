// What the library is furnished with. The keys that were here before (tables, desk, catalogue, globe,
// cart, signs, rug, shelves) keep their options and roughly their size, because saved worlds hold them.
//
// NOTHING HERE CARRIES A POINT LIGHT. A lamp is a glowing shade, and the building has the lights.
import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom, relief, wrapLines } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { mergeParts } from '../LoftKit.js';
import { Sculpt, ellipsoidP, curveP, segsP, boxP, polygonize, tintVertices, tube, lathe, outward, sstep } from '../../models/ModelKit.js';
import { TAU, V, Parts, chamferBox, feetBox, ribbon, rectSegs, ringSegs, woodGrainTexture, marbleTexture, grainTexture, ashlarTexture } from './HallKit.js';
import { Library, bookcase } from './Books.js';
import { clippedTree, leafMeshes, foliage } from './Furniture.js';
import { DEWEY_COLORS } from './LibraryHall.js';

const OAK = 0xb07443, DARK = 0x6e4428, GOLD = 0xd0a040, GREEN = 0x1f8a5b;
const still = (g) => { g.traverse((o) => { o.castShadow = false; }); return g; };
const oakSkin = (seed, k = 0.16) => { const t = woodGrainTexture(seed, { feet: 3, boards: 2, seam: 0.1, amount: 0.12 }); return { map: t, bumpMap: t, bumpScale: 0.4, roughness: 0.42, emissive: 0x8a5834, emissiveMap: t, emissiveIntensity: k }; };
const brassSkin = { roughness: 0.32, metalness: 0.45, emissive: 0x7a5412, emissiveIntensity: 0.4 };

// ---------------------------------------------------------------------------
// Tables, with their lamps and chairs
// ---------------------------------------------------------------------------

function tableParts(P, B, M, { length, width, lamps, chairs, rng }) {
  const put = (slot, geo, c) => P.add(slot, geo.applyMatrix4(M), c);
  const L = length / 2, W = width / 2, top = 2.62;
  put('oak', chamferBox(length, 0.2, width, 0.06).translate(0, top - 0.1, 0), OAK);
  put('oak', feetBox(length - 0.7, 0.44, width - 0.7).translate(0, top - 0.4, 0), DARK);
  put('leather', feetBox(length - 0.9, 0.02, width - 0.9).translate(0, top + 0.006, 0), 0x1f5a48);
  for (const x of length > 11 ? [-L + 0.8, 0, L - 0.8] : [-L + 0.7, L - 0.7]) {
    for (const z of [-W + 0.55, W - 0.55]) put('oak', lathe([[0, 0], [0.2, 0], [0.22, 0.12], [0.12, 0.24], [0.17, 0.5], [0.24, 0.9], [0.2, 1.3], [0.12, 1.5], [0.2, 1.62], [0.2, 2.24], [0, 2.24]], 14).translate(x, 0, z), DARK);
    put('oak', chamferBox(0.2, 0.2, width - 1.2, 0.04).translate(x, 0.42, 0), DARK);
  }
  put('oak', chamferBox(length - 1.6, 0.18, 0.2, 0.04).translate(0, 0.42, 0), DARK);
  // Green glass over a brass stem: the lamp every reading room has.
  for (let i = 0; i < lamps; i++) {
    const x = lamps === 1 ? 0 : -L + length * ((i + 0.5) / lamps);
    put('brass', lathe([[0, 0], [0.34, 0], [0.36, 0.05], [0.28, 0.1], [0.08, 0.16], [0.05, 0.3], [0.05, 1.06], [0.09, 1.1], [0, 1.16]], 18).translate(x, top, 0), GOLD);
    const shade = []; const n = 14, hw = 0.62;
    for (const o of [0, 1]) for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI, r = 0.34 - o * 0.03; shade.push([Math.cos(a) * r, Math.sin(a) * r * 0.86]); }
    const s = new THREE.Shape([...shade.slice(0, n + 1), ...shade.slice(n + 1).reverse()].map(([a, b]) => new THREE.Vector2(a, b)));
    put('shade', new THREE.ExtrudeGeometry(s, { depth: hw * 2, bevelEnabled: false }).translate(0, 0, -hw).rotateY(Math.PI / 2).translate(x, top + 0.98, 0), GREEN);
    for (const e of [-1, 1]) put('shade', new THREE.CircleGeometry(0.33, 14, 0, Math.PI).scale(1, 0.86, 1).rotateY((e * Math.PI) / 2).translate(x + e * hw, top + 0.98, 0), GREEN);
    put('glow', new THREE.CylinderGeometry(0.09, 0.09, hw * 1.7, 10).rotateZ(Math.PI / 2).translate(x, top + 1.04, 0), 0xfff2cf);
  }
  // Something being read at every table.
  for (let i = 0; i < Math.round(length / 3.2); i++) {
    const x = -L + 1.2 + rng() * (length - 2.4), z = (rng() > 0.5 ? 1 : -1) * (W - 0.9), a = (rng() - 0.5) * 0.7 + (z < 0 ? Math.PI : 0), Q = new THREE.Matrix4().makeRotationY(a).setPosition(x, top + 0.02, z);
    if (rng() < 0.55) for (const s of [-1, 1]) { const pts = [[0, 0.02], [0.18, 0.12], [0.42, 0.1], [0.62, 0.05], [0.62, 0], [0, 0]], q = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v))); const e = new THREE.ExtrudeGeometry(q, { depth: 0.9, bevelEnabled: false }).translate(0, 0, -0.45); if (s < 0) e.rotateY(Math.PI); put('paper', e.applyMatrix4(Q), 0xf6efdc); } else { let y = 0; for (let k = 0; k < 2 + Math.floor(rng() * 3); k++) { const h = 0.12 + rng() * 0.1; put('paper', chamferBox(0.95 - k * 0.06, h, 0.68, 0.02).rotateY(rng() * 0.6).translate(0, y + h / 2, 0).applyMatrix4(Q), [0x8f2a35, 0x24508a, 0x2f7a55, 0xc98a2c, 0x5a3a78][Math.floor(rng() * 5)]); y += h; } }
  }
  if (!chairs) return;
  const n = Math.max(1, Math.floor(length / 3.1));
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const x = -L + length * ((i + 0.5) / n), z = s * (W + 0.75 + (rng() < 0.25 ? 0.6 : 0)), Q = new THREE.Matrix4().makeRotationY((s > 0 ? Math.PI : 0) + (rng() - 0.5) * 0.24).setPosition(x, 0, z), c = (slot, geo, col) => put(slot, geo.applyMatrix4(Q), col);
    c('oak', chamferBox(1.44, 0.12, 1.36, 0.05).translate(0, 1.5, 0), OAK); c('leather', chamferBox(1.2, 0.13, 1.12, 0.06).translate(0, 1.6, 0.02), 0x8c2f36);
    for (const lx of [-0.6, 0.6]) { c('oak', chamferBox(0.14, 1.48, 0.14, 0.03).translate(lx, 0.74, 0.56), DARK); c('oak', outward(tube([[lx, 0, -0.6], [lx, 1.4, -0.56], [lx, 2.6, -0.68], [lx, 3.3, -0.84]], [0.075, 0.085, 0.08, 0.06], { sides: 7, steps: 6 })), DARK); }
    c('oak', chamferBox(1.34, 0.34, 0.1, 0.04).rotateX(-0.2).translate(0, 3.14, -0.8), OAK); c('oak', chamferBox(1.2, 0.16, 0.08, 0.03).translate(0, 2.0, -0.62), OAK);
    for (const lx of [-0.34, -0.12, 0.12, 0.34]) c('oak', chamferBox(0.1, 1.04, 0.05, 0.02).rotateX(-0.12).translate(lx, 2.54, -0.7), OAK);
  }
}

function tableMeshes(g, P, seed) {
  g.add(P.mesh('oak', oakSkin(seed)), P.mesh('brass', brassSkin), P.mesh('leather', { roughness: 0.6, emissive: 0x3a3028, emissiveIntensity: 0.35 }, { shadow: false }));
  g.add(P.mesh('shade', { roughness: 0.2, emissive: 0x18a066, emissiveIntensity: 0.75, side: THREE.DoubleSide }, { shadow: false }), P.mesh('glow', { emissive: 0xffe6b0, emissiveIntensity: 2.2 }, { shadow: false }));
  if (P.has('paper')) g.add(P.mesh('paper', { roughness: 0.85 }, { shadow: false }));
  return g;
}

export function readingTable({ length = 8, width = 3.6, chairs = true } = {}) {
  const P = new Parts();
  tableParts(P, null, new THREE.Matrix4(), { length, width, lamps: length > 6 ? 2 : 1, chairs, rng: seededRandom(Math.round(length * 10) + 5) });
  return tableMeshes(group(), P, 91);
}

// Every table in the reading room as one prop: `at` is a list of [x, z].
export function readingTables({ at = [[0, 0]], length = 14, width = 4.4 } = {}) {
  const P = new Parts(), rng = seededRandom(92);
  for (const [x, z] of at) tableParts(P, null, new THREE.Matrix4().makeTranslation(x, 0, z), { length, width, lamps: 3, chairs: true, rng });
  return tableMeshes(group(), P, 92);
}

// ---------------------------------------------------------------------------
// The welcome desk
// ---------------------------------------------------------------------------

export function circulationDesk({ radius = 7, height = 3.4 } = {}) {
  const g = group(), P = new Parts(), a0 = -Math.PI * 0.75, sweep = Math.PI * 1.5, n = 60;
  const ring = (r, y, prof, slot, c, inward = false) => P.add(slot, ribbon(ringSegs(0, 0, r, y, inward, n, a0, sweep), [0, 1, 0], prof), c);
  ring(radius, 0, [[0.12, 0], [0.12, 0.4], [0.04, 0.5], [0, 0.52], [0, height - 0.42], [0.06, height - 0.36], [0.22, height - 0.18]], 'oak', OAK);
  ring(radius, height, [[0.22, -0.18], [0.36, -0.14], [0.4, -0.05], [0.36, 0.02], [-1.02, 0.02], [-1.06, -0.06], [-1.0, -0.16]], 'stone', 0x3f6a5c);
  ring(radius - 0.9, 0, [[0, 0], [0, height - 0.16]], 'oak', DARK, true);
  for (const a of [a0, a0 + sweep]) P.add('oak', feetBox(0.14, height - 0.1, 1.06).translate(0, height / 2 - 0.05, radius - 0.45).rotateY(a), OAK);
  for (let i = 0; i < 15; i++) { const a = a0 + ((i + 0.5) / 15) * sweep; P.add('oak', chamferBox((radius * sweep) / 15 - 0.6, height - 1.5, 0.12, 0.05).translate(0, height / 2, radius + 0.0).rotateY(a), 0xc4834c); if (i) { const b = a0 + (i / 15) * sweep; P.add('oak', chamferBox(0.34, height - 0.92, 0.18, 0.05).translate(0, height / 2 + 0.04, radius + 0.03).rotateY(b), OAK); P.add('gold', new THREE.SphereGeometry(0.1, 10, 8).translate(0, height - 0.7, radius + 0.14).rotateY(b), GOLD); } }
  // On it: the terminal, a bell, a lamp, books waiting to go back, and a plant.
  const at = (a, r, geo, slot, c) => P.add(slot, geo.translate(0, height, r).rotateY(a), c);
  at(-0.55, radius - 0.5, chamferBox(0.9, 0.06, 0.5, 0.02).translate(0, 0.05, 0), 'dark', 0x23282c); at(-0.55, radius - 0.5, chamferBox(0.12, 0.6, 0.1, 0.03).translate(0, 0.32, 0.04), 'dark', 0x23282c); at(-0.55, radius - 0.5, chamferBox(1.7, 1.05, 0.1, 0.04).translate(0, 1.05, 0), 'dark', 0x23282c); at(-0.55, radius - 0.5, chamferBox(1.2, 0.05, 0.42, 0.02).translate(0, 0.05, -0.36), 'dark', 0xd8dcdc);
  at(0.1, radius - 0.3, lathe([[0, 0], [0.24, 0], [0.24, 0.06], [0.2, 0.08], [0.18, 0.16], [0.1, 0.24], [0.03, 0.26], [0.03, 0.32], [0, 0.33]], 20), 'gold', GOLD);
  const rng = seededRandom(5), cs = [0x8f2a35, 0x24508a, 0x2f7a55, 0xc98a2c, 0x5a3a78, 0xb85a2c];
  for (const [a, k] of [[0.62, 5], [0.76, 3]]) { let y = 0; for (let i = 0; i < k; i++) { const h = 0.14 + rng() * 0.1; at(a, radius - 0.5, chamferBox(0.95, h, 0.66, 0.02).rotateY((rng() - 0.5) * 0.5).translate(0, y + h / 2 + 0.02, 0), 'dark', cs[(i + k) % 6]); y += h; } }
  at(-1.25, radius - 0.5, lathe([[0, 0], [0.34, 0], [0.42, 0.5], [0.46, 0.54], [0, 0.5]], 20), 'dark', 0xd8794a); for (let i = 0; i < 14; i++) { const q = i * 2.4; at(-1.25, radius - 0.5, outward(tube([[0, 0.45, 0], [Math.sin(q) * 0.3, 1.1 + (i % 3) * 0.2, Math.cos(q) * 0.3], [Math.sin(q) * 0.72, 1.1 + (i % 4) * 0.16, Math.cos(q) * 0.72]], [0.03, 0.11, 0], { sides: 6, steps: 7, section: () => [1, 0.3] })), 'dark', [0x4f8f3a, 0x6aa84a][i % 2]); }
  const stone = marbleTexture(93, { feet: 4 });
  g.add(P.mesh('oak', oakSkin(94)), P.mesh('stone', { map: stone, roughness: 0.25, emissive: 0x24483c, emissiveIntensity: 0.3 }), P.mesh('gold', brassSkin), P.mesh('dark', { roughness: 0.55 }));
  const screen = canvasTexture(512, 300, (ctx, w, h) => { ctx.fillStyle = '#eaf3f6'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#2f6f7a'; ctx.fillRect(0, 0, w, 62); ctx.fillStyle = '#fff'; ctx.font = '700 34px Trebuchet MS, sans-serif'; ctx.fillText('Find a book', 22, 42); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2f6f7a'; ctx.lineWidth = 4; ctx.fillRect(24, 84, w - 48, 44); ctx.strokeRect(24, 84, w - 48, 44); ctx.fillStyle = '#555'; ctx.font = '26px Trebuchet MS, sans-serif'; ctx.fillText('owls', 40, 115); ['598.9  Owls of the World', '598.9  Night Hunters', '813  The Owl Who Read'].forEach((t, i) => { ctx.fillStyle = ['#3a86c4', '#3f9a5a', '#d9609a'][i]; ctx.fillRect(24, 148 + i * 48, 26, 34); ctx.fillStyle = '#333'; ctx.fillText(t, 64, 174 + i * 48); }); });
  const m = mesh(new THREE.PlaneGeometry(1.52, 0.89).rotateY(Math.PI).translate(0, height + 1.05, radius - 0.56).rotateY(-0.55), standard({ map: screen, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 0.7 })); m.castShadow = false; g.add(m);
  return g;
}

// ---------------------------------------------------------------------------
// Finding a book
// ---------------------------------------------------------------------------

export function cardCatalog({ columns = 8, rows = 6, height = 4.4 } = {}) {
  const g = group(), P = new Parts(), w = columns * 0.85, d = 1.8, H = height;
  P.add('oak', ribbon(rectSegs(-w / 2 - 0.12, w / 2 + 0.12, -d / 2, d / 2, 0), [0, 1, 0], [[0.12, 0], [0.12, 0.34], [0.03, 0.46], [0, 0.5], [0, H - 0.4], [0.05, H - 0.34], [0.14, H - 0.22], [0.2, H - 0.16], [0.2, H - 0.02], [0.14, H], [-0.4, H]]), OAK);
  P.box('oak', OAK, w, 0.04, d - 0.4, 0, H - 0.02, 0);
  const cards = canvasTexture(1024, 768, (ctx, W, h) => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; ctx.fillStyle = '#f4ead2'; ctx.fillRect(0, 0, W, h); ctx.fillStyle = '#3a2a1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 46px Georgia, serif'; for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) { const i = r * columns + c, a = L[Math.floor((i / (rows * columns)) * 26)]; ctx.fillText(`${a}${'aeiou'[i % 5]}`, ((c + 0.5) / columns) * W, ((r + 0.5) / rows) * h); } });
  const dh = (H - 1.1) / rows, plates = [];
  for (let c = 0; c < columns; c++) for (let r = 0; r < rows; r++) {
    const x = -w / 2 + 0.425 + c * 0.85, y = 0.6 + dh * (rows - 1 - r + 0.5), open = c === 5 && r === 2 ? 0.9 : 0;
    P.add('oak', chamferBox(0.77, dh - 0.07, 0.14, 0.035), 0xc4834c, { position: [x, y, d / 2 + 0.05 + open] });
    if (open) { for (const s of [-1, 1]) P.box('oak', OAK, 0.05, dh * 0.7, open, x + s * 0.34, y - 0.04, d / 2 + open / 2); P.box('oak', OAK, 0.7, 0.05, open, x, y - dh * 0.36, d / 2 + open / 2); for (let k = 0; k < 14; k++) P.box('paper', 0xf6eed8, 0.6, dh * 0.62, 0.02, x, y - 0.03, d / 2 + 0.06 + k * 0.055); }
    P.add('gold', new THREE.TorusGeometry(0.09, 0.026, 6, 14, Math.PI).rotateX(Math.PI), GOLD, { position: [x, y - dh * 0.14, d / 2 + 0.16 + open] });
    P.add('gold', ribbon([[-0.2, -0.085, 0.2, -0.085], [0.2, -0.085, 0.2, 0.085], [0.2, 0.085, -0.2, 0.085], [-0.2, 0.085, -0.2, -0.085]].map(([a, b, e, f]) => { const q = V(b === f ? 0 : Math.sign(a), b === f ? Math.sign(b) : 0, 0); return { a: V(a, b, 0), b: V(e, f, 0), ma: q, mb: q, na: q, nb: q }; }), [0, 0, 1], [[0.03, 0], [0.03, 0.03], [0, 0.03]]), GOLD, { position: [x, y + dh * 0.2, d / 2 + 0.12 + open] });
    const q = new THREE.PlaneGeometry(0.4, 0.17), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (c + 0.2 + uv.getX(i) * 0.6) / columns, 1 - (r + 1 - 0.14 - uv.getY(i) * 0.72) / rows);
    plates.push({ geometry: q, color: 0xffffff, position: [x, y + dh * 0.2, d / 2 + 0.127 + open] });
  }
  g.add(P.mesh('oak', oakSkin(95)), P.mesh('gold', brassSkin), P.mesh('paper', { roughness: 0.9 }));
  g.add(mesh(mergeParts(plates), standard({ vertexColors: true, map: cards, emissive: 0xffffff, emissiveMap: cards, emissiveIntensity: 0.2, roughness: 0.9 })));
  return g;
}

const signFace = (range, subject, color) => (ctx, w, h) => {
  ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); const q = ctx.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0.18)'); q.addColorStop(1, 'rgba(0,0,0,0.14)'); ctx.fillStyle = q; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#f3e3b8'; ctx.lineWidth = w * 0.01; ctx.strokeRect(w * 0.025, w * 0.025, w * 0.95, h - w * 0.05);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; let f = h * 0.4; do { ctx.font = `700 ${f}px Georgia, serif`; f *= 0.97; } while (ctx.measureText(range).width > w * 0.88); ctx.fillText(range, w / 2, h * 0.5);
  ctx.fillStyle = '#ffeab0'; f = h * 0.2; let lines; do { ctx.font = `700 ${f}px "Trebuchet MS", sans-serif`; lines = wrapLines(ctx, subject, w * 0.88); f *= 0.96; } while (lines.length > 2 || Math.max(...lines.map((l) => ctx.measureText(l).width)) > w * 0.88); lines.forEach((l, i) => ctx.fillText(l, w / 2, h * (lines.length > 1 ? 0.7 : 0.77) + i * f * 1.1));
};

export function deweySign({ range = '500–599', subject = 'SCIENCE', color = '#1f4f7a', height = 9 } = {}) {
  const g = group(), P = new Parts();
  P.add('gold', lathe([[0, 0], [0.62, 0], [0.64, 0.08], [0.56, 0.16], [0.2, 0.28], [0.12, 0.5], [0.09, 1], [0.09, height - 2.6], [0.14, height - 2.5], [0, height - 2.4]], 22), GOLD);
  P.add('gold', chamferBox(4.6, 2.36, 0.16, 0.05), 0x4a3222, { position: [0, height - 1.3, 0] });
  g.add(P.mesh('gold', brassSkin));
  const t = canvasTexture(1024, 512, signFace(range, subject, color));
  for (const s of [1, -1]) { const m = mesh(new THREE.PlaneGeometry(4.36, 2.12), standard({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3, roughness: 0.6 }), 0, height - 1.3, s * 0.085); if (s < 0) m.rotation.y = Math.PI; m.castShadow = false; g.add(m); }
  return g;
}

// Ten signs over ten bays. `ranges` is [[numbers, subject], ...]; the colours are the shelves' own.
export function deweyHeaders({ ranges = [], bay = 3.94, height = 2.2 } = {}) {
  const g = group(), n = ranges.length || 1, parts = [], frames = [];
  const t = canvasTexture(2048, 1024, (ctx, W, H) => ranges.forEach(([r, s], i) => { const w = W / 5, h = H / 2; ctx.save(); ctx.translate((i % 5) * w, Math.floor(i / 5) * h); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); signFace(r, s, `#${new THREE.Color(DEWEY_COLORS[i]).multiplyScalar(0.72).getHexString()}`)(ctx, w, h); ctx.restore(); }));
  ranges.forEach((_, i) => { const x = (i - (n - 1) / 2) * bay, q = new THREE.PlaneGeometry(bay - 0.42, height - 0.16), uv = q.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 5) + uv.getX(k)) / 5, (1 - Math.floor(i / 5) + uv.getY(k)) / 2); parts.push({ geometry: q, color: 0xffffff, position: [x, height / 2, 0.09] }); frames.push({ geometry: chamferBox(bay - 0.24, height, 0.16, 0.05), color: 0xc99a62, position: [x, height / 2, 0] }); });
  g.add(mesh(mergeParts(frames), standard({ vertexColors: true, roughness: 0.5 })), mesh(mergeParts(parts), standard({ vertexColors: true, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.3, roughness: 0.6 })));
  return still(g);
}

export function bookshelf({ height = 7, width = 6, depth = 1.2, shelves = 5, seed = 1, doubleSided = false } = {}) {
  const g = group(), P = new Parts(), B = new Library();
  const rowH = (height - 1.0) / shelves, d = doubleSided ? depth / 2 + 0.35 : depth;
  for (const s of doubleSided ? [0, 1] : [0]) {
    const M = new THREE.Matrix4().makeTranslation(-width / 2, 0, doubleSided ? 0 : -depth / 2);
    if (s) M.premultiply(new THREE.Matrix4().makeRotationY(Math.PI));
    bookcase(P, B, M, { w: width, rows: shelves, rowH, depth: d, bay: width > 5 ? width / 2 : width, seed: seed + s * 31, plinth: 0.38 });
  }
  g.add(P.mesh('oak', oakSkin(96)), B.mesh());
  return g;
}

// `along` turns it so that it rolls the long way, which is how a cart is pushed.
export function bookCart({ seed = 9, along = false } = {}) {
  const g = group(), P = new Parts(), B = new Library(), rng = seededRandom(seed * 7 + 1);
  for (const x of [-1.72, 1.72]) {
    P.add('paint', chamferBox(0.12, 2.9, 1.46, 0.04), 0x2f7f8a, { position: [x, 1.95, 0] });
    P.add('gold', outward(tube([[x, 3.36, -0.6], [x + Math.sign(x) * 0.26, 3.56, -0.5], [x + Math.sign(x) * 0.26, 3.56, 0.5], [x, 3.36, 0.6]], 0.05, { sides: 8, steps: 14 })), GOLD);
    for (const z of [-0.5, 0.5]) { P.add('dark', new THREE.TorusGeometry(0.2, 0.07, 8, 20).rotateY(0), 0x23282a, { position: [x * 0.86, 0.27, z] }); P.add('gold', new THREE.CylinderGeometry(0.12, 0.12, 0.1, 14).rotateX(Math.PI / 2), 0xc8ccd0, { position: [x * 0.86, 0.27, z] }); P.add('dark', chamferBox(0.18, 0.34, 0.24, 0.03), 0x4a5257, { position: [x * 0.86, 0.46, z] }); }
  }
  for (const y of [0.72, 1.86]) {
    P.add('paint', chamferBox(3.4, 0.1, 1.46, 0.03), 0x2f7f8a, { position: [0, y, 0] }); P.add('paint', chamferBox(3.4, 1.0, 0.07, 0.03), 0x276b75, { position: [0, y + 0.5, 0] });
    for (const s of [0, 1]) { const M = new THREE.Matrix4().makeTranslation(-1.62, 0, 0); if (s) M.premultiply(new THREE.Matrix4().makeRotationY(Math.PI)); B.row(M, 0, 3.24, y + 0.05, 0.72, rng, { room: 1.02, fill: 1 }); }
  }
  P.add('paint', chamferBox(3.4, 0.1, 1.46, 0.03), 0x2f7f8a, { position: [0, 3.02, 0] });
  B.row(new THREE.Matrix4().makeTranslation(-1.5, 0, 0), 0, 1.7, 3.07, 0.45, rng, { room: 1.2, fill: 1 });
  let y = 3.07; for (const [c, h] of [[0xc8404f, 0.2], [0xd9a83a, 0.16], [0x3a86c4, 0.22]]) { P.add('dark', chamferBox(1.0, h, 0.72, 0.02), c, { position: [1.0, y + h / 2, 0], rotation: [0, y, 0] }); y += h; }
  g.add(P.mesh('paint', { roughness: 0.4 }), P.mesh('gold', brassSkin), P.mesh('dark', { roughness: 0.6 }), B.mesh());
  if (along) g.children.forEach((m) => { m.rotation.y = Math.PI / 2; });
  return g;
}

export function bookDrop({ height = 4.2 } = {}) {
  const g = group(), P = new Parts(), H = height;
  P.add('paint', ribbon(rectSegs(-1.5, 1.5, -1, 1, 0), [0, 1, 0], [[0.08, 0], [0.08, 0.3], [0, 0.36], [0, H - 0.3], [0.1, H - 0.2], [0.12, H], [0, H + 0.24], [-0.6, H + 0.4]]), 0x2f7a5a);
  P.box('paint', 0x2f7a5a, 1.9, 0.04, 0.9, 0, H + 0.38, 0);
  P.box('dark', 0x141a18, 2.0, 0.5, 0.06, 0, H - 0.72, 1.0); P.add('gold', chamferBox(2.3, 0.13, 0.3, 0.04), GOLD, { position: [0, H - 0.42, 1.1], rotation: [0.4, 0, 0] }); P.add('gold', chamferBox(2.3, 0.1, 0.24, 0.03), GOLD, { position: [0, H - 1.02, 1.08] });
  P.add('dark', chamferBox(1.1, 0.7, 0.16, 0.03), 0xb8413a, { position: [0.1, H - 0.7, 1.1], rotation: [0.5, 0.05, 0.04] });
  const t = canvasTexture(512, 320, (ctx, w, h) => { ctx.fillStyle = '#f7efdc'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#2f7a5a'; ctx.lineWidth = 12; ctx.strokeRect(12, 12, w - 24, h - 24); ctx.fillStyle = '#1f5a42'; ctx.textAlign = 'center'; ctx.font = '700 84px Georgia, serif'; ctx.fillText('BOOK', w / 2, 126); ctx.fillText('RETURN', w / 2, 214); ctx.font = '700 30px Trebuchet MS, sans-serif'; ctx.fillStyle = '#b8413a'; ctx.fillText('open day and night', w / 2, 270); });
  g.add(P.mesh('paint', { roughness: 0.4 }), P.mesh('dark', { roughness: 0.7 }), P.mesh('gold', brassSkin), mesh(new THREE.PlaneGeometry(2.3, 1.44), standard({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.2 }), 0, H * 0.4, 1.012));
  return g;
}

// ---------------------------------------------------------------------------
// The map of the world, on a ball and on a wall. The coastlines are Natural Earth's, fetched when they are
// first wanted, so the shape of the page is painted at once and the land arrives on it.
// ---------------------------------------------------------------------------

function worldMap(w, h, { sea, land, edge, grid, before, after }) {
  const texture = canvasTexture(w, h, (ctx) => { sea(ctx); });
  const ctx = texture.image.getContext('2d');
  import('../../models/geo/landData.js').then(({ LAND_RINGS, LAKE_RINGS }) => {
    const X = (v) => ((v / 10 + 180) / 360) * w, Y = (v) => ((90 - v / 10) / 180) * h;
    const trace = (ring) => { ctx.beginPath(); for (let i = 0; i < ring.length; i += 2) { const x = X(ring[i]), y = Y(ring[i + 1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); };
    before?.(ctx, trace, LAND_RINGS);
    for (const r of LAND_RINGS) { trace(r); land(ctx, r); ctx.strokeStyle = edge; ctx.lineWidth = w / 1300; ctx.stroke(); }
    ctx.save(); ctx.beginPath(); for (const r of LAND_RINGS) { for (let i = 0; i < r.length; i += 2) { const x = X(r[i]), y = Y(r[i + 1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); } ctx.clip(); after?.(ctx, X, Y); ctx.restore();
    for (const r of LAKE_RINGS) { trace(r); ctx.fillStyle = grid.lake; ctx.fill(); }
    grid.draw(ctx, X, Y);
    texture.needsUpdate = true;
  });
  return texture;
}
const graticule = (w, h, style, step = 15) => (ctx, X, Y) => {
  ctx.lineWidth = w / 2600; ctx.strokeStyle = style; for (let a = -180; a <= 180; a += step) { ctx.beginPath(); ctx.moveTo(X(a * 10), 0); ctx.lineTo(X(a * 10), h); ctx.stroke(); } for (let a = -75; a <= 75; a += step) { ctx.beginPath(); ctx.moveTo(0, Y(a * 10)); ctx.lineTo(w, Y(a * 10)); ctx.stroke(); }
  ctx.lineWidth = w / 900; ctx.strokeStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(w, Y(0)); ctx.stroke(); ctx.setLineDash([w / 160, w / 200]); ctx.lineWidth = w / 1500; ctx.strokeStyle = '#b8792c'; for (const a of [234, -234, 665, -665]) { ctx.beginPath(); ctx.moveTo(0, Y(a)); ctx.lineTo(w, Y(a)); ctx.stroke(); } ctx.setLineDash([]);
};
// Deserts, forests, ice and high ground by rule of thumb: enough to be recognised from across a room.
const relief2 = (ctx, X, Y) => {
  const blob = (lon, lat, rx, ry, c, a) => { const x = X(lon * 10), y = Y(lat * 10), r = (rx / 360) * ctx.canvas.width; ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, c + a); g.addColorStop(0.6, c + a); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.restore(); };
  for (const [a, b, c, d] of [[5, 23, 26, 11], [28, 23, 14, 10], [46, 23, 14, 11], [62, 30, 12, 8], [88, 41, 18, 6], [104, 43, 12, 5], [134, -25, 17, 9], [22, -23, 8, 7], [-111, 34, 9, 8], [-69, -23, 5, 12]]) blob(a, b, c, d, '#e2bd74', 'ee');
  for (const [a, b, c, d] of [[-62, -5, 15, 11], [22, 1, 12, 7], [113, 1, 13, 6], [102, 17, 9, 8]]) blob(a, b, c, d, '#2f7a3f', 'cc');
  for (const [a, b, c, d] of [[-100, 57, 34, 7], [60, 61, 50, 7], [118, 62, 36, 8]]) blob(a, b, c, d, '#4f7f56', 'aa');
  for (const [a, b, c, d] of [[86, 33, 14, 5], [-71, -14, 4, 20], [-113, 46, 8, 13], [10, 46.5, 6, 2]]) blob(a, b, c, d, '#a98458', 'cc');
  ctx.fillStyle = '#f6f8f8'; ctx.fillRect(0, Y(-640), ctx.canvas.width, ctx.canvas.height); for (const [a, b, c, d] of [[-41, 74, 17, 12], [-90, 77, 28, 6], [60, 76, 24, 4], [100, 78, 20, 4]]) blob(a, b, c, d, '#f6f8f8', 'ff');
};

// `part`: 'stand' or 'ball' builds half of it, so a program can turn the ball and leave the stand alone.
export function libraryGlobe({ radius = 1.4, turn = 0.16, tilt: lean = 23.4, part = 'all' } = {}) {
  const g = group(), P = new Parts(), r = radius, cy = 2.25 + r, k = r / 1.4;
  // A turned stand: four legs under a horizon ring.
  const R = r + 0.42 * k;
  if (part !== 'ball') {
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i / 4) * TAU, x = Math.sin(a) * R * 0.94, z = Math.cos(a) * R * 0.94, h = cy - 0.08 * k; P.add('oak', lathe([[0, 0], [0.1, 0], [0.16, 0.12], [0.1, 0.24], [0.13, 0.5], [0.19, 1], [0.12, 1.24], [0.2, 1.36], [0.12, 1.5], [0.12, 2.2], [0, 2.2]].map(([a1, b]) => [a1 * k ** 0.5, (b / 2.2) * h]), 14), DARK, { position: [x, 0, z] }); }
  P.add('oak', ribbon(ringSegs(0, 0, R * 0.94, 0.62 * k ** 0.5, false, 48), [0, 1, 0], [[-0.08, -0.07], [0.08, -0.07], [0.08, 0.07], [-0.08, 0.07], [-0.08, -0.07]].map(([a, b]) => [a * k ** 0.5, b * k ** 0.5])), DARK);
  P.add('oak', ribbon(ringSegs(0, 0, R, cy, false, 64), [0, 1, 0], [[-0.24, -0.09], [0.18, -0.09], [0.22, 0], [0.18, 0.09], [-0.24, 0.09], [-0.24, -0.09]].map(([a, b]) => [a * k, b * k])), OAK);
  P.add('brass', ribbon(ringSegs(0, 0, R - 0.12 * k, cy + 0.092 * k, false, 64), [0, 1, 0], [[-0.05, 0], [0.05, 0], [0.05, 0.014], [-0.05, 0.014]].map(([a, b]) => [a * k, b * k])), GOLD);
  }
  const tilt = group(); tilt.rotation.z = THREE.MathUtils.degToRad(-lean); tilt.position.y = cy; g.add(tilt);
  if (part !== 'ball') tilt.add(mesh(mergeParts([{ geometry: new THREE.TorusGeometry(r + 0.13 * k, 0.05 * k, 8, 64), color: GOLD }, { geometry: new THREE.CylinderGeometry(0.04 * k, 0.04 * k, r * 2 + 0.5 * k, 10), color: GOLD }, { geometry: new THREE.SphereGeometry(0.09 * k, 12, 8), color: GOLD, position: [0, r + 0.25 * k, 0] }]), standard({ vertexColors: true, ...brassSkin })));
  if (part === 'stand') { g.add(P.mesh('oak', oakSkin(97)), P.mesh('brass', brassSkin)); return g; }
  const size = r > 2 ? 2048 : 1024, w = size, h = size / 2;
  const map = worldMap(w, h, { sea: (ctx) => { const q = ctx.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#a9d3e0'); q.addColorStop(0.5, '#3f8fb8'); q.addColorStop(1, '#a9d3e0'); ctx.fillStyle = q; ctx.fillRect(0, 0, w, h); }, land: (ctx) => { ctx.fillStyle = '#7fae5c'; ctx.fill(); }, edge: '#4f6a3a', after: relief2, grid: { lake: '#5aa3c4', draw: graticule(w, h, 'rgba(255,255,255,0.35)') } });
  const ball = mesh(new THREE.SphereGeometry(r, 56, 36), standard({ map, roughness: 0.4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.16 })); tilt.add(ball);
  if (part !== 'ball') g.add(P.mesh('oak', oakSkin(97)), P.mesh('brass', brassSkin));
  if (turn) { let a = 0; g.userData.tick = { update: (dt) => { if (reducedMotion()) return; a = (a + dt * turn) % TAU; ball.rotation.y = a; } }; }
  return g;
}

export function seaChart({ width = 26, height = 11.6 } = {}) {
  const g = group(), w = 3072, h = 1536;
  const map = worldMap(w, h, {
    sea: (ctx) => { ctx.fillStyle = '#ead9b0'; ctx.fillRect(0, 0, w, h); const rng = seededRandom(7); for (let i = 0; i < 160; i++) { const x = rng() * w, y = rng() * h, r = 40 + rng() * 190, q = ctx.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, `rgba(${rng() > 0.5 ? '255,244,214' : '176,132,74'},0.13)`); q.addColorStop(1, 'rgba(200,160,100,0)'); ctx.fillStyle = q; ctx.fillRect(x - r, y - r, r * 2, r * 2); } },
    before: (ctx, trace, rings) => { for (const [lw, c] of [[34, 'rgba(120,160,160,0.16)'], [22, 'rgba(110,150,155,0.2)'], [11, 'rgba(90,135,145,0.3)']]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineJoin = 'round'; for (const r of rings) { trace(r); ctx.stroke(); } } },
    land: (ctx, r) => { const c = ['#d8b06a', '#b9b56c', '#d99a6c', '#c7a6a0', '#a9b88a']; let sx = 0; for (let i = 0; i < r.length; i += 2) sx += r[i]; sx /= r.length / 2; ctx.fillStyle = sx < -300 ? c[2] : sx < 300 ? c[1] : sx < 1000 ? c[0] : c[4]; ctx.fill(); }, edge: '#5a3a1e',
    grid: { lake: '#cfd6bc', draw: (ctx, X, Y) => {
      graticule(w, h, 'rgba(90,58,30,0.28)', 30)(ctx, X, Y);
      ctx.fillStyle = '#4a2f1a'; ctx.textAlign = 'center'; for (const [t, lon, lat, s, a] of [['PACIFIC OCEAN', -140, 8, 54, 0], ['ATLANTIC OCEAN', -38, 22, 44, -0.5], ['INDIAN OCEAN', 78, -24, 44, 0], ['SOUTHERN OCEAN', 10, -59, 40, 0], ['ARCTIC OCEAN', 0, 84, 34, 0], ['NORTH AMERICA', -103, 48, 38, 0], ['SOUTH AMERICA', -59, -11, 32, 0], ['AFRICA', 18, 12, 44, 0], ['EUROPE', 22, 52, 32, 0], ['ASIA', 92, 50, 52, 0], ['AUSTRALIA', 134, -26, 34, 0], ['ANTARCTICA', 40, -78, 40, 0]]) { ctx.save(); ctx.translate(X(lon * 10), Y(lat * 10)); ctx.rotate(a); ctx.font = `italic 700 ${s}px Georgia, serif`; ctx.strokeStyle = 'rgba(240,226,190,0.75)'; ctx.lineWidth = 8; ctx.strokeText(t, 0, 0); ctx.fillText(t, 0, 0); ctx.restore(); }
      ctx.save(); ctx.translate(X(-1510), Y(-430)); for (const [n, r, f] of [[16, 96, '#b98a3a'], [8, 138, '#5a3a1e'], [4, 178, '#b0372c']]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(Math.sin(a) * r, -Math.cos(a) * r); ctx.lineTo(Math.sin(a + 0.3) * r * 0.24, -Math.cos(a + 0.3) * r * 0.24); ctx.lineTo(0, 0); ctx.lineTo(Math.sin(a - 0.3) * r * 0.24, -Math.cos(a - 0.3) * r * 0.24); ctx.fill(); } ctx.fillStyle = '#4a2f1a'; ctx.font = '700 58px Georgia, serif'; for (const [t, x, y] of [['N', 0, -196], ['S', 0, 238], ['E', 212, 20], ['W', -212, 20]]) ctx.fillText(t, x, y); ctx.restore();
      ctx.save(); ctx.translate(X(-1150), Y(-280)); ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 5; ctx.fillStyle = '#8a5a30'; ctx.beginPath(); ctx.moveTo(-60, 0); ctx.quadraticCurveTo(0, 42, 66, -8); ctx.lineTo(56, 26); ctx.quadraticCurveTo(0, 54, -48, 28); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fbf1d8'; for (const x of [-24, 22]) { ctx.beginPath(); ctx.moveTo(x - 22, -78); ctx.lineTo(x + 20, -78); ctx.quadraticCurveTo(x + 34, -46, x + 20, -14); ctx.lineTo(x - 22, -14); ctx.quadraticCurveTo(x - 8, -46, x - 22, -78); ctx.fill(); ctx.stroke(); } ctx.restore();
      ctx.save(); ctx.translate(X(850), Y(-450)); ctx.strokeStyle = '#3f6a6a'; ctx.lineWidth = 16; ctx.lineCap = 'round'; for (const x of [-90, 0, 90]) { ctx.beginPath(); ctx.arc(x, 20, 34, Math.PI, 0); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-124, 20); ctx.quadraticCurveTo(-150, -50, -186, -34); ctx.stroke(); ctx.fillStyle = '#3f6a6a'; ctx.beginPath(); ctx.ellipse(-198, -34, 28, 17, -0.2, 0, 7); ctx.fill(); ctx.restore();
    } },
  });
  const h2 = width / 2, H2 = height / 2, face = mesh(new THREE.PlaneGeometry(width, height), standard({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3, roughness: 0.9 }), 0, H2, 0.1);
  const c = [[-h2, 0], [h2, 0], [h2, height], [-h2, height]], n = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const segs = c.map((p, i) => { const q = c[(i + 1) % 4], nn = V(n[i][0], n[i][1], 0); return { a: V(p[0], p[1], 0), b: V(q[0], q[1], 0), ma: V(Math.sign(p[0]), p[1] ? 1 : -1, 0), mb: V(Math.sign(q[0]), q[1] ? 1 : -1, 0), na: nn, nb: nn }; });
  g.add(face, mesh(mergeParts([{ geometry: ribbon(segs, [0, 0, 1], [[0.5, 0], [0.5, 0.2], [0.36, 0.34], [0.14, 0.26], [0, 0.16], [-0.06, 0.1]]), color: DARK }, { geometry: ribbon(segs, [0, 0, 1], [[0.06, 0.2], [0.06, 0.24], [-0.04, 0.2], [-0.04, 0.12]]), color: GOLD }]), standard({ vertexColors: true, roughness: 0.4 })));
  return still(g);
}

// How writing changed, as a line along a wall: [[date, what], ...].
export function writingTimeline({ steps = [], width = 48, height = 2.6 } = {}) {
  const g = group(), W = 3072, H = Math.round((W * height) / width);
  const t = canvasTexture(W, H, (ctx) => {
    ctx.fillStyle = '#23465e'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#d2a243'; ctx.fillRect(0, 0, W, 6); ctx.fillRect(0, H - 6, W, 6);
    const n = steps.length, pad = W / n / 2; ctx.fillRect(pad, H * 0.8 - 3, W - pad * 2, 6); ctx.textAlign = 'center';
    steps.forEach(([date, what], i) => { const x = pad + (i * (W - pad * 2)) / (n - 1), w = W / n - 30; ctx.fillStyle = '#d2a243'; ctx.beginPath(); ctx.arc(x, H * 0.8, 15, 0, 7); ctx.fill(); ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(x, H * 0.8, 8, 0, 7); ctx.fill(); let f = 50; do { ctx.font = `700 ${f}px Georgia, serif`; f--; } while (ctx.measureText(date).width > w); ctx.fillText(date, x, H * 0.36); f = 34; do { ctx.font = `700 ${f}px "Trebuchet MS", sans-serif`; f--; } while (ctx.measureText(what).width > w); ctx.fillStyle = '#ffd98a'; ctx.fillText(what, x, H * 0.62); });
    for (let i = 0; i < n - 1; i++) { const x = pad + ((i + 0.5) * (W - pad * 2)) / (n - 1); ctx.fillStyle = '#d2a243'; ctx.beginPath(); ctx.moveTo(x - 12, H * 0.8 - 14); ctx.lineTo(x + 14, H * 0.8); ctx.lineTo(x - 12, H * 0.8 + 14); ctx.fill(); }
  });
  g.add(mesh(new THREE.PlaneGeometry(width, height), standard({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.4, roughness: 0.8 }), 0, height / 2, 0.1), mesh(chamferBox(width + 0.4, height + 0.4, 0.14, 0.05), standard({ color: DARK, roughness: 0.5 }), 0, height / 2, 0));
  return still(g);
}

// ---------------------------------------------------------------------------
// The children's corner
// ---------------------------------------------------------------------------

export function storyRug({ radius = 6 } = {}) {
  const g = group();
  const t = canvasTexture(1024, 1024, (ctx, w) => {
    const c = w / 2, disc = (r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(c, c, r * c, 0, 7); ctx.fill(); };
    disc(0.985, '#2f6f9a'); disc(0.93, '#f7efdc'); disc(0.915, '#e8574a'); disc(0.69, '#f7efdc'); disc(0.675, '#f4b93e'); disc(0.4, '#f7efdc'); disc(0.385, '#2f9a8a');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff8e6'; ctx.font = '700 92px "Trebuchet MS", sans-serif'; 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((l, i) => { ctx.save(); ctx.translate(c, c); ctx.rotate((i / 26) * TAU); ctx.fillText(l, 0, -0.8 * c); ctx.restore(); });
    const pics = [(x) => { x.fillStyle = '#2f6f9a'; x.beginPath(); x.ellipse(0, 0, 44, 24, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-36, 0); x.lineTo(-70, -24); x.lineTo(-70, 24); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(22, -6, 6, 0, 7); x.fill(); }, (x) => { x.fillStyle = '#c8303a'; x.beginPath(); x.moveTo(-40, 26); x.lineTo(40, 26); x.lineTo(30, 44); x.lineTo(-30, 44); x.fill(); x.fillStyle = '#fff8e6'; x.beginPath(); x.moveTo(0, -48); x.lineTo(0, 20); x.lineTo(-38, 20); x.fill(); x.beginPath(); x.moveTo(6, -34); x.lineTo(34, 20); x.lineTo(6, 20); x.fill(); }, (x) => { x.fillStyle = '#7a4bb0'; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k / 10) * TAU, r = k % 2 ? 20 : 48; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }, (x) => { x.fillStyle = '#3f9a5a'; x.beginPath(); x.moveTo(0, -50); x.lineTo(38, 20); x.lineTo(-38, 20); x.fill(); x.fillStyle = '#7a4a2a'; x.fillRect(-7, 20, 14, 26); }];
    for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(c, c); ctx.rotate((i / 8) * TAU); ctx.translate(0, -0.54 * c); pics[i % 4](ctx); ctx.restore(); }
    ctx.save(); ctx.translate(c, c); ctx.fillStyle = '#fff8e6'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -46); ctx.bezierCurveTo(s * 40, -84, s * 90, -78, s * 132, -60); ctx.lineTo(s * 132, 56); ctx.bezierCurveTo(s * 90, 38, s * 40, 34, 0, 70); ctx.fill(); } ctx.strokeStyle = '#2f9a8a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(0, 70); ctx.stroke(); ctx.restore();
    const rng = seededRandom(2); for (let i = 0; i < 9000; i++) { ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)'; ctx.fillRect(rng() * w, rng() * w, 2 + rng() * 5, 2); }
  });
  const top = mesh(new THREE.CircleGeometry(radius, 72).rotateX(-Math.PI / 2), standard({ map: t, roughness: 0.98, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.14 }), 0, 0.11, 0), edge = mesh(new THREE.TorusGeometry(radius, 0.08, 6, 72).rotateX(Math.PI / 2).scale(1, 0.9, 1), standard({ color: 0x24587c, roughness: 1 }), 0, 0.05, 0);
  top.castShadow = edge.castShadow = false; g.add(top, edge);
  return g;
}

// A tree to read under: a hollow with a seat in it, lanterns on the boughs, cushions round the roots.
export function readingTree({ height = 14.6 } = {}) {
  const g = group(), P = new Parts(), rng = seededRandom(33), k = height / 14.6;
  const s = new Sculpt(0.17), bark = 0xffffff;
  s.add(curveP([[0, 0.2, 0], [0.1, 3, 0], [-0.1, 6.4, 0.1], [0.2, 9.6, 0]], [2.3, 1.75, 1.35, 0.95]), bark);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; if (Math.abs(Math.sin(a / 2 - Math.PI / 4)) < 0.24) continue; s.add(curveP([[Math.sin(a) * 1.2, 2.3, Math.cos(a) * 1.2], [Math.sin(a) * 2.4, 0.8, Math.cos(a) * 2.4], [Math.sin(a + 0.2) * 3.9, 0.12, Math.cos(a + 0.2) * 3.9]], [0.6, 0.5, 0.2]), bark, { k: 0.5 }); }
  const boughs = [[0.6, 8.2, 4.6, 11.2], [1.9, 7.6, 4.9, 10.4], [3.1, 8.6, 4.3, 11.6], [4.3, 7.9, 5, 10.8], [5.4, 8.8, 4.2, 12]];
  for (const [a, y, r, h] of boughs) s.add(curveP([[0, y, 0], [Math.sin(a) * r * 0.45, y + 1.3, Math.cos(a) * r * 0.45], [Math.sin(a) * r, h, Math.cos(a) * r]], [0.8, 0.5, 0.26]), bark, { k: 0.5 });
  s.sub(ellipsoidP([0, 2.7, 2.0], [1.22, 1.95, 1.5]), { k: 0.18 }); // the hollow faces +Z
  s.map((d, x, y, z) => d + 0.05 * Math.sin(Math.atan2(x, z) * 17 + Math.sin(y * 0.9) * 2.2) * (y < 11 ? 1 : 0.3));
  const trunk = polygonize(s, { uvScale: 0.4 });
  tintVertices(trunk, (x, y, z, out, i) => { const n = trunk.attributes.normal, deep = Math.hypot(x, z) < 1.25 && y < 5 && z > -0.6 ? 0.72 : 1, q = (0.78 + 0.2 * n.getY(i) + 0.1 * Math.sin(Math.atan2(x, z) * 17 + y)) * deep; out[0] = 0.5 * q; out[1] = 0.31 * q; out[2] = 0.18 * q; });
  P.add('bark', trunk, 0xffffff, { keepColor: true });
  const greens = [0x6fb04e, 0x5a9d45, 0x86c25a, 0x4f9150];
  for (const [a, , r, h] of boughs) for (let i = 0; i < 4; i++) { const q = a + (rng() - 0.5) * 1.0, d = r * (0.72 + rng() * 0.5), R2 = 1.7 + rng() * 0.8; P.add('leaf', foliage(R2, 5, i + a, 0.78), greens[Math.floor(rng() * 4)], { position: [Math.sin(q) * d, Math.min(h + 0.6 + rng() * 1.2, 12.9), Math.cos(q) * d] }); }
  P.add('leaf', foliage(3, 6, 4, 0.62), greens[1], { position: [0, 12.7, 0] });
  P.add('cloth', new THREE.SphereGeometry(1.12, 20, 12).scale(1, 0.42, 0.8), 0xe8574a, { position: [0, 1.1, 1.25] }); // the seat in the hollow
  // Lanterns and paper stars on threads.
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.3, r = 3.6 + (i % 3) * 0.8, y = 7.6 + (i % 4) * 0.55, x = Math.sin(a) * r, z = Math.cos(a) * r; P.add('thread', new THREE.CylinderGeometry(0.014, 0.014, 11 - y, 4), 0xd8c9a4, { position: [x, y + (11 - y) / 2, z] }); if (i % 2) { const q = new THREE.Shape(); for (let k2 = 0; k2 < 10; k2++) { const t = Math.PI / 2 + (k2 / 10) * TAU, w = k2 % 2 ? 0.19 : 0.46; if (k2) q.lineTo(Math.cos(t) * w, Math.sin(t) * w); else q.moveTo(Math.cos(t) * w, Math.sin(t) * w); } P.add('glow', new THREE.ExtrudeGeometry(q, { depth: 0.06, bevelEnabled: false }), 0xffe08a, { position: [x, y - 0.2, z], rotation: [0, a, 0] }); } else { P.add('glow', new THREE.SphereGeometry(0.34, 14, 10).scale(1, 1.2, 1), [0xffc870, 0xff9f7a, 0xa8e0c0][(i / 2) % 3], { position: [x, y - 0.2, z] }); P.add('thread', new THREE.CylinderGeometry(0.16, 0.2, 0.1, 10), 0x6e4428, { position: [x, y + 0.22, z] }); } }
  g.add(P.mesh('bark', { roughness: 0.95, emissive: 0x4a2f1c, emissiveIntensity: 0.3, ...relief('bark', { seed: 34, repeat: 2, strength: 1 }) }), ...leafMeshes({ has: (n) => n === 'leaf', mesh: (n, a, b) => P.mesh(n, { ...a, emissive: 0x3f6a2c, emissiveIntensity: 0.3 }, b) }, 35), P.mesh('cloth', { roughness: 0.9 }), P.mesh('thread', { roughness: 0.8 }, { shadow: false }), P.mesh('glow', { emissive: 0xffd9a0, emissiveIntensity: 0.9 }, { shadow: false }));
  g.children.forEach((c) => { c.scale.setScalar(k); });
  return g;
}

// Beanbags, a toadstool or two, and a scatter of open books. `count` bags on an arc of `radius`.
export function beanbags({ count = 5, radius = 6.4, from = -1.1, to = 1.1 } = {}) {
  const g = group(), parts = [], C = [0xe8574a, 0x3f9ac0, 0xf4b93e, 0x7a4bb0, 0x4fae6a, 0xee7fae], cell = 0.13;
  const s = new Sculpt(cell); s.add(ellipsoidP([0, 0.72, 0], [1.42, 0.8, 1.36]), 0xffffff); s.add(ellipsoidP([0, 1.6, -0.62], [1.0, 0.9, 0.66]), 0xffffff, { k: 0.5 }); s.sub(ellipsoidP([0, 1.86, 0.62], [0.86, 0.62, 0.86]), { k: 0.5 }); s.map((d, x, y, z) => Math.max(d, -y) + 0.022 * Math.sin(Math.atan2(x, z) * 12) * sstep(y, 0.2, 1.2));
  const bag = polygonize(s, { uvScale: 1 });
  for (let i = 0; i < count; i++) { const a = from + (count === 1 ? 0.5 : i / (count - 1)) * (to - from); parts.push({ geometry: tintVertices(bag.clone(), (x, y, z, out, j) => { const c = new THREE.Color(C[i % 6]), q = 0.8 + 0.25 * bag.attributes.normal.getY(j); out[0] = c.r * q; out[1] = c.g * q; out[2] = c.b * q; }), keepColor: true, position: [Math.sin(a) * radius, 0, Math.cos(a) * radius], rotation: [0, a + Math.PI, 0] }); }
  g.add(mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.9, ...relief('weave', { seed: 36, repeat: 3, strength: 0.5 }) })));
  return g;
}

// A picture book six feet tall whose pages turn by themselves: three leaves, over and back again.
const STORY = [
  ['The Owl Who Read at Night', 'Otis the owl lived in the roof of a library.'], ['Every night, when the last lamp went out, he flew down to the shelves.', ''],
  ['He read about whales.', 'He read about the Moon.'], ['He read until the sky turned pink.', ''], ['One night he heard a small sniff.', 'A mouse was looking at the very top shelf.'], ['“I can’t reach the book about cheese,” she said.', ''],
  ['So Otis flew up, and brought it down, and they read it together.', ''], ['And the next night there were five.', 'The end.'],
];
export function bigBook({ width = 8 } = {}) {
  const g = group(), w = width / 2, h = width * 0.62, W = 2048, H = 2 * Math.round((W / 4) * (h / w));
  const art = canvasTexture(W, H, (ctx) => {
    const pw = W / 4, ph = H / 2, rng = seededRandom(9);
    const c = (x, y, r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
    const owl = (x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(0, 10, 62, 78, 0, 0, 7); ctx.fill(); for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(q * 22, -58); ctx.lineTo(q * 58, -92); ctx.lineTo(q * 60, -34); ctx.fill(); ctx.fillStyle = '#6e4428'; ctx.beginPath(); ctx.ellipse(q * 56, 22, 18, 50, q * -0.24, 0, 7); ctx.fill(); ctx.fillStyle = '#8a5a34'; } ctx.fillStyle = '#f0d9ac'; ctx.beginPath(); ctx.ellipse(0, 34, 38, 46, 0, 0, 7); ctx.fill(); for (const q of [-1, 1]) { c(q * 25, -26, 25, '#fff6dc'); c(q * 23, -24, 13, '#22201c'); c(q * 20, -29, 4, '#fff'); } ctx.fillStyle = '#f0a52c'; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(9, -12); ctx.lineTo(0, 8); ctx.fill(); ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 3; for (let j = 0; j < 3; j++) for (let i = -2; i < 3; i++) { ctx.beginPath(); ctx.arc(i * 13, 22 + j * 15, 6, 0, Math.PI); ctx.stroke(); } ctx.restore(); };
    const mouse = (x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); c(0, 0, 30, '#a9a3a8'); c(-20, -32, 17, '#a9a3a8'); c(20, -32, 17, '#a9a3a8'); c(-20, -32, 10, '#f0b8c4'); c(20, -32, 10, '#f0b8c4'); c(-10, -6, 4, '#222'); c(10, -6, 4, '#222'); c(0, 6, 5, '#e0708a'); ctx.fillStyle = '#e8574a'; ctx.beginPath(); ctx.moveTo(-22, 24); ctx.lineTo(22, 24); ctx.lineTo(30, 62); ctx.lineTo(-30, 62); ctx.fill(); ctx.restore(); };
    const shelves = (x0, y0, wd, hg) => { ctx.fillStyle = '#7a4a2c'; ctx.fillRect(x0, y0, wd, hg); for (let y = y0 + 8; y < y0 + hg - 20; y += 58) { let x = x0 + 8; while (x < x0 + wd - 22) { const b = 9 + rng() * 14, q = 36 + rng() * 14; ctx.fillStyle = ['#c8404f', '#3a86c4', '#f4b93e', '#3f9a5a', '#8a5fb0', '#e8894a'][Math.floor(rng() * 6)]; ctx.fillRect(x, y + 50 - q, b, q); x += b + 2; } ctx.fillStyle = '#5a3420'; ctx.fillRect(x0, y + 50, wd, 7); } };
    const skies = ['#2a4a8c', '#22386e', '#3a7fae', '#e88a7a', '#2c3f78', '#2c3f78', '#f0b45a', '#f7cf7a'];
    STORY.forEach(([a, b], i) => {
      ctx.save(); ctx.translate((i % 4) * pw, Math.floor(i / 4) * ph); ctx.beginPath(); ctx.rect(0, 0, pw, ph); ctx.clip(); ctx.fillStyle = '#fffaee'; ctx.fillRect(0, 0, pw, ph);
      const m = 20, ih = ph * 0.62; ctx.save(); ctx.beginPath(); ctx.rect(m, m, pw - m * 2, ih); ctx.clip(); ctx.fillStyle = skies[i]; ctx.fillRect(m, m, pw, ih);
      if (i < 2 || i > 3) shelves(i % 2 ? pw * 0.54 : m, m + 20, pw * 0.42, ih);
      if (i === 0) { c(pw * 0.8, 90, 40, '#fff0b0'); owl(pw * 0.62, ih * 0.62, 1.3); } if (i === 1) { owl(pw * 0.34, ih * 0.5, 1.15); for (let k = 0; k < 14; k++) c(m + rng() * pw * 0.5, m + rng() * ih, 3, '#fff0b0'); }
      if (i === 2) { ctx.fillStyle = '#1f5a86'; ctx.beginPath(); ctx.ellipse(pw * 0.5, ih * 0.62, 150, 66, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(pw * 0.76, ih * 0.6); ctx.lineTo(pw * 0.94, ih * 0.38); ctx.lineTo(pw * 0.94, ih * 0.76); ctx.fill(); c(pw * 0.32, ih * 0.58, 8, '#fff'); c(pw * 0.78, 74, 36, '#fff0b0'); owl(pw * 0.46, ih * 0.34, 0.62); }
      if (i === 3) { c(pw * 0.5, ih * 1.0, 130, '#ffd77a'); owl(pw * 0.5, ih * 0.6, 1.2); } if (i === 4) { mouse(pw * 0.72, ih * 0.78, 1.0); } if (i === 5) { mouse(pw * 0.28, ih * 0.72, 1.5); }
      if (i === 6) { owl(pw * 0.36 + 60, ih * 0.6, 1.15); mouse(pw * 0.84, ih * 0.76, 1.05); } if (i === 7) { owl(pw * 0.3, ih * 0.62, 0.95); mouse(pw * 0.5, ih * 0.8, 0.8); c(pw * 0.68, ih * 0.7, 30, '#e8894a'); for (const q of [-1, 1]) { ctx.fillStyle = '#e8894a'; ctx.beginPath(); ctx.moveTo(pw * 0.68 + q * 26, ih * 0.68); ctx.lineTo(pw * 0.68 + q * 30, ih * 0.52); ctx.lineTo(pw * 0.68 + q * 6, ih * 0.6); ctx.fill(); c(pw * 0.68 + q * 10, ih * 0.69, 4, '#222'); } c(pw * 0.86, ih * 0.82, 24, '#6aa84a'); c(pw * 0.83, ih * 0.75, 7, '#fff'); c(pw * 0.89, ih * 0.75, 7, '#fff'); }
      ctx.restore(); ctx.fillStyle = '#2c2420'; ctx.textAlign = 'center'; const text = b ? `${a}|${b}` : a; let f = 40, lines; do { ctx.font = `700 ${f}px "Trebuchet MS", sans-serif`; lines = text.split('|').flatMap((t) => wrapLines(ctx, t, pw - 60)); f -= 1; } while (lines.length * f * 1.18 > ph - ih - 54 && f > 14); lines.forEach((l, k) => ctx.fillText(l, pw / 2, ih + 30 + f * 1.1 + k * f * 1.18));
      ctx.restore();
    });
  });
  const tilt = group(); tilt.rotation.x = -0.42; tilt.position.set(0, 1.5, 0); g.add(tilt); // lying back on its stand
  const P = new Parts(); for (const s of [-1, 1]) { P.add('cover', chamferBox(w + 0.12, h + 0.24, 0.12, 0.04), 0xb8413a, { position: [s * (w / 2 + 0.04), h / 2, -0.27], rotation: [0, 0, 0] }); for (let i = 0; i < 3; i++) P.add('page', chamferBox(w - i * 0.05, h - 0.02, 0.07, 0.02), i % 2 ? 0xeee2c8 : 0xfbf4e2, { position: [s * (w / 2), h / 2, -0.18 + i * 0.05], rotation: [0, 0, 0] }); } P.add('cover', new THREE.CylinderGeometry(0.16, 0.16, h + 0.24, 14), 0x9c3430, { position: [0, h / 2, -0.24] });
  tilt.add(P.mesh('cover', { roughness: 0.6 }), P.mesh('page', { roughness: 0.9 }, { shadow: false }));
  const E = new Parts(); for (const s of [-1, 1]) { E.add('oak', chamferBox(0.34, 3.4, 0.3, 0.06), OAK, { position: [s * w * 0.62, 1.5, -1.5], rotation: [0.3, 0, 0] }); E.add('oak', chamferBox(0.34, 1.7, 0.3, 0.06), OAK, { position: [s * w * 0.62, 0.8, 0.12] }); E.add('oak', chamferBox(0.3, 0.26, 2.6, 0.06), DARK, { position: [s * w * 0.62, 0.4, -0.9] }); } E.add('oak', chamferBox(width * 0.94, 0.3, 0.8, 0.08), OAK, { position: [0, 1.36, 0.2], rotation: [-0.42, 0, 0] }); g.add(E.mesh('oak', oakSkin(98)));
  const skin = standard({ map: art, emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.22, roughness: 0.85 });
  const N = 12, uvOf = (page, u, v) => [((page % 4) + u) / 4, (1 - Math.floor(page / 4) + v) / 2];
  const leaf = (front, back) => { // a sheet hinged on x = 0; front faces +Z when it lies on the right
    const q = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 4 * 3), nor = new Float32Array(pos.length), uv = [], idx = [];
    for (const [f, page] of [[0, front], [1, back]]) for (let i = 0; i <= N; i++) for (const v of [0, 1]) { const u = i / N; uv.push(...uvOf(page, f ? 1 - u : u, v)); }
    for (const f of [0, 1]) for (let i = 0; i < N; i++) { const a = f * (N + 1) * 2 + i * 2; if (f) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    q.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), width);
    const m = mesh(q, skin); m.castShadow = false; m.frustumCulled = false; tilt.add(m); return m;
  };
  const lay = (m, t, rest) => { // t: 0 on the right, 1 on the left; the sheet bows as it goes over
    const P2 = m.geometry.attributes.position, N2 = m.geometry.attributes.normal, th = t * Math.PI, bow = Math.sin(th) * 0.9; let x = 0, z = rest;
    for (let i = 0; i <= N; i++) { const a = th + bow * (0.5 - i / N) * (t < 0.5 ? 1 : 1), c = Math.cos(a), s = Math.sin(a); if (i) { x += c * ((w - 0.12) / N); z += s * ((w - 0.12) / N); } for (const v of [0, 1]) { const y = 0.05 + v * (h - 0.1); P2.setXYZ(i * 2 + v, x - s * 0.004, y, z + c * 0.004); N2.setXYZ(i * 2 + v, -s, 0, c); const k = (N + 1) * 2 + i * 2 + v; P2.setXYZ(k, x + s * 0.004, y, z - c * 0.004); N2.setXYZ(k, s, 0, -c); } }
    P2.needsUpdate = N2.needsUpdate = true;
  };
  // Left page 0 is always there, right page 7 always there; the leaves are 1|2, 3|4, 5|6.
  const left = leaf(7, 0), right = leaf(7, 0); lay(left, 1, 0.0); lay(right, 0, 0.0);
  const leaves = [leaf(1, 2), leaf(3, 4), leaf(5, 6)], rest = (i, over) => 0.012 + (over ? i : 2 - i) * 0.012;
  const TURN = 1.5, HOLD = 4.6, STEP = TURN + HOLD, order = [0, 1, 2, 2, 1, 0]; let t = 0;
  const pose = () => { const n = Math.floor(t / STEP), u = Math.min(1, Math.max(0, (t - n * STEP - HOLD) / TURN)), e = u * u * (3 - 2 * u); leaves.forEach((m, i) => { const over = n < 3 ? i < n : i < 6 - n; let q = over ? 1 : 0; if (order[n] === i) q = n < 3 ? e : 1 - e; if (m.userData.at !== q) { m.userData.at = q; lay(m, q, rest(i, q > 0.5) + Math.sin(q * Math.PI) * 0.03); } }); };
  pose();
  g.userData.tick = { update: (dt) => { if (reducedMotion()) return; t = (t + dt) % (STEP * 6); pose(); } };
  return g;
}

// A wing chair with the library's cat asleep in it.
export function catChair({ color = 0x2f6f7a, fur = 0xe08a3c } = {}) {
  const g = group(), s = new Sculpt(0.11), c = 0xffffff;
  s.add(boxP([0, 1.1, 0.05], [1.35, 0.42, 1.2], null, 0.16), c); s.add(boxP([0, 2.7, -1.12], [1.22, 1.6, 0.24], [-0.14, 0, 0], 0.2), c, { k: 0.16 });
  for (const q of [-1, 1]) { s.add(boxP([q * 1.42, 1.5, 0.08], [0.2, 0.72, 1.16], null, 0.16), c, { k: 0.12 }); s.add(curveP([[q * 1.45, 2.28, -0.9], [q * 1.47, 2.32, 0.4], [q * 1.45, 2.22, 1.22]], [0.27, 0.28, 0.25]), c, { k: 0.12 }); s.add(boxP([q * 1.3, 3.1, -0.76], [0.14, 0.94, 0.42], [0, q * 0.3, 0], 0.14), c, { k: 0.2 }); }
  s.map((d, x, y, z) => { const on = z < -0.4 && Math.abs(x) < 1.05 && y > 1.8 ? 1 : 0; return d + on * 0.045 * Math.max(0, Math.cos(x * 6.2) * Math.cos(y * 5.4)); });
  const seat = polygonize(s, { uvScale: 1 }), P = new Parts(); P.add('cloth', seat, color);
  P.add('cushion', new THREE.SphereGeometry(1, 28, 16).scale(1.16, 0.26, 1.02), 0xf4d9a0, { position: [0, 1.78, 0.16] });
  for (const x of [-1.2, 1.2]) for (const z of [-1, 1]) P.add('oak', lathe([[0, 0], [0.1, 0], [0.18, 0.3], [0.12, 0.42], [0.2, 0.56], [0, 0.56]], 12), DARK, { position: [x, 0, z] });
  g.add(P.mesh('cloth', { roughness: 0.92, emissive: color, emissiveIntensity: 0.12, ...relief('weave', { seed: 41, repeat: 4, strength: 0.5 }) }), P.mesh('cushion', { roughness: 0.95 }), P.mesh('oak', { roughness: 0.5 }));
  // The cat: curled, nose under tail.
  const k = new Sculpt(0.048), F = 0xffffff, pts = []; for (let i = 0; i <= 8; i++) { const a = -0.5 + (i / 8) * 4.3; pts.push([Math.cos(a) * 0.46, 0.3 + 0.05 * Math.sin(i), Math.sin(a) * 0.4]); }
  k.add(curveP(pts, [0.24, 0.29, 0.33, 0.35, 0.36, 0.37, 0.36, 0.33, 0.28]), F); k.add(ellipsoidP([0, 0.24, 0.02], [0.5, 0.24, 0.44]), F, { k: 0.12 });
  const hd = [0.5, 0.32, 0.36]; k.add(ellipsoidP(hd, [0.27, 0.23, 0.25]), F, { k: 0.08 }); k.add(ellipsoidP([hd[0] + 0.02, hd[1] - 0.06, hd[2] + 0.19], [0.12, 0.09, 0.1]), F, { k: 0.06 });
  for (const q of [-1, 1]) { k.add(segsP([[hd[0] + q * 0.15, hd[1] + 0.13, hd[2] - 0.02], [hd[0] + q * 0.2, hd[1] + 0.33, hd[2] - 0.03]], [0.11, 0.02]), F, { k: 0.04 }); k.sub(ellipsoidP([hd[0] + q * 0.17, hd[1] + 0.21, hd[2] + 0.06], [0.05, 0.09, 0.04]), { k: 0.03 }); k.sub(segsP([[hd[0] + q * 0.06, hd[1] + 0.0, hd[2] + 0.245], [hd[0] + q * 0.12, hd[1] - 0.025, hd[2] + 0.235], [hd[0] + q * 0.17, hd[1] + 0.0, hd[2] + 0.2]], [0.012, 0.014, 0.012]), { k: 0.01 }); }
  k.add(curveP([[-0.36, 0.16, -0.3], [-0.72, 0.14, 0.1], [-0.42, 0.14, 0.62], [0.1, 0.16, 0.76], [0.42, 0.2, 0.68]], [0.13, 0.13, 0.12, 0.11, 0.09]), F, { k: 0.05 }); k.map((d, x, y) => Math.max(d, -y));
  const body = polygonize(k, { uvScale: 2 }), A = new THREE.Color(fur), D2 = A.clone().multiplyScalar(0.5), W2 = new THREE.Color(0xfbeedd), o = new THREE.Color();
  tintVertices(body, (x, y, z, out) => { const a = Math.atan2(z, x), r = Math.hypot(x, z), head = Math.hypot(x - hd[0], y - hd[1], z - hd[2]); let st = Math.sin(a * 15 + r * 3) > 0.35 ? 0.75 : 0; if (head < 0.32) st = y > hd[1] + 0.08 && Math.abs(Math.sin((x - hd[0]) * 26)) > 0.75 ? 0.7 : 0; if (r > 0.6 && y < 0.3) st = Math.sin(a * 24) > 0.2 ? 0.75 : 0; o.copy(A).lerp(D2, st); if (Math.hypot(x - hd[0] - 0.02, y - hd[1] + 0.09, z - hd[2] - 0.22) < 0.125) o.copy(W2); if (y < 0.1) o.lerp(W2, 0.5); if (Math.hypot(x - hd[0] - 0.02, y - hd[1] + 0.02, z - hd[2] - 0.285) < 0.034) o.setHex(0xe0788a); o.toArray(out); });
  const cat = group(); cat.position.set(0, 1.96, 0.16); cat.rotation.y = -0.35; const S = 1.28; cat.scale.setScalar(S); cat.add(mesh(body, standard({ vertexColors: true, roughness: 0.95, bumpMap: grainTexture(42, { feet: 0.4 }), bumpScale: 0.5 }))); g.add(cat);
  let t = 0; g.userData.tick = { update: (dt) => { if (reducedMotion()) return; t = (t + dt) % 1000; const b = Math.max(0, Math.sin(t * 1.55)) ** 1.4 * 0.055; cat.scale.set(S * (1 + b * 0.35), S * (1 + b), S * (1 + b * 0.35)); } };
  return g;
}

// ---------------------------------------------------------------------------
// The light in the reading room: shafts from the high windows and the dust that shows them.
// ---------------------------------------------------------------------------

export function sunShafts({ windows = [[-31, 26, 0]], w = 6.4, h = 9.6, dir = [0.68, -0.63, -0.39], length = 42, motes = 420 } = {}) {
  const g = group(), d = V(...dir).normalize(), parts = [];
  const t = canvasTexture(128, 256, (ctx, W, H) => { const img = ctx.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / (W - 1), v = 1 - y / (H - 1), e = Math.min(1, Math.min(u, 1 - u) * 5), a = e * e * (3 - 2 * e) * (1 - v) ** 1.1 * Math.min(1, v * 14) * (0.8 + 0.2 * Math.sin(u * 19)); const i = (y * W + x) * 4; img.data[i] = 255 * a; img.data[i + 1] = 226 * a; img.data[i + 2] = 170 * a; img.data[i + 3] = 255; } ctx.putImageData(img, 0, 0); });
  for (const [x, y, z] of windows) for (const [a, b] of [[V(0, -h / 2, 0), V(0, h / 2, 0)], [V(0, 0, -w / 2), V(0, 0, w / 2)]]) {
    const o = V(x, y, z), p = [o.clone().add(a), o.clone().add(b), o.clone().add(b).addScaledVector(d, length), o.clone().add(a).addScaledVector(d, length)], q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => p[i].toArray()), 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(6).fill([0, 1, 0]).flat(), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    parts.push({ geometry: q, color: 0xffffff });
  }
  const m = new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.raycast = () => {}; g.add(m);
  // Motes drift down the shafts, so each one is lit for as long as it lives.
  const rng = seededRandom(8), pos = new Float32Array(motes * 3), at = [];
  for (let i = 0; i < motes; i++) at.push({ k: Math.floor(rng() * windows.length), a: (rng() - 0.5) * h * 0.9, b: (rng() - 0.5) * w * 0.9, t: rng() * length * 0.9, s: 0.25 + rng() * 0.5, p: rng() * 7 });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.boundingSphere = new THREE.Sphere(V(0, 15, 0), 70);
  let time = 0; const pose = () => { for (let i = 0; i < motes; i++) { const q = at[i], o = windows[q.k], l = (q.t + time * q.s) % (length * 0.9); pos[i * 3] = o[0] + d.x * l + 0.4 * Math.sin(time * 0.3 + q.p); pos[i * 3 + 1] = o[1] + q.a + d.y * l + 0.3 * Math.sin(time * 0.4 + q.p * 2); pos[i * 3 + 2] = o[2] + q.b + d.z * l; } geo.attributes.position.needsUpdate = true; };
  pose(); const spot = canvasTexture(32, 32, (ctx) => { const q = ctx.createRadialGradient(16, 16, 0, 16, 16, 15); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.4, 'rgba(255,255,255,0.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); ctx.clearRect(0, 0, 32, 32); ctx.fillStyle = q; ctx.fillRect(0, 0, 32, 32); });
  const dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffedc4, size: 0.085, map: spot, transparent: true, opacity: 0.75, depthWrite: false })); dust.raycast = () => {}; g.add(dust);
  g.userData.tick = { update: (dt) => { if (reducedMotion()) return; time = (time + dt) % 4000; pose(); } };
  return g;
}

// ---------------------------------------------------------------------------
// Outside
// ---------------------------------------------------------------------------

// A stone owl in reading spectacles on a stack of stone books.
export function stoneOwl({ height = 8 } = {}) {
  const g = group(), P = new Parts(), s = new Sculpt(0.085), c = 0xffffff;
  s.add(ellipsoidP([0, 1.55, 0], [1.02, 1.5, 0.92]), c); s.add(ellipsoidP([0, 3.0, 0.08], [0.98, 0.86, 0.84]), c, { k: 0.4 });
  for (const q of [-1, 1]) {
    s.add(segsP([[q * 0.52, 3.56, 0.1], [q * 0.86, 4.2, 0.0]], [0.3, 0.05]), c, { k: 0.14 });
    s.add(ellipsoidP([q * 0.42, 3.06, 0.62], [0.46, 0.46, 0.24]), c, { k: 0.08 }); s.add(ellipsoidP([q * 0.4, 3.06, 0.82], [0.2, 0.2, 0.12]), c, { k: 0.02 }); s.sub(ellipsoidP([q * 0.4, 3.06, 0.96], [0.075, 0.075, 0.06]), { k: 0.02 });
    s.add(ellipsoidP([q * 0.98, 1.6, -0.06], [0.3, 1.22, 0.7]), c, { k: 0.12 }); for (let t = 0; t < 3; t++) s.add(segsP([[q * 0.34 + (t - 1) * 0.17, 0.2, 0.74], [q * 0.34 + (t - 1) * 0.2, 0.08, 1.04]], [0.11, 0.08]), c, { k: 0.05 });
  }
  s.add(segsP([[0, 2.98, 0.86], [0, 2.72, 1.08]], [0.13, 0.04]), c, { k: 0.05 });
  s.map((d, x, y, z) => { const f = z > 0.2 && Math.abs(x) < 0.72 && y < 2.35 ? 1 : 0, w = Math.abs(x) > 0.8 && y < 2.7 ? 1 : 0, row = y * 4.4, sc = Math.abs(Math.sin((x * 5.2 + (Math.floor(row) % 2) * 1.57))); return d - f * 0.05 * sc * (1 - (row % 1)) - w * 0.05 * (1 - ((y * 3.2 + Math.abs(z) * 0.8) % 1)); });
  s.map((d, x, y) => Math.max(d, -y));
  const owl = polygonize(s, { uvScale: 0.5 }), k = height / 8; tintVertices(owl, (x, y, z, out, i) => { const q = 0.7 + 0.28 * owl.attributes.normal.getY(i) + 0.04 * Math.sin(y * 9); out[0] = 0.84 * q; out[1] = 0.79 * q; out[2] = 0.66 * q; });
  P.add('stone', owl, 0xffffff, { keepColor: true, position: [0, 3.72, 0] });
  for (const q of [-1, 1]) { P.add('gold', new THREE.TorusGeometry(0.5, 0.055, 8, 28), GOLD, { position: [q * 0.55, 6.78, 1.06], rotation: [0, q * 0.2, 0] }); P.add('gold', outward(tube([[q * 1.04, 6.86, 0.98], [q * 1.2, 6.92, 0.4], [q * 1.1, 6.8, -0.1]], 0.045, { sides: 6, steps: 8 })), GOLD); } P.add('gold', new THREE.TorusGeometry(0.1, 0.045, 6, 12, Math.PI), GOLD, { position: [0, 6.8, 1.14] });
  P.add('stone', ribbon(rectSegs(-1.7, 1.7, -1.4, 1.4, 0), [0, 1, 0], [[0.16, 0], [0.16, 0.34], [0.04, 0.5], [0, 0.56], [0, 1.6], [0.12, 1.74], [0.12, 1.96], [-1.4, 1.96]]), 0xe4d8bf);
  let y = 1.96; for (const [w, h, d, r, col] of [[3.0, 0.66, 2.3, 0.08, 0x8f3f36], [2.8, 0.56, 2.1, -0.16, 0x37658a], [2.6, 0.54, 2.0, 0.12, 0x4f7f55]]) { for (const [a, b, e] of [[w, 0.09, 0.045], [w, 0.09, h - 0.045]]) P.add('stone', chamferBox(a, b, d, 0.03), col, { position: [0, y + e, 0], rotation: [0, r, 0] }); P.add('stone', feetBox(w - 0.16, h - 0.1, d - 0.18), 0xf3ead4, { position: [0, y + h / 2, 0], rotation: [0, r, 0] }); P.add('stone', new THREE.CylinderGeometry(h / 2, h / 2, w, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI).translate(0, 0, d / 2 - 0.05), col, { position: [0, y + h / 2, 0], rotation: [0, r, 0] }); y += h; }
  g.add(P.mesh('stone', { roughness: 0.85, bumpMap: grainTexture(43, { feet: 1 }), bumpScale: 0.6 }), P.mesh('gold', brassSkin)); g.children.forEach((q) => q.scale.setScalar(k));
  return g;
}

export function libraryForecourt({ depth = 56 } = {}) {
  const g = group(), P = new Parts(), rng = seededRandom(74), walk = 13;
  P.box('flags', 0xdfd2b8, walk * 2, 0.1, depth, 0, 0.01, depth / 2); P.box('flags', 0xdfd2b8, 66, 0.1, 9, 0, 0, 4.5);
  for (const s of [-1, 1]) {
    // A low brick wall with a coping, a border of flowers behind it, and lawn and trees beyond.
    for (const [z0, z1] of [[11, 29], [34, 45]]) { const x = s * (walk + 1), d = z1 - z0; P.box('brick', 0xcf8465, 1, 1.5, d, x, 0.75, (z0 + z1) / 2); P.add('stone', chamferBox(1.36, 0.26, d + 0.36, 0.05), 0xefe5cf, { position: [x, 1.6, (z0 + z1) / 2] });
      P.box('soil', 0x5b4430, 3.4, 0.2, d, x + s * 2.2, 0.1, (z0 + z1) / 2);
      for (let z = z0 + 1.1, m = 0; z < z1 - 0.6; z += 1.9, m++) for (const row of [1.5, 3.1]) { // low mounds, all over flowers
        const px = x + s * (row + rng() * 0.3), k = 1.15 + rng() * 0.4, c = new THREE.Color([0xf7f1ea, 0x5f8fe0, 0xf4b83e, 0xa57fd8, 0xf08aa8][(m + (row > 2 ? 2 : 0)) % 5]);
        P.add('leaf', foliage(k, 3, m + row, 0.85), 0x5f9f48, { position: [px, k * 0.55, z] });
        for (let i = 0; i < 18; i++) { const a = rng() * TAU, h = 0.15 + rng() * 0.8, q = Math.sqrt(1 - h * h); P.add('petal', new THREE.IcosahedronGeometry(0.13 + rng() * 0.07, 0), c.clone().offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.1), { position: [px + Math.sin(a) * q * k, k * 0.55 + h * k * 0.85, z + Math.cos(a) * q * k] }); }
      }
    }
    for (const [x, z, h, r] of [[31, 14, 17, 5.2], [52, 26, 22, 7.4], [30, 47, 18, 5.6], [60, 52, 20, 6.4], [46, -24, 15, 4.8]]) clippedTree(P, s * x, z, { h, r, tub: false, puffs: 7, green: [0x7ab558, 0x8cbf52, 0x69a850][(x + z) % 3], seed: x + z * s, detail: 5 });
    for (const [x, z, w, d] of [[38, 33, 40, 1.8], [38, 55.6, 40, 1.8]]) P.add('leaf', chamferBox(w, 1.8, d, 0.26), 0x4f8f44, { position: [s * x, 0.9, z] });
  }
  P.box('leaf', 0x4f8f44, 92, 3.4, 2.4, 0, 1.6, 72); // the garden's end, for whoever turns round on arriving
  for (const s of [-1, 1]) { P.add('stone', ribbon(rectSegs(s * 47 - 1.2, s * 47 + 1.2, 72 - 1.2, 72 + 1.2, 0), [0, 1, 0], [[0.2, 0], [0.2, 0.4], [0, 0.5], [0, 4.4], [0.24, 4.6], [0.24, 5], [-1.2, 5.4]]), 0xefe5cf); clippedTree(P, s * 30, 72 + 9, { h: 18, r: 6, tub: false, puffs: 6, green: 0x74b055, seed: s + 4, detail: 4 }); }
  const flags = ashlarTexture(75, { feet: 6, courses: 4, joint: 0.5, amount: 0.16 });
  g.add(P.mesh('flags', { map: flags, bumpMap: flags, bumpScale: 1, roughness: 0.85 }, { shadow: false }), P.mesh('brick', { roughness: 0.9 }), P.mesh('stone', { roughness: 0.8 }), P.mesh('soil', { roughness: 1 }, { shadow: false }), P.mesh('petal', { roughness: 0.7 }, { shadow: false }), ...leafMeshes(P, 76));
  return g;
}
