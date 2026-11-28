// Learning projects: coding and computer science. Written with ./kit.js; see featured.js for worked examples.
// Ids are PERSISTED in links (?project=<id>), so they are only ever added.
//
// Coding, round 2 (2026-11-28): computer science taught through Stages itself. Count in Binary and
// Debug the Robot (grades 3-5); Bubble Sort and Secret Codes: the Caesar Cipher (6-8); How Fast Is
// Your Algorithm? (9-12). Every one is a working algorithm a student can open and read.
import { emoji, label, circle, rect, paint } from './kit.js';

// --- shared painting ------------------------------------------------------------------------------

// Stage steps to backdrop pixels (a backdrop is painted at twice stage scale, 960 x 720).
const cx = (x) => (x + 240) * 2;
const cy = (y) => (180 - y) * 2;
const FONT = '"Fredoka", "Nunito", system-ui, sans-serif';

function text(ctx, s, x, y, { px = 24, fill = '#ffffff', align = 'center', weight = 700, stroke = null, font = FONT } = {}) {
  ctx.font = `${weight} ${px}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

function gradient(ctx, w, h, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// A faint circuit-board pattern: the coding projects' shared look.
function circuitBoard(ctx, w, h, top, bottom, line = 'rgba(120,220,255,0.12)', seed = 7) {
  gradient(ctx, w, h, top, bottom);
  let s = seed;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  ctx.strokeStyle = line;
  ctx.fillStyle = line;
  ctx.lineWidth = 3;
  for (let i = 0; i < 40; i++) {
    let x = Math.round(rnd() * 24) * 40;
    let y = Math.round(rnd() * 18) * 40;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      if (rnd() < 0.5) x += (rnd() < 0.5 ? -1 : 1) * 80; else y += (rnd() < 0.5 ? -1 : 1) * 80;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  }
}

function panel(ctx, x, y, w, h, fill, stroke = '#1e2a3a', r = 18, lw = 5) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

// A big digit, for number read-outs: costume names "0" to "9".
function digit(d, fill = '#ffd34a', ink = '#1e2a3a') {
  return paint(84, 112, (ctx, w, h) => {
    text(ctx, String(d), w / 2, h / 2 + 4, { px: 100, fill, stroke: ink });
  });
}
const DIGITS = (fill, ink) => Array.from({ length: 10 }, (_, d) => [String(d), digit(d, fill, ink)]);

// A script that shows the number in variable `v` on a digit sprite (a costume menu cannot take a
// reporter, so it is ten ifs).
function showDigit(v) {
  return Array.from({ length: 10 }, (_, d) => `    if ((${v}) = ${d}) then:\n        switch costume to "${d}"`).join('\n');
}

// =================================================================================================
// 1. Count in Binary (grades 3-5)
// =================================================================================================

const BULBS = [[8, -165], [4, -55], [2, 55], [1, 165]];
const BIN_TARGETS = [5, 12, 9, 15, 6, 10];

function binaryBackdrop(ctx, w, h) {
  circuitBoard(ctx, w, h, '#14204a', '#24356e');
  // The place values under the bulbs, each worth double the one to its right.
  for (const [v, x] of BULBS) {
    panel(ctx, cx(x) - 46, cy(-38), 92, 56, '#ffd34a', '#1e2a3a', 14);
    text(ctx, String(v), cx(x), cy(-38) + 29, { px: 38, fill: '#1e2a3a' });
  }
  for (let i = 0; i < 3; i++) {
    const x = (cx(BULBS[i][1]) + cx(BULBS[i + 1][1])) / 2;
    text(ctx, '× 2', x, cy(-62), { px: 20, fill: '#9fd8ff' });
    ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 30, cy(-73)); ctx.lineTo(x - 30, cy(-73)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 30, cy(-73)); ctx.lineTo(x - 20, cy(-73) - 7); ctx.moveTo(x - 30, cy(-73)); ctx.lineTo(x - 20, cy(-73) + 7); ctx.stroke();
  }
  // The read-out box at the top.
  panel(ctx, cx(-70), cy(172), 300, 120, 'rgba(8,14,40,0.9)', '#9fd8ff', 18, 4);
  text(ctx, 'NUMBER', cx(-40), cy(116), { px: 18, fill: '#9fd8ff' });
}

function bulbPainter(on, bit) {
  return paint(124, 176, (ctx, w) => {
    const x = w / 2;
    if (on) {
      const g = ctx.createRadialGradient(x, 56, 10, x, 56, 62);
      g.addColorStop(0, 'rgba(255,250,200,0.9)');
      g.addColorStop(1, 'rgba(255,220,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, 56, 62, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(x, 54, 40, Math.PI * 0.8, Math.PI * 2.2);
    ctx.lineTo(x + 18, 104); ctx.lineTo(x - 18, 104); ctx.closePath();
    ctx.fillStyle = on ? '#ffe45c' : '#5b6478';
    ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    // The filament.
    ctx.strokeStyle = on ? '#ff8a1f' : '#8d95a8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 12, 96); ctx.lineTo(x - 8, 60); ctx.lineTo(x, 70); ctx.lineTo(x + 8, 60); ctx.lineTo(x + 12, 96); ctx.stroke();
    // The screw base.
    ctx.fillStyle = '#b9c0cc'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x - 20, 104, 40, 22, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 20, 115); ctx.lineTo(x + 20, 115); ctx.stroke();
    // The bit it stands for: 1 or 0.
    text(ctx, bit, x, 152, { px: 36, fill: on ? '#ffe45c' : '#c3cad8', stroke: '#1e2a3a' });
  });
}

const binaryBulbs = {
  id: 'binary-bulbs', title: 'Count in Binary', kind: 'Game', grades: [3, 5], subject: 'Coding',
  blurb: 'Four light bulbs, worth 8, 4, 2 and 1. Click them on and off to make the number the robot asks for.',
  learn: 'How computers store numbers with only 1s and 0s (bits): each place is worth double the one to its right, you add the places that are on, and 4 bits count from 0 to 15.',
  backdrops: [{ name: 'Binary', paint: binaryBackdrop }],
  variables: { b8: 0, b4: 0, b2: 0, b1: 0, number: 0, binary: '0000', target: 5, round: 1, solved: 0, playing: 0, n: 0, tens: 0, ones: 0 },
  monitors: [['binary', 'normal', 330, 8], ['solved', 'normal', 330, 36]],
  sounds: [],
  sprites: [
    ...BULBS.map(([v, x]) => ({ name: `Bulb ${v}`, costumes: [['off', bulbPainter(false, '0')], ['on', bulbPainter(true, '1')]], x, y: 30, sounds: ['click'] })),
    { name: 'Tens', costumes: DIGITS('#ffd34a', '#1e2a3a'), x: 12, y: 134, size: 60, visible: false },
    { name: 'Ones', costumes: DIGITS('#ffd34a', '#1e2a3a'), x: 40, y: 134, size: 60 },
    { name: 'Robo', lib: 'toon-robo', use: ['idle', 'talk', 'cheer0', 'cheer1', 'think'], x: -195, y: 112, size: 50, sounds: ['tada', 'win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "playing" to 0
    set "solved" to 0
    set "round" to 1
    show caption "Computers store numbers using only 1s and 0s, like light bulbs that are ON or OFF. Each one is called a BIT."
    # A short show: count from 0 to 15 with the bulbs.
    set "n" to 0
    repeat 16:
        set "b8" to (("floor" of ((n) / 8)) mod 2)
        set "b4" to (("floor" of ((n) / 4)) mod 2)
        set "b2" to (("floor" of ((n) / 2)) mod 2)
        set "b1" to ((n) mod 2)
        broadcast "show bulbs"
        wait 0.35 seconds
        change "n" by 1
    show caption "Each bulb is worth DOUBLE the one to its right: 1, 2, 4, 8. Add up the bulbs that are ON to get the number."
    set "b8" to 0
    set "b4" to 0
    set "b2" to 0
    set "b1" to 0
    broadcast "show bulbs"
    set "playing" to 1
    broadcast "new target"

when I receive "show bulbs":
    set "number" to ((((8 * (b8)) + (4 * (b4))) + (2 * (b2))) + (b1))
    set "binary" to (join (join (b8) (b4)) (join (b2) (b1)))
    set "tens" to ("floor" of ((number) / 10))
    set "ones" to ((number) mod 10)
    broadcast "show number"
    if (((playing) = 1) and ((number) = (target))) then:
        set "playing" to 0
        change "solved" by 1
        broadcast "right"
        wait 2 seconds
        change "round" by 1
        set "playing" to 1
        broadcast "new target"

when I receive "new target":
${BIN_TARGETS.map((t, i) => `    if ((round) = ${i + 1}) then:\n        set "target" to ${t}`).join('\n')}
    if ((round) > ${BIN_TARGETS.length}) then:
        set "target" to (pick random 1 to 15)
    if ((round) = 4) then:
        show caption "4 bits can make every number from 0 (all off) to 15 (all on). 8 bits make a BYTE, which counts from 0 to 255."
    if ((round) = 6) then:
        show caption "Pictures, music and games are all stored as bits too: billions of them, all ON or OFF."
`,
    ...Object.fromEntries(BULBS.map(([v]) => [`Bulb ${v}`, `
when I receive "show bulbs":
    if ((b${v}) = 1) then:
        switch costume to "on"
    else:
        switch costume to "off"

when this sprite clicked:
    if ((playing) = 1) then:
        set "b${v}" to (1 - (b${v}))
        start sound "click"
        broadcast "show bulbs"
`])),
    Tens: `
when I receive "show number":
    if ((tens) > 0) then:
        show
    else:
        hide
${showDigit('tens')}
`,
    Ones: `
when I receive "show number":
${showDigit('ones')}
`,
    Robo: `
when flag clicked:
    switch costume to "idle"
    say "Watch me count to 15 in binary!" for 3 seconds

when I receive "new target":
    switch costume to "talk"
    say (join (join "Can you make " (target)) "? Click the bulbs!")

when I receive "right":
    switch costume to "cheer0"
    start sound "tada"
    say (join (join (join (target) " is ") (binary)) " in binary!")
    repeat 4:
        next costume
        wait 0.2 seconds
    if ((solved) = ${BIN_TARGETS.length}) then:
        start sound "win"
`,
  },
  picture: [[150]],
  check: [{ frames: 240 }, { expect: { playing: 1, target: 5 } }, { click: 'Bulb 4' }, { click: 'Bulb 1' }, { frames: 70 }, { expect: { solved: 1, target: 12, number: 5 } },
    { click: 'Bulb 8' }, { click: 'Bulb 1' }, { frames: 70 }, { expect: { solved: 2, number: 12, binary: '1100' } }],
};

// =================================================================================================
// 2. Debug the Robot (grades 3-5)
// =================================================================================================

// The board: columns 0-6 and rows 0-2, 50 steps a square. The robot always starts at column 0, row 1,
// facing right. Card codes: 1 = forward, 2 = turn left, 3 = turn right.
const DBG = { x0: -150, y0: -40, tile: 50, cols: 7, rows: 3 };
const tileX = (c) => DBG.x0 + c * DBG.tile;
const tileY = (r) => DBG.y0 + r * DBG.tile;
const DEBUG_LEVELS = [
  { goal: [3, 2], buggy: [1, 1, 2, 1, 2, 1], hint: 'Robo should end up on the battery. Click RUN and watch which card goes wrong.' },
  { goal: [3, 0], buggy: [1, 3, 3, 2, 1, 1], hint: 'Level 2: this program drives Robo right off the board! Find the card that is wrong.' },
  { goal: [4, 2], buggy: [1, 1, 1, 3, 2, 1], hint: 'Level 3, the last one. One card is wrong. Step through it card by card.' },
];
const CARD_X = (i) => -195 + 63 * i;

function debugBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#bfe9ff', '#e8f7ff');
  // The card rack at the top.
  panel(ctx, cx(-232), cy(176), 794, 92, '#2e3f6e', '#1e2a3a', 18);
  // The board: a grass field with paving squares.
  panel(ctx, cx(tileX(0) - 32), cy(tileY(DBG.rows - 1) + 32), (DBG.cols * DBG.tile + 14) * 2, (DBG.rows * DBG.tile + 14) * 2, '#7cc66a', '#3f7a35', 22);
  for (let c = 0; c < DBG.cols; c++) {
    for (let r = 0; r < DBG.rows; r++) {
      ctx.fillStyle = (c + r) % 2 ? '#f3e7c9' : '#e6d6ad';
      ctx.strokeStyle = '#b89f6a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(cx(tileX(c)) - 44, cy(tileY(r)) - 44, 88, 88, 10); ctx.fill(); ctx.stroke();
    }
  }
  // Flowers round the edge, and the start square.
  text(ctx, 'START', cx(tileX(0)), cy(tileY(1)) + 34, { px: 15, fill: '#7a5a20' });
  for (const [x, y] of [[-200, 70], [200, -60], [205, 60], [-205, -60], [0, 90]]) {
    ctx.fillStyle = '#ff6fa8';
    for (let k = 0; k < 5; k++) { const a = (k * Math.PI * 2) / 5; ctx.beginPath(); ctx.arc(cx(x) + Math.cos(a) * 9, cy(y) + Math.sin(a) * 9, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.arc(cx(x), cy(y), 6, 0, Math.PI * 2); ctx.fill();
  }
}

function cardPainter(kind, n) {
  const colours = { forward: '#4c97ff', left: '#ff8c1a', right: '#9966ff' };
  return paint(112, 112, (ctx) => {
    panel(ctx, 4, 4, 104, 104, colours[kind], '#1e2a3a', 16, 4);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (kind === 'forward') {
      ctx.moveTo(56, 76); ctx.lineTo(56, 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(38, 46); ctx.lineTo(56, 26); ctx.lineTo(74, 46); ctx.stroke();
    } else {
      const s = kind === 'left' ? -1 : 1;
      ctx.moveTo(56 - s * 14, 78); ctx.lineTo(56 - s * 14, 46); ctx.quadraticCurveTo(56 - s * 14, 34, 56, 34); ctx.lineTo(56 + s * 18, 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(56 + s * 6, 22); ctx.lineTo(56 + s * 20, 34); ctx.lineTo(56 + s * 6, 46); ctx.stroke();
    }
    text(ctx, kind.toUpperCase(), 56, 94, { px: 17, fill: '#ffffff' });
    ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.arc(18, 18, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, String(n), 18, 19, { px: 16, fill: '#1e2a3a' });
  });
}

// Robo seen from above, facing right (direction 90).
function topRobot(happy) {
  return paint(84, 84, (ctx) => {
    ctx.fillStyle = '#5c6270';
    ctx.fillRect(18, 4, 44, 12); ctx.fillRect(18, 68, 44, 12);
    ctx.fillStyle = happy ? '#7be08a' : '#cfd8e6';
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(40, 42, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // A visor that shows which way it faces.
    ctx.fillStyle = '#1e2a3a';
    ctx.beginPath(); ctx.roundRect(52, 26, 18, 32, 8); ctx.fill();
    ctx.fillStyle = '#5ad1ff';
    ctx.beginPath(); ctx.arc(62, 34, 4, 0, Math.PI * 2); ctx.arc(62, 50, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.arc(30, 42, 6, 0, Math.PI * 2); ctx.fill();
  });
}

function batteryPainter() {
  return paint(60, 90, (ctx) => {
    ctx.fillStyle = '#1e2a3a'; ctx.fillRect(22, 4, 16, 10);
    panel(ctx, 6, 12, 48, 74, '#3ccf5a', '#1e2a3a', 8, 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(34, 22); ctx.lineTo(18, 52); ctx.lineTo(30, 52); ctx.lineTo(24, 76); ctx.lineTo(44, 42); ctx.lineTo(32, 42); ctx.closePath(); ctx.fill();
  });
}

function runButton() {
  return paint(112, 76, (ctx) => {
    panel(ctx, 4, 4, 104, 68, '#3ccf5a', '#1e2a3a', 18, 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(20, 22); ctx.lineTo(40, 38); ctx.lineTo(20, 54); ctx.closePath(); ctx.fill();
    text(ctx, 'RUN', 70, 39, { px: 26, fill: '#ffffff' });
  });
}

// Read card `step` into "card" (a variable cannot be named by another variable, so it is six ifs).
const readCard = Array.from({ length: 6 }, (_, i) => `        if ((step) = ${i + 1}) then:\n            set "card" to (c${i + 1})`).join('\n');

const debugRobot = {
  id: 'debug-the-robot', title: 'Debug the Robot', kind: 'Game', grades: [3, 5], subject: 'Coding',
  blurb: 'Robo\'s program has a bug and Robo keeps missing the battery. Find the wrong card, click it to change it, and run again.',
  learn: 'What a bug is and how to debug: run the program, watch where it goes wrong, step through it one instruction at a time, fix the instruction and test again.',
  backdrops: [{ name: 'Board', paint: debugBackdrop }],
  variables: { level: 1, c1: 1, c2: 1, c3: 1, c4: 1, c5: 1, c6: 1, gc: 0, gr: 0, step: 0, card: 0, running: 0, runs: 0, fixed: 0 },
  sounds: ['tada'],
  sprites: [
    ...Array.from({ length: 6 }, (_, i) => ({
      name: `Card ${i + 1}`, costumes: [['forward', cardPainter('forward', i + 1)], ['left', cardPainter('left', i + 1)], ['right', cardPainter('right', i + 1)]],
      x: CARD_X(i), y: 132, sounds: ['click'],
    })),
    { name: 'Run', costumes: [['run', runButton()]], x: 200, y: 132 },
    { name: 'Battery', costumes: [['battery', batteryPainter()]], x: tileX(3), y: tileY(2), size: 70 },
    { name: 'Robo', costumes: [['robo', topRobot(false)], ['happy', topRobot(true)]], x: tileX(0), y: tileY(1), sounds: ['boing'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "level" to 1
    set "fixed" to 0
    set "runs" to 0
    broadcast "load level"
    show caption "Robo's program is the row of cards. It should drive Robo to the battery, but there is a BUG: one card is wrong. Watch!"
    wait 2 seconds
    broadcast "run"

when I receive "load level":
    set "running" to 0
${DEBUG_LEVELS.map((L, k) => `    if ((level) = ${k + 1}) then:
${L.buggy.map((c, i) => `        set "c${i + 1}" to ${c}`).join('\n')}
        set "gc" to ${L.goal[0]}
        set "gr" to ${L.goal[1]}
        show caption "${L.hint}"`).join('\n')}
    broadcast "show cards"

when I receive "win":
    change "fixed" by 1
    start sound "tada"
    if ((level) = 1) then:
        show caption "Bug fixed! A mistake in a program is called a BUG, and finding and fixing it is called DEBUGGING."
    if ((level) = 2) then:
        show caption "Fixed! In 1947, engineers found a real moth stuck inside the Harvard Mark II computer and taped it in their logbook."
    if ((level) = 3) then:
        show caption "All three bugs fixed! Good programmers test, watch, find the step that goes wrong, fix it, and test again."
    wait 4 seconds
    if ((level) < ${DEBUG_LEVELS.length}) then:
        change "level" by 1
        broadcast "load level"

when I receive "oops":
    show caption "Not there yet. Watch which card is glowing when Robo goes the wrong way: that is where the bug is. Click it to change it."
`,
    ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`Card ${i + 1}`, `
when I receive "show cards":
    set size to 100 %
    if ((c${i + 1}) = 1) then:
        switch costume to "forward"
    if ((c${i + 1}) = 2) then:
        switch costume to "left"
    if ((c${i + 1}) = 3) then:
        switch costume to "right"

when this sprite clicked:
    if ((running) = 0) then:
        # Forward, then left, then right, then back to forward.
        set "c${i + 1}" to (((c${i + 1}) mod 3) + 1)
        start sound "click"
        broadcast "show cards"

when I receive "step":
    if ((step) = ${i + 1}) then:
        set size to 125 %
    else:
        set size to 100 %
`])),
    Run: `
when this sprite clicked:
    if ((running) = 0) then:
        repeat 2:
            change size by -8
            wait 0.05 seconds
            change size by 8
        broadcast "run"
`,
    Battery: `
when I receive "show cards":
    go to x: (${DBG.x0} + ((gc) * ${DBG.tile})) y: (${DBG.y0} + ((gr) * ${DBG.tile}))
    show

when I receive "win":
    repeat 3:
        hide
        wait 0.15 seconds
        show
        wait 0.15 seconds
`,
    Robo: `
when I receive "load level":
    switch costume to "robo"
    go to x: ${tileX(0)} y: ${tileY(1)}
    point in direction 90
    say ""

when I receive "run":
    set "running" to 1
    change "runs" by 1
    switch costume to "robo"
    go to x: ${tileX(0)} y: ${tileY(1)}
    point in direction 90
    set "step" to 0
    repeat 6:
        change "step" by 1
        broadcast "step"
${readCard}
        wait 0.3 seconds
        if ((card) = 1) then:
            repeat 10:
                move 5 steps
        if ((card) = 2) then:
            repeat 6:
                turn left 15 degrees
        if ((card) = 3) then:
            repeat 6:
                turn right 15 degrees
        # Off the board? That's a crash.
        if ((("abs" of (x position)) > ${-DBG.x0 + 25}) or (((y position) < ${tileY(0) - 25}) or ((y position) > ${tileY(DBG.rows - 1) + 25}))) then:
            start sound "boing"
            say "Crash! I fell off the board." for 2 seconds
            go to x: ${tileX(0)} y: ${tileY(1)}
            point in direction 90
            set "step" to 0
            broadcast "step"
            set "running" to 0
            broadcast "oops"
            stop "this script"
    set "step" to 0
    broadcast "step"
    if (((round (x position)) = (${DBG.x0} + ((gc) * ${DBG.tile}))) and ((round (y position)) = (${DBG.y0} + ((gr) * ${DBG.tile})))) then:
        switch costume to "happy"
        say "Battery found! Thank you!" for 2 seconds
        broadcast "win"
    else:
        say "Hmm, that's not the battery." for 2 seconds
        set "running" to 0
        broadcast "oops"
`,
  },
  picture: [[150]],
  check: [{ frames: 270 }, { expect: { level: 1, fixed: 0, runs: 1, running: 0 } },
    { click: 'Card 5' }, { frames: 5 }, { expect: { c5: 3 } }, { click: 'Run' }, { frames: 330 }, { expect: { fixed: 1, level: 2 } },
    { click: 'Card 3' }, { frames: 5 }, { expect: { c3: 1 } }, { click: 'Run' }, { frames: 330 }, { expect: { fixed: 2, level: 3 } },
    { click: 'Card 4' }, { frames: 5 }, { expect: { c4: 1 } }, { click: 'Run' }, { frames: 330 }, { expect: { fixed: 3 } }],
};

// =================================================================================================
// 3. Bubble Sort (grades 6-8)
// =================================================================================================

const BS = { base: -50, scale: 13, n: 6, x: (i) => -175 + 70 * (i - 1) };
const BS_FIRST = [5, 2, 9, 1, 7, 3];
const BS_IDX = Array.from({ length: BS.n }, (_, k) => k + 1);

function sortBackdrop(ctx, w, h) {
  circuitBoard(ctx, w, h, '#2a1450', '#4a2a7a', 'rgba(255,200,255,0.1)', 21);
  // A shelf for the bars to stand on.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(cx(-222), cy(BS.base - 22), 888, 14, 7); ctx.fill();
  text(ctx, 'BUBBLE SORT', cx(-228), cy(166), { px: 26, fill: '#ffd34a', align: 'left' });
  text(ctx, 'compare neighbours, swap if the left is bigger', cx(-228), cy(148), { px: 15, fill: '#e3d2ff', align: 'left', weight: 600 });
}

// "a" and "b" from places j and j+1, and back again (a variable cannot be named by another variable).
const BS_GET = BS_IDX.slice(0, -1).map((i) => `            if ((j) = ${i}) then:\n                set "a" to (v${i})\n                set "b" to (v${i + 1})`).join('\n');
const BS_PUT = BS_IDX.slice(0, -1).map((i) => `                if ((j) = ${i}) then:\n                    set "v${i}" to (b)\n                    set "v${i + 1}" to (a)`).join('\n');

const bubbleSort = {
  id: 'bubble-sort', title: 'Bubble Sort', kind: 'Simulation', grades: [6, 8], subject: 'Coding',
  blurb: 'Watch a computer put six bars in order one comparison at a time. Then be the computer yourself: swap or leave each pair.',
  learn: 'How the bubble sort algorithm works (compare neighbours, swap if out of order, repeat passes), why the biggest value ends up last after each pass, and why it needs n(n-1)/2 comparisons, which grows very fast.',
  backdrops: [{ name: 'Sorting', paint: sortBackdrop }],
  variables: {
    ...Object.fromEntries(BS_IDX.map((i) => [`v${i}`, BS_FIRST[i - 1]])),
    j: 0, pass: 0, a: 0, b: 0, 'sorted from': 7, comparisons: 0, swaps: 0, mistakes: 0, mode: 'watch', decision: 0, delay: 0.35, sorting: 0,
  },
  monitors: [['comparisons', 'normal', 330, 8], ['swaps', 'normal', 330, 36]],
  sounds: ['pop', 'win', 'click', 'hit'],
  sprites: [
    { name: 'Painter', costumes: [['dot', circle(3, '#ffffff', null)]], x: 0, y: 0, visible: false },
    ...BS_IDX.map((i) => ({ name: `Num ${i}`, costumes: DIGITS('#ffffff', '#1e2a3a'), x: BS.x(i), y: 0, size: 45 })),
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "mode" to "watch"
${BS_IDX.map((i) => `    set "v${i}" to ${BS_FIRST[i - 1]}`).join('\n')}
    show caption "BUBBLE SORT puts a list in order by comparing NEIGHBOURS, two at a time. If the left one is bigger, they swap places."
    broadcast "sort"

when "space" key pressed:
    if ((sorting) = 0) then:
        set "mode" to "you"
        broadcast "new list"

when "w" key pressed:
    if ((sorting) = 0) then:
        set "mode" to "watch"
        broadcast "new list"

when I receive "new list":
${BS_IDX.map((i) => `    set "v${i}" to (pick random 1 to 9)`).join('\n')}
    if ((mode) = "you") then:
        show caption "You are the computer! The two orange bars are being compared. Press Y to swap them, or N to leave them."
    broadcast "sort"

when "y" key pressed:
    set "decision" to 1

when "n" key pressed:
    set "decision" to 2

when I receive "sort":
    set "sorting" to 1
    set "comparisons" to 0
    set "swaps" to 0
    set "mistakes" to 0
    set "sorted from" to ${BS.n + 1}
    set "j" to 0
    set "pass" to 0
    broadcast "draw" and wait
    repeat ${BS.n - 1}:
        change "pass" by 1
        set "j" to 0
        # Each pass looks at one fewer pair: the end of the list is already sorted.
        repeat (${BS.n} - (pass)):
            change "j" by 1
${BS_GET}
            broadcast "draw" and wait
            change "comparisons" by 1
            if ((mode) = "you") then:
                set "decision" to 0
                wait until ((decision) > 0)
                if ((((a) > (b)) and ((decision) = 1)) or (((b) > ((a) - 1)) and ((decision) = 2))) then:
                    start sound "click"
                else:
                    change "mistakes" by 1
                    start sound "hit"
            else:
                wait (delay) seconds
            if ((a) > (b)) then:
${BS_PUT}
                change "swaps" by 1
                start sound "pop"
                broadcast "draw" and wait
                wait ((delay) / 2) seconds
        set "sorted from" to (${BS.n + 1} - (pass))
        if (((pass) = 1) and ((mode) = "watch")) then:
            show caption "After one pass, the biggest number has bubbled up to the end, like a bubble rising in water. It is in its place: green."
    set "sorted from" to 1
    set "j" to 0
    broadcast "draw" and wait
    set "sorting" to 0
    start sound "win"
    if ((mode) = "watch") then:
        show caption (join (join "Sorted! 6 numbers took 15 comparisons and " (swaps)) " swaps. 1,000 numbers would need about half a million comparisons.")
        wait 7 seconds
        show caption "Now YOU be the computer: press SPACE for a new list, then Y to swap each pair or N to leave it. Press W to watch again."
    else:
        show caption (join (join "Sorted, with " (mistakes)) " mistakes! A computer makes none, and does millions of comparisons a second. Press SPACE to go again.")
        wait 7 seconds
        show caption "Faster ways to sort exist, like MERGE SORT, which splits the list in halves, sorts them, and merges them back together."
`,
    Painter: `
when I receive "draw":
    erase all
    set pen size to 46
${BS_IDX.map((i) => `    if (${i} > ((sorted from) - 1)) then:
        set pen color to "#3ccf5a"
    else:
        if ((((j) = ${i}) or (((j) + 1) = ${i})) and ((j) > 0)) then:
            set pen color to "#ff9a1f"
        else:
            set pen color to "#4c97ff"
    pen up
    go to x: ${BS.x(i)} y: ${BS.base}
    pen down
    go to x: ${BS.x(i)} y: (${BS.base} + ((v${i}) * ${BS.scale}))
    pen up`).join('\n')}
`,
    ...Object.fromEntries(BS_IDX.map((i) => [`Num ${i}`, `
when I receive "draw":
    go to "front" layer
    go to x: ${BS.x(i)} y: (${BS.base + 36} + ((v${i}) * ${BS.scale}))
${showDigit(`v${i}`)}
`])),
  },
  picture: [[110]],
  check: [{ frames: 520 }, { expect: { comparisons: 15, swaps: 8, sorting: 0, v1: 1, v2: 2, v3: 3, v4: 5, v5: 7, v6: 9 } },
    { press: 'space' }, { frames: 10 }, { expect: { mode: 'you', sorting: 1 } }, { press: 'y' }, { frames: 10 }, { press: 'n' }, { frames: 10 }, { expect: { comparisons: 3 } }],
};

// =================================================================================================
// 4. Secret Codes: the Caesar Cipher (grades 6-8)
// =================================================================================================

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const WHEEL = [-122, 22];
const CRACK = { plain: 'CODES ARE COOL', shift: 7 };
const caesar = (s, k) => s.replace(/[A-Z]/g, (c) => ABC[(ABC.indexOf(c) + k + 26) % 26]);

function wheelLetters(ctx, x, y, r, px, fill) {
  for (let k = 0; k < 26; k++) {
    const a = (k * Math.PI * 2) / 26;
    ctx.save();
    ctx.translate(x + Math.sin(a) * r, y - Math.cos(a) * r);
    ctx.rotate(a);
    text(ctx, ABC[k], 0, 0, { px, fill });
    ctx.restore();
  }
}

function caesarBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#3b2412', '#7a4a22');
  // Parchment on the right for the messages.
  ctx.fillStyle = '#f3e2b8';
  ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(cx(14), cy(122), 440, 360, 18); ctx.fill(); ctx.stroke();
  text(ctx, 'SECRET CODES', cx(126), cy(108), { px: 28, fill: '#5a3a1a' });
  text(ctx, 'every letter moves the same', cx(126), cy(88), { px: 16, fill: '#7a5a30', weight: 600 });
  text(ctx, 'number of places along', cx(126), cy(74), { px: 16, fill: '#7a5a30', weight: 600 });
  // The outer ring of the cipher wheel: the plain alphabet.
  const [x, y] = [cx(WHEEL[0]), cy(WHEEL[1])];
  ctx.fillStyle = '#e9c27a'; ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(x, y, 226, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  wheelLetters(ctx, x, y, 202, 30, '#3b2412');
  text(ctx, 'plain', x, y - 252, { px: 18, fill: '#f3e2b8' });
  // The pointer at the top: read the plain letter, then the code letter under it.
  ctx.fillStyle = '#e8433a';
  ctx.beginPath(); ctx.moveTo(x - 16, y - 246); ctx.lineTo(x + 16, y - 246); ctx.lineTo(x, y - 226); ctx.closePath(); ctx.fill();
}

// The inner ring, turned by the shift.
function innerWheel() {
  return paint(364, 364, (ctx, w, h) => {
    const x = w / 2;
    const y = h / 2;
    ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#3b2412'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, 178, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Highlight the top slot, where code letters are read.
    wheelLetters(ctx, x, y, 152, 30, '#b3261e');
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath(); ctx.arc(x, y, 112, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'code', x, y + 36, { px: 20, fill: '#f3e2b8' });
  });
}

// One letter of "message" at a time: find it in the alphabet, move it "shift" places along.
const LOOKUP = [...ABC].map((c, k) => `    if ((ch) = "${c}") then:\n        set "n" to ${k + 1}`).join('\n');

const caesarCipher = {
  id: 'caesar-cipher', title: 'Secret Codes: the Caesar Cipher', kind: 'Game', grades: [6, 8], subject: 'Coding',
  blurb: 'Turn the cipher wheel, write a secret message, and crack someone else\'s code by trying every key.',
  learn: 'How a Caesar cipher shifts every letter by the same key, how a program encodes and decodes it one letter at a time with a loop and the mod operator, and why it is easy to crack: only 25 keys, so a computer can try them all (brute force).',
  backdrops: [{ name: 'Cipher wheel', paint: caesarBackdrop }],
  variables: { message: 'HELLO', secret: '', shift: 3, 'use shift': 3, i: 0, ch: '', n: 0, out: '', alphabet: ABC, cracked: 0, mode: 'demo', tries: 0, busy: 0, found: 0 },
  monitors: [['shift', 'normal', 8, 8], ['message', 'normal', 262, 8], ['secret', 'normal', 262, 36]],
  sounds: ['click', 'win', 'magic'],
  sprites: [
    { name: 'Wheel', costumes: [['wheel', innerWheel()]], x: WHEEL[0], y: WHEEL[1] },
    { name: 'Leo', lib: 'toon-leo', use: ['idle', 'talk', 'think'], x: 62, y: 0, size: 50 },
    { name: 'Maya', lib: 'toon-maya', use: ['idle', 'talk', 'think', 'cheer0'], x: 190, y: 0, size: 50 },
    { name: 'Letter', costumes: [['envelope', emoji('✉️', 70)]], x: 90, y: -20, visible: false },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "shift" to 3
    set "cracked" to 0
    set "message" to "HELLO"
    set "mode" to "demo"
    show caption "Julius Caesar is said to have sent secret letters by moving every letter 3 places along the alphabet: A becomes D, B becomes E..."
    broadcast "turn wheel"
    wait 2 seconds
    broadcast "encode" and wait
    wait 2 seconds
    show caption "Press SPACE to code your own message. UP and DOWN change the shift (the KEY). D decodes a message. C: a code to crack!"

when "up arrow" key pressed:
    if ((busy) = 0) then:
        set "shift" to (((shift) mod 25) + 1)
        broadcast "turn wheel"

when "down arrow" key pressed:
    if ((busy) = 0) then:
        set "shift" to ((((shift) + 23) mod 25) + 1)
        broadcast "turn wheel"

when "space" key pressed:
    if ((busy) = 0) then:
        ask "Type a message to turn into code:" and wait
        set "message" to (answer)
        set "mode" to "encode"
        broadcast "encode" and wait
        show caption (join "Send it to a friend with the key: shift " (shift))

when "d" key pressed:
    if ((busy) = 0) then:
        ask "Type a coded message to decode (with the shift that made it):" and wait
        set "message" to (answer)
        set "mode" to "decode"
        broadcast "encode" and wait

when "c" key pressed:
    if ((busy) = 0) then:
        set "message" to "${caesar(CRACK.plain, CRACK.shift)}"
        set "secret" to ""
        show caption "Crack it! Turn the wheel with UP and DOWN until the code makes sense, or press B to make the computer try every key."
        wait 1 seconds
        ask "What shift was used to make: ${caesar(CRACK.plain, CRACK.shift)} ?" and wait
        if ((answer) = ${CRACK.shift}) then:
            set "cracked" to 1
            start sound "win"
            show caption "Cracked! It says ${CRACK.plain}. With only 25 keys to try, a Caesar cipher is easy to break."
        else:
            show caption "Not that one. Try turning the wheel, or press B to try every key."

when "b" key pressed:
    if ((busy) = 0) then:
        set "message" to "${caesar(CRACK.plain, CRACK.shift)}"
        set "mode" to "decode"
        set "tries" to 0
        set "shift" to 0
        set "found" to 0
        show caption "BRUTE FORCE: the computer tries every key, and stops when the answer has a common English word in it."
        repeat until (((found) = 1) or ((tries) = 25)):
            change "shift" by 1
            change "tries" by 1
            broadcast "turn wheel"
            broadcast "encode" and wait
            wait 0.4 seconds
            # A simple test for English: does it contain a very common word?
            if ((((secret) contains " ARE " ?) or ((secret) contains "THE " ?)) or ((secret) contains " AND " ?)) then:
                set "found" to 1
        start sound "magic"
        show caption (join (join (join "Found it after " (tries)) " tries: ") (secret))
        wait 6 seconds
        show caption "Real encryption, like the padlock in your web browser, has more keys than there are grains of sand on Earth. No brute force!"
        wait 8 seconds
        show caption "Code-breakers also count letters: E is the most common letter in English, so the most common letter in a long code is often E."

when I receive "encode":
    set "busy" to 1
    if ((mode) = "decode") then:
        set "use shift" to (0 - (shift))
    else:
        set "use shift" to (shift)
    set "secret" to ""
    set "i" to 0
    repeat (length of (message)):
        change "i" by 1
        set "ch" to (letter (i) of (message))
        broadcast "look up" and wait
        if ((n) = 0) then:
            # Not a letter: spaces and punctuation stay as they are.
            set "out" to (ch)
        else:
            # Move along the alphabet, wrapping from Z back round to A.
            set "out" to (letter (((((n) - 1) + (use shift)) mod 26) + 1) of (alphabet))
        set "secret" to (join (secret) (out))
        start sound "click"
    set "busy" to 0

when I receive "look up":
    set "n" to 0
${LOOKUP}
`,
    Wheel: `
when I receive "turn wheel":
    # Turn the inner ring so the code letter sits under the plain letter A.
    repeat 6:
        point in direction ((direction) + (((90 - ((shift) * ${(360 / 26).toFixed(6)})) - (direction)) / 6))
    point in direction (90 - ((shift) * ${(360 / 26).toFixed(6)}))
`,
    Leo: `
when flag clicked:
    switch costume to "talk"
    say "I'll send a secret to Maya!" for 3 seconds
    switch costume to "idle"

when I receive "encode":
    switch costume to "think"
    wait 0.1 seconds
    wait until ((busy) = 0)
    switch costume to "idle"
`,
    Maya: `
when flag clicked:
    switch costume to "idle"

when I receive "encode":
    say ""
    wait 0.1 seconds
    wait until ((busy) = 0)
    if ((mode) = "demo") then:
        switch costume to "talk"
        say (join (join "I got " (secret)) ". Shift back 3: HELLO!") for 4 seconds
    switch costume to "idle"
`,
    Letter: `
when I receive "encode":
    if ((mode) = "decode") then:
        stop "this script"
    go to x: 90 y: -20
    show
    glide 1 secs to x: 165 y: -20
    hide
`,
  },
  picture: [[150]],
  check: [{ frames: 160 }, { expect: { secret: 'KHOOR' } }, { press: 'space' }, { frames: 5 }, { answer: 'Attack at dawn!' }, { frames: 80 }, { expect: { secret: 'DWWDFN DW GDZQ!' } },
    { press: 'up arrow' }, { frames: 10 }, { expect: { shift: 4 } }, { press: 'down arrow' }, { press: 'down arrow' }, { frames: 10 }, { expect: { shift: 2 } },
    { press: 'c' }, { frames: 40 }, { answer: '7' }, { frames: 5 }, { expect: { cracked: 1 } }, { press: 'b' }, { frames: 420 }, { expect: { tries: 7, shift: 7, found: 1, secret: 'CODES ARE COOL' } }],
};

// =================================================================================================
// 5. How Fast Is Your Algorithm? (grades 9-12)
// =================================================================================================

// The race: the numbers 1 to 100 on a line at y = 20. The graph: n from 0 to 1,000 across,
// checks from 0 to 1,000 up.
const RACE = { y: 20, x1: -210, x100: 210 };
const numX = (k) => RACE.x1 + ((k - 1) * (RACE.x100 - RACE.x1)) / 99;
const GR = { x0: -200, y0: -55, sx: 0.41, sy: 0.2, top: 145 };
const FIRST_SECRET = 73;

function raceBackdrop(ctx, w, h) {
  circuitBoard(ctx, w, h, '#0f2a2a', '#1f4a44', 'rgba(140,255,210,0.1)', 33);
  // The sorted list 1-100, as a number line.
  ctx.fillStyle = '#e8fff6'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(cx(RACE.x1 - 12), cy(RACE.y + 9), (RACE.x100 - RACE.x1 + 24) * 2, 36, 18); ctx.fill(); ctx.stroke();
  for (let k = 1; k <= 100; k++) {
    const x = cx(numX(k));
    ctx.strokeStyle = '#7fa8a0'; ctx.lineWidth = k % 10 === 0 || k === 1 ? 3 : 1;
    ctx.beginPath(); ctx.moveTo(x, cy(RACE.y + 6)); ctx.lineTo(x, cy(RACE.y - (k % 10 === 0 ? 6 : 2))); ctx.stroke();
    if (k % 10 === 0 || k === 1) text(ctx, String(k), x, cy(RACE.y - 18), { px: 16, fill: '#e8fff6' });
  }
  text(ctx, 'A SORTED LIST: 1 to 100', cx(0), cy(RACE.y + 22), { px: 16, fill: '#9ff0d0' });
  text(ctx, 'LINEAR SEARCH: check every number in order', cx(-228), cy(118), { px: 16, fill: '#ffd34a', align: 'left' });
  text(ctx, 'BINARY SEARCH: check the middle, throw away half', cx(-228), cy(-48), { px: 16, fill: '#ff9ad5', align: 'left' });
}

function graphBackdrop(ctx, w, h) {
  circuitBoard(ctx, w, h, '#0f2a2a', '#1f4a44', 'rgba(140,255,210,0.08)', 34);
  ctx.fillStyle = 'rgba(232,255,246,0.96)';
  ctx.beginPath(); ctx.roundRect(cx(-236), cy(176), 944, 470, 18); ctx.fill();
  // Grid every 200 items and 200 checks.
  for (let v = 0; v <= 1000; v += 200) {
    ctx.strokeStyle = v ? 'rgba(30,60,60,0.15)' : '#1e2a3a'; ctx.lineWidth = v ? 2 : 4;
    ctx.beginPath(); ctx.moveTo(cx(GR.x0 + v * GR.sx), cy(GR.y0)); ctx.lineTo(cx(GR.x0 + v * GR.sx), cy(GR.top)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx(GR.x0), cy(GR.y0 + v * GR.sy)); ctx.lineTo(cx(GR.x0 + 1000 * GR.sx), cy(GR.y0 + v * GR.sy)); ctx.stroke();
    text(ctx, String(v), cx(GR.x0 + v * GR.sx), cy(GR.y0 - 9), { px: 13, fill: '#1e2a3a', weight: 600 });
    if (v) text(ctx, String(v), cx(GR.x0 - 4), cy(GR.y0 + v * GR.sy), { px: 13, fill: '#1e2a3a', align: 'right', weight: 600 });
  }
  text(ctx, 'n = number of items →', cx(GR.x0 + 1000 * GR.sx), cy(GR.y0 - 20), { px: 14, fill: '#1e2a3a', align: 'right' });
  text(ctx, 'checks (worst case)', cx(GR.x0 + 4), cy(GR.top + 16), { px: 14, fill: '#1e2a3a', align: 'left' });
}

const algorithmRace = {
  id: 'algorithm-race', title: 'How Fast Is Your Algorithm?', kind: 'Simulation', grades: [9, 12], subject: 'Coding',
  blurb: 'A turtle and a rabbit race to find a secret number with linear and binary search. Then graph how each algorithm grows as the list grows.',
  learn: 'Linear search (up to n checks) against binary search (at most log2 n + 1 checks, on a sorted list), and how computer scientists compare algorithms by how their work grows with n: O(n), O(log n) and the O(n squared) of bubble sort.',
  backdrops: [{ name: 'Race', paint: raceBackdrop }, { name: 'Graph', paint: graphBackdrop }],
  variables: { secret: FIRST_SECRET, 'linear checks': 0, 'binary checks': 0, k: 0, lo: 1, hi: 100, mid: 0, found: 0, racing: 0, n: 0, score: 0 },
  monitors: [['linear checks', 'normal', 8, 8], ['binary checks', 'normal', 8, 36]],
  sounds: ['win'],
  sprites: [
    { name: 'Turtle', costumes: [['turtle', emoji('🐢', 70)]], x: numX(1), y: 62, size: 80, rotationStyle: 'left-right', sounds: ['click'] },
    { name: 'Rabbit', costumes: [['rabbit', emoji('🐇', 70)]], x: numX(50), y: -22, size: 80, rotationStyle: 'left-right', sounds: ['boing', 'tada'] },
    { name: 'Secret', costumes: [['star', emoji('⭐', 60)]], x: numX(FIRST_SECRET), y: RACE.y, size: 70, visible: false, sounds: ['chime'] },
    { name: 'Range', costumes: [['dot', circle(3, '#ff9ad5', null)]], x: 0, y: RACE.y, visible: false },
    { name: 'Plotter', costumes: [['dot', circle(3, '#1e2a3a', null)]], x: GR.x0, y: GR.y0, visible: false },
    { name: 'Linear Label', costumes: [['l', label('LINEAR: n checks', '#ffb02e', '#1e2a3a', 20)]], x: 150, y: 60, visible: false },
    { name: 'Binary Label', costumes: [['l', label('BINARY: log2 n + 1', '#ff6fb5', '#1e2a3a', 20)]], x: 120, y: -32, visible: false },
    { name: 'Bubble Label', costumes: [['l', label('BUBBLE SORT: n(n-1)/2', '#ff5a4a', '#1e2a3a', 20)]], x: -80, y: 128, visible: false },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "secret" to ${FIRST_SECRET}
    broadcast "race"

when "space" key pressed:
    if ((racing) = 0) then:
        set "secret" to (pick random 1 to 100)
        broadcast "race"

when "g" key pressed:
    if ((racing) = 0) then:
        broadcast "graph"

when I receive "race":
    set "racing" to 1
    switch backdrop to "Race"
    show variable "linear checks"
    show variable "binary checks"
    erase all
    show caption "Find the secret number from 1 to 100. The turtle uses LINEAR SEARCH: it checks every number in order."
    broadcast "go"
    wait 4 seconds
    show caption "The rabbit uses BINARY SEARCH: check the middle, hear 'too big' or 'too small', and throw away half the list each time."
    wait until ((found) = 2)
    show caption (join (join (join "Linear: " (linear checks)) " checks. Binary: ") (join (binary checks) " checks. For 100 numbers binary never needs more than 7."))
    wait 6 seconds
    show caption "But binary search only works on a SORTED list. Now: how does the work grow when the list grows? Let's graph it."
    wait 5 seconds
    set "racing" to 0
    broadcast "graph"

when I receive "graph":
    set "racing" to 1
    switch backdrop to "Graph"
    hide variable "linear checks"
    hide variable "binary checks"
    erase all
    show caption "Worst cases as the list grows. LINEAR search needs up to n checks: a list 10 times longer takes 10 times longer. That is O(n)."
    broadcast "plot linear" and wait
    wait 3 seconds
    show caption "BINARY search needs at most log2 n + 1 checks: 10 for 1,000 items, 20 for a million. The pink line barely leaves the floor: O(log n)."
    broadcast "plot binary" and wait
    wait 6 seconds
    show caption "BUBBLE SORT compares n(n-1)/2 pairs: 10 times the items, about 100 times the work, O(n squared). It shoots off the chart!"
    broadcast "plot bubble" and wait
    wait 6 seconds
    show caption "Programmers pick algorithms by how they GROW, not by how fast they are on a tiny list. Press Q for a quiz, SPACE to race again."
    set "racing" to 0

when "q" key pressed:
    set "score" to 0
    ask "Binary search on a sorted list of 1,000,000 names: at most how many checks?" and wait
    if ((answer) = 20) then:
        change "score" by 1
        show caption "Yes, 20: 2 to the power 20 is just over a million."
    else:
        show caption "20: halving a million 20 times gets you down to one name."
    ask "The list doubles in size. How many MORE checks does binary search need, at most?" and wait
    if ((answer) = 1) then:
        change "score" by 1
        show caption "Right: one more check halves the doubled list back again."
    else:
        show caption "Just 1: one extra check halves the doubled list back again."
    ask "How many comparisons does bubble sort make on 1,000 items? (n x (n-1) / 2)" and wait
    if (((answer) = 499500) or ((answer) = "499,500")) then:
        change "score" by 1
        show caption "Correct: 1,000 x 999 / 2 = 499,500."
    else:
        show caption "1,000 x 999 / 2 = 499,500 comparisons."
    if ((score) = 3) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3!")
`,
    Turtle: `
when I receive "race":
    show
    go to x: ${numX(1)} y: 62
    point in direction 90

when I receive "go":
    set "linear checks" to 0
    set "k" to 0
    repeat until ((k) = (secret)):
        change "k" by 1
        change "linear checks" by 1
        go to x: (${RACE.x1} + (((k) - 1) * ${((RACE.x100 - RACE.x1) / 99).toFixed(6)})) y: 62
        say (k)
        wait 0.2 seconds
    say (join (join "Found " (secret)) "! At last.")
    change "found" by 1

when I receive "graph":
    hide
`,
    Rabbit: `
when I receive "race":
    show
    go to x: ${numX(50)} y: -22
    say ""

when I receive "go":
    set "found" to 0
    set "binary checks" to 0
    set "lo" to 1
    set "hi" to 100
    set "mid" to 0
    repeat until ((mid) = (secret)):
        # Check the middle of what is left.
        set "mid" to ("floor" of (((lo) + (hi)) / 2))
        change "binary checks" by 1
        broadcast "shade"
        glide 0.15 secs to x: (${RACE.x1} + (((mid) - 1) * ${((RACE.x100 - RACE.x1) / 99).toFixed(6)})) y: -22
        start sound "boing"
        if ((mid) < (secret)) then:
            say (join (mid) "? Too small!")
            set "lo" to ((mid) + 1)
        if ((mid) > (secret)) then:
            say (join (mid) "? Too big!")
            set "hi" to ((mid) - 1)
        wait 0.6 seconds
    start sound "tada"
    say (join (join "Found " (secret)) (join " in " (join (binary checks) " checks!")))
    change "found" by 1

when I receive "graph":
    hide
`,
    Range: `
when I receive "shade":
    # Paint what is still possible: from lo to hi.
    erase all
    set pen color to "#ff6fb5"
    set pen size to 8
    pen up
    go to x: (${RACE.x1} + (((lo) - 1) * ${((RACE.x100 - RACE.x1) / 99).toFixed(6)})) y: ${RACE.y - 32}
    pen down
    go to x: (${RACE.x1} + (((hi) - 1) * ${((RACE.x100 - RACE.x1) / 99).toFixed(6)})) y: ${RACE.y - 32}
    pen up
`,
    Secret: `
when I receive "race":
    hide
    go to x: (${RACE.x1} + (((secret) - 1) * ${((RACE.x100 - RACE.x1) / 99).toFixed(6)})) y: ${RACE.y}

when I receive "go":
    wait until ((found) > 0)
    show
    start sound "chime"

when I receive "graph":
    hide
`,
    Plotter: `
when I receive "plot linear":
    set pen color to "#ffb02e"
    set pen size to 5
    pen up
    go to x: ${GR.x0} y: ${GR.y0}
    pen down
    set "n" to 0
    repeat 50:
        change "n" by 20
        go to x: (${GR.x0} + ((n) * ${GR.sx})) y: (${GR.y0} + ((n) * ${GR.sy}))
    pen up

when I receive "plot binary":
    set pen color to "#ff3fa0"
    set pen size to 5
    pen up
    go to x: ${GR.x0} y: ${GR.y0}
    pen down
    set "n" to 0
    repeat 100:
        change "n" by 10
        # floor(log2 n) + 1 checks: the number of times n can be halved, plus one.
        go to x: (${GR.x0} + ((n) * ${GR.sx})) y: (${GR.y0} + ((("floor" of (("log" of (n)) / ("log" of 2))) + 1) * ${GR.sy}))
    pen up

when I receive "plot bubble":
    set pen color to "#e8301e"
    set pen size to 5
    pen up
    go to x: ${GR.x0} y: ${GR.y0}
    pen down
    set "n" to 0
    repeat until ((((n) * ((n) - 1)) / 2) > 1000):
        change "n" by 1
        go to x: (${GR.x0} + ((n) * ${GR.sx})) y: (${GR.y0} + ((((n) * ((n) - 1)) / 2) * ${GR.sy}))
    pen up
`,
    'Linear Label': `
when I receive "race":
    hide

when I receive "plot linear":
    wait 1.6 seconds
    show
`,
    'Binary Label': `
when I receive "race":
    hide

when I receive "plot binary":
    wait 3 seconds
    show
`,
    'Bubble Label': `
when I receive "race":
    hide

when I receive "plot bubble":
    wait 1.5 seconds
    show
`,
  },
  picture: [[150]],
  check: [{ frames: 560 }, { expect: { 'linear checks': FIRST_SECRET, 'binary checks': 6, found: 2 } }, { frames: 1100 }, { expect: { racing: 0 } },
    { press: 'q' }, { frames: 5 }, { answer: '20' }, { frames: 5 }, { answer: '1' }, { frames: 5 }, { answer: '499,500' }, { frames: 5 }, { expect: { score: 3 } },
    { press: 'space' }, { frames: 60 }],
};

export default [binaryBulbs, debugRobot, bubbleSort, caesarCipher, algorithmRace];
