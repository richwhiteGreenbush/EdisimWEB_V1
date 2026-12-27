import * as THREE from 'three';
import { buildCatalogModel } from '../models/index.js';
import { MODELS, MODEL_BY_ID, MODEL_CATEGORIES, modelCategory, searchModels } from '../models/catalog.js';
import { STARTER_PROGRAMS } from '../models/programs.js';
import { buildProp } from '../props/index.js';
import { createLightOrb } from '../LightOrb.js';
import { createShapeMesh } from '../Primitives.js';
import { PRIMITIVE_SIZE } from '../config.js';
import { uuid } from '../Uuid.js';
import { ICONS } from '../MenuIcons.js';
import { collectionById } from './StudioCollections.js';
import { makeGizmo, fitBox, travel, burst } from './StudioScripts.js';
import {
  drawHeadline, drawLowerThird, drawStep, FONT, clamp01, smooth, outBack, outCubic,
} from './StudioOverlay.js';

// THE "MODEL MUSEUM" TEMPLATE: how to fill a hall from the Model Database, ending in a walk
// through what was built.
//
// The rule the studio keeps is that a video cannot show anything the app cannot do, so every
// step here is the app's own. The hall is cubes stretched the way the Build tray's are stretched,
// each exhibit is a real catalog-model record built by the real builder, an exhibit's motion is
// the model's own tick, and the finale is its real starter program under the real runner.
//
// The panels cannot be DOM (nothing composited over the canvas is in the video), so they are
// drawn, the way StudioOverlay draws the program card: the colours are style.css's, the rows are
// PrimitiveMenu's and Menu.js's, and the cards, counts and search results come from the same
// MODELS and searchModels() the real panel reads, with the real thumbnails. A search here
// returns exactly what a viewer's search will return.

// --- the hall ------------------------------------------------------------------------------

// Each piece is what a student makes with one cube. `group` pieces stretch at the same moment.
function hallPieces(hall) {
  const { width: W, length: L, height: H, door: D, doorHeight: DH, wall, accent, trim, floor, beam, beams } = hall;
  const T = 1.2;
  const pieces = [
    { name: 'floor', color: floor, size: [W, 0.5, L + 1], at: [0, -0.25, L / 2], group: 0 },
    { name: 'left wall', color: wall, size: [T, H, L], at: [-W / 2, H / 2, L / 2], group: 1 },
    { name: 'right wall', color: wall, size: [T, H, L], at: [W / 2, H / 2, L / 2], group: 1 },
    { name: 'back wall', color: accent || wall, size: [W + T, H, T], at: [0, H / 2, L], group: 2 },
    { name: 'front left', color: wall, size: [(W - D) / 2 + T / 2, H, T], at: [-(W + D) / 4 - T / 4, H / 2, 0], group: 3 },
    { name: 'front right', color: wall, size: [(W - D) / 2 + T / 2, H, T], at: [(W + D) / 4 + T / 4, H / 2, 0], group: 3 },
    { name: 'lintel', color: wall, size: [D, H - DH, T], at: [0, (H + DH) / 2, 0], group: 3 },
    { name: 'left dado', color: trim, size: [0.3, 3, L], at: [-W / 2 + T / 2 + 0.15, 1.5, L / 2], group: 4 },
    { name: 'right dado', color: trim, size: [0.3, 3, L], at: [W / 2 - T / 2 - 0.15, 1.5, L / 2], group: 4 },
    { name: 'back dado', color: trim, size: [W, 3, 0.3], at: [0, 1.5, L - T / 2 - 0.15], group: 4 },
  ];
  beams.forEach((z, i) => {
    pieces.push({ name: `beam ${i}`, color: beam, size: [W + T, 1.2, 1.2], at: [0, H + 0.6, z], group: 5 });
  });
  return pieces;
}

// The words over the door. In the app this is Apply Texture with an image the student made, so
// it is a plain map on a plain piece.
function signTexture(title) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#27465c';
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = '#e8c56a';
  x.lineWidth = 8;
  x.strokeRect(14, 14, c.width - 28, c.height - 28);
  x.fillStyle = '#fbf3df';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let fs = 150;
  do {
    x.font = `600 ${fs}px ${FONT.display}`;
    fs -= 4;
  } while (x.measureText(title.toUpperCase()).width > c.width - 140);
  x.fillText(title.toUpperCase(), c.width / 2, c.height / 2 + 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const YES = new THREE.Vector3();

function register(S, id, object3D, record, tick) {
  const bulk = S.registry.bulkLoading;
  S.registry.bulkLoading = true; // the studio choreographs its own arrivals
  S.registry.add(id, object3D, { record, tick });
  S.registry.bulkLoading = bulk;
}

// Everything is built once, before the first frame, and shown by the beats. A builder can take a
// second on the main thread, and on the virtual clock that costs the video nothing.
async function ensureMuseum(S, collection) {
  if (S.shared.museum) return S.shared.museum;
  const { hall } = collection;

  // Behind the spawn, where My World's three boards are out of every shot, with the door at the
  // far end looking back at the sun (+Z here), so the arrival, the sign and the front of every
  // exhibit are lit. Hall z runs toward -Z from it. The floor sits on the highest ground under it.
  const origin = new THREE.Vector3(0, 0, S.spawn.z + 14 + hall.length);
  let floorY = -Infinity;
  for (let i = 0; i <= 10; i++) {
    for (let j = 0; j <= 8; j++) {
      const x = origin.x + (j / 8 - 0.5) * hall.width;
      const z = origin.z - (i / 10) * hall.length;
      floorY = Math.max(floorY, S.groundAt(x, z));
    }
  }
  origin.y = floorY + 0.08;
  const toWorld = (x, y, z) => new THREE.Vector3(origin.x + x, origin.y + y, origin.z - z);

  // My World's trees are scattered at random, so any standing where the hall goes has to go, as
  // a student would have to move them.
  const box = new THREE.Box3().setFromPoints([toWorld(-hall.width / 2 - 8, -20, -8), toWorld(hall.width / 2 + 8, 80, hall.length + 8)]);
  for (const [id, item] of [...S.registry.items]) {
    if (item.record?.kind !== 'preset-prop' || !/tree|maple|oak|birch|pine|fir|startup/.test(item.record.prop || '')) continue;
    if (box.containsPoint(item.object3D.position)) S.registry.remove(id);
  }

  const group = new THREE.Group();
  group.name = 'studio-hall';
  S.scene.add(group);
  const pieces = hallPieces(hall);
  for (const p of pieces) {
    p.mesh = await createShapeMesh({ shape: 'cube', color: p.color });
    p.final = toWorld(...p.at);
    p.scale = new THREE.Vector3(p.size[0] / PRIMITIVE_SIZE, p.size[1] / PRIMITIVE_SIZE, p.size[2] / PRIMITIVE_SIZE);
    p.mesh.position.copy(p.final);
    p.mesh.scale.copy(p.scale);
    p.mesh.visible = false;
    if (p.name.startsWith('beam')) p.mesh.receiveShadow = false;
    group.add(p.mesh);
  }
  const hallId = uuid();
  register(S, hallId, group, { id: hallId, kind: 'built-model', studio: true, parts: [], files: [], transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } });

  // The sign is outside the door, facing the approach.
  const signW = Math.min(hall.width - 8, 34);
  const sign = await createShapeMesh({ shape: 'cube', color: '#ffffff' });
  sign.scale.set(signW / PRIMITIVE_SIZE, signW / 8 / PRIMITIVE_SIZE, 0.2 / PRIMITIVE_SIZE);
  sign.position.copy(toWorld(0, hall.doorHeight + (hall.height - hall.doorHeight) / 2, -0.8));
  sign.material.map = signTexture(collection.title);
  sign.material.needsUpdate = true;
  sign.visible = false;
  group.add(sign);

  const exhibits = [];
  for (const spec of collection.exhibits) {
    const entry = MODEL_BY_ID.get(spec.model);
    const object3D = await buildCatalogModel(spec.model);
    const base = entry.scale ?? 1;
    const lift = spec.y ?? 0;
    const final = toWorld(spec.at[0], lift + (entry.hover ?? 0), spec.at[1]);
    // Turned to a visitor walking the aisle from the door, which is what placing a model does:
    // placeCatalogModel faces it to the student and adds the card's own yaw.
    const facing = spec.face != null
      ? THREE.MathUtils.degToRad(spec.face)
      : spec.wall
        ? (spec.at[0] > 0 ? -Math.PI / 2 : Math.PI / 2)
        : Math.atan2(origin.x - final.x, 12) + (entry.yaw ?? 0);
    object3D.scale.setScalar(base);
    object3D.position.copy(final);
    object3D.rotation.y = facing;
    object3D.visible = false;
    S.scene.add(object3D);
    const id = uuid();
    const record = {
      id,
      kind: 'catalog-model',
      createdAt: 0,
      model: spec.model,
      connections: [],
      transform: { position: final.toArray(), rotation: [0, facing, 0], scale: [base, base, base] },
    };
    register(S, id, object3D, record, object3D.userData.tick);

    // The real Info Sign: the same prop and the same words placeInfoSign() writes.
    const category = modelCategory(entry.category);
    const placard = buildProp('info-placard', {
      title: entry.title,
      eyebrow: category.label,
      accent: category.accent,
      body: `${entry.facts[0]} Real size: ${entry.realSize}.`,
    });
    // Beside the exhibit and level with its far half, so it never stands between the exhibit and
    // somebody walking up from the door.
    const side = spec.at[0] > 0 ? -1 : 1;
    const box3 = new THREE.Box3().setFromObject(object3D);
    const across = box3.getSize(YES).x / 2;
    const along = box3.getSize(YES).z / 2;
    placard.position.copy(spec.wall
      ? toWorld(spec.at[0] - 3, 0, spec.at[1] - along - 2)
      : toWorld(spec.at[0] + side * Math.min(across + 2, 9), 0, spec.at[1] + 2));
    placard.rotation.y = Math.atan2(origin.x - placard.position.x, 12);
    placard.visible = false;
    S.scene.add(placard);
    const placardId = uuid();
    register(S, placardId, placard, { id: placardId, kind: 'preset-prop', prop: 'info-placard', options: {}, transform: { position: placard.position.toArray(), rotation: [0, placard.rotation.y, 0], scale: [1, 1, 1] } });

    exhibits.push({ spec, entry, id, object3D, base, final, facing, placard, box: box3.clone() });
  }

  // Light Orbs, the app's own, along the shaded side.
  const orbs = [];
  for (const [x, z] of hall.orbs || []) {
    const orb = createLightOrb('#ffe2b0');
    orb.position.copy(toWorld(x, 11.5, z));
    orb.visible = false;
    S.scene.add(orb);
    const id = uuid();
    register(S, id, orb, { id, kind: 'light-orb', color: '#ffe2b0', transform: { position: orb.position.toArray(), rotation: [0, 0, 0], scale: [1, 1, 1] } });
    orbs.push(orb);
  }

  // Every thumbnail, so a card never draws empty during a search. A missing picture degrades to
  // the category's icon, the same as the real panel.
  const thumbs = new Map();
  await Promise.all(MODELS.map(async (m) => {
    const img = new Image();
    img.src = `models/thumbs/${m.id}.webp`;
    try {
      await img.decode();
      thumbs.set(m.id, img);
    } catch { /* drawn as its icon */ }
  }));

  S.shared.museum = { collection, hall, origin, toWorld, pieces, sign, orbs, exhibits, thumbs, byId: new Map(exhibits.map((e) => [e.spec.model, e])) };
  return S.shared.museum;
}

// Which of it is on view. Beats call this rather than each toggling meshes.
function show(M, { hall = true, exhibits = () => true, placards = false } = {}) {
  for (const p of M.pieces) p.mesh.visible = hall;
  M.sign.visible = hall;
  for (const o of M.orbs) o.visible = hall;
  for (const e of M.exhibits) {
    const on = exhibits(e);
    e.object3D.visible = on;
    if (on) {
      e.object3D.scale.setScalar(e.base);
      e.object3D.position.copy(e.final);
    }
    e.placard.visible = on && (placards === true || (typeof placards === 'function' && placards(e)));
  }
}

function popExhibit(e, k, position = e.final) {
  e.object3D.visible = k > 0;
  e.object3D.position.copy(position);
  e.object3D.scale.setScalar(e.base * Math.max(0.001, outBack(clamp01(k))));
}

// --- the drawn panels ----------------------------------------------------------------------

function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

function font(ctx, weight, size, family = FONT.body) {
  ctx.font = `${weight} ${Math.round(size)}px ${family}`;
}

// Below the step chip and inside the safe box, at the real panel's proportions where it fits.
function panelBox(L) {
  const { safe, u } = L;
  const y0 = L.top + (L.portrait ? 118 : 104) * u;
  const y1 = safe.y1;
  const availW = safe.x1 - safe.x0;
  const h = y1 - y0;
  const w = Math.min(availW, h * (1040 / 720));
  const railed = w > 900 * u;
  return { x: (safe.x0 + safe.x1) / 2 - w / 2, y: y0, w, h, railed, s: w / (railed ? 1040 : 620) };
}

// Where the grid's cards are, for whichever list is on screen. The cursor reads this too.
function gridLayout(box) {
  const { s, railed } = box;
  const headH = 62 * s;
  const footH = 44 * s;
  const railW = railed ? 212 * s : 0;
  const pad = 14 * s;
  const cols = railed ? 4 : 3;
  const gap = 12 * s;
  const x0 = box.x + railW + pad;
  const y0 = box.y + headH + pad;
  const w = box.w - railW - pad * 2;
  const cw = (w - gap * (cols - 1)) / cols;
  const ch = cw + 88 * s;
  return { x0, y0, cw, ch, gap, cols, headH, footH, railW, bodyBottom: box.y + box.h - footH };
}

function cardRect(grid, i, scroll = 0) {
  const col = i % grid.cols;
  const row = Math.floor(i / grid.cols);
  return { x: grid.x0 + col * (grid.cw + grid.gap), y: grid.y0 + row * (grid.ch + grid.gap) - scroll, w: grid.cw, h: grid.ch };
}

function placeRect(card, s) {
  return { x: card.x + 10 * s, y: card.y + card.h - 44 * s, w: card.w - 20 * s, h: 34 * s };
}

function fitText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t}…`;
}

function drawThumb(ctx, M, model, x, y, size, s) {
  ctx.fillStyle = '#39424c';
  ctx.fillRect(x, y, size, size);
  const img = M.thumbs.get(model.id);
  if (img) {
    ctx.drawImage(img, x, y, size, size);
  } else {
    font(ctx, 400, 44 * s);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(modelCategory(model.category).icon, x + size / 2, y + size / 2 + 16 * s);
    ctx.textAlign = 'left';
  }
}

function drawModelDb(ctx, L, M, { alpha = 1, query = '', caret = false, scroll = 0, hover = null, pressed = false, status = null }) {
  if (alpha <= 0.001) return;
  const box = panelBox(L);
  const { s } = box;
  const grid = gridLayout(box);
  const pop = 0.94 + 0.06 * outCubic(alpha);
  const list = searchModels(query, MODELS);
  const counts = { all: list.length };
  for (const m of list) counts[m.category] = (counts[m.category] ?? 0) + 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-(box.x + box.w / 2), -(box.y + box.h / 2));
  ctx.textBaseline = 'alphabetic';

  // The panel (#modeldb-panel).
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 50 * s;
  ctx.shadowOffsetY = 16 * s;
  ctx.fillStyle = 'rgb(24, 28, 33)';
  rr(ctx, box.x, box.y, box.w, box.h, 12 * s);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  rr(ctx, box.x, box.y, box.w, box.h, 12 * s);
  ctx.clip();

  // Cards first, clipped under the head and the foot.
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x + grid.railW, box.y + grid.headH, box.w - grid.railW, box.h - grid.headH - grid.footH);
  ctx.clip();
  list.forEach((model, i) => {
    const c = cardRect(grid, i, scroll);
    if (c.y > grid.bodyBottom || c.y + c.h < box.y + grid.headH) return;
    const cat = modelCategory(model.category);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    rr(ctx, c.x, c.y, c.w, c.h, 10 * s);
    ctx.fill();
    const hovered = hover === model.id;
    ctx.strokeStyle = hovered ? cat.accent : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = hovered ? 2.5 * s : 1 * s;
    ctx.stroke();
    ctx.save();
    rr(ctx, c.x, c.y, c.w, c.w, 10 * s);
    ctx.clip();
    drawThumb(ctx, M, model, c.x, c.y, c.w, s);
    ctx.restore();
    font(ctx, 800, 14.5 * s);
    ctx.fillStyle = '#e8edf2';
    ctx.fillText(fitText(ctx, model.title, c.w - 18 * s), c.x + 10 * s, c.y + c.w + 19 * s);
    font(ctx, 700, 12 * s);
    ctx.fillStyle = '#a2aeb9';
    ctx.fillText(fitText(ctx, cat.label, c.w - 18 * s), c.x + 10 * s, c.y + c.w + 36 * s);
    const p = placeRect(c, s);
    ctx.fillStyle = hovered ? (pressed ? '#ffffff' : '#84e2ee') : '#5cd3e2';
    rr(ctx, p.x, p.y, p.w, p.h, 7 * s);
    ctx.fill();
    font(ctx, 800, 13.5 * s);
    ctx.fillStyle = '#0e2a2e';
    ctx.textAlign = 'center';
    ctx.fillText('Place', p.x + p.w / 2, p.y + p.h * 0.68);
    ctx.textAlign = 'left';
  });
  ctx.restore();

  // The head (.mdb-head).
  ctx.fillStyle = 'rgb(24, 28, 33)';
  ctx.fillRect(box.x, box.y, box.w, grid.headH);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(box.x, box.y + grid.headH - 1 * s, box.w, 1 * s);
  font(ctx, 800, 18 * s);
  ctx.fillStyle = '#e8edf2';
  const title = 'Model Database';
  ctx.fillText(title, box.x + 14 * s, box.y + grid.headH * 0.62);
  const tw = ctx.measureText(title).width;
  const sx = box.x + 14 * s + tw + 12 * s;
  const sw = box.x + box.w - 14 * s - sx;
  const sy = box.y + (grid.headH - 38 * s) / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  rr(ctx, sx, sy, sw, 38 * s, 8 * s);
  ctx.fill();
  const focused = caret || query;
  ctx.strokeStyle = focused ? '#5cd3e2' : 'rgba(255,255,255,0.2)';
  ctx.lineWidth = (focused ? 2 : 1) * s;
  ctx.stroke();
  font(ctx, 700, 15 * s);
  const textY = sy + 38 * s * 0.67;
  if (query) {
    ctx.fillStyle = '#ffffff';
    ctx.fillText(query, sx + 12 * s, textY);
  } else if (!caret) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText(fitText(ctx, 'Search: heart, dinosaur, Egypt, music…', sw - 24 * s), sx + 12 * s, textY);
  }
  if (caret) {
    const cx = sx + 12 * s + (query ? ctx.measureText(query).width : 0) + 2 * s;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, sy + 9 * s, 2 * s, 20 * s);
  }

  // The rail (.mdb-rail).
  if (box.railed) {
    ctx.fillStyle = 'rgb(24, 28, 33)';
    ctx.fillRect(box.x, box.y + grid.headH, grid.railW, box.h - grid.headH - grid.footH);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(box.x + grid.railW - 1 * s, box.y + grid.headH, 1 * s, box.h - grid.headH - grid.footH);
    const entries = [{ key: 'all', label: 'All models', icon: '✦' }, ...MODEL_CATEGORIES];
    const rowH = Math.min(42 * s, (box.h - grid.headH - grid.footH - 20 * s) / entries.length);
    entries.forEach((cat, i) => {
      const y = box.y + grid.headH + 10 * s + i * rowH;
      if (cat.key === 'all') {
        ctx.fillStyle = 'rgba(45, 178, 196, 0.24)';
        rr(ctx, box.x + 8 * s, y, grid.railW - 16 * s, rowH - 2 * s, 8 * s);
        ctx.fill();
      }
      font(ctx, 700, 14 * s);
      ctx.fillStyle = '#dbe2e8';
      ctx.textAlign = 'center';
      ctx.fillText(cat.icon, box.x + 27 * s, y + rowH * 0.64);
      ctx.textAlign = 'left';
      ctx.fillText(fitText(ctx, cat.label, grid.railW - 92 * s), box.x + 46 * s, y + rowH * 0.64);
      font(ctx, 700, 12 * s);
      ctx.fillStyle = '#93a0ac';
      ctx.textAlign = 'right';
      ctx.fillText(String(counts[cat.key] ?? 0), box.x + grid.railW - 16 * s, y + rowH * 0.64);
      ctx.textAlign = 'left';
    });
  }

  // The foot (.mdb-foot): the real status line and the real fullness meter's label.
  const fy = box.y + box.h - grid.footH;
  ctx.fillStyle = 'rgb(24, 28, 33)';
  ctx.fillRect(box.x, fy, box.w, grid.footH);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(box.x, fy, box.w, 1 * s);
  font(ctx, 800, 14 * s);
  ctx.fillStyle = '#c9d3dc';
  ctx.fillText(status || `${list.length} model${list.length === 1 ? '' : 's'}`, box.x + 14 * s, fy + grid.footH * 0.63);
  ctx.restore();
  ctx.restore();
}

// Menu.js's bar: its left-hand buttons in their real order, with its own pictures and colours.
const BAR_BUTTONS = [
  ['Worlds', 'worlds', '#8fe0b5'], ['Models', 'models', '#a3d0ff'], ['Build', 'build', '#ffc46b'], ['Look', 'look', '#cdb8ff'],
].map(([label, icon, tint]) => {
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(ICONS[icon].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" '))}`;
  return { label, image, tint };
});

function barBox(L) {
  const { safe, u } = L;
  const s = (L.portrait ? 2.5 : 2.1) * u;
  return { x: safe.x0, y: L.top + (L.portrait ? 118 : 104) * u, s, w: 80 * s, h: 74 * s, step: 89 * s };
}

function drawAppMenu(ctx, L, { alpha = 1, hover = null, pressed = false }) {
  if (alpha <= 0.001) return;
  const box = barBox(L);
  const { s } = box;
  ctx.save();
  ctx.globalAlpha = alpha;
  BAR_BUTTONS.forEach(({ label, image, tint }, i) => {
    const on = hover === label;
    const x = box.x + i * box.step;
    const y = box.y + (on && pressed ? 4 * s : 0);
    ctx.fillStyle = 'rgba(30, 42, 58, 0.5)';
    rr(ctx, x, box.y + 7 * s, box.w, box.h, 20 * s);
    ctx.fill();
    ctx.fillStyle = tint;
    rr(ctx, x, y, box.w, box.h, 20 * s);
    ctx.lineWidth = (on ? 11 : 8) * s; // the white sticker ring, outside the ink
    ctx.strokeStyle = on ? '#ffffff' : 'rgba(255, 255, 255, 0.85)';
    ctx.stroke();
    ctx.fill();
    ctx.lineWidth = 3 * s;
    ctx.strokeStyle = '#1e2a3a';
    ctx.stroke();
    if (image.complete && image.naturalWidth) ctx.drawImage(image, x + 20 * s, y + 8 * s, 40 * s, 40 * s);
    font(ctx, 700, 16 * s);
    ctx.fillStyle = '#1e2a3a';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + box.w / 2, y + 65 * s);
  });
  ctx.restore();
}

function barButtonCentre(L, label) {
  const box = barBox(L);
  return { x: box.x + BAR_BUTTONS.findIndex((b) => b.label === label) * box.step + box.w * 0.55, y: box.y + box.h * 0.6 };
}

// PrimitiveMenu's root screen for a catalogue model, rows in their real order, or any short
// list of rows with a title (its About screen).
const HAMMER_ROWS = ['Stretch to Shape', 'Rotate/Move Shape', 'Reset Shape', 'Connect to Primitive', 'Remove Shape', 'Render Model', 'About this Model', 'Close'];

function rowsBox(L, rows) {
  const { safe, u } = L;
  const s = (L.portrait ? 2.2 : 1.9) * u;
  const rowH = 36 * s;
  const w = 200 * s;
  const h = rowH * rows.length + 56 * s;
  return { x: safe.x1 - w, y: Math.min(safe.y1 - h, L.top + (L.portrait ? 118 : 104) * u), w, h, s, rowH };
}

function drawRowsPanel(ctx, L, { title, rows, alpha = 1, hover = null, pressed = false }) {
  if (alpha <= 0.001) return;
  const box = rowsBox(L, rows);
  const { s, rowH } = box;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(24, 28, 33, 0.96)';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24 * s;
  rr(ctx, box.x, box.y, box.w, box.h, 10 * s);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  font(ctx, 800, 14 * s);
  ctx.fillStyle = '#e8edf2';
  ctx.fillText(fitText(ctx, title, box.w - 24 * s), box.x + 12 * s, box.y + 30 * s);
  rows.forEach((label, i) => {
    const y = box.y + 46 * s + i * rowH;
    const h = rowH - 6 * s;
    const on = hover === label;
    ctx.fillStyle = on ? (pressed ? '#84e2ee' : 'rgba(92, 211, 226, 0.5)') : label === 'Render Model' ? 'rgba(63,179,127,0.3)' : label === 'Remove Shape' ? 'rgba(224,69,95,0.28)' : 'rgba(255,255,255,0.06)';
    rr(ctx, box.x + 10 * s, y, box.w - 20 * s, h, 7 * s);
    ctx.fill();
    ctx.strokeStyle = on ? '#5cd3e2' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = (on ? 2 : 1) * s;
    ctx.stroke();
    font(ctx, 700, 13.5 * s);
    ctx.fillStyle = on && pressed ? '#0e2a2e' : '#f2f5f7';
    ctx.fillText(label, box.x + 20 * s, y + h * 0.66);
  });
  ctx.restore();
}

function rowCentre(L, rows, label) {
  const box = rowsBox(L, rows);
  return { x: box.x + box.w * 0.6, y: box.y + 46 * box.s + rows.indexOf(label) * box.rowH + (box.rowH - 6 * box.s) / 2 };
}

// ConstructionManager's amber hammer, the same recipe, drawn over the world where the sprite is.
function drawHammer(ctx, L, x, y, { alpha = 1, scale = 1 } = {}) {
  if (alpha <= 0.001) return;
  const k = 1.2 * L.u * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-64, -64);
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fillStyle = '#f2a541';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#9a6212';
  ctx.stroke();
  ctx.translate(64, 64);
  ctx.rotate(-Math.PI / 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, -12, 10, 44);
  rr(ctx, -28, -30, 56, 20, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-28, -30);
  ctx.lineTo(-40, -24);
  ctx.lineTo(-40, -16);
  ctx.lineTo(-28, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// PlayIcon's green triangle in its circle.
function drawPlay(ctx, L, x, y, { alpha = 1, scale = 1 } = {}) {
  if (alpha <= 0.001) return;
  const r = 58 * L.u * scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#3fb37f';
  ctx.fill();
  ctx.lineWidth = 6 * L.u * scale;
  ctx.strokeStyle = '#1f6e4c';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.32, y - r * 0.5);
  ctx.lineTo(x + r * 0.55, y);
  ctx.lineTo(x - r * 0.32, y + r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCursor(ctx, L, x, y, { alpha = 1, click = 0 } = {}) {
  if (alpha <= 0.001) return;
  const k = (L.portrait ? 2.4 : 2.1) * L.u;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (click > 0 && click < 1) {
    ctx.strokeStyle = `rgba(92, 211, 226, ${1 - click})`;
    ctx.lineWidth = 5 * L.u;
    ctx.beginPath();
    ctx.arc(x, y, (12 + click * 34) * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22);
  ctx.lineTo(5.5, 17);
  ctx.lineTo(9.5, 26);
  ctx.lineTo(13.5, 24.2);
  ctx.lineTo(9.5, 15.6);
  ctx.lineTo(16.5, 15.2);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#10283f';
  ctx.stroke();
  ctx.restore();
}

// A cursor that travels from point to point. `keys` is [{ t, x, y }], with a travel into each.
function cursorAt(keys, t) {
  if (t <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i].t) {
      const a = keys[i - 1];
      const b = keys[i];
      const k = smooth((t - a.t) / (b.t - a.t));
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
  }
  return keys[keys.length - 1];
}

function projectTop(S, object3D) {
  const box = new THREE.Box3().setFromObject(object3D);
  if (box.isEmpty()) return null;
  const c = box.getCenter(new THREE.Vector3());
  c.y = box.max.y + 1.2;
  return S.project(c);
}

// "1851  Foucault Pendulum", floating over an exhibit as it lands. A lower third needs half a
// second to slide in, which is most of the time a tag is up during a fast fill.
function drawExhibitTag(ctx, L, S, { year, title, object3D, lt, hold }) {
  if (lt < 0 || lt > hold) return;
  const top = projectTop(S, object3D);
  if (!top) return;
  const { u, safe } = L;
  const a = Math.min(clamp01(lt / 0.12), clamp01((hold - lt) / 0.2));
  const s = 0.7 + 0.3 * outBack(clamp01(lt / 0.25));
  const fs = (L.portrait ? 34 : 30) * u;
  const text = `${year}  ${title}`;
  ctx.save();
  font(ctx, 800, fs);
  const tw = ctx.measureText(text).width;
  const w = tw + 34 * u;
  const h = fs * 1.7;
  const x = Math.max(safe.x0, Math.min(safe.x1 - w, top.x - w / 2));
  const y = Math.max(L.top + 112 * u, Math.min(safe.y1 - h, top.y - h - 6 * u));
  ctx.globalAlpha = a;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(s, s);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 14 * u;
  ctx.fillStyle = 'rgba(14, 34, 54, 0.9)';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, x + 17 * u, y + h * 0.68);
  ctx.restore();
}

// --- beats ---------------------------------------------------------------------------------

function poseBetween(p, a, b) {
  const k = travel(p);
  return {
    pos: new THREE.Vector3().lerpVectors(a.pos, b.pos, k),
    look: new THREE.Vector3().lerpVectors(a.look, b.look, k),
  };
}

function hookBeat({ collection, dur, words }) {
  const { hall } = collection;
  return {
    kind: 'hook',
    label: 'Hook',
    world: collection.world,
    dur,
    energy: 2,
    transition: 'cut',
    cues: [{ t: 0.1, sfx: 'whoosh', v: 0.8 }, { t: dur - 0.5, sfx: 'rise', v: 0.5 }],
    async setup(S) {
      this.M = await ensureMuseum(S, collection);
      show(this.M, { placards: true });
      const w = this.M.toWorld;
      // Far enough back to fit the sign's whole width. This is the thumbnail, and on a Reel the
      // first pass opened on "IENCE HISTORY MUSEU".
      const signW = Math.min(hall.width - 8, 34);
      this.a = { pos: w(0, 7, -Math.max(34, fitBox(S, signW * 1.1, hall.height, 0.95))), look: w(0, 9, 40) };
      this.b = { pos: w(0, 6, hall.length * 0.2), look: w(0, 9, hall.length * 0.9) };
    },
    pose(S, t) { return poseBetween(t / this.dur, this.a, this.b); },
    draw(ctx, L, S, t) {
      drawHeadline(ctx, L, {
        text: (words.hook || '').replace('{title}', collection.title),
        sub: words.sub,
        t,
        start: 0.12,
        end: this.dur - 0.08,
      });
    },
  };
}

function wallsBeat({ collection, dur }) {
  const groups = new Set(hallPieces(collection.hall).map((p) => p.group));
  const n = groups.size;
  const span = (dur - 0.6) / n;
  const cues = [];
  for (let g = 0; g < n; g++) {
    cues.push({ t: 0.3 + g * span, sfx: 'pop', v: 0.8 });
    cues.push({ t: 0.3 + g * span + span * 0.2, sfx: 'stretch', v: 0.7 });
    cues.push({ t: 0.3 + g * span + span * 0.85, sfx: 'place', v: 0.6 });
  }
  return {
    kind: 'build',
    label: 'Build the hall',
    world: collection.world,
    dur,
    energy: 1,
    transition: 'dissolve',
    cues,
    setup(S) {
      this.M = S.shared.museum;
      show(this.M, { hall: false, exhibits: () => false });
      this.gizmo = makeGizmo(S.scene);
      const { hall } = collection;
      const w = this.M.toWorld;
      // From the sunny corner: the door end and the right wall's outside are the lit faces.
      // A tall frame has to stand further off to get the length of the hall in.
      // Only so far, though: past about 150ft the theme's fog washes it out.
      const far = S.aspect < 0.7 ? 1.1 : S.aspect < 0.95 ? 1.05 : 1;
      this.a = { pos: w(hall.width * 1.15 * far, hall.length * 0.42 * far, -hall.length * 0.22 * far), look: w(0, 4, hall.length * 0.46) };
      this.b = { pos: w(hall.width * 1.5 * far, hall.length * 0.5 * far, -hall.length * 0.02 * far), look: w(0, 6, hall.length * 0.5) };
    },
    update(S, t) {
      const active = [];
      for (const p of this.M.pieces) {
        const k = (t - 0.3 - p.group * span) / span;
        p.mesh.visible = k > 0;
        if (k <= 0) continue;
        const grow = smooth(clamp01((k - 0.12) / 0.7));
        const start = 1;
        p.mesh.scale.set(
          start + (p.scale.x - start) * grow,
          start + (p.scale.y - start) * grow,
          start + (p.scale.z - start) * grow,
        );
        // The piece stretches up off the floor, the way a corner drag leaves its base on the ground.
        const halfNow = (p.mesh.scale.y * PRIMITIVE_SIZE) / 2;
        const halfEnd = (p.scale.y * PRIMITIVE_SIZE) / 2;
        const floating = p.group === 5;
        p.mesh.position.copy(p.final);
        if (!floating) p.mesh.position.y = p.final.y - halfEnd + halfNow;
        else p.mesh.position.y = p.final.y;
        if (k < 1) active.push(p.mesh);
      }
      this.M.sign.visible = t > dur - span;
      // Fainter than a real one: round a whole hall, the box's tint would cover the shot.
      if (active.length) this.gizmo.fit(active, { showLift: false, alpha: 0.45 });
      else this.gizmo.hide();
    },
    pose(S, t) { return poseBetween(t / this.dur, this.a, this.b); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 1, text: 'Stretch cubes into a hall', t, start: 0.1, end: this.dur - 0.1 });
    },
    teardown() {
      this.gizmo?.dispose();
      for (const p of this.M.pieces) {
        p.mesh.scale.copy(p.scale);
        p.mesh.position.copy(p.final);
      }
    },
  };
}

function openPanelBeat({ collection, dur }) {
  const clickAt = 1.5;
  return {
    kind: 'panel',
    label: 'Open the database',
    world: collection.world,
    dur,
    energy: 1,
    transition: 'dissolve',
    cues: [{ t: clickAt, sfx: 'tap' }, { t: clickAt + 0.05, sfx: 'whoosh', v: 0.35 }],
    setup(S) {
      this.M = S.shared.museum;
      show(this.M, { exhibits: () => false });
      const w = this.M.toWorld;
      this.a = { pos: w(0, 6, 6), look: w(0, 7, 60) };
      this.b = { pos: w(0, 6, 16), look: w(0, 7, 70) };
    },
    pose(S, t) { return poseBetween(t / this.dur, this.a, this.b); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 2, text: 'Press Models', t, start: 0.05, end: this.dur });
      const row = barButtonCentre(L, 'Models');
      const menuAlpha = Math.min(clamp01(t / 0.25), clamp01((clickAt + 0.3 - t) / 0.25));
      const hovering = t > clickAt - 0.45;
      drawAppMenu(ctx, L, { alpha: menuAlpha, hover: hovering ? 'Models' : null, pressed: t > clickAt });
      const panelAlpha = clamp01((t - clickAt - 0.05) / 0.3);
      const scroll = smooth((t - clickAt - 0.8) / Math.max(0.4, this.dur - clickAt - 0.8)) * panelBox(L).s * 760;
      drawModelDb(ctx, L, this.M, { alpha: panelAlpha, scroll });
      const c = cursorAt([
        { t: 0.2, x: L.W * 0.62, y: L.H * 0.72 },
        { t: clickAt - 0.1, x: row.x, y: row.y },
        { t: clickAt + 0.5, x: row.x, y: row.y },
        { t: clickAt + 1.0, x: L.W * 0.7, y: L.H * 0.62 },
      ], t);
      drawCursor(ctx, L, c.x, c.y, { click: (t - clickAt) / 0.4 });
    },
  };
}

function searchBeat({ collection, dur }) {
  const { query, model } = collection.search;
  const typeStart = 0.6;
  const typeEach = 0.15;
  const typed = (t) => query.slice(0, Math.max(0, Math.floor((t - typeStart) / typeEach)));
  const typeEnd = typeStart + query.length * typeEach;
  const clickAt = Math.max(typeEnd + 0.9, dur - 2.5);
  const cues = [];
  for (let i = 0; i < query.length; i++) cues.push({ t: typeStart + i * typeEach, sfx: 'type', v: 0.9 });
  cues.push({ t: clickAt, sfx: 'tap' }, { t: clickAt + 0.2, sfx: 'pop' }, { t: clickAt + 0.28, sfx: 'place', v: 0.8 }, { t: clickAt + 0.22, sfx: 'sparkle', v: 0.8 });
  return {
    kind: 'panel',
    label: 'Search and place',
    world: collection.world,
    dur,
    energy: 1,
    transition: 'cut',
    cues,
    setup(S) {
      this.M = S.shared.museum;
      show(this.M, { exhibits: () => false });
      this.e = this.M.byId.get(model);
      const w = this.M.toWorld;
      this.stage = w(collection.search.stage[0], this.e.entry.hover ?? 0, collection.search.stage[1]);
      this.a = { pos: w(0, 6, 16), look: w(0, 7, 70) };
      this.b = { pos: w(0, 7, 19), look: w(-1, 7.5, 36) };
    },
    update(S, t) {
      if (t >= clickAt + 0.2) {
        popExhibit(this.e, (t - clickAt - 0.2) / 0.5, this.stage);
        this.e.object3D.rotation.y = this.e.facing;
      } else {
        this.e.object3D.visible = false;
      }
    },
    pose(S, t) { return poseBetween(smooth((t - clickAt) / (this.dur - clickAt)), this.a, this.b); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 3, text: 'Search it, then press Place', t, start: 0.05, end: this.dur - 0.05 });
      const panelAlpha = Math.min(1, clamp01((clickAt + 0.28 - t) / 0.22));
      const q = typed(t);
      const list = searchModels(query, MODELS);
      const idx = list.findIndex((m) => m.id === model);
      const box = panelBox(L);
      const grid = gridLayout(box);
      const place = placeRect(cardRect(grid, Math.max(0, idx)), box.s);
      const over = t > clickAt - 0.5;
      drawModelDb(ctx, L, this.M, {
        alpha: panelAlpha,
        query: q,
        caret: t < clickAt - 0.7 && Math.floor(t * 3) % 2 === 0,
        hover: over && q === query ? model : null,
        pressed: t > clickAt,
      });
      const c = cursorAt([
        { t: 0, x: L.W * 0.7, y: L.H * 0.62 },
        { t: clickAt - 0.75, x: L.W * 0.7, y: L.H * 0.62 },
        { t: clickAt - 0.1, x: place.x + place.w / 2, y: place.y + place.h / 2 },
      ], t);
      drawCursor(ctx, L, c.x, c.y, { alpha: clamp01((clickAt + 0.45 - t) / 0.2), click: (t - clickAt) / 0.4 });
      if (t > clickAt + 0.25) {
        burst(ctx, L, S, this.e.object3D, t - clickAt - 0.25);
        const entry = this.e.entry;
        drawLowerThird(ctx, L, { title: `${entry.title} placed!`, t, start: clickAt + 0.4, end: this.dur - 0.05 });
      }
    },
  };
}

function moveBeat({ collection, dur }) {
  const { model } = collection.search;
  const clickHammer = 0.55;
  const clickRow = 1.25;
  const dragStart = 1.6;
  const dragEnd = dur - 0.55;
  return {
    kind: 'panel',
    label: 'Move it into place',
    world: collection.world,
    dur,
    energy: 2,
    transition: 'cut',
    cues: [{ t: clickHammer, sfx: 'tap' }, { t: clickRow, sfx: 'tap' }, { t: dragStart + 0.1, sfx: 'stretch', v: 0.7 }, { t: dragEnd, sfx: 'place', v: 0.8 }],
    setup(S) {
      this.M = S.shared.museum;
      show(this.M, { exhibits: () => false });
      this.e = this.M.byId.get(model);
      const w = this.M.toWorld;
      this.stage = w(collection.search.stage[0], this.e.entry.hover ?? 0, collection.search.stage[1]);
      this.a = { pos: w(0, 7, 19), look: w(-1, 7.5, 36) };
      this.b = { pos: w(-4, 7, 18), look: w(this.e.spec.at[0] * 0.6, 7.5, 36) };
      this.gizmo = makeGizmo(S.scene);
    },
    update(S, t) {
      const e = this.e;
      const k = smooth((t - dragStart) / (dragEnd - dragStart));
      const pos = this.stage.clone().lerp(e.final, k);
      e.object3D.visible = true;
      e.object3D.position.copy(pos);
      e.object3D.scale.setScalar(e.base);
      const on = t > clickRow && t < dur - 0.2;
      if (on) this.gizmo.fit([e.object3D], { showLift: true, alpha: Math.min(clamp01((t - clickRow) / 0.2), clamp01((dur - 0.2 - t) / 0.2)) });
      else this.gizmo.hide();
    },
    pose(S, t) {
      // The camera keeps the model in frame as it is dragged: on a Reel's narrow view a fixed aim
      // lost it off the side of the picture before it got where it was going.
      const shot = poseBetween(smooth((t - dragStart + 0.4) / (dragEnd - dragStart)), this.a, this.b);
      const at = this.e.object3D.position;
      shot.look.x = at.x;
      shot.look.z = at.z;
      return shot;
    },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 4, text: 'Hammer ▸ drag it into place', t, start: 0.05, end: this.dur - 0.05 });
      const top = projectTop(S, this.e.object3D);
      if (!top) return;
      const rows = HAMMER_ROWS;
      const rowPt = rowCentre(L, rows, 'Rotate/Move Shape');
      drawHammer(ctx, L, top.x, top.y, { alpha: clamp01((clickRow - t) / 0.2) });
      drawRowsPanel(ctx, L, {
        title: this.e.entry.title,
        rows,
        alpha: Math.min(clamp01((t - clickHammer) / 0.15), clamp01((clickRow + 0.2 - t) / 0.15)),
        hover: t > clickRow - 0.35 ? 'Rotate/Move Shape' : null,
        pressed: t > clickRow,
      });
      const mid = S.project(new THREE.Box3().setFromObject(this.e.object3D).getCenter(new THREE.Vector3())) || top;
      const c = cursorAt([
        { t: 0, x: top.x + 120 * L.u, y: top.y + 170 * L.u },
        { t: clickHammer - 0.08, x: top.x, y: top.y },
        { t: clickHammer + 0.15, x: top.x, y: top.y },
        { t: clickRow - 0.08, x: rowPt.x, y: rowPt.y },
        { t: clickRow + 0.1, x: rowPt.x, y: rowPt.y },
        { t: dragStart, x: mid.x, y: mid.y },
      ], t);
      const dragging = t > dragStart;
      const px = dragging ? mid.x : c.x;
      const py = dragging ? mid.y : c.y;
      const sinceClick = t > clickRow ? (t - clickRow) / 0.4 : (t - clickHammer) / 0.4;
      drawCursor(ctx, L, px, py, { alpha: clamp01((dur - 0.15 - t) / 0.2), click: sinceClick });
    },
    teardown() {
      this.gizmo?.dispose();
      this.e.object3D.position.copy(this.e.final);
    },
  };
}

function fillBeat({ collection, dur }) {
  const first = collection.search.model;
  const rest = collection.exhibits.filter((x) => x.model !== first);
  const each = (dur - 1.1) / rest.length;
  const cues = [];
  rest.forEach((_, i) => {
    cues.push({ t: 0.3 + i * each, sfx: 'pop', v: 0.85 });
    cues.push({ t: 0.42 + i * each, sfx: 'place', v: 0.55 });
  });
  cues.push({ t: dur - 1.1, sfx: 'rise', v: 0.8 });
  return {
    kind: 'build',
    label: 'Keep adding',
    world: collection.world,
    dur,
    energy: 2,
    transition: 'dissolve',
    cues,
    setup(S) {
      this.M = S.shared.museum;
      show(this.M, { exhibits: (e) => e.spec.model === first });
      this.rest = rest.map((spec) => this.M.byId.get(spec.model));
      const { hall } = collection;
      const w = this.M.toWorld;
      // Inside the hall and under the beams, high enough to see both sides fill up. From outside
      // and above the first pass made every exhibit a speck behind the roof.
      this.a = { pos: w(-2, hall.height - 6, 3), look: w(0, 3, hall.length * 0.5) };
      this.b = { pos: w(2, 15, hall.length * 0.15), look: w(0, 4, hall.length * 0.72) };
    },
    update(S, t) {
      this.rest.forEach((e, i) => {
        const k = (t - 0.3 - i * each) / 0.45;
        popExhibit(e, k);
      });
    },
    pose(S, t) { return poseBetween(t / this.dur, this.a, this.b); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 5, text: 'Keep adding: 2,000 years of science', t, start: 0.05, end: this.dur - 0.05 });
      this.rest.forEach((e, i) => {
        drawExhibitTag(ctx, L, S, { year: e.spec.year, title: e.entry.title, object3D: e.object3D, lt: t - 0.3 - i * each, hold: L.W < L.H * 1.1 ? each + 0.05 : Math.max(1.3, each * 2) });
      });
    },
  };
}

function signBeat({ collection, dur }) {
  const clickRow = 0.9;
  const rows = ['Place an Info Sign', 'Back'];
  return {
    kind: 'panel',
    label: 'Info signs',
    world: collection.world,
    dur,
    energy: 2,
    transition: 'dissolve',
    cues: [{ t: clickRow, sfx: 'tap' }, { t: clickRow + 0.1, sfx: 'pop' }, { t: clickRow + 0.14, sfx: 'place', v: 0.7 }],
    setup(S) {
      this.M = S.shared.museum;
      this.e = this.M.byId.get(collection.sign);
      show(this.M, {});
      const c = this.e.placard.position.clone();
      const w = this.M.toWorld;
      const towardAisle = Math.sign(this.M.origin.x - c.x) || 1;
      const look = c.clone();
      look.y += 2.6;
      this.a = { pos: c.clone().add(new THREE.Vector3(towardAisle * 10, 5, 12)), look };
      this.b = { pos: c.clone().add(new THREE.Vector3(towardAisle * 7, 4.6, 8.5)), look: look.clone() };
      void w;
    },
    update(S, t) {
      const pop = (t - clickRow - 0.08) / 0.4;
      this.e.placard.visible = pop > 0;
      this.e.placard.scale.setScalar(Math.max(0.001, outBack(clamp01(pop))));
    },
    pose(S, t) { return poseBetween(t / this.dur, this.a, this.b); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 6, text: 'Add an Info Sign with the facts', t, start: 0.05, end: this.dur - 0.05 });
      drawRowsPanel(ctx, L, {
        title: 'About this Model',
        rows,
        alpha: clamp01((clickRow + 0.25 - t) / 0.2),
        hover: t > clickRow - 0.4 ? rows[0] : null,
        pressed: t > clickRow,
      });
      const pt = rowCentre(L, rows, rows[0]);
      const c = cursorAt([{ t: 0, x: pt.x - 180 * L.u, y: pt.y + 260 * L.u }, { t: clickRow - 0.1, x: pt.x, y: pt.y }], t);
      drawCursor(ctx, L, c.x, c.y, { alpha: clamp01((clickRow + 0.5 - t) / 0.2), click: (t - clickRow) / 0.4 });
    },
    teardown() {
      this.e.placard.scale.setScalar(1);
    },
  };
}

// The first bearing and distance from which a slow orbit never stands inside another exhibit or
// looks through one. The first pass assumed the aisle side was clear, drifted into the Archimedes
// screw's water while filming the telescope next to it, and rendered a second of solid blue.
function clearOrbit(M, target, { c, R, eye, th0, dir, sweep, clampPos }) {
  const others = M.exhibits.filter((e) => e !== target);
  const hit = new THREE.Vector3();
  const swings = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.5, -1.5, 2, -2];
  for (const scale of [1, 0.85, 1.15, 0.7]) {
    for (const swing of swings) {
      const R2 = R * scale;
      let ok = true;
      for (const p of [0, 0.25, 0.5, 0.75, 1]) {
        const th = th0 + swing + dir * sweep * (p - 0.5);
        const pos = clampPos(new THREE.Vector3(c.x + Math.sin(th) * R2, eye, c.z + Math.cos(th) * R2));
        const ray = new THREE.Ray(pos, c.clone().sub(pos).normalize());
        const dist = pos.distanceTo(c);
        for (const o of others) {
          const box = o.box.clone().expandByScalar(2);
          if (box.containsPoint(pos) || (ray.intersectBox(box, hit) && hit.distanceTo(pos) < dist)) { ok = false; break; }
        }
        if (!ok) break;
      }
      if (ok) return { th0: th0 + swing, R: R2 };
    }
  }
  return { th0, R };
}

// A slow orbit round one exhibit from the aisle side, at eye height, kept inside the walls.
function tourBeat({ collection, dur, model, index, last }) {
  const finale = last && collection.finale === model;
  const pressAt = 1.1;
  const cues = index === 0 ? [{ t: 0, sfx: 'whoosh', v: 0.7 }] : [{ t: 0, sfx: 'whoosh', v: 0.4 }];
  if (finale) cues.push({ t: pressAt, sfx: 'tap' }, { t: pressAt + 0.08, sfx: 'launch', v: 0.9 });
  return {
    kind: 'world',
    label: MODEL_BY_ID.get(model)?.title || model,
    world: collection.world,
    dur,
    energy: 3,
    transition: 'dissolve',
    cues,
    setup(S) {
      this.M = S.shared.museum;
      show(this.M, { placards: true });
      this.e = this.M.byId.get(model);
      this.started = false;
      const { hall } = collection;
      const box = new THREE.Box3().setFromObject(this.e.object3D);
      this.c = box.getCenter(new THREE.Vector3());
      this.size = box.getSize(new THREE.Vector3());
      const O = this.M.origin;
      const hung = (this.e.spec.y ?? 0) > 0;
      const R = Math.min(hall.width * 0.92, Math.max(9, fitBox(S, Math.max(this.size.x, this.size.z), this.size.y, 0.8) + Math.max(this.size.x, this.size.z) / 2));
      this.R = R;
      // Start from the door side and the aisle side of the exhibit, so the background is the hall.
      const side = this.e.spec.at[0] === 0 ? (index % 2 ? 1 : -1) : -Math.sign(this.e.spec.at[0]);
      this.th0 = Math.atan2(side * 0.75, 1);
      this.dir = -side;
      this.eye = hung ? O.y + 4.5 : Math.max(O.y + 5, Math.min(this.c.y + 1, O.y + 8));
      this.look = this.c.clone();
      // The finale stands a fixed way down the aisle, past the pendulum, in every format: fitted to
      // a Reel's narrow width it came out jammed up against the craft.
      if (finale) {
        this.th0 = 0.18;
        this.R = 32;
        this.eye = O.y + 8;
        this.look.y -= this.size.y * 0.08;
      }
      this.minX = O.x - hall.width / 2 + 2.5;
      this.maxX = O.x + hall.width / 2 - 2.5;
      this.minZ = O.z - hall.length + 2;
      this.maxZ = O.z - 2;
      this.clampPos = (pos) => {
        pos.x = Math.max(this.minX, Math.min(this.maxX, pos.x));
        pos.z = Math.max(this.minZ, Math.min(this.maxZ, pos.z));
        return pos;
      };
      if (!finale) {
        const found = clearOrbit(this.M, this.e, { c: this.c, R, eye: this.eye, th0: this.th0, dir: this.dir, sweep: 0.34, clampPos: this.clampPos });
        this.th0 = found.th0;
        this.R = found.R;
      }
    },
    update(S, t) {
      if (finale && !this.started && t >= pressAt) {
        this.started = true;
        S.programManager.start(this.e.id, STARTER_PROGRAMS[this.e.entry.program](), this.e.object3D);
      }
    },
    pose(S, t) {
      const k = travel(t / this.dur);
      const th = this.th0 + this.dir * 0.34 * (k - 0.5);
      const pos = this.clampPos(new THREE.Vector3(this.c.x + Math.sin(th) * this.R, this.eye, this.c.z + Math.cos(th) * this.R));
      const look = this.look.clone();
      if (finale) {
        // The camera climbs with it, so the shot stays on the side of the craft, lifting out of the
        // hall, rather than on the black underside of something straight overhead.
        const rise = Math.max(0, this.e.object3D.position.y - this.e.final.y);
        look.y += rise * 0.9;
        pos.y += rise * 0.72;
      }
      return { pos, look };
    },
    draw(ctx, L, S, t) {
      const e = this.e;
      drawLowerThird(ctx, L, { title: `${e.spec.year} · ${e.entry.title}`, sub: e.spec.line, t, start: 0.15, end: this.dur - 0.08 });
      if (finale) {
        drawStep(ctx, L, { n: null, text: 'Press ▶ and it runs its program', t, start: 0.1, end: this.dur - 0.05 });
        const top = projectTop(S, e.object3D);
        if (top && t < pressAt + 0.25) {
          // Held clear of the step chip when a tall model reaches the top of the frame.
          const y = Math.max(L.top + 190 * L.u, top.y);
          drawPlay(ctx, L, top.x, y, { alpha: clamp01((pressAt + 0.25 - t) / 0.2) });
          drawCursor(ctx, L, top.x + 14 * L.u, y + 14 * L.u, { alpha: clamp01((pressAt + 0.25 - t) / 0.2), click: (t - pressAt) / 0.4 });
        }
      }
    },
    teardown(S) {
      if (finale) S.programManager.stop(this.e.id);
    },
  };
}

// The template's list of beats, as [relative length, make(duration, previousWorld)]. Written in
// half bars of the score, which is what lands the walk-through exactly on the chorus; a shorter
// video drops the steps a viewer can infer, never the search or the walk.
export function museumSpec({ collectionId, length, words, endBeat }) {
  const collection = collectionById(collectionId);
  const short = length < 45;
  const spec = [];
  const add = (d, make) => spec.push([d, make]);
  add(4, (dur) => hookBeat({ collection, dur, words }));
  if (!short) add(6, (dur) => wallsBeat({ collection, dur }));
  add(short ? 3 : 4, (dur) => openPanelBeat({ collection, dur }));
  add(6, (dur) => searchBeat({ collection, dur }));
  if (!short) add(4, (dur) => moveBeat({ collection, dur }));
  add(short ? 5 : 8, (dur) => fillBeat({ collection, dur }));
  if (!short) add(4, (dur) => signBeat({ collection, dur }));
  const stops = short ? collection.tour.slice(-2) : collection.tour;
  stops.forEach((model, i) => {
    const lastOne = i === stops.length - 1;
    add(lastOne ? 4 : 3, (dur) => tourBeat({ collection, dur, model, index: i, last: lastOne }));
  });
  add(4, (dur, prev) => endBeat({ dur, words, world: prev }));
  return { spec, collection };
}
