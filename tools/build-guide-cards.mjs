// Builds the Hands-On Guide's generated half from the data in tools/guide-cards/:
//
//   worlds.mjs     fifteen more world cards        -> docs/guide/<slug>.html
//   stages.mjs     fifteen Edusim Stages cards     -> docs/guide/stage-<slug>.html
//   tutorials.mjs  fifteen more build-alongs       -> a region of docs/guide/tutorials.html
//   extra.mjs      lesson plans for older pages that had none
//
// and the regions of docs/guide/index.html, tutorials.html and teachers.html between
// `<!-- BEGIN generated:NAME -->` and `<!-- END generated:NAME -->`. Everything outside those
// markers is hand-written and left alone.
//
//   node tools/build-guide-cards.mjs           write the pages
//   node tools/build-guide-cards.mjs --check   only check the data, write nothing
//
// WHAT IS CHECKED, because a card a student follows has to work:
// - a world card's quick starts are NOT in the data at all. They are read from that world's own
//   activity boards in EdusimWorldDatabase/seed/worlds/<key>.json, which is what the gallery seeds
//   from, so a card and the board standing in the world cannot disagree.
// - every Edusim block sequence (a board's, or one in the data) is compiled as Basic Beginner by
//   src/textcode, and the card prints the typed version only when it compiles.
// - every Edusim Stages script is written in the Stages Text view's language and compiled by
//   Stages/src/text/text.js; one that does not compile stops the build.
// - Model Database ids and Stages project ids are looked up in their tables.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Assign in Google Classroom: Classroom's own share page, a plain link (src/Classroom.js says why).
const CLASSROOM = 'https://classroom.google.com/share?url=';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GUIDE = resolve(ROOT, 'docs/guide');
const CHECK_ONLY = process.argv.includes('--check');
// --draft writes pages while the data is still incomplete (the counts are not enforced).
const DRAFT = process.argv.includes('--draft');

const { WORLD_CARDS } = await import('./guide-cards/worlds.mjs');
const { STAGE_CARDS } = await import('./guide-cards/stages.mjs');
const { TUTORIALS } = await import('./guide-cards/tutorials.mjs');
const { EXTRA_PLANS } = await import('./guide-cards/extra.mjs');
const textcode = await import('../src/textcode/index.js');
const { parseScripts } = await import('../Stages/src/text/text.js');
const { BLOCKS: STAGE_BLOCKS } = await import('../Stages/src/blocks/defs.js');
const { GALLERY } = await import('../Stages/src/templates/index.js');
const { MODELS } = await import('../src/models/catalog.js');

const problems = [];
const fail = (msg) => problems.push(msg);

// --- small helpers ------------------------------------------------------------------------

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Data fields marked as HTML may carry <b>, <em>, <span class="key"> and links. Plain fields are escaped.
const H = (s) => String(s ?? '');

const PATHS = {
  building: { name: 'Building', emoji: '🔨', href: 'builder.html', also: 'tutorials.html', colour: '#c2521f', blurb: 'Make models out of simple shapes, or place ready-made ones.' },
  blocks: { name: 'Block coding', emoji: '🧩', href: 'coding.html', also: 'tutorials.html#move', colour: '#6b3fa0', blurb: 'Program anything with drag-and-drop blocks.' },
  typing: { name: 'Typing Code', emoji: '⚡', href: 'text-coding.html', also: 'text-coding.html', colour: '#2f8a46', blurb: 'Type the same programs in Python-style code.' },
};
function pathOf(item, where) {
  const p = PATHS[item.path];
  if (!p) fail(`${where}: path must be one of ${Object.keys(PATHS).join(', ')}, not "${item.path}"`);
  return p || PATHS.blocks;
}
const pathChip = (p, id) => `<a class="path-chip no-print" href="index.html#path-${id}" style="--pc: ${p.colour};" title="This card is on the ${esc(p.name)} path">${p.emoji} Path: <b>${esc(p.name)}</b></a>`;
const pathKey = (p) => Object.keys(PATHS).find((k) => PATHS[k] === p);

const MODEL_IDS = new Map(MODELS.map((m) => [m.id, m]));
const PROJECT_IDS = new Map(GALLERY.map((g) => [g.id, g]));

// --- Edusim blocks: a board's steps, and their typed version ---------------------------------

const CAT_CLASS = { control: 'ctrl', motion: 'motion', look: 'look', math: 'math' };
function blockList(steps, cls = 'blocks') {
  return `<ol class="${cls}">\n${steps.map((s) => `            <li class="blk ${CAT_CLASS[s.cat] || 'ctrl'} d${s.depth || 0}">${esc(s.text)}</li>`).join('\n')}\n        </ol>`;
}
// Steps -> Basic Beginner text -> compile -> print at both levels. Null when it does not compile,
// which is reported, since a board everyone can read should be typeable too.
function typed(steps, where) {
  // A board written for two objects ("on Echo:" / "on Hopper:") is two programs, and a typed
  // program belongs to one object, so it gets no typed box rather than a wrong one.
  if (steps.some((st) => /^on [^:]+:/.test(st.text.trim()))) return null;
  const src = steps.map((s) => `${'    '.repeat(s.depth || 0)}${s.text}`).join('\n');
  let out;
  try { out = textcode.compile(src, 1); } catch (e) { fail(`${where}: does not compile as Basic Beginner: ${e.message}`); return null; }
  const errs = (out.problems || out.errors || []).filter((p) => (p.severity || p.level || 'error') === 'error' || String(p.code || '').startsWith('E'));
  if (!out.blocks?.length || errs.length) {
    fail(`${where}: does not compile as Basic Beginner: ${errs.map((p) => p.message || p.code).join('; ') || 'no blocks'}\n${src}`);
    return null;
  }
  const txt = (lv) => { const r = textcode.printBlocks(out.blocks, lv); return typeof r === "string" ? r : r.text; };
  return { beginner: txt(1), pro: txt(2) };
}
function typedBox(t) {
  if (!t) return '';
  return `<details class="typed"><summary>⚡ Or type it</summary>
          <div class="typed-cols">
            <div><span class="typed-level">Basic Beginner</span><pre class="typed-code">${esc(t.beginner)}</pre></div>
            <div><span class="typed-level">Basic Pro</span><pre class="typed-code">${esc(t.pro)}</pre></div>
          </div>
          <p class="typed-note">Program → <span class="key">Basic Beginner</span> or <span class="key">Basic Pro</span> above the blocks, type it, Save. <a href="text-coding.html">The Typing Code card</a> has every command.</p>
        </details>`;
}

// --- Edusim Stages blocks: text in, labelled chips out ---------------------------------------

const SDEF = new Map([...(STAGE_BLOCKS instanceof Map ? STAGE_BLOCKS.values() : Object.values(STAGE_BLOCKS))].map((d) => [d.type, d]));
function stageLabel(block) {
  const def = SDEF.get(block.type);
  if (!def) return block.type;
  return esc(def.label).replace(/%([A-Z_0-9]+)/g, (m, name) => {
    if (name === 'FLAG') return '⚑';
    const input = block.inputs?.[name];
    if (!input) return '';
    if (input.block) {
      const inner = stageLabel(input.block);
      const shape = SDEF.get(input.block.type)?.shape;
      return `<span class="sv ${shape === 'boolean' ? 'sb' : 'sr'} s-${SDEF.get(input.block.type)?.cat}">${inner}</span>`;
    }
    let v = input.value;
    if (v === '_myself_') v = 'myself';
    if (v === '_mouse_') v = 'mouse-pointer';
    if (v === '_random_') v = 'random position';
    if (v === '_edge_') v = 'edge';
    if (v === '_stage_') v = 'Stage';
    if (v === '' || v == null) return '<span class="sv">&nbsp;</span>';
    return `<span class="sv">${esc(v)}</span>`;
  }).replace(/\s+/g, ' ').trim();
}
function stageLines(blocks, depth, out) {
  for (const b of blocks) {
    const def = SDEF.get(b.type);
    out.push({ cat: def?.cat || 'control', depth, text: stageLabel(b), hat: def?.shape === 'hat' });
    if (b.substack) stageLines(b.substack, depth + 1, out);
    if (b.type === 'control_if_else') {
      out.push({ cat: 'control', depth, text: 'else' });
      stageLines(b.substack2 || [], depth + 1, out);
    }
  }
  return out;
}
function stageScript(text, vars, where) {
  let parsed;
  try { parsed = parseScripts(text, { variables: vars || [] }); } catch (e) {
    fail(`${where}: Stages text does not compile (line ${e.line || '?'}): ${e.message}\n${text}`);
    return '<p class="tiny">[script missing]</p>';
  }
  return parsed.map((script) => {
    // A script whose first block is a hat has the rest indented under it in the text, but on a
    // block card the hat sits on top of the stack, so the body comes back out one level.
    const lines = stageLines(script, 0, []);
    return `<ol class="blocks sblocks">\n${lines.map((l, i) => `            <li class="blk s-${l.cat} d${l.depth}${l.hat ? ' s-hat' : ''}">${l.text}</li>`).join('\n')}\n        </ol>`;
  }).join('\n');
}

// --- the page shell, the same one every hand-written guide page uses --------------------------

function shell({ title, description, canonical, openHref, openLabel, body, appName = 'Edusim', footerUrl = 'edusim3dweb.com/app' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />

<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
${canonical ? `<link rel="canonical" href="https://edusim3dweb.com/guide/${canonical}" />\n` : ''}<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Gluten:wght@700;800&family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="guide.css" />
<!-- GENERATED by tools/build-guide-cards.mjs from tools/guide-cards/. Edit the data, not this file. -->
<!-- First-party page counting: one POST to this site's own server, no cookies, no
     identifiers, no third-party script. See docs/assets/edusim-analytics.js. Relative rather
     than root-absolute, because docs/ is ALSO published to GitHub Pages under a subdirectory. -->
<script defer src="../assets/edusim-analytics.js"></script>
<script defer src="../assets/edusim-feedback.js?v=20261128"></script>
</head>
<body>
<nav class="gnav no-print">
  <div class="wrap">
    <a class="gbrand" href="index.html"><span class="gbrand-word">Edusim</span> Hands-On Guide</a>
    <div class="gnav-links">
      <a href="index.html">All cards</a>
      <a href="tutorials.html">Tutorials</a>
      <a href="teachers.html">For teachers</a>
      <a href="../index.html#resources">All resources</a>
      <a class="nav-home" href="../index.html">Main site</a>
      <a class="gbtn" href="${openHref}" target="_blank" rel="noopener noreferrer">${esc(openLabel)}</a>
    </div>
  </div>
</nav>
${body}
<footer class="gfoot">
  <div class="wrap">
    <p><strong>${esc(appName)}</strong> — Hands-On Guide. Print as many as you like.</p>
    <p class="fine">Open it at <span class="mono">${esc(footerUrl)}</span> · No account needed.</p>
  </div>
</footer>
</body>
</html>
`;
}

const LEGEND = `<section class="legend">
      <h4>Block colours</h4>
      <ul>
        <li><span class="swatch ctrl"></span> <strong>Control</strong> — repeat, forever, wait, if, repeat until, when an object says, duplicate</li>
        <li><span class="swatch motion"></span> <strong>Motion</strong> — move forward, move up, glide, rotate, set tilt, go back to start</li>
        <li><span class="swatch look"></span> <strong>Looks</strong> — say, change size, set size, set opacity, change colour, marker</li>
        <li><span class="swatch math"></span> <strong>Math</strong> — set, change, calculate, random, say a value, share</li>
      </ul>
      <p class="legend-note"><strong>One rule that catches everybody:</strong> <span class="key">move forward</span> and <span class="key">glide</span> follow the way the object is <em>pointing</em>, so a <span class="key">rotate</span> in front of them genuinely steers. <span class="key">move up</span> is the exception: up is up whichever way a thing is facing.</p>
    </section>`;

const STAGE_LEGEND = `<section class="legend">
      <h4>Edusim Stages block colours</h4>
      <ul class="slegend">
        <li><span class="swatch s-motion"></span> Motion</li><li><span class="swatch s-looks"></span> Looks</li>
        <li><span class="swatch s-sound"></span> Sound</li><li><span class="swatch s-events"></span> Events</li>
        <li><span class="swatch s-control"></span> Control</li><li><span class="swatch s-sensing"></span> Sensing</li>
        <li><span class="swatch s-operators"></span> Operators</li><li><span class="swatch s-variables"></span> Variables</li>
        <li><span class="swatch s-pen"></span> Pen</li>
      </ul>
      <p class="legend-note">A white oval is a value you type or pick; a coloured oval inside a block is another block dropped into that slot. The stage runs from x −240 to 240 and y −180 to 180, and direction 90 points right.</p>
    </section>`;

// --- lesson plans: the markup docs/guide/teachers.html already uses ----------------------------

function lessonHtml(l, { title, emoji, accent, links, id, where }) {
  const need = ['subjects', 'band', 'standards', 'objective', 'hook', 'explore', 'build', 'share', 'questions', 'skills', 'extension'];
  for (const k of need) if (!l?.[k] || (Array.isArray(l[k]) && !l[k].length)) fail(`${where}: lesson plan is missing "${k}"`);
  if (!l) return '';
  const m = l.minutes || {};
  return `    <section class="lesson" id="${id}" style="--accent: ${accent};">
      <header class="lesson-head">
        <h2><span>${emoji}</span> ${esc(title)}</h2>
        <span class="subjects">${esc(l.subjects)}</span>
        <span class="band">${esc(l.band)}</span>
        <span class="standards">${esc(l.standards)}</span>
        <button class="printbtn printone no-print" type="button" data-print-one="${id}">🖨️ Print this plan</button>
      </header>

      <p class="objective"><strong>Objective.</strong> ${H(l.objective)}</p>

      <div class="lesson-grid">
        <div><h4>1 · Hook <span class="mins">${esc(m.hook || '5 min')}</span></h4><p>${H(l.hook)}</p></div>
        <div><h4>2 · Explore <span class="mins">${esc(m.explore || '10–15 min')}</span></h4><p>${H(l.explore)}</p></div>
        <div><h4>3 · Build <span class="mins">${esc(m.build || '15–20 min')}</span></h4><p>${H(l.build)}</p></div>
        <div><h4>4 · Share <span class="mins">${esc(m.share || '5–10 min')}</span></h4><p>${H(l.share)}</p></div>
      </div>

      <div class="lesson-cols">
        <div>
          <h4>Discussion questions</h4>
          <ol class="qlist">${(l.questions || []).map((q) => `<li>${H(q)}</li>`).join('')}</ol>
          ${l.assess ? `<h4>Check for understanding</h4><p>${H(l.assess)}</p>` : ''}
        </div>
        <div>
          <h4>${esc(l.skillsHead || 'Skills used')}</h4>
          <ul class="qslist">${(l.skills || []).map((s) => `<li>${H(s)}</li>`).join('')}</ul>
          <h4>Extension</h4>
          <p>${H(l.extension)}</p>
          <p class="cardlink no-print">${links.map((k) => `<a href="${k.href}">${esc(k.text)} →</a>`).join(' · ')}</p>
        </div>
      </div>
    </section>`;
}

// --- world cards ------------------------------------------------------------------------------

function seedBoards(key) {
  const file = resolve(ROOT, `EdusimWorldDatabase/seed/worlds/${key}.json`);
  if (!existsSync(file)) { fail(`world ${key}: no seed file ${file}`); return { activities: [], builds: [] }; }
  const records = JSON.parse(readFileSync(file, 'utf8')).records;
  const opts = (p) => records.filter((r) => r.kind === 'preset-prop' && r.prop === p).map((r) => r.options || {});
  return {
    activities: opts('activity-board').sort((a, b) => (a.number || 0) - (b.number || 0)),
    builds: opts('tutorial-board').sort((a, b) => (a.number || 0) - (b.number || 0)),
  };
}

const EXISTING_WORLD_CARDS = [
  { file: 'park.html', title: 'The Park' }, { file: 'museum.html', title: 'The Museum' },
  { file: 'library.html', title: 'The Library' }, { file: 'moon.html', title: 'The Moon' },
  { file: 'mars.html', title: 'On Mars' }, { file: 'dinosaur.html', title: 'Dinosaur Island' },
  { file: 'voyage.html', title: 'Fantastic Voyage' },
];
const TOTAL_WORLD_CARDS = EXISTING_WORLD_CARDS.length + WORLD_CARDS.length;

function worldCard(w, i) {
  const where = `world ${w.key}`;
  const p = pathOf(w, where);
  const num = EXISTING_WORLD_CARDS.length + i + 1;
  const file = `${w.slug}.html`;
  const prev = i === 0 ? 'voyage.html' : `${WORLD_CARDS[i - 1].slug}.html`;
  const next = i === WORLD_CARDS.length - 1 ? 'park.html' : `${WORLD_CARDS[i + 1].slug}.html`;
  const url = `https://edusim3dweb.com/app/?world=${w.id}`;
  const { activities, builds } = seedBoards(w.key);
  if (!activities.length && !builds.length) fail(`${where}: the world has no boards`);

  const shots = (w.shots || []).map((s) => {
    if (!existsSync(resolve(GUIDE, s.src))) fail(`${where}: missing picture ${s.src}`);
    return `      <figure class="shot">
        <img src="${s.src}" alt="${esc(s.caption)}" loading="lazy" />
        <figcaption>${esc(s.caption)}</figcaption>
      </figure>`;
  }).join('\n');

  const quick = activities.map((a, k) => {
    const t = typed(a.steps || [], `${where}, board ${a.number}`);
    return `      <section class="qs">
        <div class="qs-head"><span class="qs-num">${a.number || k + 1}</span>
          <div><h3>${esc(a.title)}</h3><p class="qs-target">${esc(a.target)}</p></div>
        </div>
        ${blockList(a.steps || [])}
        ${a.tip ? `<p class="qs-tip">💡 ${esc(a.tip)}</p>` : ''}
        ${typedBox(t)}
      </section>`;
  }).join('\n');

  const buildBoards = builds.map((b) => `      <section class="qs qs-build">
        <div class="qs-head"><span class="qs-num">🔨${b.number || ''}</span>
          <div><h3>${esc(b.title)}</h3>${b.intro ? `<p class="qs-target">${esc(b.intro)}</p>` : ''}</div>
        </div>
        <ol class="build-steps">${(b.steps || []).map((s) => `<li>${s.lead ? `<b>${esc(s.lead)}.</b> ` : ''}${esc(s.text)}</li>`).join('')}</ol>
        ${b.tip ? `<p class="qs-tip">💡 ${esc(b.tip)}</p>` : ''}
      </section>`).join('\n');

  const more = (w.more || []).map((m, k) => {
    let steps = '';
    if (m.steps?.length) {
      steps = blockList(m.steps.map(([cat, text, depth]) => ({ cat, text, depth })), 'blocks mini');
      typed(m.steps.map(([cat, text, depth]) => ({ cat, text, depth })), `${where}, challenge ${k + 1}`);
    }
    return `        <li>
          <h4>${esc(m.h)}</h4>
          <p>${H(m.p)}</p>
          ${steps}
        </li>`;
  }).join('\n');
  if ((w.more || []).length !== 3) fail(`${where}: wants exactly three "then try these" challenges`);

  const body = `
<main class="card" style="--accent: ${w.accent};">
  <div class="wrap">

    <header class="card-head">
      <div class="ch-left">
        <span class="ch-kicker">World Card ${num} of ${TOTAL_WORLD_CARDS}</span>
        <h1><span class="ch-emoji">${w.emoji}</span> ${esc(w.title)}</h1>
        <p class="ch-tag">${esc(w.tag)}</p>
        ${pathChip(p, pathKey(p))}
      </div>
      <button class="printbtn no-print" onclick="window.print()">🖨️ Print this card</button>
    </header>

    <p class="howto"><strong>Getting there:</strong>
      <a class="gbtn gbtn-world" href="${url}" target="_blank" rel="noopener noreferrer">▶ Open ${esc(w.title)}</a>
      <a class="gbtn gbtn-world gbtn-classroom" href="${CLASSROOM}${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer" title="Post this world to a Google Classroom class">🎓 Assign in Google Classroom</a>
      One click — nothing to download and no account. Or open Edusim yourself, tap <span class="key">☰ Menu</span> → <span class="key">World Database</span> and search for <span class="key">${esc(w.title)}</span>.
      ${H(w.arrive)}
      <span class="print-only">Type it in: <span class="mono">edusim3dweb.com/app/?world=${w.id}</span></span>
      <span class="howto-warn">Opening a world replaces whatever is currently in your copy — save first with
      <span class="key">☰ Menu</span> → <span class="key">Save World</span> if you have something you want to keep.</span></p>

    <div class="shots">
${shots}
    </div>
${activities.length ? `
    <h2 class="sec">Quick starts — the boards in the world</h2>
    <p class="sec-note">These are printed on the ⚡ ACTIVITY boards standing in the world, word for word.
      Click the object, choose <strong>Program</strong>, drag the blocks together in this order, then press <strong>Save</strong>.</p>
${quick}` : ''}
${builds.length ? `
    <h2 class="sec">Build challenges — the 🔨 BUILD IT boards</h2>
    <p class="sec-note">Each one is a board in the world. <span class="key">☰ Menu</span> → <span class="key">Create Model</span>, then the hammer over each piece. <a href="builder.html">The Model Builder card</a> shows every handle.</p>
${buildBoards}` : ''}

    <h2 class="sec">Then try these three</h2>
    <ol class="more">
${more}
    </ol>

    <aside class="fact">
      <h4>🤯 Worth knowing</h4>
      <p>${H(w.fact)}</p>
    </aside>

    <aside class="fact build-with-it">
      <h4>🔨 Build something here</h4>
      <p>${H(w.build || `Every world is a place to build in, not just to look at. Open <span class="key">☰ Menu</span> → <span class="key">Create Model</span> to add shapes of your own, or <span class="key">☰ Menu</span> → <span class="key">Model Database</span> to place a ready-made model, then click it and program it like everything else.`)}</p>
    </aside>

    ${LEGEND}

    <p class="teacher-link no-print">🍎 Teaching with this card? <a href="teachers.html#plan-world-${w.slug}">The lesson plan for ${esc(w.title)} →</a></p>

    <nav class="cardnav no-print">
      <a href="${prev}">← previous card</a>
      <a href="index.html">all cards</a>
      <a href="${next}">next card →</a>
    </nav>

  </div>
</main>
`;
  return {
    file,
    html: shell({
      title: `${w.title} — Edusim world guide`,
      description: w.description || `A printable guide to ${w.title} in Edusim, with the world's coding challenges and three more to try. Free, in your browser, no account.`,
      canonical: file, openHref: url, openLabel: `Open ${w.title}`, body,
      appName: 'Edusim: Web Edition', footerUrl: `edusim3dweb.com/app/?world=${w.id}`,
    }),
  };
}

// --- Edusim Stages cards ------------------------------------------------------------------------

function stageCard(c, i) {
  const where = `stages card ${c.slug}`;
  const p = pathOf(c, where);
  const file = `stage-${c.slug}.html`;
  const prev = i === 0 ? 'stages.html' : `stage-${STAGE_CARDS[i - 1].slug}.html`;
  const next = i === STAGE_CARDS.length - 1 ? 'stages-projects.html' : `stage-${STAGE_CARDS[i + 1].slug}.html`;
  let project = null;
  if (c.project) {
    project = PROJECT_IDS.get(c.project);
    if (!project) fail(`${where}: no Stages project "${c.project}"`);
  }
  const openHref = project ? `https://edusim3dweb.com/stages/?project=${c.project}` : 'https://edusim3dweb.com/stages/';
  const pic = c.picture || (c.project ? `../assets/stages/${c.project}.jpg` : null);
  if (pic && !existsSync(resolve(GUIDE, pic))) fail(`${where}: missing picture ${pic}`);

  const quick = (c.quick || []).map((q, k) => `      <section class="qs">
        <div class="qs-head"><span class="qs-num">${k + 1}</span>
          <div><h3>${esc(q.title)}</h3><p class="qs-target">${H(q.target)}</p></div>
        </div>
        ${stageScript(q.script, q.vars, `${where}, quick start ${k + 1}`)}
        ${q.tip ? `<p class="qs-tip">💡 ${H(q.tip)}</p>` : ''}
      </section>`).join('\n');
  if ((c.quick || []).length < 2) fail(`${where}: wants at least two quick starts`);

  const more = (c.more || []).map((m, k) => `        <li>
          <h4>${esc(m.h)}</h4>
          <p>${H(m.p)}</p>
          ${m.script ? stageScript(m.script, m.vars, `${where}, challenge ${k + 1}`).replace(/class="blocks sblocks"/g, 'class="blocks sblocks mini"') : ''}
        </li>`).join('\n');
  if ((c.more || []).length !== 3) fail(`${where}: wants exactly three "then try these" challenges`);

  const body = `
<main class="card" style="--accent: ${c.accent};">
  <div class="wrap">

    <header class="card-head">
      <div class="ch-left">
        <span class="ch-kicker">Edusim Stages · Card ${i + 1} of ${STAGE_CARDS.length}</span>
        <h1><span class="ch-emoji">${c.emoji}</span> ${esc(c.title)}</h1>
        <p class="ch-tag">${esc(c.tag)}</p>
        ${pathChip(p, pathKey(p))}
      </div>
      <button class="printbtn no-print" onclick="window.print()">🖨️ Print this card</button>
    </header>

    <div class="stage-intro">
      ${pic ? `<figure class="shot stage-pic"><img src="${pic}" alt="${esc(c.pictureAlt || (project ? `The ${project.title} project in Edusim Stages.` : ''))}" loading="lazy" />${project ? `<figcaption>${esc(project.title)}, in the Project Database.</figcaption>` : ''}</figure>` : ''}
      <div>
        <p class="howto"><strong>Getting there:</strong>
          <a class="gbtn gbtn-world" href="${openHref}" target="_blank" rel="noopener noreferrer">▶ ${project ? `Open ${esc(project.title)}` : 'Open Edusim Stages'}</a>
          <a class="gbtn gbtn-world gbtn-classroom" href="${CLASSROOM}${encodeURIComponent(openHref)}" target="_blank" rel="noopener noreferrer" title="Post this to a Google Classroom class">🎓 Assign in Google Classroom</a>
          ${project ? `It opens in Edusim Stages with every script there to read and change. Or open Edusim Stages and find it under <span class="key">🗂️ Projects</span>.` : `Edusim Stages opens with a sprite on the stage, ready for scripts.`}
          <span class="print-only">Type it in: <span class="mono">${openHref.replace('https://', '')}</span></span></p>
        <p class="stage-lead">${H(c.intro)}</p>
        ${c.blocks?.length ? `<p class="stage-uses"><b>Blocks on this card:</b> ${c.blocks.map((b) => `<span class="blk mini s-${b[0]}">${esc(b[1])}</span>`).join(' ')}</p>` : ''}
      </div>
    </div>

    <h2 class="sec">Quick starts</h2>
    <p class="sec-note">Click the sprite (or the Stage) named, drag the blocks into the script area in this order, then press the green flag ⚑.</p>
${quick}

    <h2 class="sec">Then try these three</h2>
    <ol class="more">
${more}
    </ol>

    <aside class="fact">
      <h4>🤯 Worth knowing</h4>
      <p>${H(c.fact)}</p>
    </aside>

    ${STAGE_LEGEND}

    <p class="teacher-link no-print">🍎 Teaching with this card? <a href="teachers.html#plan-stage-${c.slug}">The lesson plan for ${esc(c.title)} →</a></p>

    <nav class="cardnav no-print">
      <a href="${prev}">← previous card</a>
      <a href="index.html#stages-cards">all Stages cards</a>
      <a href="${next}">next card →</a>
    </nav>

  </div>
</main>
`;
  return {
    file,
    html: shell({
      title: `${c.title} — Edusim Stages card`,
      description: c.description || `A printable Edusim Stages card: ${c.tag}`,
      canonical: file, openHref, openLabel: project ? `Open ${project.title}` : 'Open Edusim Stages', body,
      appName: 'Edusim Stages', footerUrl: 'edusim3dweb.com/stages',
    }),
  };
}

// --- tutorials ----------------------------------------------------------------------------------

function tutorialHtml(t, n) {
  const where = `tutorial ${t.id}`;
  const p = pathOf(t, where);
  for (const id of t.models || []) if (!MODEL_IDS.has(id)) fail(`${where}: no Model Database model "${id}"`);
  if (t.project && !PROJECT_IDS.has(t.project)) fail(`${where}: no Stages project "${t.project}"`);
  const scripts = (t.scripts || []).map((s, k) => `<p class="script-who">${H(s.who)}</p>\n          ${stageScript(s.text, s.vars, `${where}, script ${k + 1}`)}`).join('\n          ');
  const blocks = (t.blocks || []).map((b, k) => {
    let out;
    try { out = textcode.compile(b.text, 1); } catch (e) { fail(`${where}, blocks ${k + 1}: ${e.message}`); return ''; }
    const errs = (out.problems || []).filter((q) => String(q.code || '').startsWith('E'));
    if (!out.blocks?.length || errs.length) { fail(`${where}, blocks ${k + 1}: does not compile: ${errs.map((q) => q.message).join('; ')}`); return ''; }
    const lines = b.text.split('\n').filter((l) => l.trim()).map((l) => ({ depth: l.match(/^ */)[0].length / 4, text: l.trim() }));
    const cat = (text) => /^(repeat|forever|wait|if |repeat until|duplicate|when |tell )/.test(text) ? 'control'
      : /^(move|glide|rotate|go back|set tilt)/.test(text) ? 'motion'
      : /^(set |change |calculate|random|share|say .*\{)/.test(text) && !/^(change size|change color|change colour|set size|set opacity)/.test(text) ? 'math' : 'look';
    return `<p class="script-who">${H(b.who)}</p>\n          ${blockList(lines.map((l) => ({ ...l, cat: cat(l.text) })))}`;
  }).join('\n          ');
  const pics = (t.pictures || []).map((s) => {
    if (!existsSync(resolve(GUIDE, s.src))) fail(`${where}: missing picture ${s.src}`);
    return `<figure><img src="${s.src}" alt="${esc(s.alt || s.caption)}" loading="lazy" /><figcaption>${H(s.caption)}</figcaption></figure>`;
  }).join('\n          ');
  const modelStrip = (t.models || []).filter((id) => MODEL_IDS.has(id)).map((id) => {
    const m = MODEL_IDS.get(id);
    const img = `../assets/models/${id}.webp`;
    return `<a class="mstrip-item" href="models.html#model-${id}">${existsSync(resolve(GUIDE, img)) ? `<img src="${img}" alt="" loading="lazy" width="120" height="120" />` : ''}<span>${esc(m.title)}</span></a>`;
  }).join('');
  return `    <article class="tut" id="${t.id}" style="--accent: ${t.accent};">
      <header class="tut-head">
        <span class="tut-kicker">Tutorial ${n} · ${esc(t.level)} · about ${esc(t.minutes)} minutes · ${t.group === 'stages' ? 'Edusim Stages' : 'Model Database'}</span>
        <h2>${t.emoji} ${esc(t.title)}</h2>
        <p class="tut-tag">${H(t.tag)}</p>
        ${pathChip(p, pathKey(p))}
        <button class="printbtn no-print" onclick="window.print()">🖨️ Print</button>
      </header>

      <div class="tut-body">
        <div class="tut-steps">
          ${t.before ? `<p class="tut-before">${H(t.before)}</p>` : ''}
          <ol class="stepsn">
${(t.steps || []).map((s) => `            <li>${H(s)}</li>`).join('\n')}
          </ol>
          ${t.tip ? `<p class="tip"><b>💡 ${H(t.tipHead || 'Stuck?')}</b> ${H(t.tip)}</p>` : ''}
          ${t.challenge ? `<p class="challenge"><b>🎯 Now change something:</b> ${H(t.challenge)}</p>` : ''}
          <p class="teacher-link no-print">🍎 <a href="teachers.html#plan-tut-${t.id}">The lesson plan for this tutorial →</a></p>
        </div>

        <div class="tut-media">
          ${pics}
          ${scripts || blocks ? `<div class="tut-code"><h4>${t.group === 'stages' ? 'The scripts' : 'The program'}</h4>
          ${scripts}
          ${blocks}</div>` : ''}
          ${modelStrip ? `<figure class="mstrip-fig"><h4>Models in this tutorial</h4><div class="mstrip">${modelStrip}</div><figcaption>Click one to read its card in the Model Database.</figcaption></figure>` : ''}
        </div>
      </div>
    </article>`;
}

// --- regions in hand-written pages ---------------------------------------------------------------

function replaceRegion(file, name, content) {
  const path = resolve(GUIDE, file);
  const src = readFileSync(path, 'utf8');
  const begin = `<!-- BEGIN generated:${name} -->`;
  const end = `<!-- END generated:${name} -->`;
  const a = src.indexOf(begin);
  const b = src.indexOf(end);
  if (a < 0 || b < a) { fail(`${file}: no region "${name}"`); return; }
  const out = `${src.slice(0, a + begin.length)}\n${content}\n${src.slice(b)}`;
  if (!CHECK_ONLY) writeFileSync(path, out);
}

const hubCard = ({ href, accent, img, kicker, emoji, title, tag, qs = [] }) => `      <a class="hub-card" href="${href}" style="--accent: ${accent};">
        ${img ? `<img src="${img}" alt="" loading="lazy" />` : ''}
        <div class="hub-body">
          <span class="hub-num">${esc(kicker)}</span>
          <h3><span>${emoji}</span> ${esc(title)}</h3>
          <p>${esc(tag)}</p>
          ${qs.length ? `<ul class="hub-qs">${qs.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}
        </div>
      </a>`;

// --- build everything ----------------------------------------------------------------------------

const slugs = new Set();
for (const w of WORLD_CARDS) {
  if (slugs.has(w.slug) || existsSync(resolve(GUIDE, `${w.slug}.html`)) && !readFileSync(resolve(GUIDE, `${w.slug}.html`), 'utf8').includes('GENERATED by tools/build-guide-cards.mjs')) fail(`world ${w.key}: file name ${w.slug}.html is taken`);
  slugs.add(w.slug);
}
if (!DRAFT && WORLD_CARDS.length !== 15) fail(`want 15 world cards, have ${WORLD_CARDS.length}`);
if (!DRAFT && STAGE_CARDS.length !== 15) fail(`want 15 Stages cards, have ${STAGE_CARDS.length}`);
if (!DRAFT && TUTORIALS.length !== 15) fail(`want 15 tutorials, have ${TUTORIALS.length}`);

const pages = [
  ...WORLD_CARDS.map(worldCard),
  ...STAGE_CARDS.map(stageCard),
];

// Hub: the Stages cards, the new world cards, and the three paths.
const worldQs = (w) => {
  const { activities, builds } = seedBoards(w.key);
  return [...activities, ...builds].slice(0, 2).map((a) => a.title);
};
const hubStages = `    <h2 class="skills-head" id="stages-cards">Edusim Stages: fifteen cards</h2>
    <p class="skills-lead"><a href="stages.html">Edusim Stages</a> is the 2D half of Edusim: sprites, a stage and blocks, for games,
      stories and animations. These fifteen cards take one idea each, from the first script to clones, the pen
      and turning a project into a 3D world. The <a href="stages-projects.html">Project Database</a> has a hundred
      and forty more to open and change.</p>
    <div class="hub-grid">
${STAGE_CARDS.map((c, i) => hubCard({ href: `stage-${c.slug}.html`, accent: c.accent, img: c.picture || (c.project ? `../assets/stages/${c.project}.jpg` : null), kicker: `Stages card ${i + 1}`, emoji: c.emoji, title: c.title, tag: c.tag, qs: (c.quick || []).slice(0, 2).map((q) => q.title) })).join('\n')}
    </div>`;
const hubWorlds = `    <h2 class="skills-head" id="more-worlds">Fifteen more worlds</h2>
    <p class="skills-lead">Each card shows the challenges standing in that world, word for word, with a typed version of every one, and three more to try.</p>
    <div class="hub-grid">
${WORLD_CARDS.map((w, i) => hubCard({ href: `${w.slug}.html`, accent: w.accent, img: w.shots?.[0]?.src, kicker: `Card ${EXISTING_WORLD_CARDS.length + i + 1}`, emoji: w.emoji, title: w.title, tag: w.tag, qs: worldQs(w) })).join('\n')}
    </div>`;
const allForPath = (k) => [
  ...WORLD_CARDS.filter((w) => w.path === k).map((w) => ({ href: `${w.slug}.html`, text: `${w.emoji} ${w.title}`, kind: 'World card' })),
  ...STAGE_CARDS.filter((c) => c.path === k).map((c) => ({ href: `stage-${c.slug}.html`, text: `${c.emoji} ${c.title}`, kind: 'Stages card' })),
  ...TUTORIALS.filter((t) => t.path === k).map((t) => ({ href: `tutorials.html#${t.id}`, text: `${t.emoji} ${t.title}`, kind: 'Tutorial' })),
];
const hubPaths = `    <section class="paths" id="paths">
      <h2 class="skills-head">Pick a path. Follow the steps.</h2>
      <p class="skills-lead">Every new card and tutorial belongs to one of the three tracks on <a href="../build-and-code/index.html#lessons">the Build &amp; Code page</a>. Start with the track's own card, then work down its list.</p>
      <div class="path-grid">
${Object.entries(PATHS).map(([k, p]) => `        <div class="path-col" id="path-${k}" style="--pc: ${p.colour};">
          <h3>${p.emoji} ${esc(p.name)}</h3>
          <p>${esc(p.blurb)} <a href="${p.href}">Start with the ${esc(p.name === 'Building' ? 'builder' : p.name === 'Block coding' ? 'coding blocks' : 'Typing Code')} card →</a></p>
          <ul>
${allForPath(k).map((x) => `            <li><a href="${x.href}">${esc(x.text)}</a> <span>${esc(x.kind)}</span></li>`).join('\n')}
          </ul>
        </div>`).join('\n')}
      </div>
    </section>`;
replaceRegion('index.html', 'paths', hubPaths);
replaceRegion('index.html', 'stages', hubStages);
replaceRegion('index.html', 'worlds', hubWorlds);

// Tutorials page.
const tutN0 = 6;
const groups = [
  { key: 'stages', title: 'Edusim Stages build-alongs', lead: 'Games, stories and animations in Edusim Stages. Open it in one window and keep this in another. Each one starts from an empty project unless it says otherwise.' },
  { key: 'models', title: 'Building with the Model Database', lead: 'Ready-made models placed into a world, then stretched, joined, labelled and programmed. Open Edusim in one window and keep this in another.' },
];
let n = tutN0;
const tutBody = groups.map((g) => {
  const list = TUTORIALS.filter((t) => t.group === g.key);
  return `    <section class="tut-group" id="tut-${g.key}">
      <h2 class="tut-group-head">${esc(g.title)}</h2>
      <p class="basics-lead">${esc(g.lead)}</p>
    </section>
${list.map((t) => tutorialHtml(t, ++n)).join('\n\n')}`;
}).join('\n\n');
n = tutN0;
const tutToc = groups.map((g) => `      <h3 class="toc-sub">${esc(g.title)}</h3>
      <ol start="${n + 1}">
${TUTORIALS.filter((t) => t.group === g.key).map((t) => { n++; return `        <li><a href="#${t.id}"><b>${esc(t.title)}</b><span>${esc(t.level)} · ${esc(t.minutes)} min · ${esc(t.short || '')}</span></a></li>`; }).join('\n')}
      </ol>`).join('\n');
replaceRegion('tutorials.html', 'toc', tutToc);
replaceRegion('tutorials.html', 'tutorials', tutBody);

// Teachers page: every new card and tutorial, plus the older pages that had no plan.
const teacherSections = [
  {
    id: 'plans-pages', title: 'More of Edusim: typing, Stages, the Model Database and the kits',
    plans: EXTRA_PLANS.map((x) => lessonHtml(x.lesson, { title: x.title, emoji: x.emoji, accent: x.accent, links: x.links, id: `plan-${x.id}`, where: `extra plan ${x.id}` })),
  },
  {
    id: 'plans-worlds', title: 'Fifteen more worlds',
    plans: WORLD_CARDS.map((w) => lessonHtml(w.lesson, { title: w.title, emoji: w.emoji, accent: w.accent, links: [{ href: `${w.slug}.html`, text: `Student card for ${w.title}` }, { href: `https://edusim3dweb.com/app/?world=${w.id}`, text: 'Open the world' }, { href: `${CLASSROOM}${encodeURIComponent(`https://edusim3dweb.com/app/?world=${w.id}`)}`, text: 'Assign it in Google Classroom' }], id: `plan-world-${w.slug}`, where: `world ${w.key}` })),
  },
  {
    id: 'plans-stages', title: 'Edusim Stages',
    plans: STAGE_CARDS.map((c) => lessonHtml(c.lesson, { title: c.title, emoji: c.emoji, accent: c.accent, links: [{ href: `stage-${c.slug}.html`, text: `Student card: ${c.title}` }], id: `plan-stage-${c.slug}`, where: `stages card ${c.slug}` })),
  },
  {
    id: 'plans-tutorials', title: 'The build-along tutorials',
    plans: TUTORIALS.map((t) => lessonHtml(t.lesson, { title: t.title, emoji: t.emoji, accent: t.accent, links: [{ href: `tutorials.html#${t.id}`, text: `Tutorial: ${t.title}` }], id: `plan-tut-${t.id}`, where: `tutorial ${t.id}` })),
  },
];
const teacherToc = `    <nav class="plan-toc no-print" aria-label="Lesson plans">
      <h2>Every lesson plan</h2>
      <div class="plan-toc-cols">
        <div><h3>The first nine</h3><ul>
          <li><a href="#plan-builder">The Model Builder</a></li><li><a href="#plan-coding">The Coding Blocks</a></li>
          ${EXISTING_WORLD_CARDS.map((c) => `<li><a href="#plan-${c.file.replace('.html', '')}">${esc(c.title)}</a></li>`).join('')}
        </ul></div>
${teacherSections.map((s) => `        <div><h3><a href="#${s.id}">${esc(s.title)}</a></h3><ul>
          ${s.plans.map((html) => { const id = html.match(/id="([^"]+)"/)?.[1]; const t = html.match(/<h2><span>[^<]*<\/span> ([^<]+)<\/h2>/)?.[1]; return `<li><a href="#${id}">${t}</a></li>`; }).join('')}
        </ul></div>`).join('\n')}
      </div>
    </nav>`;
const teacherBody = teacherSections.map((s) => `    <h2 class="plans-head" id="${s.id}">${esc(s.title)}</h2>\n${s.plans.join('\n')}`).join('\n\n');
replaceRegion('teachers.html', 'toc', teacherToc);
replaceRegion('teachers.html', 'plans', teacherBody);

// --- report and write -----------------------------------------------------------------------------

if (problems.length) {
  console.error(`${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
if (!CHECK_ONLY) {
  for (const p of pages) writeFileSync(resolve(GUIDE, p.file), p.html);
}
const plans = teacherSections.reduce((a, s) => a + s.plans.length, 0);
console.log(`${CHECK_ONLY ? 'checked' : 'wrote'} ${pages.length} card pages, ${TUTORIALS.length} tutorials, ${plans} lesson plans`);
