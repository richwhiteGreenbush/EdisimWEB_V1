// The painted murals that fill the arches behind the showcases: each world as a railway poster of the fair's
// own day would have drawn it, in flat colour with the sun low. Drawn in code, so ten pictures 37 feet wide
// cost a world file ten words.
//
// A mural is the BACKDROP. The real things stand in front of it, so nothing here has detail at the bottom
// middle, where the portal is.
import * as THREE from 'three';
import { group, seededRandom } from '../../PropKit.js';
import { FAIR, TAU, archShape, fit, painted, scenery } from './shared.js';
import { HALL, ARCH_TOP } from './plan.js';

const W = 960, H = Math.round(960 * (ARCH_TOP / (2 * HALL.half))), NAME = 118;

const sky = (ctx, stops, h = H) => { const g = ctx.createLinearGradient(0, 0, 0, h); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
const disc = (ctx, x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const oval = (ctx, x, y, a, b, c, turn = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, turn, 0, TAU); ctx.fill(); };
const poly = (ctx, pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
const rays = (ctx, x, y, n, c, from = 60, to = 1200) => { ctx.fillStyle = c; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, d = TAU / n / 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a - d) * from, y + Math.sin(a - d) * from); ctx.lineTo(x + Math.cos(a - d) * to, y + Math.sin(a - d) * to); ctx.lineTo(x + Math.cos(a + d) * to, y + Math.sin(a + d) * to); ctx.lineTo(x + Math.cos(a + d) * from, y + Math.sin(a + d) * from); ctx.fill(); } };
// A line of hills across the picture, from a few waves.
const hills = (ctx, y, amp, c, seed, step = 12) => { const r = seededRandom(seed), a = r() * 6, b = r() * 6, k = 1 + r(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += step) ctx.lineTo(x, y + Math.sin(x / 190 * k + a) * amp + Math.sin(x / 71 + b) * amp * 0.34); ctx.lineTo(W, H); ctx.fill(); };
const cloud = (ctx, x, y, s, c) => { for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 24], [-34, 7, 25], [14, -17, 23], [62, 13, 14], [-62, 14, 15]]) disc(ctx, x + dx * s, y + dy * s, r * s, c); ctx.fillRect(x - 74 * s, y + 8 * s, 148 * s, 20 * s); };
const tree = (ctx, x, y, s, dark, lit) => { ctx.fillStyle = '#5b3d2a'; ctx.fillRect(x - 5 * s, y - 40 * s, 10 * s, 44 * s); for (const [dx, dy, r] of [[0, -78, 36], [-26, -58, 27], [27, -58, 28], [0, -46, 30]]) disc(ctx, x + dx * s, y + dy * s, r * s, dark); for (const [dx, dy, r] of [[-7, -88, 24], [-30, -66, 16], [20, -68, 17]]) disc(ctx, x + dx * s, y + dy * s, r * s, lit); };
const stars = (ctx, n, seed, h = H) => { const r = seededRandom(seed); for (let i = 0; i < n; i++) disc(ctx, r() * W, r() * h, 0.8 + r() * 2.2, `rgba(255,255,255,${0.4 + r() * 0.6})`); };
const palm = (ctx, x, y, s, lean, c) => {
  ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineWidth = 11 * s;
  const tx = x + lean * s, ty = y - 170 * s; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 0.2 * s, y - 100 * s, tx, ty); ctx.stroke();
  ctx.fillStyle = c;
  for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.98 + (i / 8) * Math.PI * 0.96, ex = tx + Math.cos(a) * 96 * s, ey = ty + Math.sin(a) * 52 * s + 34 * s; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * 58 * s, ty + Math.sin(a) * 78 * s, ex, ey); ctx.quadraticCurveTo(tx + Math.cos(a) * 46 * s, ty + Math.sin(a) * 46 * s, tx, ty); ctx.fill(); }
};

const SCENES = {
  park(ctx) {
    sky(ctx, ['#5ab4ea', '#a6dcf3', '#fff0c9']);
    rays(ctx, 700, 210, 22, 'rgba(255,246,205,0.34)', 80); disc(ctx, 700, 210, 72, '#fff3b8');
    cloud(ctx, 210, 170, 1.1, '#ffffff'); cloud(ctx, 440, 100, 0.7, '#ffffff'); cloud(ctx, 860, 120, 0.8, '#fffaf0');
    hills(ctx, 420, 22, '#9fcf86', 3); hills(ctx, 468, 20, '#76b85f', 5);
    // The bandstand, across the meadow.
    ctx.fillStyle = '#fffaf0'; ctx.fillRect(176, 420, 148, 12); for (let i = 0; i < 6; i++) ctx.fillRect(182 + i * 26, 352, 7, 70);
    poly(ctx, [[160, 354], [250, 298], [340, 354]], '#3f7f73'); poly(ctx, [[232, 312], [250, 268], [268, 312]], '#dca63c');
    hills(ctx, 512, 16, '#569c48', 8);
    [[60, 520, 1.6], [820, 524, 1.7], [910, 540, 1.3], [724, 502, 0.9], [388, 500, 0.8]].forEach(([x, y, s], i) => tree(ctx, x, y, s, i % 2 ? '#2f7a3e' : '#c9688f', i % 2 ? '#5aa552' : '#f4a9c5'));
    ctx.fillStyle = '#f0ddb1'; ctx.beginPath(); ctx.moveTo(380, H); ctx.bezierCurveTo(430, 640, 560, 600, 470, 540); ctx.bezierCurveTo(430, 510, 380, 480, 330, 438); ctx.lineTo(300, 438); ctx.bezierCurveTo(340, 480, 380, 520, 404, 550); ctx.bezierCurveTo(450, 610, 250, 650, 180, H); ctx.fill();
    const r = seededRandom(4); for (let i = 0; i < 170; i++) disc(ctx, r() * W, 580 + r() * 190, 2 + r() * 4, ['#e0315a', '#ffd23c', '#ffffff', '#7a63d8'][i % 4]);
  },
  dinosaur(ctx) {
    sky(ctx, ['#e2622f', '#f6a24b', '#ffe0a0']);
    rays(ctx, 480, 380, 20, 'rgba(255,238,180,0.28)', 110); disc(ctx, 480, 380, 118, '#fff0bd');
    // The volcano, smoking.
    for (const [x, y, r] of [[236, 168, 34], [262, 128, 44], [312, 92, 52], [374, 62, 50], [440, 46, 38]]) disc(ctx, x, y, r, 'rgba(110,62,72,0.55)');
    poly(ctx, [[20, 470], [196, 196], [264, 196], [450, 470]], '#7c3b40'); poly(ctx, [[196, 196], [264, 196], [242, 240], [230, 214], [212, 252]], '#ffcf5a'); poly(ctx, [[212, 230], [226, 230], [250, 360], [238, 420], [222, 330]], '#ff8a3c');
    hills(ctx, 452, 16, '#b7633d', 12);
    ctx.fillStyle = '#ffd68c'; ctx.fillRect(0, 474, W, 60); ctx.fillStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 9; i++) ctx.fillRect(400 + (i % 3) * 30, 480 + i * 6, 150 - i * 10, 2.5);
    // A long neck over the water, and two flyers.
    ctx.strokeStyle = '#5a3440'; ctx.lineCap = 'round'; ctx.lineWidth = 27; ctx.beginPath(); ctx.moveTo(690, 482); ctx.bezierCurveTo(740, 430, 742, 330, 808, 290); ctx.stroke(); oval(ctx, 822, 286, 27, 14, '#5a3440', 0.15); oval(ctx, 650, 488, 100, 46, '#5a3440'); ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(566, 486); ctx.quadraticCurveTo(500, 500, 452, 474); ctx.stroke(); for (const x of [592, 624, 690, 716]) ctx.fillRect(x, 500, 23, 66);
    for (const [x, y, s] of [[640, 150, 1], [744, 200, 0.7]]) poly(ctx, [[x - 62 * s, y - 18 * s], [x - 14 * s, y - 2 * s], [x + 6 * s, y - 14 * s], [x + 30 * s, y - 10 * s], [x + 12 * s, y], [x + 60 * s, y - 28 * s], [x + 14 * s, y + 16 * s], [x - 8 * s, y + 12 * s]], '#6d3340');
    hills(ctx, 566, 18, '#5f5530', 7); palm(ctx, 90, 640, 1.7, 52, '#38402a'); palm(ctx, 880, 650, 1.9, -60, '#38402a'); palm(ctx, 178, 660, 1.1, -30, '#4c5630');
    hills(ctx, 650, 16, '#3f4a2b', 21);
  },
  mars(ctx) {
    sky(ctx, ['#5a2a3c', '#b4543c', '#f2a867']);
    stars(ctx, 60, 6, 220); disc(ctx, 720, 170, 40, '#f7dcc0'); disc(ctx, 710, 162, 40, 'rgba(90,42,60,0.32)'); disc(ctx, 180, 120, 17, '#f1cdb0');
    disc(ctx, 470, 420, 44, '#fff1dd'); disc(ctx, 470, 420, 90, 'rgba(255,241,221,0.22)');
    for (const [x, w, y, c] of [[-40, 330, 330, '#9a4433'], [650, 380, 350, '#a34a35'], [360, 180, 400, '#b9573c']]) poly(ctx, [[x, 540], [x + w * 0.14, y], [x + w * 0.82, y - 8], [x + w, 540]], c);
    ctx.fillStyle = 'rgba(80,28,32,0.25)'; for (let i = 0; i < 6; i++) { ctx.fillRect(4, 360 + i * 27, 260, 7); ctx.fillRect(712, 376 + i * 26, 250, 7); }
    hills(ctx, 516, 12, '#c4583a', 4);
    // The domes of a base.
    for (const [x, r] of [[250, 62], [344, 40], [170, 34]]) { ctx.fillStyle = '#e8f3f2'; ctx.beginPath(); ctx.arc(x, 528, r, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#6fa8b0'; ctx.lineWidth = 3; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x, 528, (r * i) / 5, r, 0, Math.PI, 0); ctx.stroke(); } }
    ctx.fillStyle = '#d9d2c4'; ctx.fillRect(696, 402, 9, 124); disc(ctx, 700, 398, 22, '#f1ece0');
    hills(ctx, 556, 20, '#a8432e', 9); hills(ctx, 630, 18, '#7e2f27', 15);
    const r = seededRandom(8); for (let i = 0; i < 46; i++) oval(ctx, r() * W, 600 + r() * 150, 6 + r() * 26, 4 + r() * 11, r() > 0.5 ? '#6c2722' : '#97402e');
  },
  moon(ctx) {
    sky(ctx, ['#060a18', '#0c1530', '#1d2c56']); stars(ctx, 260, 2, 560);
    // The Earth, coming up.
    disc(ctx, 660, 220, 104, '#2f74c9'); ctx.save(); ctx.beginPath(); ctx.arc(660, 220, 104, 0, TAU); ctx.clip();
    for (const [x, y, a, b, t] of [[620, 180, 52, 30, 0.5], [668, 250, 30, 52, 0.2], [730, 190, 34, 22, -0.4]]) oval(ctx, x, y, a, b, '#4ea65f', t);
    for (const [x, y, a, b, t] of [[640, 150, 70, 11, 0.15], [690, 222, 64, 9, -0.2], [630, 286, 60, 10, 0.1]]) oval(ctx, x, y, a, b, 'rgba(255,255,255,0.8)', t);
    disc(ctx, 596, 262, 124, 'rgba(6,10,24,0.55)'); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3; ctx.setLineDash([10, 13]); ctx.beginPath(); ctx.moveTo(90, 160); ctx.bezierCurveTo(220, 60, 430, 90, 540, 150); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.translate(120, 176); ctx.rotate(-0.72); poly(ctx, [[0, -58], [17, -20], [17, 30], [-17, 30], [-17, -20]], '#f4f6fa'); poly(ctx, [[17, 8], [34, 40], [17, 34]], '#d1495b'); poly(ctx, [[-17, 8], [-34, 40], [-17, 34]], '#d1495b'); disc(ctx, 0, -10, 8, '#5bb1f5'); poly(ctx, [[-10, 32], [0, 74], [10, 32]], '#ffcf5a'); ctx.restore();
    hills(ctx, 480, 34, '#6b7285', 3); hills(ctx, 542, 24, '#8d94a5', 6); hills(ctx, 612, 14, '#aeb4c1', 11);
    const r = seededRandom(5); for (let i = 0; i < 24; i++) { const x = r() * W, y = 600 + r() * 160, a = 14 + r() * 46; oval(ctx, x, y, a, a * 0.3, '#7d8494'); oval(ctx, x + 3, y + a * 0.07, a * 0.82, a * 0.2, '#646b7c'); }
  },
  library(ctx) {
    // A reading room going back for ever, with the light coming down it.
    sky(ctx, ['#6d3f26', '#8d5a34', '#5b3420']);
    const cx = 480, cy = 320;
    for (let i = 7; i >= 0; i--) {
      const s = 0.12 + (1 - i / 7.2) * 1.0, w = 520 * s, h = 420 * s, y = cy - h * 0.62;
      ctx.fillStyle = `rgb(${96 + i * 14},${58 + i * 11},${36 + i * 9})`; ctx.fillRect(cx - w, y, w * 2, h * 1.6);
      ctx.fillStyle = `rgb(${255 - (7 - i) * 6},${232 - (7 - i) * 16},${170 - (7 - i) * 16})`; ctx.beginPath(); ctx.arc(cx, cy - h * 0.1, w * 0.8, Math.PI, 0); ctx.lineTo(cx + w * 0.8, cy + h); ctx.lineTo(cx - w * 0.8, cy + h); ctx.fill();
    }
    rays(ctx, cx, 270, 26, 'rgba(255,246,214,0.2)', 40, 620); disc(ctx, cx, 270, 46, '#fff6d8');
    const r = seededRandom(3), spine = ['#a83240', '#2f6f6a', '#d9a13c', '#31507f', '#6d8f45', '#7a4a86', '#e6d9b8', '#c0642f'];
    for (const s of [-1, 1]) for (let row = 0; row < 7; row++) {
      // Shelves in perspective: near the edge they are tall, and they shrink toward the light.
      for (let x = 0; x < 330;) {
        const w = 9 + r() * 15, near = 1 - x / 470, y = cy + (row - 2.6) * 122 * near + 40, h = 104 * near * (0.72 + r() * 0.28), px = s < 0 ? x : W - x - w;
        ctx.fillStyle = spine[Math.floor(r() * 8)]; ctx.fillRect(px, y - h, w - 1.5, h); ctx.fillStyle = 'rgba(255,240,200,0.5)'; ctx.fillRect(px, y - h * 0.82, w - 1.5, 3); x += w;
      }
      poly(ctx, s < 0 ? [[0, cy + (row - 2.6) * 122 + 40], [330, cy + (row - 2.6) * 122 * 0.298 + 40], [330, cy + (row - 2.6) * 122 * 0.298 + 45], [0, cy + (row - 2.6) * 122 + 56]] : [[W, cy + (row - 2.6) * 122 + 40], [W - 330, cy + (row - 2.6) * 122 * 0.298 + 40], [W - 330, cy + (row - 2.6) * 122 * 0.298 + 45], [W, cy + (row - 2.6) * 122 + 56]], '#4a2a19');
    }
    poly(ctx, [[330, H], [430, 440], [530, 440], [630, H]], '#9a3140');
  },
  museum(ctx) {
    sky(ctx, ['#3c6fa8', '#8fbce0', '#f8e3bd']); cloud(ctx, 170, 150, 0.9, '#ffffff'); cloud(ctx, 800, 120, 1, '#ffffff');
    ctx.fillStyle = '#efe2c6'; ctx.fillRect(120, 330, 720, 260); poly(ctx, [[90, 332], [480, 176], [870, 332]], '#f7ecd4'); poly(ctx, [[170, 318], [480, 200], [790, 318]], '#d9c49a');
    // A pediment with something in it.
    disc(ctx, 480, 280, 27, '#f7ecd4'); for (const s of [-1, 1]) { oval(ctx, 480 + s * 72, 296, 40, 12, '#f7ecd4', s * 0.12); oval(ctx, 480 + s * 150, 304, 36, 8, '#f7ecd4', s * 0.1); }
    ctx.fillStyle = '#c4ab7b'; ctx.fillRect(108, 332, 744, 20); ctx.fillStyle = '#6a5533'; ctx.fillRect(150, 370, 660, 220);
    for (let i = 0; i < 8; i++) { const x = 146 + i * 90; ctx.fillStyle = '#fbf3e0'; ctx.fillRect(x, 364, 38, 226); ctx.fillStyle = '#ddcba4'; for (let k = 0; k < 4; k++) ctx.fillRect(x + 5 + k * 9, 372, 3, 210); ctx.fillStyle = '#f1e4c6'; ctx.fillRect(x - 7, 352, 52, 14); }
    for (const [x, c] of [[214, '#a32c3f'], [394, '#1f5f5d'], [574, '#a32c3f'], [664, '#1f5f5d']]) { ctx.fillStyle = c; ctx.fillRect(x, 372, 22, 128); poly(ctx, [[x, 500], [x + 11, 486], [x + 22, 500]], '#6a5533'); }
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#e6d6b2' : '#f6ead0'; ctx.fillRect(110 - i * 22, 590 + i * 22, 740 + i * 44, 22); }
    for (const s of [60, 900]) { ctx.fillStyle = '#c4ab7b'; ctx.fillRect(s - 42, 560, 84, 120); oval(ctx, s, 540, 46, 24, '#8a6a34'); disc(ctx, s + (s < 400 ? 34 : -34), 512, 22, '#8a6a34'); }
  },
  sea(ctx) {
    sky(ctx, ['#4fd0e6', '#1a90b8', '#0b4a78', '#082f55']);
    ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = '#e6fbff'; for (let i = 0; i < 8; i++) poly(ctx, [[120 + i * 100, 0], [170 + i * 100, 0], [40 + i * 130, 620], [-60 + i * 130, 620]], '#e6fbff'); ctx.restore();
    // A whale going over, and a ship's bones.
    oval(ctx, 560, 170, 190, 50, '#143f68', -0.06); poly(ctx, [[370, 176], [286, 120], [320, 180], [280, 226]], '#143f68'); oval(ctx, 610, 196, 130, 24, '#3f7ba6', -0.06); disc(ctx, 700, 160, 5, '#dff4ff'); poly(ctx, [[560, 200], [520, 262], [600, 212]], '#103655');
    const r = seededRandom(6); for (let i = 0; i < 34; i++) { const x = 120 + r() * 700, y = 260 + r() * 150, s = 7 + r() * 8, c = ['#ffcf3a', '#ff8a4c', '#f4f7ff'][i % 3]; oval(ctx, x, y, s, s * 0.55, c); poly(ctx, [[x - s * 0.8, y], [x - s * 1.7, y - s * 0.6], [x - s * 1.7, y + s * 0.6]], c); }
    hills(ctx, 540, 26, '#0c3f66', 4); 
    for (let i = 0; i < 30; i++) { const x = (i / 29) * W, b = 660 + Math.sin(i * 2.4) * 34, c = ['#ef5d7e', '#f59f3a', '#8f5bd0', '#ffd24a', '#3cc0a4'][i % 5]; if (i % 3 === 0) { ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineWidth = 12; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x, b + 30); ctx.quadraticCurveTo(x + k * 9, b - 30, x + k * 24, b - 68 - ((i * 7 + k) % 4) * 10); ctx.stroke(); } } else { disc(ctx, x, b, 30 + (i % 4) * 8, c); disc(ctx, x - 9, b - 10, 13, 'rgba(255,255,255,0.18)'); } }
    hills(ctx, 704, 12, '#d9c58d', 8);
  },
  voyage(ctx) {
    sky(ctx, ['#5a1630', '#a82a45', '#e8636a']);
    // Down the inside of an artery.
    for (let i = 9; i >= 0; i--) { const s = i / 9; ctx.fillStyle = `rgb(${120 + (9 - i) * 13},${26 + (9 - i) * 12},${48 + (9 - i) * 9})`; ctx.beginPath(); for (let k = 0; k <= 60; k++) { const a = (k / 60) * TAU, w = 1 + 0.035 * Math.sin(a * 9 + i); ctx.lineTo(480 + Math.cos(a) * (60 + s * 620) * w, 330 + Math.sin(a) * (44 + s * 480) * w); } ctx.fill(); }
    disc(ctx, 480, 330, 60, '#ffd9b8'); disc(ctx, 480, 330, 34, '#fff4e0');
    const r = seededRandom(9); for (let i = 0; i < 30; i++) { const a = r() * TAU, d = 120 + r() * 400, s = d / 420, x = 480 + Math.cos(a) * d, y = 330 + Math.sin(a) * d * 0.76, t = a + r(); oval(ctx, x, y, 48 * s, 32 * s, '#c2202f', t); oval(ctx, x, y, 28 * s, 16 * s, '#8f1424', t); oval(ctx, x - 10 * s, y - 9 * s, 14 * s, 5 * s, 'rgba(255,190,180,0.5)', t); }
    for (const [x, y, s] of [[250, 210, 40], [760, 470, 52]]) { disc(ctx, x, y, s, '#f7efe6'); for (let i = 0; i < 12; i++) disc(ctx, x + Math.cos((i / 12) * TAU) * s, y + Math.sin((i / 12) * TAU) * s, s * 0.2, '#efe2d6'); disc(ctx, x - s * 0.2, y, s * 0.36, '#a98ac4'); disc(ctx, x + s * 0.3, y - s * 0.14, s * 0.28, '#a98ac4'); }
    // The little submarine.
    oval(ctx, 640, 268, 66, 32, '#ffcf3a'); ctx.fillStyle = '#ffcf3a'; ctx.fillRect(622, 218, 34, 30); for (const x of [612, 640, 668]) { disc(ctx, x, 268, 10, '#22303f'); disc(ctx, x, 268, 7, '#9be3ff'); } poly(ctx, [[578, 268], [548, 246], [548, 290]], '#e08a1e');
  },
  bugs(ctx) {
    sky(ctx, ['#7fd0ee', '#c9eeca', '#f6f3b6']);
    rays(ctx, 250, 170, 20, 'rgba(255,252,214,0.4)', 60); disc(ctx, 250, 170, 58, '#fff7b0');
    const r = seededRandom(12);
    const blade = (x, h, lean, w, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w, H); ctx.quadraticCurveTo(x - w + lean * 0.3, H - h * 0.6, x + lean, H - h); ctx.quadraticCurveTo(x + w + lean * 0.3, H - h * 0.55, x + w, H); ctx.fill(); };
    for (let i = 0; i < 22; i++) blade(r() * W, 420 + r() * 260, (r() - 0.5) * 300, 15 + r() * 14, '#9fd07a');
    // A poppy and a daisy as tall as trees.
    for (const [x, y, s, c, m] of [[170, 300, 1.2, '#ffffff', '#ffc93c'], [790, 236, 1.5, '#e8453c', '#3a2430'], [620, 380, 0.8, '#b67be0', '#ffe27a']]) { ctx.strokeStyle = '#4f9440'; ctx.lineWidth = 15 * s; ctx.beginPath(); ctx.moveTo(x + 30, H); ctx.quadraticCurveTo(x + 40, 500, x, y); ctx.stroke(); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; oval(ctx, x + Math.cos(a) * 52 * s, y + Math.sin(a) * 52 * s, 38 * s, 20 * s, c, a); } disc(ctx, x, y, 30 * s, m); }
    for (let i = 0; i < 26; i++) blade(r() * W, 280 + r() * 260, (r() - 0.5) * 240, 17 + r() * 14, i % 2 ? '#4f9b43' : '#6db551');
    // A ladybird on a blade, and a bee.
    ctx.save(); ctx.translate(410, 296); ctx.rotate(-0.5); oval(ctx, 0, 0, 48, 35, '#e0342c'); disc(ctx, 46, 0, 19, '#22262e'); ctx.strokeStyle = '#22262e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(34, 0); ctx.stroke(); for (const [x, y] of [[-20, -15], [8, -18], [-18, 16], [12, 17]]) disc(ctx, x, y, 7, '#22262e'); ctx.restore();
    oval(ctx, 560, 170, 30, 20, '#ffcf3a'); ctx.fillStyle = '#2b2620'; for (const x of [548, 564]) ctx.fillRect(x, 151, 7, 38); oval(ctx, 550, 146, 22, 10, 'rgba(255,255,255,0.75)', -0.6); oval(ctx, 574, 144, 22, 10, 'rgba(255,255,255,0.75)', 0.4);
    hills(ctx, 712, 14, '#7a5a34', 3);
  },
  robots(ctx) {
    sky(ctx, ['#3a2f86', '#7a4fc0', '#f58fb4', '#ffd9a0']);
    rays(ctx, 480, 440, 30, 'rgba(255,235,190,0.2)', 60);
    const r = seededRandom(14); for (let i = 0; i < 17; i++) { const w = 44 + r() * 40, h = 150 + r() * 210, x = i * 58 - 20; ctx.fillStyle = i % 2 ? '#4b3a93' : '#5d47a8'; ctx.fillRect(x, 560 - h, w, h); ctx.fillStyle = '#ffe08a'; for (let a = 0; a < 3; a++) for (let b = 0; b < h / 26 - 1; b++) if (r() > 0.45) ctx.fillRect(x + 8 + a * 14, 568 - h + b * 26, 7, 11); }
    // Two great robots, and gears for a sun.
    const gear = (x, y, q, n, c, hole) => { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * TAU, d = i % 4 < 2 ? q : q * 0.82; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } ctx.fill(); disc(ctx, x, y, q * 0.42, hole); };
    gear(230, 190, 92, 12, '#ffcf3a', '#6a4bb4'); gear(364, 130, 52, 9, '#ff8a5c', '#5c44a8'); gear(770, 170, 74, 11, '#4fc6e0', '#6a4bb4');
    const bot = (x, y, s, c, d) => { ctx.fillStyle = d; ctx.fillRect(x - 5 * s, y - 214 * s, 10 * s, 30 * s); disc(ctx, x, y - 218 * s, 11 * s, '#ffcf3a'); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y - 130 * s, 62 * s, Math.PI, 0); ctx.lineTo(x + 62 * s, y - 104 * s); ctx.lineTo(x - 62 * s, y - 104 * s); ctx.fill(); ctx.fillStyle = '#1e2a3a'; ctx.fillRect(x - 48 * s, y - 150 * s, 96 * s, 36 * s); for (const e of [-1, 1]) disc(ctx, x + e * 23 * s, y - 132 * s, 12 * s, '#7df3ff'); ctx.fillStyle = c; ctx.fillRect(x - 76 * s, y - 96 * s, 152 * s, 130 * s); ctx.fillStyle = d; ctx.fillRect(x - 46 * s, y - 70 * s, 92 * s, 60 * s); for (const e of [-1, 1]) { ctx.strokeStyle = d; ctx.lineWidth = 26 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + e * 92 * s, y - 76 * s); ctx.lineTo(x + e * 122 * s, y - (e > 0 ? 150 : 10) * s); ctx.stroke(); } };
    bot(160, 640, 1.15, '#22b3cc', '#157f94'); bot(806, 650, 1.25, '#e8503f', '#a83427');
    ctx.fillStyle = '#2d2566'; ctx.fillRect(0, 660, W, 140); ctx.fillStyle = '#ffcf3a'; for (let i = 0; i < 14; i++) ctx.fillRect(i * 74, 700, 40, 8);
  },
  // Every other world: a map with a hundred roads on it, and a sky full of balloons.
  worlds(ctx) {
    sky(ctx, ['#1c4f6e', '#3f9aa4', '#f7e2a8']);
    rays(ctx, 480, 420, 32, 'rgba(255,245,205,0.24)', 80); 
    disc(ctx, 480, 430, 170, '#3d86c6'); ctx.save(); ctx.beginPath(); ctx.arc(480, 430, 170, 0, TAU); ctx.clip();
    for (const [x, y, a, b, t] of [[410, 350, 74, 44, 0.4], [440, 480, 38, 72, 0.2], [560, 380, 60, 46, -0.3], [580, 500, 44, 40, 0.1], [500, 590, 90, 18, 0]]) oval(ctx, x, y, a, b, '#6dbb62', t);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; for (const k of [0.25, 0.6, 0.9]) { ctx.beginPath(); ctx.ellipse(480, 430, 170 * k, 170, 0, 0, TAU); ctx.stroke(); } for (const y of [350, 430, 510]) { ctx.beginPath(); ctx.moveTo(300, y); ctx.lineTo(660, y); ctx.stroke(); } ctx.restore();
    ctx.strokeStyle = '#dca63c'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(480, 430, 186, 0, TAU); ctx.stroke();
    for (const [x, y, s, a, b] of [[170, 190, 1.2, '#e0455f', '#fff3d6'], [770, 160, 1.4, '#8a5cf5', '#ffd23c'], [310, 110, 0.7, '#35a56f', '#fff3d6'], [640, 90, 0.75, '#f08a24', '#fff3d6'], [880, 330, 0.8, '#3d7ff0', '#ffd23c'], [84, 370, 0.8, '#f08a24', '#fff3d6']]) {
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? a : b; ctx.beginPath(); ctx.ellipse(x, y, 56 * s * (1 - i / 6), 62 * s, 0, 0, TAU); ctx.fill(); }
      poly(ctx, [[x - 36 * s, y + 46 * s], [x + 36 * s, y + 46 * s], [x + 12 * s, y + 84 * s], [x - 12 * s, y + 84 * s]], a); ctx.fillStyle = '#7a5433'; ctx.fillRect(x - 11 * s, y + 90 * s, 22 * s, 16 * s);
    }
    // Pyramids, a cathedral, a tower, a castle: a few of the places it goes to.
    poly(ctx, [[40, 660], [150, 520], [260, 660]], '#d9a65a'); poly(ctx, [[150, 520], [260, 660], [176, 660]], '#b98444'); poly(ctx, [[210, 660], [280, 570], [350, 660]], '#cf9a50');
    poly(ctx, [[700, 660], [724, 500], [736, 440], [748, 500], [772, 660]], '#5b6b7f'); ctx.fillStyle = '#5b6b7f'; ctx.fillRect(712, 560, 48, 8); 
    ctx.fillStyle = '#e9ddc2'; ctx.fillRect(800, 580, 130, 80); for (const x of [800, 850, 904]) { ctx.fillRect(x, 540, 26, 60); poly(ctx, [[x - 4, 542], [x + 13, 500], [x + 30, 542]], '#c0453f'); }
    hills(ctx, 664, 10, '#4c8f55', 5); hills(ctx, 712, 10, '#35713f', 9);
  },
};

/** `scene` names the picture and `title` is lettered on the board over the arch. */
export function pavilionMural({ scene = 'park', title = '', accent = '#3da35d', number = null } = {}) {
  const g = group();
  const texture = painted(W, H + NAME, (ctx) => {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    (SCENES[scene] || SCENES.park)(ctx);
    ctx.restore();
    ctx.fillStyle = '#16202e'; ctx.fillRect(0, H, W, NAME);
    ctx.fillStyle = accent; ctx.fillRect(0, H + 4, W, 9); ctx.fillRect(0, H + NAME - 12, W, 9);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe3a0';
    const text = number != null ? `${number}  ·  ${title}` : title;
    fit(ctx, text, W * 0.92, 82); ctx.fillText(text, W / 2, H + NAME / 2 + 5);
  });
  const total = H + NAME;
  const picture = new THREE.ShapeGeometry(archShape(HALL.half + 0.1, HALL.spring), 1);
  { const p = picture.attributes.position, uv = picture.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * HALL.half) + 0.5, 1 - ((1 - p.getY(i) / ARCH_TOP) * H) / total); }
  const board = new THREE.PlaneGeometry(27, 27 * (NAME / W)).translate(0, HALL.wallTop + 0.4, 1.9);
  { const uv = board.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (NAME / total)); }
  // Unlit: it faces away from the sun as often as toward it, and a picture is a picture either way.
  const material = new THREE.MeshBasicMaterial({ map: texture, color: 0xf2ece0 });
  for (const geometry of [picture, board]) { const m = new THREE.Mesh(geometry, material); g.add(m); }
  return scenery(g);
}
export const MURAL_SCENES = Object.keys(SCENES);
void FAIR;
