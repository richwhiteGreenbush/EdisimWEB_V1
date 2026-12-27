// The Museum's building: a limestone front with a portico, a glazed dome over a round hall, and six
// galleries in a ring round it, so a visit is one walk with no doubling back.
//
// THE DOME IS GLASS because nothing else gets the sun to the middle of the floor: a beam drops about
// 1.6ft for every foot it goes sideways, so anything opaque above the drum would shade the hall.
import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom } from '../../PropKit.js';
import {
  Parts, V, TAU, wall, finishRoom, roomFaces, frameOf, caseOpening, cofferedCeiling, column, ribbon, rectSegs, ringSegs, feetBox, chamferBox,
  ashlarTexture, damaskTexture, herringboneTexture, woodGrainTexture, grainTexture, archPanel, marbleTexture, lathe, CORNICE_OUT, CORNICE, RAIL,
} from './HallKit.js';
import { mural, friezeTexture, tuneTexture, heraldry } from './Murals.js';

// Feet, measured from the middle of the building. The layout places everything by these, so a wall cannot
// move without what hangs on it.
export const MUSEUM = (() => {
  const doors = {
    front: { at: 0, w: 14, top: 16.5, arch: true },
    west: { at: 19, w: 11, top: 13, arch: true },
    north: { at: 0, w: 12, top: 14, arch: true },
    paintings: { at: -56, w: 10, top: 11.5 },
    ancient: { at: -26, w: 10, top: 11.5 },
    knights: { at: -26, w: 10, top: 11.5 },
    asia: { at: 62, w: 10, top: 11.5 },
    music: { at: 64, w: 10, top: 11.5 },
    exit: { at: 51.5, w: 9, top: 12.4, arch: true },
  };
  return {
    halfW: 76, front: 46, back: -46, floor: 0.06,
    centre: [0, 19], ringR: 19, dome: { r: 18, y: 33 },
    doors,
    rooms: {
      hall: { x0: -25.2, x1: 25.2, z0: -5.2, z1: 44, h: 26 },
      paintings: { x0: -74, x1: -26.8, z0: 0.8, z1: 44, h: 17 },
      ancient: { x0: -74, x1: -26.8, z0: -44, z1: -0.8, h: 17 },
      knights: { x0: -25.2, x1: 25.2, z0: -44, z1: -6.8, h: 21 },
      asia: { x0: 26.8, x1: 74, z0: -44, z1: -12.8, h: 17 },
      music: { x0: 26.8, x1: 74, z0: -11.2, z1: 17.2, h: 17 },
      studio: { x0: 26.8, x1: 74, z0: 18.8, z1: 44, h: 17 },
    },
    window: { at: 0, w: 15, sill: 5.5, top: 19.4, arch: true },
  };
})();

const PAINT = { hall: 0xf0dfc0, paintings: 0xae4a48, ancient: 0xdba862, knights: 0xe0d2b8, asia: 0x4f9389, music: 0x5a7cb4, studio: 0xf7f0df };
const LIME = 0xefe5cf, LIME_DARK = 0xd3c6ab, WHITE = 0xf5f0e4, GOLD = 0xd2a243, COPPER = 0x7fb3a3;

// The floor of the great hall: a sun of inlaid marbles, drawn once across the whole room.
function sunburstFloor(size, feet) {
  return canvasTexture(size, size, (ctx, w) => {
    const c = w / 2, R = (18.6 / feet) * w;
    const rng = seededRandom(5);
    ctx.fillStyle = '#e8e0d0'; ctx.fillRect(0, 0, w, w);
    const sq = w / 16;
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      const v = rng() * 14;
      ctx.fillStyle = (i + j) % 2 ? `rgb(${222 - v},${212 - v},${194 - v})` : `rgb(${150 - v},${66 - v / 2},${54 - v / 2})`;
      ctx.fillRect(i * sq + 1.5, j * sq + 1.5, sq - 3, sq - 3);
    }
    const disc = (r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fill(); };
    disc(R * 1.03, '#3b2f28'); disc(R, '#eee7d8');
    disc(R * 0.93, '#2f5a62'); disc(R * 0.905, '#eee7d8');
    for (const [n, r1, r0, off, f] of [[32, 0.87, 0.34, 0.5, '#c9a25a'], [16, 0.87, 0.3, 0, '#8f3330'], [16, 0.7, 0.3, 0.5, '#2f5a62']]) {
      for (let i = 0; i < n; i++) {
        const a = ((i + off) / n) * TAU, da = TAU / n / 2;
        ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * R * r1, c + Math.sin(a) * R * r1);
        ctx.lineTo(c + Math.cos(a + da) * R * r0, c + Math.sin(a + da) * R * r0); ctx.lineTo(c, c); ctx.lineTo(c + Math.cos(a - da) * R * r0, c + Math.sin(a - da) * R * r0); ctx.fill();
        ctx.strokeStyle = 'rgba(60,45,35,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      }
    }
    disc(R * 0.3, '#3b2f28'); disc(R * 0.285, '#eee7d8');
    ctx.lineCap = 'round';
    for (let i = 0; i < 240; i++) {
      ctx.strokeStyle = `rgba(${rng() > 0.5 ? '255,255,255' : '70,55,45'},${0.05 + rng() * 0.08})`; ctx.lineWidth = 0.6 + rng() * 1.8;
      const x = rng() * w, y = rng() * w, a = rng() * 0.8 - 0.2, l = 30 + rng() * 120;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 + 16, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
  });
}

// The pediment: a mosaic, since a real one is where a museum says out loud what is inside.
function pedimentMosaic(w, h) {
  return canvasTexture(1536, Math.round((1536 * h) / w), (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#173f6b'); g.addColorStop(1, '#2b7a94');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.98;
    for (let i = 0; i < 25; i++) {
      const a = Math.PI + ((i + 0.5) / 25) * Math.PI, long = i % 2 ? H * 0.88 : H * 0.7;
      ctx.fillStyle = i % 2 ? '#f0b53c' : '#e58a2e';
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a - 0.05) * H * 0.4, cy + Math.sin(a - 0.05) * H * 0.4); ctx.lineTo(cx + Math.cos(a) * long, cy + Math.sin(a) * long); ctx.lineTo(cx + Math.cos(a + 0.05) * H * 0.4, cy + Math.sin(a + 0.05) * H * 0.4); ctx.fill();
    }
    ctx.fillStyle = '#ffd766'; ctx.beginPath(); ctx.arc(cx, cy, H * 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#c2452f'; ctx.beginPath(); ctx.arc(cx, cy, H * 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(cx, cy, H * 0.2, 0, 7); ctx.fill();
    // On each side: a two-handled jar and a lyre, then waves running out to the corners.
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(cx + s * W * 0.2, H * 0.98); ctx.scale(s, 1);
      const u = H * 0.0056;
      ctx.fillStyle = '#e7743a'; ctx.beginPath(); ctx.moveTo(-14 * u, 0); ctx.bezierCurveTo(-46 * u, -30 * u, -34 * u, -72 * u, -10 * u, -80 * u); ctx.lineTo(-12 * u, -98 * u); ctx.lineTo(12 * u, -98 * u); ctx.lineTo(10 * u, -80 * u); ctx.bezierCurveTo(34 * u, -72 * u, 46 * u, -30 * u, 14 * u, 0); ctx.fill();
      ctx.strokeStyle = '#2a2320'; ctx.lineWidth = 5 * u; for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(q * 12 * u, -92 * u); ctx.quadraticCurveTo(q * 44 * u, -92 * u, q * 34 * u, -58 * u); ctx.stroke(); }
      ctx.fillStyle = '#2a2320'; ctx.fillRect(-36 * u, -52 * u, 72 * u, 5 * u); ctx.fillRect(-36 * u, -28 * u, 72 * u, 5 * u);
      ctx.translate(W * 0.105, 0);
      ctx.strokeStyle = '#ffd766'; ctx.lineWidth = 8 * u; for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(q * 8 * u, -6 * u); ctx.bezierCurveTo(q * 46 * u, -20 * u, q * 14 * u, -50 * u, q * 30 * u, -76 * u); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-32 * u, -66 * u); ctx.lineTo(32 * u, -66 * u); ctx.stroke();
      ctx.lineWidth = 2 * u; for (const q of [-9, -3, 3, 9]) { ctx.beginPath(); ctx.moveTo(q * u, -8 * u); ctx.lineTo(q * u, -66 * u); ctx.stroke(); }
      for (let i = 0; i < 9; i++) {
        const x = W * (0.055 + i * 0.026), r = H * (0.2 - i * 0.017);
        for (const [k, f] of [[1, '#f4efe2'], [0.78, '#1f6f8f'], [0.5, '#f4efe2'], [0.28, '#1f6f8f']]) { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, 0, r * k, Math.PI, 0); ctx.fill(); }
      }
      ctx.restore();
    }
    // Tesserae.
    ctx.strokeStyle = 'rgba(20,20,25,0.22)'; ctx.lineWidth = 1.1;
    for (let x = 0; x < W; x += 9) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 9) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const rng = seededRandom(3);
    for (let i = 0; i < 5200; i++) { ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'; ctx.fillRect(Math.floor((rng() * W) / 9) * 9, Math.floor((rng() * H) / 9) * 9, 8, 8); }
  });
}

function lettered(text, w, h, { ground = '#e6dbc4', ink = '#7a5a2a', size = 0.62, spacing = 0.12 } = {}) {
  return canvasTexture(2048, Math.round((2048 * h) / w), (ctx, W, H) => {
    ctx.fillStyle = ground; ctx.fillRect(0, 0, W, H);
    ctx.font = `600 ${H * size}px Georgia, "Times New Roman", serif`;
    ctx.textBaseline = 'middle';
    const gap = H * spacing;
    let total = 0; for (const ch of text) total += ctx.measureText(ch).width + gap;
    const k = Math.min(1, (W * 0.95) / total);
    let x = W / 2 - (total * k) / 2;
    ctx.save(); ctx.scale(k, 1); x /= k;
    for (const ch of text) {
      ctx.fillStyle = 'rgba(255,252,240,0.9)'; ctx.fillText(ch, x + 2, H * 0.54 + 3);
      ctx.fillStyle = ink; ctx.fillText(ch, x, H * 0.54);
      x += ctx.measureText(ch).width + gap;
    }
    ctx.restore();
  });
}

// Stained glass for the knights' hall: a tree of shields, lit from behind by the day.
function stainedGlass(o) {
  const w = o.w, h = o.top - o.sill;
  return canvasTexture(1024, Math.round((1024 * h) / w), (ctx, W, H) => {
    const rng = seededRandom(41);
    ctx.fillStyle = '#15345f'; ctx.fillRect(0, 0, W, H);
    const cols = 9, rows = 12;
    const blues = ['#1f4fa0', '#2b66bd', '#183f86', '#3b7bd0', '#214a92'];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { // diamond quarries
      ctx.fillStyle = blues[Math.floor(rng() * 5)];
      const cx = ((i + 0.5) / cols) * W, cy = ((j + 0.5) / rows) * H;
      ctx.beginPath(); ctx.moveTo(cx, cy - H / rows / 2); ctx.lineTo(cx + W / cols / 2, cy); ctx.lineTo(cx, cy + H / rows / 2); ctx.lineTo(cx - W / cols / 2, cy); ctx.fill();
    }
    const lead = (n = 7) => { ctx.strokeStyle = '#12100e'; ctx.lineWidth = n; ctx.lineJoin = 'round'; ctx.stroke(); };
    ctx.beginPath(); ctx.arc(W / 2, H * 0.31, W * 0.36, 0, 7); ctx.fillStyle = '#f4b93e'; ctx.fill(); lead(10);
    for (let i = 0; i < 12; i++) { // the rose
      const a = (i / 12) * TAU, b = ((i + 1) / 12) * TAU;
      ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * W * 0.12, H * 0.31 + Math.sin(a) * W * 0.12); ctx.lineTo(W / 2 + Math.cos(a) * W * 0.33, H * 0.31 + Math.sin(a) * W * 0.33); ctx.arc(W / 2, H * 0.31, W * 0.33, a, b); ctx.lineTo(W / 2 + Math.cos(b) * W * 0.12, H * 0.31 + Math.sin(b) * W * 0.12); ctx.fillStyle = ['#c8262d', '#f0dfae', '#2d8a4a'][i % 3]; ctx.fill(); lead(6);
      ctx.beginPath(); ctx.arc(W / 2 + Math.cos((a + b) / 2) * W * 0.235, H * 0.31 + Math.sin((a + b) / 2) * W * 0.235, W * 0.038, 0, 7); ctx.fillStyle = '#ffe08a'; ctx.fill(); lead(5);
    }
    ctx.beginPath(); ctx.arc(W / 2, H * 0.31, W * 0.12, 0, 7); ctx.fillStyle = '#fff0b8'; ctx.fill(); lead(8);
    for (const [cx, field, bar] of [[0.2, '#c8262d', '#f4c542'], [0.5, '#f4efe0', '#2456a8'], [0.8, '#2d8a4a', '#f4efe0']]) {
      const x = cx * W, y = H * 0.66, s = W * 0.115;
      ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x + s, y + s * 0.3); ctx.quadraticCurveTo(x + s * 0.9, y + s * 1.2, x, y + s * 1.6); ctx.quadraticCurveTo(x - s * 0.9, y + s * 1.2, x - s, y + s * 0.3); ctx.closePath();
      ctx.fillStyle = field; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = bar;
      if (cx === 0.5) { ctx.fillRect(x - s * 0.24, y - s, s * 0.48, s * 3); ctx.fillRect(x - s, y - s * 0.2, s * 2, s * 0.48); } else { ctx.beginPath(); ctx.moveTo(x - s, y + s * (cx < 0.5 ? 1 : 0.6)); ctx.lineTo(x, y - s * 0.3); ctx.lineTo(x + s, y + s * (cx < 0.5 ? 1 : 0.6)); ctx.lineTo(x + s, y + s * 1.5); ctx.lineTo(x, y + s * 0.3); ctx.lineTo(x - s, y + s * 1.5); ctx.fill(); }
      ctx.restore(); ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y - s); ctx.lineTo(x + s, y + s * 0.3); ctx.quadraticCurveTo(x + s * 0.9, y + s * 1.2, x, y + s * 1.6); ctx.quadraticCurveTo(x - s * 0.9, y + s * 1.2, x - s, y + s * 0.3); ctx.closePath(); lead(9);
    }
    ctx.fillStyle = '#7e1d2c'; ctx.fillRect(0, H * 0.9, W, H * 0.1);
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(((i + 0.5) / 8) * W, H * 0.95, H * 0.026, 0, 7); ctx.fillStyle = '#f4c542'; ctx.fill(); lead(4); }
    ctx.strokeStyle = '#12100e'; ctx.lineWidth = 14; ctx.strokeRect(0, 0, W, H); ctx.beginPath(); ctx.moveTo(0, H * 0.9); ctx.lineTo(W, H * 0.9); ctx.moveTo(W / 3, H * 0.52); ctx.lineTo(W / 3, H); ctx.moveTo((W * 2) / 3, H * 0.52); ctx.lineTo((W * 2) / 3, H); ctx.stroke();
    for (let i = 0; i < 500; i++) { ctx.fillStyle = `rgba(255,255,255,${rng() * 0.09})`; ctx.beginPath(); ctx.arc(rng() * W, rng() * H, 4 + rng() * 26, 0, 7); ctx.fill(); }
  });
}

function planeIn(frame, u, y, w, h, out) {
  const g = new THREE.PlaneGeometry(w, h);
  g.translate(u, y, out);
  return g.applyMatrix4(frame.matrix);
}

export function museumBuilding({ lights = 5 } = {}) {
  const { rooms: R, doors: D, centre: [CX, CZ], ringR } = MUSEUM;
  const P = new Parts();
  const g = group();
  const T = 2, t = 1.6, top = 19;

  // --- structure -----------------------------------------------------------------------------------
  const bays = [-67, -51.5, -36];
  const blind = bays.map((at) => ({ at, w: 9, top: 12.4, sill: 2.4, arch: true }));
  const win = [{ at: 36, w: 9, top: 12.4, sill: 2.4, arch: true }, { ...D.exit }, { at: 67, w: 9, top: 12.4, sill: 2.4, arch: true }];
  const front = [...win, D.front];
  const shift = (list, d) => list.map((o) => ({ ...o, at: o.at + d }));
  wall(P, 'ashlar', LIME, { a: [-76, 45], b: [76, 45], t: T, y1: top, openings: shift(front, 76) });
  wall(P, 'ashlar', LIME, { a: [-76, -45], b: [76, -45], t: T, y1: top, openings: [] });
  wall(P, 'ashlar', LIME, { a: [-75, -45], b: [-75, 45], t: T, y1: top });
  wall(P, 'ashlar', LIME, { a: [75, -45], b: [75, 45], t: T, y1: top });
  wall(P, 'ashlar', LIME, { a: [-26, -45], b: [-26, 45], t, y1: 27, openings: [{ ...D.west, at: D.west.at + 45 }, { ...D.ancient, at: D.ancient.at + 45 }] });
  wall(P, 'ashlar', LIME, { a: [26, -45], b: [26, 45], t, y1: 27, openings: [{ ...D.knights, at: D.knights.at + 45 }] });
  wall(P, 'ashlar', LIME, { a: [-26, -6], b: [26, -6], t, y1: 27, openings: [{ ...D.north, at: 26 }] });
  wall(P, 'ashlar', LIME, { a: [-26, 45], b: [26, 45], t: T, y0: top, y1: 27 });
  wall(P, 'ashlar', LIME, { a: [-26, -45], b: [26, -45], t: T, y0: top, y1: 24 });
  wall(P, 'ashlar', LIME, { a: [-75, 0], b: [-26, 0], t, y1: 18.9, openings: [{ ...D.paintings, at: D.paintings.at + 75 }] });
  wall(P, 'ashlar', LIME, { a: [26, -12], b: [75, -12], t, y1: 18.9, openings: [{ ...D.asia, at: D.asia.at - 26 }] });
  wall(P, 'ashlar', LIME, { a: [26, 18], b: [75, 18], t, y1: 18.9, openings: [{ ...D.music, at: D.music.at - 26 }] });

  // --- outside -------------------------------------------------------------------------------------
  const PLINTH = [[0.34, 0], [0.34, 1.7], [0.2, 1.95], [0.06, 2.1], [0, 2.1]];
  {
    const x0 = -76, x1 = 76, z0 = -46, z1 = 46;
    // The plinth stops at the two doors, so it is run by hand across the front.
    const run = (a, b, y, prof, n) => P.add('stone', ribbon([{ a: V(a[0], y, a[1]), b: V(b[0], y, b[1]), ma: n, mb: n, na: n, nb: n }], [0, 1, 0], prof), LIME_DARK);
    const S = V(0, 0, 1);
    for (const [a, b] of [[x0, -27], [27, 46.2], [56.8, x1]]) run([a, z1], [b, z1], 0, PLINTH, S);
    run([x0, z0], [x1, z0], 0, PLINTH, V(0, 0, -1));
    run([x0, z0], [x0, z1], 0, PLINTH, V(-1, 0, 0));
    run([x1, z0], [x1, z1], 0, PLINTH, V(1, 0, 0));
    const segs = rectSegs(x0, x1, z0, z1, top - 0.2);
    P.add('stone', ribbon(segs, [0, 1, 0], CORNICE_OUT), WHITE);
    P.add('stone', ribbon(rectSegs(x0, x1, z0, z1, 14.2), [0, 1, 0], [[0, 0], [0.14, 0.04], [0.2, 0.2], [0.2, 0.42], [0.08, 0.55], [0, 0.6]]), LIME_DARK);
  }
  // Parapets, solid with a coping. The wings first, then the taller middle.
  const parapet = (x0, x1, z0, z1, y0, y1) => {
    const w = 1;
    P.box('ashlar', LIME, x1 - x0, y1 - y0, w, (x0 + x1) / 2, (y0 + y1) / 2, z1 - w / 2);
    P.box('ashlar', LIME, x1 - x0, y1 - y0, w, (x0 + x1) / 2, (y0 + y1) / 2, z0 + w / 2);
    P.box('ashlar', LIME, w, y1 - y0, z1 - z0, x0 + w / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    P.box('ashlar', LIME, w, y1 - y0, z1 - z0, x1 - w / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    P.add('stone', ribbon(rectSegs(x0, x1, z0, z1, y1), [0, 1, 0], [[-1.12, 0], [-1.12, 0.36], [0.12, 0.36], [0.12, 0], [0, 0]].reverse()), WHITE);
  };
  parapet(-76, 76, -46, 46, top + 1.4, 22);
  // The middle block's own walls stand on the lines of the great hall.
  P.add('stone', ribbon(rectSegs(-27, 27, -7, 46, 26), [0, 1, 0], CORNICE_OUT), WHITE);
  parapet(-27, 27, -7, 46, 27.6, 29.4);
  for (const x of [-26.4, 26.4]) for (const z of [45.4, -6.4]) P.add('stone', urn(), WHITE, { position: [x, 29.7, z] });
  for (const x of [-75.2, -59.2, -43.8, 43.8, 59.2, 75.2]) P.add('stone', urn(), WHITE, { position: [x, 22.3, 45.2], scale: [0.8, 0.8, 0.8] });
  // Casings of the arches, with keystones.
  const fFront = frameOf([-76, 46], [1, 0]);
  const OUTCASE = [[0.95, 0], [0.95, 0.2], [0.8, 0.34], [0.62, 0.34], [0.55, 0.22], [0.12, 0.22], [0, 0.16], [0, 0]];
  for (const o of [...blind, ...win, { ...D.front }]) {
    caseOpening(P, 'stone', WHITE, fFront, { ...o, at: o.at + 76 }, OUTCASE);
    P.add('stone', chamferBox(1.1, 1.7, 0.62, 0.06), WHITE, { position: [o.at, o.top + 0.55, 46.26] });
    if (o.sill) P.box('stone', WHITE, o.w + 2.2, 0.36, 0.7, o.at, o.sill - 0.16, 46.3);
  }
  // Pilasters between the bays.
  for (const x of [-75, -59.25, -43.75, -29.4, 29.4, 43.75, 59.25, 75]) {
    P.box('stone', WHITE, 1.9, 16.7, 0.42, x, 10.45, 46.2);
    P.box('stone', WHITE, 2.4, 0.9, 0.66, x, 2.55, 46.3);
    P.box('stone', WHITE, 2.5, 0.6, 0.72, x, 18.4, 46.34);
  }
  for (const x of [-76, 76]) for (let k = 0; k < 6; k++) P.box('stone', WHITE, 0.42, 16.7, 1.9, x + Math.sign(x) * 0.2, 10.45, -42 + k * 17.2);

  // The blind arches carry what is on inside. Mosaic-bright, since the wall behind them is one long wall.
  bays.forEach((x, i) => {
    const art = canvasTexture(640, 740, POSTERS[i]);
    const m = mesh(archPanel(9, 10), standard({ map: art, roughness: 0.85 }));
    m.position.set(x, 2.4, 46.06);
    m.castShadow = false;
    g.add(m);
  });

  // The portico. Its middle bay is the widest, so the way in and what is inside show from the plaza.
  const pz = 57, ph = 18;
  for (const x of [-25, -17, -9.2, 9.2, 17, 25]) column(P, x, 0, pz, { h: ph, r: 1.32, slot: 'stone', color: WHITE, cap: 'leaf', per: 4 });
  for (const x of [-25, 25]) P.box('stone', WHITE, 2.4, ph, 0.7, x, ph / 2, 46.3);
  const entab = (y, h, x, z0, z1, color = WHITE) => P.box('stone', color, x * 2, h, z1 - z0, 0, y + h / 2, (z0 + z1) / 2);
  for (const z of [pz]) { P.box('stone', WHITE, 53.4, 1.3, 2.6, 0, ph + 0.65, z); P.box('stone', WHITE, 53.2, 1.6, 2.4, 0, ph + 2.1, z); }
  for (const x of [-25.4, 25.4]) { P.box('stone', WHITE, 2.6, 1.3, 11, x, ph + 0.65, 51.6); P.box('stone', WHITE, 2.4, 1.6, 11, x, ph + 2.1, 51.6); }
  P.box('stone', 0xefe8d8, 50, 0.5, 11, 0, ph + 0.5, 51.5);
  for (let i = 0; i < 6; i++) P.add('stone', ribbon(rectSegs(-24 + i * 8 + 0.5, -16 + i * 8 - 0.5, 46.8, 55.4, ph + 0.24, true), [0, 1, 0], [[0, 0], [0.5, 0], [0.5, -0.24], [0.8, -0.24], [0.8, 0]].reverse()), WHITE);
  P.add('stone', ribbon(rectSegs(-26.6, 26.6, 46, pz + 1.2, ph + 2.9), [0, 1, 0], CORNICE_OUT), WHITE);
  entab(ph + 4.3, 0.3, 27.9, 46, pz + 2.5);
  const rise = 6.4, half = 28, py = ph + 4.6;
  {
    // The gable: a solid triangle, its raking cornice, and the mosaic set into the front.
    const s = new THREE.Shape(); s.moveTo(-half + 1.4, 0); s.lineTo(half - 1.4, 0); s.lineTo(0, rise - 0.3); s.closePath();
    const tri = new THREE.ExtrudeGeometry(s, { depth: 11, bevelEnabled: false }); tri.translate(0, py, 46);
    P.add('stone', tri, WHITE);
    const slope = Math.atan2(rise, half);
    for (const k of [-1, 1]) {
      const n = V(k * Math.sin(slope), Math.cos(slope), 0);
      const a = V(k * half, py, 46), b = V(0, py + rise, 46);
      // The roof slab and the moulded rake on its front edge.
      const len = a.distanceTo(b);
      const slab = feetBox(len + 0.5, 0.5, 12.6); slab.translate(-len / 2, 0.25, 0);
      slab.applyMatrix4(new THREE.Matrix4().makeRotationZ(k > 0 ? -slope : Math.PI + slope).setPosition(k * half, py, 52.4));
      if (k < 0) { // mirrored by turning, so its top is on the other side
        P.add('roof', feetBox(len + 0.5, 0.5, 12.6), 0x8f979c, { position: [(-half) / 2 + n.x * 0.25, py + rise / 2 + n.y * 0.25, 52.4], rotation: [0, 0, slope] });
      } else P.add('roof', slab, 0x8f979c);
      const at = (p) => V(p.x, p.y, pz + 2.1);
      P.add('stone', ribbon([{ a: at(a), b: at(b), ma: n, mb: V(0, 1 / Math.cos(slope), 0), na: n, nb: n }], [0, 0, 1], [[0.55, -1], [0.55, 0.9], [0.3, 0.9], [0.18, 0.6], [-0.1, 0.5], [-0.3, 0.2], [-0.62, 0.12], [-0.62, -0.9]]), WHITE);
    }
    const tw = (half - 3.4) * 2, th = rise * (tw / 2 / half);
    const face = new THREE.BufferGeometry();
    face.setAttribute('position', new THREE.Float32BufferAttribute([-tw / 2, 0, 0, tw / 2, 0, 0, 0, th, 0], 3));
    face.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    face.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
    const mos = pedimentMosaic(tw, th);
    const m = mesh(face, standard({ map: mos, roughness: 0.35, metalness: 0.1 }), 0, py + 0.35, pz + 0.06);
    m.castShadow = false; g.add(m);
    for (const [x, y] of [[-half + 0.6, py + 0.4], [half - 0.6, py + 0.4], [0, py + rise + 0.4]]) P.add('gold', acroterion(), GOLD, { position: [x, y, pz + 1.2] });
  }
  const name = mesh(new THREE.PlaneGeometry(46, 1.5), standard({ map: lettered('MUSEUM OF ART AND CULTURE', 46, 1.5, { ground: '#f0e9da' }), roughness: 0.8 }), 0, ph + 2.1, pz + 1.22);
  name.castShadow = false; g.add(name);

  // --- drum and dome -------------------------------------------------------------------------------
  const n = 16, rr = 19.2, y0 = 26.6, y1 = MUSEUM.dome.y;
  for (let i = 0; i < n; i++) {
    const a0 = ((i - 0.5) / n) * TAU, a1 = ((i + 0.5) / n) * TAU;
    const a = [CX + Math.sin(a0) * rr, CZ + Math.cos(a0) * rr], b = [CX + Math.sin(a1) * rr, CZ + Math.cos(a1) * rr];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const o = { at: L / 2, w: 4.2, sill: 27.8, top: 32, arch: true };
    wall(P, 'ashlar', WHITE, { a, b, t: 1, y0, y1, openings: [o] });
    const mid = ((i) / n) * TAU;
    P.add('glass', new THREE.PlaneGeometry(4.2, 4.2), 0xe8f4ff, { position: [CX + Math.sin(mid) * 18.85, 29.9, CZ + Math.cos(mid) * 18.85], rotation: [0, mid, 0] });
    P.box('iron', COPPER, 0.14, 4.1, 0.14, CX + Math.sin(mid) * 18.85, 29.85, CZ + Math.cos(mid) * 18.85, mid);
    P.box('stone', WHITE, 1.1, y1 - y0, 0.5, CX + Math.sin(a1) * 19.9, (y0 + y1) / 2, CZ + Math.cos(a1) * 19.9, a1);
  }
  P.add('stone', ribbon(ringSegs(CX, CZ, 19.6, y1 - 0.3), [0, 1, 0], CORNICE_OUT.map(([o, h]) => [o * 0.8, h * 0.8])), WHITE);
  P.add('trim', ribbon(ringSegs(CX, CZ, 18.75, y1 - 1, true), [0, 1, 0], CORNICE.map(([o, h]) => [o * 0.8, h])), WHITE);
  P.add('stone', lathe([[17.6, 0], [20.4, 0], [20.4, 0.5], [17.6, 0.5]], 48), WHITE, { position: [CX, y1 + 0.6, CZ] });
  const dr = MUSEUM.dome.r, dy = y1 + 0.9;
  const glass = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) { const a = (i / steps) * (Math.PI / 2) * 0.96; glass.push([Math.cos(a) * dr, Math.sin(a) * dr]); }
  const shell = new THREE.LatheGeometry(glass.map(([r, y]) => new THREE.Vector2(r, y)), 48);
  shell.translate(CX, dy, CZ);
  const rib = (a, w, count) => {
    const segs = [], nrm = V(Math.sin(a), 0, Math.cos(a)), side = V(Math.cos(a), 0, -Math.sin(a));
    const pt = (i) => { const q = (i / count) * (Math.PI / 2) * 0.96; return { p: V(CX, dy, CZ).addScaledVector(nrm, Math.cos(q) * dr).add(V(0, Math.sin(q) * dr, 0)), m: nrm.clone().multiplyScalar(Math.cos(q)).add(V(0, Math.sin(q), 0)) }; };
    for (let i = 0; i < count; i++) { const p = pt(i), q = pt(i + 1); segs.push({ a: p.p, b: q.p, ma: p.m, mb: q.m, na: p.m, nb: q.m }); }
    return ribbon(segs, side.toArray(), [[-0.3, -w], [-0.3, w], [0.22, w], [0.22, -w], [-0.3, -w]].reverse());
  };
  for (let i = 0; i < 32; i++) P.add('iron', rib((i / 32) * TAU, i % 2 ? 0.07 : 0.17, 14), COPPER);
  for (let k = 1; k < 8; k++) { const a = (k / 8) * (Math.PI / 2) * 0.96; P.add('iron', ribbon(ringSegs(CX, CZ, Math.cos(a) * dr, dy + Math.sin(a) * dr), [0, 1, 0], [[-0.16, -0.1], [0.14, -0.1], [0.14, 0.1], [-0.16, 0.1], [-0.16, -0.1]]), COPPER); }
  P.add('iron', lathe([[0, -0.5], [1.5, -0.4], [1.8, 0], [1.9, 0.4], [1.5, 0.7], [1.2, 2.6], [1.5, 2.9], [1.2, 3.3], [0.5, 4.2], [0.22, 4.8], [0, 4.8]], 24), COPPER, { position: [CX, dy + dr - 0.35, CZ] });
  P.add('gold', lathe([[0, 0], [0.24, 0.1], [0.62, 0.5], [0.74, 0.9], [0.62, 1.3], [0.2, 1.66], [0.09, 2], [0.05, 3.4], [0, 3.4]], 20), GOLD, { position: [CX, dy + dr + 4.3, CZ] });

  // --- the great hall ------------------------------------------------------------------------------
  // Written in plan as (x, -z) about the middle of the ring.
  const box = [[-25.4, -(44.2 - CZ)], [25.4, -(44.2 - CZ)], [25.4, CZ + 5.4], [-25.4, CZ + 5.4]];
  const cs = new THREE.Shape(box.map(([x, y]) => new THREE.Vector2(x, y)));
  const hole = new THREE.Path(); hole.absarc(0, 0, 18.7, 0, TAU, true); cs.holes.push(hole);
  const slab = new THREE.ExtrudeGeometry(cs, { depth: 1, bevelEnabled: false, curveSegments: 48 });
  slab.rotateX(-Math.PI / 2); slab.translate(CX, 26, CZ);
  P.add('trim', slab, 0xefe7d6);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU, x = CX + Math.sin(a) * ringR, z = CZ + Math.cos(a) * ringR;
    column(P, x, 0, z, { h: 22, r: 1.05, slot: 'marble', color: 0xd9896a, cap: 'leaf', capSlot: 'gold', capColor: GOLD, per: 4 });
  }
  const ringBeam = [[17.7, 0], [20.3, 0], [20.3, 4.1], [17.7, 4.1], [17.7, 0]];
  P.add('trim', new THREE.LatheGeometry(ringBeam.map(([r, y]) => new THREE.Vector2(r, y)), 64).toNonIndexed(), 0xf3ecdd, { position: [CX, 22, CZ] });
  P.add('trim', ribbon(ringSegs(CX, CZ, 17.7, 24.9, true, 64), [0, 1, 0], CORNICE), WHITE);
  P.add('trim', ribbon(ringSegs(CX, CZ, 17.7, 22, true, 64), [0, 1, 0], [[0, 0], [0.16, 0], [0.16, 0.5], [0.08, 0.6], [0, 0.6]]), WHITE);
  P.add('trim', ribbon(ringSegs(CX, CZ, 20.3, 24.9, false, 64), [0, 1, 0], CORNICE), WHITE);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU, q = lathe([[0, 0], [0.34, 0.02], [0.4, 0.1], [0.2, 0.16], [0.12, 0.24], [0, 0.26]], 10);
    P.add('gold', q.rotateX(Math.PI / 2).rotateY(a + Math.PI).translate(CX + Math.sin(a) * 17.66, 23.7, CZ + Math.cos(a) * 17.66), GOLD);
  }

  finishRoom(P, R.hall, {
    y1: 26, paint: PAINT.hall, paintSlot: 'paint:hall', dado: { h: 3.4, color: 0xb98a5e, slot: 'marble' }, rail: RAIL, railY: 3.3,
    openings: { S: [D.front], W: [D.west], N: [D.north], E: [{ at: 19, w: 9, top: 12, arch: true }] }, cornice: null,
  });
  // The arch with no way through it, where the long clock stands.
  { const s = archPanel(9, 12); s.rotateY(-Math.PI / 2); s.translate(25.14, 0, 19); P.add('paint:music', s, PAINT.music); }

  // --- the galleries -------------------------------------------------------------------------------
  const room = (k, y1, dado, openings, more) => finishRoom(P, R[k], { y1, paint: PAINT[k], paintSlot: `paint:${k}`, dado: { h: 3, slot: 'wood', ...dado }, rail: RAIL, railY: 2.95, openings, ...more });
  room('paintings', 17, { color: 0x7a4a30 }, { E: [D.west], N: [D.paintings] });
  room('ancient', 17, { color: 0xa8653f, slot: 'dado' }, { S: [D.paintings], E: [D.ancient] });
  room('knights', 21, { h: 5, color: 0x8a5a38 }, { W: [D.ancient], E: [D.knights], S: [D.north], N: [{ ...MUSEUM.window }] }, { trim: 0x7a5234, trimSlot: 'oak', railY: 4.95 });
  room('asia', 17, { color: 0x6b4630 }, { W: [D.knights], S: [D.asia] });
  room('music', 17, { color: 0xf2ece0, slot: 'dado' }, { N: [D.asia], S: [D.music] });
  room('studio', 17, { color: 0x9cc4b8, slot: 'dado' }, { N: [D.music], S: [...win] });

  // What each room's walls are painted with.
  const wallsOf = (k) => roomFaces(R[k]);
  { const f = wallsOf('ancient'), t = friezeTexture(); g.add(mural(t, f.N, f.N.L / 2, 11.4, f.N.L - 0.4, 3.9)); }
  { const f = wallsOf('music'); g.add(mural(tuneTexture(), f.W, f.W.L / 2, 10.6, f.W.L - 0.4, (f.W.L - 0.4) * (480 / 4096) * 1.12)); }
  heraldry(P, wallsOf('knights'), [
    { side: 'N', at: -13.4, y: 18.6, kind: 'banner', a: 0xb3262e, b: 0xf0c040 }, { side: 'N', at: 13.4, y: 18.6, kind: 'banner', a: 0x1f4f9a, b: 0xf4efe0 },
    { side: 'N', at: -20.6, y: 11.6, kind: 'chevron', a: 0x2c7a45, b: 0xf4efe0 }, { side: 'N', at: 20.6, y: 11.6, kind: 'cross', a: 0xf4efe0, b: 0xb3262e },
    { side: 'W', at: -38.4, y: 12, kind: 'star', a: 0x1f4f9a, b: 0xf0c040 }, { side: 'W', at: -13.4, y: 12, kind: 'bars', a: 0xf0c040, b: 0x23211f },
    { side: 'E', at: -38.4, y: 12, kind: 'cross', a: 0xb3262e, b: 0xf0c040 }, { side: 'E', at: -13.4, y: 12, kind: 'chevron', a: 0x23211f, b: 0xf0c040 },
  ]);

  const lid = { gold: GOLD };
  cofferedCeiling(P, R.paintings, 17, { nx: 6, nz: 5, ...lid, open: (i, j) => i > 0 && i < 5 && j > 0 && j < 4 && !(i === 0) });
  cofferedCeiling(P, R.ancient, 17, { nx: 6, nz: 5, ...lid, open: (i, j) => i > 1 && i < 4 && j > 0 && j < 4 });
  cofferedCeiling(P, R.knights, 21, { nx: 6, nz: 4, slot: 'oak', panelSlot: 'oak', color: 0x85593a, panel: 0x6b452b, deep: 1.4, beam: 1.1 });
  cofferedCeiling(P, R.asia, 17, { nx: 6, nz: 4, ...lid, open: (i, j) => i > 1 && i < 4 && (j === 1 || j === 2) });
  cofferedCeiling(P, R.music, 17, { nx: 6, nz: 4, ...lid, open: (i, j) => i > 0 && i < 3 && (j === 1 || j === 2) });
  cofferedCeiling(P, R.studio, 17, { nx: 6, nz: 3, open: (i) => i > 0 && i < 5 });
  P.box('roof', 0x7d8288, 51, 0.4, 37.6, 0, 23.4, -25.4);

  // The knights' window, and glazing in the studio's.
  {
    const o = MUSEUM.window;
    const sg = stainedGlass(o);
    const m = mesh(archPanel(o.w, o.top - o.sill), standard({ map: sg, emissiveMap: sg, emissive: 0xffffff, emissiveIntensity: 0.95, roughness: 0.3 }), 0, o.sill, -43.93);
    m.castShadow = false; g.add(m);
    // Panes and bars of the two studio windows.
    for (const w of win) if (w.sill) {
      const p = archPanel(w.w, w.top - w.sill); p.translate(w.at, w.sill, 45);
      P.add('glass', p, 0xe8f4ff);
      for (const k of [-1.5, 1.5]) P.box('trim', WHITE, 0.16, w.top - w.sill - 1.2, 0.3, w.at + k, (w.top + w.sill) / 2 - 0.6, 45);
      for (const y of [4.6, 6.8, 9]) P.box('trim', WHITE, w.w, 0.16, 0.3, w.at, y, 45);
    }
  }

  // --- floors --------------------------------------------------------------------------------------
  const F = MUSEUM.floor;
  const hallFloor = mesh(new THREE.PlaneGeometry(50.4, 49.2), null); hallFloor.geometry.rotateX(-Math.PI / 2);
  { // drawn for a square of 50.4ft, centred on the ring
    const uv = hallFloor.geometry.attributes.uv, p = hallFloor.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 50.4 + 0.5, -(p.getZ(i) + 0.4) / 50.4 + 0.5);
    const sun = sunburstFloor(2048, 50.4);
    hallFloor.material = standard({ map: sun, roughness: 0.32, metalness: 0.02 });
    hallFloor.position.set(0, F, 19.4); hallFloor.castShadow = false; g.add(hallFloor);
  }
  const lay = (slot, color, r, pad = 0) => P.box(slot, color, r.x1 - r.x0 + pad, 0.1, r.z1 - r.z0 + pad, (r.x0 + r.x1) / 2, F - 0.05, (r.z0 + r.z1) / 2);
  for (const k of ['paintings', 'asia', 'music', 'studio']) lay('floor', { paintings: 0xb98a5c, asia: 0x8a6242, music: 0xa8764a, studio: 0xc9a878 }[k], R[k]);
  lay('flags', 0xd9c7a4, R.ancient); lay('flags', 0xa9a196, R.knights);
  // Thresholds, the portico and the way out.
  P.box('flags', 0xcfc6b4, 14, 0.1, 2.4, 0, F - 0.05, 45); P.box('flags', 0xcfc6b4, 9, 0.1, 2.4, D.exit.at, F - 0.05, 45);
  P.box('flags', 0xcfc6b4, 1.8, 0.1, 11, -26, F - 0.05, 19); P.box('flags', 0xcfc6b4, 12, 0.1, 1.8, 0, F - 0.05, -6);
  for (const x of [-26, 26]) P.box('flags', 0xcfc6b4, 1.8, 0.1, 10, x, F - 0.05, -26);
  P.box('flags', 0xcfc6b4, 10, 0.1, 1.8, -56, F - 0.05, 0); P.box('flags', 0xcfc6b4, 10, 0.1, 1.8, 62, F - 0.05, -12); P.box('flags', 0xcfc6b4, 10, 0.1, 1.8, 64, F - 0.05, 18);
  P.box('flags', 0xd8cfbd, 58, 0.1, 14, 0, F - 0.05, 53);

  // --- lamps ---------------------------------------------------------------------------------------
  // The light in a room is the sky through its ceiling; these say where the warmth comes from.
  const lampAt = [[-50, 22], [-50, -24], [0, -24], [50, -28], [44, 4]];
  lampAt.forEach(([x, z], i) => {
    const y = i === 2 ? 14 : 12.6, h = i === 2 ? 21 : 17;
    pendant(P, x, y, z, h);
    if (i < lights) { const l = new THREE.PointLight(0xffd9a0, 90, 46, 2); l.position.set(x, y - 0.8, z); g.add(l); }
  });

  // --- meshes --------------------------------------------------------------------------------------
  const ash = ashlarTexture(21);
  g.add(P.mesh('ashlar', { map: ash, bumpMap: ash, bumpScale: 1.4, roughness: 0.9 }));
  g.add(P.mesh('stone', { roughness: 0.72, bumpMap: grainTexture(22), bumpScale: 0.5 }));
  g.add(P.mesh('roof', { roughness: 0.8 }));
  g.add(P.mesh('iron', { roughness: 0.55, metalness: 0.25 }));
  // No light reaches an indoor wall but the sky's, so each paint carries a little of its own colour.
  const lit = (slot, params, own, k) => g.add(P.mesh(slot, { ...params, emissive: own, emissiveMap: params.map || null, emissiveIntensity: k }, { shadow: false }));
  for (const k of Object.keys(PAINT)) lit(`paint:${k}`, { map: k === 'knights' ? ash : damaskTexture(23), roughness: 0.92 }, PAINT[k], 0.34);
  lit('trim', { roughness: 0.7 }, 0xfff0d8, 0.12);
  lit('dado', { roughness: 0.6 }, 0xb08c70, 0.15);
  const marble = marbleTexture(24);
  g.add(P.mesh('marble', { map: marble, roughness: 0.3 }));
  lit('gold', { roughness: 0.35, metalness: 0.45 }, 0xc08a30, 0.22);
  const wood = woodGrainTexture(25, { feet: 6, boards: 4 });
  lit('wood', { map: wood, bumpMap: wood, bumpScale: 0.8, roughness: 0.5 }, 0x7a4c30, 0.3);
  lit('cloth', { roughness: 0.9, side: THREE.DoubleSide }, 0x8a5a48, 0.14);
  lit('oak', { roughness: 0.6 }, 0x7a4c30, 0.3);
  const herring = herringboneTexture(26);
  lit('floor', { map: herring, bumpMap: herring, bumpScale: 0.5, roughness: 0.45 }, 0x9a6a44, 0.16);
  const flags = ashlarTexture(27, { feet: 6, courses: 3, joint: 0.5, amount: 0.14 });
  g.add(P.mesh('flags', { map: flags, bumpMap: flags, bumpScale: 1, roughness: 0.8 }, { shadow: false }));
  g.add(P.mesh('glow', { emissive: 0xffd9a0, emissiveIntensity: 1.5, roughness: 0.5 }, { shadow: false }));
  const pane = P.mesh('glass', { transparent: true, opacity: 0.2, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }, { shadow: false, receive: false });
  g.add(pane);
  const dome = mesh(shell, standard({ color: 0xcfe8f4, transparent: true, opacity: 0.24, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }));
  dome.castShadow = false; dome.receiveShadow = false;
  g.add(dome);
  return g;
}

function urn() {
  return lathe([[0, 0], [0.62, 0], [0.62, 0.2], [0.44, 0.3], [0.22, 0.5], [0.26, 0.7], [0.6, 1.0], [0.82, 1.5], [0.86, 1.9], [0.7, 2.1], [0.78, 2.24], [0.56, 2.4], [0.3, 2.62], [0.14, 2.9], [0, 2.96]], 18);
}

function acroterion() {
  return lathe([[0, 0], [0.7, 0], [0.74, 0.3], [0.4, 0.5], [0.3, 0.8], [0.66, 1.3], [0.72, 1.7], [0.4, 2.3], [0.12, 2.8], [0, 3]], 16);
}

// A brass ring of opal globes on a rod.
function pendant(P, x, y, z, ceiling) {
  P.add('gold', lathe([[0, 0], [0.05, 0], [0.05, ceiling - y + 0.6], [0, ceiling - y + 0.6]], 8), 0xb98a3e, { position: [x, y, z] });
  P.add('gold', lathe([[0, 0], [0.5, 0.06], [0.62, 0.24], [0.3, 0.4], [0, 0.42]], 16), 0xb98a3e, { position: [x, ceiling + 0.62, z], rotation: [0, 0, 0] });
  P.add('gold', ribbon(ringSegs(x, z, 2.1, y, false, 28), [0, 1, 0], [[-0.09, -0.09], [0.09, -0.09], [0.09, 0.09], [-0.09, 0.09], [-0.09, -0.09]]), 0xb98a3e);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, px = x + Math.sin(a) * 2.1, pz = z + Math.cos(a) * 2.1;
    P.box('gold', 0xb98a3e, 0.07, 0.07, 2.1, x + Math.sin(a) * 1.05, y, z + Math.cos(a) * 1.05, a);
    P.add('gold', lathe([[0, 0], [0.2, 0], [0.22, 0.12], [0.1, 0.2], [0, 0.2]], 10), 0xb98a3e, { position: [px, y + 0.06, pz] });
    P.add('glow', new THREE.SphereGeometry(0.36, 14, 10), 0xfff1d6, { position: [px, y + 0.54, pz] });
  }
}

// What is on: three posters for the blind arches of the front.
const POSTERS = [
  (ctx, W, H) => { // a jar
    ctx.fillStyle = '#e4a23a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d2822a'; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(W / 2, H * 0.52); const a = (i / 12) * TAU; ctx.arc(W / 2, H * 0.52, W, a, a + TAU / 24); ctx.fill(); }
    ctx.save(); ctx.translate(W / 2, H * 0.8); const u = H / 620;
    ctx.fillStyle = '#26201d'; ctx.strokeStyle = '#26201d'; ctx.lineWidth = 22 * u;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 40 * u, -330 * u); ctx.bezierCurveTo(s * 150 * u, -350 * u, s * 160 * u, -240 * u, s * 118 * u, -210 * u); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-60 * u, 0); ctx.lineTo(60 * u, 0); ctx.lineTo(44 * u, -34 * u); ctx.bezierCurveTo(190 * u, -130 * u, 150 * u, -270 * u, 46 * u, -296 * u); ctx.lineTo(60 * u, -362 * u); ctx.lineTo(-60 * u, -362 * u); ctx.lineTo(-46 * u, -296 * u); ctx.bezierCurveTo(-150 * u, -270 * u, -190 * u, -130 * u, -44 * u, -34 * u); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#d5632b'; ctx.fillRect(-200 * u, -238 * u, 400 * u, 96 * u); ctx.fillStyle = '#26201d'; for (let i = -6; i < 7; i++) { ctx.fillRect(i * 28 * u, -226 * u, 16 * u, 6 * u); ctx.fillRect(i * 28 * u, -160 * u, 16 * u, 6 * u); }
    for (let i = -2; i < 3; i++) { ctx.beginPath(); ctx.ellipse(i * 62 * u, -192 * u, 20 * u, 11 * u, 0, 0, 7); ctx.fill(); ctx.fillRect(i * 62 * u + 12 * u, -214 * u, 8 * u, 24 * u); for (const k of [-13, -5, 6, 14]) ctx.fillRect((i * 62 + k) * u, -188 * u, 4 * u, 26 * u); }
    ctx.restore(); ctx.restore();
    poster(ctx, W, H, 'ANCIENT', 'WORLDS', '#26201d');
  },
  (ctx, W, H) => { // a helmet
    ctx.fillStyle = '#1f4f7a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c8303a'; ctx.beginPath(); ctx.arc(W / 2, H * 0.5, W * 0.4, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(W / 2, H * 0.5); const u = W / 520;
    ctx.fillStyle = '#c9d2da'; ctx.beginPath(); ctx.moveTo(-104 * u, 130 * u); ctx.lineTo(-104 * u, -20 * u); ctx.bezierCurveTo(-104 * u, -170 * u, 104 * u, -170 * u, 104 * u, -20 * u); ctx.lineTo(104 * u, 130 * u); ctx.lineTo(0, 176 * u); ctx.fill();
    ctx.fillStyle = '#eef3f6'; ctx.beginPath(); ctx.moveTo(-104 * u, -20 * u); ctx.bezierCurveTo(-104 * u, -170 * u, 0, -140 * u, 0, -136 * u); ctx.lineTo(0, 176 * u); ctx.lineTo(-104 * u, 130 * u); ctx.fill();
    ctx.fillStyle = '#1b2229'; ctx.fillRect(-92 * u, -22 * u, 184 * u, 20 * u); ctx.fillStyle = '#8b98a3'; ctx.fillRect(-5 * u, -130 * u, 10 * u, 300 * u);
    ctx.fillStyle = '#1b2229'; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * (28 + (i % 2) * 18) * u, (36 + i * 26) * u, 6 * u, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#f0b53c'; ctx.beginPath(); ctx.moveTo(-6 * u, -136 * u); ctx.bezierCurveTo(-30 * u, -240 * u, 130 * u, -230 * u, 150 * u, -110 * u); ctx.bezierCurveTo(110 * u, -170 * u, 50 * u, -170 * u, 6 * u, -128 * u); ctx.fill();
    ctx.restore();
    poster(ctx, W, H, 'KNIGHTS &', 'SAMURAI', '#fff3d6');
  },
  (ctx, W, H) => { // a night sky
    ctx.fillStyle = '#14305c'; ctx.fillRect(0, 0, W, H); const rng = seededRandom(9);
    for (let i = 0; i < 900; i++) { const x = rng() * W, y = rng() * H, a = Math.sin(x / 90) * 1.4 + Math.cos(y / 80) * 1.2; ctx.strokeStyle = ['#2b5ea8', '#5c94d6', '#1d4480', '#a9cdef'][Math.floor(rng() * 4)]; ctx.globalAlpha = 0.6; ctx.lineWidth = 4 + rng() * 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (const [x, y, r] of [[0.3, 0.32, 62], [0.72, 0.42, 44], [0.46, 0.56, 34], [0.78, 0.22, 26]]) for (let k = 5; k > 0; k--) { ctx.strokeStyle = ['#fff6c8', '#ffe27a', '#f4c542', '#e8b23a', '#7fa7dd'][k - 1]; ctx.lineWidth = r * 0.17; ctx.setLineDash([r * 0.3, r * 0.12]); ctx.beginPath(); ctx.arc(x * W, y * H, (r * k) / 5, 0, 7); ctx.stroke(); }
    ctx.setLineDash([]);
    poster(ctx, W, H, 'SIX WAYS', 'TO PAINT', '#ffe9a8');
  },
];

function poster(ctx, W, H, a, b, ink) {
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = `700 ${H * 0.074}px Georgia, serif`;
  ctx.fillText(a, W / 2, H * 0.885); ctx.fillText(b, W / 2, H * 0.963);
}
