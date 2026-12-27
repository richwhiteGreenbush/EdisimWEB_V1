// THE GLOWING PORTAL (per Rich, 2026-12-27): an arch a student WALKS THROUGH into another world.
//
// The travelling is not done here. The builder stamps `userData.portalGate` on what it returns, and
// src/portals/Portals.js watches the student's own position against every gate in the world. That is the
// `world-portal` billboard's split, and for its reason: a gate is then an ordinary record that saves,
// exports, shares and runs in HiFi with nothing added. The key and every option below are PERSISTED.
//
//   world    a PRESET_WORLDS key, or '@worlds' for the World Database panel
//   title    what is written over it
//   picture  which picture shows inside (public/portals/<picture>.jpg); the world's own by default
//   from     the world this gate stands in, so the Pavilion can let the student out of the matching portal
//   accent   the colour of its enamel, its light and the glow on the floor
//
// The picture inside is the real world, photographed by tools/portal-pictures.mjs. Until it has loaded, or
// if it never does, the arch is full of the accent colour, which is still a glowing portal.
import * as THREE from 'three';
import { group, standard, mesh, seededRandom } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { reducedMotion } from '../../Settings.js';
import { FAIR, FONT, TAU, Works, archLine, archShape, painted, signFace, fit, rounded } from './shared.js';

export const GATE = { half: 4.2, spring: 6.4, height: 10.6 };
const { half, spring, height } = GATE;

// One decoded picture is shared by every gate that shows it; each gate still owns its own texture, because
// removing an object disposes its map outright.
const photos = new Map();
function photo(key) {
  if (!photos.has(key)) {
    photos.set(key, new Promise((done) => {
      if (typeof Image === 'undefined') return;
      const image = new Image();
      image.onload = () => done(image);
      image.onerror = () => console.warn(`No picture for the portal to "${key}": it shows its colour instead.`);
      image.src = `portals/${encodeURIComponent(key)}.jpg`;
    }));
  }
  return photos.get(key);
}

const css = (color) => `#${new THREE.Color(color).getHexString()}`;

function window_(key, accent) {
  const W = 420, H = 530;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const tint = new THREE.Color(accent);
  const pale = css(tint.clone().lerp(new THREE.Color(0xffffff), 0.72)), dark = css(tint.clone().multiplyScalar(0.35));
  const paint = (image) => {
    const g = ctx.createRadialGradient(W / 2, H * 0.52, 10, W / 2, H * 0.52, H * 0.62);
    g.addColorStop(0, pale); g.addColorStop(0.55, css(tint)); g.addColorStop(1, dark);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (image) {
      const s = Math.max(W / image.width, H / image.height), w = image.width * s, h = image.height * s;
      ctx.drawImage(image, (W - w) / 2, (H - h) / 2, w, h);
      // The edge of the picture dissolves into the portal's own colour.
      const v = ctx.createRadialGradient(W / 2, H * 0.53, H * 0.2, W / 2, H * 0.53, H * 0.6);
      const c = [tint.clone().convertLinearToSRGB()].map((k) => [k.r, k.g, k.b].map((n) => Math.round(n * 255)).join(','))[0];
      v.addColorStop(0, `rgba(${c},0)`); v.addColorStop(0.55, `rgba(${c},0.12)`); v.addColorStop(1, `rgba(${c},0.92)`);
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    }
  };
  paint(null);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  photo(key).then((image) => { paint(image); texture.needsUpdate = true; });
  return texture;
}

export function walkPortal({ world = 'park', title = 'ANOTHER WORLD', subtitle = 'Walk in!', picture = null, accent = '#3da35d', number = null, plain = false, from = null } = {}) {
  const g = group();
  const K = new Works();
  const tint = new THREE.Color(accent);
  const line = archLine(half, spring);

  // --- the arch: ivory outside, the world's own enamel inside, gilt rolls where they meet ---------------
  const band = (inner, outer, depth, finish, color, z = 0) => {
    // Open right down to the floor, so it is an arch and not a frame with a sill.
    const pts = [...archLine(outer, spring), ...archLine(inner, spring).reverse()].map(([x, y]) => new THREE.Vector2(x, y));
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth, bevelEnabled: false });
    geometry.translate(0, 0, z - depth / 2);
    K.add(finish, geometry, color);
  };
  band(half + 0.55, half + 1.7, 1.5, 'plaster', plain ? FAIR.stone : FAIR.ivory);
  band(half, half + 0.62, 1.86, 'plaster', tint);
  const roll = (r, radius, color, z, finish = 'metal') => {
    const curve = new THREE.CurvePath();
    const pts = archLine(r, spring, 40).map(([x, y]) => new THREE.Vector3(x, y, z));
    for (let i = 1; i < pts.length; i++) curve.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    K.add(finish, new THREE.TubeGeometry(curve, 44, radius, 5, false), color);
  };
  for (const z of [-0.8, 0.8]) roll(half + 1.7, 0.17, FAIR.gold, z);
  for (const z of [-0.93, 0.93]) roll(half + 0.6, 0.1, FAIR.gold, z);
  for (const side of [-1, 1]) {
    K.add('plaster', new THREE.BoxGeometry(2.5, 1.1, 2.3), plain ? FAIR.stone : FAIR.cream, [side * (half + 0.95), 0.55, 0]);
    K.add('metal', new THREE.BoxGeometry(2.62, 0.16, 2.42), FAIR.gold, [side * (half + 0.95), 1.14, 0]);
  }
  // The lit edge, and the lamps that run round it.
  for (const z of [-0.96, 0.96]) roll(half + 0.06, 0.085, tint.clone().lerp(new THREE.Color(0xffffff), 0.55), z, 'glow');
  const lamps = [];
  const path = new THREE.CurvePath();
  { const pts = archLine(half + 1.14, spring, 40).map(([x, y]) => new THREE.Vector3(x, y, 0)); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i])); }
  const LAMPS = 27;
  for (let i = 0; i < LAMPS; i++) {
    const p = path.getPointAt((i + 0.5) / LAMPS);
    if (p.y < 1.4) continue;
    lamps.push(p);
    K.add('glow', new THREE.OctahedronGeometry(0.19, 1), FAIR.bulb, [p.x, p.y, 0.8]);
  }
  // It is often seen with the sun behind it, so the arch carries a little light of its own.
  K.into(g, { shadows: ['plaster'], params: { plaster: { emissive: 0xfff0d8, emissiveIntensity: 0.16 } } });

  // --- the name -------------------------------------------------------------------------------------------
  const sw = 10.6, sh = 2.5, sy = height + 1.7 + sh / 2 - 0.62;
  const face = painted(1060, 250, (ctx, w, h) => {
    ctx.fillStyle = css(FAIR.night); rounded(ctx, 4, 4, w - 8, h - 8, 44); ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = css(FAIR.gold); rounded(ctx, 14, 14, w - 28, h - 28, 36); ctx.stroke();
    ctx.textBaseline = 'middle';
    let left = 48;
    if (number != null) {
      ctx.fillStyle = css(tint); ctx.beginPath(); ctx.arc(122, h / 2, 78, 0, TAU); ctx.fill();
      ctx.lineWidth = 9; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = `700 ${String(number).length > 1 ? 88 : 108}px ${FONT}`; ctx.fillText(String(number), 122, h / 2 + 6);
      left = 222;
    }
    const room = w - left - 48, mid = left + room / 2;
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff3cf';
    fit(ctx, title, room, 104); ctx.fillText(title, mid, subtitle ? h * 0.4 : h * 0.53);
    if (subtitle) {
      ctx.fillStyle = css(tint.clone().lerp(new THREE.Color(0xffffff), 0.62));
      fit(ctx, subtitle, room, 54, 600); ctx.fillText(subtitle, mid, h * 0.75);
    }
  });
  const board = [new THREE.PlaneGeometry(sw, sh).translate(0, sy, 1.13), new THREE.PlaneGeometry(sw, sh).rotateY(Math.PI).translate(0, sy, -1.13)];
  g.add(signFace(mergeParts(board.map((geometry) => ({ geometry, color: 0xffffff }))), face, 0.62));
  const back = new Works();
  back.add('metal', new THREE.BoxGeometry(sw - 0.5, sh - 0.5, 2.2), FAIR.brass, [0, sy, 0]);
  back.into(g, { shadows: [] });

  // --- the way through -----------------------------------------------------------------------------------
  const pane = new THREE.ShapeGeometry(archShape(half + 0.02, spring), 1);
  { const p = pane.attributes.position, uv = pane.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * half) + 0.5, p.getY(i) / height); }
  const view = new THREE.Mesh(pane, new THREE.MeshBasicMaterial({ map: window_(picture || world.replace('@', ''), accent), side: THREE.DoubleSide, toneMapped: false }));
  g.add(view);

  // The light on it: ONE additive mesh holding a slow whirl over the picture, sparks drifting round the arch
  // and the glow on the floor. Its colours and positions are rewritten each frame, which HiFi mirrors; a
  // turning texture would need a disc wider than the arch, or UVs that HiFi does not follow.
  const COLS = 44, ROWS = 8, cy = 5.2;
  const pos = [], index = [];
  const edge = (a) => { // how far it is to the arch from its middle, along bearing a
    const c = Math.cos(a), s = Math.sin(a);
    let r = Math.abs(c) > 1e-4 ? half / Math.abs(c) : 99;
    if (s < 0) r = Math.min(r, cy / -s);
    if (s > 0 && cy + s * r > spring) { const b = s * (cy - spring); r = -b + Math.sqrt(b * b - ((cy - spring) ** 2 - half * half)); }
    return r;
  };
  for (const z of [0.12, -0.12]) for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
    const a = (i / COLS) * TAU, r = edge(a) * (j / ROWS);
    pos.push(Math.cos(a) * r, cy + Math.sin(a) * r, z);
  }
  const RING = (COLS + 1) * (ROWS + 1);
  for (const side of [0, 1]) for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const a = side * RING + j * (COLS + 1) + i, b = a + 1, c = a + COLS + 1, d = c + 1;
    if (side) index.push(a, b, c, b, d, c); else index.push(a, c, b, b, c, d);
  }
  const floorAt = pos.length / 3;
  pos.push(0, 0.16, 0.6);
  for (let j = 1; j <= 3; j++) for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; pos.push(Math.cos(a) * 6.4 * (j / 3), 0.16, 0.6 + Math.sin(a) * 8 * (j / 3)); }
  for (let i = 0; i < 24; i++) index.push(floorAt, floorAt + 2 + i, floorAt + 1 + i);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 24; i++) { const a = floorAt + 1 + j * 25 + i; index.push(a, a + 1, a + 25, a + 1, a + 26, a + 25); }
  const sparkAt = pos.length / 3, SPARKS = 30;
  const rng = seededRandom(String(world).length * 7 + 3);
  const sparks = [];
  for (let i = 0; i < SPARKS; i++) {
    sparks.push({ t: rng(), v: 0.018 + rng() * 0.03, out: -0.5 + rng() * 2.4, z: 0.9 + rng() * 1.5, size: 0.13 + rng() * 0.2, phase: rng() * TAU });
    const o = pos.length / 3;
    for (let k = 0; k < 9; k++) pos.push(0, 0, 0);
    for (let k = 0; k < 8; k++) index.push(o, o + 1 + k, o + 1 + ((k + 1) % 8));
  }
  const light = new THREE.BufferGeometry();
  const P = new THREE.BufferAttribute(new Float32Array(pos), 3), C = new THREE.BufferAttribute(new Float32Array(pos.length), 3);
  P.setUsage(THREE.DynamicDrawUsage); C.setUsage(THREE.DynamicDrawUsage);
  light.setAttribute('position', P); light.setAttribute('color', C);
  light.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  light.setIndex(index);
  light.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 5, 2), 11);
  light.boundingBox = new THREE.Box3(new THREE.Vector3(-6, 0, -1), new THREE.Vector3(6, 13, 3));
  const shine = new THREE.Mesh(light, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  shine.raycast = () => {};
  g.add(shine);

  const hot = tint.clone().lerp(new THREE.Color(0xffffff), 0.45);
  const p3 = new THREE.Vector3();
  let clock = rng() * 40, wake = 0;
  const paintLight = () => {
    const c = C.array, q = P.array;
    for (let side = 0; side < 2; side++) for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
      const o = (side * RING + j * (COLS + 1) + i) * 3, r = j / ROWS, a = (i / COLS) * TAU;
      // Two arms winding in, and a rim that is always lit. The middle stays clear, so the world shows.
      const arm = 0.5 + 0.5 * Math.sin(a * 2 + r * 6.5 - clock * 1.5), arm2 = 0.5 + 0.5 * Math.sin(a * 5 - r * 4 + clock * 0.9);
      const k = r * r * (0.05 + 0.24 * arm * arm * (0.6 + 0.4 * arm2) * (1 + wake * 0.6)) + 0.4 * Math.pow(r, 7);
      c[o] = hot.r * k; c[o + 1] = hot.g * k; c[o + 2] = hot.b * k;
    }
    const pulse = 0.26 + 0.05 * Math.sin(clock * 1.7) + wake * 0.16;
    for (let j = 0; j <= 3; j++) for (let i = 0; i <= (j ? 24 : 0); i++) {
      const o = (floorAt + (j ? 1 + (j - 1) * 25 + i : 0)) * 3, k = pulse * (1 - j / 3) ** 1.3;
      c[o] = tint.r * k; c[o + 1] = tint.g * k; c[o + 2] = tint.b * k;
    }
    sparks.forEach((s, n) => {
      path.getPointAt((s.t + clock * s.v) % 1, p3);
      const cx = p3.x, y = p3.y, l = Math.hypot(cx, y - cy) || 1;
      const x0 = cx + (cx / l) * s.out, y0 = y + ((y - cy) / l) * s.out + 0.3 * Math.sin(clock * 0.8 + s.phase), z0 = s.z + 0.4 * Math.sin(clock * 0.6 + s.phase * 2);
      const on = 0.35 + 0.65 * Math.max(0, Math.sin(clock * 2.1 + s.phase)) ** 2;
      const o = sparkAt + n * 9, spin = clock * 0.5 + s.phase;
      for (let k = 0; k < 9; k++) {
        const a = spin + (k * Math.PI) / 4, r = k === 0 ? 0 : (k % 2 ? s.size : s.size * 0.2) * (0.7 + 0.5 * on), i3 = (o + k) * 3;
        q[i3] = x0 + Math.cos(a) * r; q[i3 + 1] = Math.max(0.2, y0 + Math.sin(a) * r); q[i3 + 2] = z0;
        const b = k === 0 ? on : 0; c[i3] = hot.r * b + b * 0.3; c[i3 + 1] = hot.g * b + b * 0.3; c[i3 + 2] = hot.b * b + b * 0.3;
      }
    });
    P.needsUpdate = true; C.needsUpdate = true;
  };
  paintLight();
  let skip = 0;
  g.userData.tick = { update: (dt, camera) => {
    if (reducedMotion()) return;
    let far = 0;
    if (camera) {
      far = Math.hypot(camera.position.x - g.position.x, camera.position.z - g.position.z);
      wake += ((far < 22 ? 1 - far / 22 : 0) - wake) * Math.min(1, dt * 3);
    }
    clock += dt * (1 + wake * 0.9);
    // Further off it is a small glow, and every third frame is enough.
    if (far > 60 && (skip = (skip + 1) % 3)) return;
    paintLight();
  } };

  g.userData.portalWorld = world; // the click, as on the billboards
  g.userData.portalGate = { world, title, accent, half, height, picture: picture || world.replace('@', ''), from };
  return g;
}
