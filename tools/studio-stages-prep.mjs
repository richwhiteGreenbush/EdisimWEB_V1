// Builds the Edusim Stages projects the studio's "stages" template films, in the Stages app itself,
// and saves each as the same project file Convert to 3D World hands over, so the stages in the video
// are the real projects running in the real 3D stage object. Also writes the gallery list the
// drawn Project Database reads, and one CHANGED copy for the "change it" shot.
//
//   (cd Stages && npx vite --port 5193 --strictPort)     # the Stages dev server
//   node tools/studio-stages-prep.mjs
//
// Output: studio-output/stages-projects/ (gitignored), fetched by src/studio/StudioStages.js.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'studio-output/stages-projects');
const URL_ = process.env.STAGES_URL || 'http://localhost:5193/';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const STUDIO_STAGES = ['water-cycle', 'volcano', 'moon-phases', 'polygon-turtle', 'kepler-orbits', 'pizza-fractions', 'galton-board', 'butterfly-garden', 'catch', 'popup-mission-control'];

mkdirSync(OUT, { recursive: true });
const { chromium } = await import(pathToFileURL(resolve(ROOT, 'book/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto(URL_, { waitUntil: 'load' });
await page.waitForFunction(() => window.__stages?.project, null, { timeout: 30000 });

for (const id of STUDIO_STAGES) {
  const text = await page.evaluate(async (id) => {
    const a = window.__stages;
    const { GALLERY } = await a.loadGallery();
    const { toFileText } = await import('/src/project/Project.js');
    const project = await GALLERY.find((g) => g.id === id).build();
    return toFileText(project);
  }, id);
  writeFileSync(resolve(OUT, `${id}.json`), text);
  console.log('wrote', id, `${Math.round(text.length / 1024)} KB`);
}

// The change the video makes on screen: The Polygon Turtle's first script draws a pentagon; the
// student changes one number and it draws an octagon. Built from the project's own spec, changed
// only in that one line, exactly as typing 8 into the block would change it.
const changed = await page.evaluate(async () => {
  const { LEARNING_SPECS } = await import('/src/templates/learning/index.js');
  const { buildLearning } = await import('/src/templates/learning/kit.js');
  const { toFileText } = await import('/src/project/Project.js');
  const spec = LEARNING_SPECS.find((s) => s.id === 'polygon-turtle');
  const before = spec.scripts.Stage;
  const after = before.replace('set "sides" to 5', 'set "sides" to 8');
  if (after === before) throw new Error('polygon-turtle no longer starts with set "sides" to 5');
  return toFileText(await buildLearning({ ...spec, scripts: { ...spec.scripts, Stage: after } }));
});
writeFileSync(resolve(OUT, 'polygon-turtle-8.json'), changed);
console.log('wrote polygon-turtle-8 (sides 5 -> 8)');

// What the drawn Project Database shows: the real list, in the real panel's order.
const gallery = await page.evaluate(async () => {
  const { GALLERY } = await window.__stages.loadGallery();
  const list = [...GALLERY.filter((g) => g.learning), ...GALLERY.filter((g) => !g.learning)];
  return list.map((g) => ({ id: g.id, title: g.title, kind: g.kind, subject: g.subject, grades: g.grades, blurb: g.blurb }));
});
writeFileSync(resolve(OUT, 'gallery.json'), JSON.stringify(gallery));
console.log('wrote gallery.json', gallery.length, 'projects');

// The scripts the drawn editor shows, as the Stages Text view prints them.
const scripts = await page.evaluate(async () => {
  const { LEARNING_SPECS } = await import('/src/templates/learning/index.js');
  const pick = (id, who) => LEARNING_SPECS.find((s) => s.id === id).scripts[who];
  return { sun: pick('water-cycle', 'Sun'), polygon: pick('polygon-turtle', 'Stage'), popupButton: pick('popup-mission-control', 'Button') };
});
writeFileSync(resolve(OUT, 'scripts.json'), JSON.stringify(scripts));
await browser.close();
