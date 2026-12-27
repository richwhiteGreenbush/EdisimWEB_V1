// See a preset world in Edusim HiFi: the arrival and one view at each trail stop's own viewpoint, on one
// contact sheet, with the frame rate and any page errors. tools/world-sheet.mjs is the main app's version;
// HiFi has no three.js renderer to read a picture back from, so this one photographs the page.
//
//   cd HiFi && npx vite --port 5183                       in another terminal
//   node tools/world-sheet-hifi.mjs park,moon             scratch/worlds/hifi/<key>-stops.jpg for each
//
// Several can run side by side on different worlds. The frame rate is headless Chrome's on this machine, so use
// it to compare worlds and not as a promise.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP_URL = process.env.APP_URL || 'http://localhost:5183/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const keys = (process.argv[2] || '').split(',').filter(Boolean);
if (!keys.length) { console.error('usage: node tools/world-sheet-hifi.mjs <world>[,<world>]'); process.exit(1); }
const OUT = resolve(ROOT, 'scratch/worlds/hifi');
mkdirSync(OUT, { recursive: true });

const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });

for (const key of keys) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 } });
  const errors = new Set();
  page.on('pageerror', (e) => errors.add(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|Refused/.test(m.text())) errors.add(m.text().slice(0, 200)); });
  await page.goto(`${APP_URL}?ui=0&still=1&preset=${key}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 150000 });
  await page.waitForTimeout(1500);
  const shots = [];
  const grab = async (label) => shots.push({ label, url: `data:image/jpeg;base64,${(await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')}` });
  await grab('Arrival');
  const stops = await page.evaluate(() => (window.__debug.trail?.stops || []).map((s) => ({ number: s.number, title: s.title })));
  for (let i = 1; i < stops.length; i += 1) {
    await page.evaluate((n) => {
      const d = window.__debug; const p = d.player; const [x, z, lx, lz, ly = 4.6] = d.trail.stops[n].view;
      d.cinema.release?.();
      p.resetTo({ x, z, yaw: Math.atan2(x - lx, z - lz), pitch: Math.atan2(p.groundHeightAt(lx, lz) + ly - p.groundHeightAt(x, z) - 5, Math.hypot(lx - x, lz - z)) });
    }, i);
    await page.waitForTimeout(700);
    await grab(`${stops[i].number} ${stops[i].title}`);
  }
  const fps = await page.evaluate(() => new Promise((done) => {
    let frames = 0; const start = performance.now();
    const step = () => { frames += 1; const ms = performance.now() - start; if (ms > 1500) done(Math.round((frames / ms) * 1000)); else requestAnimationFrame(step); };
    step();
  }));
  await page.close();

  const sheet = await browser.newPage({ viewport: { width: 1900, height: 800 } });
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:#222;font:600 17px system-ui;color:#fff">${shots.map((s) => `<div style="position:relative"><img style="width:100%;display:block" src="${s.url}"><span style="position:absolute;left:6px;top:6px;background:#000a;padding:3px 9px;border-radius:6px">${s.label}</span></div>`).join('')}</body>`);
  await sheet.waitForTimeout(300);
  await sheet.screenshot({ path: resolve(OUT, `${key}-stops.jpg`), fullPage: true, type: 'jpeg', quality: 85 });
  await sheet.close();
  console.log(`${key}: ${Math.max(0, stops.length - 1)} stops, ${fps} fps${errors.size ? `, ERRORS ${[...errors].slice(0, 4).join(' | ')}` : ''}`);
}
await browser.close();
