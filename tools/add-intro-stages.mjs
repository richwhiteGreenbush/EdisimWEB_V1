// Puts each world's intro stage (src/stages3d/intros.js) into the galleries' seed world files, both
// EdusimWorldDatabase/seed/worlds/ and EdusimHiFiWorldDatabase/seed/worlds/.
//
//   node tools/add-intro-stages.mjs [--dry-run]
//
// It APPENDS one record and changes nothing else in the file: re-exporting a world from its layout
// would also rewrite every other record's id and timestamp, and could carry layout changes nobody has
// looked at into a published world. Run twice, it replaces its own record rather than adding a second
// (an intro record is recognised by its `intro` field). The spawn and the theme come from the file's
// own world-spawn and world-theme records, and the ground height from SceneSetup's terrainHeightAt,
// the same function the export tool uses. Then re-seed with each gallery's tools/seed-presets.php,
// which updates a world in place under its slug.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) globalThis.crypto = webcrypto;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dry = process.argv.includes('--dry-run');

const { INTRO_SPOTS, introRecord, isIntroRecord } = await import('../src/stages3d/intros.js');
const { PRESET_WORLDS } = await import('../src/WorldPresets.js');
const { terrainHeightAt } = await import('../src/SceneSetup.js');
const { themeOf } = await import('../src/OldGround.js');
const { WORLD_THEMES, DEFAULT_THEME } = await import('../src/config.js');

let changed = 0;
let missing = 0;
for (const gallery of ['EdusimWorldDatabase', 'EdusimHiFiWorldDatabase']) {
  const dir = resolve(ROOT, gallery, 'seed/worlds');
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const key = f.replace(/\.json$/, '');
    const path = resolve(dir, f);
    let raw = readFileSync(path, 'utf8');
    const payload = JSON.parse(raw);
    // Edited as TEXT, so every byte before the new record stays exactly as it was (the files differ in
    // how they escape characters, and re-serialising would rewrite all of them). `records` is the last
    // key, so the file ends with the records' closing "]}". A previous run's intro is cut out first.
    const prior = payload.records.find((r) => isIntroRecord(r));
    if (prior) raw = raw.slice(0, raw.indexOf(`,{"id":"${prior.id}"`)) + raw.slice(raw.lastIndexOf(']}'));
    const tail = raw.lastIndexOf(']}');
    if (tail < 0 || !raw.slice(tail).trim().startsWith(']}')) throw new Error(`${f}: records is not the last key`);
    const ascii = !/[\u0080-\uffff]/.test(raw);
    const encode = (obj) => {
      const text = JSON.stringify(obj);
      return ascii ? text.replace(/[\u0080-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`) : text;
    };
    if (!INTRO_SPOTS[key]) { console.log(`NONE  ${gallery}/${f}: no spot for "${key}"`); missing++; continue; }
    const records = payload.records.filter((r) => !isIntroRecord(r));
    const spawnRec = records.find((r) => r.kind === 'world-spawn');
    const spawn = spawnRec ? { x: spawnRec.transform.position[0], z: spawnRec.transform.position[2] } : { x: 0, z: 6 };
    const themeName = themeOf(records.find((r) => r.kind === 'world-theme')) ?? DEFAULT_THEME;
    const theme = WORLD_THEMES[themeName] ?? WORLD_THEMES[DEFAULT_THEME];
    const label = PRESET_WORLDS[key]?.label || key;
    const intro = introRecord(key, { label, spawn, groundHeightAt: (x, z) => terrainHeightAt(theme, x, z) });
    if (!dry) writeFileSync(path, `${raw.slice(0, tail)},${encode(intro)}${raw.slice(tail)}`);
    changed++;
    const [x, y, z] = intro.transform.position;
    console.log(`ok    ${gallery.replace('Edusim', '').replace('WorldDatabase', '') || 'main'} ${key.padEnd(15)} at ${x}, ${y.toFixed(2)}, ${z}`);
  }
}
console.log(`${changed} files ${dry ? 'would be ' : ''}updated, ${missing} without a spot`);
process.exit(missing ? 1 : 0);
