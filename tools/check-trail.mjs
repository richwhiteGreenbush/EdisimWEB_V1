// The trail (src/trail/) in the real app, through real clicks: the Map control, the map, the board at the
// entrance, the numbered posts, and one world loading over another. About 40 seconds.
//
//   npx vite --port 5199                                       in another terminal
//   node tools/check-trail.mjs                                 the app
//   APP_URL=http://localhost:5183/ node tools/check-trail.mjs  HiFi
//
// Whether each world's own trail is a good one is check-worlds.mjs and a pair of eyes.
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const APP_URL = process.env.APP_URL || 'http://localhost:5199/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WORLD = process.argv[2] || 'egypt';
const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ` -- ${detail}` : ''}`); if (!ok) failures += 1; };
const errors = [];
const open = async (viewport = { width: 1366, height: 768 }) => {
  const page = await (await browser.newContext({ viewport })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^https:\/\/(www\.)?edusim3dweb\.com\//, (r) => r.fulfill({ contentType: 'text/html', body: '<p>Edusim</p>' }));
  await page.goto(APP_URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__debug?.registry?.count > 5, null, { timeout: 120000 });
  return page;
};
const load = async (page, key) => {
  await page.evaluate((k) => { document.querySelector('#toast-host').innerHTML = ''; window.__debug.menuActions.loadPreset(k); }, key);
  await page.waitForFunction(() => /is ready/.test(document.querySelector('#toast-host').textContent), null, { timeout: 90000 });
  await page.waitForFunction(() => !document.querySelector('#loading')?.checkVisibility({ opacityProperty: true }), null, { timeout: 60000 }); // HiFi's
  await page.waitForTimeout(700);
  await page.evaluate(() => window.__debug.cinema.release());
  await page.waitForTimeout(500);
};
const where = (page) => page.evaluate(() => { const c = window.__debug.player.camera.position; return { x: c.x, z: c.z, at: window.__debug.trail.at, busy: window.__debug.cinema.active }; });
const landed = async (page) => { await page.waitForTimeout(300); await page.waitForFunction(() => !window.__debug.cinema.active, null, { timeout: 15000 }); await page.waitForTimeout(150); return where(page); };
const views = (page) => page.evaluate(() => window.__debug.trail.stops.map((s) => s.view));
const at = (p, v) => Math.hypot(p.x - v[0], p.z - v[1]) < 0.6;

await Promise.all([
  (async () => {
    const page = await open();
    await load(page, WORLD);
    const v = await views(page);
    check('the world has a trail and the control shows', v.length > 3 && await page.isVisible('#trail-pill'), `${v.length - 1} stops`);
    check('Back is off at the start', await page.isDisabled('[data-trail="back"]'));
    await page.click('[data-trail="next"]');
    check('Next goes to stop 1', at(await landed(page), v[1]));
    await page.click('[data-trail="next"]');
    check('and then to stop 2', at(await landed(page), v[2]));
    await page.click('[data-trail="back"]');
    check('Back returns to stop 1', at(await landed(page), v[1]));
    await page.click('[data-trail="next"]');
    await page.waitForTimeout(250);
    await page.keyboard.press('Escape');
    check('Escape skips the walk and lands there', at(await landed(page), v[2]));
    await page.click('[data-trail="map"]');
    check('Map opens the map', await page.isVisible('.tm-card'));
    check('with a button for every stop', (await page.locator('.tm-list button').count()) === v.length && (await page.locator('.tm-map button').count()) === v.length - 1);
    await page.keyboard.press('Escape');
    check('Escape closes it', !(await page.isVisible('.tm-card')) && at(await where(page), v[2]));
    await page.click('[data-trail="map"]');
    await page.click(`.tm-map [data-stop="${v.length - 1}"]`);
    check('a number on the map goes there', at(await landed(page), v[v.length - 1]));
    const home = await page.evaluate(() => { const t = window.__debug.trail; const length = (r) => r.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0), 0); const map = [...window.__debug.registry.items.values()].find((i) => i.record.prop === 'trail-map').record.options.path; const [x, z] = t.stops[0].view; return [length(t.routeTo({ x, z })), length(map)]; });
    check('from the last stop of a loop, the start is the short way round', home[0] < home[1] / 2, `${Math.round(home[0])}ft of ${Math.round(home[1])}`);
    await page.click('[data-trail="next"]');
    check('after the last stop, Next is the start again', at(await landed(page), v[0]));
    // The board and a post, clicked in the world.
    const point = (kind, n) => page.evaluate(({ kind, n }) => {
      const d = window.__debug; const it = [...d.registry.items.values()].find((i) => i.record.prop === kind && (!n || i.record.options.number === n));
      let p = new d.THREE.Vector3(0, 5.5, 0.25); let node = it.object3D;
      if (kind === 'trail-map') { it.object3D.traverse((o) => { if (o.userData.trailSpots) node = o; }); const s = node.userData.trailSpots.spots[1]; const g = node.geometry.parameters; p = new d.THREE.Vector3((s.u - 0.5) * g.width, (0.5 - s.v) * g.height, 0); }
      node.updateWorldMatrix(true, false); node.localToWorld(p); d.camera.updateMatrixWorld(); p.project(d.camera);
      return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight];
    }, { kind, n });
    await page.mouse.click(...await point('trail-map'));
    check('number 2 on the board goes to stop 2', at(await landed(page), v[2]));
    await page.mouse.click(...await point('trail-stop', 2));
    check('the post you are standing at sends you on', at(await landed(page), v[3]));
    check('no menu opened for either', await page.evaluate(() => document.querySelector('#object-menu').hidden));
    // Walked, not clicked.
    await page.evaluate(([x, z]) => window.__debug.player.resetTo({ x, z, yaw: 0 }), v[1]);
    await page.waitForTimeout(900);
    check('walking to a stop is noticed', (await where(page)).at === 1);
    await page.evaluate(() => { document.body.classList.add('photo-mode'); });
    check('photo mode hides the control', !(await page.isVisible('#trail-pill')));
    await page.evaluate(() => { document.body.classList.remove('photo-mode'); });
    await page.click('[data-menu="build"]');
    check('an open tray is not covered by it', await page.evaluate(() => { const r = document.querySelector('#menu-build').getBoundingClientRect(); const p = document.querySelector('#trail-pill').getBoundingClientRect(); if (p.bottom <= r.top) return true; const e = document.elementFromPoint((p.left + p.right) / 2, Math.min(p.bottom - 4, r.bottom - 4)); return !e || !e.closest('#trail-pill') || p.right < r.left || p.left > r.right; }));
    await load(page, 'empty');
    check('My World has no trail, and no control', !(await page.isVisible('#trail-pill')));
  })(),
  (async () => {
    const page = await open();
    await page.evaluate(async () => {
      const d = window.__debug; const wait = (ms) => new Promise((f) => { setTimeout(f, ms); });
      for (const [k, ms] of [['egypt', 60], ['station', 120], ['egypt', 200], ['seattle', 0]]) { d.menuActions.loadPreset(k); await wait(ms); }
    });
    await page.waitForFunction(() => /is ready/.test(document.querySelector('#toast-host').textContent), null, { timeout: 90000 });
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => { const all = [...window.__debug.registry.items.values()].map((i) => i.record); return { themes: all.filter((q) => q.kind === 'world-theme').map((q) => q.theme), stages: all.filter((q) => q.kind === 'stages-project').map((q) => q.intro) }; });
    check('a world asked for while others are loading arrives alone', r.themes.join() === 'seattle' && r.stages.join() === 'seattle', JSON.stringify(r));
  })(),
]);
check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(failures ? `\n${failures} failed` : '\nAll checks passed.');
process.exitCode = failures ? 1 : 0;
