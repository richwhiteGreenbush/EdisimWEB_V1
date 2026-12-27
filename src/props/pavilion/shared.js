// What the Grand Pavilion is built with: the fair's own colours, lettering that fits, and a collector that
// makes one mesh of each finish, so a whole hall is a handful of draw calls.
import * as THREE from 'three';
import { standard, mesh } from '../../PropKit.js';
import { mergeParts } from '../LoftKit.js';
import { whenFontReady } from '../../trail/TrailMap.js';
import { ICONS } from '../../MenuIcons.js';

// Ivory plaster, gilding and the blue-green of old copper: what the great exhibition halls were painted.
export const FAIR = {
  ivory: 0xf4ecda, cream: 0xe6d8bb, stone: 0xcfc2a6, gold: 0xdca63c, brass: 0xb98429, copper: 0x5fae9f, deep: 0x1d5f5d,
  ink: 0x22303f, rose: 0xd1495b, navy: 0x24365a, white: 0xfbf8f0, night: 0x16202e, lawn: 0x5f9c3f, hedge: 0x3e7a35, bulb: 0xffe9b0,
};
export const FONT = '"Fredoka", "Trebuchet MS", "Helvetica Neue", sans-serif';
export const TAU = Math.PI * 2;

/** Collects parts by finish and makes one mesh of each. `glow` is unlit, so every lamp keeps its own colour. */
export class Works {
  constructor() { this.sets = {}; }
  add(finish, geometry, color, position = null, rotation = null, extra = null) {
    (this.sets[finish] ||= []).push({ geometry, color, position, rotation, ...extra });
    return this;
  }
  // The finish that casts a shadow is listed: a shadow costs a second draw of everything in it.
  into(g, { shadows = ['plaster', 'metal'], params = {} } = {}) {
    const FINISH = {
      plaster: { roughness: 0.62, metalness: 0 },
      metal: { roughness: 0.36, metalness: 0.38 },
      paint: { roughness: 0.7, metalness: 0 },
      cloth: { roughness: 0.9, metalness: 0, side: THREE.DoubleSide },
      leaf: { roughness: 0.92, metalness: 0 },
    };
    const made = {};
    for (const [finish, parts] of Object.entries(this.sets)) {
      if (finish === 'glow') {
        made.glow = new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ vertexColors: true }));
      } else {
        const m = mesh(mergeParts(parts), standard({ vertexColors: true, ...FINISH[finish], ...params[finish] }));
        m.castShadow = shadows.includes(finish);
        made[finish] = m;
      }
      g.add(made[finish]);
    }
    return made;
  }
}

/** Scenery: a click goes through to the ground, since there is nothing here to program. */
export const scenery = (g) => { g.traverse((o) => { if (o.isMesh) o.raycast = () => {}; }); return g; };

export function fit(ctx, text, max, size, weight = 700) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (s > 12 && ctx.measureText(text).width > max);
  return s;
}

/** Words that shrink until every line fits the box; returns the lines and the size they came to. */
export function fitLines(ctx, text, w, h, size, { weight = 600, leading = 1.24, min = 16 } = {}) {
  for (let s = size; ; s -= 2) {
    ctx.font = `${weight} ${s}px ${FONT}`;
    const lines = [];
    let line = '';
    for (const word of String(text).split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > w) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
    if (s <= min || (lines.length * s * leading <= h && lines.every((l) => ctx.measureText(l).width <= w))) return { lines, size: s, leading: s * leading };
  }
}

export function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A painted canvas that is painted again when the web font (or a picture it asked for) arrives. */
export function painted(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const draw = () => { ctx.save(); ctx.clearRect(0, 0, w, h); paint(ctx, w, h, again); ctx.restore(); texture.needsUpdate = true; };
  const again = () => draw();
  draw();
  whenFontReady(draw);
  return texture;
}

/** A sign's face: it has to read in shade and in full sun, so it carries most of its own light. */
export function signFace(geometry, texture, glow = 0.5) {
  const m = new THREE.Mesh(geometry, standard({ map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.6 }));
  m.receiveShadow = false;
  return m;
}

// The menu's own pictures, so that a sign shows the very button a student is about to press. An <img> of an
// SVG loads a moment later: `again` paints the sign once more when it has.
const pictures = new Map();
export function drawIcon(ctx, name, x, y, size, again) {
  let entry = pictures.get(name);
  if (!entry && ICONS[name] && typeof Image !== 'undefined') {
    entry = { image: new Image(), ready: false, waiting: [] };
    pictures.set(name, entry);
    entry.image.onload = () => { entry.ready = true; entry.waiting.splice(0).forEach((f) => f()); };
    const svg = ICONS[name].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" ');
    entry.image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
  if (entry?.ready) ctx.drawImage(entry.image, x, y, size, size);
  else if (entry && again) entry.waiting.push(again);
}

/** The points of a round-topped arch, from its left foot over to its right one. */
export function archLine(half, spring, n = 28) {
  const pts = [[-half, 0], [-half, spring]];
  for (let i = 1; i < n; i++) { const a = Math.PI * (1 - i / n); pts.push([Math.cos(a) * half, spring + Math.sin(a) * half]); }
  pts.push([half, spring], [half, 0]);
  return pts;
}

/** That arch as a THREE shape, for a surface that fills it or a hole that makes it. */
export function archShape(half, spring, { foot = 0, n = 28 } = {}) {
  const s = new THREE.Shape();
  s.moveTo(-half, foot);
  s.lineTo(half, foot); s.lineTo(half, spring);
  for (let i = 1; i < n; i++) { const a = (Math.PI * i) / n; s.lineTo(Math.cos(a) * half, spring + Math.sin(a) * half); }
  s.lineTo(-half, spring);
  s.closePath();
  return s;
}
