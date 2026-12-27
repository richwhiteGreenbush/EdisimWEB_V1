// The menu's old words, put into its new ones, on boards that already exist.
//
// The menu became a bar of buttons in December 2026 (Menu.js), and "Menu ▸ Create Model" stopped
// being somewhere a student could go. But a board's text is PERSISTED: it is inside every world
// already published in both galleries, every file a student has downloaded and every shared link,
// and none of those can be edited from here. So the words are changed where a board is DRAWN
// (buildProp, and the guide-card generator), never in the record. This is the same fix, for the
// same reason, as secureFrameUrl() in WebUrl.js.
//
// Longest first: each rule must run before any shorter one that would match part of it.
const STEP = '\\s*(?:▸|→|>|›|,\\s*then)\\s*';
const MENU = `(?:☰\\s*)?Menu${STEP}`;
const RULES = [
  [`${MENU}Create Model${STEP}Load Object${STEP}`, 'Build ▸ '],
  [`${MENU}Create Model${STEP}`, 'Build ▸ '],
  [`${MENU}Create Model`, 'Press Build'],
  [`${MENU}Look Around`, 'Press Look'],
  [`${MENU}World Database`, 'Press Worlds'],
  [`${MENU}Model Database`, 'Press Models'],
  [`${MENU}Save World`, 'Press Save'],
  ['Create Model:', 'Press Build:'],
].map(([from, to]) => [new RegExp(from, 'g'), to]);
const OLD = /Menu|Create Model/;

export function menuWords(text) {
  if (!OLD.test(text)) return text;
  return RULES.reduce((out, [from, to]) => out.replace(from, to), text);
}

// Every string anywhere in a prop's options. Hands back the same object when nothing changed, and
// never writes to the one it was given, which is the record itself.
export function withMenuWords(value) {
  if (typeof value === 'string') return menuWords(value);
  if (!value || typeof value !== 'object') return value;
  let changed = false;
  const next = Array.isArray(value) ? [] : {};
  for (const key of Object.keys(value)) {
    next[key] = withMenuWords(value[key]);
    if (next[key] !== value[key]) changed = true;
  }
  return changed ? next : value;
}
