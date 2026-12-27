// What stands in both buildings, and outside them: the reading label beside an exhibit, a glass case, a
// tall clock that keeps the real time, the studio's workbench, and the clipped garden at the front door.
import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom, relief } from '../../PropKit.js';
import { reducedMotion } from '../../Settings.js';
import { mergeParts } from '../LoftKit.js';
import { lathe, tube, outward } from '../../models/ModelKit.js';
import { TAU, Parts, chamferBox, feetBox, ribbon, rectSegs, woodGrainTexture, ashlarTexture, feetTexture, wrapDraw, grey, archPanel } from './HallKit.js';
import { labelTexture } from './Sculptures.js';

// ---------------------------------------------------------------------------
// The label: a tilted panel on a brass stand, read from where you stop.
// ---------------------------------------------------------------------------

export function hallLabel({ title = '', body = '', eyebrow = '', accent = '#8c6b3f', width = 3 } = {}) {
  const g = group(), h = width * 0.66;
  const stand = [
    { geometry: lathe([[0, 0], [0.62, 0], [0.64, 0.06], [0.58, 0.13], [0.2, 0.22], [0.1, 0.36], [0.075, 0.6], [0.075, 2.5], [0.11, 2.62], [0, 2.7]], 24), color: 0xc79a42 },
  ];
  const tilt = 0.62;
  const plate = { geometry: chamferBox(width + 0.16, h + 0.16, 0.12, 0.04), color: 0x3b2c22, position: [0, 3.05, 0.02], rotation: [-tilt, 0, 0] };
  g.add(mesh(mergeParts([...stand, plate]), standard({ vertexColors: true, roughness: 0.38, metalness: 0.3 })));
  const card = labelTexture({ eyebrow, title, body, accent, w: 900, h: 594 });
  const face = mesh(new THREE.PlaneGeometry(width, h), standard({ map: card, emissive: 0xffffff, emissiveMap: card, emissiveIntensity: 0.32, roughness: 0.8 }));
  face.rotation.x = -tilt;
  face.position.set(0, 3.05 + Math.sin(tilt) * 0.066, 0.02 + Math.cos(tilt) * 0.066);
  face.castShadow = false;
  g.add(face);
  g.traverse((o) => { o.castShadow = false; }); // the roof has it in shade already
  return g;
}

// A round buttoned seat for the middle of a gallery, with a fern in the crown of it.
export function galleryBench({ color = 0x7d2436 } = {}) {
  const g = group(), P = new Parts();
  P.add('wood', lathe([[0, 0], [2.9, 0], [2.96, 0.08], [2.9, 0.3], [2.7, 0.42], [2.7, 0.7], [0, 0.7]], 48), 0x5a3a26);
  P.add('cloth', lathe([[0, 0.68], [2.8, 0.68], [3.02, 0.84], [3.06, 1.14], [2.9, 1.38], [2.5, 1.46], [1.5, 1.42], [1.24, 1.5], [1.16, 2.3], [1.06, 2.86], [0.9, 3.02], [0, 3.02]], 60), color);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; for (const [r, y, o] of [[2.0, 1.44, 0], [1.19, 2.2, 0.5]]) { const b = a + (o * TAU) / 16; P.add('gold', new THREE.SphereGeometry(0.06, 8, 6), 0xd0a040, { position: [Math.sin(b) * r, y, Math.cos(b) * r] }); } }
  P.add('gold', lathe([[0, 2.9], [0.5, 2.9], [0.62, 3.2], [0.78, 3.7], [0.72, 3.76], [0, 3.6]], 26), 0xd0a040);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, l = 1.1 + (i % 5) * 0.2, u = 0.5 + (i % 4) * 0.22; const at = (t) => [Math.sin(a) * l * t, 3.6 + u * 1.9 * t - 1.25 * t * t, Math.cos(a) * l * t]; P.add('leaf', outward(tube([at(0), at(0.35), at(0.7), at(1)], [0.05, 0.14, 0.1, 0], { sides: 6, steps: 8, section: () => [1, 0.3] })), [0x4f8f3a, 0x6aa84a, 0x3f7a37][i % 3]); }
  g.add(P.mesh('wood', { roughness: 0.5 }), P.mesh('cloth', { roughness: 0.85, emissive: color, emissiveIntensity: 0.16 }), P.mesh('gold', { roughness: 0.35, metalness: 0.45, emissive: 0x6a4a10, emissiveIntensity: 0.4 }), P.mesh('leaf', { roughness: 0.8 }));
  g.traverse((o) => { o.castShadow = false; });
  return g;
}

// A glass case on a moulded base, with a lamp along the inside of its lid.
export function museumCase({ width = 5.6, depth = 4.2, height = 6.6, base = 0.9, color = 0x4a3324, cloth = 0x7a2230 } = {}) {
  const g = group(), w = width / 2, d = depth / 2, H = base + height, P = [];
  P.push({ geometry: ribbon(rectSegs(-w, w, -d, d, 0), [0, 1, 0], [[0.16, 0], [0.16, 0.16], [0.08, 0.26], [0.02, 0.34], [0.02, base - 0.22], [0.1, base - 0.12], [0.1, base], [-0.2, base]]), color });
  P.push({ geometry: feetBox(width - 0.3, 0.06, depth - 0.3), color: cloth, position: [0, base - 0.015, 0] });
  P.push({ geometry: ribbon(rectSegs(-w, w, -d, d, H), [0, 1, 0], [[-0.3, -0.06], [0, -0.06], [0.1, 0.02], [0.1, 0.16], [0, 0.26], [-0.3, 0.26], [-0.3, -0.06]]), color });
  P.push({ geometry: feetBox(width - 0.3, 0.1, depth - 0.3), color, position: [0, H + 0.2, 0] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) P.push({ geometry: feetBox(0.13, height, 0.13), color: 0xc79a42, position: [x * (w - 0.07), base + height / 2, z * (d - 0.07)] });
  const wood = woodGrainTexture(61, { feet: 2.4, boards: 2, seam: 0 });
  g.add(mesh(mergeParts(P), standard({ vertexColors: true, map: wood, roughness: 0.4, metalness: 0.1 })));
  const lamp = mesh(feetBox(width - 0.7, 0.05, 0.3), standard({ color: 0xfff4dc, emissive: 0xffe6b8, emissiveIntensity: 1.5 }), 0, H - 0.05, d - 0.4);
  lamp.castShadow = false; g.add(lamp);
  const panes = [];
  for (const [x, z, r, l] of [[0, d - 0.07, 0, width], [0, -d + 0.07, Math.PI, width], [w - 0.07, 0, Math.PI / 2, depth], [-w + 0.07, 0, -Math.PI / 2, depth]]) panes.push({ geometry: new THREE.PlaneGeometry(l - 0.2, height), color: 0xdcecf2, position: [x, base + height / 2, z], rotation: [0, r, 0] });
  const glass = mesh(mergeParts(panes), standard({ vertexColors: true, transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false }));
  glass.castShadow = false; glass.receiveShadow = false;
  g.add(glass);
  return g;
}

// ---------------------------------------------------------------------------
// The tall clock. Its hands read the computer's own clock, and its pendulum beats seconds.
// ---------------------------------------------------------------------------

export function hallClock({ height = 8.6, color = 0x7a3b22 } = {}) {
  const g = group(), body = group(), k = height / 8.6, W = 0xffffff, C = new THREE.Color(color), D = C.clone().multiplyScalar(0.62), brass = 0xd0a040;
  g.add(body); body.scale.setScalar(k);
  const P = new Parts();
  P.add('wood', ribbon(rectSegs(-1.05, 1.05, -0.62, 0.62, 0), [0, 1, 0], [[0.14, 0], [0.14, 0.3], [0.04, 0.42], [0, 0.5], [0, 2.0], [0.06, 2.06], [0.06, 2.14], [-0.2, 2.42], [-0.24, 2.42], [-0.6, 2.42]]), C);
  P.add('wood', chamferBox(1.5, 1.05, 0.08, 0.04), C.clone().multiplyScalar(1.25), { position: [0, 1.25, 0.62] });
  // The trunk is a real box with a front you can see into: back, two sides, and stiles round the glass.
  P.box('wood', C, 0.1, 3.7, 0.86, -0.76, 4.2, 0); P.box('wood', C, 0.1, 3.7, 0.86, 0.76, 4.2, 0); P.box('dark', 0x3a2016, 1.5, 3.7, 0.08, 0, 4.2, -0.38);
  for (const s of [-1, 1]) { P.box('wood', C, 0.34, 3.7, 0.1, s * 0.64, 4.2, 0.42); P.add('wood', lathe([[0, 0], [0.09, 0], [0.11, 0.1], [0.07, 0.2], [0.07, 3.1], [0.11, 3.2], [0.09, 3.3], [0, 3.3]], 12), D, { position: [s * 0.74, 2.6, 0.44] }); }
  P.box('wood', C, 1.0, 0.34, 0.1, 0, 2.5, 0.42); P.box('wood', C, 1.0, 0.3, 0.1, 0, 5.9, 0.42);
  P.add('wood', ribbon(rectSegs(-0.8, 0.8, -0.44, 0.48, 6.02), [0, 1, 0], [[0, 0], [0.1, 0.08], [0.24, 0.24], [0.26, 0.36], [-0.3, 0.36]]), C);
  // The hood, arched over the dial.
  const arch = new THREE.Shape(); arch.moveTo(-0.98, 0); arch.lineTo(0.98, 0); arch.lineTo(0.98, 1.5); arch.absarc(0, 1.5, 0.98, 0, Math.PI, false); arch.closePath();
  const hole = new THREE.Path(); hole.moveTo(-0.76, 0.16); hole.lineTo(-0.76, 1.5); hole.absarc(0, 1.5, 0.76, Math.PI, 0, true); hole.lineTo(0.76, 0.16); hole.closePath();
  const back = new THREE.ExtrudeGeometry(arch, { depth: 0.95, bevelEnabled: false, curveSegments: 20 }); back.translate(0, 6.36, -0.5); P.add('wood', back, C);
  const door = arch.clone(); door.holes.push(hole);
  const rim = new THREE.ExtrudeGeometry(door, { depth: 0.16, bevelEnabled: false, curveSegments: 24 }); rim.translate(0, 6.36, 0.44); P.add('wood', rim, C.clone().multiplyScalar(1.15));
  for (const s of [-1, 1]) P.add('gold', lathe([[0, 0], [0.1, 0], [0.1, 0.08], [0.06, 0.12], [0.06, 1.3], [0.1, 1.34], [0.1, 1.42], [0, 1.42]], 12), brass, { position: [s * 0.94, 6.42, 0.6] });
  for (const [x, y] of [[0, 8.84 - 0.0], [-0.92, 7.95], [0.92, 7.95]]) P.add('gold', lathe([[0, 0], [0.12, 0], [0.08, 0.08], [0.17, 0.24], [0.15, 0.38], [0.05, 0.48], [0.03, 0.66], [0, 0.68]], 14), brass, { position: [x, y - 0.02, 0.1], scale: [0.75, 0.75, 0.75] });
  P.add('gold', new THREE.TorusGeometry(0.655, 0.03, 8, 40), brass, { position: [0, 7.187, 0.48] });
  const wood = woodGrainTexture(62, { feet: 1.6, boards: 2, seam: 0 });
  body.add(P.mesh('wood', { map: wood, bumpMap: wood, bumpScale: 0.3, roughness: 0.34, emissive: color, emissiveIntensity: 0.12 }), P.mesh('dark', { roughness: 0.8 }), P.mesh('gold', { roughness: 0.3, metalness: 0.45, emissive: 0x7a5412, emissiveIntensity: 0.4 }));
  const dial = canvasTexture(640, 894, (ctx, w, h) => {
    ctx.fillStyle = '#efe2bd'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#27477f'; ctx.beginPath(); ctx.arc(w / 2, 320, 286, Math.PI, 0); ctx.fill(); // the moon in the arch
    ctx.fillStyle = '#ffeaa8'; ctx.beginPath(); ctx.arc(w / 2, 210, 92, 0, 7); ctx.fill();
    ctx.fillStyle = '#c99b4a'; for (const [x, y, r] of [[-30, -14, 9], [30, -14, 9]]) { ctx.beginPath(); ctx.arc(w / 2 + x, 210 + y, r, 0, 7); ctx.fill(); } ctx.strokeStyle = '#c99b4a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(w / 2, 218, 36, 0.35, Math.PI - 0.35); ctx.stroke();
    ctx.fillStyle = '#fff3c4'; for (let i = 0; i < 16; i++) { const a = Math.PI + ((i + 0.5) / 16) * Math.PI, r = 150 + (i % 3) * 32; ctx.beginPath(); ctx.arc(w / 2 + Math.cos(a) * r, 320 + Math.sin(a) * r, 5 + (i % 2) * 3, 0, 7); ctx.fill(); }
    const cx = w / 2, cy = 596, R = 262;
    ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = '#23201d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 54px Georgia, serif';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { ctx.save(); ctx.translate(cx, cy); ctx.rotate((i / 12) * TAU); ctx.fillText(t, 0, -R + 68); ctx.restore(); });
    for (let i = 0; i < 60; i++) { ctx.save(); ctx.translate(cx, cy); ctx.rotate((i / 60) * TAU); ctx.fillRect(-2, -R + 12, i % 5 ? 4 : 9, i % 5 ? 16 : 24); ctx.restore(); }
    ctx.strokeStyle = '#c99b4a'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.ellipse(cx, cy, 120, 40, (i / 8) * Math.PI, 0, 7); ctx.stroke(); }
  });
  const face = archPanel(1.56, 2.18); // the door's own opening, a little wider
  const front = mesh(face, standard({ map: dial, emissive: 0xffffff, emissiveMap: dial, emissiveIntensity: 0.22, roughness: 0.5 }), 0, 6.46, 0.47); front.castShadow = false; body.add(front);
  const cy = 6.46 + 2.18 * (1 - 596 / 894);
  const hand = (l, w) => { const s = new THREE.Shape([[-w, -0.1], [w, -0.1], [w * 0.7, l * 0.62], [w * 2.1, l * 0.72], [0, l], [-w * 2.1, l * 0.72], [-w * 0.7, l * 0.62]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); };
  const ink = standard({ color: 0x1b2a4a, roughness: 0.4 });
  const hour = group(), minute = group();
  hour.add(mesh(hand(0.38, 0.032), ink)); minute.add(mesh(hand(0.58, 0.024), ink));
  hour.position.set(0, cy, 0.5); minute.position.set(0, cy, 0.53);
  const swing = group(); swing.position.set(0, 5.7, 0.02);
  swing.add(mesh(mergeParts([
    { geometry: feetBox(0.05, 2.5, 0.03), color: brass, position: [0, -1.25, 0] },
    { geometry: lathe([[0, -0.06], [0.24, -0.05], [0.34, 0], [0.24, 0.05], [0, 0.06]], 28).rotateX(Math.PI / 2), color: brass, position: [0, -2.45, 0] },
  ]), standard({ vertexColors: true, roughness: 0.25, metalness: 0.45, emissive: 0x9a6a18, emissiveIntensity: 0.55 })));
  const weights = [-0.32, 0.32].map((x) => ({ geometry: lathe([[0, 0], [0.1, 0], [0.11, 0.04], [0.11, 0.62], [0.1, 0.68], [0.02, 0.72], [0.012, 2.1], [0, 2.1]], 14), color: brass, position: [x, 3.6 - Math.abs(x) + (x > 0 ? 0.34 : 0), -0.2] }));
  body.add(mesh(mergeParts(weights), standard({ vertexColors: true, roughness: 0.3, metalness: 0.45, emissive: 0x7a5412, emissiveIntensity: 0.4 })));
  body.add(hour, minute, swing);
  const setHands = () => { const n = new Date(), m = n.getMinutes() + n.getSeconds() / 60; minute.rotation.z = -(m / 60) * TAU; hour.rotation.z = -(((n.getHours() % 12) + m / 60) / 12) * TAU; };
  setHands();
  let t = 0, due = 0;
  g.userData.tick = { update: (dt) => {
    due += dt; if (due > 1) { due = 0; setHands(); }
    if (reducedMotion()) return;
    t = (t + dt) % 7200; swing.rotation.z = 0.12 * Math.sin(t * Math.PI); // two seconds there and back
  } };
  g.traverse((o) => { o.castShadow = false; });
  return g;
}

// ---------------------------------------------------------------------------
// The artist's studio: a long bench with everything on it, a wall of children's pictures, and a
// kick wheel with a pot on it that never stops turning.
// ---------------------------------------------------------------------------

function kidsPictures() {
  return canvasTexture(1536, 512, (ctx, W, H) => {
    const w = W / 3, h = H / 2, rng = seededRandom(77);
    const sheet = (i, ground, draw) => {
      ctx.save(); ctx.translate((i % 3) * w, Math.floor(i / 3) * h); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
      ctx.fillStyle = '#fbf7ec'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = ground; ctx.fillRect(14, 14, w - 28, h - 28);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; draw();
      for (let k = 0; k < 90; k++) { ctx.strokeStyle = `rgba(255,255,255,${rng() * 0.16})`; ctx.lineWidth = 3; const x = rng() * w, y = rng() * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26, y + 5); ctx.stroke(); }
      ctx.restore();
    };
    const c = (x, y, r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
    const line = (p, s, l) => { ctx.strokeStyle = s; ctx.lineWidth = l; ctx.beginPath(); p.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
    sheet(0, '#8fd0f2', () => { c(420, 60, 40, '#ffcf33'); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; line([[420 + Math.cos(a) * 50, 60 + Math.sin(a) * 50], [420 + Math.cos(a) * 74, 60 + Math.sin(a) * 74]], '#ffcf33', 9); } ctx.fillStyle = '#57a94c'; ctx.fillRect(14, 190, w - 28, 60); ctx.fillStyle = '#e0533f'; ctx.fillRect(130, 110, 150, 100); ctx.fillStyle = '#7a3a2a'; ctx.beginPath(); ctx.moveTo(110, 114); ctx.lineTo(205, 44); ctx.lineTo(300, 114); ctx.fill(); ctx.fillStyle = '#ffe07a'; ctx.fillRect(150, 132, 36, 34); ctx.fillStyle = '#3f6fb5'; ctx.fillRect(216, 146, 36, 64); });
    sheet(1, '#f7d6e4', () => { ['#e33b3b', '#f58b28', '#fcd32d', '#4bb35a', '#3a7bd0', '#7a4bb0'].forEach((f, k) => { ctx.strokeStyle = f; ctx.lineWidth = 17; ctx.beginPath(); ctx.arc(w / 2, 240, 190 - k * 17, Math.PI * 1.03, Math.PI * 1.97); ctx.stroke(); }); for (const x of [90, 420]) { c(x, 214, 30, '#fff'); c(x - 26, 224, 22, '#fff'); c(x + 28, 224, 24, '#fff'); } });
    sheet(2, '#ffd98a', () => { c(256, 150, 74, '#f08a2c'); for (const s of [-1, 1]) { ctx.fillStyle = '#f08a2c'; ctx.beginPath(); ctx.moveTo(256 + s * 72, 120); ctx.lineTo(256 + s * 66, 46); ctx.lineTo(256 + s * 16, 82); ctx.fill(); c(256 + s * 28, 136, 12, '#1d1d1d'); c(256 + s * 25, 132, 4, '#fff'); for (const q of [-10, 4, 18]) line([[256 + s * 34, 164 + q * 0.4], [256 + s * 112, 156 + q]], '#5b3216', 4); } c(256, 158, 8, '#e35f7a'); line([[232, 178], [246, 186], [256, 174], [266, 186], [280, 178]], '#5b3216', 5); });
    sheet(3, '#16254d', () => { for (let k = 0; k < 34; k++) c(rng() * w, rng() * h * 0.9, 2 + rng() * 3, '#fff6c0'); c(110, 90, 46, '#e8b04a'); ctx.strokeStyle = '#f0d69a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(110, 90, 80, 18, -0.3, 0, 7); ctx.stroke(); ctx.save(); ctx.translate(330, 130); ctx.rotate(0.5); ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.ellipse(0, 0, 30, 80, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#e33b3b'; ctx.beginPath(); ctx.moveTo(-26, -44); ctx.quadraticCurveTo(0, -110, 26, -44); ctx.fill(); for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 26, 24); ctx.lineTo(s * 58, 82); ctx.lineTo(s * 18, 66); ctx.fill(); } c(0, -10, 14, '#59b7e8'); ctx.fillStyle = '#fcb52d'; ctx.beginPath(); ctx.moveTo(-18, 76); ctx.lineTo(0, 132); ctx.lineTo(18, 76); ctx.fill(); ctx.restore(); });
    sheet(4, '#cdeec2', () => { for (const [x, f, r] of [[110, '#e33b7a', 30], [256, '#7a4bb0', 38], [400, '#f58b28', 32]]) { line([[x, 240], [x + 6, 120]], '#3a8a3f', 10); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; c(x + 6 + Math.cos(a) * r, 104 + Math.sin(a) * r, r * 0.62, f); } c(x + 6, 104, r * 0.5, '#ffdf4a'); ctx.fillStyle = '#4fa94c'; ctx.beginPath(); ctx.ellipse(x + 30, 194, 26, 10, -0.6, 0, 7); ctx.fill(); } });
    sheet(5, '#bfe0ee', () => { ctx.fillStyle = '#8d99a8'; ctx.fillRect(190, 40, 132, 90); ctx.fillRect(170, 138, 172, 90); c(226, 80, 15, '#ffe14a'); c(286, 80, 15, '#ffe14a'); line([[222, 110], [290, 110]], '#e33b3b', 9); line([[256, 40], [256, 16]], '#8d99a8', 8); c(256, 16, 10, '#e33b3b'); for (const [x, f] of [[210, '#e33b3b'], [256, '#4bb35a'], [302, '#3a7bd0']]) c(x, 182, 15, f); line([[166, 156], [110, 206]], '#8d99a8', 17); line([[346, 156], [402, 110]], '#8d99a8', 17); });
  });
}

export function studioBench({ length = 27 } = {}) {
  const g = group(), P = new Parts(), rng = seededRandom(63), L = length / 2;
  // Cupboards with a thick top, doors and knobs, standing against the wall behind (z = 0).
  P.box('wood', 0x7fa79b, length, 2.5, 2.1, 0, 1.55, 1.15); P.box('wood', 0x4c5b57, length - 0.3, 0.32, 1.8, 0, 0.16, 1.05);
  P.add('top', chamferBox(length + 0.3, 0.2, 2.5, 0.05), 0xd8a868, { position: [0, 2.9, 1.25] });
  const doors = 9;
  for (let i = 0; i < doors; i++) { const x = -L + ((i + 0.5) / doors) * length, w = length / doors; P.add('wood', chamferBox(w - 0.16, 2.2, 0.1, 0.04), 0x93bcae, { position: [x, 1.55, 2.24] }); P.add('wood', chamferBox(w - 0.8, 1.55, 0.07, 0.03), 0x86b0a2, { position: [x, 1.55, 2.29] }); P.add('pot', new THREE.SphereGeometry(0.075, 10, 8), 0xd9a441, { position: [x + (i % 2 ? -1 : 1) * (w / 2 - 0.25), 1.75, 2.38] }); }
  // Two shelves of pots.
  for (const y of [5.6, 7.7]) { P.add('top', chamferBox(length * 0.9, 0.14, 1.1, 0.03), 0xc79557, { position: [0, y, 0.62] }); for (const x of [-0.42, 0, 0.42]) P.box('top', 0x9a6d3c, 0.14, 0.6, 0.8, x * length, y - 0.36, 0.46); }
  const glazes = [0xc65a35, 0x2f7f9e, 0xe0b24a, 0x4c8a5e, 0xe9dfc8, 0x7a4a86, 0x1f3f6a, 0xd97f97];
  const POTS = [
    [[0, 0], [0.3, 0], [0.36, 0.05], [0.52, 0.4], [0.5, 0.78], [0.3, 1.05], [0.26, 1.2], [0.34, 1.32], [0.28, 1.32], [0, 1.1]],
    [[0, 0], [0.24, 0], [0.26, 0.05], [0.62, 0.42], [0.68, 0.56], [0.62, 0.55], [0.3, 0.2], [0, 0.14]],
    [[0, 0], [0.26, 0], [0.3, 0.06], [0.32, 0.86], [0.3, 0.92], [0.25, 0.9], [0, 0.8]],
    [[0, 0], [0.24, 0], [0.44, 0.26], [0.42, 0.5], [0.16, 0.8], [0.12, 1.35], [0.2, 1.46], [0.14, 1.46], [0, 1.3]],
    [[0, 0], [0.34, 0], [0.5, 0.2], [0.54, 0.46], [0.42, 0.72], [0.16, 0.8], [0.12, 0.9], [0.18, 0.98], [0, 1.02]],
  ];
  const pots = POTS.map((p) => lathe(p, 22));
  for (const y of [5.67, 7.77]) for (let x = -L * 0.86; x < L * 0.86; x += 1.15 + rng() * 0.5) { const k = Math.floor(rng() * 5), s = 0.85 + rng() * 0.3; P.add('pot', pots[k].clone(), glazes[Math.floor(rng() * 8)], { position: [x, y, 0.62], scale: [s, s, s] }); }
  // On the bench: bottles of paint in colour order, jars of brushes, a stack of paper.
  const hues = [0xd9262c, 0xee6a24, 0xf7b81c, 0xf3e13a, 0x7dbf3b, 0x2c9a4b, 0x1fa3a0, 0x2f86d6, 0x2449a8, 0x5b3a9c, 0xa23a94, 0xe05c8d];
  const bottle = lathe([[0, 0], [0.2, 0], [0.22, 0.05], [0.22, 0.52], [0.1, 0.68], [0.09, 0.76], [0, 0.76]], 14), cap = lathe([[0, 0], [0.1, 0], [0.08, 0.16], [0.03, 0.26], [0, 0.26]], 10);
  hues.forEach((c, i) => { const x = -L + 1.4 + i * 0.6; P.add('pot', bottle.clone(), c, { position: [x, 3, 0.75] }); P.add('pot', cap.clone(), 0xf4f1ea, { position: [x, 3.74, 0.75] }); });
  for (const [x, z] of [[-L * 0.28, 1.4], [L * 0.1, 0.8], [L * 0.5, 1.2]]) {
    P.add('pot', lathe([[0, 0], [0.3, 0], [0.33, 0.06], [0.33, 0.82], [0.29, 0.82], [0.27, 0.2], [0, 0.16]], 20), glazes[Math.floor(rng() * 8)], { position: [x, 3, z] });
    for (let i = 0; i < 11; i++) { const a = rng() * TAU, l = 1.1 + rng() * 0.6, tip = [x + Math.cos(a) * 0.34, 3.2 + l, z + Math.sin(a) * 0.3], b = [x + Math.cos(a) * 0.08, 3.2, z + Math.sin(a) * 0.08]; P.add('pot', outward(tube([b, tip], [0.028, 0.034], { sides: 6, steps: 1 })), [0xd9a24a, 0xc2402f, 0x2f6fb0][i % 3]); P.add('pot', new THREE.SphereGeometry(0.07, 8, 6).scale(0.8, 2.1, 0.8), hues[Math.floor(rng() * 12)], { position: [tip[0], tip[1] + 0.12, tip[2]] }); }
  }
  for (let i = 0; i < 7; i++) P.add('pot', feetBox(1.7, 0.045, 1.25), [0xfaf6ea, 0xf3ead4, 0xffffff][i % 3], { position: [L * 0.72, 3.03 + i * 0.047, 1.2], rotation: [0, (rng() - 0.5) * 0.2, 0] });
  const wood = woodGrainTexture(64, { feet: 3, boards: 3, seam: 0.15, amount: 0.12 });
  g.add(P.mesh('wood', { roughness: 0.6, bumpMap: wood, bumpScale: 0.3 }), P.mesh('top', { map: wood, bumpMap: wood, bumpScale: 0.5, roughness: 0.5 }), P.mesh('pot', { roughness: 0.32 }));
  // The pictures, pegged on two lines above.
  const art = kidsPictures(), sheets = [], pegs = [];
  for (let i = 0; i < 9; i++) {
    const k = (i * 5 + 2) % 6, w = 2.6, h = 1.95, x = -L * 0.9 + (i / 8) * L * 1.8, y = 11.2 + (i % 2) * 0.7;
    const q = new THREE.PlaneGeometry(w, h), uv = q.attributes.uv;
    for (let v = 0; v < 4; v++) uv.setXY(v, (uv.getX(v) + (k % 3)) / 3, (uv.getY(v) + (k < 3 ? 1 : 0)) / 2);
    sheets.push({ geometry: q, color: 0xffffff, position: [x, y, 0.1 + 0.02 * i], rotation: [0, 0, (rng() - 0.5) * 0.12] });
    pegs.push({ geometry: feetBox(0.14, 0.34, 0.1), color: hues[i % 12], position: [x, y + h / 2, 0.2] });
  }
  const wall = mesh(mergeParts(sheets), standard({ vertexColors: true, map: art, emissive: 0xffffff, emissiveMap: art, emissiveIntensity: 0.2, roughness: 0.9 })); wall.castShadow = false;
  g.add(wall, mesh(mergeParts(pegs), standard({ vertexColors: true, roughness: 0.6 })));
  g.traverse((o) => { o.castShadow = false; }); // the roof has it in shade already
  return g;
}

export function kickWheel() {
  const g = group(), P = new Parts();
  // A splash pan on a plank frame with a seat, and the flywheel under it.
  for (const x of [-1.3, 1.3]) for (const z of [-1.1, 1.1]) P.add('wood', chamferBox(0.24, 2.1, 0.24, 0.04), 0xa87646, { position: [x, 1.05, z] });
  for (const z of [-1.1, 1.1]) { P.add('wood', chamferBox(2.84, 0.24, 0.16, 0.04), 0x96673a, { position: [0, 1.96, z] }); P.add('wood', chamferBox(2.84, 0.2, 0.16, 0.04), 0x96673a, { position: [0, 0.4, z] }); }
  for (const x of [-1.3, 1.3]) P.add('wood', chamferBox(0.16, 0.24, 2.2, 0.04), 0x96673a, { position: [x, 1.94, 0] });
  P.add('wood', chamferBox(1.5, 0.18, 0.9, 0.06), 0xb98350, { position: [0, 2.1, -1.95] }); for (const x of [-0.55, 0.55]) P.add('wood', chamferBox(0.2, 2.0, 0.2, 0.04), 0xa87646, { position: [x, 1.0, -2.1] });
  P.add('clay', lathe([[0, 2.02], [1.25, 2.02], [1.36, 2.1], [1.4, 2.52], [1.34, 2.52], [1.28, 2.14], [0, 2.12]], 40), 0xcfd3d2);
  for (const [x, z, r] of [[0.95, 1.55, 0.3], [-1.0, 1.5, 0.22]]) P.add('clay', new THREE.IcosahedronGeometry(r, 2).scale(1.1, 0.8, 1), 0xb0714a, { position: [x * 1.5, r * 0.7, z] });
  const wood = woodGrainTexture(65, { feet: 1.4, boards: 1, seam: 0 });
  g.add(P.mesh('wood', { map: wood, bumpMap: wood, bumpScale: 0.6, roughness: 0.75 }), P.mesh('clay', { roughness: 0.55 }));
  const spin = group(); g.add(spin);
  const pot = lathe([[0, 0], [0.42, 0], [0.5, 0.1], [0.72, 0.5], [0.76, 0.86], [0.62, 1.22], [0.44, 1.44], [0.42, 1.6], [0.54, 1.8], [0.49, 1.82], [0.36, 1.6], [0.36, 1.44], [0, 1.3]], 56);
  // Bands of slip, and a zigzag: a plain pot turning looks like a plain pot standing still.
  const paint = canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c47a4e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f3e6cc'; ctx.fillRect(0, h * 0.3, w, h * 0.3); ctx.fillStyle = '#2d5f86'; ctx.fillRect(0, h * 0.28, w, 6); ctx.fillRect(0, h * 0.6, w, 6);
    ctx.strokeStyle = '#2d5f86'; ctx.lineWidth = 12; ctx.lineJoin = 'miter'; ctx.beginPath(); for (let i = 0; i <= 20; i++) { const x = (i / 20) * w; if (i) ctx.lineTo(x, h * (i % 2 ? 0.36 : 0.54)); else ctx.moveTo(x, h * 0.54); } ctx.stroke();
    ctx.fillStyle = '#c2402f'; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(((i + 0.5) / 10) * w, h * 0.52, 9, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(90,45,20,0.25)'; ctx.lineWidth = 2; for (let y = 4; y < h; y += 9) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  });
  const p = pot.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { let a = Math.atan2(p.getZ(i), p.getX(i)) / TAU; if (a < 0) a += 1; uv[i * 2] = pot.attributes.uv ? pot.attributes.uv.getX(i) : a; uv[i * 2 + 1] = p.getY(i) / 1.82; }
  pot.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  spin.add(mesh(pot, standard({ map: paint, roughness: 0.45 }), 0, 2.36, 0));
  spin.add(mesh(mergeParts([
    { geometry: lathe([[0, 0], [0.86, 0], [0.88, 0.06], [0.86, 0.14], [0, 0.14]], 36), color: 0x8f9698, position: [0, 2.22, 0] },
    { geometry: lathe([[0, 0], [0.1, 0], [0.1, 1.5], [0, 1.5]], 12), color: 0x6b7072, position: [0, 0.7, 0] },
    { geometry: lathe([[0, 0], [1.15, 0], [1.2, 0.06], [1.2, 0.26], [1.15, 0.32], [0, 0.32]], 40), color: 0x9d968c, position: [0, 0.62, 0] },
    { geometry: feetBox(0.9, 0.05, 0.3), color: 0xc2402f, position: [0.6, 0.95, 0] },
  ]), standard({ vertexColors: true, roughness: 0.6 })));
  let a = 0;
  g.userData.tick = { update: (dt) => { if (reducedMotion()) return; a = (a + dt * 2.6) % TAU; spin.rotation.y = a; } };
  return g;
}

// ---------------------------------------------------------------------------
// The garden in front
// ---------------------------------------------------------------------------

export function leafTexture(seed, feet = 2.4) {
  return feetTexture(256, feet, (ctx, w, h) => {
    const rng = seededRandom(seed);
    ctx.fillStyle = grey(176); ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const v = 172 + rng() * 83, a = rng() * 6, r = 5 + rng() * 7, x = rng() * w, y = rng() * h; wrapDraw(ctx, w, h, x, y, 14, (c) => { c.rotate(a); c.fillStyle = grey(v); c.beginPath(); c.ellipse(0, 0, r, r * 0.45, 0, 0, 7); c.fill(); }); }
  });
}

// A clipped ball of leaves: lumpy enough not to be a billiard ball.
export function foliage(r, detail, seed, squash = 1) {
  const q = new THREE.IcosahedronGeometry(1, detail), p = q.attributes.position, uv = q.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = r * (1 + 0.05 * Math.sin(x * 7 + seed) * Math.cos(z * 6 - seed) + 0.035 * Math.sin(y * 11 + x * 9 + seed * 2));
    p.setXYZ(i, x * f, y * f * squash, z * f);
    uv.setXY(i, (Math.abs(y) > 0.75 ? x : Math.atan2(x, z)) * r, (Math.abs(y) > 0.75 ? z : y) * r);
  }
  const n = new Float32Array(p.count * 3); // smooth, from the ball itself
  for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); n[i * 3] = p.getX(i) / l; n[i * 3 + 1] = p.getY(i) / l; n[i * 3 + 2] = p.getZ(i) / l; }
  q.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return q;
}

// Adds a lollipop tree in a stone tub, or a big free-standing one, to slots 'leaf', 'bark' and 'stone'.
export function clippedTree(P, x, z, { h = 9, r = 2.3, tub = true, green = 0x6fae52, seed = 1, detail = 6, puffs = 0 } = {}) {
  const y0 = tub ? 2 : 0;
  if (tub) { P.add('stone', ribbon(rectSegs(x - 1.15, x + 1.15, z - 1.15, z + 1.15, 0), [0, 1, 0], [[0.12, 0], [0.12, 0.3], [0, 0.42], [0, 1.6], [0.14, 1.74], [0.14, 2.05], [-0.2, 2.05], [-0.2, 1.9]]), 0xe9e0cd); P.box('soil', 0x4a3626, 2.1, 0.1, 2.1, x, 1.86, z); }
  P.add('bark', outward(tube([[x, y0 - 0.2, z], [x + 0.08, y0 + (h - y0) * 0.4, z], [x, h - r * 0.7, z]], [0.05 * h * 0.62, 0.036 * h * 0.62, 0.03 * h * 0.62], { sides: 9, steps: 6 })), 0x7b5a3c);
  const G = new THREE.Color(green);
  P.add('leaf', foliage(r, detail, seed), G, { position: [x, h, z] });
  for (let i = 0; i < puffs; i++) { const a = (i / puffs) * TAU + seed, q = r * (0.62 + 0.14 * Math.sin(i * 2.3 + seed)); P.add('leaf', foliage(q, detail - 1, seed + i), G.clone().multiplyScalar(0.9 + 0.2 * ((i * 7) % 3) / 2), { position: [x + Math.cos(a) * r * 0.72, h - r * 0.32 + Math.sin(i * 1.7) * r * 0.3, z + Math.sin(a) * r * 0.72] }); }
}

export function leafMeshes(P, seed) {
  const leaf = leafTexture(seed), out = [];
  if (P.has('leaf')) out.push(P.mesh('leaf', { map: leaf, bumpMap: leaf, bumpScale: 2.2, roughness: 0.9 }));
  if (P.has('bark')) out.push(P.mesh('bark', { roughness: 0.95, ...relief('bark', { seed, repeat: 3, strength: 1 }) }));
  return out;
}

// A bed planted solid: one cushion of leaves, with the flowers sitting on it in drifts.
export function flowerBed(P, cx, cz, w, d, colors, rng, count = 360) {
  const high = (x, z) => (0.86 + 0.16 * Math.sin(x * 2.3 + z * 0.7) * Math.cos(z * 2.1 - x * 0.4) + 0.08 * Math.sin(x * 5.1 + z * 4.3)) * Math.min(1, (w / 2 - Math.abs(x)) * 1.6 + 0.1, (d / 2 - Math.abs(z)) * 1.6 + 0.1);
  const pad = new THREE.PlaneGeometry(w, d, Math.round(w * 1.3), Math.round(d * 1.3)).rotateX(-Math.PI / 2), p = pad.attributes.position, uv = pad.attributes.uv;
  for (let i = 0; i < p.count; i++) { p.setY(i, high(p.getX(i), p.getZ(i))); uv.setXY(i, p.getX(i), p.getZ(i)); }
  pad.computeVertexNormals(); P.add('leaf', pad, 0x5f9f48, { position: [cx, 0.06, cz] });
  let home = [0, 0];
  for (let i = 0; i < count; i++) { // in clumps of five, as they grow
    if (i % 5 === 0) home = [(rng() - 0.5) * (w - 2), (rng() - 0.5) * (d - 2)];
    const a = i * 2.4, far = i % 5 ? 0.42 + rng() * 0.22 : 0, x = home[0] + Math.sin(a) * far, z = home[1] + Math.cos(a) * far, v = z / d + 0.5 + 0.09 * Math.sin(home[0] * 0.7), r = 0.27 + rng() * 0.12;
    // Five petals round a yellow eye, cupped and tipped toward whoever is looking.
    const f = new THREE.CircleGeometry(r, 15), q = f.attributes.position;
    for (let k = 1; k < q.count; k++) { const tip = (k - 1) % 3, m = tip ? 1 : 0.5; q.setXYZ(k, q.getX(k) * m, q.getY(k) * m, tip ? r * 0.26 : r * 0.1); }
    f.computeVertexNormals();
    const at = { position: [cx + x, high(x, z) + 0.16 + (i % 5 ? 0 : 0.16), cz + z], rotation: [-Math.PI / 2 + 0.25 + (rng() - 0.5) * 0.8, (rng() - 0.5) * 0.8, rng() * 6] };
    P.add('petal', f, new THREE.Color(colors[Math.max(0, Math.min(colors.length - 1, Math.floor(v * colors.length)))]).offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.12), at);
    P.add('petal', new THREE.ConeGeometry(r * 0.24, r * 0.2, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, r * 0.1), 0xf7d64a, { ...at });
  }
}

// The museum's front garden. Origin at the foot of the portico steps; it runs out along +Z.
export function museumForecourt({ width = 128, depth = 56 } = {}) {
  const g = group(), P = new Parts(), rng = seededRandom(71);
  const half = width / 2, walk = 15;
  P.box('flags', 0xe3dac6, walk * 2, 0.1, depth, 0, 0.01, depth / 2);
  P.box('flags', 0xe3dac6, width, 0.1, 11, 0, 0.0, 5.5);
  for (const s of [-1, 1]) {
    // Two beds a side, each hedged round with a drift of flowers inside and a tree at each corner.
    for (const [z0, z1] of [[13, 32], [36, 55]]) {
      const x0 = walk + 2, x1 = half - 16, cx = (s * (x0 + x1)) / 2, w = x1 - x0, cz = (z0 + z1) / 2, d = z1 - z0;
      const hedge = (lx, lz, x, z) => P.add('leaf', chamferBox(lx, 1.9, lz, 0.28), 0x4f8f44, { position: [x, 0.95, z] });
      hedge(w, 1.7, cx, z0); hedge(w, 1.7, cx, z1); hedge(1.7, d - 1.7, cx - w / 2 + 0.85, cz); hedge(1.7, d - 1.7, cx + w / 2 - 0.85, cz);
      P.box('soil', 0x5b4430, w - 3, 0.16, d - 1.4, cx, 0.1, cz);
      const hue = z0 < 20 ? [0xe23b4e, 0xf2a22e, 0xfadf4a] : [0x7d4fc0, 0xe86aa8, 0xf7f1ea];
      flowerBed(P, cx, cz, w - 3.2, d - 3.2, hue, rng);
      P.add('stone', lathe([[0, 0], [1.7, 0], [1.7, 0.4], [0.7, 0.8], [0.5, 1.6], [0.6, 2.4], [1.6, 3.0], [2, 3.7], [2.1, 4], [1.8, 4], [1.5, 3.4], [0, 3.2]], 26), 0xe9e0cd, { position: [cx, 0, cz] });
      P.add('leaf', foliage(1.75, 6, s + z0, 0.85), 0x6aa64a, { position: [cx, 4.6, cz] });
    }
    for (const z of [12.6, 34, 55.4]) clippedTree(P, s * (walk - 1.6), z, { h: 9.4, r: 2.2, seed: z * s });
    // Banner masts.
    for (const z of [23.5, 45]) {
      const x = s * (walk - 1.6);
      P.add('gold', lathe([[0, 0], [0.55, 0], [0.55, 0.3], [0.2, 0.5], [0.13, 0.9], [0.1, 15], [0.22, 15.1], [0.24, 15.4], [0.05, 15.8], [0, 15.8]], 16), 0x3a4450, { position: [x, 0, z] });
      P.add('gold', outward(tube([[x, 14.3, z], [x + s * 3.6, 14.3, z]], 0.06, { sides: 8, steps: 1 })), 0x3a4450);
      P.add('gold', outward(tube([[x, 6.2, z], [x + s * 3.6, 6.2, z]], 0.05, { sides: 8, steps: 1 })), 0x3a4450);
    }
    // Big trees out past the beds, for the building to stand against.
    for (const [x, z, h, r] of [[half - 6, 20, 19, 6.6], [half + 8, 42, 23, 8], [half - 5, 58, 17, 5.6]]) clippedTree(P, s * x, z, { h, r, tub: false, puffs: 7, green: 0x74b055, seed: x + z, detail: 4 });
  }
  P.box('leaf', 0x4f8f44, 92, 3.4, 2.4, 0, 1.6, 68); // the garden's end, for whoever turns round on arriving
  for (const s of [-1, 1]) { P.add('stone', ribbon(rectSegs(s * 47 - 1.2, s * 47 + 1.2, 68 - 1.2, 68 + 1.2, 0), [0, 1, 0], [[0.2, 0], [0.2, 0.4], [0, 0.5], [0, 4.4], [0.24, 4.6], [0.24, 5], [-1.2, 5.4]]), 0xe9e0cd); clippedTree(P, s * 30, 68 + 9, { h: 18, r: 6, tub: false, puffs: 6, green: 0x74b055, seed: s + 4, detail: 4 }); }
  const flags = ashlarTexture(72, { feet: 8, courses: 4, joint: 0.55, amount: 0.12 });
  g.add(P.mesh('flags', { map: flags, bumpMap: flags, bumpScale: 1, roughness: 0.85 }, { shadow: false }), P.mesh('stone', { roughness: 0.8 }), P.mesh('soil', { roughness: 1 }), P.mesh('petal', { roughness: 0.7, side: THREE.DoubleSide }, { shadow: false }), P.mesh('gold', { roughness: 0.45, metalness: 0.3 }), ...leafMeshes(P, 73));
  // Four banners from one sheet, each a room of the museum.
  const cloth = canvasTexture(1024, 512, (ctx, w, h) => {
    [['#b3262e', '#f4c542', 'PAINT'], ['#1f5fa8', '#f6efe0', 'PLAY'], ['#2f8a57', '#f4d35e', 'MAKE'], ['#e0782a', '#2a2320', 'DISCOVER']].forEach(([bg, fg, word], i) => {
      const x = (i * w) / 4, c = x + w / 8;
      ctx.fillStyle = bg; ctx.fillRect(x, 0, w / 4, h); ctx.fillStyle = fg; ctx.strokeStyle = fg;
      ctx.save(); ctx.translate(c, h * 0.3);
      if (i === 0) { ctx.beginPath(); ctx.ellipse(0, 0, 86, 66, -0.2, 0, 7); ctx.fill(); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(28, 26, 17, 0, 7); ctx.fill(); ['#fff', '#2c6fb5', '#3a9a55', '#e87a2a'].forEach((f, k) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(-52 + k * 30, -20 - Math.sin(k) * 14, 13, 0, 7); ctx.fill(); }); }
      if (i === 1) { ctx.lineWidth = 16; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-30 * s, 52 - (s > 0 ? 0 : 14), 24, 17, -0.4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-30 * s + 18, 48 - (s > 0 ? 0 : 14)); ctx.lineTo(-30 * s + 18, -60 - (s > 0 ? 0 : 14)); ctx.stroke(); } ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(-14, -58); ctx.lineTo(50, -72); ctx.stroke(); }
      if (i === 2) { ctx.beginPath(); ctx.moveTo(-34, 70); ctx.bezierCurveTo(-92, 26, -78, -26, -28, -42); ctx.lineTo(-40, -74); ctx.lineTo(40, -74); ctx.lineTo(28, -42); ctx.bezierCurveTo(78, -26, 92, 26, 34, 70); ctx.fill(); ctx.fillStyle = bg; for (let k = -3; k < 4; k++) { ctx.beginPath(); ctx.moveTo(k * 24 - 12, 14); ctx.lineTo(k * 24, -10); ctx.lineTo(k * 24 + 12, 14); ctx.fill(); } }
      if (i === 3) { ctx.beginPath(); ctx.moveTo(-60, 70); ctx.lineTo(-60, -10); ctx.bezierCurveTo(-60, -96, 60, -96, 60, -10); ctx.lineTo(60, 70); ctx.lineTo(0, 92); ctx.fill(); ctx.fillStyle = bg; ctx.fillRect(-52, -14, 104, 15); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 24, 22 + k * 17, 5, 0, 7); ctx.fill(); } }
      ctx.restore(); ctx.fillStyle = fg; ctx.textAlign = 'center'; let f = 60; do { ctx.font = `700 ${f}px Georgia, serif`; f--; } while (ctx.measureText(word).width > w / 4 - 34); ctx.fillText(word, c, h * 0.72);
      ctx.fillRect(x + 20, h * 0.79, w / 4 - 40, 6); ctx.fillRect(x + 20, h * 0.94, w / 4 - 40, 6);
    });
  });
  const flags4 = []; let k = 0;
  for (const s of [-1, 1]) for (const z of [23.5, 45]) {
    const q = new THREE.PlaneGeometry(3.4, 8, 6, 10), uv = q.attributes.uv, p = q.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.14 * Math.sin(p.getX(i) * 1.7 + p.getY(i) * 0.7 + k));
    q.computeVertexNormals();
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + k) / 4, uv.getY(i));
    flags4.push({ geometry: q, color: 0xffffff, position: [s * (walk - 1.6 + 1.85), 10.25, z] }); k++;
  }
  g.add(mesh(mergeParts(flags4), standard({ vertexColors: true, map: cloth, side: THREE.DoubleSide, roughness: 0.9 })));
  return g;
}
