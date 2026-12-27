import * as THREE from 'three';
import {
  standard,
  mesh,
  group,
  mergedMesh,
  canvasTexture,
  signPanel,
  taperedTube,
  roughenSphere,
  seededRandom,
  randomIn,
  relief,
} from '../PropKit.js';
import { smoothNoise3 } from './LoftKit.js';
import { reducedMotion } from '../Settings.js';

// "Inside an Animal Cell" -- the student is standing in the cytosol at roughly six
// million times life size, and the organelles around them are buildings.
//
// THE SCALE IS CONSISTENT ACROSS THE FIVE MAIN ORGANELLES, and that is the teaching point
// rather than an accident of composition. A real animal cell is about 20 micrometres
// across; blown up until it fills this world, its nucleus lands at about 50ft and a
// mitochondrion at 30ft. Every placard states the real micrometre figure, so the
// enlargement teaches instead of misleading, exactly as Fantastic Voyage's organs do.
//
// THE ONE EXCEPTION IS THE FREE RIBOSOME, and it is worth knowing why rather than being
// quietly fixed. At this magnification a 25-nanometre ribosome is about three inches --
// too small to see across a room and too small to click, so a walk-up prop at true scale
// would be an object a student can neither find nor program. So `freeRibosome` is drawn
// several times oversize and SAYS SO on its own tag, the same bargain the Colosseum makes
// at 1/3 and Egypt at 1/5.
//
// The ribosomes studded over the rough ER are NOT the exception: those are at true scale,
// which is exactly why they are the size of grapes on a 30ft sheet. That contrast between
// the two is worth pointing at rather than hiding.
//
// WHY THE COLOURS ARE TEXTBOOK COLOURS. A real cell is nearly transparent and almost
// colourless; every organelle here is instead the colour it is drawn in a biology text --
// violet nucleus, red-orange mitochondrion, teal Golgi, blue ribosomes. That is not
// decoration. A student is being asked to recognise these shapes again on a page and in a
// microscope-slide photograph, and the colour is half of what they actually memorise. The
// `cell` theme is a desaturated blue-grey for the same reason: the cytosol is the one
// surface in this world that is not trying to be identified, so it loses.
//
// House rules from PropKit.js apply: feet at scale 1, origin at base centre, fresh
// materials per call, seededRandom rather than Math.random.

// Organelle palette. Saturated on purpose -- see above, and note that everything
// translucent here loses most of its apparent colour to the alpha, so the source colours
// are pitched brighter than they should look.
const PORE_RING = 0xf0d68c;
const MITO_INNER = 0xf2a05c;
const MITO_MATRIX = 0x8c3a20;
const RIBOSOME = 0x3f6fb5;
const VESICLE = 0x7fd4c4;
const LYSOSOME = 0xb54a7c;
const MEMBRANE_HEAD = 0xe8c25c;
const MEMBRANE_TAIL = 0xc4923c;
const PROTEIN_BLUE = 0x4a7fc4;
const MICROTUBULE = 0xa8b4c4;
const CENTRIOLE = 0x8fa0b4;

const LABEL_INK = '#eef4fa';
const LABEL_BG = '#16202c';

// ---------------------------------------------------------------------------
// Small shared helpers
// ---------------------------------------------------------------------------

function tube(points, radii, color, options) {
  return { geometry: taperedTube(points, radii, options), color };
}

// `detail` floors at 3 height segments rather than the instinctive 5, which is the lesson
// Under the Sea paid ~60,000 triangles for: almost everything in this file is a SMALL
// sphere asked for at low detail -- a ribosome, a pore ring, a vesicle, an enzyme granule
// -- and a floor of 5 quietly makes each one a fifty-triangle ball a few inches across.
// The opposite bound matters too: at 4 width segments a sphere is square in cross-section,
// so nothing goes below 6.
function ball(radius, detail = 10) {
  return new THREE.SphereGeometry(radius, Math.max(6, detail), Math.max(3, detail >> 1));
}

// A translucent organelle shell.
//
// CLOSED shells default to FrontSide, which is the lungs' lesson repeated: with DoubleSide
// every shell contributes TWO transparent layers, so where three organelles overlap the
// viewer looks through six surfaces and the overlaps darken into what read as hard cracks
// between them. Culling back faces halves the stack and the contents are still perfectly
// visible through the front shell, which was the only thing DoubleSide bought.
//
// A CUTAWAY shell must pass `cutaway: true`, and that is not a preference -- it is the
// difference between the model working and not. Looking into an opening means looking at
// the INSIDE of the far wall, and the inside of a sphere is its back faces: under FrontSide
// they are culled, the entire interior vanishes, and what is left is the two rim arcs of
// the cut. The nucleus rendered exactly like that on the first pass -- a pair of purple
// claws with a ball floating between them, nothing like a sphere with a section removed.
// The stacking cost is real but it is paid on two organelles, not on every one.
//
// castShadow is left off by the caller for the same reason the museum's skylight is:
// three.js has no light transmission, so a translucent shell that casts a shadow puts a
// solid black disc on the floor under a thing you can see through.
function shellMaterial(color, opacity, { roughness = 0.45, emissive = null, cutaway = false } = {}) {
  const params = {
    color,
    roughness,
    metalness: 0.05,
    transparent: true,
    opacity,
    side: cutaway ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite: false,
  };
  if (emissive) {
    params.emissive = emissive;
    params.emissiveIntensity = 0.35;
  }
  return standard(params);
}

// A membrane's own texture: fine mottling, because a lipid bilayer under an electron
// micrograph is grainy rather than smooth. bumpMap only -- these shells are translucent
// and a colour map multiplied into an already-dim alpha comes out as dirt.
function membraneRelief(seed, repeat = 4) {
  return relief('weave', { seed, repeat, strength: 0.5 });
}

// A grid of points as a smooth surface: `at(u, v, out)` fills out.x/y/z and returns a colour. `flip` turns
// it to face the other way. Opaque, on purpose: these organelles were see-through shells at first, and a
// see-through shell has almost no colour of its own, so the whole cell came out as one grey-blue fog.
function skin(nu, nv, at, flip = false, wrapU = false) {
  const pos = [], col = [], uv = [], index = [], out = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const c = at(i / nu, j / nv, out);
    pos.push(out.x, out.y, out.z); col.push(c.r, c.g, c.b); uv.push((i / nu) * 6, (j / nv) * 3);
    if (i && j) { const a = (j - 1) * (nu + 1) + i - 1, b = a + nu + 1; if (flip) index.push(a, b, a + 1, a + 1, b, b + 1); else index.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  if (wrapU) { // the two ends of the grid are one place, so they get one normal
    const n = g.attributes.normal;
    for (let j = 0; j <= nv; j++) {
      const a = j * (nu + 1), b = a + nu, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
    }
  }
  return g;
}

// Several finished surfaces, each with its own colours, as one mesh.
function joined(list, params) {
  const pos = [], nor = [], col = [], uv = [], index = [];
  for (const g of list) {
    const start = pos.length / 3;
    for (const x of g.attributes.position.array) pos.push(x);
    for (const x of g.attributes.normal.array) nor.push(x);
    for (const x of g.attributes.color.array) col.push(x);
    for (const x of g.attributes.uv.array) uv.push(x);
    for (const i of g.index.array) index.push(i + start);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return mesh(g, standard({ vertexColors: true, ...params }));
}

// A flattened sac: two membranes meeting at a rounded rim, which is what the ER and the Golgi are both made
// of. `lift(x, z)` bends the whole sheet, and `rim` swells its edge. Returns [top, underside].
function sac({ w, d, thick, y, lift, color, wobble = 0.06, phase = 0, rim = 0, nu = 84, nr = 14 }) {
  const deep = new THREE.Color(color).multiplyScalar(0.72), light = new THREE.Color(color), c = new THREE.Color();
  return [1, -1].map((side) => skin(nu, nr, (u, v, out) => {
    const a = u * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const edge = (1 / (Math.abs(ca) ** 3 + Math.abs(sa) ** 3) ** (1 / 3)) * (1 + Math.sin(a * 3 + phase) * wobble + Math.sin(a * 5 + phase * 2) * wobble * 0.6);
    const r = 1 - (1 - v) ** 1.8; // closer together toward the rim, where the curve is
    const x = ca * edge * r * w / 2, z = sa * edge * r * d / 2;
    const h = thick * Math.sqrt(Math.max(0, 1 - r ** 10)) * (1 + rim * r ** 5);
    out.set(x, y + lift(x, z) + side * h, z);
    const n = smoothNoise3(x * 0.5 + phase * 9, y, z * 0.5);
    return c.copy(deep).lerp(light, 0.25 + n * 0.75).multiplyScalar(1 + r ** 6 * 0.12);
  }, side > 0, true));
}

// A ribosome is TWO subunits, a big one and a small one, and that is the whole of what a student is asked
// to know about its shape. `up` is the way out of the membrane it sits on.
function ribosomeOn(list, x, y, z, r, up = 1) {
  list.push({ geometry: ball(r, 10), position: [x, y + up * r * 0.7, z], color: RIBOSOME });
  list.push({ geometry: ball(r * 0.66, 8), position: [x + r * 0.3, y + up * r * 1.75, z + r * 0.15], color: 0x6f9be0 });
}

// ---------------------------------------------------------------------------
// A floating name tag
// ---------------------------------------------------------------------------

// Organelles are not standing on plinths in here -- they are suspended in fluid, which is
// what a cell actually is -- so the label floats beside its organelle rather than sitting
// under it on a drum.
//
// It is DOUBLE-SIDED with the text drawn on both faces, unlike the museum's plinth plates.
// Those are approached from a known direction across a gallery floor; these are hanging in
// open cytosol with the student free to drift round the far side of them, and a name that
// is blank from half the angles you can read it from is worse than no name.
export function organelleTag({
  name = 'ORGANELLE',
  realSize = '',
  job = '',
  width = 7,
  accent = '#7fd4c4',
} = {}) {
  const g = group();
  const height = width * 0.42;

  const texture = canvasTexture(896, 376, (ctx, w, h) => {
    ctx.fillStyle = LABEL_BG;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    // Every line is SHRUNK TO FIT. None of these three is wrapped -- a tag is read at a
    // glance from across a room and a wrapped paragraph on one defeats the point -- so
    // without a fit, a long name simply runs off both edges. "MITOCHONDRION" and
    // "FREE RIBOSOMES" both did exactly that at the fixed 82px this started at, and the
    // caller has no way to predict the limit.
    const fit = (text, startPx, weight, maxWidth) => {
      let size = startPx;
      ctx.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`;
      while (size > 14 && ctx.measureText(text).width > maxWidth) {
        size -= 2;
        ctx.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`;
      }
      return size;
    };

    const inner = w - 76;
    ctx.textAlign = 'center';
    ctx.fillStyle = LABEL_INK;
    fit(String(name).toUpperCase(), 82, 'bold', inner);
    ctx.fillText(String(name).toUpperCase(), w / 2, 118);

    if (realSize) {
      ctx.fillStyle = accent;
      fit(realSize, 44, 'bold', inner);
      ctx.fillText(realSize, w / 2, 186);
    }
    if (job) {
      ctx.fillStyle = '#c3cede';
      fit(job, 40, '', inner);
      ctx.fillText(job, w / 2, realSize ? 262 : 226);
    }
  });

  const panel = signPanel(width, height, texture, { emissive: 0x2a3f55, emissiveIntensity: 0.5 });
  panel.material.side = THREE.DoubleSide;
  panel.position.y = height / 2;
  g.add(panel);

  // The back face of a DoubleSide panel shows the texture mirrored, so a second panel is
  // turned to face the other way rather than relying on the one sheet.
  const back = signPanel(width, height, texture, { emissive: 0x2a3f55, emissiveIntensity: 0.5 });
  back.material.side = THREE.DoubleSide;
  back.position.y = height / 2;
  back.position.z = -0.05;
  back.rotation.y = Math.PI;
  g.add(back);

  return g;
}

// ---------------------------------------------------------------------------
// 1. The nucleus -- the big one
// ---------------------------------------------------------------------------

// A cutaway sphere: outer envelope open on one side so a student can walk up and see the
// chromatin and the nucleolus inside.
//
// THE CUTAWAY IS A SPHERE WITH A REDUCED phiLength, NOT a whole sphere with a dark hole
// stuck on it. That is the reef cave's lesson -- build the void first. A closed shell with
// a black patch reads as a stain; an actually-open shell reads as a section through
// something, and the cut edge is what says "this has been opened".
//
// The inner envelope is a second, slightly smaller shell: a nuclear envelope is a DOUBLE
// membrane, and that is one of the two things about it worth knowing. The other is the
// pores, which is why they are large enough to see from outside.
export function cellNucleus({ radius = 24, pores = 26, seed = 3 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const R = radius, MOUTH = 1.02; // how far round from +Z the opening reaches, in radians
  const c = new THREE.Color();
  // A thick-walled ball with a round opening cut in the front of it, tipped back a little so the light
  // gets in. Two membranes with a gap between them, and the cut edge shows both.
  const shell = group();
  shell.position.y = R;
  shell.rotation.x = -0.12;
  const on = (out, r, u, v, wave) => {
    const a = u * Math.PI * 2, t = MOUTH + (Math.PI - MOUTH) * v, edge = Math.sin(a * 5 + seed) * 0.05 + Math.sin(a * 8) * 0.025;
    const tt = t + edge * (1 - v) ** 4;
    out.set(Math.sin(tt) * Math.cos(a), Math.sin(tt) * Math.sin(a), Math.cos(tt));
    out.multiplyScalar(r * (1 + (smoothNoise3(out.x * 4 + 9, out.y * 4, out.z * 4 + seed) - 0.5) * wave));
  };
  const outA = new THREE.Color(0x7a53ae), outB = new THREE.Color(0xa783d6), inA = new THREE.Color(0x4b2f78), inB = new THREE.Color(0x6d4aa3);
  const speck = (out, f) => smoothNoise3(out.x * f, out.y * f + 3, out.z * f);
  const wall = [
    skin(96, 48, (u, v, out) => { on(out, R, u, v, 0.03); return c.copy(outA).lerp(outB, speck(out, 0.5)); }, false, true),
    skin(96, 48, (u, v, out) => { on(out, R * 0.9, u, v, 0.03); return c.copy(inA).lerp(inB, speck(out, 0.5)); }, true, true),
    // The cut edge, from the outer membrane in: membrane, gap, membrane.
    skin(96, 10, (u, v, out) => { on(out, R * (1 - v * 0.1), u, 0, 0.03); return c.set(v < 0.32 ? 0xd9bff2 : v < 0.64 ? 0x3a2360 : 0xd9bff2); }, true, true),
  ];
  const envelope = joined(wall, { roughness: 0.55, ...membraneRelief(seed, 2), emissive: 0x3b2560, emissiveIntensity: 0.55 });
  shell.add(envelope);

  // --- Nuclear pores ------------------------------------------------------
  // Eightfold rings through both membranes, spread by a golden-angle spiral: pores are genuinely
  // evenly spread, and random placement on a sphere clumps visibly. None in the opening.
  const poreParts = [];
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const count = Math.round(pores * 1.9);
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(1 - 2 * ((i + 0.5) / count)), theta = GOLDEN * i;
    const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
    if (dir.angleTo(new THREE.Vector3(0, 0, 1)) < MOUTH + 0.2) continue;
    const ringR = R * 0.052, turn = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir));
    for (const at of [R * 1.005, R * 0.893]) {
      const p = dir.clone().multiplyScalar(at);
      const put = (geometry, color) => poreParts.push({ geometry: geometry.applyMatrix4(turn).translate(p.x, p.y, p.z), color });
      put(new THREE.TorusGeometry(ringR, ringR * 0.3, 10, 24), PORE_RING);
      put(new THREE.SphereGeometry(ringR * 0.92, 18, 8).scale(1, 1, 0.22), 0x4a2a7d);
      if (at > R) for (let k = 0; k < 8; k++) put(ball(ringR * 0.26, 10).translate(Math.cos(k * Math.PI / 4) * ringR * 1.12, Math.sin(k * Math.PI / 4) * ringR * 1.12, ringR * 0.16), 0xffe9a8);
    }
  }
  shell.add(mergedMesh(poreParts, { roughness: 0.45 }));
  g.add(shell);

  // --- Inside: the nucleolus and the chromatin, turning slowly together ----
  const inside = group();
  inside.position.y = R;
  // The nucleolus is a dense opaque blob, off centre, made of smaller lumps.
  const lumps = [];
  for (let i = 0; i < 26; i++) {
    const d = new THREE.Vector3(randomIn(rng, -1, 1), randomIn(rng, -1, 1), randomIn(rng, -1, 1)).normalize().multiplyScalar(R * 0.17);
    lumps.push({ geometry: ball(R * randomIn(rng, 0.09, 0.14), 22), position: [d.x + R * 0.1, d.y - R * 0.08, d.z], color: i % 3 ? 0x5b2c86 : 0x77409f });
  }
  lumps.push({ geometry: ball(R * 0.24, 36), position: [R * 0.1, -R * 0.08, 0], color: 0x5b2c86 });
  inside.add(mergedMesh(lumps, { roughness: 0.6, emissive: 0x3a1560, emissiveIntensity: 0.45 }));
  // Chromatin: loose threads filling the space, NOT tidy X-shaped chromosomes. That distinction is the
  // single most-missed fact about a nucleus: condensed chromosomes only exist during division, and a
  // resting nucleus holds a tangle.
  const threads = [], hues = [0xf0a6dd, 0xe07cc4, 0xf7c6ea, 0xc987ea];
  for (let i = 0; i < 24; i++) {
    const pts = [];
    let p = new THREE.Vector3(randomIn(rng, -1, 1), randomIn(rng, -1, 1), randomIn(rng, -1, 1)).normalize().multiplyScalar(R * randomIn(rng, 0.4, 0.72));
    const drift = new THREE.Vector3(randomIn(rng, -1, 1), randomIn(rng, -1, 1), randomIn(rng, -1, 1)).normalize();
    for (let k = 0; k < 9; k++) {
      pts.push([p.x, p.y, p.z]);
      drift.applyAxisAngle(new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(), 1.1);
      p = p.clone().addScaledVector(drift, R * 0.2);
      if (p.length() > R * 0.78) p.setLength(R * 0.76); // inside the envelope
      if (p.length() < R * 0.36) p.setLength(R * 0.38); // and off the nucleolus
    }
    const r = R * randomIn(rng, 0.012, 0.018);
    threads.push(tube(pts, pts.map((q, k) => (k === 0 || k === 8 ? r * 0.5 : r)), hues[i % 4], { tubularSegments: 64, radialSegments: 10 }));
    for (const end of [pts[0], pts[8]]) threads.push({ geometry: ball(r * 0.6, 10), position: end, color: hues[i % 4] });
  }
  const chromatin = mergedMesh(threads, { roughness: 0.5, emissive: 0x7a2f66, emissiveIntensity: 0.4 });
  chromatin.castShadow = false;
  inside.add(chromatin);
  g.add(inside);
  g.userData.tick = { update(dt) { if (!reducedMotion()) inside.rotation.y += Math.min(dt, 0.1) * 0.05; } };
  return g;
}

// ---------------------------------------------------------------------------
// 2. The mitochondrion -- the one they must recognise
// ---------------------------------------------------------------------------

// Built as a long capsule cut open down its length, because the cristae ARE the organelle
// and a closed mitochondrion is an orange bean that teaches nothing. The outer membrane is
// a shell with a lengthwise slice removed; the inner membrane sits inside it and folds
// back and forth into the matrix.
export function mitochondrion({ length = 30, radius = 7, cristae = 11, seed = 8 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  // Half a capsule, lying along X with its cut face forward and tipped up to be looked into. The folds are
  // one inner membrane: a wall that runs round the inside and turns in, first from one side and then the other.
  const body = group();
  body.position.y = radius;
  body.rotation.x = -0.24;
  const r = radius, L = length / 2 - radius; // half the straight part
  const c = new THREE.Color(), a0 = new THREE.Color(0xc2492a), a1 = new THREE.Color(0xef7f4d);
  // The outside: a half capsule behind the face, a little uneven, as they are.
  const hull = skin(110, 28, (u, v, out) => {
    const s = u * (2 * L + Math.PI * r), arc = (Math.PI / 2) * r, tilt = v * Math.PI; // along it, then round the back
    let x, k;
    if (s < arc) { const t = s / r; x = -L - Math.cos(t) * r; k = Math.sin(t); } else if (s < arc + 2 * L) { x = -L + s - arc; k = 1; } else { const t = (s - arc - 2 * L) / r; x = L + Math.sin(t) * r; k = Math.cos(t); }
    const bump = 1 + (smoothNoise3(x * 0.35 + seed, v * 5, 0) - 0.5) * 0.09 * Math.sin(tilt);
    out.set(x, Math.cos(tilt) * r * k * bump, -Math.sin(tilt) * r * k * bump);
    return c.copy(a0).lerp(a1, smoothNoise3(x * 0.8, out.y * 0.8, out.z * 0.8 + seed));
  });
  { // faced outward by measurement
    const n = hull.attributes.normal, q = hull.attributes.position;
    let out = 0;
    for (let i = 0; i < n.count; i++) out += n.getZ(i) * q.getZ(i);
    if (out < 0) { const ix = hull.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; hull.computeVertexNormals(); }
  }
  body.add(joined([hull], { roughness: 0.5, ...membraneRelief(seed, 2), emissive: 0x5a1f10, emissiveIntensity: 0.4 }));

  const stadium = (R, path) => { path.moveTo(-L, -R); path.lineTo(L, -R); path.absarc(L, 0, R, -Math.PI / 2, Math.PI / 2, false); path.lineTo(-L, R); path.absarc(-L, 0, R, Math.PI / 2, Math.PI * 1.5, false); return path; };
  const raised = (shape, depth, z, color, bevel) => ({ geometry: new THREE.ExtrudeGeometry(shape, { depth, curveSegments: 24, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 }).translate(0, 0, z), color });
  const walls = [];
  const outer = stadium(r * 0.985, new THREE.Shape());
  outer.holes.push(stadium(r * 0.91, new THREE.Path()));
  walls.push(raised(outer, 0.3, -0.1, 0xe0603a, 0.1));
  // The inner membrane, with its folds. The hole in it is the matrix, and the hole's edge is the folding line.
  const inner = stadium(r * 0.84, new THREE.Shape());
  const m = r * 0.74, line = [];
  const span = 2 * (L + r * 0.42), w = Math.min(span / cristae * 0.27, r * 0.13);
  const finger = (x, dir, top) => {
    const reach = Math.sqrt(Math.max(0.05, m * m - Math.max(0, Math.abs(x) - L) ** 2)), depth = reach * randomIn(rng, 1.25, 1.55), lean = randomIn(rng, -0.35, 0.35);
    const tip = top * (reach - depth), out = [];
    out.push([x - dir * w, top * reach]);
    for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; out.push([x + lean - dir * Math.cos(a) * w * 1.15, tip + top * w * (1 - Math.sin(a)) * 1.15]); }
    out.push([x + dir * w, top * reach]);
    return out;
  };
  const xs = Array.from({ length: cristae }, (_, i) => -span / 2 + ((i + 0.5) / cristae) * span);
  const rim = (from, to) => { for (let k = 1; k < 16; k++) { const a = from + ((to - from) * k) / 16; line.push([Math.sign(Math.cos(a)) * L + Math.cos(a) * m, Math.sin(a) * m]); } };
  const at = (x, top) => Math.atan2(top * Math.sqrt(Math.max(0, m * m - Math.max(0, Math.abs(x) - L) ** 2)), Math.sign(x) * Math.max(0, Math.abs(x) - L));
  const tops = xs.filter((_, i) => i % 2 === 0), bottoms = xs.filter((_, i) => i % 2 === 1).reverse();
  for (const x of tops) line.push(...finger(x, 1, 1));
  rim(at(tops.at(-1) + w, 1), at(bottoms[0] + w, -1));
  for (const x of bottoms) line.push(...finger(x, -1, -1));
  rim(at(bottoms.at(-1) - w, -1) - (at(bottoms.at(-1) - w, -1) > 0 ? Math.PI * 2 : 0) + Math.PI * 2, at(tops[0] - w, 1));
  inner.holes.push(new THREE.Path(line.map((q) => new THREE.Vector2(...q))));
  walls.push(raised(inner, r * 0.3, -r * 0.34, MITO_INNER, 0.09));
  const wallMesh = mergedMesh(walls, { roughness: 0.42, emissive: 0x6b3010, emissiveIntensity: 0.35 });
  body.add(wallMesh);

  // The matrix behind the folds, and what floats in it: granules, its own ribosomes, a loop of its own DNA.
  const floor = [{ geometry: new THREE.ShapeGeometry(stadium(r * 0.95, new THREE.Shape()), 24).translate(0, 0, -r * 0.3), color: MITO_MATRIX }];
  const free = (x, y) => xs.every((f) => Math.abs(x - f) > w * 2.2) && Math.hypot(Math.max(0, Math.abs(x) - L), y) < m * 0.92;
  for (let i = 0; i < 260; i++) {
    const x = randomIn(rng, -L - m, L + m), y = randomIn(rng, -m, m);
    if (free(x, y)) floor.push({ geometry: ball(r * randomIn(rng, 0.018, 0.04), 8), position: [x, y, -r * 0.27], color: i % 4 ? 0xf7c98a : 0x5f8fe0 });
  }
  body.add(mergedMesh(floor, { roughness: 0.7, emissive: 0x4a1a0c, emissiveIntensity: 0.6 }));
  g.add(body);
  return g;
}

// ---------------------------------------------------------------------------
// 3. Rough endoplasmic reticulum
// ---------------------------------------------------------------------------

// Stacked flattened sheets (cisternae) covered in ribosomes. What makes it ROUGH is the
// ribosomes and nothing else, so they have to be plainly visible as separate beads -- a
// bumpy texture on a smooth sheet reads as dirt, not as ribosomes.
//
// The sheets are wavy rather than flat: real ER is a folded, undulating membrane, and a
// stack of flat plates reads as a bookshelf.
export function roughER({ width = 26, depth = 16, sheets = 5, seed = 12 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const surfaces = [], ribos = [];
  for (let s = 0; s < sheets; s++) {
    const y = 2.2 + s * 3.3, w = width * (1 - s * 0.06), d = depth * (1 - s * 0.05), phase = s * 1.3;
    const lift = (x, z) => Math.sin(x * 0.24 + phase) * 0.8 + Math.cos(z * 0.31 + phase * 1.7) * 0.5 + (x / width) ** 2 * 2.2;
    surfaces.push(...sac({ w, d, thick: 0.42, y, lift, color: s % 2 ? 0xe2b566 : 0xd9a552, phase: phase + seed, rim: 0.5, nu: 72, nr: 12 }));
    // Ribosomes on BOTH faces, positioned from the SAME function the sheet is bent by -- read off a flat
    // plane instead and half of them hang in mid-air over the troughs while the rest sink into the crests.
    for (let i = 0; i < 92 - s * 7; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.93, x = Math.cos(a) * r * w / 2, z = Math.sin(a) * r * d / 2, up = i % 2 ? 1 : -1;
      ribosomeOn(ribos, x, y + lift(x, z) + up * 0.42, z, randomIn(rng, 0.24, 0.34), up);
    }
    // The sheets are one folded membrane, so each is joined to the next, at alternate ends.
    if (s) {
      const side = s % 2 ? 1 : -1, x = side * w * 0.44, below = 2.2 + (s - 1) * 3.3 + Math.sin(x * 0.24 + phase - 1.3) * 0.8 + 0.5 * Math.cos((phase - 1.3) * 1.7) + (x / width) ** 2 * 2.2;
      surfaces.push(skin(28, 10, (u, v, out) => {
        const a = u * Math.PI * 2, neck = 1 - Math.sin(v * Math.PI) * 0.28;
        out.set(x + Math.cos(a) * 0.7 * neck + side * Math.sin(v * Math.PI) * 0.5, below + (y + lift(x, 0) - below) * v, Math.sin(a) * d * 0.2 * neck);
        return new THREE.Color(0xdba955);
      }, false, true));
    }
  }
  g.add(joined(surfaces, { roughness: 0.5, ...membraneRelief(seed, 3), emissive: 0x7a5420, emissiveIntensity: 0.4, side: THREE.DoubleSide }));
  g.add(mergedMesh(ribos, { roughness: 0.35, emissive: 0x14305f, emissiveIntensity: 0.5 }));
  return g;
}

// Smooth ER: the same membrane system with no ribosomes on it, and tubular rather than
// flattened. Built as a tangle of connected tubes so the contrast with the rough ER's
// stacked sheets is visible from across the cell -- that contrast is the entire reason
// both are in this world.
export function smoothER({ extent = 15, strands = 9, seed = 21 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  // A NET of tubes, every one of them joined to the others: it is one connected space.
  const nodes = [];
  for (let tries = 0; nodes.length < strands * 4 && tries < 4000; tries++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * extent, p = new THREE.Vector3(Math.cos(a) * r, randomIn(rng, 1.6, 11 - (r / extent) * 5), Math.sin(a) * r);
    if (nodes.every((q) => q.distanceTo(p) > extent * 0.27)) nodes.push(p);
  }
  const parts = [], seen = new Set(), R = 0.62;
  nodes.forEach((p, i) => {
    parts.push({ geometry: ball(R * 1.32, 20), position: p.toArray(), color: 0xe9cf86 });
    nodes.map((q, j) => [q.distanceTo(p), j]).filter(([, j]) => j !== i).sort((x, y) => x[0] - y[0]).slice(0, 3).forEach(([, j]) => {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) return;
      seen.add(key);
      const q = nodes[j], mid = p.clone().add(q).multiplyScalar(0.5).add(new THREE.Vector3(randomIn(rng, -1, 1), randomIn(rng, -0.4, 1.1), randomIn(rng, -1, 1)));
      parts.push(tube([p.toArray(), mid.toArray(), q.toArray()], [R, R * randomIn(rng, 0.72, 0.95), R], seen.size % 2 ? 0xe9cf86 : 0xdcb868, { tubularSegments: 22, radialSegments: 16 }));
    });
  });
  g.add(mergedMesh(parts, { roughness: 0.42, ...membraneRelief(seed, 3), emissive: 0x6b5520, emissiveIntensity: 0.4 }));
  return g;
}

// ---------------------------------------------------------------------------
// 4. The Golgi apparatus
// ---------------------------------------------------------------------------

// A stack of curved flattened sacs, biggest at the bottom, with vesicles pinching off the
// rims. The curve is what makes it a Golgi and not a pile of plates: real cisternae are
// dished, and the stack is always drawn as a shallow arc.
export function golgiBody({ width = 22, sacs = 6, seed = 17 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const surfaces = [], buds = [], loose = [];
  const from = new THREE.Color(0x1f7f86), to = new THREE.Color(0x63e0c4), c = new THREE.Color();
  for (let s = 0; s < sacs; s++) {
    const t = s / (sacs - 1), w = width * (1 - t * 0.3), d = w * 0.5, y = 1.7 + s * 2.05;
    // A dish: the sac curves UP at its ends, and more so toward the top of the stack.
    const lift = (x, z) => (x / (w / 2)) ** 2 * (2.1 + t * 1.3) + (z / (d / 2)) ** 2 * 0.5 + Math.sin(x * 0.7 + s) * 0.08;
    const color = c.copy(from).lerp(to, t).getHex();
    surfaces.push(...sac({ w, d, thick: 0.4, y, lift, color, phase: s * 0.9 + seed, wobble: 0.035, rim: 1.1 }));
    // Vesicles pinching off the rim, more of them toward the top, which is the side finished product leaves from.
    for (let i = 0; i < 4 + Math.round(t * 6); i++) {
      const a = rng() * Math.PI * 2, x = Math.cos(a) * w * 0.52, z = Math.sin(a) * d * 0.52, r = randomIn(rng, 0.42, 0.72);
      buds.push({ geometry: ball(r, 18), position: [x, y + lift(x * 0.95, z * 0.95) + randomIn(rng, -0.2, 0.3), z], color: i % 2 ? VESICLE : 0xa9f0dc });
    }
    for (let i = 0; i < 2 + Math.round(t * 3); i++) {
      const a = rng() * Math.PI * 2, k = randomIn(rng, 1.2, 1.45), x = Math.cos(a) * w * 0.5 * k, z = Math.sin(a) * d * 0.5 * k;
      loose.push({ geometry: ball(randomIn(rng, 0.45, 0.85), 18), position: [x, y + 2 + t * 2 + randomIn(rng, -0.6, 1.6), z], color: i % 2 ? VESICLE : 0xa9f0dc });
    }
  }
  g.add(joined(surfaces, { roughness: 0.42, ...membraneRelief(seed, 3), emissive: 0x0f4a4a, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
  g.add(mergedMesh(buds, { roughness: 0.3, emissive: 0x1d5a52, emissiveIntensity: 0.4 }));
  // The ones that have already left, drifting.
  const away = mergedMesh(loose, { roughness: 0.3, emissive: 0x1d5a52, emissiveIntensity: 0.4 });
  g.add(away);
  let time = 0;
  g.userData.tick = { update(dt) { if (!reducedMotion()) { time += Math.min(dt, 0.1); away.position.y = Math.sin(time * 0.7) * 0.45; away.rotation.y = Math.sin(time * 0.23) * 0.06; } } };
  return g;
}

// ---------------------------------------------------------------------------
// 5. The cell membrane -- a diagram made solid
// ---------------------------------------------------------------------------

// A standing section of phospholipid bilayer, built exactly the way it is drawn: two rows
// of round heads facing out, their tails meeting in the middle, with proteins embedded
// through it and cholesterol wedged between the tails.
//
// This is the one model in the world that is a DIAGRAM rather than a shape -- and that is
// deliberate for the same reason Fantastic Voyage draws whole body systems as charts. The
// bilayer's meaning is entirely in the arrangement of its parts; a smooth curved wall
// coloured "membrane" would be accurate and would teach nothing.
export function membranePanel({ width = 30, height = 13, columns = 26, seed = 5 } = {}) {
  const g = group();
  const rng = seededRandom(seed);
  const headR = (width / columns) * 0.47, midY = height * 0.5, gap = headR * 4.4, rows = 4, step = headR * 1.8;
  const wave = (x, z) => Math.sin(x * 0.33 + seed) * headR * 0.45 + Math.cos(z * 0.6 + x * 0.12) * headR * 0.25;
  const channels = [-width * 0.29, width * 0.05, width * 0.35], wide = headR * 2.5;
  const heads = [], tails = [], proteins = [], chol = [];
  for (let c = 0; c < columns; c++) for (let row = 0; row < rows; row++) {
    const x = -width / 2 + (c + 0.5 + (row % 2) * 0.35) * (width / columns), z = (rows / 2 - 0.5 - row) * step;
    if (channels.some((px) => Math.hypot(x - px, z * 0.8) < wide + headR * 0.55)) continue; // room for the doors
    for (const side of [1, -1]) {
      const y = midY + side * gap / 2 + wave(x, z);
      heads.push({ geometry: ball(headR, row ? 12 : 20), position: [x, y, z], color: (c + row) % 3 ? MEMBRANE_HEAD : 0xf5d983 });
      // Two tails per head, reaching for the middle. Two and not one: a phospholipid has two
      // fatty-acid tails and that is drawn in every diagram of it.
      for (const t of [-1, 1]) {
        const len = gap * 0.46, pts = [];
        for (let k = 0; k <= 4; k++) pts.push([x + t * headR * (0.34 + Math.sin(k * 1.7 + c) * 0.13), y - side * (headR * 0.7 + (k / 4) * (len - headR * 0.5)), z + Math.cos(k * 1.9 + c + t) * headR * 0.12]);
        tails.push(tube(pts, [1, 1, 1, 1, 0.8].map((k) => k * headR * 0.17), row ? 0xb9823a : MEMBRANE_TAIL, { tubularSegments: row ? 8 : 14, radialSegments: row ? 6 : 10 }));
      }
    }
  }
  // Cholesterol: small stiff wedges among the tails, which keep the membrane from going too runny or too stiff.
  for (let i = 0; i < 9; i++) {
    const x = randomIn(rng, -width * 0.46, width * 0.46);
    if (channels.every((px) => Math.abs(x - px) > wide * 1.5)) chol.push({ geometry: new THREE.CapsuleGeometry(headR * 0.26, gap * 0.26, 6, 14).rotateZ(randomIn(rng, -0.2, 0.2)).translate(x, midY + (i % 2 ? 1 : -1) * gap * 0.2, step * 1.95), color: 0xf2f5f8 });
  }
  // A channel protein spans the whole bilayer with a hole down the middle: a ring of six bundles, blue,
  // with the front two left out so the way through can be seen.
  for (const px of channels) for (let k = 0; k < 6; k++) {
    const a = Math.PI / 2 + ((k + 0.5) / 6) * Math.PI * 2;
    if (Math.sin(a) > 0.8) continue;
    const x = px + Math.cos(a) * wide * 0.68, z = Math.sin(a) * wide * 0.68, h = gap * 1.5;
    const pts = [0, 0.25, 0.5, 0.75, 1].map((t) => [px + Math.cos(a) * wide * (0.6 + Math.abs(t - 0.5) * 0.45), midY + (t - 0.5) * h, z + Math.sin(a) * wide * Math.abs(t - 0.5) * 0.4]);
    proteins.push(tube(pts, [0.42, 0.52, 0.48, 0.52, 0.42].map((q) => q * wide), k % 2 ? PROTEIN_BLUE : 0x6ea3ea, { tubularSegments: 30, radialSegments: 20 }));
    for (const end of [pts[0], pts[4]]) proteins.push({ geometry: ball(wide * 0.45, 20), position: end, color: k % 2 ? PROTEIN_BLUE : 0x6ea3ea });
    void x;
  }
  // Surface proteins, with a chain of sugars on the outside: the cell's own name badge.
  for (const [px, color] of [[-width * 0.1, 0x57b98a], [width * 0.2, 0xd9697e]]) {
    const y = midY + gap / 2 + headR * 0.9;
    for (const [dx, dy, q] of [[0, 0, 1.5], [1.2, 0.25, 1.05], [-1.1, 0.35, 1.1]]) proteins.push({ geometry: ball(headR * q, 24), position: [px + dx * headR, y + dy * headR, step * 0.8], color });
    for (let k = 0; k < 6; k++) proteins.push({ geometry: new THREE.IcosahedronGeometry(headR * 0.42, 2), position: [px + Math.sin(k * 0.9) * headR * 0.5 + (k > 3 ? headR * (k - 3) * 0.6 : 0), y + headR * (1.7 + k * 0.72), step * 0.8], color: k % 2 ? 0xffc2a0 : 0xffe0b8 });
  }
  g.add(mergedMesh(heads, { roughness: 0.35, emissive: 0x5a4010, emissiveIntensity: 0.4 }));
  g.add(mergedMesh([...tails, ...chol], { roughness: 0.55, emissive: 0x4a300c, emissiveIntensity: 0.4 }));
  g.add(mergedMesh(proteins, { roughness: 0.42, emissive: 0x1a2c50, emissiveIntensity: 0.4 }));

  // What the doors are for: small particles going through them, and nowhere else.
  const PER = 7, dot = ball(headR * 0.3, 12).toNonIndexed(), src = dot.attributes.position.array, n = src.length;
  const pos = new Float32Array(n * PER * channels.length), nor = new Float32Array(pos.length);
  for (let i = 0; i < PER * channels.length; i++) nor.set(dot.attributes.normal.array, i * n);
  const geometry = new THREE.BufferGeometry(), attr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attr);
  geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const dots = mesh(geometry, standard({ color: 0xffffff, emissive: 0x9fe8ff, emissiveIntensity: 0.7, roughness: 0.3 }));
  dots.castShadow = false;
  dots.frustumCulled = false;
  g.add(dots);
  let time = 0;
  const place = () => {
    channels.forEach((px, ch) => {
      for (let i = 0; i < PER; i++) {
        const t = (time * 0.13 + i / PER + ch * 0.31) % 1, far = Math.abs(t - 0.5) * 2, dir = ch % 2 ? -1 : 1;
        const spread = Math.max(0, far - 0.45) * wide * 2.4, x = px + Math.sin(i * 2.4 + ch) * spread, y = midY + dir * (t - 0.5) * gap * 3.1, z = Math.cos(i * 2.4) * spread * 0.6 + wide * 0.15;
        const size = Math.min(1, (1 - far) * 6), o = (ch * PER + i) * n;
        for (let k = 0; k < n; k += 3) { pos[o + k] = src[k] * size + x; pos[o + k + 1] = src[k + 1] * size + y; pos[o + k + 2] = src[k + 2] * size + z; }
      }
    });
    attr.needsUpdate = true;
  };
  place();
  g.userData.tick = { update(dt) { if (!reducedMotion()) { time += Math.min(dt, 0.1); place(); } } };
  return g;
}

// ---------------------------------------------------------------------------
// Supporting organelles
// ---------------------------------------------------------------------------

// A lysosome: a plain sac full of digestive enzymes. Drawn as a sphere with granules
// inside it, which is exactly how it is drawn in a textbook -- there is no finer structure
// to show, and inventing one would be worse than showing none.
export function lysosome({ radius = 4.5, seed = 30 } = {}) {
  const g = group();
  const rng = seededRandom(seed);

  const shellGeo = ball(radius, 48);
  roughenSphere(shellGeo, { amount: 0.09, phase: seed });
  const shell = mesh(shellGeo, shellMaterial(LYSOSOME, 0.46, { ...membraneRelief(seed) }), 0, radius, 0);
  shell.castShadow = false;
  g.add(shell);

  const grains = [];
  for (let i = 0; i < 22; i++) {
    const dir = new THREE.Vector3(randomIn(rng, -1, 1), randomIn(rng, -1, 1), randomIn(rng, -1, 1))
      .normalize().multiplyScalar(radius * randomIn(rng, 0.1, 0.68));
    grains.push({
      geometry: ball(radius * randomIn(rng, 0.06, 0.13), 14),
      position: [dir.x, dir.y + radius, dir.z],
      color: 0xf2c8dd,
    });
  }
  const grainMesh = mergedMesh(grains, { color: 0xffffff, roughness: 0.4 });
  grainMesh.castShadow = false;
  g.add(grainMesh);
  return g;
}

// A transport vesicle -- the thing the coding challenge sends across the cell. Deliberately
// a SEPARATE prop rather than part of the Golgi, for the same reason the Park's geese were
// pulled out of the pond: anything a student is invited to program has to be a thing they
// can pick, and clicking a bud on the Golgi would select the whole Golgi.
export function transportVesicle({ radius = 2.6, cargo = 7, seed = 41 } = {}) {
  const g = group();
  const rng = seededRandom(seed);

  const shell = mesh(
    ball(radius, 44),
    shellMaterial(VESICLE, 0.55, { emissive: 0x1d5a52, ...membraneRelief(seed) }),
    0, radius, 0,
  );
  shell.castShadow = false;
  g.add(shell);

  // Cargo, so it is visibly CARRYING something. An empty bubble is not a transport vesicle.
  const load = [];
  for (let i = 0; i < cargo; i++) {
    const dir = new THREE.Vector3(randomIn(rng, -1, 1), randomIn(rng, -1, 1), randomIn(rng, -1, 1))
      .normalize().multiplyScalar(radius * randomIn(rng, 0.1, 0.5));
    load.push({
      geometry: ball(radius * randomIn(rng, 0.13, 0.22), 18),
      position: [dir.x, dir.y + radius, dir.z],
      color: 0xf0f6ff,
    });
  }
  const loadMesh = mergedMesh(load, { color: 0xffffff, roughness: 0.35, metalness: 0.12 });
  loadMesh.castShadow = false;
  g.add(loadMesh);
  return g;
}

// A free ribosome: the same two-subunit bead pair that studs the rough ER, at a size a
// student can walk up to. Placed loose in the cytosol, which is where about half of them
// genuinely are.
export function freeRibosome({ radius = 1.5 } = {}) {
  const parts = [
    { geometry: roughenSphere(ball(radius, 40), { amount: 0.16, phase: 2 }), position: [0, radius, 0], color: RIBOSOME },
    { geometry: roughenSphere(ball(radius * 0.68, 36), { amount: 0.18, phase: 5 }), position: [radius * 0.3, radius * 2.02, 0], color: 0x6f9be0 },
  ];
  const g = group();
  g.add(mergedMesh(parts, { color: 0xffffff, roughness: 0.42, metalness: 0.12 }));
  return g;
}

// The centriole pair: two short barrels at right angles, each of nine triplet tubes.
//
// The 9-triplet arrangement is the whole identity of this organelle -- "9 x 3" is the fact
// every student is taught about it -- so the tubes are modelled individually rather than
// suggested by a texture. Nine groups of three, and the right angle between the two
// barrels, are what make it recognisable from any distance.
export function centriolePair({ length = 7, radius = 2.4 } = {}) {
  const g = group();
  const parts = [];

  const barrel = (matrix) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      for (let t = 0; t < 3; t++) {
        const rr = radius - t * radius * 0.17;
        const off = t * 0.16;
        const geometry = new THREE.CylinderGeometry(radius * 0.13, radius * 0.13, length, 16);
        geometry.rotateZ(Math.PI / 2);        // lie the tube along X
        geometry.translate(0, Math.sin(a + off) * rr, Math.cos(a + off) * rr);
        geometry.applyMatrix4(matrix);
        parts.push({ geometry, color: [CENTRIOLE, 0xa9bcd6, 0x7e93b4][t] });
      }
    }
  };

  barrel(new THREE.Matrix4().makeTranslation(0, radius + 1.4, 0));
  barrel(new THREE.Matrix4()
    .makeTranslation(length * 0.62, radius + 1.4, 0)
    .multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));

  const m = mergedMesh(parts, { color: 0xffffff, roughness: 0.42, metalness: 0.25 });
  g.add(m);
  return g;
}

// A length of cytoskeleton stretched across the cytosol. Not scenery: without it the space
// between organelles is empty and a cell reads as a room with furniture in it rather than
// as something with an internal structure holding everything in place.
export function cytoskeletonStrand({ length = 40, radius = 0.42, seed = 55 } = {}) {
  const rng = seededRandom(seed);
  const pts = [];
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([
      (t - 0.5) * length,
      6 + Math.sin(t * Math.PI) * randomIn(rng, 2, 7),
      randomIn(rng, -2.5, 2.5),
    ]);
  }
  const g = group();
  const m = mergedMesh(
    [tube(pts, pts.map(() => radius), MICROTUBULE, { tubularSegments: 30, radialSegments: 8 })],
    { color: 0xffffff, roughness: 0.55, metalness: 0.15 },
  );
  m.castShadow = false;
  g.add(m);
  return g;
}

// A run of the cell's own boundary, curved, to stand at the edge of the world. This is the
// wall of the room -- the membranePanel above is the cutaway DIAGRAM of the same thing,
// and having both is the point: one shows what it is made of, the other shows where it is.
export function membraneWall({ span = 60, height = 16, curve = 0.18, seed = 9 } = {}) {
  const g = group();
  // From in here the membrane is a wall of round heads, packed together, with proteins set in it.
  const face = canvasTexture(512, 512, (ctx, w) => {
    ctx.fillStyle = '#7fa6c0'; ctx.fillRect(0, 0, w, w);
    const n = 16, s = w / n, rng = seededRandom(seed);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + (j % 2) * 0.5) * s, y = (j + 0.5) * s, v = randomIn(rng, -12, 14);
      for (const wrap of [0, w]) {
        const grad = ctx.createRadialGradient(x + wrap - s * 0.12, y - s * 0.16, s * 0.05, x + wrap, y, s * 0.56);
        grad.addColorStop(0, `rgb(${206 + v},${228 + v},${236 + v})`); grad.addColorStop(0.6, `rgb(${156 + v},${190 + v},${210 + v})`); grad.addColorStop(1, 'rgba(110,150,178,0)');
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x + wrap, y, s * 0.56, 0, 7); ctx.fill();
      }
    }
  });
  face.wrapS = face.wrapT = THREE.RepeatWrapping;
  face.repeat.set(span / 18, height / 18);
  // It bows AWAY from the middle of the cell, so that a ring of these is round.
  const bow = (x) => (x / (span / 2)) ** 2 * span * curve;
  const geometry = new THREE.PlaneGeometry(span, height, 48, 6);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, bow(pos.getX(i)));
  geometry.computeVertexNormals();
  geometry.translate(0, height / 2, 0);
  const wall = mesh(geometry, standard({ map: face, bumpMap: face, bumpScale: 0.8, roughness: 0.5, side: THREE.DoubleSide }));
  wall.castShadow = false;
  wall.receiveShadow = false;
  g.add(wall);

  // The cut top edge: both rows of heads, and the blue proteins standing through them.
  const rng = seededRandom(seed), beads = [];
  const count = Math.round(span / 1.25);
  for (let i = 0; i < count; i++) for (const back of [0, 1]) {
    const x = ((i + 0.5) / count - 0.5) * span;
    beads.push({ geometry: ball(0.62, 12), position: [x, height, bow(x) - back * 2.2], color: i % 3 ? MEMBRANE_HEAD : 0xf5d983 });
  }
  for (let i = 0; i < 9; i++) {
    const x = randomIn(rng, -span * 0.46, span * 0.46), y = randomIn(rng, 2.5, height - 2), r = randomIn(rng, 1, 1.7), color = [PROTEIN_BLUE, 0x57b98a, 0xd9697e][i % 3];
    beads.push({ geometry: ball(r, 24).scale(1, 1.15, 0.7), position: [x, y, bow(x) + 0.2], color }, { geometry: ball(r * 0.75, 20).scale(1, 1, 0.8), position: [x + r * 0.8, y + r * 0.5, bow(x + r) + 0.25], color });
  }
  const beadMesh = mergedMesh(beads, { roughness: 0.42 });
  beadMesh.castShadow = false;
  g.add(beadMesh);
  return g;
}
