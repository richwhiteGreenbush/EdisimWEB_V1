// The pictures on the Build & Code page's band of ten main worlds (docs/build-and-code/, #ten-worlds):
// the first look at each world, then three places inside it for its "peek" buttons.
//
//   npx vite --port 5199                                 in another terminal
//   node tools/ten-worlds-pictures.mjs park,moon         docs/build-and-code/assets/ten/<key>_0..3.jpg
//   node tools/ten-worlds-pictures.mjs                   all ten (or run several at once, a few worlds each)
//
// PICKS holds trail stop numbers, 0 being the arrival, or [x, z, lookX, lookZ, lookY] where there is a better spot.
// A stop is photographed from its own viewpoint, so it is what the Next button shows, but without signposts and
// boards: at this size they are white rectangles over the picture.
// If a trail changes, change the numbers here AND the peek buttons' names on the page.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PICKS = {
  park: [1, 9, 3, 8], dinosaur: [[24, 94, 2, 72, 12], 3, 5, 7], mars: [1, 2, 4, 7], moon: [1, 4, 6, 7], library: [2, 3, 4, 1],
  museum: [1, 4, 2, 7], sea: [1, 3, 5, 7], voyage: [1, 3, 4, 7], bugs: [1, 5, 7, 9], robots: [0, 5, 6, 8],
};
const SIGNS = new Set(['trail-stop', 'trail-map', 'info-placard', 'hall-label', 'activity-board', 'tutorial-board', 'welcome-board']);
const BIG = new Set(['park', 'robots']);

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const OUT = resolve(ROOT, 'docs/build-and-code/assets/ten');
const APP_URL = process.env.APP_URL || 'http://localhost:5199/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const keys = (process.argv[2] || Object.keys(PICKS).join(',')).split(',');
mkdirSync(OUT, { recursive: true });
const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(APP_URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__debug?.registry?.count > 5, null, { timeout: 90000 });

for (const key of keys) {
  await page.evaluate((k) => { document.querySelector('#toast-host').innerHTML = ''; window.__debug.menuActions.loadPreset(k); }, key);
  await page.waitForFunction(() => /is ready/.test(document.querySelector('#toast-host').textContent), null, { timeout: 90000 });
  // The trail reads its signposts a moment after the world is ready: wait until it has every one of them.
  await page.waitForFunction(() => {
    const d = window.__debug; const posts = [...d.registry.items.values()].filter((i) => i.record.prop === 'trail-stop').length;
    const now = `${posts}:${d.trail.stops.length}`; window.__still = window.__was === now ? (window.__still || 0) + 1 : 0; window.__was = now;
    return posts > 4 && window.__still > 5;
  }, null, { polling: 150, timeout: 30000 });
  await page.addStyleTag({ content: '#menu,#touch-nav,#toast-host,.cinema-chip,#object-menu,.mbx-pill,#css3d-layer{display:none!important}' });
  await page.evaluate((signs) => { for (const i of window.__debug.registry.items.values()) if (signs.includes(i.record.prop)) i.object3D.visible = false; }, [...SIGNS]);
  const names = [];
  for (const [n, stop] of PICKS[key].entries()) {
    names.push(await page.evaluate((number) => {
      const d = window.__debug; const p = d.player; d.cinema.release?.();
      if (!number) {
        const map = [...d.registry.items.values()].find((i) => i.record.prop === 'trail-map').record.options;
        p.resetTo({ x: map.you[0] - Math.sin(map.yaw) * 15, z: map.you[1] - Math.cos(map.yaw) * 15, yaw: map.yaw, pitch: 0.06 });
        return 'arrival';
      }
      const s = Array.isArray(number) ? { icon: '', title: 'by hand', view: number } : d.trail.stops[number]; const [x, z, lx, lz, ly = 5] = s.view; const g = p.groundHeightAt(x, z);
      p.resetTo({ x, z, yaw: Math.atan2(x - lx, z - lz), pitch: Math.atan2(p.groundHeightAt(lx, lz) + ly - g - 5, Math.hypot(lx - x, lz - z)) });
      return `${s.icon} ${s.title}`;
    }, stop));
    await page.waitForTimeout(900);
    const file = resolve(OUT, `${key}_${n}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 92 });
    execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '74', '-Z', BIG.has(key) ? (n ? '900' : '1100') : '720', file, '--out', file], { stdio: 'ignore' });
  }
  console.log(key, names.join(' | '));
}
await browser.close();
