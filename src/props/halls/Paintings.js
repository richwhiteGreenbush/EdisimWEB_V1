// The six ways of painting, each drawn IN THE STYLE OF a movement and never after one canvas.
import * as THREE from 'three';
import { canvasTexture, seededRandom, randomIn } from '../../PropKit.js';

const PAINTING_STYLES = {
  // De Stijl: black grid, white ground, primaries only.
  destijl(ctx, w, h) {
    ctx.fillStyle = '#f5f2ea';
    ctx.fillRect(0, 0, w, h);
    const blocks = [
      [0, 0, 0.36, 0.42, '#d42a2a'],
      [0.62, 0.0, 0.38, 0.2, '#2b57b8'],
      [0.36, 0.62, 0.26, 0.38, '#f2c400'],
      [0.62, 0.58, 0.38, 0.24, '#d42a2a'],
      [0, 0.78, 0.2, 0.22, '#1b1b1b'],
    ];
    for (const [x, y, bw, bh, color] of blocks) {
      ctx.fillStyle = color;
      ctx.fillRect(x * w, y * h, bw * w, bh * h);
    }
    ctx.fillStyle = '#111111';
    for (const x of [0.36, 0.62]) ctx.fillRect(x * w - 8, 0, 16, h);
    for (const y of [0.2, 0.42, 0.58, 0.78]) ctx.fillRect(0, y * h - 8, w, 16);
  },

  // Color Field: stacked soft-edged rectangles floating on a saturated ground.
  colorfield(ctx, w, h) {
    ctx.fillStyle = '#8c2f1d';
    ctx.fillRect(0, 0, w, h);
    const bands = [
      [0.09, 0.08, 0.82, 0.36, '#e8913a'],
      [0.11, 0.5, 0.78, 0.2, '#f2d7a0'],
      [0.1, 0.74, 0.8, 0.18, '#59160f'],
    ];
    for (const [x, y, bw, bh, color] of bands) {
      ctx.fillStyle = color;
      // Many low-alpha passes shrinking inward give the feathered edge the style
      // depends on -- a hard fillRect reads as a flag, not a Color Field canvas.
      for (let i = 0; i < 26; i++) {
        ctx.globalAlpha = 0.09;
        const inset = i * 2.2;
        ctx.fillRect(x * w + inset, y * h + inset, bw * w - inset * 2, bh * h - inset * 2);
      }
      ctx.globalAlpha = 1;
    }
  },

  // Post-Impressionist night: swirling directional strokes, haloed stars, dark village.
  nightsky(ctx, w, h) {
    ctx.fillStyle = '#141c3a';
    ctx.fillRect(0, 0, w, h);
    const rng = seededRandom(2024);

    ctx.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const cx = randomIn(rng, 0, w);
      const cy = randomIn(rng, 0, h * 0.78);
      const swirl = Math.sin(cx / 90) * 1.6 + Math.cos(cy / 70) * 1.1;
      const len = randomIn(rng, 10, 30);
      const blues = ['#1d2c5e', '#2b4a91', '#3f6bbd', '#8fb2e0', '#c9d8f2'];
      ctx.strokeStyle = blues[Math.floor(rng() * blues.length)];
      ctx.lineWidth = randomIn(rng, 3, 7);
      ctx.globalAlpha = randomIn(rng, 0.45, 0.95);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cx + Math.cos(swirl) * len, cy + Math.sin(swirl) * len, cx + Math.cos(swirl) * len * 2, cy + Math.sin(swirl + 0.6) * len * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const [sx, sy, r] of [[0.18, 0.2, 26], [0.44, 0.12, 18], [0.68, 0.26, 22], [0.86, 0.14, 16]]) {
      const gradient = ctx.createRadialGradient(sx * w, sy * h, 2, sx * w, sy * h, r * 2.4);
      gradient.addColorStop(0, '#fff6c8');
      gradient.addColorStop(0.4, 'rgba(247,220,120,0.55)');
      gradient.addColorStop(1, 'rgba(247,220,120,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(sx * w, sy * h, r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#101a2e';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.8);
    for (let x = 0; x <= w; x += w / 12) {
      ctx.lineTo(x, h * (0.78 + Math.sin(x / 60) * 0.03));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0a1020';
    for (const [bx, bw, bh] of [[0.12, 0.1, 0.13], [0.3, 0.14, 0.1], [0.56, 0.11, 0.15], [0.75, 0.13, 0.09]]) {
      ctx.fillRect(bx * w, h * 0.82 - bh * h, bw * w, bh * h + 40);
    }
    ctx.fillStyle = '#f4d580';
    for (let i = 0; i < 14; i++) {
      ctx.fillRect(randomIn(rng, 0.12, 0.86) * w, randomIn(rng, 0.75, 0.86) * h, 9, 12);
    }
  },

  // Ukiyo-e: flat colour, a drawn outline, a great wave with fingers of foam, and a far peak.
  ukiyoe(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.6);
    g.addColorStop(0, '#c9b98f'); g.addColorStop(0.55, '#e6d9b4'); g.addColorStop(1, '#efe6cb');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const S = Math.min(w, h), ink = '#17305c';
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // The peak, its snow running down in tongues.
    const mx = w * 0.66, my = h * 0.7, mh = h * 0.24, mw = w * 0.2;
    const slope = (t) => [mx + t * mw, my - mh * Math.exp(-3.2 * Math.abs(t)) + mh * 0.04];
    ctx.beginPath(); ctx.moveTo(mx - mw, my); for (let i = -20; i <= 20; i++) ctx.lineTo(...slope(i / 20)); ctx.lineTo(mx + mw, my); ctx.closePath();
    ctx.fillStyle = '#4f6a96'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = S * 0.005; ctx.stroke();
    ctx.beginPath(); for (let i = -6; i <= 6; i++) { const p = slope(i / 20); if (i === -6) ctx.moveTo(...p); else ctx.lineTo(...p); }
    for (let i = 6; i >= -6; i--) { const p = slope(i / 20); ctx.lineTo(p[0], p[1] + (Math.abs(i) % 2 ? mh * 0.14 : mh * 0.03)); }
    ctx.fillStyle = '#fbf8ee'; ctx.fill();
    // The sea behind, in long flat bands.
    for (let b = 0; b < 5; b++) {
      const y = h * (0.69 + b * 0.065);
      ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, y);
      for (let x = 0; x <= w; x += w / 60) ctx.lineTo(x, y + Math.sin((x / w) * (9 - b) + b * 2) * h * (0.008 + b * 0.005));
      ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = ['#8fb0c4', '#5d8cb0', '#3d6c9e', '#27528a', '#1d3f74'][b]; ctx.fill(); ctx.stroke();
    }
    // The wave: a body that rears and curls, striped along its own back.
    const back = [[-0.05, 0.98], [0.0, 0.66], [0.1, 0.36], [0.24, 0.15], [0.4, 0.13], [0.52, 0.24], [0.55, 0.38]];
    const belly = [[0.55, 0.38], [0.47, 0.34], [0.38, 0.36], [0.31, 0.5], [0.32, 0.7], [0.44, 0.86], [0.62, 0.93], [0.8, 0.99]];
    const spline = (pts, n) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x * w, y * h, 0))); return c.getPoints(n); };
    const A = spline(back, 60), B = spline(belly, 60);
    const body = () => { ctx.beginPath(); A.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); B.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.lineTo(w * 0.8, h * 1.05); ctx.lineTo(-w * 0.1, h * 1.05); ctx.closePath(); };
    body(); ctx.fillStyle = '#1f4c8c'; ctx.fill();
    ctx.save(); body(); ctx.clip();
    for (let k = 1; k < 8; k++) {
      const t = k / 8;
      ctx.beginPath(); for (let i = 0; i <= 60; i++) { const q = B[60 - Math.round((i / 60) * 60)], p = A[i]; const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.strokeStyle = k % 2 ? '#a9cbe0' : '#3f78b4'; ctx.lineWidth = S * (k % 2 ? 0.016 : 0.022); ctx.stroke();
    }
    ctx.restore(); body(); ctx.strokeStyle = ink; ctx.lineWidth = S * 0.008; ctx.stroke();
    // Foam: claws along the curl, then spray thrown clear of it.
    const rng = seededRandom(88);
    const claw = (x, y, a, r) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-r * 0.5, 0); ctx.bezierCurveTo(-r * 0.4, r * 0.9, r * 0.1, r * 1.3, r * 0.55, r * 1.15); ctx.bezierCurveTo(r * 0.2, r * 0.95, r * 0.25, r * 0.6, r * 0.5, r * 0.3); ctx.bezierCurveTo(r * 0.5, 0, r * 0.2, -r * 0.4, -r * 0.5, 0);
      ctx.fillStyle = '#fbf8ee'; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = S * 0.0045; ctx.stroke(); ctx.restore();
    };
    for (let i = 14; i < 61; i += 1.5) { const p = A[Math.round(i)] || A[60], q = A[Math.min(60, Math.round(i) + 1)], a = Math.atan2(q.y - p.y, q.x - p.x) || 0.9; ctx.beginPath(); ctx.arc(p.x, p.y, S * (0.02 + rng() * 0.012), 0, 7); ctx.fillStyle = '#fbf8ee'; ctx.fill(); ctx.stroke(); claw(p.x, p.y, a - 0.25 + (rng() - 0.5) * 0.4, S * (0.03 + (i / 60) * 0.032)); }
    for (let i = 0; i < 24; i++) { const p = B[Math.round(rng() * 9)]; claw(p.x - rng() * w * 0.03, p.y, 0.3 + rng() * 0.6, S * (0.028 + rng() * 0.02)); }
    ctx.fillStyle = '#fbf8ee';
    for (let i = 0; i < 90; i++) { const x = (0.3 + rng() * 0.36) * w, y = (0.06 + rng() * 0.5) * h; if (x < w * 0.46 && y > h * 0.3) continue; ctx.beginPath(); ctx.arc(x, y, S * (0.002 + rng() * 0.006), 0, 7); ctx.fill(); }
    // A sun disc and the printer's seal.
    ctx.fillStyle = '#c8402c'; ctx.beginPath(); ctx.arc(w * 0.84, h * 0.2, S * 0.085, 0, 7); ctx.fill();
    ctx.fillRect(w * 0.93, h * 0.07, w * 0.035, h * 0.13); ctx.fillStyle = '#efe6cb'; for (let i = 0; i < 3; i++) ctx.fillRect(w * 0.938, h * (0.085 + i * 0.038), w * 0.019, h * 0.018);
    ctx.fillStyle = 'rgba(120,95,50,0.05)'; for (let i = 0; i < 600; i++) ctx.fillRect(rng() * w, rng() * h, 20 + rng() * 60, 1);
  },

  // Pointillism: an entire landscape built only from separated dots of pure color.
  pointillist(ctx, w, h) {
    ctx.fillStyle = '#efe9d8';
    ctx.fillRect(0, 0, w, h);
    const rng = seededRandom(404);

    const bands = [
      { y0: 0, y1: 0.46, palette: ['#8fc4e8', '#bcdcf2', '#e9f2f7', '#7fb0dd'] },
      { y0: 0.46, y1: 0.58, palette: ['#4f8f4a', '#6fae57', '#3d7440', '#9bc46a'] },
      { y0: 0.58, y1: 1, palette: ['#c9c05e', '#e0d581', '#a8a047', '#f0e6a4', '#7e8f42'] },
    ];
    for (const band of bands) {
      const count = Math.round((band.y1 - band.y0) * 26000);
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = band.palette[Math.floor(rng() * band.palette.length)];
        const x = randomIn(rng, 0, w);
        const y = randomIn(rng, band.y0, band.y1) * h;
        ctx.beginPath();
        ctx.arc(x, y, randomIn(rng, 2.2, 4.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // A tree, still made only of dots.
    for (let i = 0; i < 2600; i++) {
      const angle = randomIn(rng, 0, Math.PI * 2);
      const radius = Math.sqrt(rng()) * w * 0.11;
      ctx.fillStyle = ['#2f5f33', '#4b8340', '#78a84f', '#274d2c'][Math.floor(rng() * 4)];
      ctx.beginPath();
      ctx.arc(w * 0.76 + Math.cos(angle) * radius, h * 0.34 + Math.sin(angle) * radius * 1.2, randomIn(rng, 2.4, 4.6), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = ['#6b4a2a', '#8a6238', '#4d3520'][Math.floor(rng() * 3)];
      ctx.beginPath();
      ctx.arc(w * 0.76 + randomIn(rng, -12, 12), randomIn(rng, 0.44, 0.66) * h, randomIn(rng, 2.4, 4.2), 0, Math.PI * 2);
      ctx.fill();
    }
  },

  // Geometric abstraction: circles, wedges and hard lines, weighed against each other on a light ground.
  geometric(ctx, w, h) {
    ctx.fillStyle = '#f1e8d6'; ctx.fillRect(0, 0, w, h);
    const S = Math.min(w, h), C = (x, y, r, f, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x * w, y * h, r * S, 0, 7); ctx.fill(); ctx.globalAlpha = 1; };
    const L = (x0, y0, x1, y1, t, f = '#1d1d1f') => { ctx.strokeStyle = f; ctx.lineWidth = t * S; ctx.beginPath(); ctx.moveTo(x0 * w, y0 * h); ctx.lineTo(x1 * w, y1 * h); ctx.stroke(); };
    const T = (pts, f, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = f; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h))); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; };
    C(0.27, 0.33, 0.29, '#f0a8a0', 0.5); C(0.27, 0.33, 0.23, '#1d1d1f'); C(0.27, 0.33, 0.185, '#7a3f98'); C(0.3, 0.3, 0.09, '#e5383b');
    T([[0.38, 0.98], [0.62, 0.16], [0.8, 0.98]], '#8cc4e0', 0.75); T([[0.46, 0.98], [0.62, 0.42], [0.95, 0.84]], '#f3b61f', 0.85);
    C(0.72, 0.68, 0.17, '#2f7d5b', 0.85); C(0.72, 0.68, 0.1, '#f1e8d6'); C(0.72, 0.68, 0.055, '#e5383b'); C(0.87, 0.24, 0.11, '#2461b0'); C(0.9, 0.21, 0.045, '#f3b61f');
    L(0.04, 0.9, 0.97, 0.1, 0.011); L(0.12, 0.98, 0.72, 0.03, 0.006); L(0.5, 0.05, 0.96, 0.55, 0.018, '#c8402c'); L(0.02, 0.62, 0.5, 0.78, 0.022);
    for (let i = 0; i < 6; i++) L(0.08 + i * 0.022, 0.7, 0.03 + i * 0.022, 0.94, 0.006);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { ctx.fillStyle = ['#1d1d1f', '#c8402c', '#2461b0'][(i * 2 + j) % 3]; ctx.fillRect((0.41 + i * 0.028) * w, (0.06 + j * 0.04) * h, 0.028 * w, 0.04 * h); }
    ctx.strokeStyle = '#1d1d1f'; for (let i = 0; i < 4; i++) { ctx.lineWidth = S * 0.007; ctx.beginPath(); ctx.arc(0.2 * w, 0.8 * h, S * (0.05 + i * 0.028), Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }
    ctx.lineWidth = S * 0.012; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const x = 0.52 + i * 0.011, y = 0.9 + Math.sin(i * 0.5) * 0.028; if (i) ctx.lineTo(x * w, y * h); else ctx.moveTo(x * w, y * h); } ctx.stroke();
  },
};

// Every style is written for a canvas 768 across, and drawn on one as fine as the picture's size deserves.
export function paintingTexture(style, width, height) {
  const draw = PAINTING_STYLES[style] || PAINTING_STYLES.destijl;
  const w = 768, h = Math.round((w * height) / width), k = width > 6 ? 2 : 1.5;
  return canvasTexture(Math.round(w * k), Math.round(h * k), (ctx) => { ctx.scale(k, k); draw(ctx, w, h); });
}
