// Holds the Model Museum template's words to the catalogue. Run it after editing
// src/studio/StudioCollections.js: every exhibit has to be a real model, every year has to
// appear on that model's own card, and the search shown on screen has to really return the
// exhibit it then places.
import { COLLECTIONS } from '../src/studio/StudioCollections.js';
import { MODEL_BY_ID, MODELS, searchModels } from '../src/models/catalog.js';

let bad = 0;
const fail = (msg) => { bad++; console.error(`  FAIL ${msg}`); };
for (const [key, c] of Object.entries(COLLECTIONS)) {
  console.log(key);
  const ids = new Set(c.exhibits.map((e) => e.model));
  for (const e of c.exhibits) {
    const m = MODEL_BY_ID.get(e.model);
    if (!m) { fail(`${e.model} is not in the catalogue`); continue; }
    const card = [m.title, m.blurb, ...m.facts].join(' ');
    if (!card.includes(e.year)) fail(`${e.model}: "${e.year}" is not on its card`);
    if (e.line.split(' ').length > 7) fail(`${e.model}: "${e.line}" is too long for a lower third`);
    const half = c.hall.width / 2;
    if (Math.abs(e.at[0]) >= half || e.at[1] <= 0 || e.at[1] >= c.hall.length) fail(`${e.model} stands outside the hall`);
  }
  for (const id of [...c.tour, c.finale, c.sign, c.search.model]) if (!ids.has(id)) fail(`${id} is named but not an exhibit`);
  if (!searchModels(c.search.query, MODELS).some((m) => m.id === c.search.model)) fail(`searching "${c.search.query}" does not return ${c.search.model}`);
  if (!MODEL_BY_ID.get(c.finale)?.program) fail(`the finale ${c.finale} has no starter program to run`);
}
console.log(bad ? `${bad} problem(s)` : 'All good.');
process.exitCode = bad ? 1 : 0;
