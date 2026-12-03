import * as THREE from 'three';
import { buildStageObject } from '../stages3d/StageObject.js';
import { fitBox } from './StudioScripts.js';
import { drawHeadline, drawLowerThird, drawStep, FONT, clamp01, smooth, outBack } from './StudioOverlay.js';

// THE "EDUSIM STAGES" TEMPLATE: make a stage with blocks, convert it into a 3D world, pick a project
// from the Stages Project Database, change one number, and walk among the stages in 3D.
//
// The studio's rule holds: every stage in the video is a real Stages project, exported by the Stages
// app itself (tools/studio-stages-prep.mjs writes studio-output/stages-projects/), running in the real
// 3D stage object (src/stages3d/StageObject.js) that Convert to 3D World uses, on the studio's virtual
// clock. The click on the Sun is a real click on the running project; the octagon is the real project
// with the one number changed, built by the real kit. The Stages app's own windows are DOM in another
// app, so they are DRAWN, in its colours, from its real data: the editor shows the project's real
// script as the Text view prints it, coloured by block category, and the Project Database draws the
// real list with the real card pictures and filters it the way the real panel does.

const BASE = '/studio-output/stages-projects/';
const COLOURS = {
  motion: '#4c97ff', looks: '#9966ff', sound: '#cf63cf', events: '#ffbf00', control: '#ffab19',
  sensing: '#5cb1d6', operators: '#3fae5a', variables: '#ff8c1a', pen: '#0fbd8c',
};
const SUBJECT_ICON = {
  'Earth & Space': '🌍', 'Life Science': '🦋', 'Physics & Chemistry': '⚛️', Math: '📐',
  'History & Geography': '🏛️', 'Art & Music': '🎨', 'Language Arts': '📖', Coding: '💻',
};

// Where each stage stands, in feet from the middle of the site, which is 46ft ahead of the spawn.
// x is to the student's right, z TOWARD them (negative is further away); every set faces the spawn.
const PLAN = [
  { id: 'water-cycle', at: [0, 0], layout: 'set' },
  { id: 'volcano', at: [-31, -9], layout: 'set', turn: 0.38 },
  { id: 'moon-phases', at: [31, -9], layout: 'set', turn: -0.38 },
  { id: 'pizza-fractions', at: [-17, 25], layout: 'board' },
  { id: 'kepler-orbits', at: [-58, -30], layout: 'set', turn: 0.62 },
  { id: 'galton-board', at: [58, -30], layout: 'set', turn: -0.62 },
  { id: 'polygon-turtle', at: [47, 14], layout: 'set', turn: -0.55 },
  { id: 'polygon-turtle-8', at: [47, 14], layout: 'set', turn: -0.55, hidden: true },
];

// --- small drawing helpers (the museum template's, kept local) ----------------------------------

export function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

export function font(ctx, weight, size, family = FONT.body) {
  ctx.font = `${weight} ${Math.round(size)}px ${family}`;
}

export function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t}…`;
}

export function drawCursor(ctx, L, x, y, { alpha = 1, click = 0 } = {}) {
  if (alpha <= 0.001) return;
  const k = (L.portrait ? 2.4 : 2.1) * L.u;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (click > 0 && click < 1) {
    ctx.strokeStyle = `rgba(76, 151, 255, ${1 - click})`;
    ctx.lineWidth = 5 * L.u;
    ctx.beginPath();
    ctx.arc(x, y, (12 + click * 34) * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.lineTo(5.5, 17); ctx.lineTo(9.5, 26);
  ctx.lineTo(13.5, 24.2); ctx.lineTo(9.5, 15.6); ctx.lineTo(16.5, 15.2);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#10283f';
  ctx.stroke();
  ctx.restore();
}

export function cursorAt(keys, t) {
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

export function lerpPose(p, a, b) {
  const k = smooth(clamp01(p));
  return { pos: a.pos.clone().lerp(b.pos, k), look: a.look.clone().lerp(b.look, k) };
}

// --- the stages, built once ----------------------------------------------------------------------

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

async function ensureStages(S) {
  if (S.shared.stages) return S.shared.stages;
  const get = async (name) => {
    const res = await fetch(BASE + name);
    if (!res.ok) throw new Error(`Run node tools/studio-stages-prep.mjs first (${name}: ${res.status})`);
    return res;
  };
  // My World's three boards and any tree on the site have to go, as a student would move them.
  const fwd = new THREE.Vector3(-Math.sin(S.spawn.yaw), 0, -Math.cos(S.spawn.yaw));
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const centre = new THREE.Vector3(S.spawn.x, 0, S.spawn.z).addScaledVector(fwd, 46);
  const toWorld = (x, y, z) => centre.clone().addScaledVector(right, x).addScaledVector(fwd, -z).setY(y);
  // The site and every camera path over it: the opening shot stands about 100ft back.
  const site = new THREE.Box3().setFromPoints([toWorld(-110, -20, -70), toWorld(110, 80, 130)]);
  for (const [id, item] of [...S.registry.items]) {
    const prop = item.record?.prop || '';
    if (item.record?.kind !== 'preset-prop') continue;
    if (/welcome-board|tutorial-board/.test(prop) || (/tree|maple|oak|birch|pine|fir/.test(prop) && site.containsPoint(item.object3D.position))) S.registry.remove(id);
  }

  const stages = new Map();
  const faceYaw = Math.atan2(-fwd.x, -fwd.z); // a set's front (+Z) toward the spawn
  for (const p of PLAN) {
    const text = await (await get(`${p.id}.json`)).text();
    const record = {
      id: `studio-stage-${p.id}`, kind: 'stages-project', createdAt: 0, title: p.id, layout: p.layout, size: 'life',
      files: [{ name: 'project.edusim-stages.json', type: 'application/json', data: new Blob([text], { type: 'application/json' }) }],
    };
    const root = await buildStageObject(record);
    const so = root.userData.stagesProject;
    so.dice = seeded(11);
    so.audio.play = () => {}; // the video's sound is the soundtrack, not the stages' own
    const base = toWorld(p.at[0], 0, p.at[1]);
    base.y = S.groundAt(base.x, base.z);
    root.position.copy(base);
    root.rotation.y = faceYaw + (p.turn || 0);
    root.visible = false;
    S.scene.add(root);
    const bulk = S.registry.bulkLoading;
    S.registry.bulkLoading = true;
    S.registry.add(record.id, root, { record, tick: root.userData.tick });
    S.registry.bulkLoading = bulk;
    stages.set(p.id, { ...p, root, so, base });
  }
  const gallery = await (await get('gallery.json')).json();
  const scripts = await (await get('scripts.json')).json();
  const pics = new Map();
  await Promise.all(gallery.slice(0, 120).map((g) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { pics.set(g.id, img); resolve(); };
    img.onerror = () => resolve();
    img.src = `/Stages/public/gallery/${g.id}.jpg`;
  })));
  S.shared.stages = { stages, gallery, scripts, pics, toWorld, fwd, right, started: false };
  return S.shared.stages;
}

function start(st, id) {
  const s = st.stages.get(id);
  if (s.so.started) return;
  s.so.runtime.greenFlag();
  s.so.started = true;
}

function showOnly(st, ids) {
  for (const [id, s] of st.stages) s.root.visible = ids === 'all' ? !s.hidden : ids.includes(id);
}

// Where the stage is held on screen while a window is up: the format's own subject spot, a little
// lower on the tall formats so the step chip at the top does not cover the stage's top edge.
export function stageSpot(L) {
  return { x: L.subject.x, y: L.subject.y + (L.portrait ? 0.055 : 0) };
}

// The camera square on to a set, far enough back to fit it into the part of the frame the beat
// gives it (the card takes the rest).
function frontOn(S, s, fill = S.L.portrait ? 0.64 : 0.88) {
  const W = 24;
  const H = 18;
  const span = S.L.span;
  const d = fitBox(S, W / Math.max(0.3, span.w * fill), H / Math.max(0.3, span.h * fill), 0.97);
  const mid = s.base.clone().setY(s.base.y + 0.6 + H / 2);
  const face = new THREE.Vector3(Math.sin(s.root.rotation.y), 0, Math.cos(s.root.rotation.y));
  return { pos: mid.clone().addScaledVector(face, d), look: mid };
}

// --- the drawn windows ---------------------------------------------------------------------------

export function categoryOf(line) {
  const t = line.trim();
  if (/^when |^broadcast/.test(t)) return 'events';
  if (/effect|^say|^think|costume|backdrop|size|^show|^hide|caption|layer/.test(t)) return 'looks';
  if (/^(play|start) sound|^stop all sounds|^set volume|^change volume|^play note/.test(t)) return 'sound';
  if (/^(wait|repeat|forever|if|else|stop|create clone|delete this clone)/.test(t)) return 'control';
  if (/^(set|change) "/.test(t)) return 'variables';
  if (/^pen|^erase all|^stamp|pen /.test(t)) return 'pen';
  if (/^ask|^reset timer/.test(t)) return 'sensing';
  return 'motion';
}

// The script, one block per line as the Text view prints it, coloured by category and indented the
// way it nests. `shown` is how many lines have snapped in; `edit` swaps one number for the typed one.
export function scriptLines(text) {
  return text.split('\n').filter((l) => l.trim()).map((l) => ({ text: l.trim().replace(/:$/, ''), depth: (l.match(/^ */)[0].length) / 4 }));
}

export function drawEditor(ctx, L, { title, sprite, lines, shown, alpha = 1, edit = null, flagGlow = 0, box = null }) {
  if (alpha <= 0.001) return null;
  const u = L.u;
  const fs = (L.portrait ? 31 : 25) * u;
  const rowH = fs * 1.75;
  const b = box || { x: L.card.x, y: L.card.y, w: L.card.w, h: Math.min(L.card.maxH, 70 * u + 58 * u + lines.length * rowH + 24 * u) };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(16,40,63,0.35)';
  ctx.shadowBlur = 30 * u;
  rr(ctx, b.x, b.y, b.w, b.h, 22 * u);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowBlur = 0;
  // The blue top bar, with the green flag the student presses.
  const barH = 70 * u;
  ctx.save();
  rr(ctx, b.x, b.y, b.w, b.h, 22 * u);
  ctx.clip();
  ctx.fillStyle = '#4c97ff';
  ctx.fillRect(b.x, b.y, b.w, barH);
  ctx.restore();
  font(ctx, 800, 30 * u, FONT.display);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(fit(ctx, `🎭 ${title}`, b.w - 170 * u), b.x + 22 * u, b.y + barH / 2);
  const flag = { x: b.x + b.w - 70 * u, y: b.y + barH / 2 };
  ctx.beginPath();
  ctx.arc(flag.x, flag.y, 24 * u + flagGlow * 6 * u, 0, Math.PI * 2);
  ctx.fillStyle = flagGlow > 0 ? '#c9f7d4' : '#ffffff';
  ctx.fill();
  font(ctx, 400, 30 * u);
  ctx.textAlign = 'center';
  ctx.fillText('🏁', flag.x, flag.y + 2 * u);
  ctx.textAlign = 'left';
  // Which sprite's scripts these are.
  font(ctx, 700, 22 * u);
  ctx.fillStyle = '#6c7590';
  ctx.fillText(`Code · ${sprite}`, b.x + 22 * u, b.y + barH + 30 * u);
  // The blocks.
  let y = b.y + barH + 58 * u;
  let editRect = null;
  lines.forEach((line, i) => {
    if (i >= shown) return;
    const k = clamp01(shown - i);
    const x = b.x + 22 * u + line.depth * 34 * u;
    const cat = categoryOf(line.text);
    let text = line.text;
    if (edit && i === edit.line) text = text.replace(edit.from, edit.to);
    font(ctx, 700, fs);
    const w = Math.min(b.w - (x - b.x) - 22 * u, ctx.measureText(text).width + 30 * u);
    ctx.save();
    ctx.globalAlpha = alpha * k;
    ctx.translate(0, (1 - outBack(k)) * -20 * u);
    rr(ctx, x, y, w, rowH - 8 * u, 10 * u);
    ctx.fillStyle = COLOURS[cat];
    ctx.fill();
    ctx.fillStyle = cat === 'events' || cat === 'control' ? '#3a2a00' : '#ffffff';
    ctx.fillText(fit(ctx, text, w - 26 * u), x + 14 * u, y + (rowH - 8 * u) / 2 + 1);
    if (edit && i === edit.line) {
      // The number slot, measured where it sits in the line.
      const before = text.slice(0, text.lastIndexOf(edit.to));
      const sx = x + 14 * u + ctx.measureText(before).width;
      const sw = ctx.measureText(edit.to).width;
      editRect = { x: sx - 8 * u, y: y + 6 * u, w: sw + 16 * u, h: rowH - 20 * u };
      if (edit.glow > 0) {
        rr(ctx, editRect.x, editRect.y, editRect.w, editRect.h, 8 * u);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 140, 26, ${edit.glow})`;
        ctx.lineWidth = 4 * u;
        ctx.stroke();
        ctx.fillStyle = '#1e2a3a';
        ctx.fillText(edit.to, sx, y + (rowH - 8 * u) / 2 + 1);
      }
    }
    ctx.restore();
    y += rowH;
  });
  ctx.restore();
  return { box: b, flag, editRect };
}

export function drawConvertDialog(ctx, L, { alpha = 1, pressed = false }) {
  if (alpha <= 0.001) return null;
  const u = L.u;
  const w = Math.min(L.safe.x1 - L.safe.x0, 860 * u);
  const h = 520 * u;
  const x = (L.safe.x0 + L.safe.x1) / 2 - w / 2;
  const y = L.portrait ? L.H * 0.5 - h / 2 : L.H * 0.5 - h / 2 + 20 * u;
  ctx.save();
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillStyle = '#10283f';
  ctx.fillRect(0, 0, L.W, L.H);
  ctx.globalAlpha = alpha;
  const sc = 0.92 + 0.08 * outBack(alpha);
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(sc, sc);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 40 * u;
  rr(ctx, x, y, w, h, 24 * u);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.save();
  rr(ctx, x, y, w, h, 24 * u);
  ctx.clip();
  ctx.fillStyle = '#4c97ff';
  ctx.fillRect(x, y, w, 78 * u);
  ctx.restore();
  ctx.textBaseline = 'middle';
  font(ctx, 800, 34 * u, FONT.display);
  ctx.fillStyle = '#fff';
  ctx.fillText('Convert to 3D World', x + 28 * u, y + 39 * u);
  const rows = [
    ['How should the stage stand?', [['As a stage set, standing up like a theatre', true], ['As a board on the ground, like a giant game board', false]]],
    ['How big?', [['Life size: characters about as tall as you', true]]],
  ];
  let yy = y + 120 * u;
  for (const [head, opts] of rows) {
    font(ctx, 800, 25 * u);
    ctx.fillStyle = '#1e2a3a';
    ctx.fillText(head, x + 30 * u, yy);
    yy += 44 * u;
    for (const [text, on] of opts) {
      ctx.beginPath();
      ctx.arc(x + 46 * u, yy, 11 * u, 0, Math.PI * 2);
      ctx.strokeStyle = '#4c97ff';
      ctx.lineWidth = 3 * u;
      ctx.stroke();
      if (on) { ctx.beginPath(); ctx.arc(x + 46 * u, yy, 6 * u, 0, Math.PI * 2); ctx.fillStyle = '#4c97ff'; ctx.fill(); }
      font(ctx, 600, 23 * u);
      ctx.fillStyle = '#2b3550';
      ctx.fillText(fit(ctx, text, w - 100 * u), x + 68 * u, yy);
      yy += 40 * u;
    }
    yy += 16 * u;
  }
  const bw = 330 * u;
  const bh = 64 * u;
  const btn = { x: x + w - bw - 28 * u, y: y + h - bh - 26 * u, w: bw, h: bh };
  rr(ctx, btn.x, btn.y + (pressed ? 3 * u : 0), btn.w, btn.h, 16 * u);
  ctx.fillStyle = pressed ? '#3373cc' : '#4c97ff';
  ctx.fill();
  font(ctx, 800, 27 * u, FONT.display);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText('🌍 Open in Edusim', btn.x + btn.w / 2, btn.y + btn.h / 2 + (pressed ? 3 * u : 0));
  ctx.textAlign = 'left';
  ctx.restore();
  return { btn: { x: btn.x + btn.w / 2, y: btn.y + btn.h / 2 } };
}

const BANDS = [['all', 'All grades', 3, 12], ['3-5', 'Grades 3–5', 3, 5], ['6-8', 'Grades 6–8', 6, 8], ['9-12', 'Grades 9–12', 9, 12]];

function dbBox(L) {
  const { safe, u } = L;
  const y0 = L.top + (L.portrait ? 118 : 104) * u;
  const h = safe.y1 - y0;
  const w = Math.min(safe.x1 - safe.x0, h * 1.5);
  return { x: (safe.x0 + safe.x1) / 2 - w / 2, y: y0, w, h };
}

// The Project Database, filtered exactly as the real panel filters (src/ui/Gallery.js in Stages).
function drawDatabase(ctx, L, st, { alpha = 1, band = 'all', subject = null, hover = null }) {
  if (alpha <= 0.001) return null;
  const u = L.u;
  const b = dbBox(L);
  const [, , lo, hi] = BANDS.find((x) => x[0] === band);
  const list = st.gallery.filter((g) => g.grades[0] <= hi && g.grades[1] >= lo && (!subject || g.subject === subject));
  const hits = {};
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(16,40,63,0.4)';
  ctx.shadowBlur = 36 * u;
  rr(ctx, b.x, b.y, b.w, b.h, 24 * u);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.save();
  rr(ctx, b.x, b.y, b.w, b.h, 24 * u);
  ctx.clip();
  ctx.fillStyle = '#4c97ff';
  ctx.fillRect(b.x, b.y, b.w, 70 * u);
  ctx.textBaseline = 'middle';
  font(ctx, 800, 30 * u, FONT.display);
  ctx.fillStyle = '#fff';
  ctx.fillText(fit(ctx, 'Edusim Stages Project Database', b.w - 40 * u), b.x + 24 * u, b.y + 35 * u);
  // Chips: grade bands, then three subjects.
  let x = b.x + 22 * u;
  let y = b.y + 96 * u;
  const chip = (key, text, on, colour = '#4c97ff') => {
    font(ctx, 800, 21 * u);
    const w = ctx.measureText(text).width + 30 * u;
    if (x + w > b.x + b.w - 20 * u) { x = b.x + 22 * u; y += 50 * u; }
    rr(ctx, x, y - 19 * u, w, 38 * u, 19 * u);
    ctx.fillStyle = on ? colour : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = on ? colour : '#d9e3f2';
    ctx.lineWidth = 2.5 * u;
    ctx.stroke();
    ctx.fillStyle = on ? '#fff' : '#3a4560';
    ctx.fillText(text, x + 15 * u, y + 1);
    hits[key] = { x: x + w / 2, y };
    x += w + 10 * u;
  };
  for (const [k, t] of BANDS) chip(k, t, band === k);
  for (const s of ['Earth & Space', 'Life Science', 'Math', 'Coding']) chip(s, `${SUBJECT_ICON[s]} ${s}`, subject === s);
  y += 44 * u;
  font(ctx, 700, 21 * u);
  ctx.fillStyle = '#6c7590';
  ctx.fillText(`${list.length} projects`, b.x + 24 * u, y);
  y += 26 * u;
  // The cards.
  const cols = b.w > 900 * u ? 4 : 3;
  const gap = 14 * u;
  const cw = (b.w - 44 * u - gap * (cols - 1)) / cols;
  const ch = cw * 0.75 + 96 * u;
  list.slice(0, cols * 4).forEach((g, i) => {
    const cx = b.x + 22 * u + (i % cols) * (cw + gap);
    const cy = y + Math.floor(i / cols) * (ch + gap);
    if (cy > b.y + b.h) return;
    const on = hover === g.id;
    rr(ctx, cx, cy, cw, ch, 14 * u);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = on ? '#4c97ff' : '#d9e3f2';
    ctx.lineWidth = (on ? 5 : 2.5) * u;
    ctx.stroke();
    ctx.save();
    rr(ctx, cx, cy, cw, ch, 14 * u);
    ctx.clip();
    const img = st.pics.get(g.id);
    if (img) ctx.drawImage(img, cx, cy, cw, cw * 0.75);
    ctx.restore();
    font(ctx, 800, 15 * u);
    ctx.fillStyle = '#3373cc';
    const gr = g.grades[0] === g.grades[1] ? `GRADE ${g.grades[0]}` : `GRADES ${g.grades[0]}–${g.grades[1]}`;
    ctx.fillText(fit(ctx, `${g.kind.toUpperCase()} · ${gr}`, cw - 20 * u), cx + 12 * u, cy + cw * 0.75 + 24 * u);
    font(ctx, 800, 20 * u);
    ctx.fillStyle = '#1e2a3a';
    ctx.fillText(fit(ctx, g.title, cw - 20 * u), cx + 12 * u, cy + cw * 0.75 + 52 * u);
    font(ctx, 700, 15 * u);
    ctx.fillStyle = '#3373cc';
    ctx.fillText(fit(ctx, `${SUBJECT_ICON[g.subject] || ''} ${g.subject}`, cw - 20 * u), cx + 12 * u, cy + cw * 0.75 + 78 * u);
    hits[g.id] = { x: cx + cw / 2, y: cy + cw * 0.4 };
  });
  ctx.restore();
  ctx.restore();
  return { hits, count: list.length };
}

// --- the beats -----------------------------------------------------------------------------------

const WORLD = 'empty';

function hookBeat({ dur, words }) {
  return {
    kind: 'hook', label: 'Hook', world: WORLD, dur, energy: 2, transition: 'cut',
    cues: [{ t: 0.1, sfx: 'whoosh', v: 0.8 }, { t: dur - 0.5, sfx: 'rise', v: 0.5 }],
    async setup(S) {
      this.st = await ensureStages(S);
      showOnly(this.st, 'all');
      for (const id of ['water-cycle', 'volcano', 'moon-phases', 'pizza-fractions', 'kepler-orbits', 'galton-board', 'polygon-turtle']) start(this.st, id);
      // Run the stages a few seconds before the first frame, so the clouds, orbits and dots are
      // already going: the first frame is the thumbnail.
      for (const s of this.st.stages.values()) if (s.so.started) for (let i = 0; i < 150; i++) s.so.runtime.step();
      const w = this.st.toWorld;
      this.a = { pos: w(0, 30, 95), look: w(0, 8, -6) };
      this.b = { pos: w(0, 14, 62), look: w(0, 9, -4) };
    },
    pose(S, t) { return lerpPose(t / this.dur, this.a, this.b); },
    draw(ctx, L, S, t) {
      drawHeadline(ctx, L, { text: words.hook, sub: words.sub, t, start: 0, end: this.dur - 0.08 });
    },
  };
}

function makeBeat({ dur }) {
  const clickAt = dur - 2.6;
  const cues = [];
  for (let i = 0; i < 7; i++) cues.push({ t: 0.6 + i / 1.6, sfx: 'pop', v: 0.5 });
  cues.push({ t: clickAt, sfx: 'tap' }, { t: clickAt + 0.1, sfx: 'sparkle', v: 0.7 });
  return {
    kind: 'make', label: 'Make a stage', world: WORLD, dur, energy: 1, transition: 'dissolve', cues,
    setup(S) {
      this.st = S.shared.stages;
      showOnly(this.st, 'all');
      this.s = this.st.stages.get('water-cycle');
      this.lines = scriptLines(this.st.scripts.sun.split('\n\n').filter((x) => x.trim())[1]);
      this.sun = this.s.so.runtime.spriteNamed('Sun');
      this.clicked = false;
    },
    subject(S, L) { return stageSpot(L); },
    update(S, t) {
      if (!this.clicked && t >= clickAt) {
        this.clicked = true;
        this.s.so.runtime.click(this.sun);
      }
    },
    pose(S) { return frontOn(S, this.s); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 1, text: 'Snap blocks together', t, start: 0.05, end: this.dur });
      const ed = drawEditor(ctx, L, { title: 'The Water Cycle', sprite: 'Sun', lines: this.lines, shown: Math.min(this.lines.length, (t - 0.6) * 1.6), alpha: clamp01(t / 0.35) });
      // Then click the Sun on the running stage.
      const node = this.s.so.nodes.get(this.sun);
      const sunPos = node ? S.project(node.pivot.getWorldPosition(new THREE.Vector3())) : null;
      if (sunPos && ed) {
        const c = cursorAt([
          { t: 0, x: ed.box.x + ed.box.w * 0.7, y: ed.box.y + ed.box.h * 0.8 },
          { t: clickAt - 0.9, x: ed.box.x + ed.box.w * 0.7, y: ed.box.y + ed.box.h * 0.8 },
          { t: clickAt - 0.05, x: sunPos.x, y: sunPos.y },
        ], t);
        drawCursor(ctx, L, c.x, c.y, { click: (t - clickAt) / 0.45 });
      }
      drawLowerThird(ctx, L, { title: 'Click the Sun: it heats the sea', t, start: clickAt + 0.3, end: this.dur });
    },
  };
}

function convertBeat({ dur }) {
  const clickAt = 1.9;
  return {
    kind: 'convert', label: 'Convert to 3D World', world: WORLD, dur, energy: 2, transition: 'cut',
    cues: [{ t: 0.2, sfx: 'whoosh', v: 0.4 }, { t: clickAt, sfx: 'tap' }, { t: clickAt + 0.15, sfx: 'rise', v: 0.7 }, { t: clickAt + 1.2, sfx: 'sparkle', v: 0.6 }],
    setup(S) {
      this.st = S.shared.stages;
      this.s = this.st.stages.get('water-cycle');
      showOnly(this.st, ['water-cycle']);
      this.a = frontOn(S, this.s);
      const w = this.st.toWorld;
      this.b = { pos: w(-26, 13, 52), look: w(0, 8, -2) };
    },
    subject(S, L, t) { return t < clickAt + 0.3 ? stageSpot(L) : null; },
    pose(S, t) { return lerpPose((t - clickAt - 0.3) / (this.dur - clickAt - 0.6), this.a, this.b); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 2, text: '🌍 Convert to 3D World', t, start: 0.05, end: this.dur });
      const a = Math.min(clamp01(t / 0.3), clamp01((clickAt + 0.45 - t) / 0.3));
      const d = drawConvertDialog(ctx, L, { alpha: a, pressed: t > clickAt });
      if (d) {
        const c = cursorAt([{ t: 0.1, x: L.W * 0.4, y: L.H * 0.4 }, { t: clickAt - 0.1, x: d.btn.x, y: d.btn.y }], t);
        drawCursor(ctx, L, c.x, c.y, { alpha: a, click: (t - clickAt) / 0.4 });
      }
      drawLowerThird(ctx, L, { title: 'Now it stands in a 3D world, and still runs', t, start: clickAt + 1.4, end: this.dur });
    },
  };
}

function databaseBeat({ dur }) {
  const chips = [1.5, 3.2];
  const openAt = dur - 1.4;
  return {
    kind: 'database', label: 'Project Database', world: WORLD, dur, energy: 1, transition: 'dissolve',
    cues: [{ t: 0.15, sfx: 'whoosh', v: 0.4 }, { t: chips[0], sfx: 'tap' }, { t: chips[1], sfx: 'tap' }, { t: openAt, sfx: 'tap' }, { t: openAt + 0.1, sfx: 'pop' }],
    setup(S) {
      this.st = S.shared.stages;
      showOnly(this.st, 'all');
      const w = this.st.toWorld;
      this.a = { pos: w(10, 9, 70), look: w(0, 8, 0) };
      this.b = { pos: w(-10, 9, 66), look: w(0, 8, 0) };
    },
    pose(S, t) { return lerpPose(t / this.dur, this.a, this.b); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 3, text: `Pick from ${this.st.gallery.length} projects`, t, start: 0.05, end: this.dur });
      const band = t > chips[0] ? '6-8' : 'all';
      const subject = t > chips[1] ? 'Math' : null;
      const hover = t > openAt - 0.9 ? 'polygon-turtle' : null;
      const db = drawDatabase(ctx, L, this.st, { alpha: Math.min(clamp01(t / 0.3), clamp01((this.dur - t) / 0.25)), band, subject, hover });
      if (!db) return;
      const card = db.hits['polygon-turtle'] || { x: L.W / 2, y: L.H / 2 };
      const c = cursorAt([
        { t: 0.2, x: L.W * 0.55, y: L.H * 0.7 },
        { t: chips[0] - 0.1, ...db.hits['6-8'] },
        { t: chips[1] - 0.1, ...db.hits.Math },
        { t: openAt - 0.1, x: card.x, y: card.y },
      ], t);
      const click = t > openAt ? (t - openAt) / 0.4 : t > chips[1] ? (t - chips[1]) / 0.4 : (t - chips[0]) / 0.4;
      drawCursor(ctx, L, c.x, c.y, { click });
    },
  };
}

function changeBeat({ dur }) {
  const editAt = 1.7;
  const flagAt = 3.3;
  return {
    kind: 'change', label: 'Change a number', world: WORLD, dur, energy: 2, transition: 'cut',
    cues: [{ t: editAt, sfx: 'tap' }, { t: editAt + 0.25, sfx: 'type' }, { t: flagAt, sfx: 'tap' }, { t: flagAt + 0.1, sfx: 'sparkle', v: 0.7 }],
    setup(S) {
      this.st = S.shared.stages;
      this.s5 = this.st.stages.get('polygon-turtle');
      this.s8 = this.st.stages.get('polygon-turtle-8');
      showOnly(this.st, 'all');
      this.s5.root.visible = true;
      this.s8.root.visible = false;
      this.s8.hidden = true;
      this.lines = scriptLines(this.st.scripts.polygon.split('\n\n')[0]);
      this.swapped = false;
    },
    subject(S, L) { return stageSpot(L); },
    update(S, t) {
      if (!this.swapped && t >= flagAt) {
        this.swapped = true;
        this.s5.root.visible = false;
        this.s5.hidden = true;
        this.s8.root.visible = true;
        this.s8.hidden = false;
        start(this.st, 'polygon-turtle-8');
      }
    },
    pose(S) { return frontOn(S, this.s5); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 4, text: 'Change one number', t, start: 0.05, end: this.dur });
      const typed = t > editAt + 0.25;
      const ed = drawEditor(ctx, L, {
        title: 'The Polygon Turtle', sprite: 'Stage', lines: this.lines, shown: this.lines.length, alpha: clamp01(t / 0.3),
        edit: { line: 1, from: '5', to: typed ? '8' : '5', glow: t > editAt - 0.1 ? 1 : 0 }, flagGlow: t > flagAt && t < flagAt + 0.5 ? 1 : 0,
      });
      if (ed?.editRect) {
        const e = ed.editRect;
        const c = cursorAt([
          { t: 0.1, x: ed.box.x + ed.box.w * 0.6, y: ed.box.y + ed.box.h * 0.75 },
          { t: editAt - 0.1, x: e.x + e.w / 2, y: e.y + e.h / 2 },
          { t: flagAt - 0.1, x: ed.flag.x, y: ed.flag.y },
        ], t);
        drawCursor(ctx, L, c.x, c.y, { click: t > flagAt ? (t - flagAt) / 0.4 : (t - editAt) / 0.4 });
      }
    },
  };
}

function walkBeat({ dur }) {
  return {
    kind: 'walk', label: 'Walk among the stages', world: WORLD, dur, energy: 3, transition: 'dissolve',
    cues: [{ t: 0.1, sfx: 'whoosh', v: 0.6 }],
    setup(S) {
      this.st = S.shared.stages;
      showOnly(this.st, 'all');
      this.c = this.st.toWorld(0, 0, 0);
    },
    pose(S, t) {
      const k = smooth(t / this.dur);
      const th = -0.95 + 1.9 * k;
      const r = 78 - 14 * k;
      const fwd = this.st.fwd;
      const right = this.st.right;
      const pos = this.c.clone().addScaledVector(right, Math.sin(th) * r).addScaledVector(fwd, -Math.cos(th) * r);
      pos.y = this.c.y + 22 - 8 * k;
      return { pos, look: this.c.clone().setY(this.c.y + 6) };
    },
    draw(ctx, L, S, t) {
      drawLowerThird(ctx, L, { title: 'Stand it up like a theatre, or lay it down as a giant game board', t, start: 0.2, end: this.dur - 0.2 });
    },
  };
}

export function stagesSpec({ length, words, endBeat }) {
  const spec = [];
  const add = (d, make) => spec.push([d, make]);
  add(4.5, (dur) => hookBeat({ dur, words }));
  add(9, (dur) => makeBeat({ dur }));
  add(7, (dur) => convertBeat({ dur }));
  add(8.5, (dur) => databaseBeat({ dur }));
  add(9, (dur) => changeBeat({ dur }));
  if (length >= 45) add(8, (dur) => walkBeat({ dur }));
  add(5, (dur, prev) => endBeat({ dur, words, world: prev }));
  return { spec };
}

