// Photographs worlds for their guide cards (docs/guide/shots/<slug>_1..3.jpg): the arrival view,
// then a 5ft student standing in front of each of the first two challenge boards, so a card can
// show where the boards are. Needs the app's dev server: `npx vite --port 5199`.
//
//   node tools/guide-world-shots.mjs                 every world in tools/guide-cards/worlds.mjs
//   node tools/guide-world-shots.mjs egypt,solar     only these keys
//   STAND=18 node tools/guide-world-shots.mjs        stand further back from the boards
//
// LOOK at the pictures afterwards: a tree or a building between the student and a board passes
// every check there is. Captions belong in worlds.mjs and must describe what is really in them.
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP_URL = process.env.APP_URL || 'http://localhost:5199/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const STAND = Number(process.env.STAND || 15);
// `key:slug` pairs photograph worlds that are not in worlds.mjs yet.
const args = process.argv[2]?.split(',');
const worlds = args?.every((a) => a.includes(':'))
  ? args.map((a) => ({ key: a.split(':')[0], slug: a.split(':')[1] }))
  : (await import('./guide-cards/worlds.mjs')).WORLD_CARDS.filter((w) => !args || args.includes(w.key));

const playwright = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await playwright.chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1100, height: 619 } })).newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
await page.goto(APP_URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__debug?.registry?.count > 0, null, { timeout: 180000 });
// The boot world is still arriving when the count first goes above zero, and a load started then
// interleaves with it (both worlds' boards end up in the registry). Wait for the count to settle.
for (let last = -1, same = 0; same < 4;) {
  await page.waitForTimeout(1000);
  const n = await page.evaluate(() => window.__debug.registry.count);
  same = n === last ? same + 1 : 0;
  last = n;
}
// Nothing on screen but the world: the menu, the toasts and the touch pad are DOM over the canvas.
await page.addStyleTag({ content: '#menu, #toast-host, #touch-nav, .cinema-chip, #object-menu, .mbx-pill { display: none !important; }' });

for (const w of worlds) {
  await page.evaluate(async (key) => {
    const d = window.__debug;
    d.cinema?.release?.();
    // loadPreset toasts "<world> is ready" when loadFromRecords has finished; wait for that toast
    // rather than a guessed time, or the picture catches the last world half taken down.
    document.querySelector('#toast-host').innerHTML = '';
    d.menuActions.loadPreset(key);
  }, w.key);
  await page.waitForFunction(() => /is ready/.test(document.querySelector('#toast-host')?.textContent || ''), null, { timeout: 120000 });
  await page.waitForTimeout(4000);
  const boards = await page.evaluate(() => {
    const d = window.__debug;
    d.cinema?.release?.();
    const out = [];
    for (const item of d.registry.items.values()) {
      const r = item.record;
      if (r?.kind !== 'preset-prop' || !['activity-board', 'tutorial-board'].includes(r.prop)) continue;
      const o = item.object3D;
      out.push({ prop: r.prop, number: r.options?.number || 0, title: r.options?.title, x: o.position.x, z: o.position.z, r: o.rotation.y });
    }
    return out.sort((a, b) => (a.prop === b.prop ? a.number - b.number : a.prop === 'activity-board' ? -1 : 1));
  });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: resolve(ROOT, `docs/guide/shots/${w.slug}_1.jpg`), type: 'jpeg', quality: 80 });
  const picks = boards.slice(0, 2);
  for (const [i, b] of picks.entries()) {
    // A board faces its own +Z. Stand STAND feet out along that, and look back at it.
    await page.evaluate(({ b, stand }) => {
      const d = window.__debug;
      d.cinema?.release?.();
      // Square on, unless a signpost or another sign stands in the way: then from the first side that is clear.
      const signs = [...d.registry.items.values()].filter((i) => ['trail-stop', 'info-placard', 'trail-map'].includes(i.record?.prop)).map((i) => i.object3D.position);
      const from = (turn) => [b.x + Math.sin(b.r + turn) * stand, b.z + Math.cos(b.r + turn) * stand];
      const clear = (turn) => {
        const [x, z] = from(turn); const dx = b.x - x, dz = b.z - z, l = Math.hypot(dx, dz);
        return signs.every((p) => { const t = ((p.x - x) * dx + (p.z - z) * dz) / (l * l); return t < 0 || t > 0.97 || Math.abs((p.x - x) * dz - (p.z - z) * dx) / l > 1.6 + 3.4 * t; });
      };
      const turn = [0, 0.3, -0.3, 0.55, -0.55, 0.8, -0.8].find(clear) ?? 0;
      const [x, z] = from(turn);
      d.player.resetTo({ x, z, yaw: b.r + turn, pitch: -0.02 });
    }, { b, stand: STAND });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: resolve(ROOT, `docs/guide/shots/${w.slug}_${i + 2}.jpg`), type: 'jpeg', quality: 80 });
  }
  console.log(`${w.key}: arrival + ${picks.map((b) => `${b.prop} ${b.number} "${b.title}"`).join(', ')}`);
}
await browser.close();
