import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom, relief } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { Sculpt, polygonize, ellipsoidP, sphereP, segsP, lathe, boxP } from '../../models/ModelKit.js';
import { Soup, TAU, at, clamp, lerp, smooth, rgb, blend, scaled, bladeTile, fbm } from './kit.js';
import { crumbShapes } from './ground.js';
import { leafTile } from './plants.js';

// What people leave behind, and what stands round the edge of a garden. To an ant, a feast and a horizon.

// ---------------------------------------------------------------------------
// Food
// ---------------------------------------------------------------------------

function bread(S, rng, seed) {
  // Torn from a loaf: lumpy, full of holes of every size, with crust left on one side.
  const s = new Sculpt(S * 0.04), white = rgb(0xf2dcaa), crust = rgb(0x9c5d26), hollow = rgb(0xd9b878);
  for (let i = 0; i < 11; i++) { const a = i * 2.39996 + rng() * 0.4, q = i ? 0.17 + rng() * 0.16 : 0; s.add(ellipsoidP([Math.cos(a) * S * q * 1.1, S * (0.24 + rng() * 0.24), Math.sin(a) * S * q], [S * (0.15 + rng() * 0.13), S * (0.13 + rng() * 0.11), S * (0.15 + rng() * 0.1)], [rng(), rng() * 3, rng()]), white, { k: S * 0.03 }); }
  for (let i = 0; i < 96; i++) { const y = 1 - 1.5 * ((i + 0.5) / 96), a = i * 2.39996 + rng() * 0.4, r = Math.sqrt(Math.max(0, 1 - y * y)), q = 0.33 + rng() * 0.13, k = S * (0.018 + rng() ** 2.2 * 0.075); s.sub(ellipsoidP([Math.cos(a) * r * S * q, S * 0.36 + y * S * 0.3, Math.sin(a) * r * S * q], [k * (1 + rng() * 0.7), k, k * (1 + rng() * 0.5)], [rng() * 3, rng() * 3, 0]), hollow, { k: S * 0.008, ck: S * 0.012 }); }
  s.map((d, x, y, z) => Math.max(d + S * 0.016 * (fbm((x / S) * 17, (y / S) * 17, (z / S) * 17) - 0.5) * 2, -y), [-S, -S * 0.2, -S, S, 1.2 * S, S]);
  return polygonize(s, { uvScale: 3 / S, normalH: 0.45, tint: (x, y, z, nx, ny, nz, c) => { const top = smooth(y / S * 0.6 - (z / S) * 1.1 + 0.05 * Math.sin((x / S) * 11 + seed), 0.5, 0.56); const k = blend([c[0], c[1], c[2]], crust, top); for (let i = 0; i < 3; i++) c[i] = k[i] * (0.86 + 0.26 * fbm((x / S) * 14, (y / S) * 14, (z / S) * 14)); } });
}

function strawberry(s, S, rng) {
  // A turned heart with a dimple round every seed. It lies on its side, point toward +Z.
  const red = rgb(0xd21a26), deep = rgb(0x8f0a1a), pale = rgb(0xf3b8a0), nu = 52, nv = 44, R = S * 0.36, L = S * 0.98;
  const prof = (t) => R * Math.sin(Math.PI * clamp(t, 0, 1) ** 0.72) ** 0.62 * (1.05 - 0.28 * t);
  const seeds = []; const n = 118; for (let i = 0; i < n; i++) { const t = 0.1 + 0.84 * ((i + 0.5) / n) ** 0.86; seeds.push([i * 2.39996, t]); }
  const tilt = at(0, R * 0.98, -L * 0.46, 0.05, 0, 0.4);
  const point = (a, t, lift = 0) => { const r = prof(t) * (1 + 0.03 * Math.sin(a * 3 + 1)) + lift; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, t * L); };
  s.sheet({ nu, nv, thick: 0, outer: [0, R * 0.98, 0], at: (u, v, out) => {
    const a = u * TAU, t = v; let dip = 0; for (const [b, q] of seeds) { let d = Math.abs(((a - b) % TAU + TAU * 1.5) % TAU - Math.PI); const dx = d * prof(t), dz = (t - q) * L, e = Math.hypot(dx, dz) / (S * 0.052); if (e < 1) dip = Math.max(dip, (1 - e * e) ** 2); }
    out.copy(point(a, t, -dip * S * 0.017)).applyMatrix4(tilt);
  }, color: (u, v) => blend(blend(red, pale, smooth(v, 0.1, 0.0) * 0.8), deep, 0.25 + 0.4 * fbm(u * 6, v * 6, 3) * (v > 0.1 ? 1 : 0)) });
  const pip = new THREE.SphereGeometry(1, 6, 4), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  for (const [a, t] of seeds) { const p = point(a, t, -S * 0.012); q.setFromEuler(new THREE.Euler(0, 0, a)); m.compose(p, q, new THREE.Vector3(S * 0.009, S * 0.011, S * 0.019)).premultiply(tilt); s.add(pip, rng() < 0.5 ? rgb(0xf0cc62) : rgb(0xd6a83c), m); }
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU + rng() * 0.2, l = S * (0.3 + rng() * 0.1), cs = Math.cos(a), sn = Math.sin(a), up = 0.2 + rng() * 0.5, v3 = new THREE.Vector3();
    s.sheet({ nu: 4, nv: 8, thick: S * 0.006, at: (u, v, out) => { const e = (u - 0.5) * 2, w = l * 0.19 * Math.sin(Math.PI * clamp(0.16 + v * 0.84, 0, 1)) ** 0.8, r = S * 0.03 + v * l; v3.set(r * cs - e * w * sn, r * sn + e * w * cs, L * 0.02 + v * v * l * (0.35 - up) - Math.abs(e) * w * 0.3); out.copy(v3.applyMatrix4(tilt)); }, color: (u, v) => blend(rgb(0x3d7a22), rgb(0x8fbf45), v * 0.6) });
  }
  const a0 = new THREE.Vector3(0, 0, 0.02 * L).applyMatrix4(tilt), a1 = new THREE.Vector3(S * 0.05, S * 0.03, -S * 0.2).applyMatrix4(tilt), a2 = new THREE.Vector3(S * 0.16, S * 0.04, -S * 0.36).applyMatrix4(tilt);
  s.stalk([a0.toArray(), a1.toArray(), a2.toArray()], [S * 0.03, S * 0.024, S * 0.03], { sides: 8, steps: 8, color: rgb(0x86a83e) });
}

export function foodItem({ kind = 'crumb', size = 4, seed = 19 } = {}) {
  const rng = seededRandom(seed), S = size;
  if (kind === 'crumb') return group(mesh(bread(S, rng, seed), standard({ vertexColors: true, roughness: 0.92, ...relief('stone', { seed, repeat: 1, strength: 0.5 }) })));
  const s = new Soup();
  let params = { roughness: 0.6 };
  if (kind === 'seed') {
    // A sunflower seed: a flattened tear, striped along its length.
    const cream = rgb(0xe9ddc0), black = rgb(0x2a231f);
    for (const side of [1, -1]) s.sheet({ nu: 18, nv: 16, thick: 0, outer: [0, S * 0.2, 0], at: (u, v, out) => { const e = (u - 0.5) * 2, w = S * 0.33 * Math.sin(Math.PI * clamp(0.02 + v * 0.98, 0, 1) ** 0.78) ** 0.72; out.set(e * w * side, S * 0.2 + side * Math.sqrt(Math.max(0, 1 - e * e)) * w * 0.55, (v - 0.5) * S * 1.12); }, color: (u, v) => { const e = Math.abs(((u * 5.2 + 0.1 * Math.sin(v * 9)) % 1) - 0.5) * 2; return blend(black, cream, smooth(e, 0.42, 0.6)); } });
    params = { roughness: 0.5, map: bladeTile(seed) };
  } else if (kind === 'berry') {
    // A raspberry, sat on its shoulders with its star of sepals up.
    const red = rgb(0xc21f45), pink = rgb(0xf0607c), bead = new THREE.SphereGeometry(1, 9, 6);
    s.add(new THREE.SphereGeometry(1, 16, 12), scaled(red, 0.35), at(0, S * 0.44, 0, 0, 0, 0, [S * 0.4, S * 0.41, S * 0.4]));
    const n = 74; for (let i = 0; i < n; i++) { const y = 0.9 - 1.8 * ((i + 0.5) / n), r = Math.sqrt(1 - y * y), a = i * 2.39996, k = 0.4 * (1 + 0.05 * Math.sin(i * 7)), wide = 1 + 0.14 * y; s.add(bead, blend(red, pink, rng() * 0.45), at(Math.cos(a) * r * S * k * wide, S * 0.46 + y * S * 0.4, Math.sin(a) * r * S * k * wide, 0, 0, 0, S * (0.088 + rng() * 0.014))); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, cs = Math.cos(a), sn = Math.sin(a), l = S * 0.4; s.sheet({ nu: 2, nv: 7, thick: S * 0.01, at: (u, v, out) => { const e = (u - 0.5) * 2, w = l * 0.24 * (1 - v ** 2), r = v * l; out.set(r * cs - e * w * sn, S * 0.9 + Math.sin(v * 2.6) * S * 0.09 - Math.abs(e) * w * 0.3, r * sn + e * w * cs); }, color: () => rgb(0x5f9a34) }); }
    params = { roughness: 0.24, emissive: 0x3a0410, emissiveIntensity: 0.6 };
  } else if (kind === 'sugar') {
    // Grains pressed into a lump: each one a little crystal with flat faces.
    const grain = new THREE.BoxGeometry(1, 1, 1);
    s.add(grain, [0.8, 0.82, 0.84], at(0, S * 0.36, 0, 0, 0, 0, [S * 0.72, S * 0.62, S * 0.72]));
    for (let i = 0; i < 420; i++) { const f = Math.floor(rng() * 5), a = (rng() - 0.5) * 0.76, b = (rng() - 0.5) * 0.66, h = 0.37, p = f === 0 ? [a, 0.32, b * 1.1] : f === 1 ? [h, b, a] : f === 2 ? [-h, b, a] : f === 3 ? [a, b, h] : [a, b, -h], g = S * (0.045 + rng() * 0.035); const k = 0.86 + rng() * 0.14; s.add(grain, [k, k, k * 1.02], at(p[0] * S, S * 0.36 + p[1] * S, p[2] * S, rng() * 3, rng() * 3, rng() * 3, [g, g, g * (1 + rng() * 0.5)])); }
    params = { roughness: 0.16, metalness: 0.05, emissive: 0x8fa0b0, emissiveIntensity: 0.2 };
  } else if (kind === 'leaf-piece') {
    const green = rgb(0x5c9a34), light = rgb(0x9cc856);
    s.sheet({ nu: 14, nv: 14, thick: S * 0.05, at: (u, v, out) => { const x = (u - 0.5) * 2, y = (v - 0.5) * 2, r = Math.max(Math.abs(x), Math.abs(y)) || 1, q = r / (Math.hypot(x, y) || 1), k = S * 0.58 * (1 + 0.05 * Math.sin(Math.atan2(y, x) * 7 + seed)); out.set(x * q * k, S * 0.6 + y * q * k * 1.02, Math.sin(x * 1.8) * S * 0.09 + y * S * 0.06); }, color: (u, v) => blend(green, light, 0.15 + 0.3 * fbm(u * 5, v * 5, seed)) });
    params = { roughness: 0.5, map: leafTile(seed), emissive: 0x20380a, emissiveIntensity: 0.6 };
  } else if (kind === 'strawberry') {
    strawberry(s, S, rng);
    params = { roughness: 0.22, emissive: 0x2e0206, emissiveIntensity: 0.5 };
  }
  return group(mesh(s.geometry(), standard({ vertexColors: true, ...params })));
}

/** A chocolate-chip cookie with a bite out of it, propped on its own crumbs. */
export function giantCookie({ radius = 14, seed = 31, tilt = 0.24 } = {}) {
  const rng = seededRandom(seed), R = radius, H = R * 0.24, s = new Sculpt(R * 0.05), dough = rgb(0xcf9550), gold = rgb(0xe8bd7c), burnt = rgb(0x8f5524), choc = rgb(0x3b2013);
  const top = (x, z) => { const r = Math.hypot(x, z) / R; return H * (0.62 + 0.38 * Math.sqrt(Math.max(0, 1 - r ** 3))) + (fbm(x / R * 4 + seed, 0, z / R * 4) - 0.5) * H * 0.55; };
  s.add({ f: (x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z), e = R * (1 + 0.025 * Math.sin(a * 5 + seed) + 0.015 * Math.sin(a * 11)); const dy = Math.max(y - top(x, z), -y), dr = r - e; return dy > -H * 0.3 && dr > -H * 0.3 ? Math.hypot(Math.max(0, dy + H * 0.3), Math.max(0, dr + H * 0.3)) - H * 0.3 : Math.max(dy, dr); }, box: [-R * 1.1, -0.1, -R * 1.1, R * 1.1, H * 1.6, R * 1.1] }, dough);
  for (let i = 0; i < 19; i++) { const a = i * 2.39996 + rng(), q = R * 0.9 * Math.sqrt((i + 0.5) / 19), x = Math.cos(a) * q, z = Math.sin(a) * q, r = R * (0.062 + rng() * 0.05); s.add(ellipsoidP([x, top(x, z) + r * 0.12, z], [r * (1 + rng() * 0.4), r * 0.75, r], [0, rng() * 3, 0]), choc, { k: R * 0.012, ck: R * 0.01 }); }
  for (const [a, q, r] of [[0.62, 1.02, 0.27], [0.95, 1.0, 0.25], [0.32, 1.04, 0.22], [0.66, 0.78, 0.2]]) s.sub(segsP([[Math.cos(a) * R * q, -R, Math.sin(a) * R * q], [Math.cos(a) * R * q, R, Math.sin(a) * R * q]], [R * r, R * r]), gold, { k: R * 0.02, ck: R * 0.03 });
  const g = polygonize(s, { uvScale: 3 / R, tint: (x, y, z, nx, ny, nz, c) => {
    const n = fbm((x / R) * 7, (y / R) * 7, (z / R) * 7), r = Math.hypot(x, z) / R, dark = c[0] < 0.1; if (dark) { for (let i = 0; i < 3; i++) c[i] *= 0.9 + n * 0.5; return; }
    const k = blend(blend([c[0], c[1], c[2]], gold, smooth(n, 0.45, 0.7) * 0.6), burnt, smooth(r, 0.86, 1.02) * 0.55 * smooth(ny, -0.2, 0.6) + smooth(ny, -0.4, -0.9) * 0.6); for (let i = 0; i < 3; i++) c[i] = k[i];
  } });
  g.rotateX(tilt); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y - 0.15, 0);
  const parts = [{ geometry: g, keepColor: true }], bits = crumbShapes(1, 4, 0.26);
  for (let i = 0; i < 46; i++) { const a = 0.62 + (rng() - 0.5) * 2.2, q = R * (0.8 + rng() ** 1.6 * 0.75), k = R * (0.012 + rng() ** 3 * 0.06); parts.push({ geometry: bits[i % 4], color: [0xd8a058, 0xe8bd7c, 0x9a5f2a, 0x3b2013][i % 4], position: [Math.cos(a) * q, k * 0.5, Math.sin(a) * q], rotation: [rng() * 3, rng() * 3, 0], scale: [k, k, k] }); }
  return group(mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.82, ...relief('stone', { seed, repeat: 1, strength: 0.6 }) })));
}

/** A flat wooden lolly stick, pink at the end that held the ice. */
export function lollyStick({ length = 70, width = 7.6, thick = 1.5, seed = 33 } = {}) {
  const map = canvasTexture(1024, 128, (ctx, W, H) => {
    const rng = seededRandom(seed); ctx.fillStyle = '#e8cfa0'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { ctx.strokeStyle = `rgba(150,104,52,${0.08 + rng() * 0.25})`; ctx.lineWidth = 0.6 + rng() * 2; const y = rng() * H; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W * 0.3, y + (rng() - 0.5) * 16, W * 0.7, y + (rng() - 0.5) * 16, W, y + (rng() - 0.5) * 10); ctx.stroke(); }
    const g = ctx.createLinearGradient(W * 0.5, 0, W, 0); g.addColorStop(0, 'rgba(232,40,90,0)'); g.addColorStop(0.35, 'rgba(232,40,90,0.5)'); g.addColorStop(1, 'rgba(214,22,74,0.78)'); ctx.fillStyle = g; ctx.fillRect(W * 0.5, 0, W * 0.5, H);
  });
  const s = new Soup(), n = 60, half = length / 2, w = width / 2, wood = [1, 1, 1];
  const edge = (t) => { const x = lerp(-half, half, t), e = Math.min(1, (half - Math.abs(x)) / w); return [x, w * Math.sqrt(Math.max(0, 1 - (1 - e) ** 2))]; };
  for (const top of [1, 0]) s.sheet({ nu: 4, nv: n, thick: 0, outer: [0, thick / 2, 0], at: (u, v, out) => { const [x, e] = edge(v), q = (u - 0.5) * 2; out.set(x, top ? thick - 0.18 * q ** 4 : 0.02, q * e * (top ? 0.98 : 1)); }, uv: (u, v) => [v, u], color: () => wood });
  for (const sd of [1, -1]) s.sheet({ nu: 2, nv: n, thick: 0, outer: [0, thick / 2, 0], at: (u, v, out) => { const [x, e] = edge(v); out.set(x, lerp(0.02, thick - 0.18, u), sd * e * (1 + Math.sin(u * Math.PI) * 0.03)); }, uv: (u, v) => [v, 0.2 + u * 0.1], color: () => scaled(wood, 0.86) });
  return group(mesh(s.geometry(), standard({ map, vertexColors: true, bumpMap: map, bumpScale: 0.4, roughness: 0.75 })));
}

/** An invented copper coin, leaning on a pebble so an ant can read it. No real money, and no portrait. */
export function giantCoin({ radius = 11, seed = 35, lean = 1.05 } = {}) {
  const R = radius, T = R * 0.13, face = canvasTexture(1024, 1024, (ctx, W) => {
    const c = W / 2; ctx.fillStyle = '#d99a68'; ctx.fillRect(0, 0, W, W); const rng = seededRandom(seed);
    for (let i = 0; i < 700; i++) { ctx.fillStyle = rng() < 0.5 ? 'rgba(88,40,16,0.1)' : 'rgba(255,214,170,0.1)'; ctx.beginPath(); ctx.ellipse(rng() * W, rng() * W, 4 + rng() * 40, 3 + rng() * 20, rng() * 3, 0, TAU); ctx.fill(); }
    const emboss = (draw) => { ctx.save(); ctx.translate(5, 6); ctx.fillStyle = ctx.strokeStyle = 'rgba(78,34,14,0.9)'; draw(); ctx.restore(); ctx.fillStyle = ctx.strokeStyle = '#f4c497'; draw(); };
    emboss(() => { ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(c, c, W * 0.462, 0, TAU); ctx.stroke(); });
    emboss(() => { for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; ctx.beginPath(); ctx.arc(c + Math.cos(a) * W * 0.43, c + Math.sin(a) * W * 0.43, 6, 0, TAU); ctx.fill(); } });
    emboss(() => { for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + sd * (0.24 + i * 0.27), r = W * 0.335; ctx.save(); ctx.translate(c + Math.cos(a) * r, c + Math.sin(a) * r); ctx.rotate(a + sd * 1.9); ctx.beginPath(); ctx.ellipse(0, 0, 46, 17, 0, 0, TAU); ctx.fill(); ctx.restore(); } });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    emboss(() => { ctx.font = '900 400px Georgia, serif'; ctx.fillText('1', c, c + 6); });
    emboss(() => { ctx.font = '700 62px Georgia, serif'; ctx.fillText('PICNIC PENNY', c, W * 0.17); });
  });
  const g = group(), coin = new THREE.Group(), metal = standard({ map: face, bumpMap: face, bumpScale: 1.6, roughness: 0.36, metalness: 0.42, emissive: 0x2a1206, emissiveIntensity: 0.6 });
  const f = new THREE.CircleGeometry(R * 0.985, 72); const back = f.clone(); back.rotateY(Math.PI); back.translate(0, 0, -T / 2); f.translate(0, 0, T / 2);
  const rim = lathe([[R * 0.9, -T * 0.5], [R * 0.97, -T * 0.56], [R, -T * 0.42], [R, T * 0.42], [R * 0.97, T * 0.56], [R * 0.9, T * 0.5]], 90); rim.rotateX(Math.PI / 2);
  const uv = rim.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.02 + 0.01 * (i % 2), 0.02);
  coin.add(mesh(mergeParts([{ geometry: f, color: 0xffffff }, { geometry: back, color: 0xffffff }]), metal), mesh(rim, standard({ color: 0xc07a48, roughness: 0.34, metalness: 0.42, emissive: 0x2a1206, emissiveIntensity: 0.6 })));
  coin.rotation.x = -(Math.PI / 2 - lean); coin.position.y = Math.sin(lean) * R + T * 0.25;
  const rock = crumbShapes(3, 1, 0.14)[0]; const prop = mesh(rock, standard({ color: 0x9d9488, roughness: 0.9 })); const rs = R * 0.44; prop.scale.set(rs * 1.3, rs, rs); prop.position.set(R * 0.08, rs * 0.72, -Math.cos(lean) * R - rs * 0.62);
  g.add(coin, prop);
  return g;
}

/** One corner of a picnic cloth, rumpled where somebody got up. The pattern is a woven check. */
export function picnicCloth({ width = 74, depth = 56, seed = 37, color = '#d4232f' } = {}) {
  const map = canvasTexture(512, 512, (ctx, W, H) => {
    ctx.fillStyle = '#fbf6ec'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 0.76; ctx.fillStyle = color; ctx.fillRect(0, 0, W / 2, H); ctx.fillRect(0, 0, W, H / 2); ctx.globalAlpha = 1;
    for (let i = 0; i < W; i += 8) { ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(i, 0, 3, H); ctx.fillStyle = 'rgba(70,0,10,0.12)'; ctx.fillRect(i + 4, 0, 2, H); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, i, W, 3); ctx.fillStyle = 'rgba(70,0,10,0.12)'; ctx.fillRect(0, i + 4, W, 2); }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const s = new Soup(), tile = 11;
  const lift = (x, z) => { const fold = (fx, fz, a, w, h, l) => { const c = Math.cos(a), n = Math.sin(a), u = (x - fx) * c + (z - fz) * n, v = -(x - fx) * n + (z - fz) * c; return h * Math.exp(-(u * u) / (w * w)) * Math.exp(-(v * v) / (l * l)); }; return 0.22 + 0.16 * fbm(x * 0.09, 1, z * 0.09) + fold(-width * 0.2, -depth * 0.3, 0.7, 2.6, 4.4, 16) + fold(width * 0.24, -depth * 0.36, -0.5, 3.0, 5.2, 17) + fold(-width * 0.43, depth * 0.1, 0.1, 2.0, 2.4, 13) + fold(width * 0.02, -depth * 0.46, 1.4, 2.4, 3.2, 20); };
  s.sheet({
    nu: 58, nv: 44, thick: 0.16,
    at: (u, v, out) => { let x = (u - 0.5) * width, z = (v - 0.5) * depth; x += Math.sin(v * 9 + seed) * 0.7 * Math.abs(u - 0.5) * 2; z += Math.sin(u * 11) * 0.6 * Math.abs(v - 0.5) * 2; out.set(x, lift(x, z), z); },
    uv: (u, v) => [(u * width) / tile, (v * depth) / tile], color: () => [1, 1, 1],
  });
  const m = mesh(s.geometry(), standard({ map, vertexColors: true, roughness: 0.95, ...relief('weave', { seed, repeat: 1 }) }));
  return group(m);
}

// ---------------------------------------------------------------------------
// The horizon
// ---------------------------------------------------------------------------

export function giantFlowerpot({ height = 78, seed = 39 } = {}) {
  const H = height, R = H * 0.5, rng = seededRandom(seed);
  const pot = lathe([[0.001, 0], [R * 0.62, 0], [R * 0.66, H * 0.02], [R * 0.9, H * 0.76], [R * 1.02, H * 0.77], [R * 1.05, H * 0.79], [R * 1.08, H * 0.985], [R * 1.05, H], [R * 0.95, H * 0.995], [R * 0.93, H * 0.9], [0.001, H * 0.89]], 56);
  const map = canvasTexture(1024, 512, (ctx, W, Hh) => {
    ctx.fillStyle = '#d98a5c'; ctx.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 1500; i++) { const x = rng() * W, y = rng() * Hh, r = 4 + rng() * 40; ctx.fillStyle = [`rgba(255,226,196,${0.04 + rng() * 0.07})`, `rgba(120,54,26,${0.04 + rng() * 0.08})`][i % 2]; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 260; i++) { const x = rng() * W, y = Hh - rng() ** 2 * Hh * 0.4, r = 3 + rng() * 22; ctx.fillStyle = `rgba(${92 + rng() * 40},${122 + rng() * 40},52,${0.12 + rng() * 0.3})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, 0, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 46; i++) { const x = rng() * W, y = Hh * 0.25, g = ctx.createLinearGradient(0, y, 0, y + Hh * 0.6); g.addColorStop(0, 'rgba(250,240,225,0.35)'); g.addColorStop(1, 'rgba(250,240,225,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, 3 + rng() * 14, Hh * 0.6); }
  });
  const uv = pot.attributes.uv, q = pot.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, clamp(q.getY(i) / H, 0, 1));
  const g = group(mesh(pot, standard({ map, bumpMap: map, bumpScale: 1.2, roughness: 0.92 })));
  // A geranium's worth of leaves and flowers over the top.
  const s = new Soup(), f = new Soup();
  s.add(new THREE.SphereGeometry(1, 18, 8), rgb(0x4a3420), at(0, H * 0.89, 0, 0, 0, 0, [R * 0.92, H * 0.05, R * 0.92]));
  for (let i = 0; i < 34; i++) { const a = i * 2.39996, r = R * (0.25 + 0.95 * Math.sqrt(i / 34)), h = H * (1.42 - 0.34 * (i / 34) + rng() * 0.08), x = Math.cos(a) * r, z = Math.sin(a) * r, k = H * (0.13 + rng() * 0.05), green = blend(rgb(0x3f7a2a), rgb(0x79ad3e), rng() * 0.6); s.stalk([[x * 0.3, H * 0.9, z * 0.3], [x * 0.75, lerp(H, h, 0.6), z * 0.75], [x, h, z]], [H * 0.012, H * 0.01, H * 0.008], { sides: 5, steps: 5, color: rgb(0x6f9a3c) }); s.sheet({ nu: 12, nv: 3, thick: H * 0.004, at: (u, v, out) => { const b = u * TAU * 0.94 + a + 0.2, e = v * k * (1 + 0.09 * Math.cos(b * 6)); out.set(x + Math.cos(b) * e, h + v * v * k * 0.18 * Math.cos(b * 3) - v * k * 0.16, z + Math.sin(b) * e); }, color: (u, v) => (v > 0.4 && v < 0.75 ? scaled(green, 0.62) : green) }); }
  const petal = new THREE.SphereGeometry(1, 7, 5);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4, r = R * (i ? 0.72 : 0.1), h = H * (1.62 + rng() * 0.16), x = Math.cos(a) * r, z = Math.sin(a) * r; s.stalk([[x * 0.4, H, z * 0.4], [x, h, z]], [H * 0.01, H * 0.008], { sides: 5, steps: 1, color: rgb(0x6f9a3c) }); for (let j = 0; j < 30; j++) { const y = 1 - 1.3 * (j / 30), w = Math.sqrt(Math.max(0, 1 - y * y)), b = j * 2.39996, k = H * 0.075; f.add(petal, blend(rgb(0xe02a3c), rgb(0xff7a6a), rng() * 0.5), at(x + Math.cos(b) * w * k, h + y * k * 0.8, z + Math.sin(b) * w * k, w * Math.sin(b), 0, -w * Math.cos(b), [k * 0.4, k * 0.16, k * 0.4])); } }
  g.add(mesh(s.geometry(), standard({ vertexColors: true, roughness: 0.6, emissive: 0x24400a, emissiveIntensity: 0.6 })), mesh(f.geometry(), standard({ vertexColors: true, roughness: 0.6, emissive: 0x40060a, emissiveIntensity: 0.5 })));
  g.children.forEach((c) => { c.castShadow = false; });
  return g;
}

/** A garden trowel left standing in the soil. */
export function gardenTrowel({ height = 96, seed = 41 } = {}) {
  const H = height, s = new Soup(), steel = rgb(0x9aa4aa), rust = rgb(0x9a5a30), wood = rgb(0xb5793c);
  // The blade is a scoop: a curved plate, buried by its point.
  s.sheet({ nu: 14, nv: 14, thick: H * 0.012, at: (u, v, out) => { const e = (u - 0.5) * 2, w = H * 0.15 * Math.sin(Math.PI * clamp(0.1 + v * 0.72, 0, 1)) ** 0.6, y = -H * 0.14 + v * H * 0.56; out.set(e * w, y, (1 - e * e) * -H * 0.05 * (0.4 + v)); }, color: (u, v) => { const n = fbm(u * 6, v * 9, seed); return blend(steel, rust, smooth(n, 0.45, 0.75) * 0.35 + smooth(v, 0.4, 0.2) * 0.35); } });
  s.stalk([[0, H * 0.36, -H * 0.045], [0, H * 0.46, -H * 0.06], [0, H * 0.53, -H * 0.012], [0, H * 0.6, 0]], [H * 0.03, H * 0.019, H * 0.018, H * 0.02], { sides: 12, steps: 14, color: steel });
  s.stalk([[0, H * 0.58, 0], [0, H * 0.62, 0]], [H * 0.034, H * 0.034], { sides: 16, steps: 1, color: scaled(steel, 0.8) });
  s.stalk([[0, H * 0.6, 0], [0, H * 0.64, 0], [0, H * 0.74, 0], [0, H * 0.86, 0], [0, H * 0.96, 0], [0, H * 0.995, 0], [0, H, 0]], [H * 0.03, H * 0.034, H * 0.042, H * 0.037, H * 0.044, H * 0.024, 0], { sides: 18, steps: 30, color: (t) => scaled(wood, 0.82 + 0.2 * Math.abs(Math.sin(t * 40))), uv: (q, t) => [q * 2, t * 6] });
  const m = mesh(s.geometry(), standard({ vertexColors: true, roughness: 0.5, metalness: 0.18 })); m.castShadow = false;
  const g = group(m); m.rotation.set(0.12, 0, 0.16);
  return g;
}

/** The foot of a painted garden fence: pickets like towers, on a rail as thick as a tree. */
export function fenceFoot({ width = 150, height = 118, boards = 5, seed = 43, color = 0xf0ece0 } = {}) {
  const rng = seededRandom(seed), s = new Soup(), H = height, pitch = width / boards, w = pitch * 0.74, T = pitch * 0.16, paint = rgb(color), bare = rgb(0x9a8468), moss = rgb(0x6f8a3a);
  for (let i = 0; i < boards; i++) {
    const x = (i - (boards - 1) / 2) * pitch + (rng() - 0.5), h = H * (0.97 + rng() * 0.05), tilt = (rng() - 0.5) * 0.02;
    const hue = (px, py) => { const n = fbm(px * 0.13 + i * 3, py * 0.045, seed), m = fbm(px * 0.07 + i, py * 0.1, seed + 5); let k = blend(paint, bare, smooth(n, 0.56, 0.6) * (0.45 + 0.5 * smooth(py, H * 0.7, 0))); k = blend(k, moss, smooth(py, H * 0.26, 0) * smooth(m, 0.36, 0.6) * 0.85); return k; };
    const peak = (e, v) => (v < 0.86 ? 1 : 1 - (v - 0.86) / 0.14 * Math.abs(e));
    for (const f of [1, -1]) s.sheet({ nu: 8, nv: 34, thick: 0, outer: [x, H / 2, 0], at: (u, v, out) => { const e = (u - 0.5) * 2, y = -3 + v * (h + 3) - (v > 0.86 ? (v - 0.86) / 0.14 * Math.abs(e) * w * 0.42 : 0); out.set(x + e * w * 0.5 * f + tilt * y, y * peak(e, 0), f * T * 0.5); }, color: (u, v) => hue(x + (u - 0.5) * w, v * h) });
    for (const sd of [1, -1]) s.sheet({ nu: 1, nv: 20, thick: 0, at: (u, v, out) => { const y = -3 + v * (h + 3) - (v > 0.86 ? (v - 0.86) / 0.14 * w * 0.42 : 0); out.set(x + sd * w * 0.5 + tilt * y, y, sd * (0.5 - u) * T); }, color: (u, v) => scaled(hue(x + sd * w * 0.5, v * h), 0.86) });
  }
  for (const y of [H * 0.2]) s.add(new THREE.BoxGeometry(width * 1.05, H * 0.085, T * 1.2), scaled(paint, 0.82), at(0, y, -T * 1.05));
  const m = mesh(s.geometry(), standard({ vertexColors: true, map: bladeTile(seed), roughness: 0.85, side: THREE.DoubleSide })); m.castShadow = false;
  return group(m);
}
