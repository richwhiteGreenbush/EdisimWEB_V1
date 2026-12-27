// Getting round a world by its trail (per Rich, 2026-12-27). One call from each main.js, so the 3D app and
// HiFi cannot drift.
//
// A world has a trail when it holds `trail-stop` props (see `expandTrail` in worlds/kit.js). Then:
//   - a small control sits in the menu bar's empty middle: back, Map, next;
//   - Map opens the same picture that is painted on the board at the entrance, with a button on every stop;
//   - clicking a number on the board, or a numbered post, goes there too.
//
// The student is carried along the painted path rather than flown over it: it never goes through a wall,
// because the path does not, and they see the way they could have walked. With camera movement turned off
// in Settings it is a single cut. The trail is only records, so it saves, exports and shares with a world,
// and a student who deletes a post simply has one stop fewer.
import * as THREE from 'three';
import { EASE } from '../Motion.js';
import { cameraMovesOn } from '../Settings.js';
import { drawTrailMap, stopColor, whenFontReady } from './TrailMap.js';
import './trail.css';

const NEAR = 13; // feet: this close to a stop's viewing spot is being at that stop
const MAP_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#1e2a3a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l13-5v31L4 42z" fill="#8fe0b5"/><path d="M17 6l14 5v31l-14-5z" fill="#fff3d6"/><path d="M31 11l13-5v31l-13 5z" fill="#a3d0ff"/><path d="M9 32c4-8 9-2 13-9s8-5 13-9" fill="none" stroke="#e0455f" stroke-width="3.2" stroke-dasharray="4 5"/></g><circle cx="36" cy="14" r="5" fill="#e0455f" stroke="#1e2a3a" stroke-width="2.4"/></svg>';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function installTrail({ registry, objectMenu, cinema, player, menu }) {
  let stops = []; // [{ number, title, x, z, view }], in order; stop 0 is where the student came in
  let map = null; // the trail-map record's options
  let at = 0; // index into stops: the last one the student was at
  let signature = '';
  let panel = null;

  // --- the control in the bar -------------------------------------------------------------
  const pill = document.createElement('div');
  pill.id = 'trail-pill';
  pill.hidden = true;
  pill.innerHTML = `
    <button type="button" class="tp-step" data-trail="back" aria-label="Back one stop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12l8 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <button type="button" class="tp-map" data-trail="map">${MAP_ICON}<b>Map</b></button>
    <button type="button" class="tp-next" data-trail="next"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  menu.root.appendChild(pill);
  const [back, mapBtn, nextBtn] = pill.querySelectorAll('button');
  const nextName = nextBtn.querySelector('span');
  back.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  mapBtn.addEventListener('click', () => openMap());

  const step = (by) => go((at + by + stops.length) % stops.length);

  function label() {
    const next = stops[(at + 1) % stops.length];
    nextName.textContent = next.number ? `${next.number}. ${next.title}` : 'Back to the start';
    nextBtn.style.setProperty('--stop', next.number ? stopColor(next.number, next.color) : '#1e2a3a');
    nextBtn.setAttribute('aria-label', next.number ? `Go to stop ${next.number}, ${next.title}` : 'Go back to the start');
    back.disabled = at === 0;
  }

  // --- finding the trail ------------------------------------------------------------------
  // Read off the registry rather than pushed from the world loader: a stop can arrive with a world, a file,
  // a link or a duplicate, and leave by Clear or Remove, and there is no one place all of those pass.
  function refresh() {
    const found = [];
    let board = null;
    let sig = '';
    for (const [id, { record, object3D }] of registry.items) {
      if (record?.prop === 'trail-stop' && record.options?.view) {
        found.push({ ...record.options, x: object3D.position.x, z: object3D.position.z });
        sig += id;
      } else if (record?.prop === 'trail-map') {
        board = record.options; sig += id;
        if (board.quiet) found.push(...board.stops);
      }
    }
    if (sig !== signature) {
      signature = sig;
      map = board;
      found.sort((a, b) => a.number - b.number);
      const start = map?.you || [0, 0];
      const yaw = map?.yaw || 0;
      stops = found.length ? [{ number: 0, title: 'Start', x: start[0], z: start[1], view: [start[0], start[1], start[0] - Math.sin(yaw) * 20, start[1] - Math.cos(yaw) * 20] }, ...found] : [];
      at = 0;
      pill.hidden = !stops.length;
      if (!stops.length) closeMap();
      else label();
    }
    if (!stops.length || cinema.active) return;
    const { x, z } = player.camera.position;
    const far = (s) => Math.hypot(s.view[0] - x, s.view[1] - z);
    // Two stops can be closer together than NEAR. The one they are already at wins, or Next sends them back to
    // the first of the pair for ever.
    if (far(stops[at]) < NEAR) return;
    const here = stops.reduce((best, s, i) => (far(s) < NEAR && (best < 0 || far(s) < far(stops[best])) ? i : best), -1);
    if (here >= 0) { at = here; label(); }
  }
  setInterval(refresh, 400);

  // --- going there ------------------------------------------------------------------------
  function poseAt(stop) {
    const [x, z, lx, lz, ly = 4.6] = stop.view;
    const dist = Math.hypot(lx - x, lz - z) || 1;
    const rise = player.groundHeightAt(lx, lz) + ly - (player.groundHeightAt(x, z) + player.eyeHeight);
    return { x, z, yaw: Math.atan2(x - lx, z - lz), pitch: THREE.MathUtils.clamp(Math.atan2(rise, dist), -0.5, 0.42) };
  }

  // The way there: along the trail from the nearest place on it, or straight when that would be a detour.
  function routeTo(pose) {
    const { x, z } = player.camera.position;
    const straight = [[x, z], [pose.x, pose.z]];
    const path = map?.path;
    if (!path || path.length < 3) return straight;
    const nearest = (px, pz) => path.reduce((best, p, i) => { const d = Math.hypot(p[0] - px, p[1] - pz); return d < best.d ? { d, i } : best; }, { d: Infinity, i: 0 });
    const a = nearest(x, z), b = nearest(pose.x, pose.z);
    if (a.d > 45 || b.d > 12 || a.i === b.i) return straight;
    let between = a.i < b.i ? path.slice(a.i, b.i + 1) : path.slice(b.i, a.i + 1).reverse();
    // On a loop there are two ways round, and the last stop is next door to the start.
    const ends = Math.hypot(path[0][0] - path[path.length - 1][0], path[0][1] - path[path.length - 1][1]);
    if (ends < 8) {
      const [low, high] = a.i < b.i ? [a.i, b.i] : [b.i, a.i];
      const other = [...path.slice(high), ...path.slice(0, low + 1)]; // from the later one, over the join, to the earlier
      const long = (line) => line.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);
      if (long(other) < long(between)) between = a.i > b.i ? other : other.reverse();
    }
    // Not the ends: those are where the student is and where they are going, near enough.
    const route = [[x, z], ...between.slice(1, -1), [pose.x, pose.z]];
    return route.length > 2 ? route : straight;
  }

  function go(index) {
    const stop = stops[index];
    if (!stop) return;
    closeMap();
    objectMenu.close?.();
    if (cinema.vrView?.active) return void menu.toast('Come out of the headset view first.', { tone: 'error' });
    const pose = poseAt(stop);
    at = index;
    label();
    if (!cameraMovesOn()) {
      if (cinema.active) cinema.release({ restore: false });
      player.resetTo(pose);
      return;
    }
    cinema.take('Trail', trailRig(pose));
  }

  function trailRig(pose) {
    const camera = player.camera;
    const from = camera.position.clone();
    const fromQ = camera.quaternion.clone();
    const fromLift = from.y - player.groundHeightAt(from.x, from.z);
    const route = routeTo(pose);
    const curve = new THREE.CatmullRomCurve3(route.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const length = curve.getLength();
    const seconds = THREE.MathUtils.clamp(0.7 + length / 52, 0.7, 4);
    const toQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.pitch, pose.yaw, 0, 'YXZ'));
    const wayQ = new THREE.Quaternion();
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    const p = new THREE.Vector3(), ahead = new THREE.Vector3();
    let t = 0;
    return {
      chipLabel: 'Skip ›',
      easeIn: false,
      update(dt, ctx) {
        t += dt;
        const u = Math.min(1, t / seconds);
        const k = EASE.smooth(u);
        curve.getPointAt(k, p);
        // Down to head height, for a student who was flying; along the ground, for a hill in between.
        const lift = fromLift + (player.eyeHeight - fromLift) * Math.min(1, u * 2.5);
        ctx.camera.position.set(p.x, player.groundHeightAt(p.x, p.z) + lift, p.z);
        // Look well down the path while on the way, which is what keeps its bends from swinging the view,
        // then come round to the thing itself over the last stretch.
        curve.getPointAt(Math.min(1, k + Math.max(0.12, 26 / Math.max(length, 26))), ahead);
        if (ahead.distanceTo(p) > 3) wayQ.setFromEuler(euler.set(0, Math.atan2(p.x - ahead.x, p.z - ahead.z), 0, 'YXZ'));
        else wayQ.copy(toQ);
        const settle = EASE.smooth(THREE.MathUtils.clamp((u - 0.45) / 0.55, 0, 1));
        wayQ.slerp(toQ, length < 30 ? k : settle);
        const leave = EASE.smooth(Math.min(1, u / 0.35));
        ctx.camera.quaternion.slerpQuaternions(fromQ, wayQ, length < 30 ? k : leave);
        return u >= 1;
      },
      end() { cinema.returnPose = pose; },
    };
  }

  // --- the map ----------------------------------------------------------------------------
  function closeMap() {
    if (!panel) return;
    panel.remove();
    panel = null;
    if (!pill.hidden) mapBtn.focus({ preventScroll: true });
  }

  function openMap() {
    if (panel || !stops.length) return;
    menu.close?.();
    objectMenu.close?.();
    const title = map?.title || 'this world';
    // A world with a lot of stops has its names in a list beside the map, so the map can be taller than it is wide.
    const many = stops.length > 13, [W, H] = many ? [1080, 1240] : [1500, 900];
    panel = document.createElement('div');
    panel.className = `mb-veil tm-veil mb${many ? ' tm-many' : ''}`;
    panel.innerHTML = `
      <div class="mb-card tm-card" role="dialog" aria-modal="true" aria-label="Map of ${esc(title)}">
        <div class="tm-head"><h2>Map of ${esc(title)}</h2><button type="button" class="tm-close" aria-label="Close the map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></button></div>
        <div class="tm-map"><canvas width="${W}" height="${H}" aria-hidden="true"></canvas></div>
        <div class="tm-list">${stops.map((s, i) => `<button type="button" data-stop="${i}" style="--stop:${s.number ? stopColor(s.number, s.color) : '#1e2a3a'}"><i>${s.number || '★'}</i><span>${esc(s.title)}</span></button>`).join('')}</div>
      </div>`;
    const canvas = panel.querySelector('canvas');
    const holder = panel.querySelector('.tm-map');
    const draw = () => {
      const { x, z } = player.camera.position;
      const { spots } = drawTrailMap(canvas.getContext('2d'), W, H, {
        ...map, title: '', hint: false, stops: stops.slice(1), you: [x, z], heading: player.yaw,
      });
      holder.querySelectorAll('button').forEach((b) => b.remove());
      for (const spot of spots) {
        const i = stops.findIndex((s) => s.number === spot.number);
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.stop = i;
        b.tabIndex = -1; // the list under the map is the keyboard's way in
        b.setAttribute('aria-label', stops[i].title);
        Object.assign(b.style, { left: `${spot.u * 100}%`, top: `${spot.v * 100}%` });
        holder.append(b);
      }
    };
    draw();
    whenFontReady(() => panel && draw());
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-stop]');
      if (b) go(Number(b.dataset.stop));
      else if (e.target === panel || e.target.closest('.tm-close')) closeMap();
    });
    document.body.append(panel);
    panel.querySelector('.tm-close').focus({ preventScroll: true });
  }

  window.addEventListener('keydown', (e) => {
    if (!panel) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); closeMap(); return; }
    if (e.key === 'Tab') {
      const all = [...panel.querySelectorAll('button')].filter((b) => b.tabIndex >= 0);
      const first = all[0], last = all[all.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }, true);

  // --- clicking the board and the posts ---------------------------------------------------
  objectMenu.onTrailClick = (root, hit) => {
    if (root.userData.trailMap) {
      const info = hit.object.userData.trailSpots;
      if (info && hit.uv) {
        const u = hit.uv.x, v = 1 - hit.uv.y;
        const near = info.spots
          .map((s) => ({ s, d: Math.hypot(s.u - u, (s.v - v) * info.aspect) }))
          .sort((a, b) => a.d - b.d)[0];
        if (near && near.d < info.radius * 2) {
          const i = stops.findIndex((s) => s.number === near.s.number);
          if (i >= 0) return go(i);
        }
      }
      return openMap();
    }
    const i = stops.findIndex((s) => s.number === root.userData.trailStop.number);
    if (i < 0) return undefined;
    const { x, z } = player.camera.position;
    const here = i === at && Math.hypot(stops[i].view[0] - x, stops[i].view[1] - z) < NEAR;
    return go(here ? (i + 1) % stops.length : i);
  };

  return { go, step, routeTo, openMap, closeMap, refresh, get stops() { return stops; }, get at() { return at; } };
}
