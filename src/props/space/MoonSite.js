import * as THREE from 'three';
import { toCreasedNormals, mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { randomIn, signPanel, relief } from '../../PropKit.js';
import {
  Rig, turned, bevelBox, panelTexture, foilTexture, solarTexture, regolithMaps, canvasTexture, standard, mesh,
  seededRandom, smoothNoise3, sstep, clamp01, lin, TAU, V, MOON_DUST, MARS_DUST,
} from './SpaceKit.js';
import { polarSheet } from './Ground.js';
import { moonBuggyModel } from './LunarRover.js';

// What the Apollo crews left at a landing site, plus the rocks and craters round it. These keep the keys, the
// options and the footprints they have had since the first Moon world, because saved worlds hold them.

const DUST = { color: MOON_DUST, top: 1.4, amount: 0.6, up: 0.28 };

/** The old `lunar-rover` faces +X. `lunar-buggy` is the same car facing +Z, the way a program drives it. */
export function lunarRover({ length = 10.2, width = 6 } = {}) {
  const car = moonBuggyModel();
  car.rotation.y = Math.PI / 2;
  const root = new THREE.Group();
  root.add(car);
  car.scale.set(width / 6, length / 10.2, length / 10.2);
  return root;
}

// ---------------------------------------------------------------------------
// Flag, plaque, footprints
// ---------------------------------------------------------------------------

function flagTexture() {
  const rng = seededRandom(3);
  return canvasTexture(1024, 614, (ctx, w, h) => {
    const s = h / 13;
    for (let i = 0; i < 13; i++) { ctx.fillStyle = i % 2 ? '#f3f0ea' : '#ae2233'; ctx.fillRect(0, i * s, w, s + 1); }
    ctx.fillStyle = '#35396b'; ctx.fillRect(0, 0, w * 0.4, s * 7);
    ctx.fillStyle = '#f6f4ef';
    for (let row = 0; row < 9; row++) for (let c = 0; c < (row % 2 ? 5 : 6); c++) {
      const x = (w * 0.4 * (c + (row % 2 ? 1 : 0.5))) / 6, y = (s * 7 * (row + 0.55)) / 9;
      ctx.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 6 : 15; ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.fill();
    }
    // The creases it was packed with, and the weave.
    for (const x of [0.25, 0.5, 0.75]) { const g = ctx.createLinearGradient(x * w - 16, 0, x * w + 16, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.48, 'rgba(0,0,0,0.22)'); g.addColorStop(0.55, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x * w - 16, 0, 32, h); }
    for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(0,0,0,${rng() * 0.05})`; ctx.fillRect(rng() * w, rng() * h, 26, 2); }
  });
}

// The bar along the top hem is the whole teaching point: with no air a flag hangs limp, so this one is held out.
export function lunarFlag({ poleHeight = 8 } = {}) {
  const W = 5, H = 3, top = poleHeight - 0.15;
  const rig = new Rig();
  const AL = 0xd3d4d2;
  rig.add('metal', turned([[0, -0.3], [0.05, -0.3], [0.055, 0.05], [0.17, 0.02], [0.19, 0.1], [0.1, 0.2], [0.062, 0.3], [0.062, 3.4], [0.085, 3.42], [0.085, 3.62], [0.05, 3.66], [0.05, poleHeight - 0.04], [0, poleHeight]], 16), AL);
  rig.rod('metal', [0, top, 0], [W + 0.06, top, 0], 0.035, AL, { sides: 8 });
  rig.box('metal', 0.16, 0.2, 0.16, 0xb0b3b5, [0, top, 0], null, 0.03);
  rig.rod('metal', [0, top - 0.6, 0], [0.62, top - 0.02, 0], 0.02, AL, { sides: 6 });
  const cloth = new THREE.PlaneGeometry(W, H, 60, 24);
  const p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / W + 0.5, v = 0.5 - p.getY(i) / H; // v runs down from the hem
    const ripple = Math.sin(u * 19 + v * 2.2) * 0.075 + Math.sin(u * 33 - v * 3 + 1) * 0.03 + (smoothNoise3(u * 5, v * 3, 2) - 0.5) * 0.24;
    const crease = [0.25, 0.5, 0.75].reduce((s, c, k) => s + (k % 2 ? -1 : 1) * 0.07 * Math.max(0, 1 - Math.abs(u - c) / 0.09), 0);
    p.setZ(i, (ripple * (0.3 + 0.7 * v) + crease) * sstep(u, 0, 0.07));
    p.setY(i, p.getY(i) + Math.sin(u * 19 + 0.8) * 0.02 * v - 0.05 * v * sstep(u, 0.75, 1));
  }
  cloth.computeVertexNormals();
  const flag = mesh(cloth, standard({ map: flagTexture(), roughness: 0.92, side: THREE.DoubleSide }), W / 2 + 0.03, top - H / 2, 0);
  const g = rig.group({ metal: [{ roughness: 0.45, metalness: 0.2 }, { dust: { ...DUST, top: 0.7 } }] });
  g.add(flag);
  return g;
}

export function lunarPlaque({ width = 3.4 } = {}) {
  const height = width * 0.78;
  const rig = new Rig();
  rig.add('metal', turned([[0, 0], [0.56, 0], [0.56, 0.05], [0.5, 0.12], [0.16, 0.18], [0.1, 0.3], [0.09, 3.1], [0.16, 3.2], [0.16, 3.36], [0, 3.36]], 28), 0xb4b7b9);
  const texture = canvasTexture(1024, 800, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#d6d8d9'); g.addColorStop(0.5, '#b7babc'); g.addColorStop(1, '#cdd0d1');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const rng = seededRandom(8);
    for (let i = 0; i < 420; i++) { ctx.fillStyle = `rgba(${rng() < 0.5 ? '255,255,255' : '70,74,78'},${rng() * 0.09})`; ctx.fillRect(0, rng() * h, w, 1.5); }
    ctx.strokeStyle = '#54585b'; ctx.lineWidth = 5; ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.fillStyle = '#6a6e71'; for (const [x, y] of [[48, 48], [w - 48, 48], [48, h - 48], [w - 48, h - 48]]) { ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); }
    // The two hemispheres of the Earth, engraved.
    ctx.lineWidth = 3;
    for (const cx of [w * 0.32, w * 0.68]) {
      ctx.beginPath(); ctx.arc(cx, 190, 122, 0, TAU); ctx.stroke();
      ctx.save(); ctx.strokeStyle = 'rgba(84,88,91,0.55)'; ctx.lineWidth = 1.6;
      for (const k of [0.33, 0.7]) { ctx.beginPath(); ctx.ellipse(cx, 190, 122 * k, 122, 0, 0, TAU); ctx.stroke(); }
      for (const y of [-70, 0, 70]) { const r = Math.sqrt(122 * 122 - y * y); ctx.beginPath(); ctx.moveTo(cx - r, 190 + y); ctx.lineTo(cx + r, 190 + y); ctx.stroke(); }
      ctx.restore();
    }
    ctx.fillStyle = '#26292c'; ctx.textAlign = 'center';
    const line = (text, y, size) => { ctx.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`; while (ctx.measureText(text).width > w - 120 && size > 20) ctx.font = `600 ${(size -= 2)}px "Helvetica Neue", Arial, sans-serif`; ctx.fillText(text, w / 2, y); };
    line('HERE MEN FROM THE PLANET EARTH', 412, 48);
    line('FIRST SET FOOT UPON THE MOON', 484, 48);
    line('JULY 1969, A.D.', 556, 48);
    line('WE CAME IN PEACE FOR ALL MANKIND', 656, 48);
  });
  const face = signPanel(width, height, texture);
  const head = new THREE.Group();
  head.add(mesh(bevelBox(width + 0.12, height + 0.12, 0.09, 0.03), standard({ color: 0x9b9fa2, roughness: 0.4, metalness: 0.2 })), face);
  face.position.z = 0.05;
  head.position.y = 3.4 + height * 0.2;
  head.rotation.x = -Math.PI / 7;
  const g = rig.group({ metal: [{ roughness: 0.42, metalness: 0.22 }, { dust: DUST }] });
  g.add(head);
  return g;
}

export function bootprintTrail({ count = 8, seed = 5 } = {}) {
  const rng = seededRandom(seed);
  const texture = canvasTexture(256, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const outline = (grow) => { ctx.beginPath(); ctx.ellipse(w / 2, h * 0.31, 78 + grow, 128 + grow, 0, 0, TAU); ctx.ellipse(w / 2, h * 0.72, 62 + grow, 104 + grow, 0, 0, TAU); ctx.rect(w / 2 - 58 - grow, h * 0.35, 116 + grow * 2, h * 0.34); };
    ctx.filter = 'blur(7px)'; ctx.fillStyle = 'rgba(226,221,210,0.8)'; outline(16); ctx.fill(); // soil squeezed up round the edge
    ctx.filter = 'blur(2px)'; ctx.fillStyle = 'rgba(52,50,46,0.92)'; outline(0); ctx.fill();
    ctx.filter = 'none';
    ctx.save(); outline(-9); ctx.clip();
    for (let i = 0; i < 17; i++) { // nine-ribbed overshoe: lit crest, dark groove
      const y = 34 + i * 27;
      ctx.fillStyle = 'rgba(166,161,150,0.95)'; ctx.fillRect(20, y, w - 40, 12);
      ctx.fillStyle = 'rgba(26,25,23,0.8)'; ctx.fillRect(20, y + 12, w - 40, 6);
    }
    ctx.restore();
  });
  const parts = [];
  for (let i = 0; i < count; i++) {
    const turnBy = randomIn(rng, -0.25, 0.25);
    const g = new THREE.PlaneGeometry(0.62, 1.12).rotateX(-Math.PI / 2).rotateY(turnBy);
    g.translate((i % 2 === 0 ? -0.42 : 0.42) + randomIn(rng, -0.1, 0.1), 0.05, -i * 1.5);
    parts.push(g);
  }
  const m = mesh(mergeGeometries(parts), standard({ map: texture, transparent: true, roughness: 1, depthWrite: false }));
  m.castShadow = false;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

// ---------------------------------------------------------------------------
// The experiments
// ---------------------------------------------------------------------------

function prismTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#3a4048'; ctx.fillRect(0, 0, w, h);
    const n = 10, s = w / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * s, y = (j + 0.5) * s;
      ctx.fillStyle = '#d3d8dc'; ctx.beginPath(); ctx.arc(x, y, s * 0.43, 0, TAU); ctx.fill();
      for (let k = 0; k < 6; k++) { // a corner cube seen end on: six bright and dark facets
        ctx.fillStyle = ['#f3fbff', '#8fb8cf', '#dff0f8', '#6d97b2', '#eaf6fb', '#7ea9c2'][k];
        ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, s * 0.36, (k / 6) * TAU, ((k + 1) / 6) * TAU); ctx.fill();
      }
    }
  });
}

export function alsepStation() {
  const rig = new Rig();
  const GOLD = 0xd9a441, SILVER = 0xdfe2e4, WHITE = 0xece9e2, DARK = 0x3c4045;
  // --- the central station: electronics under a raised white sunshield, with foil curtains
  rig.box('panel', 2.6, 0.5, 2.2, 0xb9bcbf, [0, 0.42, 0], null, 0.05, { tile: 2 });
  rig.box('foil', 2.4, 0.95, 2.0, GOLD, [0, 1.1, 0], null, 0.05, { tile: 2.2 });
  rig.box('panel', 2.9, 0.09, 2.5, WHITE, [0, 1.66, 0], null, 0.03, { tile: 2 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rig.rod('metal', [sx * 1.3, 0, sz * 1.1], [sx * 1.36, 1.64, sz * 1.16], 0.035, 0xb9bcbf, { sides: 7 });
    rig.add('metal', turned([[0, 0], [0.16, 0], [0.13, 0.05], [0, 0.06]], 14), 0xb9bcbf, { at: [sx * 1.3, 0.0, sz * 1.1] });
  }
  // Its aerial, aimed at the Earth.
  rig.rod('metal', [0.7, 1.7, -0.5], [0.7, 3.1, -0.5], 0.045, SILVER, { sides: 8 });
  rig.add('metal', turned([[0, 0], [0.16, 0], [0.16, 0.12], [0, 0.14]], 14), DARK, { at: [0.7, 3.06, -0.5] });
  const dir = V(-0.42, 0.62, -0.66).normalize();
  const tip = [0.7 + dir.x * 1.7, 3.15 + dir.y * 1.7, -0.5 + dir.z * 1.7];
  rig.rod('metal', [0.7, 3.15, -0.5], tip, 0.15, WHITE, { sides: 14 });
  rig.add('metal', new THREE.SphereGeometry(0.15, 12, 8), WHITE, { at: tip });
  // --- the power source: plutonium, finned so its heat can get away
  rig.add('metal', turned([[0, 0.12], [0.34, 0.12], [0.36, 0.2], [0.36, 1.32], [0.3, 1.42], [0, 1.46]], 24), 0x33363b, { at: [2.5, 0, -2.3] });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; rig.box('metal', 0.5, 1.05, 0.05, 0x3f4348, [2.5 + Math.cos(a) * 0.58, 0.76, -2.3 + Math.sin(a) * 0.58], [0, -a, 0], 0.012); }
  rig.add('metal', turned([[0, 0], [0.75, 0], [0.75, 0.08], [0, 0.1]], 24), 0x9da1a4, { at: [2.5, 0.02, -2.3] });
  // --- seismometer: a drum on a stool in the middle of a silver blanket
  const sx = 4.5, sz = 1.8;
  rig.add('foil', polarSheet({ rings: 8, spokes: 48, at: (a, t) => ({ r: t * 1.62, y: 0.1 + 0.62 * (1 - sstep(t, 0.12, 0.62)) * 0.55 + (smoothNoise3(Math.sin(a) * 3 + 4, t * 5, Math.cos(a) * 3) - 0.5) * 0.12 * t - 0.09 * t * t, color: [1, 1, 1] }) }), SILVER, { at: [sx, 0, sz], tile: 2 });
  rig.add('panel', turned([[0, 0.3], [0.46, 0.3], [0.48, 0.36], [0.48, 0.98], [0.42, 1.06], [0.2, 1.1], [0.18, 1.2], [0, 1.22]], 36), WHITE, { at: [sx, 0, sz], tile: 1.4 });
  rig.add('metal', turned([[0, 0], [0.5, 0], [0.5, 0.07], [0, 0.07]], 36), GOLD, { at: [sx, 0.42, sz] });
  // --- laser reflector: a tray of a hundred glass corners, tipped at the Earth
  const tilt = 0.52, rx = -4.6, rz = 1.6;
  const m = new THREE.Matrix4().makeRotationX(tilt).setPosition(rx, 0.98, rz);
  rig.add('metal', bevelBox(2.0, 0.24, 2.0, 0.05), 0xaeb3b7, { matrix: m.clone() });
  rig.add('prism', new THREE.PlaneGeometry(1.84, 1.84).rotateX(-Math.PI / 2), 0xffffff, { matrix: m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.125, 0)), uv: 'keep' });
  for (const s of [-1, 1]) { rig.run('metal', [[rx + s * 0.92, 0.06, rz + 0.85], [rx + s * 0.92, 0.5, rz + 0.86], [rx + s * 0.92, 0.06, rz - 0.9], [rx + s * 0.92, 1.42, rz - 0.8]], 0.035, SILVER, { sides: 7 }); }
  rig.box('metal', 2.1, 0.06, 2.0, 0x9da1a4, [rx, 0.05, rz], null, 0.02);
  // --- the solar wind collector: a sheet of foil on a pole, facing the Sun
  rig.rod('metal', [-2.5, 0, -2.0], [-2.5, 4.7, -2.0], 0.035, SILVER, { sides: 8 });
  const sheet = new THREE.PlaneGeometry(1.0, 3.4, 10, 26);
  const sp = sheet.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, (smoothNoise3(sp.getX(i) * 2.4, sp.getY(i) * 1.6, 1) - 0.5) * 0.12);
  sheet.computeVertexNormals();
  rig.add('sheet', sheet, 0xeef0f1, { at: [-2.5, 2.9, -1.94], rot: [0, 0.4, 0], tile: 1.6 });
  rig.rod('metal', [-3.0, 4.62, -1.8], [-2.0, 4.62, -2.18], 0.035, SILVER, { sides: 8 });
  // --- flat orange ribbon cables, lying where they were unrolled
  const cable = (pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0.035, z)));
    const n = 34, pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const c = curve.getPoint(i / n), t = curve.getTangent(i / n); for (const s of [-0.07, 0.07]) pos.push(c.x - t.z * s, 0.035 + 0.02 * Math.sin(i * 1.7), c.z + t.x * s); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    rig.add('sheet', g, 0xd9893f, {});
  };
  cable([[1.2, 0.4], [2.2, 1.2], [3.1, 0.9], [4.0, 1.5]]);
  cable([[0.9, -0.8], [1.5, -1.8], [2.0, -1.7], [2.3, -2.1]]);

  const foil = foilTexture({ seed: 5 }), panel = panelTexture({ seed: 9, cells: 3, contrast: 0.8 });
  return rig.group({
    metal: [{ roughness: 0.48, metalness: 0.2 }, { dust: DUST }],
    panel: [{ map: panel, bumpMap: panel, bumpScale: 0.6, roughness: 0.55 }, { dust: DUST }],
    foil: [{ map: foil, bumpMap: foil, bumpScale: 1.8, roughness: 0.36, metalness: 0.22, side: THREE.DoubleSide }, { dust: { ...DUST, amount: 0.25 } }],
    sheet: [{ map: foil, roughness: 0.5, side: THREE.DoubleSide }, {}],
    prism: [{ map: prismTexture(), roughness: 0.2 }, { shadow: false }],
  });
}

// ---------------------------------------------------------------------------
// Rocks and craters
// ---------------------------------------------------------------------------

/**
 * One broken stone, about `size` in radius. Flats cut into a ball by a ring of planes, then creased, so its
 * faces are flat and its edges are sharp: rock that broke, not a lumpy ball. `detail` 5 is 720 triangles.
 */
export function brokenRock(size, { seed = 1, flatten = 0.8, detail = 5, planes = 9, color = 0x6d6a63, dust = null } = {}) {
  const rng = seededRandom(Math.round(seed * 977) + 13);
  const cuts = Array.from({ length: planes }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / planes, a = i * 2.39996 + rng() * 0.8, r = Math.sqrt(1 - y * y);
    return { n: V(Math.cos(a) * r + (rng() - 0.5) * 0.4, y + (rng() - 0.5) * 0.35, Math.sin(a) * r + (rng() - 0.5) * 0.4).normalize(), h: 0.66 + rng() * 0.3 };
  });
  const stretch = [0.86 + rng() * 0.34, flatten, 0.86 + rng() * 0.3];
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, d = V();
  const col = new Float32Array(p.count * 3), base = lin(color), top = dust ? lin(dust) : base;
  const ph = seed * 3.7;
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let r = 1.02;
    for (const c of cuts) { const k = d.dot(c.n); if (k > 0.05) r = Math.min(r, c.h / k); }
    r += (smoothNoise3(d.x * 2.2 + ph, d.y * 2.2, d.z * 2.2) - 0.5) * 0.16 + (smoothNoise3(d.x * 5.5 + ph, d.y * 5.5, d.z * 5.5) - 0.5) * 0.06;
    p.setXYZ(i, d.x * r * size * stretch[0], d.y * r * size * stretch[1], d.z * r * size * stretch[2]);
    const mott = 0.8 + smoothNoise3(d.x * 3.4 + ph, d.y * 3.4, d.z * 3.4) * 0.45;
    const settle = dust ? sstep(d.y, 0.25, 0.85) * 0.45 : sstep(d.y, 0.3, 0.9) * 0.18;
    for (let k = 0; k < 3; k++) col[i * 3 + k] = base[k] * mott + (dust ? (top[k] - base[k] * mott) * settle : base[k] * settle);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const out = toCreasedNormals(g, 0.5);
  const q = out.attributes.position, uv = new Float32Array(q.count * 2);
  for (let i = 0; i < q.count; i++) { uv[i * 2] = (q.getX(i) + q.getZ(i) * 0.6) / 2.4; uv[i * 2 + 1] = (q.getY(i) + q.getZ(i) * 0.4) / 2.4; }
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

// A field of boulders and small rocks, all merged into one geometry. The random draws are in the order they have
// always been in, so every rock in a saved world is still where it was.
export function moonRocks({ count = 9, spread = 9, scale = 1, seed = 23, colors = [0x7d7a72, 0x68655e, 0x8a867d, 0x5b5953] } = {}) {
  const rng = seededRandom(seed);
  const parts = [], E = new THREE.Euler(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const size = randomIn(rng, 0.35, 1.5) * scale;
    const flatten = randomIn(rng, 0.62, 0.9);
    const angle = rng() * TAU, distance = Math.sqrt(rng()) * spread;
    E.set(randomIn(rng, 0, 1), randomIn(rng, 0, 6.28), randomIn(rng, 0, 1));
    const color = colors[Math.floor(rng() * colors.length)];
    const g = brokenRock(size, { seed: seed + i * 2.3, flatten, detail: size > 2.2 ? 9 : size > 0.8 ? 6 : 4, color });
    E.x *= 0.5; E.z *= 0.5;
    g.applyMatrix4(M.compose(V(Math.cos(angle) * distance, size * 0.5, Math.sin(angle) * distance), Q.setFromEuler(E), V(1, 1, 1)));
    parts.push(g);
  }
  const g = new THREE.Group();
  g.add(mesh(mergeGeometries(parts), standard({ vertexColors: true, roughness: 0.97, ...relief('stone', { seed, repeat: 1, strength: 0.5 }) })));
  return g;
}

// A shallow crater: a dished floor in a raised, slumped rim, its apron running down under the ground round it.
export function moonCrater({ radius = 14, rimHeight = 1.6, seed = 11, rimColor = 0x8b877d, floorColor = 0x67645d } = {}) {
  const rim = lin(rimColor), low = lin(floorColor);
  const sheet = polarSheet({
    rings: 26, spokes: 84,
    at: (a, t) => {
      const s = Math.sin(a), c = Math.cos(a);
      const wob = smoothNoise3(s * 2.2 + seed, 1, c * 2.2) - 0.5, fine = smoothNoise3(s * 6 + seed, t * 6, c * 6) - 0.5;
      const k = t * 1.16; // the apron ends past the rim, a foot under
      const r = k * radius * (1 + wob * 0.1 * sstep(k, 0.3, 0.8));
      const wall = sstep(k, 0.4, 0.88), fall = 1 - sstep(k, 0.9, 1.1);
      const h = rimHeight * (0.92 + wob * 0.5 + fine * 0.2);
      const y = 0.04 + (h - 0.04) * wall * fall + fine * 0.1 * wall - (k > 1.02 ? (k - 1.02) * 7 : 0);
      const f = clamp01(wall * 0.85 + fine * 0.35), ray = 0.9 + 0.22 * smoothNoise3(s * 9 + seed, 3, c * 9);
      return { r, y, color: [0, 1, 2].map((i) => (low[i] + (rim[i] - low[i]) * f) * ray) };
    },
  });
  const m = mesh(sheet, standard({ vertexColors: true, ...regolithMaps() }));
  m.castShadow = false;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

// ---------------------------------------------------------------------------
// The Earth
// ---------------------------------------------------------------------------

function paintEarth(ctx, w, h, land) {
  const X = (lon) => ((lon + 180) / 360) * w, Y = (lat) => ((90 - lat) / 180) * h;
  const sea = ctx.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, '#2f5c86'); sea.addColorStop(0.3, '#0c2f5c'); sea.addColorStop(0.5, '#0b3c6c'); sea.addColorStop(0.7, '#0a2a55'); sea.addColorStop(1, '#2f5c86');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, w, h);
  const rng = seededRandom(77);
  if (land) {
    const shape = new Path2D();
    for (const ring of land.LAND_RINGS) { for (let i = 0; i < ring.length; i += 2) shape[i ? 'lineTo' : 'moveTo'](X(ring[i] / 10), Y(ring[i + 1] / 10)); shape.closePath(); }
    ctx.save();
    ctx.shadowColor = 'rgba(60,140,165,0.7)'; ctx.shadowBlur = w / 170; ctx.fillStyle = '#3f5c33'; ctx.fill(shape); // shallows
    ctx.restore(); ctx.save(); ctx.clip(shape);
    const blot = (lon, lat, rx, ry, color, a = 0) => { ctx.save(); ctx.translate(X(lon), Y(lat)); ctx.rotate(a); ctx.scale(rx / 180 * w / 2, ry / 90 * h / 2); const g = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1); g.addColorStop(0, color); g.addColorStop(0.55, color); g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)')); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore(); };
    for (const [lon, lat, rx, ry, c, a] of [
      [5, 23, 28, 12, 'rgba(196,164,112,1)'], [27, 23, 14, 11, 'rgba(192,158,106,1)'], [47, 24, 14, 10, 'rgba(194,158,110,1)', 0.5], [60, 33, 12, 7, 'rgba(188,158,112,0.95)'], [78, 41, 18, 6, 'rgba(192,166,122,0.95)'], [103, 43, 16, 5, 'rgba(196,166,118,0.95)'], [88, 33, 14, 5, 'rgba(172,152,122,0.9)'],
      [133, -25, 19, 10, 'rgba(176,112,68,1)'], [19, -23, 9, 9, 'rgba(192,148,96,0.95)'], [-110, 36, 12, 10, 'rgba(184,146,98,0.9)'], [-70, -24, 5, 14, 'rgba(178,140,98,0.95)'], [-68, -43, 6, 9, 'rgba(158,136,96,0.9)'],
      [-62, -5, 15, 11, 'rgba(24,62,30,0.95)'], [22, 0, 13, 8, 'rgba(28,66,34,0.95)'], [113, 0, 14, 8, 'rgba(24,62,30,0.95)'], [102, 17, 8, 9, 'rgba(40,76,40,0.8)'], [-86, 38, 11, 9, 'rgba(56,86,50,0.8)'], [15, 50, 18, 7, 'rgba(72,96,56,0.8)'], [38, 9, 9, 7, 'rgba(142,136,74,0.7)'], [-52, -15, 10, 9, 'rgba(112,130,62,0.7)'],
      [100, 62, 70, 9, 'rgba(46,70,46,0.9)'], [-105, 57, 38, 8, 'rgba(46,70,48,0.9)'], [100, 73, 80, 5, 'rgba(176,178,164,0.9)'], [-95, 71, 45, 7, 'rgba(206,210,206,0.95)'],
    ]) blot(lon, lat, rx, ry, c, a);
    blot(-41, 73, 26, 15, 'rgba(246,249,252,1)'); blot(-41, 66, 14, 8, 'rgba(244,248,251,1)');
    ctx.fillStyle = '#f2f6f9'; ctx.fillRect(0, Y(-64), w, h);
    for (let i = 0; i < 2600; i++) { ctx.fillStyle = `rgba(${rng() < 0.5 ? '20,30,12' : '240,220,170'},${rng() * 0.09})`; ctx.fillRect(rng() * w, rng() * h, 3 + rng() * 9, 2 + rng() * 4); }
    ctx.restore();
    ctx.fillStyle = '#0c2f5c';
    for (const ring of land.LAKE_RINGS || []) { ctx.beginPath(); for (let i = 0; i < ring.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](X(ring[i] / 10), Y(ring[i + 1] / 10)); ctx.fill(); }
  }
  ctx.fillStyle = 'rgba(240,246,250,0.9)'; ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= w; x += w / 90) ctx.lineTo(x, Y(80 + 3 * Math.sin((x / w) * TAU * 5))); ctx.lineTo(w, 0); ctx.fill();
  // Cloud: bands that follow the weather, built from soft strokes, and a few turning storms.
  const puff = (x, y, r, a, sy = 0.45) => { for (const ox of [-w, 0, w]) { if (x + ox < -r * 3 || x + ox > w + r * 3) continue; ctx.save(); ctx.translate(x + ox, y); ctx.scale(1, sy); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.restore(); } };
  for (const [lat, n, slope] of [[6, 200, 0], [52, 280, 1], [-50, 340, -1], [30, 60, 0.6], [-22, 80, -0.6], [68, 90, 0.5]]) {
    let x = rng() * w, run = 0, y0 = lat;
    for (let i = 0; i < n; i++) {
      if (run <= 0) { x = rng() * w; y0 = lat + (rng() - 0.5) * 16; run = 8 + rng() * 26; }
      run--; x += w * 0.0065; y0 += slope * -0.62 + (rng() - 0.5) * 1.3;
      puff(x, Y(y0), w * (0.006 + rng() * 0.012), 0.22 + rng() * 0.34);
    }
  }
  for (const [lon, lat, s] of [[-52, 31, 1], [152, 18, 1], [-140, -42, -1], [72, -30, -1], [-22, 56, 1], [-150, 46, 1]]) for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 34; i++) { const a = (arm / 3) * TAU + i * 0.15 * -s, r = w * 0.0012 * i; puff(X(lon) + Math.cos(a) * r * 1.3, Y(lat) + Math.sin(a) * r, w * 0.0065, 0.42 * (1 - i / 40), 0.8); }
}

// Real coastlines (Natural Earth, the World Geography models' own table), fetched when an Earth is first built.
export function earthInSky({ radius = 20 } = {}) {
  const W = 2048, H = 1024;
  let canvas = null;
  const map = canvasTexture(W, H, (ctx, w, h) => { canvas = ctx; paintEarth(ctx, w, h, null); });
  import('../../models/geo/landData.js').then((land) => { if (canvas) { paintEarth(canvas, W, H, land); map.needsUpdate = true; } }).catch(() => {});
  map.wrapS = THREE.RepeatWrapping;
  const g = new THREE.Group();
  const planet = mesh(new THREE.SphereGeometry(radius, 64, 40), standard({ map, emissiveMap: map, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.3, roughness: 0.75, fog: false }));
  planet.castShadow = planet.receiveShadow = false;
  planet.rotation.set(0.2, -0.35, -0.3);
  g.add(planet);
  // Air, seen edge on: brightest right at the limb and gone a little way out.
  const glow = canvasTexture(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    const q = ctx.createRadialGradient(128, 128, 96, 128, 128, 128);
    q.addColorStop(0, 'rgba(120,185,255,0.95)'); q.addColorStop(0.14, 'rgba(120,185,255,0.9)'); q.addColorStop(0.4, 'rgba(90,150,240,0.28)'); q.addColorStop(1, 'rgba(60,110,220,0)');
    ctx.fillStyle = q; ctx.fillRect(0, 0, 256, 256);
  });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(radius * 2 * (128 / 106));
  g.add(halo);
  return g;
}

// ---------------------------------------------------------------------------
// Solar panels
// ---------------------------------------------------------------------------

// A row of framed panels on one beam, its cells looking up and toward -Z. The backs are pale and ribbed,
// since half the people looking at a panel are looking at its back.
export function solarArray({ panels = 3, width = 7, height = 5, dust = null } = {}) {
  const rig = new Rig();
  const FRAME = 0xc3c6c8;
  const span = width * panels, z = height * 0.28, tilt = -0.6;
  const place = (x, y = 0, zz = 0) => new THREE.Matrix4().makeRotationX(tilt).setPosition(x, 4.58, z).multiply(new THREE.Matrix4().makeTranslation(0, y, zz));
  rig.box('panel', span + 1, 0.3, 0.5, 0x9da1a5, [0, 0.15, -0.7], null, 0.05, { tile: 4 });
  rig.box('panel', span + 1, 0.3, 0.5, 0x9da1a5, [0, 0.15, 0.9], null, 0.05, { tile: 4 });
  for (let i = 0; i <= panels; i++) {
    const x = -span / 2 + (span * i) / panels * 0.94 + span * 0.03;
    rig.box('panel', 0.4, 0.26, 2.3, 0x9da1a5, [x, 0.16, 0.1], null, 0.05, { tile: 4 });
    rig.rod('metal', [x, 0.2, -0.6], [x, 3.7, 0.18], 0.1, FRAME, { sides: 10 });
    rig.rod('metal', [x, 0.2, 0.9], [x, 5.5, 2.95], 0.08, FRAME, { sides: 10 });
    rig.rod('metal', [x, 1.9, -0.2], [x, 2.6, 1.86], 0.05, FRAME, { sides: 8 });
  }
  for (const k of [-0.32, 0.32]) rig.add('metal', bevelBox(span - 0.2, 0.16, 0.2, 0.03), FRAME, { matrix: place(0, -0.22, k * height) });
  for (let i = 0; i < panels; i++) {
    const x = -((panels - 1) * width) / 2 + i * width;
    rig.add('metal', bevelBox(width - 0.2, 0.16, height + 0.1, 0.04), FRAME, { matrix: place(x, -0.06) });
    rig.add('back', new THREE.PlaneGeometry(width - 0.5, height - 0.2).rotateX(Math.PI / 2), 0xffffff, { matrix: place(x, -0.145), uv: 'keep' });
    rig.add('cell', new THREE.PlaneGeometry(width - 0.5, height - 0.2).rotateX(-Math.PI / 2), 0xffffff, { matrix: place(x, 0.024), uv: 'keep' });
  }
  const cells = solarTexture({ nx: 8, ny: 6 });
  const back = canvasTexture(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#dfe1e2'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#b9bdc0';
    for (let i = 1; i < 4; i++) ctx.fillRect((i * w) / 4 - 3, 0, 6, h); for (let i = 1; i < 3; i++) ctx.fillRect(0, (i * h) / 3 - 3, w, 6);
    ctx.fillStyle = '#6a6f74'; ctx.fillRect(w / 2 - 14, h / 2 - 10, 28, 20);
  });
  const panel = panelTexture({ seed: 4 });
  const red = dust === 'mars' ? { dust: { color: MARS_DUST, top: 2.4, amount: 0.6, up: 0.25 } } : {};
  return rig.group({
    metal: [{ roughness: 0.5, metalness: 0.18 }, red],
    panel: [{ map: panel, roughness: 0.7 }, red],
    // The cells give back a little of their own blue, or a panel seen from its dark side is a slab of nothing.
    cell: [{ map: cells, emissiveMap: cells, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.3, metalness: 0.1 }, { shadow: false }],
    back: [{ map: back, emissiveMap: back, emissive: 0xffffff, emissiveIntensity: 0.16, roughness: 0.8 }, { shadow: false }],
  });
}

