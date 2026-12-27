// See a preset world the way a student does, on one contact sheet, with what it costs to draw.
//
//   npx vite --port 5199                                  the app's dev server, in another terminal
//   node tools/world-sheet.mjs park,moon                  scratch/worlds/<key>.jpg for each
//   node tools/world-sheet.mjs park --tag before          scratch/worlds/before-park.jpg
//   node tools/world-sheet.mjs park --at x,z,lookX,lookZ[,eye[,lookY]] --name pond     one view, full size
//   node tools/world-sheet.mjs park --stops               one view at each trail stop's own viewpoint
//
// The sheet is the arrival, a plan from straight above, a look back over the shoulder, and the
// biggest things in the world from a student's height. LOOK at it: an overlap sweep passes a tree
// standing in front of a sign.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP_URL = process.env.APP_URL || 'http://localhost:5199/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const argv = process.argv.slice(2);
const opt = (name, fallback) => { const i = argv.indexOf(`--${name}`); return i < 0 ? fallback : argv[i + 1]; };
const keys = argv[0].split(',');
const tag = opt('tag', '');
const at = opt('at', null)?.split(',').map(Number);
const OUT = resolve(ROOT, process.env.OUT || 'scratch/worlds');
mkdirSync(OUT, { recursive: true });

const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const W = 1024, H = 576;
const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text().slice(0, 300)); });
await page.goto(APP_URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__debug?.registry?.count > 0, null, { timeout: 90000 });
for (let last = -1, same = 0; same < 3;) {
  await page.waitForTimeout(400);
  const n = await page.evaluate(() => window.__debug.registry.count);
  same = n === last ? same + 1 : 0; last = n;
}

for (const key of keys) {
  errors.length = 0;
  const t0 = Date.now();
  await page.evaluate((k) => { const d = window.__debug; d.cinema?.release?.(); document.querySelector('#toast-host').innerHTML = ''; d.menuActions.loadPreset(k); }, key);
  await page.waitForFunction(() => /is ready/.test(document.querySelector('#toast-host')?.textContent || ''), null, { timeout: 60000 });
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(2500);
  if (await page.evaluate(() => !window.__debug.renderer)) { console.log('HiFi has no three.js renderer to photograph from here: use tools/world-sheet-hifi.mjs'); process.exit(1); }
  const result = await page.evaluate(async ({ at, stops }) => {
    const d = window.__debug; const { THREE } = d;
    d.cinema?.release?.();
    const cam = d.camera; const shots = [];
    const grab = (label) => {
      cam.updateMatrixWorld(true);
      d.renderer.info.autoReset = false; d.renderer.info.reset();
      d.renderer.render(d.scene, cam);
      const { calls, triangles } = d.renderer.info.render; d.renderer.info.autoReset = true;
      shots.push({ label, calls, triangles, url: d.renderer.domElement.toDataURL('image/jpeg', 0.82) });
    };
    const ground = (x, z) => d.player.groundHeightAt(x, z);
    const stand = (x, z, tx, tz, eye = 5, ty = null) => {
      cam.position.set(x, ground(x, z) + eye, z);
      cam.up.set(0, 1, 0);
      cam.lookAt(tx, ty ?? ground(tx, tz) + eye * 0.9, tz);
    };
    // The spawn, straight from the player.
    d.player.update(0);
    const spawn = { x: d.player.camera.position.x, z: d.player.camera.position.z, yaw: d.player.yaw };
    const things = [];
    for (const it of d.registry.items.values()) {
      const r = it.record; if (!r || r.kind === 'world-theme') continue;
      const box = new THREE.Box3().setFromObject(it.object3D); if (box.isEmpty()) continue;
      const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      things.push({ name: r.prop || r.model || r.kind, r, size, c });
    }
    if (at) { stand(...at.slice(0, 4), at[4] || 5, at[5] ?? null); grab('at'); }
    else if (stops) {
      grab('Arrival');
      d.trail.refresh();
      for (const { number, title, view: v } of d.trail.stops.slice(1)) { stand(v[0], v[1], v[2], v[3], 5, ground(v[2], v[3]) + (v[4] ?? 4.6)); grab(`${number} ${title}`); }
    } else {
      grab('Arrival');
      const fog = d.scene.fog; d.scene.fog = null;
      const hidden = []; // whatever hangs over the plan
      for (const it of d.registry.items.values()) {
        const b = new THREE.Box3().setFromObject(it.object3D);
        if (b.min.y > 24 && b.max.x - b.min.x > 60) { hidden.push(it.object3D); it.object3D.visible = false; }
      }
      const solid = things.filter((t) => t.size.x < 160 && t.size.z < 160 && Math.hypot(t.c.x, t.c.z) < 200);
      const x0 = Math.min(...solid.map((t) => t.c.x)) - 12, x1 = Math.max(...solid.map((t) => t.c.x)) + 12;
      const z0 = Math.min(...solid.map((t) => t.c.z)) - 12, z1 = Math.max(...solid.map((t) => t.c.z)) + 12;
      const ortho = new THREE.PerspectiveCamera(20, cam.aspect, 10, 4000);
      const span = Math.max((x1 - x0) / cam.aspect, z1 - z0);
      ortho.position.set((x0 + x1) / 2, span / 2 / Math.tan(THREE.MathUtils.degToRad(10)), (z0 + z1) / 2 + 0.01);
      ortho.up.set(0, 0, -1); ortho.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2); ortho.updateMatrixWorld(true);
      d.renderer.render(d.scene, ortho);
      shots.push({ label: `Plan ${Math.round(x1 - x0)} x ${Math.round(z1 - z0)} ft`, url: d.renderer.domElement.toDataURL('image/jpeg', 0.85) });
      d.scene.fog = fog; hidden.forEach((o) => { o.visible = true; });
      const fx = -Math.sin(spawn.yaw), fz = -Math.cos(spawn.yaw);
      stand(spawn.x, spawn.z, spawn.x - fx * 30, spawn.z - fz * 30); grab('Behind you');
      // The biggest things, spread out: each from its spawn side, far enough to fit.
      const skip = /tree|conifer|path|patch|placard|theme|spawn|mountain|sky|shaft|surface|snow|crater|rocks|tracks|clump|orb|browser|kiosk|garden|smoke|horizon|trail-/;
      const big = things.filter((t) => !skip.test(t.name) && Math.max(t.size.x, t.size.y, t.size.z) < 130 && t.size.y > 2)
        .map((t) => ({ ...t, score: t.size.x * t.size.y + t.size.z * t.size.y })).sort((a, b) => b.score - a.score);
      const picked = [];
      while (picked.length < 9 && big.length) {
        big.sort((a, b) => {
          const s = (t) => t.score ** 0.35 * Math.min(60, ...picked.map((p) => Math.hypot(p.c.x - t.c.x, p.c.z - t.c.z)));
          return s(b) - s(a);
        });
        picked.push(big.shift());
      }
      for (const t of picked) {
        const w = Math.max(t.size.x, t.size.z); const dist = Math.max(8, Math.max(w * 0.62, t.size.y * 0.95) + Math.min(w, 20) * 0.5 + 3);
        const ang = Math.atan2(spawn.x - t.c.x, spawn.z - t.c.z);
        stand(t.c.x + Math.sin(ang) * dist, t.c.z + Math.cos(ang) * dist, t.c.x, t.c.z, 5, Math.max(t.c.y * 0.8, 3)); grab(t.name);
      }
    }
    let geometry = 0, meshes = 0, transparent = 0, lights = 0;
    d.scene.traverse((o) => { if (o.isLight && o.isPointLight) lights++; if (!o.isMesh) return; meshes++; const g = o.geometry; geometry += (g.index ? g.index.count : g.attributes.position?.count || 0) / 3; const m = [].concat(o.material)[0]; if (m?.transparent) transparent++; });
    return { shots, records: d.registry.count, geometry, meshes, transparent, lights, textures: d.renderer.info.memory.textures };
  }, { at, stops: argv.includes('--stops') });
  const name = [tag, key, opt('name', argv.includes('--stops') ? 'stops' : '')].filter(Boolean).join('-');
  if (at) writeFileSync(resolve(OUT, `${name}.jpg`), Buffer.from(result.shots[0].url.split(',')[1], 'base64'));
  else {
    const sheet = await browser.newPage({ viewport: { width: 1560, height: 400 } });
    await sheet.setContent(`<body style="margin:0;background:#222;color:#fff;font:600 15px system-ui"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px">${result.shots.map((s) => `<div style="position:relative"><img style="width:100%;display:block" src="${s.url}"><span style="position:absolute;left:5px;top:5px;background:#000a;padding:2px 7px;border-radius:5px">${s.label}</span></div>`).join('')}</div>`);
    await sheet.screenshot({ path: resolve(OUT, `${name}.jpg`), type: 'jpeg', quality: 78, fullPage: true });
    await sheet.close();
  }
  const worst = result.shots.filter((s) => s.calls).sort((a, b) => b.triangles - a.triangles)[0];
  const calls = Math.max(...result.shots.map((s) => s.calls || 0));
  console.log(`${key}: ${result.records} records, up to ${calls} calls, ${Math.round(worst.triangles / 1000)}k drawn at worst (${worst.label}), ${Math.round(result.geometry / 1000)}k geometry, ${result.meshes} meshes, ${result.transparent} transparent, ${result.lights} point lights, ${result.textures} textures, load ${loadMs}ms${errors.length ? `\n   ERRORS: ${[...new Set(errors)].slice(0, 6).join(' | ')}` : ''}`);
}
await browser.close();
