// The Library's building: a brick front with a great round-headed window over it, an entrance hall, a
// vaulted reading room eighty feet long with books up both sides, and five rooms round it in a ring.
//
// THE SUN COMES IN THROUGH THE WEST CLERESTORY. The rooms beside the reading room are roofed at 17ft and
// its windows start at 21, so the light clears them and lands on the tables.
import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom } from '../../PropKit.js';
import { tube, outward } from '../../models/ModelKit.js';
import {
  Parts, V, TAU, wall, finishRoom, roomFaces, frameOf, caseOpening, cofferedCeiling, column, ribbon, rectSegs, ringSegs, feetBox, chamferBox, archPanel, lathe, grey,
  ashlarTexture, damaskTexture, herringboneTexture, woodGrainTexture, grainTexture, marbleTexture, feetTexture, CORNICE_OUT, CORNICE, RAIL,
} from './HallKit.js';
import { Library, bookcase } from './Books.js';

export const LIBRARY = {
  floor: 0.06, front: 63, back: -73, halfW: 74, gallery: 9.6,
  rooms: {
    entry: { x0: -31, x1: 31, z0: 36.8, z1: 61, h: 18 },
    reading: { x0: -31, x1: 31, z0: -43.2, z1: 35.2, h: 34 },
    writing: { x0: -31, x1: 31, z0: -71, z1: -44.8, h: 17 },
    story: { x0: -72, x1: -32.6, z0: -31.2, z1: 11, h: 16 },
    maps: { x0: -72, x1: -32.6, z0: -71, z1: -32.8, h: 16 },
    find: { x0: 32.6, x1: 72, z0: -71, z1: -32.8, h: 16 },
    science: { x0: 32.6, x1: 72, z0: -31.2, z1: 11, h: 16 },
  },
  doors: {
    front: { at: 0, w: 13, top: 15.6, arch: true },
    reading: { at: 0, w: 13, top: 14.6, arch: true },
    story: { at: -10, w: 10, top: 8.9 },
    writing: { at: 0, w: 10, top: 10.5 },
    maps: { at: -52, w: 10, top: 11 },
    writingW: { at: -58, w: 10, top: 11 },
    find: { at: -58, w: 10, top: 11 },
    science: { at: 52, w: 10, top: 11 },
    exit: { at: 52, w: 9, top: 12, arch: true },
  },
};

const PAINT = { entry: 0xe3b98a, reading: 0xe8dcc0, writing: 0xd8b88a, story: 0xf2c65a, maps: 0x4f7f9c, find: 0xf0e8d6, science: 0x6f9a7a };
const BRICK = 0xcf8465, STONE = 0xefe5cf, OAK = 0xa36a3c, GOLD = 0xd2a243, COPPER = 0x8fb8aa;

function brickTexture(seed) {
  return feetTexture(512, 4, (ctx, w, h) => {
    const rng = seededRandom(seed), rows = 16, bh = h / rows, bw = w / 6;
    ctx.fillStyle = grey(210); ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let i = 0; i < 6; i++) {
      const x = i * bw + (r % 2 ? bw / 2 : 0), v = 196 + rng() * 59, c = `rgb(${v},${v * (0.93 + rng() * 0.07)},${v * (0.9 + rng() * 0.1)})`;
      for (const dx of [0, -w]) { ctx.fillStyle = c; ctx.fillRect(x + dx + 1.5, r * bh + 1.5, bw - 3, bh - 3); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x + dx + 1.5, r * bh + bh - 5, bw - 3, 3); }
    }
    for (let i = 0; i < 2600; i++) { ctx.fillStyle = grey(rng() > 0.5 ? 255 : 90, 0.14); ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2); }
  });
}

// Standing seams, for the copper roof: one tile is one 2ft pan.
const seamTexture = () => feetTexture(128, 2, (ctx, w, h) => {
  ctx.fillStyle = grey(232); ctx.fillRect(0, 0, w, h); ctx.fillStyle = grey(150); ctx.fillRect(0, 0, 5, h); ctx.fillStyle = grey(255); ctx.fillRect(5, 0, 6, h);
  const rng = seededRandom(3); for (let i = 0; i < 60; i++) { ctx.fillStyle = grey(200 + rng() * 55, 0.2); ctx.fillRect(rng() * w, 0, 2 + rng() * 8, h); }
});

// One coffer of the vault: deep blue, moulded and gilded, with a star in the middle.
function cofferTexture() {
  return feetTexture(512, 5, (ctx, w) => {
    ctx.fillStyle = '#efe3c6'; ctx.fillRect(0, 0, w, w);
    const sq = (i, f) => { ctx.fillStyle = f; ctx.fillRect(i, i, w - i * 2, w - i * 2); };
    sq(44, '#b98a3a'); sq(54, '#f4ead0'); sq(76, '#c9b78e'); sq(82, '#f0e4c6'); sq(100, '#b98a3a'); sq(108, '#1f4a72');
    const g = ctx.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w * 0.4); g.addColorStop(0, 'rgba(90,150,190,0.7)'); g.addColorStop(1, 'rgba(10,30,60,0.35)'); ctx.fillStyle = g; ctx.fillRect(108, 108, w - 216, w - 216);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(54, 54, w - 108, 9); ctx.fillRect(108, 108, w - 216, 16); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(54, w - 62, w - 108, 7);
    ctx.save(); ctx.translate(w / 2, w / 2); for (const [n, R, r, f] of [[8, 96, 40, '#a87824'], [8, 86, 34, '#f2c860']]) { ctx.fillStyle = f; ctx.beginPath(); for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * TAU, q = k % 2 ? r : R; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); ctx.fill(); } ctx.fillStyle = '#a87824'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill(); ctx.restore();
  });
}

// The lunette at the end of the reading room: an open book with everything that is in books coming out.
function storyLunette(R, base) {
  const W = 2048, H = Math.round((W * R[1]) / R[0]);
  return canvasTexture(W, H, (ctx) => {
    const rng = seededRandom(55), cx = W / 2, by = H - base;
    const g = ctx.createRadialGradient(cx, by, 40, cx, by, W * 0.62);
    g.addColorStop(0, '#fff2c0'); g.addColorStop(0.16, '#f7c667'); g.addColorStop(0.36, '#d9764a'); g.addColorStop(0.6, '#5a3f7c'); g.addColorStop(1, '#182a5a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const a = Math.PI + ((i + 0.5) / 26) * Math.PI; ctx.fillStyle = `rgba(255,236,170,${i % 2 ? 0.13 : 0.05})`; ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx + Math.cos(a - 0.05) * W, by + Math.sin(a - 0.05) * W); ctx.lineTo(cx + Math.cos(a + 0.05) * W, by + Math.sin(a + 0.05) * W); ctx.fill(); }
    const star = (x, y, r, f = '#fff3c0') => { ctx.fillStyle = f; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k / 10) * TAU, q = k % 2 ? r * 0.42 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.fill(); };
    for (let i = 0; i < 130; i++) { const a = Math.PI + rng() * Math.PI, q = W * (0.28 + rng() * 0.26); star(cx + Math.cos(a) * q, by + Math.sin(a) * q, 3 + rng() ** 3 * 19); }
    const cloud = (x, y, s, f) => { ctx.fillStyle = f; for (const [dx, dy, r] of [[-70, 6, 34], [-34, -14, 46], [14, -22, 54], [62, -4, 40], [96, 10, 26]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7); ctx.fill(); } ctx.fillRect(x - 92 * s, y + 4 * s, 206 * s, 28 * s); };
    cloud(cx - 560, by - 470, 1.1, 'rgba(255,225,200,0.5)'); cloud(cx + 470, by - 640, 1, 'rgba(255,225,200,0.42)'); cloud(cx + 700, by - 290, 1.2, 'rgba(255,215,180,0.55)');
    const at = (x, y, s, r, f) => { ctx.save(); ctx.translate(cx + x, by + y); ctx.rotate(r); ctx.scale(s, s); f(); ctx.restore(); };
    const P = (pts, f) => { ctx.fillStyle = f; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
    at(-590, -250, 1.5, -0.1, () => { // a ship on its own wave
      ctx.fillStyle = '#1f6f9a'; ctx.beginPath(); ctx.moveTo(-190, 100); ctx.bezierCurveTo(-120, 20, -60, 80, 0, 56); ctx.bezierCurveTo(70, 26, 120, 86, 190, 60); ctx.bezierCurveTo(170, 150, -150, 160, -190, 100); ctx.fill(); ctx.strokeStyle = '#d6f0f6'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-190, 100); ctx.bezierCurveTo(-120, 20, -60, 80, 0, 56); ctx.bezierCurveTo(70, 26, 120, 86, 190, 60); ctx.stroke();
      P([[-110, 12], [118, 0], [96, 62], [-84, 66]], '#6b3a22'); P([[-110, 12], [118, 0], [114, 12], [-106, 24]], '#d9a441'); ctx.fillStyle = '#4a2a18'; for (const x of [-52, 12, 70]) ctx.fillRect(x - 3, -150, 7, 160);
      for (const [x, w] of [[-52, 40], [12, 52], [70, 34]]) for (const [y, h] of [[-142, 56], [-78, 66]]) { ctx.fillStyle = '#fbf1d8'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w, y); ctx.quadraticCurveTo(x + w + 18, y + h / 2, x + w, y + h); ctx.lineTo(x - w, y + h); ctx.quadraticCurveTo(x - w + 18, y + h / 2, x - w, y); ctx.fill(); } P([[70, -156], [112, -146], [70, -134]], '#c8303a'); });
    at(-270, -560, 1.25, 0.16, () => { // a hot-air balloon
      ['#c8303a', '#f4c542', '#c8303a', '#f4c542', '#c8303a'].forEach((f, i) => { ctx.fillStyle = f; ctx.beginPath(); ctx.ellipse(0, -60, 100 - i * 24, 116, 0, 0, 7); ctx.fill(); }); P([[-60, 28], [60, 28], [26, 74], [-26, 74]], '#c8303a'); ctx.strokeStyle = '#4a2a18'; ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 26, 74); ctx.lineTo(s * 18, 108); ctx.stroke(); } P([[-24, 108], [24, 108], [19, 142], [-19, 142]], '#8a5a2c'); });
    at(265, -520, 1.4, 0.5, () => { // a rocket
      ctx.fillStyle = '#f6f3ea'; ctx.beginPath(); ctx.moveTo(0, -150); ctx.bezierCurveTo(56, -96, 50, 30, 34, 70); ctx.lineTo(-34, 70); ctx.bezierCurveTo(-50, 30, -56, -96, 0, -150); ctx.fill(); ctx.fillStyle = '#c8303a'; ctx.beginPath(); ctx.moveTo(0, -150); ctx.bezierCurveTo(26, -124, 36, -100, 40, -78); ctx.lineTo(-40, -78); ctx.bezierCurveTo(-36, -100, -26, -124, 0, -150); ctx.fill(); for (const s of [-1, 1]) P([[s * 42, 10], [s * 88, 78], [s * 30, 64]], '#c8303a'); ctx.fillStyle = '#2f86b8'; ctx.beginPath(); ctx.arc(0, -30, 21, 0, 7); ctx.fill(); ctx.strokeStyle = '#d2a243'; ctx.lineWidth = 7; ctx.stroke(); P([[-22, 74], [22, 74], [0, 170]], '#f4a62a'); P([[-11, 74], [11, 74], [0, 126]], '#fff0a8'); });
    at(600, -270, 1.7, 0.08, () => { // a whale
      ctx.fillStyle = '#2a5d8c'; ctx.beginPath(); ctx.moveTo(-140, 6); ctx.bezierCurveTo(-130, -74, 20, -84, 90, -20); ctx.bezierCurveTo(116, 0, 132, -26, 128, -62); ctx.bezierCurveTo(146, -48, 160, -48, 184, -64); ctx.bezierCurveTo(180, -20, 154, 26, 108, 34); ctx.bezierCurveTo(40, 80, -130, 80, -140, 6); ctx.fill(); ctx.fillStyle = '#dcebf0'; ctx.beginPath(); ctx.moveTo(-138, 18); ctx.bezierCurveTo(-90, 30, -10, 34, 50, 48); ctx.bezierCurveTo(-20, 76, -128, 72, -138, 18); ctx.fill(); ctx.fillStyle = '#0f2136'; ctx.beginPath(); ctx.arc(-86, -8, 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#cfeaf6'; ctx.lineWidth = 9; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-50, -70); ctx.bezierCurveTo(-50, -116, -50 + s * 40, -126, -50 + s * 52, -92); ctx.stroke(); } });
    at(10, -690, 1.35, 0, () => { // the moon with a castle on a cloud under it
      ctx.fillStyle = '#fff0b8'; ctx.beginPath(); ctx.arc(-8, -92, 62, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(190,150,80,0.35)'; for (const [x, y, r] of [[-30, -104, 13], [10, -74, 17], [14, -120, 9]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#7a5a9c'; ctx.fillRect(-60, 6, 120, 74); for (const [x, y, w, h] of [[-78, -26, 32, 106], [46, -26, 32, 106], [-20, -52, 40, 130]]) { ctx.fillStyle = '#8f6cb4'; ctx.fillRect(x, y, w, h); P([[x - 7, y], [x + w + 7, y], [x + w / 2, y - 46]], '#c8303a'); ctx.fillStyle = '#ffe08a'; ctx.fillRect(x + w / 2 - 5, y + 22, 10, 18); } ctx.fillStyle = '#4a2f66'; ctx.beginPath(); ctx.arc(0, 60, 15, Math.PI, 0); ctx.lineTo(15, 80); ctx.lineTo(-15, 80); ctx.fill(); });
    cloud(cx - 4, by - 560, 1.35, '#fbeadf');
    at(-880, -110, 1.1, 0, () => { P([[-60, 90], [0, -90], [60, 90]], '#2f7d5b'); P([[-46, 20], [0, -130], [46, 20]], '#3a946c'); }); at(880, -100, 1.1, 0, () => { P([[-60, 90], [0, -90], [60, 90]], '#2f7d5b'); P([[-46, 20], [0, -130], [46, 20]], '#3a946c'); });
    for (const [x, y, s] of [[-420, -400, 1], [-360, -440, 0.8], [430, -420, 0.9], [90, -430, 0.8], [-90, -400, 1]]) { ctx.strokeStyle = '#3a2a4c'; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.moveTo(cx + x - 28 * s, by + y - 10 * s); ctx.quadraticCurveTo(cx + x - 10 * s, by + y - 20 * s, cx + x, by + y); ctx.quadraticCurveTo(cx + x + 10 * s, by + y - 20 * s, cx + x + 28 * s, by + y - 10 * s); ctx.stroke(); }
    // Pages drifting up, then the book itself.
    for (let i = 0; i < 12; i++) { const a = -1.57 + (rng() - 0.5) * 1.5, q = 130 + rng() * 300; ctx.save(); ctx.translate(cx + Math.cos(a) * q, by - 40 + Math.sin(a) * q * 0.9); ctx.rotate(rng() * 2 - 1); ctx.fillStyle = '#fffaf0'; ctx.fillRect(-22, -30, 44, 60); ctx.fillStyle = 'rgba(80,60,40,0.4)'; for (let k = 0; k < 6; k++) ctx.fillRect(-15, -22 + k * 8, 30, 2.5); ctx.restore(); }
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(cx, by); ctx.scale(s, 1);
      ctx.fillStyle = '#7d2230'; ctx.beginPath(); ctx.moveTo(0, 44); ctx.bezierCurveTo(110, -20, 240, -4, 380, 26); ctx.lineTo(386, 76); ctx.bezierCurveTo(240, 40, 110, 40, 0, 84); ctx.fill();
      for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? '#e6d9bc' : '#fffaf0'; ctx.beginPath(); ctx.moveTo(0, 30 - k * 6); ctx.bezierCurveTo(90, -56 - k * 7, 230, -40 - k * 8, 362 - k * 8, 6 - k * 9); ctx.lineTo(366 - k * 8, 38 - k * 5); ctx.bezierCurveTo(230, 4, 90, 0, 0, 62 - k * 4); ctx.fill(); }
      ctx.strokeStyle = 'rgba(70,50,35,0.4)'; ctx.lineWidth = 4; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(50, -16 + k * 15 - 14); ctx.bezierCurveTo(130, -62 + k * 15, 220, -62 + k * 14, 312, -34 + k * 12); ctx.stroke(); }
      ctx.restore();
    }
  });
}

// Capitals cut in stone, spaced to fill their panel.
function lettering(text, w, h, { ground = '#efe5cf', ink = '#5a3a1e', font = 'Georgia, "Times New Roman", serif' } = {}) {
  return canvasTexture(2048, Math.round((2048 * h) / w), (ctx, W, H) => {
    ctx.fillStyle = ground; ctx.fillRect(0, 0, W, H); ctx.textBaseline = 'middle';
    let f = H * 0.7, gap = 0; const measure = () => { ctx.font = `700 ${f}px ${font}`; gap = f * 0.16; let t = -gap; for (const c of text) t += ctx.measureText(c).width + gap; return t; };
    let t = measure(); while (t > W * 0.94) { f *= 0.97; t = measure(); }
    let x = W / 2 - t / 2; for (const c of text) { ctx.fillStyle = 'rgba(255,255,245,0.8)'; ctx.fillText(c, x + 2, H * 0.54 + 3); ctx.fillStyle = ink; ctx.fillText(c, x, H * 0.54); x += ctx.measureText(c).width + gap; }
  });
}

const vaultY = (() => { const half = 31, rise = 11, R = (half * half + rise * rise) / (2 * rise); return { R, half, rise, y: (x) => 34 + rise - (R - Math.sqrt(R * R - x * x)) }; })();

export function libraryBuilding({ lights = 6 } = {}) {
  const { rooms: R, doors: D, gallery: GY, floor: F } = LIBRARY;
  const P = new Parts(), B = new Library(), DB = new Library(), g = group();

  // --- walls ---------------------------------------------------------------------------------------
  const frontWin = [-20.5, 20.5].map((at) => ({ at, w: 8.4, sill: 3, top: 14.6, arch: true }));
  const wingWin = { w: [{ at: -63, w: 8, sill: 3, top: 12.4, arch: true }, { at: -52, w: 8, sill: 3, top: 12.4, arch: true }, { at: -41, w: 8, sill: 3, top: 12.4, arch: true }], e: [{ at: 63.4, w: 7, sill: 3, top: 12.4, arch: true }, { ...D.exit }, { at: 40.6, w: 7, sill: 3, top: 12.4, arch: true }] };
  const sideWin = [-60, -44, -22, -8].map((at) => ({ at, w: 6, sill: 5.6, top: 12.4, arch: true }));
  const sh = (l, d) => l.map((o) => ({ ...o, at: o.at + d }));
  wall(P, 'brick', BRICK, { a: [-32.8, 62], b: [32.8, 62], t: 2, y1: 21, openings: sh([...frontWin, D.front], 32.8) });
  wall(P, 'brick', BRICK, { a: [-73, 12], b: [-31.8, 12], t: 2, y1: 18.4, openings: sh(wingWin.w, 73) });
  wall(P, 'brick', BRICK, { a: [31.8, 12], b: [73, 12], t: 2, y1: 18.4, openings: sh(wingWin.e, -31.8) });
  for (const s of [-1, 1]) wall(P, 'brick', BRICK, { a: [s * 73, -73], b: [s * 73, 13], t: 2, y1: 18.4, openings: sh(sideWin, 73) });
  wall(P, 'brick', BRICK, { a: [-74, -72], b: [74, -72], t: 2, y1: 18.4 });
  // The long walls of the reading room, with its high windows; brick outside, and the rooms' own paint in.
  const high = Array.from({ length: 7 }, (_, i) => ({ at: 30 - i * 11.3, w: 6.6, sill: 21.6, top: 31.8, arch: true }));
  for (const x of [-31.8, 31.8]) {
    const low = x < 0 ? [D.story, D.writingW] : [D.find];
    const part = (z0, z1, y1, list) => wall(P, 'brick', BRICK, { a: [x, z0], b: [x, z1], t: 1.6, y1, openings: sh(list.filter((o) => o.at > z0 && o.at < z1), -z0) });
    part(-72, -44.8, 18.4, low); part(-44.8, 36.8, 35, [...high, ...low]); part(36.8, 62, 21, []);
  }
  for (const x of [-52, 52]) wall(P, 'plaster', 0xf0e8d6, { a: [x < 0 ? -73 : 31.8, -32], b: [x < 0 ? -31.8 : 73, -32], t: 1.6, y1: 18.2, openings: [{ ...(x < 0 ? D.maps : D.science), at: x < 0 ? 73 - 52 : 52 - 31.8 }] });
  // The ends of the reading room go up to the ridge: a gable, with the round-headed window in the front one.
  const LUN = { y: 23.6, r: 15.5 };
  const gable = (z, opening, lunette) => {
    const s = new THREE.Shape(); s.moveTo(-32.6, 0);
    const o = opening, l = o.at - o.w / 2, r = o.at + o.w / 2;
    s.lineTo(l, 0); if (o.arch) { const sp = o.top - o.w / 2; s.lineTo(l, sp); s.absarc(o.at, sp, o.w / 2, Math.PI, 0, true); } else { s.lineTo(l, o.top); s.lineTo(r, o.top); } s.lineTo(r, 0);
    s.lineTo(32.6, 0); s.lineTo(32.6, 35); s.lineTo(0, 51.4); s.lineTo(-32.6, 35); s.closePath();
    if (lunette) { const h = new THREE.Path(); h.moveTo(-LUN.r, LUN.y); h.lineTo(LUN.r, LUN.y); h.absarc(0, LUN.y, LUN.r, 0, Math.PI, false); s.holes.push(h); }
    const q = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 30 }); q.translate(0, 0, z - 0.8); P.add('brick', q, BRICK);
    // The room's own face: the same shape, but under the vault.
    const inside = z > 0 ? -1 : 1, k = new THREE.Shape(); k.moveTo(-31, 0); k.lineTo(l, 0); if (o.arch) { const sp = o.top - o.w / 2; k.lineTo(l, sp); k.absarc(o.at, sp, o.w / 2, Math.PI, 0, true); } else { k.lineTo(l, o.top); k.lineTo(r, o.top); } k.lineTo(r, 0); k.lineTo(31, 0);
    for (let i = 0; i <= 30; i++) { const x = 31 - (i / 30) * 62; k.lineTo(x, vaultY.y(x)); } k.closePath();
    if (lunette) { const h = new THREE.Path(); h.moveTo(-LUN.r, LUN.y); h.lineTo(LUN.r, LUN.y); h.absarc(0, LUN.y, LUN.r, 0, Math.PI, false); k.holes.push(h); }
    const face = new THREE.ShapeGeometry(k, 30); if (inside < 0) face.rotateY(Math.PI); face.translate(0, 0, z + inside * 0.84); P.add('paint:reading', face, PAINT.reading);
  };
  gable(36, D.reading, true);
  gable(-44, D.writing, false);

  // --- outside trim --------------------------------------------------------------------------------
  const run = (a, b, y, prof, n, c = STONE) => P.add('stone', ribbon([{ a: V(a[0], y, a[1]), b: V(b[0], y, b[1]), ma: n, mb: n, na: n, nb: n }], [0, 1, 0], prof), c);
  const PLINTH = [[0.3, 0], [0.3, 1.5], [0.16, 1.76], [0, 1.86]], BAND = [[0, 0], [0.16, 0.05], [0.22, 0.22], [0.22, 0.5], [0.08, 0.64], [0, 0.7]];
  const S = V(0, 0, 1);
  for (const [a, b] of [[-32.8, -7.4], [7.4, 32.8]]) run([a, 63], [b, 63], 0, PLINTH, S, 0xd8cbb0);
  run([-74, 13], [-32.8, 13], 0, PLINTH, S, 0xd8cbb0); run([32.8, 13], [46.6, 13], 0, PLINTH, S, 0xd8cbb0); run([57.4, 13], [74, 13], 0, PLINTH, S, 0xd8cbb0);
  for (const s of [-1, 1]) { run([s * 74, -73], [s * 74, 13], 0, PLINTH, V(s, 0, 0), 0xd8cbb0); run([s * 32.8, 13], [s * 32.8, 63], 0, PLINTH, V(s, 0, 0), 0xd8cbb0); run([s * 32.8, 13], [s * 32.8, 63], 16.6, BAND, V(s, 0, 0)); run([s * 74, -73], [s * 74, 13], 14.2, BAND, V(s, 0, 0)); }
  run([-74, 13], [-32.8, 13], 14.2, BAND, S); run([32.8, 13], [74, 13], 14.2, BAND, S);
  P.add('stone', ribbon(rectSegs(-32.8, 32.8, 37, 63, 20.6), [0, 1, 0], CORNICE_OUT), STONE);
  for (const s of [-1, 1]) { const x0 = s < 0 ? -74 : 32.8, x1 = s < 0 ? -32.8 : 74; P.add('stone', ribbon(rectSegs(x0, x1, -73, 13, 18), [0, 1, 0], CORNICE_OUT.map(([o, h]) => [o * 0.8, h * 0.8])), STONE); }
  // Parapets over the front block and the wings.
  const parapet = (x0, x1, z0, z1, y0, y1) => { const w = 0.9; P.box('brick', BRICK, x1 - x0, y1 - y0, w, (x0 + x1) / 2, (y0 + y1) / 2, z1 - w / 2); P.box('brick', BRICK, x1 - x0, y1 - y0, w, (x0 + x1) / 2, (y0 + y1) / 2, z0 + w / 2); for (const x of [x0 + w / 2, x1 - w / 2]) P.box('brick', BRICK, w, y1 - y0, z1 - z0, x, (y0 + y1) / 2, (z0 + z1) / 2); P.add('stone', ribbon(rectSegs(x0, x1, z0, z1, y1), [0, 1, 0], [[0, 0], [0.14, 0], [0.14, 0.34], [-1.04, 0.34], [-1.04, 0]]), STONE); };
  parapet(-32.8, 32.8, 37, 63, 22.2, 25);
  for (const s of [-1, 1]) parapet(s < 0 ? -74 : 32.8, s < 0 ? -32.8 : 74, -73, 13, 19.3, 20.8);
  // Stone corners, laid long and short.
  for (const [x, z, top] of [[-32.8, 63, 16.4], [32.8, 63, 16.4], [-74, 13, 14], [74, 13, 14], [-74, -73, 14], [74, -73, 14]]) for (let k = 0, y = 1.9; y < top; k++, y += 1.24) { const a = k % 2 ? 2.5 : 1.5, b = k % 2 ? 1.5 : 2.5, sx = Math.sign(x), sz = z > -50 ? 1 : -1; P.add('stone', chamferBox(a, 1.16, b, 0.05), STONE, { position: [x - sx * (a / 2 - 0.12), y + 0.6, z - sz * (b / 2 - 0.12)] }); }
  // Casings, with keystones and sills.
  const OUTCASE = [[1, 0], [1, 0.22], [0.86, 0.36], [0.66, 0.36], [0.58, 0.24], [0.14, 0.24], [0, 0.18], [0, 0]];
  const fF = frameOf([-32.8, 63], [1, 0]), fW = frameOf([-74, 13], [1, 0]);
  const dress = (f, o, u, x, z) => { caseOpening(P, 'stone', STONE, f, { ...o, at: u }, OUTCASE); P.add('stone', chamferBox(1.2, 1.8, 0.7, 0.06), STONE, { position: [x, o.top + 0.55, z + 0.26] }); if (o.sill) P.box('stone', STONE, o.w + 2.2, 0.4, 0.8, x, o.sill - 0.18, z + 0.3); };
  for (const o of [...frontWin, D.front]) dress(fF, o, o.at + 32.8, o.at, 63);
  for (const o of [...wingWin.w, ...wingWin.e]) dress(fW, o, o.at + 74, o.at, 13);
  for (const s of [-1, 1]) { const f = s < 0 ? frameOf([-74, -73], [0, 1]) : frameOf([74, 13], [0, -1]); for (const o of sideWin) caseOpening(P, 'stone', STONE, f, { ...o, at: s < 0 ? o.at + 73 : 13 - o.at }, OUTCASE); const h = s < 0 ? frameOf([-32.6, -72], [0, 1]) : frameOf([32.6, 62], [0, -1]); for (const o of high) caseOpening(P, 'stone', STONE, h, { ...o, at: s < 0 ? o.at + 72 : 62 - o.at }, OUTCASE); }
  // Pairs of columns carry the cornice over the door.
  for (const x of [-12.4, -9.4, 9.4, 12.4]) { column(P, x, 0, 65, { h: 18.6, r: 0.95, slot: 'stone', color: STONE, cap: 'leaf', per: 4, rows: 6 }); }
  P.box('stone', STONE, 28.6, 2.7, 3.4, 0, 19.95, 64.7);
  P.add('stone', ribbon(rectSegs(-14.3, 14.3, 62, 66.4, 18.6), [0, 1, 0], [[0, 0], [0.12, 0], [0.12, 0.3], [0.2, 0.34], [0.2, 0.44], [0, 0.44]]), STONE);
  P.add('stone', ribbon(rectSegs(-14.3, 14.3, 62, 66.4, 21.3), [0, 1, 0], CORNICE_OUT), STONE); P.box('stone', STONE, 28.4, 0.5, 4.2, 0, 22.7, 64.3);
  for (const s of [-1, 1]) for (const [x, z] of [[32, 62.4], [12.4, 64.6]]) P.add('stone', lathe([[0, 0], [1, 0], [1, 0.3], [0.5, 0.5], [0.4, 0.9], [1, 1.5], [1.24, 2.2], [1.1, 2.8], [1.3, 3], [0, 3.2]], 20), STONE, { position: [s * x, x > 20 ? 25.3 : 22.9, z] });
  const sign = (text, w, h, x, y, z) => { const m = mesh(new THREE.PlaneGeometry(w, h), standard({ map: lettering(text, w, h), roughness: 0.85 }), x, y, z); m.castShadow = false; g.add(m); };
  sign('THE PUBLIC LIBRARY', 26.6, 1.7, 0, 20.1, 66.42);
  P.box('stone', STONE, 15.4, 1.1, 0.3, 0, 17.3, 63.16); sign('OPEN TO EVERYONE', 14.6, 0.84, 0, 17.3, 63.33);
  // The high window: stone round it, bars across it, and a clock in the gable above.
  { const z = 36.86, pts = []; const segs = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI; pts.push([V(Math.cos(a) * LUN.r, LUN.y + Math.sin(a) * LUN.r, z), V(Math.cos(a), Math.sin(a), 0)]); } for (let i = 0; i < 40; i++) segs.push({ a: pts[i][0], b: pts[i + 1][0], ma: pts[i][1], mb: pts[i + 1][1], na: pts[i][1], nb: pts[i + 1][1] });
    P.add('stone', ribbon(segs, [0, 0, 1], OUTCASE.map(([o, h]) => [o * 1.5, h * 1.6])), STONE); P.add('trim', ribbon(segs.map((s) => ({ ...s, a: s.a.clone().setZ(35.16), b: s.b.clone().setZ(35.16) })), [0, 0, -1], OUTCASE.map(([o, h]) => [o * 1.1, h * 1.3])), 0xf4ead2);
    for (const zz of [36]) { for (const x of [-9.4, -3.6, 3.6, 9.4]) { const h = Math.sqrt(LUN.r ** 2 - x * x); P.box('stone', STONE, 0.6, h, 0.6, x, LUN.y + h / 2, zz); } P.box('stone', STONE, LUN.r * 2, 0.5, 0.5, 0, LUN.y + 5, zz); P.box('stone', STONE, LUN.r * 2, 0.7, 1.9, 0, LUN.y - 0.2, zz); for (const x of [-6.5, 0, 6.5]) for (const y of [2.5, 7.4, 9.8]) P.box('iron', 0x6d7a78, x ? 5.2 : 6.6, 0.12, 0.14, x, LUN.y + y, zz); }
    P.add('glass', new THREE.CircleGeometry(LUN.r, 40, 0, Math.PI), 0xe8f4ff, { position: [0, LUN.y, 36] }); }
  for (const z of [37.1]) { const c = canvasTexture(512, 512, (ctx, w) => { ctx.fillStyle = '#fbf6e8'; ctx.fillRect(0, 0, w, w); ctx.translate(256, 256); ctx.fillStyle = '#23384f'; ctx.font = '700 58px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { ctx.save(); ctx.rotate((i / 12) * TAU); ctx.fillText(t, 0, -196); ctx.restore(); }); for (const [a, l, t] of [[10.15 / 12, 110, 17], [9 / 60, 160, 12]]) { ctx.save(); ctx.rotate(a * TAU); ctx.fillRect(-t / 2, -l, t, l + 24); ctx.restore(); } ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill(); }); const m = mesh(new THREE.CircleGeometry(2.3, 40), standard({ map: c, roughness: 0.5, emissive: 0xffffff, emissiveMap: c, emissiveIntensity: 0.15 }), 0, 44.2, z); m.castShadow = false; g.add(m); P.add('stone', new THREE.TorusGeometry(2.5, 0.36, 10, 44), STONE, { position: [0, 44.2, 36.96] }); }
  // Roofs: copper over the reading room, flat ones behind the parapets.
  { const half = 34.6, eave = 34.4, ridge = 52.4, len = Math.hypot(half, ridge - eave), slope = Math.atan2(ridge - eave, half);
    for (const s of [-1, 1]) { const q = feetBox(len + 0.4, 0.5, 84); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); P.add('copper', q, COPPER, { position: [(s * half) / 2, (eave + ridge) / 2 + 0.35, -4], rotation: [0, 0, -s * slope] }); }
    P.add('copper', new THREE.CylinderGeometry(0.5, 0.5, 84.4, 12).rotateX(Math.PI / 2), COPPER, { position: [0, ridge + 0.5, -4] });
    for (const z of [38.2, -46.2]) for (const s of [-1, 1]) { const n = V(s * Math.sin(slope), Math.cos(slope), 0), a = V(s * half, eave, z), b = V(0, ridge, z), out = Math.sign(z); P.add('stone', ribbon([{ a, b, ma: n, mb: V(0, 1 / Math.cos(slope), 0), na: n, nb: n }], [0, 0, out], [[0.75, -2.2], [0.75, 0.3], [0.45, 0.3], [0.2, 0.02], [-0.5, -0.1], [-0.6, -0.4], [-0.6, -1.4]]), STONE); }
    for (const s of [-1, 1]) run([s * 32.6, -45], [s * 32.6, 37], 33.2, CORNICE_OUT.map(([o, h]) => [o * 0.9, h * 0.8]), V(s, 0, 0)); }

  // --- inside: the finishes ------------------------------------------------------------------------
  const room = (k, dado, openings, more) => finishRoom(P, R[k], { y1: R[k].h, paint: PAINT[k], paintSlot: `paint:${k}`, dado: dado && { h: 3, slot: 'wood', ...dado }, rail: dado && RAIL, railY: 2.95, openings, ...more });
  room('entry', { h: 4, color: 0xa87a58, slot: 'marble' }, { S: [...frontWin, D.front], N: [D.reading] }, { railY: 3.95 });
  room('writing', { color: 0x8a5a38 }, { S: [D.writing], W: [D.writingW], E: [D.find] });
  room('story', { color: 0x5aa0b8, slot: 'dado' }, { E: [D.story], N: [D.maps], S: wingWin.w, W: sideWin.slice(2) });
  room('maps', { color: 0x6b4630 }, { S: [D.maps], E: [D.writingW], W: sideWin.slice(0, 2) });
  room('find', { color: 0xc9a878 }, { W: [D.find], S: [D.science], E: sideWin.slice(0, 2) });
  room('science', { color: 0x6b4630 }, { N: [D.science], S: wingWin.e, E: sideWin.slice(2) });
  { // the reading room's long walls, whose top is the vault's springing
    const f = roomFaces(R.reading);
    for (const side of ['W', 'E']) {
      const open = high.filter((o) => o.at < 35 && o.at > -43);
      const fr = f[side], list = [...open, ...(side === 'W' ? [D.story] : [])].map((o) => ({ ...o, at: fr.uOf(o.at) }));
      finishSide(P, fr, 34, list, PAINT.reading);
      // Pilasters between the windows, up to the ribs of the vault.
      for (let i = 0; i < 8; i++) { const z = 35.65 - i * 11.3, x = side === 'W' ? -30.8 : 30.8; if (z < 35.3 && z > -43) { P.box('trim', 0xf4ead2, 0.5, 14, 1.5, x, 26, z); P.box('gold', GOLD, 0.7, 0.8, 1.8, x, 32.6, z); } }
      const cn = side === 'W' ? V(1, 0, 0) : V(-1, 0, 0), x = side === 'W' ? -31 : 31;
      P.add('trim', ribbon([{ a: V(x, 32.8, -43.2), b: V(x, 32.8, 35.2), ma: cn, mb: cn, na: cn, nb: cn }], [0, 1, 0], CORNICE), 0xf4ead2);
    }
    for (const [z, o] of [[35.2, D.reading], [-43.2, D.writing]]) { const fr = z > 0 ? f.S : f.N; caseOpening(P, 'oak', OAK, fr, { ...o, at: fr.uOf(0) }); }
    // The vault: a painted shell with a rib at each pier, and two coffers from one rib to the next.
    const nx = 40, nz = 16, pos = [], uv = [], idx = [], nor = []; let run0 = 0, px = -31, py = vaultY.y(-31);
    for (let i = 0; i <= nx; i++) { const x = -31 + (i / nx) * 62, y = vaultY.y(x); run0 += Math.hypot(x - px, y - py); px = x; py = y; for (let j = 0; j <= nz; j++) { const z = -43.2 + (j / nz) * 78.4; pos.push(x, y, z); uv.push(run0 * (65 / 67.3), (z - 35.65) * (10 / 11.3)); const n = V(-x, -(vaultY.R - (45 - y)), 0).normalize(); nor.push(n.x, n.y, n.z); if (i && j) { const w = nz + 1, k = i * w + j; idx.push(k - w - 1, k - 1, k - w, k - w, k - 1, k); } } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setIndex(idx);
    const t = cofferTexture(); const shell = mesh(q, standard({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.34, roughness: 0.8, side: THREE.DoubleSide })); shell.castShadow = false; g.add(shell);
    for (let i = 0; i < 8; i++) { const z = 35.65 - i * 11.3; if (z > 36 || z < -44) continue; const zz = Math.min(34.4, Math.max(-42.4, z)), segs = []; const pt = (k) => { const x = -31 + (k / 28) * 62; return { p: V(x, vaultY.y(x), zz), m: V(-x, -(vaultY.R - (45 - vaultY.y(x))), 0).normalize() }; }; for (let k = 0; k < 28; k++) { const a = pt(k), b = pt(k + 1); segs.push({ a: a.p, b: b.p, ma: a.m, mb: b.m, na: a.m, nb: b.m }); } P.add('trim', ribbon(segs, [0, 0, 1], [[-0.1, -0.85], [0.42, -0.85], [0.42, -0.6], [0.6, -0.5], [0.6, 0.5], [0.42, 0.6], [0.42, 0.85], [-0.1, 0.85]]), 0xe8cf94); }
    // The painting over the far door.
    const LW = 44, LH = 25.4, art = storyLunette([LW, LH], 260), sh2 = new THREE.Shape(); sh2.moveTo(-LW / 2, 0); sh2.lineTo(LW / 2, 0); const arc = (x) => vaultY.y(x) - 15.4 - 1.5; for (let i = 0; i <= 30; i++) { const x = LW / 2 - (i / 30) * LW; sh2.lineTo(x, Math.min(arc(x), 25.6) - Math.max(0, Math.abs(x) - 14) ** 2 * 0.09); } sh2.closePath();
    const pic = new THREE.ShapeGeometry(sh2, 30), pp = pic.attributes.position, pu = pic.attributes.uv; for (let i = 0; i < pp.count; i++) pu.setXY(i, pp.getX(i) / LW + 0.5, pp.getY(i) / (LH + 2.4)); pic.translate(0, 15.4, -43.05);
    const picture = mesh(pic, standard({ map: art, emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.5, roughness: 0.9 })); picture.castShadow = false; g.add(picture);
    { const o = sh2.getPoints(1).map((p) => V(p.x, p.y + 15.4, -43.0)); const N = o.length, dir = o.map((p, i) => { const a = o[(i + N - 1) % N], b = o[(i + 1) % N], t = b.clone().sub(a).normalize(); return V(t.y, -t.x, 0); }), segs = o.map((p, i) => ({ a: p, b: o[(i + 1) % N], ma: dir[i], mb: dir[(i + 1) % N], na: dir[i], nb: dir[(i + 1) % N] })); P.add('gold', ribbon(segs, [0, 0, 1], [[0.62, 0], [0.62, 0.3], [0.3, 0.42], [0.1, 0.2], [-0.1, 0.2], [-0.1, 0]]), GOLD); }
  }

  // Every opening is lined from the room's side to the middle of the wall, or its brick shows.
  const line = (k, side, list, depth = 0.9, c = 0xe9dcc0) => { const f = roomFaces(R[k])[side]; for (const o of list) jamb(P, 'trim', c, f, { ...o, at: f.uOf(o.at) }, depth); };
  const longs = high.filter((o) => o.at < 35 && o.at > -43);
  line('entry', 'S', [...frontWin, D.front], 1.1); line('entry', 'N', [D.reading]); line('reading', 'S', [D.reading]); line('reading', 'N', [D.writing]); line('writing', 'S', [D.writing]);
  line('reading', 'W', [...longs, D.story]); line('reading', 'E', longs); line('story', 'E', [D.story]); line('writing', 'W', [D.writingW]); line('writing', 'E', [D.find]); line('maps', 'E', [D.writingW]); line('find', 'W', [D.find]);
  line('story', 'N', [D.maps]); line('maps', 'S', [D.maps]); line('find', 'S', [D.science]); line('science', 'N', [D.science]);
  line('story', 'S', wingWin.w, 1.1); line('science', 'S', wingWin.e, 1.1); line('story', 'W', sideWin.slice(2), 1.1); line('maps', 'W', sideWin.slice(0, 2), 1.1); line('science', 'E', sideWin.slice(2), 1.1); line('find', 'E', sideWin.slice(0, 2), 1.1);

  // --- the reading room's books, gallery and ladders ----------------------------------------------
  const M4 = (f, u0) => f.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(u0, 0, 0));
  { const f = roomFaces(R.reading), L = 78.4;
    for (const side of ['W', 'E']) {
      const fr = f[side], gapA = fr.uOf(side === 'W' ? -4.4 : -400), gapB = fr.uOf(-15.6);
      const spans = side === 'W' ? [[0, gapA], [gapB, L]] : [[0, L]];
      for (const [a, b] of spans) bookcase(P, B, M4(fr, a), { w: b - a, rows: 6, rowH: 1.42, depth: 1.5, seed: a + (side === 'W' ? 3 : 50), wood: OAK, cornice: false });
      bookcase(P, B, M4(fr, 0), { w: L, y0: GY + 0.3, rows: 6, rowH: 1.42, depth: 1.2, seed: side === 'W' ? 7 : 8, wood: OAK });
      if (side === 'W') { P.box('oak', OAK, 1.5, 0.7, 11.2, -30.25, 9.25, -10); for (const z of [-4.6, -15.4]) P.box('oak', OAK, 1.5, 9.2, 0.35, -30.25, 4.6, z); }
      // The gallery: a floor on brackets, and an iron rail.
      const s = side === 'W' ? 1 : -1, x = s * -31, reach = 4.5;
      P.box('oak', 0x8a5834, reach, 0.36, L, x + (s * reach) / 2, GY + 0.12, -4); P.box('oak', OAK, 0.3, 0.7, L, x + s * reach, GY, -4); P.box('gold', GOLD, 0.34, 0.1, L, x + s * reach, GY - 0.24, -4);
      for (let i = 0; i <= 20; i++) { const z = 35.0 - (i / 20) * 78; if (Math.abs(z + 10) < 4.6 && side === 'W') continue; P.add('oak', bracket(), 0x8a5834, { position: [x + s * 1.5, GY - 0.05, z], rotation: [0, s > 0 ? 0 : Math.PI, 0] }); }
      const rx = x + s * (reach - 0.16);
      for (const y of [0.42, 2.9, 3.16]) P.box(y > 3 ? 'oak' : 'iron', y > 3 ? OAK : 0x2f4a44, y > 3 ? 0.3 : 0.1, y > 3 ? 0.18 : 0.1, L, rx, GY + y, -4);
      const bal = lathe([[0, 0], [0.05, 0], [0.05, 0.5], [0.11, 0.9], [0.05, 1.3], [0.05, 2.1], [0, 2.1]], 5);
      for (let i = 0; i < 112; i++) { const z = 34.9 - (i / 111) * 77.8; P.add('iron', bal.clone(), 0x2f4a44, { position: [rx, GY + 0.45, z] }); if (i % 14 === 0) { P.box('iron', 0x2f4a44, 0.24, 3.1, 0.24, rx, GY + 1.6, z); P.add('gold', new THREE.SphereGeometry(0.18, 10, 8), GOLD, { position: [rx, GY + 3.4, z] }); } }
      for (let i = 0; i < 28; i++) P.add('gold', new THREE.TorusGeometry(0.36, 0.045, 5, 14), GOLD, { position: [rx, GY + 2.32, 33.5 - i * 2.77], rotation: [0, Math.PI / 2, 0] });
      // Lamps under the gallery, and the ladders' rail.
      for (let i = 0; i < 10; i++) { const z = 31 - i * 7.8; if (side === 'W' && Math.abs(z + 10) < 5) continue; P.add('glow', new THREE.SphereGeometry(0.22, 10, 8), 0xffedc8, { position: [x + s * 3, GY - 0.36, z] }); P.add('gold', lathe([[0, 0], [0.34, 0], [0.12, 0.2], [0, 0.2]], 12), GOLD, { position: [x + s * 3, GY - 0.26, z] }); }
      P.add('gold', new THREE.CylinderGeometry(0.06, 0.06, side === 'W' ? 38 : 70, 8).rotateX(Math.PI / 2), GOLD, { position: [x + s * 1.86, 8.1, side === 'W' ? 15.6 : -4] });
      for (const z of side === 'W' ? [24, 2] : [14, -22]) ladder(P, x + s * 1.86, z, s);
    }
    for (const [a, w] of [[2.4, 22], [37.6, 22]]) bookcase(P, B, M4(f.N, a), { w, rows: 6, rowH: 1.42, depth: 1.5, seed: a, wood: OAK });
    for (const [a, w] of [[1.6, 21], [39.4, 21]]) bookcase(P, B, M4(f.S, a), { w, rows: 6, rowH: 1.42, depth: 1.5, seed: a + 9, wood: OAK });
    spiralStair(P, -23.6, 28.6, GY + 0.3);
  }
  // Books behind the entrance desk, in the science room, the children's room and the map room.
  { const e = roomFaces(R.entry), sc = roomFaces(R.science), st = roomFaces(R.story), mp = roomFaces(R.maps);
    bookcase(P, B, M4(e.N, 1), { w: 21, rows: 6, depth: 1.3, seed: 21 }); bookcase(P, B, M4(e.N, 40), { w: 21, rows: 6, depth: 1.3, seed: 22 });
    bookcase(P, B, M4(sc.W, 1), { w: 40, rows: 7, depth: 1.3, seed: 23 });
    bookcase(P, B, M4(sc.N, 27), { w: 11.6, rows: 7, depth: 1.3, seed: 24 });
    bookcase(P, B, M4(st.N, 1), { w: 12.4, rows: 3, depth: 1.3, seed: 25, wood: 0xf4efe2, dark: 0x9fc6cf, plinth: 0.4, slot: 'trim' });
    bookcase(P, B, M4(st.W, 1.2), { w: 10.6, rows: 3, depth: 1.3, seed: 26, wood: 0xf4efe2, dark: 0x9fc6cf, plinth: 0.4, slot: 'trim' });
    const wr = roomFaces(R.writing); for (const a of [2, 37.5]) bookcase(P, B, M4(wr.S, a), { w: 22.5, rows: 7, depth: 1.3, seed: a + 60 });
    bookcase(P, B, M4(mp.S, mp.S.uOf(-58.4) < mp.S.L / 2 ? 1 : mp.S.L - 13.6), { w: 12.6, rows: 5, depth: 1.3, seed: 27 });
  }
  // The Dewey wall: ten bays, a colour to each hundred.
  { const f = roomFaces(R.find).N, w = 39.4 / 10; for (let i = 0; i < 10; i++) bookcase(P, DB, M4(f, i * w), { w, bay: w, rows: 6, rowH: 1.38, depth: 1.4, seed: 40 + i, tint: DEWEY_COLORS[i], cornice: false, wood: 0xc99a62, dark: 0x5a3a22 }); P.box('oak', 0xc99a62, 39.4, 0.3, 1.7, 52.3, 8.95, -70.15); }

  // --- ceilings ------------------------------------------------------------------------------------
  const lid = { gold: GOLD, roof: 0x6f7a78 };
  cofferedCeiling(P, R.entry, 18, { nx: 9, nz: 4, ...lid, panel: 0x35657c });
  cofferedCeiling(P, R.writing, 17, { nx: 8, nz: 4, ...lid, open: (i, j) => i > 0 && i < 7 && i !== 3 && i !== 4 && (j === 1 || j === 2) });
  cofferedCeiling(P, R.story, 16, { nx: 5, nz: 5, ...lid, panel: 0xaed8ea, open: (i, j) => i > 0 && i < 4 && j > 0 && j < 4 });
  cofferedCeiling(P, R.maps, 16, { nx: 5, nz: 5, ...lid, open: (i, j) => i > 0 && i < 4 && j > 0 && j < 4 });
  cofferedCeiling(P, R.find, 16, { nx: 5, nz: 5, ...lid, open: (i, j) => i > 0 && i < 4 && j > 0 && j < 4 });
  cofferedCeiling(P, R.science, 16, { nx: 5, nz: 5, ...lid, open: (i, j) => i > 0 && i < 4 && j > 1 && j < 4 });
  // --- glazing -------------------------------------------------------------------------------------
  const glaze = (x, z, yaw, o, bars = 2) => { const q = archPanel(o.w, o.top - o.sill).translate(0, o.sill, 0).rotateY(yaw).translate(x, 0, z); P.add('glass', q, 0xe8f4ff); for (let k = 1; k <= bars; k++) { const u = (k / (bars + 1) - 0.5) * o.w; P.box('trim', 0xf4ead2, 0.16, o.top - o.sill - o.w * 0.1, 0.26, x + Math.cos(yaw) * u, (o.top + o.sill) / 2 - o.w * 0.05, z - Math.sin(yaw) * u, yaw); } for (let y = o.sill + 2.4; y < o.top - o.w / 2 + 0.6; y += 2.4) P.box('trim', 0xf4ead2, o.w, 0.14, 0.24, x, y, z, yaw); };
  for (const o of frontWin) glaze(o.at, 62, 0, o); for (const o of [...wingWin.w, ...wingWin.e]) if (o.sill) glaze(o.at, 12, 0, o);
  for (const s of [-1, 1]) { for (const o of sideWin) glaze(s * 73, o.at, Math.PI / 2, o, 1); for (const o of high) if (o.at < 35 && o.at > -43) glaze(s * 31.8, o.at, Math.PI / 2, o, 2); }

  // --- floors --------------------------------------------------------------------------------------
  const lay = (slot, c, r) => P.box(slot, c, r.x1 - r.x0, 0.1, r.z1 - r.z0, (r.x0 + r.x1) / 2, F - 0.05, (r.z0 + r.z1) / 2);
  lay('flags', 0xd9c8a8, R.entry); lay('floor', 0xa8764a, R.reading); lay('flags', 0xcbb894, R.writing); lay('floor', 0xd0a26a, R.story); lay('floor', 0x8a6242, R.maps); lay('floor', 0xc29a66, R.find); lay('floor', 0x9a6e48, R.science);
  for (const [x, z, w, d] of [[0, 62, 13, 2.2], [0, 36, 13, 1.7], [0, -44, 10, 1.7], [-31.8, -10, 1.7, 10], [-31.8, -58, 1.7, 10], [31.8, -58, 1.7, 10], [-52, -32, 10, 1.7], [52, -32, 10, 1.7], [52, 12, 9, 2.2]]) P.box('flags', 0xcfc0a2, w, 0.1, d, x, F - 0.05, z);
  P.box('flags', 0xdcd0b8, 34, 0.1, 6, 0, F - 0.05, 66);

  // --- lamps ---------------------------------------------------------------------------------------
  const lampAt = [[0, 49, 13.4, 18], [0, 16, 23, 45], [0, -22, 23, 45], [-52, -10, 11.6, 16], [0, -58, 12.6, 17], [52, -50, 11.6, 16], [-52, -51, 11.6, 16], [52, -10, 11.6, 16]];
  lampAt.forEach(([x, z, y, c], i) => { bowlLamp(P, x, y, z, c, i === 1 || i === 2 ? 1.5 : 1); if (i < lights) { const l = new THREE.PointLight(0xffd7a0, i === 1 || i === 2 ? 260 : i === 3 ? 55 : 75, i === 1 || i === 2 ? 60 : 44, 2); l.position.set(x, y - 1, z); g.add(l); } });

  // --- meshes --------------------------------------------------------------------------------------
  const lit = (slot, params, own, k, shadow = false) => { if (P.has(slot)) g.add(P.mesh(slot, { ...params, emissive: own, emissiveMap: params.map || null, emissiveIntensity: k }, { shadow })); };
  const brick = brickTexture(81), seam = seamTexture(), wood = woodGrainTexture(82, { feet: 4, boards: 2, seam: 0.12, amount: 0.14 }), herring = herringboneTexture(83), flags = ashlarTexture(84, { feet: 6, courses: 3, joint: 0.5, amount: 0.14 });
  g.add(P.mesh('brick', { map: brick, bumpMap: brick, bumpScale: 0.5, roughness: 0.92 }), P.mesh('stone', { roughness: 0.75, bumpMap: grainTexture(85), bumpScale: 0.5 }), P.mesh('copper', { map: seam, bumpMap: seam, bumpScale: 1, roughness: 0.65, metalness: 0.15 }), P.mesh('roof', { roughness: 0.9 }), P.mesh('iron', { roughness: 0.5, metalness: 0.3 }, { shadow: false }));
  g.add(P.mesh('plaster', { roughness: 0.9 }, { shadow: false }));
  const paper = damaskTexture(86, { strength: 0.08 });
  for (const k of Object.keys(PAINT)) lit(`paint:${k}`, { map: paper, roughness: 0.92 }, PAINT[k], 0.34);
  lit('trim', { roughness: 0.7 }, 0xf2e2c6, 0.09); lit('dado', { roughness: 0.6 }, 0x5aa0b8, 0.2); lit('marble', { map: marbleTexture(87), roughness: 0.35 }, 0xa87a58, 0.25);
  lit('gold', { roughness: 0.35, metalness: 0.45 }, 0xc08a30, 0.24);
  lit('wood', { map: wood, bumpMap: wood, bumpScale: 0.6, roughness: 0.5 }, 0x7a4c30, 0.3); lit('oak', { map: wood, bumpMap: wood, bumpScale: 0.6, roughness: 0.5 }, 0x8a5834, 0.24);
  lit('floor', { map: herring, bumpMap: herring, bumpScale: 0.5, roughness: 0.42 }, 0x9a6a44, 0.16); lit('flags', { map: flags, bumpMap: flags, bumpScale: 1, roughness: 0.7 }, 0xc9b48c, 0.1);
  lit('glow', { roughness: 0.5 }, 0xffd9a0, 1.4);
  g.add(B.mesh(), DB.mesh(0)); // a colour is the vertex's, which a glow would wash out
  const pane = P.mesh('glass', { transparent: true, opacity: 0.16, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }, { shadow: false, receive: false }); g.add(pane);
  return g;
}

export const DEWEY_COLORS = [0x8a8f98, 0x8a5fb0, 0xd9a83a, 0xd96a3a, 0xc8404f, 0x3f9a5a, 0x3a86c4, 0xd9609a, 0x7a4a34, 0x2f6f7a];

// One long wall of the reading room: lined, but with nothing at its head, which is the vault.
function finishSide(P, f, y1, list, color) {
  const shape = new THREE.Shape(); shape.moveTo(0, 0);
  for (const o of list.filter((q) => !q.sill).sort((a, b) => a.at - b.at)) { shape.lineTo(o.at - o.w / 2, 0); shape.lineTo(o.at - o.w / 2, o.top); shape.lineTo(o.at + o.w / 2, o.top); shape.lineTo(o.at + o.w / 2, 0); }
  shape.lineTo(f.L, 0); shape.lineTo(f.L, y1); shape.lineTo(0, y1); shape.closePath();
  for (const o of list.filter((q) => q.sill)) { const h = new THREE.Path(), sp = o.top - o.w / 2; h.moveTo(o.at - o.w / 2, o.sill); h.lineTo(o.at + o.w / 2, o.sill); h.lineTo(o.at + o.w / 2, sp); h.absarc(o.at, sp, o.w / 2, 0, Math.PI, false); h.closePath(); shape.holes.push(h); caseOpening(P, 'trim', 0xf4ead2, f, o); }
  P.add('paint:reading', new THREE.ShapeGeometry(shape, 14).translate(0, 0, 0.04).applyMatrix4(f.matrix), color);
}

function jamb(P, slot, color, f, o, depth) { // the sides and head of an opening, and its sill if it has one
  const l = o.at - o.w / 2 + 0.03, r = o.at + o.w / 2 - 0.03, y0 = o.sill || 0, top = o.top - 0.03, pts = [[l, y0]];
  if (o.arch) { const rr = o.w / 2 - 0.03, sp = o.top - o.w / 2; for (let i = 0; i <= 18; i++) { const a = Math.PI - (i / 18) * Math.PI; pts.push([o.at + Math.cos(a) * rr, sp + Math.sin(a) * rr]); } } else pts.push([l, top], [r, top]);
  pts.push([r, y0]); if (o.sill) pts.push([l, y0 + 0.03], [l, y0]);
  const pos = [], uv = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; for (const [q, z] of [[a, 0.05], [b, 0.05], [b, -depth], [a, 0.05], [b, -depth], [a, -depth]]) { pos.push(q[0], q[1], z); uv.push(q[1] + q[0], z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // Whichever way round it was drawn, it has to face the middle of the opening.
  const n = V(pts[1][1] - pts[0][1], -(pts[1][0] - pts[0][0]), 0), A = V(pos[3] - pos[0], pos[4] - pos[1], pos[5] - pos[2]).cross(V(pos[6] - pos[0], pos[7] - pos[1], pos[8] - pos[2]));
  if (A.dot(n) < 0) { const q = g.attributes.position; for (let i = 0; i < q.count; i += 3) { const t = [q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)]; q.setXYZ(i + 1, q.getX(i + 2), q.getY(i + 2), q.getZ(i + 2)); q.setXYZ(i + 2, ...t); } }
  g.computeVertexNormals(); P.add(slot, g.applyMatrix4(f.matrix), color);
}

const bracket = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(2.6, 0); s.lineTo(2.6, -0.24); s.bezierCurveTo(1.5, -0.3, 1.1, -0.7, 0.9, -1.2); s.bezierCurveTo(0.7, -1.7, 0.4, -1.8, 0, -1.9); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15); };

function ladder(P, x, z, s) { // leaning from the rail to the floor, on wheels
  const top = [x, 8.1], foot = [x + s * 2, 0.24], len = Math.hypot(foot[0] - top[0], top[1] - foot[1]), a = Math.atan2(foot[0] - top[0], top[1] - foot[1]);
  for (const k of [-0.8, 0.8]) { P.add('oak', chamferBox(0.32, len + 0.5, 0.16, 0.04), 0xb87a46, { position: [(top[0] + foot[0]) / 2, (top[1] + foot[1]) / 2, z + k], rotation: [0, 0, a] }); P.add('iron', new THREE.CylinderGeometry(0.24, 0.24, 0.12, 14).rotateX(Math.PI / 2), 0x23282a, { position: [foot[0], 0.3, z + k] }); P.add('gold', new THREE.TorusGeometry(0.16, 0.05, 6, 12), GOLD, { position: [top[0], 8.1, z + k], rotation: [0, 0, 0] }); }
  for (let i = 1; i < 8; i++) { const t = i / 8; P.add('oak', chamferBox(0.42, 0.1, 1.6, 0.03), 0xb87a46, { position: [top[0] + (foot[0] - top[0]) * t, top[1] + (foot[1] - top[1]) * t, z] }); }
}

function spiralStair(P, x, z, h) {
  const n = 17, r = 2.7, turn = 5.2;
  P.add('iron', lathe([[0, 0], [0.3, 0], [0.3, 0.3], [0.16, 0.5], [0.14, h + 3], [0.24, h + 3.1], [0, h + 3.4]], 12), 0x2f4a44, { position: [x, 0, z] });
  const rail = [];
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / n) * turn, y = ((i + 1) / n) * h, s = new THREE.Shape(); s.moveTo(0.1, -0.12); s.lineTo(r, -0.5); s.lineTo(r, 0.5); s.lineTo(0.1, 0.12); s.closePath();
    P.add('oak', new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }).rotateX(-Math.PI / 2), 0xa36a3c, { position: [x, y - 0.12, z], rotation: [0, a, 0] });
    P.add('iron', new THREE.CylinderGeometry(0.04, 0.04, 2.9, 6), 0x2f4a44, { position: [x + Math.cos(a) * (r - 0.12), y + 1.45, z - Math.sin(a) * (r - 0.12)] });
    rail.push([x + Math.cos(a) * (r - 0.12), y + 2.9, z - Math.sin(a) * (r - 0.12)]);
  }
  P.add('oak', outward(tube(rail, 0.1, { sides: 8, steps: 40 })), 0xa36a3c);
}

function bowlLamp(P, x, y, z, ceiling, k = 1) {
  P.add('gold', lathe([[0, 0], [0.05, 0], [0.05, ceiling - y], [0, ceiling - y]], 8), 0xb98a3e, { position: [x, y, z] });
  P.add('glow', lathe([[0, -1.15], [0.6, -1.05], [1.2, -0.7], [1.6, -0.1], [1.52, -0.02], [0, -0.3]].map(([a, b]) => [a * k, b * k]), 30), 0xffeccb, { position: [x, y, z] });
  P.add('gold', ribbon(ringSegs(x, z, 1.62 * k, y, false, 30), [0, 1, 0], [[-0.1, -0.12], [0.1, -0.12], [0.1, 0.12], [-0.1, 0.12], [-0.1, -0.12]]), 0xb98a3e);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; P.add('gold', outward(tube([[x + Math.sin(a) * 1.6 * k, y, z + Math.cos(a) * 1.6 * k], [x, y + 2.4 * k, z]], 0.035, { sides: 6, steps: 1 })), 0xb98a3e); }
}
