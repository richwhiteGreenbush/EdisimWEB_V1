import * as THREE from 'three';
import { put } from './LoftKit.js';
import { plate, opening, archTrim, standAt, prismoid } from './Masonry.js';

// Gothic, in pieces: the pinnacle, the open gable, the traceried window and the pierced parapet that
// Cologne Cathedral and the Palace of Westminster are both built from, each in its own colour of stone.
//
// Every piece is placed by azimuth (0 faces +Z) and distance out from an axis at (cx, cz), like
// Masonry.js's `standAt`, and everything stands proud of a solid wall.

const bud = (r) => new THREE.OctahedronGeometry(r, 0);

export function gothic({ stone, lit, pale, deep }) {
  // A slender shaft with a steep spirelet, crocketed up its edges. There are hundreds of these on a
  // great church and they are most of its bristling outline.
  function pinnacle(parts, x, y, z, width, height, color = stone, tip = lit) {
    const w = width / 2, foot = height * 0.4;
    put(parts, prismoid(w, w * 0.94, foot), color, [x, y, z]);
    put(parts, prismoid(w * 1.25, w * 1.25, height * 0.03), lit, [x, y + foot, z]);
    for (let i = 0; i < 4; i++) put(parts, standAt(plate([[-w, 0], [w, 0], [0, w * 2.4]], w * 0.3), i * Math.PI / 2, w, y + foot, x, z), lit);
    put(parts, prismoid(w * 0.85, w * 0.05, height * 0.6), color, [x, y + foot, z]);
    for (let i = 0; i < 3; i++) {
      const t = 0.28 + i * 0.22, r = w * 0.85 * (1 - t) * 1.45;
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; put(parts, bud(w * 0.24), lit, [x + Math.sin(a) * r, y + foot + height * 0.6 * t, z + Math.cos(a) * r]); }
    }
    put(parts, bud(w * 0.42), tip, [x, y + height * 0.985, z]);
  }

  /** The open stone gable set over an arch: two raking bars, buds up them and a flower on the point. */
  function wimperg(parts, w, h, azimuth, out, y, cx, cz, x = 0, thick = 0.5) {
    const l = Math.hypot(w / 2, h), turn = Math.atan2(h, w / 2);
    for (const s of [-1, 1]) {
      put(parts, standAt(new THREE.BoxGeometry(l, w * 0.07, thick).rotateZ(-s * turn).translate(s * w / 4, h / 2, 0), azimuth, out, y, cx, cz, x), lit);
      for (let i = 1; i < 4; i++) put(parts, standAt(bud(w * 0.06).translate(s * (w / 2) * (1 - i / 4) + s * w * 0.05, h * i / 4, 0), azimuth, out, y, cx, cz, x), lit);
    }
    put(parts, standAt(bud(w * 0.1).scale(1, 1.7, 1).translate(0, h + w * 0.08, 0), azimuth, out, y, cx, cz, x), pale);
  }

  /**
   * A tall window: glass, the moulding round it, its lights with arches of their own and a round eye
   * above. The pane's UVs run 0 to 1, for a stained-glass map. `open` paints the pane dark instead.
   */
  function tracery(parts, glass, { w, h, azimuth, out, y, cx = 0, cz = 0, x = 0, gable = 0, open = false, lights = 2, thick = 0.55, rise = w * 0.95, bars = 0, eye = true }) {
    const o = { w, h, rise };
    const pane = new THREE.ShapeGeometry(new THREE.Shape(opening(o, 8).map(([a, b]) => new THREE.Vector2(a, b)))), uv = pane.attributes.uv, p = pane.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / (h + rise));
    if (open) put(parts, standAt(pane, azimuth, out + 0.03, y, cx, cz, x), deep);
    else put(glass, standAt(pane, azimuth, out + 0.03, y, cx, cz, x), 0xffffff);
    put(parts, standAt(archTrim(o, w * 0.11, thick, { n: 8 }), azimuth, out + thick * 0.4, y, cx, cz, x), lit);
    put(parts, standAt(new THREE.BoxGeometry(w * 1.35, w * 0.09, thick * 1.6), azimuth, out + thick * 0.5, y, cx, cz, x), pale);
    const lw = w / lights;
    for (let i = 0; i < lights; i++) put(parts, standAt(archTrim({ x: (i - (lights - 1) / 2) * lw, w: lw * 0.84, h: h * 0.86, rise: lw * 0.8 }, lw * 0.08, thick * 0.6, { n: 6 }), azimuth, out + 0.12, y, cx, cz, x), stone);
    for (let i = 1; i <= bars; i++) put(parts, standAt(new THREE.BoxGeometry(w, w * 0.05, thick * 0.6), azimuth, out + 0.12, y + h * i / (bars + 1), cx, cz, x), stone);
    if (eye) put(parts, standAt(new THREE.TorusGeometry(w * 0.2, w * 0.045, 5, 14).translate(0, h + rise * 0.36, 0), azimuth, out + 0.14, y, cx, cz, x), stone);
    if (gable) wimperg(parts, w * 1.5, gable, azimuth, out + thick * 0.6, y + h + rise * 0.55, cx, cz, x);
  }

  /** A pierced parapet along a wall top. */
  function balustrade(parts, length, azimuth, out, y, cx, cz, h = 1.8) {
    const n = Math.max(2, Math.round(length / 1.7)), w = length / n;
    for (let i = 0; i < n; i++) put(parts, standAt(archTrim({ w: w * 0.7, h: h * 0.45, rise: w * 0.4 }, w * 0.15, 0.35, { n: 4 }), azimuth, out, y, cx, cz, (i - (n - 1) / 2) * w), stone);
    put(parts, standAt(new THREE.BoxGeometry(length, h * 0.16, 0.7), azimuth, out, y + h, cx, cz), lit);
    put(parts, standAt(new THREE.BoxGeometry(length, h * 0.2, 0.9), azimuth, out, y, cx, cz), lit);
  }
  return { pinnacle, wimperg, tracery, balustrade, bud };
}
