#!/usr/bin/env node
// Drives the Blocks view of the Program panel the way a student does: with real pointer events, a
// mouse in one page and a finger in another, and reads the saved program back.
//
//   npx vite --port 5199      then      node tools/check-block-editor.mjs
//   APP_URL=http://localhost:5183/ node tools/check-block-editor.mjs     (HiFi)
//   --shots <folder>          also photographs the panel, and a block being dragged
import { chromium } from '../book/node_modules/playwright-core/index.mjs';
import { makeBlock as m } from '../src/BlockDefs.js';

const APP = process.env.APP_URL || 'http://localhost:5199/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const at = process.argv.indexOf('--shots');
const SHOTS = at > 0 ? process.argv[at + 1] : null;
let failed = 0;
const check = (ok, label, extra = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra && !ok ? ` -- ${extra}` : ''}`);
};
// A program as a line of text: repeat(moveForward,rotate),say
const line = (blocks) => (blocks || []).map((b) => b.type + (b.children ? `(${line(b.children)})` : '')).join(',');

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });

async function openPage(opts) {
  const context = await browser.newContext(opts);
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, 'no page errors', e.message));
  await page.goto(APP);
  await page.waitForFunction(() => window.__debug?.registry?.count > 100, null, { timeout: 60000 });
  // HiFi's loading screen covers everything for a while after the world is built.
  await page.waitForFunction(() => document.elementFromPoint(innerWidth / 2, innerHeight * 0.6)?.id === 'scene', null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__debug.cinema.release?.());
  return page;
}
const open = (page, program = []) => page.evaluate((p) => {
  const d = window.__debug;
  const [id, item] = [...d.registry.items].find(([, i]) => i.record?.kind === 'preset-prop');
  for (const k of ['programMode', 'programText', 'programLevel', 'programJs']) delete item.record[k];
  item.record.program = p;
  d.programEditor.open(id);
  window.__id = id;
}, program);
const tree = async (page) => line(await page.evaluate(() => window.__debug.programEditor.tree));
const box = async (page, sel, n = 0) => page.locator(sel).nth(n).boundingBox();
const pal = (type) => `#program-palette .pe-block[data-type="${type}"]`;
const ws = (type) => `#program-workspace .pe-block[data-type="${type}"]`;

// Takes hold of a block by its first word and carries its top left corner to (x, y).
async function carry(page, sel, x, y, { n = 0, release = true } = {}) {
  await page.locator(sel).nth(n).scrollIntoViewIfNeeded();
  const b = await box(page, sel, n);
  const hold = { x: 14, y: 30 };
  await page.mouse.move(b.x + hold.x, b.y + hold.y);
  await page.mouse.down();
  await page.mouse.move(b.x + hold.x + 6, b.y + hold.y + 6);
  await page.mouse.move(x + hold.x, y + hold.y, { steps: 6 });
  if (release) { await page.mouse.up(); await page.waitForTimeout(30); }
}
// Where a block would sit under / inside another one.
const under = async (page, sel, n) => { const b = await box(page, sel, n); return [b.x + 3, b.y + b.height + 3]; };
const inside = async (page, sel, n) => { const b = await box(page, sel, n); return [b.x + 16, b.y + b.height + 2]; };

// Every outline is drawn, and is as wide as its row of words.
const outlines = (page, root) => page.evaluate((sel) => {
  const bad = [];
  for (const wrap of document.querySelectorAll(`${sel} .pe-block-wrap`)) {
    const head = wrap.querySelector(':scope > .pe-block');
    if (!head.offsetWidth) continue;
    const path = wrap.querySelector(':scope > .pe-shape > path');
    const b = path.getBBox();
    if (Math.abs(b.width - head.offsetWidth) > 1 || b.height < head.offsetHeight) bad.push(`${head.dataset.type} ${b.width} for ${head.offsetWidth}`);
  }
  return bad;
}, root);
// Words or menu choices cut off by the end of their own field, and blocks wider than the palette.
const cutOff = (page) => page.evaluate(() => {
  const bad = [];
  const pen = document.createElement('canvas').getContext('2d');
  for (const el of document.querySelectorAll('#program-palette .pe-field, #program-workspace .pe-field')) {
    if (!el.offsetWidth || el.type === 'color') continue;
    const cs = getComputedStyle(el);
    if (cs.color === 'rgba(0, 0, 0, 0)') continue;
    pen.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const text = el.tagName === 'SELECT' ? el.selectedOptions[0]?.textContent ?? '' : el.value;
    const room = el.offsetWidth - 2 - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (pen.measureText(text).width > room + 0.5 && el.offsetWidth < 220) bad.push(`"${text}"`);
  }
  const p = document.querySelector('#program-palette');
  if (innerWidth > 860) for (const el of p.querySelectorAll('.pe-block')) {
    if (el.offsetWidth && el.getBoundingClientRect().right > p.getBoundingClientRect().right - 4) bad.push(`${el.dataset.type} is wider than the palette`);
  }
  return bad;
});

async function mouse() {
  const page = await openPage({ viewport: { width: 1366, height: 768 } });
  await open(page);
  check(await page.isVisible('.pe-empty-hint'), 'an empty program says what to do');
  check(!(await outlines(page, '#program-palette')).length, 'every palette block has its outline', (await outlines(page, '#program-palette')).join('; '));

  const w = await box(page, '#program-workspace');
  await carry(page, pal('repeat'), w.x + 200, w.y + 200);
  check(await tree(page) === 'repeat()', 'a block dropped anywhere in an empty workspace is kept', await tree(page));
  await carry(page, pal('moveForward'), ...await inside(page, ws('repeat')));
  check(await tree(page) === 'repeat(moveForward)', 'into a mouth', await tree(page));
  await carry(page, pal('rotate'), ...await under(page, ws('moveForward')));
  check(await tree(page) === 'repeat(moveForward,rotate)', 'under a block in the mouth', await tree(page));
  let b = await box(page, ws('rotate'));
  await carry(page, pal('say'), b.x - 13, b.y + b.height + 27);
  check(await tree(page) === 'repeat(moveForward,rotate),say', 'under the whole repeat', await tree(page));
  b = await box(page, ws('moveForward'));
  await carry(page, pal('wait'), b.x, b.y - 2);
  check(await tree(page) === 'repeat(wait,moveForward,rotate),say', 'above the first block in the mouth', await tree(page));
  b = await box(page, ws('repeat'));
  await carry(page, pal('setVar'), b.x, b.y - 4);
  check(await tree(page) === 'setVar,repeat(wait,moveForward,rotate),say', 'above everything', await tree(page));

  await carry(page, pal('whenSaid'), ...await inside(page, ws('repeat')));
  check(/^(whenSaid\(\),setVar,repeat\(wait,moveForward,rotate\),say|setVar,repeat\(wait,moveForward,rotate\),say,whenSaid\(\))$/.test(await tree(page)),
    'a when block never goes inside another block', await tree(page));
  await carry(page, pal('changeSize'), ...await under(page, ws('whenSaid')));
  check((await tree(page)).includes('whenSaid(changeSize)'), 'a block hangs under a when block', await tree(page));

  await open(page, [m('say'), m('whenSaid', {}, [m('rotate')])]);
  b = await box(page, ws('rotate'));
  await carry(page, pal('wait'), b.x, b.y + b.height + 70);
  check(await tree(page) === 'say,whenSaid(rotate),wait', 'well below a when script, it starts a script of its own', await tree(page));

  await open(page, [m('forever', {}, [m('rotate')])]);
  await carry(page, pal('say'), w.x + 24, w.y + 330);
  check(await tree(page) === 'forever(rotate,say)', 'nothing goes after forever, because it never ends', await tree(page));

  // Moving, taking out, and putting back.
  await open(page, [m('repeat', {}, [m('moveForward'), m('rotate')]), m('say')]);
  await carry(page, ws('say'), ...await inside(page, ws('repeat')));
  check(await tree(page) === 'repeat(say,moveForward,rotate)', 'a block moves from one place to another', await tree(page));
  b = await box(page, ws('moveForward'));
  await page.mouse.click(b.x + 30, b.y + 8);
  check(await tree(page) === 'repeat(say,moveForward,rotate)', 'a click on a block leaves it where it is', await tree(page));
  await carry(page, ws('rotate'), (await box(page, '#program-palette')).x + 60, w.y + 200);
  check(await tree(page) === 'repeat(say,moveForward)', 'dropped on the palette, a block is thrown away', await tree(page));
  await page.hover(ws('moveForward'));
  await page.click(`${ws('moveForward')} .pe-delete`);
  check(await tree(page) === 'repeat(say)', 'the x takes a block out', await tree(page));
  b = await box(page, '#program-workspace .pe-footer');
  await page.mouse.move(b.x + 40, b.y + 13); await page.mouse.down(); await page.mouse.move(w.x - 200, w.y + 100, { steps: 4 }); await page.mouse.up();
  check(await tree(page) === '', 'a repeat can be held by its bottom bar, and takes what is inside along', await tree(page));
  await open(page, [m('repeat', {}, [m('say')])]);
  b = await box(page, ws('say'));
  await page.mouse.move(b.x + b.width + 60, b.y + 10); await page.mouse.down(); await page.mouse.move(w.x - 200, w.y + 100, { steps: 4 }); await page.mouse.up();
  check(await tree(page) === 'repeat(say)', 'the empty space beside a block is not the block', await tree(page));

  // Fields.
  await open(page, [m('say'), m('moveForward'), m('setVar', { name: 'speed' })]);
  const before = (await box(page, ws('say'))).width;
  await page.fill(`${ws('say')} .pe-field`, 'Hello from the top of the hill');
  check((await box(page, ws('say'))).width > before + 80, 'a block grows with what is typed in it');
  check(!(await outlines(page, '#program-workspace')).length, 'and its outline grows with it', (await outlines(page, '#program-workspace')).join('; '));
  await page.fill(`${ws('moveForward')} input[type=number]`, '12');
  await carry(page, pal('rotate'), ...await under(page, ws('setVar'))); // without leaving the field
  const kept = await page.evaluate(() => window.__debug.programEditor.tree.map((x) => x.params));
  check(kept[0].text === 'Hello from the top of the hill' && kept[1].feet === 12, 'what was typed survives the next drag', JSON.stringify(kept));
  await page.locator(`${ws('moveForward')} .pe-var-picker`).selectOption('speed');
  check(await page.evaluate(() => window.__debug.programEditor.tree[1].params.feet) === 'speed', 'a variable goes into a number slot');
  check(!(await cutOff(page)).length, 'no field cuts off its own words', (await cutOff(page)).join(', '));

  // Categories, and the micro:bit.
  for (const cat of ['motion', 'look', 'math']) {
    await page.click(`.pe-cat-btn[data-cat="${cat}"]`);
    await page.waitForTimeout(650);
    const near = await page.evaluate((c) => {
      const p = document.querySelector('#program-palette');
      const h = window.__debug.programEditor.sections[c].getBoundingClientRect().top - p.getBoundingClientRect().top;
      return h < 40 || p.scrollTop + p.clientHeight >= p.scrollHeight - 2;
    }, cat);
    check(near && await page.locator(`.pe-cat-btn[data-cat="${cat}"].is-here`).count() === 1, `the ${cat} circle brings up its blocks`);
  }
  await page.click('.pe-add-microbit');
  await page.waitForTimeout(700);
  check(await page.isVisible(pal('whenMicrobitButton')) && await page.isHidden('.pe-add-microbit'), 'Add micro:bit brings its blocks');
  check(!(await outlines(page, '#program-palette')).length && !(await cutOff(page)).length, 'drawn whole', [...await outlines(page, '#program-palette'), ...await cutOff(page)].join(', '));

  // A long program scrolls when a block is held at the edge.
  await open(page, Array.from({ length: 30 }, () => m('rotate')));
  await carry(page, pal('say'), w.x + 24, w.y + w.height - 50, { release: false });
  await page.waitForFunction(() => { const e = document.querySelector('#program-workspace'); return e.scrollTop + e.clientHeight >= e.scrollHeight - 60; }, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  await page.mouse.up();
  check((await tree(page)).endsWith('rotate,say'), 'holding a block at the bottom edge scrolls to the end', (await tree(page)).slice(-40));

  // Saved, and the same in words.
  await open(page, [m('repeat', { count: 4 }, [m('moveForward', { feet: 10 })])]);
  await carry(page, pal('rotate'), ...await under(page, ws('moveForward')));
  await page.click('#program-mode-toggle .pe-mode-btn:nth-child(2)');
  check(/repeat 4 times\s+move forward 10 feet\s+rotate 15 degrees/.test(await page.inputValue('#program-text-input')) && await page.isHidden('#program-cats'), 'the same program in words');
  await page.click('#program-mode-toggle .pe-mode-btn:nth-child(1)');
  check(!(await outlines(page, '#program-workspace')).length && await page.isVisible('#program-cats'), 'and back to blocks, drawn whole');
  await page.click('#program-actions .menu-link');
  check(line(await page.evaluate(() => window.__debug.registry.get(window.__id).record.program)) === 'repeat(moveForward,rotate)', 'Save keeps the program');

  if (SHOTS) {
    await open(page, [
      m('setVar', { name: 'speed', value: 3 }),
      m('repeat', { count: 4 }, [m('moveForward', { feet: 'speed' }), m('rotate', { degrees: 90 })]),
      m('say', { text: 'Done!' }),
      m('whenSaid', {}, [m('changeSize')]),
    ]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}/blocks.png` });
    b = await box(page, ws('rotate'));
    await carry(page, pal('wait'), b.x + 26, b.y + 6, { release: false });
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${SHOTS}/blocks-drag.png` });
    await page.mouse.up();
  }
  await page.context().close();
}

async function finger() {
  const page = await openPage({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
  const drag = async (sel, x, y, end = 'touchEnd') => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    const b = await box(page, sel);
    await touch('touchStart', b.x + 14, b.y + 30);
    for (let i = 1; i <= 8; i++) await touch('touchMove', b.x + 14 + ((x - b.x) * i) / 8, b.y + 30 + ((y - b.y) * i) / 8);
    await touch(end);
    await page.waitForTimeout(60);
  };
  await open(page, [m('repeat', {}, [m('rotate')])]);
  await drag(pal('wait'), ...await under(page, ws('rotate')));
  check(await tree(page) === 'repeat(rotate,wait)', 'finger: a block goes from the palette into a mouth', await tree(page));
  const w1 = await box(page, ws('wait')); // it moves up by one block as `rotate` is lifted from above it
  await drag(ws('rotate'), w1.x + 3, w1.y + 3);
  check(await tree(page) === 'repeat(wait,rotate)', 'finger: a block moves', await tree(page));
  await drag(ws('rotate'), 200, 300, 'touchCancel');
  check(await tree(page) === 'repeat(wait,rotate)', 'finger: a touch the browser takes away puts the block back', await tree(page));
  check(Number(await page.locator(`${ws('wait')} .pe-delete`).evaluate((e) => getComputedStyle(e).opacity)) > 0.4, 'finger: the x is there without hovering');
  const b = await box(page, `${ws('wait')} .pe-delete`);
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  check(await tree(page) === 'repeat(rotate)', 'finger: and takes the block out', await tree(page));
  // An empty part of the palette scrolls it.
  const p = await box(page, '#program-palette');
  await touch('touchStart', p.x + p.width - 20, p.y + 400);
  for (let i = 1; i <= 8; i++) await touch('touchMove', p.x + p.width - 20, p.y + 400 - i * 30);
  await touch('touchEnd');
  await page.waitForTimeout(300);
  check(await page.evaluate(() => document.querySelector('#program-palette').scrollTop) > 80, 'finger: the palette scrolls');
  await page.context().close();
}

try {
  await Promise.all([mouse(), finger()]);
} catch (err) {
  check(false, 'ran to the end', err.message.split('\n')[0]);
}
await browser.close();
console.log(failed ? `${failed} FAILED` : 'All block editor checks passed.');
process.exit(failed ? 1 : 0);
