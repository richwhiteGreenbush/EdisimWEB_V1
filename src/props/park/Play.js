// Where the park is noisy: the playground and the Playstead ball field. And one very quiet rock.
import * as THREE from 'three';
import { mesh, standard, group, seededRandom, randomIn, canvasTexture } from '../../PropKit.js';
import { extrudeOutline, mergeParts, smoothNoise3, tintGeometry } from '../LoftKit.js';
import { tube, outward } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { Batch, woodMaps, sharedTexture, board, timber, dressed, turned, drapeOf, boxUV } from './ParkKit.js';
import { Plants } from './Planting.js';

const TAU = Math.PI * 2;
const RED = 0xe2483d, BLUE = 0x2f86cf, YELLOW = 0xf6c234, GREEN = 0x3fae62, CREAM = 0xfaf3e2, STEEL = 0xb9c0c4;
const PAINT = () => standard({ vertexColors: true, roughness: 0.42, metalness: 0.05 });
const rod = (a, b, r, sides = 8) => tube([a, b], r, { sides, steps: 1, round: 1, straight: true });

// A square of ground, `size` across, that follows the hill `lift` feet above it.
function laid(size, n, at, lift) {
  const g = new THREE.PlaneGeometry(size, size, n, n);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, at(p.getX(i), p.getZ(i)) + lift);
  g.computeVertexNormals();
  return g;
}

/** Swings, a tower with a slide, a climbing dome, a roundabout, a seesaw and a sandpit, on soft ground. Most of it moves. */
export function playground({ seed = 29, drape = null } = {}) {
  const rng = seededRandom(seed), ground = drapeOf(drape), b = new Batch();
  const R = 17, at = (x, z, y = 0) => [x, y + ground(x, z), z];

  // Soft ground with a game painted on it. It has a real edge, so it is a disc and not a cut-out.
  const top = canvasTexture(1024, 1024, (ctx, w, h) => {
    const s = w / (R * 2), X = (x) => (x + R) * s, Z = (z) => (z + R) * s;
    ctx.fillStyle = '#c9764f'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4a9dbd'; ctx.beginPath(); ctx.moveTo(0, Z(2)); ctx.bezierCurveTo(X(-9), Z(9), X(-3), Z(-1), X(4), Z(5)); ctx.bezierCurveTo(X(9), Z(9), X(12), Z(2), w, Z(6)); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    ctx.fillStyle = '#eec14d'; for (const [x, z, r] of [[-11, -9, 5.2], [11, -3, 5.6]]) { ctx.beginPath(); ctx.arc(X(x), Z(z), r * s, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#d9604a'; ctx.beginPath(); ctx.arc(X(8), Z(9), 4.4 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#e9e2cc'; ctx.strokeStyle = '#fff8e2'; ctx.lineWidth = 5;
    ctx.save(); ctx.translate(X(-0.4), Z(14.4)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${1.0 * s}px "Avenir Next", Arial, sans-serif`;
    const q = 1.35 * s; let y = 0, k = 1;
    for (const row of [1, 1, 2, 1, 2, 1]) { for (let i = 0; i < row; i++) { const x = (i - (row - 1) / 2) * q; ctx.strokeRect(x - q / 2, y - q / 2, q, q); ctx.fillText(String(k++), x, y + 2); } y -= q; }
    ctx.restore();
    const r2 = seededRandom(4);
    for (let i = 0; i < 16000; i++) { ctx.fillStyle = r2() < 0.5 ? 'rgba(40,24,16,.13)' : 'rgba(255,240,220,.14)'; ctx.fillRect(r2() * w, r2() * h, 3, 3); }
  });
  const pad = new THREE.CircleGeometry(R, 48, 0, TAU);
  const rings = 8, seg = 56, pp = [], pu = [], pi = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const r = (i / rings) * R, a = (j / seg) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r; pp.push(x, ground(x, z) + 0.16, z); pu.push((x + R) / (2 * R), 1 - (z + R) / (2 * R)); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, c = a + seg + 2, d = a + seg + 1; pi.push(a, a + 1, c, a, c, d); }
  pad.setIndex(pi); pad.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pad.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); pad.computeVertexNormals();
  const surface = mesh(pad, standard({ map: top, bumpMap: top, bumpScale: 0.4, roughness: 1 }));
  surface.castShadow = false;
  for (let i = 0; i < 40; i++) { const a = ((i + 0.5) / 40) * TAU, l = (TAU * R) / 40; b.add('wood', dressed(l - 0.06, 1.15, 0.42, { chamfer: 0.06, bevel: 0.07 }), new THREE.Color(0xb98a5a).multiplyScalar(randomIn(rng, 0.85, 1.12)), [Math.sin(a) * (R + 0.15), ground(Math.sin(a) * R, Math.cos(a) * R) - 0.72, Math.cos(a) * (R + 0.15)], [0, a, 0]); }

  const g = group(surface), movers = [];
  const moving = (parts, x, y, z) => { const rig = new THREE.Group(); rig.add(mesh(mergeParts(parts), PAINT())); rig.position.set(...at(x, z, y)); g.add(rig); return rig; };

  // Swings.
  const sh = 9.4, sz = -5, sx = 1;
  for (const e of [-1, 1]) {
    for (const k of [-1, 1]) b.add('paint', rod(at(sx + e * 6.6, sz + k * 3.1, -0.2), [sx + e * 5.9, sh + ground(sx, sz), sz], 0.19), BLUE);
    b.add('paint', rod(at(sx + e * 6.32, sz - 1.75, 3.8), at(sx + e * 6.32, sz + 1.75, 3.8), 0.11), YELLOW);
    b.add('paint', new THREE.SphereGeometry(0.34, 12, 9), YELLOW, [sx + e * 5.9, sh + ground(sx, sz), sz]);
  }
  b.add('paint', rod([sx - 6.1, sh + ground(sx, sz), sz], [sx + 6.1, sh + ground(sx, sz), sz], 0.2, 10), BLUE);
  [-3.4, 0, 3.4].forEach((dx, i) => {
    const parts = [], L = 7.4;
    for (const k of [-1, 1]) for (let q = 0; q < 14; q++) parts.push({ geometry: new THREE.TorusGeometry(0.075, 0.022, 4, 7), color: STEEL, position: [k * 0.82, -0.25 - q * (L / 14), 0], rotation: [0, (q % 2) * Math.PI / 2, 0], scale: [1, 3.4, 1] });
    if (i === 1) { parts.push({ geometry: tube([[-0.82, -L + 0.3, 0], [-0.5, -L - 0.1, 0], [0, -L - 0.2, 0], [0.5, -L - 0.1, 0], [0.82, -L + 0.3, 0]], 0.36, { sides: 8, steps: 12, section: () => [0.22, 1] }), color: RED }); parts.push({ geometry: new THREE.TorusGeometry(0.62, 0.09, 6, 18, Math.PI * 2), color: RED, position: [0, -L + 0.75, 0], rotation: [Math.PI / 2, 0, 0] }); } else parts.push({ geometry: tube([[-0.86, -L + 0.1, 0], [-0.4, -L - 0.16, 0], [0, -L - 0.2, 0], [0.4, -L - 0.16, 0], [0.86, -L + 0.1, 0]], 0.38, { sides: 8, steps: 12, section: () => [0.2, 1] }), color: i ? GREEN : YELLOW });
    const rig = moving(parts, sx + dx, 0, sz);
    rig.position.y = sh + ground(sx, sz);
    movers.push((t) => { rig.rotation.x = Math.sin(t * 2.05 + i * 1.9) * (0.34 - i * 0.07) * (0.75 + 0.25 * Math.sin(t * 0.21 + i)); });
  });

  // Tower and slide.
  const tx = -11.2, tz = -4.6, deck = 5.6, base = ground(tx, tz);
  for (const e of [-1, 1]) for (const k of [-1, 1]) { b.add('wood', dressed(0.46, 11.2 + 0.5, 0.46, { chamfer: 0.07 }), 0xc4935d, [tx + e * 2, base - 0.5, tz + k * 2]); b.add('paint', new THREE.SphereGeometry(0.3, 10, 8), RED, [tx + e * 2, base + 11.35, tz + k * 2]); }
  for (let i = 0; i < 7; i++) b.add('wood', board(4.4, 0.58, 0.16, 'x', 0.04), new THREE.Color(0xcf9f69).multiplyScalar(randomIn(rng, 0.9, 1.1)), [tx, base + deck, tz - 1.86 + i * 0.62]);
  for (const e of [-1, 1]) { b.add('wood', board(4, 0.16, 0.5, 'z', 0.04), 0xb98a5a, [tx + e * 2, base + deck - 0.3, tz]); }
  // Panels: a bubble window, noughts and crosses, and bars.
  for (let i = 0; i < 9; i++) b.add('paint', rod([tx - 2, base + deck + 0.2, tz - 1.6 + i * 0.4], [tx - 2, base + deck + 2.6, tz - 1.6 + i * 0.4], 0.055, 6), i % 2 ? YELLOW : RED);
  b.add('paint', rod([tx - 2, base + deck + 2.7, tz - 1.8], [tx - 2, base + deck + 2.7, tz + 1.8], 0.1), BLUE);
  b.add('paint', dressed(0.16, 2.7, 3.7, { chamfer: 0.05, bevel: 0.04 }), GREEN, [tx + 2, base + deck + 0.1, tz]);
  for (let i = 0; i < 9; i++) b.add('paint', new THREE.CylinderGeometry(0.38, 0.38, 0.34, 14), [RED, YELLOW, BLUE][(i * 2) % 3], [tx + 2, base + deck + 0.65 + Math.floor(i / 3) * 0.82, tz - 0.95 + (i % 3) * 0.95], [0, 0, Math.PI / 2]);
  // A striped tent roof.
  const peak = base + 14.1, eave = base + 11.0;
  for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) {
    const a = (i / 4) * TAU + Math.PI / 4, a2 = a + Math.PI / 2, p = [Math.cos(a) * 3.55, Math.sin(a) * 3.55], q = [Math.cos(a2) * 3.55, Math.sin(a2) * 3.55], l = (t) => [tx + p[0] + (q[0] - p[0]) * t, tz + p[1] + (q[1] - p[1]) * t];
    const A = l(k / 6), B = l((k + 1) / 6), geo = new THREE.BufferGeometry();
    const pts = [[A[0], eave, A[1]], [B[0], eave, B[1]], [tx, peak, tz], [A[0], eave - 0.42 + (k % 2) * 0.12, A[1]], [B[0], eave - 0.42 + ((k + 1) % 2) * 0.12, B[1]]];
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...pts[0], ...pts[1], ...pts[2], ...pts[0], ...pts[2], ...pts[1], ...pts[0], ...pts[3], ...pts[1], ...pts[1], ...pts[3], ...pts[4], ...pts[0], ...pts[1], ...pts[3], ...pts[1], ...pts[4], ...pts[3]], 3)); geo.computeVertexNormals();
    b.add('paint', geo, k % 2 ? CREAM : RED);
  }
  b.add('paint', rod([tx, peak - 0.3, tz], [tx, peak + 1.9, tz], 0.06), CREAM);
  const flag = moving([{ geometry: outward(extrudeOutline([[0, 0.45], [1.7, 0], [0, -0.45]], 0.05)), color: YELLOW }], tx, 0, tz);
  flag.position.y = peak + 1.4;
  movers.push((t) => { flag.rotation.y = -0.5 + Math.sin(t * 0.9) * 0.35; flag.rotation.z = Math.sin(t * 4.1) * 0.05; });
  // The slide runs out toward +z in one sweep, with raised sides.
  const run = [[tz + 2.1, deck + 0.1], [tz + 3.0, deck - 0.1], [tz + 5.2, deck - 1.75], [tz + 7.6, 1.9], [tz + 9.4, 0.95], [tz + 11.2, 0.78]];
  const line = (dx) => run.map(([z, y]) => [tx + dx, y + (z > tz + 6 ? ground(tx, z) : base), z]);
  b.add('paint', tube(line(0), 0.95, { sides: 10, steps: 26, round: 1, section: () => [0.09, 1.25], frame: () => [0, 1, 0] }), YELLOW);
  for (const e of [-1, 1]) b.add('paint', tube(line(e * 1.18).map(([x, y, z]) => [x, y + 0.26, z]), 0.2, { sides: 8, steps: 26, round: 2, section: () => [1.6, 0.7], frame: () => [0, 1, 0] }), RED);
  for (const [z, y] of [[tz + 7.4, 1.9], [tz + 10.6, 0.7]]) for (const e of [-1, 1]) b.add('paint', rod([tx + e * 0.8, ground(tx, z) - 0.3, z], [tx + e * 0.8, ground(tx, z) + y, z], 0.1), BLUE);
  // Ladder up the back, and a fireman's pole.
  for (const e of [-1, 1]) b.add('paint', rod([tx + e * 0.95, base - 0.2, tz - 4.2], [tx + e * 0.95, base + deck + 2.4, tz - 1.9], 0.1), BLUE);
  for (let i = 0; i < 6; i++) { const t = (i + 0.6) / 7.6; b.add('paint', rod([tx - 0.95, base + (deck + 2.6) * t - 0.2, tz - 4.2 + 2.3 * t], [tx + 0.95, base + (deck + 2.6) * t - 0.2, tz - 4.2 + 2.3 * t], 0.09), YELLOW); }

  // Climbing dome: the edges of a subdivided icosahedron.
  const cx = 11, cz = -3.4, cr = 5, ico = new THREE.IcosahedronGeometry(cr, 1).attributes.position, seen = new Set(), hubs = new Map();
  const V = (i) => { const y = ico.getY(i), k = y < 0.6 ? 0 : y; return [ico.getX(i), k, ico.getZ(i)]; };
  for (let i = 0; i < ico.count; i += 3) for (const [m, n] of [[0, 1], [1, 2], [2, 0]]) {
    const A = V(i + m), B = V(i + n);
    if (ico.getY(i + m) < -1 || ico.getY(i + n) < -1) continue;
    const ka = A.map((v) => v.toFixed(1)).join(), kb = B.map((v) => v.toFixed(1)).join(), key = [ka, kb].sort().join('|');
    if (seen.has(key)) continue; seen.add(key);
    const mid = (A[1] + B[1]) / 2;
    b.add('paint', rod(at(cx + A[0], cz + A[2], A[1] || -0.1), at(cx + B[0], cz + B[2], B[1] || -0.1), 0.095, 7), mid < 1.2 ? GREEN : mid < 3.2 ? YELLOW : RED);
    hubs.set(ka, A); hubs.set(kb, B);
  }
  for (const h of hubs.values()) b.add('paint', new THREE.SphereGeometry(0.21, 10, 7), BLUE, at(cx + h[0], cz + h[2], h[1]));

  // Roundabout.
  const spin = [], rr = 3.1;
  for (let i = 0; i < 8; i++) { const w = new THREE.CylinderGeometry(rr, rr, 0.2, 6, 1, false, (i / 8) * TAU, TAU / 8); spin.push({ geometry: w, color: [RED, YELLOW, BLUE, GREEN][i % 4], position: [0, 0.72, 0] }); }
  spin.push({ geometry: turned([[0, 0.5], [3.18, 0.5], [3.24, 0.6], [3.24, 0.78], [3.14, 0.84], [3.02, 0.82], [0, 0.6]], 36), color: CREAM });
  spin.push({ geometry: turned([[0, 0.6], [0.24, 0.6], [0.2, 3.1], [0.34, 3.2], [0.3, 3.42], [0, 3.5]], 14), color: CREAM });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, c = Math.cos(a), s = Math.sin(a); spin.push({ geometry: tube([[c * 0.15, 2.95, s * 0.15], [c * 1.6, 3.15, s * 1.6], [c * 2.75, 2.75, s * 2.75], [c * 2.86, 1.8, s * 2.86], [c * 2.86, 0.8, s * 2.86]], 0.085, { sides: 7, steps: 18, round: 1 }), color: i % 2 ? BLUE : RED }); }
  b.add('paint', turned([[0, -0.3], [0.9, -0.3], [0.9, 0.3], [0.5, 0.52], [0, 0.52]], 18), STEEL, at(8, 9));
  const round = moving(spin, 8, 0, 9);
  movers.push((t) => { round.rotation.y = t * 0.62; });

  // Seesaw.
  const saw = [{ geometry: board(10.5, 0.95, 0.2, 'x', 0.05), color: GREEN }];
  for (const e of [-1, 1]) { saw.push({ geometry: tube([[e * 3.7, 0.05, -0.42], [e * 3.7, 0.95, -0.4], [e * 3.7, 1.0, 0.4], [e * 3.7, 0.05, 0.42]], 0.07, { sides: 6, steps: 12, round: 1 }), color: STEEL }); saw.push({ geometry: new THREE.CylinderGeometry(0.58, 0.58, 0.14, 16), color: YELLOW, position: [e * 4.6, 0.16, 0] }); saw.push({ geometry: new THREE.TorusGeometry(0.34, 0.12, 6, 14, Math.PI), color: 0x2c3136, position: [e * 4.7, -0.12, 0], rotation: [0, 0, Math.PI] }); }
  for (const k of [-1, 1]) b.add('paint', rod(at(1, -12.2 + k * 0.75, -0.2), at(1, -12.2, 2.0), 0.16), BLUE);
  const seesaw = moving(saw, 1, 2.05, -12.2);
  movers.push((t) => { seesaw.rotation.z = Math.sin(t * 1.35) * 0.23; });

  // Spring rider: a ladybird.
  const bug = [
    { geometry: new THREE.SphereGeometry(0.95, 20, 14), scale: [0.85, 0.72, 1.15], position: [0, 1.75, 0], keepColor: true, tint: (v) => { const s = [[0.45, 0.55, 0.3], [-0.45, 0.55, 0.3], [0.55, 0.4, -0.35], [-0.55, 0.4, -0.35], [0.0, 0.7, -0.62]].some(([x, y, z]) => Math.hypot(v.x - x * 0.95, v.y - y * 0.95, v.z - z * 0.95) < 0.27); return v.y < -0.1 || s || (Math.abs(v.x) < 0.045 && v.y > 0) ? [0.02, 0.02, 0.025] : [0.76, 0.05, 0.04]; } },
    { geometry: new THREE.SphereGeometry(0.5, 16, 12), color: 0x23252a, position: [0, 1.95, 1.15] },
    { geometry: tube([[-0.75, 2.45, 0.7], [0, 2.55, 0.72], [0.75, 2.45, 0.7]], 0.075, { sides: 7, steps: 8 }), color: YELLOW },
  ];
  for (const e of [-1, 1]) { bug.push({ geometry: new THREE.SphereGeometry(0.14, 10, 8), color: 0xffffff, position: [e * 0.2, 2.08, 1.55] }, { geometry: new THREE.SphereGeometry(0.075, 8, 6), color: 0x101114, position: [e * 0.2, 2.09, 1.67] }, { geometry: tube([[e * 0.14, 2.35, 1.2], [e * 0.3, 2.75, 1.35]], [0.035, 0.03], { sides: 5, steps: 2, straight: true }), color: 0x23252a }, { geometry: new THREE.SphereGeometry(0.09, 8, 6), color: YELLOW, position: [e * 0.3, 2.78, 1.36] }); }
  const helix = Array.from({ length: 40 }, (_, i) => { const t = i / 39, a = t * TAU * 5; return [Math.cos(a) * 0.36, 0.1 + t * 1.05, Math.sin(a) * 0.36]; });
  bug.push({ geometry: tube(helix, 0.055, { sides: 5, steps: 78, round: 1 }), color: STEEL });
  const rider = moving(bug, -4.6, 0, 4.4);
  rider.rotation.y = 0.5;
  movers.push((t) => { rider.children[0].rotation.x = Math.sin(t * 2.7) * 0.13 * (0.6 + 0.4 * Math.sin(t * 0.3)); });

  // Sandpit, with somebody's castle in it.
  const px = -11.4, pz = 9.6, gy = ground(px, pz), sand = 0xf0d69c;
  for (const e of [-1, 1]) { b.add('wood', dressed(6.6, 0.95, 0.5, { chamfer: 0.06, bevel: 0.07 }), 0xc99a63, [px, gy - 0.2, pz + e * 2.6]); b.add('wood', dressed(0.5, 0.94, 4.8, { chamfer: 0.06, bevel: 0.07 }), 0xc08f5a, [px + e * 3.05, gy - 0.2, pz]); }
  const heap = new THREE.PlaneGeometry(5.8, 4.9, 16, 14); heap.rotateX(-Math.PI / 2);
  { const p = heap.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.42 + 0.34 * smoothNoise3(x * 0.9 + 7, 1, z * 0.9) + 0.4 * Math.exp(-((x + 0.8) ** 2 + (z + 0.5) ** 2) * 0.5)); } heap.computeVertexNormals(); }
  b.add('sand', heap, sand, [px, gy, pz]);
  for (const [x, z, h] of [[-1.5, -1.1, 0.9], [-0.1, -1.1, 0.9], [-1.5, 0.2, 0.9], [-0.1, 0.2, 0.9], [-0.8, -0.45, 1.5]]) b.add('sand', turned([[0, 0.5], [0.36, 0.5], [0.3, 0.6 + h], [0.36, 0.64 + h], [0.36, 0.78 + h], [0.26, 0.76 + h], [0, 0.72 + h]], 10), 0xe6c787, [px + x, gy, pz + z]);
  b.add('paint', turned([[0, 0], [0.32, 0], [0.44, 0.72], [0.48, 0.74], [0.48, 0.8], [0.4, 0.78], [0.3, 0.1], [0, 0.1]], 16), RED, [px + 1.6, gy + 0.62, pz + 1.0], [0, 0, 0.12]);
  b.add('paint', tube([[-0.42, 0.75, 0], [0, 1.15, 0.12], [0.42, 0.75, 0]], 0.03, { sides: 5, steps: 8 }), CREAM, [px + 1.6, gy + 0.62, pz + 1.0]);
  b.add('paint', rod([px + 0.7, gy + 0.55, pz + 1.7], [px + 1.0, gy + 1.6, pz + 1.9], 0.05), BLUE);

  g.add(...b.meshes({ paint: { roughness: 0.42, metalness: 0.05 }, wood: { roughness: 0.78, ...woodMaps() }, sand: { roughness: 1 } }));
  let time = seed;
  g.userData.tick = { update(dt) { if (reducedMotion()) return; time += dt; for (const m of movers) m(time); } };
  return g;
}

/** The Playstead diamond. The backstop is at the origin and the field runs away from it, toward -z. */
export function ballField({ baseline = 30, drape = null } = {}) {
  const ground = drapeOf(drape), b = new Batch(), rng = seededRandom(91);
  const s = baseline * 0.62, home = -6, first = [s, home - s], second = [0, home - 2 * s], third = [-s, home - s], mid = home - s;
  const size = s * 4.6, zc = mid - s * 0.25;
  // Clay, chalk and the worn grass edge, cut out of the lawn.
  const field = (alpha) => canvasTexture(1024, 1024, (ctx, w, h) => {
    const k = w / size, X = (x) => (x + size / 2) * k, Z = (z) => (z - zc + size / 2) * k, r2 = seededRandom(8);
    ctx.fillStyle = alpha ? '#000' : '#bd8153'; ctx.fillRect(0, 0, w, h);
    const blob = (x, z, r, n = 60, wob = 0.03) => { ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = r * (1 + (r2() - 0.5) * wob); ctx[i ? 'lineTo' : 'moveTo'](X(x + Math.cos(a) * q), Z(z + Math.sin(a) * q)); } ctx.fill(); };
    ctx.save(); ctx.beginPath(); ctx.moveTo(X(0), Z(home + 7)); ctx.lineTo(X(-size), Z(home + 7 - size)); ctx.lineTo(X(-size), 0); ctx.lineTo(X(size), 0); ctx.lineTo(X(size), Z(home + 7 - size)); ctx.closePath(); ctx.clip();
    ctx.fillStyle = alpha ? '#fff' : '#c4895a'; blob(0, mid, s * 1.5, 90, 0.02); ctx.restore();
    ctx.fillStyle = alpha ? '#000' : '#7fae49';
    const inset = 3.2; ctx.beginPath(); ctx.moveTo(X(0), Z(home - inset * 1.9)); ctx.lineTo(X(s - inset * 1.7), Z(mid)); ctx.lineTo(X(0), Z(second[1] + inset * 1.9)); ctx.lineTo(X(-s + inset * 1.7), Z(mid)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = alpha ? '#fff' : '#c4895a'; blob(0, home, 6.2); blob(0, mid, 4.4);
    if (!alpha) { for (let i = 0; i < 9000; i++) { ctx.fillStyle = r2() < 0.5 ? 'rgba(80,44,22,.13)' : 'rgba(255,226,190,.13)'; ctx.fillRect(r2() * w, r2() * h, 3, 3); } }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.42 * k; ctx.lineCap = 'butt';
    for (const e of [-1, 1]) { ctx.beginPath(); ctx.moveTo(X(e * 1.2), Z(home - 1.2)); ctx.lineTo(X(e * size * 0.49), Z(home - size * 0.49)); ctx.stroke(); ctx.lineWidth = 0.28 * k; ctx.strokeRect(X(e * 2.5 - 1.3), Z(home - 2.6), 2.6 * k, 5.2 * k); ctx.lineWidth = 0.42 * k; }
  });
  const map = field(false), cut = field(true);
  cut.colorSpace = THREE.NoColorSpace;
  const lay = laid(size, 40, (x, z) => ground(x, z + zc), 0.13);
  const clay = mesh(lay, standard({ map, alphaMap: cut, alphaTest: 0.5, roughness: 1 }), 0, 0, zc);
  clay.castShadow = false;
  const at = (x, z, y = 0) => [x, y + ground(x, z), z];
  const mound = turned([[0, -0.3], [4.6, -0.3], [4.4, 0.1], [2.6, 0.55], [1.2, 0.82], [0, 0.85]], 26);
  b.add('clay', mound, 0xc4895a, at(0, mid));
  b.add('white', board(2, 0.5, 0.14, 'x', 0.04), 0xffffff, at(0, mid, 0.9));
  for (const [x, z] of [first, second, third]) b.add('white', dressed(1.35, 0.26, 1.35, { chamfer: 0.1, bevel: 0.08 }), 0xffffff, at(x, z, 0.1), [0, Math.PI / 4, 0]);
  const plate = outward(extrudeOutline([[-0.75, 0.75], [0.75, 0.75], [0.75, 0], [0, -0.75], [-0.75, 0]], 0.12)); plate.rotateX(-Math.PI / 2);
  b.add('white', plate, 0xffffff, at(0, home, 0.18));

  // Backstop: chain-link in three panels on galvanised posts, with padded boards along the foot.
  const link = (alpha) => sharedTexture(`park-link${alpha ? '-a' : ''}`, 128, 128, (ctx, w, h) => { ctx.fillStyle = alpha ? '#000' : '#aab1b4'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = alpha ? '#fff' : '#c9cfd1'; ctx.lineWidth = 7; for (let i = -w; i < w * 2; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + w, h); ctx.moveTo(i + w, 0); ctx.lineTo(i, h); ctx.stroke(); } }, { data: alpha });
  const net = [], H = 12, corners = [[-16.6, -7.2], [-9.5, 0], [9.5, 0], [16.6, -7.2]];
  for (let i = 0; i < 3; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[i + 1], L = Math.hypot(bx - ax, bz - az), g = new THREE.PlaneGeometry(L, H);
    const uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * L * 0.42, uv.getY(q) * H * 0.42);
    net.push({ geometry: g, position: [(ax + bx) / 2, H / 2 + 0.2 + ground(0, 0), (az + bz) / 2], rotation: [0, -Math.atan2(bz - az, bx - ax), 0] });
    const n = Math.max(1, Math.round(L / 7));
    for (let q = 0; q <= n; q++) { const x = ax + ((bx - ax) * q) / n, z = az + ((bz - az) * q) / n; b.add('steel', rod([x, -0.8, z], [x, H + 0.4 + ground(0, 0), z], 0.15), 0x9ea6a9); }
    for (const y of [0.4, H * 0.5, H + 0.2]) b.add('steel', rod([ax, y + ground(0, 0), az], [bx, y + ground(0, 0), bz], 0.085, 6), 0x9ea6a9);
    b.add('paint', timber([ax, 1.6 + ground(0, 0), az], [bx, 1.6 + ground(0, 0), bz], 0.24, 2.8, { round: 0.08 }), 0x2f6d4d, [0, 0, 0]);
  }
  const fence = mesh(mergeParts(net), standard({ map: link(false), alphaMap: link(true), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 }));

  // Players' benches with roofs, a little bleacher, and a bat and ball left at the plate.
  for (const e of [-1, 1]) {
    const bx = e * (s + 3.4), bz = home + 3, y = ground(bx, bz), turn = -e * Math.PI / 4;
    const put = (name, g, color) => { g.rotateY(turn); b.add(name, g, color, [bx, y, bz]); };
    put('wood', board(9, 1.1, 0.2, 'x', 0.05).translate(0, 1.55, 0), 0xc49762);
    for (const k of [-1, 1]) { put('steel', dressed(0.3, 1.5, 0.9).translate(k * 3.6, 0, 0), 0x8b9396); }
  }
  const bl = [-(s + 13), home - 1];
  for (let r = 0; r < 4; r++) { const g = board(13, 1.0, 0.16, 'z', 0.04); g.translate(-r * 1.9, 1.5 + r * 1.15, 0); g.rotateY(-0.5); b.add('wood', g, 0xc8a06e, at(...bl)); const f = board(13, 0.9, 0.12, 'z', 0.04); f.translate(-r * 1.9 - 1.0, 0.55 + r * 1.15, 0); f.rotateY(-0.5); if (r) b.add('wood', f, 0xa98452, at(...bl)); }
  for (const z of [-5.6, 0, 5.6]) for (const [a, c] of [[[0.4, -0.4, z], [-6.2, 5, z]], [[-6.2, -0.4, z], [-6.2, 5, z]], [[0, -0.4, z], [0, 1.5, z]], [[-2.9, -0.4, z], [-2.9, 2.6, z]]]) { const g = rod(a, c, 0.1, 6); g.rotateY(-0.5); b.add('steel', g, 0x8b9396, at(...bl)); }
  b.add('wood', turned([[0, 0], [0.13, 0], [0.11, 0.15], [0.09, 0.9], [0.17, 2.0], [0.2, 2.7], [0.14, 2.95], [0, 3.0]], 12), 0xe0b878, at(3.4, home + 1.4, 0.36), [Math.PI / 2, 0, 0.7]);
  b.add('white', new THREE.SphereGeometry(0.26, 14, 10), 0xfffdf6, at(-1.6, home + 1.2, 0.42));
  return group(clay, fence, ...b.meshes({ clay: { roughness: 1 }, white: { roughness: 0.7 }, steel: { roughness: 0.45, metalness: 0.4 }, paint: { roughness: 0.75 }, wood: { roughness: 0.78, ...woodMaps() } }));
}

// Roxbury puddingstone: river cobbles of every colour, set in a purple-grey mud that has itself turned to stone.
function puddingSheet(ctx, w, bump) {
  const rng = seededRandom(600);
  ctx.fillStyle = bump ? '#5a5a5a' : '#8a7a78'; ctx.fillRect(0, 0, w, w);
  for (let i = 0; i < 5200; i++) { const v = rng(); ctx.fillStyle = v < 0.5 ? 'rgba(52,42,44,.2)' : 'rgba(214,196,186,.2)'; ctx.fillRect(rng() * w, rng() * w, 2 + rng() * 3, 2 + rng() * 3); }
  const tones = ['#c9b8a4', '#b59a90', '#9c8f8a', '#d8cbb8', '#a77f74', '#7d7a80', '#c4a98c', '#e4d9c8', '#8f9a92'], set = [];
  for (let i = 0; i < 900 && set.length < 210; i++) {
    const r = set.length < 26 ? randomIn(rng, 30, 52) : set.length < 90 ? randomIn(rng, 15, 28) : randomIn(rng, 6, 14), x = rng() * w, y = rng() * w;
    if (set.some(([a, b, q]) => { const dx = Math.min(Math.abs(a - x), w - Math.abs(a - x)), dy = Math.min(Math.abs(b - y), w - Math.abs(b - y)); return Math.hypot(dx, dy) < (q + r) * 0.86; })) continue;
    set.push([x, y, r]);
    const sq = randomIn(rng, 0.62, 0.95), tilt = randomIn(rng, -0.5, 0.5), tone = tones[Math.floor(rng() * tones.length)];
    for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) {
      if (x + ox < -60 || x + ox > w + 60 || y + oy < -60 || y + oy > w + 60) continue;
      ctx.save(); ctx.translate(x + ox, y + oy); ctx.rotate(tilt); ctx.beginPath(); ctx.ellipse(0, 0, r, r * sq, 0, 0, 7);
      if (bump) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#e8e8e8'); g.addColorStop(0.75, '#c4c4c4'); g.addColorStop(1, '#3c3c3c'); ctx.fillStyle = g; ctx.fill(); }
      else { ctx.fillStyle = tone; ctx.fill(); ctx.clip(); ctx.fillStyle = 'rgba(255,250,240,.2)'; ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.3, r * 0.7, r * 0.45, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(50,38,38,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, r, r * sq, 0, 0, 7); ctx.stroke(); }
      ctx.restore();
    }
  }
}
export const puddingMaps = () => ({
  map: sharedTexture('park-pudding', 512, 512, (ctx, w) => puddingSheet(ctx, w, false)),
  bumpMap: sharedTexture('park-pudding-bump', 512, 512, (ctx, w) => puddingSheet(ctx, w, true), { data: true }), bumpScale: 2.4,
});

/** An outcrop of it, worn round by the ice: long backs, one broken face, moss and grass in the joints. */
export function puddingstoneOutcrop({ size = 9, seed = 13 } = {}) {
  const rng = seededRandom(seed), parts = [], plants = new Plants(), k = size / 9;
  const lumps = [[0, 0, 5.6, 4.9, 4.2, 0.2], [4.3, 1.3, 3.5, 3.1, 3.1, 0.9], [-4.4, 0.9, 3.3, 2.7, 3.0, -0.5], [1.4, 4.4, 2.7, 1.7, 2.1, 0.3], [-2.2, -3.4, 3.4, 3.0, 2.6, 1.4], [6.4, 3.4, 1.3, 0.95, 1.1, 0.4], [-5.2, 4.4, 1.2, 0.9, 1.4, 2.2]];
  for (const [x, z, rx, ry, rz, turn] of lumps) {
    const g = new THREE.SphereGeometry(1, 34, 24), p = g.attributes.position, o = rng() * 60, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      // Joints: the rock parts along two sets of near-flat planes.
      const joint = Math.max(0, 1 - Math.abs(Math.sin(v.y * 5.2 + v.x * 0.8 + o)) * 7) * 0.05 + Math.max(0, 1 - Math.abs(Math.sin(v.x * 4.1 - v.z * 1.4 + o)) * 9) * 0.05;
      const q = 0.86 + 0.26 * smoothNoise3(v.x * 1.5 + o, v.y * 1.5, v.z * 1.5) + 0.05 * smoothNoise3(v.x * 5 + o, v.y * 5, v.z * 5) - joint;
      const flat = Math.min(1, 0.8 / Math.max(0.01, Math.abs(v.z * 0.94 + v.x * 0.3)));
      p.setXYZ(i, v.x * q * rx * k * Math.min(1, flat * 1.06), Math.sign(v.y) * Math.pow(Math.abs(v.y), 0.85) * q * ry * k, v.z * q * rz * k * flat);
    }
    g.computeVertexNormals();
    // Close the sphere's seam.
    const n = g.attributes.normal; for (let r = 0; r <= 24; r++) { const a = r * 35, c = a + 34; const m = new THREE.Vector3(n.getX(a) + n.getX(c), n.getY(a) + n.getY(c), n.getZ(a) + n.getZ(c)).normalize(); n.setXYZ(a, m.x, m.y, m.z); n.setXYZ(c, m.x, m.y, m.z); }
    let vi = 0;
    tintGeometry(g, (c) => { const up = n.getY(vi++), moss = Math.max(0, Math.min(1, (up - 0.55) * 2.4 + (smoothNoise3(c.x * 0.9 + o, c.y, c.z * 0.9) - 0.62) * 3)); const s = 0.72 + 0.32 * Math.min(1, Math.max(0, c.y / (3 * k))); return [s * (1 - moss * 0.55), s * (1 - moss * 0.22), s * (0.97 - moss * 0.72)]; });
    parts.push({ geometry: boxUV(g, 4.2), keepColor: true, position: [x * k, -0.6 * k, z * k], rotation: [0, turn, 0] });
  }
  for (let i = 0; i < 26; i++) { const a = rng() * TAU, r = randomIn(rng, 4.4, 8) * k; plants.tuft(i % 3 ? 4 : 5, Math.cos(a) * r, -0.15, Math.sin(a) * r * 0.8, 1.3, randomIn(rng, 0.8, 1.8), new THREE.Color(0x9cc355), rng, 2); }
  return group(mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.95, ...puddingMaps() })), plants.mesh());
}
