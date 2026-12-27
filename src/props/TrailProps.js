import * as THREE from 'three';
import { standard, mesh, group, mergedMesh, relief, seededRandom } from '../PropKit.js';
import { drawTrailMap, whenFontReady, stopColor } from '../trail/TrailMap.js';

// THE TRAIL: how a student finds their way round any world (per Rich, 2026-12-27).
//
//   trail-map    the board at the entrance. Click a number on it and you go there.
//   trail-stop   a numbered post at each place on the trail. Click it to go there, or on to the next one.
//   trail-path   the path that joins them.
//
// A world's layout states its trail once (see `expandTrail` in worlds/kit.js) and these three are made
// from it. The travelling is not done here: the builders only stamp `userData.trailSpots` and
// `userData.trailStop`, which ObjectMenu hands to trail/Trail.js, the way a world portal works. Those two
// cannot therefore be opened in the object menu, which is the right trade for a signpost.

const INK = 0x1e2a3a;
const FONT = '"Fredoka", "Trebuchet MS", "Helvetica Neue", sans-serif';

// A canvas that can be painted again when the web font arrives.
function paintedTexture(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  paint(ctx, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  whenFontReady(() => { ctx.clearRect(0, 0, w, h); paint(ctx, w, h); texture.needsUpdate = true; });
  return texture;
}

// Signs are read in every light there is, from the Moon at noon to the sea floor, so each carries its own.
function signFace(texture) {
  return standard({ map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.75 });
}

const POSTS = {
  timber: { color: 0x7a5433, cap: 0x5c3d24, params: () => ({ roughness: 0.85, ...relief('wood', { seed: 31, repeat: 3 }) }) },
  metal: { color: 0x3a434f, cap: 0x2a323c, params: () => ({ roughness: 0.5, metalness: 0.4, ...relief('metal', { seed: 32, repeat: 3 }) }) },
  white: { color: 0xe6e9ec, cap: 0xb9c0c8, params: () => ({ roughness: 0.45, metalness: 0.15 }) },
};

export function trailMap({ title = '', stops = [], path = [], you = [0, 0], yaw = 0, features = [], ground, posts = 'timber', width = 7.4, quiet = false } = {}) {
  // Nothing to see: the record is there for trail/Trail.js to read, and the Map control does the rest.
  if (quiet) return group();
  const post = POSTS[posts] || POSTS.timber;
  const height = width * 0.7;
  const base = 2.1;
  const g = group();
  const parts = [];
  const add = (geometry, color, position, rotation) => parts.push({ geometry, color, position, rotation });
  const inset = width / 2 + 0.28;
  for (const side of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.17, 0.2, base + height + 0.7, 14), post.color, [side * inset, (base + height + 0.7) / 2, 0]);
    add(new THREE.CylinderGeometry(0.34, 0.4, 0.22, 16), post.cap, [side * inset, 0.11, 0]);
  }
  // The frame, a rail under it, and a little pitched roof that keeps the rain off and says "park map".
  add(new THREE.BoxGeometry(width + 0.42, height + 0.42, 0.16), post.cap, [0, base + height / 2, -0.06]);
  const top = base + height + 0.62;
  const run = 0.95, pitch = 0.42;
  for (const side of [-1, 1]) {
    add(new THREE.BoxGeometry(width + 1.5, 0.12, run / Math.cos(pitch) + 0.1), post.cap, [0, top + 0.2, side * run * 0.46], [side * pitch, 0, 0]);
  }
  add(new THREE.CylinderGeometry(0.1, 0.1, width + 1.56, 10), post.color, [0, top + 0.42, 0], [0, 0, Math.PI / 2]);
  g.add(mergedMesh(parts, post.params()));

  const spots = [];
  let radius = 0.03;
  const texture = paintedTexture(1500, Math.round(1500 * (height / width)), (ctx, w, h) => {
    const drawn = drawTrailMap(ctx, w, h, { title, stops, path, you, yaw, features, ...(ground ? { ground } : {}) });
    spots.length = 0;
    spots.push(...drawn.spots);
    radius = drawn.radius;
  });
  const face = mesh(new THREE.PlaneGeometry(width, height), signFace(texture), 0, base + height / 2, 0.03);
  face.castShadow = false;
  // Read off the hit's own uv (which runs from the BOTTOM left) by ObjectMenu.
  face.userData.trailSpots = { spots, aspect: height / width, get radius() { return radius; } };
  g.add(face);
  g.userData.trailMap = true;
  return g;
}

export function trailStop({ number = 1, title = '', icon = '', next = '', color, posts = 'timber', view } = {}) {
  const post = POSTS[posts] || POSTS.timber;
  const tint = stopColor(number, color);
  const g = group();
  const parts = [];
  const add = (geometry, c, position, rotation) => parts.push({ geometry, color: c, position, rotation });
  const discY = 7.35, R = 0.86;
  add(new THREE.CylinderGeometry(0.13, 0.17, discY - R * 0.5, 14), post.color, [0, (discY - R * 0.5) / 2, 0]);
  add(new THREE.CylinderGeometry(0.36, 0.44, 0.2, 18), post.cap, [0, 0.1, 0]);
  add(new THREE.CylinderGeometry(R + 0.1, R + 0.1, 0.24, 40), INK, [0, discY, 0], [Math.PI / 2, 0, 0]);
  add(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.32, 40), new THREE.Color(tint), [0, discY, 0], [Math.PI / 2, 0, 0]);
  const plateW = 3.3, plateY = 5.5, plateH = 1.65; // the plate's canvas is 2 : 1
  // Thicker than the post, or the pole stands in front of its own writing.
  add(new THREE.BoxGeometry(plateW + 0.16, plateH + 0.16, 0.42), INK, [0, plateY, 0]);
  g.add(mergedMesh(parts, post.params()));

  // Disc and plate share one canvas, and both faces of the post share it too: two draw calls a stop.
  const W = 768, H = 1024;
  const texture = paintedTexture(W, H, (ctx) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, W, 640);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 26;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(W / 2, 320, 282, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `700 ${String(number).length > 1 ? 330 : 420}px ${FONT}`;
    ctx.fillText(String(number), W / 2, 342);
    const fit = (text, size, y, max, weight, fill) => {
      let s = size;
      do { ctx.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (s > 14 && ctx.measureText(text).width > max);
      ctx.fillStyle = fill;
      ctx.fillText(text, W / 2, y);
    };
    const nameH = next ? 214 : 384;
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 640, W, 384);
    fit(icon ? `${icon} ${title}` : title, next ? 104 : 150, 640 + nameH / 2 + 6, W * 0.92, 700, '#1e2a3a');
    if (next) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 640 + nameH, W, 384 - nameH);
      fit(`Next: ${next} ▶`, 74, 640 + nameH + (384 - nameH) / 2 + 4, W * 0.92, 600, '#ffffff');
    }
  });
  const disc = new THREE.CircleGeometry(R, 40);
  const plate = new THREE.PlaneGeometry(plateW, plateH);
  // Texture space: the disc in the top 640 of 1024, the plate in the bottom 384.
  const uv = (geometry, u0, v0, u1, v1) => {
    const a = geometry.attributes.uv;
    for (let i = 0; i < a.count; i++) a.setXY(i, u0 + a.getX(i) * (u1 - u0), v0 + a.getY(i) * (v1 - v0));
    return geometry;
  };
  const inset = (W - 640) / 2 / W;
  uv(disc, inset, 384 / 1024, 1 - inset, 1);
  uv(plate, 0, 0, 1, 384 / 1024);
  const faces = [];
  for (const back of [false, true]) {
    for (const [geometry, y, z] of [[disc, discY, 0.17], [plate, plateY, 0.22]]) {
      const copy = geometry.clone();
      if (back) copy.rotateY(Math.PI);
      copy.translate(0, y, back ? -z : z);
      faces.push({ geometry: copy, color: 0xffffff });
    }
  }
  const face = mergedMesh(faces, { map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.7 });
  face.castShadow = false;
  g.add(face);
  g.userData.trailStop = { number, title, view };
  return g;
}

// ---------------------------------------------------------------------------
// The path
// ---------------------------------------------------------------------------

const lin = (hex) => new THREE.Color(hex);

// Each surface is one near-white tile (it carries the pattern) times a colour. `tile` is feet across the tile.
const SURFACES = {
  gravel: { color: 0xcbb48c, tile: 4, edge: 'stones', stone: 0x9a9184, paint: 'grit' },
  pavers: { color: 0xc9bfae, tile: 4, edge: 'kerb', stone: 0xa39a8a, paint: 'pavers' },
  flagstone: { color: 0xb9ab97, tile: 6, edge: 'stones', stone: 0x8d8375, paint: 'flags' },
  boards: { color: 0xa5764a, tile: 4, edge: 'rails', stone: 0x6b4a2c, paint: 'boards' },
  soil: { color: 0xa07a50, tile: 5, edge: 'stones', stone: 0x7c6a55, paint: 'grit' },
  sand: { color: 0xf0dfb8, tile: 5, edge: 'stones', stone: 0xd9c8b2, paint: 'ripples' },
  regolith: { color: 0x8d8a84, tile: 3, edge: 'berm', stone: 0x6f6c67, paint: 'tread' },
  marsdust: { color: 0xc77a4c, tile: 3, edge: 'stones', stone: 0x7d4630, paint: 'tread' },
  carpet: { color: 0xa32638, tile: 3, edge: 'trim', stone: 0xd9b25a, paint: 'weave' },
  snow: { color: 0xdfe8f2, tile: 5, edge: 'berm', stone: 0xf4f8fc, paint: 'grit' },
  glow: { color: 0x2b3550, tile: 4, edge: 'glow', stone: 0x58d6ff, paint: 'pavers' },
};
export const PATH_SURFACES = Object.keys(SURFACES);

function surfaceTile(kind, seed) {
  const S = 256;
  const rng = seededRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e9e9e9';
  ctx.fillRect(0, 0, S, S);
  const wrap = (x, y, draw) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { ctx.save(); ctx.translate(x + dx, y + dy); draw(); ctx.restore(); } };
  const grey = (v) => { const n = Math.round(v * 255); return `rgb(${n},${n},${n})`; };
  if (kind === 'grit' || kind === 'tread') {
    for (let i = 0; i < 900; i++) {
      const v = 0.66 + rng() * 0.34, r = 1 + rng() * 3.4, x = rng() * S, y = rng() * S, e = 0.6 + rng() * 0.4, a = rng() * 3;
      if (x > r && x < S - r && y > r && y < S - r) { ctx.fillStyle = grey(v); ctx.beginPath(); ctx.ellipse(x, y, r, r * e, a, 0, 7); ctx.fill(); }
      else wrap(x, y, () => { ctx.fillStyle = grey(v); ctx.beginPath(); ctx.ellipse(0, 0, r, r * e, a, 0, 7); ctx.fill(); });
    }
    if (kind === 'tread') {
      // Two wheel tracks of chevrons, the way a rover's wheels leave them.
      for (const cx of [S * 0.22, S * 0.78]) for (let y = 0; y < S; y += 32) {
        ctx.strokeStyle = 'rgba(60,60,60,0.5)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 26, y + 6); ctx.lineTo(cx, y + 20); ctx.lineTo(cx + 26, y + 6); ctx.stroke();
      }
    }
  } else if (kind === 'pavers') {
    ctx.fillStyle = grey(0.62); ctx.fillRect(0, 0, S, S);
    for (let row = 0; row < 8; row++) for (let col = -1; col < 4; col++) {
      ctx.fillStyle = grey(0.86 + rng() * 0.14);
      ctx.fillRect(col * 64 + (row % 2 ? 32 : 0) + 2, row * 32 + 2, 60, 28);
    }
  } else if (kind === 'flags') {
    ctx.fillStyle = grey(0.55); ctx.fillRect(0, 0, S, S);
    // Rows of uneven slabs; every row's widths add up to the tile, so it repeats.
    let y = 0;
    for (const rh of [72, 56, 68, 60]) {
      const cuts = [0.38, 0.27, 0.35].map((c) => c * (0.85 + rng() * 0.3)); const sum = cuts.reduce((a, b) => a + b);
      let x = rng() * S;
      for (const c of cuts) {
        const cw = (c / sum) * S; ctx.fillStyle = grey(0.8 + rng() * 0.2);
        for (const dx of [0, -S]) { ctx.beginPath(); ctx.roundRect?.(x + dx + 3, y + 3, cw - 6, rh - 6, 9); if (!ctx.roundRect) ctx.rect(x + dx + 3, y + 3, cw - 6, rh - 6); ctx.fill(); }
        x = (x + cw) % S;
      }
      y += rh;
    }
  } else if (kind === 'boards') {
    for (let row = 0; row < 8; row++) {
      ctx.fillStyle = grey(0.78 + rng() * 0.2); ctx.fillRect(0, row * 32, S, 30);
      ctx.strokeStyle = 'rgba(70,70,70,0.28)'; ctx.lineWidth = 1.4;
      for (let i = 0; i < 5; i++) { const gy = row * 32 + 3 + rng() * 24; ctx.beginPath(); ctx.moveTo(0, gy); ctx.bezierCurveTo(S * 0.3, gy + 4, S * 0.7, gy - 4, S, gy); ctx.stroke(); }
      ctx.fillStyle = grey(0.28); ctx.fillRect(0, row * 32 + 30, S, 2);
      for (const nx of [16, S - 16]) { ctx.beginPath(); ctx.arc(nx, row * 32 + 15, 2.6, 0, 7); ctx.fill(); }
    }
  } else if (kind === 'ripples') {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x += 4) {
      const v = Math.sin((y / S) * Math.PI * 2 * 9 + Math.sin((x / S) * Math.PI * 4) * 1.4);
      ctx.fillStyle = grey(0.9 + v * 0.07); ctx.fillRect(x, y, 4, 1);
    }
  } else if (kind === 'weave') {
    for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) { ctx.fillStyle = grey(0.82 + (((x + y) / 4) % 2) * 0.1 + rng() * 0.07); ctx.fillRect(x, y, 4, 4); }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/**
 * `points` are world [x, z] and `heights` the ground under each side of the path at each of them, so the
 * path lies on the land it crosses. Both come from expandTrail(); nothing else should write them by hand.
 */
export function trailPath({ points = [], heights = [], width = 5.5, surface = 'gravel', color, trim, seed = 5 } = {}) {
  const look = SURFACES[surface] || SURFACES.gravel;
  const g = group();
  const n = points.length;
  if (n < 2) return g;
  const rng = seededRandom(seed);
  const wild = look.edge === 'stones' || look.edge === 'berm';
  const LIFT = 0.07;
  // Across the path: two edges tucked into the ground, and a slightly crowned top.
  const across = [-1, -0.96, -0.5, 0, 0.5, 0.96, 1];
  const pos = [], uvs = [], index = [];
  const frames = [];
  let run = 0;
  for (let i = 0; i < n; i++) {
    const [x, z] = points[i];
    const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const len = Math.hypot(tx, tz) || 1;
    tx /= len; tz /= len;
    if (i) run += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    const [hl, hr] = heights[i] || [0, 0];
    const half = (width / 2) * (wild ? 0.94 + 0.09 * Math.sin(run * 0.7 + seed) + 0.05 * Math.sin(run * 1.9) : 1);
    frames.push({ x, z, tx, tz, hl, hr, half, run });
    for (const s of across) {
      const w = s * half;
      pos.push(x - tz * w, hl + (hr - hl) * (s + 1) / 2 + (Math.abs(s) === 1 ? -0.12 : LIFT + 0.035 * (1 - s * s)), z + tx * w);
      uvs.push(w / look.tile + 0.5, run / look.tile);
    }
    if (i) {
      const row = across.length, p = (i - 1) * row, q = i * row;
      for (let c = 0; c < row - 1; c++) index.push(p + c, p + c + 1, q + c, q + c, p + c + 1, q + c + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  if (geometry.attributes.normal.getY(3) < 0) { // wound by measurement, not by argument
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    geometry.setIndex(index);
    geometry.computeVertexNormals();
  }
  const tile = surfaceTile(look.paint, seed);
  const top = mesh(geometry, standard({ color: color ?? look.color, map: tile, bumpMap: tile, bumpScale: 1.2, roughness: 0.95 }));
  top.castShadow = false;
  g.add(top);

  // The edging, which is what makes a strip of colour read as a path somebody laid.
  const side = (f, s, out = 0) => [f.x - f.tz * s * (f.half + out), f.z + f.tx * s * (f.half + out)];
  const heightAt = (f, s) => (s < 0 ? f.hl : f.hr);
  const parts = [];
  if (wild) {
    const shapes = [0, 1, 2, 3].map((k) => {
      const geo = new THREE.IcosahedronGeometry(1, 1);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { // by direction, so shared corners move together
        const v = new THREE.Vector3().fromBufferAttribute(p, i);
        const k2 = 1 + 0.2 * Math.sin(v.x * 3 + k) * Math.cos(v.z * 2.6 + k * 2) + 0.1 * Math.sin(v.y * 5 + k);
        p.setXYZ(i, v.x * k2, v.y * k2 * 0.6, v.z * k2);
      }
      geo.computeVertexNormals();
      return geo;
    });
    const gap = look.edge === 'berm' ? 1.5 : 2.3;
    let next = [rng() * gap, rng() * gap];
    for (const f of frames) for (const [k, s] of [[0, -1], [1, 1]]) {
      if (f.run < next[k]) continue;
      next[k] = f.run + gap * (0.55 + rng() * 0.9);
      const r = 0.16 + rng() ** 2 * 0.3;
      const [x, z] = side(f, s, 0.05 + rng() * 0.22);
      const geo = shapes[Math.floor(rng() * 4)].clone().scale(r * (0.9 + rng() * 0.5), r, r * (0.9 + rng() * 0.4)).rotateY(rng() * 6.28);
      parts.push({ geometry: geo, color: lin(look.stone).multiplyScalar(0.8 + rng() * 0.45), position: [x, heightAt(f, s) + r * 0.22, z] });
    }
  } else {
    // A continuous kerb, rail or trim down each side: a box section swept along the frames.
    const [w, h] = { kerb: [0.32, 0.17], rails: [0.26, 0.2], trim: [0.24, 0.1], glow: [0.14, 0.13] }[look.edge];
    for (const s of [-1, 1]) {
      const p = [], ix = [];
      frames.forEach((f, i) => {
        const y = heightAt(f, s);
        for (const [o, up] of [[-w / 2, -0.12], [-w / 2, LIFT + h], [w / 2, LIFT + h], [w / 2, -0.12]]) { const [x, z] = side(f, s, o); p.push(x, y + up, z); }
        if (i) { const a = (i - 1) * 4, b = i * 4; for (let c = 0; c < 3; c++) ix.push(a + c, b + c, a + c + 1, a + c + 1, b + c, b + c + 1); }
      });
      ix.push(0, 1, 2, 0, 2, 3); const e = (frames.length - 1) * 4; ix.push(e, e + 2, e + 1, e, e + 3, e + 2);
      let geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2));
      if (s < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
      geo.setIndex(ix);
      geo = geo.toNonIndexed(); // hard arrises
      geo.computeVertexNormals();
      parts.push({ geometry: geo, color: lin(trim ?? look.stone) });
    }
  }
  if (parts.length) {
    const glow = look.edge === 'glow';
    const edge = mergedMesh(parts, glow
      ? { emissive: trim ?? look.stone, emissiveIntensity: 0.9, roughness: 0.4 }
      : { roughness: look.edge === 'trim' ? 0.6 : 0.95 });
    edge.castShadow = false;
    g.add(edge);
  }
  // It covers half the world: a click on it should do what a click on the grass does, which is nothing.
  g.traverse((o) => { o.raycast = () => {}; });
  return g;
}
