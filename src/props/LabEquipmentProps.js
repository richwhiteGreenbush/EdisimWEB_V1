import * as THREE from 'three';
import { standard, mesh, group, seededRandom } from '../PropKit.js';
import { mergeParts } from './LoftKit.js';
import { reducedMotion } from '../Settings.js';

// THE LABORATORY's equipment (per Rich, 2026-11-28): chemistry and physics apparatus, each a
// PROP_BUILDERS key so the world places it as a preset-prop and the Model Database shows it through
// a `prop:` entry in src/models/catalogLab.js. Keys are PERSISTED: add only.
//
// Every tool is built at REAL SIZE in feet, origin at the base centre, front toward +Z. The world
// stands the bench tools on a bench at that size; the Model Database enlarges them with the card's
// `scale`. Each one is a few merged meshes:
//
//   solid   vertex-coloured, everything opaque and matte (liquids too: a liquid in glass is opaque
//           here, because only ONE mesh per model may be transparent)
//   metal   vertex-coloured, metalness 0.5 at most (no environment map, so 0.9 renders black)
//   glass   the one transparent mesh, no shadows, no depth write
//   print   a canvas atlas drawn for that one model: labels, scales, dials
//   glow    unlit: a flame, an LED, a lit display
//
// A part that moves (a rotor, a stir bar, two gliders, a falling drop, a lid) lives in an INNER
// group and is moved by root.userData.tick. The root never moves (RootMotion.js), and every motion
// stops where it is under reducedMotion(). The two animated screens (the oscilloscope and the
// ripple tank) are canvas textures redrawn a few times a second with needsUpdate, which HiFi's
// bridge mirrors by texture version.
//
// THREE RULES THAT RECUR BELOW:
//   - Every lathe profile is written BOTTOM-UP and starts and ends ON THE AXIS, so it is a closed
//     solid wound outward. A hollow vessel is one profile: out along the base, up the outside, over
//     the lip, down the inside and back to the axis, which keeps the solid on the same side all the
//     way round.
//   - Geometry is carried into place with explicit rotateX/Y/Z calls or a matrix, never through a
//     part's Euler `rotation` field, whose XYZ order is the trap CLAUDE.md records three times.
//   - Nothing is shared between two builds: every material, texture and canvas is made per call.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Solids
// ---------------------------------------------------------------------------

// A surface of revolution about +Y from a bottom-up [radius, y, 'c'?] profile; 'c' doubles a row
// for a hard crease. `warp(angle, r, y)` may move a row by bearing (0 is +Z, 90 degrees is +X).
function lathe(profile, segments = 32, warp = null) {
  const rows = [];
  for (const [r, y, flag] of profile) {
    rows.push([r, y]);
    if (flag === 'c') rows.push([r, y]);
  }
  const pos = [];
  const idx = [];
  for (const [r0, y] of rows) {
    for (let c = 0; c < segments; c++) {
      const a = (c / segments) * TAU;
      const r = warp ? warp(a, r0, y) : r0;
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
    }
  }
  for (let i = 0; i < rows.length - 1; i++) {
    for (let c = 0; c < segments; c++) {
      const c2 = (c + 1) % segments;
      const p = i * segments + c;
      const t = i * segments + c2;
      const s = (i + 1) * segments + c2;
      const q = (i + 1) * segments + c;
      idx.push(p, t, s, p, s, q);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// Points round a quarter or half circle, for lathe profiles.
function arc(cx, cy, r, a0, a1, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

// A round-bottomed tube (a test tube) as one hollow closed lathe: outer radius r, wall t, from y0
// to y1, with a rolled lip.
function testTubeProfile(r, t, y0, y1) {
  const out = [[0, y0]];
  for (const [x, y] of arc(0, y0 + r, r, -Math.PI / 2, 0, 8).slice(1)) out.push([x, y]);
  out.push([r, y1 - 0.004], [r + 0.003, y1 - 0.002], [r + 0.002, y1], [r - t, y1 - 0.002]);
  const ri = r - t;
  out.push([ri, y0 + r]);
  for (const [x, y] of arc(0, y0 + r, ri, 0, -Math.PI / 2, 8).slice(1)) out.push([x, y]);
  return out;
}

// The liquid inside such a tube, up to `level` above y0.
function tubeLiquidProfile(r, t, y0, level) {
  const ri = r - t - 0.0015;
  const out = [[0, y0 + t + 0.0015]];
  for (const [x, y] of arc(0, y0 + r, ri, -Math.PI / 2, 0, 8).slice(1)) out.push([x, y]);
  out.push([ri, y0 + level], [0, y0 + level]);
  return out;
}

// A cylinder with its base at y (not centred), closed.
function cylAt(r, h, x, y, z, { rTop = r, seg = 24 } = {}) {
  return new THREE.CylinderGeometry(rTop, r, h, seg, 1, false).translate(x, y + h / 2, z);
}

// A box with its BASE at y.
function boxAt(w, h, d, x, y, z) {
  return new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
}

function ballAt(r, x, y, z, seg = 14, squash = null) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7)));
  if (squash) g.scale(squash[0], squash[1], squash[2]);
  return g.translate(x, y, z);
}

// A geometry authored about +Y, carried to `at` with its +Y along `dir`.
function aimed(geometry, at, dir) {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  return geometry.applyMatrix4(new THREE.Matrix4().compose(at.clone(), q, V(1, 1, 1)));
}

// A closed cylinder from a to b.
function rod(a, b, r, seg = 12, rB = null) {
  const A = a.isVector3 ? a : V(...a);
  const B = b.isVector3 ? b : V(...b);
  const axis = B.clone().sub(A);
  const g = new THREE.CylinderGeometry(rB ?? r, r, axis.length(), seg, 1, false).translate(0, axis.length() / 2, 0);
  return aimed(g, A, axis);
}

// A torus whose ring lies in the plane perpendicular to `normal`.
function ring(R, r, at, normal = UP, seg = 32, sides = 8) {
  const g = new THREE.TorusGeometry(R, r, sides, seg).rotateX(Math.PI / 2);
  return aimed(g, at.isVector3 ? at : V(...at), normal.isVector3 ? normal : V(...normal));
}

// A closed tube along a polyline or curve, on parallel-transport frames, with flat end caps.
// Wound outward: with frame (T, N, B = T x N), the quad edges run along B then T, and B x T = N.
function tubeGeo(points, radius, { sides = 8, caps = true } = {}) {
  const pts = points.map((p) => (p.isVector3 ? p : V(...p)));
  const n = pts.length;
  const tangents = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    return b.clone().sub(a).normalize();
  });
  let normal = Math.abs(tangents[0].y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  normal = normal.sub(tangents[0].clone().multiplyScalar(normal.dot(tangents[0]))).normalize();
  const frames = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) {
      const q = new THREE.Quaternion().setFromUnitVectors(tangents[i - 1], tangents[i]);
      normal = normal.clone().applyQuaternion(q);
      normal.sub(tangents[i].clone().multiplyScalar(normal.dot(tangents[i]))).normalize();
    }
    const binormal = new THREE.Vector3().crossVectors(tangents[i], normal).normalize();
    frames.push([normal.clone(), binormal]);
  }
  const pos = [];
  const idx = [];
  const rOf = (i) => (typeof radius === 'function' ? radius(i / (n - 1)) : radius);
  for (let i = 0; i < n; i++) {
    const [N, B] = frames[i];
    const r = rOf(i);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * TAU;
      pos.push(
        pts[i].x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r,
        pts[i].y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r,
        pts[i].z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r,
      );
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const j2 = (j + 1) % sides;
      const a = i * sides + j;
      const b = i * sides + j2;
      const c = (i + 1) * sides + j2;
      const d = (i + 1) * sides + j;
      idx.push(a, b, c, a, c, d);
    }
  }
  if (caps) {
    const c0 = pos.length / 3;
    pos.push(pts[0].x, pts[0].y, pts[0].z);
    const c1 = c0 + 1;
    pos.push(pts[n - 1].x, pts[n - 1].y, pts[n - 1].z);
    for (let j = 0; j < sides; j++) {
      const j2 = (j + 1) % sides;
      idx.push(c0, j2, j);
      idx.push(c1, (n - 1) * sides + j, (n - 1) * sides + j2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const smooth = (points, n) => new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, 'centripetal').getPoints(n);

// A helix about an axis: `start` is the first point on the axis, `dir` the axis direction.
function helixPoints(start, dir, radius, length, turns, perTurn = 24) {
  const D = dir.clone().normalize();
  let ref = Math.abs(D.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0);
  const X = new THREE.Vector3().crossVectors(D, ref).normalize();
  const Y = new THREE.Vector3().crossVectors(D, X).normalize();
  const n = Math.round(turns * perTurn);
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = t * turns * TAU;
    out.push(start.clone()
      .add(D.clone().multiplyScalar(t * length))
      .add(X.clone().multiplyScalar(Math.cos(a) * radius))
      .add(Y.clone().multiplyScalar(Math.sin(a) * radius)));
  }
  return out;
}

// A rounded rectangle in plan extruded straight up: x by z, h tall, base at y0. `holes` are round
// openings {x, z, r} cut right through, which is how a rack takes tubes and a deck takes a bowl.
function slab(w, d, h, r, x = 0, y0 = 0, z = 0, holes = []) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  const k = Math.min(r, hw * 0.99, hd * 0.99);
  if (k > 0.0005) {
    s.moveTo(-hw + k, -hd);
    s.lineTo(hw - k, -hd);
    s.absarc(hw - k, -hd + k, k, -Math.PI / 2, 0, false);
    s.lineTo(hw, hd - k);
    s.absarc(hw - k, hd - k, k, 0, Math.PI / 2, false);
    s.lineTo(-hw + k, hd);
    s.absarc(-hw + k, hd - k, k, Math.PI / 2, Math.PI, false);
    s.lineTo(-hw, -hd + k);
    s.absarc(-hw + k, -hd + k, k, Math.PI, Math.PI * 1.5, false);
  } else {
    s.moveTo(-hw, -hd); s.lineTo(hw, -hd); s.lineTo(hw, hd); s.lineTo(-hw, hd);
  }
  for (const hole of holes) {
    const p = new THREE.Path();
    // Shape y becomes world -z after the turn below.
    p.absarc(hole.x - x, -(hole.z - z), hole.r, 0, TAU, true);
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 });
  g.rotateX(-Math.PI / 2);
  return g.translate(x, y0, z);
}

// A side profile drawn as [z, y] points, extruded along X from x0 to x1.
function extrudeX(points, x0, x1) {
  const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false, curveSegments: 6 });
  g.rotateY(-Math.PI / 2);
  return g.translate(x1, 0, 0);
}

// Every vertex above `level` is pressed down onto it: a liquid in a tilted vessel keeps a flat top.
function levelled(geometry, level) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > level) p.setY(i, level);
  geometry.computeVertexNormals();
  return geometry;
}

// ---------------------------------------------------------------------------
// Printing: one canvas atlas per model
// ---------------------------------------------------------------------------

function makeAtlas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const region = (x, y, w, h) => ({ x, y, w, h, u0: x / width, u1: (x + w) / width, v0: 1 - (y + h) / height, v1: 1 - y / height });
  // One white texel in the top-right corner, painted last, for parts that carry no picture.
  const white = { u: 1 - 2 / width, v: 1 - 2 / height };
  const texture = () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(width - 4, 0, 4, 4);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  return { canvas, ctx, region, texture, width, height, white };
}

const SANS = '"Nunito", "Helvetica Neue", Arial, sans-serif';
const MONO = '"JetBrains Mono", "Menlo", "Consolas", monospace';

// Largest size at which `text` fits: every sign that guessed its type size ran off its own edge.
function fitText(ctx, text, maxW, px, { weight = 800, family = SANS } = {}) {
  let size = px;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > 6 && ctx.measureText(text).width > maxW) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

// A filled label: background, optional border, centred text lines.
function paintLabel(ctx, r, lines, { bg = '#ffffff', fg = '#1d2733', px = null, weight = 800, family = SANS, border = null, radius = 0 } = {}) {
  ctx.save();
  if (bg) {
    ctx.fillStyle = bg;
    roundRect(ctx, r.x, r.y, r.w, r.h, radius);
    ctx.fill();
  }
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(2, r.h * 0.05);
    roundRect(ctx, r.x + ctx.lineWidth, r.y + ctx.lineWidth, r.w - ctx.lineWidth * 2, r.h - ctx.lineWidth * 2, radius * 0.8);
    ctx.stroke();
  }
  const list = Array.isArray(lines) ? lines : [lines];
  const lineH = r.h / (list.length + 0.35);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  list.forEach((text, i) => {
    fitText(ctx, text, r.w * 0.9, Math.round((px ?? lineH * 0.72)), { weight, family });
    ctx.fillText(text, r.x + r.w / 2, r.y + lineH * (i + 0.675));
  });
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.arcTo(x + w, y, x + w, y + k, k);
  ctx.lineTo(x + w, y + h - k);
  ctx.arcTo(x + w, y + h, x + w - k, y + h, k);
  ctx.lineTo(x + k, y + h);
  ctx.arcTo(x, y + h, x, y + h - k, k);
  ctx.lineTo(x, y + k);
  ctx.arcTo(x, y, x + k, y, k);
  ctx.closePath();
}

// A rectangle facing +Z carrying one atlas region.
function quad(w, h, rect) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, rect.u0 + (rect.u1 - rect.u0) * uv.getX(i), rect.v0 + (rect.v1 - rect.v0) * uv.getY(i));
  }
  return g;
}

// A quad laid on the face of a box: `face` is 'front' (+Z), 'top' (+Y), 'right' (+X), 'left' (-X).
function onFace(w, h, rect, at, face = 'front', lift = 0.002) {
  const g = quad(w, h, rect);
  if (face === 'top') g.rotateX(-Math.PI / 2).translate(at[0], at[1] + lift, at[2]);
  else if (face === 'right') g.rotateY(Math.PI / 2).translate(at[0] + lift, at[1], at[2]);
  else if (face === 'left') g.rotateY(-Math.PI / 2).translate(at[0] - lift, at[1], at[2]);
  else g.translate(at[0], at[1], at[2] + lift);
  return g;
}

// A patch lying on a vertical cylinder of radius r about (cx, cz), a hair proud of it, from height
// y0 to y1 and bearing a0 to a1 (0 is +Z), carrying one atlas region.
function cylPatch(r, y0, y1, a0, a1, rect, { cx = 0, cz = 0, nu = 16 } = {}) {
  const pos = [];
  const uvs = [];
  const idx = [];
  for (let j = 0; j <= 1; j++) {
    const y = j ? y1 : y0;
    for (let i = 0; i <= nu; i++) {
      const a = a0 + ((a1 - a0) * i) / nu;
      pos.push(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r);
      uvs.push(rect.u0 + ((rect.u1 - rect.u0) * i) / nu, j ? rect.v1 : rect.v0);
    }
  }
  for (let i = 0; i < nu; i++) {
    const p = i;
    const q = i + 1;
    const s = nu + 1 + i + 1;
    const t = nu + 1 + i;
    idx.push(p, q, s, p, s, t);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

// A part with no picture of its own, merged into a textured mesh, reads the atlas's white texel.
function plain(geometry, atlas) {
  const n = geometry.attributes.position.count;
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[i * 2] = atlas.white.u; uv[i * 2 + 1] = atlas.white.v; }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

// ---------------------------------------------------------------------------
// Meshes
// ---------------------------------------------------------------------------

function solidMesh(parts, params = {}) {
  return mesh(mergeParts(parts), standard({ vertexColors: true, roughness: 0.55, metalness: 0.06, ...params }));
}

function metalMesh(parts, params = {}) {
  return solidMesh(parts, { roughness: 0.32, metalness: 0.5, ...params });
}

function glassMesh(parts, params = {}) {
  const m = mesh(mergeParts(parts), standard({
    vertexColors: true, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0, depthWrite: false, ...params,
  }));
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

function glowMesh(parts, params = {}) {
  const m = mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ vertexColors: true, ...params }));
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

function printMesh(parts, map, params = {}) {
  // Alpha-tested, so a scale printed on glass is only its marks.
  const m = mesh(mergeParts(parts), standard({ vertexColors: true, map, roughness: 0.62, metalness: 0, alphaTest: 0.5, ...params }));
  m.castShadow = false;
  return m;
}

// A root holding whichever of these lists are not empty.
function assemble(...meshes) {
  return group(...meshes.filter(Boolean));
}

const GLASS = 0xe6f3ff;
const STEEL = 0xbfc5cc;
const CHROME = 0xd6dbe0;
const BRASS = 0xc9a24a;
const BLACK = 0x26282c;
const ENAMEL = 0x2b4378;

// A retort stand: an enamelled base plate and a steel rod. Returns the rod's top.
function retortStand(solid, metal, x, z, { w = 0.62, d = 0.4, rodX, rodZ, height = 2.2 }) {
  solid.push({ geometry: slab(w, d, 0.04, 0.03, x, 0, z), color: ENAMEL });
  metal.push({ geometry: cylAt(0.018, height - 0.04, rodX, 0.04, rodZ, { seg: 16 }), color: STEEL });
  metal.push({ geometry: ballAt(0.02, rodX, height, rodZ, 12), color: STEEL });
}

// A boss head on the rod at height y with its thumbscrew, and an arm from it to `to`.
function bossAndArm(metal, solid, rodX, rodZ, y, to) {
  metal.push({ geometry: boxAt(0.07, 0.07, 0.07, rodX, y - 0.035, rodZ), color: 0x9aa3ad });
  const dir = V(to[0] - rodX, 0, to[2] - rodZ).normalize();
  const side = V(-dir.z, 0, dir.x);
  metal.push({ geometry: rod(V(rodX, y, rodZ).addScaledVector(side, 0.035), V(rodX, y, rodZ).addScaledVector(side, 0.09), 0.008, 10), color: STEEL });
  solid.push({ geometry: ballAt(0.02, rodX + side.x * 0.095, y, rodZ + side.z * 0.095, 12, [1, 0.7, 1]), color: BLACK });
  metal.push({ geometry: rod(V(rodX, y, rodZ), V(to[0], to[1], to[2]), 0.011, 10), color: STEEL });
}

// ===========================================================================
// CHEMISTRY
// ===========================================================================

// ---------------------------------------------------------------------------
// Bunsen burner under a tripod and gauze, heating a beaker of water
// ---------------------------------------------------------------------------
// Real size: the tripod is 0.7ft (about 8.5 inches) tall, the beaker 250 mL. The flame is drawn as
// two cones from their BACK faces only, so the pale outer mantle never hides the bright inner cone:
// from any bearing the near half of the mantle is simply not there.

function bunsenBurner() {
  const solid = [];
  const metal = [];
  const glass = [];
  const print = [];
  const flame = [];
  const A = makeAtlas(512);
  const ctx = A.ctx;
  const rng = seededRandom(41);

  // --- the burner: a heavy base, a chrome barrel and a brass air collar
  solid.push({ geometry: lathe([[0, 0], [0.11, 0], [0.115, 0.012], [0.1, 0.034], [0.045, 0.05], [0.03, 0.055], [0, 0.055]], 40), color: ENAMEL });
  metal.push({ geometry: lathe([[0, 0.05], [0.024, 0.05], [0.024, 0.43], [0.027, 0.44], [0.027, 0.46], [0.02, 0.462], [0, 0.462]], 28), color: CHROME });
  metal.push({ geometry: lathe([[0, 0.1], [0.032, 0.1], [0.034, 0.105], [0.034, 0.165], [0.032, 0.17], [0, 0.17]], 28), color: BRASS });
  // The air hole in the collar, and the dark mouth of the barrel.
  solid.push({ geometry: ballAt(0.012, 0, 0.135, 0.031, 10, [1, 1.3, 0.4]), color: 0x15181c });
  solid.push({ geometry: cylAt(0.019, 0.002, 0, 0.4615, 0, { seg: 20 }), color: 0x1a1d21 });
  // The gas inlet, ridged for the hose, and the red rubber hose running off to the bench tap.
  metal.push({ geometry: rod([0.02, 0.08, 0], [0.12, 0.08, 0], 0.011, 12), color: BRASS });
  for (const x of [0.07, 0.09, 0.11]) metal.push({ geometry: ring(0.012, 0.004, V(x, 0.08, 0), V(1, 0, 0), 14, 6), color: BRASS });
  const hose = smooth([[0.1, 0.08, 0], [0.18, 0.075, 0.0], [0.27, 0.035, 0.06], [0.38, 0.02, 0.14], [0.52, 0.018, 0.17], [0.64, 0.02, 0.12], [0.7, 0.05, 0.06]], 40);
  solid.push({ geometry: tubeGeo(hose, 0.019, { sides: 12 }), color: 0xd2452c });
  // The gas tap on the bench the hose runs to.
  metal.push({ geometry: lathe([[0, 0], [0.04, 0], [0.04, 0.02], [0.022, 0.03], [0.02, 0.07], [0, 0.07]], 20).translate(0.74, 0, 0.04), color: BRASS });
  metal.push({ geometry: rod([0.74, 0.055, 0.04], [0.7, 0.05, 0.06], 0.012, 10), color: BRASS });
  solid.push({ geometry: boxAt(0.012, 0.02, 0.07, 0.74, 0.07, 0.04), color: 0xd23b2b });

  // --- the tripod: a ring and three splayed legs, none of them at the front
  const RING_Y = 0.7;
  const RING_R = 0.2;
  metal.push({ geometry: ring(RING_R, 0.011, V(0, RING_Y, 0), UP, 48, 8), color: 0x4b4f56 });
  for (const deg of [60, 180, 300]) {
    const a = (deg * Math.PI) / 180;
    const top = V(Math.sin(a) * RING_R, RING_Y, Math.cos(a) * RING_R);
    const foot = V(Math.sin(a) * 0.33, 0.008, Math.cos(a) * 0.33);
    metal.push({ geometry: rod(foot, top, 0.011, 10), color: 0x4b4f56 });
    metal.push({ geometry: ballAt(0.016, foot.x, 0.012, foot.z, 10, [1, 0.6, 1]), color: 0x3a3d42 });
  }

  // --- the gauze: wire mesh with a ceramic centre, drawn on an alpha-tested plane, with its rim
  const gauze = A.region(0, 0, 256, 256);
  ctx.clearRect(gauze.x, gauze.y, gauze.w, gauze.h);
  ctx.strokeStyle = '#8d939b';
  ctx.lineWidth = 2.2;
  for (let i = 4; i < 256; i += 9) {
    ctx.beginPath(); ctx.moveTo(i, 2); ctx.lineTo(i, 254); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, i); ctx.lineTo(254, i); ctx.stroke();
  }
  ctx.fillStyle = '#ece6da';
  ctx.beginPath(); ctx.arc(128, 128, 74, 0, TAU); ctx.fill();
  for (let i = 0; i < 260; i++) {
    const a = rng() * TAU;
    const rr = Math.sqrt(rng()) * 72;
    const k = 200 + Math.round(rng() * 40);
    ctx.fillStyle = `rgba(${k},${k - 8},${k - 20},0.6)`;
    ctx.fillRect(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr, 2, 2);
  }
  // A scorch under where the flame plays.
  const scorch = ctx.createRadialGradient(128, 128, 4, 128, 128, 60);
  scorch.addColorStop(0, 'rgba(120,96,70,0.55)');
  scorch.addColorStop(1, 'rgba(120,96,70,0)');
  ctx.fillStyle = scorch;
  ctx.beginPath(); ctx.arc(128, 128, 60, 0, TAU); ctx.fill();
  const GAUZE = 0.44;
  const GY = RING_Y + 0.012;
  print.push({ geometry: quad(GAUZE, GAUZE, gauze).rotateX(-Math.PI / 2).translate(0, GY, 0), color: 0xffffff });
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
    metal.push({ geometry: rod([a[0] * GAUZE / 2, GY, a[1] * GAUZE / 2], [b[0] * GAUZE / 2, GY, b[1] * GAUZE / 2], 0.004, 6), color: 0x8d939b });
  }

  // --- the beaker: 250 mL, with a spout at the back left, and a white printed scale on the front
  const BY = GY + 0.003;
  const BR = 0.112;
  const BH = 0.31;
  const spout = (a, r, y) => {
    const k = Math.max(0, (y - BY - BH * 0.82) / (BH * 0.18));
    const d = Math.cos(a - (-2.4));
    return r + 0.02 * k * k * Math.max(0, d) ** 8;
  };
  glass.push({
    geometry: lathe([[0, BY], [BR - 0.006, BY], [BR, BY + 0.007, 'c'], [BR, BY + BH - 0.012], [BR + 0.006, BY + BH - 0.002], [BR + 0.004, BY + BH], [BR - 0.006, BY + BH - 0.004], [BR - 0.006, BY + 0.012], [0, BY + 0.012]], 56, spout),
    color: GLASS,
  });
  const WATER = BY + 0.19;
  solid.push({ geometry: lathe([[0, BY + 0.014], [BR - 0.008, BY + 0.014], [BR - 0.008, WATER], [0, WATER]], 48), color: 0x9fd0ec });
  // Bubbles: on the bottom, rising up the wall and breaking at the surface.
  for (let i = 0; i < 26; i++) {
    const a = rng() * TAU;
    const up = rng();
    const r = up < 0.25 ? Math.sqrt(rng()) * (BR - 0.02) : BR - 0.008;
    const y = up < 0.25 ? BY + 0.016 : up > 0.85 ? WATER : BY + 0.03 + rng() * (WATER - BY - 0.04);
    solid.push({ geometry: ballAt(0.004 + rng() * 0.005, Math.sin(a) * r, y, Math.cos(a) * r, 8), color: 0xeaf6ff });
  }
  const scale = A.region(256, 0, 128, 256);
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.clearRect(scale.x, scale.y, scale.w, scale.h);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  // 50 mL steps: the beaker's inner area sets the height of each mark.
  const innerArea = Math.PI * (BR - 0.006) ** 2 * 28316.8; // ft^2 x ft -> mL
  const yOfMl = (ml) => (ml / innerArea); // height in ft above the inner floor
  const patchY0 = BY + 0.012;
  const patchY1 = BY + BH - 0.03;
  const pxOf = (h) => scale.y + scale.h * (1 - h / (patchY1 - patchY0));
  for (let ml = 50; ml <= 200; ml += 50) {
    const py = pxOf(yOfMl(ml));
    ctx.beginPath(); ctx.moveTo(scale.x + 10, py); ctx.lineTo(scale.x + 64, py); ctx.stroke();
    ctx.font = `800 30px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ml), scale.x + 70, py);
    const half = pxOf(yOfMl(ml - 25));
    ctx.beginPath(); ctx.moveTo(scale.x + 10, half); ctx.lineTo(scale.x + 40, half); ctx.stroke();
  }
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText('250 mL', scale.x + 12, scale.y + 22);
  print.push({ geometry: cylPatch(BR + 0.0015, patchY0, patchY1, -0.45, 0.45, scale, { nu: 12 }), color: 0xffffff });

  // --- the flame: from the barrel mouth to just under the gauze
  const flameRoot = group();
  flameRoot.position.set(0, 0.462, 0);
  flame.push({ geometry: lathe([[0, -0.004], [0.027, 0], [0.034, 0.04], [0.031, 0.11], [0.02, 0.18], [0.007, 0.228], [0, 0.236]], 24), color: 0x6f96ff });
  flame.push({ geometry: lathe([[0, -0.002], [0.021, 0.002], [0.019, 0.035], [0.01, 0.075], [0, 0.098]], 20), color: 0x46e0ff });
  const flameMesh = glowMesh(flame, { side: THREE.BackSide, transparent: false });
  flameRoot.add(flameMesh);

  const map = A.texture();
  const root = assemble(
    solidMesh(solid),
    metalMesh(metal),
    glassMesh(glass),
    printMesh(print, map, { transparent: false, alphaTest: 0.5, side: THREE.DoubleSide }),
  );
  root.add(flameRoot);

  // A flame is never still: a small, irregular flicker in height and width.
  let t = 0;
  root.userData.tick = {
    update(dt) {
      if (reducedMotion()) { flameRoot.scale.set(1, 1, 1); return; }
      t += Math.min(dt || 0, 0.1);
      const f = Math.sin(t * 17.3) * 0.5 + Math.sin(t * 29.1 + 1.3) * 0.3 + Math.sin(t * 7.7) * 0.2;
      flameRoot.scale.set(1 - f * 0.03, 1 + f * 0.05, 1 - f * 0.03);
    },
    dispose() {},
  };
  return root;
}

// ---------------------------------------------------------------------------
// Test tube rack: six tubes of universal indicator, and a seventh in a holder
// ---------------------------------------------------------------------------
// Real size: 16 mm x 150 mm tubes (0.026ft radius, 0.49ft long) in a 0.78ft beech rack. The six
// colours are universal indicator at about pH 1, 4, 6, 7, 10 and 13.

const INDICATOR = [
  { ph: 1, color: 0xe2312b },
  { ph: 4, color: 0xf28a22 },
  { ph: 6, color: 0xf2d03a },
  { ph: 7, color: 0x47b24c },
  { ph: 10, color: 0x2f6fd6 },
  { ph: 13, color: 0x7a3db2 },
];

function testTubeRack() {
  const solid = [];
  const metal = [];
  const glass = [];
  const print = [];
  const A = makeAtlas(512, 256);
  const ctx = A.ctx;
  const WOOD = 0xc99360;
  const WOOD_DARK = 0xa97445;

  // --- the rack
  const L = 0.78;
  const D = 0.26;
  solid.push({ geometry: boxAt(L, 0.035, D, 0, 0, 0), color: WOOD });
  for (const s of [-1, 1]) solid.push({ geometry: boxAt(0.04, 0.34, D * 0.9, s * (L / 2 - 0.02), 0.035, 0), color: WOOD_DARK });
  const xs = INDICATOR.map((_, i) => -0.3 + i * 0.12);
  // The top shelf, with six holes cut right through it, and a lower shelf with shallow seats.
  solid.push({ geometry: slab(L - 0.08, D * 0.78, 0.03, 0.01, 0, 0.3, 0, xs.map((x) => ({ x, z: 0, r: 0.034 }))), color: WOOD });
  solid.push({ geometry: slab(L - 0.08, D * 0.7, 0.025, 0.01, 0, 0.12, 0, xs.map((x) => ({ x, z: 0, r: 0.03 }))), color: WOOD });
  // Drying pegs along the back of the base.
  for (let i = 0; i < 5; i++) solid.push({ geometry: cylAt(0.008, 0.1, -0.24 + i * 0.12, 0.035, -0.095, { seg: 10 }), color: WOOD_DARK });

  // --- six tubes standing in the rack
  const TR = 0.026;
  const TT = 0.0035;
  const Y0 = 0.037;
  const Y1 = 0.53;
  INDICATOR.forEach((ind, i) => {
    const x = xs[i];
    glass.push({ geometry: lathe(testTubeProfile(TR, TT, Y0, Y1), 24).translate(x, 0, 0), color: GLASS });
    const level = 0.3 + ((i * 37) % 5) * 0.016;
    solid.push({ geometry: lathe(tubeLiquidProfile(TR, TT, Y0, level), 20).translate(x, 0, 0), color: ind.color });
    // A meniscus ring just under the surface, a little lighter than the liquid.
    solid.push({ geometry: ring(TR - TT - 0.003, 0.0022, V(x, Y0 + level - 0.002, 0), UP, 20, 5), color: new THREE.Color(ind.color).lerp(new THREE.Color(0xffffff), 0.35).getHex() });
  });
  // Rubber stoppers in two of them.
  for (const i of [1, 4]) {
    solid.push({ geometry: lathe([[0, Y1 - 0.03], [0.019, Y1 - 0.03], [0.026, Y1 + 0.03], [0, Y1 + 0.03]], 18).translate(xs[i], 0, 0), color: 0xb9532f });
  }

  // --- the pH tags on the front of the top shelf
  INDICATOR.forEach((ind, i) => {
    const r = A.region(i * 80, 0, 76, 48);
    paintLabel(ctx, r, `pH ${ind.ph}`, { bg: '#fbf6ea', fg: '#2a2016', radius: 8, border: `#${new THREE.Color(ind.color).getHexString()}` });
    print.push({ geometry: onFace(0.075, 0.025, r, [xs[i], 0.315, D * 0.39], 'front', 0.002), color: 0xffffff });
  });
  const title = A.region(0, 64, 512, 64);
  paintLabel(ctx, title, 'UNIVERSAL INDICATOR', { bg: '#2c3e50', fg: '#ffffff', radius: 10 });
  print.push({ geometry: onFace(0.5, 0.0625, title, [0, 0.0175, D / 2], 'front', 0.002), color: 0xffffff });

  // --- the seventh tube, lying on the bench in a wooden test-tube holder, stoppered, half full
  const lie = new THREE.Matrix4().makeRotationZ(-Math.PI / 2); // tube axis +Y -> +X
  // It lies beside the rack, pointing forward, so it hides neither the tubes nor the label.
  const place = new THREE.Matrix4().makeRotationY(-Math.PI / 2 + 0.18);
  const tubeAt = V(0.48, TR + 0.012, -0.18);
  const M = new THREE.Matrix4().makeTranslation(tubeAt.x, tubeAt.y, tubeAt.z).multiply(place).multiply(lie);
  const local = (g) => g.applyMatrix4(M);
  // The tube runs from its bottom at local y=0 to its mouth at 0.49.
  glass.push({ geometry: local(lathe(testTubeProfile(TR, TT, 0, 0.49), 24)), color: GLASS });
  const held = lathe(tubeLiquidProfile(TR, TT, 0, 0.3), 24);
  local(held);
  solid.push({ geometry: levelled(held, tubeAt.y + 0.002), color: 0xd23d8a });
  solid.push({ geometry: local(lathe([[0, 0.46], [0.019, 0.46], [0.026, 0.52], [0, 0.52]], 18)), color: 0xb9532f });
  // The holder: two wire jaws round the tube near its mouth and a wooden handle.
  for (const yy of [0.37, 0.41]) {
    metal.push({ geometry: local(ring(TR + 0.004, 0.0032, V(0, yy, 0), UP, 20, 6)), color: 0x9aa1aa });
  }
  metal.push({ geometry: local(rod([0, 0.37, -TR - 0.004], [0, 0.41, -TR - 0.04], 0.003, 6)), color: 0x9aa1aa });
  metal.push({ geometry: local(ring(0.012, 0.003, V(0, 0.44, -TR - 0.045), V(0, 1, 0), 14, 6)), color: 0x9aa1aa });
  solid.push({ geometry: local(boxAt(0.024, 0.34, 0.018, 0, 0.43, -TR - 0.05)), color: 0xd7a96d });

  const map = A.texture();
  return assemble(solidMesh(solid), metalMesh(metal), glassMesh(glass), printMesh(print, map));
}

// ---------------------------------------------------------------------------
// Titration: a retort stand, a burette of potassium permanganate, a conical flask on a white tile
// ---------------------------------------------------------------------------
// Real size: a 50 mL burette is about 2.3ft long overall. Here it reads 12.0 mL, and the flask has
// just turned the pale pink that one drop of permanganate too many gives: the end point. A drop
// forms at the tip and falls, over and over.

const BURETTE = { x: 0.06, z: 0.03, r: 0.028, t: 0.005, tip: 0.5, top: 2.55, zeroY: 2.42, fiftyY: 0.86, reading: 12.0 };

function titrationStand() {
  const solid = [];
  const metal = [];
  const glass = [];
  const print = [];
  const A = makeAtlas(512, 2048);
  const ctx = A.ctx;
  const B = BURETTE;
  const RX = -0.25;
  const RZ = -0.12;

  retortStand(solid, metal, 0, 0, { w: 0.75, d: 0.48, rodX: RX, rodZ: RZ, height: 2.4 });
  // The white tile, so the colour change can be seen.
  solid.push({ geometry: boxAt(0.42, 0.015, 0.42, B.x, 0.04, B.z), color: 0xf6f6f2 });
  const TILE = 0.055;

  // --- the conical flask, 250 mL
  const fl = [[0, TILE], [0.128, TILE], [0.136, TILE + 0.01, 'c'], [0.062, 0.36], [0.062, 0.44], [0.068, 0.448], [0.065, 0.455], [0.056, 0.446], [0.056, 0.365], [0.127, TILE + 0.016], [0, TILE + 0.007]];
  glass.push({ geometry: lathe(fl, 56).translate(B.x, 0, B.z), color: GLASS });
  const LEVEL = 0.17;
  const rAt = (y) => 0.127 - ((y - (TILE + 0.016)) / (0.365 - TILE - 0.016)) * (0.127 - 0.056) - 0.003;
  solid.push({ geometry: lathe([[0, TILE + 0.009], [0.124, TILE + 0.009], [rAt(TILE + 0.03), TILE + 0.03], [rAt(LEVEL), LEVEL], [0, LEVEL]], 48).translate(B.x, 0, B.z), color: 0xf6a6cf });

  // --- the burette, its stopcock and the purple permanganate inside it
  const bur = [
    [0, B.tip], [0.0035, B.tip], [0.005, B.tip + 0.04], [0.007, 0.6], [0.011, 0.63], [0.011, 0.7], [0.016, 0.74],
    [B.r, 0.79], [B.r, B.top - 0.006], [B.r + 0.003, B.top], [B.r - B.t, B.top - 0.003], [B.r - B.t, 0.8],
    [0.008, 0.745], [0.004, 0.7], [0.004, 0.63], [0.0018, 0.6], [0.0012, B.tip + 0.02], [0, B.tip + 0.012],
  ];
  glass.push({ geometry: lathe(bur, 28).translate(B.x, 0, B.z), color: GLASS });
  const mlToY = (ml) => B.zeroY + (ml / 50) * (B.fiftyY - B.zeroY);
  const surface = mlToY(B.reading);
  solid.push({ geometry: lathe([[0, B.tip + 0.014], [0.0011, B.tip + 0.02], [0.0016, 0.6], [0.0035, 0.63], [0.0035, 0.7], [0.0075, 0.745], [B.r - B.t - 0.0012, 0.8], [B.r - B.t - 0.0012, surface], [0, surface - 0.006]], 24).translate(B.x, 0, B.z), color: 0x6b1f86 });
  // The stopcock: a barrel across the tube, its PTFE key and a handle turned partly open.
  const SC = 0.665;
  glass.push({ geometry: rod([B.x - 0.03, SC, B.z], [B.x + 0.03, SC, B.z], 0.014, 16), color: GLASS });
  solid.push({ geometry: rod([B.x - 0.04, SC, B.z], [B.x + 0.036, SC, B.z], 0.009, 12), color: 0xf2f4f6 });
  solid.push({ geometry: rod([B.x + 0.036, SC, B.z], [B.x + 0.042, SC, B.z], 0.012, 12), color: 0xf2f4f6 });
  const handle = new THREE.Matrix4().makeTranslation(B.x - 0.045, SC, B.z).multiply(new THREE.Matrix4().makeRotationX(0.55));
  solid.push({ geometry: new THREE.BoxGeometry(0.012, 0.075, 0.02).applyMatrix4(handle), color: 0x2f7fd0 });

  // The burette clamp: a boss on the rod, an arm, and cork-lined jaws gripping the tube.
  const CY = 1.55;
  bossAndArm(metal, solid, RX, RZ, CY, [B.x - 0.03, CY, B.z - 0.015]);
  metal.push({ geometry: ring(B.r + 0.012, 0.006, V(B.x, CY, B.z), UP, 24, 8), color: STEEL });
  solid.push({ geometry: ring(B.r + 0.005, 0.004, V(B.x, CY, B.z), UP, 24, 6), color: 0xc49a6c });
  metal.push({ geometry: rod([B.x - B.r - 0.016, CY, B.z], [B.x - 0.09, CY, B.z - 0.02], 0.007, 8), color: STEEL });

  // --- the scale printed on the front of the burette, 0 at the top to 50 at the bottom. The strip is as wide in
  // texels as the arc it covers, so the numbers keep their shape: at 2048 texels up 1.7ft, 100
  // texels across a 0.029ft radius is about 1.4 radians each side of the front.
  const strip = A.region(0, 0, 100, 2048);
  ctx.clearRect(strip.x, strip.y, strip.w, strip.h);
  const patchY0 = B.fiftyY - 0.04;
  const patchY1 = B.zeroY + 0.05;
  const pyOf = (y) => strip.y + strip.h * (1 - (y - patchY0) / (patchY1 - patchY0));
  ctx.strokeStyle = '#1b2430';
  ctx.fillStyle = '#1b2430';
  for (let tenth = 0; tenth <= 500; tenth += 5) {
    const ml = tenth / 10;
    const py = pyOf(mlToY(ml));
    const major = tenth % 50 === 0;
    const mid = tenth % 10 === 0;
    ctx.lineWidth = major ? 4 : 2.4;
    ctx.beginPath();
    ctx.moveTo(strip.x + (major ? 14 : mid ? 26 : 34), py);
    ctx.lineTo(strip.x + 52, py);
    ctx.stroke();
    if (major || (mid && ml % 2 === 0)) {
      ctx.font = `800 ${major ? 26 : 18}px ${SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(ml), strip.x + 56, py);
    }
  }
  print.push({ geometry: cylPatch(B.r + 0.0012, patchY0, patchY1, -1.4, 1.4, strip, { cx: B.x, cz: B.z, nu: 16 }), color: 0xffffff });

  // --- the bottle of titrant beside the stand
  const BX = 0.5;
  const BZ = 0.12;
  solid.push({ geometry: lathe([[0, 0], [0.058, 0], [0.062, 0.01], [0.062, 0.2], [0.05, 0.24], [0.022, 0.26], [0.022, 0.29], [0, 0.29]], 32).translate(BX, 0, BZ), color: 0x5a2a12 });
  solid.push({ geometry: cylAt(0.027, 0.045, BX, 0.28, BZ, { seg: 20 }), color: 0x1d2228 });
  const lab = A.region(176, 0, 320, 200);
  paintLabel(ctx, lab, ['POTASSIUM', 'PERMANGANATE', 'KMnO₄  0.02 mol/L'], { bg: '#f8f4e6', fg: '#3c1450', border: '#7b2a96', radius: 6 });
  print.push({ geometry: cylPatch(0.0625, 0.05, 0.17, -0.9, 0.9, lab, { cx: BX, cz: BZ, nu: 14 }), color: 0xffffff });

  // --- the drop: an inner group at the tip
  const dropRoot = group();
  dropRoot.position.set(B.x, B.tip, B.z);
  const dropMesh = solidMesh([{ geometry: ballAt(0.0075, 0, -0.0075, 0, 12, [1, 1.25, 1]), color: 0x7a2896 }], { roughness: 0.2 });
  dropRoot.add(dropMesh);

  const map = A.texture();
  const root = assemble(solidMesh(solid), metalMesh(metal), glassMesh(glass), printMesh(print, map));
  root.add(dropRoot);

  const FALL = B.tip - LEVEL - 0.004;
  let t = 0;
  root.userData.tick = {
    update(dt) {
      if (reducedMotion()) { dropRoot.position.y = B.tip; dropMesh.scale.setScalar(1); return; }
      t = (t + Math.min(dt || 0, 0.1)) % 1.4;
      if (t < 1.1) {
        // Swelling at the tip.
        const k = 0.25 + 0.75 * (t / 1.1);
        dropMesh.scale.setScalar(k);
        dropRoot.position.y = B.tip;
        dropMesh.visible = true;
      } else {
        const s = t - 1.1;
        const d = 0.5 * 32.2 * s * s;
        dropRoot.position.y = B.tip - Math.min(d, FALL);
        dropMesh.visible = d < FALL;
      }
    },
    dispose() {},
  };
  return root;
}

// ---------------------------------------------------------------------------
// Magnetic stirrer hot plate, stirring copper sulfate solution
// ---------------------------------------------------------------------------
// Real size: a 7-inch ceramic top on a 0.62ft x 0.72ft body. The liquid is drawn from its BACK faces
// only, so it reads as a coloured column from every side while the white stir bar turning on the
// bottom of the beaker can still be seen through it.

function hotPlateStirrer() {
  const solid = [];
  const metal = [];
  const glass = [];
  const liquid = [];
  const print = [];
  const glow = [];
  const A = makeAtlas(512, 256);
  const ctx = A.ctx;

  // --- the body, the ceramic top and the sloping control panel
  const BW = 0.62;
  const Z0 = -0.42;
  const Z1 = 0.3;
  const H = 0.17;
  solid.push({ geometry: slab(BW, Z1 - Z0, H, 0.05, 0, 0.012, (Z0 + Z1) / 2), color: 0xe9ecef });
  solid.push({ geometry: slab(BW - 0.02, Z1 - Z0 - 0.02, 0.014, 0.05, 0, 0, (Z0 + Z1) / 2), color: 0x4a5058 });
  const TOP = H + 0.012;
  const PZ = -0.07;
  solid.push({ geometry: slab(0.56, 0.56, 0.024, 0.04, 0, TOP, PZ), color: 0xf7f6f2 });
  const panel = [[Z1, 0.012], [Z1 + 0.13, 0.012], [Z1 + 0.13, 0.04], [Z1, TOP]];
  solid.push({ geometry: extrudeX(panel, -BW / 2 + 0.01, BW / 2 - 0.01), color: 0x34495e });
  // The panel face: from (Z1, TOP) down to (Z1 + 0.13, 0.04). Its outward normal tilts up and forward.
  const slope = Math.atan2(0.13, TOP - 0.04);
  const onPanel = (u, v) => V(u, TOP - (TOP - 0.04) * v, Z1 + 0.13 * v);
  const N = V(0, Math.sin(slope), Math.cos(slope)).normalize();
  const panelQuad = (w, h, rect, u, v, lift = 0.002) => {
    const g = quad(w, h, rect).rotateX(-slope);
    const p = onPanel(u, v).addScaledVector(N, lift);
    return g.translate(p.x, p.y, p.z);
  };
  // Two knobs, with a white pointer line on each.
  for (const [u, color, turn] of [[-0.16, 0xe0533a, 0.9], [0.16, 0x2f80d0, -0.4]]) {
    const c = onPanel(u, 0.55);
    metal.push({ geometry: rod(c, c.clone().addScaledVector(N, 0.012), 0.04, 24), color: 0xb8bec6 });
    solid.push({ geometry: rod(c.clone().addScaledVector(N, 0.008), c.clone().addScaledVector(N, 0.04), 0.032, 24, 0.028), color });
    const tipDir = V(Math.sin(turn), Math.cos(turn) * Math.cos(slope), -Math.cos(turn) * Math.sin(slope));
    const p0 = c.clone().addScaledVector(N, 0.041);
    solid.push({ geometry: rod(p0, p0.clone().addScaledVector(tipDir, 0.026), 0.0035, 6), color: 0xffffff });
  }
  // The two displays and the labels.
  const heat = A.region(0, 0, 160, 64);
  ctx.fillStyle = '#1a0606'; ctx.fillRect(heat.x, heat.y, heat.w, heat.h);
  paintLabel(ctx, heat, '65 °C', { bg: null, fg: '#ff4a3d', family: MONO, weight: 700 });
  const stir = A.region(176, 0, 160, 64);
  ctx.fillStyle = '#04150a'; ctx.fillRect(stir.x, stir.y, stir.w, stir.h);
  paintLabel(ctx, stir, '600 rpm', { bg: null, fg: '#45ff7a', family: MONO, weight: 700 });
  glow.push({ geometry: panelQuad(0.11, 0.044, heat, -0.16, 0.16), color: 0xffffff });
  glow.push({ geometry: panelQuad(0.11, 0.044, stir, 0.16, 0.16), color: 0xffffff });
  const tagH = A.region(0, 80, 128, 40);
  paintLabel(ctx, tagH, 'HEAT', { bg: '#34495e', fg: '#ffd2c8' });
  const tagS = A.region(144, 80, 128, 40);
  paintLabel(ctx, tagS, 'STIR', { bg: '#34495e', fg: '#cfe6ff' });
  print.push({ geometry: panelQuad(0.07, 0.022, tagH, -0.16, 0.9), color: 0xffffff });
  print.push({ geometry: panelQuad(0.07, 0.022, tagS, 0.16, 0.9), color: 0xffffff });
  // The hot-surface warning on the ceramic, and the lit HOT lamp.
  const warn = A.region(288, 80, 96, 96);
  ctx.fillStyle = '#ffd21f';
  ctx.strokeStyle = '#151515';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(warn.x + 48, warn.y + 8); ctx.lineTo(warn.x + 90, warn.y + 86); ctx.lineTo(warn.x + 6, warn.y + 86); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 4;
  for (const dx of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.moveTo(warn.x + 48 + dx, warn.y + 74);
    ctx.bezierCurveTo(warn.x + 38 + dx, warn.y + 62, warn.x + 58 + dx, warn.y + 52, warn.x + 48 + dx, warn.y + 38);
    ctx.stroke();
  }
  print.push({ geometry: quad(0.075, 0.075, warn).rotateX(-Math.PI / 2).translate(0.2, TOP + 0.0245, PZ + 0.2), color: 0xffffff });
  const lamp = onPanel(0, 0.3).addScaledVector(N, 0.002);
  glow.push({ geometry: plain(ballAt(0.01, lamp.x, lamp.y, lamp.z, 10), A), color: 0xff3b2a });
  const brand = A.region(0, 136, 256, 40);
  paintLabel(ctx, brand, 'HOT PLATE STIRRER', { bg: '#e9ecef', fg: '#34495e' });
  print.push({ geometry: panelQuad(0.18, 0.028, brand, 0, 0.62), color: 0xffffff });

  // --- the beaker, 600 mL, and its blue solution
  const BY = TOP + 0.024;
  const BR = 0.15;
  const BH = 0.41;
  glass.push({ geometry: lathe([[0, BY], [BR - 0.007, BY], [BR, BY + 0.008, 'c'], [BR, BY + BH - 0.012], [BR + 0.006, BY + BH - 0.002], [BR + 0.004, BY + BH], [BR - 0.006, BY + BH - 0.004], [BR - 0.006, BY + 0.012], [0, BY + 0.012]], 64).translate(0, 0, PZ), color: GLASS });
  const LEVEL = BY + 0.27;
  liquid.push({ geometry: lathe([[0, BY + 0.014], [BR - 0.008, BY + 0.014], [BR - 0.008, LEVEL - 0.01], [BR - 0.02, LEVEL], [0.05, LEVEL - 0.006], [0, LEVEL - 0.03]], 56).translate(0, 0, PZ), color: 0x2a8de0 });

  // --- the support rod at the back, and a thermometer clamped into the beaker
  const SX = 0.22;
  const SZ = Z0 + 0.04;
  metal.push({ geometry: cylAt(0.012, 1.05, SX, TOP - 0.05, SZ, { seg: 14 }), color: STEEL });
  const TX = 0.07;
  const TZ = PZ - 0.04;
  const CY = 0.82;
  bossAndArm(metal, solid, SX, SZ, CY, [TX, CY, TZ - 0.02]);
  solid.push({ geometry: ring(0.016, 0.005, V(TX, CY, TZ), UP, 18, 6), color: 0xc49a6c });
  glass.push({ geometry: lathe([[0, BY + 0.06], [0.008, BY + 0.065], [0.009, BY + 0.09], [0.0065, BY + 0.11], [0.0065, 1.02], [0, 1.03]], 16).translate(TX, 0, TZ), color: GLASS });
  solid.push({ geometry: lathe([[0, BY + 0.066], [0.0065, BY + 0.07], [0.0068, BY + 0.088], [0.0018, BY + 0.105], [0.0018, 0.62], [0, 0.621]], 12).translate(TX, 0, TZ), color: 0xd22f2f });
  for (let i = 0; i <= 10; i++) solid.push({ geometry: boxAt(0.004, 0.002, 0.004, TX, 0.42 + i * 0.05, TZ + 0.0065), color: 0x1b1f24 });

  // --- the stir bar: a white PTFE capsule with its pivot ring, spinning on the bottom
  const barRoot = group();
  barRoot.position.set(0, BY + 0.026, PZ);
  const barParts = [
    { geometry: new THREE.CapsuleGeometry(0.012, 0.075, 6, 14).rotateZ(Math.PI / 2), color: 0xfafafa },
    { geometry: ring(0.0125, 0.0028, V(0, 0, 0), V(1, 0, 0), 16, 6), color: 0xd8dde2 },
  ];
  barRoot.add(solidMesh(barParts, { roughness: 0.35 }));

  const map = A.texture();
  const liquidMesh = solidMesh(liquid, { side: THREE.BackSide, roughness: 0.25 });
  liquidMesh.castShadow = false;
  // Six meshes is the budget, so the few steel parts ride in the solid mesh.
  const root = assemble(solidMesh([...solid, ...metal], { metalness: 0.12 }), glassMesh(glass), liquidMesh, printMesh(print, map), glowMesh(glow, { map }));
  root.add(barRoot);
  let spin = 0;
  root.userData.tick = {
    update(dt) {
      if (reducedMotion()) return;
      spin = (spin + Math.min(dt || 0, 0.1) * TAU * 1.4) % TAU;
      barRoot.rotation.y = spin;
    },
    dispose() {},
  };
  return root;
}

// ---------------------------------------------------------------------------
// Benchtop centrifuge: lid, rotor and eight tubes of separated blood
// ---------------------------------------------------------------------------
// Real size: 1.25ft wide, 1.35ft deep, 0.85ft tall closed. A centrifuge will not spin with its lid
// open, so the model does what the real one does: the lid closes, the rotor spins up, slows, stops,
// and only then does the lid open again. Opposite tubes carry the same cap colour, because tubes are
// loaded in balanced pairs.

const CENTRIFUGE = { W: 1.25, Z0: -0.75, Z1: 0.6, DECK: 0.85, FLOOR: 0.45, HOLE: 0.44, CZ: -0.12, HINGE_Z: -0.72 };

function centrifuge() {
  const solid = [];
  const print = [];
  const glow = [];
  const rotor = [];
  const lid = [];
  const lidGlass = [];
  const A = makeAtlas(512, 256);
  const ctx = A.ctx;
  const C = CENTRIFUGE;
  const D = C.Z1 - C.Z0;
  const ZM = (C.Z0 + C.Z1) / 2;

  // --- the body: a lower block, and a deck with the chamber cut right through it
  solid.push({ geometry: slab(C.W, D, C.FLOOR, 0.12, 0, 0, ZM), color: 0xe7eaee });
  const deck = slab(C.W, D, C.DECK - C.FLOOR, 0.12, 0, C.FLOOR, ZM, [{ x: 0, z: C.CZ, r: C.HOLE }]);
  // The chamber wall is the hole's own side: paint it dark.
  const col = new Float32Array(deck.attributes.position.count * 3);
  const p = deck.attributes.position;
  const wall = new THREE.Color(0x3c434c);
  const body = new THREE.Color(0xe7eaee);
  // Only a triangle with all three corners on the hole is wall; the top and bottom faces' long
  // triangles also touch the hole and would smear the dark into the deck.
  const onHole = (i) => Math.abs(Math.hypot(p.getX(i), p.getZ(i) - C.CZ) - C.HOLE) < 0.003;
  for (let t = 0; t < p.count; t += 3) {
    const c = onHole(t) && onHole(t + 1) && onHole(t + 2) ? wall : body;
    for (let i = t; i < t + 3; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  }
  deck.setAttribute('color', new THREE.BufferAttribute(col, 3));
  solid.push({ geometry: deck, keepColor: true });
  // The chamber floor, a blue band round the body and rubber feet.
  solid.push({ geometry: cylAt(C.HOLE + 0.01, 0.004, 0, C.FLOOR, C.CZ, { seg: 48 }), color: 0x30363d });
  solid.push({ geometry: slab(C.W + 0.012, D + 0.012, 0.05, 0.125, 0, 0.32, ZM), color: 0x2c6fbf });
  for (const [x, z] of [[-0.5, -0.62], [0.5, -0.62], [-0.5, 0.47], [0.5, 0.47]]) solid.push({ geometry: cylAt(0.05, 0.02, x, -0.012, z, { seg: 14 }), color: BLACK });
  // The motor spindle in the chamber floor.
  solid.push({ geometry: cylAt(0.05, 0.06, 0, C.FLOOR, C.CZ, { seg: 20 }), color: 0x5d6670 });

  // --- the control strip in front of the lid
  const lcd = A.region(0, 0, 256, 96);
  ctx.fillStyle = '#0d2236'; ctx.fillRect(lcd.x, lcd.y, lcd.w, lcd.h);
  ctx.fillStyle = '#7fe3ff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  fitText(ctx, '4000 rpm', 230, 38, { weight: 700, family: MONO });
  ctx.fillText('4000 rpm', lcd.x + 12, lcd.y + 30);
  fitText(ctx, '05:00 min', 230, 30, { weight: 700, family: MONO });
  ctx.fillText('05:00 min', lcd.x + 12, lcd.y + 72);
  glow.push({ geometry: onFace(0.26, 0.0975, lcd, [-0.3, C.DECK, 0.48], 'top', 0.003), color: 0xffffff });
  const buttons = [['START', '#2fae55', 0.05], ['STOP', '#d8382f', 0.2], ['OPEN', '#2c6fbf', 0.35]];
  buttons.forEach(([text, bg, x], i) => {
    const r = A.region(272 + (i % 2) * 120, Math.floor(i / 2) * 64, 112, 56);
    paintLabel(ctx, r, text, { bg, fg: '#ffffff', radius: 14 });
    solid.push({ geometry: slab(0.11, 0.06, 0.012, 0.02, x, C.DECK, 0.48), color: 0x3b4148 });
    print.push({ geometry: onFace(0.1, 0.05, r, [x, C.DECK + 0.012, 0.48], 'top', 0.002), color: 0xffffff });
  });
  const name = A.region(0, 112, 384, 56);
  paintLabel(ctx, name, 'CENTRIFUGE', { bg: '#e7eaee', fg: '#2c6fbf' });
  print.push({ geometry: onFace(0.5, 0.073, name, [0, 0.6, C.Z1], 'front', 0.002), color: 0xffffff });
  const warnR = A.region(400, 112, 112, 112);
  paintLabel(ctx, warnR, ['BALANCE', 'THE', 'ROTOR'], { bg: '#ffd21f', fg: '#1b1b1b', radius: 10 });
  print.push({ geometry: onFace(0.1, 0.1, warnR, [0.5, C.DECK, 0.47], 'top', 0.002), color: 0xffffff });

  // --- the rotor: a fixed-angle aluminium cone with eight tubes leaning toward the axis
  const ROTOR_Y = C.FLOOR + 0.06;
  rotor.push({ geometry: lathe([[0, 0], [0.39, 0], [0.4, 0.02, 'c'], [0.36, 0.07], [0.16, 0.19], [0.07, 0.2], [0.05, 0.24], [0.035, 0.26], [0, 0.26]], 48), color: 0xb7bec7 });
  rotor.push({ geometry: lathe([[0, 0.24], [0.04, 0.24], [0.04, 0.29], [0.03, 0.3], [0, 0.3]], 20), color: 0x2f3439 });
  const TILT = (35 * Math.PI) / 180;
  const CAPS = [0x2f7fe0, 0xe2463a, 0x7a3db2, 0x2fae55];
  const TR = 0.028;
  const TL = 0.36;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 8;
    const out = V(Math.sin(a), 0, Math.cos(a));
    const base = out.clone().multiplyScalar(0.33).add(V(0, 0.02, 0));
    const dir = out.clone().multiplyScalar(-Math.sin(TILT)).add(V(0, Math.cos(TILT), 0)).normalize();
    // Built upright: red cells at the bottom, a pale band, yellow plasma, empty tube, a cap.
    const seg = [
      [0.0, 0.42, 0xa3141f], [0.42, 0.46, 0xf0ece0], [0.46, 0.78, 0xf0c24a], [0.78, 0.9, 0xdfe6ea], [0.9, 1.0, CAPS[i % 4]],
    ];
    for (const [s0, s1, color] of seg) {
      const r = s0 === 0.9 ? TR + 0.005 : TR;
      const y0 = s0 * TL;
      const y1 = s1 * TL;
      const profile = s0 === 0 ? [[0, y0], [r * 0.4, y0], [r, y0 + 0.03], [r, y1], [0, y1]]
        : s0 === 0.9 ? [[0, y0], [r, y0, 'c'], [r, y1 - 0.006], [r - 0.006, y1, 'c'], [0, y1]]
          : [[0, y0], [r, y0], [r, y1], [0, y1]];
      rotor.push({ geometry: aimed(lathe(profile, 16), base, dir), color });
    }
  }
  const rotorRoot = group();
  rotorRoot.position.set(0, ROTOR_Y, C.CZ);
  rotorRoot.add(solidMesh(rotor, { roughness: 0.38, metalness: 0.25 }));

  // --- the lid: hinged at the back, a slab with a round window over the rotor
  const LW = C.W - 0.05;
  const LD = (0.38 - C.HINGE_Z);
  const WZ = C.CZ - C.HINGE_Z;
  lid.push({ geometry: slab(LW, LD, 0.07, 0.1, 0, 0, LD / 2, [{ x: 0, z: WZ, r: 0.3 }]), color: 0x2c6fbf });
  lid.push({ geometry: slab(LW - 0.1, LD - 0.1, 0.025, 0.08, 0, 0.07, LD / 2, [{ x: 0, z: WZ, r: 0.34 }]), color: 0x3a7fd0 });
  lid.push({ geometry: boxAt(0.36, 0.035, 0.07, 0, 0.02, LD + 0.015), color: 0x1f4f8a });
  for (const x of [-0.42, 0.42]) lid.push({ geometry: rod([x - 0.08, 0, 0], [x + 0.08, 0, 0], 0.025, 12), color: 0x5d6670 });
  lidGlass.push({ geometry: cylAt(0.302, 0.05, 0, 0.01, WZ, { seg: 48 }), color: 0x9fc0d8 });
  const lidRoot = group();
  lidRoot.position.set(0, C.DECK + 0.004, C.HINGE_Z);
  lidRoot.add(solidMesh(lid, { roughness: 0.4 }));
  lidRoot.add(glassMesh(lidGlass, { opacity: 0.45, roughness: 0.1 }));

  const map = A.texture();
  const root = assemble(solidMesh(solid), printMesh(print, map), glowMesh(glow, { map }));
  root.add(rotorRoot, lidRoot);

  // The cycle: open, close, spin up, spin, slow, stop, open.
  const OPEN = 1.25;
  const CYCLE = 15;
  const ease = (x) => x * x * (3 - 2 * x);
  let t = 0;
  let angle = 0;
  const pose = () => {
    let open;
    let speed = 0;
    if (t < 4) open = 1;
    else if (t < 5.2) open = 1 - ease((t - 4) / 1.2);
    else if (t < 12.6) {
      open = 0;
      const s = t - 5.2;
      speed = Math.min(1, s / 2) * Math.min(1, (12.6 - t) / 2.6);
    } else if (t < 13.8) open = ease((t - 12.6) / 1.2);
    else open = 1;
    return { open, speed };
  };
  lidRoot.rotation.x = -OPEN;
  root.userData.tick = {
    update(dt) {
      if (reducedMotion()) { lidRoot.rotation.x = -OPEN; return; }
      const step = Math.min(dt || 0, 0.1);
      t = (t + step) % CYCLE;
      const { open, speed } = pose();
      lidRoot.rotation.x = -OPEN * open;
      angle = (angle + speed * 2.2 * TAU * step) % TAU;
      rotorRoot.rotation.y = angle;
    },
    dispose() {},
  };
  return root;
}

// ---------------------------------------------------------------------------
// Fume hood: a floor-standing fume cupboard, six feet wide, with its sash raised
// ---------------------------------------------------------------------------
// Real size: 6ft wide, 2.8ft deep, about 9ft to the top of its duct. The work surface is at 3ft and
// the sash is raised to the 18-inch working height its own sticker marks. The base cabinets are the
// usual pair: yellow for flammables, blue for corrosives.

function fumeHood() {
  const solid = [];
  const metal = [];
  const glass = [];
  const print = [];
  const glow = [];
  const A = makeAtlas(1024, 1024);
  const ctx = A.ctx;
  const W = 6;
  const HW = W / 2;
  const Z0 = -1.4;
  const Z1 = 1.25;
  const TOP = 3.0;
  const POST = 0.34;

  // --- the base cabinets and the black epoxy work surface
  solid.push({ geometry: boxAt(W - 0.04, 0.3, Z1 - Z0 - 0.25, 0, 0, (Z0 + Z1) / 2 - 0.12), color: 0x24272b });
  const cab = [[-2, 0xf2c12e, 'FLAMMABLE'], [0, 0x8a96a3, null], [2, 0x2f63b5, 'CORROSIVE']];
  const cabTop = TOP - 0.12;
  for (const [cx, color, word] of cab) {
    solid.push({ geometry: boxAt(1.96, cabTop - 0.3, Z1 - Z0 - 0.12, cx, 0.3, (Z0 + Z1) / 2 - 0.06), color });
    // Two doors with a seam between them, and handles.
    const fz = Z1 - 0.12;
    solid.push({ geometry: boxAt(0.02, cabTop - 0.42, 0.02, cx, 0.36, fz), color: 0x1b1d20 });
    for (const s of [-1, 1]) metal.push({ geometry: rod([cx + s * 0.09, 1.9, fz + 0.04], [cx + s * 0.09, 2.3, fz + 0.04], 0.018, 10), color: CHROME });
    if (word) {
      const r = A.region(word === 'FLAMMABLE' ? 0 : 512, 0, 500, 180);
      const fg = word === 'FLAMMABLE' ? '#c4231b' : '#ffffff';
      const bg = word === 'FLAMMABLE' ? '#f2c12e' : '#2f63b5';
      paintLabel(ctx, r, [word, word === 'FLAMMABLE' ? 'KEEP FIRE AWAY' : 'ACIDS AND BASES'], { bg, fg, border: fg, radius: 12 });
      for (const s of [-1, 1]) print.push({ geometry: onFace(0.84, 0.3, r, [cx + s * 0.49, 1.45, fz + 0.01], 'front', 0.002), color: 0xffffff });
    }
  }
  solid.push({ geometry: boxAt(W, 0.12, Z1 - Z0 + 0.1, 0, cabTop, (Z0 + Z1) / 2 + 0.05), color: 0x1d2024 });
  // The airfoil sill along the front edge of the work surface.
  metal.push({ geometry: rod([-HW + POST, TOP + 0.04, Z1 - 0.02], [HW - POST, TOP + 0.04, Z1 - 0.02], 0.045, 14), color: 0xc4cad1 });

  // --- the hood: two side posts, a back wall with its baffle slots, a header and a lit ceiling
  for (const s of [-1, 1]) {
    solid.push({ geometry: boxAt(POST, 4.5, Z1 - Z0, s * (HW - POST / 2), TOP, (Z0 + Z1) / 2), color: 0xdfe3e7 });
  }
  solid.push({ geometry: boxAt(W - 2 * POST, 4.5, 0.12, 0, TOP, Z0 + 0.06), color: 0xf1f2ef });
  solid.push({ geometry: boxAt(W - 2 * POST - 0.02, 4.1, 0.06, 0, TOP + 0.2, Z0 + 0.2), color: 0xeceeea });
  for (const y of [TOP + 0.12, TOP + 2.2, TOP + 4.25]) solid.push({ geometry: boxAt(W - 2 * POST - 0.1, 0.1, 0.02, 0, y, Z0 + 0.24), color: 0x2a2d31 });
  solid.push({ geometry: boxAt(W, 0.62, Z1 - Z0, 0, TOP + 4.5, (Z0 + Z1) / 2), color: 0xc9ced3 });
  solid.push({ geometry: boxAt(W - 2 * POST, 0.05, Z1 - Z0 - 0.2, 0, TOP + 4.45, (Z0 + Z1) / 2 - 0.05), color: 0xf1f2ef });
  glow.push({ geometry: boxAt(W - 1.6, 0.02, 0.6, 0, TOP + 4.43, -0.2), color: 0xfbfff2 });
  // The duct to the roof fan.
  metal.push({ geometry: cylAt(0.5, 1.2, 0, TOP + 5.12, -0.25, { seg: 36 }), color: 0xb7bdc4 });
  metal.push({ geometry: cylAt(0.56, 0.08, 0, TOP + 5.12, -0.25, { seg: 36 }), color: 0x9aa1aa });
  metal.push({ geometry: cylAt(0.53, 0.05, 0, TOP + 5.75, -0.25, { seg: 36 }), color: 0x9aa1aa });
  const head = A.region(0, 192, 1024, 160);
  paintLabel(ctx, head, 'FUME HOOD', { bg: '#c9ced3', fg: '#1f3550' });
  print.push({ geometry: onFace(3.2, 0.5, head, [0, TOP + 4.81, Z1], 'front', 0.003), color: 0xffffff });

  // --- the sash: a framed glass panel raised to 18 inches, sliding in tracks behind the header
  const SZ = Z1 - 0.12;
  const SASH_BOT = TOP + 1.5;
  const SASH_TOP = TOP + 4.6;
  const SW = W - 2 * POST - 0.04;
  glass.push({ geometry: boxAt(SW - 0.12, SASH_TOP - SASH_BOT - 0.1, 0.02, 0, SASH_BOT + 0.08, SZ), color: 0xeaf7ff });
  metal.push({ geometry: boxAt(SW, 0.09, 0.06, 0, SASH_BOT, SZ), color: 0xaeb6bf });
  metal.push({ geometry: rod([-SW / 2 + 0.3, SASH_BOT + 0.04, SZ + 0.08], [SW / 2 - 0.3, SASH_BOT + 0.04, SZ + 0.08], 0.03, 12), color: CHROME });
  for (const s of [-1, 1]) {
    metal.push({ geometry: boxAt(0.06, SASH_TOP - SASH_BOT, 0.06, s * (SW / 2 - 0.03), SASH_BOT, SZ), color: 0xaeb6bf });
    metal.push({ geometry: rod([s * (SW / 2 - 0.3), SASH_BOT + 0.04, SZ + 0.08], [s * (SW / 2 - 0.3), SASH_BOT + 0.04, SZ + 0.02], 0.025, 8), color: CHROME });
  }

  // --- the right post: the airflow monitor and the sash-height sticker
  const PX = HW - POST / 2;
  const mon = A.region(0, 400, 300, 300);
  paintLabel(ctx, mon, ['AIRFLOW', '', 'NORMAL'], { bg: '#2b3138', fg: '#ffffff', radius: 18 });
  print.push({ geometry: onFace(0.26, 0.26, mon, [PX, TOP + 3.2, Z1], 'front', 0.003), color: 0xffffff });
  const fpm = A.region(320, 400, 300, 110);
  ctx.fillStyle = '#04150a'; ctx.fillRect(fpm.x, fpm.y, fpm.w, fpm.h);
  paintLabel(ctx, fpm, '100 fpm', { bg: null, fg: '#4dff7e', family: MONO, weight: 700 });
  glow.push({ geometry: onFace(0.2, 0.073, fpm, [PX, TOP + 3.21, Z1], 'front', 0.006), color: 0xffffff });
  glow.push({ geometry: ballAt(0.025, PX, TOP + 3.1, Z1 + 0.006, 12, [1, 1, 0.5]), color: 0x3dff6a });
  const stick = A.region(640, 400, 380, 160);
  ctx.fillStyle = '#ffd21f'; ctx.fillRect(stick.x, stick.y, stick.w, stick.h);
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.moveTo(stick.x + 20, stick.y + 80); ctx.lineTo(stick.x + 80, stick.y + 30); ctx.lineTo(stick.x + 80, stick.y + 130); ctx.closePath(); ctx.fill();
  paintLabel(ctx, A.region(stick.x + 90, stick.y, 290, 160), ['MAXIMUM', 'SASH HEIGHT'], { bg: null, fg: '#111' });
  print.push({ geometry: onFace(0.3, 0.126, stick, [PX - 0.02, SASH_BOT, Z1], 'front', 0.003).rotateY(0).translate(0, 0, 0), color: 0xffffff });
  // The left post: three service valves, gas, air and vacuum, each with its own colour.
  const LX = -HW + POST / 2;
  [[0x2f63b5, 'GAS'], [0xf08a24, 'AIR'], [0xf2d03a, 'VAC']].forEach(([color, word], i) => {
    const y = TOP + 1.0 + i * 0.5;
    metal.push({ geometry: rod([LX, y, Z1], [LX, y, Z1 + 0.08], 0.035, 14), color: CHROME });
    solid.push({ geometry: rod([LX, y, Z1 + 0.08], [LX, y, Z1 + 0.11], 0.05, 16), color });
    const r = A.region(640 + i * 128, 600, 120, 60);
    paintLabel(ctx, r, word, { bg: `#${new THREE.Color(color).getHexString()}`, fg: word === 'VAC' ? '#111' : '#fff', radius: 8 });
    print.push({ geometry: onFace(0.2, 0.1, r, [LX, y + 0.16, Z1], 'front', 0.003), color: 0xffffff });
  });

  // --- inside: a stand holding a round-bottomed flask, and two reagent bottles
  metal.push({ geometry: boxAt(0.6, 0.04, 0.4, -1.0, TOP, -0.5), color: ENAMEL });
  metal.push({ geometry: cylAt(0.02, 1.6, -1.2, TOP + 0.04, -0.6, { seg: 12 }), color: STEEL });
  metal.push({ geometry: rod([-1.2, TOP + 1.0, -0.6], [-0.85, TOP + 1.0, -0.45], 0.012, 8), color: STEEL });
  const fl = [[0, TOP + 0.62], ...arc(0, TOP + 0.82, 0.2, -Math.PI / 2, Math.PI / 2 - 0.38, 14).slice(1), [0.08, TOP + 1.08], [0.08, TOP + 1.2], [0.07, TOP + 1.2], [0.07, TOP + 1.08], ...arc(0, TOP + 0.82, 0.19, Math.PI / 2 - 0.4, -Math.PI / 2, 14), [0, TOP + 0.63]];
  glass.push({ geometry: lathe(fl, 40).translate(-0.8, 0, -0.45), color: GLASS });
  solid.push({ geometry: lathe([[0, TOP + 0.635], ...arc(0, TOP + 0.82, 0.185, -Math.PI / 2, -0.25, 10).slice(1), [0, TOP + 0.82 - 0.185 * Math.sin(0.25)]], 36).translate(-0.8, 0, -0.45), color: 0x58c27a });
  // The ring sits where the flask is as wide as the ring.
  metal.push({ geometry: ring(0.16, 0.013, V(-0.8, TOP + 0.7, -0.45), UP, 32, 8), color: STEEL });
  metal.push({ geometry: rod([-0.8, TOP + 0.7, -0.61], [-1.2, TOP + 0.7, -0.6], 0.012, 8), color: STEEL });
  for (const [x, z, color] of [[0.8, -0.6, 0x5a2a12], [1.2, -0.3, 0xeaeef0]]) {
    solid.push({ geometry: lathe([[0, TOP], [0.15, TOP], [0.16, TOP + 0.02], [0.16, TOP + 0.5], [0.12, TOP + 0.6], [0.05, TOP + 0.64], [0.05, TOP + 0.7], [0, TOP + 0.7]], 28).translate(x, 0, z), color });
    solid.push({ geometry: cylAt(0.065, 0.08, x, TOP + 0.68, z, { seg: 20 }), color: 0x2f3439 });
  }

  const map = A.texture();
  return assemble(solidMesh(solid), metalMesh(metal), glassMesh(glass, { opacity: 0.16 }), printMesh(print, map), glowMesh(glow, { map: null }));
}

// ===========================================================================
// PHYSICS
// ===========================================================================

// ---------------------------------------------------------------------------
// Linear air track with two gliders, two photogates and a timer
// ---------------------------------------------------------------------------
// Real size: a 2 m (6.5ft) track. Air blown out of rows of tiny holes floats the gliders on a thin
// cushion, so they move with almost no friction. The two gliders have equal mass, and an elastic
// collision between equal masses swaps their velocities: the moving one stops dead and the still one
// moves off at the same speed. The motion is computed exactly that way, by two point particles that
// pass through each other and are then sorted (the standard trick), which is the same thing.

const AIR_TRACK = { L: 6.5, APEX: 0.45, HALF: 0.13, GLIDER: 0.6, STOP: 3.15, SPEED: 1.2, FLAG: 0.2 };

function airTrack() {
  const solid = [];
  const metal = [];
  const print = [];
  const glow = [];
  const A = makeAtlas(1024, 256);
  const ctx = A.ctx;
  const T = AIR_TRACK;
  const X0 = -T.L / 2;
  const X1 = T.L / 2;
  const AL = 0xc3c9d0;

  // --- the track: a square aluminium tube turned 45 degrees, on a support rail and three feet
  const top = T.APEX;
  const mid = T.APEX - T.HALF;
  const bot = T.APEX - 2 * T.HALF;
  metal.push({ geometry: extrudeX([[0, top], [-T.HALF, mid], [0, bot], [T.HALF, mid]], X0, X1), color: AL });
  solid.push({ geometry: boxAt(T.L - 0.2, 0.1, 0.09, 0, bot - 0.08, 0), color: 0x3a4048 });
  for (const x of [-2.7, 0, 2.7]) {
    solid.push({ geometry: boxAt(0.12, bot - 0.08, 0.1, x, 0, 0), color: 0x2b3036 });
    solid.push({ geometry: boxAt(0.16, 0.03, 0.42, x, 0, 0), color: 0x2b3036 });
    for (const s of [-1, 1]) metal.push({ geometry: lathe([[0, 0], [0.03, 0], [0.03, 0.01], [0.008, 0.012], [0.008, 0.06], [0.025, 0.06], [0.025, 0.075], [0, 0.075]], 14).translate(x, -0.005, s * 0.18), color: STEEL });
  }
  // The air holes: two staggered rows down each top face.
  const holes = A.region(0, 0, 1024, 32);
  ctx.fillStyle = '#c3c9d0';
  ctx.fillRect(holes.x, holes.y, holes.w, holes.h);
  ctx.fillStyle = '#4b525b';
  for (let i = 0; i < 128; i++) {
    for (const row of [0, 1]) {
      ctx.beginPath();
      ctx.arc(holes.x + (i + row * 0.5 + 0.25) * 8, holes.y + 10 + row * 12, 2.3, 0, TAU);
      ctx.fill();
    }
  }
  const faceW = 0.1;
  for (const s of [-1, 1]) {
    const g = quad(T.L - 0.3, faceW, holes).rotateX(s > 0 ? -Math.PI / 4 : -3 * Math.PI / 4);
    const nrm = V(0, 1, s).normalize();
    g.translate(0, top - T.HALF / 2 + nrm.y * 0.002, s * T.HALF / 2 + nrm.z * 0.002);
    print.push({ geometry: g, color: 0xffffff });
  }
  // A 200 cm scale on the lower front face.
  const scale = A.region(0, 48, 1024, 64);
  ctx.fillStyle = '#e9ecef';
  ctx.fillRect(scale.x, scale.y, scale.w, scale.h);
  ctx.strokeStyle = '#1b2430';
  ctx.fillStyle = '#1b2430';
  for (let cm = 0; cm <= 200; cm += 2) {
    const x = scale.x + 12 + (cm / 200) * (scale.w - 24);
    const major = cm % 10 === 0;
    ctx.lineWidth = major ? 2.4 : 1.2;
    ctx.beginPath(); ctx.moveTo(x, scale.y); ctx.lineTo(x, scale.y + (major ? 26 : 12)); ctx.stroke();
    if (cm % 20 === 0) {
      ctx.font = `800 24px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(String(cm), x, scale.y + 56);
    }
  }
  const sg = quad(6.2, 0.09, scale).rotateX(Math.PI / 4);
  sg.translate(0, bot + T.HALF / 2 - 0.0015, T.HALF / 2 + 0.0015);
  print.push({ geometry: sg, color: 0xffffff });

  // --- the ends: an air inlet block with its hose to the blower, and a rubber-band bumper at each end
  for (const s of [-1, 1]) {
    solid.push({ geometry: boxAt(0.12, 0.34, 0.34, s * (X1 + 0.06), bot - 0.04, 0), color: 0x2f3a46 });
    for (const zz of [-0.1, 0.1]) solid.push({ geometry: cylAt(0.012, 0.26, s * (T.STOP + 0.04), mid, zz, { seg: 10 }), color: 0x2f3a46 });
    solid.push({ geometry: boxAt(0.012, 0.03, 0.2, s * (T.STOP + 0.034), top - 0.01, 0), color: 0xf08a24 });
  }
  metal.push({ geometry: rod([X0 - 0.12, mid, 0], [X0 - 0.22, mid, 0], 0.035, 14), color: STEEL });
  const hose = smooth([[X0 - 0.2, mid, 0], [X0 - 0.38, mid - 0.05, -0.1], [X0 - 0.4, 0.12, -0.5], [X0 - 0.1, 0.12, -0.75], [X0 + 0.25, 0.25, -0.8]], 48);
  solid.push({ geometry: tubeGeo(hose, 0.055, { sides: 14 }), color: 0x5b6470 });
  for (let i = 4; i < hose.length - 4; i += 3) solid.push({ geometry: ring(0.058, 0.006, hose[i], hose[i + 1].clone().sub(hose[i - 1]), 18, 5), color: 0x4a525c });
  solid.push({ geometry: slab(0.8, 0.55, 0.5, 0.08, X0 + 0.65, 0, -0.85), color: 0x2f63b5 });
  solid.push({ geometry: rod([X0 + 0.25, 0.25, -0.8], [X0 + 0.3, 0.25, -0.8], 0.07, 16), color: 0x24282d });
  const blower = A.region(0, 128, 320, 96);
  paintLabel(ctx, blower, ['AIR SUPPLY', 'blower'], { bg: '#2f63b5', fg: '#ffffff' });
  print.push({ geometry: onFace(0.6, 0.18, blower, [X0 + 0.65, 0.3, -0.575], 'front', 0.002), color: 0xffffff });
  solid.push({ geometry: rod([X0 + 0.85, 0.15, -0.575], [X0 + 0.85, 0.15, -0.54], 0.04, 16), color: 0xe0533a });

  // --- two photogates over the track, and the timer they feed
  for (const gx of [-0.9, 1.1]) {
    for (const s of [-1, 1]) {
      solid.push({ geometry: boxAt(0.06, 0.8, 0.06, gx, 0, s * 0.3), color: 0xf2c230 });
      solid.push({ geometry: boxAt(0.14, 0.02, 0.14, gx, 0, s * 0.3), color: 0x2b3036 });
      solid.push({ geometry: boxAt(0.05, 0.05, 0.05, gx, 0.6, s * 0.255), color: 0x1b1d20 });
      glow.push({ geometry: plain(ballAt(0.01, gx, 0.66, s * 0.26, 8), A), color: 0xff3b2a });
    }
    solid.push({ geometry: boxAt(0.06, 0.06, 0.66, gx, 0.8, 0), color: 0xf2c230 });
  }
  const TX = 0.1;
  const TZ = -0.75;
  solid.push({ geometry: slab(0.6, 0.35, 0.22, 0.03, TX, 0, TZ), color: 0xe6e9ec });
  const timer = A.region(352, 128, 300, 100);
  ctx.fillStyle = '#081a10'; ctx.fillRect(timer.x, timer.y, timer.w, timer.h);
  const dtText = `${(T.FLAG / T.SPEED).toFixed(3)} s`;
  paintLabel(ctx, timer, dtText, { bg: null, fg: '#57ff8a', family: MONO, weight: 700 });
  glow.push({ geometry: onFace(0.36, 0.12, timer, [TX, 0.11, TZ + 0.175], 'front', 0.003), color: 0xffffff });
  const tlab = A.region(672, 128, 300, 60);
  paintLabel(ctx, tlab, 'PHOTOGATE TIMER', { bg: '#e6e9ec', fg: '#1f3550' });
  print.push({ geometry: onFace(0.4, 0.08, tlab, [TX, 0.03, TZ + 0.175], 'front', 0.002).translate(0, 0.0, 0), color: 0xffffff });
  for (const gx of [-0.9, 1.1]) {
    const cable = smooth([[gx, 0.1, -0.33], [gx * 0.7, 0.02, -0.5], [TX + gx * 0.2, 0.02, TZ + 0.1], [TX + gx * 0.2, 0.08, TZ - 0.17]], 24);
    solid.push({ geometry: tubeGeo(cable, 0.012, { sides: 6 }), color: 0x1d1f22 });
  }

  // --- the gliders: a thick inverted V riding just clear of the track, a flag card on top
  const makeGlider = (color) => {
    const parts = [];
    const hg = T.GLIDER / 2;
    parts.push({ geometry: extrudeX([[0, top + 0.056], [0.175, top - 0.119], [0.152, top - 0.14], [0, top + 0.012], [-0.152, top - 0.14], [-0.175, top - 0.119]], -hg, hg), color });
    parts.push({ geometry: boxAt(T.FLAG, 0.17, 0.01, 0, top + 0.05, 0), color: 0x15171a });
    parts.push({ geometry: boxAt(0.08, 0.03, 0.05, 0, top + 0.045, 0), color: 0x2b2f35 });
    for (const s of [-1, 1]) {
      parts.push({ geometry: boxAt(0.03, 0.06, 0.07, s * (hg + 0.012), top - 0.02, 0), color: 0x2b2f35 });
      for (const zs of [-1, 1]) parts.push({ geometry: rod([s * 0.15, top - 0.12, zs * 0.155], [s * 0.15, top - 0.12, zs * 0.22], 0.014, 10), color: 0xc9a24a });
    }
    const g = group(solidMesh(parts, { roughness: 0.42 }));
    return g;
  };
  const gliderA = makeGlider(0xe0443a);
  const gliderB = makeGlider(0x2f7fe0);

  const map = A.texture();
  const root = assemble(solidMesh(solid), metalMesh(metal), printMesh(print, map), glowMesh(glow, { map }));
  root.add(gliderA, gliderB);

  const lo = -T.STOP + T.GLIDER / 2;
  const hi = T.STOP - T.GLIDER / 2 - T.GLIDER;
  const span = hi - lo;
  const tri = (x) => {
    const p = ((x - lo) % (2 * span) + 2 * span) % (2 * span);
    return lo + (p < span ? p : 2 * span - p);
  };
  // Particle 1 starts at -2.0 moving right; particle 2 rests at 0.
  const place = (t) => {
    const y1 = tri(-2.0 + T.SPEED * t);
    const y2 = 0;
    gliderA.position.x = Math.min(y1, y2);
    gliderB.position.x = Math.max(y1, y2) + T.GLIDER;
  };
  let t = 0;
  place(0);
  root.userData.tick = {
    update(dt) {
      if (reducedMotion()) return;
      t = (t + Math.min(dt || 0, 0.1)) % (2 * span / T.SPEED);
      place(t);
    },
    dispose() {},
  };
  return root;
}

// ---------------------------------------------------------------------------
// Hooke's law: a spring on a clamp stand, three 100 g slotted masses and a half-metre rule
// ---------------------------------------------------------------------------

function hookesLaw() {
  const solid = [];
  const metal = [];
  const print = [];
  const A = makeAtlas(512, 1024);
  const ctx = A.ctx;
  const RX = -0.22;
  const RZ = -0.1;
  retortStand(solid, metal, 0, 0, { w: 0.72, d: 0.44, rodX: RX, rodZ: RZ, height: 2.2 });

  // --- the arm, its hook, and the spring hanging from it
  const SX = 0.04;
  const SZ = 0.02;
  const AY = 1.97;
  bossAndArm(metal, solid, RX, RZ, AY, [SX + 0.02, AY, SZ]);
  metal.push({ geometry: tubeGeo(smooth([[SX + 0.02, AY, SZ], [SX, AY - 0.02, SZ], [SX, AY - 0.05, SZ], [SX - 0.012, AY - 0.06, SZ]], 12), 0.005, { sides: 6 }), color: STEEL });
  const SPRING_TOP = AY - 0.1;
  const SPRING_BOT = 1.32;
  const coil = helixPoints(V(SX, SPRING_TOP, SZ), V(0, -1, 0), 0.045, SPRING_TOP - SPRING_BOT, 24, 20);
  metal.push({ geometry: tubeGeo(coil, 0.0055, { sides: 7 }), color: 0xc6ccd4 });
  metal.push({ geometry: ring(0.022, 0.005, V(SX, SPRING_TOP + 0.03, SZ), V(1, 0, 0), 16, 6), color: 0xc6ccd4 });
  // The ends of the coil bend in to the axis and out into the two end loops.
  metal.push({ geometry: rod(coil[0], [SX, SPRING_TOP + 0.01, SZ], 0.005, 6), color: 0xc6ccd4 });
  metal.push({ geometry: rod(coil[coil.length - 1], [SX, SPRING_BOT - 0.01, SZ], 0.005, 6), color: 0xc6ccd4 });
  metal.push({ geometry: ring(0.02, 0.005, V(SX, SPRING_BOT - 0.03, SZ), V(1, 0, 0), 16, 6), color: 0xc6ccd4 });

  // --- the mass hanger and three slotted masses
  const HY = SPRING_BOT - 0.05;
  metal.push({ geometry: ring(0.016, 0.004, V(SX, HY, SZ), V(0, 0, 1), 14, 6), color: 0x8f969e });
  metal.push({ geometry: rod([SX, HY - 0.016, SZ], [SX, 1.03, SZ], 0.006, 8), color: 0x8f969e });
  metal.push({ geometry: cylAt(0.07, 0.012, SX, 1.02, SZ, { seg: 28 }), color: 0x8f969e });
  const R = 0.08;
  const w = 0.009;
  const rh = 0.012;
  const slotted = () => {
    const s = new THREE.Shape();
    const a0 = Math.PI / 2 + Math.asin(w / R);
    const a1 = Math.PI / 2 - Math.asin(w / R) + TAU;
    s.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
    s.absarc(0, 0, R, a0, a1, false);
    const b0 = Math.PI / 2 - Math.asin(w / rh);
    const b1 = Math.PI / 2 + Math.asin(w / rh) - TAU;
    s.lineTo(Math.cos(b0) * rh, Math.sin(b0) * rh);
    s.absarc(0, 0, rh, b0, b1, true);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 28 });
    return g.rotateX(-Math.PI / 2);
  };
  const lbl = A.region(176, 0, 256, 64);
  paintLabel(ctx, lbl, '100 g', { bg: null, fg: '#3a2a08' });
  for (let i = 0; i < 3; i++) {
    const y = 1.032 + i * 0.032;
    metal.push({ geometry: slotted().translate(SX, y, SZ), color: i % 2 ? 0xc9a24a : 0xd1ad55 });
    print.push({ geometry: cylPatch(R + 0.0012, y + 0.004, y + 0.026, -0.42, 0.42, lbl, { cx: SX, cz: SZ, nu: 8 }), color: 0xffffff });
  }
  // The pointer: a red needle on the hanger rod reaching to the rule.
  const PY = 1.16;
  solid.push({ geometry: rod([SX, PY, SZ], [0.24, PY, SZ + 0.03], 0.004, 6, 0.0015), color: 0xd8302a });
  solid.push({ geometry: ballAt(0.01, SX, PY, SZ, 8), color: 0xd8302a });

  // --- the half-metre rule standing in its own foot, with a centimetre scale
  const RU = { x: 0.27, z: 0.04, w: 0.11, y0: 0.07, len: 0.5 / 0.3048 };
  solid.push({ geometry: boxAt(0.16, 0.05, 0.12, RU.x, 0.04, RU.z - 0.02), color: 0x3a4048 });
  solid.push({ geometry: boxAt(RU.w, RU.len, 0.02, RU.x, RU.y0, RU.z), color: 0xe9c46a });
  const strip = A.region(0, 0, 160, 1024);
  ctx.fillStyle = '#f0cf72';
  ctx.fillRect(strip.x, strip.y, strip.w, strip.h);
  ctx.strokeStyle = '#1b2430';
  ctx.fillStyle = '#1b2430';
  for (let mm = 0; mm <= 500; mm += 5) {
    const py = strip.y + strip.h * (1 - mm / 500);
    const major = mm % 50 === 0;
    const cm = mm % 10 === 0;
    ctx.lineWidth = major ? 3 : 1.6;
    ctx.beginPath(); ctx.moveTo(strip.x, py); ctx.lineTo(strip.x + (major ? 60 : cm ? 40 : 22), py); ctx.stroke();
    if (major && mm > 0 && mm < 500) {
      ctx.font = `800 34px ${SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(mm / 10), strip.x + 70, py);
    }
  }
  ctx.font = `800 26px ${SANS}`;
  ctx.fillText('cm', strip.x + 92, strip.y + 1000);
  print.push({ geometry: onFace(RU.w, RU.len, strip, [RU.x, RU.y0 + RU.len / 2, RU.z + 0.01], 'front', 0.001), color: 0xffffff });

  const map = A.texture();
  return assemble(solidMesh(solid), metalMesh(metal), printMesh(print, map));
}

// ---------------------------------------------------------------------------
// Oscilloscope and signal generator on a lab cart
// ---------------------------------------------------------------------------
// Real size: a 2.2ft x 1.5ft cart with its top shelf at 2.55ft. The generator is set to a 1.000 kHz
// sine and cabled into channel 1. The screen is a canvas redrawn about 20 times a second: ten
// divisions across at 200 microseconds each is two milliseconds, which is two cycles of 1 kHz.

const SCOPE = { freqHz: 1000, timePerDiv: 200e-6, voltsPerDiv: 1, amplitude: 2.5 };

function oscilloscopeCart() {
  const solid = [];
  const metal = [];
  const print = [];
  const glow = [];
  const A = makeAtlas(1024, 512);
  const ctx = A.ctx;

  // --- the cart
  const CW = 2.2;
  const CD = 1.5;
  const TOP = 2.55;
  const LOW = 0.62;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = sx * (CW / 2 - 0.06);
      const z = sz * (CD / 2 - 0.06);
      metal.push({ geometry: cylAt(0.035, TOP - 0.2, x, 0.2, z, { seg: 12 }), color: 0x3b4652 });
      metal.push({ geometry: rod([x, 0.2, z], [x, 0.14, z], 0.02, 8), color: STEEL });
      solid.push({ geometry: rod([x - 0.04, 0.09, z], [x + 0.04, 0.09, z], 0.09, 18), color: 0x1d1f22 });
      metal.push({ geometry: boxAt(0.1, 0.06, 0.04, x, 0.1, z - 0.06), color: 0x8f969e });
    }
  }
  for (const y of [LOW, TOP]) {
    solid.push({ geometry: slab(CW, CD, 0.06, 0.06, 0, y - 0.06, 0), color: 0xd4d9de });
    for (const [w, d, x, z] of [[CW, 0.04, 0, CD / 2 - 0.02], [CW, 0.04, 0, -CD / 2 + 0.02], [0.04, CD, CW / 2 - 0.02, 0], [0.04, CD, -CW / 2 + 0.02, 0]]) {
      solid.push({ geometry: boxAt(w, 0.05, d, x, y, z), color: 0xc4cad0 });
    }
  }
  metal.push({ geometry: tubeGeo(smooth([[-0.9, TOP, -CD / 2 + 0.02], [-0.9, TOP + 0.3, -CD / 2 - 0.03], [0.9, TOP + 0.3, -CD / 2 - 0.03], [0.9, TOP, -CD / 2 + 0.02]], 30), 0.03, { sides: 10 }), color: 0x3b4652 });

  // --- the oscilloscope
  const OX = -0.35;
  const OZ = 0.0;
  const OW = 1.3;
  const OH = 0.7;
  const OD = 0.95;
  const FZ = OZ + OD / 2;
  solid.push({ geometry: slab(OW, OD, OH, 0.05, OX, TOP + 0.04, OZ), color: 0xe3e6ea });
  for (const sx of [-1, 1]) solid.push({ geometry: boxAt(0.1, 0.04, 0.1, OX + sx * 0.5, TOP, OZ + 0.3), color: BLACK });
  solid.push({ geometry: boxAt(OW - 0.06, OH - 0.08, 0.02, OX, TOP + 0.08, FZ), color: 0x2e3440 });
  // The screen bezel; the screen itself is its own mesh with its own canvas (below).
  const SW = 0.66;
  const SH = 0.495;
  const SCX = OX - 0.24;
  const SCY = TOP + 0.43;
  solid.push({ geometry: boxAt(SW + 0.05, SH + 0.05, 0.02, SCX, SCY - SH / 2 - 0.025, FZ + 0.012), color: 0x15181c });
  // Knobs: big vertical and timebase knobs, small ones, coloured channel rings.
  const knob = (x, y, r, color, ringColor = null) => {
    solid.push({ geometry: rod([x, y, FZ + 0.02], [x, y, FZ + 0.06], r, 20, r * 0.92), color });
    if (ringColor) solid.push({ geometry: rod([x, y, FZ + 0.02], [x, y, FZ + 0.03], r * 1.3, 20), color: ringColor });
    solid.push({ geometry: rod([x, y + r * 0.3, FZ + 0.061], [x, y + r * 0.85, FZ + 0.061], 0.004, 6), color: 0xffffff });
  };
  const KX = OX + 0.28;
  knob(KX, TOP + 0.55, 0.05, 0x3b4048, 0xf2d03a);
  knob(KX + 0.2, TOP + 0.55, 0.05, 0x3b4048, 0x3fc7e8);
  knob(KX + 0.1, TOP + 0.33, 0.06, 0x3b4048);
  for (let i = 0; i < 4; i++) knob(KX - 0.05 + i * 0.1, TOP + 0.2, 0.025, 0x5a616b);
  for (let i = 0; i < 4; i++) solid.push({ geometry: boxAt(0.06, 0.035, 0.02, KX - 0.05 + i * 0.1, TOP + 0.64, FZ + 0.02), color: i === 0 ? 0xf2d03a : 0x8c96a1 });
  // BNC inputs.
  for (const [i, color] of [[0, 0xf2d03a], [1, 0x3fc7e8]]) {
    const x = KX - 0.02 + i * 0.22;
    metal.push({ geometry: rod([x, TOP + 0.11, FZ + 0.02], [x, TOP + 0.11, FZ + 0.06], 0.022, 14), color: CHROME });
    solid.push({ geometry: rod([x, TOP + 0.11, FZ + 0.02], [x, TOP + 0.11, FZ + 0.025], 0.035, 14), color });
  }
  const olab = A.region(0, 0, 512, 64);
  paintLabel(ctx, olab, 'DIGITAL OSCILLOSCOPE', { bg: '#2e3440', fg: '#dfe6ee' });
  print.push({ geometry: onFace(0.48, 0.06, olab, [SCX, TOP + 0.115, FZ + 0.012], 'front', 0.002), color: 0xffffff });
  // Vents on the side.
  for (let i = 0; i < 6; i++) solid.push({ geometry: boxAt(0.01, 0.03, 0.5, OX + OW / 2 + 0.002, TOP + 0.2 + i * 0.07, OZ - 0.05), color: 0x9aa2ab });

  // --- the signal generator
  const GX = 0.7;
  const GZ = 0.05;
  const GW = 0.72;
  const GH = 0.34;
  const GD = 0.8;
  const GF = GZ + GD / 2;
  solid.push({ geometry: slab(GW, GD, GH, 0.04, GX, TOP + 0.02, GZ), color: 0x264d7a });
  solid.push({ geometry: boxAt(GW - 0.05, GH - 0.05, 0.015, GX, TOP + 0.045, GF), color: 0x1d3a5e });
  const disp = A.region(0, 96, 512, 128);
  ctx.fillStyle = '#04150a'; ctx.fillRect(disp.x, disp.y, disp.w, disp.h);
  paintLabel(ctx, disp, '1.000 kHz  SINE', { bg: null, fg: '#4dff7e', family: MONO, weight: 700 });
  glow.push({ geometry: onFace(0.36, 0.09, disp, [GX - 0.12, TOP + 0.25, GF + 0.008], 'front', 0.003), color: 0xffffff });
  solid.push({ geometry: rod([GX + 0.24, TOP + 0.2, GF + 0.01], [GX + 0.24, TOP + 0.2, GF + 0.07], 0.07, 28, 0.065), color: 0xd9dde2 });
  solid.push({ geometry: rod([GX + 0.24, TOP + 0.24, GF + 0.071], [GX + 0.24, TOP + 0.26, GF + 0.071], 0.006, 6), color: BLACK });
  const wave = A.region(512, 96, 384, 96);
  ctx.fillStyle = '#d6dde5'; ctx.fillRect(wave.x, wave.y, wave.w, wave.h);
  ctx.strokeStyle = '#1d3a5e';
  ctx.lineWidth = 6;
  for (let k = 0; k < 3; k++) {
    const x0 = wave.x + 16 + k * 124;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const x = x0 + i * 2.4;
      const ph = (i / 40) * TAU;
      const y = k === 0 ? Math.sin(ph) : k === 1 ? (Math.sin(ph) >= 0 ? 1 : -1) : (2 / Math.PI) * Math.asin(Math.sin(ph));
      if (i === 0) ctx.moveTo(x, wave.y + 48 - y * 26); else ctx.lineTo(x, wave.y + 48 - y * 26);
    }
    ctx.stroke();
  }
  for (let k = 0; k < 3; k++) {
    solid.push({ geometry: boxAt(0.08, 0.05, 0.02, GX - 0.26 + k * 0.1, TOP + 0.08, GF + 0.008), color: k === 0 ? 0x4dff7e : 0xd6dde5 });
  }
  print.push({ geometry: onFace(0.29, 0.0725, wave, [GX - 0.16, TOP + 0.155, GF + 0.008], 'front', 0.002), color: 0xffffff });
  metal.push({ geometry: rod([GX + 0.24, TOP + 0.08, GF + 0.01], [GX + 0.24, TOP + 0.08, GF + 0.05], 0.022, 14), color: CHROME });
  const glab = A.region(512, 0, 512, 64);
  paintLabel(ctx, glab, 'SIGNAL GENERATOR', { bg: '#264d7a', fg: '#ffffff' });
  print.push({ geometry: onFace(0.5, 0.0625, glab, [GX, TOP + 0.335, GF], 'front', 0.002), color: 0xffffff });

  // --- the BNC cable from the generator's output to channel 1, hanging in front of the shelf
  const cable = smooth([[GX + 0.24, TOP + 0.08, GF + 0.05], [GX + 0.24, TOP + 0.06, GF + 0.2], [GX + 0.05, TOP - 0.08, CD / 2 + 0.12], [0.1, TOP - 0.14, CD / 2 + 0.14], [KX - 0.02, TOP - 0.02, CD / 2 + 0.06], [KX - 0.02, TOP + 0.11, FZ + 0.08]], 60);
  solid.push({ geometry: tubeGeo(cable, 0.014, { sides: 8 }), color: 0x1d1f22 });
  metal.push({ geometry: rod([KX - 0.02, TOP + 0.11, FZ + 0.06], [KX - 0.02, TOP + 0.11, FZ + 0.1], 0.024, 12), color: CHROME });

  // --- the lower shelf: a lab manual and a box of probes
  solid.push({ geometry: boxAt(0.6, 0.12, 0.8, -0.5, LOW, 0), color: 0x2f8fa8 });
  const man = A.region(512, 240, 480, 96);
  paintLabel(ctx, man, 'LAB MANUAL', { bg: '#2f8fa8', fg: '#ffffff' });
  print.push({ geometry: onFace(0.55, 0.11, man, [-0.5, LOW + 0.06, 0.4], 'front', 0.002), color: 0xffffff });
  solid.push({ geometry: boxAt(0.5, 0.25, 0.4, 0.4, LOW, 0.1), color: 0xd98c2b });
  const probes = A.region(512, 352, 480, 96);
  paintLabel(ctx, probes, 'PROBES', { bg: '#d98c2b', fg: '#ffffff' });
  print.push({ geometry: onFace(0.4, 0.08, probes, [0.4, LOW + 0.13, 0.3], 'front', 0.002), color: 0xffffff });

  // --- the screen: a canvas of its own, redrawn as the trace moves
  const SC = makeAtlas(512, 384);
  const screenTex = SC.texture();
  const drawScreen = (phase) => {
    const c = SC.ctx;
    const w = SC.width;
    const h = SC.height;
    c.fillStyle = '#061008';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(90,150,120,0.45)';
    c.lineWidth = 1.5;
    for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(16 + i * 48, 16); c.lineTo(16 + i * 48, 336); c.stroke(); }
    for (let j = 0; j <= 8; j++) { c.beginPath(); c.moveTo(16, 16 + j * 40); c.lineTo(496, 16 + j * 40); c.stroke(); }
    c.strokeStyle = 'rgba(120,190,150,0.7)';
    c.beginPath(); c.moveTo(256, 16); c.lineTo(256, 336); c.moveTo(16, 176); c.lineTo(496, 176); c.stroke();
    const trace = (width, style) => {
      c.strokeStyle = style;
      c.lineWidth = width;
      c.beginPath();
      for (let x = 16; x <= 496; x += 3) {
        const tSec = ((x - 16) / 48) * SCOPE.timePerDiv;
        const v = SCOPE.amplitude * Math.sin(TAU * SCOPE.freqHz * tSec + phase);
        const y = 176 - (v / SCOPE.voltsPerDiv) * 40;
        if (x === 16) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
    };
    trace(9, 'rgba(255,225,60,0.25)');
    trace(3.5, '#ffe73c');
    c.fillStyle = '#ffe73c';
    c.font = `700 20px ${MONO}`;
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.fillText('CH1 1.00V', 20, 350);
    c.fillStyle = '#cfe8d8';
    c.fillText('200µs', 200, 350);
    c.fillText('f=1.000kHz', 330, 350);
    screenTex.needsUpdate = true;
  };
  drawScreen(0);
  const screen = glowMesh([{ geometry: quad(SW, SH, SC.region(0, 0, 512, 384)).translate(SCX, SCY, FZ + 0.024), color: 0xffffff }], { map: screenTex });

  const map = A.texture();
  const root = assemble(solidMesh(solid), metalMesh(metal), printMesh(print, map), glowMesh(glow, { map }), screen);
  let t = 0;
  let last = -1;
  root.userData.tick = {
    update(dt) {
      if (reducedMotion()) return;
      t += Math.min(dt || 0, 0.1);
      if (t - last < 0.05) return;
      last = t;
      drawScreen(-t * 1.6);
    },
    dispose() {},
  };
  return root;
}

// ---------------------------------------------------------------------------
// Ripple tank: two dippers making circular waves that interfere, lit from above onto a white screen
// ---------------------------------------------------------------------------
// Real size: a 1.9ft square tray on legs 1ft high, the lamp about 2.4ft up. The two dippers vibrate
// together, so each makes circular ripples and where they cross they add (bright and dark lines) or
// cancel (quiet lines). The lamp shines through the water onto the screen below, where each crest
// acts like a little lens and draws a bright line. The pattern is one canvas, painted from that sum
// a few times a second, with the water on its top half and the screen on its bottom half.

const RIPPLE = { half: 0.85, waterY: 1.07, sources: [[-0.17, -0.55], [0.17, -0.55]], wavelength: 0.12, hz: 1.1 };

function rippleTank() {
  const solid = [];
  const metal = [];
  const glass = [];
  const print = [];
  const glow = [];
  const dip = [];
  const A = makeAtlas(512, 128);
  const ctx = A.ctx;
  const R = RIPPLE;
  const H = 0.95;

  // --- the tray: four walls, foam beaches round the inside, a glass floor
  const FY = 1.0;
  for (const s of [-1, 1]) {
    solid.push({ geometry: boxAt(1.9, 0.13, 0.06, 0, FY, s * (H - 0.03)), color: 0x2b4f7a });
    solid.push({ geometry: boxAt(0.06, 0.13, 1.9, s * (H - 0.03), FY, 0), color: 0x2b4f7a });
    solid.push({ geometry: boxAt(1.78, 0.05, 0.08, 0, FY + 0.01, s * (H - 0.1)), color: 0x6c7480 });
    solid.push({ geometry: boxAt(0.08, 0.05, 1.62, s * (H - 0.1), FY + 0.01, 0), color: 0x6c7480 });
  }
  glass.push({ geometry: boxAt(1.8, 0.012, 1.8, 0, FY - 0.006, 0), color: 0xdcefff });
  // --- the legs, and the white screen under the tank
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    metal.push({ geometry: cylAt(0.022, FY, sx * (H - 0.05), 0, sz * (H - 0.05), { seg: 12 }), color: STEEL });
    solid.push({ geometry: ballAt(0.035, sx * (H - 0.05), 0.012, sz * (H - 0.05), 10, [1, 0.5, 1]), color: BLACK });
  }
  solid.push({ geometry: boxAt(2.1, 0.012, 2.1, 0, 0, 0), color: 0xdfe3e6 });

  // --- the lamp on its pillar above the middle of the tank
  const LX = -H + 0.04;
  const LZ = -H + 0.04;
  metal.push({ geometry: cylAt(0.018, 1.45, LX, FY + 0.13, LZ, { seg: 12 }), color: STEEL });
  metal.push({ geometry: rod([LX, 2.52, LZ], [0, 2.52, 0], 0.014, 10), color: STEEL });
  solid.push({ geometry: lathe([[0, 2.32], [0.12, 2.32], [0.12, 2.34], [0.08, 2.48], [0.04, 2.52], [0, 2.52]], 32), color: 0x2f3a46 });
  glow.push({ geometry: plain(cylAt(0.1, 0.006, 0, 2.316, 0, { seg: 32 }), A), color: 0xfff6d6 });

  // --- the dipper: a beam hung on rubber bands, a motor, and two ball dippers on stalks
  const DZ = -0.55;
  for (const s of [-1, 1]) {
    metal.push({ geometry: cylAt(0.014, 0.3, s * (H - 0.03), FY + 0.13, DZ, { seg: 10 }), color: STEEL });
    solid.push({ geometry: rod([s * (H - 0.03), FY + 0.42, DZ], [s * 0.5, R.waterY + 0.11, DZ], 0.006, 6), color: 0xf08a24 });
  }
  dip.push({ geometry: boxAt(1.0, 0.03, 0.06, 0, 0.09, 0), color: 0xd9dde2 });
  dip.push({ geometry: rod([-0.06, 0.15, 0], [0.06, 0.15, 0], 0.04, 18), color: 0x1d1f22 });
  dip.push({ geometry: boxAt(0.1, 0.03, 0.07, 0, 0.12, 0), color: 0xd23b2b });
  for (const [sx] of R.sources) {
    dip.push({ geometry: rod([sx, 0.09, 0], [sx, 0.02, 0], 0.006, 8), color: 0x8f969e });
    dip.push({ geometry: ballAt(0.022, sx, 0.012, 0, 12), color: 0xf2d03a });
  }
  const dipRoot = group(solidMesh(dip, { roughness: 0.45 }));
  dipRoot.position.set(0, R.waterY - 0.01, DZ);

  // --- the control box: motor frequency and strobe
  solid.push({ geometry: slab(0.5, 0.35, 0.2, 0.03, 1.4, 0, 0.6), color: 0xe6e9ec });
  const freq = A.region(0, 0, 256, 80);
  ctx.fillStyle = '#081a10'; ctx.fillRect(freq.x, freq.y, freq.w, freq.h);
  paintLabel(ctx, freq, '12.0 Hz', { bg: null, fg: '#57ff8a', family: MONO, weight: 700 });
  glow.push({ geometry: onFace(0.24, 0.075, freq, [1.36, 0.12, 0.775], 'front', 0.003), color: 0xffffff });
  const strobe = A.region(272, 0, 224, 80);
  paintLabel(ctx, strobe, ['MOTOR', 'STROBE'], { bg: '#e6e9ec', fg: '#1f3550' });
  print.push({ geometry: onFace(0.13, 0.046, strobe, [1.56, 0.12, 0.775], 'front', 0.002), color: 0xffffff });
  // The motor's lead runs up over the back wall and down to the bench, never through the water.
  solid.push({ geometry: tubeGeo(smooth([[0.06, R.waterY + 0.12, DZ], [0.12, R.waterY + 0.2, -0.82], [0.2, FY + 0.2, -1.02], [0.35, 0.5, -1.12], [0.75, 0.04, -1.0], [1.12, 0.03, 0.3], [1.16, 0.08, 0.6]], 60), 0.01, { sides: 6 }), color: 0x1d1f22 });

  // --- the waves: one canvas, water on top, screen below
  const N = 160;
  const WV = makeAtlas(N, N * 2);
  const waveTex = WV.texture();
  waveTex.wrapS = THREE.ClampToEdgeWrapping;
  const image = WV.ctx.createImageData(N, N * 2);
  const k = TAU / R.wavelength;
  const cell = (2 * R.half) / N;
  // Distances from each source to every pixel, worked out once.
  const dist = R.sources.map(([sx, sz]) => {
    const d = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -R.half + (i + 0.5) * cell;
      const z = -R.half + (j + 0.5) * cell;
      d[j * N + i] = Math.hypot(x - sx, z - sz);
    }
    return d;
  });
  const paintWaves = (phase) => {
    const data = image.data;
    for (let p = 0; p < N * N; p++) {
      let h = 0;
      for (const d of dist) {
        const r = Math.max(d[p], 0.02);
        h += Math.sin(k * r - phase) / Math.sqrt(r / 0.1 + 1);
      }
      const v = Math.max(-1, Math.min(1, h * 0.8));
      // Water: teal, lighter on the crests.
      const w = p * 4;
      data[w] = 70 + v * 40;
      data[w + 1] = 140 + v * 45;
      data[w + 2] = 170 + v * 40;
      data[w + 3] = 255;
      // Screen: crests focus the light into bright lines, troughs spread it thin.
      const focus = v > 0 ? v ** 0.7 : -((-v) ** 1.3);
      const s = (N * N + p) * 4;
      const b = 175 + focus * 80;
      data[s] = b;
      data[s + 1] = b + 4;
      data[s + 2] = b + 10;
      data[s + 3] = 255;
    }
    WV.ctx.putImageData(image, 0, 0);
    waveTex.needsUpdate = true;
  };
  paintWaves(0);
  const water = quad(2 * R.half, 2 * R.half, WV.region(0, 0, N, N)).rotateX(-Math.PI / 2).translate(0, R.waterY, 0);
  const screenQuad = quad(2 * R.half * 1.15, 2 * R.half * 1.15, WV.region(0, N, N, N)).rotateX(-Math.PI / 2).translate(0, 0.014, 0);
  const waves = mesh(mergeParts([{ geometry: water, color: 0xffffff }, { geometry: screenQuad, color: 0xffffff }]), standard({ vertexColors: true, map: waveTex, roughness: 0.3, metalness: 0, emissive: 0x111a1f }));
  waves.castShadow = false;

  const map = A.texture();
  const root = assemble(solidMesh([...solid, ...metal], { metalness: 0.12 }), glassMesh(glass, { opacity: 0.18 }), printMesh(print, map), glowMesh(glow, { map }), waves);
  root.add(dipRoot);
  let t = 0;
  let last = -1;
  root.userData.tick = {
    update(dt) {
      if (reducedMotion()) return;
      t += Math.min(dt || 0, 0.1);
      const phase = t * TAU * R.hz;
      dipRoot.position.y = R.waterY - 0.01 + Math.sin(phase) * 0.006;
      if (t - last < 1 / 15) return;
      last = t;
      paintWaves(phase);
    },
    dispose() {},
  };
  return root;
}

// ---------------------------------------------------------------------------
// Electromagnet: an iron bolt wound with copper wire, two D cells, a knife switch, paper clips
// ---------------------------------------------------------------------------

function electromagnet() {
  const solid = [];
  const metal = [];
  const copper = [];
  const print = [];
  const A = makeAtlas(512, 256);
  const ctx = A.ctx;

  // --- the board
  solid.push({ geometry: boxAt(1.1, 0.06, 0.62, 0, 0, 0), color: 0xd8b27a });
  const TOP = 0.06;

  // --- the bolt: hex head, shaft, threaded end, resting in two wooden cradles
  const BY = 0.28;
  const BZ = -0.08;
  const HEAD = -0.34;
  const TIP = 0.25;
  metal.push({ geometry: new THREE.CylinderGeometry(0.05, 0.05, 0.045, 6).rotateZ(Math.PI / 2).translate(HEAD, BY, BZ), color: 0x8f969e });
  metal.push({ geometry: rod([HEAD, BY, BZ], [TIP, BY, BZ], 0.028, 20), color: 0x9aa1aa });
  for (let x = 0.15; x < TIP - 0.005; x += 0.012) metal.push({ geometry: ring(0.028, 0.003, V(x, BY, BZ), V(1, 0, 0), 20, 5), color: 0x8a9199 });
  for (const x of [-0.25, 0.13]) solid.push({ geometry: boxAt(0.06, BY - 0.028 - TOP, 0.14, x, TOP, BZ), color: 0xb98a52 });

  // --- the coil: two layers of enamelled copper wire between the cradles
  const C0 = -0.205;
  const C1 = 0.095;
  const WR = 0.0042;
  const turns = Math.floor((C1 - C0) / (WR * 2.05));
  copper.push({ geometry: tubeGeo(helixPoints(V(C0, BY, BZ), V(1, 0, 0), 0.028 + WR, C1 - C0, turns, 18), WR, { sides: 6 }), color: 0xb85a2a });
  copper.push({ geometry: tubeGeo(helixPoints(V(C1, BY, BZ), V(-1, 0, 0), 0.028 + 3 * WR, C1 - C0, turns, 20), WR, { sides: 6 }), color: 0xc8692f });

  // --- the battery holder with two D cells, and the knife switch
  const HX = -0.18;
  const HZ = 0.17;
  solid.push({ geometry: boxAt(0.48, 0.05, 0.15, HX, TOP, HZ), color: 0x22252a });
  for (const s of [-1, 1]) solid.push({ geometry: boxAt(0.02, 0.12, 0.15, HX + s * 0.23, TOP, HZ), color: 0x22252a });
  // The label wraps round the cell, so the canvas's height runs ALONG it (top = the + end, at +X)
  // and the words are drawn turned a quarter so they read left to right along the cell.
  const cellLabel = A.region(0, 0, 128, 256);
  ctx.fillStyle = '#1f2226'; ctx.fillRect(cellLabel.x, cellLabel.y, cellLabel.w, cellLabel.h);
  ctx.fillStyle = '#e0b43c'; ctx.fillRect(cellLabel.x, cellLabel.y, cellLabel.w, cellLabel.h * 0.32);
  ctx.save();
  ctx.translate(cellLabel.x + cellLabel.w / 2, cellLabel.y + cellLabel.h * 0.67);
  ctx.rotate(-Math.PI / 2);
  paintLabel(ctx, { x: -62, y: -54, w: 124, h: 108 }, ['1.5 V', 'D CELL'], { bg: null, fg: '#ffffff' });
  ctx.restore();
  for (const i of [0, 1]) {
    const x0 = HX - 0.205 + i * 0.205;
    const cell = lathe([[0, 0], [0.055, 0], [0.056, 0.004], [0.056, 0.19], [0.05, 0.198], [0.018, 0.198], [0.018, 0.205], [0, 0.205]], 28);
    // Authored up +Y; laid along +X so its + end points right.
    metal.push({ geometry: cell.rotateZ(-Math.PI / 2).translate(x0, TOP + 0.106, HZ), color: 0x2a2d31 });
    print.push({ geometry: cylPatch(0.0565, 0.02, 0.18, -1.2, 1.2, cellLabel, { nu: 16 }).rotateZ(-Math.PI / 2).translate(x0, TOP + 0.106, HZ), color: 0xffffff });
  }
  const SX = 0.32;
  const SZ = 0.17;
  solid.push({ geometry: boxAt(0.22, 0.025, 0.09, SX, TOP, SZ), color: 0xf2efe6 });
  for (const x of [SX - 0.08, SX + 0.07]) metal.push({ geometry: boxAt(0.02, 0.05, 0.03, x, TOP + 0.025, SZ), color: 0xc8743a });
  metal.push({ geometry: boxAt(0.17, 0.008, 0.014, SX - 0.005, TOP + 0.06, SZ), color: 0xc8743a });
  solid.push({ geometry: rod([SX + 0.08, TOP + 0.064, SZ], [SX + 0.15, TOP + 0.08, SZ], 0.012, 12), color: 0x1d1f22 });
  const on = A.region(272, 0, 160, 64);
  paintLabel(ctx, on, 'SWITCH ON', { bg: '#f2efe6', fg: '#1f3550' });
  print.push({ geometry: onFace(0.12, 0.024, on, [SX, TOP + 0.025, SZ + 0.03], 'top', 0.002), color: 0xffffff });

  // --- the wires: battery + to the switch, switch to the coil, coil to battery -
  const w1 = smooth([[HX + 0.24, TOP + 0.06, HZ], [HX + 0.33, TOP + 0.01, HZ + 0.03], [SX - 0.14, TOP + 0.01, SZ + 0.04], [SX - 0.08, TOP + 0.03, SZ]], 30);
  solid.push({ geometry: tubeGeo(w1, 0.008, { sides: 7 }), color: 0xd8302a });
  const w2 = smooth([[SX + 0.07, TOP + 0.03, SZ], [SX + 0.06, TOP + 0.01, SZ - 0.1], [0.2, TOP + 0.01, BZ + 0.1], [C1, TOP + 0.01, BZ + 0.08], [C1, BY - 0.04, BZ + 0.04]], 30);
  solid.push({ geometry: tubeGeo(w2, 0.008, { sides: 7 }), color: 0xd8302a });
  const w3 = smooth([[C0, BY - 0.04, BZ + 0.04], [C0 - 0.02, TOP + 0.01, BZ + 0.1], [HX - 0.2, TOP + 0.01, HZ - 0.1], [HX - 0.26, TOP + 0.06, HZ]], 30);
  solid.push({ geometry: tubeGeo(w3, 0.008, { sides: 7 }), color: 0x26262a });

  // --- paper clips: a chain of two hanging from the tip, two more stuck to its end, three loose
  const clip = (L = 0.1, W = 0.028) => {
    const pts = [];
    const push = (list) => { for (const p of list) pts.push([p[0], p[1], 0]); };
    push([[-W * 0.2, L * 0.25], [-W * 0.2, L * 0.78]]);
    push(arc(0, L * 0.78, W * 0.2, Math.PI, 0, 6).slice(1));
    push([[W * 0.2, L * 0.12]]);
    push(arc(-W * 0.05, L * 0.12, W * 0.45, 0, -Math.PI, 8).slice(1));
    push([[-W * 0.5, L * 0.86]]);
    push(arc(-W * 0.05, L * 0.86, W * 0.45, Math.PI, 0, 8).slice(1));
    push([[W * 0.4, L * 0.28]]);
    return tubeGeo(pts.map((p) => V(...p)), 0.0028, { sides: 5 });
  };
  const hang = (x, yTop, z, turnY, tiltZ = 0) => {
    const g = clip().translate(0, -0.1, 0);
    g.rotateZ(tiltZ).rotateY(turnY).translate(x, yTop, z);
    metal.push({ geometry: g, color: 0xd6dbe0 });
  };
  hang(TIP + 0.004, BY - 0.012, BZ, 0, 0.05);
  hang(TIP + 0.01, BY - 0.1, BZ, Math.PI / 2, -0.03);
  hang(TIP + 0.012, BY + 0.025, BZ + 0.02, 0.4, 1.4);
  hang(TIP + 0.012, BY + 0.03, BZ - 0.025, -0.6, 1.9);
  for (const [x, z, a] of [[0.36, -0.15, 0.4], [0.44, -0.05, 1.7], [0.42, -0.2, 2.6]]) {
    const g = clip().rotateX(-Math.PI / 2).rotateY(a).translate(x, TOP + 0.003, z);
    metal.push({ geometry: g, color: 0xd6dbe0 });
  }
  const name = A.region(0, 160, 512, 80);
  paintLabel(ctx, name, 'ELECTROMAGNET', { bg: '#d8b27a', fg: '#4a2f12' });
  print.push({ geometry: onFace(0.42, 0.066, name, [0, 0.03, 0.31], 'front', 0.002).scale(1, 0.6, 1).translate(0, 0.012, 0), color: 0xffffff });

  const map = A.texture();
  return assemble(solidMesh(solid), metalMesh(metal), solidMesh(copper, { roughness: 0.3, metalness: 0.45 }), printMesh(print, map));
}

// ---------------------------------------------------------------------------
// Safety station: eyewash, goggles, fire extinguisher, first-aid kit and fire blanket on a panel
// ---------------------------------------------------------------------------
// Real size: a free-standing panel 4.6ft wide and 7ft tall on two feet, so it can stand against any
// wall. The signs follow the ISO 7010 colours: green for safe condition (eyewash, first aid), red
// for fire equipment, blue for a mandatory action.

function safetyStation() {
  const solid = [];
  const metal = [];
  const glass = [];
  const print = [];
  const A = makeAtlas(1024, 1024);
  const ctx = A.ctx;
  const W = 4.6;
  const PY0 = 0.15;
  const PY1 = 7.15;
  const FZ = 0.06;

  // --- the panel, its frame and feet
  solid.push({ geometry: boxAt(W, PY1 - PY0, 0.1, 0, PY0, 0.01), color: 0xe3e9ee });
  for (const [w, h, x, y] of [[W + 0.08, 0.08, 0, PY1 - 0.04], [W + 0.08, 0.08, 0, PY0 - 0.04], [0.08, PY1 - PY0, -W / 2, PY0], [0.08, PY1 - PY0, W / 2, PY0]]) {
    solid.push({ geometry: boxAt(w, h, 0.14, x, y, 0.01), color: 0x4f5b67 });
  }
  for (const x of [-1.9, 1.9]) solid.push({ geometry: boxAt(0.18, 0.15, 1.3, x, 0, 0.1), color: 0x3a434d });

  // --- the header sign
  const head = A.region(0, 0, 1024, 150);
  ctx.fillStyle = '#138a43'; ctx.fillRect(head.x, head.y, head.w, head.h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(head.x + 40, head.y + 45, 60, 60);
  ctx.fillStyle = '#138a43';
  ctx.fillRect(head.x + 64, head.y + 53, 12, 44);
  ctx.fillRect(head.x + 48, head.y + 69, 44, 12);
  paintLabel(ctx, A.region(120, 0, 900, 150), 'SAFETY STATION', { bg: null, fg: '#ffffff' });
  print.push({ geometry: onFace(4.2, 0.615, head, [0, 6.65, FZ], 'front', 0.002), color: 0xffffff });

  // A sign of the ISO kind: a coloured field, a white symbol box, a word.
  const sign = (r, bg, words, symbol) => {
    ctx.fillStyle = bg;
    roundRect(ctx, r.x, r.y, r.w, r.h, 16); ctx.fill();
    const s = r.h * 0.8;
    const sx = r.x + r.h * 0.1;
    const sy = r.y + r.h * 0.1;
    ctx.save();
    symbol(sx, sy, s);
    ctx.restore();
    paintLabel(ctx, A.region(r.x + r.h, r.y, r.w - r.h - 8, r.h), words, { bg: null, fg: '#ffffff' });
  };

  // --- the eyewash: a sign, a green bowl on an arm, two capped spray heads, a push flag, a drain
  const EX = -1.45;
  const EZ = 0.6;
  const BOWL_Y = 3.05;
  const eyeSign = A.region(0, 170, 500, 150);
  sign(eyeSign, '#138a43', ['EYE', 'WASH'], (x, y, s) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(x + s / 2, y + s * 0.42, s * 0.42, s * 0.22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#138a43';
    ctx.beginPath(); ctx.arc(x + s / 2, y + s * 0.42, s * 0.13, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = s * 0.06;
    for (const dx of [-0.25, 0, 0.25]) {
      ctx.beginPath(); ctx.moveTo(x + s * (0.5 + dx), y + s * 0.95); ctx.quadraticCurveTo(x + s * (0.5 + dx * 1.4), y + s * 0.8, x + s * (0.5 + dx), y + s * 0.68); ctx.stroke();
    }
  });
  print.push({ geometry: onFace(1.3, 0.39, eyeSign, [EX, 4.4, FZ], 'front', 0.002), color: 0xffffff });
  // Above it, the rules poster.
  const rules = A.region(400, 672, 310, 350);
  ctx.fillStyle = '#fffdf5'; ctx.fillRect(rules.x, rules.y, rules.w, rules.h);
  ctx.fillStyle = '#1f5fb4'; ctx.fillRect(rules.x, rules.y, rules.w, 62);
  paintLabel(ctx, A.region(rules.x, rules.y, rules.w, 62), 'LAB RULES', { bg: null, fg: '#ffffff' });
  ['Wear your goggles', 'Tie back long hair', 'No food or drink', 'Report every spill', 'Know the way out'].forEach((line, i) => {
    paintLabel(ctx, A.region(rules.x + 8, rules.y + 74 + i * 54, rules.w - 16, 50), `${i + 1}. ${line}`, { bg: null, fg: '#1d2733', weight: 700 });
  });
  print.push({ geometry: onFace(1.1, 1.24, rules, [EX, 5.6, FZ], 'front', 0.002), color: 0xffffff });
  metal.push({ geometry: rod([EX, BOWL_Y - 0.1, FZ], [EX, BOWL_Y - 0.1, EZ], 0.045, 14), color: CHROME });
  metal.push({ geometry: rod([EX, 0.0, EZ], [EX, BOWL_Y + 0.02, EZ], 0.045, 14), color: CHROME });
  metal.push({ geometry: cylAt(0.08, 0.03, EX, 0, EZ, { seg: 18 }), color: CHROME });
  const bowl = [[0, BOWL_Y - 0.08], [0.1, BOWL_Y - 0.08], [0.3, BOWL_Y + 0.12], [0.42, BOWL_Y + 0.3], [0.43, BOWL_Y + 0.33], [0.4, BOWL_Y + 0.33], [0.29, BOWL_Y + 0.17], [0.08, BOWL_Y + 0.05], [0, BOWL_Y + 0.05]];
  solid.push({ geometry: lathe(bowl, 48).translate(EX, 0, EZ), color: 0x2fa84f });
  for (const s of [-1, 1]) {
    const hx = EX + s * 0.1;
    metal.push({ geometry: rod([EX, BOWL_Y + 0.05, EZ], [hx, BOWL_Y + 0.1, EZ], 0.02, 10), color: CHROME });
    metal.push({ geometry: cylAt(0.035, 0.1, hx, BOWL_Y + 0.08, EZ, { seg: 16 }), color: CHROME });
    solid.push({ geometry: lathe([[0, 0], [0.05, 0], [0.052, 0.03], [0.03, 0.06], [0, 0.06]], 18).translate(hx, BOWL_Y + 0.17, EZ), color: 0xf7a823 });
  }
  metal.push({ geometry: rod([EX + 0.42, BOWL_Y + 0.1, EZ], [EX + 0.6, BOWL_Y + 0.1, EZ], 0.02, 10), color: CHROME });
  solid.push({ geometry: boxAt(0.24, 0.4, 0.04, EX + 0.7, BOWL_Y - 0.05, EZ), color: 0x2fa84f });
  const push = A.region(520, 170, 200, 100);
  paintLabel(ctx, push, 'PUSH', { bg: '#2fa84f', fg: '#ffffff' });
  print.push({ geometry: onFace(0.2, 0.1, push, [EX + 0.7, BOWL_Y + 0.15, EZ + 0.02], 'front', 0.002), color: 0xffffff });

  // --- the goggles: a mandatory sign and three pairs hanging on a rail
  const GX = 0.05;
  const gogSign = A.region(0, 340, 700, 150);
  sign(gogSign, '#1f5fb4', ['WEAR EYE', 'PROTECTION'], (x, y, s) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s / 2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1f5fb4';
    roundRect(ctx, x + s * 0.14, y + s * 0.36, s * 0.72, s * 0.3, s * 0.12); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(x + s * 0.33, y + s * 0.51, s * 0.12, s * 0.09, 0, 0, TAU); ctx.ellipse(x + s * 0.67, y + s * 0.51, s * 0.12, s * 0.09, 0, 0, TAU); ctx.fill();
  });
  print.push({ geometry: onFace(1.5, 0.32, gogSign, [GX, 5.85, FZ], 'front', 0.002), color: 0xffffff });
  metal.push({ geometry: rod([GX - 0.75, 5.25, FZ + 0.04], [GX + 0.75, 5.25, FZ + 0.04], 0.025, 10), color: CHROME });
  for (const s of [-1, 1]) metal.push({ geometry: rod([GX + s * 0.75, 5.25, FZ], [GX + s * 0.75, 5.25, FZ + 0.06], 0.03, 10), color: CHROME });
  const gogShape = () => {
    const sh = new THREE.Shape();
    const w = 0.25;
    const h = 0.1;
    sh.moveTo(-w, -h * 0.4);
    sh.bezierCurveTo(-w, h, -w * 0.3, h * 1.15, 0, h * 0.9);
    sh.bezierCurveTo(w * 0.3, h * 1.15, w, h, w, -h * 0.4);
    sh.bezierCurveTo(w * 0.8, -h * 1.2, w * 0.25, -h * 1.1, 0.04, -h * 0.55);
    sh.quadraticCurveTo(0, -h * 0.4, -0.04, -h * 0.55);
    sh.bezierCurveTo(-w * 0.25, -h * 1.1, -w * 0.8, -h * 1.2, -w, -h * 0.4);
    return sh;
  };
  [[0x2f7fe0], [0x2fae55], [0xf08a24]].forEach(([color], i) => {
    const x = GX - 0.5 + i * 0.5;
    const y = 4.75;
    const z = FZ + 0.1;
    const frame = new THREE.ExtrudeGeometry(gogShape(), { depth: 0.08, bevelEnabled: false, curveSegments: 10 }).translate(x, y, z - 0.04);
    solid.push({ geometry: frame, color });
    glass.push({ geometry: new THREE.ExtrudeGeometry(gogShape(), { depth: 0.012, bevelEnabled: false, curveSegments: 10 }).scale(0.9, 0.85, 1).translate(x, y + 0.004, z + 0.045), color: 0xd9f0ff });
    for (const s of [-1, 1]) solid.push({ geometry: rod([x + s * 0.24, y + 0.02, z - 0.01], [x + s * 0.05, 5.24, FZ + 0.06], 0.012, 6), color: 0x2b2f35 });
  });

  // --- the fire blanket: a red pouch with its two pull tapes, under the goggles
  solid.push({ geometry: slab(0.75, 0.16, 0.8, 0.04, GX, 2.6, FZ + 0.08), color: 0xd8302a });
  for (const s of [-1, 1]) solid.push({ geometry: boxAt(0.06, 0.25, 0.02, GX + s * 0.22, 2.4, FZ + 0.17), color: 0x1d1f22 });
  const blanket = A.region(720, 340, 300, 150);
  paintLabel(ctx, blanket, ['FIRE', 'BLANKET'], { bg: '#d8302a', fg: '#ffffff', radius: 12 });
  print.push({ geometry: onFace(0.6, 0.3, blanket, [GX, 3.05, FZ + 0.16], 'front', 0.002), color: 0xffffff });

  // --- the first-aid kit: a green box with a white cross, and a handle
  const FX = 1.5;
  solid.push({ geometry: slab(0.95, 0.32, 0.75, 0.06, FX, 4.3, FZ + 0.16), color: 0x1f9a4b });
  metal.push({ geometry: tubeGeo(smooth([[FX - 0.18, 5.05, FZ + 0.16], [FX - 0.15, 5.14, FZ + 0.16], [FX + 0.15, 5.14, FZ + 0.16], [FX + 0.18, 5.05, FZ + 0.16]], 16), 0.018, { sides: 8 }), color: 0xe9ecef });
  const aid = A.region(0, 510, 380, 300);
  ctx.fillStyle = '#1f9a4b'; ctx.fillRect(aid.x, aid.y, aid.w, aid.h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(aid.x + 150, aid.y + 30, 80, 180);
  ctx.fillRect(aid.x + 100, aid.y + 80, 180, 80);
  paintLabel(ctx, A.region(aid.x, aid.y + 220, aid.w, 70), 'FIRST AID', { bg: null, fg: '#ffffff' });
  print.push({ geometry: onFace(0.8, 0.63, aid, [FX, 4.66, FZ + 0.32], 'front', 0.002), color: 0xffffff });

  // --- the fire extinguisher on its bracket, with its sign above
  const XX = 1.5;
  const XZ = FZ + 0.25;
  const XY = 0.55;
  const fireSign = A.region(400, 510, 620, 150);
  sign(fireSign, '#c8201b', ['FIRE', 'EXTINGUISHER'], (x, y, s) => {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x + s * 0.32, y + s * 0.3, s * 0.36, s * 0.62, s * 0.1); ctx.fill();
    ctx.fillRect(x + s * 0.42, y + s * 0.12, s * 0.16, s * 0.2);
    ctx.lineWidth = s * 0.06; ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(x + s * 0.55, y + s * 0.16); ctx.quadraticCurveTo(x + s * 0.85, y + s * 0.2, x + s * 0.8, y + s * 0.5); ctx.stroke();
  });
  print.push({ geometry: onFace(1.65, 0.4, fireSign, [XX - 0.1, 2.35, FZ], 'front', 0.002), color: 0xffffff });
  // Above the first-aid kit, the one rule that covers everything else.
  const tell = A.region(0, 830, 390, 190);
  paintLabel(ctx, tell, ['ANY ACCIDENT?', 'TELL YOUR TEACHER', 'RIGHT AWAY'], { bg: '#ffd21f', fg: '#1b1b1b', border: '#1b1b1b', radius: 14 });
  print.push({ geometry: onFace(1.15, 0.56, tell, [FX, 5.85, FZ], 'front', 0.002), color: 0xffffff });
  metal.push({ geometry: boxAt(0.3, 0.06, 0.2, XX, 1.55, FZ + 0.1), color: 0x3a434d });
  metal.push({ geometry: boxAt(0.32, 0.05, 0.22, XX, XY - 0.05, FZ + 0.11), color: 0x3a434d });
  const body = [[0, XY], [0.15, XY], [0.17, XY + 0.03], [0.17, XY + 1.05], [0.13, XY + 1.16], [0.07, XY + 1.2], [0.05, XY + 1.22], [0, XY + 1.22]];
  solid.push({ geometry: lathe(body, 40).translate(XX, 0, XZ), color: 0xd21f1b });
  metal.push({ geometry: cylAt(0.05, 0.12, XX, XY + 1.2, XZ, { seg: 16 }), color: CHROME });
  solid.push({ geometry: boxAt(0.36, 0.035, 0.07, XX - 0.06, XY + 1.33, XZ), color: BLACK });
  const lever = new THREE.Matrix4().makeTranslation(XX - 0.05, XY + 1.4, XZ).multiply(new THREE.Matrix4().makeRotationZ(0.18));
  solid.push({ geometry: new THREE.BoxGeometry(0.34, 0.03, 0.06).applyMatrix4(lever), color: BLACK });
  metal.push({ geometry: ring(0.03, 0.006, V(XX + 0.08, XY + 1.33, XZ + 0.05), V(0, 0, 1), 14, 6), color: 0xf2d03a });
  const gaugeR = A.region(720, 680, 128, 128);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(784, 744, 60, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2fae55'; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(784, 744, 44, -2.2, -0.9); ctx.stroke();
  ctx.strokeStyle = '#d8302a'; ctx.beginPath(); ctx.arc(784, 744, 44, -3, -2.2); ctx.arc(784, 744, 44, -0.9, -0.1); ctx.stroke();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(784, 744); ctx.lineTo(784 + Math.cos(-1.55) * 46, 744 + Math.sin(-1.55) * 46); ctx.stroke();
  metal.push({ geometry: rod([XX, XY + 1.27, XZ + 0.05], [XX, XY + 1.27, XZ + 0.08], 0.04, 18), color: CHROME });
  print.push({ geometry: quad(0.07, 0.07, gaugeR).translate(XX, XY + 1.27, XZ + 0.081), color: 0xffffff });
  const hose = smooth([[XX + 0.04, XY + 1.18, XZ + 0.03], [XX + 0.22, XY + 1.0, XZ + 0.03], [XX + 0.23, XY + 0.5, XZ + 0.02], [XX + 0.18, XY + 0.35, XZ + 0.05], [XX + 0.15, XY + 0.55, XZ + 0.14]], 30);
  solid.push({ geometry: tubeGeo(hose, 0.018, { sides: 8 }), color: BLACK });
  solid.push({ geometry: rod([XX + 0.15, XY + 0.55, XZ + 0.14], [XX + 0.14, XY + 0.68, XZ + 0.15], 0.025, 10, 0.018), color: BLACK });
  const xlab = A.region(860, 680, 160, 300);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(xlab.x, xlab.y, xlab.w, xlab.h);
  paintLabel(ctx, A.region(860, 690, 160, 120), 'ABC', { bg: null, fg: '#c8201b' });
  paintLabel(ctx, A.region(860, 820, 160, 140), ['DRY', 'CHEMICAL'], { bg: null, fg: '#1d1f22' });
  print.push({ geometry: cylPatch(0.1715, XY + 0.35, XY + 0.85, -0.55, 0.55, xlab, { cx: XX, cz: XZ, nu: 12 }), color: 0xffffff });

  const map = A.texture();
  return assemble(solidMesh(solid), metalMesh(metal), glassMesh(glass, { opacity: 0.35 }), printMesh(print, map));
}

export const LAB_EQUIPMENT = {
  'lab-bunsen-burner': () => bunsenBurner(),
  'lab-test-tube-rack': () => testTubeRack(),
  'lab-titration-stand': () => titrationStand(),
  'lab-hot-plate-stirrer': () => hotPlateStirrer(),
  'lab-centrifuge': () => centrifuge(),
  'lab-fume-hood': () => fumeHood(),
  'lab-air-track': () => airTrack(),
  'lab-hookes-law': () => hookesLaw(),
  'lab-oscilloscope': () => oscilloscopeCart(),
  'lab-ripple-tank': () => rippleTank(),
  'lab-electromagnet': () => electromagnet(),
  'lab-safety-station': () => safetyStation(),
};

// The arithmetic the models are built from, for anything that wants to check it.
export const LAB_EQUIPMENT_LAYOUTS = { BURETTE, CENTRIFUGE, AIR_TRACK, SCOPE, RIPPLE, INDICATOR };
