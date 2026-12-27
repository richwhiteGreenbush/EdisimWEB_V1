// The people's side of the island: the dig, the camp beside it, the way in, and the boat.
import * as THREE from 'three';
import { mesh, standard, canvasTexture, relief, seededRandom, randomIn, signPanel } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { ellipsoidP, curveP, boxP, polygonize, tube, lathe, mix, clamp01 } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { Sculpt, boxUV, sstep, lin, smoothNoise3 } from './kit.js';

const TAU = Math.PI * 2;
const box = (w, h, d, x, y, z, color, rotation) => ({ geometry: new THREE.BoxGeometry(w, h, d), position: [x, y, z], color, ...(rotation ? { rotation } : {}) });
const rope = (a, b, r, color, sag = 0) => ({ geometry: tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], [r, r], { sides: 5, steps: sag ? 6 : 1, round: 0 }), color });
const wood = (seed = 3) => standard({ vertexColors: true, roughness: 0.9, ...relief('wood', { seed, repeat: 2 }) });

// Planks with their own tones, bevelled by nothing but honest gaps.
function planks(rng, { w, l, y, x = 0, z = 0, board = 0.95, thick = 0.2, color = 0x9a7a52, along = 'z' }) {
  const out = []; const n = Math.round((along === 'z' ? l : w) / board); const c = new THREE.Color();
  for (let i = 0; i < n; i++) { const k = c.set(color).multiplyScalar(randomIn(rng, 0.78, 1.12)).getHex(); const d = -0.5 + (i + 0.5) / n; out.push(along === 'z' ? box(w + randomIn(rng, -0.12, 0.12), thick, l / n - 0.07, x, y + randomIn(rng, -0.015, 0.015), z + d * l, k, [0, randomIn(rng, -0.012, 0.012), 0]) : box(w / n - 0.07, thick, l + randomIn(rng, -0.1, 0.1), x + d * w, y, z, k)); }
  return out;
}

// ---------------------------------------------------------------------------------------------
// The dig: a duck-bill half out of the rock, inside its string grid
// ---------------------------------------------------------------------------------------------
function skeleton() {
  const s = new Sculpt(0.125); const B = lin(0xcdb58a); const D = lin(0x6e5434);
  const line = (t) => [mix(-8.6, 5.6, t), 0.62 + 0.1 * Math.sin(t * 9), 0.9 * Math.sin(t * 4.2 - 0.5)];
  for (let i = 0; i < 30; i++) {
    const t = i / 29; const [x, y, z] = line(t); const k = t < 0.45 ? mix(0.4, 1, t / 0.45) : mix(1, 0.62, sstep(t, 0.75, 1));
    s.add(ellipsoidP([x, y, z], [0.2, 0.25 * k + 0.04, 0.25 * k + 0.05]), B, { k: 0.05 });
    s.add(curveP([[x, y + 0.1, z], [x - 0.12, y + 0.55 * k, z - 0.35 * k], [x - 0.2, y + 0.7 * k, z - 0.95 * k]], [0.1, 0.09, 0.12], 5), B, { k: 0.05 }); // the spines have fallen over sideways
  }
  for (let i = 0; i < 11; i++) for (const side of [1, -1]) {
    const t = 0.52 + (i / 10) * 0.3; const [x, y, z] = line(t); const L = (side > 0 ? 3.1 : 2.2) * Math.sin(Math.PI * (0.22 + 0.62 * (i / 10))); const j = 0.12 * Math.sin(i * 5.1 + side);
    s.add(curveP([[x, y + 0.1, z + side * 0.2], [x - 0.15 + j, y + 0.36, z + side * L * 0.45], [x - 0.5 + j, y - 0.1, z + side * L]], [0.13, 0.11, 0.09], 9), B, { k: 0.05 });
  }
  const [hx, hy, hz] = line(0.42);
  s.add(ellipsoidP([hx + 0.2, hy + 0.2, hz + 0.75], [1.35, 0.2, 0.5], [0.3, 0.2, 0]), B, { k: 0.2 });
  s.add(curveP([[hx + 0.3, hy + 0.2, hz + 1.2], [hx + 0.9, 0.66, hz + 2.8], [hx + 0.6, 0.6, hz + 4.4]], [0.42, 0.27, 0.44], 12), B, { k: 0.14 });
  s.add(curveP([[hx + 0.5, 0.58, hz + 4.8], [hx - 0.9, 0.56, hz + 5.4], [hx - 2.3, 0.5, hz + 5.5]], [0.34, 0.2, 0.3], 10), B, { k: 0.1 });
  for (let k = 0; k < 3; k++) s.add(curveP([[hx - 2.7, 0.5, hz + 5.2 + k * 0.3], [hx - 3.6 - 0.2 * k, 0.46, hz + 4.9 + k * 0.5]], [0.14, 0.12], 5), B, { k: 0.04 });
  s.add(curveP([[line(0.86)[0], 0.6, line(0.86)[2] + 0.5], [4.4, 0.5, 2.7], [5.6, 0.48, 3.6]], [0.24, 0.15, 0.17], 10), B, { k: 0.08 });
  // The skull, on its side: long, with a bill, an eye you can put a fist through and a battery of teeth.
  const at = (x, y, z) => [7.2 + x, 0.72 + y, 1.2 + z];
  s.add(ellipsoidP(at(0, 0, 0), [0.95, 0.5, 0.85]), B, { k: 0.1 }); s.add(curveP([at(0.5, 0.02, 0), at(1.7, -0.06, -0.12), at(2.7, -0.16, -0.1)], [0.62, 0.42, 0.34], 10), B, { k: 0.25 }); s.add(ellipsoidP(at(3.0, -0.2, -0.1), [0.45, 0.2, 0.55]), B, { k: 0.2 });
  s.add(curveP([at(-0.4, -0.1, 0.8), at(1.0, -0.22, 1.02), at(2.5, -0.3, 0.72)], [0.3, 0.24, 0.16], 10), B, { k: 0.08 });
  s.sub(ellipsoidP(at(0.12, 0.42, -0.08), [0.3, 0.36, 0.27]), D, { k: 0.06, ck: 0.08 }); s.sub(ellipsoidP(at(-0.55, 0.36, 0.05), [0.17, 0.3, 0.28]), D, { k: 0.05, ck: 0.06 }); s.sub(ellipsoidP(at(1.9, 0.36, -0.12), [0.55, 0.22, 0.13]), D, { k: 0.05, ck: 0.06 });
  for (let i = 0; i < 9; i++) s.sub(boxP(at(0.55 + i * 0.16, 0.05, 0.62), [0.018, 0.3, 0.14]), D, { k: 0.02, ck: 0.03 });
  const crack = (x, y, z) => Math.exp(-(((smoothNoise3(x * 1.6, y * 1.6 + 5, z * 1.6) - 0.5) / 0.022) ** 2));
  return boxUV(polygonize(s, { uvScale: 1, tint: (x, y, z, nx, ny, nz, c) => { const n = smoothNoise3(x * 2.3, y * 2.3, z * 2.3); const k = (0.72 + 0.5 * n) * (1 - 0.6 * crack(x, y, z)) * mix(0.5, 1, sstep(y, 0.15, 0.55)); c[0] *= k; c[1] *= k; c[2] *= k; } }), 0.5);
}

let bones = null;
export function fossilDig({ width = 22, depth = 16, seed = 19 } = {}) {
  const g = new THREE.Group(); g.name = 'fossil-dig'; const rng = seededRandom(seed); const X = width / 22; const Z = depth / 16;
  // The floor of the cut: pale rock, scraped, higher round what has not been freed yet, with a spoil bank.
  const pos = []; const col = []; const uv = []; const idx = []; const nx = 58; const nz = 46; const W = width + 5; const D = depth + 5; const ROCK = lin(0xc2a676); const DAMP = lin(0x8a6f48); const SOIL = lin(0x6b4f33); const MOSS = lin(0x5c7a35);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = (i / nx - 0.5) * W; const z = (j / nz - 0.5) * D; const e = Math.max(Math.abs(x) - width / 2, Math.abs(z) - depth / 2); const n = smoothNoise3(x * 0.7, 2, z * 0.7); const f = smoothNoise3(x * 2.6, 5, z * 2.6);
    const wall = e > -0.7 ? Math.exp(-(((e - 0.75) / 0.85) ** 2)) * (0.8 + 0.5 * n) : 0; const y = 0.2 + 0.14 * (n - 0.5) + 0.07 * (f - 0.5) + wall - 0.5 * sstep(e, 1.7, 2.5);
    pos.push(x, y, z); uv.push(x / 5, z / 5); const c = [0, 0, 0]; const t = sstep(e, -0.7, 0.3); for (let k = 0; k < 3; k++) c[k] = mix(mix(DAMP[k], ROCK[k], clamp01(n * 0.8 + f * 0.5)), mix(SOIL[k], MOSS[k], sstep(e, 1.1, 2.2)), t); col.push(c[0] * 1.25, c[1] * 1.25, c[2] * 1.25);
    if (i < nx && j < nz) { const a = j * (nx + 1) + i; const b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const ground = new THREE.BufferGeometry(); ground.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ground.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ground.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ground.setIndex(idx); ground.computeVertexNormals();
  g.add(mesh(ground, standard({ vertexColors: true, roughness: 1, ...relief('soil', { seed: 9, repeat: 1, strength: 1.6 }) })));
  bones ??= skeleton(); const own = bones.clone(); own.scale(X, 1, Z); g.add(mesh(own, standard({ vertexColors: true, roughness: 0.78, ...relief('stone', { seed: 4, repeat: 1, strength: 0.7 }) })));
  // The grid: string on pegs, so that every bone's place is written down before it is lifted.
  const kit = []; const cols = 4; const rows = 3; const H = 1.35;
  for (let i = 0; i <= cols; i++) { const x = -width / 2 + (i * width) / cols; kit.push(rope([x, H, -depth / 2], [x, H, depth / 2], 0.022, 0xf2ecd8, 0.07)); for (const s of [-1, 1]) kit.push({ geometry: new THREE.CylinderGeometry(0.07, 0.05, 1.7, 7), position: [x, 0.72, (s * depth) / 2], color: 0xd96f2c }); }
  for (let i = 0; i <= rows; i++) { const z = -depth / 2 + (i * depth) / rows; kit.push(rope([-width / 2, H + 0.03, z], [width / 2, H + 0.03, z], 0.022, 0xf2ecd8, 0.09)); if (i && i < rows) for (const s of [-1, 1]) kit.push({ geometry: new THREE.CylinderGeometry(0.07, 0.05, 1.7, 7), position: [(s * width) / 2, 0.72, z], color: 0xd96f2c }); }
  // Tools where somebody put them down.
  const bx = width / 2 - 3; const bz = depth / 2 - 2.4;
  kit.push({ geometry: lathe([[0, 0], [0.5, 0], [0.62, 1.0], [0.67, 1.02], [0.67, 1.07], [0.56, 1.05], [0.47, 0.1], [0, 0.1]], 20), position: [bx, 0.24, bz], color: 0x4f7f9a }, { geometry: new THREE.TorusGeometry(0.62, 0.025, 6, 22, Math.PI), position: [bx, 1.3, bz], rotation: [0.5, 0, 0], color: 0xb9bcc0 });
  const brush = (x, z, a) => { const m = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0.36, z); for (const [q, c] of [[new THREE.CylinderGeometry(0.05, 0.07, 0.8, 8).rotateZ(Math.PI / 2), 0xb5793e], [new THREE.BoxGeometry(0.2, 0.09, 0.28).translate(0.48, 0, 0), 0xc4c7ca], [new THREE.BoxGeometry(0.34, 0.07, 0.3).translate(0.72, -0.01, 0), 0xe0cfa0]]) kit.push({ geometry: q.applyMatrix4(m), color: c }); };
  brush(-1.2, 3.3 * Z, 0.7); brush(4.2, -2.6, 2.3); brush(bx - 1.6, bz + 0.5, 1.2);
  const pick = new THREE.Matrix4().makeRotationY(0.5).setPosition(bx - 2.9, 0.36, bz - 0.5); kit.push({ geometry: new THREE.CylinderGeometry(0.06, 0.08, 2.5, 8).rotateZ(Math.PI / 2).applyMatrix4(pick), color: 0x9a6a3a }, { geometry: tube([[1.2, 0, -0.75], [1.28, 0.05, 0], [1.2, 0, 0.75]], [0.03, 0.11, 0.03], { sides: 7, steps: 10, round: 0 }).applyMatrix4(pick), color: 0x5a5f66 });
  kit.push(box(1.3, 0.05, 1.7, -bx + 1, 0.36, bz + 0.2, 0x7a5230, [0, 0.3, 0]), box(1.15, 0.03, 1.5, -bx + 1, 0.4, bz + 0.2, 0xf6f1e2, [0, 0.3, 0]));
  g.add(mesh(mergeParts(kit), standard({ vertexColors: true, roughness: 0.65 })));
  // Plaster jackets: burlap and plaster round a bone that is ready to leave.
  const jackets = []; for (let i = 0; i < 3; i++) { const q = new THREE.SphereGeometry(1, 26, 18); const p = q.attributes.position; const L = 1.35 - i * 0.18; for (let k = 0; k < p.count; k++) { const x = p.getX(k); const y = p.getY(k); const z = p.getZ(k); const w = 1 + 0.16 * (smoothNoise3(x * 2 + i * 5, y * 2, z * 2) - 0.5) + 0.035 * Math.sin(x * 17 + y * 4); p.setXYZ(k, x * L * w, Math.max(-0.42, y * 0.62) * w, z * 0.72 * w); } q.computeVertexNormals(); jackets.push({ geometry: q, position: [-width / 2 + 2.3 + i * 2.5, 0.66, -depth / 2 + 1.7 + (i % 2) * 0.5], rotation: [0, i * 0.8, 0], color: [0xf1ede0, 0xe6dfcc, 0xefe9da][i] }); }
  g.add(mesh(mergeParts(jackets), standard({ vertexColors: true, roughness: 0.95, ...relief('weave', { seed: 6, repeat: 5, strength: 1.2 }) })));
  return g;
}

// ---------------------------------------------------------------------------------------------
// The camp: a canvas fly on poles, a work table, finds in trays, and the site plan on a board
// ---------------------------------------------------------------------------------------------
function sitePlan() {
  return canvasTexture(1024, 640, (ctx, w, h) => {
    ctx.fillStyle = '#efe4c8'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = 'rgba(120,90,50,.18)'; ctx.lineWidth = 1; for (let i = 0; i < 32; i++) { ctx.beginPath(); ctx.moveTo(i * 32, 0); ctx.lineTo(i * 32, h); ctx.moveTo(0, i * 32); ctx.lineTo(w, i * 32); ctx.stroke(); }
    ctx.fillStyle = '#4a3420'; ctx.font = '700 54px Georgia, serif'; ctx.fillText('SITE PLAN', 44, 74); ctx.font = 'italic 27px Georgia, serif'; ctx.fillText('every bone drawn in its own square', 44, 112);
    ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 4; for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(60 + i * 226, 150); ctx.lineTo(60 + i * 226, 590); ctx.stroke(); } for (let i = 0; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(60, 150 + i * 146.6); ctx.lineTo(964, 150 + i * 146.6); ctx.stroke(); }
    ctx.fillStyle = '#8a5a30'; ctx.font = '700 24px Georgia, serif'; for (let i = 0; i < 12; i++) ctx.fillText('ABC'[Math.floor(i / 4)] + ((i % 4) + 1), 70 + (i % 4) * 226, 178 + Math.floor(i / 4) * 146.6);
    ctx.strokeStyle = '#3a2a1a'; ctx.fillStyle = '#d8c08c'; ctx.lineWidth = 3; const at = (t) => [mix(120, 720, t), 370 + 46 * Math.sin(t * 4.2 - 0.5)];
    for (let i = 0; i < 28; i++) { const [x, y] = at(i / 27); ctx.beginPath(); ctx.ellipse(x, y, 9, 11, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const [x, y] = at(0.52 + i * 0.03); const L = 110 * Math.sin(Math.PI * (0.22 + 0.062 * i)); ctx.beginPath(); ctx.moveTo(x, y + s * 10); ctx.quadraticCurveTo(x - 4, y + s * L * 0.6, x - 26, y + s * L); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(806, 418, 44, 36, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(840, 396); ctx.quadraticCurveTo(910, 398, 938, 414); ctx.quadraticCurveTo(930, 440, 840, 442); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(400, 420); ctx.quadraticCurveTo(430, 480, 420, 550); ctx.stroke();
  });
}

export function fieldCamp({ width = 20, depth = 14, postHeight = 9 } = {}) {
  const g = new THREE.Group(); g.name = 'field-camp'; const w = width / 2 - 0.8; const d = depth / 2 - 0.8; const parts = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { parts.push({ geometry: tube([[sx * w, -0.4, sz * d], [sx * w * 0.99, postHeight * 0.5, sz * d], [sx * w, postHeight + 0.4, sz * d]], [0.24, 0.2, 0.17], { sides: 8, steps: 6, round: 1 }), color: 0x8a6238 }); parts.push(rope([sx * w, postHeight, sz * d], [sx * (w + 3.2), 0.1, sz * (d + 2.4)], 0.035, 0xe8dfc6)); parts.push({ geometry: new THREE.CylinderGeometry(0.08, 0.05, 1.1, 6), position: [sx * (w + 3.2), 0.25, sz * (d + 2.4)], rotation: [sz * -0.4, 0, sx * 0.4], color: 0x6b4a2a }); }
  for (const sx of [-1, 1]) parts.push({ geometry: tube([[sx * w, -0.4, 0], [sx * w, postHeight + 2.6, 0]], [0.24, 0.18], { sides: 8, steps: 2, round: 1 }), color: 0x8a6238 });
  parts.push({ geometry: tube([[-w - 1, postHeight + 2.5, 0], [w + 1, postHeight + 2.5, 0]], [0.16, 0.16], { sides: 8, steps: 2, round: 1 }), color: 0x7a5630 });
  // Table, trays and what is in them.
  const top = 3; parts.push(...planks(seededRandom(4), { w: 9, l: 3.2, y: top, z: -1.2, along: 'z', board: 0.8, thick: 0.14, color: 0xa8814f }).map((p) => p)); for (const x of [-4, 4]) for (const z of [-2.5, 0.1]) parts.push(box(0.26, top, 0.26, x, top / 2, z, 0x6b4a2a)); parts.push(box(8, 0.2, 0.16, 0, 0.8, -1.2, 0x6b4a2a));
  for (let i = 0; i < 3; i++) { const x = -2.9 + i * 2.7; parts.push(box(2.1, 0.08, 1.6, x, top + 0.12, -1.2, 0xd8c79c)); for (const s of [-1, 1]) { parts.push(box(2.1, 0.26, 0.08, x, top + 0.2, -1.2 + s * 0.8, 0xb99a66), box(0.08, 0.26, 1.6, x + s * 1.05, top + 0.2, -1.2, 0xb99a66)); } for (let k = 0; k < 5; k++) { const a = k * 2.4 + i; parts.push({ geometry: tube([[-0.3, 0, 0], [0, 0.05, 0], [0.32, 0, 0]], [0.11, 0.06, 0.1], { sides: 7, steps: 5, round: 1 }), position: [x + Math.cos(a) * 0.55, top + 0.24, -1.2 + Math.sin(a) * 0.42], rotation: [0, a, 0], color: 0xcdb58a }); } }
  const crate = (x, y, z, s, a) => { parts.push(box(s, s, s, x, y + s / 2, z, 0xa07a48, [0, a, 0])); for (const e of [0.12, 0.88]) parts.push(box(s * 1.05, s * 0.11, s * 1.05, x, y + s * e, z, 0x7a5830, [0, a, 0])); };
  crate(w - 1.6, 0, -d + 1.4, 2.3, 0.1); crate(w - 1.4, 2.3, -d + 1.5, 1.7, 0.5); crate(w - 3.9, 0, -d + 1.2, 1.9, -0.2);
  g.add(mesh(mergeParts(parts), wood(73)));
  // Canvas with a belly in it between the ropes, both faces a real sheet.
  const pos = []; const uv = []; const idx = []; const n = 16; for (const side of [1, -1]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n; const v = j / n - 0.5; const e = Math.abs(v) * 2; const x = (u - 0.5) * (width + 1.4); const z = v * (depth + 2); pos.push(x, postHeight + 2.75 - e * 2.6 - 0.5 * Math.sin(e * Math.PI) * (0.5 + Math.sin(u * Math.PI) * 0.5) + (side < 0 ? -0.06 : 0) - 0.22 * Math.sin(u * Math.PI) * (1 - e), z); uv.push(u * 5, v * 4); }
  const M = (n + 1) * (n + 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; const b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1, M + a, M + a + 1, M + b, M + a + 1, M + b + 1, M + b); }
  const fly = new THREE.BufferGeometry(); fly.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fly.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fly.setIndex(idx); fly.computeVertexNormals();
  g.add(mesh(fly, standard({ color: 0xe3d3a8, roughness: 0.95, ...relief('weave', { seed: 83, repeat: 3, strength: 0.8 }) })));
  const board = signPanel(9.6, 6, sitePlan()); board.position.set(0, 5.4, -d - 0.1); g.add(board);
  g.add(mesh(mergeParts([box(10.2, 6.6, 0.18, 0, 5.4, -d - 0.26, 0x6b4a2a), box(0.3, 8.6, 0.24, -4.6, 4.2, -d - 0.4, 0x7a5630), box(0.3, 8.6, 0.24, 4.6, 4.2, -d - 0.4, 0x7a5630)]), wood(79)));
  return g;
}

// ---------------------------------------------------------------------------------------------
// The way in
// ---------------------------------------------------------------------------------------------
export function boardwalk({ length = 14, width = 6, seed = 23 } = {}) {
  const rng = seededRandom(seed); const parts = planks(rng, { w: width, l: length, y: 0.26, color: 0xa88a60 });
  for (const s of [-1, 1]) { parts.push(box(0.36, 0.34, length, s * (width / 2 - 0.5), 0.02, 0, 0x6b5030)); for (let z = -length / 2 + 0.7; z < length / 2; z += 1.2) parts.push({ geometry: new THREE.CylinderGeometry(0.045, 0.045, 0.03, 6), position: [s * (width / 2 - 0.5), 0.375, z], color: 0x4a4a48 }); }
  const g = new THREE.Group(); g.name = 'boardwalk'; const m = mesh(mergeParts(parts), wood(seed)); m.castShadow = false; g.add(m); return g;
}

// Three-toed prints pressed into the mud, each with a rim squeezed up round it.
export function dinoTracks({ count = 8, seed = 5, stride = 6, gauge = 2.4 } = {}) {
  const rng = seededRandom(seed); const g = new THREE.Group(); g.name = 'dino-tracks';
  const map = canvasTexture(256, 320, (ctx, w, h) => {
    const im = ctx.createImageData(w, h); const toes = [[0, 1.05, 0.2], [-0.62, 0.72, 0.17], [0.62, 0.72, 0.17]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (x / w - 0.5) * 2.5; const v = (0.62 - y / h) * 3.0; let d = Math.hypot(u, v + 0.32) - 0.42;
      for (const [tx, ty, r] of toes) { const L = Math.hypot(tx, ty + 0.2); const t = clamp01((u * tx + (v + 0.2) * (ty + 0.2)) / (L * L)); d = Math.min(d, Math.hypot(u - tx * t, v + 0.2 - (ty + 0.2) * t) - mix(r * 1.35, r * 0.62, t * t)); }
      d += (smoothNoise3(x * 0.09, y * 0.09, 2) - 0.5) * 0.09; const inside = 1 - sstep(d, -0.1, 0.0); const lip = Math.exp(-(((d - 0.07) / 0.06) ** 2)); const o = (y * w + x) * 4; const n = 0.8 + 0.4 * smoothNoise3(x * 0.2, y * 0.2, 7); const shade = v + u * 0.4 > 0 ? 0.75 : 1.15;
      const c = inside > 0.5 ? [58 * shade, 44 * shade, 28 * shade] : [156, 128, 84]; for (let k = 0; k < 3; k++) im.data[o + k] = Math.min(255, c[k] * n); im.data[o + 3] = 255 * clamp01(Math.max(inside * 0.9, lip * 0.75));
    }
    ctx.putImageData(im, 0, 0);
  });
  const parts = []; for (let i = 0; i < count; i++) { const side = i % 2 ? 1 : -1; parts.push({ geometry: new THREE.PlaneGeometry(2.9, 3.6), rotation: [-Math.PI / 2, 0, side * -0.1 + randomIn(rng, -0.08, 0.08)], position: [(side * gauge) / 2 + randomIn(rng, -0.15, 0.15), 0.19, -i * stride], color: 0xffffff }); }
  const m = mesh(mergeParts(parts), standard({ map, transparent: true, roughness: 0.9, depthWrite: false })); m.castShadow = false; g.add(m); return g;
}

// A rail to lean on where the land stops, with a brass viewer. Faces +Z, toward whoever walks up to it.
export function lookoutRail({ width = 26, seed = 14 } = {}) {
  const g = new THREE.Group(); g.name = 'lookout-rail'; const parts = []; const n = Math.max(2, Math.round(width / 6.5)); const bow = (x) => 1.6 * (x / (width / 2)) ** 2;
  const line = (y, r, color) => { const P = []; for (let i = 0; i <= 12; i++) { const x = (i / 12 - 0.5) * (width + 1.2); P.push([x, y + 0.03 * Math.sin(i * 2.3), bow(x)]); } parts.push({ geometry: tube(P, [r, r * 0.92], { sides: 8, steps: 20, round: 1 }), color }); };
  line(3.3, 0.19, 0x9a7448); line(1.8, 0.13, 0x8a6640);
  for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * width; parts.push({ geometry: tube([[x, -0.4, bow(x)], [x, 3.75, bow(x)]], [0.27, 0.24], { sides: 9, steps: 3, round: 0.5 }), color: 0x7a5834 }); for (const y of [1.8, 3.3]) parts.push({ geometry: new THREE.TorusGeometry(0.29, 0.05, 6, 14), position: [x, y, bow(x)], rotation: [Math.PI / 2, 0, 0], color: 0xd8c79c }); }
  g.add(mesh(mergeParts(parts), wood(seed)));
  const m = new THREE.Matrix4().makeRotationX(0.12).setPosition(width * 0.2, 4.6, 1.1); const v = [{ geometry: lathe([[0, 0], [0.75, 0], [0.62, 0.2], [0.2, 0.36], [0.17, 3.9], [0.32, 4.1], [0, 4.1]], 18), position: [width * 0.2, 0, 1.1], color: 0x3f6f62 }];
  for (const x of [-0.24, 0.24]) v.push({ geometry: lathe([[0, -1.0], [0.13, -1.0], [0.13, -0.7], [0.19, -0.6], [0.21, 0.5], [0.27, 0.62], [0.27, 0.95], [0.22, 0.95], [0.2, 0.8], [0, 0.8]], 16).rotateX(-Math.PI / 2).translate(x, 0, 0).applyMatrix4(m), color: 0xc79a3e }); v.push({ geometry: new THREE.BoxGeometry(0.5, 0.2, 0.7).applyMatrix4(m), color: 0xb0852f });
  g.add(mesh(mergeParts(v), standard({ vertexColors: true, roughness: 0.4, metalness: 0.35 })));
  return g;
}

// The boat that brought you, drawn up at a short jetty and lifting on the swell. Bow to -Z.
export function islandBoat({ seed = 8 } = {}) {
  const g = new THREE.Group(); g.name = 'island-boat'; const rng = seededRandom(seed);
  // Jetty: runs back from the origin, out over the water.
  const J = [...planks(rng, { w: 6.4, l: 30, y: 0.86, z: 15, color: 0xa68a62 })]; for (const x of [-2.9, 2.9]) { J.push(box(0.34, 0.4, 30, x, 0.6, 15, 0x6b5232)); for (let z = 3; z < 31; z += 6.6) J.push({ geometry: tube([[x * 1.16, -2.4, z], [x * 1.16, 2.3, z]], [0.36, 0.32], { sides: 10, steps: 3, round: 0.3 }), color: 0x5f4a30 }); } J.push(box(6.4, 0.24, 1.3, 0, 0.42, -0.7, 0x9a7d55), box(6.4, 0.2, 1.2, 0, 0.12, -1.6, 0x8f744e));
  for (const x of [-1, 1]) for (let i = 0; i < 4; i++) J.push(rope([x * 3.36, 2.1, 3 + i * 6.6], [x * 3.36, 2.1, Math.min(29.6, 9.6 + i * 6.6)], 0.07, 0xd8c79c, 0.42));
  g.add(mesh(mergeParts(J), wood(11)));
  // The launch, rocking at its mooring.
  const boat = new THREE.Group(); boat.position.set(-9.4, 0.3, 17); boat.rotation.y = -0.05; g.add(boat); const L = 24; const nu = 30; const nv = 9; const pos = []; const col = []; const idx = []; const WHITE = lin(0xf2efe4); const TEAL = lin(0x1f7f86); const KEEL = lin(0xb0402c);
  const half = (t) => 3.3 * (0.88 + 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.7))) * (1 - t ** 3.4) ** 0.62 + 0.05; const sheer = (t) => 2.5 + 1.5 * t ** 2.6;
  for (const inner of [0, 1]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv * 2; j++) { const t = i / nu; const s = j / nv - 1; const b = half(t) * (inner ? 0.92 : 1); const e = Math.abs(s) ** 0.62; const y = mix(-1.1 + 1.0 * t ** 3 + inner * 0.35, sheer(t), e ** 2.1); const x = Math.sign(s) * b * e ** 0.8; pos.push(x, y, L / 2 - t * L - (e * 1.7 * t ** 4)); const c = inner ? lin(0xc7a878) : y < 0.15 ? KEEL : y > sheer(t) - 0.95 ? TEAL : WHITE; col.push(...c); if (i < nu && j < nv * 2) { const w = nv * 2 + 1; const a = inner * (nu + 1) * w + i * w + j; if (inner) idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); else idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }
  const hull = new THREE.BufferGeometry(); hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hull.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); hull.setIndex(idx); hull.computeVertexNormals();
  const rear = []; for (let j = 0; j <= nv * 2; j++) rear.push([pos[j * 3], pos[j * 3 + 1]]);
  const transom = new THREE.ExtrudeGeometry(new THREE.Shape(rear.map((q) => new THREE.Vector2(...q))), { depth: 0.2, bevelEnabled: false }); transom.translate(0, 0, L / 2 - 0.2); transom.deleteAttribute('uv');
  const B = [{ geometry: hull, keepColor: true }]; for (const s of [-1, 1]) { const P = []; for (let i = 0; i <= 20; i++) { const t = i / 20; P.push([s * half(t) * 0.97, sheer(t) + 0.04, L / 2 - t * L - 1.7 * t ** 4]); } B.push({ geometry: tube(P, [0.17, 0.17], { sides: 7, steps: 26, round: 1 }), color: 0x8a5a30 }); }
  B.push({ geometry: transom, color: 0xf2efe4 }); B.push({ geometry: tube([[0, -0.2, -11.85], [0, 1.56, -13.1], [0, 4.15, -13.72]], [0.14, 0.16], { sides: 8, steps: 10, round: 1 }), color: 0x8a5a30 }); const beam = (z, y) => { const t = 0.5 - z / L; return 2 * half(t) * 0.92 * clamp01((y + 0.75) / (sheer(t) + 0.75)) ** 0.38 - 0.12; };
  for (let z = -4; z < 11.4; z += 0.82) B.push(box(beam(z, 0.3), 0.14, 0.74, 0, 0.35, z, new THREE.Color(0xb08a58).multiplyScalar(randomIn(rng, 0.8, 1.1)).getHex())); for (const z of [-4.5, 0, 4.5]) B.push(box(beam(z, 1.5), 0.2, 1.3, 0, 1.5, z, 0xb5813e));
  for (const x of [-2.7, 2.7]) for (const z of [-1.5, 7.5]) B.push({ geometry: new THREE.CylinderGeometry(0.09, 0.09, 5.2, 8), position: [x, 4.9, z], color: 0xd8d8d2 });
  B.push({ geometry: lathe([[0, 0], [0.7, 0], [0.76, 0.1], [0.7, 0.2], [0, 0.2]], 20), position: [0, 2.6, 7.6], rotation: [1.2, 0, 0], color: 0x7a4a24 }, box(2, 2.4, 1.1, 0, 1.5, 8.6, 0xf2efe4)); boat.add(mesh(mergeParts(B), standard({ vertexColors: true, roughness: 0.42 })));
  const cp = []; const ci = []; const cc = []; const CA = lin(0xf0b43c); const CB = lin(0xf6efdc); for (const side of [1, -1]) for (let j = 0; j <= 10; j++) for (let i = 0; i <= 12; i++) { const x = (i / 12 - 0.5) * 6.4; cp.push(x, 7.3 + 0.75 * Math.cos((i / 12 - 0.5) * Math.PI) - (side < 0 ? 0.08 : 0), -2.6 + j * 1.13); cc.push(...(i % 2 ? CA : CB)); if (i < 12 && j < 10) { const a = (side < 0 ? 143 : 0) + j * 13 + i; if (side > 0) ci.push(a, a + 13, a + 1, a + 1, a + 13, a + 14); else ci.push(a, a + 1, a + 13, a + 1, a + 14, a + 13); } }
  const awn = new THREE.BufferGeometry(); awn.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); awn.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); awn.setIndex(ci); awn.computeVertexNormals(); boat.add(mesh(awn, standard({ vertexColors: true, roughness: 0.85 })));
  let t = seed; const rock = () => { boat.position.y = 0.3 + 0.16 * Math.sin(t * 1.1); boat.rotation.z = 0.045 * Math.sin(t * 0.9 + 1); boat.rotation.x = 0.02 * Math.sin(t * 1.3); }; rock();
  g.userData.tick = { update(dt) { if (reducedMotion()) return; t += Math.min(dt, 0.1); rock(); } };
  return g;
}
