import * as THREE from 'three';
import { GROUND_SIZE, TERRAIN_SEGMENTS, WORLD_THEMES } from '../../config.js';
import { terrainHeightAt } from '../../SceneSetup.js';
import { lin, clamp01 } from './SpaceKit.js';

// What the Moon's and Mars's landforms know about the ground they stand on, so a crater rim meets the
// plain in the plain's own colour and a driving rover's wheels stay on the hills.

const CELL = GROUND_SIZE / TERRAIN_SEGMENTS;

/** The height of the terrain MESH, not of the formula behind it: flat triangles between 3.3ft vertices. */
export function groundAt(themeName, x, z) {
  const theme = WORLD_THEMES[themeName];
  if (!theme) return 0;
  const half = GROUND_SIZE / 2;
  const gx = (x + half) / CELL, gz = (z + half) / CELL;
  const i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j;
  const h = (a, b) => terrainHeightAt(theme, (i + a) * CELL - half, (j + b) * CELL - half);
  const h10 = h(1, 0), h01 = h(0, 1);
  return u + v <= 1
    ? h(0, 0) * (1 - u - v) + h10 * u + h01 * v
    : h(1, 1) * (u + v - 1) + h10 * (1 - v) + h01 * (1 - u);
}

/** The colour the terrain has at a height, linear, as SceneSetup paints it. */
export function groundColor(themeName, height) {
  const theme = WORLD_THEMES[themeName];
  const a = lin(theme.groundLow), b = lin(theme.groundHigh);
  const t = clamp01((Math.min(1, Math.max(-1, height / (theme.amplitude || 1)))) * 0.5 + 0.5);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * A polar sheet: `rings` x `spokes`, with `at(angle, t)` -> { r, y, color }. Smooth, wound upward, and with
 * UVs in ground tiles so the ground's own photograph lies on it at the ground's own scale.
 */
export function polarSheet({ rings, spokes, at, tile = 6.67, a0 = 0, a1 = Math.PI * 2, ox = 0, oz = 0 }) {
  const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const cols = full ? spokes : spokes + 1;
  const pos = [], col = [], uv = [], idx = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < cols; j++) {
    const a = a0 + ((a1 - a0) * j) / spokes;
    const { r, y, color } = at(a, i / rings, i, j);
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    pos.push(x, y, z); col.push(...color); uv.push((x + ox) / tile, -(z + oz) / tile);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < (full ? cols : cols - 1); j++) {
    const j2 = (j + 1) % cols;
    const a = i * cols + j, b = i * cols + j2, c = (i + 1) * cols + j, d = (i + 1) * cols + j2;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Strips of ground marking (wheel tracks) laid along paths of [x, z], sitting just clear of the terrain. */
export function drapedStrip(paths, width, height, { lift = 0.07, tile = 1.2 } = {}) {
  const pos = [], uv = [], idx = [];
  for (const path of paths) {
    let run = 0;
    const base = pos.length / 3;
    path.forEach(([x, z], i) => {
      const [ax, az] = path[Math.max(0, i - 1)], [bx, bz] = path[Math.min(path.length - 1, i + 1)];
      const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l;
      if (i) run += Math.hypot(x - path[i - 1][0], z - path[i - 1][1]);
      for (const s of [-0.5, 0.5]) {
        const px = x + nx * s * width, pz = z + nz * s * width;
        pos.push(px, height(px, pz) + lift, pz); uv.push(s + 0.5, run / tile);
      }
      if (i) { const k = base + i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const n = g.attributes.normal;
  if (n.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
