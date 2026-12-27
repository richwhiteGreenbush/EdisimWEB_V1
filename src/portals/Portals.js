// Walking through a portal into another world (per Rich, 2026-12-27). One call from each main.js, so the 3D
// app and HiFi cannot drift.
//
// A gate is any record whose object carries `userData.portalGate` (props/pavilion/Portal.js). Every frame the
// student's own position is put into each gate's frame, and crossing its plane inside the opening is going
// through it. So it works for the arrow keys, the touch pad, a headset's thumbstick and flying alike, with
// nothing told about it. Being CARRIED does not count: Next on the trail, Zoom To and a ride all pass near
// gates, and none of them is the student choosing to go through one.
//
// GOING THROUGH REPLACES THE WORLD AND THERE IS NO UNDO, so a student who has built something is asked first,
// as the World Database asks. One who has only walked around goes straight through.
//
// Coming back to the Pavilion they step out of the portal they went in by, not at the front gate.
import * as THREE from 'three';
import { EASE } from '../Motion.js';
import { cameraMovesOn, reducedMotion } from '../Settings.js';
import './portals.css';

export const HUB_WORLD = 'pavilion';
const OUT = 15; // feet in front of the portal they step out of

/** Where to stand a student who has come out of the gate to `from`, or null if this world has no such gate. */
export function doorwaySpawn(records, from) {
  if (!from) return null;
  const door = records.find((r) => r.prop === 'walk-portal' && r.options?.world === from);
  if (!door) return null;
  const [x, , z] = door.transform.position, turn = door.transform.rotation[1];
  return { x: x + Math.sin(turn) * OUT, z: z + Math.cos(turn) * OUT, yaw: turn + Math.PI };
}

export function installPortals({ registry, player, cinema, menu, worldStore, saveWorld, travel, openWorlds }) {
  const camera = player.camera;
  const last = new Map(); // gate object -> which side of it the student was on
  const p = new THREE.Vector3(), inv = new THREE.Matrix4();
  let gates = [], count = -1, busy = false, where = null;

  function find() {
    gates = [...registry.items.values()].filter((i) => i.object3D.userData.portalGate).map((i) => i.object3D);
    for (const g of last.keys()) if (!gates.includes(g)) last.delete(g);
  }

  function tick() {
    if (registry.count !== count) { count = registry.count; find(); }
    if (!gates.length || busy) return;
    const walking = !cinema.active || cinema.rigName === 'Fly';
    // A jump (a new world, a photo put back, Zoom To's cut) is not a step, however many gates it crosses.
    const jumped = where && where.distanceTo(camera.position) > 6;
    (where ||= new THREE.Vector3()).copy(camera.position);
    for (const gate of gates) {
      const { half, height } = gate.userData.portalGate;
      gate.updateMatrixWorld();
      p.copy(camera.position).applyMatrix4(inv.copy(gate.matrixWorld).invert());
      const side = p.z >= 0 ? 1 : -1, before = last.get(gate);
      last.set(gate, side);
      if (!before || before === side || jumped || !walking) continue;
      if (Math.abs(p.x) < half && p.y > 0 && p.y < height) { enter(gate, { onFoot: true }); return; }
    }
  }

  const back = (gate, feet = 5) => {
    const turn = gate.rotation.y;
    last.clear();
    player.resetTo({ x: gate.position.x + Math.sin(turn) * feet, z: gate.position.z + Math.cos(turn) * feet, yaw: turn });
    (where ||= new THREE.Vector3()).copy(camera.position);
  };

  // `gate` is the object. By a click the student is carried up to it and through; on foot they are already there.
  async function enter(gate, { onFoot = false } = {}) {
    if (busy) return;
    const info = gate.userData.portalGate;
    busy = true;
    player.keys.clear();
    try {
      if (cinema.active) cinema.release({ restore: false });
      if (info.world === '@worlds') {
        back(gate, 11);
        openWorlds();
        return;
      }
      if (worldStore.hasChanges && worldStore.persistent !== false && !(await menu.askLeave({ to: info.title, save: saveWorld }))) {
        back(gate, 11);
        return;
      }
      if (!onFoot && cameraMovesOn()) await walkUp(gate);
      await go(info);
    } finally {
      busy = false;
    }
  }

  // Up to the arch and into the light, looking where they are going.
  function walkUp(gate) {
    return new Promise((done) => {
      const from = camera.position.clone(), fromQ = camera.quaternion.clone();
      const { x, z } = gate.position;
      const to = new THREE.Vector3(x, player.groundHeightAt(x, z) + player.eyeHeight, z);
      const look = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(from.x - x, from.z - z), 0, 'YXZ'));
      const seconds = THREE.MathUtils.clamp(from.distanceTo(to) / 34, 0.6, 1.6);
      let t = 0;
      const took = cinema.take('Portal', {
        chipLabel: 'Skip ›',
        easeIn: false,
        update(dt, ctx) {
          t += dt;
          const u = Math.min(1, t / seconds);
          ctx.camera.position.lerpVectors(from, to, EASE.smooth(u));
          ctx.camera.quaternion.slerpQuaternions(fromQ, look, EASE.smooth(Math.min(1, u * 2)));
          return u >= 1;
        },
        end() { cinema.returnPose = { x: camera.position.x, z: camera.position.z, yaw: Math.atan2(from.x - x, from.z - z) }; done(); },
      });
      if (!took) done();
    });
  }

  async function go(info) {
    const { world, title, accent, picture, from } = info;
    const veil = document.createElement('div');
    veil.id = 'portal-veil';
    veil.style.setProperty('--glow', accent);
    veil.setAttribute('role', 'status');
    veil.innerHTML = '<i></i><p><span>Off to</span><b></b></p>';
    veil.querySelector('b').textContent = title.replace(/^the /i, 'the ');
    veil.querySelector('i').style.backgroundImage = `url("portals/${encodeURIComponent(picture)}.jpg")`;
    if (reducedMotion()) veil.classList.add('still');
    document.body.append(veil);
    // Building a world holds the main thread, so let the light fill the screen before it starts.
    await new Promise((r) => { setTimeout(r, reducedMotion() ? 60 : 420); });
    await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 120); });
    try {
      await travel(world, { from });
    } finally {
      last.clear();
      where = null;
      veil.classList.add('gone');
      setTimeout(() => veil.remove(), 520);
    }
  }

  return { tick, enter, get gates() { return gates; }, get busy() { return busy; } };
}
