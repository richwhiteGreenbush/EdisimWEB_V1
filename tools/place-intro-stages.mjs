// Chooses where each world's intro stage stands (src/stages3d/intros.js INTRO_SPOTS), by loading the
// world in the real app and scoring spots near the spawn against its real meshes. Needs the main
// app's dev server on 5173.
//
//   node tools/place-intro-stages.mjs [--only park,moon]          # prints the INTRO_SPOTS table
//   node tools/place-intro-stages.mjs --shots dir [--only ...]    # photographs each arrival WITH the
//                                                                  # intro standing (after the table is in)
//
// A spot is REJECTED if the stage would stand in or against anything (eight horizontal probes at three
// heights, plus every object's box that the student is not standing inside), on ground that tilts more
// than a few inches across it, outside the 16:9 arrival frame, or hidden from the spawn. Of the rest,
// the cheapest is what the stage would HIDE: rays through its silhouette find what is behind it, and a
// board, sign, placard or web panel costs most, any other object some, open ground and sky nothing.
// It also prefers about 30 degrees off the sightline (seen at once, clear of the view the world was
// composed round) at about 14 ft, keeps the whole stage inside 42 degrees either side (a 3:2 Chromebook
// screen sees about 46), and never stands closer than 10.5 ft, where a 6 ft stage looms.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const shotsAt = args.indexOf('--shots');
const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1]) : null;
const APP = process.env.APP_URL || 'http://localhost:5173/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(APP, { waitUntil: 'load' });
await page.waitForFunction(() => window.__debug?.registry?.count > 0, null, { timeout: 60000 });
await page.waitForTimeout(1000);

const keys = await page.evaluate(async () => {
  const { PRESET_WORLDS } = await import('/src/WorldPresets.js');
  return Object.keys(PRESET_WORLDS);
});

const BOARDS = ['welcome-board', 'activity-board', 'tutorial-board', 'standing-sign', 'info-placard', 'block-board', 'code-board', 'browser-kiosk', 'world-portal', 'organelle-tag', 'chalk-blackboard', 'species-board'];
const table = {};
if (shots) mkdirSync(shots, { recursive: true });

for (const key of keys) {
  if (only.length && !only.includes(key)) continue;
  const res = await page.evaluate(async ([key, BOARDS, wantShot]) => {
    const d = window.__debug;
    const T = d.THREE;
    // The spawn comes from the layout itself: the camera is still flying in at this point.
    const { PRESET_WORLDS } = await import('/src/WorldPresets.js');
    const sp = PRESET_WORLDS[key].build().spawn || {};
    const spawn = { x: sp.x || 0, z: sp.z || 0, yaw: sp.yaw || 0 };
    // loadPreset does not wait for the world; its "is ready" toast is the signal that it has finished.
    const label = PRESET_WORLDS[key].label;
    document.querySelectorAll('.toast, #toast-host > *').forEach((t) => t.remove());
    d.menuActions.loadPreset(key);
    for (let i = 0; i < 200; i++) {
      await new Promise((r) => setTimeout(r, 100));
      if ([...document.querySelectorAll('#toast-host *')].some((t) => t.textContent.includes(`${label} is ready`))) break;
    }
    await new Promise((r) => setTimeout(r, 400));
    d.cinema.release?.();
    d.player.resetTo({ x: spawn.x, z: spawn.z, yaw: spawn.yaw });
    d.camera.updateMatrixWorld();
    const eye = d.camera.position.clone();
    const g = (x, z) => d.player.groundHeightAt(x, z);
    if (wantShot) {
      // Let the stage build and play a moment, then photograph what the student sees on arrival.
      await new Promise((r) => setTimeout(r, 2500));
      return { spawn };
    }
    const roots = d.registry.getRootObjects().filter((o) => !o.userData.stagesProject);
    const meshes = [];
    // Solid things only: an additive light shaft or a faint veil neither blocks a stage nor hides it.
    const solid = (m) => (Array.isArray(m) ? m : [m]).some((x) => x && x.blending !== T.AdditiveBlending && !(x.transparent && x.opacity < 0.6));
    for (const o of roots) o.traverse((n) => { if (n.isMesh && n.visible && solid(n.material)) meshes.push(n); });
    const rc = new T.Raycaster();
    const hit = (from, dir, far) => {
      rc.set(from, dir); rc.far = far;
      const h = rc.intersectObjects(meshes, false);
      return h[0] || null;
    };
    const rootOf = (obj) => { let n = obj; while (n && !roots.includes(n)) n = n.parent; return n; };
    const importance = (root) => {
      if (!root) return 0;
      const item = d.registry.get(d.registry.resolveRoot(root));
      const r = item?.record;
      if (!r) return 1;
      if (r.kind === 'web-browser' || BOARDS.includes(r.prop)) return 6;
      return 1.5;
    };
    const boxes = [];
    for (const o of roots) {
      const b = new T.Box3().setFromObject(o);
      if (b.isEmpty()) continue;
      const sx = b.max.x - b.min.x;
      const sz = b.max.z - b.min.z;
      if (b.max.y - b.min.y < 0.8 || Math.max(sx, sz) > 120) continue;
      if (eye.x > b.min.x && eye.x < b.max.x && eye.z > b.min.z && eye.z < b.max.z) continue; // the room you stand in
      if (b.min.y > g((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2) + 8.5) continue; // well overhead
      boxes.push(b);
    }
    const W = 6.4; // the small stage, frame included
    const H = 7.7;
    const R = 3.6;
    let best = null;
    const tried = [];
    const why = { frame: 0, slope: 0, box: 0, probe: 0, hidden: 0 };
    for (let th = -52; th <= 52; th += 3) {
      for (let dist = 10.5; dist <= 22.5; dist += 1.5) {
        const a = spawn.yaw + (th * Math.PI) / 180;
        const x = spawn.x - Math.sin(a) * dist;
        const z = spawn.z - Math.cos(a) * dist;
        const half = (Math.atan(W / 2 / dist) * 180) / Math.PI;
        if (Math.abs(th) + half > 42 || Math.abs(th) < 15) { why.frame++; continue; }
        let y0 = g(x, z);
        // Level ground under it.
        const hs = [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].map(([dx, dz]) => g(x + dx, z + dz));
        if (Math.max(...hs) - Math.min(...hs) > 0.8) { why.slope++; continue; }
        // Standing in or against anything.
        // Anything standing on the footprint: rays straight down over it, mesh-accurate (a bounding box
        // would call a whole camp or a whole reef "in the way").
        let clash = false;
        const lifts = [];
        const aim = new T.Vector3(x - eye.x, 0, z - eye.z).normalize();
        const across = new T.Vector3(-aim.z, 0, aim.x);
        for (const u of [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]) {
          for (const v of [-0.9, 0, 0.9]) {
            const px = x + across.x * u * (W + 1) + aim.x * v;
            const pz = z + across.z * u * (W + 1) + aim.z * v;
            const h = hit(new T.Vector3(px, y0 + H + 1, pz), new T.Vector3(0, -1, 0), H + 1);
            // A low level surface (a sidewalk, a plaza, a deck) is somewhere to stand; anything taller is in the way.
            const up = h ? h.point.y - g(px, pz) : 0;
            if (up > 0.8) clash = true;
            lifts.push(Math.max(0, up < 0.25 ? 0 : up));
          }
        }
        if (!clash && Math.max(...lifts) - Math.min(...lifts) > 0.35) clash = true; // half on, half off a slab
        if (clash) { why.box++; continue; }
        const lift = Math.max(...lifts);
        const ground = y0;
        y0 += lift;
        for (const hgt of [0.8, 3.5, 6.5]) {
          for (let k = 0; k < 8 && !clash; k++) {
            const ang = (k / 8) * Math.PI * 2;
            if (hit(new T.Vector3(x, y0 + hgt, z), new T.Vector3(Math.sin(ang), 0, Math.cos(ang)), R)) clash = true;
          }
        }
        if (clash) { why.probe++; continue; }
        // Seen from the spawn, and what it would hide.
        const toward = new T.Vector3(x - eye.x, 0, z - eye.z).normalize();
        const side = new T.Vector3(-toward.z, 0, toward.x);
        let blocked = 0;
        let cost = 0;
        let n = 0;
        for (const u of [-0.45, -0.15, 0.15, 0.45]) {
          for (const v of [0.12, 0.35, 0.6, 0.85]) {
            const p = new T.Vector3(x, y0 + v * H, z).addScaledVector(side, u * W);
            const dir = p.clone().sub(eye);
            const len = dir.length();
            dir.normalize();
            const h = hit(eye, dir, 260);
            n++;
            if (h && h.distance < len - 1.2) { blocked++; continue; }
            const beyond = h && h.distance >= len - 1.2 ? h : null;
            if (beyond) cost += importance(rootOf(beyond.object)) * (1 + Math.max(0, 40 - beyond.distance) / 40);
          }
        }
        if (blocked > 1) { why.hidden++; continue; }
        const score = cost + blocked * 4 + 0.15 * Math.abs(Math.abs(th) - 30) + 0.5 * Math.abs(dist - 14);
        tried.push(score);
        if (!best || score < best.score) best = { x: +x.toFixed(1), z: +z.toFixed(1), y: lift > 0 ? +y0.toFixed(2) : null, th, dist, score: +score.toFixed(2), cost: +cost.toFixed(1), blocked };
      }
    }
    return { spawn, best, options: tried.length, why };
  }, [key, BOARDS, !!shots]);
  if (shots) {
    await page.screenshot({ path: resolve(shots, `${key}.jpg`), quality: 70, type: 'jpeg' });
    console.log(`shot  ${key}`);
    continue;
  }
  if (!res.best) { console.log(`NONE  ${key}: no spot passed ${JSON.stringify(res.why)}`); continue; }
  table[key] = res.best.y == null ? [res.best.x, res.best.z] : [res.best.x, res.best.z, res.best.y];
  console.log(`ok    ${key.padEnd(15)} ${res.best.th > 0 ? 'left ' : 'right'} ${String(Math.abs(res.best.th)).padStart(2)} deg ${String(res.best.dist).padStart(4)} ft  hides ${res.best.cost}  (${res.options} spots passed)`);
}
if (!shots) {
  console.log('\nexport const INTRO_SPOTS = {');
  for (const [k, v] of Object.entries(table)) console.log(`  ${k}: [${v.join(', ')}],`);
  console.log('};');
}
if (errors.length) console.log('page errors:', errors.slice(0, 5));
await browser.close();
