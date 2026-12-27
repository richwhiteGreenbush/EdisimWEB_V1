// Builds every world intro (src/templates/intros/) into a Stages project file, in the browser,
// and writes it where the 3D apps fetch it from: public/intros/<key>.edusim-stages.json in the main
// app AND in HiFi (each has its own public folder). Needs the Stages dev server on 5193.
//
//   node Stages/tools/build-intros.mjs [--only park,moon] [--shots dir]
//   node Stages/tools/build-intros.mjs --project catch=theatre      an official project, for a stage that is a game to
//                                                                  play (kit.js's stage()) rather than an introduction
//
// --shots photographs each intro at the start of every scene, so a person can LOOK at them.
// It checks each spec first: the right number of finds, the length limits, a known presenter and
// a screenshot that exists, and it fails rather than writing a project with a hole in it.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const onlyAt = args.indexOf('--only'); // --only park,moon or --only=park,moon
const only = (onlyAt >= 0 ? args[onlyAt + 1] || '' : (args.find((a) => a.startsWith('--only=')) || '').slice(7)).split(',').filter(Boolean);
if (onlyAt >= 0 && !only.length) { console.error('--only needs world keys'); process.exit(1); }
const shotsAt = args.indexOf('--shots');
const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1]) : null;
const URL_ = process.env.STAGES_URL || 'http://localhost:5193/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function shotFile(key, spec) {
  if (spec.shot) return resolve(ROOT, spec.shot);
  for (const d of ['docs/assets/screenshots', 'EdusimHiFiWorldDatabase/seed/shots']) {
    const f = resolve(ROOT, d, `world_${key}.jpg`);
    if (existsSync(f)) return f;
  }
  return null;
}

const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(URL_, { waitUntil: 'load' });
await page.waitForFunction(() => window.__stages?.project, null, { timeout: 30000 });

const project = args.indexOf('--project');
if (project >= 0) {
  const [id, key] = args[project + 1].split('=');
  const text = await page.evaluate(async (wanted) => {
    const { GALLERY } = await import('/src/templates/index.js');
    const { toFileText } = await import('/src/project/Project.js');
    return toFileText(await GALLERY.find((g) => g.id === wanted).build());
  }, id);
  for (const dir of ['public/intros', 'HiFi/public/intros']) writeFileSync(resolve(ROOT, dir, `${key}.edusim-stages.json`), text);
  console.log(`ok    ${key} is ${id}: ${(text.length / 1024).toFixed(0)} KB`);
  await browser.close();
  process.exit(0);
}

const specs = await page.evaluate(async () => {
  const { INTRO_SPECS } = await import('/src/templates/intros/index.js');
  const { PRESENTERS, LIMITS } = await import('/src/templates/intros/kit.js');
  return { list: INTRO_SPECS.map((s) => ({ ...s })), PRESENTERS, LIMITS };
});
const { PRESENTERS, LIMITS } = specs;

let failed = 0;
const seen = new Set();
for (const s of specs.list) {
  if (only.length && !only.includes(s.key)) continue;
  const bad = [];
  if (seen.has(s.key)) bad.push('duplicate key');
  seen.add(s.key);
  for (const f of ['key', 'title', 'tagline', 'presenter', 'accent', 'hello', 'code']) if (!s[f]) bad.push(`no ${f}`);
  if (!PRESENTERS.includes(s.presenter)) bad.push(`unknown presenter ${s.presenter}`);
  if (!Array.isArray(s.finds) || s.finds.length !== 3) bad.push('needs exactly 3 finds');
  for (const [f, max] of [['tagline', LIMITS.tagline], ['hello', LIMITS.hello], ['code', LIMITS.code]]) if ((s[f] || '').length > max) bad.push(`${f} is ${s[f].length} > ${max}`);
  for (const [e, t] of s.finds || []) { if (!e || !t) bad.push('a find needs an emoji and a line'); else if (t.length > LIMITS.find) bad.push(`find "${t}" is ${t.length} > ${LIMITS.find}`); }
  const shot = shotFile(s.key, s);
  if (!shot) bad.push('no screenshot');
  if (bad.length) { console.log(`FAIL  ${s.key}: ${bad.join('; ')}`); failed++; continue; }

  const out = await page.evaluate(async ([key, shotUrl, wantShots]) => {
    const { INTRO_BY_KEY } = await import('/src/templates/intros/index.js');
    const { buildIntro } = await import('/src/templates/intros/kit.js');
    const { toFileText } = await import('/src/project/Project.js');
    const p = await buildIntro(INTRO_BY_KEY.get(key), { shotUrl });
    const text = await toFileText(p);
    const pics = [];
    const warnings = [];
    if (wantShots) {
      const a = window.__stages;
      await a.setProject(p, { fresh: true });
      // Run on the virtual clock and photograph each scene.
      const frames = [75, 230, 410, 590, 770, 960];
      const sheet = document.createElement('canvas');
      sheet.width = 1440; sheet.height = 720;
      let done = 0;
      for (const [i, f] of frames.entries()) {
        a.runVirtual(f - done, [], { flag: done === 0 });
        done = f;
        const c = document.createElement('canvas'); c.width = 960; c.height = 720; a.renderer.compositeTo(c.getContext('2d'), 0, 0, 960, 720); sheet.getContext('2d').drawImage(c, (i % 3) * 480, Math.floor(i / 3) * 360, 480, 360);
      }
      pics.push(sheet.toDataURL('image/jpeg', 0.85));
      warnings.push(...(a.runtime?.warnings || []));
    }
    return { text, pics, warnings };
  }, [s.key, `/@fs${shot}`, !!shots]);

  for (const dir of ['public/intros', 'HiFi/public/intros']) {
    mkdirSync(resolve(ROOT, dir), { recursive: true });
    writeFileSync(resolve(ROOT, dir, `${s.key}.edusim-stages.json`), out.text);
  }
  if (shots) {
    mkdirSync(shots, { recursive: true });
    out.pics.forEach((d) => writeFileSync(resolve(shots, `${s.key}.jpg`), Buffer.from(d.split(',')[1], 'base64')));
  }
  console.log(`ok    ${s.key}: ${(out.text.length / 1024).toFixed(0)} KB${out.warnings.length ? `  WARNINGS ${out.warnings.join(' | ')}` : ''}`);
  if (out.warnings.length) failed++;
}
if (errors.length) { console.log('page errors:', errors); failed++; }
await browser.close();
console.log(failed ? `${failed} failed` : 'all built');
process.exit(failed ? 1 : 0);
