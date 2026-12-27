// The museum's own pieces, rebuilt in place: the keys and options are inside saved worlds, so each keeps
// its origin and roughly the size it always had.
import * as THREE from 'three';
import { standard, mesh, group, canvasTexture, seededRandom, relief, wrapLines } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { lathe, tube, outward } from '../../models/ModelKit.js';
import { TAU, V, ribbon, rectSegs, chamferBox, feetBox, grainTexture, marbleTexture } from './HallKit.js';
import { paintingTexture } from './Paintings.js';

export { standingFigure as sculptureFigure, portraitBust as sculptureBust } from './MuseumArt.js';

// A moulded marble pedestal.
export function museumPedestal({ height = 3, width = 2.2, depth = width, color = 0xece7db, base = 0x6d6459 } = {}) {
  const w = width / 2, d = depth / 2, h = height, low = h < 1.6;
  const foot = low ? [[0.2, 0], [0.2, 0.2], [0.12, 0.3], [0, 0.34]] : [[0.2, 0], [0.2, 0.26], [0.16, 0.34], [0.06, 0.42], [0, 0.54]];
  const head = low ? [[0, h - 0.26], [0.1, h - 0.2], [0.17, h - 0.14], [0.17, h - 0.02], [0.14, h]] : [[0, h - 0.56], [0.05, h - 0.5], [0.05, h - 0.42], [0.14, h - 0.28], [0.2, h - 0.22], [0.2, h - 0.03], [0.17, h]];
  const parts = [
    { geometry: ribbon(rectSegs(-w, w, -d, d, 0), [0, 1, 0], [...foot, [0, foot[foot.length - 1][1]]]), color: base },
    { geometry: ribbon(rectSegs(-w, w, -d, d, 0), [0, 1, 0], [[0, foot[foot.length - 1][1]], ...head]), color },
    { geometry: feetBox((w + 0.17) * 2, 0.04, (d + 0.17) * 2), color, position: [0, h - 0.02, 0] },
  ];
  if (!low) for (const [x, z, r, len] of [[0, d, 0, w], [0, -d, Math.PI, w], [w, 0, Math.PI / 2, d], [-w, 0, -Math.PI / 2, d]]) { // a raised panel on each face
    parts.push({ geometry: chamferBox(len * 2 - 0.44, h - 1.5, 0.08, 0.035), color, position: [x + Math.sin(r) * 0.01, h * 0.5, z + Math.cos(r) * 0.01], rotation: [0, r, 0] });
  }
  const g = group();
  g.add(mesh(mergeParts(parts), standard({ vertexColors: true, map: marbleTexture(41), roughness: 0.38 })));
  return g;
}

// Bronze: warm where hands and weather polish it, green in the hollows.
function patina(geometry, color, seed) {
  const n = geometry.attributes.normal, p = geometry.attributes.position, c = new Float32Array(p.count * 3);
  const A = new THREE.Color(color), G = new THREE.Color(0x5f9a86), o = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const w = Math.sin(p.getX(i) * 2.3 + seed) * Math.cos(p.getY(i) * 1.9 - seed) * Math.sin(p.getZ(i) * 2.7 + 1);
    const green = Math.max(0, Math.min(1, 0.32 - n.getY(i) * 0.45 + w * 0.5));
    o.copy(A).lerp(G, green * 0.62); o.toArray(c, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geometry;
}
const bronze = (seed) => standard({ vertexColors: true, roughness: 0.34, metalness: 0.5, emissive: 0x2a1a0c, emissiveIntensity: 0.5, ...relief('metal', { seed, repeat: 3, strength: 0.16 }) });

export function sculptureKnot({ size = 1.6, color = 0xb0793f } = {}) {
  const g = group();
  const knot = new THREE.TorusKnotGeometry(size, size * 0.3, 220, 26, 2, 3);
  knot.translate(0, size * 1.62, 0);
  g.add(mesh(patina(knot, color, 1), bronze(42)));
  g.add(mesh(lathe([[0, 0], [size * 0.98, 0], [size, 0.06], [size * 0.94, 0.16], [size * 0.86, 0.2], [size * 0.84, 0.42], [size * 0.78, 0.48], [0, 0.48]], 40), standard({ color: 0x4a4440, map: marbleTexture(43, { feet: 1 }), roughness: 0.4 })));
  return g;
}

export function sculptureRings({ radius = 3.2, color = 0xb0793f } = {}) {
  const g = group(), h = 1;
  const parts = [];
  [[0, 0, 0], [Math.PI / 2.6, 0.7, 0], [-Math.PI / 3, -0.6, 0.5]].forEach((r, i) => {
    // A ring drawn from a rounded square, so its edges catch the light all the way round.
    const R = radius * (1 - i * 0.13), sec = [];
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, c = Math.cos(a), s = Math.sin(a), q = 0.3 / (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** 0.25; sec.push(new THREE.Vector2(R + c * q, s * q * (1.05 - i * 0.12))); }
    sec.push(sec[0].clone());
    const ring = new THREE.LatheGeometry(sec.reverse(), 84);
    ring.rotateX(Math.PI / 2).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r))).translate(0, h + radius * 0.97, 0);
    parts.push({ geometry: patina(outward(ring), color, i * 2), keepColor: true });
  });
  g.add(mesh(mergeParts(parts), bronze(44)));
  const base = museumPedestal({ height: h, width: radius * 1.7, color: 0xcfc8ba });
  g.add(base);
  return g;
}

// A cluster of quartz: six-sided prisms that end in points, growing out of rock. The colour is the
// material's, so "change color" recolours the glass.
export function sculptureCrystals({ height = 4, color = 0x6fc6d9 } = {}) {
  const g = group(), rng = seededRandom(19), glass = [], k = height / 4;
  const crystal = (h, r) => {
    const pos = [], shade = [];
    const jag = Array.from({ length: 6 }, () => 0.86 + rng() * 0.28), top = Array.from({ length: 6 }, () => h * (0.7 + rng() * 0.13));
    const P = (i, y, q = 1) => { const a = (i / 6) * TAU; return [Math.cos(a) * r * jag[i % 6] * q, y, Math.sin(a) * r * jag[i % 6] * q]; };
    const tip = [r * (rng() - 0.5) * 0.35, h, r * (rng() - 0.5) * 0.35];
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6, a = P(i, -0.3, 0.82), b = P(j, -0.3, 0.82), c = P(j, top[j]), d = P(i, top[i]);
      const v = 0.72 + rng() * 0.28;
      for (const q of [a, c, b, a, d, c]) { pos.push(...q); const f = v * (0.62 + 0.38 * Math.max(0, q[1] / h)); shade.push(f, f, f); }
      for (const q of [d, tip, c]) { pos.push(...q); shade.push(1, 1, 1); }
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
    q.computeVertexNormals();
    return q;
  };
  const grow = (x, z, h, r, lx, lz) => glass.push({ geometry: crystal(h * k, r), keepColor: true, position: [x, 0.5, z], rotation: [lz, rng() * 3, -lx] });
  grow(0, 0, 3.6, 0.52, 0.03, -0.03);
  for (let i = 0; i < 13; i++) { const a = i * 2.4 + 0.4, d = 0.32 + (i / 13) * 0.62; grow(Math.cos(a) * d, Math.sin(a) * d, 2.7 - (i / 13) * 1.75 + rng() * 0.4, 0.31 - i * 0.012, Math.cos(a) * (0.16 + d * 0.42), Math.sin(a) * (0.16 + d * 0.42)); }
  const m = mesh(mergeParts(glass), standard({ vertexColors: true, color, emissive: color, emissiveIntensity: 0.34, roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.86 }));
  m.userData.isGlowMesh = true;
  g.add(m);
  const rock = new THREE.IcosahedronGeometry(1.2, 4), p = rock.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + 0.09 * Math.sin(x * 5 + 1) * Math.cos(z * 6) + 0.06 * Math.sin(y * 9 + x * 7); p.setXYZ(i, x * f * 1.06, Math.max(0, y * 0.52 * f + 0.2), z * f * 1.06); }
  rock.computeVertexNormals();
  g.add(mesh(rock, standard({ color: 0x5c5550, roughness: 0.9, ...relief('stone', { seed: 45, repeat: 3, strength: 1.2 }) })));
  return g;
}

// A standing mobile: three arms stacked on a post, each hung where its two paddles balance.
export function sculptureMobile({ height = 8, colors = ['#e0455f', '#f2a541', '#3fb37f', '#3d8bf2'] } = {}) {
  const g = group(), parts = [], INK = 0x2b2e32;
  parts.push({ geometry: lathe([[0, 0], [1.05, 0], [1.08, 0.1], [0.98, 0.2], [0.5, 0.32], [0.24, 0.6], [0.15, 1.1], [0.1, height * 0.6], [0.075, height], [0.13, height + 0.08], [0.13, height + 0.2], [0, height + 0.28]], 24), color: INK });
  const disc = (r, n) => { const s = new THREE.Shape(Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU; return new THREE.Vector2(Math.cos(a) * r * (n ? 1.25 : 1), Math.sin(a) * r * (n ? 0.72 + 0.2 * Math.cos(a) : 1)); })); const q = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 2 }); return q.translate(0, 0, -0.025); };
  [[0.97, 7, 0.62], [0.7, 5.4, 0.5], [0.45, 4, 0.42]].forEach(([f, span, r], i) => {
    const y = height * f, yaw = i * 0.9, r2 = r * 1.28, a = r * r, b = r2 * r2;
    const la = (b / (a + b)) * span, lb = (a / (a + b)) * span; // equal turning effect each side
    const at = (u, dy) => [Math.cos(yaw) * u, y + dy, -Math.sin(yaw) * u];
    parts.push({ geometry: outward(tube([at(-la, -0.36), at(-la * 0.5, -0.06), at(0, 0.06), at(lb * 0.5, -0.02), at(lb, -0.24)], [0.04, 0.055, 0.075, 0.055, 0.04], { sides: 8, steps: 18 })), color: INK });
    for (const [u, dy, rr, c] of [[-la, -0.36, r, i * 2], [lb, -0.24, r2, i * 2 + 1]]) {
      const e = at(u, dy);
      parts.push({ geometry: outward(tube([e, [e[0], e[1] - 0.55, e[2]]], 0.022, { sides: 5, steps: 1 })), color: INK });
      parts.push({ geometry: disc(rr, c % 2), color: colors[c % colors.length], position: [e[0], e[1] - 0.5 - rr * 0.8, e[2]], rotation: [0, yaw * 0.6 + (c % 3) * 0.5, 0] });
    }
  });
  g.add(mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.4 })));
  return g;
}

export function velvetRope({ length = 6, ropeColor = 0x9c1c34 } = {}) {
  const brass = [], g = group();
  for (const s of [-1, 1]) {
    brass.push({ geometry: lathe([[0, 0], [0.56, 0], [0.58, 0.06], [0.54, 0.12], [0.3, 0.2], [0.13, 0.3], [0.09, 0.5], [0.075, 2.2], [0.13, 2.26], [0.14, 2.42], [0.08, 2.5], [0.1, 2.58], [0.17, 2.7], [0.16, 2.82], [0.07, 2.94], [0, 2.96]], 24), color: 0xd0a03c, position: [(s * length) / 2, 0, 0] });
    brass.push({ geometry: new THREE.TorusGeometry(0.075, 0.025, 6, 14), color: 0xd0a03c, position: [(s * length) / 2 - s * 0.19, 2.35, 0] });
  }
  g.add(mesh(mergeParts(brass), standard({ vertexColors: true, roughness: 0.3, metalness: 0.45, emissive: 0x6a4a10, emissiveIntensity: 0.4 })));
  const pts = [];
  for (let i = 0; i <= 10; i++) { const u = (i / 10) * 2 - 1; pts.push([u * (length / 2 - 0.26), 1.62 + 0.72 * u * u, 0]); }
  const rope = outward(tube(pts, 0.095, { sides: 12, steps: 40 }));
  g.add(mesh(rope, standard({ color: ropeColor, roughness: 0.95, ...relief('weave', { seed: 46, repeat: 6, strength: 0.6 }) })));
  g.traverse((o) => { o.castShadow = false; });
  return g;
}

// ---------------------------------------------------------------------------
// Pictures
// ---------------------------------------------------------------------------

// A square run standing up, for a frame round a picture.
const uprightSegs = (w, h) => {
  const c = [[-w, -h], [w, -h], [w, h], [-w, h]], n = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  return c.map((p, i) => { const q = c[(i + 1) % 4], nn = V(n[i][0], n[i][1], 0); return { a: V(p[0], p[1], 0), b: V(q[0], q[1], 0), ma: V(Math.sign(p[0]), Math.sign(p[1]), 0), mb: V(Math.sign(q[0]), Math.sign(q[1]), 0), na: nn, nb: nn }; });
};
const GILT_FRAME = [[-0.04, 0.1], [0, 0.18], [0.05, 0.16], [0.1, 0.13], [0.17, 0.2], [0.25, 0.34], [0.31, 0.37], [0.36, 0.34], [0.38, 0.26], [0.43, 0.24], [0.44, -0.12]].reverse();
const PLAIN_FRAME = [[-0.02, 0.06], [-0.02, 0.24], [0.02, 0.28], [0.2, 0.28], [0.24, 0.24], [0.24, -0.12]].reverse();

// The label beside a picture: who works this way, what it is called, and what to look for.
export function labelTexture({ eyebrow = '', title = '', body = '', accent = '#8c6b3f', w = 900, h = 640, ground = '#fbf8f0' }) {
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = ground; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 16);
    const x = 46, W = w - 92; ctx.textBaseline = 'alphabetic';
    let y = 78;
    if (eyebrow) { let s = 34; do { ctx.font = `700 ${s}px "Trebuchet MS", sans-serif`; s--; } while (ctx.measureText(eyebrow.toUpperCase()).width > W && s > 16); ctx.fillStyle = accent; ctx.fillText(eyebrow.toUpperCase(), x, y); y += 18; }
    let t = 76, lines;
    do { ctx.font = `700 ${t}px Georgia, serif`; lines = wrapLines(ctx, title, W); t -= 2; } while (lines.length > 2 && t > 30);
    ctx.fillStyle = '#241f1a'; for (const l of lines) { y += t * 1.04; ctx.fillText(l, x, y); }
    y += 26;
    let b = 56;
    do { ctx.font = `${b}px Georgia, serif`; lines = wrapLines(ctx, body, W); b -= 1; } while (lines.length * b * 1.32 > h - y - 30 && b > 18);
    ctx.fillStyle = '#3d362e'; for (const l of lines) { y += b * 1.3; ctx.fillText(l, x, y); }
  });
}

export function framedPainting({
  style = 'destijl', width = 4.5, height = 3.4, title = 'Untitled', artistLine = 'Studio study', body = '', frameColor = 0xb08d3e, frame = 'gilt', lamp = true, label = 'right',
} = {}) {
  const g = group(), w = width / 2, h = height / 2, wood = [];
  const gold = new THREE.Color(frameColor), isGilt = frame === 'gilt';
  const edge = isGilt ? GILT_FRAME : PLAIN_FRAME, reach = isGilt ? 0.44 : 0.24;
  wood.push({ geometry: ribbon(uprightSegs(w, h), [0, 0, 1], edge), color: gold });
  if (isGilt) {
    // Leaf scrolls at the corners and the middle of each side, sunk into the hollow of the frame.
    const leaf = (x, y, r, k) => { for (let i = -2; i <= 2; i++) wood.push({ geometry: new THREE.SphereGeometry(0.1 * k, 8, 6).scale(0.7, 2.1 - Math.abs(i) * 0.35, 0.8).translate(0, 0.13 * k, 0), color: gold, position: [x, y, 0.3], rotation: [0, 0, r + i * 0.52] }); wood.push({ geometry: new THREE.SphereGeometry(0.085 * k, 10, 8), color: gold, position: [x, y, 0.36] }); };
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = sx * (w + 0.22), y = sy * (h + 0.22); leaf(x, y, Math.atan2(sx, -sy) + (sy > 0 ? Math.PI : 0) * 0, 1.15); }
    for (const [x, y] of [[0, h + 0.22], [0, -h - 0.22], [-w - 0.22, 0], [w + 0.22, 0]]) leaf(x, y, x ? Math.PI / 2 : 0, 0.8);
  }
  const back = { geometry: feetBox(width + 0.3, height + 0.3, 0.12), color: 0x2a221b, position: [0, 0, -0.06] };
  g.add(mesh(mergeParts([...wood, back]), standard({ vertexColors: true, roughness: isGilt ? 0.36 : 0.55, metalness: isGilt ? 0.42 : 0.05, emissive: gold, emissiveIntensity: isGilt ? 0.16 : 0.1 })));
  const picture = paintingTexture(style, width, height);
  g.add(mesh(new THREE.PlaneGeometry(width + 0.04, height + 0.04), standard({ map: picture, emissive: 0xffffff, emissiveMap: picture, emissiveIntensity: 0.32, roughness: 0.75, bumpMap: grainTexture(47, { feet: 0.09 }), bumpScale: 0.25 }), 0, 0, 0.085));
  if (lamp) {
    const top = h + reach, L = Math.min(2.4, width * 0.42);
    const brass = [
      { geometry: outward(tube([[0, top - 0.06, 0.12], [0, top + 0.3, 0.2], [0, top + 0.42, 0.62], [0, top + 0.28, 0.86]], 0.035, { sides: 8, steps: 14 })), color: 0xc99a3c },
      { geometry: new THREE.CylinderGeometry(0.13, 0.13, L, 14, 1, false).rotateZ(Math.PI / 2), color: 0xc99a3c, position: [0, top + 0.26, 0.9] },
    ];
    g.add(mesh(mergeParts(brass), standard({ vertexColors: true, roughness: 0.35, metalness: 0.45, emissive: 0x6a4a10, emissiveIntensity: 0.4 })));
    g.add(mesh(feetBox(L - 0.12, 0.05, 0.14), standard({ color: 0xfff2d0, emissive: 0xffe2a8, emissiveIntensity: 1.6 }), 0, top + 0.13, 0.86));
  }
  const lw = 2.9, lh = 2.1, card = labelTexture({ eyebrow: artistLine, title, body, w: 870, h: 630 });
  const [lx, ly] = label === 'below' ? [0, -h - reach - 0.35 - lh / 2] : [w + reach + 0.3 + lw / 2, -h - reach + lh / 2];
  g.add(mesh(chamferBox(lw + 0.12, lh + 0.12, 0.1, 0.03), standard({ color: 0x3a322a, roughness: 0.5 }), lx, ly, 0));
  g.add(mesh(new THREE.PlaneGeometry(lw, lh), standard({ map: card, emissive: 0xffffff, emissiveMap: card, emissiveIntensity: 0.25, roughness: 0.8 }), lx, ly, 0.055));
  g.traverse((o) => { o.castShadow = false; }); // flat on a wall, it has nothing to throw one on
  return g;
}
