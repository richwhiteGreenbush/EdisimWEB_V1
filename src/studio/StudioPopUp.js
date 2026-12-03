import * as THREE from 'three';
import { fitBox } from './StudioScripts.js';
import { drawHeadline, drawLowerThird, drawStep, FONT, clamp01, smooth, outBack } from './StudioOverlay.js';
import { rr, font, fit, drawCursor, cursorAt, lerpPose, scriptLines, drawEditor, drawConvertDialog, stageSpot } from './StudioStages.js';
import { placePopUpModels, world3dOf } from '../stages3d/link.js';

// THE "POP-UP WORLD" TEMPLATE (Computer Science Education Week, edusim-hour-of-code-plan.md): code a
// stage in Edusim Stages, convert it to a 3D world, add three programmed Model Database models, then
// press LAUNCH on the 2D stage and watch the 3D Saturn V lift off.
//
// Every part of it is the real thing, the studio's rule. The stage is the Mission Control example as
// the Stages app saves it (tools/studio-stages-prep.mjs), standing in the 3D world through the real
// rehydrate path; the three models are placed by the same placePopUpModels() Convert to 3D World
// uses, with the example's own typed programs; the click is a real click on the running project, and
// the rocket rises because the stage's real `broadcast "launch"` crossed the real bridge into
// ProgramManager. Only the Stages editor and the dialog are drawn, as the Stages template draws them.

const BASE = '/studio-output/stages-projects/';
const PROJECT = 'popup-mission-control';
const WORLD = 'empty';
const LABEL = { 'saturn-v': 'Saturn V rocket', 'solar-system-orrery': 'Solar system orrery', 'mars-rover': 'Mars rover' };

async function ensurePopUp(S) {
  if (S.shared.popup) return S.shared.popup;
  const get = async (name) => {
    const res = await fetch(BASE + name);
    if (!res.ok) throw new Error(`Run node tools/studio-stages-prep.mjs first (${name}: ${res.status})`);
    return res;
  };
  const text = await (await get(`${PROJECT}.json`)).text();
  const scripts = await (await get('scripts.json')).json();
  if (!scripts.popupButton) throw new Error('Run node tools/studio-stages-prep.mjs again (scripts.json has no popupButton)');

  // The stage stands 40ft ahead of the spawn, facing it; My World's boards and any tree near it go,
  // as a student would move them.
  const fwd = new THREE.Vector3(-Math.sin(S.spawn.yaw), 0, -Math.cos(S.spawn.yaw));
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const centre = new THREE.Vector3(S.spawn.x, 0, S.spawn.z).addScaledVector(fwd, 40);
  const toWorld = (x, y, z) => centre.clone().addScaledVector(right, x).addScaledVector(fwd, -z).setY(y);
  const site = new THREE.Box3().setFromPoints([toWorld(-80, -20, -60), toWorld(80, 160, 90)]);
  for (const [id, item] of [...S.registry.items]) {
    const prop = item.record?.prop || '';
    if (item.record?.kind === 'stages-project') { S.registry.remove(id); continue; } // the world's own intro stage
    if (item.record?.kind !== 'preset-prop') continue;
    if (/welcome-board|tutorial-board/.test(prop) || (/tree|maple|oak|birch|pine|fir/.test(prop) && site.containsPoint(item.object3D.position))) S.registry.remove(id);
  }

  const yaw = Math.atan2(-fwd.x, -fwd.z);
  const record = {
    id: 'studio-popup-stage', kind: 'stages-project', createdAt: 0, title: 'Mission Control', layout: 'set', size: 'life',
    files: [{ name: 'project.edusim-stages.json', type: 'application/json', data: new Blob([text], { type: 'application/json' }) }],
    transform: { position: [centre.x, S.groundAt(centre.x, centre.z), centre.z], rotation: [0, yaw, 0], scale: [1, 1, 1] },
  };
  const bulk = S.registry.bulkLoading;
  S.registry.bulkLoading = true; // no birth pop: the video opens on a world already standing
  try {
    await S.worldStore.rehydrateOne(record);
    await placePopUpModels({
      stage: record, world3d: world3dOf(text), layout: 'set', size: 'life',
      registry: S.registry, worldStore: S.worldStore, groundHeightAt: S.groundAt,
    });
  } finally {
    S.registry.bulkLoading = bulk;
  }
  const stage = S.registry.get(record.id).object3D;
  const so = stage.userData.stagesProject;
  so.audio.play = () => {}; // the video's sound is the soundtrack
  const models = {};
  for (const item of S.registry.items.values()) {
    if (item.record?.kind === 'catalog-model') models[item.record.model] = { item, home: item.object3D.position.clone(), program: item.record.programText };
  }
  so.runtime.greenFlag();
  so.started = true;
  for (let i = 0; i < 120; i++) so.runtime.step(); // the satellite already orbiting on frame 0
  S.shared.popup = { stage, so, models, toWorld, fwd, right, yaw, scripts, buttonLines: scriptLines(scripts.popupButton.slice(Math.max(0, scripts.popupButton.indexOf('when this sprite clicked')))) };
  return S.shared.popup;
}

// The camera square on to the stage, fitted into what the card leaves of the frame.
function frontOn(S, P, fill = S.L.portrait ? 0.64 : 0.88) {
  const W = 24;
  const H = 18;
  const span = S.L.span;
  const d = fitBox(S, W / Math.max(0.3, span.w * fill), H / Math.max(0.3, span.h * fill), 0.97);
  const base = P.stage.position;
  const mid = base.clone().setY(base.y + 0.6 + H / 2);
  return { pos: mid.clone().addScaledVector(P.fwd, -d), look: mid };
}

// A wide shot of the stage and its three models, from `side` (-1 left, 1 right) of centre.
function wide(S, P, { side = 0, back = 0, up = 0 } = {}) {
  const box = new THREE.Box3().setFromObject(P.stage);
  for (const m of Object.values(P.models)) box.expandByObject(m.item.object3D);
  const size = box.getSize(new THREE.Vector3());
  const span = Math.abs(size.x * P.right.x) + Math.abs(size.z * P.right.z);
  const d = Math.min(150, fitBox(S, span * (S.L.portrait ? 0.62 : 1), 22, 0.9) + back);
  const look = P.toWorld(0, P.stage.position.y + 10, 0);
  const pos = look.clone().addScaledVector(P.fwd, -d).addScaledVector(P.right, side * d * 0.3);
  pos.y += 6 + up;
  return { pos, look };
}

// One model, from the front a little to the stage's side, fitted to its own size.
function onModel(S, P, id) {
  const o = P.models[id].item.object3D;
  const box = new THREE.Box3().setFromObject(o);
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const span = S.L.span;
  const h = Math.min(size.y, 34);
  const d = fitBox(S, Math.max(size.x, size.z) / Math.max(0.3, span.w * 0.8), h / Math.max(0.3, span.h * 0.8), 0.95);
  const look = c.clone().setY(box.min.y + h * 0.5);
  const side = P.right.dot(c.clone().sub(P.stage.position)) > 0 ? 1 : -1;
  const pos = look.clone().addScaledVector(P.fwd, -d * 0.94).addScaledVector(P.right, side * d * 0.34);
  pos.y = Math.max(pos.y, S.groundAt(pos.x, pos.z) + 4);
  return { pos, look };
}

const WORD_COLOUR = { when: '#ffbf00', repeat: '#ffab19', forever: '#ffab19', wait: '#ffab19', move: '#4c97ff', rotate: '#4c97ff', go: '#4c97ff', say: '#9966ff' };

// A model's typed program (Basic Beginner), as a dark code card: each line's command word takes its
// block category's colour, the editor's own rule.
function drawCodeCard(ctx, L, { title, text, alpha = 1 }) {
  if (alpha <= 0.001 || !text) return;
  const u = L.u;
  const fs = (L.portrait ? 30 : 25) * u;
  const rowH = fs * 1.5;
  const lines = text.split('\n').filter((l) => l.trim());
  const b = { x: L.card.x, y: L.card.y, w: L.card.w, h: Math.min(L.card.maxH, 92 * u + lines.length * rowH + 20 * u) };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(0, (1 - outBack(clamp01(alpha))) * 24 * u);
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 30 * u;
  rr(ctx, b.x, b.y, b.w, b.h, 22 * u);
  ctx.fillStyle = '#16213a';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.textBaseline = 'middle';
  font(ctx, 800, 28 * u, FONT.display);
  ctx.fillStyle = '#ffd36e';
  ctx.fillText(fit(ctx, title, b.w - 44 * u), b.x + 22 * u, b.y + 38 * u);
  font(ctx, 600, 19 * u);
  ctx.fillStyle = '#9fb0d0';
  ctx.fillText('Basic Beginner', b.x + 22 * u, b.y + 70 * u);
  let y = b.y + 92 * u + rowH / 2;
  for (const line of lines) {
    const depth = (line.match(/^ */)[0].length) / 4;
    const t = line.trim();
    const word = t.split(' ')[0];
    const x = b.x + 26 * u + depth * 30 * u;
    font(ctx, 600, fs, FONT.mono);
    ctx.fillStyle = WORD_COLOUR[word] || '#ffffff';
    ctx.fillText(word, x, y);
    const ww = ctx.measureText(`${word} `).width;
    ctx.fillStyle = '#eef3ff';
    ctx.fillText(fit(ctx, t.slice(word.length + 1), b.x + b.w - x - ww - 20 * u), x + ww, y);
    y += rowH;
  }
  ctx.restore();
}

// --- the beats -----------------------------------------------------------------------------------

function hookBeat({ dur, words }) {
  return {
    kind: 'hook', label: 'Hook', world: WORLD, dur, energy: 2, transition: 'cut',
    cues: [{ t: 0.1, sfx: 'whoosh', v: 0.8 }, { t: dur - 0.5, sfx: 'rise', v: 0.5 }],
    async setup(S) {
      this.P = await ensurePopUp(S);
      this.a = wide(S, this.P, { side: -0.5, back: 30, up: 10 });
      this.b = wide(S, this.P, { side: 0.1, back: 8, up: 2 });
    },
    pose(S, t) { return lerpPose(t / this.dur, this.a, this.b); },
    draw(ctx, L, S, t) {
      drawHeadline(ctx, L, { text: words.hook, sub: words.sub, t, start: -0.6, end: this.dur - 0.08 }); // already up on frame 0: it is the thumbnail
    },
  };
}

function codeBeat({ dur }) {
  return {
    kind: 'code', label: 'Code it in Stages', world: WORLD, dur, energy: 1, transition: 'dissolve',
    cues: Array.from({ length: 7 }, (_, i) => ({ t: 0.6 + i / 1.8, sfx: 'pop', v: 0.5 })),
    setup(S) { this.P = S.shared.popup; },
    subject(S, L) { return stageSpot(L); },
    pose(S) { return frontOn(S, this.P); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 1, text: 'Code a stage in Edusim Stages', t, start: 0.05, end: this.dur });
      const lines = this.P.buttonLines;
      drawEditor(ctx, L, { title: 'Mission Control', sprite: 'Button', lines, shown: Math.min(lines.length, (t - 0.5) * 1.8), alpha: Math.min(clamp01(t / 0.35), clamp01((this.dur - t) / 0.3)) });
    },
  };
}

function convertBeat({ dur }) {
  const clickAt = 1.5;
  return {
    kind: 'convert', label: 'Convert to 3D World', world: WORLD, dur, energy: 2, transition: 'cut',
    cues: [{ t: 0.2, sfx: 'whoosh', v: 0.4 }, { t: clickAt, sfx: 'tap' }, { t: clickAt + 0.15, sfx: 'rise', v: 0.7 }, { t: clickAt + 1.1, sfx: 'sparkle', v: 0.6 }],
    setup(S) {
      this.P = S.shared.popup;
      this.a = frontOn(S, this.P);
      this.b = wide(S, this.P, { side: 0.35, up: 4 });
    },
    subject(S, L, t) { return t < clickAt + 0.3 ? stageSpot(L) : null; },
    pose(S, t) { return lerpPose((t - clickAt - 0.2) / (this.dur - clickAt - 0.4), this.a, this.b); },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 2, text: '🌍 Convert to 3D World', t, start: 0.05, end: this.dur });
      const a = Math.min(clamp01(t / 0.3), clamp01((clickAt + 0.45 - t) / 0.3));
      const d = drawConvertDialog(ctx, L, { alpha: a, pressed: t > clickAt });
      if (d) {
        const c = cursorAt([{ t: 0.1, x: L.W * 0.4, y: L.H * 0.4 }, { t: clickAt - 0.1, x: d.btn.x, y: d.btn.y }], t);
        drawCursor(ctx, L, c.x, c.y, { alpha: a, click: (t - clickAt) / 0.4 });
      }
    },
  };
}

function modelsBeat({ dur }) {
  const order = ['solar-system-orrery', 'saturn-v', 'mars-rover'];
  const each = dur / order.length;
  return {
    kind: 'models', label: 'Add three 3D models', world: WORLD, dur, energy: 2, transition: 'cut',
    cues: order.map((_, i) => ({ t: i * each + 0.15, sfx: 'pop', v: 0.7 })),
    setup(S) {
      this.P = S.shared.popup;
      this.poses = order.map((id) => onModel(S, this.P, id));
    },
    subject(S, L) { return stageSpot(L); },
    pose(S, t) {
      const i = Math.min(order.length - 1, Math.floor(t / each));
      const k = (t - i * each) / each;
      const p = this.poses[i];
      // A slow push on each, cut between them.
      return { pos: p.pos.clone().lerp(p.look, 0.08 * smooth(k)), look: p.look };
    },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 3, text: 'Add three 3D models and program them', t, start: 0.05, end: this.dur });
      const i = Math.min(order.length - 1, Math.floor(t / each));
      const lt = t - i * each;
      const m = this.P.models[order[i]];
      const name = m.item.record.objectName;
      drawCodeCard(ctx, L, { title: `${LABEL[order[i]]} · “${name}”`, text: m.program, alpha: Math.min(clamp01(lt / 0.25), clamp01((each - lt) / 0.2)) });
    },
  };
}

function launchBeat({ dur }) {
  const clickAt = 1.0;
  const countSecs = 5.0; // the Button counts 10 down at half a second each, then broadcasts
  const liftAt = clickAt + countSecs;
  const cues = [{ t: clickAt, sfx: 'tap' }];
  for (let i = 0; i < 10; i++) cues.push({ t: clickAt + i * 0.5, sfx: 'tap', v: 0.3 });
  cues.push({ t: liftAt, sfx: 'launch', v: 0.9 }, { t: liftAt + 0.2, sfx: 'rise', v: 0.8 }, { t: liftAt + 1.4, sfx: 'sparkle', v: 0.7 });
  return {
    kind: 'launch', label: 'Launch', world: WORLD, dur, energy: 3, transition: 'cut', cues,
    setup(S) {
      this.P = S.shared.popup;
      this.clicked = false;
      const rocket = this.P.models['saturn-v'].item.object3D;
      this.rocket = rocket;
      this.home = this.P.models['saturn-v'].home.clone();
      // From in front and a little to the rocket's side, holding the stage's LAUNCH button and the
      // rocket in one frame, then climbing with the rocket.
      const look = this.P.toWorld(10, this.P.stage.position.y + 12, 0);
      const span = 70;
      const d = Math.min(120, fitBox(S, span * (S.L.portrait ? 0.55 : 1), 40, 0.9));
      this.base = { pos: look.clone().addScaledVector(this.P.fwd, -d).addScaledVector(this.P.right, 8).setY(look.y - 3), look };
    },
    update(S, t) {
      if (!this.clicked && t >= clickAt) {
        this.clicked = true;
        const rt = this.P.so.runtime;
        rt.click(rt.spriteNamed('Button'));
      }
    },
    pose(S, t) {
      const rise = Math.max(0, this.rocket.position.y - this.home.y);
      // Climb with the rocket and close in on it, so it does not shrink to a speck as it goes.
      const pos = this.base.pos.clone().lerp(this.rocket.position.clone().setY(this.base.pos.y), Math.min(0.25, rise / 300));
      pos.y += rise * 0.7;
      const nose = this.rocket.position.clone();
      nose.y += 18;
      const look = this.base.look.clone().lerp(nose, Math.min(1, rise / 30));
      return { pos, look };
    },
    draw(ctx, L, S, t) {
      drawStep(ctx, L, { n: 4, text: 'Press LAUNCH', t, start: 0.05, end: liftAt - 0.2 });
      const node = this.P.so.nodes.get(this.P.so.runtime.spriteNamed('Button'));
      const btn = node ? S.project(node.pivot.getWorldPosition(new THREE.Vector3())) : null;
      if (btn) {
        const c = cursorAt([{ t: 0, x: L.W * 0.55, y: L.H * 0.78 }, { t: clickAt - 0.08, x: btn.x, y: btn.y }], t);
        drawCursor(ctx, L, c.x, c.y, { alpha: clamp01((liftAt - 1 - t) / 0.4), click: (t - clickAt) / 0.45 });
      }
      drawLowerThird(ctx, L, { title: 'The 2D stage says “launch”…', t, start: clickAt + 1.2, end: liftAt - 0.1 });
      drawLowerThird(ctx, L, { title: '…and the 3D world hears it', t, start: liftAt + 0.3, end: this.dur });
    },
  };
}

export function popupSpec({ length, words, endBeat }) {
  const spec = [];
  const add = (d, make) => spec.push([d, make]);
  const long = length >= 45;
  add(3.5, (dur) => hookBeat({ dur, words }));
  add(long ? 7 : 5.5, (dur) => codeBeat({ dur }));
  add(long ? 4.5 : 3.5, (dur) => convertBeat({ dur }));
  add(long ? 9 : 6, (dur) => modelsBeat({ dur }));
  add(9.5, (dur) => launchBeat({ dur }));
  add(4.5, (dur, prev) => endBeat({ dur, words, world: prev }));
  return { spec };
}
