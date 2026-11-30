// What a session did in Edusim Stages, for the stats page (/worlds/stats.php, per Rich, 2026-11-29).
//
// Counted through the site's own counter, window.edusimCount (docs/assets/edusim-analytics.js),
// which is absent in development and for anyone sending Do Not Track or Global Privacy Control, so
// every call here is optional and nothing waits on it. Each (event, item) is sent at most ONCE per
// page session, so a number on the stats page means "sessions that did this".
//
// NOTHING ABOUT THE WORK ITSELF IS SENT: no title, sprite name, text or script. An item is one of a
// fixed set of words: an official project id (they are public: ?project=<id>), a block TYPE from
// the block table, or one of the few words below. The server checks every one against the same
// lists (EdusimWorldDatabase/lib/stats.php) and stores anything else as `other`.
//
//   opened   official id | new | file | shared | from-3d | resumed
//   created  blank                 a new project got its first change
//   edited   official id | own     an opened project got its first change (a remix, or own work)
//   flag     official id | own | blank   the green flag was pressed
//   block    a block type          every block type in the project when the flag was pressed
//   to3d     <layout>-<size>       Convert to 3D World
//   back3d   app | hifi            Back to 3D world
import { walkProjectBlocks } from './project/Project.js';

const PATH = '/stages/';
const OWN = new Set(['new', 'file', 'shared', 'from-3d', 'resumed']);
const counted = new Set();
const MAX_PER_SESSION = 160;
let origin = null;
let changedSinceOpen = false;
let builtSent = false;

function count(kind, detail) {
  try { window.edusimCount?.(kind, PATH, detail); } catch { /* counting is never why something fails */ }
}

export function countStages(event, item) {
  const key = `${event}|${item}`;
  if (counted.has(key) || counted.size >= MAX_PER_SESSION) return;
  counted.add(key);
  count('stages', { app: 'stages', event, item: String(item) });
}

// Once, at boot: this session opened Edusim Stages.
export function countAppOpened() {
  count('app');
}

// A project arrived: where it came from, which decides what its first change counts as.
export function projectOpened(from) {
  origin = from || 'new';
  changedSinceOpen = false;
  countStages('opened', origin);
}

// Every change goes through App.changed(); only the first after an open is counted.
export function projectChanged() {
  if (!origin || changedSinceOpen) return;
  changedSinceOpen = true;
  if (!builtSent) {
    builtSent = true;
    count('built');
  }
  if (origin === 'new') countStages('created', 'blank');
  else countStages('edited', OWN.has(origin) ? 'own' : origin);
}

// The green flag: which project ran, and every block type in it.
export function flagPressed(project) {
  countStages('flag', origin === 'new' || !origin ? 'blank' : OWN.has(origin) ? 'own' : origin);
  const types = new Set();
  for (const t of project?.targets || []) for (const s of t.scripts || []) walkProjectBlocks(s.blocks, (b) => b?.type && types.add(b.type));
  for (const type of types) countStages('block', type);
}
