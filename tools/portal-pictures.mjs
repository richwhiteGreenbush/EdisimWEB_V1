// The picture inside each glowing portal (props/pavilion/Portal.js): the world it goes to, photographed in
// the app, standing up like the arch it fills. Written for both editions, which each have a public folder.
//
//   npx vite --port 5199                                 in another terminal
//   node tools/portal-pictures.mjs park,moon             public/portals/<key>.jpg and HiFi/public/portals/
//   node tools/portal-pictures.mjs                       all of them (or run several at once, a few worlds each)
//
// VIEWS holds a trail stop's number, 0 being the arrival, or [x, z, lookX, lookZ, lookY, eye]. `worlds` is the More
// Worlds portal: six of the gallery's own pictures.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const VIEWS = {
  pavilion: [0, 118, 0, -40, 34, 17], park: 1, dinosaur: [24, 94, 2, 72, 12], mars: 1, moon: 1, library: 2, museum: 1, sea: 1, voyage: 1, bugs: 1, robots: 0, empty: 0,
};
const COLLAGE = ['egypt', 'solar', 'wonderland', 'volcano', 'butterfly', 'tajmahal'];
const SIGNS = ['trail-stop', 'trail-map', 'info-placard', 'hall-label', 'activity-board', 'tutorial-board', 'welcome-board', 'walk-portal', 'browser-kiosk'];

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const OUT = ['public/portals', 'HiFi/public/portals'].map((d) => resolve(ROOT, d));
OUT.forEach((d) => mkdirSync(d, { recursive: true }));
const APP_URL = process.env.APP_URL || 'http://localhost:5199/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const keys = (process.argv[2] || [...Object.keys(VIEWS), 'worlds'].join(',')).split(',');
const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const save = async (page, key, clip) => {
  const file = resolve(OUT[0], `${key}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 94, ...(clip ? { clip } : {}) });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '78', '-Z', '580', file, '--out', file], { stdio: 'ignore' });
  copyFileSync(file, resolve(OUT[1], `${key}.jpg`));
};

if (keys.includes('worlds')) {
  const page = await browser.newPage({ viewport: { width: 920, height: 1160 } });
  const src = (k) => pathToFileURL(resolve(ROOT, `docs/assets/screenshots/world_${k}.jpg`)).href;
  await page.goto(pathToFileURL(resolve(ROOT, 'docs/assets/screenshots/')).href);
  await page.setContent(`<body style="margin:0;display:grid;grid-template:repeat(3,1fr)/1fr 1fr;height:100vh;gap:8px;background:#23877b">${COLLAGE.map((k) => `<div style="background:url('${src(k)}') center/cover"></div>`).join('')}`);
  await page.waitForTimeout(600);
  await save(page, 'worlds');
  console.log('worlds: a collage');
}
const worlds = keys.filter((k) => k !== 'worlds');
if (worlds.length) {
  const page = await (await browser.newContext({ viewport: { width: 920, height: 1160 } })).newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.goto(APP_URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__debug?.registry?.count > 5, null, { timeout: 90000 });
  await page.waitForTimeout(600);
  for (const key of worlds) {
    await page.evaluate((k) => { document.querySelector('#toast-host').innerHTML = ''; window.__debug.menuActions.loadPreset(k); }, key);
    await page.waitForFunction(() => /is ready/.test(document.querySelector('#toast-host').textContent), null, { timeout: 90000 });
    await page.waitForTimeout(1800);
    await page.addStyleTag({ content: '#menu,#touch-nav,#toast-host,.cinema-chip,#object-menu,.mbx-pill,#css3d-layer{display:none!important}' });
    await page.evaluate(({ signs, view }) => {
      const d = window.__debug, p = d.player; d.cinema.release?.(); d.trail.refresh();
      for (const i of d.registry.items.values()) if (signs.includes(i.record.prop) || i.record.kind === 'stages-project') i.object3D.visible = false;
      if (view === 0) return;
      const [x, z, lx, lz, ly = 5, eye = 5] = Array.isArray(view) ? view : d.trail.stops[view].view;
      const g = p.groundHeightAt(x, z);
      p.setEyeHeight(eye);
      p.resetTo({ x, z, yaw: Math.atan2(x - lx, z - lz), pitch: Math.atan2(p.groundHeightAt(lx, lz) + ly - g - eye, Math.hypot(lx - x, lz - z)) });
    }, { signs: SIGNS, view: VIEWS[key] ?? 0 });
    await page.waitForTimeout(900);
    await save(page, key);
    await page.evaluate(() => window.__debug.player.setEyeHeight(5));
    console.log(key);
  }
}
await browser.close();
