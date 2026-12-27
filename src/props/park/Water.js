// The pond and what lives on it: `park-pond`, `great-blue-heron`, `pond-dragonflies`.
import * as THREE from 'three';
import { mesh, standard, group, seededRandom, randomIn } from '../../PropKit.js';
import { tintGeometry, mergeParts, smoothNoise3 } from '../LoftKit.js';
import { tube } from '../../models/ModelKit.js';
import { reducedMotion } from '../../Settings.js';
import { Batch, stoneMaps, sharedTexture } from './ParkKit.js';
import { waterMaterial, waterDisc } from './Stonework.js';
import { Plants } from './Planting.js';

const TAU = Math.PI * 2;

/** Feet from a pond's origin to its surface. The geese float at the same height. */
export const POND_WATER_Y = 0.34;
// Never quite a circle, and never past `radius`.
const shore = (radius, seed) => (a) => radius * (0.9 + 0.055 * Math.sin(a * 2 + seed) + 0.035 * Math.sin(a * 3 + seed * 1.7) + 0.015 * Math.sin(a * 5 + seed));

// A lily pad: a disc with its notch, the rim turned up.
function lilyPad(r, turn) {
  const n = 16, p = [0, 0, 0], idx = [], notch = 0.32;
  for (let ring = 1; ring <= 2; ring++) for (let i = 0; i <= n; i++) { const a = notch / 2 + (i / n) * (TAU - notch) + turn, q = ring === 1 ? r * 0.8 : r; p.push(Math.cos(a) * q, ring === 1 ? 0.0 : r * 0.07, Math.sin(a) * q); }
  for (let i = 0; i < n; i++) { idx.push(0, 1 + i + 1, 1 + i); const a = 1 + i, b = 2 + i, c = n + 3 + i, d = n + 2 + i; idx.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** A naturalistic pond: a grassed bank with stones, reeds and flag iris round it, lilies on it. `open` is a bearing (atan2(z, x)) kept clear of reeds. */
export function parkPond({ radius = 22, seed = 23, geese = true, open = null } = {}, pair = null) {
  const rng = seededRandom(seed);
  const edge = shore(radius, seed), Y = POND_WATER_Y;
  // Bank: mud under the water, a lip above it, then grass falling away below the ground it meets.
  const rows = [[0.86, -0.5], [0.97, 0.12], [1.0, 0.44], [1.05, 0.52], [1.13, 0.4], [1.24, -0.2], [1.36, -2.4]], seg = 72;
  const p = [], idx = [], uv = [], c = [];
  const mud = new THREE.Color(0x8d7a55), grass = new THREE.Color(0x6f9c43), deep = new THREE.Color(0x5b8a38), q = new THREE.Color();
  rows.forEach(([k, y], i) => { for (let j = 0; j <= seg; j++) { const a = (j / seg) * TAU, r = edge(a) * k, bump = i > 1 && i < 5 ? (smoothNoise3(Math.cos(a) * 5 + 3, i, Math.sin(a) * 5) - 0.5) * 0.3 : 0; p.push(Math.cos(a) * r, y + bump, Math.sin(a) * r); uv.push((a * radius) / 3, i); q.copy(i < 2 ? mud : i === 2 ? mud.clone().lerp(grass, 0.6) : i > 4 ? deep : grass).multiplyScalar(0.92 + 0.16 * smoothNoise3(Math.cos(a) * 9, i * 2, Math.sin(a) * 9)); c.push(q.r, q.g, q.b); } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, e = a + seg + 2, d = a + seg + 1; idx.push(a, b, e, a, e, d); }
  const ring = new THREE.BufferGeometry();
  ring.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ring.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ring.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); ring.setIndex(idx); ring.computeVertexNormals();
  const bank = mesh(ring, standard({ vertexColors: true, roughness: 1 }));
  bank.castShadow = false;
  const g = group(bank);

  const disc = waterDisc(radius, 7, 64, (a) => edge(a) * 0.99);
  tintGeometry(disc, (v) => { const t = Math.min(1, Math.hypot(v.x, v.z) / (radius * 0.9)), k = 0.55 + 0.45 * t * t; return [k * (0.72 + 0.2 * t), k * 0.98, k]; });
  const water = mesh(disc, Object.assign(waterMaterial({ color: 0x8fc9d6 }), { vertexColors: true }), 0, Y, 0);
  water.castShadow = false;
  g.add(water);

  // Pads in rafts, not a scatter.
  const flat = [], plants = new Plants();
  for (let raft = 0; raft < 4; raft++) {
    const a = (raft / 4) * TAU + rng() * 0.9 + seed, far = edge(a) * randomIn(rng, 0.55, 0.72), cx = Math.cos(a) * far, cz = Math.sin(a) * far;
    for (let i = 0; i < 9; i++) {
      const s = Math.sqrt(i) * 1.02, t = i * 2.4 + rng() * 0.4, x = cx + Math.cos(t) * s, z = cz + Math.sin(t) * s, r = randomIn(rng, 0.5, 0.86);
      if (Math.hypot(x, z) > edge(Math.atan2(z, x)) * 0.9) continue;
      const pad = lilyPad(r, rng() * TAU), tone = randomIn(rng, 0.85, 1.2);
      flat.push({ geometry: pad, position: [x, Y + 0.035 + i * 0.004, z], tint: (v) => { const e = Math.hypot(v.x, v.z) / r, vein = Math.pow(Math.abs(Math.cos(Math.atan2(v.z, v.x) * 8)), 8) * 0.12; return [(0.13 + 0.12 * e * e) * tone, (0.34 + 0.05 * e + vein * 0.4) * tone, 0.09 * tone]; }, keepColor: true });
      if (i % 3 === 1) {
        const hue = new THREE.Color(rng() < 0.55 ? 0xf7a8c6 : 0xfffaf0);
        plants.head(1, x + r * 0.5, Y + 0.24, z, 0.5, hue, rng, { tilt: 0.05, cup: 0.34, sides: 8 });
        plants.head(1, x + r * 0.5, Y + 0.34, z, 0.36, hue, rng, { tilt: 0.05, cup: 0.6, sides: 8 });
      }
    }
  }
  const gap = (a) => open !== null && Math.cos(a - open) > 0.72;
  // Reeds and iris in stands, with open water between them to look across.
  const reed = [], stands = 7;
  for (let s = 0; s < stands; s++) {
    const mid = (s / stands) * TAU + randomIn(rng, -0.25, 0.25), wide = randomIn(rng, 0.13, 0.27);
    if (gap(mid)) continue;
    for (let i = 0; i < 16; i++) {
      const a = mid + randomIn(rng, -wide, wide), r = edge(a) * randomIn(rng, 0.93, 1.05), x = Math.cos(a) * r, z = Math.sin(a) * r;
      const tall = randomIn(rng, 2.6, 4.6), green = new THREE.Color(0x8fb553).offsetHSL(randomIn(rng, -0.03, 0.03), 0, randomIn(rng, -0.05, 0.06));
      plants.tuft(4, x, Y - 0.1, z, 1.15, tall, green, rng, 2);
      if (i % 3 === 0) {
        const lx = randomIn(rng, -0.25, 0.25), lz = randomIn(rng, -0.25, 0.25), h = tall + randomIn(rng, 0.2, 0.7);
        reed.push({ geometry: tube([[x, Y, z], [x + lx, Y + h, z + lz]], 0.035, { sides: 5, steps: 1, round: 0, straight: true }), color: 0x7c9446 });
        reed.push({ geometry: tube([[x + lx, Y + h - 0.95, z + lz], [x + lx, Y + h - 0.15, z + lz]], 0.13, { sides: 7, steps: 2, round: 2, straight: true }), color: 0x6b4022 });
      } else if (i % 4 === 1) plants.head(3, x, Y + tall * 0.72, z, 0.3, new THREE.Color(s % 2 ? 0x7a63d8 : 0xf2c838), rng, { stem: tall * 0.6, tilt: 0.7 });
    }
  }
  for (let i = 0; i < 46; i++) { const a = rng() * TAU, r = edge(a) * randomIn(rng, 1.06, 1.24); plants.tuft(i % 4 ? 4 : 5, Math.cos(a) * r, 0.1, Math.sin(a) * r, 1.3, randomIn(rng, 0.7, 1.4), new THREE.Color(0x9cc355), rng, 2); }
  g.add(plants.mesh());

  const b = new Batch();
  for (let i = 0; i < 30; i++) {
    const a = rng() * TAU, r = edge(a) * randomIn(rng, 0.98, 1.08), s = randomIn(rng, 0.35, gap(a) ? 0.6 : 1.15);
    b.add('stone', cobble(s, rng), new THREE.Color([0xb7ab99, 0x9f9384, 0xc7bba6][i % 3]).multiplyScalar(randomIn(rng, 0.85, 1.05)), [Math.cos(a) * r, Y + s * 0.12, Math.sin(a) * r]);
  }
  g.add(...b.meshes({ stone: { roughness: 0.95, ...stoneMaps() } }), mesh(mergeParts([...flat, ...reed]), standard({ vertexColors: true, roughness: 0.7 })));
  if (geese && pair) g.add(pair({ spread: radius * 0.3 }));
  const drift = [water.material.map, water.material.bumpMap];
  let time = 0;
  g.userData.tick = { update(dt, ...rest) {
    if (reducedMotion()) return;
    time += dt;
    for (const t of drift) { t.offset.x = (time * 0.012) % 1; t.offset.y = (time * 0.007) % 1; }
    if (g.userData.pair) g.userData.pair.userData.tick?.update?.(dt, ...rest);
  } };
  g.userData.pair = geese && pair ? g.children[g.children.length - 1] : null;
  return g;
}

/** A water-worn stone, sunk a little. */
export function cobble(size, rng) {
  const g = new THREE.SphereGeometry(size, 12, 8), p = g.attributes.position;
  const sx = randomIn(rng, 0.9, 1.35), sy = randomIn(rng, 0.5, 0.72), sz = randomIn(rng, 0.75, 1.1), o = rng() * 50, turn = rng() * TAU;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / size, y = p.getY(i) / size, z = p.getZ(i) / size, k = size * (0.88 + smoothNoise3(x * 1.3 + o, y * 1.3, z * 1.3) * 0.26);
    const X = x * k * sx, Z = z * k * sz;
    p.setXYZ(i, X * Math.cos(turn) - Z * Math.sin(turn), y * k * sy, X * Math.sin(turn) + Z * Math.cos(turn));
  }
  g.computeVertexNormals();
  return g;
}

/** A great blue heron, about four feet tall, fishing. It stands quite still, looks, and now and then strikes. */
export function greatBlueHeron({ legs = 2.0 } = {}) {
  const blue = [0.2, 0.27, 0.36], pale = [0.55, 0.57, 0.6], white = [0.8, 0.8, 0.77], black = [0.02, 0.022, 0.03], bill = [0.62, 0.38, 0.09], rust = [0.33, 0.16, 0.08];
  const g = new THREE.Group(), rig = new THREE.Group(), neck = new THREE.Group();
  const hip = legs, shoulder = [0, hip + 0.62, 0.42];
  const mat = () => standard({ vertexColors: true, roughness: 0.82 });
  const tint = (col) => ({ keepColor: true, tint: () => col });
  const parts = [];
  // Body: an egg on a slant, with the folded wing's long feathers over the back.
  const body = tube([[0, hip + 0.62, 0.5], [0, hip + 0.52, 0.2], [0, hip + 0.32, -0.3], [0, hip + 0.1, -0.78], [0, hip - 0.02, -1.02]], [0.2, 0.36, 0.38, 0.2, 0.06], { sides: 14, steps: 16, round: 3 });
  parts.push({ geometry: body, keepColor: true, tint: (v) => { const t = (v.y - (hip + 0.32 + (v.z + 0.3) * 0.42)) / 0.3; return t < -0.3 ? pale : blue.map((c) => c * (0.95 + 0.2 * Math.sin(v.z * 34))); } });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const t = i / 5, a = [s * (0.3 + 0.05 * Math.sin(t * 3)), hip + 0.66 - t * 0.36, 0.28 - t * 0.12], e = [s * (0.16 - t * 0.02), hip + 0.12 - t * 0.12, -0.95 + t * 0.12];
    parts.push({ geometry: tube([a, [(a[0] + e[0]) / 2 + s * 0.1, (a[1] + e[1]) / 2 + 0.05, (a[2] + e[2]) / 2], e], [0.06, 0.1, 0.02], { sides: 6, steps: 7, section: () => [0.45, 1] }), ...tint(i > 3 ? black.map((c) => c + 0.05) : blue.map((c) => c * (0.8 + i * 0.14))) });
  }
  for (const s of [-1, 1]) {
    const x = s * 0.17, bend = s > 0 ? 0.02 : 0.1;
    parts.push({ geometry: tube([[x * 0.9, hip + 0.2, -0.12], [x, hip - 0.25, -0.02], [x, hip * 0.52, bend - 0.14], [x, 0.04, bend]], [0.14, 0.075, 0.05, 0.036], { sides: 7, steps: 14 }), ...tint([0.2, 0.19, 0.13]) });
    for (const [tx, tz] of [[0, 0.42], [0.2, 0.3], [-0.2, 0.3], [0, -0.24]]) parts.push({ geometry: tube([[x, 0.05, bend], [x + tx, 0.02, bend + tz]], [0.035, 0.014], { sides: 5, steps: 2, straight: true }), ...tint([0.2, 0.19, 0.13]) });
  }
  rig.add(mesh(mergeParts(parts), mat()));
  // Neck and head turn as one, about the shoulder.
  const N = [];
  const S = [[0, -0.12, -0.12], [0, 0.18, 0.12], [0, 0.5, 0.0], [0, 0.86, -0.08], [0, 1.2, 0.06], [0, 1.36, 0.24]];
  N.push({ geometry: tube(S, [0.17, 0.12, 0.085, 0.075, 0.08, 0.085], { sides: 10, steps: 26 }), keepColor: true, tint: (v) => { const front = v.z > 0.06 - 0.1 * v.y + 0.05; return front && v.y > 0.1 && v.y < 1.15 ? (Math.sin(v.y * 40 + v.x * 30) > 0.35 ? black : white) : pale.map((c, i) => c * 0.8 + rust[i] * 0.12); } });
  N.push({ geometry: tube([[0, 1.36, 0.1], [0, 1.42, 0.28], [0, 1.4, 0.5], [0, 1.37, 0.62]], [0.09, 0.12, 0.08, 0.05], { sides: 10, steps: 12 }), keepColor: true, tint: (v) => (v.y > 1.47 ? white : Math.abs(v.x) > 0.055 && v.y > 1.42 ? black : white) });
  N.push({ geometry: tube([[0, 1.385, 0.56], [0, 1.35, 1.22]], [0.055, 0.008], { sides: 7, steps: 3, straight: true, section: () => [1.1, 0.7] }), ...tint(bill) });
  for (const s of [-1, 1]) { N.push({ geometry: new THREE.SphereGeometry(0.034, 9, 7), position: [s * 0.088, 1.43, 0.4], ...tint([0.85, 0.62, 0.05]) }); N.push({ geometry: new THREE.SphereGeometry(0.02, 7, 5), position: [s * 0.108, 1.43, 0.408], ...tint([0, 0, 0]) }); N.push({ geometry: tube([[s * 0.05, 1.47, 0.24], [s * 0.07, 1.42, -0.1], [s * 0.06, 1.28, -0.44]], [0.03, 0.022, 0.006], { sides: 5, steps: 8 }), ...tint(black) }); }
  for (let i = 0; i < 5; i++) N.push({ geometry: tube([[(i - 2) * 0.05, 0.1, 0.1], [(i - 2) * 0.06, -0.15, 0.24], [(i - 2) * 0.05, -0.42, 0.2 + (i % 2) * 0.05]], [0.035, 0.025, 0.004], { sides: 5, steps: 6 }), ...tint(pale) });
  neck.position.set(...shoulder);
  neck.add(mesh(mergeParts(N), mat()));
  rig.add(neck);
  g.add(rig);
  let time = 0;
  g.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    time += dt;
    const cycle = time % 14;
    neck.rotation.y = Math.sin(time * 0.35) * 0.5 * (cycle < 9 ? 1 : Math.max(0, 1 - (cycle - 9)));
    // Lean, wait, strike, swallow.
    const lean = cycle < 9.5 ? 0 : cycle < 11.5 ? ((cycle - 9.5) / 2) * 0.5 : cycle < 11.7 ? 0.5 + ((cycle - 11.5) / 0.2) * 0.75 : cycle < 12.2 ? 1.25 : 1.25 * Math.max(0, 1 - (cycle - 12.2) / 1.5);
    neck.rotation.x = lean + Math.sin(time * 0.9) * 0.02;
    rig.rotation.z = Math.sin(time * 0.5) * 0.012;
  } };
  return g;
}

/** Dragonflies, drawn about four times life so a child can see them hover, dart and stop. */
export function dragonflies({ count = 3, radius = 6, seed = 5, colors = [0x2f9ad6, 0x35b07a, 0xd8563a] } = {}) {
  const rng = seededRandom(seed), g = new THREE.Group(), flies = [];
  const veins = (alpha) => sharedTexture(`park-dragonwing${alpha ? '-a' : ''}`, 256, 64, (ctx, w, h) => {
    ctx.fillStyle = alpha ? '#000' : '#dff3f7'; ctx.fillRect(0, 0, w, h);
    ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.bezierCurveTo(w * 0.2, h * 0.05, w * 0.8, -2, w * 0.98, h * 0.35); ctx.bezierCurveTo(w, h * 0.8, w * 0.7, h, w * 0.4, h * 0.95); ctx.bezierCurveTo(w * 0.2, h * 0.9, w * 0.05, h * 0.65, 0, h * 0.5);
    if (alpha) { ctx.fillStyle = '#fff'; ctx.fill(); return; }
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(40,60,70,.8)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.quadraticCurveTo(w * 0.4, h * (0.05 + i * 0.18), w, h * (0.1 + i * 0.16)); ctx.stroke(); }
    ctx.lineWidth = 1; for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.moveTo((i / 26) * w, 0); ctx.lineTo((i / 26) * w + 6, h); ctx.stroke(); }
    ctx.fillStyle = '#3a2c20'; ctx.fillRect(w * 0.84, h * 0.02, 20, 9); ctx.restore();
  }, { wrap: false, data: alpha });
  for (let i = 0; i < count; i++) {
    const color = new THREE.Color(colors[i % colors.length]), dark = color.clone().multiplyScalar(0.35);
    const fly = new THREE.Group(), body = [];
    body.push({ geometry: new THREE.SphereGeometry(0.075, 10, 8), color: dark, position: [0, 0, 0.2] });
    for (const s of [-1, 1]) body.push({ geometry: new THREE.SphereGeometry(0.06, 10, 8), color: 0x7a2f22, position: [s * 0.05, 0.03, 0.235] });
    body.push({ geometry: tube([[0, 0, 0.17], [0, 0.03, 0.05], [0, 0, -0.1]], [0.05, 0.09, 0.05], { sides: 8, steps: 6 }), color });
    for (let k = 0; k < 7; k++) body.push({ geometry: tube([[0, -0.004 * k, -0.1 - k * 0.1], [0, -0.004 * (k + 1), -0.2 - k * 0.1]], k === 6 ? 0.042 : 0.032, { sides: 6, steps: 1, round: 1, straight: true }), color: k % 2 ? dark : color });
    fly.add(mesh(mergeParts(body), standard({ vertexColors: true, roughness: 0.35, metalness: 0.2 })));
    const wings = [];
    for (const front of [true, false]) {
      const parts = [];
      for (const s of [-1, 1]) { const w = new THREE.PlaneGeometry(0.62, front ? 0.15 : 0.19); w.translate(0.33, 0, 0); w.rotateX(-Math.PI / 2); if (s < 0) w.rotateZ(0).scale(-1, 1, 1); w.rotateY(s * (front ? 0.16 : -0.14)); parts.push({ geometry: w }); }
      const m = mesh(mergeParts(parts), standard({ map: veins(false), alphaMap: veins(true), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.3, emissive: 0x88b6c4, emissiveIntensity: 0.2 }));
      m.position.set(0, 0.075, front ? 0.07 : -0.03);
      fly.add(m); wings.push(m);
    }
    fly.scale.setScalar(1.15);
    const at = () => new THREE.Vector3(randomIn(rng, -1, 1) * radius, randomIn(rng, 1.6, 4.6), randomIn(rng, -1, 1) * radius);
    const f = { fly, wings, from: at(), to: at(), t: 0, hold: rng() * 2, go: 0.6, phase: rng() * 9 };
    fly.position.copy(f.from); fly.rotation.y = rng() * TAU;
    g.add(fly); flies.push(f);
  }
  let time = 0;
  g.userData.tick = { update(dt) {
    if (reducedMotion()) return;
    time += dt;
    for (const f of flies) {
      const beat = Math.sin(time * 74 + f.phase) * 0.42;
      f.wings[0].rotation.x = beat * 0.12; f.wings[1].rotation.x = -beat * 0.12;
      f.wings[0].scale.y = 1; f.wings[0].position.y = 0.075 + beat * 0.03; f.wings[1].position.y = 0.075 - beat * 0.03;
      f.t += dt;
      if (f.t > f.hold + f.go) { f.from.copy(f.to); f.to.set(randomIn(rng, -1, 1) * radius, randomIn(rng, 1.6, 4.6), randomIn(rng, -1, 1) * radius); f.t = 0; f.hold = randomIn(rng, 0.8, 2.8); f.go = 0.25 + f.from.distanceTo(f.to) * 0.06; }
      const k = Math.min(1, Math.max(0, (f.t - f.hold) / f.go)), e = k * k * (3 - 2 * k);
      f.fly.position.lerpVectors(f.from, f.to, e);
      f.fly.position.y += Math.sin(time * 3 + f.phase) * 0.07;
      const want = Math.atan2(f.to.x - f.from.x, f.to.z - f.from.z), d = Math.atan2(Math.sin(want - f.fly.rotation.y), Math.cos(want - f.fly.rotation.y));
      f.fly.rotation.y += d * Math.min(1, dt * 7);
      f.fly.rotation.x = Math.sin(Math.PI * k) * 0.25;
    }
  } };
  return g;
}
