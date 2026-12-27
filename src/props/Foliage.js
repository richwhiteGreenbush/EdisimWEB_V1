import * as THREE from 'three';
import { canvasTexture, seededRandom } from '../PropKit.js';
import { tintVertices, lin, mix, sstep } from '../models/ModelKit.js';

// Leaves in the mass, for the hand-built worlds' trees, hedges and giant plants.

// A near-white tile of overlapping leaves: it multiplies the vertex colour, so one tile does every green.
export function leafTexture(seed) {
  const rng = seededRandom(seed);
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#93a088'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = rng() * w, y = rng() * h, r = 7 + rng() * 6, v = Math.round(165 + (i / 900) * 62 + rng() * 28), a = rng() * 6.3;
      ctx.fillStyle = `rgb(${v},${v},${Math.round(v * 0.9)})`;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        if (x + ox < -16 || x + ox > w + 16 || y + oy < -16 || y + oy > h + 16) continue;
        ctx.save(); ctx.translate(x + ox, y + oy); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(0, -r * 0.75, r, 0); ctx.quadraticCurveTo(0, r * 0.75, -r, 0); ctx.fill(); ctx.restore();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// A mass of leaves: a ball with its own lumps and its light worked in, pale on top and dark beneath.
export function leafPuff(parts, rng, [x, y, z], r, squash, phase, deep, lit) {
  const g = new THREE.SphereGeometry(r, 18, 12);
  const p = g.attributes.position, d = lin(deep), l = lin(lit);
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i) / r, ny = p.getY(i) / r, nz = p.getZ(i) / r;
    const k = 1 + 0.13 * Math.sin(nx * 5 + phase) * Math.sin(ny * 6 - phase) + 0.09 * Math.sin(nz * 9 + phase * 2) * Math.sin(nx * 8);
    p.setXYZ(i, nx * r * k, ny * r * k * squash, nz * r * k);
  }
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(r * 1.1 + 1), uv.getY(i) * Math.max(1, r * 0.55));
  g.computeVertexNormals();
  tintVertices(g, (a, b, c, out) => { const t = sstep(b / (r * squash), -0.7, 0.9) * (0.85 + rng() * 0.15); for (let i = 0; i < 3; i++) out[i] = mix(d[i], l[i], t); });
  parts.push({ geometry: g, keepColor: true, position: [x, y, z] });
}

// Light coming THROUGH a leaf. There is no transmission in this renderer, so a leaf or petal seen from below
// is lit by the ground alone and goes nearly black; a student looking up at a giant plant sees little else.
export function backlit(geometry, gain = 1.1) {
  const n = geometry.attributes.normal, c = geometry.attributes.color;
  for (let i = 0; i < c.count; i++) {
    const k = 1 + gain * Math.max(0, -n.getY(i));
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return geometry;
}
