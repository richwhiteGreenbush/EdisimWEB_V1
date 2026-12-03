// The link between Edusim Stages and this app (plan: edusim-stages-to-3d-plan.md, section 5).
//
//   /app/?from-stages=<token>   a project arriving: a new world built round it ('convert'), or one
//                               stage in the open world brought up to date ('update')
//   BroadcastChannel            while both apps are open, Stages' "Back to 3D" updates the stage in
//                               this tab at once, and this tab says so
//
// The token names a handoff Stages stored in this browser a moment ago (Stages/src/project/handoff.js);
// it is never a project or an address, the ?world= rule.
import { CHANNEL, sweepHandoffs, takeHandoff, takeTokenParam } from '../../Stages/src/project/handoff.js';
import { stageFootprint } from './StageObject.js';
import * as THREE from 'three';
import { findPlacementSpot, framingDistance, seatHeight } from '../models/index.js';
import { MODEL_BY_ID } from '../models/catalog.js';
import { compile } from '../textcode/index.js';
import { rebaseRestPose } from '../RootMotion.js';
import { PRESET_WORLDS } from '../WorldPresets.js';
import { uuid } from '../Uuid.js';
import { countStages3D } from '../BuildStats.js';

export const STAGES_PARAM = 'from-stages';

// Read before the world is built, so a refresh cannot replay it.
export function takeStagesToken() {
  return takeTokenParam(STAGES_PARAM);
}

function projectBlob(text) {
  return new Blob([text], { type: 'application/json' });
}

export function installStagesLink(deps) {
  const { registry, worldStore, menu } = deps;
  sweepHandoffs();

  // Replaces one stage's project and rebuilds it in place, everything else untouched.
  async function updateStage(recordId, projectText) {
    const item = registry.get(recordId);
    if (!item || item.record?.kind !== 'stages-project') return false;
    const record = { ...item.record, files: [{ name: 'project.edusim-stages.json', type: 'application/json', data: projectBlob(projectText) }] };
    registry.remove(recordId);
    await worldStore.rehydrateOne(record);
    await worldStore.saveObject(record);
    return true;
  }

  let channel = null;
  try {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = async (e) => {
      const msg = e.data || {};
      if (msg.type !== 'project-updated' || typeof msg.projectText !== 'string') return;
      if (!registry.get(msg.recordId)) return; // another tab has it, or nobody does
      try {
        const ok = await updateStage(msg.recordId, msg.projectText);
        if (ok) {
          channel.postMessage({ type: 'project-updated-ok', recordId: msg.recordId });
          menu?.toast('Your stage has the new version from Edusim Stages.', { tone: 'success' });
        }
      } catch (err) {
        console.error('[stages3d] update failed', err);
      }
    };
  } catch { /* no BroadcastChannel: the token path below still works */ }

  async function arrive(token) {
    let payload;
    try {
      payload = await takeHandoff(token);
    } catch (err) {
      console.error(err);
    }
    if (!payload) {
      menu?.toast('That link from Edusim Stages has expired. Press Convert to 3D World in Stages again.', { tone: 'error' });
      return false;
    }
    if (payload.type === 'update') {
      const ok = await updateStage(payload.recordId, payload.projectText).catch(() => false);
      if (ok) { menu?.toast('Your stage has the new version from Edusim Stages.', { tone: 'success' }); return true; }
      // The stage is not in this world any more: build it a new one instead.
    }
    return convert(payload);
  }

  async function convert(payload) {
    const title = String(payload.title || 'My project').slice(0, 60);
    if (worldStore.hasChanges && registry.count > 0) {
      const replace = await confirmReplace(title);
      if (!replace) {
        menu?.toast('Your world was kept. Your project is still safe in Edusim Stages.');
        return false;
      }
    }
    deps.beforeLoad?.();
    const preset = PRESET_WORLDS[payload.preset] ? payload.preset : 'empty';
    await deps.loadPresetWorld(preset, { except: preset === 'empty' ? ['welcome-board', 'tutorial-board'] : [], intro: false });
    const layout = payload.layout === 'board' ? 'board' : 'set';
    const size = ['small', 'life', 'huge'].includes(payload.size) ? payload.size : 'life';
    const { camera, groundHeightAt } = deps;
    camera.updateMatrixWorld();
    const fp = stageFootprint(layout, size);
    const eye = camera.position.y - groundHeightAt(camera.position.x, camera.position.z);
    const distance = framingDistance({ width: fp.width, height: fp.height, depth: fp.depth, eye, aspect: camera.aspect }) * 1.05;
    // The radius covers the audience's side as well as the stage, so a spot with scenery standing
    // where the student would watch from scores worse.
    const radius = Math.max(Math.max(fp.width, fp.depth) / 2 + 1, distance * 0.45);
    const { x, z } = findPlacementSpot({ camera, registry, distance, radius, height: fp.height, groundHeightAt });
    // The stage faces the student: its +Z, the audience side, points back at where they stand.
    const yaw = Math.atan2(camera.position.x - x, camera.position.z - z);
    const record = {
      id: uuid(),
      kind: 'stages-project',
      createdAt: Date.now(),
      title,
      layout,
      size,
      files: [{ name: 'project.edusim-stages.json', type: 'application/json', data: projectBlob(payload.projectText) }],
      transform: { position: [x, groundHeightAt(x, z), z], rotation: [0, yaw, 0], scale: [1, 1, 1] },
    };
    await worldStore.rehydrateOne(record);
    await worldStore.saveObject(record);
    countStages3D(`converted-${layout}-${size}`);
    const models = await placePopUpModels({ stage: record, world3d: world3dOf(payload.projectText), layout, size, registry, worldStore, groundHeightAt });
    menu?.toast(models
      ? `"${title}" is standing in front of you, with ${models} models round it. Click the stage and choose ▶ Play.`
      : `"${title}" is standing in front of you. Click it and choose ▶ Play.`, { tone: 'success', duration: 7000 });
    return true;
  }

  return { arrive, updateStage, convert };
}

// The one question before a world is replaced, asked in the app rather than with window.confirm,
// which freezes the page. Focus starts on Keep, the safe answer.
function confirmReplace(title) {
  return new Promise((resolve) => {
    const back = document.createElement('div');
    back.className = 'stages3d-confirm';
    back.innerHTML = `<div class="stages3d-confirm-box" role="dialog" aria-modal="true">
      <h2>Bring in your Stages project?</h2>
      <p></p>
      <div class="stages3d-confirm-row"><button type="button" data-a="keep">Keep my world</button><button type="button" data-a="go" class="go">Replace it</button></div>
    </div>`;
    back.querySelector('p').textContent = `"${title}" will be put into a new world, which replaces the world you have open. Use Save World first if you want to keep this one.`;
    document.body.appendChild(back);
    const done = (v) => { back.remove(); resolve(v); };
    back.querySelector('[data-a="keep"]').addEventListener('click', () => done(false));
    back.querySelector('[data-a="go"]').addEventListener('click', () => done(true));
    back.querySelector('[data-a="keep"]').focus();
  });
}


// --- Pop-Up World ---------------------------------------------------------------------------------
//
// A Stages project may carry `world3d` (Stages/src/templates/learning/popup.js): Model Database models
// to stand beside the stage, each with a program in Basic Beginner. They arrive as ordinary
// `catalog-model` records, typed programs and all, so a student can open any of them and read it.
// Nothing about a record is new: the program is compiled here exactly as the Program panel compiles it.

const POPUP_GAP = 3; // feet between the stage and a model, and between two models on one side
const POPUP_SCALE = { small: 0.5, life: 1, huge: 2 };

export function world3dOf(projectText) {
  try {
    const list = JSON.parse(projectText)?.world3d;
    return Array.isArray(list) ? list.filter((m) => m && MODEL_BY_ID.has(m.model)).slice(0, 6) : [];
  } catch {
    return [];
  }
}

// The model's box in its own frame, whatever its root's scale (the arrival pop animates that).
// A model that moves its own parts (an air taxi's rotors, an orrery's planets) is measured part by part
// with each one's bounding SPHERE, which holds whatever angle the part has turned to.
function ownBox(object3D) {
  const box = new THREE.Box3();
  const part = new THREE.Box3();
  const sphere = new THREE.Sphere();
  const toRoot = new THREE.Matrix4();
  const loose = typeof object3D.userData?.tick?.update === 'function' || typeof object3D.userData?.tick === 'function';
  object3D.updateMatrixWorld(true);
  const inverse = object3D.matrixWorld.clone().invert();
  object3D.traverse((node) => {
    if (!(node.isMesh || node.isPoints || node.isLine) || !node.geometry?.attributes?.position) return;
    toRoot.multiplyMatrices(inverse, node.matrixWorld);
    if (loose) {
      if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
      sphere.copy(node.geometry.boundingSphere).applyMatrix4(toRoot);
      sphere.getBoundingBox(part);
    } else {
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      part.copy(node.geometry.boundingBox).applyMatrix4(toRoot);
    }
    box.union(part);
  });
  return box;
}

export async function placePopUpModels({ stage, world3d, layout, size, registry, worldStore, groundHeightAt }) {
  if (!world3d?.length) return 0;
  const fp = stageFootprint(layout, size);
  const [sx, , sz] = stage.transform.position;
  const yaw = stage.transform.rotation[1];
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const toWorld = (lx, lz) => [sx + lx * cos + lz * sin, sz - lx * sin + lz * cos];
  const k = POPUP_SCALE[size] ?? 1;
  // Each side fills outward: 'left' then 'left2'. A model in front of a standing set would block it.
  const edge = { left: fp.width / 2 + POPUP_GAP, right: fp.width / 2 + POPUP_GAP };
  const order = ['left', 'right', 'left2', 'right2'];
  const sorted = [...world3d].sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
  const taken = new Set([...registry.items.values()].map((i) => String(i.record?.objectName || '').toLowerCase()).filter(Boolean));
  let placed = 0;
  for (const m of sorted) {
    const entry = MODEL_BY_ID.get(m.model);
    const side = String(m.slot || '').startsWith('left') ? 'left' : 'right';
    const compiled = compile(m.program || '', 1);
    if (!compiled.ok) console.warn('[stages3d] Pop-Up World program did not compile', m.model, compiled.diagnostics);
    const name = String(m.name || '').trim();
    const record = {
      id: uuid(),
      kind: 'catalog-model',
      createdAt: Date.now(),
      model: entry.id,
      connections: [],
      transform: { position: [sx, groundHeightAt(sx, sz), sz], rotation: [0, yaw + (entry.yaw ?? 0), 0], scale: [1, 1, 1].map(() => (entry.scale ?? 1) * k) },
      homeFromRecord: true,
      ...(compiled.ok && compiled.blocks.length ? { program: compiled.blocks, programText: m.program, programLevel: 1, programMode: 'text' } : {}),
      ...(name && !taken.has(name.toLowerCase()) ? { objectName: name } : {}),
    };
    if (record.objectName) taken.add(name.toLowerCase());
    try {
      await worldStore.rehydrateOne(record);
    } catch (err) {
      console.warn('[stages3d] could not place', m.model, err);
      continue;
    }
    const object3D = registry.get(record.id)?.object3D;
    if (!object3D) continue;
    // Measured in the stage's frame (the model turned by its own catalogue yaw only), then stood with
    // its inner edge POPUP_GAP from the stage or from the model before it, its middle level with the
    // front of the stage.
    const box = ownBox(object3D);
    const scale = (entry.scale ?? 1) * k;
    const yo = entry.yaw ?? 0;
    const pts = [[box.min.x, box.min.z], [box.max.x, box.min.z], [box.min.x, box.max.z], [box.max.x, box.max.z]]
      .map(([x, z]) => [(x * Math.cos(yo) + z * Math.sin(yo)) * scale, (-x * Math.sin(yo) + z * Math.cos(yo)) * scale]);
    let minX = Math.min(...pts.map((p) => p[0]));
    let maxX = Math.max(...pts.map((p) => p[0]));
    let midZ = (Math.min(...pts.map((p) => p[1])) + Math.max(...pts.map((p) => p[1]))) / 2;
    // A model its program turns needs room for that: one spinning on the spot for its whole turning
    // circle (or an orrery's arms sweep across the edge of the stage), one that walks and turns round
    // for its width mirrored.
    if (/^\s*rotate\b/m.test(m.program || '')) {
      const r = /^\s*move forward\b/m.test(m.program || '')
        ? Math.max(Math.abs(minX), Math.abs(maxX))
        : Math.max(...pts.map(([x, z]) => Math.hypot(x, z)));
      minX = -r;
      maxX = r;
      if (!/^\s*move forward\b/m.test(m.program || '')) midZ = 0;
    }
    const lx = side === 'left' ? -edge.left - maxX : edge.right - minX;
    if (side === 'left') edge.left += (maxX - minX) + POPUP_GAP; else edge.right += (maxX - minX) + POPUP_GAP;
    const lz = fp.depth / 2 + 1 - midZ;
    const [wx, wz] = toWorld(lx, lz);
    object3D.position.set(wx, seatHeight(entry, object3D, wx, wz, object3D.rotation.y, groundHeightAt), wz);
    // Mutated in place: `go back to start` (homeFromRecord) reads this very record.
    record.transform.position = object3D.position.toArray();
    // The arrival pop may be animating the root from a rest pose taken at the old spot.
    rebaseRestPose(object3D, record.transform);
    // The program started when the model was built, at the stage's own spot, and `go back to start`
    // remembers where a program started: restarted here, its start is beside the stage, not in it.
    if (record.program) worldStore.programManager?.startFromRecord(record.id, record, object3D);
    await worldStore.saveObject(record);
    placed++;
  }
  return placed;
}
