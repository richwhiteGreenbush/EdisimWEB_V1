// The gallery's picture of each world, 1600 x 1000, taken the way a student first sees it but a few steps in,
// past the map board and the welcome stage.
//
//   npx vite --port 5199                                             in another terminal
//   node tools/world-pictures.mjs egypt,park                         docs/assets/screenshots/world_<key>.jpg and its thumb
//   APP_URL=http://localhost:5183/ node tools/world-pictures.mjs --hifi egypt     EdusimHiFiWorldDatabase/seed/shots/
//   node tools/world-pictures.mjs egypt --try                        into scratch/worlds/pictures/ instead, to look at first
//
// PHOTO holds the worlds whose best picture is somewhere else: [x, z, lookX, lookZ, lookY, eye].
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PHOTO = {
  pavilion: [4, 134, 0, -40, 26, 9],
  dinosaur: [24, 94, 2, 72, 12, 4],
  christmas: [2.5, 11.5, -1.5, -14, 6.5],
  constellations: [0, 52, 0, 34, 11],
  standonearth: [62, 185, 62, 131, 8, 11],
};

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const args = process.argv.slice(2);
const hifi = args.includes('--hifi');
const trying = args.includes('--try');
const keys = (args.find((a) => !a.startsWith('--')) || '').split(',').filter(Boolean);
const APP_URL = process.env.APP_URL || (hifi ? 'http://localhost:5183/' : 'http://localhost:5199/');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = resolve(ROOT, trying ? `scratch/worlds/pictures${hifi ? '-hifi' : ''}` : hifi ? 'EdusimHiFiWorldDatabase/seed/shots' : 'docs/assets/screenshots');
mkdirSync(OUT, { recursive: true });
const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));

for (const key of keys) {
  if (hifi) {
    await page.goto(`${APP_URL}?ui=0&still=1&preset=${key}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  } else {
    if (page.url() === 'about:blank') {
      await page.goto(APP_URL, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__debug?.registry?.count > 5, null, { timeout: 90000 });
    }
    await page.evaluate((k) => { document.querySelector('#toast-host').innerHTML = ''; window.__debug.menuActions.loadPreset(k); }, key);
    await page.waitForFunction(() => /is ready/.test(document.querySelector('#toast-host').textContent), null, { timeout: 90000 });
  }
  await page.addStyleTag({ content: '#menu,#touch-nav,#toast-host,.cinema-chip,#object-menu,.mbx-pill,#hifi-panel{display:none!important}' });
  await page.evaluate((photo) => {
    const d = window.__debug; d.cinema.release?.();
    const map = [...d.registry.items.values()].find((i) => i.record.prop === 'trail-map')?.record.options;
    const p = d.player;
    if (photo) {
      const [x, z, lx, lz, ly = 5, eye = 5] = photo; const g = p.groundHeightAt(x, z);
      p.setEyeHeight?.(eye);
      p.resetTo({ x, z, yaw: Math.atan2(x - lx, z - lz), pitch: Math.atan2(p.groundHeightAt(lx, lz) + ly - g - eye, Math.hypot(lx - x, lz - z)) });
    } else if (map) p.resetTo({ x: map.you[0] - Math.sin(map.yaw) * 15, z: map.you[1] - Math.cos(map.yaw) * 15, yaw: map.yaw, pitch: 0.06 });
  }, PHOTO[key] || null);
  await page.waitForTimeout(hifi ? 3500 : 1800);
  const file = resolve(OUT, `world_${key}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 86 });
  if (!hifi && !trying) execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '78', '-Z', '800', file, '--out', resolve(OUT, 'thumbs', `world_${key}.jpg`)], { stdio: 'ignore' });
  console.log(key);
}
await browser.close();
