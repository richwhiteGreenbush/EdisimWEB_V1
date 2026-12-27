// Walks a student through every portal, both ways, with the real arrow keys: the Grand Pavilion's ten, the way back from
// each, My World and More Worlds.
//
//   npx vite --port 5199                         in another terminal
//   node tools/check-portals.mjs [keys]          APP_URL=... for another server; HIFI=1 when it is HiFi's
//
// Split the worlds between several runs to do it faster: `node tools/check-portals.mjs park,mars,moon`. With no keys
// it also checks the question a student with unsaved work is asked, a click, More Worlds, and that Next does not travel.
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const APP_URL = process.env.APP_URL || 'http://localhost:5199/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ALL = ['park', 'dinosaur', 'mars', 'moon', 'library', 'museum', 'sea', 'voyage', 'bugs', 'robots', 'empty'];
const extras = !process.argv[2] || process.argv[2] === 'extras';
const keys = process.argv[2] === 'extras' ? [] : (process.argv[2]?.split(',') || ALL);
const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1100, height: 620 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let failed = 0;
const ok = (good, text) => { if (!good) failed++; console.log(`${good ? 'ok   ' : 'FAIL '} ${text}`); };

await page.goto(APP_URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__debug?.registry?.count > 5, null, { timeout: 60000 });
if (!await page.evaluate(() => Boolean(window.__debug.portals))) { console.error('window.__debug.portals is missing from this app'); process.exit(1); }
const settle = () => page.waitForFunction(() => { const d = window.__debug; const n = d.registry.count; const same = window.__n === n && !d.portals.busy && !document.querySelector('#portal-veil'); window.__n = n; return same; }, null, { polling: 400, timeout: 60000 });
const theme = () => page.evaluate(() => [...window.__debug.registry.items.values()].find((i) => i.record.kind === 'world-theme')?.record.theme);
const gates = () => page.evaluate(() => { window.__debug.portals.tick(); return window.__debug.portals.gates.map((g) => g.userData.portalGate.world); });
const load = async (key) => { await page.evaluate((k) => { document.querySelector('#toast-host').innerHTML = ''; return window.__debug.menuActions.loadPreset(k); }, key); await settle(); };
// Stands `feet` in front of a gate, facing it, and walks at it with the up arrow.
const walkInto = async (world, feet = 9) => {
  await page.evaluate(({ world: w, feet: f }) => {
    const d = window.__debug; d.cinema.release(); document.querySelector('#toast-host').innerHTML = '';
    const gate = d.portals.gates.find((g) => g.userData.portalGate.world === w), t = gate.rotation.y;
    d.player.resetTo({ x: gate.position.x + Math.sin(t) * f, z: gate.position.z + Math.cos(t) * f, yaw: t });
  }, { world, feet });
  await page.waitForTimeout(150);
  await page.keyboard.down('ArrowUp');
  const went = await page.waitForFunction(() => document.querySelector('#portal-veil'), null, { polling: 30, timeout: 6000 }).then(() => true, () => false);
  await page.keyboard.up('ArrowUp');
  return went;
};

ok(await theme() === 'pavilion', 'a first visit starts in the Grand Pavilion');
await settle();
const here = await gates();
ok(here.length === 12 && ALL.every((k) => here.includes(k)) && here.includes('@worlds'), `it has ${here.length} portals`);

for (const key of keys) {
  if (await theme() !== 'pavilion') await load('pavilion');
  const went = await walkInto(key);
  await settle();
  const there = await theme(), expected = key === 'empty' ? 'default' : key;
  ok(went && there === expected, `walk into ${key}: now in ${there}`);
  if (there !== expected) continue;
  const back = await walkInto('pavilion');
  await settle();
  const where = await page.evaluate((k) => {
    const d = window.__debug, gate = d.portals.gates.find((g) => g.userData.portalGate.world === k), c = d.camera.position;
    const f = { x: -Math.sin(d.player.yaw), z: -Math.cos(d.player.yaw) };
    return gate ? { far: Math.hypot(c.x - gate.position.x, c.z - gate.position.z), away: (c.x - gate.position.x) * f.x + (c.z - gate.position.z) * f.z } : null;
  }, key);
  ok(back && await theme() === 'pavilion' && where && where.far < 18 && where.away > 5, `  and back, out of the ${key} portal (${where?.far.toFixed(1)} ft from it, facing away)`);
}

if (extras) {
  if (await theme() !== 'pavilion') await load('pavilion');
  await walkInto('@worlds'); await page.waitForTimeout(700);
  ok(await page.evaluate(() => /World Database|Worlds/.test(document.querySelector('#worlddb-panel')?.textContent || '')) && await theme() === 'pavilion', 'More Worlds opens the World Database and stays put');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(() => window.__debug.modelDatabase?.close?.());
  await load('pavilion');

  // A student who has made something is asked first.
  await page.evaluate(() => window.__debug.worldStore.setChanged(true));
  await walkInto('moon'); await page.waitForTimeout(500);
  const card = await page.evaluate(() => document.querySelector('.mb-card')?.textContent || '');
  ok(/Go to the Moon\?/.test(card) && /Save first/.test(card), 'with unsaved changes it asks first');
  await page.locator('[data-answer="keep"]').click(); await page.waitForTimeout(400);
  const stayed = await page.evaluate(() => { const d = window.__debug, g = d.portals.gates.find((q) => q.userData.portalGate.world === 'moon'); return { far: Math.hypot(d.camera.position.x - g.position.x, d.camera.position.z - g.position.z), busy: d.portals.busy }; });
  ok(await theme() === 'pavilion' && stayed.far > 8 && !stayed.busy, `Stay here stays, ${stayed.far.toFixed(0)} ft back from it`);
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => !document.querySelector('.mb-card')), '  and is not asked again for standing there');
  await walkInto('moon'); await page.waitForTimeout(400);
  await page.locator('[data-answer="go"]').click(); await page.waitForTimeout(700); await settle();
  ok(await theme() === 'moon', 'Go now goes');

  // A click on the portal walks them in.
  await load('pavilion');
  await page.evaluate(() => {
    const d = window.__debug; d.cinema.release();
    const g = d.portals.gates.find((q) => q.userData.portalGate.world === 'sea'), t = g.rotation.y;
    d.player.resetTo({ x: g.position.x + Math.sin(t) * 24, z: g.position.z + Math.cos(t) * 24, yaw: t });
  });
  await page.waitForTimeout(300);
  await page.mouse.click(550, 310); await page.waitForTimeout(3200); await settle();
  ok(await theme() === 'sea', `clicking a portal walks in: now in ${await theme()}`);

  // Being carried past portals is not walking through them.
  await load('pavilion');
  await page.evaluate(() => { window.__debug.cinema.release(); window.__debug.trail.refresh(); });
  for (let i = 0; i < 4; i++) { await page.evaluate(() => { window.__debug.cinema.release(); window.__debug.trail.step(1); }); await page.waitForTimeout(700); }
  await page.waitForTimeout(3500);
  ok(await theme() === 'pavilion', 'Next along the trail does not fall through a portal');
}
ok(!errors.length, errors.length ? `page errors: ${[...new Set(errors)].join(' | ')}` : 'no page errors');
await browser.close();
console.log(failed ? `${failed} FAILED` : 'All portal checks passed.');
process.exit(failed ? 1 : 0);
