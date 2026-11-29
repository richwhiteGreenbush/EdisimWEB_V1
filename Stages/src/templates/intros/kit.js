// THE WORLD INTROS' KIT (per Rich, 2026-11-29). Every 3D world has an Edusim Stage standing near the
// spawn point that introduces it, plays by itself when the student arrives, and can be opened in
// Edusim Stages and remixed. Each intro is DATA, one spec per world, built by `buildIntro()` into an
// ordinary Stages project through the learning projects' own kit, so every script in it is one a
// student can open, read and change.
//
//   {
//     key: 'park',                 // the world's PRESET_WORLDS key. PERSISTED: a stage record names it
//     title: 'The Park',           // the world's own title, as the gallery shows it
//     tagline: 'A great city park to explore',            // under the title, <= 44 characters
//     presenter: 'toon-riley',     // toon-riley | toon-maya | toon-leo | toon-sam | toon-robo | toon-zed
//     accent: '#3fb37f',           // the title ribbon's colour (a site colour reads best)
//     hello: 'Welcome! Let me show you round.',          // the presenter's first line, <= 40
//     finds: [                     // exactly three things that really are in the world, each <= 60
//       ['🦆', 'Two Canada geese paddle on the pond'],
//       ...
//     ],
//     code: 'Make the geese paddle round the pond',      // a real coding challenge from the world, <= 60
//     shot: 'docs/assets/screenshots/world_park.jpg',    // optional; this is the default
//   }
//
// The scenes, in a loop: Welcome (title, tagline, falling stars), three things to find, a coding
// challenge, and "make your own", which says how to open this very stage in Edusim Stages. The Stage's
// script runs them with `broadcast ... and wait`, so a student can add a scene by adding one line.
//
// The backdrop is the world's own screenshot, encoded as JPEG (a painted costume is PNG, and a photo
// as PNG is a megabyte). Everything else is painted at resolution 2, like the learning projects.
import { buildLearning, emoji } from '../learning/kit.js';
import { pruneAssets, stageOf } from '../../project/Project.js';
import { costumeFromBlob } from '../../project/assets.js';

export const PRESENTERS = ['toon-riley', 'toon-maya', 'toon-leo', 'toon-sam', 'toon-robo', 'toon-zed'];
export const LIMITS = { tagline: 44, hello: 40, find: 60, code: 60 };

const INK = '#1e2a3a';
const FONT = (px, w = 700) => `${w} ${px}px "Fredoka", "Nunito", system-ui, sans-serif`;

// Words wrapped to `maxW` pixels, shrinking the type until it fits `maxLines`.
function wrap(ctx, text, maxW, px, maxLines, weight = 700) {
  for (let size = px; size >= 18; size -= 2) {
    ctx.font = FONT(size, weight);
    const lines = [];
    let line = '';
    for (const word of String(text).split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= maxW || !line) line = next;
      else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { lines, size };
  }
  ctx.font = FONT(18, weight);
  return { lines: [String(text)], size: 18 };
}

// A sticker-book card: rounded, inked, with a hard offset shadow in `shadow`, and wrapped text.
// `kicker` is an optional small line above, in the shadow colour.
function card(text, { fill = '#ffffff', shadow = '#ffc93c', w = 520, px = 40, maxLines = 3, kicker = '' } = {}) {
  return () => {
    const m = document.createElement('canvas').getContext('2d');
    const pad = 26;
    const { lines, size } = wrap(m, text, w - pad * 2, px, maxLines);
    const kh = kicker ? 34 : 0;
    const h = Math.ceil(pad * 2 + kh + lines.length * size * 1.18);
    return [w + 16, h + 16, (ctx) => {
      ctx.fillStyle = shadow;
      ctx.beginPath(); ctx.roundRect(12, 12, w - 4, h - 4, 26); ctx.fill();
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx.roundRect(3, 3, w - 4, h - 4, 26); ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (kicker) {
        ctx.font = FONT(24, 700);
        ctx.fillStyle = INK;
        ctx.fillText(kicker.toUpperCase(), w / 2, pad + 12);
      }
      ctx.font = FONT(size);
      ctx.fillStyle = INK;
      lines.forEach((l, i) => ctx.fillText(l, w / 2, pad + kh + size * 1.18 * (i + 0.5) + 2));
    }];
  };
}

// The title ribbon: "Welcome to" over the world's name, on the accent colour.
function titleRibbon(title, accent) {
  return () => {
    const m = document.createElement('canvas').getContext('2d');
    const w = 800;
    const { lines, size } = wrap(m, title, w - 80, 86, 2, 700);
    const h = Math.ceil(70 + lines.length * size * 1.08 + 30);
    return [w + 20, h + 20, (ctx) => {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.roundRect(16, 16, w - 6, h - 6, 34); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.roundRect(4, 4, w - 6, h - 6, 34); ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = FONT(34, 600);
      ctx.fillStyle = '#ffffff';
      ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = INK;
      ctx.strokeText('WELCOME TO', w / 2, 46);
      ctx.fillText('WELCOME TO', w / 2, 46);
      ctx.font = FONT(size);
      lines.forEach((l, i) => {
        const y = 70 + size * 1.08 * (i + 0.5) + 6;
        ctx.lineWidth = 12;
        ctx.strokeText(l, w / 2, y);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(l, w / 2, y);
      });
    }];
  };
}

// A small pill with the editor's address on it.
function pill(text, fill = '#ffc93c') {
  return card(text, { fill, shadow: INK, w: 440, px: 30, maxLines: 1 });
}

// The world's screenshot, cover-cropped to 4:3, lifted a little so the cards read against it, as JPEG.
async function photoBackdrop(p, url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`);
  const img = await createImageBitmap(await res.blob());
  const W = 960;
  const H = 720;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const k = Math.max(W / img.width, H / img.height);
  const dw = img.width * k;
  const dh = img.height * k;
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, H * 0.55, 0, H);
  g.addColorStop(0, 'rgba(16, 40, 63, 0)');
  g.addColorStop(1, 'rgba(16, 40, 63, 0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.74));
  const costume = await costumeFromBlob(p, blob, 'World', { resolution: 2 });
  stageOf(p).costumes.unshift(costume);
  return costume;
}

const SCENES = ['find 1', 'find 2', 'find 3', 'code', 'remix'];
// A speech bubble wraps at about 20 characters, greedily, which leaves one word alone on the second
// line. A long hello is split at the space nearest its middle instead; the Text language has no way
// to write a line break, so a marker stands in for it and is swapped after the scripts are parsed.
const BREAK = '\u00a7';
function balanced(text) {
  const t = String(text);
  if (t.length <= 20) return t;
  let best = -1;
  for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (best < 0 || Math.abs(i - t.length / 2) < Math.abs(best - t.length / 2))) best = i;
  return best < 0 ? t : `${t.slice(0, best)}${BREAK}${t.slice(best + 1)}`;
}
function swapBreaks(node) {
  if (Array.isArray(node)) return node.forEach(swapBreaks);
  if (!node || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node)) {
    if (typeof v === 'string' && v.includes(BREAK)) node[k] = v.split(BREAK).join('\n');
    else swapBreaks(v);
  }
}
const q = (s) => String(s).replace(/"/g, "'");

// The spec as a learning spec, then built. `shotUrl` is where the screenshot can be fetched from.
export async function buildIntro(spec, { shotUrl } = {}) {
  const [f1, f2, f3] = spec.finds;
  const learning = {
    id: `intro-${spec.key}`,
    title: `${spec.title}: an introduction`,
    backdrops: [],
    sprites: [
      { name: 'Title', costumes: [['title', titleRibbon(spec.title, spec.accent)]], x: 0, y: 70, visible: false },
      { name: 'Tagline', costumes: [['tagline', card(spec.tagline, { px: 36, w: 540, maxLines: 2, shadow: spec.accent })]], x: 45, y: -105, visible: false },
      { name: 'Icon', costumes: [['find 1', emoji(f1[0], 150)], ['find 2', emoji(f2[0], 150)], ['find 3', emoji(f3[0], 150)], ['code', emoji('💻', 150)], ['remix', emoji('✏️', 150)]], x: -150, y: 40, visible: false },
      {
        name: 'Card',
        costumes: [
          ['find 1', card(f1[1], { kicker: 'Can you find it?', shadow: '#3fb37f' })],
          ['find 2', card(f2[1], { kicker: 'Can you find it?', shadow: '#3d8bf2' })],
          ['find 3', card(f3[1], { kicker: 'Can you find it?', shadow: '#8a5cf5' })],
          ['code', card(spec.code, { kicker: 'Coding challenge', shadow: '#f2a541', fill: '#fff8e6' })],
          ['remix', card('Make your own! Click this stage, then choose Edit in Stages.', { kicker: 'This stage is a program', shadow: '#e0455f' })],
        ],
        x: 80, y: 40, visible: false,
      },
      { name: 'Web', costumes: [['address', pill('edusim3dweb.com/stages')]], x: 80, y: -60, visible: false },
      { name: 'Star', lib: 'item-star', x: 0, y: 200, size: 40, visible: false },
      { name: 'Guide', lib: spec.presenter, use: ['idle', 'talk', 'cheer0'], x: -185, y: -100, size: 62 },
    ],
    scripts: {
      // One line per scene: add a scene by adding a broadcast and a "when I receive" for it.
      Stage: `
when flag clicked:
    switch backdrop to "World"
    forever:
        broadcast "welcome" and wait
        broadcast "find 1" and wait
        broadcast "find 2" and wait
        broadcast "find 3" and wait
        broadcast "code" and wait
        broadcast "remix" and wait
`,
      Title: `
when flag clicked:
    hide

when I receive "welcome":
    go to x: 0 y: 230
    show
    go to "front" layer
    glide 0.8 secs to x: 0 y: 80
    repeat 2:
        change size by 6
        wait 0.15 seconds
        change size by -6
        wait 0.15 seconds
    wait 4.5 seconds
    glide 0.6 secs to x: 0 y: 240
    hide
`,
      Tagline: `
when flag clicked:
    hide

when I receive "welcome":
    wait 1 seconds
    set "ghost" effect to 100
    go to x: 45 y: -105
    show
    go to "front" layer
    repeat 10:
        change "ghost" effect by -10
    wait 4.3 seconds
    hide
`,
      Star: `
when flag clicked:
    hide

when I receive "welcome":
    repeat 14:
        create clone of "myself"
        wait 0.12 seconds

when I start as a clone:
    go to x: (pick random -220 to 220) y: 190
    set size to (pick random 20 to 45) %
    show
    repeat 50:
        change y by -7
        turn right 8 degrees
    delete this clone
`,
      Icon: `
when flag clicked:
    hide
${SCENES.map((n) => `
when I receive "${n}":
    switch costume to "${n}"
    go to x: -150 y: 45
    set size to 10 %
    show
    repeat 9:
        change size by 10
    repeat 4:
        turn right 4 degrees
        wait 0.2 seconds
        turn left 4 degrees
        wait 0.2 seconds
    wait 3.4 seconds
    hide
`).join('')}`,
      Card: `
when flag clicked:
    hide
${SCENES.map((n) => `
when I receive "${n}":
    switch costume to "${n}"
    go to x: 85 y: 45
    set "ghost" effect to 100
    show
    repeat 10:
        change "ghost" effect by -10
    wait ${n === 'remix' ? 7.2 : 5.2} seconds
    hide
`).join('')}`,
      Web: `
when flag clicked:
    hide

when I receive "remix":
    wait 1 seconds
    go to x: 85 y: -70
    show
    repeat 3:
        change size by 8
        wait 0.2 seconds
        change size by -8
        wait 0.2 seconds
    wait 4.5 seconds
    hide
`,
      Guide: `
when flag clicked:
    go to x: -185 y: -100
    switch costume to "idle"

when I receive "welcome":
    switch costume to "talk"
    say "${q(balanced(spec.hello))}" for 3.5 seconds
    switch costume to "idle"

${["find 1", "find 2", "find 3"].map((n) => `when I receive "${n}":
    repeat 2:
        change y by 12
        wait 0.12 seconds
        change y by -12
        wait 0.12 seconds
`).join("\n")}
when I receive "code":
    switch costume to "talk"
    say "Try it here!" for 2 seconds
    switch costume to "idle"

when I receive "remix":
    switch costume to "cheer0"
    say "You can change me!" for 3 seconds
    switch costume to "idle"
`,
    },
  };
  const p = await buildLearning(learning);
  for (const t of p.targets) swapBreaks(t.scripts);
  await photoBackdrop(p, shotUrl);
  // The photo is the only backdrop; drop the blank the kit starts with.
  const stage = stageOf(p);
  stage.costumes = stage.costumes.filter((c) => c.name === 'World');
  stage.currentCostume = 0;
  // A library sprite brings all its costumes' pictures; only the ones it kept should travel.
  pruneAssets(p);
  return p;
}
