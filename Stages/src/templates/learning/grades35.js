// Learning projects, round 3 (per Rich, 2026-11-28): ten for one grade band, across subjects.
// Written with ./kit.js; see featured.js for worked examples. Ids are PERSISTED: add only.
//
// Grades 3-5: young readers, so short captions, big friendly pictures and lots of clicking. Each one
// also plays a little on its own after the green flag (or waits a few seconds and then shows the next
// step itself), so a student who has not clicked yet still sees how it goes.
import { emoji, label, circle, rect, paint } from './kit.js';

// --- shared painting --------------------------------------------------------------------------------

const FONT = (px, w = 700) => `${w} ${px}px "Fredoka", "Nunito", system-ui, sans-serif`;
// Stage steps to backdrop pixels (backdrops are 960 x 720, twice the stage).
const PX = (x) => (x + 240) * 2;
const PY = (y) => (180 - y) * 2;

function txt(ctx, s, x, y, { font = FONT(28), fill = '#1e2a3a', stroke = null, lw = 6, align = 'center', base = 'middle' } = {}) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

function vgrad(ctx, x, y, w, h, top, bottom) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function poly(ctx, pts, fill, stroke = '#1e2a3a', lw = 4) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function oval(ctx, x, y, rx, ry, fill, stroke = '#1e2a3a', lw = 4, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

// A seeded random, so a painted backdrop looks the same every time.
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

// Script helpers: indent a block of text, and an "if" list for a short lookup (faster than a loop).
const ind = (s, n) => s.split('\n').map((l) => (l.trim() ? '    '.repeat(n) + l : l)).join('\n');
const ifCases = (v, cases) => cases.map(([k, body]) => `if ((${v}) = ${k}) then:\n${ind(body, 1)}`).join('\n');
const q = (s) => s.replace(/"/g, "'");
// join several pieces: J('(a)', '" and "', '(b)') is (join (join (a) " and ") (b)).
const J = (...xs) => xs.reduce((acc, x) => `(join ${acc} ${x})`);

// --- 1. From Seed to Fruit: a plant's life cycle ---------------------------------------------------

function gardenBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, PY(-15), '#7cc8ff', '#e2f5ff');
  // Soft hills and a fence far away.
  ctx.fillStyle = '#9bd88a';
  ctx.beginPath(); ctx.moveTo(0, 330); ctx.quadraticCurveTo(250, 250, 520, 320); ctx.quadraticCurveTo(760, 270, 960, 320); ctx.lineTo(960, 400); ctx.lineTo(0, 400); ctx.fill();
  ctx.fillStyle = '#e8d2a8';
  for (let x = 10; x < w; x += 46) { ctx.fillRect(x, 318, 12, 64); ctx.beginPath(); ctx.moveTo(x, 318); ctx.lineTo(x + 6, 306); ctx.lineTo(x + 12, 318); ctx.fill(); }
  ctx.fillRect(0, 336, w, 8); ctx.fillRect(0, 360, w, 8);
  // Grass at the surface.
  ctx.fillStyle = '#5cb85c';
  ctx.fillRect(0, PY(-15) - 14, w, 22);
  // The soil, cut open like a model so the root shows.
  vgrad(ctx, 0, PY(-15) + 8, w, h, '#8a5a34', '#5a3a22');
  const r = seeded(11);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = r() < 0.5 ? '#a8774c' : '#4a2f1c';
    ctx.beginPath(); ctx.ellipse(r() * w, PY(-20) + r() * 300, 3 + r() * 7, 2 + r() * 5, r() * 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5cb85c';
  for (let x = 0; x < w; x += 14) { ctx.beginPath(); ctx.moveTo(x, PY(-15) - 10); ctx.lineTo(x + 5, PY(-15) - 26); ctx.lineTo(x + 10, PY(-15) - 10); ctx.fill(); }
  txt(ctx, 'UNDER THE SOIL', PX(160), PY(-38), { font: FONT(24), fill: '#ffe8c2' });
}

function seedPicture(px = 1) {
  return paint(60 * px, 44 * px, (ctx) => {
    ctx.scale(px, px);
    oval(ctx, 30, 22, 24, 16, '#f3e3b8', '#7a5a2a', 3, -0.3);
    ctx.strokeStyle = '#c9a868'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(30, 22, 14, 8, -0.3, 0.3, 2.6); ctx.stroke();
  });
}

function splitSeed() {
  return paint(70, 50, (ctx) => {
    oval(ctx, 22, 28, 15, 14, '#f3e3b8', '#7a5a2a', 3, -0.6);
    oval(ctx, 48, 28, 15, 14, '#f3e3b8', '#7a5a2a', 3, 0.6);
  });
}

function wateringCan() {
  return paint(170, 120, (ctx) => {
    ctx.lineWidth = 5; ctx.strokeStyle = '#1e2a3a';
    // Spout.
    poly(ctx, [[110, 70], [158, 24], [166, 32], [118, 86]], '#3fa0e0');
    oval(ctx, 162, 28, 10, 6, '#8fd0ff', '#1e2a3a', 3, -0.8);
    // Handle.
    ctx.beginPath(); ctx.arc(52, 40, 30, Math.PI, Math.PI * 1.95); ctx.lineWidth = 9; ctx.strokeStyle = '#2a7fc0'; ctx.stroke();
    // Body.
    ctx.beginPath(); ctx.roundRect(18, 40, 100, 72, 14); ctx.fillStyle = '#4fb3f0'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(30, 50, 14, 50);
  });
}

function leafPicture() {
  // The leaf's stalk end is at the middle of the picture, so a turn points it out from the stem.
  return paint(150, 64, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(75, 32);
    ctx.quadraticCurveTo(110, -2, 146, 32);
    ctx.quadraticCurveTo(110, 66, 75, 32);
    ctx.fillStyle = '#4fae4a'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#2a6a28'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(75, 32); ctx.lineTo(140, 32); ctx.lineWidth = 2; ctx.stroke();
  });
}

function cutTomato() {
  return paint(120, 120, (ctx) => {
    oval(ctx, 60, 60, 52, 50, '#e8392f', '#8a1a12', 5);
    oval(ctx, 60, 60, 42, 40, '#ff7a5a', null);
    ctx.strokeStyle = '#e8392f'; ctx.lineWidth = 6;
    for (let a = 0; a < 3; a++) { ctx.beginPath(); ctx.moveTo(60, 60); ctx.lineTo(60 + Math.cos(a * 2.09) * 42, 60 + Math.sin(a * 2.09) * 40); ctx.stroke(); }
    oval(ctx, 60, 60, 9, 9, '#e8392f', null);
    // The seeds, in jelly round the middle.
    ctx.fillStyle = '#fff3b0';
    for (let a = 0; a < 3; a++) {
      for (let k = 0; k < 4; k++) {
        const ang = a * 2.09 + 1.05 + (k - 1.5) * 0.28;
        oval(ctx, 60 + Math.cos(ang) * 26, 60 + Math.sin(ang) * 25, 4, 6, '#fff3b0', '#c9a030', 1.5, ang);
      }
    }
  });
}

const STAGE_TAGS = [['1', '1  SEED', '#fff5c2'], ['2', '2  SPROUT', '#d8f5b0'], ['3', '3  GROWN PLANT', '#a8e6a0'], ['4', '4  FLOWERS', '#ffe066'], ['5', '5  FRUIT AND SEEDS', '#ff9a8a']];
const FLOWER_AT = [[0, 104], [-42, 74], [40, 56]];

const waitClick = (want) => `
set "want" to ${want}
reset timer
wait until (((go) = 1) or ((timer) > 6))
set "want" to 0
set "go" to 0`;

const seedToFruit = {
  id: 'seed-to-fruit', title: 'From Seed to Fruit: A Plant\'s Life Cycle', kind: 'Simulation', grades: [3, 4], subject: 'Life Science',
  blurb: 'Water a tomato seed, give it sunshine, send a bee to its flowers, then cut a tomato open. What is inside?',
  learn: 'The life cycle of a flowering plant: a seed germinates (root first, then shoot), grows leaves that make food from sunlight, flowers, is pollinated, and each flower becomes a fruit full of new seeds.',
  backdrops: [{ name: 'Garden', paint: gardenBackdrop }],
  variables: { stage: 1, want: 0, go: 0 },
  sounds: ['tune-wonder'],
  sprites: [
    { name: 'Seed', costumes: [['seed', seedPicture()], ['split', splitSeed()]], x: 0, y: -45, size: 100 },
    { name: 'Plant', costumes: [['tip', circle(3, '#3fa34d', null)]], x: 0, y: -45, visible: false },
    { name: 'Leaf', costumes: [['leaf', leafPicture()]], x: 0, y: 0, visible: false },
    { name: 'Flower', costumes: [['flower', emoji('🌼', 70)]], x: 0, y: 100, visible: false, variables: { k: 0 } },
    { name: 'Fruit', costumes: [['small', circle(14, '#7fc84a', '#3a6a1a', 4)], ['ripe', emoji('🍅', 80)], ['inside', cutTomato()]], x: 0, y: 92, visible: false, variables: { k: 0 }, sounds: ['pop'] },
    { name: 'New seeds', costumes: [['seed', seedPicture(0.6)]], x: 0, y: 0, visible: false, variables: { k: 0 } },
    { name: 'Drop', costumes: [['drop', emoji('💧', 34)]], x: 0, y: 0, visible: false },
    { name: 'Watering can', costumes: [['can', wateringCan()]], x: -170, y: 25, size: 90, sounds: ['splash'] },
    { name: 'Sun', costumes: [['sun', emoji('☀️', 130)]], x: -190, y: 128, size: 80, sounds: ['magic'] },
    { name: 'Bee', lib: 'creature-bee', use: ['a', 'b'], x: 195, y: 70, size: 55, rotationStyle: 'left-right', sounds: ['chime'] },
    { name: 'Stage name', costumes: STAGE_TAGS.map(([n, t, c]) => [n, label(t, c, '#1e2a3a', 26)]), x: 112, y: 152 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    erase all
    set "stage" to 1
    set "want" to 0
    set "go" to 0
    broadcast "reset"
    start sound "tune-wonder"
    show caption "This is a tomato SEED. Inside it is a tiny baby plant and a store of food. Click the watering can!"
${ind(waitClick(1), 1)}
    broadcast "water" and wait
    set "stage" to 2
    show caption "With water, air and warmth the seed GERMINATES. First a root grows down. Then a shoot grows up."
    broadcast "sprout" and wait
    show caption "The little plant needs light to make its food. Click the Sun!"
${ind(waitClick(2), 1)}
    set "stage" to 3
    show caption "Its leaves use sunlight, water and air to make food (a sugar). The plant grows tall."
    broadcast "grow" and wait
    set "stage" to 4
    show caption "Now it grows FLOWERS. To make seeds, pollen must move between the flowers. Click the bee!"
    broadcast "bloom" and wait
${ind(waitClick(3), 1)}
    show caption "The bee drinks nectar and carries POLLEN from flower to flower. This is called POLLINATION."
    broadcast "pollinate" and wait
    set "stage" to 5
    show caption "Each pollinated flower grows into a FRUIT. Click a tomato to cut it open!"
    broadcast "fruit" and wait
${ind(waitClick(4), 1)}
    broadcast "cut" and wait
    show caption "A fruit holds the SEEDS. That is why a tomato is a fruit! Each seed can start the cycle again."
    broadcast "seeds fall"
`,
    Seed: `
when I receive "reset":
    switch costume to "seed"
    go to x: 0 y: -45
    set size to 100 %
    show
    forever:
        if ((want) = 1) then:
            turn right 6 degrees
            wait 0.25 seconds
            turn left 6 degrees
            wait 0.25 seconds
        else:
            point in direction 90
            wait 0.2 seconds

when I receive "sprout":
    switch costume to "split"
`,
    'Watering can': `
when I receive "reset":
    go to x: -170 y: 25
    point in direction 90
    set size to 90 %
    show
    forever:
        if ((want) = 1) then:
            change size by 8
            wait 0.3 seconds
            change size by -8
            wait 0.3 seconds
        else:
            wait 0.1 seconds

when this sprite clicked:
    if ((want) = 1) then:
        set "go" to 1

when I receive "water":
    set size to 90 %
    glide 0.6 secs to x: -62 y: 40
    turn right 35 degrees
    start sound "splash"
    broadcast "drops"
    wait 1.6 seconds
    turn left 35 degrees
    glide 0.6 secs to x: -170 y: 25
`,
    Drop: `
when I receive "reset":
    hide

when I receive "drops":
    repeat 14:
        create clone of "myself"
        wait 0.1 seconds

when I start as a clone:
    go to x: (pick random -18 to 6) y: 22
    show
    repeat until ((y position) < -30):
        change y by -6
    delete this clone
`,
    Plant: `
when I receive "reset":
    hide
    pen up

when I receive "sprout":
    # The root comes out first and grows DOWN.
    go to x: 0 y: -46
    set pen color to "#f1e6c8"
    set pen size to 5
    pen down
    repeat 20:
        change y by -2
        wait 0.04 seconds
    pen up
    set pen size to 3
    go to x: 0 y: -62
    pen down
    glide 0.3 secs to x: -18 y: -74
    pen up
    go to x: 0 y: -72
    pen down
    glide 0.3 secs to x: 16 y: -84
    pen up
    # Then the shoot grows UP, toward the light.
    go to x: 0 y: -44
    set pen color to "#3fa34d"
    set pen size to 7
    pen down
    repeat 22:
        change y by 2
        wait 0.04 seconds
    pen up
    broadcast "seed leaves" and wait

when I receive "grow":
    go to x: 0 y: 0
    set pen color to "#3fa34d"
    set pen size to 8
    pen down
    repeat 26:
        change y by 3.6
        wait 0.04 seconds
    pen up
    set pen size to 5
    go to x: 0 y: 46
    pen down
    glide 0.5 secs to x: ${FLOWER_AT[1][0]} y: ${FLOWER_AT[1][1]}
    pen up
    go to x: 0 y: 30
    pen down
    glide 0.5 secs to x: ${FLOWER_AT[2][0]} y: ${FLOWER_AT[2][1]}
    pen up
    broadcast "more leaves" and wait
`,
    Leaf: `
when I receive "reset":
    hide

when I receive "seed leaves":
    set size to 40 %
    go to x: 0 y: 0
    point in direction 50
    show
    stamp
    point in direction -50
    stamp
    hide

when I receive "more leaves":
    set size to 70 %
    go to x: 0 y: 14
    point in direction 115
    show
    stamp
    wait 0.2 seconds
    point in direction -115
    stamp
    wait 0.2 seconds
    set size to 60 %
    go to x: 0 y: 62
    point in direction 65
    stamp
    wait 0.2 seconds
    point in direction -60
    stamp
    wait 0.2 seconds
    set size to 45 %
    go to x: 0 y: 86
    point in direction 45
    stamp
    point in direction -45
    stamp
    hide
`,
    Flower: `
when I receive "reset":
    hide
    set "k" to 0

when I receive "bloom":
    set "k" to 1
    repeat 3:
        create clone of "myself"
        change "k" by 1
        wait 0.5 seconds

when I start as a clone:
${ind(ifCases('k', FLOWER_AT.map(([x, y], i) => [i + 1, `go to x: ${x} y: ${y}`])), 1)}
    set size to 10 %
    show
    repeat 10:
        change size by 9

when I receive "fruit":
    repeat 8:
        change size by -10
    delete this clone
`,
    Bee: `
when I receive "reset":
    go to x: 195 y: 70
    set size to 55 %
    point in direction -90
    forever:
        next costume
        wait 0.08 seconds
        if ((want) = 3) then:
            change y by 4
            wait 0.08 seconds
            change y by -4

when this sprite clicked:
    if ((want) = 3) then:
        set "go" to 1

when I receive "pollinate":
    start sound "chime"
${FLOWER_AT.map(([x, y]) => `    glide 0.9 secs to x: ${x} y: ${y + 16}
    say "Pollen!" for 0.6 seconds`).join('\n')}
    say ""
    glide 0.9 secs to x: ${FLOWER_AT[0][0]} y: ${FLOWER_AT[0][1] + 16}
    point in direction 90
    glide 1 secs to x: 195 y: 70
    point in direction -90
`,
    Fruit: `
when I receive "reset":
    hide
    set "k" to 1

when I receive "fruit":
    set "k" to 1
    go to x: ${FLOWER_AT[0][0]} y: ${FLOWER_AT[0][1] - 12}
    switch costume to "small"
    set size to 50 %
    show
    set "k" to 2
    create clone of "myself"
    set "k" to 3
    create clone of "myself"
    set "k" to 1
    broadcast "ripen" and wait

when I start as a clone:
${ind(ifCases('k', FLOWER_AT.slice(1).map(([x, y], i) => [i + 2, `go to x: ${x} y: ${y - 12}`])), 1)}

when I receive "ripen":
    repeat 10:
        change size by 5
        wait 0.06 seconds
    switch costume to "ripe"
    set size to 70 %

when this sprite clicked:
    if ((want) = 4) then:
        set "go" to 1

when I receive "cut":
    start sound "pop"
    switch costume to "inside"
    set size to 60 %
    wait 1 seconds
`,
    'New seeds': `
when I receive "reset":
    hide

when I receive "seeds fall":
    set "k" to 0
    repeat 6:
        change "k" by 1
        create clone of "myself"
        wait 0.15 seconds

when I start as a clone:
    go to x: (pick random -40 to 40) y: (pick random 50 to 100)
    show
    glide 1.2 secs to x: (-210 + ((k) * 30)) y: -40
`,
    Sun: `
when I receive "reset":
    clear graphic effects
    set size to 80 %
    forever:
        if ((want) = 2) then:
            change size by 8
            wait 0.3 seconds
            change size by -8
            wait 0.3 seconds
        else:
            wait 0.1 seconds

when this sprite clicked:
    if ((want) = 2) then:
        set "go" to 1

when I receive "grow":
    start sound "magic"
    set "brightness" effect to 30
    wait 2 seconds
    clear graphic effects
`,
    'Stage name': `
when I receive "reset":
    switch costume to "1"
    show
when I receive "sprout":
    switch costume to "2"
when I receive "grow":
    switch costume to "3"
when I receive "bloom":
    switch costume to "4"
when I receive "fruit":
    switch costume to "5"
`,
  },
  picture: [[960]],
  check: [{ frames: 60 }, { click: 'Watering can' }, { frames: 330 }, { expect: { stage: 2 } }, { click: 'Sun' }, { frames: 420 }, { expect: { stage: 4 } },
    { click: 'Bee' }, { frames: 500 }, { expect: { stage: 5 } }, { click: 'Fruit' }, { frames: 200 }],
};

// --- 2. Build a Bug: the parts of an insect -------------------------------------------------------

function meadowBackdrop(ctx, w, h, tray = true) {
  vgrad(ctx, 0, 0, w, h, '#c9f0ff', '#fff6d8');
  ctx.fillStyle = '#b8e6a0';
  ctx.beginPath(); ctx.moveTo(0, 560); ctx.quadraticCurveTo(300, 500, 600, 560); ctx.quadraticCurveTo(800, 600, 960, 540); ctx.lineTo(960, 720); ctx.lineTo(0, 720); ctx.fill();
  ctx.fillStyle = '#8fd07a';
  ctx.fillRect(0, 640, w, 80);
  if (!tray) return;
  // The tray of parts on the right.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(PX(118), PY(170), 240, 476, 22); ctx.fill(); ctx.stroke();
  txt(ctx, 'PARTS', PX(178), PY(158), { font: FONT(28), fill: '#c2410c' });
  // A magnifying-glass ring round the building area.
  ctx.strokeStyle = 'rgba(30,42,58,0.25)'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.ellipse(PX(-60), PY(40), 250, 205, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
}

// Every part is painted on the same 440 x 300 canvas, already in its place, so each part sprite just
// goes to the bug's centre.
const BUG = { x: -60, y: 40 };
const BW = 440;
const BH = 300;
const BODY = '#e0892e';
const DARK = '#9a4f12';

function bugPart(draw) {
  return paint(BW, BH, (ctx) => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; draw(ctx); });
}

const BUG_PARTS = [
  ['Head', 'HEAD', '#ffd8a8', 'The HEAD has the eyes and mouth. Many insects have big COMPOUND EYES, made of many tiny lenses.', bugPart((ctx) => {
    oval(ctx, 100, 150, 40, 38, BODY, '#1e2a3a', 5);
    oval(ctx, 86, 136, 15, 18, '#2b2b3a', null);
    oval(ctx, 81, 130, 5, 6, '#ffffff', null);
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(66, 168); ctx.lineTo(56, 180); ctx.moveTo(74, 176); ctx.lineTo(68, 190); ctx.stroke();
    txt(ctx, 'HEAD', 108, 168, { font: FONT(17), fill: '#ffffff', stroke: '#1e2a3a', lw: 4 });
  })],
  ['Thorax', 'THORAX', '#ffc078', 'The THORAX is the middle part. All six legs, and the wings, are joined to the thorax.', bugPart((ctx) => {
    oval(ctx, 186, 150, 48, 36, BODY, '#1e2a3a', 5);
    txt(ctx, 'THORAX', 186, 152, { font: FONT(17), fill: '#ffffff', stroke: '#1e2a3a', lw: 4 });
  })],
  ['Abdomen', 'ABDOMEN', '#ffa94d', 'The ABDOMEN is the back part. It holds most of the gut, where food is digested.', bugPart((ctx) => {
    oval(ctx, 315, 156, 92, 56, BODY, '#1e2a3a', 5);
    ctx.save(); ctx.beginPath(); ctx.ellipse(315, 156, 90, 54, 0, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = DARK; ctx.lineWidth = 7;
    for (const x of [262, 300, 338, 376]) { ctx.beginPath(); ctx.moveTo(x, 90); ctx.quadraticCurveTo(x + 12, 156, x, 222); ctx.stroke(); }
    ctx.restore();
    txt(ctx, 'ABDOMEN', 318, 158, { font: FONT(20), fill: '#ffffff', stroke: '#1e2a3a', lw: 4 });
  })],
  ['Legs', 'LEGS', '#ffe066', 'Every insect has SIX legs, in three pairs, all joined to the thorax. Each leg bends at joints.', bugPart((ctx) => {
    const leg = (pts, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); };
    // The far side's three legs, paler.
    leg([[172, 166], [140, 196], [118, 246]], '#c98a4a', 7);
    leg([[192, 168], [210, 200], [214, 250]], '#c98a4a', 7);
    leg([[208, 164], [262, 196], [300, 244]], '#c98a4a', 7);
    // The near side's three.
    leg([[166, 174], [128, 214], [104, 270]], '#1e2a3a', 8);
    leg([[186, 178], [182, 220], [162, 276]], '#1e2a3a', 8);
    leg([[204, 176], [244, 222], [262, 276]], '#1e2a3a', 8);
    txt(ctx, '6 LEGS', 186, 290, { font: FONT(18), fill: '#1e2a3a' });
  })],
  ['Antennae', 'ANTENNAE', '#b2f2bb', 'Two ANTENNAE on the head feel, touch and smell the world around the insect.', bugPart((ctx) => {
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(92, 116); ctx.quadraticCurveTo(70, 60, 32, 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(108, 114); ctx.quadraticCurveTo(110, 56, 84, 18); ctx.stroke();
    oval(ctx, 32, 34, 6, 6, '#1e2a3a', null);
    oval(ctx, 84, 18, 6, 6, '#1e2a3a', null);
    txt(ctx, '2 ANTENNAE', 170, 40, { font: FONT(18), fill: '#1e2a3a' });
  })],
  ['Wings', 'WINGS', '#a5d8ff', 'Most adult insects have wings, joined to the thorax. Many have four wings, but some have two, or none.', bugPart((ctx) => {
    oval(ctx, 262, 86, 96, 30, 'rgba(190,230,255,0.75)', '#3a6a9a', 4, -0.22);
    oval(ctx, 250, 104, 90, 26, 'rgba(210,240,255,0.75)', '#3a6a9a', 4, -0.05);
    ctx.strokeStyle = 'rgba(58,106,154,0.6)'; ctx.lineWidth = 2;
    for (const [a, b] of [[[200, 108], [340, 64]], [[200, 112], [330, 100]]]) { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
    txt(ctx, 'WINGS', 268, 84, { font: FONT(18), fill: '#1e3a5a' });
  })],
];
// Back to front: legs and antennae behind the body, wings on top.
const BUG_LAYERS = ['Legs', 'Antennae', 'Abdomen', 'Thorax', 'Head', 'Wings'];
const TRAY_Y = (i) => 132 - i * 36;

const CRITTERS = [
  ['ant', '🐜', 1, 'An ant: three body parts, six legs and two antennae. It is an INSECT!'],
  ['spider', '🕷️', 0, 'A spider has EIGHT legs, two body parts and no antennae. It is an ARACHNID, not an insect.'],
  ['bee', '🐝', 1, 'A bee: three body parts, six legs, two antennae and four wings. An INSECT!'],
  ['snail', '🐌', 0, 'A snail has no legs at all! It is a MOLLUSC, not an insect.'],
  ['ladybug', '🐞', 1, 'A ladybug is a kind of beetle, and every beetle is an INSECT. Six legs!'],
  ['scorpion', '🦂', 0, 'A scorpion has EIGHT legs, like a spider. It is an ARACHNID too.'],
];

const buildABug = {
  id: 'build-a-bug', title: 'Build a Bug: The Parts of an Insect', kind: 'Game', grades: [3, 5], subject: 'Life Science',
  blurb: 'Click the parts to build an insect, then play Insect or Not? with an ant, a spider, a snail and more.',
  learn: 'Every insect has three body parts (head, thorax and abdomen), six legs joined to the thorax and two antennae, and most adults have wings. Spiders and scorpions have eight legs, so they are arachnids, not insects.',
  backdrops: [{ name: 'Meadow', paint: meadowBackdrop }, { name: 'Quiz', paint: (ctx, w, h) => meadowBackdrop(ctx, w, h, false) }],
  variables: { parts: 0, has1: 0, has2: 0, has3: 0, has4: 0, has5: 0, has6: 0, score: 0, question: 0, isinsect: 0, ready: 0 },
  monitors: [['score', 'normal', 8, 8]],
  sounds: ['tune-playful', 'win'],
  sprites: [
    ...BUG_PARTS.map(([name, , , , painter]) => ({ name, costumes: [[name.toLowerCase(), painter]], x: BUG.x, y: BUG.y, visible: false, sounds: ['pop'] })),
    ...BUG_PARTS.map(([name, word, fill], i) => ({ name: `${name} button`, costumes: [['add', label(word, fill, '#1e2a3a', 22)], ['done', label(word, '#e9ecef', '#868e96', 22)]], x: 178, y: TRAY_Y(i), sounds: ['click'] })),
    { name: 'Critter', costumes: CRITTERS.map(([n, e]) => [n, emoji(e, 150)]), x: BUG.x, y: 50, size: 100, visible: false },
    { name: 'Insect', costumes: [['b', label('INSECT', '#8ce99a', '#1e2a3a', 28)]], x: -150, y: -55, visible: false, sounds: ['coin'] },
    { name: 'Not insect', costumes: [['b', label('NOT AN INSECT', '#ffa8a8', '#1e2a3a', 28)]], x: 40, y: -55, visible: false, sounds: ['coin'] },
    { name: 'Guide', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: 190, y: -30, size: 48, visible: false, sounds: ['hit', 'win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "parts" to 0
${[1, 2, 3, 4, 5, 6].map((k) => `    set "has${k}" to 0`).join('\n')}
    set "score" to 0
    set "ready" to 0
    switch backdrop to "Meadow"
    start sound "tune-playful"
    show caption "Let's build an INSECT! Click a part in the tray. (Or wait, and watch it build itself.)"
    reset timer
    repeat until ((parts) = 6):
        if ((timer) > 4) then:
            broadcast "auto" and wait
            reset timer
        wait 0.1 seconds
    wait 3.5 seconds
    show caption "Three body parts, six legs, two antennae: an INSECT! Its hard outside is called an EXOSKELETON."
    wait 4 seconds
    switch backdrop to "Quiz"
    broadcast "quiz"

when I receive "auto":
${ind(BUG_PARTS.map(([name], i) => `if ((has${i + 1}) = 0) then:\n    broadcast "add ${name.toLowerCase()}"\n    stop "this script"`).join('\n'), 1)}

when I receive "arrived":
${BUG_LAYERS.map((n) => `    broadcast "front ${n.toLowerCase()}" and wait`).join('\n')}
`,
    ...Object.fromEntries(BUG_PARTS.map(([name, , , text], i) => [name, `
when flag clicked:
    hide

when I receive "add ${name.toLowerCase()}":
    if ((has${i + 1}) = 0) then:
        set "has${i + 1}" to 1
        reset timer
        go to x: 178 y: ${TRAY_Y(i)}
        set size to 25 %
        show
        go to "front" layer
        start sound "pop"
        repeat 12:
            change x by ${(BUG.x - 178) / 12}
            change y by ${(BUG.y - TRAY_Y(i)) / 12}
            change size by ${75 / 12}
        go to x: ${BUG.x} y: ${BUG.y}
        set size to 100 %
        broadcast "arrived" and wait
        show caption "${q(text)}"
        change "parts" by 1
        reset timer

when I receive "front ${name.toLowerCase()}":
    go to "front" layer

when I receive "quiz":
    glide 0.5 secs to x: ${BUG.x} y: 400
    hide

when I receive "quiz over":
    show
    glide 0.8 secs to x: ${BUG.x} y: ${BUG.y}
`])),
    ...Object.fromEntries(BUG_PARTS.map(([name], i) => [`${name} button`, `
when flag clicked:
    switch costume to "add"
    show

when this sprite clicked:
    if ((has${i + 1}) = 0) then:
        start sound "click"
        switch costume to "done"
        broadcast "add ${name.toLowerCase()}"

when I receive "add ${name.toLowerCase()}":
    switch costume to "done"

when I receive "quiz":
    hide
`])),
    Critter: `
when flag clicked:
    hide

when I receive "quiz":
    set "question" to 0
    broadcast "next critter"

when I receive "next critter":
    change "question" by 1
    if ((question) > ${CRITTERS.length}) then:
        broadcast "quiz over"
        stop "this script"
${ind(ifCases('question', CRITTERS.map(([n, , yes], i) => [i + 1, `switch costume to "${n}"\nset "isinsect" to ${yes}`])), 1)}
    show caption "Is it an insect? Count its legs and its body parts!"
    set size to 20 %
    show
    repeat 8:
        change size by 10
    set "ready" to 1

when I receive "quiz over":
    hide
`,
    Insect: `
when flag clicked:
    hide
when I receive "quiz":
    show
when I receive "quiz over":
    hide
when this sprite clicked:
    if ((ready) = 1) then:
        set "ready" to 0
        start sound "coin"
        if ((isinsect) = 1) then:
            change "score" by 1
            broadcast "right"
        else:
            broadcast "wrong"
`,
    'Not insect': `
when flag clicked:
    hide
when I receive "quiz":
    show
when I receive "quiz over":
    hide
when this sprite clicked:
    if ((ready) = 1) then:
        set "ready" to 0
        start sound "coin"
        if ((isinsect) = 0) then:
            change "score" by 1
            broadcast "right"
        else:
            broadcast "wrong"
`,
    Guide: `
when flag clicked:
    hide

when I receive "quiz":
    show
    switch costume to "talk"
    say "Insect or not? Click your answer!" for 2 seconds
    switch costume to "idle"

when I receive "right":
    switch costume to "cheer0"
    say "Yes!" for 0.8 seconds
    broadcast "explain" and wait
    broadcast "next critter"

when I receive "wrong":
    switch costume to "think"
    start sound "hit"
    say "Not quite..." for 0.8 seconds
    broadcast "explain" and wait
    broadcast "next critter"

when I receive "explain":
${ind(ifCases('question', CRITTERS.map(([, , , why], i) => [i + 1, `show caption "${q(why)}"`])), 1)}
    wait 3.5 seconds
    switch costume to "idle"

when I receive "quiz over":
    switch costume to "cheer0"
    start sound "win"
    show caption "Remember: an insect has 3 body parts, 6 legs and 2 antennae. Click the green flag to build again!"
    say (join (join "You got " (score)) " out of 6!")
`,
  },
  picture: [[900]],
  check: [{ frames: 30 }, { click: 'Head button' }, { frames: 40 }, { click: 'Thorax button' }, { frames: 40 }, { click: 'Abdomen button' }, { frames: 40 },
    { click: 'Legs button' }, { frames: 40 }, { click: 'Antennae button' }, { frames: 40 }, { click: 'Wings button' }, { frames: 40 }, { expect: { parts: 6 } },
    { frames: 330 }, { click: 'Insect' }, { frames: 160 }, { click: 'Not insect' }, { frames: 160 }, { click: 'Insect' }, { frames: 160 },
    { click: 'Not insect' }, { frames: 160 }, { click: 'Insect' }, { frames: 160 }, { click: 'Not insect' }, { frames: 160 }, { expect: { score: 6, question: 7 } }],
};
// --- 3. Can You Undo It? Reversible and irreversible changes ---------------------------------------

function kitchenBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#fff4e0', '#ffe2c2');
  // Tiles.
  ctx.strokeStyle = 'rgba(200,140,90,0.25)'; ctx.lineWidth = 2;
  for (let y = 0; y < 420; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 420); ctx.stroke(); }
  // The worktop.
  ctx.fillStyle = '#c98a5a'; ctx.fillRect(0, 420, w, 300);
  ctx.fillStyle = '#e0a676'; ctx.fillRect(0, 410, w, 22);
  // Two plates for BEFORE and AFTER.
  for (const x of [-150, 85]) {
    oval(ctx, PX(x), PY(-8), 120, 30, '#ffffff', '#b08a6a', 4);
    oval(ctx, PX(x), PY(-8), 84, 18, '#f4f1ec', null);
  }
  txt(ctx, 'BEFORE', PX(-150), PY(125), { font: FONT(30), fill: '#7a4a22' });
  txt(ctx, 'AFTER', PX(85), PY(125), { font: FONT(30), fill: '#7a4a22' });
}

const puddle = (fill, edge) => paint(150, 80, (ctx) => {
  ctx.beginPath();
  ctx.moveTo(12, 52); ctx.bezierCurveTo(10, 20, 60, 30, 75, 22); ctx.bezierCurveTo(100, 12, 146, 26, 138, 52); ctx.bezierCurveTo(130, 72, 20, 76, 12, 52);
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = edge; ctx.stroke();
  oval(ctx, 52, 40, 16, 6, 'rgba(255,255,255,0.55)', null);
});

const glassOfWater = (salt) => paint(110, 150, (ctx) => {
  poly(ctx, [[14, 10], [96, 10], [86, 140], [24, 140]], 'rgba(220,240,255,0.6)', '#4a6a8a', 4);
  poly(ctx, [[19, 50], [91, 50], [86, 136], [24, 136]], 'rgba(120,190,255,0.6)', null);
  if (salt) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) ctx.fillRect(28 + ((i * 37) % 54), 118 + ((i * 13) % 16), 4, 4); }
  oval(ctx, 34, 70, 5, 20, 'rgba(255,255,255,0.6)', null);
});

const ashPile = () => paint(150, 90, (ctx) => {
  ctx.beginPath(); ctx.moveTo(10, 80); ctx.quadraticCurveTo(40, 30, 75, 34); ctx.quadraticCurveTo(115, 30, 140, 80); ctx.closePath();
  ctx.fillStyle = '#8a8a8a'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#3a3a3a'; ctx.stroke();
  const r = seeded(5);
  for (let i = 0; i < 30; i++) { ctx.fillStyle = r() < 0.5 ? '#5a5a5a' : '#c0c0c0'; ctx.fillRect(25 + r() * 100, 45 + r() * 30, 5, 4); }
  ctx.strokeStyle = 'rgba(90,90,90,0.5)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(70, 30); ctx.bezierCurveTo(50, 15, 90, 10, 70, 0); ctx.stroke();
});

const toastSlice = () => paint(130, 130, (ctx) => {
  ctx.beginPath(); ctx.moveTo(18, 122); ctx.lineTo(18, 50); ctx.bezierCurveTo(4, 10, 40, 6, 65, 10); ctx.bezierCurveTo(90, 6, 126, 10, 112, 50); ctx.lineTo(112, 122); ctx.closePath();
  ctx.fillStyle = '#7a4318'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#3a1f08'; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(30, 40, 70, 72, 12); ctx.fillStyle = '#c57a35'; ctx.fill();
  ctx.fillStyle = '#9a5a22'; for (const [x, y] of [[44, 60], [70, 76], [56, 96], [84, 54]]) ctx.fillRect(x, y, 8, 5);
});

const nail = (rusty) => paint(150, 60, (ctx) => {
  ctx.lineCap = 'round';
  ctx.strokeStyle = rusty ? '#8a3c12' : '#9aa4ae'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(30, 30); ctx.lineTo(130, 30); ctx.stroke();
  poly(ctx, [[130, 24], [146, 30], [130, 36]], rusty ? '#8a3c12' : '#9aa4ae', '#3a3a3a', 3);
  ctx.beginPath(); ctx.roundRect(14, 10, 16, 40, 4); ctx.fillStyle = rusty ? '#a04a18' : '#c0c8d0'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#3a3a3a'; ctx.stroke();
  if (rusty) { const r = seeded(3); for (let i = 0; i < 26; i++) { ctx.fillStyle = r() < 0.5 ? '#c8641e' : '#5a2a0a'; ctx.beginPath(); ctx.arc(20 + r() * 116, 22 + r() * 16, 2 + r() * 3, 0, 7); ctx.fill(); } }
  else { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(36, 27); ctx.lineTo(120, 27); ctx.stroke(); }
});

const paperPlane = () => paint(150, 100, (ctx) => {
  poly(ctx, [[8, 50], [142, 14], [70, 60]], '#ffffff', '#4a5a6a', 3);
  poly(ctx, [[70, 60], [142, 14], [84, 88]], '#dfe8f0', '#4a5a6a', 3);
  poly(ctx, [[70, 60], [84, 88], [62, 70]], '#c0ccd8', '#4a5a6a', 3);
});

const changeArrow = (word, fill, back = false) => paint(200, 100, (ctx) => {
  const pts = back ? [[190, 30], [66, 30], [66, 8], [10, 50], [66, 92], [66, 70], [190, 70]] : [[10, 30], [134, 30], [134, 8], [190, 50], [134, 92], [134, 70], [10, 70]];
  poly(ctx, pts, fill, '#1e2a3a', 4);
  txt(ctx, word, back ? 124 : 76, 51, { font: FONT(word.length > 7 ? 18 : 24), fill: '#1e2a3a' });
});

// [costume key, before, after, verb, reversible, question, explanation]
const CHANGES = [
  ['ice', emoji('🧊', 110), puddle('#8fd0ff', '#2f7fc0'), 'MELT', 1, 'Ice warms up and melts into water. Can this change be undone?',
    'YES! Put the water in a freezer and it turns back into ice. Melting is a REVERSIBLE change.'],
  ['egg', emoji('🥚', 100), emoji('🍳', 110), 'COOK', 0, 'An egg is cooked in a hot pan. Can this change be undone?',
    'NO! Heat turns the egg into a NEW material. Nobody can un-cook an egg. It is an IRREVERSIBLE change.'],
  ['fold', rect(110, 80, '#ffffff', '#4a5a6a', 3, 2), paperPlane(), 'FOLD', 1, 'A sheet of paper is folded into a paper plane. Can this change be undone?',
    'YES! Folding only changes the shape. Unfold it and it is a flat sheet of paper again.'],
  ['burn', rect(110, 80, '#ffffff', '#4a5a6a', 3, 2), ashPile(), 'BURN', 0, 'A sheet of paper burns. Can this change be undone?',
    'NO! Burning makes new materials: ash, smoke and gases. They can never turn back into paper.'],
  ['chocolate', emoji('🍫', 100), puddle('#6b3a1e', '#3a1a08'), 'MELT', 1, 'Chocolate melts in the hot sun. Can this change be undone?',
    'YES! Melted chocolate cools and sets hard again. It is still chocolate, just a new shape.'],
  ['bread', emoji('🍞', 100), toastSlice(), 'TOAST', 0, 'Bread is toasted. Can this change be undone?',
    'NO! Heat changes the bread into toast, with a new taste and colour. You cannot untoast it!'],
  ['salt', emoji('🧂', 100), glassOfWater(false), 'DISSOLVE', 1, 'Salt is stirred into water and seems to vanish. Can this change be undone?',
    'YES! The salt DISSOLVED, but it is still there. Let the water evaporate and the salt is left behind.'],
  ['rust', nail(false), nail(true), 'RUST', 0, 'An iron nail is left out in the rain and goes rusty. Can this change be undone?',
    'NO! The iron joined with oxygen and water to make RUST, a new material. Scraping it off does not bring the iron back.'],
];

const undoIt = {
  id: 'can-you-undo-it', title: 'Can You Undo It? Reversible Changes', kind: 'Quiz', grades: [4, 5], subject: 'Physics & Chemistry',
  blurb: 'Melt it, cook it, fold it, burn it! Watch each change, then decide: can it be undone, or not?',
  learn: 'Some changes are reversible (melting, freezing, dissolving, folding) because the material stays the same. Others, like cooking, burning and rusting, make new materials and cannot be undone.',
  backdrops: [{ name: 'Kitchen', paint: kitchenBackdrop }],
  variables: { item: 0, score: 0, reversible: 0, ready: 0 },
  monitors: [['score', 'normal', 8, 8]],
  sounds: ['tune-chill', 'win'],
  sprites: [
    { name: 'Before', costumes: CHANGES.map(([k, b]) => [k, b]), x: -150, y: 24, visible: false },
    { name: 'After', costumes: CHANGES.map(([k, , a]) => [k, a]), x: 85, y: 24, visible: false },
    { name: 'Arrow', costumes: [...CHANGES.map(([k, , , verb]) => [k, changeArrow(verb, '#ffd43b')]), ['undo', changeArrow('UNDO', '#8ce99a', true)], ['no way back', changeArrow('NO WAY BACK', '#ffa8a8', true)]], x: -33, y: 40, visible: false, sounds: ['whoosh'] },
    { name: 'Can undo', costumes: [['b', label('CAN UNDO', '#8ce99a', '#1e2a3a', 26)]], x: -125, y: -58, sounds: ['click'] },
    { name: 'Cannot undo', costumes: [['b', label("CAN'T UNDO", '#ffa8a8', '#1e2a3a', 26)]], x: 55, y: -58, sounds: ['click'] },
    { name: 'Chef', lib: 'toon-sam', use: ['idle', 'talk', 'cheer0', 'think'], x: 202, y: -38, size: 45, sounds: ['tada', 'hit'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "item" to 0
    set "score" to 0
    set "ready" to 0
    start sound "tune-chill"
    broadcast "next change"

when I receive "next change":
    change "item" by 1
    if ((item) > ${CHANGES.length}) then:
        broadcast "finished"
        stop "this script"
${ind(ifCases('item', CHANGES.map(([, , , , rev, question], i) => [i + 1, `set "reversible" to ${rev}\nshow caption "${q(question)}"`])), 1)}
    broadcast "show change" and wait
    set "ready" to 1

when I receive "answered":
${ind(ifCases('item', CHANGES.map(([, , , , , , why], i) => [i + 1, `show caption "${q(why)}"`])), 1)}
    if ((reversible) = 1) then:
        broadcast "undo it" and wait
    else:
        broadcast "no way back" and wait
    wait 2.5 seconds
    broadcast "next change"

when I receive "finished":
    start sound "win"
    show caption "Reversible: melting, freezing, dissolving, folding. Irreversible: cooking, burning, rusting. They make new materials!"
`,
    Before: `
when flag clicked:
    hide

when I receive "show change":
${ind(ifCases('item', CHANGES.map(([k], i) => [i + 1, `switch costume to "${k}"`])), 1)}
    go to x: -150 y: 24
    clear graphic effects
    set size to 10 %
    show
    repeat 12:
        change size by 10
    wait 1 seconds

when I receive "undo it":
    repeat 3:
        set "brightness" effect to 40
        wait 0.15 seconds
        clear graphic effects
        wait 0.15 seconds

when I receive "no way back":
    set "ghost" effect to 60

when I receive "finished":
    hide
`,
    Arrow: `
when flag clicked:
    hide

when I receive "show change":
    hide
    wait 1 seconds
${ind(ifCases('item', CHANGES.map(([k], i) => [i + 1, `switch costume to "${k}"`])), 1)}
    start sound "whoosh"
    show

when I receive "undo it":
    switch costume to "undo"

when I receive "no way back":
    switch costume to "no way back"

when I receive "finished":
    hide
`,
    After: `
when flag clicked:
    hide

when I receive "show change":
    hide
    wait 1.4 seconds
${ind(ifCases('item', CHANGES.map(([k], i) => [i + 1, `switch costume to "${k}"`])), 1)}
    clear graphic effects
    set size to 10 %
    show
    repeat 12:
        change size by 10
        turn right 30 degrees
    point in direction 90

when I receive "undo it":
    repeat 10:
        change "ghost" effect by 7
        wait 0.05 seconds

when I receive "finished":
    hide
`,
    'Can undo': `
when flag clicked:
    show
when this sprite clicked:
    if ((ready) = 1) then:
        set "ready" to 0
        start sound "click"
        if ((reversible) = 1) then:
            change "score" by 1
            broadcast "right"
        else:
            broadcast "wrong"
        broadcast "answered"
when I receive "finished":
    hide
`,
    'Cannot undo': `
when flag clicked:
    show
when this sprite clicked:
    if ((ready) = 1) then:
        set "ready" to 0
        start sound "click"
        if ((reversible) = 0) then:
            change "score" by 1
            broadcast "right"
        else:
            broadcast "wrong"
        broadcast "answered"
when I receive "finished":
    hide
`,
    Chef: `
when flag clicked:
    switch costume to "talk"
    say "Watch the change, then click!" for 2.5 seconds
    switch costume to "idle"

when I receive "right":
    switch costume to "cheer0"
    start sound "tada"
    say "Right!" for 1.5 seconds
    switch costume to "idle"

when I receive "wrong":
    switch costume to "think"
    start sound "hit"
    say "Hmm, not this time." for 1.5 seconds
    switch costume to "idle"

when I receive "finished":
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 8!")
`,
  },
  picture: [[100]],
  check: [{ frames: 70 }, { expect: { item: 1, reversible: 1 } },
    ...CHANGES.flatMap(([, , , , rev]) => [{ click: rev ? 'Can undo' : 'Cannot undo' }, { frames: 220 }]),
    { expect: { score: 8, item: 9 } }],
};

// --- 4. Shadows from Morning to Evening --------------------------------------------------------------

// The simplified Sun: rises due east at 6, sets due west at 18, 15 degrees of sky an hour, and at most
// 60 degrees high at noon (a day near the start of spring or autumn, about 30 degrees north).
const SUN_R = 170;
const SUN_K = 1.6;
const HORIZON = 0;
const BASE = -40;

function southFieldBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, PY(HORIZON), '#5fb0ff', '#ffe9c2');
  // The Sun's path across the sky, dotted.
  ctx.strokeStyle = 'rgba(255,170,40,0.7)'; ctx.lineWidth = 4; ctx.setLineDash([10, 12]);
  ctx.beginPath();
  for (let t = 6; t <= 18.001; t += 0.1) {
    const e = 60 * Math.sin(((t - 6) * 15 * Math.PI) / 180);
    const a = ((90 + (t - 6) * 15) * Math.PI) / 180;
    const x = PX(-SUN_R * Math.sin(a));
    const y = PY(HORIZON + SUN_K * e);
    if (t === 6) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  // The ground, with lines running away from us so it reads as flat land.
  vgrad(ctx, 0, PY(HORIZON), w, h, '#a8dc7a', '#5aa83a');
  ctx.strokeStyle = 'rgba(40,90,30,0.18)'; ctx.lineWidth = 3;
  for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(480 + i * 30, PY(HORIZON)); ctx.lineTo(480 + i * 260, h); ctx.stroke(); }
  for (const y of [420, 470, 540, 640]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  // Far hills on the horizon.
  ctx.fillStyle = '#8cc46a';
  ctx.beginPath(); ctx.moveTo(0, PY(HORIZON)); ctx.quadraticCurveTo(200, PY(HORIZON) - 30, 380, PY(HORIZON)); ctx.quadraticCurveTo(600, PY(HORIZON) - 24, 960, PY(HORIZON)); ctx.fill();
  txt(ctx, 'EAST', PX(-212), PY(HORIZON + 14), { font: FONT(26), fill: '#ffffff', stroke: '#1e2a3a', lw: 6 });
  txt(ctx, 'WEST', PX(212), PY(HORIZON + 14), { font: FONT(26), fill: '#ffffff', stroke: '#1e2a3a', lw: 6 });
  txt(ctx, 'SOUTH', PX(72), PY(HORIZON + 10), { font: FONT(20), fill: '#ffffff', stroke: '#1e2a3a', lw: 5 });
}

const flagPole = () => paint(80, 120, (ctx) => {
  ctx.fillStyle = '#5a4a3a'; ctx.fillRect(16, 16, 8, 104);
  oval(ctx, 20, 14, 7, 7, '#ffd43b', '#1e2a3a', 2);
  poly(ctx, [[24, 20], [76, 30], [24, 46]], '#ff5a5f', '#1e2a3a', 3);
  ctx.fillStyle = '#3a3a3a'; ctx.fillRect(10, 112, 20, 8);
});

const sunMaths = `
set "e" to (60 * ("sin" of (((hour) - 6) * 15)))
set "az" to (90 + (((hour) - 6) * 15))
set "sun angle" to (round (e))
set "shadow" to ((round (20 / ("tan" of (e)))) / 10)
set "L" to (50 / ("tan" of (e)))
set "clock" to (join (((("floor" of (hour)) + 11) mod 12) + 1) ":")
set "m" to (round (((hour) mod 1) * 60))
if ((m) < 10) then:
    set "clock" to (join (clock) "0")
set "clock" to (join (clock) (m))
if ((hour) < 12) then:
    set "clock" to (join (clock) " am")
else:
    set "clock" to (join (clock) " pm")`;

const shadowClock = {
  id: 'shadow-clock', title: 'Shadows from Morning to Evening', kind: 'Simulation', grades: [3, 5], subject: 'Earth & Space',
  blurb: 'Move the Sun across the sky, hour by hour, and watch a flagpole\'s shadow swing round and shrink and grow.',
  learn: 'As the Earth turns, the Sun seems to cross the sky from east to west. A shadow points away from the Sun, so it swings from west to east during the day, and it is shortest around midday, when the Sun is highest.',
  backdrops: [{ name: 'Looking South', paint: southFieldBackdrop }],
  variables: { hour: 8, m: 0, clock: '8:00 am', 'sun angle': 30, shadow: 3.5, e: 30, az: 120, L: 87, busy: 0, score: 0, h: 7, best: 7, bestL: 1000, e8: 0, e11: 0 },
  monitors: [['clock', 'normal', 8, 8], ['sun angle', 'normal', 8, 36], ['shadow', 'normal', 8, 64]],
  sounds: ['tune-chill', 'win'],
  sprites: [
    { name: 'Shadow', costumes: [['tip', circle(3, '#33503a', null)]], x: 0, y: BASE, visible: false },
    { name: 'Pole', costumes: [['pole', flagPole()]], x: 10, y: BASE + 29 },
    { name: 'Sun', costumes: [['sun', emoji('☀️', 100)]], x: -147, y: 38, size: 80 },
    { name: 'Earlier', costumes: [['b', label('EARLIER', '#ffd8a8', '#1e2a3a', 24)]], x: -45, y: 155, sounds: ['click'] },
    { name: 'Later', costumes: [['b', label('LATER', '#ffd8a8', '#1e2a3a', 24)]], x: 55, y: 155, sounds: ['click'] },
    { name: 'Play the day', costumes: [['b', label('PLAY THE DAY', '#ffe066', '#1e2a3a', 24)]], x: 168, y: 155, sounds: ['whoosh'] },
    { name: 'Quiz', costumes: [['b', label('QUIZ', '#b2f2bb', '#1e2a3a', 24)]], x: 200, y: 118, visible: false, sounds: ['pop'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "hour" to 8
    set "busy" to 1
    set "score" to 0
    broadcast "draw" and wait
    start sound "tune-chill"
    show caption "We face SOUTH. The Sun rises in the EAST (left) and sets in the WEST (right). Watch the shadow!"
    wait 4 seconds
    broadcast "play" and wait
    set "hour" to 10
    broadcast "draw" and wait
    show caption "Your turn! Click EARLIER and LATER. Which way does the shadow point? When is it shortest?"
    set "busy" to 0
    wait 6 seconds
    show caption "The pole is 2 metres tall. SUN ANGLE is how high the Sun is, in degrees. SHADOW is the shadow's length in metres."
    wait 6 seconds
    show caption "A simple model: a spring or autumn day, north of the tropics. Real shadows change with place and season."

when I receive "play":
    set "busy" to 1
    set "hour" to 7
    repeat 41:
        broadcast "draw" and wait
        wait 0.08 seconds
        change "hour" by 0.25
    set "hour" to 17
    broadcast "draw" and wait

when I receive "quiz":
    set "busy" to 1
    set "score" to 0
    # Work out the hour with the shortest shadow, by trying them all.
    set "h" to 7
    set "best" to 7
    set "bestL" to 1000
    repeat 11:
        if ((2 / ("tan" of (60 * ("sin" of (((h) - 6) * 15))))) < (bestL)) then:
            set "bestL" to (2 / ("tan" of (60 * ("sin" of (((h) - 6) * 15)))))
            set "best" to (h)
        change "h" by 1
    ask "Question 1: when is the shadow SHORTEST: in the morning, at midday, or in the evening?" and wait
    if (((best) = 12) and ((((answer) contains "mid" ?) or ((answer) contains "noon" ?)) or ((answer) = 12))) then:
        change "score" by 1
        show caption "Yes! At midday (12 o'clock) the Sun is highest, so the shadow is shortest."
    else:
        show caption "At midday (12 o'clock), when the Sun is highest in the sky."
    wait 3 seconds
    ask "Question 2: in the MORNING the Sun is in the east. Does the shadow point east or west?" and wait
    if ((answer) contains "west" ?) then:
        change "score" by 1
        show caption "Yes! A shadow points AWAY from the Sun. Sun in the east, shadow to the west."
    else:
        show caption "It points WEST. A shadow always points away from the Sun."
    wait 3 seconds
    set "e8" to (60 * ("sin" of ((8 - 6) * 15)))
    set "e11" to (60 * ("sin" of ((11 - 6) * 15)))
    ask "Question 3: which shadow is LONGER, at 8 in the morning or at 11 in the morning? Type 8 or 11." and wait
    if (((e8) < (e11)) and ((answer) = 8)) then:
        change "score" by 1
        show caption "Yes! At 8 the Sun is low, so the shadow is long. A low Sun makes long shadows."
    else:
        show caption "At 8. The Sun is low then, and a low Sun makes long shadows."
    wait 3 seconds
    broadcast "quiz done"
    set "busy" to 0
`,
    Shadow: `
when I receive "draw":
${ind(sunMaths, 1)}
    erase all
    go to x: 0 y: ${BASE}
    set pen color to "#33503a"
    set pen size to 9
    pen down
    go to x: ((L) * ("sin" of (az))) y: (${BASE} + ((0.5 * (L)) * ("cos" of (az))))
    pen up
`,
    Sun: `
when I receive "draw":
    go to x: (${-SUN_R} * ("sin" of (90 + (((hour) - 6) * 15)))) y: (${HORIZON} + (${SUN_K} * (60 * ("sin" of (((hour) - 6) * 15)))))

when flag clicked:
    forever:
        turn right 2 degrees
`,
    Earlier: `
when this sprite clicked:
    if (((busy) = 0) and ((hour) > 7)) then:
        start sound "click"
        change "hour" by -1
        broadcast "draw"
`,
    Later: `
when this sprite clicked:
    if (((busy) = 0) and ((hour) < 17)) then:
        start sound "click"
        change "hour" by 1
        broadcast "draw"
`,
    'Play the day': `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "whoosh"
        broadcast "play" and wait
        set "busy" to 0
`,
    Quiz: `
when flag clicked:
    hide
    wait 1 seconds
    wait until ((busy) = 0)
    show
    repeat 3:
        change size by 15
        wait 0.2 seconds
        change size by -15
        wait 0.2 seconds

when this sprite clicked:
    if ((busy) = 0) then:
        start sound "pop"
        broadcast "quiz"

when I receive "quiz done":
    show caption (join (join "You scored " (score)) " out of 3. Shadows point away from the Sun, and they are shortest at midday.")
`,
  },
  picture: [[175]],
  check: [{ frames: 20 }, { expect: { hour: 8, clock: '8:00 am', 'sun angle': 30, shadow: 3.5 } }, { frames: 420 }, { expect: { hour: 10, busy: 0 } },
    { click: 'Later' }, { frames: 5 }, { click: 'Later' }, { frames: 5 }, { expect: { hour: 12, clock: '12:00 pm', 'sun angle': 60, shadow: 1.2 } },
    { click: 'Earlier' }, { frames: 5 }, { click: 'Earlier' }, { frames: 5 }, { click: 'Earlier' }, { frames: 5 }, { expect: { hour: 9, 'sun angle': 42, shadow: 2.2 } },
    { click: 'Quiz' }, { frames: 30 }, { expect: { best: 12 } }, { answer: 'midday' }, { frames: 110 }, { answer: 'west' }, { frames: 110 }, { answer: '8' }, { frames: 110 },
    { expect: { score: 3 } }],
};

// --- 5. Fact Family Houses -------------------------------------------------------------------------

const FAMILIES = [[3, 4], [2, 9], [6, 7]];
// The four facts of a family: [what the window shows, which number answers it].
const FACTS = [
  (a, b) => [`${a} × ${b} =`, a * b],
  (a, b) => [`${b} × ${a} =`, a * b],
  (a, b) => [`${a * b} ÷ ${a} =`, b],
  (a, b) => [`${a * b} ÷ ${b} =`, a],
];
const WINDOW_AT = [[78, 64], [172, 64], [78, 14], [172, 14]];

function streetBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#a5e3ff', '#effaff');
  ctx.fillStyle = '#8ce99a'; ctx.fillRect(0, PY(-72), w, h);
  ctx.fillStyle = '#69db7c'; ctx.fillRect(0, PY(-72), w, 14);
  // The dot board on the left.
  ctx.fillStyle = '#2f4858'; ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.roundRect(PX(-232), PY(150), 400, 440, 18); ctx.fill(); ctx.stroke();
  txt(ctx, 'DOTS', PX(-132), PY(134), { font: FONT(26), fill: '#ffe066' });
  // The house.
  ctx.fillStyle = '#ffd8a8'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.rect(PX(25), PY(100), 400, 340); ctx.fill(); ctx.stroke();
  poly(ctx, [[PX(8), PY(98)], [PX(125), PY(172)], [PX(242), PY(98)]], '#e8590c', '#1e2a3a', 6);
  // The door.
  ctx.fillStyle = '#8a5a2a';
  ctx.beginPath(); ctx.roundRect(PX(108), PY(-22), 68, 96, [30, 30, 0, 0]); ctx.fill(); ctx.stroke();
  oval(ctx, PX(135), PY(-46), 5, 5, '#ffd43b', null);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(PX(25), PY(-62), 400, 8);
}

function roofNumbers(a, b) {
  return paint(200, 120, (ctx) => {
    const ball = (x, y, r, n, fill) => { oval(ctx, x, y, r, r, fill, '#1e2a3a', 4); txt(ctx, String(n), x, y + 2, { font: FONT(r > 30 ? 34 : 28) }); };
    ball(100, 40, 34, a * b, '#ffe066');
    ball(48, 88, 28, a, '#a5d8ff');
    ball(152, 88, 28, b, '#a5d8ff');
  });
}

function windowPane(text, lit) {
  return paint(184, 76, (ctx) => {
    ctx.beginPath(); ctx.roundRect(4, 4, 176, 68, 10);
    ctx.fillStyle = lit ? '#fff3bf' : '#d0ebff'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    txt(ctx, text, 92, 40, { font: FONT(28) });
  });
}

const factFamilies = {
  id: 'fact-family-houses', title: 'Fact Family Houses', kind: 'Quiz', grades: [3, 4], subject: 'Math',
  blurb: 'Three numbers live in each house, and they make four facts. Fill in every window, with dots to help.',
  learn: 'A fact family: three numbers like 3, 4 and 12 give two multiplication facts (3 × 4, 4 × 3) and two division facts (12 ÷ 3, 12 ÷ 4). Multiplication can be done in either order, and division undoes it.',
  backdrops: [{ name: 'Street', paint: streetBackdrop }],
  variables: { family: 1, fact: 1, a: 3, b: 4, product: 12, rows: 3, cols: 4, expected: 12, score: 0, r: 0, c: 0 },
  monitors: [['score', 'normal', 248, 8]],
  sounds: ['tune-playful', 'tada', 'hit', 'win'],
  sprites: [
    { name: 'Roof', costumes: FAMILIES.map(([a, b], i) => [`f${i + 1}`, roofNumbers(a, b)]), x: 125, y: 124 },
    ...WINDOW_AT.map(([x, y], k) => ({
      name: `Window ${k + 1}`, x, y,
      costumes: FAMILIES.flatMap(([a, b], i) => { const [t, ans] = FACTS[k](a, b); return [[`f${i + 1} ask`, windowPane(`${t} ?`, false)], [`f${i + 1} done`, windowPane(`${t} ${ans}`, true)]]; }),
    })),
    { name: 'Dot', costumes: [['dot', circle(13, '#ffe066', '#1e2a3a', 3)]], x: -132, y: 40, visible: false },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    set "family" to 0
    start sound "tune-playful"
    repeat ${FAMILIES.length}:
        change "family" by 1
${ind(ifCases('family', FAMILIES.map(([a, b], i) => [i + 1, `set "a" to ${a}\nset "b" to ${b}`])), 2)}
        set "product" to ((a) * (b))
        broadcast "new family" and wait
        set "rows" to (a)
        set "cols" to (b)
        broadcast "draw dots" and wait
        show caption (join (join (join "Meet the fact family " (a)) (join ", " (b))) (join (join " and " (product)) ". Three numbers, four facts!"))
        wait 2.5 seconds
        set "fact" to 0
        repeat 4:
            change "fact" by 1
            broadcast "ask fact" and wait
        wait 1 seconds
    start sound "win"
    show caption (join (join "You filled " (score)) " of 12 windows! Multiply in either order, and divide to undo it.")

when I receive "ask fact":
    # Multiplying: a rows of b, then b rows of a. Dividing: share the product into equal rows.
${ind(ifCases('fact', [
    [1, 'set "rows" to (a)\nset "cols" to (b)\nset "expected" to ((a) * (b))'],
    [2, 'set "rows" to (b)\nset "cols" to (a)\nset "expected" to ((b) * (a))'],
    [3, 'set "rows" to (a)\nset "cols" to (b)\nset "expected" to ((product) / (a))'],
    [4, 'set "rows" to (b)\nset "cols" to (a)\nset "expected" to ((product) / (b))'],
  ]), 1)}
    broadcast "draw dots" and wait
    hide caption
    broadcast "this window"
${ind(ifCases('fact', [
    [1, `ask ${J('(a)', '" rows of "', '(b)', '" dots. "', '(a)', '" × "', '(b)', '" = ?"')} and wait`],
    [2, `ask ${J('(b)', '" rows of "', '(a)', '" dots. "', '(b)', '" × "', '(a)', '" = ?"')} and wait`],
    [3, `ask ${J('(product)', '" dots in "', '(a)', '" equal rows. "', '(product)', '" ÷ "', '(a)', '" = ?"')} and wait`],
    [4, `ask ${J('(product)', '" dots in "', '(b)', '" equal rows. "', '(product)', '" ÷ "', '(b)', '" = ?"')} and wait`],
  ]), 1)}
    if ((answer) = (expected)) then:
        change "score" by 1
        start sound "tada"
        show caption "Yes! Look, the window lights up."
    else:
        start sound "hit"
        show caption (join "Not quite. The answer is " (expected))
    broadcast "solved"
    wait 1.5 seconds
`,
    Roof: `
when I receive "new family":
${ind(ifCases('family', FAMILIES.map((_, i) => [i + 1, `switch costume to "f${i + 1}"`])), 1)}
    set size to 30 %
    repeat 7:
        change size by 10
`,
    ...Object.fromEntries(WINDOW_AT.map((_, k) => [`Window ${k + 1}`, `
when I receive "new family":
${ind(ifCases('family', FAMILIES.map((__, i) => [i + 1, `switch costume to "f${i + 1} ask"`])), 1)}
    set size to 100 %

when I receive "this window":
    if ((fact) = ${k + 1}) then:
        set size to 115 %

when I receive "solved":
    if ((fact) = ${k + 1}) then:
        set size to 100 %
${ind(ifCases('family', FAMILIES.map((__, i) => [i + 1, `switch costume to "f${i + 1} done"`])), 2)}
`])),
    Dot: `
when I receive "draw dots":
    erase all
    set "r" to 0
    show
    repeat (rows):
        change "r" by 1
        set "c" to 0
        set "color" effect to ((r) * 22)
        repeat (cols):
            change "c" by 1
            go to x: (-132 + (((c) - (((cols) + 1) / 2)) * 22)) y: (36 + (((((rows) + 1) / 2) - (r)) * 22))
            stamp
    hide
`,
  },
  picture: [[90]],
  check: [{ frames: 120 }, { expect: { family: 1, fact: 1, expected: 12 } }, { answer: '13' }, { frames: 110 },
    ...FAMILIES.flatMap(([a, b], i) => FACTS.map((f) => f(a, b)[1]).map((ans, k) => (i === 0 && k === 0 ? [] : [{ answer: String(ans) }, { frames: k === 3 ? 320 : 120 }])).flat()),
    { expect: { score: 11, family: 3 } }],
};

// --- 6. Mirror Mirror: lines of symmetry -------------------------------------------------------------

function mirrorBackdrop(ctx, w, h) {
  ctx.fillStyle = '#fff4d6'; ctx.fillRect(0, 0, w / 2, h);
  ctx.fillStyle = '#e4f2ff'; ctx.fillRect(w / 2, 0, w / 2, h);
  // A sparkly mirror line down the middle.
  ctx.strokeStyle = '#9c36b5'; ctx.lineWidth = 6; ctx.setLineDash([18, 12]);
  ctx.beginPath(); ctx.moveTo(480, PY(142)); ctx.lineTo(480, h); ctx.stroke();
  ctx.setLineDash([]);
  txt(ctx, 'MIRROR LINE', 480, PY(160), { font: FONT(26), fill: '#9c36b5' });
  txt(ctx, 'YOU DRAW HERE', PX(-120), PY(160), { font: FONT(24), fill: '#c2410c' });
  txt(ctx, 'THE MIRROR DRAWS HERE', PX(120), PY(160), { font: FONT(22), fill: '#1c6fb8' });
}

const POTS = [['red', '#e03131'], ['blue', '#1c7ed6'], ['green', '#2f9e44'], ['purple', '#9c36b5']];
// [name, sides (0 = rectangle), first corner's angle, lines of symmetry are worked out by the script]
const SHAPES = [
  ['TRIANGLE', 'an EQUILATERAL TRIANGLE: 3 equal sides', 3, 90],
  ['SQUARE', 'a SQUARE: 4 equal sides and 4 square corners', 4, 45],
  ['RECTANGLE', 'a RECTANGLE: 2 long sides and 2 short sides', 0, 0],
  ['PENTAGON', 'a REGULAR PENTAGON: 5 equal sides', 5, 90],
  ['HEXAGON', 'a REGULAR HEXAGON: 6 equal sides', 6, 0],
];

const mirrorMirror = {
  id: 'mirror-mirror-symmetry', title: 'Mirror Mirror: Lines of Symmetry', kind: 'Art', grades: [4, 5], subject: 'Math',
  blurb: 'Draw on one side and a magic mirror draws the other. Then count the lines of symmetry in five shapes.',
  learn: 'A line of symmetry splits a shape into two halves that are mirror images. A reflection flips each point to the same distance on the other side of the line. A regular shape has as many lines of symmetry as it has sides; a rectangle has 2.',
  backdrops: [{ name: 'Mirror', paint: mirrorBackdrop }],
  variables: { mode: 0, score: 0, shape: 0, sides: 4, a0: 0, lines: 0, k: 0, t: 0, s: 0, d: 0, ang: 0 },
  monitors: [],
  sounds: ['tune-wonder', 'tada', 'hit', 'win'],
  sprites: [
    { name: 'Ink', costumes: [['tip', circle(3, '#1e2a3a', null)]], x: 0, y: 0, visible: false, variables: { lx: 0, ly: 0, nx: 0, ny: 0, down: 0 } },
    { name: 'Pencil', costumes: [['pencil', emoji('✏️', 60)]], x: -120, y: 0, size: 80, visible: false },
    ...POTS.map(([n, c], i) => ({ name: n, costumes: [['pot', circle(20, c, '#1e2a3a', 4)]], x: -212, y: 110 - i * 46, sounds: ['pop'] })),
    { name: 'Clear', costumes: [['b', label('CLEAR', '#ffffff', '#1e2a3a', 22)]], x: 200, y: 112, sounds: ['whoosh'] },
    { name: 'Shape quiz', costumes: [['b', label('SHAPE QUIZ', '#ffe066', '#1e2a3a', 22)]], x: 180, y: 72, sounds: ['pop'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "mode" to 0
    set "score" to 0
    erase all
    start sound "tune-wonder"
    show caption "Watch! I draw HALF a heart on the left, and the mirror draws the other half."
    broadcast "heart" and wait
    show caption "Both halves match: the dashed line is a LINE OF SYMMETRY. Your turn! Hold the mouse down and draw on the left."
    set "mode" to 1

when I receive "quiz":
    set "mode" to 2
    set "score" to 0
    set "shape" to 0
    repeat ${SHAPES.length}:
        change "shape" by 1
        erase all
${ind(ifCases('shape', SHAPES.map(([, name, n, a0], i) => [i + 1, `set "sides" to ${n}\nset "a0" to ${a0}\nshow caption "This is ${name}."`])), 2)}
        # A regular shape has one line of symmetry for each side. A rectangle has two.
        if ((sides) = 0) then:
            set "lines" to 2
        else:
            set "lines" to (sides)
        broadcast "draw shape" and wait
        wait 2 seconds
${ind(ifCases('shape', SHAPES.map(([short], i) => [i + 1, `ask "How many lines of symmetry does the ${short} have?" and wait`])), 2)}
        if ((answer) = (lines)) then:
            change "score" by 1
            start sound "tada"
            show caption (join (join "Yes! " (lines)) " lines of symmetry. Fold along any of them and the halves match.")
        else:
            start sound "hit"
            show caption (join (join "It has " (lines)) ". Watch them appear. Fold along any one and the halves match.")
        broadcast "draw lines" and wait
        wait 2 seconds
    start sound "win"
    show caption (join (join "You got " (score)) " of 5! A regular shape has as many lines of symmetry as sides. Now draw again!")
    erase all
    set "mode" to 1
`,
    Ink: `
when I receive "heart":
    # Half a heart: x = 16 sin(t)³, y = 13 cos t - 5 cos 2t - 2 cos 3t - cos 4t, times 5.
    # Each new point is drawn on the left, then flipped across the mirror line: x becomes 0 - x.
    set pen size to 6
    set pen color to "#e03131"
    set "t" to 0
    repeat 37:
        set "s" to ("sin" of (t))
        set "nx" to (0 - (80 * ((s) * ((s) * (s)))))
        set "ny" to (15 + (5 * ((((13 * ("cos" of (t))) - (5 * ("cos" of (2 * (t))))) - (2 * ("cos" of (3 * (t))))) - ("cos" of (4 * (t))))))
        if ((t) > 0) then:
            go to x: (lx) y: (ly)
            pen down
            go to x: (nx) y: (ny)
            pen up
            go to x: (0 - (lx)) y: (ly)
            pen down
            go to x: (0 - (nx)) y: (ny)
            pen up
        set "lx" to (nx)
        set "ly" to (ny)
        change "t" by 5
        wait 0.06 seconds

when flag clicked:
    set "down" to 0
    forever:
        if ((((mode) = 1) and (mouse down?)) and ((((mouse x) < 0) and ((mouse x) > -190)) and (((mouse y) > -95) and ((mouse y) < 140)))) then:
            if ((down) = 0) then:
                set "lx" to (mouse x)
                set "ly" to (mouse y)
                set "down" to 1
            go to x: (lx) y: (ly)
            pen down
            go to x: (mouse x) y: (mouse y)
            pen up
            go to x: (0 - (lx)) y: (ly)
            pen down
            go to x: (0 - (mouse x)) y: (mouse y)
            pen up
            set "lx" to (mouse x)
            set "ly" to (mouse y)
        else:
            set "down" to 0
        wait 0.02 seconds
${POTS.map(([n, c]) => `
when I receive "${n}":
    set pen color to "${c}"`).join('\n')}

when I receive "draw shape":
    set pen size to 7
    set pen color to "#1c7ed6"
    if ((sides) = 0) then:
        go to x: -95 y: -35
        pen down
        go to x: 95 y: -35
        go to x: 95 y: 65
        go to x: -95 y: 65
        go to x: -95 y: -35
        pen up
    else:
        set "k" to 0
        go to x: (85 * ("cos" of (a0))) y: (15 + (85 * ("sin" of (a0))))
        pen down
        repeat (sides):
            change "k" by 1
            go to x: (85 * ("cos" of ((a0) + ((k) * (360 / (sides)))))) y: (15 + (85 * ("sin" of ((a0) + ((k) * (360 / (sides)))))))
            wait 0.1 seconds
        pen up

when I receive "draw lines":
    set pen size to 4
    set pen color to "#e03131"
    set "k" to 0
    repeat (lines):
        # The lines all cross at the middle, half a turn shared out between them.
        set "ang" to ((a0) + ((k) * (180 / (lines))))
        set "d" to -110
        repeat 11:
            go to x: ((d) * ("cos" of (ang))) y: (15 + ((d) * ("sin" of (ang))))
            pen down
            go to x: (((d) + 12) * ("cos" of (ang))) y: (15 + (((d) + 12) * ("sin" of (ang))))
            pen up
            change "d" by 20
        change "k" by 1
`,
    Pencil: `
when flag clicked:
    hide
    wait until ((mode) = 1)
    show
    go to "front" layer
    forever:
        go to x: ((mouse x) + 14) y: ((mouse y) + 14)
        if ((mode) = 1) then:
            show
        else:
            hide
`,
    ...Object.fromEntries(POTS.map(([n]) => [n, `
when this sprite clicked:
    start sound "pop"
    broadcast "${n}"
    repeat 2:
        change size by 15
        wait 0.1 seconds
        change size by -15
`])),
    Clear: `
when this sprite clicked:
    if ((mode) = 1) then:
        start sound "whoosh"
        erase all
`,
    'Shape quiz': `
when this sprite clicked:
    if ((mode) = 1) then:
        start sound "pop"
        broadcast "quiz"
`,
  },
  picture: [[200]],
  check: [{ frames: 200 }, { expect: { mode: 1 } }, { click: 'Shape quiz' }, { frames: 100 }, { expect: { lines: 3 } },
    ...[3, 4, 2, 5, 6].flatMap((n) => [{ answer: String(n) }, { frames: 260 }]), { expect: { score: 5, mode: 1 } }],
};

// --- 7. Homes That Fit the Land ------------------------------------------------------------------------

const REGIONS = [
  ['RAINY COAST', 'Northwest Coast', '#9fb4c8', '#dfe8f0', '#3f6b4a'],
  ['DESERT', 'Southwest', '#ffc98a', '#fff1d8', '#e2bb82'],
  ['PLAINS', 'Great Plains', '#7fc6ff', '#e6f6ff', '#d6c56a'],
  ['FORESTS', 'Northeast', '#9ed8ff', '#e8f8ff', '#5aa84a'],
  ['WETLANDS', 'Florida', '#8fdada', '#e8fbf6', '#6cbf6a'],
];
const RX = (i) => -192 + i * 96;
const GROUND = -35;

function landsBackdrop(ctx, w, h) {
  const r = seeded(21);
  REGIONS.forEach(([, , top, bottom, ground], i) => {
    const x0 = i * 192;
    vgrad(ctx, x0, 0, 192, PY(GROUND), top, bottom);
    ctx.fillStyle = ground; ctx.fillRect(x0, PY(GROUND), 192, h);
  });
  // Rainy coast: tall dark cedars, the sea, rain.
  ctx.fillStyle = '#2f6a7a'; ctx.fillRect(0, PY(GROUND) + 80, 192, 60);
  for (const [x, s] of [[24, 1.2], [160, 1.4], [58, 0.8]]) {
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 4, PY(GROUND) - 30 * s, 8, 30 * s);
    poly(ctx, [[x, PY(GROUND) - 200 * s], [x - 26 * s, PY(GROUND) - 24 * s], [x + 26 * s, PY(GROUND) - 24 * s]], '#245a3a', null);
  }
  ctx.strokeStyle = 'rgba(70,100,140,0.45)'; ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const x = r() * 192; const y = r() * PY(GROUND); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 22); ctx.stroke(); }
  // Desert: red mesas and a cactus.
  poly(ctx, [[200, PY(GROUND)], [214, PY(GROUND) - 110], [300, PY(GROUND) - 110], [318, PY(GROUND)]], '#c0623a', null);
  poly(ctx, [[320, PY(GROUND)], [330, PY(GROUND) - 70], [376, PY(GROUND) - 70], [384, PY(GROUND)]], '#d0784a', null);
  oval(ctx, 250, 130, 30, 30, '#ffd43b', null);
  // Plains: tall grass.
  ctx.strokeStyle = '#a89a3a'; ctx.lineWidth = 3;
  for (let i = 0; i < 60; i++) { const x = 384 + r() * 192; const y = PY(GROUND) + 10 + r() * 240; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 18); ctx.stroke(); }
  // Forests: round leafy trees.
  for (const [x, s] of [[600, 1.1], [745, 1.2], [700, 0.8]]) {
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 6, PY(GROUND) - 70 * s, 12, 70 * s);
    oval(ctx, x, PY(GROUND) - 100 * s, 44 * s, 50 * s, '#3f9a3a', null);
    oval(ctx, x - 20 * s, PY(GROUND) - 80 * s, 30 * s, 30 * s, '#4fae4a', null);
  }
  // Wetlands: palms and water.
  ctx.fillStyle = '#4aa8d8';
  for (const [x, y] of [[800, 520], [900, 600], [820, 650]]) oval(ctx, x, y, 40, 10, '#4aa8d8', null);
  for (const x of [790, 940]) {
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x, PY(GROUND)); ctx.quadraticCurveTo(x + 10, PY(GROUND) - 80, x - 4, PY(GROUND) - 150); ctx.stroke();
    ctx.strokeStyle = '#2f8a3e'; ctx.lineWidth = 8;
    for (const a of [-2.6, -2.0, -1.2, -0.5, 0.1]) { ctx.beginPath(); ctx.moveTo(x - 4, PY(GROUND) - 150); ctx.quadraticCurveTo(x - 4 + Math.cos(a) * 30, PY(GROUND) - 170 + Math.sin(a) * 10, x - 4 + Math.cos(a) * 55, PY(GROUND) - 150 + Math.sin(a) * -30 + 20); ctx.stroke(); }
  }
  // Dividers and names.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 1; i < 5; i++) ctx.fillRect(i * 192 - 2, 0, 4, h);
  REGIONS.forEach(([name, place], i) => {
    txt(ctx, name, 96 + i * 192, PY(160), { font: FONT(25), fill: '#ffffff', stroke: '#1e2a3a', lw: 6 });
    txt(ctx, place, 96 + i * 192, PY(140), { font: FONT(17, 600), fill: '#1e2a3a', stroke: 'rgba(255,255,255,0.8)', lw: 5 });
  });
}

const plankHouse = () => paint(180, 134, (ctx) => {
  poly(ctx, [[8, 54], [90, 18], [172, 54], [172, 128], [8, 128]], '#a0582e', '#1e2a3a', 4);
  ctx.strokeStyle = '#6b3a1a'; ctx.lineWidth = 3;
  for (let x = 24; x < 170; x += 16) { ctx.beginPath(); ctx.moveTo(x, x < 90 ? 54 - (x - 8) * 0.44 + 2 : 54 - (172 - x) * 0.44 + 2); ctx.lineTo(x, 126); ctx.stroke(); }
  poly(ctx, [[2, 56], [90, 12], [178, 56], [170, 60], [90, 22], [10, 60]], '#5a3418', '#1e2a3a', 3);
  oval(ctx, 90, 104, 13, 20, '#2a1a0a', '#1e2a3a', 3);
});

const pueblo = () => paint(184, 152, (ctx) => {
  const block = (x, y, w, h) => { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fillStyle = '#d9a066'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#1e2a3a'; ctx.stroke(); };
  block(8, 86, 168, 62); block(36, 44, 112, 44); block(70, 10, 52, 36);
  ctx.fillStyle = '#5a3418';
  for (const [x, y] of [[30, 112], [90, 116], [140, 108], [56, 62], [120, 62], [88, 24]]) ctx.fillRect(x, y, 14, x === 90 ? 30 : 16);
  for (const x of [44, 64, 84, 104, 124, 144]) oval(ctx, x, 40, 4, 4, '#6b4a2b', null);
  ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(154, 148); ctx.lineTo(166, 66); ctx.moveTo(170, 148); ctx.lineTo(180, 66); ctx.stroke();
  for (let y = 80; y < 148; y += 14) { ctx.beginPath(); ctx.moveTo(156 + (148 - y) * 0.0, y); ctx.lineTo(176, y); ctx.stroke(); }
});

const tipi = () => paint(150, 166, (ctx) => {
  ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 5;
  for (const x of [52, 66, 84, 100]) { ctx.beginPath(); ctx.moveTo(75, 30); ctx.lineTo(x, 2); ctx.stroke(); }
  poly(ctx, [[75, 26], [10, 160], [140, 160]], '#f1dfbc', '#1e2a3a', 4);
  ctx.strokeStyle = 'rgba(120,90,50,0.5)'; ctx.lineWidth = 2;
  for (const x of [44, 106]) { ctx.beginPath(); ctx.moveTo(75, 30); ctx.lineTo(x, 160); ctx.stroke(); }
  poly(ctx, [[75, 116], [58, 160], [92, 160]], '#7a5a3a', '#1e2a3a', 3);
  ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 3;
  for (const y of [60, 72]) { ctx.beginPath(); ctx.moveTo(72, y); ctx.lineTo(78, y); ctx.stroke(); }
});

const longhouse = () => paint(196, 116, (ctx) => {
  ctx.beginPath(); ctx.moveTo(8, 110); ctx.lineTo(8, 56); ctx.quadraticCurveTo(98, -10, 188, 56); ctx.lineTo(188, 110); ctx.closePath();
  ctx.fillStyle = '#8f7e62'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = '#6a5a42'; ctx.lineWidth = 3;
  for (let y = 30; y < 110; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(196, y); ctx.stroke(); }
  for (let x = 20; x < 196; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 110); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#2a1a0a'; ctx.fillRect(86, 70, 24, 40);
  ctx.fillStyle = '#3a3a3a'; ctx.fillRect(60, 22, 14, 8); ctx.fillRect(124, 22, 14, 8);
});

const chickee = () => paint(176, 156, (ctx) => {
  ctx.fillStyle = '#7a5a3a';
  for (const x of [22, 62, 114, 152]) ctx.fillRect(x - 5, 66, 10, 86);
  ctx.beginPath(); ctx.rect(12, 104, 152, 12); ctx.fillStyle = '#9a6a3a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
  poly(ctx, [[88, 6], [6, 72], [170, 72]], '#c2a74a', '#1e2a3a', 4);
  ctx.strokeStyle = '#8a7a2a'; ctx.lineWidth = 2;
  for (let i = 1; i < 9; i++) { ctx.beginPath(); ctx.moveTo(88, 8); ctx.lineTo(6 + i * 18, 72); ctx.stroke(); }
  ctx.strokeStyle = '#6a8a2a'; ctx.lineWidth = 3;
  for (let x = 8; x < 170; x += 10) { ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x + 2, 80); ctx.stroke(); }
});

// [sprite name, short name, painter, size, what it is, quiz clue]
const HOMES = [
  ['Plank house', 'PLANK HOUSE', plankHouse, 90, 'Nations of the rainy Northwest Coast split giant CEDAR trees into planks. Big plank houses kept many related families dry.',
    'Which home is built from planks split from giant cedar trees?'],
  ['Pueblo', 'PUEBLO', pueblo, 90, 'Pueblo peoples of the Southwest built with ADOBE: bricks of earth, water and straw dried in the sun. Thick walls stay cool by day.',
    'Which home has thick earth walls that stay cool in the hot desert?'],
  ['Tipi', 'TIPI', tipi, 90, 'Plains nations made TIPIS of wooden poles and bison hides. A tipi could be packed up fast and moved, to follow the bison herds.',
    'Which home could be packed up fast and moved, to follow the bison?'],
  ['Longhouse', 'LONGHOUSE', longhouse, 88, 'The Haudenosaunee of the Northeast forests built LONGHOUSES of young trees and elm bark. Several related families shared one.',
    'Which home is covered in elm bark, with room for several families?'],
  ['Chickee', 'CHICKEE', chickee, 90, 'The Seminole of Florida build CHICKEES: a floor raised above the wet ground, a palm-leaf roof, and open sides for the breeze.',
    'Which home has open sides and a raised floor, for a hot, wet land?'],
];
// The quiz asks in a different order from left to right.
const HOME_QUIZ = [3, 2, 5, 1, 4];

const homesForTheLand = {
  id: 'homes-that-fit-the-land', title: 'Homes That Fit the Land', kind: 'Quiz', grades: [3, 5], subject: 'History & Geography',
  blurb: 'Five traditional homes of Native American nations, from the rainy coast to the Florida wetlands. Click each one, then match the clues.',
  learn: 'Native American nations built homes that suited their land and climate, from materials close at hand: cedar plank houses, adobe pueblos, bison-hide tipis, bark longhouses and open-sided chickees.',
  backdrops: [{ name: 'Five Lands', paint: landsBackdrop }],
  variables: { seen: 0, mode: 0, target: 0, round: 0, score: 0, ready: 0 },
  monitors: [['score', 'normal', 214, 52]],
  sounds: ['tune-wonder', 'tada', 'hit', 'win'],
  sprites: HOMES.map(([name, , painter, size], i) => ({
    name, costumes: [['home', painter()]], x: RX(i), y: GROUND + 38, size, visible: false, variables: { visited: 0 }, sounds: ['pop'],
  })),
  scripts: {
    Stage: `
when flag clicked:
    set "seen" to 0
    set "mode" to 0
    set "score" to 0
    set "ready" to 0
    hide variable "score"
    start sound "tune-wonder"
    show caption "Native American nations built homes to fit their land and weather, using what grew or lived close by."
    broadcast "build" and wait
    show caption "Click each home to find out who built it, and how it suits its land!"
    set "mode" to 1
    wait until ((seen) = 5)
    wait 5 seconds
    set "mode" to 2
    show variable "score"
    set "round" to 0
    repeat 5:
        change "round" by 1
${ind(ifCases('round', HOME_QUIZ.map((k, i) => [i + 1, `set "target" to ${k}\nshow caption "Clue ${i + 1}: ${q(HOMES[k - 1][5])}"`])), 2)}
        set "ready" to 1
        wait until ((ready) = 0)
        wait 2.5 seconds
    start sound "win"
    show caption (join (join "You matched " (score)) " of 5! Today many Native nations still build these homes, to keep their traditions alive.")

when I receive "right":
    start sound "tada"
    change "score" by 1
${ind(ifCases('target', HOMES.map(([, short], i) => [i + 1, `show caption "Yes! It is the ${short}."`])), 1)}

when I receive "wrong":
    start sound "hit"
${ind(ifCases('target', HOMES.map(([, short], i) => [i + 1, `show caption "Not that one. The answer is the ${short}."`])), 1)}
`,
    ...Object.fromEntries(HOMES.map(([name, , , size, about], i) => [name, `
when flag clicked:
    hide
    set "visited" to 0

when I receive "build":
    wait ${i * 0.5} seconds
    set size to 10 %
    show
    start sound "pop"
    repeat 8:
        change size by ${(size - 10) / 8}

when this sprite clicked:
    if ((mode) = 1) then:
        start sound "pop"
        show caption "${q(about)}"
        if ((visited) = 0) then:
            set "visited" to 1
            change "seen" by 1
        repeat 2:
            change y by 10
            wait 0.1 seconds
            change y by -10
            wait 0.1 seconds
    if (((mode) = 2) and ((ready) = 1)) then:
        set "ready" to 0
        if ((target) = ${i + 1}) then:
            broadcast "right"
            repeat 3:
                set "brightness" effect to 40
                wait 0.12 seconds
                clear graphic effects
                wait 0.12 seconds
        else:
            broadcast "wrong"
`])),
  },
  picture: [[150]],
  check: [{ frames: 120 }, ...HOMES.flatMap(([name]) => [{ click: name }, { frames: 40 }]), { expect: { seen: 5 } }, { frames: 170 }, { expect: { mode: 2, target: 3 } },
    ...HOME_QUIZ.flatMap((k, i) => [{ click: HOMES[(i === 1 ? 0 : k - 1)][0] }, { frames: 100 }]),
    { expect: { score: 4, round: 5 } }],
};

// --- 8. The Punctuation Station --------------------------------------------------------------------

function stationBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#ffd6e7', '#fff3d6');
  // The station roof and its sign.
  poly(ctx, [[0, 0], [960, 0], [960, 70], [0, 70]], '#5c3d99', null);
  for (let x = 0; x < w; x += 60) poly(ctx, [[x, 70], [x + 30, 96], [x + 60, 70]], '#5c3d99', null);
  ctx.beginPath(); ctx.roundRect(250, 14, 460, 64, 14); ctx.fillStyle = '#ffe066'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
  txt(ctx, 'PUNCTUATION STATION', 480, 47, { font: FONT(34), fill: '#5c3d99' });
  // Pillars.
  ctx.fillStyle = '#8a6ac8';
  for (const x of [40, 920]) ctx.fillRect(x - 10, 80, 20, 300);
  // The rails.
  ctx.fillStyle = '#8a7a6a'; ctx.fillRect(0, PY(-22), w, 26);
  ctx.fillStyle = '#5a4a3a';
  for (let x = 0; x < w; x += 40) ctx.fillRect(x, PY(-22) - 6, 18, 38);
  ctx.fillStyle = '#c0c8d0'; ctx.fillRect(0, PY(-22) - 2, w, 6); ctx.fillRect(0, PY(-22) + 20, w, 6);
  // The platform.
  ctx.fillStyle = '#d8cbb8'; ctx.fillRect(0, PY(-36), w, h);
  ctx.fillStyle = '#ffd43b'; ctx.fillRect(0, PY(-36), w, 10);
}

const SENTENCES = [
  ['The train leaves at noon', '.'],
  ['Where is my ticket', '?'],
  ['Watch out, the doors are closing', '!'],
  ['Can I sit by the window', '?'],
  ['We are going to visit Grandma', '.'],
  ['Hooray, we made it on time', '!'],
  ['Do you have a snack for me', '?'],
  ['The station has a big clock', '.'],
];
const MARKS = [['.', 'period', 'TELLING', '#8ce99a'], ['?', 'question', 'ASKING', '#a5d8ff'], ['!', 'exclaim', 'STRONG FEELING', '#ffa8a8']];
const markOf = (m) => MARKS.findIndex(([c]) => c === m) + 1;

function carriage(text) {
  return paint(560, 150, (ctx) => {
    ctx.beginPath(); ctx.roundRect(6, 8, 548, 120, 16); ctx.fillStyle = '#4dabf7'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(20, 22, 520, 70, 10); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    // The sentence ends just before a dashed box for its mark, always in the same place.
    let px = 32;
    ctx.font = FONT(px);
    while (ctx.measureText(text).width > 450 && px > 18) { px -= 1; ctx.font = FONT(px); }
    txt(ctx, text, 484, 58, { font: ctx.font, align: 'right' });
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 3;
    ctx.strokeRect(492, 34, 36, 46); ctx.setLineDash([]);
    for (const x of [90, 470]) { oval(ctx, x, 132, 16, 16, '#343a40', '#1e2a3a', 3); oval(ctx, x, 132, 6, 6, '#adb5bd', null); }
  });
}

function markButton(mark, word, fill) {
  return paint(150, 104, (ctx) => {
    ctx.beginPath(); ctx.roundRect(4, 4, 142, 96, 18); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    if (mark === '.') oval(ctx, 75, 50, 9, 9, '#1e2a3a', null);
    else txt(ctx, mark, 75, 44, { font: FONT(64, 800) });
    txt(ctx, word, 75, 86, { font: FONT(word.length > 8 ? 15 : 19) });
  });
}

const punctuationStation = {
  id: 'punctuation-station', title: 'The Punctuation Station', kind: 'Game', grades: [3, 4], subject: 'Language Arts',
  blurb: 'Every train carries a sentence with no end mark. Is it telling, asking or shouting with feeling? Pick the right mark to send it on its way.',
  learn: 'End punctuation: a period ends a telling sentence (a statement), a question mark ends an asking sentence (a question), and an exclamation point ends a sentence said with strong feeling.',
  backdrops: [{ name: 'Station', paint: stationBackdrop }],
  variables: { train: 0, correct: 0, score: 0, tries: 0, ready: 0 },
  monitors: [['score', 'normal', 8, 8]],
  sounds: ['tune-upbeat', 'win'],
  sprites: [
    { name: 'Carriage', costumes: SENTENCES.map(([t], i) => [`s${i + 1}`, carriage(t)]), x: 20, y: 40, size: 110, visible: false, sounds: ['whoosh'] },
    { name: 'Engine', costumes: [['engine', emoji('🚂', 120)]], x: -190, y: 46, visible: false, size: 110, sounds: ['chime'] },
    { name: 'Mark', costumes: MARKS.map(([c, n]) => [n, paint(60, 80, (ctx) => (c === '.' ? oval(ctx, 30, 62, 8, 8, '#e8590c', null) : txt(ctx, c, 30, 42, { font: FONT(64, 800), fill: '#e8590c' })))]), x: 0, y: 0, visible: false },
    ...MARKS.map(([c, n, word, fill], i) => ({ name: `${n} button`, costumes: [['b', markButton(c, word, fill)]], x: -130 + i * 130, y: -48, sounds: ['click'] })),
    { name: 'Conductor', lib: 'toon-leo', use: ['idle', 'talk', 'cheer0', 'think'], x: 208, y: 108, size: 40, sounds: ['tada', 'hit'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "train" to 0
    set "score" to 0
    set "ready" to 0
    start sound "tune-upbeat"
    show caption "TELLING sentences end with a period. ASKING ones end with ? STRONG FEELING? Use ! Pick the mark."
    broadcast "next train"

when I receive "next train":
    change "train" by 1
    if ((train) > ${SENTENCES.length}) then:
        broadcast "all aboard"
        stop "this script"
${ind(ifCases('train', SENTENCES.map(([, m], i) => [i + 1, `set "correct" to ${markOf(m)}`])), 1)}
    set "tries" to 0
    broadcast "arrive" and wait
    set "ready" to 1

when I receive "chose":
    if ((tries) = 1) then:
        change "score" by 1
    broadcast "mark in" and wait
${ind(ifCases('correct', [[1, 'show caption "A period. This sentence TELLS us something. It is a statement."'], [2, 'show caption "A question mark. This sentence ASKS something. It is a question."'], [3, 'show caption "An exclamation point! This sentence shows STRONG FEELING."']]), 1)}
    wait 2.5 seconds
    broadcast "depart" and wait
    broadcast "next train"

when I receive "all aboard":
    start sound "win"
    show caption (join (join "All aboard! You got " (score)) " of 8 right first time. Every sentence starts with a capital and ends with a mark.")
`,
    Carriage: `
when flag clicked:
    hide

when I receive "arrive":
${ind(ifCases('train', SENTENCES.map((_, i) => [i + 1, `switch costume to "s${i + 1}"`])), 1)}
    go to x: 260 y: 40
    show
    start sound "whoosh"
    glide 1 secs to x: 20 y: 40

when I receive "depart":
    start sound "whoosh"
    glide 1 secs to x: -400 y: 40
    hide

when I receive "all aboard":
    hide
`,
    Engine: `
when flag clicked:
    hide

when I receive "arrive":
    go to x: 40 y: 46
    show
    glide 1 secs to x: -190 y: 46
    start sound "chime"

when I receive "depart":
    glide 1 secs to x: -280 y: 46
    hide
`,
    Mark: `
when flag clicked:
    hide

when I receive "mark in":
${ind(ifCases('correct', MARKS.map(([, n], i) => [i + 1, `switch costume to "${n}"`])), 1)}
    go to x: (-130 + (((correct) - 1) * 130)) y: -48
    show
    go to "front" layer
    # The empty box at the end of every sentence.
    glide 0.6 secs to x: 146 y: 50

when I receive "depart":
    glide 1 secs to x: -400 y: 50
    hide
`,
    ...Object.fromEntries(MARKS.map(([, n], i) => [`${n} button`, `
when this sprite clicked:
    if ((ready) = 1) then:
        start sound "click"
        change "tries" by 1
        repeat 2:
            change size by 10
            wait 0.05 seconds
            change size by -10
        if ((correct) = ${i + 1}) then:
            set "ready" to 0
            broadcast "good"
            broadcast "chose"
        else:
            broadcast "oops"
`])),
    Conductor: `
when flag clicked:
    switch costume to "idle"

when I receive "good":
    switch costume to "cheer0"
    start sound "tada"
    say "Yes!" for 1.5 seconds
    switch costume to "idle"

when I receive "oops":
    switch costume to "think"
    start sound "hit"
    say "Read it again!" for 1.5 seconds
    switch costume to "idle"

when I receive "all aboard":
    switch costume to "cheer0"
`,
  },
  picture: [[90]],
  check: [{ frames: 60 }, { expect: { train: 1, correct: 1 } },
    ...SENTENCES.flatMap(([, m], i) => [...(i === 2 ? [{ click: 'question button' }, { frames: 20 }] : []), { click: `${MARKS[markOf(m) - 1][1]} button` }, { frames: 190 }]),
    { expect: { score: 7, train: 9 } }],
};

// --- 9. Fill the Measure: note values --------------------------------------------------------------

const STAFF_Y = 20; // the bottom line of the staff (the note E); lines are 12 steps apart
const MEASURE_X = -150;
const BEAT_W = 80;
const NOTE_KINDS = [['Whole', 'whole', 4, 'WHOLE', '4 beats'], ['Half', 'half', 2, 'HALF', '2 beats'], ['Quarter', 'quarter', 1, 'QUARTER', '1 beat'], ['Eighth', 'eighth', 0.5, 'EIGHTH', '1/2 a beat']];
// The tune the notes climb and fall through: staff steps (0 = E on the bottom line) and their MIDI notes.
const TUNE = [2, 3, 4, 3, 2, 1, 0, 1];
const STEP_MIDI = [64, 65, 67, 69, 71];
const GOALS = [0, 3, 5, 1];

function musicBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#e7dcff', '#fff0f6');
  ctx.beginPath(); ctx.roundRect(PX(-232), PY(118), 932, 220, 20); ctx.fillStyle = '#fffdf7'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#5c3d99'; ctx.stroke();
  // The five lines of the staff.
  ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(PX(-222), PY(STAFF_Y + i * 12)); ctx.lineTo(PX(182), PY(STAFF_Y + i * 12)); ctx.stroke(); }
  // Bar lines: the start and end of the measure.
  for (const x of [-222, MEASURE_X - 12, MEASURE_X + 4 * BEAT_W + 12]) { ctx.lineWidth = x === -222 ? 3 : 5; ctx.beginPath(); ctx.moveTo(PX(x), PY(STAFF_Y + 48)); ctx.lineTo(PX(x), PY(STAFF_Y)); ctx.stroke(); }
  // The time signature: 4 beats in a measure, and a quarter note gets one beat.
  txt(ctx, '4', PX(-190), PY(STAFF_Y + 36), { font: FONT(50, 800) });
  txt(ctx, '4', PX(-190), PY(STAFF_Y + 12), { font: FONT(50, 800) });
  txt(ctx, 'TIME', PX(-190), PY(STAFF_Y + 64), { font: FONT(18), fill: '#5c3d99' });
  // The beats, counted under the staff.
  for (let b = 0; b < 4; b++) {
    txt(ctx, `beat ${b + 1}`, PX(MEASURE_X + b * BEAT_W + 30), PY(STAFF_Y - 22), { font: FONT(20), fill: '#5c3d99' });
    ctx.strokeStyle = 'rgba(92,61,153,0.25)'; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(PX(MEASURE_X + b * BEAT_W - 8), PY(STAFF_Y + 60)); ctx.lineTo(PX(MEASURE_X + b * BEAT_W - 8), PY(STAFF_Y - 12)); ctx.stroke(); ctx.setLineDash([]);
  }
}

// A note, with its head at the middle of the picture so it sits on the staff where it is put.
function notePicture(kind, scale = 1) {
  return paint(80 * scale, 150 * scale, (ctx) => {
    ctx.scale(scale, scale);
    const open = kind === 'whole' || kind === 'half';
    oval(ctx, 40, 75, 13, 10, open ? '#ffffff' : '#1e2a3a', '#1e2a3a', open ? 5 : 3, -0.35);
    if (kind === 'whole') return;
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(52, 71); ctx.lineTo(52, 16); ctx.stroke();
    if (kind === 'eighth') { ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(52, 16); ctx.quadraticCurveTo(58, 34, 72, 44); ctx.quadraticCurveTo(76, 54, 70, 62); ctx.stroke(); }
  });
}

function noteButton(kind, word, beats, fill) {
  return paint(176, 112, (ctx) => {
    ctx.beginPath(); ctx.roundRect(4, 4, 168, 104, 16); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    const [, , draw] = notePicture(kind, 0.62);
    ctx.save(); ctx.translate(10, 10); draw(ctx); ctx.restore();
    txt(ctx, word, 108, 40, { font: FONT(word.length > 6 ? 21 : 24) });
    txt(ctx, beats, 108, 74, { font: FONT(19, 600) });
  });
}

const fillTheMeasure = {
  id: 'fill-the-measure', title: 'Fill the Measure: Note Values', kind: 'Game', grades: [3, 5], subject: 'Art & Music',
  blurb: 'Whole, half, quarter and eighth notes: click them onto the staff to fill a measure with exactly 4 beats, then hear it play.',
  learn: 'Note values in 4/4 time: a measure holds 4 beats; a whole note lasts 4 beats, a half note 2, a quarter note 1 and an eighth note half a beat. Different notes can add up to the same 4 beats.',
  backdrops: [{ name: 'Music Room', paint: musicBackdrop }],
  variables: { beats: 0, notes: 0, adding: 0, round: 0, goal: 0, busy: 1, k: 0, playing: 0, d1: 0, d2: 0, d3: 0, d4: 0, d5: 0, d6: 0, d7: 0, d8: 0 },
  monitors: [['beats', 'normal', 8, 8], ['notes', 'normal', 8, 36]],
  sounds: ['tada', 'win'],
  sprites: [
    { name: 'Note', costumes: NOTE_KINDS.map(([, k]) => [k, notePicture(k)]), x: 0, y: STAFF_Y, visible: false, variables: { idx: 0, isClone: 0 } },
    ...NOTE_KINDS.map(([name, kind, , word, beats], i) => ({ name, costumes: [['b', noteButton(kind, word, beats, ['#ffd8a8', '#ffe066', '#b2f2bb', '#a5d8ff'][i])]], x: -170 + i * 113, y: -50, sounds: ['click'] })),
    { name: 'Play', costumes: [['b', label('PLAY', '#ffe066', '#1e2a3a', 22)]], x: 70, y: 152, sounds: ['click'] },
    { name: 'Clear', costumes: [['b', label('CLEAR', '#ffffff', '#1e2a3a', 22)]], x: 150, y: 152, sounds: ['whoosh'] },
    { name: 'Teacher', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: 212, y: 52, size: 38, sounds: ['hit'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "busy" to 1
    set "round" to 0
    broadcast "clear" and wait
    set instrument to "piano"
    show caption "A 4/4 measure holds 4 BEATS. Listen: quarter + quarter + half = 1 + 1 + 2 = 4 beats."
    wait 1.5 seconds
${[1, 1, 2].map((d) => `    set "adding" to ${d}\n    broadcast "add" and wait\n    wait 0.6 seconds`).join('\n')}
    wait 3 seconds
    broadcast "clear" and wait
    set "round" to 1
    broadcast "challenge"

when I receive "challenge":
${ind(ifCases('round', GOALS.map((g, i) => [i + 1, `set "goal" to ${g}\nshow caption "${[
    'Challenge 1: fill the measure with 4 beats, any way you like. Click the note buttons!',
    'Challenge 2: make 4 beats with exactly 3 notes.',
    'Challenge 3: make 4 beats with exactly 5 notes. (Eighth notes help!)',
    'Challenge 4: make 4 beats with just ONE note.',
  ][i]}"`])), 1)}
    set "busy" to 0

when I receive "add":
    if (((beats) + (adding)) > 4) then:
        broadcast "too many"
        show caption (join (join "That would make " ((beats) + (adding))) " beats, but a 4/4 measure holds only 4! Try a shorter note, or CLEAR.")
        stop "this script"
    change "notes" by 1
${ind(ifCases('notes', [1, 2, 3, 4, 5, 6, 7, 8].map((k) => [k, `set "d${k}" to (adding)`])), 1)}
    broadcast "place note" and wait
    change "beats" by (adding)
    if ((beats) = 4) then:
        broadcast "measure full"

when I receive "measure full":
    set "busy" to 1
    broadcast "play" and wait
    if ((round) = 0) then:
        stop "this script"
    if (((goal) = 0) or ((notes) = (goal))) then:
        start sound "tada"
        show caption (join (join "Yes! " (notes)) " notes that add up to exactly 4 beats.")
        wait 2.5 seconds
        change "round" by 1
        broadcast "clear" and wait
        if ((round) > ${GOALS.length}) then:
            start sound "win"
            show caption "You did it! A whole note is 4 beats, a half note 2, a quarter note 1 and an eighth note half a beat."
            set "busy" to 0
            set "goal" to 0
        else:
            broadcast "challenge"
    else:
        show caption (join (join "That's 4 beats with " (notes)) (join " notes. This time use exactly " (join (goal) " notes. Click CLEAR.")))
        set "busy" to 0

when I receive "play":
    set "k" to 0
    repeat (notes):
        change "k" by 1
        set "playing" to (k)
        broadcast "glow"
        # 120 beats a minute, so one beat lasts half a second.
${ind(ifCases('k', TUNE.map((st, i) => [i + 1, `play note ${STEP_MIDI[st]} for ((d${i + 1}) * 0.5) beats`])), 2)}
    set "playing" to 0

when I receive "clear":
    set "beats" to 0
    set "notes" to 0
${[1, 2, 3, 4, 5, 6, 7, 8].map((k) => `    set "d${k}" to 0`).join('\n')}
`,
    Note: `
when flag clicked:
    hide
    set "isClone" to 0

when I receive "place note":
    if ((isClone) = 0) then:
        set "idx" to (notes)
${ind(ifCases('adding', NOTE_KINDS.map(([, kind, d]) => [d, `switch costume to "${kind}"`])), 2)}
${ind(ifCases('notes', TUNE.map((st, i) => [i + 1, `go to x: (${MEASURE_X + 12} + ((beats) * ${BEAT_W})) y: ${STAFF_Y + st * 6}`])), 2)}
        create clone of "myself"

when I start as a clone:
    set "isClone" to 1
    set size to 40 %
    show
    repeat 6:
        change size by 10

when I receive "glow":
    if ((idx) = (playing)) then:
        set "color" effect to 120
        repeat 4:
            change y by 3
            wait 0.05 seconds
            change y by -3
            wait 0.05 seconds
        clear graphic effects

when I receive "clear":
    delete this clone
`,
    ...Object.fromEntries(NOTE_KINDS.map(([name, , d]) => [name, `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "click"
        set "adding" to ${d}
        broadcast "add"
`])),
    Play: `
when this sprite clicked:
    if (((busy) = 0) and ((notes) > 0)) then:
        start sound "click"
        set "busy" to 1
        broadcast "play" and wait
        set "busy" to 0
`,
    Clear: `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "whoosh"
        broadcast "clear"
`,
    Teacher: `
when flag clicked:
    switch costume to "talk"
    say "Count the beats!" for 3 seconds
    switch costume to "idle"

when I receive "too many":
    switch costume to "think"
    start sound "hit"
    say "Too many beats!" for 2 seconds
    switch costume to "idle"

when I receive "measure full":
    switch costume to "cheer0"
    wait 2 seconds
    switch costume to "idle"
`,
  },
  picture: [[110]],
  check: [{ frames: 300 }, { expect: { round: 1, beats: 0, busy: 0 } },
    ...['Quarter', 'Quarter', 'Quarter', 'Quarter'].flatMap((n) => [{ click: n }, { frames: 8 }]), { expect: { beats: 4 } }, { frames: 160 }, { expect: { round: 2, beats: 0 } },
    ...['Half', 'Quarter', 'Quarter'].flatMap((n) => [{ click: n }, { frames: 8 }]), { frames: 160 }, { expect: { round: 3 } },
    ...['Half', 'Half'].flatMap((n) => [{ click: n }, { frames: 8 }]), { frames: 90 }, { expect: { round: 3, notes: 2, beats: 4 } }, { click: 'Clear' }, { frames: 10 },
    ...['Quarter', 'Quarter', 'Quarter', 'Eighth', 'Eighth'].flatMap((n) => [{ click: n }, { frames: 8 }]), { frames: 160 }, { expect: { round: 4 } },
    { click: 'Half' }, { frames: 8 }, { click: 'Whole' }, { frames: 30 }, { expect: { beats: 2, notes: 1 } }, { click: 'Clear' }, { frames: 10 },
    { click: 'Whole' }, { frames: 200 }, { expect: { round: 5 } }],
};

// --- 10. The Sandwich Robot: step by step ------------------------------------------------------------

const STEPS = ['Get two slices of bread', 'Open the jam jar', 'Spread jam on one slice', 'Put the other slice on top', 'Cut the sandwich in half'];
// Where each card waits at the start: a muddled order, so the student has to sort them.
const CARD_HOME = [3, 5, 1, 4, 2];
const ROW_Y = (r) => 118 - (r - 1) * 40;
const CARD_X = -176;
const SLOT_X = -50;

function workshopBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#dff3ff', '#f5fbff');
  // The two columns: the jumbled steps, and the robot's program.
  for (const [x, title, fill] of [[CARD_X, 'STEPS', '#fff4e6'], [SLOT_X, 'PROGRAM', '#ebfbee']]) {
    ctx.beginPath(); ctx.roundRect(PX(x - 62), PY(160), 248, 450, 16); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    txt(ctx, title, PX(x), PY(146), { font: FONT(26), fill: '#1e2a3a' });
  }
  // Numbered slots in the program.
  ctx.setLineDash([8, 6]); ctx.strokeStyle = '#8ce99a'; ctx.lineWidth = 3;
  for (let r = 1; r <= 5; r++) {
    ctx.strokeRect(PX(SLOT_X - 57), PY(ROW_Y(r) + 18), 228, 72);
    txt(ctx, String(r), PX(SLOT_X - 50), PY(ROW_Y(r)), { font: FONT(22), fill: '#2b8a3e' });
  }
  ctx.setLineDash([]);
  // The kitchen table on the right.
  ctx.fillStyle = '#c98a5a'; ctx.fillRect(PX(30), PY(8), w - PX(30), 40);
  ctx.fillStyle = '#a86a3a'; ctx.fillRect(PX(30), PY(8) + 40, w - PX(30), 14);
}

function stepCard(text) {
  // Two short lines, big enough for a young reader.
  const words = text.split(' ');
  const cut = Math.ceil(words.length / 2);
  const lines = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
  return paint(228, 70, (ctx) => {
    ctx.beginPath(); ctx.roundRect(4, 4, 220, 62, 10); ctx.fillStyle = '#ffd43b'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    txt(ctx, lines[0], 114, 23, { font: FONT(22) });
    txt(ctx, lines[1], 114, 48, { font: FONT(22) });
  });
}

const slice = (ctx, x, y, jam) => {
  ctx.beginPath(); ctx.moveTo(x, y + 60); ctx.lineTo(x, y + 18); ctx.bezierCurveTo(x - 8, y - 4, x + 24, y - 6, x + 36, y); ctx.bezierCurveTo(x + 48, y - 6, x + 80, y - 4, x + 72, y + 18); ctx.lineTo(x + 72, y + 60); ctx.closePath();
  ctx.fillStyle = '#c8873a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#5a3418'; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x + 8, y + 12, 56, 42, 8); ctx.fillStyle = jam ? '#d6336c' : '#fff1d0'; ctx.fill();
};

function plate(kind) {
  return paint(220, 120, (ctx) => {
    oval(ctx, 110, 92, 104, 24, '#ffffff', '#8a9aaa', 4);
    oval(ctx, 110, 92, 76, 15, '#eef2f6', null);
    if (kind === 'bread') { slice(ctx, 30, 24, false); slice(ctx, 118, 24, false); }
    if (kind === 'jam') { slice(ctx, 30, 24, true); slice(ctx, 118, 24, false); }
    if (kind === 'mess') { oval(ctx, 110, 90, 50, 10, '#d6336c', null); }
    if (kind === 'empty sandwich' || kind === 'sandwich') {
      slice(ctx, 74, 30, kind === 'sandwich');
      ctx.globalAlpha = 1; slice(ctx, 70, 22, false);
      if (kind === 'sandwich') { ctx.fillStyle = '#d6336c'; ctx.fillRect(70, 80, 76, 6); }
    }
    if (kind === 'cut') {
      poly(ctx, [[44, 86], [104, 86], [44, 28]], '#c8873a', '#5a3418', 3);
      poly(ctx, [[116, 28], [176, 28], [176, 86]], '#c8873a', '#5a3418', 3);
      ctx.fillStyle = '#d6336c'; ctx.fillRect(46, 80, 56, 5); ctx.fillRect(122, 30, 52, 5);
    }
    if (kind === 'cut empty') {
      oval(ctx, 110, 90, 60, 6, '#cccccc', null);
      ctx.strokeStyle = '#888'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(60, 70); ctx.lineTo(160, 100); ctx.stroke();
    }
  });
}

function jar(open) {
  return paint(90, 120, (ctx) => {
    ctx.beginPath(); ctx.roundRect(12, 34, 66, 80, 12); ctx.fillStyle = '#d6336c'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(22, 60, 46, 30, 6); ctx.fillStyle = '#ffffff'; ctx.fill();
    txt(ctx, 'JAM', 45, 76, { font: FONT(16), fill: '#d6336c' });
    if (open) { poly(ctx, [[54, 4], [86, 12], [82, 24], [50, 16]], '#f59f00', '#1e2a3a', 3); }
    else { ctx.beginPath(); ctx.roundRect(8, 18, 74, 20, 6); ctx.fillStyle = '#f59f00'; ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); }
  });
}

const BUGS = {
  nobread: 'BUG! There is no bread yet, so I spread the jam on the plate!',
  shut: 'BUG! The jar is still shut. I cannot reach the jam!',
  nobread2: 'BUG! There is no bread yet. I cannot put a slice on top!',
  nojam: 'BUG! I put the slice on top, but there is no jam inside!',
  notop: 'BUG! The sandwich is not finished. I cut it too soon!',
};

const sandwichRobot = {
  id: 'sandwich-robot', title: 'The Sandwich Robot: Step by Step', kind: 'Game', grades: [3, 4], subject: 'Coding',
  blurb: 'Robo can make a jam sandwich, but it does EXACTLY what you say, in EXACTLY that order. Put the steps in order and press RUN.',
  learn: 'An algorithm is a list of steps in order. A computer follows the steps exactly, so the order matters, and a missing or swapped step is a bug. Test, find the bug, fix it, and run again.',
  backdrops: [{ name: 'Workshop', paint: workshopBackdrop }],
  variables: { count: 0, s1: 0, s2: 0, s3: 0, s4: 0, s5: 0, i: 0, c: 0, running: 0, bread: 0, open: 0, jam: 0, top: 0, cut: 0, bug: 0, bugs: 0, made: 0 },
  monitors: [['bugs', 'normal', 290, 8], ['made', 'normal', 370, 8]],
  sounds: ['tune-playful', 'win', 'hit'],
  sprites: [
    ...STEPS.map((t, k) => ({ name: `Card ${k + 1}`, costumes: [['card', stepCard(t)]], x: CARD_X, y: ROW_Y(CARD_HOME[k]), variables: { used: 0 }, sounds: ['click'] })),
    { name: 'Run', costumes: [['b', label('RUN', '#8ce99a', '#1e2a3a', 30)]], x: 85, y: -38, sounds: ['click'] },
    { name: 'Reset', costumes: [['b', label('RESET', '#ffffff', '#1e2a3a', 26)]], x: 180, y: -38, sounds: ['whoosh'] },
    { name: 'Plate', costumes: ['empty', 'bread', 'jam', 'empty sandwich', 'sandwich', 'cut', 'mess', 'cut empty'].map((k) => [k, plate(k)]), x: 118, y: 24, size: 90 },
    { name: 'Jar', costumes: [['shut', jar(false)], ['open', jar(true)]], x: 46, y: 30, size: 80 },
    { name: 'Robo', lib: 'toon-robo', use: ['idle', 'talk', 'cheer0', 'think', 'hurt'], x: 210, y: 50, size: 55, sounds: ['beep', 'tada', 'hit'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "bugs" to 0
    set "made" to 0
    start sound "tune-playful"
    broadcast "reset"
    show caption "Click the steps in the order Robo should do them. They go into Robo's PROGRAM. Then press RUN!"

when I receive "reset":
    set "count" to 0
    set "running" to 0
${[1, 2, 3, 4, 5].map((k) => `    set "s${k}" to 0`).join('\n')}
    broadcast "fresh table"

when I receive "fresh table":
    set "bread" to 0
    set "open" to 0
    set "jam" to 0
    set "top" to 0
    set "cut" to 0
    set "bug" to 0

when I receive "run":
    if (((running) = 1) or ((count) = 0)) then:
        stop "this script"
    set "running" to 1
    broadcast "fresh table" and wait
    set "i" to 0
    repeat (count):
        if ((bug) = 0) then:
            change "i" by 1
${ind(ifCases('i', [1, 2, 3, 4, 5].map((k) => [k, `set "c" to (s${k})`])), 3)}
            broadcast "do step" and wait
    if ((bug) = 0) then:
        if ((cut) = 1) then:
            change "made" by 1
            broadcast "success"
            show caption "A perfect sandwich! Every step was there, in the right order. That is a working ALGORITHM."
        else:
            change "bugs" by 1
            broadcast "oops"
            show caption "Robo did every step, but the sandwich is not finished. Steps are MISSING! Add them and RUN again."
    else:
        change "bugs" by 1
        wait 3.5 seconds
        show caption "Find the bug: which step came too soon? Click RESET, put the steps in a new order, and RUN again."
    set "running" to 0

when I receive "do step":
    # Robo checks it CAN do a step before doing it, like a real program checking its inputs.
${ind(ifCases('c', [
    [1, 'set "bread" to 1\nbroadcast "show bread"'],
    [2, 'set "open" to 1\nbroadcast "open jar"'],
    [3, `if ((bread) = 0) then:\n    set "bug" to 1\n    broadcast "bug no bread"\nelse:\n    if ((open) = 0) then:\n        set "bug" to 1\n        broadcast "bug shut"\n    else:\n        set "jam" to 1\n        broadcast "show jam"`],
    [4, `if ((bread) = 0) then:\n    set "bug" to 1\n    broadcast "bug no bread 2"\nelse:\n    set "top" to 1\n    if ((jam) = 0) then:\n        set "bug" to 1\n        broadcast "bug no jam"\n    else:\n        broadcast "show sandwich"`],
    [5, `if ((top) = 0) then:\n    set "bug" to 1\n    broadcast "bug no top"\nelse:\n    set "cut" to 1\n    broadcast "show cut"`],
  ]), 1)}
    wait 1.2 seconds
`,
    ...Object.fromEntries(STEPS.map((t, k) => [`Card ${k + 1}`, `
when I receive "reset":
    set "used" to 0
    glide 0.3 secs to x: ${CARD_X} y: ${ROW_Y(CARD_HOME[k])}

when this sprite clicked:
    if (((used) = 0) and ((running) = 0)) then:
        set "used" to 1
        start sound "click"
        change "count" by 1
${ind(ifCases('count', [1, 2, 3, 4, 5].map((r) => [r, `set "s${r}" to ${k + 1}\nglide 0.3 secs to x: ${SLOT_X} y: ${ROW_Y(r)}`])), 2)}

when I receive "do step":
    if ((c) = ${k + 1}) then:
        repeat 2:
            set "brightness" effect to 40
            wait 0.15 seconds
            clear graphic effects
            wait 0.15 seconds
`])),
    Run: `
when this sprite clicked:
    if ((running) = 0) then:
        start sound "click"
        broadcast "run"
`,
    Reset: `
when this sprite clicked:
    if ((running) = 0) then:
        start sound "whoosh"
        broadcast "reset"
`,
    Plate: `
when I receive "fresh table":
    switch costume to "empty"
when I receive "show bread":
    switch costume to "bread"
when I receive "show jam":
    switch costume to "jam"
when I receive "bug no bread":
    switch costume to "mess"
when I receive "bug no jam":
    switch costume to "empty sandwich"
when I receive "show sandwich":
    switch costume to "sandwich"
when I receive "show cut":
    switch costume to "cut"
when I receive "bug no top":
    if ((bread) = 1) then:
        switch costume to "cut"
    else:
        switch costume to "cut empty"
`,
    Jar: `
when I receive "fresh table":
    switch costume to "shut"
when I receive "open jar":
    switch costume to "open"
`,
    Robo: `
when flag clicked:
    switch costume to "talk"
    say "I do EXACTLY what my program says!" for 4 seconds
    switch costume to "idle"

when I receive "do step":
    switch costume to "talk"
    say (join "Step " (i))
${ind(ifCases('c', STEPS.map((t, k) => [k + 1, `show caption (join (join "Step " (i)) ": ${t}.")`])), 1)}
    start sound "beep"

${Object.entries({ 'bug no bread': BUGS.nobread, 'bug shut': BUGS.shut, 'bug no bread 2': BUGS.nobread2, 'bug no jam': BUGS.nojam, 'bug no top': BUGS.notop }).map(([m, text]) => `when I receive "${m}":
    switch costume to "hurt"
    start sound "hit"
    say "BUG!"
    show caption "${text}"
    wait 3 seconds
    say ""
    switch costume to "idle"`).join('\n\n')}

when I receive "success":
    switch costume to "cheer0"
    start sound "tada"
    say "Lunch is served!" for 3 seconds
    switch costume to "idle"

when I receive "oops":
    switch costume to "think"
    say "Hmm, is that it?" for 3 seconds
    switch costume to "idle"
`,
  },
  picture: [[90]],
  check: [{ frames: 40 }, { click: 'Card 3' }, { frames: 15 }, { click: 'Card 1' }, { frames: 15 }, { expect: { count: 2, s1: 3, s2: 1 } }, { click: 'Run' }, { frames: 200 },
    { expect: { bugs: 1, bug: 1, running: 0 } }, { click: 'Reset' }, { frames: 20 },
    ...[1, 2, 3, 4, 5].flatMap((k) => [{ click: `Card ${k}` }, { frames: 15 }]), { click: 'Run' }, { frames: 330 }, { expect: { made: 1, bugs: 1, cut: 1 } }],
};

export default [
  seedToFruit,
  buildABug,
  undoIt,
  shadowClock,
  factFamilies,
  mirrorMirror,
  homesForTheLand,
  punctuationStation,
  fillTheMeasure,
  sandwichRobot,
];
