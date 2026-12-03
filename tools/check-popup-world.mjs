// Holds Pop-Up World (edusim-hour-of-code-plan.md) to its promise, through the real apps:
//
//   npx vite --port 5193 --strictPort      (in Stages/)
//   npx vite --port 5173 --strictPort      (in the repo root: the main app; APP_URL=http://localhost:5183/ for HiFi)
//   node tools/check-popup-world.mjs [--only id,id] [--shots dir]
//   BASE=http://localhost:8117/ node tools/check-popup-world.mjs --prod
//       the classroom path on PRODUCTION builds served together (/app/, /stages/ side by side, the
//       Stages/tools/check-roundtrip.mjs layout): ?project= link, 🌍 3D, Open in Edusim, and the
//       stage arrives with its three programmed models, saved.
//
// For each of the six example projects it builds the project in Stages, converts it into My World,
// and checks that:
//   - the three Model Database models arrive as catalog-model records with their typed programs,
//     names and homeFromRecord, standing BESIDE the stage (never in front of it) and clear of each other;
//   - THE BRIDGE: the stage's broadcast of the theme word starts every 3D model listening for it, a 3D
//     `say` reaches the stage's `when I receive`, a stage never hears its own broadcast back, and a
//     `tell` to another name does not reach it;
//   - every model stays beside the stage for six seconds after the word, moving, walking or going back to start;
//   - the ▶ Play camera widens to take the models in;
// and, with --shots, photographs the Play view a moment after the word is sent: LOOK at them.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STAGES = process.env.STAGES_URL || 'http://localhost:5193/';
const APP = process.env.APP_URL || 'http://localhost:5173/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const only = arg('--only')?.split(',');
const shots = arg('--shots');
if (shots) mkdirSync(shots, { recursive: true });

const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal'] });
let failures = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail && !ok ? `  (${detail})` : ''}`); if (!ok) failures++; };

if (process.argv.includes('--prod')) {
  const BASE = process.env.BASE || 'http://localhost:8080/';
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
  const stages = await ctx.newPage();
  await stages.goto(`${BASE}stages/?project=popup-mission-control`, { waitUntil: 'load' });
  await stages.waitForFunction(() => /Mission Control/.test(document.querySelector('.title-input')?.value || ''), null, { timeout: 60000 });
  check('the Mission Control example opens by its link', true);
  await stages.click('button.to3d');
  await stages.waitForSelector('.t3-modal canvas');
  const [app] = await Promise.all([ctx.waitForEvent('page'), stages.click('[data-go="app"]')]);
  await app.waitForLoadState('load');
  let recs = [];
  for (let i = 0; i < 120 && recs.filter((r) => r.kind === 'catalog-model').length < 3; i++) {
    await app.waitForTimeout(500);
    recs = await app.evaluate(() => new Promise((resolve) => {
      const req = indexedDB.open('3dcoder-world');
      req.onsuccess = () => {
        const d = req.result;
        const store = [...d.objectStoreNames][0];
        const all = d.transaction(store).objectStore(store).getAll();
        all.onsuccess = () => resolve(all.result.map((r) => ({ kind: r.kind, model: r.model, mode: r.programMode, name: r.objectName })));
        all.onerror = () => resolve([]);
      };
      req.onerror = () => resolve([]);
    }));
  }
  check('Open in Edusim: the stage arrives, saved', recs.some((r) => r.kind === 'stages-project'));
  const models = recs.filter((r) => r.kind === 'catalog-model');
  check('...with its three models, typed programs and names, saved', models.length === 3 && models.every((m) => m.mode === 'text' && m.name), JSON.stringify(models));
  await app.waitForTimeout(6000);
  if (shots) await app.screenshot({ path: `${shots}/prod-arrival.jpg`, type: 'jpeg', quality: 80 });
  check('no page errors', !errors.length, errors.join(' | '));
  await browser.close();
  console.log(failures ? `\n${failures} failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}

const stagesPage = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await stagesPage.goto(STAGES, { waitUntil: 'load' });
await stagesPage.waitForFunction(() => window.__stages?.project, null, { timeout: 30000 });
const appPage = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const appErrors = [];
appPage.on('pageerror', (e) => appErrors.push(e.message));
await appPage.goto(APP, { waitUntil: 'load' });
await appPage.waitForFunction(() => window.__debug?.registry?.count > 0, null, { timeout: 60000 });
await appPage.waitForTimeout(1500);

const specs = await stagesPage.evaluate(async () => {
  const { default: popup } = await import('/src/templates/learning/popup.js');
  return popup.map((s) => ({ id: s.id, word: s.popup.word, world3d: s.world3d.map(({ slot, model, name, job, program }) => ({ slot, model, name, job, program })) }));
});

for (const spec of specs.filter((s) => !only || only.includes(s.id))) {
  const text = await stagesPage.evaluate(async (id) => {
    const a = window.__stages;
    const { GALLERY } = await a.loadGallery();
    const project = await GALLERY.find((g) => g.id === id).build();
    await a.setProject(project, { fresh: true });
    const { toFileText } = await import('/src/project/Project.js');
    return toFileText(a.project);
  }, spec.id);
  check(`${spec.id}: the saved project carries its world3d`, JSON.parse(text).world3d?.length === 3);

  const r = await appPage.evaluate(async ([text, spec]) => {
    const d = window.__debug;
    d.worldStore.setChanged(false);
    await d.stagesLink.convert({ type: 'convert', title: spec.id, layout: 'set', size: 'life', preset: 'empty', projectText: text });
    const items = [...d.registry.items.values()];
    const stageItem = items.find((i) => i.record?.kind === 'stages-project' && i.record.title === spec.id);
    const stage = stageItem.object3D.userData.stagesProject;
    const root = stageItem.object3D;
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert();
    const models = items.filter((i) => i.record?.kind === 'catalog-model' && spec.world3d.some((m) => m.model === i.record.model));
    const out = { models: [], halfW: stage.W / 2 };
    for (const i of models) {
      // At its saved size: the arrival pop overshoots it for a moment.
      const live = i.object3D.scale.clone();
      i.object3D.scale.fromArray(i.record.transform.scale);
      i.object3D.updateMatrixWorld(true);
      const box = new d.THREE.Box3().setFromObject(i.object3D);
      i.object3D.scale.copy(live);
      const xs = [];
      for (const x of [box.min.x, box.max.x]) for (const z of [box.min.z, box.max.z]) xs.push(new d.THREE.Vector3(x, 0, z).applyMatrix4(inv).x);
      out.models.push({
        model: i.record.model, name: i.record.objectName, text: !!i.record.programText, mode: i.record.programMode,
        blocks: i.record.program?.length || 0, home: !!i.record.homeFromRecord,
        minX: Math.min(...xs), maxX: Math.max(...xs), id: i.record.id,
        runningBefore: d.programManager.isRunning(i.record.id),
      });
    }
    // THE BRIDGE, stage to world: the stage's own broadcast, as its script would send it.
    let echoed = 0;
    const realReceive = stage.runtime.receive.bind(stage.runtime);
    stage.runtime.receive = (m) => { echoed++; return realReceive(m); };
    stage.runtime.broadcast(spec.word);
    out.echoed = echoed;
    stage.runtime.receive = realReceive;
    for (const m of out.models) m.runningAfter = d.programManager.isRunning(m.id);
    // Every model must keep beside the stage the whole time, not just where it starts: one always moving,
    // one that walks once the word arrives, and one whose `go back to start` must not send it into the
    // stage (it did, once: the programs started before the model was moved beside the stage). Sampled for
    // six seconds after the word; the rover waits three, then drives for about two.
    out.lap = {};
    for (const m of out.models) {
      const w = spec.world3d.find((x) => x.model === m.model);
      if (!w) continue;
      const obj = d.registry.get(m.id).object3D;
      let worst = -Infinity;
      for (let i = 0; i < 48; i++) {
        await new Promise((r) => setTimeout(r, 125));
        const box = new d.THREE.Box3().setFromObject(obj);
        const xs = [];
        for (const x of [box.min.x, box.max.x]) for (const z of [box.min.z, box.max.z]) xs.push(new d.THREE.Vector3(x, 0, z).applyMatrix4(inv).x);
        // how far into the stage's width the model reaches, from whichever side it stands on
        worst = Math.max(worst, m.minX > 0 ? out.halfW - Math.min(...xs) : Math.max(...xs) + out.halfW);
      }
      out.lap[m.model] = worst;
    }

    // ...and world to stage: a word one of the models says (the Level-up: the 3D world answers).
    const said = spec.world3d.map((m) => m.program.split('\n').map((l) => l.trim().match(/^say (\w+)$/)?.[1]).find(Boolean)).find(Boolean);
    out.said = said || null;
    if (said) {
      const before = stage.runtime.threads?.length ?? 0;
      const got = [];
      const real = stage.runtime.receive.bind(stage.runtime);
      stage.runtime.receive = (m) => { const s = real(m); got.push(s.length); return s; };
      d.programManager.broadcast(said, null, { to: 'nobody-by-this-name' });
      const toOther = got.length;
      d.programManager.broadcast(said, null);
      stage.runtime.receive = real;
      out.toOther = toOther;
      out.heard = got.slice(toOther).reduce((a, b) => a + b, 0);
      out.threadsBefore = before;
    }
    // The play camera takes the models in.
    out.actors = stage.measureActors();
    window.__popupStage = stage;
    return out;
  }, [text, spec]);

  check(`${spec.id}: three models placed`, r.models.length === 3, `${r.models.length}`);
  for (const m of r.models) {
    check(`${spec.id}: ${m.model} carries its typed program, its name and homeFromRecord`, m.text && m.mode === 'text' && m.blocks > 0 && m.home && !!m.name, JSON.stringify(m));
    check(`${spec.id}: ${m.model} stands beside the stage, not in front of it`, m.minX > r.halfW || m.maxX < -r.halfW, `x ${m.minX.toFixed(1)}..${m.maxX.toFixed(1)}, stage ±${r.halfW.toFixed(1)}`);
  }
  const sorted = [...r.models].sort((a, b) => a.minX - b.minX);
  check(`${spec.id}: the models do not overlap each other`, sorted.every((m, i) => i === 0 || m.minX >= sorted[i - 1].maxX - 0.01));
  for (const w of spec.world3d) {
    const m = r.models.find((x) => x.model === w.model);
    if (!m) continue;
    if (w.job === 'moving') check(`${spec.id}: ${w.model} is moving from the start`, m.runningBefore);
    else check(`${spec.id}: ${w.model} waits, then starts when the stage broadcasts "${spec.word}"`, !m.runningBefore && m.runningAfter, JSON.stringify(m));
  }
  check(`${spec.id}: the stage does not hear its own broadcast back`, r.echoed === 0, `${r.echoed}`);
  if (r.said) {
    check(`${spec.id}: a tell to another name does not reach the stage`, r.toOther === 0, `${r.toOther}`);
    check(`${spec.id}: the 3D world's "${r.said}" starts the stage's when I receive`, r.heard > 0, `${r.heard}`);
  }
  for (const [model, reach] of Object.entries(r.lap)) {
    check(`${spec.id}: ${model} stays beside the stage after the word, moving or not`, reach < 0, `reaches ${reach.toFixed(1)}ft into the stage's width`);
  }
  check(`${spec.id}: the Play camera widens to show the models`, !!r.actors && r.actors.kw > 1.05, JSON.stringify(r.actors));

  if (shots) {
    await appPage.evaluate(() => window.__popupStage.play());
    await appPage.waitForTimeout(2500);
    await appPage.screenshot({ path: `${shots}/${spec.id}-1.jpg`, quality: 80, type: 'jpeg' });
    await appPage.evaluate((word) => window.__popupStage.runtime.broadcast(word), spec.word);
    await appPage.waitForTimeout(900);
    await appPage.screenshot({ path: `${shots}/${spec.id}-2.jpg`, quality: 80, type: 'jpeg' });
    await appPage.evaluate(() => window.__popupStage.stop());
  }
}

check('no page errors in the 3D app', appErrors.length === 0, appErrors.slice(0, 3).join(' | '));
await browser.close();
console.log(failures ? `\n${failures} failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
