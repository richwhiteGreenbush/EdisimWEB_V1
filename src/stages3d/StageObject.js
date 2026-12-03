// AN EDUSIM STAGES PROJECT, STANDING IN A 3D WORLD (the `stages-project` record kind).
//
// Convert to 3D World in Stages puts a whole 2D project into a world as ONE object, and this runs it
// with THE STAGES RUNTIME ITSELF (Stages/src/runtime/), the same code that runs it in 2D. Nothing is
// translated into this app's blocks, so nothing is lost: keys, touching, clones, costumes, sounds,
// ask and the pen work at the same speed as in 2D, because they are the same program (plan:
// edusim-stages-to-3d-plan.md, decision A). The runtime is pure JavaScript and draws through a `host`;
// here the host draws sprites as objects in the world.
//
// Two layouts (the record's `layout`):
//   set    the stage stands upright like a theatre set; sprites are cutouts on it
//   board  the stage lies on the ground like a giant game board; picture sprites stand up and turn
//          to face the student (decision B)
// A sprite that came from the Model Database (`library: 'model:<id>'`) becomes the real 3D model
// again, its costume number turning it, since its 12 costumes were 12 angles of it.
//
// HIFI DRAWS THIS TOO, through ThreeBridge, so everything here is scene-graph state the bridge can
// read: planes with MeshBasicMaterial, canvas textures (their `version` bumps on needsUpdate),
// sprites. No ShaderMaterial, so the 2D shader's effects become material settings: ghost is
// opacity, brightness darkens through the colour, colour is a tint, pixelate is not drawn in 3D.
//
// It takes camera, cinema and canvas by INJECTION (configureStages3D), never a renderer.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fromFileText } from '../../Stages/src/project/Project.js';
import { imageNow, maskFor, preloadProject } from '../../Stages/src/project/assets.js';
import { FRAME_RATE, Runtime, keyName } from '../../Stages/src/runtime/Runtime.js';
import { STAGE_H, STAGE_W, costumeOf } from '../../Stages/src/runtime/geometry.js';
import { AudioEngine } from '../../Stages/src/audio/AudioEngine.js';
import { drawOverlay } from '../../Stages/src/render/overlay.js';
import { PenLayer } from '../../Stages/src/render/penLayer.js';
import { putHandoff } from '../../Stages/src/project/handoff.js';
import { introUrl } from './intros.js';
import { countStages3D } from '../BuildStats.js';
import { getMicrobit, showMicrobitPill } from '../microbit/index.js';

// Feet per stage step. Life size makes a 100-step character 5 ft tall, the student's own height
// (EYE_HEIGHT), and the set 24 x 18 ft (decision C).
export const STAGE_SIZES = {
  small: { step: 1 / 80, lift: 2.6, label: 'Small' },
  life: { step: 1 / 20, lift: 0.6, label: 'Life size' },
  huge: { step: 1 / 5, lift: 0, label: 'Huge' },
};

// Pop-Up World's play camera: models within this many feet of a stage are framed with it, up to
// PLAY_WIDEN times the stage's own width or height.
const ACTOR_REACH = 40;
const PLAY_WIDEN = 2.6;

const ctx3d = { camera: null, cinema: null, domElement: null, menu: null, registry: null, programManager: null };

// main.js (and HiFi's) hands these in once. Without them a stage still draws and animates; it just
// cannot be played with keys.
export function configureStages3D(ctx) {
  Object.assign(ctx3d, ctx);
}

// The stage's footprint in feet, for placing one before it is built.
export function stageFootprint(layout, size) {
  const s = STAGE_SIZES[size] || STAGE_SIZES.life;
  const w = STAGE_W * s.step;
  const h = STAGE_H * s.step;
  return layout === 'board' ? { width: w, depth: h, height: h * 0.4 } : { width: w, depth: w * 0.12, height: h + s.lift };
}

function canvasFromImage(img) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, img.width);
  c.height = Math.max(1, img.height);
  c.getContext('2d').drawImage(img, 0, 0);
  return c;
}

export async function buildStageObject(record) {
  const file = record.files?.[0];
  let text;
  if (file?.data) {
    text = await file.data.text();
  } else if (record.intro) {
    // A world's intro stage (src/stages3d/intros.js): the project lives beside the app, by key.
    const res = await fetch(introUrl(record.intro));
    if (!res.ok) throw new Error(`Could not load the intro for "${record.intro}" (${res.status}).`);
    text = await res.text();
  } else {
    throw new Error('This stage has no project inside it.');
  }
  const project = fromFileText(text);
  await preloadProject(project);
  const stage = new StageObject(record, project, text);
  await stage.ready;
  countStages3D(record.intro ? `intro:${record.intro}` : 'project');
  // Plays as soon as it stands in the world, without taking the camera or the keys.
  if (record.autoplay) stage.play({ watch: false });
  return stage.root;
}

class StageObject {
  constructor(record, project, projectText = '') {
    this.record = record;
    this.project = project;
    this.projectText = projectText;
    this.layout = record.layout === 'board' ? 'board' : 'set';
    const size = STAGE_SIZES[record.size] || STAGE_SIZES.life;
    this.step = size.step;
    this.lift = size.lift;
    this.W = STAGE_W * this.step;
    this.H = STAGE_H * this.step;
    this.textures = new Map();
    this.nodes = new Map();
    this.models = new Map();
    this.bubbleSprites = new Map();
    this.playing = false;
    this.started = false;
    this.acc = 0;
    this.overlaySig = '';
    this.audio = new AudioEngine();
    this.penLayer = new PenLayer();

    // The clock and the dice can be swapped for a check tool's (see Stages/tools/check-stages3d.mjs),
    // which runs the same project in 2D and 3D on one virtual clock.
    this.clock = () => performance.now() / 1000;
    this.dice = Math.random;
    this.runtime = new Runtime(project, {
      now: () => this.clock(),
      random: () => this.dice(),
      maskFor,
      audio: this.audio,
      pen: {
        line: (...a) => this.penLayer.line(...a),
        dot: (...a) => this.penLayer.dot(...a),
        stamp: (t) => this.penLayer.stamp(t),
        clear: () => this.penLayer.clear(),
      },
      onAsk: () => this.updateAsk(),
      // THE BRIDGE (Pop-Up World): a broadcast is heard by the 3D world as if an object had said it.
      onBroadcast: (message) => this.toWorld(message),
      // The page's one micro:bit, so a converted micro:bit project plays in the world too.
      microbit: getMicrobit(),
    });
    if (project.extensions?.includes('microbit') && typeof document !== 'undefined') showMicrobitPill().catch(() => {});
    // ...and the other way: a 3D object's `say` or `tell` reaches this project's `when I receive`.
    // A world's intro stage takes no part either way: its scene words are its own business.
    if (!record.intro && ctx3d.programManager) {
      this.offWorld = ctx3d.programManager.onBroadcast((key, from, target) => this.fromWorld(key, from, target));
    }

    this.root = new THREE.Group();
    this.root.name = `Stages: ${project.title}`;
    this.root.userData.stagesProject = this;
    this.root.userData.tick = { update: (dt, camera) => this.update(dt, camera), dispose: () => this.dispose() };

    // Everything on the stage's own surface lives in `plane`, in stage steps scaled to feet: x right,
    // y up the stage, z toward the audience. The board is the same plane laid down.
    this.plane = new THREE.Group();
    this.plane.scale.setScalar(this.step);
    if (this.layout === 'board') {
      this.plane.rotation.x = -Math.PI / 2;
      this.boardTop = Math.max(0.12, this.step * 3);
      this.plane.position.set(0, this.boardTop, 0);
    } else {
      this.plane.position.set(0, this.lift + this.H / 2, 0);
    }
    this.root.add(this.plane);
    this.zStep = 0.4; // steps between layers; tiny in feet

    this.buildFurniture();
    this.backdrop = this.flat(STAGE_W, STAGE_H, 0, { opaque: true });
    this.penTexture = new THREE.CanvasTexture(this.penLayer.canvas);
    this.penTexture.colorSpace = THREE.SRGBColorSpace;
    this.penMesh = this.flat(STAGE_W, STAGE_H, this.zStep * 0.5, { map: this.penTexture });

    this.overlayCanvas = document.createElement('canvas');
    this.overlayCanvas.width = STAGE_W * 2;
    this.overlayCanvas.height = STAGE_H * 2;
    this.overlayTexture = new THREE.CanvasTexture(this.overlayCanvas);
    this.overlayTexture.colorSpace = THREE.SRGBColorSpace;
    if (this.layout === 'set') {
      this.overlayMesh = this.flat(STAGE_W, STAGE_H, 0, { map: this.overlayTexture });
    } else {
      // On a board, bubbles float over each sprite instead, and the monitors and captions go on a
      // sign standing at the far edge, where they can be read.
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(this.W * 0.55, this.H * 0.55), this.material({ map: this.overlayTexture }));
      sign.position.set(0, this.boardTop + this.H * 0.3 + 0.4, -this.H / 2 - 0.4);
      this.root.add(sign);
      this.overlayMesh = sign;
    }

    this.ready = this.loadModels().then(() => this.sync(null));
  }

  // --- building ----------------------------------------------------------------------------

  material({ map = null, opaque = false } = {}) {
    const m = new THREE.MeshBasicMaterial({ map, transparent: !opaque, alphaTest: opaque ? 0 : 0.04, side: THREE.DoubleSide, toneMapped: false });
    return m;
  }

  // A flat panel on the stage surface, `w` x `h` steps, at depth `z` steps toward the audience.
  flat(w, h, z, opts) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.material(opts));
    mesh.position.z = z;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    this.plane.add(mesh);
    return mesh;
  }

  // The frame round a set, or the slab under a board: so the stage reads as a made thing standing in
  // the world rather than a picture hanging in the air. Dressed as Edusim (per Rich, 2026-11-29): a
  // frame of toy blocks in the site's six colours with sun-yellow balls on the top corners and a star on
  // top, a blue backing plate that shows as a rim round it, and a blue stage base with a yellow lip and a
  // row of coloured footlights. It used to be a crimson frame on a near-black slab.
  //
  // Bridge-safe and cheap: every solid is merged into ONE unlit vertex-coloured MeshBasicMaterial mesh,
  // and the bulbs into a second, so they look lit without a single point light.
  // Two meshes where there were five. The footprint and the base height are what they were, so the
  // picture shows exactly as much as before and the play camera frames it the same way.
  buildFurniture() {
    const PALETTE = [0xe0455f, 0xf2a541, 0xffc93c, 0x3fb37f, 0x3d8bf2, 0x8a5cf5];
    const SUN = 0xffc93c;
    const BLUE = 0x3d8bf2;
    const DEEP = 0x2865cc;
    const solids = [];
    const bulbs = [];
    // Colours are written into the attribute in LINEAR, which is what THREE.Color holds, with a little
    // light baked in from one fixed direction (tops brightest, the left sides darkest). The frame is
    // drawn UNLIT, like the stage picture inside it: lit by the world, the site's colours went muddy
    // (dark red, mustard, a brown star) beside a picture that is always full brightness.
    const L = new THREE.Vector3(0.35, 0.8, 0.5).normalize();
    const part = (list, geo, hex, x, y, z) => {
      const g = (geo.index ? geo.toNonIndexed() : geo);
      if (g !== geo) geo.dispose();
      g.translate(x, y, z);
      const c = new THREE.Color(hex);
      const nrm = g.attributes.normal;
      const n = g.attributes.position.count;
      const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const k = 0.72 + 0.28 * Math.max(0, nrm.getX(i) * L.x + nrm.getY(i) * L.y + nrm.getZ(i) * L.z);
        col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      list.push(g);
    };
    const box = (w, h, d, hex, x, y, z) => part(solids, new THREE.BoxGeometry(w, h, d), hex, x, y, z);
    const ball = (r, hex, x, y, z, list = solids) => part(list, new THREE.SphereGeometry(r, 14, 10), hex, x, y, z);
    // A run of blocks along x or y, cycling the palette, every other block a little proud for relief.
    let colourAt = 0;
    const blocks = (axis, from, to, across, depth, fixed, z) => {
      const len = to - from;
      const k = Math.max(3, Math.round(len / (across * 3.2)));
      const step = len / k;
      for (let i = 0; i < k; i++) {
        const mid = from + step * (i + 0.5);
        const dz = i % 2 ? depth * 1.22 : depth;
        const hex = PALETTE[colourAt++ % PALETTE.length];
        if (axis === 'x') box(step, across, dz, hex, mid, fixed, z + (dz - depth) / 2);
        else box(across, step, dz, hex, fixed, mid, z + (dz - depth) / 2);
      }
    };
    const star = (R, hex, x, y, z, depth) => {
      const shape = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? R * 0.45 : R;
        if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.25, bevelSize: R * 0.08, bevelSegments: 2 });
      g.translate(0, 0, -depth / 2);
      part(solids, g, hex, x, y, z);
    };

    const t = Math.max(0.1, this.W * 0.028);
    if (this.layout === 'board') {
      const top = this.boardTop;
      const rim = top + t * 0.25;
      box(this.W, top, this.H, BLUE, 0, top / 2 - 0.01, 0);
      // Long sides run the full length, short sides fit between them, so no two blocks overlap.
      blocks('x', -this.W / 2 - t, this.W / 2 + t, rim, t, rim / 2 - 0.01, this.H / 2 + t / 2);
      blocks('x', -this.W / 2 - t, this.W / 2 + t, rim, t, rim / 2 - 0.01, -this.H / 2 - t / 2);
      // The short sides are laid as x-runs turned a quarter, by building them in place.
      const k = Math.max(3, Math.round(this.H / (rim * 3.2)));
      const step = this.H / k;
      for (const sx of [-1, 1]) {
        for (let i = 0; i < k; i++) box(t, rim, step, PALETTE[colourAt++ % PALETTE.length], sx * (this.W / 2 + t / 2), rim / 2 - 0.01, -this.H / 2 + step * (i + 0.5));
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) ball(t * 0.85, SUN, sx * (this.W / 2 + t / 2), rim, sz * (this.H / 2 + t / 2));
    } else {
      const d = Math.max(0.1, this.W * 0.03);
      const midY = this.lift + this.H / 2;
      const zf = -d / 2 + 0.01;
      const topY = this.lift + this.H + t / 2;
      // Top bar across the full width; the sides fit under it.
      blocks('x', -this.W / 2 - t, this.W / 2 + t, t, d, topY, zf);
      blocks('y', this.lift - t, this.lift + this.H, t, d, -this.W / 2 - t / 2, zf);
      blocks('y', this.lift - t, this.lift + this.H, t, d, this.W / 2 + t / 2, zf);
      for (const sx of [-1, 1]) ball(t * 0.85, SUN, sx * (this.W / 2 + t / 2), topY, zf + d * 0.1);
      star(t * 1.7, SUN, 0, topY + t * 1.9, zf, d * 0.8);
      // The backing plate: a rim of blue round the blocks from the front, and from behind a solid
      // back, so the set never shows its painting reversed.
      const e = t * 0.22;
      box(this.W + t * 2 + e * 2, this.H + t * 2 + e * 2, 0.04, DEEP, 0, midY, -d - 0.02);
      // The base keeps its old size: blue body, a yellow lip along its top, footlights on its front.
      const baseH = this.lift + t;
      const baseW = this.W + t * 2;
      const baseD = d * 4;
      const lip = Math.min(t * 0.45, baseH * 0.3);
      const body = baseH - lip;
      const r = Math.min(body * 0.24, t * 0.55);
      // The footlights sit in a band just under the lip, whatever the base's height.
      const band = Math.min(body, r * 4);
      box(baseW, band, baseD, BLUE, 0, body - band / 2 - 0.01, 0);
      if (body > band + 0.001) {
        // A tall base (the Small stage's pedestal) is a circus podium: stripes in two blues.
        const below = body - band;
        const k = Math.max(4, Math.round(baseW / Math.max(t * 2.2, below * 0.18)) | 1);
        for (let i = 0; i < k; i++) box(baseW / k, below, baseD, i % 2 ? 0x6aa8f7 : BLUE, -baseW / 2 + (baseW * (i + 0.5)) / k, below / 2 - 0.01, 0);
      }
      box(baseW + lip * 0.6, lip, baseD + lip * 0.6, SUN, 0, baseH - lip / 2 - 0.01, 0);
      // An intro stage says on its pedestal how to open it in Edusim Stages.
      if (this.record.intro && body > band + 0.001) this.addPlaque(baseW, body - band, baseD);
      const n = Math.min(40, Math.max(5, Math.round(baseW / (r * 5))));
      for (let i = 0; i < n; i++) {
        ball(r, PALETTE[i % PALETTE.length], -baseW / 2 + (baseW * (i + 0.5)) / n, body - band / 2, baseD / 2 + r * 0.35, bulbs);
      }
    }
    const add = (list, material) => {
      if (!list.length) return;
      const geo = mergeGeometries(list);
      for (const g of list) g.dispose();
      const m = new THREE.Mesh(geo, material);
      m.castShadow = true;
      m.receiveShadow = true;
      this.root.add(m);
    };
    add(solids, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    add(bulbs, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  }

  // A painted plaque on the front of a tall pedestal: "this stage is a program, click it, then Edit in
  // Stages", and the editor's address. Unlit canvas, so it reads in any world and crosses the bridge.
  addPlaque(baseW, below, baseD) {
    const pw = baseW * 0.86;
    const ph = Math.min(below * 0.7, pw * 0.4);
    const cw = 1024;
    const ch = Math.round((cw * ph) / pw);
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext('2d');
    const ink = '#1e2a3a';
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(8, 8, cw - 16, ch - 16, 44); ctx.fill();
    ctx.lineWidth = 12; ctx.strokeStyle = ink; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fit = (text, px, maxW, weight = 800) => {
      let size = px;
      do { ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`; size -= 2; } while (ctx.measureText(text).width > maxW && size > 12);
    };
    const line = (text, y, px, color) => { fit(text, px, cw - 90); ctx.fillStyle = color; ctx.fillText(text, cw / 2, y); };
    line('\u270f\ufe0f This stage is a program!', ch * 0.2, Math.round(ch * 0.17), ink);
    line('Click it, then choose \u270e Edit in Stages', ch * 0.45, Math.round(ch * 0.13), '#445067');
    const pillW = cw * 0.7;
    const pillH = ch * 0.24;
    ctx.fillStyle = '#ffc93c';
    ctx.beginPath(); ctx.roundRect((cw - pillW) / 2, ch * 0.62, pillW, pillH, pillH / 2); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = ink; ctx.stroke();
    line('edusim3dweb.com/stages', ch * 0.62 + pillH / 2, Math.round(pillH * 0.58), ink);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    plaque.position.set(0, below * 0.5, baseD / 2 + 0.015);
    this.root.add(plaque);
  }

  textureFor(assetId) {
    let tex = this.textures.get(assetId);
    if (!tex) {
      const img = imageNow(assetId);
      if (!img) return null;
      tex = new THREE.CanvasTexture(canvasFromImage(img));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      this.textures.set(assetId, tex);
    }
    return tex;
  }

  // Model Database sprites come back as their models, built once per model; clones share it.
  async loadModels() {
    const ids = new Set();
    for (const t of this.project.targets) {
      const lib = t.library || '';
      if (!t.isStage && lib.startsWith('model:')) ids.add(lib.slice(6));
    }
    if (!ids.size) return;
    let buildCatalogModel;
    try {
      ({ buildCatalogModel } = await import('../models/index.js'));
    } catch { return; }
    for (const id of ids) {
      try {
        const object = await buildCatalogModel(id, { skirt: false });
        const box = new THREE.Box3().setFromObject(object);
        const centre = box.getCenter(new THREE.Vector3());
        const radius = Math.max(0.01, box.getSize(new THREE.Vector3()).length() / 2);
        this.models.set(id, { object, centre, radius, min: box.min.clone(), used: false });
      } catch (err) {
        console.warn('[stages3d] could not build model', id, err);
      }
    }
  }

  // --- each frame ----------------------------------------------------------------------------

  update(dt, camera) {
    if (this.started) {
      this.acc += Math.min(dt, 0.25);
      const frame = 1 / FRAME_RATE;
      let n = 0;
      while (this.acc >= frame && n < 3) { this.runtime.step(); this.acc -= frame; n++; }
      if (n === 3) this.acc = 0;
    }
    this.sync(camera);
  }

  sync(camera) {
    const stage = this.runtime.stage;
    const bd = costumeOf(stage);
    const bdTex = bd && this.textureFor(bd.assetId);
    if (this.backdrop.material.map !== bdTex) { this.backdrop.material.map = bdTex; this.backdrop.material.needsUpdate = true; }
    applyEffects(this.backdrop.material, stage._rt?.effects);
    if (this.penLayer.dirty) { this.penTexture.needsUpdate = true; this.penLayer.dirty = false; }

    const order = this.runtime.drawOrder;
    const live = new Set(order);
    for (const [target, node] of this.nodes) {
      if (!live.has(target)) { this.dropNode(node); this.nodes.delete(target); }
    }
    let camLocal = null;
    if (camera && this.layout === 'board') {
      this.root.updateMatrixWorld();
      camLocal = this.root.worldToLocal(camera.position.clone());
    }
    order.forEach((target, i) => {
      let node = this.nodes.get(target);
      if (!node) { node = this.makeNode(target); this.nodes.set(target, node); }
      this.placeNode(node, target, i, camLocal);
    });
    this.syncOverlay(order);
  }

  makeNode(target) {
    const original = target.isClone ? target.original : target;
    const lib = original.library || '';
    const model = lib.startsWith('model:') ? this.models.get(lib.slice(6)) : null;
    const pivot = new THREE.Group();
    if (model) {
      const object = model.used ? model.object.clone(true) : model.object;
      model.used = true;
      object.position.copy(model.centre).multiplyScalar(-1);
      const holder = new THREE.Group();
      holder.add(object);
      pivot.add(holder);
      (this.layout === 'board' ? this.root : this.plane).add(pivot);
      return { pivot, holder, model, object, ghost: -1 };
    }
    const mesh = new THREE.Mesh(this.unitPlane || (this.unitPlane = new THREE.PlaneGeometry(1, 1)), this.material());
    mesh.castShadow = false;
    pivot.add(mesh);
    (this.layout === 'board' ? this.root : this.plane).add(pivot);
    return { pivot, mesh };
  }

  dropNode(node) {
    node.pivot.parent?.remove(node.pivot);
    node.mesh?.material.dispose();
    if (node.model && node.object !== node.model.object) node.object.removeFromParent();
    if (node.model && node.object === node.model.object) node.model.used = false;
  }

  placeNode(node, target, i, camLocal) {
    const costume = costumeOf(target);
    node.pivot.visible = !!(costume && target.visible);
    if (!node.pivot.visible) return;
    const res = costume.resolution || 1;
    const s = target.size / 100 / res; // steps per costume pixel
    const hSteps = costume.height * s;
    const effects = target._rt?.effects || {};

    if (node.model) {
      // The 12 costumes were the model photographed from 12 sides, so costume n turns it to side n.
      const { model } = node;
      const k = (hSteps * this.step) / (2 * model.radius * 1.02); // feet per model unit
      const yaw = ((target.currentCostume || 0) / Math.max(1, (target.isClone ? target.original : target).costumes.length)) * Math.PI * 2;
      if (this.layout === 'board') {
        node.pivot.position.set(target.x * this.step, this.boardTop + (model.centre.y - model.min.y) * k, -target.y * this.step);
        node.holder.scale.setScalar(k);
      } else {
        // On a set the model stands just in front of the painting, its back near the panel.
        node.pivot.position.set(target.x, target.y, this.zStep * (i + 2) + (model.radius * k) / this.step);
        node.holder.scale.setScalar(k / this.step);
      }
      node.holder.rotation.y = yaw;
      const ghost = Math.max(0, Math.min(100, effects.ghost || 0));
      if (ghost !== node.ghost) {
        node.ghost = ghost;
        node.object.traverse((n) => {
          for (const m of Array.isArray(n.material) ? n.material : n.material ? [n.material] : []) {
            if (m.userData.wasTransparent === undefined) m.userData.wasTransparent = m.transparent;
            m.transparent = ghost > 0 || m.userData.wasTransparent;
            m.opacity = 1 - ghost / 100;
          }
        });
      }
      return;
    }

    // On a board, a sprite as big as the stage is scenery (a maze's walls, a level's platforms):
    // it lies flat on the board with the backdrop rather than standing up as one giant cutout.
    const flat = this.layout === 'set' || (costume.width * s >= STAGE_W * 0.6 || costume.height * s >= STAGE_H * 0.6);
    const parent = flat ? this.plane : this.root;
    if (node.pivot.parent !== parent) { parent.add(node.pivot); node.pivot.rotation.set(0, 0, 0); }
    const tex = this.textureFor(costume.assetId);
    const mat = node.mesh.material;
    if (mat.map !== tex) { mat.map = tex; mat.needsUpdate = true; }
    applyEffects(mat, effects);
    let flip = 1;
    let theta = 0;
    if (target.rotationStyle === 'left-right' && target.direction < 0) flip = -1;
    if (target.rotationStyle === 'all around') theta = ((90 - target.direction) * Math.PI) / 180;
    const w = costume.width;
    const h = costume.height;
    if (!flat) {
      // Standing up, turned to the student, centred on the sprite's spot (decision B).
      const hFeet = hSteps * this.step;
      node.pivot.position.set(target.x * this.step, this.boardTop + hFeet / 2, -target.y * this.step);
      if (camLocal) node.pivot.rotation.y = Math.atan2(camLocal.x - node.pivot.position.x, camLocal.z - node.pivot.position.z);
      node.mesh.scale.set(w * s * this.step * flip, hFeet, 1);
      node.mesh.position.set(0, 0, 0);
      return;
    }
    node.pivot.position.set(target.x, target.y, this.zStep * (i + 2));
    node.pivot.rotation.z = theta;
    node.mesh.position.set((w / 2 - costume.cx) * s * flip, -(h / 2 - costume.cy) * s, 0);
    node.mesh.scale.set(w * s * flip, h * s, 1);
  }

  // The overlay is redrawn only when what it shows has changed.
  syncOverlay(order) {
    const rt = this.runtime;
    const board = this.layout === 'board';
    const bubbleSig = order.map((t) => (t._rt?.bubble && t.visible ? `${t._rt.bubble.text}@${Math.round(t.x)},${Math.round(t.y)}` : '')).join('|');
    const monitors = this.project.monitors.filter((m) => m.visible).map((m) => `${m.id}=${rt.monitorValue(m)}`).join('|');
    const sig = `${board ? '' : bubbleSig}#${monitors}#${rt.caption || ''}`;
    if (sig !== this.overlaySig) {
      this.overlaySig = sig;
      drawOverlay(this.overlayCanvas.getContext('2d'), 2, {
        drawOrder: order, monitors: this.project.monitors, bubbles: !board, caption: rt.caption,
        monitorValue: (m) => rt.monitorValue(m), monitorLabel: (m) => this.monitorLabel(m),
      });
      this.overlayTexture.needsUpdate = true;
      this.overlayMesh.position.z = board ? this.overlayMesh.position.z : this.zStep * (order.length + 4);
    }
    if (board) this.syncBubbleSprites(order);
  }

  monitorLabel(m) {
    const owner = m.target ? this.project.targets.find((t) => t.id === m.target) : null;
    const label = m.kind === 'variable' ? m.name : (m.opcode || '').replace(/^[a-z]+_/, '').replace(/_/g, ' ');
    return owner ? `${owner.name}: ${label}` : label;
  }

  // On a board, each speech bubble floats over its sprite as a billboard.
  syncBubbleSprites(order) {
    const live = new Set();
    for (const t of order) {
      const b = t._rt?.bubble;
      if (!b || !t.visible) continue;
      live.add(t);
      let entry = this.bubbleSprites.get(t);
      if (!entry || entry.text !== b.text || entry.kind !== b.kind) {
        if (entry) { entry.sprite.material.map.dispose(); entry.sprite.material.dispose(); entry.sprite.removeFromParent(); }
        const c = document.createElement('canvas');
        c.width = 480;
        c.height = 240;
        paintBubble(c.getContext('2d'), b.text, b.kind, c.width, c.height);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, toneMapped: false }));
        this.root.add(sprite);
        entry = { sprite, text: b.text, kind: b.kind };
        this.bubbleSprites.set(t, entry);
      }
      const costume = costumeOf(t);
      const hFeet = costume ? (costume.height / (costume.resolution || 1)) * (t.size / 100) * this.step : 2;
      const w = Math.max(2.5, this.W * 0.2);
      entry.sprite.scale.set(w, w / 2, 1);
      entry.sprite.position.set(t.x * this.step, this.boardTop + hFeet + w / 4, -t.y * this.step);
    }
    for (const [t, entry] of this.bubbleSprites) {
      if (live.has(t)) continue;
      entry.sprite.material.map.dispose();
      entry.sprite.material.dispose();
      entry.sprite.removeFromParent();
      this.bubbleSprites.delete(t);
    }
  }

  // --- playing ---------------------------------------------------------------------------------

  // The green flag. With `watch`, the camera comes round to face the stage and the keys go to the
  // project until Esc or Stop playing (decision E).
  play({ watch = true } = {}) {
    if (watch) countStages3D(this.record.intro ? 'played-intro' : 'played-project');
    this.audio.unlock();
    this.runtime.greenFlag();
    this.started = true;
    this.acc = 0;
    if (watch) this.enterPlayMode();
  }

  // --- the bridge to the 3D world ------------------------------------------------------------

  toWorld(message) {
    if (this.record.intro || !ctx3d.programManager) return;
    const text = String(message ?? '').trim();
    if (text) ctx3d.programManager.broadcast(text, this);
  }

  fromWorld(key, from, target) {
    if (from === this) return; // our own broadcast, already heard inside the project
    if (target != null && String(this.record.objectName ?? '').trim().toLowerCase() !== target) return;
    const started = this.runtime.receive(key);
    // A stage nobody has pressed Play on still answers: the message starts it running, without
    // taking the camera or the keys (the way an intro stage autoplays).
    if (started.length && !this.started) { this.started = true; this.acc = 0; this.audio.unlock?.(); }
  }

  stop() {
    this.runtime.stopAll();
    this.started = false;
    this.leavePlayMode();
    if (ctx3d.cinema?.rigName === 'Stages') ctx3d.cinema.release();
  }

  enterPlayMode() {
    const cinema = ctx3d.cinema;
    if (!cinema || this.playing) return;
    this.actors = this.measureActors();
    const ok = cinema.take('Stages', this.playRig());
    if (!ok) return;
    this.playing = true;
    document.body.classList.add('stages-playing');
    this.onKeyDown = (e) => {
      if (e.key === 'Escape' || isEditable(e.target)) return;
      const name = keyName(e.key);
      if (!name) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.runtime.keyDown(name);
    };
    this.onKeyUp = (e) => this.runtime.keyUp(keyName(e.key));
    // Capture phase, ahead of the player's own arrow keys.
    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    const el = ctx3d.domElement;
    if (el) {
      this.onPointerMove = (e) => this.pointer(e);
      this.onPointerDown = (e) => {
        this.audio.unlock();
        const at = this.pointer(e);
        this.runtime.mouse.down = true;
        if (at) this.runtime.click(this.runtime.targetAt(at[0], at[1]));
      };
      this.onPointerUp = () => { this.runtime.mouse.down = false; };
      el.addEventListener('pointermove', this.onPointerMove);
      el.addEventListener('pointerdown', this.onPointerDown);
      window.addEventListener('pointerup', this.onPointerUp);
    }
    this.updateAsk();
  }

  leavePlayMode() {
    if (!this.playing) return;
    this.playing = false;
    document.body.classList.remove('stages-playing');
    window.removeEventListener('keydown', this.onKeyDown, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    const el = ctx3d.domElement;
    if (el) {
      el.removeEventListener('pointermove', this.onPointerMove);
      el.removeEventListener('pointerdown', this.onPointerDown);
      window.removeEventListener('pointerup', this.onPointerUp);
    }
    this.runtime.keys.clear();
    this.showOccluders();
    this.updateAsk();
  }

  // A camera that faces the set square on (or looks down across the board) from far enough back
  // that the whole stage fits. fov 70 is VERTICAL, so both the width and the height are solved.
  playRig() {
    const self = this;
    const half = THREE.MathUtils.degToRad(35);
    const target = new THREE.Vector3();
    const want = new THREE.Vector3();
    return {
      subjectId: this.record.id,
      chipLabel: '■ Stop playing',
      update(dt, ctx) {
        const aspect = ctx.camera.aspect || 16 / 9;
        // Pop-Up World: the models a student has placed and programmed round the stage come into
        // the frame too, so the world can be seen reacting while the project is played. Measured
        // once, when play starts (`self.actors`), and never wider than PLAY_WIDEN times the stage,
        // or a game on it becomes too small to play.
        const kw = self.actors?.kw ?? 1;
        const kh = self.actors?.kh ?? 1;
        const fitH = (self.H / 2) * kh / Math.tan(half);
        const fitW = (self.W / 2) * kw / (Math.tan(half) * aspect);
        const d = Math.max(fitH, fitW) * 1.24;
        self.root.updateMatrixWorld();
        if (self.layout === 'board') {
          target.set(0, self.boardTop, self.H * 0.06);
          want.set(0, self.boardTop + d * 0.86, d * 0.74);
        } else {
          // Aimed a little below the middle, so the stage sits above the Stop playing button.
          // Raised by half of any extra height the models need, so a tall rocket beside the stage fits.
          const up = (kh - 1) * (self.lift + self.H) / 2;
          target.set(0, self.lift + self.H * 0.44 + up, 0);
          want.set(0, self.lift + self.H * 0.5 + up, d);
        }
        self.root.localToWorld(target);
        self.root.localToWorld(want);
        ctx.camera.position.copy(want);
        ctx.camera.lookAt(target);
        // Once the camera has arrived, anything standing between it and the stage is hidden until
        // play ends: a stage is no use to play on behind a signboard or a tree.
        if (ctx.camera.position.distanceTo(want) < 0.01 && !self.hidden) self.hideOccluders();
        return false;
      },
      end() { self.leavePlayMode(); },
    };
  }

  // How much wider and taller than the stage the play camera must see to take in every model with a
  // program (or from the Model Database) standing within ACTOR_REACH feet of it. Only models beside or
  // above the stage widen the view: one in front is between the camera and the stage, and is hidden.
  measureActors() {
    const { registry, programManager } = ctx3d;
    if (!registry || this.record.intro) return null;
    this.root.updateMatrixWorld();
    const inv = this.root.matrixWorld.clone().invert();
    const box = new THREE.Box3();
    const p = new THREE.Vector3();
    let halfW = this.W / 2;
    let top = this.layout === 'board' ? this.H / 2 : this.lift + this.H;
    for (const [id, item] of registry.items ?? []) {
      const o = item.object3D;
      if (!o || o === this.root || !o.visible) continue;
      const rec = item.record;
      const acts = rec?.kind === 'catalog-model' || rec?.program?.length || programManager?.programs?.has(id);
      if (!acts) continue;
      box.setFromObject(o);
      if (box.isEmpty()) continue;
      box.getCenter(p).applyMatrix4(inv);
      if (Math.hypot(p.x, p.z) > ACTOR_REACH) continue;
      if (this.layout === 'set' && p.z > 2 && Math.abs(p.x) < this.W / 2) continue;
      for (const cx of [box.min.x, box.max.x]) for (const cy of [box.min.y, box.max.y]) for (const cz of [box.min.z, box.max.z]) {
        p.set(cx, cy, cz).applyMatrix4(inv);
        halfW = Math.max(halfW, Math.abs(p.x) + 1);
        if (this.layout === 'set') top = Math.max(top, p.y + 1);
        else halfW = Math.max(halfW, Math.abs(p.z) * (this.W / this.H) + 1);
      }
    }
    const kw = Math.min(PLAY_WIDEN, halfW / (this.W / 2));
    const kh = this.layout === 'set' ? Math.min(PLAY_WIDEN, top / (this.lift + this.H)) : 1;
    return kw > 1.01 || kh > 1.01 ? { kw, kh } : null;
  }

  hideOccluders() {
    const { camera, registry } = ctx3d;
    this.hidden = [];
    if (!camera || !registry) return;
    camera.updateMatrixWorld();
    this.root.updateMatrixWorld();
    const others = registry.getRootObjects().filter((o) => o !== this.root && o.visible);
    const ray = new THREE.Raycaster();
    const seen = new Set();
    for (let i = 0; i <= 4; i++) {
      for (let j = 0; j <= 4; j++) {
        const p = new THREE.Vector3((i / 4 - 0.5) * STAGE_W * 0.96, (j / 4 - 0.5) * STAGE_H * 0.96, 1);
        this.plane.localToWorld(p);
        const dir = p.clone().sub(camera.position);
        const far = dir.length();
        ray.set(camera.position, dir.normalize());
        ray.far = far - 0.05;
        for (const hit of ray.intersectObjects(others, true)) {
          const id = registry.resolveRoot(hit.object);
          const root = id && registry.get(id)?.object3D;
          if (root && !seen.has(root)) { seen.add(root); root.visible = false; this.hidden.push(root); }
        }
      }
    }
  }

  showOccluders() {
    for (const o of this.hidden || []) o.visible = true;
    this.hidden = null;
  }

  // The pointer, cast onto the stage's surface, as a stage point.
  pointer(e) {
    const { camera, domElement } = ctx3d;
    if (!camera || !domElement) return null;
    const r = domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    this.plane.updateMatrixWorld();
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(this.plane.matrixWorld);
    const origin = new THREE.Vector3().setFromMatrixPosition(this.plane.matrixWorld);
    const hit = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(normal, origin), new THREE.Vector3());
    if (!hit) return null;
    const local = this.plane.worldToLocal(hit);
    const x = Math.max(-STAGE_W / 2, Math.min(STAGE_W / 2, local.x));
    const y = Math.max(-STAGE_H / 2, Math.min(STAGE_H / 2, local.y));
    this.runtime.mouse.x = x;
    this.runtime.mouse.y = y;
    return [x, y];
  }

  // The ask box, while the project is asking and the student is playing.
  updateAsk() {
    const ask = this.runtime?.asks?.[0];
    if (!ask || !this.playing) { this.askBox?.remove(); this.askBox = null; return; }
    if (!this.askBox) {
      const box = document.createElement('form');
      box.className = 'stages3d-ask';
      box.innerHTML = '<label><span></span><input type="text" autocomplete="off" aria-label="Your answer"></label><button type="submit">Answer</button>';
      box.addEventListener('submit', (e) => {
        e.preventDefault();
        this.runtime.answerQuestion(box.querySelector('input').value);
        box.querySelector('input').value = '';
        this.updateAsk();
      });
      box.querySelector('input').addEventListener('keydown', (e) => e.stopPropagation(), true);
      document.body.appendChild(box);
      this.askBox = box;
    }
    this.askBox.querySelector('span').textContent = ask.question;
    setTimeout(() => this.askBox?.querySelector('input').focus(), 0);
  }

  // --- going back to Stages ----------------------------------------------------------------

  async editInStages() {
    countStages3D(this.record.intro ? 'edit-intro' : 'edit-project');
    const text = this.record.files?.[0]?.data ? await this.record.files[0].data.text() : this.projectText;
    const token = await putHandoff({
      type: 'edit', recordId: this.record.id, projectText: text, title: this.project.title,
      layout: this.layout, size: this.record.size || 'life',
      edition: location.pathname.includes('/hifi') ? 'hifi' : 'app',
    });
    // Not `noopener` in the features: with it, window.open always returns null, so a blocked tab
    // could not be told from one that opened. Same origin, so cutting the opener here is enough.
    const opened = window.open(`../stages/?from-world=${token}`, '_blank');
    if (opened) opened.opener = null;
    else ctx3d.menu?.toast('Your browser blocked the new tab. Allow pop-ups for this site, then try again.', { tone: 'error' });
  }

  dispose() {
    this.offWorld?.();
    this.offWorld = null;
    this.leavePlayMode();
    if (ctx3d.cinema?.rigName === 'Stages' && ctx3d.cinema.rig?.subjectId === this.record.id) ctx3d.cinema.release({ restore: false });
    this.runtime.dispose();
    this.audio.stopAll();
    this.askBox?.remove();
    for (const tex of this.textures.values()) tex.dispose();
    for (const [, entry] of this.bubbleSprites) { entry.sprite.material.map?.dispose(); entry.sprite.material.dispose(); }
    this.penTexture.dispose();
    this.overlayTexture.dispose();
  }
}

// Ghost is opacity and brightness darkens through the colour. Colour is a tint here, where the 2D
// stage's shader turns the hue; the 3D app has no shader that crosses to HiFi.
function applyEffects(material, e = {}) {
  const ghost = Math.max(0, Math.min(100, e.ghost || 0));
  material.opacity = 1 - ghost / 100;
  const bright = Math.max(-100, Math.min(0, e.brightness || 0));
  const k = 1 + bright / 100;
  if (e.color) material.color.setHSL((((e.color % 200) + 200) % 200) / 200, 0.7, 0.5 + 0.35 * k).multiplyScalar(1);
  else material.color.setRGB(k, k, k);
}

// A speech or thought bubble on its own canvas, for a board, where each one floats over its sprite.
function paintBubble(ctx, text, kind, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.font = '600 34px system-ui, "Segoe UI", sans-serif';
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > w - 70 && line) { lines.push(line); line = word; } else line = next;
  }
  lines.push(line);
  const shown = lines.slice(0, 3);
  const bh = shown.length * 40 + 30;
  const bw = Math.min(w - 20, Math.max(120, Math.max(...shown.map((l) => ctx.measureText(l).width)) + 50));
  const x = (w - bw) / 2;
  const y = Math.max(4, h - bh - 46);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#9aa3b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, 28);
  ctx.fill();
  ctx.stroke();
  if (kind === 'think') {
    for (const [dx, dy, r] of [[0, 18, 9], [-14, 34, 6]]) { ctx.beginPath(); ctx.arc(w / 2 + dx, y + bh + dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  } else {
    ctx.beginPath();
    ctx.moveTo(w / 2 - 16, y + bh - 2);
    ctx.lineTo(w / 2, y + bh + 34);
    ctx.lineTo(w / 2 + 16, y + bh - 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(w / 2 - 14, y + bh - 6, 28, 6);
  }
  ctx.fillStyle = '#3b4256';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  shown.forEach((l, i) => ctx.fillText(l, w / 2, y + 16 + i * 40));
}

function isEditable(t) {
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}

export { STAGE_W, STAGE_H };
