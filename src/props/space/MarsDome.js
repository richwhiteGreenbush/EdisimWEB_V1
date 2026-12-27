import * as THREE from 'three';
import { signPanel } from '../../PropKit.js';
import {
  Rig, turned, archShell, bevelBox, clothTexture, canvasTexture, standard, mesh, seededRandom, smoothNoise3, regolithMaps, lin, TAU, V, MARS_DUST,
} from './SpaceKit.js';
import { habMaterials, facingOut, lamp, placeOn } from './Hab.js';
import { sow, LEAF } from './Crops.js';

// The first town on Mars: the dome its people live under, and what is inside it.

export const DUST = { color: MARS_DUST, top: 2.0, amount: 0.62, up: 0.2 };
export const HULL = 0xe6e0d4, ORANGE = 0xd0652a, STEEL = 0xaeb1b2, SLATE = 0x5d6470;

/** An instrument screen: a title and ruled readouts. */
export function screenTexture(title, readouts, { face = '#142433', accent = '#ff9a56', ink = '#e8f2f8' } = {}) {
  return canvasTexture(640, 400, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1e3547'); g.addColorStop(1, face);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 78);
    ctx.fillStyle = '#1a1512'; ctx.font = '700 40px "Helvetica Neue", Arial, sans-serif'; ctx.fillText(String(title).toUpperCase(), 32, 54);
    readouts.forEach((line, i) => {
      const y = 142 + i * 62;
      ctx.fillStyle = ink; let s = 32; ctx.font = `600 ${s}px "Helvetica Neue", Arial, sans-serif`;
      while (ctx.measureText(line).width > w - 150 && s > 16) ctx.font = `600 ${(s -= 1)}px "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(line, 32, y);
      ctx.fillStyle = 'rgba(232,242,248,0.18)'; ctx.fillRect(32, y + 16, w - 64, 3);
      ctx.fillStyle = ['#58d68a', '#7fd0ee', '#58d68a', '#ffd166'][i % 4]; ctx.beginPath(); ctx.arc(w - 52, y - 10, 11, 0, TAU); ctx.fill();
    });
  });
}
export const screen = (w, h, texture) => { const m = signPanel(w, h, texture, { emissive: '#ffffff' }); m.material.emissiveMap = texture; m.material.emissive = new THREE.Color(0xffffff); m.material.emissiveIntensity = 0.55; m.castShadow = false; return m; };

// A wall running round part of a circle, with thickness. Angles from +Z toward +X.
const ringWall = (r0, r1, h, a0, a1, steps) => archShell(r0, r1, h, a0, a1, steps, 1).rotateX(Math.PI / 2).translate(0, h / 2, 0);

// A vaulted passage along Z: straight sides, a round top, and real walls.
export function vault(half, springing, wall, length) {
  const s = new THREE.Shape(), H = half + wall;
  s.moveTo(H, 0); s.lineTo(H, springing); s.absarc(0, springing, H, 0, Math.PI, false); s.lineTo(-H, 0); s.lineTo(-half, 0); s.lineTo(-half, springing);
  s.absarc(0, springing, half, Math.PI, 0, true); s.lineTo(half, 0); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false, curveSegments: 28 });
}

function deckTexture(label) {
  const rng = seededRandom(6);
  return canvasTexture(1024, 1024, (ctx, w) => {
    const c = w / 2;
    ctx.fillStyle = '#c9c6bd'; ctx.fillRect(0, 0, w, w);
    const rings = [0.2, 0.36, 0.52, 0.68, 0.84, 1.0];
    rings.forEach((r, i) => { const n = [8, 12, 18, 24, 30, 36][i], r0 = i ? rings[i - 1] : 0.0; for (let k = 0; k < n; k++) { const v = 190 + Math.round(rng() * 26), a0 = (k / n) * TAU, a1 = ((k + 1) / n) * TAU; ctx.fillStyle = `rgb(${v},${v - 3},${v - 11})`; ctx.beginPath(); ctx.arc(c, c, r * c, a0, a1); ctx.arc(c, c, r0 * c, a1, a0, true); ctx.fill(); ctx.strokeStyle = '#8f8b81'; ctx.lineWidth = 2.5; ctx.stroke(); } });
    for (let i = 0; i < 700; i++) { const a = rng() * TAU, r = Math.sqrt(rng()) * c; ctx.fillStyle = `rgba(150,92,60,${rng() * 0.12})`; ctx.beginPath(); ctx.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, 5 + rng() * 14, 3 + rng() * 6, rng() * 3, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#d0652a'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(c, c, c * 0.44, 0, TAU); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(c, c, c * 0.47, 0, TAU); ctx.stroke();
    // Walkways to each door, and the name set in the floor in front of the garden.
    ctx.fillStyle = 'rgba(208,101,42,0.9)'; for (const s of [-1, 1]) for (const y of [0.5, 0.98]) ctx.fillRect(c + s * 0.17 * c - 3, y === 0.5 ? 0.02 * w : c + 0.48 * c, 6, 0.48 * c - 0.02 * w);
    if (label) { ctx.fillStyle = '#4b4a47'; ctx.textAlign = 'center'; let s = 38; ctx.font = `700 ${s}px "Helvetica Neue", Arial, sans-serif`; while (ctx.measureText(label).width > 0.3 * c * 1.05) ctx.font = `700 ${(s -= 1)}px "Helvetica Neue", Arial, sans-serif`; ctx.fillText(label, c, c + c * 0.62); }
  });
}

// Walk in at the front, out at the back. The glass and everything holding it up cast no shadow: that is the only
// thing that lets the Sun reach the floor. The floor lies on the ground, because the student walks on the ground.
export function habitationDome({ radius = 22, height = 20, wallHeight = 5, label = 'MARS BASE ONE' } = {}) {
  const root = new THREE.Group();
  const rig = new Rig(), sky = new Rig();
  const rise = height - wallHeight, half = 3.6, door = Math.asin(half / radius);
  const on = (a, e, lift = 0) => [Math.sin(a) * Math.cos(e) * (radius + lift), wallHeight + Math.sin(e) * (rise + lift), Math.cos(a) * Math.cos(e) * (radius + lift)];

  // --- the ring wall: a cream shell, a dark kick rail, a handrail of light at the top
  for (const a0 of [door, Math.PI + door]) {
    const a1 = a0 + Math.PI - door * 2;
    rig.add('panel', ringWall(radius - 0.5, radius + 0.12, wallHeight, a0, a1, 56), HULL, { tile: 5 });
    rig.add('metal', ringWall(radius - 0.62, radius + 0.36, 0.5, a0, a1, 56), 0x8c8f92);
    rig.add('metal', ringWall(radius - 0.7, radius + 0.42, 0.42, a0, a1, 56).translate(0, wallHeight - 0.2, 0), STEEL);
    rig.add('metal', ringWall(radius + 0.1, radius + 0.2, 0.5, a0, a1, 56).translate(0, 3.0, 0), ORANGE);
    sky.add('glow', ringWall(radius - 0.78, radius - 0.68, 0.16, a0, a1, 56).translate(0, wallHeight - 0.42, 0), 0xffffff);
  }
  // --- ribs, hoops and diagonal braces: a real lattice, pale so that it reads against the sky from inside
  const N = 20, E1 = 0.5, E2 = 0.98, E3 = 1.32;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU, b = ((i + 1.5) / N) * TAU;
    sky.pipe('rib', Array.from({ length: 8 }, (_, k) => on(a, (k / 7) * 1.46)), 0.13, 0xf1ede4, { sides: 6, steps: 16 });
    for (const [e0, e1] of [[0.02, E1], [E1, E2]]) { sky.pipe('rib', [on(a, e0), on((a + b) / 2, (e0 + e1) / 2), on(b, e1)], 0.055, 0xe4dfd4, { sides: 5, steps: 4 }); sky.pipe('rib', [on(b, e0), on((a + b) / 2, (e0 + e1) / 2), on(a, e1)], 0.055, 0xe4dfd4, { sides: 5, steps: 4 }); }
    // A foot under every rib, outside.
    if (Math.min(Math.abs(Math.sin(a)), 1) > 0.2 || Math.cos(a) === 0) { const m = facingOut([Math.sin(a) * (radius + 0.1), 0, Math.cos(a) * (radius + 0.1)], [Math.sin(a), 0, Math.cos(a)]); rig.add('panel', bevelBox(0.5, wallHeight + 0.5, 0.9, 0.08), 0xd8d1c3, { matrix: placeOn(m, 0, wallHeight / 2, 0.3), tile: 3 }); rig.add('metal', bevelBox(1.1, 0.35, 1.7, 0.07), 0x8c8f92, { matrix: placeOn(m, 0, 0.1, 0.5) }); }
  }
  for (const [e, r] of [[E1, 0.12], [E2, 0.11], [E3, 0.1]]) sky.add('rib', new THREE.TorusGeometry(Math.cos(e) * radius, r, 6, 72).rotateX(Math.PI / 2), 0xf1ede4, { at: [0, wallHeight + Math.sin(e) * rise, 0] });
  sky.add('rib', turned([[0, -0.5], [1.9, -0.5], [2.3, -0.2], [2.3, 0.1], [1.7, 0.5], [0, 0.62]], 36), 0xe4dfd4, { at: [0, height - 0.12, 0] });
  // The ring light over the garden.
  sky.add('glow', new THREE.TorusGeometry(5, 0.16, 10, 64).rotateX(Math.PI / 2), 0xffffff, { at: [0, height - 6.4, 0] });
  sky.add('rib', new THREE.TorusGeometry(5, 0.2, 8, 64).rotateX(Math.PI / 2), 0xc9c4b8, { at: [0, height - 6.16, 0] });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; sky.rod('rib', [Math.sin(a) * 5, height - 6.1, Math.cos(a) * 5], [Math.sin(a) * 1.7, height - 0.5, Math.cos(a) * 1.7], 0.035, 0xc9c4b8, { sides: 5 }); }

  // --- the airlock passage in front, and a sealed door frame at the back
  const z0 = radius - 1.1, len = 8.9, spring = 3.4;
  rig.add('panel', vault(half, spring, 0.34, len), HULL, { at: [0, 0, z0], tile: 5 });
  for (const z of [z0, z0 + len * 0.36, z0 + len * 0.68]) rig.add('metal', vault(half + 0.2, spring, 0.42, 0.42), STEEL, { at: [0, 0, z] });
  rig.add('metal', vault(half - 0.12, spring, 0.95, 0.75), ORANGE, { at: [0, 0, z0 + len - 0.35] });
  for (const s of [-1, 1]) {
    // The outer doors, slid open into the thickness of the frame, with their hazard edge.
    rig.box('panel', 0.5, 6.2, 0.22, 0xcfd2d3, [s * (half - 0.2), 3.15, z0 + len - 0.55], null, 0.05, { tile: 2 });
    for (let i = 0; i < 7; i++) rig.box('metal', 0.1, 0.42, 0.26, i % 2 ? 0x2f3133 : 0xe2b23a, [s * (half - 0.44), 0.5 + i * 0.85, z0 + len - 0.55], null, 0.02);
    sky.box('glow', 0.12, 0.12, len - 1.6, 0xffffff, [s * (half - 0.16), 4.4, z0 + len / 2], null, 0.03);
    lamp(rig, facingOut([s * 3.2, 7.75, z0 + len + 0.42], [0, -0.35, 1]), { size: 0.46 });
    rig.run('metal', [[s * 3.2, 0.3, z0 + 1.6], [s * 3.2, 3.0, z0 + 1.6], [s * 3.2, 3.0, z0 + len - 1.4], [s * 3.2, 0.3, z0 + len - 1.4]], 0.06, 0xe2b23a, { sides: 7 });
  }
  rig.box('panel', half * 2, 0.12, len, 0x9b9a95, [0, 0.03, z0 + len / 2], null, 0.02, { tile: 3 });
  rig.add('metal', vault(half - 0.1, spring - 1.0, 0.5, 0.8), ORANGE, { at: [0, 0, -radius - 0.35] });

  const mats = habMaterials({ seed: 21, dust: DUST });
  const glow = { emissive: 0xffe6bd, emissiveIntensity: 1.25, roughness: 0.4 };
  root.add(rig.group(mats));
  root.add(sky.group({ rib: [{ roughness: 0.55, metalness: 0.08 }, { shadow: false }], glow: [glow, { shadow: false }] }));

  const glass = mesh(new THREE.SphereGeometry(radius - 0.1, 48, 20, 0, TAU, 0, Math.PI / 2), standard({ color: 0xd9edf2, transparent: true, opacity: 0.17, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffd9a8, emissiveIntensity: 0.12 }), 0, wallHeight, 0);
  glass.scale.y = rise / radius; glass.castShadow = glass.receiveShadow = false;
  root.add(glass);

  const floor = mesh(new THREE.CircleGeometry(radius - 0.4, 72).rotateX(-Math.PI / 2), standard({ map: deckTexture(label), roughness: 0.75 }), 0, 0.09, 0);
  floor.castShadow = false; root.add(floor);

  if (label) {
    const sign = canvasTexture(1024, 200, (ctx, w, h) => {
      ctx.fillStyle = '#33251d'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#d0652a'; ctx.fillRect(0, 0, 26, h); ctx.fillRect(w - 26, 0, 26, h);
      ctx.fillStyle = '#fdf3e4'; ctx.textAlign = 'center'; let s = 124; ctx.font = `700 ${s}px "Helvetica Neue", Arial, sans-serif`;
      while (ctx.measureText(label).width > w - 110) ctx.font = `700 ${(s -= 4)}px "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(label, w / 2, h / 2 + s * 0.36);
    });
    const board = new THREE.Group();
    board.add(mesh(bevelBox(8.6, 1.9, 0.22, 0.05), standard({ color: 0x6b5a4c, roughness: 0.6 })), screen(8.3, 1.62, sign));
    board.children[1].position.z = 0.125; board.position.set(0, 8.85, z0 + len + 0.1); root.add(board);
    for (const s of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 8), standard({ color: STEEL, roughness: 0.5 }), s * 2.4, -1.2, -0.1));
  }
  // Soil banked against the wall, as it is on every building here. The doors stay clear.
  const bank = new THREE.PlaneGeometry(1, 1, 88, 5), bp = bank.attributes.position, bc = new Float32Array(bp.count * 3), buv = bank.attributes.uv, soil = lin(0xa86f4a);
  for (let i = 0; i < bp.count; i++) {
    const u = bp.getX(i) + 0.5, t = bp.getY(i) + 0.5, side = u < 0.5 ? 0 : 1, v = (u * 2) % 1.0000001;
    const a = (side ? Math.PI : 0) + door + 0.16 + v * (Math.PI - 2 * door - 0.32), end = Math.min(1, Math.min(v, 1 - v) * 7);
    const n = smoothNoise3(Math.sin(a) * 6, 1, Math.cos(a) * 6), r = radius + 0.1 + t * (2.8 + n * 1.6), y = (1 - t) ** 1.15 * (1.5 + n * 1.5) * end - 0.12;
    bp.setXYZ(i, Math.sin(a) * r, u > 0.499 && u < 0.501 ? -0.3 : y, Math.cos(a) * r); buv.setXY(i, (a * radius) / 6.67, r / 6.67);
    for (let k = 0; k < 3; k++) bc[i * 3 + k] = soil[k] * (0.85 + n * 0.3);
  }
  bank.setAttribute('color', new THREE.BufferAttribute(bc, 3)); bank.computeVertexNormals();
  if (bank.attributes.normal.getY(4) < 0) { const ix = bank.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = q; } bank.computeVertexNormals(); }
  const berm = mesh(bank, standard({ vertexColors: true, ...regolithMaps() })); berm.castShadow = false; root.add(berm);

  const light = new THREE.PointLight(0xffe3b8, 40, 44, 1.6); light.position.set(0, height - 7, 0); root.add(light);
  return root;
}

/** The middle of the dome: a round garden bed with a fruit tree, and a bench all the way round it. */
export function domeGarden({ radius = 4.4, seed = 3 } = {}) {
  const rig = new Rig(), rng = seededRandom(seed);
  rig.add('panel', turned([[radius - 0.5, 0], [radius, 0], [radius, 1.55], [radius - 0.12, 1.7], [radius - 0.5, 1.7], [radius - 0.5, 0]], 64), HULL, { tile: 3 });
  rig.add('metal', turned([[radius + 0.0, 0.32], [radius + 0.02, 0.32], [radius + 0.02, 0.46], [radius, 0.46], [radius + 0.0, 0.32]], 64), ORANGE);
  rig.add('soil', new THREE.CircleGeometry(radius - 0.4, 48).rotateX(-Math.PI / 2), 0x5a3b26, { at: [0, 1.5, 0], tile: 2 });
  rig.add('wood', turned([[radius + 0.15, 1.36], [radius + 1.5, 1.36], [radius + 1.5, 1.52], [radius + 0.15, 1.52], [radius + 0.15, 1.36]], 64), 0xc08a52, { tile: 2 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3; rig.add('metal', bevelBox(0.16, 1.36, 1.0, 0.04), STEEL, { matrix: facingOut([Math.sin(a) * (radius + 0.75), 0.68, Math.cos(a) * (radius + 0.75)], [Math.sin(a), 0, Math.cos(a)]) }); }
  // A dwarf fruit tree: trunk, limbs, and leaves set out on the limbs' ends.
  const limbs = [];
  rig.pipe('bark', [[0, 1.3, 0], [0.12, 2.6, 0.05], [-0.05, 3.9, 0], [0.05, 5.2, 0.08], [0, 6.6, 0]], [0.34, 0.24, 0.2, 0.13, 0.06], 0x7a5a42, { sides: 10 });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 3.3 + i * 0.36, l = 2.5 - i * 0.16; const end = [Math.sin(a) * l, y + 1.1, Math.cos(a) * l]; rig.pipe('bark', [[0, y, 0], [Math.sin(a) * l * 0.5, y + 0.75, Math.cos(a) * l * 0.5], end], [0.12, 0.08, 0.035], 0x7a5a42, { sides: 7 }); limbs.push(end, [Math.sin(a + 0.3) * l * 0.62, y + 1.0, Math.cos(a + 0.3) * l * 0.62]); }
  const leaf = new THREE.PlaneGeometry(0.27, 0.4, 2, 2); { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.2; p.setX(i, p.getX(i) * (1 - 0.75 * Math.abs(y) ** 1.5)); p.setZ(i, -0.1 * y * y + Math.abs(p.getX(i)) * 0.5); } leaf.computeVertexNormals(); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 1250; i++) {
    const c = limbs[i % limbs.length], d = V(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize().multiplyScalar(0.15 + rng() * 0.95);
    e.set(rng() * 6, rng() * 6, rng() * 6); m.compose(V(c[0] + d.x, c[1] + 0.25 + d.y * 0.8, c[2] + d.z), q.setFromEuler(e), V(1, 1, 1).multiplyScalar(0.8 + rng() * 0.5));
    rig.add('leaf', leaf.clone(), [0x4a8a34, 0x5fa13e, 0x3b7630, 0x78b34c][i % 4], { matrix: m.clone(), uv: 'keep' });
  }
  for (let i = 0; i < 16; i++) { const c = limbs[(i * 5) % limbs.length]; rig.add('fruit', new THREE.SphereGeometry(0.15, 12, 9), i % 4 ? 0xe04a26 : 0xe8a63a, { at: [c[0] + (rng() - 0.5) * 1.1, c[1] - 0.25 - rng() * 0.3, c[2] + (rng() - 0.5) * 1.1] }); }
  const ring = (n, r, off = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + off; return [Math.sin(a) * r, 1.48, Math.cos(a) * r, 1]; });
  sow(rig, 'leaf', 'strawberry', ring(16, radius - 0.95), { seed }); sow(rig, 'leaf', 'lettuce', ring(9, radius - 1.75, 0.2), { seed: 4 }); sow(rig, 'leaf', 'redleaf', ring(9, radius - 1.75, 0.55), { seed: 5 });
  const cloth = clothTexture({ seed: 2 });
  return rig.group({
    ...habMaterials({ seed: 5 }), soil: [{ map: cloth, bumpMap: cloth, bumpScale: 2, roughness: 1 }, { shadow: false }], wood: [{ roughness: 0.7 }, {}],
    bark: [{ roughness: 0.9, bumpMap: cloth, bumpScale: 1.4 }, {}], leaf: [LEAF, {}], fruit: [{ roughness: 0.35 }, {}],
  });
}

// ---------------------------------------------------------------------------
// Inside
// ---------------------------------------------------------------------------

// Crops in trays of water under pink light. Plants use the red and blue of sunlight, so that is all they are given.
export function hydroponicRack({ tiers = 3, width = 8, depth = 2.6, seed = 5 } = {}) {
  const rig = new Rig(), gap = 2.2, H = tiers * gap + 0.6;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rig.box('metal', 0.16, H, 0.16, 0xdcdad3, [sx * (width / 2 - 0.12), H / 2, sz * (depth / 2 - 0.12)], null, 0.035);
  for (const sx of [-1, 1]) { rig.box('metal', 0.1, 0.1, depth, 0xdcdad3, [sx * (width / 2 - 0.12), H - 0.1, 0], null, 0.02); rig.rod('metal', [sx * (width / 2 - 0.12), 0.3, -depth / 2 + 0.12], [sx * (width / 2 - 0.12), H - 0.2, depth / 2 - 0.12], 0.035, 0xb9bbbb, { sides: 6 }); }
  const kinds = ['lettuce', 'strawberry', 'redleaf', 'kale'];
  for (let t = 0; t < tiers; t++) {
    const y = 0.9 + t * gap;
    rig.box('panel', width, 0.34, depth, 0xf1eee6, [0, y, 0], null, 0.05, { tile: 3 });
    rig.box('metal', width - 0.3, 0.03, depth - 0.3, 0xd6d8d4, [0, y + 0.18, 0], null, 0.01);
    rig.rod('metal', [-width / 2, y - 0.02, depth / 2 + 0.1], [width / 2, y - 0.02, depth / 2 + 0.1], 0.07, 0x6fa4c4, { sides: 10 });
    const cols = Math.max(4, Math.round(width / 0.92)), spots = [];
    for (let c = 0; c < cols; c++) for (const z of [-depth * 0.24, depth * 0.24]) { const x = -width / 2 + 0.6 + (c * (width - 1.2)) / (cols - 1); rig.add('metal', new THREE.TorusGeometry(0.13, 0.025, 5, 12).rotateX(Math.PI / 2), 0x55595c, { at: [x, y + 0.2, z] }); spots.push([x, y + 0.2, z, 0.85]); }
    sow(rig, 'leaf', kinds[(t + seed) % 4], spots, { seed: seed + t, quality: 0.5 });
    rig.box('metal', width - 0.5, 0.12, 0.6, 0xe9e7e0, [0, y + gap - 0.36, 0], null, 0.03);
    rig.box('glow', width - 0.7, 0.05, 0.42, 0xffffff, [0, y + gap - 0.44, 0], null, 0.015);
  }
  rig.pipe('metal', [[width / 2 + 0.05, 0.3, depth / 2 + 0.1], [width / 2 + 0.2, 1.4, depth / 2 + 0.1], [width / 2 + 0.05, H - 1.6, depth / 2 + 0.1]], 0.07, 0x6fa4c4, { sides: 8 });
  const mats = habMaterials({ seed });
  const g = rig.group({ panel: mats.panel, metal: mats.metal, leaf: [LEAF, {}], glow: [{ emissive: 0xff5cc8, emissiveIntensity: 1.7, roughness: 0.4 }, { shadow: false }] });
  g.children[g.children.length - 1].userData.isGlowMesh = true;
  return g;
}

// Two berths, open on +Z.
export function bunkPod({ width = 7, depth = 4.2, height = 7.4 } = {}) {
  const rig = new Rig();
  rig.box('panel', width, height, 0.24, HULL, [0, height / 2, -depth / 2], null, 0.06, { tile: 4 });
  for (const sx of [-1, 1]) rig.box('panel', 0.3, height, depth, HULL, [sx * (width / 2 - 0.15), height / 2, 0], null, 0.12, { tile: 4 });
  for (const y of [0.14, height / 2 + 0.05, height]) rig.box('panel', width, 0.3, depth, HULL, [0, y, 0], null, 0.12, { tile: 4 });
  for (const [y, blanket] of [[0.95, 0x3f6f93], [4.35, 0xc2603a]]) {
    rig.box('cloth', width - 0.8, 0.5, depth - 0.9, 0xe7ebee, [0, y + 0.1, 0.05], null, 0.16, { tile: 2 });
    rig.box('cloth', width * 0.52, 0.36, depth - 0.78, blanket, [width * 0.16, y + 0.24, 0.05], null, 0.14, { tile: 2 });
    rig.box('cloth', width * 0.52, 0.1, 0.5, 0xf5f2ea, [-width * 0.12, y + 0.43, 0.05], [0, Math.PI / 2, 0], 0.04, { tile: 2 });
    rig.box('cloth', 1.3, 0.42, 1.9, 0xfaf8f2, [-width / 2 + 1.15, y + 0.5, 0.05], [0, 0, 0.12], 0.18, { tile: 1.5 });
    rig.rod('metal', [-width / 2 + 0.3, y + 2.55, depth / 2 - 0.24], [width / 2 - 0.3, y + 2.55, depth / 2 - 0.24], 0.05, STEEL, { sides: 8 });
    const curtain = new THREE.PlaneGeometry(1.5, 2.45, 30, 1), p = curtain.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 17) * 0.11); curtain.computeVertexNormals();
    rig.add('sheet', curtain, 0xd9b77a, { at: [width / 2 - 1.1, y + 1.32, depth / 2 - 0.24], tile: 2 });
    rig.box('metal', 1.5, 0.9, 0.06, 0x7f8a92, [-0.3, y + 1.7, -depth / 2 + 0.17], null, 0.02);
    rig.box('glow', 1.36, 0.76, 0.03, 0xffffff, [-0.3, y + 1.7, -depth / 2 + 0.21], null, 0.01);
    rig.box('metal', 1.7, 0.08, 0.5, 0xc08a52, [1.6, y + 1.5, -depth / 2 + 0.36], null, 0.02);
    for (let i = 0; i < 5; i++) rig.box('metal', 0.13, 0.42 + (i % 3) * 0.08, 0.34, [0xb5402c, 0x3a6a8c, 0xd8a63a, 0x4f7f4a, 0x6b4a7a][i], [1.1 + i * 0.16, y + 1.77 + (i % 3) * 0.04, -depth / 2 + 0.36], null, 0.02);
  }
  for (const s of [-0.42, 0.42]) rig.rod('metal', [-width / 2 + 1.1 + s, 0.2, depth / 2 + 0.18], [-width / 2 + 1.1 + s, 4.9, depth / 2 + 0.02], 0.06, 0xe2b23a, { sides: 8 });
  for (let i = 0; i < 5; i++) rig.rod('metal', [-width / 2 + 0.68, 0.9 + i * 0.85, depth / 2 + 0.15], [-width / 2 + 1.52, 0.9 + i * 0.85, depth / 2 + 0.15], 0.05, 0xe2b23a, { sides: 8 });
  const mats = habMaterials({ seed: 12 }), cloth = clothTexture({ seed: 8 });
  const g = rig.group({ panel: mats.panel, metal: mats.metal, cloth: [{ map: cloth, bumpMap: cloth, bumpScale: 0.8, roughness: 0.95 }, {}], sheet: [{ map: cloth, roughness: 0.95, side: THREE.DoubleSide }, {}], glow: [{ emissive: 0xffd9a0, emissiveIntensity: 1.1, roughness: 0.4 }, { shadow: false }] });
  g.children[g.children.length - 1].userData.isGlowMesh = true;
  return g;
}

// Carbon dioxide in, oxygen out: the machine the rest of the town depends on.
export function lifeSupportRack({ width = 8, height = 7 } = {}) {
  const rig = new Rig(), root = new THREE.Group();
  rig.box('panel', width, height - 0.4, 2.3, 0xcfd3d6, [0, height / 2, 0], null, 0.12, { tile: 4 });
  rig.box('panel', width + 0.4, 0.4, 2.7, HULL, [0, height, 0], null, 0.12, { tile: 4 });
  rig.box('metal', width + 0.3, 0.35, 2.7, SLATE, [0, 0.16, 0], null, 0.06);
  for (const sx of [-1, 1]) {
    const x = sx * (width / 2 + 1.3), h = height - 1.2;
    rig.add('panel', turned([[0, 0.3], [0.9, 0.3], [1.0, 0.5], [1.0, h - 0.4], [0.86, h - 0.05], [0.5, h + 0.2], [0, h + 0.26]], 36), sx < 0 ? 0x7fb0c8 : HULL, { at: [x, 0, 0], tile: 3 });
    for (const y of [0.35, 0.72]) rig.add('metal', new THREE.TorusGeometry(1.02, 0.09, 8, 36).rotateX(Math.PI / 2), ORANGE, { at: [x, height * y, 0] });
    rig.add('metal', new THREE.TorusGeometry(0.24, 0.05, 6, 18), 0xb5402c, { at: [x, h + 0.55, 0], rot: [Math.PI / 2, 0, 0] }); rig.rod('metal', [x, h + 0.1, 0], [x, h + 0.6, 0], 0.06, STEEL, { sides: 8 });
    rig.pipe('metal', [[x, h + 0.2, 0], [x, height + 0.3, 0.3], [sx * width * 0.36, height + 0.55, 0.4], [sx * width * 0.26, height + 0.1, 0.4]], 0.14, sx < 0 ? 0x6fa4c4 : STEEL, { sides: 9 });
    rig.pipe('metal', [[x, 0.9, 0.9], [sx * (width / 2 + 0.3), 0.8, 1.35], [sx * (width / 2 - 0.7), 0.9, 1.3], [sx * (width / 2 - 0.8), 1.8, 1.2]], 0.1, ORANGE, { sides: 8 });
    // Fans behind a guard, and a bank of valves.
    rig.add('metal', turned([[0, 0], [0.72, 0], [0.78, 0.06], [0.78, 0.16], [0.7, 0.16], [0.66, 0.05], [0, 0.05]], 32).rotateX(Math.PI / 2), 0x3d434a, { at: [sx * width * 0.27, 1.45, 1.14] });
    for (let i = 0; i < 6; i++) rig.box('metal', 0.2, 0.58, 0.03, 0x8d969d, [sx * width * 0.27 + Math.cos((i / 6) * TAU) * 0.34, 1.45 + Math.sin((i / 6) * TAU) * 0.34, 1.22], [0.3, 0, (i / 6) * TAU - Math.PI / 2], 0.01);
    for (const r of [0.28, 0.5]) rig.add('metal', new THREE.TorusGeometry(r, 0.02, 5, 28), 0xc9cccd, { at: [sx * width * 0.27, 1.45, 1.31] });
  }
  for (let i = 0; i < 4; i++) { rig.add('metal', turned([[0, 0], [0.16, 0], [0.16, 0.05], [0.13, 0.1], [0, 0.1]], 20).rotateX(Math.PI / 2), 0xf3f1ea, { at: [-0.66 + i * 0.44, 2.4, 1.15] }); rig.box('metal', 0.02, 0.12, 0.02, 0xc0392b, [-0.66 + i * 0.44, 2.44, 1.26], [0, 0, i * 0.7 - 1], 0.004); rig.box('metal', 0.12, 0.3, 0.12, [0xb5402c, 0x3a6a8c, 0xe2b23a, 0x4f7f4a][i], [-0.66 + i * 0.44, 1.5, 1.24], [0, 0, i * 0.4], 0.03); }
  const mats = habMaterials({ seed: 19 });
  root.add(rig.group({ panel: mats.panel, metal: mats.metal }));
  const face = screen(width - 1.6, 2.7, screenTexture('Life support', ['CO₂  SCRUBBER    NOMINAL', 'O₂  OUTPUT       21.0 %', 'PRESSURE         14.7 psi', 'WATER RECLAIM    96 %']));
  face.position.set(0, height * 0.67, 1.18); root.add(face);
  const status = mesh(new THREE.SphereGeometry(0.18, 16, 10), standard({ color: 0xbfffd0, emissive: 0x3ddb72, emissiveIntensity: 1.8, roughness: 0.3 }), width / 2 - 0.45, height - 0.62, 1.16);
  status.userData.isGlowMesh = true; status.castShadow = false; root.add(status);
  return root;
}

// Where the base is run from: three screens on a curved desk, facing -Z's side to the crew's chairs.
export function commandConsole({ width = 8 } = {}) {
  const rig = new Rig(), root = new THREE.Group();
  const wing = (sx) => new THREE.Matrix4().makeRotationY(sx * 0.55).setPosition(sx * (width / 2 + 1.3), 0, -1.2);
  const desk = (m, w) => {
    rig.add('panel', bevelBox(w, 0.24, 2.6, 0.09), HULL, { matrix: placeOn(m, 0, 2.5, 0), tile: 3 });
    rig.add('panel', bevelBox(w - 0.5, 2.1, 1.9, 0.1), 0xb9c0c5, { matrix: placeOn(m, 0, 1.35, -0.1), tile: 3 });
    rig.add('metal', bevelBox(w - 0.4, 0.3, 2.0, 0.05), SLATE, { matrix: placeOn(m, 0, 0.16, -0.1) });
    rig.add('metal', bevelBox(w - 0.5, 0.12, 0.05, 0.02), ORANGE, { matrix: placeOn(m, 0, 2.15, 0.87) });
  };
  const I = new THREE.Matrix4();
  desk(I, width); desk(wing(-1), 3.6); desk(wing(1), 3.6);
  const rng = seededRandom(9);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 26; i++) rig.box('metal', 0.17, 0.06, 0.16, rng() < 0.1 ? [0xe05a3a, 0x58c98a, 0xe2b23a][i % 3] : 0xf0efe9, [-2.7 + i * 0.21, 2.66, 0.55 + j * 0.21], null, 0.015);
  for (const x of [-3.2, 3.2]) rig.add('metal', turned([[0, 0], [0.2, 0], [0.22, 0.5], [0.18, 0.52], [0.16, 0.08], [0, 0.08]], 20), 0xc2603a, { at: [x, 2.62, 0.4] });
  const mats = habMaterials({ seed: 27 });
  root.add(rig.group({ panel: mats.panel, metal: mats.metal }));
  const S = [['Weather', ['TEMP          −81 °F', 'WIND          14 mph', 'DUST          LOW', 'SUNSET        17:52']], ['Mars Base One', ['CREW          12 ABOARD', 'POWER         88 %', 'AIR           NOMINAL', 'WATER         4 100 L']], ['Traffic', ['ROVER 1       GARAGE', 'ROVER 2       SURVEY', 'SCOUT         FLYING', 'EARTH LINK    12 min']]];
  S.forEach(([title, rows], i) => {
    const m = i === 1 ? I : wing(i - 1), w = i === 1 ? 4.4 : 3.0, head = new THREE.Group();
    head.applyMatrix4(placeOn(m, 0, 4.0, -0.5, [-0.12, 0, 0]));
    head.add(mesh(bevelBox(w + 0.24, w * 0.62 + 0.24, 0.16, 0.06), standard({ color: 0x4a5158, roughness: 0.5 })), mesh(bevelBox(0.5, 1.4, 0.2, 0.05), standard({ color: STEEL, roughness: 0.5 }), 0, -0.95, -0.12));
    const f = screen(w, w * 0.62, screenTexture(title, rows, { accent: ['#7fc4e0', '#ff9a56', '#8fd09a'][i] })); f.position.z = 0.09; head.add(f); root.add(head);
  });
  return root;
}
