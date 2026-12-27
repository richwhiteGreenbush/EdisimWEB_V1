// Shelves of books you can read the spines of.
//
// Every spine in a building is painted once, on one sheet, in RUNS: a few books of one height standing
// together. A shelf is a row of runs, each a block with the run's own height and depth, so a wall of ten
// thousand books is a few thousand triangles and one texture. The last rows of the sheet are pale, for
// shelves that take a colour of their own (the Dewey wall).
import * as THREE from 'three';
import { standard, canvasTexture, seededRandom } from '../../PropKit.js';
import { feetBox, ribbon, chamferBox } from './HallKit.js';

const SIZE = 2048, ROWS = 8, PALE_FROM = 6, ROW = SIZE / ROWS, PX = 197; // pixels to a foot
const TITLES = 'MOBY-DICK|JANE EYRE|THE ODYSSEY|ROBINSON CRUSOE|TREASURE ISLAND|HEIDI|BLACK BEAUTY|THE SECRET GARDEN|DON QUIXOTE|GRIMM’S TALES|AESOP’S FABLES|PETER PAN|KIDNAPPED|EMMA|HAMLET|THE TEMPEST|WALDEN|LITTLE WOMEN|WHITE FANG|THE TIME MACHINE|KIM|IVANHOE|PINOCCHIO|SINBAD|ANDERSEN|FRANKENSTEIN|SHERLOCK HOLMES|OLIVER TWIST|BIRDS|INSECTS|OCEANS|VOLCANOES|THE MOON|STARS|ATLAS|ROCKS & GEMS|TREES|WHALES|WEATHER|BRIDGES|TRAINS|INVENTIONS|ALGEBRA|GEOMETRY|CHEMISTRY|LIGHT|ELECTRICITY|MUSIC|PAINTING|DANCE|COOKING|GARDENING|KNOTS|MAPS|EGYPT|ROME|VIKINGS|KANSAS|PRAIRIE|RIVERS|CASTLES|SHIPS|FLIGHT|DINOSAURS|FOSSILS|HORSES|DOGS|OWLS|CHESS|MAGIC|RIDDLES|POEMS|LETTERS|DICTIONARY|SPANISH|FRENCH|GREEK|LATIN|HISTORY|EXPLORERS|PLANETS|ROBOTS|CODES|PUZZLES|JOKES|SWIMMING|BASEBALL|SOCCER'.split('|');
const CLOTH = ['#7d2230', '#22406e', '#1f5a42', '#8a5a1f', '#3b2b52', '#a63b2a', '#2c6b78', '#54361f', '#c08a2a', '#1f2a3c', '#6b7a3a', '#94476a', '#d8c9a4', '#b7532c', '#3f7fa8', '#345c33', '#c23b3b', '#e0b34a', '#476a8f', '#5b2436'];
const INK = ['#f1dca0', '#f1dca0', '#f4ead2', '#ffd76a'];

let RUNS = null;
function planRuns() { // where every run is on the sheet, the same for every sheet drawn
  if (RUNS) return RUNS;
  const rng = seededRandom(1847);
  RUNS = [];
  for (let r = 0; r < ROWS; r++) {
    let x = 0;
    const end = r === ROWS - 1 ? SIZE - 120 : SIZE; // the corner of the last row holds the page edges
    while (x < end - 70) {
      const set = rng() < 0.3, n = set ? 4 + Math.floor(rng() * 4) : 2 + Math.floor(rng() * 5), h = 0.84 + rng() * 0.42, w0 = 0.13 + rng() * 0.1;
      const books = []; let w = 0;
      for (let i = 0; i < n; i++) { const t = Math.round((set ? w0 : 0.1 + rng() ** 1.5 * 0.19) * PX); if (x + w + t > end) break; books.push(t); w += t; }
      if (!books.length) break;
      RUNS.push({ x, w, h, row: r, books, set, cloth: Math.floor(rng() * CLOTH.length), seed: Math.floor(rng() * 1e6), pale: r >= PALE_FROM });
      x += w;
    }
  }
  return RUNS;
}

export function spineSheet() {
  const texture = canvasTexture(SIZE, SIZE, (ctx) => {
    ctx.fillStyle = '#241811'; ctx.fillRect(0, 0, SIZE, SIZE);
    for (const run of planRuns()) {
      const rng = seededRandom(run.seed), H = Math.round(run.h * PX), y = (run.row + 1) * ROW - H;
      let x = run.x;
      const style = Math.floor(rng() * 5), title = Math.floor(rng() * TITLES.length);
      run.books.forEach((w, i) => {
        const k = run.set ? run.cloth : Math.floor(rng() * CLOTH.length);
        const light = run.pale;
        ctx.fillStyle = light ? ['#ffffff', '#efefef', '#dedede', '#cfcfcf', '#f7f7f7'][run.set ? run.cloth % 5 : Math.floor(rng() * 5)] : CLOTH[k];
        ctx.fillRect(x, y, w, H);
        const s = run.set ? style : Math.floor(rng() * 5), ink = light ? '#3a3a3a' : k === 12 || k === 17 ? '#3a2616' : INK[Math.floor(rng() * 4)];
        ctx.fillStyle = ink;
        const bar = (f, t) => ctx.fillRect(x, y + H * f, w, t);
        if (s === 0) { bar(0.06, 4); bar(0.09, 2); bar(0.9, 2); bar(0.93, 4); }
        if (s === 1) for (const f of [0.14, 0.3, 0.7, 0.86]) { bar(f, 3); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + H * f + 4, w, 5); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y + H * f - 5, w, 4); ctx.fillStyle = ink; }
        if (s === 2) { ctx.fillStyle = light ? '#8a8a8a' : ['#1c1512', '#7d2230', '#1f3a5e'][Math.floor(rng() * 3)]; ctx.fillRect(x, y + H * 0.2, w, H * 0.56); ctx.fillStyle = light ? '#ffffff' : '#f1dca0'; bar(0.2, 3); bar(0.76, 3); }
        if (s === 3) { bar(0.05, 9); bar(0.92, 9); ctx.beginPath(); ctx.arc(x + w / 2, y + H * 0.84, Math.min(w * 0.26, 8), 0, 7); ctx.fill(); }
        if (s === 4) { bar(0.1, 3); bar(0.88, 3); }
        const text = run.set ? (i + 1 <= 8 ? TITLES[title] : TITLES[title]) : TITLES[Math.floor(rng() * TITLES.length)];
        const room = H * (s === 1 ? 0.36 : s === 2 ? 0.5 : 0.66);
        let f = Math.min(w * 0.62, 30); ctx.font = `700 ${f}px Georgia, serif`;
        const tw = ctx.measureText(text).width; if (tw > room) { f *= room / tw; ctx.font = `700 ${f}px Georgia, serif`; }
        if (f > 7) { ctx.save(); ctx.translate(x + w / 2, y + H * (s === 3 ? 0.44 : 0.49)); ctx.rotate(Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = s === 2 ? (light ? '#ffffff' : '#f1dca0') : ink; ctx.fillText(text, 0, 0); ctx.restore(); }
        if (run.set) { ctx.fillStyle = ink; ctx.font = `700 ${Math.min(w * 0.6, 20)}px Georgia, serif`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), x + w / 2, y + H * 0.965 - (s === 3 ? 12 : 0) - 8); }
        // Round the spine: dark in both hinges, lit a little left of the middle, rubbed at head and foot.
        const g = ctx.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.14, 'rgba(0,0,0,0.16)'); g.addColorStop(0.38, 'rgba(255,255,255,0.2)'); g.addColorStop(0.72, 'rgba(0,0,0,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.6)');
        ctx.fillStyle = g; ctx.fillRect(x, y, w, H);
        const v = ctx.createLinearGradient(0, y, 0, y + H); v.addColorStop(0, 'rgba(255,255,255,0.25)'); v.addColorStop(0.03, 'rgba(0,0,0,0.12)'); v.addColorStop(0.1, 'rgba(0,0,0,0)'); v.addColorStop(0.93, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.4)');
        ctx.fillStyle = v; ctx.fillRect(x, y, w, H);
        x += w;
      });
    }
    const px = SIZE - 116, py = SIZE - ROW + 4; // the tops: page edges
    ctx.fillStyle = '#e9dcc0'; ctx.fillRect(px, py, 112, ROW - 8); ctx.fillStyle = 'rgba(120,95,60,0.35)'; for (let i = 0; i < 112; i += 4) ctx.fillRect(px + i, py, 1.4, ROW - 8);
  });
  return texture;
}
const PAGE = [(SIZE - 100) / SIZE, 1 - (SIZE - ROW + 40) / SIZE, (SIZE - 20) / SIZE, 1 - (SIZE - 40) / SIZE];

// The books of one building or one prop, all in one mesh.
export class Library {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; }

  quad(M, a, b, c, d, uvs, tint) { // corners counter-clockwise seen from outside
    const V = [a, b, c, d].map((p) => new THREE.Vector3(...p).applyMatrix4(M));
    const n = V[1].clone().sub(V[0]).cross(V[2].clone().sub(V[0])).normalize();
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(V[i].x, V[i].y, V[i].z); this.nor.push(n.x, n.y, n.z); this.uv.push(...uvs[i]); this.col.push(...tint); }
  }

  // One shelf, from x0 to x1 at height y, the backs of the books `back` behind the front edge of the shelf.
  row(M, x0, x1, y, front, rng, { tint = null, fill = 0.96, room = 1.32 } = {}) {
    const runs = planRuns().filter((r) => r.pale === !!tint && r.h < room);
    const T = tint ? new THREE.Color(tint) : null;
    let x = x0 + 0.03;
    while (x < x1 - 0.12) {
      if (rng() > fill) { x += 0.16 + rng() * 0.6; continue; }
      let r = runs[Math.floor(rng() * runs.length)];
      let books = r.books.length, w = r.w / PX;
      while (x + w > x1 && books > 1) { books--; w -= r.books[books] / PX; }
      if (x + w > x1) break;
      const u0 = (r.x + 1) / SIZE, u1 = (r.x + w * PX - 1) / SIZE, v0 = 1 - ((r.row + 1) * ROW - 1) / SIZE, v1 = 1 - ((r.row + 1) * ROW - r.h * PX + 1) / SIZE;
      const z = front - 0.05 - rng() * 0.13, d = 0.72, h = r.h, q = T && 1.5 + rng() * 1.1, c = T ? [T.r * q + 0.05, T.g * q + 0.05, T.b * q + 0.05] : [1, 1, 1];
      const lie = books > 1 && books < 5 && rng() < 0.06 && w < room && x + h < x1;
      if (lie) { // a little pile on its side
        this.quad(M, [x, y, z], [x + h, y, z], [x + h, y + w, z], [x, y + w, z], [[u0, v1], [u0, v0], [u1, v0], [u1, v1]], c);
        this.quad(M, [x, y + w, z], [x + h, y + w, z], [x + h, y + w, z - d], [x, y + w, z - d], [[u1, v0], [u1, v1], [u1 - 0.001, v1], [u1 - 0.001, v0]], c.map((q) => q * 0.8));
        x += h + 0.05; continue;
      }
      this.quad(M, [x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c);
      this.quad(M, [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z - d], [x, y + h, z - d], [[PAGE[0], PAGE[1]], [PAGE[2], PAGE[1]], [PAGE[2], PAGE[3]], [PAGE[0], PAGE[3]]], [1, 1, 1]);
      this.quad(M, [x + w, y, z], [x + w, y, z - d], [x + w, y + h, z - d], [x + w, y + h, z], [[u1, v0], [u1, v0], [u1, v1], [u1, v1]], c);
      this.quad(M, [x, y, z - d], [x, y, z], [x, y + h, z], [x, y + h, z - d], [[u0, v0], [u0, v0], [u0, v1], [u0, v1]], c);
      x += w + 0.004;
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [n, a, k] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    return g;
  }

  mesh(glow = 0.24) {
    const sheet = spineSheet();
    const m = new THREE.Mesh(this.geometry(), standard({ vertexColors: true, map: sheet, emissive: 0xffffff, emissiveMap: sheet, emissiveIntensity: glow, roughness: 0.6 }));
    m.castShadow = false; m.receiveShadow = true;
    return m;
  }
}

// A bookcase against a wall. M carries its own frame into the world: x along the wall from 0, z out of it.
// `rows` is how many shelves; `skip` is a list of [from, to] left open for a door.
export function bookcase(P, B, M, {
  w, y0 = 0, rows = 6, rowH = 1.42, depth = 1.25, bay = 4, wood = 0xa36a3c, dark = 0x4a2c1a, plinth = 0.5, cornice = true, seed = 1, tint = null, slot = 'oak', fill = 0.96, back = true, pilasters = true,
}) {
  const rng = seededRandom(seed * 97 + 13), H = plinth + rows * rowH;
  const box = (c, bw, bh, bd, x, y, z) => P.add(slot, feetBox(bw, bh, bd).translate(x, y, z).applyMatrix4(M), c);
  if (back) box(dark, w, H, 0.08, w / 2, y0 + H / 2, 0.04);
  box(wood, w, plinth, depth, w / 2, y0 + plinth / 2, depth / 2);
  const n = Math.max(1, Math.round(w / bay)), bw = w / n;
  for (let r = 1; r <= rows; r++) box(wood, w, 0.09, depth - 0.06, w / 2, y0 + plinth + r * rowH - 0.045, depth / 2);
  for (let i = 0; i <= n; i++) {
    box(wood, 0.16, H - plinth, depth, Math.min(w - 0.08, Math.max(0.08, i * bw)), y0 + (H + plinth) / 2, depth / 2);
    if (pilasters) P.add(slot, chamferBox(0.42, H - plinth, 0.14, 0.05).translate(Math.min(w - 0.21, Math.max(0.21, i * bw)), y0 + (H + plinth) / 2, depth + 0.04).applyMatrix4(M), wood);
  }
  if (cornice) {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), nn = V(0, 0, 1);
    const prof = [[-depth, 0], [0.1, 0], [0.12, 0.12], [0.26, 0.2], [0.3, 0.34], [0.44, 0.46], [0.46, 0.62], [-depth, 0.62]];
    P.add(slot, ribbon([{ a: V(0, y0 + H, depth), b: V(w, y0 + H, depth), ma: nn, mb: nn, na: nn, nb: nn }], [0, 1, 0], prof).applyMatrix4(M), wood);
    box(wood, 0.02, 0.62, depth, 0.01, y0 + H + 0.31, depth / 2); box(wood, 0.02, 0.62, depth, w - 0.01, y0 + H + 0.31, depth / 2);
  }
  for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) {
    const pad = pilasters ? 0.21 : 0.08;
    B.row(M, i * bw + pad, (i + 1) * bw - pad, y0 + plinth + r * rowH, depth - 0.1, rng, { tint: Array.isArray(tint) ? tint[i % tint.length] : tint, room: rowH - 0.14, fill });
  }
  return H + (cornice ? 0.62 : 0);
}
