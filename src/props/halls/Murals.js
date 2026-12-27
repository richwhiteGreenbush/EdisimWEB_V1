// Painted walls and cloth for the museum's rooms. Each says what the room is about from the far door.
import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { chamferBox, feetBox } from './HallKit.js';

// A frieze in the manner of a painted pot: keys and waves, ships, horses and wheels, in two colours.
export function friezeTexture() {
  return canvasTexture(4096, 340, (ctx, W, H) => {
    const red = '#c65d2b', black = '#2a201b', cream = '#f0dcb4';
    ctx.fillStyle = cream; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = black; ctx.fillRect(0, 0, W, 10); ctx.fillRect(0, H - 10, W, 10); ctx.fillRect(0, 66, W, 6); ctx.fillRect(0, H - 72, W, 6);
    const key = (y, s) => { ctx.strokeStyle = black; ctx.lineWidth = s * 0.7; ctx.lineJoin = 'miter'; ctx.beginPath(); for (let x = 0; x < W; x += s * 7) { const p = [[0, 6], [0, 0], [6, 0], [6, 5], [2, 5], [2, 2.4], [4, 2.4]]; ctx.moveTo(x, y + 6 * s); for (const [a, b] of p) ctx.lineTo(x + a * s, y + b * s); ctx.moveTo(x, y + 6 * s + 1); ctx.lineTo(x + 7 * s, y + 6 * s + 1); } ctx.stroke(); };
    key(17, 6.6);
    for (let x = 0; x < W; x += 64) { ctx.fillStyle = red; ctx.beginPath(); ctx.moveTo(x, H - 14); ctx.lineTo(x + 32, H - 62); ctx.lineTo(x + 64, H - 14); ctx.fill(); }
    const base = H - 80;
    const horse = (x, f) => {
      ctx.save(); ctx.translate(x, base); ctx.scale(f, 1); ctx.fillStyle = black;
      ctx.beginPath(); ctx.moveTo(-74, -92); ctx.bezierCurveTo(-30, -108, 22, -96, 50, -106); ctx.bezierCurveTo(60, -134, 70, -152, 86, -166); ctx.lineTo(92, -178); ctx.lineTo(98, -162); ctx.lineTo(126, -138); ctx.lineTo(116, -126); ctx.lineTo(92, -134); ctx.bezierCurveTo(88, -110, 84, -84, 70, -70); ctx.lineTo(82, -36); ctx.lineTo(74, 0); ctx.lineTo(60, 0); ctx.lineTo(66, -36); ctx.lineTo(48, -62); ctx.lineTo(40, 0); ctx.lineTo(27, 0); ctx.lineTo(28, -62); ctx.bezierCurveTo(0, -56, -30, -58, -46, -62); ctx.lineTo(-34, -32); ctx.lineTo(-44, 0); ctx.lineTo(-57, 0); ctx.lineTo(-50, -32); ctx.lineTo(-68, -58); ctx.lineTo(-84, 0); ctx.lineTo(-97, 0); ctx.lineTo(-86, -64); ctx.bezierCurveTo(-94, -84, -86, -92, -74, -92); ctx.fill();
      ctx.lineWidth = 11; ctx.strokeStyle = black; ctx.beginPath(); ctx.moveTo(-82, -86); ctx.bezierCurveTo(-116, -92, -112, -44, -122, -18); ctx.stroke();
      ctx.strokeStyle = cream; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(58, -112); ctx.lineTo(82, -152); ctx.stroke(); ctx.fillStyle = cream; ctx.beginPath(); ctx.arc(98, -148, 4, 0, 7); ctx.fill(); ctx.restore();
    };
    const ship = (x) => {
      ctx.save(); ctx.translate(x, base); ctx.fillStyle = black;
      ctx.beginPath(); ctx.moveTo(-190, -62); ctx.bezierCurveTo(-150, -10, 130, -10, 176, -48); ctx.bezierCurveTo(196, -76, 188, -112, 160, -120); ctx.bezierCurveTo(176, -92, 160, -64, 130, -60); ctx.lineTo(-150, -58); ctx.fill();
      ctx.fillRect(-6, -178, 10, 130); ctx.fillStyle = red; ctx.beginPath(); ctx.moveTo(-88, -170); ctx.lineTo(86, -170); ctx.bezierCurveTo(104, -130, 96, -104, 78, -84); ctx.lineTo(-80, -84); ctx.bezierCurveTo(-64, -110, -70, -140, -88, -170); ctx.fill(); ctx.strokeStyle = black; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); for (let k = -1; k < 2; k++) { ctx.moveTo(k * 44, -168); ctx.quadraticCurveTo(k * 44 + 14, -126, k * 44, -86); } ctx.stroke();
      ctx.lineWidth = 6; ctx.beginPath(); for (let k = 0; k < 9; k++) { ctx.moveTo(-124 + k * 29, -36); ctx.lineTo(-146 + k * 29, 0); } ctx.stroke();
      ctx.fillStyle = cream; ctx.beginPath(); ctx.arc(-158, -50, 7, 0, 7); ctx.fill(); ctx.restore();
      ctx.strokeStyle = red; ctx.lineWidth = 6; for (let k = 0; k < 11; k++) { ctx.beginPath(); ctx.arc(x - 210 + k * 42, base, 15, Math.PI, 0); ctx.stroke(); }
    };
    const rosette = (x, y, r) => { for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; ctx.fillStyle = k % 2 ? red : black; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.42, 0, 7); ctx.fill(); } ctx.fillStyle = red; ctx.beginPath(); ctx.arc(x, y, r * 0.4, 0, 7); ctx.fill(); };
    for (let k = 0; k < 4; k++) { const x = k * 1024; horse(x + 150, 1); horse(x + 420, 1); ship(x + 780); rosette(x + 286, base - 150, 22); rosette(x + 552, base - 140, 22); rosette(x + 30, base - 130, 18); }
    const rng = seededRandom(4); for (let i = 0; i < 2600; i++) { ctx.fillStyle = rng() > 0.5 ? 'rgba(240,220,180,0.25)' : 'rgba(60,40,30,0.1)'; ctx.fillRect(rng() * W, rng() * H, 1 + rng() * 5, 1 + rng() * 3); }
  });
}

// The music room's wall really is a tune: the opening of Beethoven's Ode to Joy, one bar after another.
export function tuneTexture() {
  return canvasTexture(4096, 480, (ctx, W, H) => {
    ctx.fillStyle = '#4c6da6'; ctx.fillRect(0, 0, W, H);
    const gold = '#f3cf6b', gap = 40, y0 = H / 2 + gap * 2; // y0 is the bottom line, E
    ctx.strokeStyle = gold; ctx.fillStyle = gold; ctx.lineWidth = 5;
    for (const [y, t] of [[8, 9], [28, 4], [H - 17, 9], [H - 32, 4]]) ctx.fillRect(0, y, W, t);
    const swell = (x) => Math.sin((x / W) * 6.283 * 1.5) * 34;
    for (let l = 0; l < 5; l++) { ctx.beginPath(); for (let x = 0; x <= W; x += 16) { const y = y0 - l * gap + swell(x); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
    const step = { C: -2, D: -1, E: 0, F: 1, G: 2 };
    const tune = 'E E F G | G F E D | C C D E | E. D, D- | E E F G | G F E D | C C D E | D. C, C-'.split(' ');
    const x0 = 300, dx = (W - x0 - 90) / tune.length;
    { // a treble clef drawn as a line, so no font is needed
      const cx = 140, cy = y0 - gap + swell(140); ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + 6, cy + 4); ctx.bezierCurveTo(cx + 44, cy - 44, cx - 34, cy - 62, cx - 44, cy - 6); ctx.bezierCurveTo(cx - 50, cy + 56, cx + 72, cy + 58, cx + 66, cy - 14); ctx.bezierCurveTo(cx + 56, cy - 86, cx - 74, cy - 70, cx - 74, cy + 8); ctx.moveTo(cx - 62, cy - 34); ctx.bezierCurveTo(cx - 30, cy - 110, cx + 56, cy - 140, cx + 34, cy - 216); ctx.bezierCurveTo(cx + 10, cy - 236, cx - 12, cy - 180, cx - 4, cy - 130); ctx.lineTo(cx + 30, cy + 104); ctx.bezierCurveTo(cx + 26, cy + 146, cx - 34, cy + 138, cx - 30, cy + 104); ctx.stroke(); ctx.beginPath(); ctx.arc(cx - 22, cy + 106, 15, 0, 7); ctx.fill();
    }
    tune.forEach((t, i) => {
      const x = x0 + (i + 0.5) * dx;
      if (t === '|') { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y0 + swell(x)); ctx.lineTo(x, y0 - gap * 4 + swell(x)); ctx.stroke(); return; }
      const y = y0 - step[t[0]] * (gap / 2) + swell(x), half = t[1] === '-';
      if (t[0] === 'C') { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 42, y); ctx.lineTo(x + 42, y); ctx.stroke(); }
      ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35); ctx.beginPath(); ctx.ellipse(0, 0, 27, 19, 0, 0, 7); if (half) { ctx.lineWidth = 9; ctx.stroke(); } else ctx.fill(); ctx.restore();
      ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + 24, y - 8); ctx.lineTo(x + 24, y - 140); ctx.stroke();
      if (t[1] === ',') { ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x + 24, y - 138); ctx.bezierCurveTo(x + 30, y - 100, x + 66, y - 96, x + 50, y - 46); ctx.stroke(); }
      if (t[1] === '.') { ctx.beginPath(); ctx.arc(x + 46, y - 8, 8, 0, 7); ctx.fill(); }
    });
  });
}

// A mural pasted on a wall face: `frame` is one of roomFaces, u its middle along the wall.
export function mural(texture, frame, u, y, w, h, repeat = 1, glow = 0.3) {
  texture.wrapS = THREE.RepeatWrapping; texture.repeat.set(repeat, 1);
  const q = new THREE.PlaneGeometry(w, h).translate(u, y, 0.05).applyMatrix4(frame.matrix);
  const m = mesh(q, standard({ map: texture, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: glow, roughness: 0.9 }));
  m.castShadow = false;
  return m;
}

// Long cloths with shields between them, for the knights' hall. Slots 'cloth' and 'gold' on a Parts.
export function heraldry(P, faces, list) {
  const shield = (s) => { const q = new THREE.Shape(); q.moveTo(-s, s); q.lineTo(s, s); q.lineTo(s, -s * 0.2); q.quadraticCurveTo(s * 0.92, -s * 1.02, 0, -s * 1.5); q.quadraticCurveTo(-s * 0.92, -s * 1.02, -s, -s * 0.2); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.08, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); };
  const flat = (pts, z) => { const q = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))); return q.translate(0, 0, z); };
  const put = (slot, geo, f, u, y, color) => P.add(slot, geo.translate(u, y, 0).applyMatrix4(f.matrix), color);
  for (const { side, at, y, kind, a, b } of list) {
    const f = faces[side], u = f.uOf(at);
    if (kind === 'banner') {
      const w = 1.7, h = 9;
      const s = new THREE.Shape([[-w, 0], [w, 0], [w, -h], [w * 0.5, -h - 1], [0, -h], [-w * 0.5, -h - 1], [-w, -h]].map(([x, q]) => new THREE.Vector2(x, q)));
      put('cloth', new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }).translate(0, 0, 0.32), f, u, y, a);
      put('cloth', flat([[-w * 0.16, 0], [w * 0.16, 0], [w * 0.16, -h], [-w * 0.16, -h]], 0.385), f, u, y, b);
      put('cloth', flat([[-w, -h * 0.34], [0, -h * 0.24], [w, -h * 0.34], [w, -h * 0.46], [0, -h * 0.36], [-w, -h * 0.46]], 0.39), f, u, y, b);
      put('gold', new THREE.CylinderGeometry(0.09, 0.09, w * 2 + 0.7, 10).rotateZ(Math.PI / 2).translate(0, 0.05, 0.34), f, u, y, 0xd0a040);
      for (const k of [-1, 1]) put('gold', new THREE.SphereGeometry(0.17, 10, 8).translate(k * (w + 0.38), 0.05, 0.34), f, u, y, 0xd0a040);
    } else {
      put('gold', shield(1.34), f, u, y, 0xd0a040);
      put('cloth', shield(1.18).translate(0, 0, 0.1), f, u, y, a);
      const Z = 0.375;
      if (kind === 'cross') { put('cloth', flat([[-0.2, 1.18], [0.2, 1.18], [0.2, -1.5], [-0.2, -1.5]], Z), f, u, y, b); put('cloth', flat([[-1.18, 0.42], [1.18, 0.42], [1.18, 0.04], [-1.18, 0.04]], Z), f, u, y, b); }
      if (kind === 'chevron') put('cloth', flat([[-1.18, -0.32], [0, 0.62], [1.18, -0.32], [1.1, -0.74], [0, 0.12], [-1.1, -0.74]], Z), f, u, y, b);
      if (kind === 'bars') for (const q of [0.72, 0.02, -0.68]) put('cloth', flat([[-1.1, q + 0.18], [1.1, q + 0.18], [0.98, q - 0.18], [-0.98, q - 0.18]], Z), f, u, y, b);
      if (kind === 'star') { const p = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.34 : 0.86, t = Math.PI / 2 + (k / 10) * 6.283; p.push([Math.cos(t) * r, Math.sin(t) * r]); } put('cloth', flat(p, Z), f, u, y, b); }
    }
  }
}

// A six-fold screen: gold leaf, a stream, pines and two cranes.
export function foldingScreen({ width = 15, height = 6.6 } = {}) {
  const g = group(), n = 6, w = width / n;
  const art = canvasTexture(2048, Math.round((2048 * height) / width), (ctx, W, H) => {
    const rng = seededRandom(12);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 7; j++) { const v = rng() * 24; ctx.fillStyle = `rgb(${222 - v},${178 - v},${86 - v})`; ctx.fillRect((i / 14) * W, (j / 7) * H, W / 14 + 1, H / 7 + 1); }
    ctx.fillStyle = '#c2402f'; ctx.beginPath(); ctx.arc(W * 0.74, H * 0.24, H * 0.13, 0, 7); ctx.fill();
    ctx.fillStyle = '#24568c'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * 0.82); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * (0.83 + 0.05 * Math.sin(x / 210) + 0.02 * Math.sin(x / 71))); ctx.lineTo(W, H); ctx.fill();
    ctx.strokeStyle = '#8fc0dc'; ctx.lineWidth = 5; for (let k = 0; k < 5; k++) { ctx.beginPath(); for (let x = 0; x <= W; x += 20) { const y = H * (0.87 + k * 0.03 + 0.035 * Math.sin(x / 210 + k * 0.3)); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.strokeStyle = '#4d3322'; ctx.lineCap = 'round'; // the pine
    const limb = (pts, l) => { ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); ctx.stroke(); };
    limb([[W * 0.05, H * 0.9], [W * 0.1, H * 0.62], [W * 0.02, H * 0.4], [W * 0.13, H * 0.16]], 40); limb([[W * 0.075, H * 0.5], [W * 0.16, H * 0.46], [W * 0.2, H * 0.38], [W * 0.3, H * 0.4]], 20); limb([[W * 0.09, H * 0.3], [W * 0.16, H * 0.24], [W * 0.2, H * 0.2], [W * 0.25, H * 0.22]], 15);
    for (const [x, y, s] of [[0.12, 0.13, 1.2], [0.2, 0.36, 1], [0.29, 0.38, 1.1], [0.25, 0.2, 0.9], [0.05, 0.27, 1], [0.15, 0.48, 0.8]]) for (let k = 0; k < 4; k++) { ctx.fillStyle = ['#2f6b45', '#3f8a57', '#276040', '#5aa269'][k]; ctx.beginPath(); ctx.ellipse(x * W + (k - 1.5) * 46 * s, y * H - (k % 2) * 16, 62 * s, 22 * s, 0, Math.PI, 0); ctx.fill(); }
    const crane = (x, y, s, f, head) => {
      ctx.save(); ctx.translate(x * W, y * H); ctx.scale(s * f, s); ctx.lineCap = 'round';
      ctx.strokeStyle = '#2b2a2a'; ctx.lineWidth = 7; for (const q of [-6, 16]) { ctx.beginPath(); ctx.moveTo(q, 40); ctx.lineTo(q + 8, 104); ctx.lineTo(q - 2, 170); ctx.lineTo(q + 24, 174); ctx.stroke(); }
      ctx.fillStyle = '#fbfaf4'; ctx.beginPath(); ctx.moveTo(62, -8); ctx.bezierCurveTo(40, 62, -50, 74, -108, 40); ctx.bezierCurveTo(-60, 6, 0, -40, 62, -8); ctx.fill();
      ctx.fillStyle = '#262626'; ctx.beginPath(); ctx.moveTo(-54, 34); ctx.bezierCurveTo(-110, 40, -136, 70, -132, 104); ctx.bezierCurveTo(-108, 78, -72, 72, -36, 62); ctx.fill();
      ctx.strokeStyle = '#fbfaf4'; ctx.lineWidth = 19; ctx.beginPath(); ctx.moveTo(50, -2); ctx.bezierCurveTo(96, -40, 48, -90, 82, head); ctx.stroke();
      ctx.strokeStyle = '#262626'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(68, -46); ctx.bezierCurveTo(66, -74, 66, -90, 78, head + 14); ctx.stroke();
      ctx.fillStyle = '#fbfaf4'; ctx.beginPath(); ctx.arc(86, head, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#d13a2c'; ctx.beginPath(); ctx.arc(86, head - 8, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#4d5a42'; ctx.beginPath(); ctx.moveTo(96, head - 5); ctx.lineTo(146, head + 6); ctx.lineTo(96, head + 6); ctx.fill(); ctx.restore();
    };
    crane(0.52, 0.52, 1.5, 1, -142); crane(0.9, 0.56, 1.3, -1, -128);
    for (const [x, y] of [[0.42, 0.88], [0.66, 0.9], [0.98, 0.86]]) for (let k = 0; k < 9; k++) { ctx.strokeStyle = '#3b7f4c'; ctx.lineWidth = 6; const a = -1.57 + (k - 4) * 0.13; ctx.beginPath(); ctx.moveTo(x * W, y * H); ctx.quadraticCurveTo(x * W + Math.cos(a) * 60, y * H + Math.sin(a) * 70, x * W + Math.cos(a) * 120, y * H + Math.sin(a) * 108); ctx.stroke(); }
  });
  const panels = [], frames = [];
  for (let i = 0; i < n; i++) {
    const turn = (i % 2 ? -1 : 1) * 0.34, x = -width / 2 * Math.cos(0.34) + (i + 0.5) * w * Math.cos(0.34), q = new THREE.PlaneGeometry(w - 0.24, height - 0.3), uv = q.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setX(k, (i + uv.getX(k)) / n);
    const z = 0;
    panels.push({ geometry: q.translate(0, 0, 0.075), color: 0xffffff, position: [x, height / 2 + 0.1, z], rotation: [0, turn, 0] });
    frames.push({ geometry: chamferBox(w - 0.02, height, 0.13, 0.04), color: 0x2b1a16, position: [x, height / 2 + 0.1, z], rotation: [0, turn, 0] });
    for (const s of [-1, 1]) frames.push({ geometry: feetBox(0.2, 0.2, 0.16), color: 0xd0a040, position: [x + Math.cos(turn) * s * (w / 2 - 0.12), height - 0.02, z - Math.sin(turn) * s * (w / 2 - 0.12)], rotation: [0, turn, 0] });
  }
  const face = mesh(mergeParts(panels), standard({ vertexColors: true, map: art, emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.22, roughness: 0.55, metalness: 0.1 })); face.castShadow = false;
  g.add(mesh(mergeParts(frames), standard({ vertexColors: true, roughness: 0.4 })), face);
  return g;
}

// Strip-woven cloth, hung from a pole: narrow bands of checks and steps sewn edge to edge.
export function wovenCloth({ width = 7.6, height = 9.4 } = {}) {
  const g = group();
  const art = canvasTexture(1024, Math.round((1024 * height) / width), (ctx, W, H) => {
    const strips = 9, sw = W / strips, C = ['#f0b323', '#1f7a4d', '#c22f2b', '#1d2b6b', '#161616', '#f6efe0'];
    const cell = H / 18;
    for (let i = 0; i < strips; i++) for (let j = 0; j < 18; j++) {
      const x = i * sw, y = j * cell, k = (j + (i % 2) * 1) % 4;
      if (k < 2) { ctx.fillStyle = C[(i + Math.floor(j / 4)) % 4]; ctx.fillRect(x, y, sw, cell); ctx.fillStyle = C[(i + j + 1) % 6]; for (let q = 0; q < 4; q++) ctx.fillRect(x, y + (q + 0.25) * (cell / 4), sw, cell / 11); } else {
        ctx.fillStyle = C[0]; ctx.fillRect(x, y, sw, cell);
        for (let q = 0; q < 6; q++) { ctx.fillStyle = C[[4, 2, 1, 3][(i + q) % 4]]; const t = k === 2 ? q : 5 - q; ctx.fillRect(x + (t / 12) * sw, y + (q / 6) * cell, sw * (1 - t / 6), cell / 6 + 1); }
        ctx.fillStyle = C[5]; ctx.fillRect(x + sw * 0.44, y + cell * 0.36, sw * 0.12, cell * 0.28);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 1; i < strips; i++) ctx.fillRect(i * sw - 1.5, 0, 3, H);
    for (let y = 0; y < H; y += 3) { ctx.fillStyle = y % 6 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)'; ctx.fillRect(0, y, W, 1); }
  });
  const q = new THREE.PlaneGeometry(width, height, 24, 4), p = q.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.16 + 0.07 * Math.sin(p.getX(i) * 3.1) * (1 - (p.getY(i) + height / 2) / height * 0.6));
  q.computeVertexNormals(); q.translate(0, height / 2, 0);
  const cloth = mesh(q, standard({ map: art, emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.25, roughness: 0.95 })); cloth.castShadow = false; g.add(cloth);
  const rod = mesh(mergeParts([{ geometry: new THREE.CylinderGeometry(0.11, 0.11, width + 1, 12).rotateZ(Math.PI / 2), color: 0x5a3a26, position: [0, height, 0.16] }, ...[-1, 1].map((s) => ({ geometry: new THREE.SphereGeometry(0.22, 12, 10), color: 0xd0a040, position: [s * (width / 2 + 0.55), height, 0.16] }))]), standard({ vertexColors: true, roughness: 0.5 })); rod.castShadow = false; g.add(rod);
  return g;
}
