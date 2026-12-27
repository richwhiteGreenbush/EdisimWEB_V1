// The menu bar (src/Menu.js) and the walking controls (src/TouchNav.js), in the real app, through real
// clicks, keys and touches.
//
//   npx vite --port 5199 --strictPort                       (in another terminal)
//   node tools/check-menu.mjs                               everything
//   node tools/check-menu.mjs touch                         one part: touch | laptop | looking | clearing | fit | corners | stage | shots
//   APP_URL=http://localhost:5183/ node tools/check-menu.mjs        HiFi (cd HiFi && npx vite)
//
// The parts share nothing, so they can run side by side. Pictures go to scratch/menu/. Touch is
// simulated by Chrome, which is not the same as a tablet in a child's hands.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP_URL = process.env.APP_URL || 'http://localhost:5199/';
const HIFI = Boolean(process.env.HIFI) || /hifi|:5183/.test(APP_URL);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SHOTS = resolve(ROOT, 'scratch/menu');
mkdirSync(SHOTS, { recursive: true });

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` -- ${detail}` : ''}`);
  if (!ok) failures += 1;
};
let playwright;
try { playwright = await import('playwright-core'); } catch {
  playwright = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
}
const browser = await playwright.chromium.launch({
  executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const errors = [];

async function boot({ w, h, touch = false, preset = null, dpr = 1 }) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch, acceptDownloads: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  // The live site in a world's own web panel is not what is being tested here, and can take the focus.
  await page.route(/^https:\/\/(www\.)?edusim3dweb\.com\//, (route) => route.fulfill({ contentType: 'text/html', body: '<p>Edusim</p>' }));
  await page.goto(APP_URL, { waitUntil: 'load' });
  if (HIFI) await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
  await page.waitForFunction(() => window.__debug?.registry?.count > 0, null, { timeout: 180000 });
  const settled = () => page.waitForFunction(() => {
    const n = window.__debug.registry.count;
    const t = performance.now();
    if (window.__n !== n) { window.__n = n; window.__t = t; return false; }
    return t - window.__t > 1200;
  }, null, { timeout: 180000, polling: 200 });
  await settled();
  if (preset) {
    await page.evaluate((p) => window.__debug.menuActions.loadPreset(p), preset);
    await page.waitForTimeout(1500);
    await settled();
  }
  await page.evaluate(() => window.__debug.cinema.release?.());
  await page.waitForTimeout(400);
  return page;
}
const state = (page) => page.evaluate(() => {
  const d = window.__debug;
  const p = d.camera.position;
  return {
    x: p.x, z: p.z, yaw: d.player.yaw, pitch: d.player.pitch, keys: d.player.keys.size, count: d.registry.count, eye: d.player.eyeHeight,
    held: [...document.querySelectorAll('#touch-nav [data-key].is-held')].map((e) => e.dataset.key).sort().join('+'),
  };
});
const press = (page, id) => page.locator(`#menu [data-menu="${id}"]:visible`).first().click();
const moved = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);

const PARTS = {
  async touch() {
    const page = await boot({ w: 1180, h: 820, touch: true, preset: 'empty' });
    const cdp = await page.context().newCDPSession(page);
    const box = await page.locator('#nav-pad').boundingBox();
    const at = (x, y) => ({ x: box.x + (box.width * (1 + x)) / 2, y: box.y + (box.height * (1 + y)) / 2 });
    const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) });
    let a = await state(page);
    await touch('touchStart', at(0, -0.65));
    await page.waitForTimeout(500);
    let b = await state(page);
    check('the pad walks forward', moved(a, b) > 1 && a.yaw === b.yaw, `${moved(a, b).toFixed(1)} ft`);
    await touch('touchMove', at(0.5, -0.5));
    await page.waitForTimeout(400);
    a = b; b = await state(page);
    check('sliding into the corner walks and turns together', b.held === 'r+u' && b.yaw < a.yaw && moved(a, b) > 0.5, b.held);
    await touch('touchMove', at(-0.65, 0));
    await page.waitForTimeout(300);
    a = b; b = await state(page);
    check('sliding across turns left and stops walking', b.held === 'l' && b.yaw > a.yaw, b.held);
    const up = await page.locator('#nav-look [data-look="1"]').boundingBox();
    await touch('touchStart', at(-0.65, 0), { x: up.x + 30, y: up.y + 30 });
    await page.waitForTimeout(300);
    b = await state(page);
    check('the other thumb looks up at the same time', b.pitch > 0.05 && b.held === 'l', b.pitch.toFixed(2));
    await touch('touchEnd');
    await page.waitForTimeout(150);
    b = await state(page);
    check('lifting both stops everything', b.held === '' && b.keys === 0);
    const looked = b.pitch;
    await page.waitForTimeout(200);
    check('and the view stays where it was put', (await state(page)).pitch === looked);
    await page.tap('#nav-look [data-look="0"]');
    await page.waitForTimeout(500);
    check('the eye levels the view', (await state(page)).pitch === 0);
    // The square corners of the pad are the world's: a look-drag can start there.
    a = await state(page);
    await touch('touchStart', at(-0.97, -0.97));
    await touch('touchMove', at(-1.6, -0.97));
    await touch('touchEnd');
    b = await state(page);
    check('beside the round pad, a drag still looks around', b.yaw !== a.yaw && b.held === '');

    const before = (await state(page)).count;
    await page.tap('#menu [data-menu="build"]');
    for (const id of ['cube', 'sphere', 'cylinder', 'tetrahedron', 'light']) {
      await page.tap(`#menu-build [data-menu="${id}"]`);
      await page.waitForTimeout(350);
    }
    check('Build places four shapes and a light, and stays open', (await state(page)).count === before + 5 && await page.locator('#menu-build').isVisible());
    check('Save shows its red dot', await page.locator('.mb-dot').isVisible());
    await page.touchscreen.tap(600, 600);
    check('a press on the world closes the tray', !(await page.locator('#menu-build').isVisible()));
    await page.evaluate(() => { window.__debug.objectMenu.close(); window.__debug.primitiveMenu.close(); });
    await page.tap('#menu [data-menu="help"]');
    check('Help talks about thumbs on a tablet', /round arrows/.test(await page.locator('.mb-card').textContent()));
    await page.tap('.mb-big');
    check('and closes', (await page.locator('.mb-veil').count()) === 0);
  },

  async laptop() {
    const page = await boot({ w: 1366, h: 768 });
    check('a fresh world has no red dot', !(await page.locator('.mb-dot').isVisible()));
    check('a laptop gets the four keys', await page.locator('#nav-keys').isVisible() && (await page.locator('#nav-pad').count()) === 0);
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(120);
    check('the drawn key lights with the real one', (await state(page)).held === 'u');
    await page.keyboard.up('ArrowUp');
    check('and goes out', (await state(page)).held === '');
    let a = await state(page);
    const key = await page.locator('#nav-keys [data-key="u"]').boundingBox();
    await page.mouse.move(key.x + 20, key.y + 20);
    await page.mouse.down();
    await page.waitForTimeout(400);
    await page.mouse.up();
    let b = await state(page);
    check('holding a drawn key walks', moved(a, b) > 1 && b.keys === 0, `${moved(a, b).toFixed(1)} ft`);

    // Every button opens what it says.
    const opens = async (tray, id, selector, shut) => {
      if (tray) await press(page, tray);
      await press(page, id);
      await page.waitForTimeout(350);
      check(`${tray ? `${tray} > ` : ''}${id} opens its panel, and the tray is gone`, await page.locator(selector).first().isVisible() && (await page.locator('.mb-tray:visible').count()) === 0);
      if (typeof shut === 'string') await page.keyboard.press(shut);
      else await page.evaluate(shut);
      await page.waitForTimeout(150);
    };
    await opens(null, 'worlds', '#worlddb-overlay', () => window.__debug.worldDatabase.close());
    await opens(null, 'models', '#modeldb-overlay', () => window.__debug.modelDatabase.close());
    await opens('build', 'draw', '#draw-overlay', () => window.__debug.drawTool.close());
    await opens('build', 'youtube', '#url-overlay', 'Escape');
    await opens('look', 'photo', '#photo-mode', () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    await opens('more', 'settings', '#settings-panel', () => document.querySelector('#settings-panel .set-done').click());
    await opens(null, 'share', '.sh-back', 'Escape');
    const chooser = async (tray, id) => {
      await press(page, tray);
      const [c] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), press(page, id)]);
      check(`${tray} > ${id} asks for a file`, Boolean(c));
      await page.keyboard.press('Escape');
    };
    await chooser('build', 'import');
    await chooser('more', 'open');
    await press(page, 'build');
    const [tab] = await Promise.all([page.context().waitForEvent('page', { timeout: 8000 }), press(page, 'stage')]);
    check('2D Stage opens Edusim Stages in a new tab', /\/stages\/$/.test(tab.url()) || /\/stages\//.test(await tab.evaluate(() => location.href).catch(() => '')), tab.url());
    await tab.close();

  },

  async looking() {
    const page = await boot({ w: 1366, h: 768 });
    const n = (await state(page)).count;
    await press(page, 'build');
    await press(page, 'web');
    await page.waitForTimeout(400);
    check('Web page hangs a panel', (await state(page)).count === n + 1);

    // Look.
    await press(page, 'look');
    await press(page, 'giant');
    check('Giant is 22 feet and lit', (await state(page)).eye === 22 && await page.locator('[data-menu="giant"].is-on').count() === 1);
    await press(page, 'ant');
    check('Ant is 4 inches', (await state(page)).eye === 0.3);
    await press(page, 'me');
    check('Me is 5 feet', (await state(page)).eye === 5 && await page.locator('.mb-seg .is-on').count() === 1);
    const sky = () => page.evaluate(() => window.__debug.scene.fog?.color?.getHex?.() ?? null);
    const noon = await sky();
    const sun = await page.locator('.mb-sun').boundingBox();
    await page.mouse.move(sun.x + sun.width / 2, sun.y + 40);
    await page.mouse.down();
    await page.mouse.move(sun.x + sun.width * 0.88, sun.y + 40, { steps: 6 });
    await page.mouse.up();
    if (!HIFI) check('dragging the sun changes the light', (await sky()) !== noon);
    check('the slider lets go, so the arrow keys still walk', (await page.evaluate(() => document.activeElement?.type)) !== 'range');
    await press(page, 'sun-reset');
    check('Put it back does', (await page.locator('.mb-sun input').inputValue()) === '0.5' && (HIFI || (await sky()) === noon));
    await press(page, 'fly');
    await page.waitForTimeout(300);
    check('Fly takes off, and the bar steps back', await page.evaluate(() => document.body.classList.contains('cinema-active')) && await page.locator('#nav-keys').isVisible());
    await press(page, 'look');
    await page.keyboard.press('Escape');
    check('Escape closes a tray before it lands you', !(await page.locator('#menu-look').isVisible()) && await page.evaluate(() => document.body.classList.contains('cinema-active')));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    check('and the next one lands you', !(await page.evaluate(() => document.body.classList.contains('cinema-active'))));

  },

  async clearing() {
    const page = await boot({ w: 1366, h: 768 });
    await press(page, 'build');
    await press(page, 'cube');
    await page.waitForTimeout(500);
    const full = (await state(page)).count;
    await press(page, 'more');
    await press(page, 'clear');
    check('Clear asks first, starting on the button that loses nothing', (await page.evaluate(() => document.activeElement?.textContent)) === 'Keep my world');
    const a = await state(page);
    await page.keyboard.down('ArrowUp'); await page.waitForTimeout(200); await page.keyboard.up('ArrowUp');
    check('nobody walks about behind the question', moved(a, await state(page)) === 0);
    await page.locator('[data-answer="keep"]').click();
    check('Keep my world keeps it', (await state(page)).count === full && await page.locator('.mb-dot').isVisible());
    await press(page, 'more');
    await press(page, 'clear');
    await page.keyboard.press('Escape');
    check('so does Escape', (await state(page)).count === full);
    await press(page, 'more');
    await press(page, 'clear');
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.locator('[data-answer="save"]').click()]);
    await page.locator('.mb-card p', { hasText: 'downloads' }).waitFor({ timeout: 10000 });
    check('Save first downloads the world and still waits for an answer', /\.json$/.test(file.suggestedFilename()) && (await state(page)).count === full && !(await page.locator('[data-answer="save"]').isVisible()));
    check('and the red dot goes out', !(await page.locator('.mb-dot').isVisible()));
    await page.locator('[data-answer="clear"]').click();
    await page.waitForTimeout(500);
    check('Clear it clears it', (await state(page)).count === 0);

    // Hiding.
    await press(page, 'more');
    await press(page, 'hide');
    check('Hide the buttons leaves one', !(await page.locator('#menu-bar').isVisible()) && await page.locator('#menu-show').isVisible());
    await page.locator('#menu-show').click();
    check('which brings them back', await page.locator('#menu-bar').isVisible());

    const vr = await page.evaluate(() => {
      const menu = window.__debug.vrView?.menu;
      if (!menu?.buildRows) return null;
      menu.collapsed = false;
      const first = menu.buildRows().map((r) => r.id);
      menu.openGroup = 'clear';
      const second = menu.buildRows().map((r) => r.id);
      menu.openGroup = null; menu.collapsed = true; menu.rebuild();
      return { first, second };
    });
    if (vr) check('in a headset, clearing takes a second press too', !vr.first.includes('clear') && vr.second.includes('clear'));

    // Unsaved work, after a refresh.
    await press(page, 'build');
    await press(page, 'cube');
    await page.waitForTimeout(500);
    await page.reload({ waitUntil: 'load' });
    if (HIFI) await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
    await page.waitForFunction(() => window.__debug?.registry?.count > 0, null, { timeout: 120000 });
    await page.waitForTimeout(1200);
    check('unsaved work still shows its dot after a refresh', await page.locator('.mb-dot').isVisible());
  },

  // Nothing off screen, nothing too small for a finger, no label spilling, nothing under the thumbs.
  async fit() {
    const page = await boot({ w: 1180, h: 820, touch: true, preset: 'empty' });
    await page.evaluate(() => window.__debug.menu.toast('A message about as long as the longest ones this app shows a student.', { duration: 600000 }));
    for (const [w, h] of [[1366, 768], [1180, 820], [1024, 768], [820, 1180], [768, 1024], [600, 960], [390, 844], [360, 740], [844, 390], [740, 360], [667, 375]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(150);
      const bad = [];
      for (const id of [null, 'build', 'look', 'more']) {
        await page.evaluate((i) => window.__debug.menu.open(i), id);
        await page.waitForTimeout(60);
        bad.push(...await page.evaluate(({ w: W, h: H }) => {
          const out = [];
          const box = (e) => e.getBoundingClientRect();
          const hit = (p, q) => p.left < q.right - 0.5 && p.right > q.left + 0.5 && p.top < q.bottom - 0.5 && p.bottom > q.top + 0.5;
          const thumbs = ['#nav-pad', '#nav-look'].map((s) => box(document.querySelector(s)));
          if (hit(...thumbs)) out.push('the two thumb controls touch');
          const seen = [...document.querySelectorAll('#menu button, #nav-look button')].filter((e) => e.offsetWidth);
          for (const e of seen) {
            const r = box(e);
            const name = e.dataset.menu || e.id || e.ariaLabel;
            if (Math.min(r.width, r.height) < 44) out.push(`${name} is ${Math.round(r.width)}x${Math.round(r.height)}`);
            if (r.left < 0 || r.top < 0 || r.right > W + 0.5 || r.bottom > H) out.push(`${name} is off screen`);
            const label = e.querySelector('b');
            if (label && label.scrollWidth > e.clientWidth + 1) out.push(`${name}'s label spills`);
            if (e.closest('.mb-tray') && thumbs.some((t) => hit(r, t))) out.push(`${name} is under a thumb control`);
          }
          const bar = seen.filter((e) => e.closest('#menu-bar')).map(box);
          for (let i = 1; i < bar.length; i += 1) if (bar[i].left < bar[i - 1].right) out.push('the bar overlaps itself');
          const toast = document.querySelector('.toast');
          if (toast && thumbs.some((t) => hit(box(toast), t))) out.push('a message lies over a thumb control');
          return out;
        }, { w, h }));
      }
      check(`${w}x${h}: everything fits, 44px or more`, bad.length === 0, [...new Set(bad)].join(', '));
    }
    await page.evaluate(() => window.__debug.menu.open(null));
  },

  // The micro:bit button and HiFi's chip share the bottom corners with the thumbs.
  async corners() {
    const page = await boot({ w: 1180, h: 820, touch: true, preset: 'microbitlab' });
    check('a world that uses a micro:bit shows its button', await page.locator('.mbx-pill').isVisible());
    const clashes = () => page.evaluate(() => {
      const box = (e) => e.getBoundingClientRect();
      const nav = ['#nav-pad', '#nav-look', '#nav-keys'].map((q) => document.querySelector(q)).filter(Boolean);
      const parts = [...document.querySelectorAll('.mbx-pill, .mbx-panel, #hifi-panel')].filter((e) => e.offsetWidth);
      const out = [];
      for (const part of parts) {
        const p = box(part);
        for (const n of nav) {
          const q = box(n);
          if (p.left < q.right && p.right > q.left && p.top < q.bottom && p.bottom > q.top) out.push(`${part.id || part.className} is on ${n.id}`);
        }
        const bar = [...document.querySelectorAll('#menu-bar button')].find((b) => { const q = box(b); return p.left < q.right && p.right > q.left && p.top < q.bottom; });
        if (bar) out.push(`${part.id || part.className} is on ${bar.dataset.menu}`);
        if (p.top < 0 || p.left < 0 || p.right > innerWidth) out.push(`${part.id || part.className} is off screen`);
      }
      return { out, parts: parts.map((e) => e.id || e.className) };
    });
    for (const open of [false, true]) {
      if (open) await page.tap('.mbx-pill');
      for (const [w, h] of [[1180, 820], [820, 1180], [390, 844]]) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(150);
        const { out, parts } = await clashes();
        check(`${w}x${h}: ${open ? 'the open micro:bit panel clears' : 'the corner buttons clear'} the thumbs`, parts.length > 0 && out.length === 0, out.join(', ') || parts.join(', '));
      }
    }
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: resolve(SHOTS, `${HIFI ? 'hifi' : 'main'}-microbit.png`) });
    const laptop = await boot({ w: 1366, h: 768, preset: 'microbitlab' });
    const small = await laptop.evaluate(() => {
      const p = document.querySelector('.mbx-pill').getBoundingClientRect();
      const k = document.querySelector('#nav-keys').getBoundingClientRect();
      return p.bottom <= k.top;
    });
    check('on a laptop it sits above the arrow keys', small);
    await laptop.click('.mbx-pill');
    await laptop.evaluate(() => { for (const d of document.querySelectorAll('.mbx-panel details')) d.open = true; });
    const gap = await laptop.evaluate(() => document.querySelector('.mbx-panel').getBoundingClientRect().top - document.querySelector('#menu-bar button[data-menu="more"]').getBoundingClientRect().bottom);
    check('and its open panel, everything unfolded, stays under the bar', gap > 0, `${gap.toFixed(0)} px`);
  },

  // A Stages game standing in the world is steered with the same pad.
  async stage() {
    const page = await boot({ w: 1180, h: 820, touch: true });
    const found = await page.evaluate(() => {
      const item = [...window.__debug.registry.items.values()].find((i) => i.record?.kind === 'stages-project');
      const host = item?.object3D.userData.stagesProject;
      window.__stage = host;
      return { any: Boolean(item), play: typeof host?.enterPlayMode };
    });
    if (found.play !== 'function') { check('a stage to play was found', false, JSON.stringify(found)); return; }
    await page.evaluate(() => window.__stage.enterPlayMode());
    await page.waitForTimeout(700);
    check('while a stage plays the bar steps aside and the pad stays', !(await page.locator('#menu-bar').isVisible()) && await page.locator('#nav-pad').isVisible() && !(await page.locator('#nav-look').isVisible()));
    const pad = await page.locator('#nav-pad').boundingBox();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pad.x + pad.width * 0.85, y: pad.y + pad.height / 2 }] });
    const down = await page.evaluate(() => [...window.__stage.runtime.keys]);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const after = await page.evaluate(() => [...window.__stage.runtime.keys]);
    check('the pad presses the game\'s own right arrow, and lets go', /right/i.test(down.join()) && after.length === 0, `${down.join()} then ${after.join() || 'nothing'}`);
    await page.evaluate(() => window.__stage.stop());
    await page.waitForTimeout(900);
    check('and the bar comes back after', await page.locator('#menu-bar').isVisible());
  },

  async shots() {
    const label = HIFI ? 'hifi' : 'main';
    const snap = (page, name) => page.screenshot({ path: resolve(SHOTS, `${label}-${name}.png`) });
    const laptop = await boot({ w: 1366, h: 768 });
    await snap(laptop, 'laptop');
    for (const id of ['build', 'look', 'more']) { await press(laptop, id); await laptop.waitForTimeout(250); await snap(laptop, `laptop-${id}`); }
    await press(laptop, 'help'); await laptop.waitForTimeout(250); await snap(laptop, 'laptop-help');
    await laptop.close();
    const tablet = await boot({ w: 820, h: 1180, touch: true, preset: 'empty' });
    await tablet.evaluate(() => { const r = document.querySelector('.mbx-root'); if (r) r.hidden = false; });
    await press(tablet, 'build'); await tablet.waitForTimeout(250); await snap(tablet, 'tablet-build');
    await tablet.setViewportSize({ width: 390, height: 844 });
    await tablet.waitForTimeout(250); await snap(tablet, 'phone-build');
  },
};

const want = process.argv.slice(2);
for (const [name, run] of Object.entries(PARTS)) {
  if (want.length ? !want.includes(name) : name === 'shots') continue;
  console.log(`-- ${name}${HIFI ? ' (HiFi)' : ''}`);
  try { await run(); } catch (err) { check(`${name} ran to the end`, false, err.message.split('\n')[0]); }
}
check('no page errors', errors.length === 0, [...new Set(errors)].join(' | '));
await browser.close();
console.log(failures ? `\n${failures} failed` : '\nAll menu checks passed');
process.exit(failures ? 1 : 0);
