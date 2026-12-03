// Writes docs/guide/pop-up-world.html: Pop-Up World, the Computer Science Education Week project
// (plan: edusim-hour-of-code-plan.md). GENERATED from the six example projects themselves
// (Stages/src/templates/learning/popup.js), so the blocks on the page are the blocks in the projects:
// every Stages script goes through the Stages Text view's parser and every 3D program through the
// 3D app's Basic Beginner compiler, and a failure stops the build.
//
//   node tools/build-popup-page.mjs          (then look at the page, and print both cards)
//
// Two cards print on their own: the student card and the teacher plan (body[data-print]).
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const here = (p) => resolve(ROOT, p);

const { default: POPUP } = await import('../Stages/src/templates/learning/popup.js');
const { parseScripts } = await import('../Stages/src/text/text.js');
const { BLOCKS: STAGE_BLOCKS } = await import('../Stages/src/blocks/defs.js');
const { compile, printBlocks } = await import('../src/textcode/index.js');
const { programSteps } = await import('../src/BlockKit.js');
const { MODEL_BY_ID } = await import('../src/models/catalog.js');

const STAGES = 'https://edusim3dweb.com/stages/';
const problems = [];
const fail = (m) => problems.push(m);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// --- blocks ------------------------------------------------------------------------------------

const SDEF = new Map([...(STAGE_BLOCKS instanceof Map ? STAGE_BLOCKS.values() : Object.values(STAGE_BLOCKS))].map((d) => [d.type, d]));
function stageLabel(block) {
  const def = SDEF.get(block.type);
  if (!def) return esc(block.type);
  return esc(def.label).replace(/%([A-Z_0-9]+)/g, (m, name) => {
    if (name === 'FLAG') return '⚑';
    const input = block.inputs?.[name];
    if (!input) return '';
    if (input.block) {
      const shape = SDEF.get(input.block.type)?.shape;
      return `<span class="sv ${shape === 'boolean' ? 'sb' : 'sr'} s-${SDEF.get(input.block.type)?.cat}">${stageLabel(input.block)}</span>`;
    }
    let v = input.value;
    if (v === '_myself_') v = 'myself';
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
    if (b.type === 'control_if_else') { out.push({ cat: 'control', depth, text: 'else' }); stageLines(b.substack2 || [], depth + 1, out); }
  }
  return out;
}
function stageScripts(text, vars, where) {
  let parsed;
  try { parsed = parseScripts(text, { variables: vars }); } catch (e) { fail(`${where}: ${e.message}`); return ''; }
  return parsed.map((s) => `<ol class="blocks sblocks">\n${stageLines(s, 0, []).map((l) => `  <li class="blk s-${l.cat} d${l.depth}${l.hat ? ' s-hat' : ''}">${l.text}</li>`).join('\n')}\n</ol>`).join('\n');
}
const CAT = { control: 'ctrl', motion: 'motion', look: 'look', math: 'math' };
function worldProgram(text, where) {
  const r = compile(text, 1);
  if (!r.ok) { fail(`${where}: ${r.diagnostics.map((d) => d.title).join('; ')}`); return ''; }
  const steps = programSteps(r.blocks);
  const pro = printBlocks(r.blocks, 2);
  return `<ol class="blocks">\n${steps.map((s) => `  <li class="blk ${CAT[s.cat] || 'ctrl'} d${s.depth}">${esc(s.text)}</li>`).join('\n')}\n</ol>
<details class="typed"><summary>⚡ Or type it</summary><div class="typed-cols">
  <div><span class="typed-level">Basic Beginner</span><pre class="typed-code">${esc(printBlocks(r.blocks, 1).text)}</pre></div>
  <div><span class="typed-level">Basic Pro</span><pre class="typed-code">${esc(pro.text)}</pre></div>
</div></details>`;
}

// --- the six themes -------------------------------------------------------------------------------

const JOB = { moving: ['🔁', 'Always moving'], waits: ['📣', 'Waits for the message'], talks: ['💬', 'Talks'] };
for (const s of POPUP) {
  if (!existsSync(here(`Stages/public/gallery/${s.id}.jpg`))) fail(`${s.id}: no picture (node Stages/tools/gallery-pictures.mjs --only ${s.id})`);
  else copyFileSync(here(`Stages/public/gallery/${s.id}.jpg`), here(`docs/assets/stages/${s.id}.jpg`));
  for (const m of s.world3d) {
    if (!MODEL_BY_ID.has(m.model)) fail(`${s.id}: no model "${m.model}"`);
    if (!existsSync(here(`docs/assets/models/${m.model}.webp`))) fail(`${s.id}: no picture docs/assets/models/${m.model}.webp`);
  }
  if (s.world3d.map((m) => m.job).sort().join() !== 'moving,talks,waits') fail(`${s.id}: the three models must have the three jobs`);
}
const modelTitle = (id) => MODEL_BY_ID.get(id)?.title || id;

const themeCards = POPUP.map((s) => `
  <article class="pw-theme">
    <a href="${STAGES}?project=${s.id}" target="_blank" rel="noopener noreferrer"><img src="../assets/stages/${s.id}.jpg" alt="The ${esc(s.popup.theme)} example in Edusim Stages" width="640" height="480" loading="lazy" /></a>
    <div class="pw-theme-body">
      <h3>${s.popup.icon} ${esc(s.popup.theme)}</h3>
      <p>${esc(s.blurb)}</p>
      <p class="pw-word">Message word: <span class="pw-chip">${esc(s.popup.word)}</span></p>
      <ul class="pw-models">
        ${s.world3d.map((m) => `<li><img src="../assets/models/${m.model}.webp" alt="" width="44" height="44" loading="lazy" /><span><b>${esc(modelTitle(m.model))}</b><br><small>${JOB[m.job][0]} ${JOB[m.job][1]}</small></span></li>`).join('\n        ')}
      </ul>
      <a class="gbtn" href="${STAGES}?project=${s.id}" target="_blank" rel="noopener noreferrer">▶ Open the ${esc(s.popup.theme)} example</a>
    </div>
  </article>`).join('\n');

// The worked example, block by block.
const M = POPUP[0];
const vars = Object.keys(M.variables || {});
const example = `
  <div class="pw-example">
    <div>
      <h3>In Edusim Stages: the Button</h3>
      ${stageScripts(M.scripts.Button, vars, `${M.id} Button`)}
      <h3>…and the Stage hears the world back</h3>
      ${stageScripts(M.scripts.Stage, vars, `${M.id} Stage`)}
    </div>
    <div>
      ${M.world3d.map((m) => `<h3>In 3D: the ${esc(modelTitle(m.model))} <small>${JOB[m.job][0]} ${JOB[m.job][1]}</small></h3>\n      ${worldProgram(m.program, `${M.id} ${m.model}`)}`).join('\n      ')}
    </div>
  </div>`;

const themeList = POPUP.map((s) => `${s.popup.icon} ${esc(s.popup.theme)}`).join(' · ');

// --- the page ------------------------------------------------------------------------------------

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Pop-Up World — a free 45-minute coding project for Computer Science Education Week</title>
<meta name="description" content="Pop-Up World: students code a game, story or animation in Edusim Stages, walk into it in a 3D world, then add and program three 3D models that react to it. Free, grades 4-6, 45 minutes, no accounts." />
<link rel="canonical" href="https://edusim3dweb.com/guide/pop-up-world.html" />
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Gluten:wght@700;800&family=Nunito:wght@400;600;700;800&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="guide.css" />
<!-- GENERATED by tools/build-popup-page.mjs from Stages/src/templates/learning/popup.js. Edit the data, not this file. -->
<script defer src="../assets/edusim-analytics.js"></script>
<script defer src="../assets/edusim-feedback.js?v=20261128"></script>
<style>
  .pw-hero { background: linear-gradient(135deg, #3b2a8f, #ff5a8a 55%, #ffb347); color: #fff; border-radius: 22px; padding: 1.6rem 1.8rem; margin: 1rem 0 1.4rem; box-shadow: 0 6px 0 rgba(30,42,58,0.25); }
  .pw-hero h1 { font-family: 'Gluten', 'Fredoka', sans-serif; font-size: clamp(2rem, 5vw, 3.2rem); margin: 0.2rem 0; color: #fff; }
  .pw-hero .pw-dates { display: inline-block; background: #ffd93d; color: #1e2a3a; font-weight: 800; border-radius: 999px; padding: 0.25rem 0.9rem; }
  .pw-hero p { font-size: 1.12rem; max-width: 46rem; }
  .pw-hero .gbtn { margin: 0.3rem 0.4rem 0 0; }
  .pw-facts { display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0; list-style: none; margin: 0.8rem 0 0; }
  .pw-facts li { background: rgba(255,255,255,0.18); border-radius: 999px; padding: 0.25rem 0.8rem; font-weight: 700; }
  .pw-steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 0.8rem; padding: 0; list-style: none; }
  .pw-steps li { background: #fff; border: 2px solid var(--line); border-top: 6px solid var(--accent); border-radius: 14px; padding: 0.8rem 1rem; }
  .pw-steps .pw-st { display: block; font-family: 'Fredoka', sans-serif; font-size: 1.15rem; }
  .pw-themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 1rem; }
  .pw-theme { background: #fff; border: 2px solid var(--line); border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; }
  .pw-theme img { width: 100%; height: auto; display: block; }
  .pw-theme-body { padding: 0.8rem 1rem 1rem; display: flex; flex-direction: column; gap: 0.35rem; flex: 1; }
  .pw-theme-body h3 { margin: 0; }
  .pw-theme-body p { margin: 0; }
  .pw-theme-body .gbtn { margin-top: auto; align-self: flex-start; }
  .pw-chip { background: #ffd93d; border-radius: 8px; padding: 0.05rem 0.5rem; font-weight: 800; font-family: ui-monospace, Menlo, monospace; }
  .pw-models { list-style: none; padding: 0; margin: 0.3rem 0; display: grid; gap: 0.3rem; }
  .pw-models li { display: flex; gap: 0.5rem; align-items: center; }
  .pw-models img { width: 44px; height: 44px; border-radius: 8px; background: #eef3f8; }
  .pw-example { display: grid; grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr)); gap: 1.2rem; }
  .pw-example h3 small { font-weight: 600; color: #5b6b7d; font-size: 0.85rem; }
  .pw-card { background: #fffdf6; border: 3px dashed #c2521f; border-radius: 18px; padding: 1.2rem 1.4rem; margin: 1.2rem 0; }
  .pw-card h2 { margin-top: 0; }
  .pw-card h3 { margin-bottom: 0.3rem; }
  .pw-check { list-style: none; padding-left: 0; }
  .pw-check li { margin: 0.35rem 0; padding-left: 1.8rem; position: relative; }
  .pw-check li::before { content: '☐'; position: absolute; left: 0; font-size: 1.2rem; line-height: 1.2; }
  .pw-fill { display: inline-block; min-width: 9rem; border-bottom: 2px solid #1e2a3a; }
  .pw-jobs { width: 100%; border-collapse: collapse; margin: 0.5rem 0; }
  .pw-jobs th, .pw-jobs td { border: 2px solid var(--line); padding: 0.45rem 0.6rem; text-align: left; vertical-align: top; }
  .pw-jobs th { background: #f3f6fa; }
  .pw-table { width: 100%; border-collapse: collapse; margin: 0.6rem 0; }
  .pw-table th, .pw-table td { border: 1px solid var(--line); padding: 0.45rem 0.6rem; text-align: left; vertical-align: top; }
  .pw-table th { background: #f3f6fa; }
  .pw-note { background: #eef7ff; border-left: 5px solid #2f6fd6; border-radius: 10px; padding: 0.7rem 0.9rem; }
  .pw-printrow { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  @media print {
    body[data-print="student"] .pw-hide-student, body[data-print="teacher"] .pw-hide-teacher { display: none !important; }
    .pw-card { border: none; padding: 0; margin: 0; }
    .pw-hero { box-shadow: none; }
    .pw-theme { break-inside: avoid; }
  }
</style>
</head>
<body>
<nav class="gnav no-print">
  <div class="wrap">
    <a class="gbrand" href="index.html"><span class="gbrand-word">Edusim</span> Hands-On Guide</a>
    <div class="gnav-links">
      <a href="index.html">All cards</a>
      <a href="stages.html">Edusim Stages</a>
      <a href="teachers.html">For teachers</a>
      <a href="../index.html#resources">All resources</a>
      <a class="nav-home" href="../index.html">Main site</a>
      <a class="gbtn" href="${STAGES}" target="_blank" rel="noopener noreferrer">Start in Edusim Stages</a>
    </div>
  </div>
</nav>

<main class="card" style="--accent: #c2521f;">
  <div class="wrap">

  <header class="pw-hero pw-hide-student pw-hide-teacher">
    <span class="pw-dates">Computer Science Education Week · December 7–13, 2026</span>
    <h1>🎪 Pop-Up World</h1>
    <p>A free 45-minute coding project for grades 4–6. Students code a game, story or animation in <b>Edusim Stages</b>, walk into it in a <b>3D world</b>, then add three 3D models and program them to react. They win the 2D game, and the 3D rocket takes off.</p>
    <ul class="pw-facts"><li>⏱ 45 minutes</li><li>🎒 Grades 4–6 and up</li><li>💻 Runs on Chromebooks</li><li>🔓 No accounts, nothing to install</li><li>🆓 Free</li></ul>
    <p class="no-print">
      <a class="gbtn" href="${STAGES}" target="_blank" rel="noopener noreferrer">▶ Start in Edusim Stages</a>
      <a class="gbtn" href="#student-card">🧒 Student project card</a>
      <a class="gbtn" href="#teacher-plan">🍎 Teacher lesson plan</a>
    </p>
  </header>

  <div class="pw-hide-student pw-hide-teacher">
    <p class="pw-note">Many classrooms join the Hour of Code (now called the Hour of AI) during Computer Science Education Week. Pop-Up World is a coding project from Edusim that fits in one class period, and it works any week of the year.</p>

    <h2 class="sec" id="how">How it works</h2>
    <ol class="pw-steps">
      <li><span class="pw-st">1 · Make it in Stages</span> A short game, story or animation with blocks. At its big moment it sends a <b>message</b>.</li>
      <li><span class="pw-st">2 · Pop it into 3D</span> Press <span class="key">🌍 3D</span>. The project stands up like a theatre in a 3D world, and it still runs.</li>
      <li><span class="pw-st">3 · Build the world</span> Add three models from the Model Database and program them: one always moving, one waiting for the message, one that talks.</li>
      <li><span class="pw-st">4 · Play it</span> Press <span class="key">▶ Play</span> on the stage. When the message is sent, the 3D world reacts.</li>
    </ol>

    <h2 class="sec" id="themes">Six themes, six finished examples</h2>
    <p class="sec-note">Each example is an official project in the Edusim Stages Project Database (<span class="key">🗂️ Projects</span> → <span class="key">🎪 Pop-Up World</span>). Open one and press <span class="key">🌍 3D</span>, and its three 3D models come with it, already programmed. Show one on the projector, then let students invent their own.</p>
    <div class="pw-themes">
${themeCards}
    </div>

    <h2 class="sec" id="example">The Mission Control example, block by block</h2>
    <p class="sec-note">The button counts down and sends <span class="pw-chip">launch</span>. In 3D, anything listening for <span class="pw-chip">launch</span> starts. The rover then says <span class="pw-chip">landed</span>, and the stage hears that too: messages go both ways.</p>
${example}
  </div>

  <!-- ============================== STUDENT CARD ============================== -->
  <section class="pw-card pw-hide-teacher" id="student-card">
    <div class="pw-printrow no-print"><button class="printbtn" onclick="document.body.dataset.print='student';window.print()">🖨️ Print the student card</button></div>
    <h2>🎪 POP-UP WORLD</h2>
    <p><b>Make a 2D project. Walk inside it. Make the 3D world come alive.</b></p>
    <p>My name: <span class="pw-fill"></span> &nbsp; My theme: <span class="pw-fill"></span> &nbsp; My message word: <span class="pw-fill"></span></p>
    <p><b>Pick a theme</b> (or invent one!): ${themeList}</p>

    <h3>PART 1 · Make it in Stages <small>(15 minutes)</small></h3>
    <p>Go to <span class="mono">edusim3dweb.com/stages</span></p>
    <ul class="pw-check">
      <li>Pick a <b>backdrop</b>, or paint your own.</li>
      <li>Add a <b>sprite</b> (a character). Paint one, or pick one from the library.</li>
      <li>Make it <b>start</b>: <span class="blk mini s-events">when ⚑ clicked</span>, <span class="blk mini s-events">when key pressed</span> or <span class="blk mini s-events">when this sprite clicked</span>.</li>
      <li>Make it <b>repeat</b>: put something inside <span class="blk mini s-control">forever</span> or <span class="blk mini s-control">repeat</span>.</li>
      <li>Make it <b>send a message</b>: at the big moment (you win, the story ends, you click the button), add <span class="blk mini s-events">broadcast <span class="sv">my word</span></span>.</li>
      <li>Press the green flag. Does it work? If not, find the bug and fix it! 🐞</li>
    </ul>

    <h3>PART 2 · Pop it into 3D <small>(3 minutes)</small></h3>
    <ul class="pw-check">
      <li>Press <span class="key">🌍 3D</span>.</li>
      <li>Choose: <b>stage set</b> · <b>life size</b> · <b>My World</b>.</li>
      <li>Press <span class="key">Open in Edusim</span>. Walk up to your stage with the arrow keys!</li>
    </ul>

    <h3>PART 3 · Build the world around it <small>(15 minutes)</small></h3>
    <ul class="pw-check">
      <li>Open <span class="key">☰ Menu</span> → <span class="key">Model Database</span>. Search for 3 models that belong in your story. Press <span class="key">Place</span>.</li>
      <li>Click a model → <span class="key">Program</span>. Give each model a job:</li>
    </ul>
    <table class="pw-jobs">
      <tr><th>Model</th><th>Its job</th><th>Blocks to use</th></tr>
      <tr><td>1. <span class="pw-fill"></span></td><td>🔁 <b>Always moving</b>: spin, swim, march…</td><td><span class="blk mini ctrl">forever</span> <span class="blk mini motion">rotate</span> <span class="blk mini motion">move forward</span></td></tr>
      <tr><td>2. <span class="pw-fill"></span></td><td>📣 <b>Waits for my message</b>, then does something BIG!</td><td><span class="blk mini ctrl">when an object says <i>my word</i></span> <span class="blk mini ctrl">repeat</span> <span class="blk mini motion">move up by</span></td></tr>
      <tr><td>3. <span class="pw-fill"></span></td><td>💬 <b>Talks</b>: says something, or answers model 2!</td><td><span class="blk mini look">say</span> <span class="blk mini ctrl">wait</span></td></tr>
    </table>
    <ul class="pw-check">
      <li>Use <b>exactly</b> your message word in both places. ✋ <span class="pw-chip">launch</span> works, but <span class="pw-chip">lanch</span> doesn’t!</li>
    </ul>

    <h3>PART 4 · Play it! <small>(5 minutes)</small></h3>
    <ul class="pw-check">
      <li>Click your stage → <span class="key">▶ Play</span>. Play your project.</li>
      <li>Press <span class="key">Esc</span> to step back and walk around: your stage keeps running. 🎉</li>
      <li><span class="key">☰ Menu</span> → <span class="key">Save World</span> to keep it.</li>
      <li>Swap with a classmate and try each other’s Pop-Up Worlds!</li>
    </ul>

    <h3>⭐ Level up (if you have time)</h3>
    <ul class="pw-check">
      <li>Only send the message when the score reaches 10.</li>
      <li>Make a model <span class="blk mini look">say</span> a word back, and make your <b>stage</b> hear it with <span class="blk mini s-events">when I receive</span>.</li>
      <li>Add a fourth model.</li>
      <li>Name a model and use <span class="blk mini look">tell</span> to talk to just that one.</li>
    </ul>
    <p><b>I can explain it!</b> My message is <span class="pw-fill"></span>. It is sent by <span class="pw-fill"></span> and heard by <span class="pw-fill"></span>.</p>
    <p class="print-only">edusim3dweb.com/guide/pop-up-world.html</p>
  </section>

  <!-- ============================== TEACHER PLAN ============================== -->
  <section class="pw-card pw-hide-student" id="teacher-plan">
    <div class="pw-printrow no-print"><button class="printbtn" onclick="document.body.dataset.print='teacher';window.print()">🖨️ Print the teacher plan</button></div>
    <h2>🍎 Pop-Up World · Teacher lesson plan</h2>
    <p><b>Grades 4–6 (fine for older students) · 45 minutes · Computer Science</b></p>
    <p><b>What students make:</b> an Edusim Stages project (a short game, story or animation) that is converted into a 3D world, where they add three 3D models and program them so the world reacts to the stage.</p>

    <h3>Learning goals</h3>
    <p>Students will:</p>
    <ol>
      <li>Use an <b>event</b> to start a program (a key, a click, or a message).</li>
      <li>Use a <b>loop</b> to repeat actions.</li>
      <li>Use a <b>message</b> so one part of a program starts another part.</li>
      <li><b>Decompose</b> a project into a 2D part and a 3D part that work together.</li>
    </ol>
    <p><b>Standards:</b> the CSTA K–12 Computer Science Standards for grades 3–5 on algorithms and programming (programs with sequences, events and loops; decomposing problems; modifying and remixing programs; testing and debugging; working in pairs). Check the exact standard numbers against the current published list for your district.</p>

    <h3>Before class (10 minutes, once)</h3>
    <ul>
      <li>Open <span class="mono">edusim3dweb.com/stages</span> on a student Chromebook to check your school’s filter allows <span class="mono">edusim3dweb.com</span>. Then try <span class="key">🌍 3D</span> once, end to end. It opens a new tab, so allow pop-ups for the site if your browser asks.</li>
      <li>Print a student card for each student or pair, or share this page’s link.</li>
      <li>Open the Mission Control example on the projector: <span class="mono">edusim3dweb.com/stages/?project=popup-mission-control</span></li>
      <li>Decide: pairs or solo. Pairs work well (a driver and a navigator who swap at Part 3).</li>
    </ul>
    <p><b>Vocabulary:</b> event · loop · message (broadcast) · sprite · stage · model · debug</p>

    <h3>The 45 minutes</h3>
    <table class="pw-table">
      <tr><th>Time</th><th>Step</th><th>What the teacher does</th></tr>
      <tr><td>0–5</td><td><b>Hook</b></td><td>Play the Mission Control example: press <span class="key">🌍 3D</span>, then <span class="key">▶ Play</span>, click the button, watch the countdown and the 3D rocket lift off. Ask: “How did the 2D program tell the 3D rocket to go?” Introduce <em>message</em>. Students pick a theme or invent their own.</td></tr>
      <tr><td>5–20</td><td><b>Part 1: Stages</b></td><td>Students build their 2D project. Must have an event, a loop, and one <span class="blk mini s-events">broadcast</span>. Circulate and ask: “What is your message word, and when does it get sent?”</td></tr>
      <tr><td>20–23</td><td><b>Part 2: Convert</b></td><td>Everyone together: 🌍 3D → stage set → life size → My World → Open in Edusim.</td></tr>
      <tr><td>23–38</td><td><b>Part 3: 3D world</b></td><td>Students place three models and program them. At least one must react to the stage’s message word.</td></tr>
      <tr><td>38–43</td><td><b>Part 4: Play and share</b></td><td>▶ Play on the stage; Esc to step back and watch. Save World. Pairs swap seats and try each other’s worlds.</td></tr>
      <tr><td>43–45</td><td><b>Wrap-up</b></td><td>Exit question: “Name one message in your project. Who sent it, and who heard it?”</td></tr>
    </table>

    <h3>Differentiation</h3>
    <ul>
      <li><b>Needs support:</b> open a theme’s example and change it rather than starting blank; use the example’s models; one model reacting is enough.</li>
      <li><b>Ready for more:</b> send the message only when a score reaches 10; make a model <span class="blk mini look">say</span> a word back so the <b>stage</b> reacts too; add a fourth model; name a model and use <span class="blk mini look">tell</span> to talk to only that one.</li>
      <li><b>Typing instead of blocks:</b> in the Program panel, <span class="key">Basic Beginner</span> writes the same program as text.</li>
    </ul>

    <h3>Common snags</h3>
    <ul>
      <li><b>“My rocket didn’t move.”</b> The word must be spelled the same in both places: <span class="pw-chip">launch</span> is not <span class="pw-chip">lanch</span>. Capital letters don’t matter.</li>
      <li><b>“I can’t see my models while playing.”</b> The Play view shows models standing beside the stage. One placed in front of the stage is hidden while playing. Press Esc to walk around; the stage keeps running.</li>
      <li><b>“Nothing happens in 3D.”</b> A 3D program runs when you press Save in the Program panel, or the green ▶ above the model.</li>
      <li><b>“The new tab didn’t open.”</b> Allow pop-ups for edusim3dweb.com, or use <span class="key">Download a world file</span> and then <span class="key">Load World File</span> in Edusim.</li>
      <li><b>Keeping work:</b> the Stages project and the 3D world are saved in the browser. <span class="key">Save World</span> downloads a file to keep or hand in. Shared computers may be wiped overnight.</li>
    </ul>

    <h3>Assessment: a four-point checklist</h3>
    <ul class="pw-check">
      <li>The Stages project uses an event and a loop.</li>
      <li>The Stages project sends a message.</li>
      <li>Three models are placed and programmed, and at least one uses a loop.</li>
      <li>At least one model reacts to the message.</li>
    </ul>
    <p>★ Bonus: the student can explain, in one sentence, how the 2D part and the 3D part talk to each other.</p>

    <h3>Sharing and privacy</h3>
    <p>Edusim needs no accounts. The Stages project and the world stay in the student’s browser unless they use Save World (a file) or Share My World (a link that anyone with it can open). For students under 13, collect the shared links or files yourself rather than having students post them.</p>

    <h3>For another day</h3>
    <p><a href="stages.html">The Edusim Stages cards</a> · <a href="stage-models-3d.html">Edusim Models and 3D Worlds</a> · <a href="stages-projects.html">The Edusim Stages Project Database</a> · <a href="models.html">The Model Database</a></p>
  </section>

  </div>
</main>

<footer class="gfoot">
  <div class="wrap">
    <p><strong>Pop-Up World</strong> — an Edusim project for Computer Science Education Week. Print as many as you like.</p>
    <p class="fine">Open it at <span class="mono">edusim3dweb.com/stages</span> · No account needed.</p>
  </div>
</footer>
<script>
  // Each card prints on its own; afterwards the page prints whole again.
  window.addEventListener('afterprint', () => { delete document.body.dataset.print; });
</script>
</body>
</html>
`;

if (problems.length) {
  console.error(problems.map((p) => `FAIL  ${p}`).join('\n'));
  process.exit(1);
}
writeFileSync(here('docs/guide/pop-up-world.html'), html);
console.log(`wrote docs/guide/pop-up-world.html (${POPUP.length} themes)`);
