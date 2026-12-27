// Can a student find their way round these worlds? Checked in the real app, against what is really built.
//
//   npx vite --port 5199                              the app's dev server, in another terminal
//   node tools/check-worlds.mjs park,moon             a few worlds (about 5 seconds each)
//   node tools/check-worlds.mjs all                   every preset with a trail
//   APP_URL=http://localhost:5183/ node ...           the same in HiFi
//
// For each world: the arrival is open; the trail runs through nothing solid; from every stop the student
// can see its number, and what they came to see is not behind something else; every board can be read from
// in front of it; and it costs what an i5/i7 Chromebook can draw. ✗ is a fault, ! is worth a look.
// It cannot tell you whether the world is any good: `world-sheet.mjs <key> --stops` is for that.
import { resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const APP_URL = process.env.APP_URL || 'http://localhost:5199/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
let keys = process.argv[2]?.split(',') || [];
const all = keys[0] === 'all';
if (all) keys = Object.keys((await import(pathToFileURL(resolve(ROOT, 'src/WorldPresets.js')).href)).PRESET_WORLDS);
if (!keys.length) { console.log('Which worlds? node tools/check-worlds.mjs park,moon'); process.exit(1); }

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|Refused to display/.test(m.text())) errors.push(m.text().slice(0, 300)); });
await page.goto(APP_URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__debug?.registry?.count > 0, null, { timeout: 90000 });
await page.waitForTimeout(2500);

let failed = 0;
for (const key of keys) {
  errors.length = 0;
  await page.evaluate((k) => { const d = window.__debug; d.cinema?.release?.(); document.querySelector('#toast-host').innerHTML = ''; d.menuActions.loadPreset(k); }, key);
  await page.waitForFunction(() => /is ready/.test(document.querySelector('#toast-host')?.textContent || ''), null, { timeout: 60000 });
  await page.waitForTimeout(1800);
  const { bad, look, info } = await page.evaluate(() => {
    const d = window.__debug; const { THREE } = d;
    d.cinema?.release?.(); d.trail?.refresh();
    const bad = [], look = [];
    const cam = d.camera;
    const items = [...d.registry.items.values()].filter((i) => i.record && i.record.kind !== 'world-theme');
    d.scene.updateMatrixWorld(true);
    const name = (i) => i.record.prop || i.record.model || i.record.kind;
    const stops = items.filter((i) => i.record.prop === 'trail-stop').sort((a, b) => a.record.options.number - b.record.options.number);
    const map = items.find((i) => i.record.prop === 'trail-map');
    const ray = new THREE.Raycaster(); ray.camera = cam;
    const roots = items.filter((i) => i.record.prop !== 'trail-path').map((i) => i.object3D);
    const boxes = new Map(items.map((i) => [i, new THREE.Box3().setFromObject(i.object3D)]));
    const near = (from, to, pad = 0.5) => { // only what the segment could touch: a big world is a million triangles
      const seg = new THREE.Box3().setFromPoints([from, to]).expandByScalar(pad);
      return items.filter((i) => i.record.prop !== 'trail-path' && boxes.get(i).intersectsBox(seg)).map((i) => i.object3D);
    };
    const first = (from, to, skip = null) => {
      const dir = to.clone().sub(from); const len = dir.length();
      ray.set(from, dir.normalize()); ray.near = 0; ray.far = len;
      const hits = ray.intersectObjects(near(from, to), true).filter((h) => h.object.visible && !(h.object.material?.transparent && h.object.material.opacity < 0.6) && !h.object.isPoints && !h.object.isSprite);
      for (const h of hits) { const id = d.registry.resolveRoot(h.object); const it = d.registry.get(id); if (it && it !== skip) return { it, name: name(it), d: h.distance }; }
      return null;
    };
    const g = (x, z) => d.player.groundHeightAt(x, z);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // Arrival: nothing within 16ft across the middle of the first view.
    const you = map?.record.options.you || [cam.position.x, cam.position.z];
    const yaw = map?.record.options.yaw ?? d.player.yaw;
    const eye = V(you[0], g(...you) + 5, you[1]);
    const inWay = {};
    for (let a = -14; a <= 14; a += 3.5) for (const e of [-6, 0, 6]) {
      const y2 = yaw - (a * Math.PI) / 180; const r = 60;
      const h = first(eye, V(eye.x - Math.sin(y2) * r, eye.y + Math.tan((e * Math.PI) / 180) * r, eye.z - Math.cos(y2) * r));
      if (h) (inWay[h.name] ||= []).push(h.d);
    }
    for (const [n, ds] of Object.entries(inWay)) if (Math.min(...ds) < 16) bad.push(`arrival: ${n} is ${Math.min(...ds).toFixed(0)}ft in front of the student (${ds.length} of 27 rays)`);

    const quiet = !!map?.record.options.quiet; // Turkle Street: the Map control and nothing standing in the world
    if (!stops.length && !quiet) bad.push('no trail');
    if (stops.length && (stops.length < 4 || stops.length > 10)) look.push(`${stops.length} stops (4 to 10 is what a map can show)`);
    if (stops.length && !map) bad.push('no map board');
    if (map && !quiet) { const h = first(eye, map.object3D.localToWorld(V(0, 4.7, -0.1))); if (h?.name !== 'trail-map') bad.push(`the map board is behind ${h?.name || 'nothing, or off the ground'}`); }

    // The path.
    const path = map?.record.options.path || [];
    const hitsOnPath = new Map();
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1], [bx, bz] = path[i];
      const l = Math.hypot(bx - ax, bz - az) || 1; const nx = -(bz - az) / l, nz = (bx - ax) / l;
      for (const o of [-1.4, 0, 1.4]) for (const h of [2.6, 5]) {
        const hit = first(V(ax + nx * o, g(ax, az) + h, az + nz * o), V(bx + nx * o, g(bx, bz) + h, bz + nz * o));
        if (hit) { const k = `${hit.name}`; if (!hitsOnPath.has(k)) hitsOnPath.set(k, `${k} near ${ax.toFixed(0)},${az.toFixed(0)}`); }
      }
    }
    for (const t of hitsOnPath.values()) bad.push(`the trail runs into ${t}`);
    const far = path.find((p) => Math.hypot(...p) > 190); if (far) bad.push(`the trail leaves the world at ${far}`);

    // Next, pressed all the way round. Two stops too close together once sent a student back to the first for ever.
    if (d.trail?.stops.length) {
      const n = d.trail.stops.length; const land = () => { d.cinema.release(); d.trail.refresh(); };
      d.trail.go(0); land();
      for (let i = 1; i < n; i++) { d.trail.step(1); land(); if (d.trail.at !== i) { bad.push(`Next sticks at stop ${d.trail.at} on the way to ${i}`); break; } }
      d.trail.go(0); land();
    }

    // The stops, and what the first view costs.
    const cost = [];
    if (map) {
      cam.position.copy(eye); cam.rotation.set(0, yaw, 0, 'YXZ'); cam.updateMatrixWorld(true);
      d.renderer.info.autoReset = false; d.renderer.info.reset(); d.renderer.render(d.scene, cam);
      cost.push({ label: 'the arrival', calls: d.renderer.info.render.calls, tris: d.renderer.info.render.triangles }); d.renderer.info.autoReset = true;
    }
    for (const s of stops) {
      const o = s.record.options, [x, z, lx, lz, ly = 4.6] = o.view; const label = `stop ${o.number} ${o.title}`;
      if (o.title.length > 20) look.push(`${label}: a long name (${o.title.length} letters)`);
      const at = V(x, g(x, z) + 5, z);
      for (let a = 0; a < 8; a++) { const t = (a / 8) * Math.PI * 2; const h = first(at, V(at.x + Math.cos(t) * 2.2, at.y - 1, at.z + Math.sin(t) * 2.2)); if (h) { bad.push(`${label}: standing in ${h.name}`); break; } }
      const seen = [7.35, 5.55].filter((y) => first(at, s.object3D.localToWorld(V(0, y, 0)))?.it === s).length;
      if (!seen) bad.push(`${label}: its number is hidden behind ${first(at, s.object3D.localToWorld(V(0, 5.55, 0)))?.name}`);
      const aim = V(lx, g(lx, lz) + ly, lz); const reach = at.distanceTo(aim);
      const first1 = first(at, at.clone().lerp(aim, 1.4));
      if (first1 && first1.d < reach * 0.45 && reach > 12) look.push(`${label}: ${first1.name} stands ${first1.d.toFixed(0)}ft away, in front of what it looks at (${reach.toFixed(0)}ft)`);
      cam.position.copy(at); cam.lookAt(aim); cam.updateMatrixWorld(true);
      const p = s.object3D.localToWorld(V(0, 7, 0)).project(cam);
      if (Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.92) bad.push(`${label}: its number is off the screen`);
      d.renderer.info.autoReset = false; d.renderer.info.reset(); d.renderer.render(d.scene, cam);
      cost.push({ label, calls: d.renderer.info.render.calls, tris: d.renderer.info.render.triangles }); d.renderer.info.autoReset = true;
    }

    // Every board, from nine feet in front of its middle.
    for (const i of items) {
      if (!/board$|^info-placard$|^standing-sign$|^world-portal$/.test(i.record.prop || '')) continue;
      const size = boxes.get(i).getSize(V(0, 0, 0)); const reach = i.record.prop === 'info-placard' ? 5 : 11;
      const mid = i.object3D.localToWorld(V(0, i.record.prop === 'info-placard' ? 3.2 : Math.min(size.y * 0.6, 7), 0.4));
      const from = i.object3D.localToWorld(V(0, 0, reach)); from.y = g(from.x, from.z) + 5;
      const h = first(from, mid, i);
      if (h) (i.record.prop === 'info-placard' ? look : bad).push(`${name(i)} at ${i.object3D.position.x.toFixed(0)},${i.object3D.position.z.toFixed(0)} is hidden by ${h.name}`);
    }
    let lights = 0, transparent = 0, meshes = 0;
    d.scene.traverse((o) => { if (o.isPointLight) lights++; if (o.isMesh) { meshes++; if ([].concat(o.material)[0]?.transparent) transparent++; } });
    const calls = Math.max(0, ...cost.map((c) => c.calls)), tris = Math.max(0, ...cost.map((c) => c.tris));
    if (calls > 950) bad.push(`${calls} draw calls at ${cost.find((c) => c.calls === calls).label} (950 is the limit)`);
    if (tris > 1.6e6) bad.push(`${(tris / 1e6).toFixed(2)}M triangles drawn at ${cost.find((c) => c.tris === tris).label} (1.5M is the target)`);
    if (lights > 12) look.push(`${lights} point lights`);
    return { bad, look, info: `${items.length} records, ${stops.length} stops, ${calls} calls, ${Math.round(tris / 1000)}k drawn, ${lights} lights, ${transparent} transparent` };
  });
  if (all && bad[0] === 'no trail') { console.log(`- ${key}: no trail`); continue; }
  bad.push(...[...new Set(errors)].slice(0, 4).map((e) => `page error: ${e}`));
  console.log(`${bad.length ? '✗' : '✓'} ${key}: ${info}`);
  for (const b of bad) console.log(`    ✗ ${b}`);
  for (const l of look) console.log(`    ! ${l}`);
  failed += bad.length;
}
await browser.close();
console.log(failed ? `\n${failed} faults` : '\nAll good.');
process.exitCode = failed ? 1 : 0;
