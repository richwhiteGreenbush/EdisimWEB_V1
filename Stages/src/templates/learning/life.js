// Learning projects: life. Written with ./kit.js; see featured.js for worked examples.
// Ids are PERSISTED in links (?project=<id>), so they are only ever added.
import { emoji, label, circle, rect, paint } from './kit.js';

// --- shared painting ------------------------------------------------------------------------------

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

function blob(ctx, pts, fill, stroke = '#1e2a3a', lw = 5) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function rng(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

function text(ctx, s, x, y, px, fill = '#1e2a3a', align = 'center', weight = 700) {
  ctx.font = `${weight} ${px}px "Fredoka", "Nunito", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

function cloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [dx, dy, r] of [[0, 0, 30], [32, -12, 34], [66, 0, 28], [34, 12, 30]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
}

// =====================================================================================================
// 1. What Does Each Plant Part Do? (grades 3-5, Quiz)
// =====================================================================================================

function gardenBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 400, ['#7cc8ff', '#d6f0ff']);
  ctx.fillRect(0, 0, w, 400);
  // The Sun, with rays.
  ctx.strokeStyle = '#ffcf3a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(110 + Math.cos(a) * 62, 100 + Math.sin(a) * 62); ctx.lineTo(110 + Math.cos(a) * 88, 100 + Math.sin(a) * 88); ctx.stroke();
  }
  ctx.fillStyle = '#ffd94a'; ctx.beginPath(); ctx.arc(110, 100, 50, 0, Math.PI * 2); ctx.fill();
  cloud(ctx, 640, 80, 1.2); cloud(ctx, 300, 150, 0.8);
  // Soil, cut open so the roots show.
  ctx.fillStyle = grad(ctx, 0, 400, 0, 720, ['#9a6a3c', '#6e4524']);
  ctx.fillRect(0, 400, w, 320);
  const r = rng(11);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(60,35,15,0.35)' : 'rgba(200,160,110,0.35)';
    ctx.beginPath(); ctx.ellipse(r() * w, 430 + r() * 280, 4 + r() * 10, 3 + r() * 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // A worm, for fun.
  ctx.strokeStyle = '#e88a9a'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(740, 560); ctx.bezierCurveTo(770, 530, 800, 590, 830, 555); ctx.stroke();
  // Grass along the top of the soil.
  ctx.fillStyle = '#4fb24f'; ctx.fillRect(0, 392, w, 18);
  ctx.strokeStyle = '#3d9a3d'; ctx.lineWidth = 4;
  for (let x = 6; x < w; x += 14) { ctx.beginPath(); ctx.moveTo(x, 396); ctx.lineTo(x + 5, 380 - (x % 3) * 4); ctx.stroke(); }
  // A garden fence far off.
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c9d6e0'; ctx.lineWidth = 2;
  for (let x = 600; x < w; x += 40) { ctx.fillRect(x, 300, 22, 92); ctx.strokeRect(x, 300, 22, 92); }
  ctx.fillRect(600, 320, 360, 12); ctx.fillRect(600, 360, 360, 12);
}

function rootsPainter() {
  return paint(300, 170, (ctx) => {
    ctx.strokeStyle = '#f0d9a8'; ctx.lineCap = 'round';
    const roots = [[150, 0, 150, 160, 13], [150, 10, 60, 130, 9], [150, 10, 240, 135, 9], [150, 30, 25, 70, 6], [150, 30, 275, 75, 6],
      [110, 70, 95, 150, 5], [190, 70, 210, 155, 5], [150, 90, 120, 165, 4], [150, 90, 180, 165, 4]];
    for (const [x0, y0, x1, y1, lw] of roots) {
      ctx.lineWidth = lw + 4; ctx.strokeStyle = '#7a5a2e';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 12, (y0 + y1) / 2, x1, y1); ctx.stroke();
      ctx.lineWidth = lw; ctx.strokeStyle = '#f0d9a8';
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 12, (y0 + y1) / 2, x1, y1); ctx.stroke();
    }
  });
}

function stemPainter() {
  return paint(40, 270, (ctx) => {
    ctx.fillStyle = grad(ctx, 0, 0, 40, 0, ['#3c9a3c', '#6fd46f', '#3c9a3c']);
    ctx.strokeStyle = '#1f5a1f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(8, 2, 24, 266, 10); ctx.fill(); ctx.stroke();
  });
}

function leavesPainter() {
  return paint(320, 150, (ctx) => {
    const leaf = (cx, cy, dir, rot) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      ctx.fillStyle = grad(ctx, 0, -30, 0, 30, ['#5fd35f', '#2f9a3a']);
      ctx.strokeStyle = '#1f5a1f'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(dir * 60, -48, dir * 135, 0); ctx.quadraticCurveTo(dir * 60, 48, 0, 0);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#bff2a8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(4 * dir, 0); ctx.lineTo(dir * 125, 0); ctx.stroke();
      for (let i = 1; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(dir * i * 26, 0); ctx.lineTo(dir * (i * 26 + 16), -16); ctx.moveTo(dir * i * 26, 0); ctx.lineTo(dir * (i * 26 + 16), 16); ctx.stroke();
      }
      ctx.restore();
    };
    leaf(150, 95, -1, 0.25);
    leaf(170, 50, 1, -0.25);
  });
}

function flowerPainter() {
  return paint(170, 170, (ctx) => {
    ctx.save(); ctx.translate(85, 85);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.fillStyle = '#ff6fa8'; ctx.strokeStyle = '#a3245a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, -44, 24, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#b07a00';
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e09a00';
    for (let i = 0; i < 10; i++) { const a = i * 0.63; ctx.beginPath(); ctx.arc(Math.cos(a) * 13, Math.sin(a) * 13, 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  });
}

function seedsPainter() {
  return paint(150, 120, (ctx) => {
    // One seed has sprouted: a root down, a shoot up with two seed leaves.
    ctx.strokeStyle = '#f0d9a8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(100, 78); ctx.quadraticCurveTo(108, 98, 98, 116); ctx.stroke();
    ctx.strokeStyle = '#3c9a3c'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(100, 72); ctx.quadraticCurveTo(96, 40, 104, 22); ctx.stroke();
    ctx.fillStyle = '#5fd35f'; ctx.strokeStyle = '#1f5a1f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(88, 18, 16, 8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(120, 18, 16, 8, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const seed = (x, y, rot) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = '#4a3a2a'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(-4, 12); ctx.moveTo(4, -12); ctx.lineTo(4, 12); ctx.stroke();
      ctx.restore();
    };
    seed(30, 82, 0.6); seed(58, 92, -0.3); seed(100, 76, 1.4);
  });
}

const PLANT_PARTS = [
  ['Roots', 'ROOTS hold the plant in the ground and soak up water and minerals from the soil.'],
  ['Stem', 'The STEM holds the plant up. Tiny tubes inside it carry water up to the leaves, and food from the leaves to the rest of the plant.'],
  ['Leaves', 'LEAVES make the plant\'s food. They use sunlight, water and carbon dioxide from the air to make sugar, and give off oxygen. This is PHOTOSYNTHESIS.'],
  ['Flower', 'The FLOWER makes the seeds. Its bright colour and scent bring bees, which carry pollen from flower to flower.'],
  ['Seeds', 'SEEDS hold a tiny baby plant and a store of food. With water and warmth, a seed sprouts and grows into a new plant.'],
];

const PLANT_QUIZ = [
  ['Leaves', 'Click the part that makes food using sunlight.'],
  ['Roots', 'Click the part that soaks up water from the soil.'],
  ['Flower', 'Click the part that bees visit, which makes the seeds.'],
  ['Stem', 'Click the part that carries water up to the leaves.'],
  ['Seeds', 'Click the part that can grow into a whole new plant.'],
];

function plantPartScript(name, job) {
  return `
when flag clicked:
    set "seen" to 0
    clear graphic effects

when this sprite clicked:
    start sound "pop"
    repeat 2:
        change "brightness" effect by 25
        wait 0.08 seconds
    clear graphic effects
    if ((quiz) = 0) then:
        broadcast "label ${name}"
        if ((seen) = 0) then:
            set "seen" to 1
            change "found" by 1
        show caption "${job}"
    else:
        if ((answered) = 0) then:
            if ((want) = "${name}") then:
                change "score" by 1
                broadcast "right" and wait
            else:
                broadcast "wrong" and wait
            set "answered" to 1
`;
}

function plantLabelScript(name) {
  return `
when flag clicked:
    hide

when I receive "label ${name}":
    show
    set size to 60 %
    repeat 4:
        change size by 10
`;
}

const plantParts = {
  id: 'plant-parts', title: 'What Does Each Plant Part Do?', kind: 'Quiz', grades: [3, 5], subject: 'Life Science',
  blurb: 'Click the roots, stem, leaves, flower and seeds to learn each one\'s job, then help the bee with a quiz.',
  learn: 'The five main parts of a flowering plant and the job of each: roots take in water, the stem carries it, leaves make food by photosynthesis, flowers make seeds, and seeds grow into new plants.',
  backdrops: [{ name: 'Garden', paint: gardenBackdrop }],
  variables: { found: 0, score: 0, quiz: 0, answered: 0, want: '' },
  monitors: [['found', 'normal', 330, 8], ['score', 'normal', 400, 8]],
  sounds: ['tune-playful'],
  sprites: [
    { name: 'Roots', costumes: [['roots', rootsPainter()]], x: 0, y: -62, variables: { seen: 0 }, sounds: ['pop'] },
    { name: 'Stem', costumes: [['stem', stemPainter()]], x: 0, y: 47, variables: { seen: 0 }, sounds: ['pop'] },
    { name: 'Leaves', costumes: [['leaves', leavesPainter()]], x: 2, y: 30, variables: { seen: 0 }, sounds: ['pop'] },
    { name: 'Flower', costumes: [['flower', flowerPainter()]], x: 0, y: 128, variables: { seen: 0 }, sounds: ['pop'] },
    { name: 'Seeds', costumes: [['seeds', seedsPainter()]], x: 120, y: -24, variables: { seen: 0 }, sounds: ['pop'] },
    { name: 'Drop', costumes: [['drop', emoji('💧', 26)]], x: 0, y: -90, visible: false, variables: { side: 1 } },
    { name: 'Roots label', costumes: [['tag', label('ROOTS', '#f0d9a8', '#1e2a3a', 24)]], x: -130, y: -70, visible: false },
    { name: 'Stem label', costumes: [['tag', label('STEM', '#8fe08a', '#1e2a3a', 24)]], x: 70, y: 98, visible: false },
    { name: 'Leaves label', costumes: [['tag', label('LEAVES', '#5fd35f', '#1e2a3a', 24)]], x: -150, y: 50, visible: false },
    { name: 'Flower label', costumes: [['tag', label('FLOWER', '#ff9cc6', '#1e2a3a', 24)]], x: -100, y: 140, visible: false },
    { name: 'Seeds label', costumes: [['tag', label('SEEDS', '#ffd23f', '#1e2a3a', 24)]], x: 175, y: 20, visible: false },
    { name: 'Bee', lib: 'creature-bee', use: ['a', 'b'], x: 190, y: 62, size: 70, rotationStyle: 'left-right', sounds: ['chime', 'hit', 'win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "found" to 0
    set "score" to 0
    set "quiz" to 0
    set "answered" to 0
    set "want" to ""
    show caption "Every part of a plant has a job. Click each part to find out what it does!"
    play sound "tune-playful" until done
`,
    ...Object.fromEntries(PLANT_PARTS.map(([name, job]) => [name, plantPartScript(name, job)])),
    ...Object.fromEntries(PLANT_PARTS.map(([name]) => [`${name} label`, plantLabelScript(name)])),
    Drop: `
when flag clicked:
    hide
    forever:
        create clone of "myself"
        wait 0.8 seconds

when I start as a clone:
    go to x: (pick random -55 to 55) y: -95
    set "side" to (pick random 0 to 1)
    show
    glide 1 secs to x: 0 y: -25
    glide 1.2 secs to x: 0 y: 35
    if ((side) = 1) then:
        glide 0.6 secs to x: 55 y: 50
    else:
        glide 0.6 secs to x: -55 y: 18
    repeat 8:
        change "ghost" effect by 12
    delete this clone
`,
    Bee: `
when flag clicked:
    go to x: 190 y: 62
    point in direction -90
    forever:
        next costume
        change y by 2
        wait 0.1 seconds
        next costume
        change y by -2
        wait 0.1 seconds

when flag clicked:
    say "Hi! I'm a bee. Click each part of the plant to learn its job!" for 5 seconds
    wait until ((found) = 5)
    say "You found all five parts! Now a quiz." for 3 seconds
    set "quiz" to 1
${PLANT_QUIZ.map(([part, q], i) => `    set "answered" to 0
    set "want" to "${part}"
    show caption "QUIZ ${i + 1} of 5: ${q}"
    wait until ((answered) = 1)`).join('\n')}
    show caption (join (join "Quiz done! You scored " (score)) " out of 5.")
    if ((score) = 5) then:
        start sound "win"
        say "Perfect! You are a plant expert!"
    else:
        say "Good try! Click the parts again to read their jobs."
        set "quiz" to 0

when I receive "right":
    start sound "chime"
    say "Yes! That's right." for 1 seconds

when I receive "wrong":
    start sound "hit"
    say (join "Not quite. The answer was the " (want)) for 2 seconds
`,
  },
  picture: [[110]],
  check: [{ frames: 160 }, { click: 'Roots' }, { click: 'Stem' }, { click: 'Leaves' }, { click: 'Flower' }, { click: 'Seeds' }, { frames: 110 },
    { click: 'Leaves' }, { frames: 45 }, { click: 'Roots' }, { frames: 45 }, { click: 'Flower' }, { frames: 45 }, { click: 'Stem' }, { frames: 45 }, { click: 'Seeds' }, { frames: 60 },
    { expect: { score: 5 } }],
};

// =====================================================================================================
// 2. From Frogspawn to Frog (grades 3-5, Story)
// =====================================================================================================

function pondBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 260, ['#8fd3ff', '#e3f6ff']);
  ctx.fillRect(0, 0, w, 260);
  cloud(ctx, 120, 70, 1); cloud(ctx, 520, 50, 0.8);
  // Far bank with trees.
  ctx.fillStyle = '#6cbf5a';
  ctx.beginPath(); ctx.moveTo(0, 262); ctx.quadraticCurveTo(250, 200, 520, 240); ctx.quadraticCurveTo(760, 205, 960, 250); ctx.lineTo(960, 262); ctx.fill();
  for (const [x, r] of [[60, 40], [140, 30], [690, 46], [780, 34], [880, 42]]) {
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 6, 210, 12, 40);
    ctx.fillStyle = '#3f9a4a'; ctx.beginPath(); ctx.arc(x, 200, r, 0, Math.PI * 2); ctx.fill();
  }
  // The pond: water in cross-section.
  ctx.fillStyle = grad(ctx, 0, 260, 0, 720, ['#4cb3d9', '#2a7fb0', '#1b5a85']);
  ctx.fillRect(0, 260, w, 460);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 258, w, 6);
  // Light ripples.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 3;
  const r = rng(5);
  for (let i = 0; i < 26; i++) { const x = r() * w; const y = 290 + r() * 300; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20, y - 8, x + 40, y); ctx.stroke(); }
  // The pond floor, pebbles and weed.
  ctx.fillStyle = '#8a7a52';
  ctx.beginPath(); ctx.moveTo(0, 640); ctx.quadraticCurveTo(480, 600, 960, 650); ctx.lineTo(960, 720); ctx.lineTo(0, 720); ctx.fill();
  for (let i = 0; i < 30; i++) { ctx.fillStyle = r() < 0.5 ? '#a8987a' : '#6e6248'; ctx.beginPath(); ctx.ellipse(r() * w, 650 + r() * 60, 8 + r() * 10, 5 + r() * 5, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#3c9a4a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const x of [60, 90, 300, 830, 870, 910]) {
    ctx.beginPath(); ctx.moveTo(x, 660); ctx.bezierCurveTo(x - 25, 560, x + 25, 500, x - 5, 400 + (x % 70)); ctx.stroke();
  }
  // Reeds and cattails at the left edge, above the water.
  for (const x of [20, 44, 70]) {
    ctx.strokeStyle = '#4c8a2e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, 300); ctx.lineTo(x + 4, 120 + (x % 3) * 10); ctx.stroke();
    ctx.fillStyle = '#7a4a24'; ctx.beginPath(); ctx.roundRect(x - 4, 130 + (x % 3) * 10, 16, 46, 8); ctx.fill();
  }
  // Lily pads on the surface, on the right.
  for (const [x, rr] of [[700, 56], [820, 44], [600, 36]]) {
    ctx.fillStyle = '#4caf50'; ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, 262, rr, rr * 0.28, 0, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(x, 262); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#ff9cc6'; ctx.beginPath(); ctx.arc(820, 252, 10, 0, Math.PI * 2); ctx.fill();
}

function spawnPainter() {
  return paint(150, 110, (ctx) => {
    const r = rng(3);
    for (let i = 0; i < 26; i++) {
      const x = 30 + r() * 90; const y = 25 + r() * 60;
      ctx.fillStyle = 'rgba(220,240,255,0.75)'; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function tadpolePainter(legs) {
  return paint(150, 90, (ctx) => {
    // The tail fin, then the body (facing right).
    ctx.fillStyle = 'rgba(90,70,40,0.55)'; ctx.strokeStyle = '#3a2a14'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(70, 45); ctx.bezierCurveTo(40, 20, 20, 30, 4, 40); ctx.bezierCurveTo(20, 55, 40, 66, 70, 50); ctx.fill(); ctx.stroke();
    if (legs >= 1) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [lw, c] of [[12, '#2a1e0a'], [7, '#b8a050']]) {
        ctx.strokeStyle = c; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(82, 62); ctx.lineTo(66, 78); ctx.lineTo(52, 82); ctx.stroke();
      }
    }
    if (legs >= 2) {
      for (const [lw, c] of [[10, '#2a1e0a'], [5, '#b8a050']]) {
        ctx.strokeStyle = c; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(115, 64); ctx.lineTo(122, 80); ctx.lineTo(132, 82); ctx.stroke();
      }
    }
    ctx.fillStyle = grad(ctx, 0, 20, 0, 70, ['#6a5a32', '#3a2e16']); ctx.strokeStyle = '#1e1a0a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(100, 46, 42, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(118, 36, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.arc(120, 36, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1e1a0a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(128, 50, 7, 0.2, 1.4); ctx.stroke();
  });
}

function frogletPainter() {
  return paint(150, 100, (ctx) => {
    // A small frog that still has a stub of a tail.
    ctx.fillStyle = '#5f8a3a'; ctx.strokeStyle = '#2a4a14'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(52, 52); ctx.quadraticCurveTo(26, 50, 12, 56); ctx.quadraticCurveTo(28, 64, 52, 62); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = '#4f7a2e';
    ctx.beginPath(); ctx.moveTo(64, 66); ctx.lineTo(44, 84); ctx.lineTo(30, 88); ctx.moveTo(110, 68); ctx.lineTo(122, 88); ctx.lineTo(134, 90); ctx.stroke();
    ctx.fillStyle = grad(ctx, 0, 25, 0, 80, ['#86c24a', '#4f7a2e']); ctx.strokeStyle = '#2a4a14'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(88, 56, 42, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(108, 34, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.arc(111, 34, 5, 0, Math.PI * 2); ctx.fill();
  });
}

const FROG_STEPS = [
  'A female frog lays her eggs in the water. A clump of eggs is called FROGSPAWN. Clear jelly around each egg keeps it safe.',
  'A TADPOLE hatches! It lives under water, breathes with GILLS and swims with its long tail. Many tadpoles eat algae.',
  'The tadpole grows bigger, and its BACK LEGS grow first.',
  'Then its FRONT LEGS grow and its tail shrinks. Lungs replace its gills, so it swims up to breathe air. Now it is a FROGLET.',
  'An ADULT FROG! It lives on land and in water, breathes with lungs and through its skin, and eats insects. Click the frog to catch a fly!',
];

const frogCycle = {
  id: 'frog-life-cycle', title: 'From Frogspawn to Frog', kind: 'Story', grades: [3, 5], subject: 'Life Science',
  blurb: 'Watch an egg in a pond turn into a tadpole, a froglet and a frog, then help the frog catch flies.',
  learn: 'The life cycle of a frog (frogspawn, tadpole, tadpole with legs, froglet, adult) and what "amphibian" means: an animal that starts life in water and lives on land as an adult.',
  backdrops: [{ name: 'Pond', paint: pondBackdrop }],
  variables: { phase: 1, flies: 0, again: 0 },
  sounds: ['tune-wonder'],
  sprites: [
    { name: 'Young frog', costumes: [['spawn', spawnPainter()], ['tadpole', tadpolePainter(0)], ['legs', tadpolePainter(1)], ['froglet', tadpolePainter(2)], ['froglet2', frogletPainter()]], x: -40, y: -50, rotationStyle: 'left-right', sounds: ['bubble', 'magic'] },
    { name: 'Frog', lib: 'creature-frog', use: ['idle', 'jump'], x: 110, y: 70, size: 80, visible: false, sounds: ['frog', 'boing'] },
    { name: 'Fly', lib: 'creature-fly', use: ['a', 'b'], x: -40, y: 125, size: 55, visible: false },
    { name: 'Stage label', costumes: [['1', label('1  FROGSPAWN', '#e3f6ff', '#1e2a3a', 26)], ['2', label('2  TADPOLE', '#c8f2a0', '#1e2a3a', 26)], ['3', label('3  BACK LEGS', '#ffe08a', '#1e2a3a', 26)], ['4', label('4  FROGLET', '#ffc08a', '#1e2a3a', 26)], ['5', label('5  ADULT FROG', '#8fe08a', '#1e2a3a', 26)]], x: -120, y: 152 },
    { name: 'Next', costumes: [['button', label('Next ▶', '#ffffff', '#1e2a3a', 26)]], x: 180, y: 152, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "phase" to 1
    set "flies" to 0
    set "again" to 0
    broadcast "phase"
    forever:
        if (((timer) > 9) and ((phase) < 5)) then:
            change "phase" by 1
            broadcast "phase"
        wait 0.2 seconds

when flag clicked:
    play sound "tune-wonder" until done

when I receive "phase":
    reset timer
    if ((phase) = 1) then:
        if ((again) = 1) then:
            show caption "The adult frog lays eggs in the pond, and the LIFE CYCLE begins again!"
        else:
            show caption "${FROG_STEPS[0]}"
${FROG_STEPS.slice(1).map((s, i) => `    if ((phase) = ${i + 2}) then:\n        show caption "${s}"`).join('\n')}
`,
    'Young frog': `
when flag clicked:
    forever:
        if ((phase) = 1) then:
            set y to (-50 + (4 * ("sin" of ((timer) * 120))))
        if (((phase) > 1) and ((phase) < 5)) then:
            move 2 steps
            if ((x position) > 170) then:
                point in direction -90
            if ((x position) < -180) then:
                point in direction 90
            if ((phase) = 4) then:
                if ((y position) < 20) then:
                    change y by 0.5
            else:
                set y to (-55 + (10 * ("sin" of ((x position) * 3))))

when I receive "phase":
    if ((phase) = 1) then:
        switch costume to "spawn"
        go to x: -40 y: -50
        point in direction 90
        set size to 100 %
        show
    if ((phase) = 2) then:
        start sound "bubble"
        switch costume to "tadpole"
        set size to 70 %
    if ((phase) = 3) then:
        start sound "magic"
        switch costume to "legs"
        set size to 85 %
    if ((phase) = 4) then:
        start sound "magic"
        switch costume to "froglet2"
        set size to 90 %
    if ((phase) = 5) then:
        hide
`,
    Frog: `
when flag clicked:
    hide

when I receive "phase":
    if ((phase) = 5) then:
        go to x: 110 y: 70
        switch costume to "idle"
        show
        start sound "frog"
        say "Ribbit! An AMPHIBIAN has a double life: first in water, then on land." for 4 seconds
    else:
        hide

when this sprite clicked:
    if ((phase) = 5) then:
        switch costume to "jump"
        start sound "boing"
        glide 0.4 secs to "Fly"
        broadcast "caught"
        change "flies" by 1
        glide 0.5 secs to x: 110 y: 70
        switch costume to "idle"
        say (join "Flies caught: " (flies)) for 1.5 seconds
`,
    Fly: `
when flag clicked:
    hide

when I receive "phase":
    if ((phase) = 5) then:
        go to x: -40 y: 125
        show
        forever:
            next costume
            glide 0.6 secs to x: (pick random -160 to 60) y: (pick random 90 to 140)
    else:
        hide

when I receive "caught":
    hide
    wait 1 seconds
    go to x: (pick random -160 to 60) y: (pick random 90 to 140)
    show
`,
    'Stage label': `
when I receive "phase":
    if ((phase) = 1) then:
        switch costume to "1"
    if ((phase) = 2) then:
        switch costume to "2"
    if ((phase) = 3) then:
        switch costume to "3"
    if ((phase) = 4) then:
        switch costume to "4"
    if ((phase) = 5) then:
        switch costume to "5"
    set size to 70 %
    repeat 3:
        change size by 10
`,
    Next: `
when flag clicked:
    forever:
        change size by 3
        wait 0.4 seconds
        change size by -3
        wait 0.4 seconds

when this sprite clicked:
    start sound "click"
    change "phase" by 1
    if ((phase) > 5) then:
        set "phase" to 1
        set "again" to 1
    broadcast "phase"
`,
  },
  picture: [[600]],
  check: [{ frames: 60 }, { click: 'Next' }, { frames: 60 }, { click: 'Next' }, { frames: 60 }, { click: 'Next' }, { frames: 60 }, { click: 'Next' }, { frames: 150 },
    { click: 'Frog' }, { frames: 60 }, { expect: { phase: 5, flies: 1 } }, { click: 'Next' }, { frames: 30 }, { expect: { phase: 1 } }],
};

// =====================================================================================================
// 3. Sort the Animals (grades 3-5, Game)
// =====================================================================================================

function parkBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 470, ['#7fd0ff', '#e6f7ff']);
  ctx.fillRect(0, 0, w, 470);
  cloud(ctx, 90, 60, 0.9); cloud(ctx, 760, 90, 1.1);
  ctx.fillStyle = '#8fd46a';
  ctx.beginPath(); ctx.moveTo(0, 420); ctx.quadraticCurveTo(250, 330, 520, 410); ctx.quadraticCurveTo(760, 350, 960, 400); ctx.lineTo(960, 720); ctx.lineTo(0, 720); ctx.fill();
  ctx.fillStyle = '#6cc04a';
  ctx.beginPath(); ctx.moveTo(0, 480); ctx.quadraticCurveTo(480, 430, 960, 480); ctx.lineTo(960, 720); ctx.lineTo(0, 720); ctx.fill();
  // The spotlight the next animal stands in.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(480, 230, 110, 104, 0, 0, Math.PI * 2); ctx.fill();
  ctx.setLineDash([14, 10]); ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.stroke(); ctx.setLineDash([]);
  text(ctx, 'WHICH GROUP?', 480, 352, 30, '#1e2a3a');
}

const ANIMAL_GROUPS = [
  ['Mammal', 'M', 'MAMMAL', '#ffb36b', 'hair or fur', 'babies drink milk', -192],
  ['Bird', 'B', 'BIRD', '#8fd0ff', 'feathers, beak', 'hard-shelled eggs', -96],
  ['Reptile', 'R', 'REPTILE', '#b7e36b', 'dry scales', 'breathes air', 0],
  ['Amphibian', 'A', 'AMPHIBIAN', '#c7a6ff', 'moist skin', 'young live in water', 96],
  ['Fish', 'F', 'FISH', '#6fe0d0', 'gills and fins', 'lives in water', 192],
];

function binPainter(title, fill, a, b) {
  return paint(176, 152, (ctx) => {
    ctx.fillStyle = fill; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(4, 4, 168, 144, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.roundRect(14, 64, 148, 72, 12); ctx.fill();
    text(ctx, title, 88, 36, title.length > 7 ? 25 : 30);
    text(ctx, a, 88, 84, 19, '#1e2a3a', 'center', 600);
    text(ctx, b, 88, 114, 19, '#1e2a3a', 'center', 600);
  });
}

const ANIMALS = [
  ['elephant', '🐘', 'M', 'An elephant is a MAMMAL: it has hair and feeds its babies milk.'],
  ['eagle', '🦅', 'B', 'An eagle is a BIRD: it has feathers and a beak, and lays eggs with hard shells.'],
  ['turtle', '🐢', 'R', 'A turtle is a REPTILE: it has dry, scaly skin, breathes air and lays its eggs on land.'],
  ['frog', '🐸', 'A', 'A frog is an AMPHIBIAN: it has moist skin and starts life as a tadpole in water.'],
  ['shark', '🦈', 'F', 'A shark is a FISH: it breathes with gills and swims with fins.'],
  ['whale', '🐋', 'M', 'A whale is a MAMMAL, not a fish! It breathes air through a blowhole and feeds its calf milk.'],
  ['penguin', '🐧', 'B', 'A penguin is a BIRD, even though it cannot fly. It has feathers and lays eggs.'],
  ['snake', '🐍', 'R', 'A snake is a REPTILE. It has no legs, but it has dry scales and breathes air with lungs.'],
  ['bat', '🦇', 'M', 'A bat is a MAMMAL with fur, and the only mammal that can really fly.'],
  ['fish', '🐠', 'F', 'This is a FISH: its gills take oxygen from the water as it swims.'],
];

const groupX = Object.fromEntries(ANIMAL_GROUPS.map((g) => [g[1], g[6]]));

const sortAnimals = {
  id: 'sort-the-animals', title: 'Sort the Animals', kind: 'Game', grades: [3, 5], subject: 'Life Science',
  blurb: 'Is a whale a fish? Is a bat a bird? Click the right group for each animal and learn the clues.',
  learn: 'The five groups of vertebrates (mammals, birds, reptiles, amphibians and fish), the features that put an animal in each group, and that every one of them has a backbone.',
  backdrops: [{ name: 'Animal Park', paint: parkBackdrop }],
  variables: { score: 0, animal: 1, pick: '', busy: 0 },
  monitors: [['score', 'large', 8, 8]],
  sprites: [
    { name: 'Animal', costumes: ANIMALS.map(([n, e]) => [n, emoji(e, 140)]), x: 0, y: 70, variables: { tx: 0 }, sounds: ['coin', 'hit', 'whoosh'] },
    ...ANIMAL_GROUPS.map(([name, , title, fill, a, b, x]) => ({ name, costumes: [['bin', binPainter(title, fill, a, b)]], x, y: -72, sounds: ['pop'] })),
    { name: 'Ranger', lib: 'toon-sam', use: ['idle', 'talk', 'cheer0', 'think'], x: 185, y: 72, size: 55, sounds: ['win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    set "animal" to 1
    set "pick" to ""
    set "busy" to 0
    show caption "Which group does this animal belong to? Read the clues on the boxes, then click one!"
`,
    Animal: `
when flag clicked:
    switch costume to "elephant"
    go to x: 0 y: 70
    set size to 100 %
    clear graphic effects
    show
    forever:
        if ((busy) = 0) then:
            set y to (70 + (5 * ("sin" of ((timer) * 200))))

when I receive "pick":
    set "busy" to 1
    if ((pick) = (letter (animal) of "${ANIMALS.map((a) => a[2]).join('')}")) then:
        change "score" by 1
        start sound "coin"
        say "Correct!"
    else:
        start sound "hit"
        say "Not that one..."
${ANIMALS.map(([, , g, fact], i) => `    if ((animal) = ${i + 1}) then:\n        show caption "${fact}"\n        set "tx" to ${groupX[g]}`).join('\n')}
    wait 0.8 seconds
    say ""
    start sound "whoosh"
    glide 0.7 secs to x: (tx) y: -62
    repeat 10:
        change size by -8
        change "ghost" effect by 10
    hide
    wait 2 seconds
    clear graphic effects
    set size to 100 %
    change "animal" by 1
    if ((animal) > ${ANIMALS.length}) then:
        broadcast "finish"
        stop "this script"
    next costume
    go to x: 0 y: 70
    show
    set "busy" to 0
`,
    ...Object.fromEntries(ANIMAL_GROUPS.map(([name, letter]) => [name, `
when this sprite clicked:
    if ((busy) = 0) then:
        set "pick" to "${letter}"
        broadcast "pick"
        start sound "pop"
        change size by 8
        wait 0.1 seconds
        change size by -8
`])),
    Ranger: `
when flag clicked:
    switch costume to "talk"
    say "Hi! I'm a park ranger. Help me sort these animals into groups." for 4 seconds
    switch costume to "idle"

when I receive "finish":
    switch costume to "cheer0"
    start sound "win"
    say (join (join "You sorted " (score)) " out of 10!") for 3 seconds
    switch costume to "talk"
    show caption "All ten animals have a BACKBONE, so they are VERTEBRATES. Animals with no backbone, like insects, worms and snails, are INVERTEBRATES."
    say "Click the green flag to play again."
`,
  },
  picture: [[45]],
  check: [{ frames: 30 },
    ...ANIMALS.flatMap(([, , g]) => [{ click: ANIMAL_GROUPS.find((x) => x[1] === g)[0] }, { frames: 125 }]),
    { frames: 60 }, { expect: { score: 10 } }],
};

// =====================================================================================================
// 4. Energy in a Food Chain (grades 6-8, Simulation)
// =====================================================================================================

const LEVELS = [
  // [y, bar width, colour, organism, role, energy, caption]
  [-70, 280, '#3fae4a', 'GRASS', 'producer', '10,000 units', 'GRASS is a PRODUCER: it traps the Sun\'s energy by photosynthesis and stores it in sugar. Say the grass stores 10,000 units of energy.'],
  [-14, 224, '#9ad14b', 'CRICKET', 'primary consumer', '1,000 units', 'Crickets eat the grass. Only about 10% of the energy, 1,000 units, ends up stored in their bodies. The rest is used for living and lost as HEAT.'],
  [42, 168, '#ffd23f', 'FROG', 'secondary consumer', '100 units', 'Frogs eat the crickets. Again only about 10% passes on: 100 units. Each step up the chain loses about 90%.'],
  [98, 112, '#ff9f43', 'SNAKE', 'tertiary consumer', '10 units', 'Snakes eat the frogs. Now just 10 units of the grass\'s energy are left.'],
  [154, 56, '#ff5e57', 'EAGLE', 'top predator', '1 unit', 'The eagle eats the snake and gets just 1 unit. That is why there are far fewer eagles than crickets: there is not enough energy at the top to feed many.'],
];

function energyBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#dff3ff', '#f4fbe8', '#d6efc0']);
  ctx.fillRect(0, 0, w, h);
  // Faint places where the pyramid's bars will go.
  LEVELS.forEach(([y, bw]) => {
    const cy = (180 - y) * 2; const cx = (70 + 240) * 2;
    ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(30,42,58,0.25)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(cx - bw, cy - 46, bw * 2, 92, 46); ctx.stroke(); ctx.setLineDash([]);
  });
  // Names beside the chain.
  LEVELS.forEach(([y, , , org, role]) => {
    const cy = (180 - y) * 2;
    text(ctx, org, 150, cy - 12, 24, '#1e2a3a', 'left');
    text(ctx, role, 150, cy + 16, 17, '#4a5a6a', 'left', 600);
  });
  text(ctx, 'ENERGY PYRAMID', 330, 22, 20, '#4a5a6a');
}

function barScript([y, bw, colour]) {
  const step = (bw - 46) / 20;
  return `    set pen size to 46
    set pen color to "${colour}"
    go to x: ${70 - (bw / 2 - 23)} y: ${y}
    pen down
    repeat 20:
        change x by ${step}
    pen up`;
}

function arrowScript(y0, y1) {
  return `    set pen size to 5
    set pen color to "#1e2a3a"
    go to x: -224 y: ${y0}
    pen down
    repeat 10:
        change y by ${(y1 - y0) / 10}
    go to x: -230 y: ${y1 - 8}
    go to x: -224 y: ${y1}
    go to x: -218 y: ${y1 - 8}
    pen up`;
}

const energyPyramid = {
  id: 'energy-pyramid', title: 'Energy in a Food Chain', kind: 'Simulation', grades: [6, 8], subject: 'Life Science',
  blurb: 'Send the Sun\'s energy up a food chain and watch the energy pyramid build, step by step. Then answer three questions.',
  learn: 'How energy flows from the Sun through producers and consumers, why only about 10% passes to each next level (the rest is used or lost as heat), and what decomposers do.',
  backdrops: [{ name: 'Meadow', paint: energyBackdrop }],
  variables: { level: 0, flowing: 0, hy: 0, score: 0 },
  sprites: [
    { name: 'Sun', costumes: [['sun', emoji('☀️', 120)]], x: 195, y: 138, sounds: ['power-up'] },
    ...LEVELS.map(([y, , , org]) => ({ name: org[0] + org.slice(1).toLowerCase(), costumes: [['me', emoji({ GRASS: '🌾', CRICKET: '🦗', FROG: '🐸', SNAKE: '🐍', EAGLE: '🦅' }[org], 74)]], x: -185, y })),
    ...LEVELS.map(([y, bw, , , , energy], i) => ({ name: `Energy ${i + 1}`, costumes: [['tag', label(energy, '#ffffff', '#1e2a3a', i === 4 ? 16 : 20)]], x: 70, y, visible: false })),
    { name: 'Spark', costumes: [['spark', emoji('✨', 40)]], x: 195, y: 138, visible: false },
    { name: 'Heat', costumes: [['heat', emoji('🔥', 34)]], x: 0, y: 0, visible: false },
    { name: 'Mushroom', costumes: [['fungus', emoji('🍄', 70)]], x: 212, y: -60, visible: false, sounds: ['magic'] },
    { name: 'Decomposer tag', costumes: [['tag', label('decomposer', '#e7d3ff', '#1e2a3a', 16)]], x: 205, y: -5, visible: false },
    { name: 'Pyramid', costumes: [['pen', circle(4, '#1e2a3a', null)]], x: 0, y: 0, visible: false, sounds: ['chime', 'hit', 'win', 'pop'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "level" to 0
    set "flowing" to 0
    set "score" to 0
    show caption "All the energy in a food chain starts with the Sun. Click the Sun to send energy into the chain!"
    wait 6 seconds
    if ((flowing) = 0) then:
        set "flowing" to 1
        broadcast "flow"
`,
    Sun: `
when flag clicked:
    forever:
        turn right 2 degrees
        wait 0.05 seconds

when this sprite clicked:
    if ((flowing) = 0) then:
        set "flowing" to 1
        start sound "power-up"
        broadcast "flow"
`,
    Spark: `
when flag clicked:
    hide

when I receive "sunbeam":
    repeat 8:
        create clone of "myself"
        wait 0.12 seconds
    wait 1.2 seconds

when I start as a clone:
    go to x: 195 y: 138
    show
    glide 1.1 secs to x: (pick random -200 to -170) y: -70
    delete this clone
`,
    Heat: `
when flag clicked:
    hide

when I receive "heat":
    repeat 6:
        create clone of "myself"
        wait 0.12 seconds
    wait 0.8 seconds

when I start as a clone:
    go to x: (-185 + (pick random -18 to 18)) y: (hy)
    set size to 100 %
    show
    repeat 20:
        change y by 2
        change x by (pick random -1 to 1)
        change "ghost" effect by 5
    delete this clone
`,
    ...Object.fromEntries(LEVELS.map((_, i) => [`Energy ${i + 1}`, `
when flag clicked:
    hide

when I receive "level ${i + 1}":
    show
    set size to 50 %
    repeat 5:
        change size by 10
`])),
    Mushroom: `
when flag clicked:
    hide

when I receive "decompose":
    start sound "magic"
    show
    set size to 40 %
    repeat 6:
        change size by 10
`,
    'Decomposer tag': `
when flag clicked:
    hide

when I receive "decompose":
    wait 0.3 seconds
    show
`,
    Pyramid: `
when flag clicked:
    hide
    erase all

when I receive "flow":
    set "level" to 1
    broadcast "sunbeam" and wait
    show caption "${LEVELS[0][6]}"
${barScript(LEVELS[0])}
    broadcast "level 1"
    wait 4.5 seconds
${LEVELS.slice(1).map((lv, i) => `    set "level" to ${i + 2}
    set "hy" to ${LEVELS[i][0]}
    broadcast "heat"
${arrowScript(LEVELS[i][0] + 10, lv[0] - 10)}
    show caption "${lv[6].replace(/"/g, "'")}"
${barScript(lv)}
    broadcast "level ${i + 2}"
    wait 5 seconds`).join('\n')}
    broadcast "decompose"
    show caption "When plants and animals die, DECOMPOSERS such as fungi and bacteria break them down and return NUTRIENTS to the soil. Nutrients are recycled; energy is not, it leaves as heat."
    wait 6 seconds
    set "score" to 0
    show caption "Quiz time! Three questions."
    ask "Grass stores 50,000 units of energy. About how many units reach the SNAKE? (type a number)" and wait
    if ((answer) = 50) then:
        change "score" by 1
        start sound "chime"
        show caption "Yes! 50,000, then 5,000, then 500, then 50. Each step keeps about 10%."
    else:
        start sound "hit"
        show caption "It is about 50: 50,000, then 5,000, then 500, then 50. Each step keeps about 10%."
    wait 1 seconds
    ask "In a food chain, do the arrows point toward the EATER or the EATEN?" and wait
    if ((answer) contains "eater" ?) then:
        change "score" by 1
        start sound "chime"
        show caption "Right! An arrow shows which way the ENERGY goes: from the food to the eater."
    else:
        start sound "hit"
        show caption "They point toward the EATER, because they show which way the energy goes."
    wait 1 seconds
    ask "Why are there fewer eagles than crickets? Type A, B or C.  A: eagles are lazy  B: less energy reaches the top  C: crickets are bigger" and wait
    if ((answer) = "b") then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    if ((score) = 3) then:
        start sound "win"
    show caption (join (join "You scored " (score)) " out of 3! Most of the energy is used up or lost as heat at each step, so less is left for animals higher up.")
`,
  },
  picture: [[760]],
  check: [{ frames: 30 }, { click: 'Sun' }, { frames: 1150 }, { answer: '50' }, { frames: 40 }, { answer: 'the eater' }, { frames: 40 }, { answer: 'B' }, { frames: 40 },
    { expect: { score: 3 } }],
};

// =====================================================================================================
// 5. The Journey of Your Lunch (grades 6-8, Animation)
// =====================================================================================================

function bodyBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, w, h, ['#d4f4f0', '#e9e0ff']);
  ctx.fillRect(0, 0, w, h);
  // Torso and head.
  ctx.fillStyle = '#ffd9bf'; ctx.strokeStyle = '#c98a64'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(330, 180, 300, 600, 90); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(448, 140, 64, 60, 10); ctx.fill();
  ctx.beginPath(); ctx.arc(480, 92, 64, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Hair, eyes, smile.
  ctx.fillStyle = '#6b4226';
  ctx.beginPath(); ctx.arc(480, 80, 64, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#1e2a3a';
  ctx.beginPath(); ctx.arc(458, 86, 6, 0, Math.PI * 2); ctx.arc(502, 86, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c2455a';
  ctx.beginPath(); ctx.ellipse(480, 122, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Oesophagus.
  ctx.strokeStyle = '#e88a8a'; ctx.lineWidth = 20; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(480, 132); ctx.lineTo(480, 270); ctx.quadraticCurveTo(482, 292, 512, 300); ctx.stroke();
  // Liver (viewer's left) and gall bladder.
  blob(ctx, [[360, 270], [470, 250], [520, 270], [490, 320], [420, 350], [365, 330]], '#a8443a', '#6e2420', 4);
  ctx.fillStyle = '#5aa04a'; ctx.beginPath(); ctx.ellipse(455, 345, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Stomach (viewer's right).
  ctx.fillStyle = '#f08aa0'; ctx.strokeStyle = '#a3445a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(505, 290); ctx.bezierCurveTo(600, 270, 625, 340, 590, 375); ctx.bezierCurveTo(560, 400, 520, 390, 500, 380);
  ctx.bezierCurveTo(520, 360, 540, 340, 505, 300); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Pancreas.
  ctx.fillStyle = '#f7d27a'; ctx.strokeStyle = '#b08a2a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(540, 395, 48, 11, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Large intestine: a frame round the small intestine.
  ctx.strokeStyle = '#c98a5a'; ctx.lineWidth = 30; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(395, 548); ctx.lineTo(395, 420); ctx.lineTo(565, 420); ctx.lineTo(565, 550); ctx.quadraticCurveTo(560, 580, 480, 585); ctx.lineTo(480, 610); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,70,30,0.35)'; ctx.lineWidth = 3;
  for (let y = 440; y < 545; y += 18) { ctx.beginPath(); ctx.moveTo(381, y); ctx.lineTo(409, y); ctx.moveTo(551, y); ctx.lineTo(579, y); ctx.stroke(); }
  // Small intestine: a winding tube inside the frame.
  ctx.strokeStyle = '#f2a0a0'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(520, 385); ctx.lineTo(530, 445);
  for (let i = 0; i < 5; i++) { const y = 450 + i * 20; ctx.lineTo(i % 2 ? 530 : 430, y); ctx.lineTo(i % 2 ? 530 : 430, y + 10); }
  ctx.lineTo(400, 545); ctx.stroke();
  ctx.strokeStyle = '#d97a7a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(520, 385); ctx.lineTo(530, 445);
  for (let i = 0; i < 5; i++) { const y = 450 + i * 20; ctx.lineTo(i % 2 ? 530 : 430, y); ctx.lineTo(i % 2 ? 530 : 430, y + 10); }
  ctx.lineTo(400, 545); ctx.stroke();
  text(ctx, 'THE DIGESTIVE SYSTEM', 160, 24, 22, '#4a5a6a');
}

const ORGANS = [
  // [sprite name, label text, colour, label x, label y, organ point x, y]
  ['Mouth', 'MOUTH', '#ffd23f', -130, 125, -14, 119],
  ['Esophagus', 'ESOPHAGUS', '#ff9cc6', 135, 85, 8, 75],
  ['Stomach', 'STOMACH', '#ff8aa0', 160, 30, 65, 22],
  ['Liver', 'LIVER', '#e0897f', -160, 40, -60, 30],
  ['Pancreas', 'PANCREAS', '#f7d27a', 165, -10, 52, -18],
  ['Small intestine', 'SMALL\nINTESTINE', '#f2a0a0', 165, -60, 25, -55],
  ['Large intestine', 'LARGE\nINTESTINE', '#e0b07a', -160, -55, -42, -50],
  ['Rectum', 'RECTUM', '#c98a5a', -135, -105, -2, -110],
];

const DIGESTION_CAPTIONS = {
  mouth: 'MOUTH: your teeth chew the food into small pieces. SALIVA wets it and starts to break down starch.',
  esophagus: 'ESOPHAGUS (the food pipe): rings of muscle squeeze in waves to push the food down. This is called PERISTALSIS.',
  stomach: 'STOMACH: strong muscles churn the food with ACID and ENZYMES for a few hours, until it is a thick soup.',
  small: 'SMALL INTESTINE: juices from the LIVER and PANCREAS finish breaking the food down. NUTRIENTS pass through its walls into the blood.',
  small2: 'The small intestine is the longest part of the system, several metres of tube folded up to fit. Its walls are covered in tiny finger-like VILLI.',
  large: 'LARGE INTESTINE: water is soaked back into the body, and helpful bacteria live here. What is left becomes solid waste.',
  rectum: 'The waste waits in the RECTUM until you go to the toilet. The whole journey takes a day or more, often a few days.',
};

const digestion = {
  id: 'digestion-journey', title: 'The Journey of Your Lunch', kind: 'Animation', grades: [6, 8], subject: 'Life Science',
  blurb: 'Take a bite of a sandwich and follow it through the mouth, stomach and intestines, then answer three questions.',
  learn: 'The organs of the digestive system in order (mouth, esophagus, stomach, small intestine, large intestine, rectum), what happens in each, and how the liver and pancreas help.',
  backdrops: [{ name: 'Body', paint: bodyBackdrop }],
  variables: { score: 0, started: 0 },
  sprites: [
    ...ORGANS.map(([name, txt, fill, x, y]) => ({ name, costumes: [['tag', label(txt, fill, '#1e2a3a', 18)]], x, y, visible: false, variables: { ox: 0, oy: 0 } })),
    { name: 'Nutrient', costumes: [['sugar', circle(5, '#ffd23f', '#a07a00', 2)], ['protein', circle(5, '#ff6fa8', '#a3245a', 2)], ['fat', circle(5, '#7ee0ff', '#1f7fa0', 2)]], x: 0, y: 0, visible: false },
    { name: 'Water', costumes: [['drop', emoji('💧', 22)]], x: 0, y: 0, visible: false },
    { name: 'Food', costumes: [['sandwich', emoji('🥪', 80)], ['bolus', circle(11, '#c98a4a', '#6e4524', 3)], ['chyme', circle(10, '#d8d06a', '#8a8020', 3)], ['waste', circle(8, '#7a4a24', '#3a2210', 3)]], x: -160, y: 120, sounds: ['pop', 'whoosh', 'bubble', 'chime', 'hit', 'win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    set "started" to 0
    reset timer
    show caption "You are hungry! Click the sandwich to take a bite, then follow it on its journey."
`,
    ...Object.fromEntries(ORGANS.map(([name, , , x, y, ox, oy]) => [name, `
when flag clicked:
    hide
    erase all

when I receive "show ${name}":
    go to x: ${x} y: ${y}
    set pen color to "#4a5a6a"
    set pen size to 2
    pen down
    go to x: ${ox} y: ${oy}
    pen up
    go to x: ${x} y: ${y}
    go to "front" layer
    show
    set size to 60 %
    repeat 4:
        change size by 10
`])),
    Nutrient: `
when flag clicked:
    hide

when I receive "absorb":
    repeat 14:
        go to "Food"
        next costume
        create clone of "myself"
        wait 0.25 seconds

when I start as a clone:
    show
    point in direction (pick random -120 to 120)
    repeat 25:
        move 3 steps
        change "ghost" effect by 4
    delete this clone
`,
    Water: `
when flag clicked:
    hide

when I receive "dry":
    repeat 8:
        go to "Food"
        create clone of "myself"
        wait 0.3 seconds

when I start as a clone:
    show
    if ((x position) < 0) then:
        point in direction -90
    else:
        point in direction 90
    repeat 20:
        move 3 steps
        change "ghost" effect by 5
    delete this clone
`,
    Food: `
when flag clicked:
    switch costume to "sandwich"
    go to x: -160 y: 120
    set size to 100 %
    clear graphic effects
    show
    forever:
        if ((started) = 0) then:
            set y to (120 + (4 * ("sin" of ((timer) * 200))))
            if ((timer) > 6) then:
                set "started" to 1
                broadcast "journey"

when this sprite clicked:
    if ((started) = 0) then:
        set "started" to 1
        broadcast "journey"

when I receive "journey":
    start sound "pop"
    glide 1 secs to x: 0 y: 120
    broadcast "show Mouth"
    show caption "${DIGESTION_CAPTIONS.mouth}"
    repeat 6:
        change size by -10
        wait 0.15 seconds
        change size by 6
        wait 0.15 seconds
    switch costume to "bolus"
    set size to 100 %
    wait 1.5 seconds
    broadcast "show Esophagus"
    show caption "${DIGESTION_CAPTIONS.esophagus}"
    repeat 8:
        change y by -5
        set size to 80 %
        wait 0.12 seconds
        change y by -5
        set size to 110 %
        wait 0.12 seconds
    set size to 100 %
    glide 0.6 secs to x: 30 y: 22
    broadcast "show Stomach"
    start sound "bubble"
    show caption "${DIGESTION_CAPTIONS.stomach}"
    repeat 36:
        go to x: (30 + (14 * ("cos" of ((timer) * 360)))) y: (22 + (8 * ("sin" of ((timer) * 360))))
        change "color" effect by 2
        wait 0.08 seconds
    switch costume to "chyme"
    clear graphic effects
    glide 0.6 secs to x: 20 y: -15
    broadcast "show Small intestine"
    broadcast "show Liver"
    broadcast "show Pancreas"
    show caption "${DIGESTION_CAPTIONS.small}"
    broadcast "absorb"
    glide 0.8 secs to x: 25 y: -45
    glide 1 secs to x: -25 y: -45
    glide 0.4 secs to x: -25 y: -50
    glide 1 secs to x: 25 y: -55
    show caption "${DIGESTION_CAPTIONS.small2}"
    glide 0.4 secs to x: 25 y: -60
    glide 1 secs to x: -25 y: -60
    glide 0.4 secs to x: -25 y: -70
    glide 1 secs to x: 25 y: -70
    glide 1 secs to x: -38 y: -92
    switch costume to "waste"
    broadcast "show Large intestine"
    show caption "${DIGESTION_CAPTIONS.large}"
    broadcast "dry"
    glide 1.6 secs to x: -42 y: -30
    glide 1.8 secs to x: 42 y: -30
    glide 1.6 secs to x: 42 y: -95
    glide 0.8 secs to x: 0 y: -112
    broadcast "show Rectum"
    show caption "${DIGESTION_CAPTIONS.rectum}"
    wait 3 seconds
    start sound "whoosh"
    hide
    wait 2 seconds
    broadcast "quiz"

when I receive "quiz":
    set "score" to 0
    ask "Where do most NUTRIENTS pass into the blood?" and wait
    if ((answer) contains "small" ?) then:
        change "score" by 1
        start sound "chime"
        show caption "Yes, the SMALL INTESTINE."
    else:
        start sound "hit"
        show caption "It's the SMALL INTESTINE, through its villi."
    wait 1 seconds
    ask "Which organ soaks water back out of the waste and makes it solid?" and wait
    if ((answer) contains "large" ?) then:
        change "score" by 1
        start sound "chime"
        show caption "Right, the LARGE INTESTINE."
    else:
        start sound "hit"
        show caption "It's the LARGE INTESTINE."
    wait 1 seconds
    ask "Which organ churns food with acid?" and wait
    if ((answer) contains "stomach" ?) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    if ((score) = 3) then:
        start sound "win"
    show caption (join (join "You scored " (score)) " out of 3! Click the green flag to eat another sandwich.")
`,
  },
  picture: [[640]],
  check: [{ frames: 30 }, { click: 'Food' }, { frames: 1150 }, { answer: 'small intestine' }, { frames: 40 }, { answer: 'the large intestine' }, { frames: 40 }, { answer: 'Stomach' }, { frames: 30 },
    { expect: { score: 3 } }],
};

// =====================================================================================================
// 6. Germ Defenders (grades 6-8, Game)
// =====================================================================================================

function tissueBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#ffc4c4', '#ff9a9a', '#f07a8a']);
  ctx.fillRect(0, 0, w, h);
  // Body cells in the background.
  const r = rng(21);
  for (let i = 0; i < 40; i++) {
    const x = r() * w; const y = 110 + r() * 610;
    ctx.fillStyle = 'rgba(255,230,230,0.35)'; ctx.strokeStyle = 'rgba(200,90,110,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, 46, 34, r() * 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(170,80,140,0.3)'; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Red blood cells drifting about.
  for (let i = 0; i < 22; i++) {
    const x = r() * w; const y = 140 + r() * 560; const s = 0.8 + r() * 0.5;
    ctx.fillStyle = '#d62b3a'; ctx.beginPath(); ctx.ellipse(x, y, 22 * s, 14 * s, r() * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b01e2c'; ctx.beginPath(); ctx.ellipse(x, y, 10 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  // The skin, cut open in the middle.
  ctx.fillStyle = '#f2c79a'; ctx.fillRect(0, 0, w, 70);
  ctx.fillStyle = '#d9a274'; ctx.fillRect(0, 70, w, 26);
  ctx.fillStyle = grad(ctx, 0, 0, 0, 100, ['#a8242f', '#ff9a9a']);
  ctx.beginPath(); ctx.moveTo(430, 0); ctx.lineTo(530, 0); ctx.lineTo(500, 98); ctx.lineTo(460, 98); ctx.closePath(); ctx.fill();
  text(ctx, 'SKIN', 90, 36, 28, '#7a4a24');
  text(ctx, 'a cut!', 600, 36, 26, '#a8242f');
}

function defenderPainter(phase) {
  return paint(110, 110, (ctx) => {
    ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.strokeStyle = '#7a6ac8'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rr = 44 + 7 * Math.sin(a * 5 + phase) + 3 * Math.sin(a * 3 - phase);
      const x = 55 + Math.cos(a) * rr; const y = 55 + Math.sin(a) * rr;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // A lobed nucleus, the mark of a neutrophil.
    ctx.fillStyle = '#8a5ad0';
    for (const [x, y] of [[42, 48], [56, 40], [68, 52], [56, 64]]) { ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#1e2a3a';
    ctx.beginPath(); ctx.arc(44, 78, 4, 0, Math.PI * 2); ctx.arc(66, 78, 4, 0, Math.PI * 2); ctx.fill();
  });
}

function germPainter(tagged) {
  return paint(80, 50, (ctx) => {
    ctx.strokeStyle = tagged ? '#c99a00' : '#2a6a1a'; ctx.lineWidth = 2;
    for (const y of [12, 25, 38]) { ctx.beginPath(); ctx.moveTo(14, y); ctx.quadraticCurveTo(6, y - 6, 1, y + 2); ctx.stroke(); }
    ctx.fillStyle = tagged ? '#ffe14a' : '#5fcf3a'; ctx.strokeStyle = tagged ? '#a07a00' : '#2a6a1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(12, 10, 62, 30, 15); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tagged ? '#c99a00' : '#2a8a2a';
    for (const x of [28, 42, 56]) { ctx.beginPath(); ctx.arc(x, 25, 4, 0, Math.PI * 2); ctx.fill(); }
    if (tagged) {
      ctx.strokeStyle = '#ff7f11'; ctx.lineWidth = 3;
      for (const [x, y] of [[30, 8], [50, 42]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + (y < 20 ? -6 : 6)); ctx.stroke(); }
    }
  });
}

function antibodyPainter() {
  return paint(36, 40, (ctx) => {
    ctx.strokeStyle = '#ffb000'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(18, 36); ctx.lineTo(18, 20); ctx.lineTo(6, 6); ctx.moveTo(18, 20); ctx.lineTo(30, 6); ctx.stroke();
  });
}

const germDefenders = {
  id: 'germ-defenders', title: 'Germ Defenders', kind: 'Game', grades: [6, 8], subject: 'Life Science',
  blurb: 'Germs got in through a cut! Steer a white blood cell to swallow them before they multiply, then unlock antibodies.',
  learn: 'The body\'s defences against germs: skin as a barrier, white blood cells that swallow germs (phagocytes), antibodies that tag germs, and memory cells, which are how vaccines work.',
  backdrops: [{ name: 'Under the skin', paint: tissueBackdrop }],
  variables: { eaten: 0, germs: 0, playing: 0, antibodies: 0 },
  monitors: [['eaten', 'normal', 8, 56], ['germs', 'normal', 8, 84]],
  sprites: [
    { name: 'Germ', costumes: [['germ', germPainter(false)], ['tagged', germPainter(true)]], x: 0, y: 130, visible: false, variables: { tagged: 0, life: 0, clone: 0 }, sounds: ['pop'] },
    { name: 'Antibody', costumes: [['y', antibodyPainter()]], x: 0, y: 0, visible: false, variables: { ready: 1 }, sounds: ['zap'] },
    { name: 'Defender', costumes: [['a', defenderPainter(0)], ['b', defenderPainter(1.6)]], x: 0, y: -40, rotationStyle: "don't rotate", sounds: ['win', 'game-over', 'power-up', 'tada'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "eaten" to 0
    set "germs" to 0
    set "antibodies" to 0
    set "playing" to 1
    show caption "Your SKIN keeps most germs out, but a cut has let bacteria in! You are a WHITE BLOOD CELL. Use the arrow keys (or hold the mouse down) to swallow them."
`,
    Germ: `
when flag clicked:
    hide
    set "clone" to 0
    go to x: 0 y: 130
    wait 1 seconds
    repeat 8:
        go to x: (pick random -25 to 25) y: 130
        create clone of "myself"
        wait 1.2 seconds

when I start as a clone:
    set "clone" to 1
    change "germs" by 1
    set "tagged" to 0
    set "life" to (pick random 0 to 60)
    switch costume to "germ"
    point in direction (pick random 120 to 240)
    show
    forever:
        if ((tagged) = 0) then:
            move 1.6 steps
            change "life" by 1
        else:
            move 0.5 steps
        turn right (pick random -12 to 12) degrees
        if on edge, bounce
        if ((y position) > 125) then:
            point in direction (pick random 150 to 210)
        if (touching "Defender" ?) then:
            change "germs" by -1
            change "eaten" by 1
            start sound "pop"
            delete this clone
        if (((tagged) = 0) and (touching "Antibody" ?)) then:
            set "tagged" to 1
            switch costume to "tagged"
        if ((life) > 200) then:
            set "life" to (pick random 0 to 40)
            if (((germs) < 20) and ((playing) = 1)) then:
                create clone of "myself"

when I receive "won":
    if ((clone) = 1) then:
        repeat 10:
            change "ghost" effect by 10
        change "germs" by -1
        delete this clone
`,
    Antibody: `
when flag clicked:
    hide
    set "ready" to 1

when "space" key pressed:
    if (((antibodies) = 1) and ((ready) = 1)) then:
        set "ready" to 0
        start sound "zap"
        go to "Defender"
        point in direction 0
        repeat 6:
            create clone of "myself"
            turn right 60 degrees
        wait 1 seconds
        set "ready" to 1

when I start as a clone:
    show
    repeat 28:
        move 6 steps
    delete this clone
`,
    Defender: `
when flag clicked:
    go to x: 0 y: -40
    show
    forever:
        if (key "right arrow" pressed?) then:
            change x by 5
        if (key "left arrow" pressed?) then:
            change x by -5
        if (key "up arrow" pressed?) then:
            change y by 5
        if (key "down arrow" pressed?) then:
            change y by -5
        if (mouse down?) then:
            if ((distance to "mouse-pointer") > 6) then:
                point towards "mouse-pointer"
                move 5 steps
        if ((y position) > 60) then:
            set y to 60
        if ((y position) < -95) then:
            set y to -95

when flag clicked:
    forever:
        next costume
        wait 0.25 seconds

when flag clicked:
    wait until ((eaten) > 0)
    show caption "Gulp! White blood cells called PHAGOCYTES swallow germs whole and break them down."
    wait until ((eaten) > 7)
    set "antibodies" to 1
    start sound "power-up"
    show caption "Other white blood cells have made ANTIBODIES that fit this germ. Press SPACE to release them: they stick to germs, clump them together and mark them to be eaten."
    wait until ((eaten) > 19)
    set "playing" to 0
    broadcast "won"
    start sound "tada"
    say "Infection beaten!" for 2 seconds
    show caption "You won! MEMORY CELLS now remember this germ, so next time your body fights back faster. VACCINES work by training memory cells safely."
    stop "this script"

when flag clicked:
    wait until (((germs) > 19) and ((eaten) < 20))
    set "playing" to 0
    start sound "game-over"
    say "Too many germs!" for 2 seconds
    show caption "The germs multiplied faster than you could eat them. A real body would make a FEVER and send many more white blood cells. Click the green flag to try again."
`,
  },
  picture: [[330]],
  check: [{ frames: 200, keys: ['up arrow'] }, { frames: 150, keys: ['left arrow'] }, { frames: 150, keys: ['right arrow'] }, { press: 'space' }, { frames: 150, keys: ['down arrow'] }],
};

// =====================================================================================================
// 7. Rabbits and Foxes (grades 9-12, Simulation)
// =====================================================================================================

const PP = { a: 0.8, b: 0.04, c: 0.01, d: 0.6, dt: 0.05, k: 1.4, zero: -80, top: 116 };

function graphBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#e7f6e0', '#cfe9c2']);
  ctx.fillRect(0, 0, w, h);
  // The graph panel: its axis is at y = PP.zero steps, and every animal is PP.k steps tall.
  const cyOf = (n) => (180 - (PP.zero + n * PP.k)) * 2;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7a8a9a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(14, cyOf(140) - 14, 934, 720 - cyOf(140) + 30, 14); ctx.fill(); ctx.stroke();
  ctx.font = '600 16px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let n = 0; n <= 140; n += 20) {
    ctx.strokeStyle = n ? '#e4e9ef' : '#4a5a6a'; ctx.lineWidth = n ? 2 : 4;
    ctx.beginPath(); ctx.moveTo(60, cyOf(n)); ctx.lineTo(920, cyOf(n)); ctx.stroke();
    ctx.fillStyle = '#4a5a6a'; ctx.fillText(String(n), 52, cyOf(n));
  }
  ctx.strokeStyle = '#4a5a6a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(60, cyOf(140)); ctx.lineTo(60, cyOf(0)); ctx.stroke();
  text(ctx, 'number of animals', 72, cyOf(140) + 2, 17, '#4a5a6a', 'left', 600);
  text(ctx, 'time  →', 910, cyOf(0) - 16, 17, '#4a5a6a', 'right', 600);
  // The legend.
  ctx.strokeStyle = '#2e86de'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(660, 34); ctx.lineTo(706, 34); ctx.stroke();
  text(ctx, 'rabbits (prey)', 716, 34, 20, '#1e2a3a', 'left');
  ctx.strokeStyle = '#ff7f11'; ctx.beginPath(); ctx.moveTo(660, 70); ctx.lineTo(706, 70); ctx.stroke();
  text(ctx, 'foxes (predator)', 716, 70, 20, '#1e2a3a', 'left');
}

const PP_CAPTIONS = [
  'Rabbits (the PREY) eat grass and have lots of babies, so their numbers grow.',
  'More rabbits means more food for foxes (the PREDATORS), so the number of foxes rises next.',
  'Lots of foxes eat lots of rabbits, so the rabbit numbers fall.',
  'With fewer rabbits to eat, foxes go hungry and their numbers fall too. Then the rabbits recover, and it all starts again.',
  'See the pattern? Each fox peak comes just AFTER a rabbit peak. Click the rabbit or fox buttons to add animals, or press Q for a quiz.',
  'This is a simple model (the Lotka-Volterra equations). Real populations also depend on weather, disease and the plants they eat.',
  'Real example: in Canada, numbers of snowshoe hares and the lynx that hunt them rise and fall in a cycle of about ten years.',
];

const rabbitsFoxes = {
  id: 'rabbits-and-foxes', title: 'Rabbits and Foxes', kind: 'Simulation', grades: [9, 12], subject: 'Life Science',
  blurb: 'A predator-prey model drawn live as a graph. Add rabbits or foxes and watch both populations rise and fall in waves.',
  learn: 'How predator and prey populations depend on each other, why their numbers cycle with the predator peak lagging the prey peak, and how a simple mathematical model (Lotka-Volterra) can show it.',
  backdrops: [{ name: 'Graph', paint: graphBackdrop }],
  variables: { rabbits: 40, foxes: 10, t: 0, score: 0, quizzing: 0 },
  monitors: [['rabbits', 'normal', 8, 8], ['foxes', 'normal', 8, 34]],
  sprites: [
    { name: 'Add rabbits', costumes: [['button', label('🐇 +30', '#cfe4ff', '#1e2a3a', 24)]], x: -70, y: 152, sounds: ['pop'] },
    { name: 'Add foxes', costumes: [['button', label('🦊 +10', '#ffd9b8', '#1e2a3a', 24)]], x: 20, y: 152, sounds: ['pop'] },
    { name: 'Model', costumes: [['pen', circle(3, '#1e2a3a', null)]], x: -210, y: 0, visible: false, variables: { r: 40, f: 10, pr: 0, pf: 0, ny: 0 }, sounds: ['chime', 'hit', 'win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    set "quizzing" to 0
    forever:
${PP_CAPTIONS.map((c) => `        wait until ((quizzing) = 0)\n        show caption "${c}"\n        wait 7 seconds`).join('\n')}
`,
    'Add rabbits': `
when this sprite clicked:
    start sound "pop"
    broadcast "add rabbits"
    change size by 10
    wait 0.1 seconds
    change size by -10
`,
    'Add foxes': `
when this sprite clicked:
    start sound "pop"
    broadcast "add foxes"
    change size by 10
    wait 0.1 seconds
    change size by -10
`,
    Model: `
when flag clicked:
    hide
    erase all
    set "r" to 40
    set "f" to 10
    set "t" to 0
    set pen size to 3
    forever:
        set "pr" to (${PP.zero} + ((r) * ${PP.k}))
        set "pf" to (${PP.zero} + ((f) * ${PP.k}))
        change "r" by (((${PP.a} * (r)) - ((${PP.b} * (r)) * (f))) * ${PP.dt})
        change "f" by ((((${PP.c} * (r)) * (f)) - (${PP.d} * (f))) * ${PP.dt})
        set "rabbits" to (round (r))
        set "foxes" to (round (f))
        set "ny" to (${PP.zero} + ((r) * ${PP.k}))
        if ((ny) > ${PP.top}) then:
            set "ny" to ${PP.top}
        if ((pr) > ${PP.top}) then:
            set "pr" to ${PP.top}
        pen up
        go to x: (-210 + (t)) y: (pr)
        set pen color to "#2e86de"
        pen down
        go to x: (-209 + (t)) y: (ny)
        pen up
        set "ny" to (${PP.zero} + ((f) * ${PP.k}))
        if ((ny) > ${PP.top}) then:
            set "ny" to ${PP.top}
        if ((pf) > ${PP.top}) then:
            set "pf" to ${PP.top}
        go to x: (-210 + (t)) y: (pf)
        set pen color to "#ff7f11"
        pen down
        go to x: (-209 + (t)) y: (ny)
        pen up
        change "t" by 1
        if ((t) > 428) then:
            set "t" to 0
            erase all

when I receive "add rabbits":
    change "r" by 30

when I receive "add foxes":
    change "f" by 10

when "q" key pressed:
    set "quizzing" to 1
    set "score" to 0
    ask "On the graph, which peaks first: the rabbits or the foxes?" and wait
    if ((answer) contains "rabbit" ?) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    ask "In this model, what happens to the rabbits if all the foxes disappear?" and wait
    if (((answer) contains "grow" ?) or ((((answer) contains "increas" ?) or ((answer) contains "more" ?)) or (((answer) contains "up" ?) or ((answer) contains "rise" ?)))) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    ask "The fox is the predator. What do we call the rabbit?" and wait
    if ((answer) contains "prey" ?) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    if ((score) = 3) then:
        start sound "win"
    show caption (join (join "You scored " (score)) " out of 3! With no foxes, the rabbits keep growing in this model. In real life they would run out of grass.")
    wait 8 seconds
    set "quizzing" to 0
`,
  },
  picture: [[330]],
  check: [{ frames: 240 }, { click: 'Add rabbits' }, { frames: 150 }, { click: 'Add foxes' }, { frames: 150 }, { press: 'q' }, { frames: 5 },
    { answer: 'rabbits' }, { frames: 5 }, { answer: 'they increase' }, { frames: 5 }, { answer: 'prey' }, { frames: 20 }, { expect: { score: 3 } }],
};

// =====================================================================================================
// 8. From DNA to Protein (grades 9-12, Quiz)
// =====================================================================================================

// The standard genetic code (NCBI table 1), codons in U, C, A, G order: index = 16*b1 + 4*b2 + b3.
const CODE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
const AMINO = [
  ['A', 'Ala'], ['R', 'Arg'], ['N', 'Asn'], ['D', 'Asp'], ['C', 'Cys'], ['Q', 'Gln'], ['E', 'Glu'], ['G', 'Gly'], ['H', 'His'], ['I', 'Ile'],
  ['L', 'Leu'], ['K', 'Lys'], ['M', 'Met'], ['F', 'Phe'], ['P', 'Pro'], ['S', 'Ser'], ['T', 'Thr'], ['W', 'Trp'], ['Y', 'Tyr'], ['V', 'Val'],
];
const DNA_START = 'TACGGACTTAAAATT';
const DNA_MUTANT = 'TACGGACATAAAATT';
const BASE_COLOURS = { A: '#ff6b6b', T: '#ffd23f', U: '#7ee08a', C: '#4c97ff', G: '#c77dff' };

function nucleusBackdrop(ctx, w, h) {
  // Cytoplasm below, the nucleus above.
  ctx.fillStyle = grad(ctx, 0, 240, 0, h, ['#ffe6d1', '#ffd0b0']);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = grad(ctx, 0, 0, 0, 240, ['#d9c8ff', '#ebe0ff']);
  ctx.fillRect(0, 0, w, 236);
  // The nuclear envelope, with pores.
  ctx.fillStyle = '#8a6ad0';
  for (let x = 0; x < w; x += 120) ctx.fillRect(x, 230, 96, 12);
  text(ctx, 'NUCLEUS', 880, 30, 24, '#5a3aa0');
  text(ctx, 'CYTOPLASM', 108, 392, 20, '#a0582a');
  text(ctx, 'DNA', 26, 90, 18, '#5a3aa0', 'left');
  text(ctx, 'RNA', 26, 160, 18, '#5a3aa0', 'left');
  text(ctx, 'mRNA', 16, 320, 18, '#a0582a', 'left');
  text(ctx, 'protein', 8, 470, 18, '#a0582a', 'left');
  // A faint DNA double helix in the nucleus corner, for flavour.
  ctx.lineWidth = 4;
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = i ? 'rgba(90,58,160,0.35)' : 'rgba(76,151,255,0.35)';
    ctx.beginPath();
    for (let x = 520; x <= 780; x += 4) { const y = 30 + 14 * Math.sin((x - 520) / 20 + i * Math.PI); if (x === 520) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
  }
}

function basePainter(b) {
  return paint(52, 52, (ctx) => {
    ctx.fillStyle = BASE_COLOURS[b]; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(3, 3, 46, 46, 10); ctx.fill(); ctx.stroke();
    text(ctx, b, 26, 28, 32);
  });
}

function aminoPainter(name, i) {
  return paint(104, 104, (ctx) => {
    ctx.fillStyle = `hsl(${(i * 47) % 360}, 75%, 70%)`; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(52, 52, 46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, name, 52, 54, 30);
  });
}

function ribosomePainter() {
  return paint(190, 140, (ctx) => {
    ctx.fillStyle = 'rgba(130,90,200,0.85)'; ctx.strokeStyle = '#3a2a70'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(95, 26, 92, 26, 0, Math.PI, Math.PI * 2); ctx.lineTo(187, 40); ctx.lineTo(3, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(170,130,230,0.85)';
    ctx.beginPath(); ctx.moveTo(15, 100); ctx.lineTo(175, 100); ctx.ellipse(95, 108, 80, 28, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    text(ctx, 'ribosome', 95, 120, 20, '#ffffff');
  });
}

function baseCostumeChain(v, pad) {
  return ['A', 'T', 'C', 'G', 'U'].map((b) => `${pad}if ((${v}) = "${b}") then:\n${pad}    switch costume to "${b}"`).join('\n');
}

const dnaProtein = {
  id: 'dna-to-protein', title: 'From DNA to Protein', kind: 'Quiz', grades: [9, 12], subject: 'Life Science',
  blurb: 'Watch a gene copied into mRNA, then a ribosome read it three letters at a time to build a protein. Press M for a mutation.',
  learn: 'How a gene becomes a protein: transcription (DNA to mRNA, with A-U, T-A, C-G, G-C pairing), translation at a ribosome (codons of three bases, each coding for an amino acid, with start and stop codons), and how one changed base can change a protein.',
  backdrops: [{ name: 'Cell', paint: nucleusBackdrop }],
  variables: { dna: DNA_START, mrna: '', protein: '', codon: '', aa: '', aname: '', k: 0, busy: 0, score: 0 },
  monitors: [['protein', 'normal', 8, 8]],
  sprites: [
    { name: 'Base', costumes: ['A', 'T', 'C', 'G', 'U'].map((b) => [b, basePainter(b)]), x: 0, y: 135, visible: false, variables: { i: 1, b: '', c: '', clone: 0 }, sounds: ['pop'] },
    { name: 'Amino acid', costumes: AMINO.map(([, n], i) => [n, aminoPainter(n, i)]), x: 0, y: 50, visible: false, size: 100, variables: { clone: 0 }, sounds: ['coin'] },
    { name: 'Ribosome', costumes: [['ribosome', ribosomePainter()]], x: -156, y: 20, visible: false, variables: { done: 0, n: 0, j: 1, q: 1, v: 0 }, sounds: ['whoosh', 'tada', 'chime', 'hit', 'win'] },
  ],
  scripts: {
    Base: `
when flag clicked:
    hide
    set "clone" to 0
    set "dna" to "${DNA_START}"
    broadcast "build"

when "m" key pressed:
    if (((clone) = 0) and ((busy) = 0)) then:
        if ((dna) = "${DNA_START}") then:
            set "dna" to "${DNA_MUTANT}"
            show caption "MUTATION! One DNA base has changed: in the third group, CTT became CAT. Watch what happens to the protein..."
        else:
            set "dna" to "${DNA_START}"
            show caption "Back to the original DNA."
        wait 3 seconds
        broadcast "build"

when I receive "build":
    if ((clone) = 0) then:
        set "busy" to 1
        broadcast "clear" and wait
        erase all
        set "mrna" to ""
        set "protein" to ""
        show caption "In the NUCLEUS, part of the DNA unzips. RNA bases pair up with one DNA strand, the TEMPLATE, one by one. This is TRANSCRIPTION."
        set "i" to 1
        show
        repeat (length of (dna)):
            set "b" to (letter (i) of (dna))
            go to x: (-182 + (((i) - 1) * 26)) y: 135
${baseCostumeChain('b', '            ')}
            stamp
            if ((b) = "A") then:
                set "c" to "U"
            if ((b) = "T") then:
                set "c" to "A"
            if ((b) = "C") then:
                set "c" to "G"
            if ((b) = "G") then:
                set "c" to "C"
            set "mrna" to (join (mrna) (c))
            create clone of "myself"
            start sound "pop"
            wait 0.3 seconds
            change "i" by 1
        hide
        show caption "A pairs with U, T with A, C with G and G with C. RNA uses U (uracil) where DNA uses T. This copy is called messenger RNA: mRNA."
        wait 4.5 seconds
        show caption "The mRNA leaves the nucleus through a pore and travels out into the cytoplasm, to a RIBOSOME."
        broadcast "leave"
        wait 1.5 seconds
        broadcast "translate" and wait
        set "busy" to 0

when I start as a clone:
    set "clone" to 1
${baseCostumeChain('c', '    ')}
    go to x: (-182 + (((i) - 1) * 26)) y: 106
    show

when I receive "leave":
    if ((clone) = 1) then:
        glide 1.2 secs to x: (x position) y: 20

when I receive "clear":
    if ((clone) = 1) then:
        delete this clone
`,
    'Amino acid': `
when flag clicked:
    hide
    set "clone" to 0

when I receive "add amino":
    if ((clone) = 0) then:
${AMINO.map(([l, n]) => `        if ((aa) = "${l}") then:\n            switch costume to "${n}"\n            set "aname" to "${n}"`).join('\n')}
        go to x: (-156 + ((k) * 78)) y: 50
        create clone of "myself"
        start sound "coin"
        wait 1 seconds
        if ((protein) = "") then:
            set "protein" to (aname)
        else:
            set "protein" to (join (protein) (join "-" (aname)))

when I start as a clone:
    set "clone" to 1
    set size to 40 %
    show
    repeat 6:
        change size by 10
    glide 0.6 secs to x: (x position) y: -55
    if ((k) > 0) then:
        set pen color to "#6a5a8a"
        set pen size to 8
        change x by -78
        pen down
        change x by 78
        pen up

when I receive "clear":
    if ((clone) = 1) then:
        delete this clone
`,
    Ribosome: `
when flag clicked:
    hide

when I receive "clear":
    hide

when I receive "translate":
    go to x: -156 y: 20
    set "ghost" effect to 10
    go to "front" layer
    show
    start sound "whoosh"
    show caption "TRANSLATION: the ribosome reads the mRNA three bases at a time. Each group of three is called a CODON."
    wait 3 seconds
    set "k" to 0
    set "done" to 0
    repeat until (((done) = 1) or ((((k) * 3) + 3) > (length of (mrna)))):
        glide 0.6 secs to x: (-156 + ((k) * 78)) y: 20
        set "codon" to (join (letter (((k) * 3) + 1) of (mrna)) (join (letter (((k) * 3) + 2) of (mrna)) (letter (((k) * 3) + 3) of (mrna))))
        set "n" to 0
        set "j" to 1
        repeat 3:
            set "v" to 0
            set "q" to 1
            repeat 4:
                if ((letter (q) of "UCAG") = (letter (j) of (codon))) then:
                    set "v" to ((q) - 1)
                change "q" by 1
            set "n" to (((n) * 4) + (v))
            change "j" by 1
        set "aa" to (letter ((n) + 1) of "${CODE}")
        if ((aa) = "*") then:
            set "done" to 1
            start sound "tada"
            show caption (join (join "Codon " (codon)) " is a STOP codon. The protein chain is finished, and it folds up into its working shape.")
        else:
            broadcast "add amino" and wait
            if ((codon) = "AUG") then:
                show caption "Codon AUG means Met (methionine). AUG is the START codon: building a protein begins here."
            else:
                show caption (join (join (join "Codon " (codon)) " means ") (join (aname) ". A transfer RNA brings that amino acid, and it joins the chain."))
            wait 2 seconds
        change "k" by 1
    wait 3 seconds
    if ((dna) = "${DNA_MUTANT}") then:
        show caption "One changed base swapped Glu for Val! A single change just like this, in the gene for hemoglobin, causes sickle cell disease. Press M to undo it."
    else:
        show caption "Protein built: Met-Pro-Glu-Phe. Real proteins are hundreds of amino acids long. Press M to make a MUTATION, or Q for a quiz."

when "q" key pressed:
    if ((busy) = 1) then:
        show caption "Wait for the protein to be finished, then press Q."
        stop "this script"
    set "score" to 0
    ask "Which RNA base pairs with A on the DNA?" and wait
    if (((answer) = "u") or ((answer) contains "uracil" ?)) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    ask "The DNA template reads TAC. What is the mRNA codon? (three letters)" and wait
    if ((answer) = "AUG") then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    ask "How many bases make up one codon?" and wait
    if (((answer) = 3) or ((answer) = "three")) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    if ((score) = 3) then:
        start sound "win"
    show caption (join (join "You scored " (score)) " out of 3! (The answers: U, AUG, and 3.)")
`,
  },
  picture: [[700]],
  check: [{ frames: 1150 }, { expect: { protein: 'Met-Pro-Glu-Phe' } }, { press: 'q' }, { frames: 5 }, { answer: 'U' }, { frames: 5 }, { answer: 'aug' }, { frames: 5 }, { answer: '3' }, { frames: 10 },
    { expect: { score: 3 } }, { press: 'm' }, { frames: 1300 }, { expect: { protein: 'Met-Pro-Val-Phe' } }],
};

// =====================================================================================================
// 9. Peppered Moths: Natural Selection (grades 8-12, Simulation)
// =====================================================================================================

function barkPainter(sooty) {
  return (ctx, w, h) => {
    ctx.fillStyle = sooty ? '#36322e' : '#b9bfae';
    ctx.fillRect(0, 0, w, h);
    const r = rng(sooty ? 17 : 9);
    // Long vertical cracks in the bark.
    for (let i = 0; i < 70; i++) {
      const x = r() * w;
      ctx.strokeStyle = sooty ? 'rgba(10,10,10,0.55)' : 'rgba(80,85,70,0.45)'; ctx.lineWidth = 3 + r() * 6;
      ctx.beginPath(); ctx.moveTo(x, r() * h); ctx.quadraticCurveTo(x + (r() - 0.5) * 30, r() * h, x + (r() - 0.5) * 20, r() * h); ctx.stroke();
    }
    // Lichen blotches (pale) or soot patches.
    for (let i = 0; i < 260; i++) {
      const x = r() * w; const y = r() * h; const s = 6 + r() * 26;
      ctx.fillStyle = sooty
        ? (r() < 0.5 ? 'rgba(20,18,16,0.6)' : 'rgba(80,74,66,0.5)')
        : (r() < 0.5 ? 'rgba(230,232,214,0.7)' : (r() < 0.5 ? 'rgba(160,176,140,0.6)' : 'rgba(90,96,84,0.45)'));
      ctx.beginPath(); ctx.ellipse(x, y, s, s * (0.5 + r() * 0.6), r() * 3, 0, Math.PI * 2); ctx.fill();
    }
    // The graph panel, top right.
    ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(540, 8, 412, 160, 12); ctx.fill(); ctx.stroke();
    text(ctx, '% of moths that are dark', 746, 26, 18, '#1e2a3a');
    ctx.strokeStyle = '#4a5a6a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(578, 40); ctx.lineTo(578, 148); ctx.lineTo(940, 148); ctx.stroke();
    ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.strokeStyle = '#9aa6b2';
    ctx.beginPath(); ctx.moveTo(578, 88); ctx.lineTo(940, 88); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4a5a6a';
    ctx.fillText('100', 574, 46); ctx.fillText('50', 574, 88); ctx.fillText('0', 574, 146);
    text(ctx, 'generation  →', 870, 160, 14, '#4a5a6a', 'center', 600);
  };
}

function mothPainter(dark) {
  return paint(74, 54, (ctx) => {
    ctx.fillStyle = dark ? '#262321' : '#e9e5d8'; ctx.strokeStyle = dark ? '#121010' : '#8a8676'; ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(37, 18); ctx.lineTo(37 + s * 34, 10); ctx.lineTo(37 + s * 26, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    const r = rng(dark ? 4 : 8);
    ctx.fillStyle = dark ? 'rgba(90,84,76,0.8)' : 'rgba(30,28,24,0.85)';
    for (let i = 0; i < 30; i++) {
      const s = r() < 0.5 ? -1 : 1; const t = r(); const u = r();
      const x = 37 + s * (6 + t * 24); const y = 14 + u * 24 - t * 4;
      ctx.beginPath(); ctx.arc(x, y, 1.2 + r() * 1.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = dark ? '#1a1816' : '#c9c3b0';
    ctx.beginPath(); ctx.ellipse(37, 28, 5, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark ? '#1a1816' : '#8a8676'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(35, 13); ctx.lineTo(29, 3); ctx.moveTo(39, 13); ctx.lineTo(45, 3); ctx.stroke();
  });
}

const pepperedMoths = {
  id: 'peppered-moths', title: 'Peppered Moths: Natural Selection', kind: 'Simulation', grades: [8, 12], subject: 'Life Science',
  blurb: 'Be a hungry bird and eat the moths you can see. Then soot blackens the trees, and watch the moths change over the generations.',
  learn: 'How natural selection works: variation in a population, inheritance from parents, and predators removing the less well hidden, using the real story of peppered moths in industrial England.',
  backdrops: [{ name: 'Lichen bark', paint: barkPainter(false) }, { name: 'Sooty bark', paint: barkPainter(true) }],
  variables: { generation: 0, dark: 2, hunting: 0, alive: 0, darkAlive: 0, eaten: 0 },
  monitors: [['generation', 'normal', 8, 8], ['dark', 'normal', 8, 34]],
  sprites: [
    { name: 'Moth', costumes: [['light', mothPainter(false)], ['dark', mothPainter(true)]], x: 0, y: 0, visible: false, variables: { i: 1, isdark: 0, clone: 0, risk: 0 }, sounds: ['pop'] },
    { name: 'Bird', costumes: [['bird', emoji('🐦', 70)]], x: -230, y: 60, visible: false, rotationStyle: 'left-right', sounds: ['chirp'] },
    { name: 'Graph', costumes: [['pen', circle(3, '#1e2a3a', null)]], x: 0, y: 0, visible: false, variables: { col: 0 }, sounds: ['magic'] },
  ],
  scripts: {
    Stage: `
when "p" key pressed:
    next backdrop
    if ((backdrop "number") = 1) then:
        show caption "Clean air: lichen grows back and the bark is pale again. Which moths will be hidden now?"
    else:
        show caption "Soot again: the bark is black. Which moths will be hidden now?"
`,
    Moth: `
when flag clicked:
    hide
    set "clone" to 0

when I receive "spawn":
    if ((clone) = 0) then:
        set "i" to 1
        repeat 20:
            if ((i) > (dark)) then:
                set "isdark" to 0
            else:
                set "isdark" to 1
            go to x: (pick random -220 to 220) y: (pick random -100 to 85)
            create clone of "myself"
            change "i" by 1

when I start as a clone:
    set "clone" to 1
    if ((isdark) = 1) then:
        switch costume to "dark"
    else:
        switch costume to "light"
    point in direction (pick random -25 to 25)
    show

when this sprite clicked:
    if (((clone) = 1) and ((hunting) = 1)) then:
        start sound "pop"
        change "eaten" by 1
        delete this clone

when I receive "other birds":
    if ((clone) = 1) then:
        if ((((isdark) = 1) and ((backdrop "number") = 2)) or (((isdark) = 0) and ((backdrop "number") = 1))) then:
            set "risk" to 10
        else:
            set "risk" to 60
        if ((pick random 1 to 100) < ((risk) + 1)) then:
            repeat 5:
                change "ghost" effect by 20
            delete this clone
        change "alive" by 1
        if ((isdark) = 1) then:
            change "darkAlive" by 1

when I receive "clear moths":
    if ((clone) = 1) then:
        delete this clone
`,
    Bird: `
when flag clicked:
    hide
    go to "front" layer
    forever:
        if ((hunting) = 1) then:
            show
            go to x: ((mouse x) + 26) y: ((mouse y) + 22)

when I receive "other birds":
    start sound "chirp"
    point in direction 90
    go to x: -230 y: 70
    show
    glide 1.4 secs to x: 230 y: 10
    hide
    point in direction -90
`,
    Graph: `
when flag clicked:
    hide
    erase all
    switch backdrop to "Lichen bark"
    set "generation" to 0
    set "dark" to 2
    set "hunting" to 0
    set "eaten" to 0
    show caption "Peppered moths rest on tree bark by day. Some are pale and speckled, a few are dark. Birds eat the moths they can SEE."
    wait 4 seconds
    forever:
        change "generation" by 1
        if ((generation) = 5) then:
            switch backdrop to "Sooty bark"
            start sound "magic"
            show caption "1800s, England: factory smoke covers the trees in soot, and the bark turns black..."
            wait 4 seconds
        broadcast "spawn" and wait
        show caption (join (join "Generation " (generation)) ": you are a hungry bird! Click the moths you can see before time runs out.")
        set "hunting" to 1
        wait 4 seconds
        set "hunting" to 0
        set "alive" to 0
        set "darkAlive" to 0
        show caption "Other birds hunt too. They mostly catch the moths that stand out."
        broadcast "other birds" and wait
        if ((alive) > 0) then:
            set "dark" to (round ((20 * (darkAlive)) / (alive)))
        if (((dark) = 0) and ((pick random 1 to 2) = 1)) then:
            set "dark" to 1
        if (((dark) = 20) and ((pick random 1 to 3) = 1)) then:
            set "dark" to 19
        show caption (join (join "The survivors lay eggs, and the young look like their parents. In the next generation, " (dark)) " of 20 moths are dark.")
        set "col" to (((generation) - 1) mod 12)
        if (((col) = 0) and ((generation) > 1)) then:
            erase all
        set pen size to 11
        if ((backdrop "number") = 2) then:
            set pen color to "#3a3632"
        else:
            set pen color to "#a8b48e"
        go to x: (55 + ((col) * 15)) y: 107
        pen down
        go to x: (55 + ((col) * 15)) y: (107 + (2.7 * (dark)))
        pen up
        wait 3 seconds
        broadcast "clear moths" and wait
        if ((generation) = 12) then:
            show caption "The better-hidden moths survived and had more young, so over the generations the population changed. That is NATURAL SELECTION."
            wait 5 seconds
            show caption "This really happened near Manchester, England: dark moths were rare in the 1840s and most were dark by 1900. After clean-air laws, pale moths came back. Press P to clean the air."
            wait 6 seconds
`,
  },
  picture: [[2800]],
  check: [{ frames: 2900 }, { press: 'p' }, { frames: 300 }],
};

// =====================================================================================================
// ROUND 2 (2026-11-28): ten more Life Science projects, grades 3-12.
// =====================================================================================================

// =====================================================================================================
// 10. What Does a Plant Need? (grades 3-4, Simulation)
// =====================================================================================================

function windowsillBackdrop(ctx, w, h) {
  // A warm classroom wall, a big sunny window, and a table with the pot on it.
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#fff3d6', '#f6dfb0']);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = grad(ctx, 0, 40, 0, 400, ['#6ec6ff', '#d8f1ff']);
  ctx.fillRect(70, 40, 300, 360);
  cloud(ctx, 120, 120, 0.9); cloud(ctx, 250, 230, 0.7);
  ctx.fillStyle = '#ffd94a'; ctx.beginPath(); ctx.arc(320, 95, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7ec86a'; ctx.beginPath(); ctx.moveTo(70, 400); ctx.quadraticCurveTo(200, 320, 370, 380); ctx.lineTo(370, 400); ctx.fill();
  ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 16; ctx.strokeRect(70, 40, 300, 360);
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(220, 40); ctx.lineTo(220, 400); ctx.moveTo(70, 220); ctx.lineTo(370, 220); ctx.stroke();
  // A poster of the three needs on the wall.
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c9a46a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(600, 28, 330, 70, 14); ctx.fill(); ctx.stroke();
  text(ctx, 'A PLANT EXPERIMENT', 765, 63, 30, '#5a3d1e');
  // The table.
  ctx.fillStyle = '#a8703e'; ctx.fillRect(0, 560, w, 30);
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(0, 590, w, 130);
  ctx.strokeStyle = '#6e4524'; ctx.lineWidth = 3;
  for (let x = 40; x < w; x += 120) { ctx.beginPath(); ctx.moveTo(x, 590); ctx.lineTo(x + 30, 720); ctx.stroke(); }
  // The pot (the plant grows out of its soil at stage y = -40).
  blob(ctx, [[320, 440], [480, 440], [458, 562], [342, 562]], '#d9693a');
  ctx.fillStyle = '#c4572b'; ctx.fillRect(312, 432, 176, 30);
  ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4; ctx.strokeRect(312, 432, 176, 30);
  ctx.fillStyle = '#5a3a1f'; ctx.beginPath(); ctx.ellipse(400, 436, 80, 9, 0, 0, Math.PI * 2); ctx.fill();
}

// A plant at a growth stage (0 = a seed in the soil, 5 = in flower), standing up or wilting.
function plantPainter(stage, wilted) {
  return paint(400, 360, (ctx) => {
    const bx = 200; const by = 352;
    const hgt = [0, 50, 110, 170, 230, 268][stage];
    // A point on the stem at t (0 at the soil, 1 at the tip).
    const at = (t) => (wilted
      ? [bx + hgt * 0.5 * t * t, by - hgt * (t - 0.45 * t * t)]
      : [bx + Math.sin(t * 3) * 6, by - hgt * t]);
    if (stage === 0) {
      ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(bx, by - 4, 12, 8, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      return;
    }
    ctx.strokeStyle = '#2f8a3e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by);
    for (let i = 1; i <= 20; i++) ctx.lineTo(...at(i / 20));
    ctx.stroke();
    // Pairs of leaves up the stem.
    const pairs = [0, 1, 2, 3, 4, 4][stage];
    for (let i = 0; i < pairs; i++) {
      const t = 0.3 + (i / Math.max(1, pairs)) * 0.55;
      const [x, y] = at(t);
      for (const side of [-1, 1]) {
        ctx.save(); ctx.translate(x, y);
        ctx.rotate(wilted ? side * 0.4 + 1.2 : side * -0.6);
        ctx.fillStyle = wilted ? '#8fae4a' : '#4fbf4f'; ctx.strokeStyle = '#1e5a26'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(side * 34, 0, 34, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
    const [tx, ty] = at(1);
    if (stage === 1) {
      // Two round seed leaves on a new sprout.
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#7ad36a'; ctx.strokeStyle = '#1e5a26'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(tx + side * 18, ty, 18, 10, side * -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    if (stage === 4) {
      ctx.fillStyle = '#7ad36a'; ctx.strokeStyle = '#1e5a26'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(tx, ty - 8, 12, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (stage === 5) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.fillStyle = wilted ? '#d9a3b8' : '#ff6fa8'; ctx.strokeStyle = '#9a2a5a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(tx + Math.cos(a) * 24, ty + Math.sin(a) * 24, 18, 11, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(tx, ty, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  });
}

function nightPainter() {
  return paint(960, 720, (ctx, w, h) => { ctx.fillStyle = 'rgba(10, 18, 50, 0.6)'; ctx.fillRect(0, 0, w, h); });
}

function frostPainter() {
  return paint(960, 720, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(190, 225, 255, 0.35)'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    const r = rng(5);
    for (let i = 0; i < 26; i++) {
      const x = r() * w; const y = r() * 560; const s = 8 + r() * 12;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI;
        ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s); ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); ctx.stroke();
      }
    }
  });
}

const NEED_SWITCHES = [
  ['Light', 'light', 'LIGHT', '#ffd94a', 'the light'],
  ['Water', 'water', 'WATER', '#8fd0ff', 'the water'],
  ['Warmth', 'warm', 'WARMTH', '#ffab70', 'the warmth'],
];

function needSwitchScript(v, word) {
  return `
when flag clicked:
    switch costume to "on"

when this sprite clicked:
    start sound "click"
    if ((${v}) = 1) then:
        set "${v}" to 0
        switch costume to "off"
    else:
        set "${v}" to 1
        switch costume to "on"
    broadcast "look"
`;
}

const PLANT_LOOK = `
    if ((water) = 0) then:
${[0, 1, 2, 3, 4, 5].map((s) => `        if ((growth) = ${s}) then:\n            switch costume to "wilted ${s}"`).join('\n')}
    else:
${[0, 1, 2, 3, 4, 5].map((s) => `        if ((growth) = ${s}) then:\n            switch costume to "healthy ${s}"`).join('\n')}
    clear graphic effects
    if ((light) = 0) then:
        set "brightness" effect to 30
        set "color" effect to 12
    if ((warm) = 0) then:
        set "brightness" effect to -15`;

const plantNeeds = {
  id: 'what-plants-need', title: 'What Does a Plant Need?', kind: 'Simulation', grades: [3, 4], subject: 'Life Science',
  blurb: 'Grow a seed into a flower, then be the scientist: switch off the light, the water or the warmth and see what happens.',
  learn: 'That a plant needs light, water and warmth to grow, what goes wrong without each one, and how a fair test changes just one thing at a time.',
  backdrops: [{ name: 'Windowsill', paint: windowsillBackdrop }],
  variables: { light: 1, water: 1, warm: 1, growth: 0, day: 0 },
  monitors: [['day', 'normal', 8, 8], ['growth', 'normal', 8, 34]],
  sounds: ['tune-playful'],
  sprites: [
    { name: 'Plant', costumes: [0, 1, 2, 3, 4, 5].flatMap((s) => [[`healthy ${s}`, plantPainter(s, false)], [`wilted ${s}`, plantPainter(s, true)]]), x: -40, y: 50, sounds: ['magic', 'chime'] },
    { name: 'Night', costumes: [['dark', nightPainter()]], x: 0, y: 0, visible: false },
    { name: 'Frost', costumes: [['frost', frostPainter()]], x: 0, y: 0, visible: false },
    ...NEED_SWITCHES.map(([name, , word, fill], i) => ({
      name, costumes: [['on', label(`${word}: ON`, fill, '#1e2a3a', 26)], ['off', label(`${word}: OFF`, '#b8c0c8', '#4a5560', 26)]],
      x: 150, y: 70 - i * 44, sounds: ['click'],
    })),
    { name: 'New seed', costumes: [['button', label('PLANT A NEW SEED', '#b8f0a0', '#1e2a3a', 22)]], x: 150, y: -70, sounds: ['pop'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "light" to 1
    set "water" to 1
    set "warm" to 1
    set "growth" to 0
    set "day" to 0
    show caption "A seed is planted. It has LIGHT, WATER and WARMTH. Watch it grow, one day at a time!"
    start sound "tune-playful"
    forever:
        wait 1.5 seconds
        change "day" by 1
        broadcast "new day" and wait
`,
    Plant: `
when flag clicked:
    switch costume to "healthy 0"
    clear graphic effects

when I receive "look":
${PLANT_LOOK}

when I receive "new day":
    if ((water) = 0) then:
        show caption "No water! The plant WILTS: it droops and stops growing. Roots take in the water a plant needs."
    else:
        if ((light) = 0) then:
            show caption "No light! A plant uses light to make its own food. In the dark it goes pale and weak."
        else:
            if ((warm) = 0) then:
                show caption "Too cold! Most plants grow very slowly, or not at all, when it is cold."
            else:
                if ((growth) < 5) then:
                    change "growth" by 1
                    start sound "magic"
                    show caption (join (join "Day " (day)) ": light, water and warmth, so the plant grows!")
                    if ((growth) = 5) then:
                        start sound "chime"
                        show caption "It flowered! Now be the scientist: switch ONE thing off, then click PLANT A NEW SEED."
    broadcast "look" and wait
`,
    Night: `
when flag clicked:
    hide

when I receive "look":
    if ((light) = 0) then:
        show
        go to "front" layer
        go "backward" 4 layers
    else:
        hide
`,
    Frost: `
when flag clicked:
    hide

when I receive "look":
    if ((warm) = 0) then:
        show
        go to "front" layer
        go "backward" 4 layers
    else:
        hide
`,
    ...Object.fromEntries(NEED_SWITCHES.map(([name, v, , , word]) => [name, needSwitchScript(v, word)])),
    'New seed': `
when this sprite clicked:
    start sound "pop"
    set "growth" to 0
    set "day" to 0
    show caption "A fresh seed. Change only ONE thing at a time: that makes it a FAIR TEST."
    broadcast "look"
`,
  },
  picture: [[200]],
  check: [{ frames: 260 }, { expect: { growth: 5 } }, { click: 'Water' }, { frames: 10 }, { click: 'New seed' }, { frames: 200 }, { expect: { growth: 0 } },
    { click: 'Water' }, { click: 'Light' }, { frames: 100 }, { click: 'Light' }, { click: 'Warmth' }, { frames: 100 }, { expect: { growth: 0 } }, { click: 'Warmth' }, { frames: 60 }],
};

// =====================================================================================================
// 11. Who Lives Where? Adaptations (grades 3-5, Game)
// =====================================================================================================

function biomePainter(kind) {
  return paint(300, 224, (ctx, w, h) => {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(4, 4, w - 8, h - 8, 18); ctx.clip();
    if (kind === 'desert') {
      ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#ffd08a', '#ffeccb']); ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(240, 50, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8a85a'; ctx.beginPath(); ctx.moveTo(0, 170); ctx.quadraticCurveTo(90, 110, 180, 165); ctx.quadraticCurveTo(240, 130, 300, 160); ctx.lineTo(300, 224); ctx.lineTo(0, 224); ctx.fill();
      ctx.fillStyle = '#d18e43'; ctx.beginPath(); ctx.moveTo(0, 200); ctx.quadraticCurveTo(150, 160, 300, 205); ctx.lineTo(300, 224); ctx.lineTo(0, 224); ctx.fill();
    } else if (kind === 'polar') {
      ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#a9d8ff', '#eaf6ff']); ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#9cc4e4'; ctx.lineWidth = 3;
      blob(ctx, [[0, 150], [60, 120], [120, 140], [150, 112], [220, 135], [300, 120], [300, 224], [0, 224]], '#ffffff', '#9cc4e4', 3);
      ctx.fillStyle = '#3d8fd6'; ctx.fillRect(0, 190, w, 40);
      ctx.fillStyle = '#ffffff'; blob(ctx, [[30, 200], [90, 196], [100, 210], [20, 212]], '#e8f4ff', '#9cc4e4', 2);
      ctx.fillStyle = '#ffffff';
      const r = rng(9);
      for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.arc(r() * w, r() * 110, 3, 0, Math.PI * 2); ctx.fill(); }
    } else if (kind === 'rainforest') {
      ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#2f7d3a', '#185c28']); ctx.fillRect(0, 0, w, h);
      const r = rng(21);
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = ['#3fa34d', '#57c25e', '#2a8a3a'][i % 3];
        ctx.beginPath(); ctx.arc(r() * w, r() * 120, 26 + r() * 20, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#6b4a2b'; for (const x of [60, 160, 250]) ctx.fillRect(x, 110, 16, 120);
      ctx.strokeStyle = '#7fd36a'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(110, 0); ctx.bezierCurveTo(90, 60, 140, 100, 115, 170); ctx.stroke();
    } else {
      ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#4fb6ff', '#0b4f9c']); ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 4;
      for (const [x, y] of [[40, 30], [140, 24], [240, 34]]) { ctx.beginPath(); ctx.arc(x, y, 16, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      ctx.fillStyle = '#e8d29a'; ctx.beginPath(); ctx.moveTo(0, 200); ctx.quadraticCurveTo(150, 175, 300, 205); ctx.lineTo(300, 224); ctx.lineTo(0, 224); ctx.fill();
      ctx.strokeStyle = '#ff7b7b'; ctx.lineWidth = 6;
      for (const x of [50, 70, 240]) { ctx.beginPath(); ctx.moveTo(x, 205); ctx.lineTo(x - 6, 170); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      for (const [x, y] of [[200, 120], [210, 90], [205, 60]]) { ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    ctx.lineWidth = 6; ctx.strokeStyle = '#1e2a3a';
    ctx.beginPath(); ctx.roundRect(4, 4, w - 8, h - 8, 18); ctx.stroke();
    const name = { desert: 'DESERT', polar: 'POLAR ICE', rainforest: 'RAINFOREST', ocean: 'OCEAN' }[kind];
    ctx.font = '700 30px "Fredoka", "Nunito", system-ui, sans-serif';
    const tw = ctx.measureText(name).width;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2 - 14, h - 56, tw + 28, 40, 12); ctx.fill();
    text(ctx, name, w / 2, h - 36, 30, '#1e2a3a');
  });
}

function wildBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, w, h, ['#fff6d6', '#ffe0ec', '#dff3ff']);
  ctx.fillRect(0, 0, w, h);
  // A spotlight in the middle for the animal.
  const g = ctx.createRadialGradient(480, 270, 10, 480, 270, 170);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(300, 80, 360, 380);
  text(ctx, 'Where does it live?', 480, 34, 28, '#6a3a8a');
}

// [sprite, habitat, the fact shown when it is placed right]
const WILD = [
  ['Camel', 'desert', 'Yes, the DESERT! A camel\'s hump stores FAT, not water. Wide feet stop it sinking in sand, and long eyelashes keep sand out.'],
  ['Whale', 'ocean', 'Yes, the OCEAN! A whale breathes air through a blowhole on top of its head, and a thick layer of blubber keeps it warm.'],
  ['Sloth', 'rainforest', 'Yes, the RAINFOREST! Long curved claws let a sloth hang from branches. Green algae grow in its fur and may help it hide.'],
  ['Walrus', 'polar', 'Yes, POLAR ICE! Thick blubber keeps a walrus warm in icy water, and it uses its long tusks to pull itself up onto the ice.'],
  ['Cactus', 'desert', 'Yes, the DESERT! A cactus stores water in its thick stem. Its spines are special leaves that lose very little water.'],
  ['Narwhal', 'polar', 'Yes, POLAR ICE! The narwhal lives in cold Arctic seas. Its long tusk is really a tooth that grows out through its lip.'],
  ['Fish', 'ocean', 'Yes, the OCEAN! Gills take oxygen out of the water, and a smooth, streamlined shape helps a fish slip through it.'],
  ['Parrot', 'rainforest', 'Yes, the RAINFOREST! A strong curved beak cracks hard nuts, and two toes forward and two back grip the branches.'],
];

const BIOMES = [['Desert', 'desert', -158, 106], ['Polar', 'polar', 158, 106], ['Rainforest', 'rainforest', -158, -14], ['Ocean', 'ocean', 158, -14]];

function wildAnimalScript(i, size) {
  return `
when flag clicked:
    hide

when I receive "show animal":
    if ((round) = ${i + 1}) then:
        go to x: 0 y: 30
        set size to 10 %
        show
        go to "front" layer
        repeat 10:
            change size by ${size / 10}
    else:
        hide

when I receive "right":
    if ((round) = ${i + 1}) then:
        repeat 3:
            change y by 10
            wait 0.1 seconds
            change y by -10
            wait 0.1 seconds
`;
}

const habitatMatch = {
  id: 'who-lives-where', title: 'Who Lives Where? Adaptations', kind: 'Game', grades: [3, 5], subject: 'Life Science',
  blurb: 'A camel, a walrus, a sloth, a cactus... click the habitat each one is built for, and find out how its body helps it survive.',
  learn: 'What an adaptation is, and how living things in the desert, polar ice, rainforest and ocean have bodies suited to where they live.',
  backdrops: [{ name: 'Habitats', paint: wildBackdrop }],
  variables: { round: 1, score: 0, pick: '', home: '', busy: 0 },
  monitors: [['score', 'normal', 200, 54]],
  sounds: ['chime', 'hit', 'win', 'tune-wonder'],
  sprites: [
    ...BIOMES.map(([name, kind, x, y]) => ({ name, costumes: [['tile', biomePainter(kind)]], x, y, sounds: ['pop'] })),
    { name: 'Camel', costumes: [['camel', emoji('🐪', 150)]], x: 0, y: 30, visible: false },
    { name: 'Whale', lib: 'animal-whale', use: ['whale'], x: 0, y: 30, visible: false },
    { name: 'Sloth', lib: 'animal-sloth', use: ['sloth'], x: 0, y: 30, visible: false },
    { name: 'Walrus', lib: 'animal-walrus', use: ['walrus'], x: 0, y: 30, visible: false },
    { name: 'Cactus', costumes: [['cactus', emoji('🌵', 150)]], x: 0, y: 30, visible: false },
    { name: 'Narwhal', lib: 'animal-narwhal', use: ['narwhal'], x: 0, y: 30, visible: false },
    { name: 'Fish', lib: 'creature-fish-blue', use: ['swim a', 'swim b'], x: 0, y: 30, visible: false },
    { name: 'Parrot', lib: 'animal-parrot', use: ['parrot'], x: 0, y: 30, visible: false },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "round" to 1
    set "score" to 0
    set "busy" to 0
    show caption "Every living thing has a body built for where it lives. Click the HABITAT where this one belongs!"
    start sound "tune-wonder"
    broadcast "show animal"

when I receive "picked":
    if ((busy) = 0) then:
        set "busy" to 1
${WILD.map(([, hab], i) => `        if ((round) = ${i + 1}) then:\n            set "home" to "${hab}"`).join('\n')}
        if ((pick) = (home)) then:
            change "score" by 1
            start sound "chime"
            broadcast "right"
${WILD.map(([, , fact], i) => `            if ((round) = ${i + 1}) then:\n                show caption "${fact}"`).join('\n')}
            wait 4.5 seconds
            change "round" by 1
            if ((round) > ${WILD.length}) then:
                start sound "win"
                show caption "All ${WILD.length} matched! A body part or behaviour that helps a living thing survive where it lives is called an ADAPTATION."
                broadcast "show animal"
            else:
                broadcast "show animal"
                show caption "Where does this one live? Look at its body for clues."
                set "busy" to 0
        else:
            start sound "hit"
            show caption "Not quite! What is this body built for: heat, cold, trees or water? Try another habitat."
            set "busy" to 0
`,
    ...Object.fromEntries(BIOMES.map(([name, kind]) => [name, `
when this sprite clicked:
    start sound "pop"
    repeat 2:
        change "brightness" effect by 20
        wait 0.06 seconds
    clear graphic effects
    if ((busy) = 0) then:
        set "pick" to "${kind}"
        broadcast "picked"
`])),
    ...Object.fromEntries(WILD.map(([name], i) => [name, wildAnimalScript(i, { Camel: 110, Cactus: 100, Fish: 150, Whale: 50, Sloth: 50, Walrus: 50, Narwhal: 50, Parrot: 50 }[name])])),
  },
  picture: [[60]],
  check: [{ frames: 40 }, { click: 'Ocean' }, { frames: 20 },
    ...WILD.flatMap(([, hab]) => [{ click: BIOMES.find((b) => b[1] === hab)[0] }, { frames: 145 }]),
    { expect: { score: 8 } }],
};

// =====================================================================================================
// 12. Sense Detective: Your Five Senses (grades 3-4, Game)
// =====================================================================================================

const SENSES = [
  ['Eye', '👁️', 'SIGHT', 'sight', -184, 'magic', 'SIGHT: light bounces off things and into your eyes. The back of each eye sends messages to your brain, and you see.'],
  ['Ear', '👂', 'HEARING', 'hearing', -92, 'chime', 'HEARING: sounds are vibrations in the air. They shake your eardrum, and your inner ear sends messages to your brain.'],
  ['Nose', '👃', 'SMELL', 'smell', 0, 'whoosh', 'SMELL: tiny bits of a smell float through the air into your nose. A lot of what we call flavour is really smell!'],
  ['Tongue', '👅', 'TASTE', 'taste', 92, 'pop', 'TASTE: taste buds on your tongue sense sweet, sour, salty, bitter and savoury tastes.'],
  ['Hand', '✋', 'TOUCH', 'touch', 184, 'knock', 'TOUCH: your skin feels pressure, heat, cold and pain. Your fingertips are some of the most sensitive spots.'],
];

// [costume, emoji, the question, the sense]
const SENSE_ITEMS = [
  ['rainbow', '🌈', 'Which sense tells you a rainbow is colourful?', 'sight'],
  ['drum', '🥁', 'Which sense tells you the drum is LOUD?', 'hearing'],
  ['lemon', '🍋', 'Which sense tells you a lemon is SOUR?', 'taste'],
  ['teddy', '🧸', 'Which sense tells you the teddy bear is SOFT?', 'touch'],
  ['sock', '🧦', 'Which sense tells you this old sock is STINKY?', 'smell'],
  ['bell', '🔔', 'Which sense tells you the bell is ringing?', 'hearing'],
  ['ice', '🧊', 'Which sense tells you an ice cube is COLD?', 'touch'],
  ['rose', '🌹', 'Which sense tells you a rose smells sweet?', 'smell'],
  ['honey', '🍯', 'Which sense tells you honey is SWEET?', 'taste'],
];

function sensesBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#ffe6f2', '#e6f0ff']);
  ctx.fillRect(0, 0, w, h);
  const r = rng(3);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = ['rgba(255,190,90,0.35)', 'rgba(120,200,255,0.35)', 'rgba(190,140,255,0.35)'][i % 3];
    ctx.beginPath(); ctx.arc(r() * w, r() * h, 6 + r() * 16, 0, Math.PI * 2); ctx.fill();
  }
  // A brain at the top, with nerves to each sense.
  ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 5; ctx.setLineDash([10, 8]);
  for (const s of SENSES) { ctx.beginPath(); ctx.moveTo(480, 120); ctx.lineTo((s[4] + 240) * 2, 200); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffb3d1'; ctx.strokeStyle = '#a0306a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(480, 84, 74, 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 3;
  for (const [x, y] of [[440, 70], [480, 60], [520, 74], [455, 100], [505, 104]]) { ctx.beginPath(); ctx.arc(x, y, 14, 0.3, Math.PI * 1.6); ctx.stroke(); }
  text(ctx, 'BRAIN', 480, 84, 22, '#6a1a44');
  // A shelf for each sense, with its name.
  for (const s of SENSES) {
    const x = (s[4] + 240) * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = '#7a8aa0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x - 80, 210, 160, 170, 20); ctx.fill(); ctx.stroke();
    text(ctx, s[2], x, 395, 24, '#1e2a3a');
  }
  // The spot where the mystery things appear.
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]);
  ctx.beginPath(); ctx.ellipse(480, 500, 90, 56, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.setLineDash([]);
}

function senseScript([name, , word, sense, x, sound, fact]) {
  return `
when flag clicked:
    set "seen" to 0
    go to x: ${x} y: 50
    set size to 100 %

when this sprite clicked:
    if ((mode) = "explore") then:
        broadcast "explain ${sense}"
    else:
        if ((busy) = 0) then:
            set "pick" to "${sense}"
            broadcast "picked"

when I receive "explain ${sense}":
    start sound "${sound}"
    if ((seen) = 0) then:
        set "seen" to 1
        change "explored" by 1
    show caption "${fact}"
    repeat 3:
        change size by 12
        wait 0.08 seconds
        change size by -12
        wait 0.08 seconds
    broadcast "nerve ${x}"
`;
}

const fiveSenses = {
  id: 'five-senses', title: 'Sense Detective: Your Five Senses', kind: 'Game', grades: [3, 4], subject: 'Life Science',
  blurb: 'Click your eyes, ears, nose, tongue and hand to learn how each sense works, then solve nine mystery things with the right sense.',
  learn: 'The five senses (sight, hearing, smell, taste and touch), the body part for each, and how every sense sends messages along nerves to the brain.',
  backdrops: [{ name: 'Senses', paint: sensesBackdrop }],
  variables: { mode: 'explore', explored: 0, score: 0, item: 0, pick: '', want: '', busy: 0 },
  monitors: [['explored', 'normal', 8, 8], ['score', 'normal', 8, 34]],
  sounds: ['chime', 'hit', 'win', 'tune-playful'],
  sprites: [
    ...SENSES.map(([name, em]) => ({ name, costumes: [[name.toLowerCase(), emoji(em, 110)]], x: 0, y: 50, variables: { seen: 0 }, sounds: ['magic', 'chime', 'whoosh', 'pop', 'knock'] })),
    { name: 'Signal', costumes: [['spark', circle(9, '#fff27a', '#ff9f1c', 4)]], x: 0, y: 120, visible: false },
    { name: 'Thing', costumes: SENSE_ITEMS.map(([c, em]) => [c, emoji(em, 110)]), x: 0, y: -55, visible: false },
    { name: 'Play', costumes: [['button', label('PLAY THE GAME', '#ffc93c', '#1e2a3a', 24)]], x: 165, y: 150, sounds: ['power-up'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "mode" to "explore"
    set "explored" to 0
    set "score" to 0
    set "item" to 0
    set "busy" to 0
    start sound "tune-playful"
    show caption "Your senses tell your brain about the world. Here is SIGHT..."
    wait 1.5 seconds
    broadcast "explain sight"
    wait 6 seconds
    if ((mode) = "explore") then:
        show caption "Now click the ear, nose, tongue and hand. Then click PLAY THE GAME."

when I receive "picked":
    if ((busy) = 0) then:
        set "busy" to 1
        if ((pick) = (want)) then:
            change "score" by 1
            start sound "chime"
            show caption (join (join "Yes! You use " (want)) ". Your sense organs send the message along nerves to your brain.")
            broadcast "got it" and wait
            wait 1.5 seconds
            broadcast "next thing"
        else:
            start sound "hit"
            show caption "Not that one! Think: would you SEE it, HEAR it, SMELL it, TASTE it or TOUCH it?"
            set "busy" to 0

when I receive "next thing":
    change "item" by 1
    if ((item) > ${SENSE_ITEMS.length}) then:
        start sound "win"
        show caption (join (join "Case closed! You scored " (score)) " out of ${SENSE_ITEMS.length}. Scientists say we have more senses too, like BALANCE.")
        set "mode" to "done"
    else:
${SENSE_ITEMS.map(([, , q, s], i) => `        if ((item) = ${i + 1}) then:\n            set "want" to "${s}"\n            show caption "${q}"`).join('\n')}
        broadcast "show thing"
        set "busy" to 0
`,
    ...Object.fromEntries(SENSES.map((s) => [s[0], senseScript(s)])),
    Signal: `
when flag clicked:
    hide
${SENSES.map((s) => `
when I receive "nerve ${s[4]}":
    go to x: ${s[4]} y: 50
    show
    glide 0.6 secs to x: 0 y: 138
    hide`).join('\n')}
`,
    Thing: `
when flag clicked:
    hide

when I receive "show thing":
${SENSE_ITEMS.map(([c], i) => `    if ((item) = ${i + 1}) then:\n        switch costume to "${c}"`).join('\n')}
    go to x: 0 y: -55
    set size to 20 %
    show
    repeat 8:
        change size by 10

when I receive "got it":
${SENSES.map((s) => `    if ((want) = "${s[3]}") then:\n        glide 0.5 secs to x: ${s[4]} y: 40`).join('\n')}
    repeat 8:
        change size by -10
    hide
`,
    Play: `
when this sprite clicked:
    if ((mode) = "explore") then:
        start sound "power-up"
        set "mode" to "game"
        set "score" to 0
        set "item" to 0
        hide
        broadcast "next thing"
`,
  },
  picture: [[110]],
  check: [{ frames: 60 }, { click: 'Eye' }, { frames: 30 }, { click: 'Ear' }, { frames: 30 }, { click: 'Nose' }, { frames: 30 }, { click: 'Tongue' }, { frames: 30 }, { click: 'Hand' }, { frames: 30 },
    { expect: { explored: 5 } }, { click: 'Play' }, { frames: 30 }, { click: 'Nose' }, { frames: 10 },
    ...SENSE_ITEMS.flatMap(([, , , s]) => [{ click: SENSES.find((x) => x[3] === s)[0] }, { frames: 90 }]),
    { expect: { score: 9 } }],
};

// =====================================================================================================
// 13. Round the Body Twice: Blood Circulation (grades 6-8, Simulation)
// =====================================================================================================

// One description of the blood's route, used twice: to paint the vessels and to glide the cells.
// Points are stage steps. A cell starts in the right atrium (RA), goes to one lung (side s = -1 or 1),
// back to the left atrium (LA), out of the left ventricle (LV) to the body at x = b, and home to RA.
const CIRC = {
  RA: [-28, 52], RV: [-24, 10], LA: [28, 52], LV: [24, 10],
  lungTop: (s) => [s * 78, 142], lung: (s) => [s * 78, 116], lungOut: (s) => [s * 30, 98],
  trunk: [[-6, 40], [-6, 88]],
  aorta: [[52, 30], [62, 80], [100, 64], [100, -42]],
  body: (b) => [b, -74],
  cava: [[-100, -42], [-100, 64], [-62, 80]],
  bodyXs: [-150, -75, 0, 75, 150],
};
const stepPx = ([x, y]) => [(x + 240) * 2, (180 - y) * 2];

function vessel(ctx, pts, colour) {
  ctx.strokeStyle = colour; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(...stepPx(pts[0]));
  for (const p of pts.slice(1)) ctx.lineTo(...stepPx(p));
  ctx.stroke();
}

function circulationBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#fdf1f4', '#f3e6ff']);
  ctx.fillRect(0, 0, w, h);
  // The lungs.
  for (const s of [-1, 1]) {
    const [cx, cy] = stepPx([s * 78, 128]);
    ctx.fillStyle = '#ffc2d4'; ctx.strokeStyle = '#c2457a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(cx, cy, 78, 62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(194,69,122,0.45)'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(cx - 40 + i * 20, cy + 6, 12, 0, Math.PI); ctx.stroke(); }
  }
  text(ctx, 'LUNGS', 480, 40, 28, '#8a1f4f');
  // The body's capillary bed.
  const [bx, by] = stepPx([0, -74]);
  ctx.fillStyle = '#ffe2b8'; ctx.strokeStyle = '#c88a3a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(bx - 380, by - 34, 760, 68, 24); ctx.fill(); ctx.stroke();
  // The vessels: blue where the blood is low in oxygen, red where it is rich in it.
  const blue = 'rgba(70,120,230,0.45)'; const red = 'rgba(225,45,60,0.45)';
  for (const s of [-1, 1]) {
    vessel(ctx, [CIRC.RV, ...CIRC.trunk, CIRC.lungTop(s), CIRC.lung(s)], blue);
    vessel(ctx, [CIRC.lung(s), CIRC.lungOut(s), CIRC.LA], red);
  }
  for (const b of CIRC.bodyXs) {
    vessel(ctx, [CIRC.LV, ...CIRC.aorta, CIRC.body(b)], red);
    vessel(ctx, [CIRC.body(b), ...CIRC.cava, CIRC.RA], blue);
  }
  ctx.fillStyle = 'rgba(255,226,184,0.85)'; ctx.beginPath(); ctx.roundRect(bx - 200, by - 16, 400, 32, 10); ctx.fill();
  text(ctx, 'BODY: brain, muscles, gut, skin...', bx, by, 22, '#7a4a10', 'center', 700);
  // The key.
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = '#9aa4b0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(724, 250, 226, 120, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e0303c'; ctx.beginPath(); ctx.arc(748, 284, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'oxygen-rich', 768, 284, 20, '#1e2a3a', 'left', 600);
  ctx.fillStyle = '#3f6fe0'; ctx.beginPath(); ctx.arc(748, 336, 11, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'oxygen-poor', 768, 336, 20, '#1e2a3a', 'left', 600);
}

function heartPainter() {
  return paint(150, 130, (ctx) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(75, 124);
    ctx.bezierCurveTo(10, 80, 0, 40, 18, 18);
    ctx.bezierCurveTo(36, -2, 68, 4, 75, 26);
    ctx.bezierCurveTo(82, 4, 114, -2, 132, 18);
    ctx.bezierCurveTo(150, 40, 140, 80, 75, 124);
    ctx.closePath();
    ctx.fillStyle = '#c93a4a'; ctx.fill();
    ctx.clip();
    // The right side of the heart (on the viewer's LEFT) holds oxygen-poor blood.
    ctx.fillStyle = 'rgba(80,110,220,0.55)'; ctx.fillRect(0, 0, 74, 130);
    ctx.strokeStyle = '#ffe3e8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(75, 20); ctx.lineTo(75, 124); ctx.moveTo(10, 62); ctx.lineTo(140, 62); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#5a0f1a'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(75, 124); ctx.bezierCurveTo(10, 80, 0, 40, 18, 18); ctx.bezierCurveTo(36, -2, 68, 4, 75, 26);
    ctx.bezierCurveTo(82, 4, 114, -2, 132, 18); ctx.bezierCurveTo(150, 40, 140, 80, 75, 124);
    ctx.stroke();
    text(ctx, 'RA', 44, 44, 20, '#ffffff'); text(ctx, 'LA', 106, 44, 20, '#ffffff');
    text(ctx, 'RV', 50, 84, 20, '#ffffff'); text(ctx, 'LV', 100, 84, 20, '#ffffff');
  });
}

// A glide to a point, taking a time that matches the distance and the heart rate.
function circGlide(x, y) {
  return `            set "tx" to ${x}
            set "ty" to ${y}
            glide (("sqrt" of ((((tx) - (x position)) * ((tx) - (x position))) + (((ty) - (y position)) * ((ty) - (y position))))) / (1.7 * (heart rate))) secs to x: (tx) y: (ty)`;
}

const CIRC_CAPTIONS = [
  'The RIGHT side of the heart (on your left as you look) pumps oxygen-poor blood to the LUNGS.',
  'In the lungs, blood drops off carbon dioxide and picks up oxygen. Then it flows back to the heart.',
  'The LEFT side pumps oxygen-rich blood to the whole BODY. Its wall is much thicker, because it pumps much farther.',
  'Body cells take the oxygen and give back carbon dioxide. The blood returns to the right side, and round it goes again.',
  'So blood goes round TWICE: heart, lungs, heart, then heart, body, heart. Try EXERCISE and REST, or press Q for a quiz.',
  'Real blood is always red: darker red when it is low in oxygen. Diagrams use blue to show the difference.',
  'At rest, it takes about a minute for blood to go all the way round your body and back to your heart.',
];

const circulation = {
  id: 'blood-circulation', title: 'Round the Body Twice: Blood Circulation', kind: 'Simulation', grades: [6, 8], subject: 'Life Science',
  blurb: 'Follow red blood cells through the heart, the lungs and the body. Exercise to speed the heart up, and count its beats in a day.',
  learn: 'Double circulation: the right side of the heart pumps blood to the lungs to pick up oxygen, the left side pumps it to the body, and how heart rate changes with exercise.',
  backdrops: [{ name: 'Circulation', paint: circulationBackdrop }],
  variables: { 'heart rate': 70, score: 0, quizzing: 0, 'beats in a day': 0 },
  monitors: [['heart rate', 'normal', 8, 8]],
  sounds: ['chime', 'hit', 'win'],
  sprites: [
    { name: 'Heart', costumes: [['heart', heartPainter()]], x: 0, y: 30, size: 120 },
    { name: 'Blood', costumes: [['poor', circle(8, '#3f6fe0', '#1e2a6a', 3)], ['rich', circle(8, '#e0303c', '#6a0f1a', 3)]], x: CIRC.RA[0], y: CIRC.RA[1], visible: false, variables: { s: 1, b: 0, tx: 0, ty: 0 } },
    { name: 'Exercise', costumes: [['button', label('EXERCISE', '#ffb36b', '#1e2a3a', 24)]], x: -186, y: 40, sounds: ['power-up'] },
    { name: 'Rest', costumes: [['button', label('REST', '#a8e6ff', '#1e2a3a', 24)]], x: -186, y: 2, sounds: ['power-down'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "heart rate" to 70
    set "score" to 0
    set "quizzing" to 0
    forever:
${CIRC_CAPTIONS.map((c) => `        wait until ((quizzing) = 0)\n        show caption "${c}"\n        wait 6 seconds`).join('\n')}
        wait until ((quizzing) = 0)
        set "beats in a day" to (((heart rate) * 60) * 24)
        show caption (join (join (join "At " (heart rate)) " beats a minute, your heart beats about ") (join (beats in a day) " times in a day!"))
        wait 6 seconds

when "q" key pressed:
    set "quizzing" to 1
    set "score" to 0
    ask "Which side of the heart pumps blood to the lungs: left or right?" and wait
    if ((answer) contains "right" ?) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    ask "Where does the blood pick up oxygen?" and wait
    if ((answer) contains "lung" ?) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    ask "Which ventricle has the thicker wall: left or right?" and wait
    if ((answer) contains "left" ?) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    if ((score) = 3) then:
        start sound "win"
    show caption (join (join "You scored " (score)) " out of 3! Right side to the lungs, left side (the thicker one) to the body.")
    wait 6 seconds
    set "quizzing" to 0
`,
    Heart: `
when flag clicked:
    set size to 120 %
    forever:
        set size to 130 %
        wait 0.12 seconds
        set size to 120 %
        wait ((60 / (heart rate)) - 0.12) seconds
`,
    Blood: `
when flag clicked:
    hide
    set "beats in a day" to (((heart rate) * 60) * 24)
    forever:
        create clone of "myself"
        wait (25 / (heart rate)) seconds

when I start as a clone:
    switch costume to "poor"
    go to x: ${CIRC.RA[0]} y: ${CIRC.RA[1]}
    go to "front" layer
    set "s" to ((2 * (pick random 0 to 1)) - 1)
    set "b" to (75 * (pick random -2 to 2))
    show
${[CIRC.RV, ...CIRC.trunk].map(([x, y]) => circGlide(x, y)).join('\n')}
${circGlide('(78 * (s))', CIRC.lungTop(1)[1])}
${circGlide('(78 * (s))', CIRC.lung(1)[1])}
            switch costume to "rich"
${circGlide('(30 * (s))', CIRC.lungOut(1)[1])}
${[CIRC.LA, CIRC.LV, ...CIRC.aorta].map(([x, y]) => circGlide(x, y)).join('\n')}
${circGlide('(b)', CIRC.body(0)[1])}
            switch costume to "poor"
${[...CIRC.cava, CIRC.RA].map(([x, y]) => circGlide(x, y)).join('\n')}
    delete this clone
`.replace(/\n {12}/g, '\n    '),
    Exercise: `
when this sprite clicked:
    start sound "power-up"
    set "heart rate" to 140
    set "quizzing" to 1
    show caption "EXERCISE! Muscles need more oxygen, so the heart beats faster (here 140 beats a minute) and you breathe faster too."
    wait 5 seconds
    set "quizzing" to 0
`,
    Rest: `
when this sprite clicked:
    start sound "power-down"
    set "heart rate" to 70
    set "quizzing" to 1
    show caption "REST. An adult's resting heart beats about 60 to 100 times a minute. Here it is 70."
    wait 5 seconds
    set "quizzing" to 0
`,
  },
  picture: [[200]],
  check: [{ frames: 240 }, { expect: { 'beats in a day': 100800 } }, { click: 'Exercise' }, { frames: 200 }, { click: 'Rest' }, { frames: 160 }, { press: 'q' }, { frames: 5 },
    { answer: 'the right side' }, { frames: 5 }, { answer: 'in the lungs' }, { frames: 5 }, { answer: 'left' }, { frames: 20 }, { expect: { score: 3 } }],
};

// =====================================================================================================
// 14. The Bee Waggle Dance (grades 6-8, Game)
// =====================================================================================================

const HIVE = [-120, 30];
const COMB = [120, 30];
// [sprite, angle from the Sun's direction (clockwise, degrees), distance in map steps]
const PATCHES = [['Patch A', 40, 105], ['Patch B', -90, 45], ['Patch C', 150, 115], ['Patch D', -140, 85]];
const patchAt = ([, a, r]) => [Math.round(HIVE[0] + r * Math.sin(a * Math.PI / 180)), Math.round(HIVE[1] + r * Math.cos(a * Math.PI / 180))];
const DANCE_ORDER = ['Patch A', 'Patch C', 'Patch B', 'Patch D'];

function beeDanceBackdrop(ctx, w, h) {
  ctx.fillStyle = '#fff4d6'; ctx.fillRect(0, 0, w, h);
  // OUTSIDE: the meadow from above.
  ctx.save();
  ctx.beginPath(); ctx.roundRect(10, 14, 460, 560, 20); ctx.clip();
  ctx.fillStyle = grad(ctx, 0, 0, 0, 560, ['#8fd46a', '#5fae4a']); ctx.fillRect(0, 0, 480, 600);
  const r = rng(17);
  ctx.strokeStyle = 'rgba(40,110,40,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 120; i++) { const x = r() * 470; const y = r() * 570; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4, y - 10); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = '#2f6a2a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(10, 14, 460, 560, 20); ctx.stroke();
  // The Sun's direction, from the hive.
  const [hx, hy] = stepPx(HIVE);
  ctx.strokeStyle = 'rgba(255,190,40,0.9)'; ctx.lineWidth = 5; ctx.setLineDash([14, 10]);
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, 70); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#e08a00'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(hx, 52, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, 'towards the SUN', hx + 40, 52, 20, '#7a4a00', 'left');
  // The hive.
  ctx.fillStyle = '#f0b84a'; ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(hx, hy - 24 + i * 14, 30 - Math.abs(i - 1.5) * 6, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.arc(hx, hy + 14, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'HIVE', hx, hy + 40, 18, '#1e2a3a');
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.roundRect(60, 520, 360, 40, 12); ctx.fill();
  text(ctx, 'OUTSIDE: the meadow from above', 240, 540, 20, '#1e2a3a');
  // INSIDE: the honeycomb, standing upright in the dark hive.
  ctx.save();
  ctx.beginPath(); ctx.roundRect(490, 14, 460, 560, 20); ctx.clip();
  ctx.fillStyle = '#c98a1e'; ctx.fillRect(490, 0, 470, 600);
  ctx.strokeStyle = '#a86a10'; ctx.fillStyle = '#e8a93a'; ctx.lineWidth = 3;
  const s = 22;
  for (let row = 0; row < 18; row++) {
    for (let col = 0; col < 12; col++) {
      const cx = 490 + col * s * 1.75 + (row % 2) * s * 0.875; const cy = 10 + row * s * 1.5;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; ctx.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(490, 14, 460, 560, 20); ctx.stroke();
  const [cx, cy] = stepPx(COMB);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.setLineDash([12, 10]);
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, 70); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(cx, 40); ctx.lineTo(cx - 16, 66); ctx.lineTo(cx + 16, 66); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.roundRect(cx + 26, 36, 176, 56, 12); ctx.fill();
  text(ctx, 'straight UP', cx + 114, 52, 18, '#1e2a3a'); text(ctx, 'means the SUN', cx + 114, 76, 18, '#1e2a3a');
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.roundRect(540, 520, 360, 40, 12); ctx.fill();
  text(ctx, 'INSIDE: the dance on the comb', 720, 540, 20, '#1e2a3a');
}

function beePainter() {
  return paint(96, 72, (ctx) => {
    ctx.fillStyle = 'rgba(210,240,255,0.85)'; ctx.strokeStyle = '#4a6a8a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(40, 18, 18, 13, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(54, 18, 14, 11, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffcf2e'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(44, 42, 30, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#1e2a3a'; for (const x of [28, 42, 56]) ctx.fillRect(x, 20, 6, 44);
    ctx.restore();
    ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.arc(78, 42, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(14, 42); ctx.lineTo(4, 46); ctx.lineTo(14, 48); ctx.fill();
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(84, 34); ctx.lineTo(92, 22); ctx.moveTo(80, 32); ctx.lineTo(84, 20); ctx.stroke();
  });
}

function patchPainter(letter) {
  return paint(96, 96, (ctx) => {
    const cols = ['#ffffff', '#ffd23f', '#ff8fc0', '#b28dff', '#ffffff'];
    [[30, 34], [64, 30], [24, 64], [56, 62], [76, 58]].forEach(([x, y], i) => {
      ctx.fillStyle = cols[i];
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#f0a020'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(48, 48, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, letter, 48, 49, 22, '#1e2a3a');
  });
}

const waggleDance = {
  id: 'bee-waggle-dance', title: 'The Bee Waggle Dance', kind: 'Game', grades: [6, 8], subject: 'Life Science',
  blurb: 'A honeybee dances on the comb to tell her sisters where the flowers are. Read the angle of her waggle and find the right patch.',
  learn: 'How honeybees communicate: the angle of the waggle run from straight up gives the food\'s direction from the Sun, and a longer waggle means food farther away.',
  backdrops: [{ name: 'Meadow and comb', paint: beeDanceBackdrop }],
  variables: { round: 1, score: 0, angle: 40, waggle: 30, answered: 0, want: '', pick: '' },
  monitors: [['score', 'normal', 14, 14]],
  sounds: ['chime', 'hit', 'win', 'tune-wonder'],
  sprites: [
    ...PATCHES.map((p) => { const [x, y] = patchAt(p); return { name: p[0], costumes: [['flowers', patchPainter(p[0].slice(-1))]], x, y, size: 80, sounds: ['pop'] }; }),
    { name: 'Dancer', costumes: [['bee', beePainter()]], x: COMB[0], y: COMB[1], size: 80, variables: { w: 1, side: 1 } },
    { name: 'Forager', costumes: [['bee', beePainter()]], x: HIVE[0], y: HIVE[1], size: 55, visible: false },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "round" to 1
    set "score" to 0
    start sound "tune-wonder"
    show caption "A bee DANCES in the hive to tell her sisters where flowers are. Read her waggle, then click that patch!"
    broadcast "dance"

when I receive "picked":
    set "answered" to 1
    if ((pick) = (want)) then:
        change "score" by 1
        start sound "chime"
        broadcast "fly"
        if ((angle) > 0) then:
            show caption (join (join "Yes! She waggled " (angle)) " degrees RIGHT of straight up, so the food is that far RIGHT of the Sun.")
        else:
            show caption (join (join "Yes! She waggled " (0 - (angle))) " degrees LEFT of straight up, so the food is that far LEFT of the Sun.")
        wait 4 seconds
        show caption (join (join "Her waggle run (the white line) lasted about " ((round (((waggle) / 30) * 10)) / 10)) " seconds. The longer the waggle, the farther away the food.")
        wait 4 seconds
        change "round" by 1
        if ((round) > ${DANCE_ORDER.length}) then:
            start sound "win"
            show caption "You read every dance! Karl von Frisch worked out this bee language and shared a Nobel Prize for it in 1973."
            wait 5 seconds
            show caption "As the Sun moves across the sky during the day, the bees change the angle of their dance to match."
        else:
            show caption "Here is a new dance. Which patch is she talking about?"
            broadcast "dance"
    else:
        start sound "hit"
        show caption "Not that patch. Compare her waggle's angle from straight UP with each patch's angle from the SUN."
        wait 2 seconds
        set "answered" to 0
        broadcast "dance"
`,
    ...Object.fromEntries(PATCHES.map(([name]) => [name, `
when this sprite clicked:
    if ((answered) = 0) then:
        start sound "pop"
        set "pick" to "${name}"
        broadcast "picked"
        repeat 2:
            change size by 12
            wait 0.06 seconds
            change size by -12
            wait 0.06 seconds
`])),
    Dancer: `
when I receive "dance":
    set "answered" to 0
${DANCE_ORDER.map((name, i) => { const p = PATCHES.find((q) => q[0] === name); return `    if ((round) = ${i + 1}) then:\n        set "want" to "${name}"\n        set "angle" to ${p[1]}\n        set "waggle" to ${Math.round(p[2] * 0.3)}`; }).join('\n')}
    set "side" to 1
    repeat until ((answered) = 1):
        erase all
        go to x: ${COMB[0]} y: ${COMB[1]}
        set "w" to 1
        set pen color to "#ffffff"
        set pen size to 5
        pen down
        repeat (waggle):
            point in direction ((angle) + (25 * (w)))
            move 2 steps
            set "w" to (0 - (w))
        pen up
        point in direction ((angle) - (90 * (side)))
        glide 0.5 secs to x: ((${COMB[0]} + ((0.9 * (waggle)) * ("sin" of (angle)))) - ((26 * (side)) * ("cos" of (angle)))) y: ((${COMB[1]} + ((0.9 * (waggle)) * ("cos" of (angle)))) + ((26 * (side)) * ("sin" of (angle))))
        point in direction ((angle) + 180)
        glide 0.5 secs to x: ${COMB[0]} y: ${COMB[1]}
        set "side" to (0 - (side))
        wait 0.2 seconds
`,
    Forager: `
when flag clicked:
    hide

when I receive "fly":
    go to x: ${HIVE[0]} y: ${HIVE[1]}
    show
    go to "front" layer
${DANCE_ORDER.map((name, i) => { const [x, y] = patchAt(PATCHES.find((q) => q[0] === name)); return `    if ((round) = ${i + 1}) then:\n        point towards "${name}"\n        glide 1.5 secs to x: ${x} y: ${y}`; }).join('\n')}
    wait 1 seconds
    point towards "Dancer"
    glide 1.5 secs to x: ${HIVE[0]} y: ${HIVE[1]}
    hide
`,
  },
  picture: [[75]],
  check: [{ frames: 120 }, { click: 'Patch B' }, { frames: 70 }, { click: 'Patch A' }, { frames: 250 }, { click: 'Patch C' }, { frames: 250 }, { click: 'Patch B' }, { frames: 250 }, { click: 'Patch D' }, { frames: 120 },
    { expect: { score: 4 } }, { frames: 200 }],
};

// =====================================================================================================
// 15. How Fast Are Your Nerves? Reaction Time (grades 6-8, Game)
// =====================================================================================================

// The signal's path through the body (stage steps): eye, brain, down the spinal cord, along the arm.
const NERVE = { eye: [-143, 110], brain: [-163, 120], neck: [-170, 76], shoulder: [-170, 40], elbow: [-104, 4], hand: [-26, -14], spine: [-172, -10] };

function nervesBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, w, h, ['#e6f4ff', '#f6e8ff']);
  ctx.fillRect(0, 0, w, h);
  // A person, side on, reaching for the button.
  const P = (k) => stepPx(NERVE[k]);
  ctx.fillStyle = '#ffd9b8'; ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(...stepPx([-196, 72]), 80, 270, 26); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 34; ctx.strokeStyle = '#7a4a2a';
  ctx.beginPath(); ctx.moveTo(...P('shoulder')); ctx.lineTo(...P('elbow')); ctx.lineTo(...P('hand')); ctx.stroke();
  ctx.lineWidth = 26; ctx.strokeStyle = '#ffd9b8';
  ctx.beginPath(); ctx.moveTo(...P('shoulder')); ctx.lineTo(...P('elbow')); ctx.lineTo(...P('hand')); ctx.stroke();
  ctx.lineWidth = 5; ctx.strokeStyle = '#7a4a2a';
  ctx.beginPath(); ctx.arc(...stepPx([-165, 110]), 50, 0, Math.PI * 2); ctx.fillStyle = '#ffd9b8'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5a3a1e'; ctx.beginPath(); ctx.arc(...stepPx([-165, 118]), 50, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.arc(...P('eye'), 6, 0, Math.PI * 2); ctx.fill();
  // The nervous system the signal takes.
  ctx.fillStyle = 'rgba(255,170,210,0.9)'; ctx.strokeStyle = '#b03a7a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(...P('brain'), 34, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(...P('eye')); ctx.lineTo(...P('brain')); ctx.lineTo(...P('neck')); ctx.lineTo(...stepPx([-172, -60])); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(...P('shoulder')); ctx.lineTo(...P('elbow')); ctx.lineTo(...P('hand')); ctx.stroke();
  const tag = (s, [x, y], dx, dy) => { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '700 22px "Fredoka", "Nunito", system-ui, sans-serif'; const tw = ctx.measureText(s).width; ctx.beginPath(); ctx.roundRect(x + dx - 6, y + dy - 16, tw + 12, 32, 8); ctx.fill(); text(ctx, s, x + dx, y + dy, 22, '#7a2a5a', 'left', 700); };
  tag('brain', P('brain'), 50, -50);
  tag('spinal cord', stepPx([-172, -40]), 18, 0);
  tag('nerves to the arm muscles', P('elbow'), 20, -46);
  // The big button's stand.
  ctx.fillStyle = '#9aa4b0'; ctx.fillRect(...stepPx([16, -44]), 120, 20);
  text(ctx, 'YOUR NERVOUS SYSTEM', 250, 34, 26, '#5a2a7a');
}

function signalLightPainter(state) {
  return paint(140, 140, (ctx) => {
    ctx.fillStyle = '#2a3442'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(6, 6, 128, 128, 26); ctx.fill(); ctx.stroke();
    const c = { wait: '#ff3b3b', go: '#3ddc5a', ready: '#5a6472' }[state];
    const g = ctx.createRadialGradient(62, 60, 6, 70, 70, 52);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, c); g.addColorStop(1, c);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(70, 70, 50, 0, Math.PI * 2); ctx.fill();
  });
}

function bigButtonPainter(down) {
  return paint(170, 120, (ctx) => {
    ctx.fillStyle = '#4a5560'; ctx.beginPath(); ctx.ellipse(85, 86, 78, 28, 0, 0, Math.PI * 2); ctx.fill();
    const top = down ? 70 : 54;
    ctx.fillStyle = '#b81e2a'; ctx.fillRect(25, top, 120, 86 - top);
    ctx.fillStyle = down ? '#d8323e' : '#ff4a55'; ctx.strokeStyle = '#7a0f18'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(85, top, 60, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, 'CLICK!', 85, top, 22, '#ffffff');
  });
}

const reactionTime = {
  id: 'reaction-time', title: 'How Fast Are Your Nerves? Reaction Time', kind: 'Game', grades: [6, 8], subject: 'Life Science',
  blurb: 'When the light turns green, hit the button! Measure your reaction time five times and follow the signal from your eye to your hand.',
  learn: 'How the nervous system works (sense organ, brain, spinal cord, nerves, muscles), how to measure reaction time and average it, and why a reflex is faster than a decision.',
  backdrops: [{ name: 'Nerves', paint: nervesBackdrop }],
  variables: { tries: 0, 'last time': 0, 'best time': 0, average: 0, total: 0, state: 'ready' },
  monitors: [['tries', 'normal', 340, 8], ['last time', 'normal', 340, 34], ['best time', 'normal', 340, 60], ['average', 'normal', 340, 86]],
  sounds: ['tune-chill'],
  sprites: [
    { name: 'Light', costumes: [['ready', signalLightPainter('ready')], ['wait', signalLightPainter('wait')], ['go', signalLightPainter('go')]], x: 40, y: 92, sounds: ['beep'] },
    { name: 'Button', costumes: [['up', bigButtonPainter(false)], ['down', bigButtonPainter(true)]], x: 46, y: -22, sounds: ['click', 'hit', 'chime', 'win'] },
    { name: 'Signal', costumes: [['spark', circle(10, '#fff27a', '#ff7a1a', 4)]], x: NERVE.eye[0], y: NERVE.eye[1], visible: false },
    { name: 'Hot pan', costumes: [['fire', emoji('🔥', 70)]], x: -14, y: -40, visible: false, sounds: ['zap'] },
    { name: 'Reflex', costumes: [['button', label('SEE A REFLEX', '#ffc93c', '#1e2a3a', 22)]], x: 175, y: 30, sounds: ['pop'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "tries" to 0
    set "last time" to 0
    set "best time" to 0
    set "average" to 0
    set "total" to 0
    set "state" to "ready"
    start sound "tune-chill"
    show caption "When the light turns GREEN, click the big button (or press SPACE) as fast as you can. You get 5 tries!"
    wait 3 seconds
    broadcast "round"

when I receive "finished":
    show caption (join (join "Your average: " (average)) " seconds. Most people take about a quarter of a second to react to a light.")
    wait 6 seconds
    show caption "Nerve signals can travel at up to about 120 metres a second, so the trip along your nerves takes only a few thousandths of a second."
    wait 6 seconds
    show caption "Most of your reaction time is spent in your brain: noticing the light and deciding to move. Now click SEE A REFLEX."
`,
    Light: `
when flag clicked:
    switch costume to "ready"

when I receive "round":
    set "state" to "wait"
    switch costume to "wait"
    show caption "Get ready... wait for GREEN!"
    wait ((pick random 15 to 35) / 10) seconds
    if ((state) = "wait") then:
        switch costume to "go"
        reset timer
        set "state" to "go"
        start sound "beep"
`,
    Button: `
when flag clicked:
    switch costume to "up"

when this sprite clicked:
    broadcast "hit it"

when "space" key pressed:
    broadcast "hit it"

when I receive "hit it":
    if (((state) = "go") or ((state) = "wait")) then:
        switch costume to "down"
        broadcast "press"
        wait 0.15 seconds
        switch costume to "up"

when I receive "press":
    if ((state) = "go") then:
        set "last time" to ((round ((timer) * 1000)) / 1000)
        set "state" to "done"
        change "tries" by 1
        change "total" by (last time)
        set "average" to ((round (((total) / (tries)) * 1000)) / 1000)
        if (((best time) = 0) or ((last time) < (best time))) then:
            set "best time" to (last time)
        start sound "chime"
        broadcast "signal"
        show caption (join (join "Reaction time: " (last time)) " seconds. Eye, brain, spinal cord, nerves and muscles all worked in that time!")
        wait 3 seconds
        if ((tries) < 5) then:
            broadcast "round"
        else:
            start sound "win"
            broadcast "finished"
    else:
        if ((state) = "wait") then:
            set "state" to "early"
            start sound "hit"
            show caption "Too soon! Wait until the light really turns GREEN."
            wait 1.5 seconds
            broadcast "round"
`,
    Signal: `
when flag clicked:
    hide

when I receive "signal":
    go to x: ${NERVE.eye[0]} y: ${NERVE.eye[1]}
    show
    go to "front" layer
${['brain', 'neck', 'shoulder', 'elbow', 'hand'].map((k) => `    glide 0.18 secs to x: ${NERVE[k][0]} y: ${NERVE[k][1]}`).join('\n')}
    hide

when I receive "reflex":
    go to x: ${NERVE.hand[0]} y: ${NERVE.hand[1]}
    show
    go to "front" layer
${['elbow', 'shoulder', 'spine', 'shoulder', 'elbow', 'hand'].map((k) => `    glide 0.15 secs to x: ${NERVE[k][0]} y: ${NERVE[k][1]}`).join('\n')}
    hide
`,
    'Hot pan': `
when flag clicked:
    hide

when I receive "reflex":
    show
    start sound "zap"
    wait 2 seconds
    hide
`,
    Reflex: `
when this sprite clicked:
    start sound "pop"
    broadcast "reflex"
    show caption "A REFLEX: touch something hot, and the signal goes to your SPINAL CORD, which sends one straight back to pull your hand away."
    wait 6 seconds
    show caption "It skips the brain's deciding, so it is faster. You feel the pain a moment AFTER your hand has moved."
`,
  },
  picture: [[200]],
  check: [{ frames: 100 }, { click: 'Button' }, { frames: 170 }, { click: 'Button' }, { frames: 5 }, { expect: { tries: 1 } },
    { frames: 200 }, { press: 'space' }, { frames: 200 }, { click: 'Button' }, { frames: 200 }, { click: 'Button' }, { frames: 200 }, { click: 'Button' }, { frames: 40 },
    { expect: { tries: 5 } }, { click: 'Reflex' }, { frames: 120 }],
};

// =====================================================================================================
// 16. Punnett Squares: Mendel's Peas (grades 9-12, Simulation)
// =====================================================================================================

// A genotype is the number of dominant P alleles: 2 = PP, 1 = Pp, 0 = pp. Costume names avoid relying
// on letter case, because Scratch's "=" (and so a costume lookup by a typed name) ignores it.
const GENO = [['pp white', 'pp', '#ffffff'], ['Pp hybrid purple', 'Pp', '#9b4dca'], ['PP purple', 'PP', '#9b4dca']];
const PUN = { cells: [[-90, 30], [-30, 30], [-90, -30], [-30, -30]], cols: [[-90, 74], [-30, 74]], rows: [[-146, 30], [-146, -30]], p1: [-206, 0], p2: [-60, 136] };

function peaBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#f3fbe8', '#e3f3d2']);
  ctx.fillRect(0, 0, w, h);
  const r = rng(31);
  ctx.strokeStyle = 'rgba(90,160,70,0.25)'; ctx.lineWidth = 6;
  for (let i = 0; i < 16; i++) { const x = r() * w; const y = r() * h; ctx.beginPath(); ctx.arc(x, y, 20 + r() * 30, 0.5, 2.5); ctx.stroke(); }
  text(ctx, "Mendel's Pea Plants", 170, 40, 30, '#3a6a1e');
  // The Punnett square's frame.
  const [gx, gy] = stepPx([-120, 60]);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#3a4a5a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(gx - 4, gy - 4, 248, 248, 10); ctx.fill(); ctx.stroke();
  text(ctx, 'Parent 2 passes on...', (gx + 120), stepPx([0, 100])[1], 20, '#4a5a6a', 'center', 600);
  ctx.save(); ctx.translate(stepPx([-172, 0])[0], stepPx([0, 0])[1]); ctx.rotate(-Math.PI / 2);
  text(ctx, 'Parent 1 passes on...', 0, 0, 20, '#4a5a6a', 'center', 600); ctx.restore();
  text(ctx, 'click a parent', ...stepPx([-206, -44]), 18, '#6a7a8a', 'center', 600);
  text(ctx, 'click a parent', ...stepPx([16, 136]), 18, '#6a7a8a', 'center', 600);
  // The field where 100 seeds grow.
  const [fx, fy] = stepPx([76, 64]);
  ctx.fillStyle = '#9a6a3c'; ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(fx, fy, 314, 300, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.roundRect(fx + 50, fy - 40, 214, 32, 10); ctx.fill();
  text(ctx, '100 seeds, grown', fx + 157, fy - 24, 20, '#3a2410');
}

function genoPainter([, gt, fill], big) {
  const s = big ? 120 : 108;
  return paint(s, s, (ctx) => {
    ctx.fillStyle = big ? '#ffffff00' : '#f6fbff';
    if (!big) { ctx.strokeStyle = '#9aa8b8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(4, 4, s - 8, s - 8, 10); ctx.fill(); ctx.stroke(); }
    const cx = s / 2; const cy = s * 0.4;
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 2 / 5 - Math.PI / 2;
      ctx.fillStyle = fill; ctx.strokeStyle = '#4a2a6a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 17, cy + Math.sin(a) * 17, 14, 10, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, gt, cx, s * 0.82, 30, '#1e2a3a', 'center', 800);
  });
}

function allelePainter(dom) {
  return paint(56, 56, (ctx) => {
    ctx.fillStyle = dom ? '#9b4dca' : '#ffffff'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(28, 28, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, dom ? 'P' : 'p', 28, 26, 32, dom ? '#ffffff' : '#1e2a3a', 'center', 800);
  });
}

function alleleScript(g, i) {
  return `
when I receive "update square":
    if ((${g}) > ${i - 1}) then:
        switch costume to "big P"
    else:
        switch costume to "small p"
`;
}

function cellScript(i, j) {
  return `
when I receive "update square":
    set "n" to 0
    if ((g1) > ${i - 1}) then:
        change "n" by 1
    if ((g2) > ${j - 1}) then:
        change "n" by 1
${GENO.map(([c], n) => `    if ((n) = ${n}) then:\n        switch costume to "${c}"`).join('\n')}
    set size to 70 %
    repeat 3:
        change size by 10
`;
}

function parentScript(g) {
  return `
when this sprite clicked:
    if ((growing) = 0) then:
        start sound "pop"
        change "${g}" by -1
        if ((${g}) < 0) then:
            set "${g}" to 2
        broadcast "update square"

when I receive "update square":
${GENO.map(([c], n) => `    if ((${g}) = ${n}) then:\n        switch costume to "${c}"`).join('\n')}
`;
}

const punnett = {
  id: 'punnett-peas', title: "Punnett Squares: Mendel's Peas", kind: 'Simulation', grades: [9, 12], subject: 'Life Science',
  blurb: 'Choose the genes of two pea plants, predict their offspring with a Punnett square, then grow 100 seeds and test the result with chi-square.',
  learn: 'Dominant and recessive alleles, genotype and phenotype, how a Punnett square predicts ratios such as 3 : 1, why real results vary by chance, and how a chi-square test judges that variation.',
  backdrops: [{ name: 'Pea garden', paint: peaBackdrop }],
  variables: { g1: 1, g2: 1, growing: 0, purple: 0, white: 0, 'expected purple': 75, 'expected white': 25, 'chi square': 0 },
  monitors: [['purple', 'normal', 316, 4], ['white', 'normal', 316, 26], ['expected purple', 'normal', 316, 48], ['chi square', 'normal', 316, 70]],
  sounds: ['tune-wonder'],
  sprites: [
    { name: 'Parent 1', costumes: GENO.map((gt) => [gt[0], genoPainter(gt, true)]), x: PUN.p1[0], y: PUN.p1[1], sounds: ['pop'] },
    { name: 'Parent 2', costumes: GENO.map((gt) => [gt[0], genoPainter(gt, true)]), x: PUN.p2[0], y: PUN.p2[1], sounds: ['pop'] },
    ...PUN.rows.map(([x, y], i) => ({ name: `Parent 1 allele ${i + 1}`, costumes: [['big P', allelePainter(true)], ['small p', allelePainter(false)]], x, y })),
    ...PUN.cols.map(([x, y], i) => ({ name: `Parent 2 allele ${i + 1}`, costumes: [['big P', allelePainter(true)], ['small p', allelePainter(false)]], x, y })),
    ...PUN.cells.map(([x, y], k) => ({ name: `Box ${k + 1}`, costumes: GENO.map((gt) => [gt[0], genoPainter(gt, false)]), x, y, variables: { n: 0 } })),
    { name: 'Seed', costumes: [['purple', circle(10, '#9b4dca', '#3a1a5a', 3)], ['white', circle(10, '#ffffff', '#5a6a7a', 3)]], x: 90, y: 50, visible: false, variables: { a: 0, b: 0, k: 0 }, sounds: ['chime'] },
    { name: 'Grow', costumes: [['button', label('GROW 100 SEEDS', '#b8f0a0', '#1e2a3a', 22)]], x: -60, y: -84, sounds: ['magic'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "g1" to 1
    set "g2" to 1
    set "growing" to 0
    start sound "tune-wonder"
    broadcast "update square"
    show caption "In the 1850s and 1860s Gregor Mendel bred thousands of peas. PURPLE (P) is DOMINANT over white (p)."
    wait 5 seconds
    show caption "Each parent passes on ONE of its two alleles, by chance. The square shows every pairing."
    wait 5 seconds
    broadcast "grow" and wait
    wait 4 seconds
    show caption "Click a parent to change its alleles, then GROW. A flower is white only with p from BOTH parents."

when I receive "update square":
    set "expected white" to (100 * (((2 - (g1)) / 2) * ((2 - (g2)) / 2)))
    set "expected purple" to (100 - (expected white))
`,
    'Parent 1': parentScript('g1'),
    'Parent 2': parentScript('g2'),
    'Parent 1 allele 1': alleleScript('g1', 1),
    'Parent 1 allele 2': alleleScript('g1', 2),
    'Parent 2 allele 1': alleleScript('g2', 1),
    'Parent 2 allele 2': alleleScript('g2', 2),
    'Box 1': cellScript(1, 1),
    'Box 2': cellScript(1, 2),
    'Box 3': cellScript(2, 1),
    'Box 4': cellScript(2, 2),
    Seed: `
when flag clicked:
    hide
    erase all

when I receive "grow":
    set "growing" to 1
    erase all
    set "purple" to 0
    set "white" to 0
    set "chi square" to 0
    set "k" to 0
    repeat 100:
        set "a" to (pick random 0 to 1)
        if ((g1) = 2) then:
            set "a" to 1
        if ((g1) = 0) then:
            set "a" to 0
        set "b" to (pick random 0 to 1)
        if ((g2) = 2) then:
            set "b" to 1
        if ((g2) = 0) then:
            set "b" to 0
        if (((a) + (b)) > 0) then:
            switch costume to "purple"
            change "purple" by 1
        else:
            switch costume to "white"
            change "white" by 1
        go to x: (88 + (15 * ((k) mod 10))) y: (53 - (15 * ("floor" of ((k) / 10))))
        show
        stamp
        hide
        change "k" by 1
    set "growing" to 0
    start sound "chime"
    show caption (join (join (join "You grew " (purple)) (join " purple and " (white))) (join (join " white. The square predicted " (expected purple)) (join " : " (expected white))))
    wait 4 seconds
    if (((expected white) = 0) or ((expected purple) = 0)) then:
        show caption "Every seed should look the same here, so there is nothing to test. Try Pp with Pp, or Pp with pp."
    else:
        set "chi square" to ((round ((((((purple) - (expected purple)) * ((purple) - (expected purple))) / (expected purple)) + ((((white) - (expected white)) * ((white) - (expected white))) / (expected white))) * 100)) / 100)
        if ((chi square) < 3.84) then:
            show caption (join (join "Chi-square = " (chi square)) ". Under 3.84 (p = 0.05, 1 degree of freedom), so the gap could just be chance.")
        else:
            show caption (join (join "Chi-square = " (chi square)) ". Over 3.84: chance gives a gap this big less than 1 time in 20. Grow again!")
`,
    Grow: `
when this sprite clicked:
    if ((growing) = 0) then:
        start sound "magic"
        broadcast "grow"
`,
  },
  picture: [[400]],
  check: [{ frames: 480 }, { expect: { 'expected purple': 75, growing: 0 } }, { click: 'Parent 1' }, { frames: 10 }, { click: 'Grow' }, { frames: 300 },
    { expect: { 'expected purple': 50, growing: 0 } }, { click: 'Parent 2' }, { frames: 10 }, { expect: { 'expected purple': 0 } }, { click: 'Grow' }, { frames: 260 },
    { expect: { white: 100 } }],
};

// =====================================================================================================
// 17. Enzymes and Temperature (grades 9-12, Simulation)
// =====================================================================================================

// The model (a SIMPLE one, and the captions say so): the rate doubles for every 10 degrees C (Q10 = 2)
// while the enzyme's shape holds, times the share of enzyme still folded, which falls steeply around
// 42 degrees C. Scaled so the best rate is 100. 55 degrees C or hotter denatures it for good.
const ENZ = { K: 117.898, gx: (t) => 40 + t * 2.6, gy: (r) => -48 + r * 1.65 };
const ENZ_RATE = (t) => `(round ((${ENZ.K} * ("e ^" of (((${t}) - 37) * 0.06931))) / (1 + ("e ^" of (((${t}) - 42) / 3)))))`;

function enzymeBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, w, h, ['#eaf2ff', '#f7ecff']);
  ctx.fillRect(0, 0, w, h);
  // The test tube's world, on the left.
  ctx.fillStyle = 'rgba(160,210,255,0.35)'; ctx.strokeStyle = '#7aa0c8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(14, 128, 450, 380, 30); ctx.fill(); ctx.stroke();
  text(ctx, 'Inside the test tube', 240, 154, 22, '#3a5a7a');
  // The graph, on the right.
  const P = (t, r) => stepPx([ENZ.gx(t), ENZ.gy(r)]);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8a9aaa'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(490, 20, 456, 510, 16); ctx.fill(); ctx.stroke();
  ctx.font = '600 17px system-ui, sans-serif';
  for (let r = 0; r <= 100; r += 25) {
    ctx.strokeStyle = r ? '#e6ebf0' : '#4a5a6a'; ctx.lineWidth = r ? 2 : 4;
    ctx.beginPath(); ctx.moveTo(...P(0, r)); ctx.lineTo(...P(70, r)); ctx.stroke();
    text(ctx, String(r), P(0, r)[0] - 12, P(0, r)[1], 17, '#4a5a6a', 'right', 600);
  }
  for (let t = 0; t <= 70; t += 10) {
    ctx.strokeStyle = t ? '#e6ebf0' : '#4a5a6a'; ctx.lineWidth = t ? 2 : 4;
    ctx.beginPath(); ctx.moveTo(...P(t, 0)); ctx.lineTo(...P(t, 100)); ctx.stroke();
    text(ctx, String(t), P(t, 0)[0], P(t, 0)[1] + 18, 17, '#4a5a6a', 'center', 600);
  }
  text(ctx, 'temperature (degrees C)', P(35, 0)[0], P(35, 0)[1] + 42, 18, '#4a5a6a', 'center', 600);
  text(ctx, 'rate (% of fastest)', P(0, 100)[0] - 34, P(0, 100)[1] - 26, 18, '#4a5a6a', 'left', 600);
  // Body temperature.
  ctx.strokeStyle = '#ff7a8a'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(...P(37, 0)); ctx.lineTo(...P(37, 100)); ctx.stroke(); ctx.setLineDash([]);
  text(ctx, 'body 37', P(37, 100)[0] + 4, P(37, 100)[1] - 14, 16, '#c2304a', 'center', 700);
}

function enzymePainter(denatured) {
  return paint(220, 180, (ctx) => {
    ctx.fillStyle = denatured ? '#b9a3c9' : '#8e5bd6'; ctx.strokeStyle = '#3a1a6a'; ctx.lineWidth = 5;
    if (denatured) {
      ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#b9a3c9';
      ctx.beginPath(); ctx.moveTo(20, 90);
      for (let i = 1; i <= 10; i++) ctx.lineTo(20 + i * 18, 90 + (i % 2 ? -40 : 40) * Math.sin(i));
      ctx.stroke();
      return;
    }
    // A folded protein with a notch: the ACTIVE SITE, where one shape of molecule fits.
    ctx.beginPath();
    ctx.moveTo(110, 18);
    ctx.bezierCurveTo(190, 10, 214, 80, 200, 120);
    ctx.bezierCurveTo(186, 168, 60, 176, 28, 130);
    ctx.bezierCurveTo(4, 96, 30, 30, 110, 18);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#eaf2ff';
    ctx.beginPath(); ctx.moveTo(150, 14); ctx.lineTo(130, 58); ctx.lineTo(176, 58); ctx.lineTo(196, 22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a1a6a'; ctx.beginPath(); ctx.moveTo(150, 18); ctx.lineTo(132, 58); ctx.lineTo(176, 58); ctx.lineTo(194, 26); ctx.stroke();
    text(ctx, 'ENZYME', 96, 108, 24, '#ffffff', 'center', 800);
  });
}

function substratePainter(split) {
  return paint(70, 60, (ctx) => {
    ctx.fillStyle = '#ffb02e'; ctx.strokeStyle = '#8a4a00'; ctx.lineWidth = 3;
    if (split) {
      for (const [x, y] of [[16, 20], [52, 40]]) { ctx.beginPath(); ctx.moveTo(x - 12, y + 10); ctx.lineTo(x, y - 12); ctx.lineTo(x + 12, y + 10); ctx.closePath(); ctx.fillStyle = '#4fd36a'; ctx.fill(); ctx.stroke(); }
      return;
    }
    ctx.beginPath(); ctx.moveTo(10, 46); ctx.lineTo(35, 8); ctx.lineTo(60, 46); ctx.closePath(); ctx.fill(); ctx.stroke();
  });
}

function tempButtonScript(delta) {
  return `
when this sprite clicked:
    start sound "click"
    change "temperature" by ${delta}
    if ((temperature) < 0) then:
        set "temperature" to 0
    if ((temperature) > 70) then:
        set "temperature" to 70
    broadcast "test"
`;
}

const enzymes = {
  id: 'enzyme-temperature', title: 'Enzymes and Temperature', kind: 'Simulation', grades: [9, 12], subject: 'Life Science',
  blurb: 'Warm up an enzyme and watch it work faster, until the heat changes its shape for good. Plot your own rate graph and find the best temperature.',
  learn: 'How an enzyme\'s active site fits its substrate, why reactions speed up as they warm (Q10), why too much heat denatures an enzyme while cold only slows it, and how to read an optimum from a graph.',
  backdrops: [{ name: 'Lab', paint: enzymeBackdrop }],
  variables: { temperature: 37, rate: 99, folded: 1, 'products made': 0, 'best temperature': 0, best: 0, t: 0, r: 0 },
  monitors: [['temperature', 'normal', 10, 8], ['rate', 'normal', 10, 34], ['products made', 'normal', 120, 34]],
  sounds: ['tune-chill'],
  sprites: [
    { name: 'Enzyme', costumes: [['folded', enzymePainter(false)], ['denatured', enzymePainter(true)]], x: -125, y: 10, sounds: ['zap'] },
    { name: 'Substrate', costumes: [['whole', substratePainter(false)], ['split', substratePainter(true)]], x: -200, y: 80, visible: false, variables: { go: 0 }, sounds: ['pop'] },
    { name: 'Plotter', costumes: [['dot', circle(6, '#e0303c', '#6a0f1a', 2)]], x: ENZ.gx(0), y: ENZ.gy(0), visible: false },
    { name: 'Colder', costumes: [['button', label('COLDER -5', '#a8e6ff', '#1e2a3a', 22)]], x: -192, y: -78, sounds: ['click'] },
    { name: 'Hotter', costumes: [['button', label('HOTTER +5', '#ffb36b', '#1e2a3a', 22)]], x: -104, y: -78, sounds: ['click'] },
    { name: 'New enzyme', costumes: [['button', label('NEW ENZYME', '#c9f0a8', '#1e2a3a', 20)]], x: -24, y: -78, sounds: ['magic'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "temperature" to 37
    set "folded" to 1
    set "products made" to 0
    start sound "tune-chill"
    show caption "An ENZYME speeds up a reaction. Its ACTIVE SITE fits one molecule (its SUBSTRATE), like a key in a lock."
    broadcast "sweep" and wait
    broadcast "test" and wait
    show caption "The grey curve models a human enzyme: twice as fast for each 10 degrees warmer, until it unfolds."
    wait 6 seconds
    show caption "Your turn! Click COLDER or HOTTER. Each test you run is a red dot on the graph."

when I receive "test":
    if ((temperature) > 54) then:
        if ((folded) = 1) then:
            set "folded" to 0
            broadcast "denature"
    set "rate" to ${ENZ_RATE('temperature')}
    if ((folded) = 0) then:
        set "rate" to 0
    broadcast "plot"
    if ((folded) = 0) then:
        show caption "DENATURED! Heat changed the enzyme's shape for good, so the substrate no longer fits. Cooling will NOT fix it."
    else:
        if ((temperature) < 20) then:
            show caption "Cold: molecules move slowly and meet the enzyme less often. Warm it and it speeds up again."
        else:
            if ((temperature) < 41) then:
                show caption "Warmer: molecules move faster, so they meet the enzyme more often and the rate goes up."
            else:
                show caption "Too hot: the enzyme starts to unfold, so the rate falls fast. At 55 degrees or more it is ruined."
`,
    Plotter: `
when I receive "sweep":
    hide
    erase all
    set "best" to 0
    set pen color to "#9aa4b0"
    set pen size to 4
    set "t" to 0
    go to x: ${ENZ.gx(0)} y: (${ENZ.gy(0)} + (1.65 * ${ENZ_RATE('t')}))
    pen down
    repeat 36:
        set "r" to ${ENZ_RATE('t')}
        if ((r) > (best)) then:
            set "best" to (r)
            set "best temperature" to (t)
        go to x: (${ENZ.gx(0)} + (2.6 * (t))) y: (${ENZ.gy(0)} + (1.65 * (r)))
        change "t" by 2
        wait 0.05 seconds
    pen up

when I receive "plot":
    go to x: (${ENZ.gx(0)} + (2.6 * (temperature))) y: (${ENZ.gy(0)} + (1.65 * (rate)))
    show
    stamp
`,
    Enzyme: `
when flag clicked:
    switch costume to "folded"
    forever:
        turn right ((temperature) / 20) degrees
        wait 0.1 seconds
        turn left ((temperature) / 20) degrees
        wait 0.1 seconds

when I receive "denature":
    start sound "zap"
    switch costume to "denatured"

when I receive "fresh":
    switch costume to "folded"
`,
    Substrate: `
when flag clicked:
    hide
    forever:
        create clone of "myself"
        wait (0.4 + (30 / ((rate) + 1))) seconds

when I start as a clone:
    switch costume to "whole"
    go to x: (pick random -225 to -30) y: (pick random -55 to 95)
    show
    if ((rate) > 1) then:
        glide (1.5 - ((rate) / 100)) secs to x: -94 y: 32
        start sound "pop"
        switch costume to "split"
        change "products made" by 1
        glide 1 secs to x: (pick random -225 to -40) y: (pick random -60 to 110)
    else:
        glide 1.5 secs to x: (pick random -225 to -30) y: (pick random -60 to 110)
    repeat 8:
        change "ghost" effect by 12
    delete this clone
`,
    Colder: tempButtonScript(-5),
    Hotter: tempButtonScript(5),
    'New enzyme': `
when this sprite clicked:
    start sound "magic"
    set "folded" to 1
    broadcast "fresh"
    broadcast "test"
`,
  },
  picture: [[150]],
  check: [{ frames: 160 }, { expect: { 'best temperature': 38, rate: 99 } }, { click: 'Colder' }, { click: 'Colder' }, { click: 'Colder' }, { click: 'Colder' }, { frames: 20 }, { expect: { temperature: 17, rate: 29 } },
    { click: 'Hotter' }, { click: 'Hotter' }, { click: 'Hotter' }, { click: 'Hotter' }, { click: 'Hotter' }, { click: 'Hotter' }, { click: 'Hotter' }, { click: 'Hotter' }, { frames: 20 }, { expect: { temperature: 57, folded: 0, rate: 0 } },
    { click: 'Colder' }, { click: 'Colder' }, { click: 'Colder' }, { click: 'Colder' }, { frames: 20 }, { expect: { rate: 0 } }, { click: 'New enzyme' }, { frames: 60 }, { expect: { rate: 99 } }],
};

// =====================================================================================================
// 18. Osmosis: Cells in Salty Water (grades 9-12, Simulation)
// =====================================================================================================

// A simple model (Boyle-van 't Hoff): a cell holds a fixed amount of dissolved stuff in its water, part
// of its volume is not water at all, and water flows in or out until the inside matches the outside.
// Volume 1 is the cell's normal size in 0.9% salt.
const OSM = { k: 0.004, inside: 0.54, solid: 0.4, burst: 1.45, wall: 1.1, centre: [-120, 22] };

function osmosisBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, w, h, ['#eef8ff', '#fff3ea']);
  ctx.fillRect(0, 0, w, h);
  // A beaker.
  const [cx] = stepPx(OSM.centre);
  ctx.fillStyle = 'rgba(150,205,255,0.35)'; ctx.strokeStyle = '#6a8aa8'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(cx - 210, 70); ctx.lineTo(cx - 210, 520); ctx.quadraticCurveTo(cx - 210, 556, cx - 174, 556);
  ctx.lineTo(cx + 174, 556); ctx.quadraticCurveTo(cx + 210, 556, cx + 210, 520); ctx.lineTo(cx + 210, 70); ctx.stroke();
  ctx.fillRect(cx - 206, 120, 412, 432);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx - 206, 120); ctx.lineTo(cx + 206, 120); ctx.stroke();
  for (let i = 0; i < 5; i++) { ctx.strokeStyle = '#6a8aa8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + 180, 200 + i * 70); ctx.lineTo(cx + 206, 200 + i * 70); ctx.stroke(); }
  text(ctx, 'OSMOSIS', 720, 36, 32, '#2a5a8a');
}

function redCellPainter(kind) {
  return paint(170, 170, (ctx) => {
    const c = 85;
    if (kind === 'burst') {
      ctx.strokeStyle = 'rgba(200,60,70,0.6)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const a = i * 0.9; ctx.beginPath(); ctx.arc(c, c, 62 + (i % 3) * 8, a, a + 0.5); ctx.stroke(); }
      ctx.fillStyle = 'rgba(220,60,70,0.35)';
      const r = rng(4); for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(c + (r() - 0.5) * 150, c + (r() - 0.5) * 150, 4, 0, Math.PI * 2); ctx.fill(); }
      return;
    }
    ctx.fillStyle = '#e0303c'; ctx.strokeStyle = '#7a0f1a'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const rr = kind === 'shrunk' ? 52 + (i % 4 < 2 ? 10 : 0) : 66;
      ctx.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    const g = ctx.createRadialGradient(c, c, 4, c, c, 40);
    g.addColorStop(0, 'rgba(255,170,170,0.9)'); g.addColorStop(1, 'rgba(255,170,170,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, 40, 0, Math.PI * 2); ctx.fill();
  });
}

function plantWallPainter() {
  return paint(190, 150, (ctx) => {
    ctx.strokeStyle = '#2f7a2a'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.roundRect(8, 8, 174, 134, 18); ctx.stroke();
  });
}

function plantInsidePainter(shrunk) {
  return paint(170, 130, (ctx) => {
    ctx.fillStyle = '#b8eaa0'; ctx.strokeStyle = '#3a8a2a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(5, 5, 160, 120, shrunk ? 50 : 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#bfe4ff'; ctx.strokeStyle = '#5a9ad0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(40, 26, 92, 76, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4fbf4f';
    for (const [x, y] of [[22, 22], [148, 30], [20, 104], [146, 106], [86, 112]]) { ctx.beginPath(); ctx.ellipse(x, y, 8, 5, 0.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#9b6bd6'; ctx.beginPath(); ctx.arc(30, 66, 11, 0, Math.PI * 2); ctx.fill();
  });
}

function solutionButtonScript(salt, name) {
  return `
when this sprite clicked:
    start sound "splash"
    set "salt" to ${salt}
    set "outside salt %" to ${salt}
    broadcast "explain"
`;
}

const OSM_TEXT = {
  red0: 'PURE WATER (hypotonic): more water outside than in, so water rushes IN. A red blood cell has no wall, so it swells.',
  red9: '0.9% SALT (isotonic): the same strength as inside the cell. Water goes in and out equally, so the cell keeps its size.',
  red3: '3% SALT (hypertonic): saltier outside, so water moves OUT of the cell. It shrinks and goes spiky.',
  plant0: 'PURE WATER: water moves in, but the strong cell WALL pushes back. The cell is firm (TURGID), which holds a plant upright.',
  plant9: 'In this model 0.9% salt matches the plant cell inside, so there is no net flow. The cell is soft (FLACCID) and a plant would droop.',
  plant3: '3% SALT: water leaves, and the inside pulls away from the wall. That is PLASMOLYSIS, and why too much salt wilts plants.',
};

const osmosis = {
  id: 'osmosis-cells', title: 'Osmosis: Cells in Salty Water', kind: 'Simulation', grades: [9, 12], subject: 'Life Science',
  blurb: 'Drop a red blood cell or a plant cell into pure water, normal saline or strong salt water, and watch water move in or out by osmosis.',
  learn: 'Osmosis across a partially permeable membrane, hypotonic, isotonic and hypertonic solutions, why animal cells can burst while plant cells become turgid, and plasmolysis.',
  backdrops: [{ name: 'Beaker', paint: osmosisBackdrop }],
  variables: { salt: 0.9, 'outside salt %': 0.9, V: 1, 'cell volume %': 100, flow: 0, burst: 0, cell: 'red' },
  monitors: [['outside salt %', 'normal', 296, 34], ['cell volume %', 'normal', 296, 58]],
  sounds: ['tune-chill', 'pop'],
  sprites: [
    { name: 'Red cell', costumes: [['normal', redCellPainter('normal')], ['shrunk', redCellPainter('shrunk')], ['burst', redCellPainter('burst')]], x: OSM.centre[0], y: OSM.centre[1] },
    { name: 'Plant inside', costumes: [['full', plantInsidePainter(false)], ['shrunk', plantInsidePainter(true)]], x: OSM.centre[0], y: OSM.centre[1], visible: false },
    { name: 'Plant wall', costumes: [['wall', plantWallPainter()]], x: OSM.centre[0], y: OSM.centre[1], visible: false, size: 108 },
    { name: 'Water', costumes: [['molecule', circle(7, '#2f8fff', '#ffffff', 2)]], x: 0, y: 0, visible: false, variables: { dir: 1, ang: 0 } },
    { name: 'Pure water', costumes: [['button', label('PURE WATER', '#bfe4ff', '#1e2a3a', 22)]], x: 140, y: 78, sounds: ['splash'] },
    { name: 'Saline', costumes: [['button', label('0.9% SALT', '#ffffff', '#1e2a3a', 22)]], x: 140, y: 42, sounds: ['splash'] },
    { name: 'Strong salt', costumes: [['button', label('3% SALT', '#ffe08a', '#1e2a3a', 22)]], x: 140, y: 6, sounds: ['splash'] },
    { name: 'Red blood cell', costumes: [['button', label('RED BLOOD CELL', '#ff9a9a', '#1e2a3a', 20)]], x: 140, y: -38, sounds: ['pop'] },
    { name: 'Plant cell', costumes: [['button', label('PLANT CELL', '#b8eaa0', '#1e2a3a', 20)]], x: 140, y: -72, sounds: ['pop'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "cell" to "red"
    set "salt" to 0.9
    set "outside salt %" to 0.9
    set "V" to 1
    set "burst" to 0
    start sound "tune-chill"
    broadcast "new cell"
    show caption "OSMOSIS: water moves across a cell membrane towards where there is MORE dissolved salt. The salt cannot cross."
    wait 5 seconds
    set "salt" to 3
    set "outside salt %" to 3
    broadcast "explain"
    wait 6 seconds
    set "salt" to 0
    set "outside salt %" to 0
    broadcast "explain"

when flag clicked:
    forever:
        if ((burst) = 0) then:
            set "flow" to (${OSM.k} * ((${OSM.inside} / ((V) - ${OSM.solid})) - (salt)))
            change "V" by (flow)
            if (((cell) = "plant") and ((V) > ${OSM.wall})) then:
                set "V" to ${OSM.wall}
                set "flow" to 0
            if (((cell) = "red") and ((V) > ${OSM.burst})) then:
                set "burst" to 1
                set "flow" to 0
                start sound "pop"
                show caption "It BURST! This is why a hospital drip uses 0.9% salt (normal saline), never pure water."
            set "cell volume %" to (round ((V) * 100))
        wait 0.03 seconds

when I receive "explain":
    if ((burst) = 1) then:
        show caption "This cell has burst. Click RED BLOOD CELL or PLANT CELL for a new one."
    else:
${['red', 'plant'].map((c) => [0, 0.9, 3].map((s) => `        if (((cell) = "${c}") and ((salt) = ${s})) then:\n            show caption "${OSM_TEXT[c + String(s).replace('0.', '')]}"`).join('\n')).join('\n')}
`,
    'Red cell': `
when I receive "new cell":
    switch costume to "normal"
    if ((cell) = "red") then:
        show
    else:
        hide

when flag clicked:
    forever:
        if ((cell) = "red") then:
            set size to (100 * ("sqrt" of (V))) %
            if ((burst) = 1) then:
                switch costume to "burst"
            else:
                if ((V) < 0.85) then:
                    switch costume to "shrunk"
                else:
                    switch costume to "normal"
        wait 0.05 seconds
`,
    'Plant inside': `
when I receive "new cell":
    if ((cell) = "plant") then:
        show
    else:
        hide

when flag clicked:
    forever:
        if ((cell) = "plant") then:
            set size to (100 * ("sqrt" of (V))) %
            if ((V) < 0.85) then:
                switch costume to "shrunk"
            else:
                switch costume to "full"
        wait 0.05 seconds
`,
    'Plant wall': `
when I receive "new cell":
    if ((cell) = "plant") then:
        show
        go to "front" layer
    else:
        hide
`,
    Water: `
when flag clicked:
    hide
    forever:
        if ((burst) = 0) then:
            if (("abs" of (flow)) > 0.0004) then:
                create clone of "myself"
                wait (0.0006 / ("abs" of (flow))) seconds
            else:
                create clone of "myself"
                wait 0.2 seconds
        wait 0.02 seconds

when I start as a clone:
    set "ang" to (pick random 0 to 359)
    if (("abs" of (flow)) > 0.0004) then:
        if ((flow) > 0) then:
            set "dir" to 1
        else:
            set "dir" to -1
    else:
        set "dir" to ((2 * (pick random 0 to 1)) - 1)
    if ((dir) = 1) then:
        go to x: (${OSM.centre[0]} + (95 * ("sin" of (ang)))) y: (${OSM.centre[1]} + (95 * ("cos" of (ang))))
        show
        glide 1 secs to x: (${OSM.centre[0]} + (25 * ("sin" of (ang)))) y: (${OSM.centre[1]} + (25 * ("cos" of (ang))))
    else:
        go to x: (${OSM.centre[0]} + (25 * ("sin" of (ang)))) y: (${OSM.centre[1]} + (25 * ("cos" of (ang))))
        show
        glide 1 secs to x: (${OSM.centre[0]} + (95 * ("sin" of (ang)))) y: (${OSM.centre[1]} + (95 * ("cos" of (ang))))
    delete this clone
`,
    'Pure water': solutionButtonScript(0),
    Saline: solutionButtonScript(0.9),
    'Strong salt': solutionButtonScript(3),
    'Red blood cell': `
when this sprite clicked:
    start sound "pop"
    set "cell" to "red"
    set "V" to 1
    set "burst" to 0
    broadcast "new cell"
    broadcast "explain"
`,
    'Plant cell': `
when this sprite clicked:
    start sound "pop"
    set "cell" to "plant"
    set "V" to 1
    set "burst" to 0
    broadcast "new cell"
    broadcast "explain"
`,
  },
  picture: [[320]],
  check: [{ frames: 120 }, { expect: { 'cell volume %': 100 } }, { frames: 370 }, { expect: { burst: 0 } }, { frames: 400 }, { expect: { burst: 1 } }, { click: 'Plant cell' }, { click: 'Pure water' }, { frames: 200 },
    { expect: { 'cell volume %': 110 } }, { click: 'Strong salt' }, { frames: 600 }, { expect: { 'cell volume %': 58 } }, { click: 'Saline' }, { frames: 200 }],
};

// =====================================================================================================
// 19. The Sealed Jar: Photosynthesis and Respiration (grades 9-12, Simulation)
// =====================================================================================================

// A model in made-up CO2 units (the captions say so). Every half second: the snail respires 2.5, the
// plant respires 0.5, and the plant photosynthesises 6 x (light / 100). So the plant alone balances at
// about 8% light, and the plant with the snail at 50%: the compensation point.
const JAR = { snail: 2.5, plantR: 0.5, photo: 6 };
const BTB = [['deep blue', '#2a4fd6'], ['blue', '#3f8ad6'], ['green', '#3fb06a'], ['yellow-green', '#a8c83a'], ['yellow', '#f2d23a']];

function jarBackdrop(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, ['#e9f4ff', '#fdf6e6']);
  ctx.fillRect(0, 0, w, h);
  // The two equations.
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#9aa8b8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(14, 10, 932, 96, 14); ctx.fill(); ctx.stroke();
  const eq = (y, head, colour, body) => {
    text(ctx, head, 30, y, 22, colour, 'left', 800);
    ctx.font = '600 22px system-ui, sans-serif'; ctx.fillStyle = '#1e2a3a'; ctx.textAlign = 'left'; ctx.fillText(body, 330, y);
  };
  eq(38, 'Photosynthesis (in light):', '#2f8a3e', '6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂');
  eq(78, 'Respiration (all the time):', '#c2457a', 'C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + energy');
  // The jar (its water is a sprite, so it can change colour).
  ctx.strokeStyle = '#7a9ab8'; ctx.lineWidth = 8;
  ctx.fillStyle = 'rgba(220,240,255,0.45)';
  ctx.beginPath(); ctx.roundRect(110, 150, 300, 370, 40); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a6a4a'; ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(96, 124, 328, 36, 8); ctx.fill(); ctx.stroke();
  text(ctx, 'SEALED', 260, 142, 20, '#ffffff', 'center', 800);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(140, 190); ctx.lineTo(140, 300); ctx.stroke();
  // The indicator's key.
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.strokeStyle = '#9aa8b8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(500, 372, 440, 118, 14); ctx.fill(); ctx.stroke();
  text(ctx, 'Bromothymol blue indicator', 720, 394, 20, '#1e2a3a', 'center', 700);
  BTB.forEach(([, c], i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(530 + i * 78, 414, 66, 30, 8); ctx.fill(); });
  text(ctx, 'less CO₂', 530, 470, 18, '#3a4a5a', 'left', 600);
  text(ctx, 'more CO₂', 908, 470, 18, '#3a4a5a', 'right', 600);
}

function jarWaterPainter(colour) {
  return paint(292, 250, (ctx) => {
    ctx.fillStyle = colour; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.roundRect(0, 0, 292, 250, [0, 0, 36, 36]); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(292, 3); ctx.stroke();
  });
}

function pondweedPainter() {
  return paint(150, 300, (ctx) => {
    ctx.strokeStyle = '#2f7a2a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const [x0, lean] of [[50, -0.12], [80, 0.05], [108, 0.15]]) {
      ctx.beginPath(); ctx.moveTo(x0, 296);
      const top = 40 + Math.abs(lean) * 100;
      ctx.quadraticCurveTo(x0 + lean * 200, 160, x0 + lean * 260, top); ctx.stroke();
      for (let y = 270; y > top + 10; y -= 26) {
        const t = (296 - y) / (296 - top);
        const x = x0 + lean * 260 * t * t;
        ctx.fillStyle = '#4fbf4f';
        for (const a of [-0.9, 0.9, -0.3, 0.3]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, -12, 4, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      }
    }
  });
}

function jarToggleScript(v) {
  return `
when I receive "changed":
    if ((${v}) = 1) then:
        switch costume to "in"
    else:
        switch costume to "out"

when this sprite clicked:
    start sound "pop"
    if ((${v}) = 1) then:
        set "${v}" to 0
        switch costume to "out"
    else:
        set "${v}" to 1
        switch costume to "in"
    broadcast "changed"
`;
}

function lightButtonScript(delta) {
  return `
when this sprite clicked:
    start sound "click"
    change "light %" by ${delta}
    if ((light %) < 0) then:
        set "light %" to 0
    if ((light %) > 100) then:
        set "light %" to 100
    broadcast "changed"
`;
}

const sealedJar = {
  id: 'sealed-jar', title: 'The Sealed Jar: Photosynthesis and Respiration', kind: 'Simulation', grades: [9, 12], subject: 'Life Science',
  blurb: 'A snail, a water plant and an indicator that changes colour with carbon dioxide. Change the light and find where the jar stays in balance.',
  learn: 'The equations for photosynthesis and respiration, that plants respire all the time but photosynthesise only in light, how bromothymol blue shows carbon dioxide, and the compensation point.',
  backdrops: [{ name: 'Lab bench', paint: jarBackdrop }],
  variables: { 'light %': 100, 'CO2 level': 45, 'O2 level': 55, plant: 0, snail: 1, score: 0, quizzing: 0, 'balance light': 0, photo: 0 },
  monitors: [['light %', 'normal', 262, 128], ['CO2 level', 'normal', 262, 154], ['O2 level', 'normal', 372, 154]],
  sounds: ['tune-wonder', 'chime', 'hit', 'win'],
  sprites: [
    { name: 'Jar water', costumes: BTB.map(([n, c]) => [n, jarWaterPainter(c)]), x: -110, y: -18 },
    { name: 'Pondweed', costumes: [['weed', pondweedPainter()]], x: -140, y: -20, size: 80, visible: false },
    { name: 'Snail', costumes: [['snail', emoji('🐌', 80)]], x: -75, y: -64, rotationStyle: 'left-right' },
    { name: 'Bubble', costumes: [['O2', circle(5, 'rgba(255,255,255,0.8)', '#5a9ad0', 2)]], x: -140, y: -40, visible: false },
    { name: 'Shade', costumes: [['dark', paint(320, 420, (ctx) => { ctx.fillStyle = 'rgba(12,20,50,0.6)'; ctx.beginPath(); ctx.roundRect(10, 10, 300, 400, 40); ctx.fill(); })]], x: -110, y: 18 },
    { name: 'Lamp', costumes: [['lamp', emoji('💡', 70)]], x: -16, y: 104 },
    { name: 'Plant switch', costumes: [['in', label('PLANT: IN', '#b8eaa0', '#1e2a3a', 22)], ['out', label('PLANT: OUT', '#d0d6dc', '#4a5560', 22)]], x: 78, y: 106, sounds: ['pop'] },
    { name: 'Snail switch', costumes: [['in', label('SNAIL: IN', '#ffd9a0', '#1e2a3a', 22)], ['out', label('SNAIL: OUT', '#d0d6dc', '#4a5560', 22)]], x: 184, y: 106, sounds: ['pop'] },
    { name: 'Dimmer', costumes: [['button', label('DIMMER', '#c8d4ff', '#1e2a3a', 22)]], x: 78, y: 70, sounds: ['click'] },
    { name: 'Brighter', costumes: [['button', label('BRIGHTER', '#fff2a0', '#1e2a3a', 22)]], x: 184, y: 70, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "light %" to 100
    set "CO2 level" to 45
    set "O2 level" to 55
    set "plant" to 0
    set "snail" to 1
    set "score" to 0
    set "quizzing" to 0
    start sound "tune-wonder"
    broadcast "changed"
    show caption "A SNAIL in a sealed jar RESPIRES, breathing out CO2. Watch the indicator turn yellow."
    wait 7 seconds
    set "plant" to 1
    broadcast "changed"
    show caption "Add a water plant in bright light. It PHOTOSYNTHESISES, taking in CO2: the water turns blue."
    wait 8 seconds
    set "light %" to 0
    broadcast "changed"
    show caption "Lights off! No photosynthesis, but the plant and snail still RESPIRE, so the CO2 climbs."
    wait 7 seconds
    set "light %" to 75
    broadcast "changed"
    show caption "Your turn! At what light does the colour stop changing? That is the COMPENSATION POINT."
    wait 8 seconds
    show caption "A made-up model: real rates depend on the living things, the light and warmth. Press Q for a quiz."

when flag clicked:
    forever:
        set "photo" to 0
        if (((CO2 level) > 0) and ((plant) = 1)) then:
            set "photo" to (${JAR.photo} * ((light %) / 100))
        change "CO2 level" by (((${JAR.snail} * (snail)) + (${JAR.plantR} * (plant))) - (photo))
        change "O2 level" by ((photo) - ((${JAR.snail} * (snail)) + (${JAR.plantR} * (plant))))
        if ((CO2 level) < 0) then:
            set "CO2 level" to 0
        if ((CO2 level) > 100) then:
            set "CO2 level" to 100
        if ((O2 level) < 0) then:
            set "O2 level" to 0
        if ((O2 level) > 100) then:
            set "O2 level" to 100
        set "CO2 level" to ((round ((CO2 level) * 10)) / 10)
        broadcast "colour"
        wait 0.5 seconds

when I receive "changed":
    if ((plant) = 1) then:
        set "balance light" to (round ((100 * ((${JAR.snail} * (snail)) + ${JAR.plantR})) / ${JAR.photo}))
    else:
        set "balance light" to 0

when "q" key pressed:
    set "quizzing" to 1
    set "score" to 0
    ask "In photosynthesis, how many molecules of oxygen are made for each molecule of glucose?" and wait
    if ((answer) contains "6" ?) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    ask "Does a plant respire in the dark? (yes or no)" and wait
    if ((answer) contains "y" ?) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    ask "A snail alone in a sealed jar: does the indicator turn blue or yellow?" and wait
    if ((answer) contains "yellow" ?) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "hit"
    if ((score) = 3) then:
        start sound "win"
    show caption (join (join "You scored " (score)) " out of 3. Six O2 per glucose; plants respire day and night; the snail's CO2 turns it yellow.")
    set "quizzing" to 0
`,
    'Jar water': `
when I receive "colour":
    if ((CO2 level) < 20) then:
        switch costume to "deep blue"
    else:
        if ((CO2 level) < 40) then:
            switch costume to "blue"
        else:
            if ((CO2 level) < 60) then:
                switch costume to "green"
            else:
                if ((CO2 level) < 80) then:
                    switch costume to "yellow-green"
                else:
                    switch costume to "yellow"
`,
    Pondweed: `
when I receive "changed":
    if ((plant) = 1) then:
        show
    else:
        hide
`,
    Snail: `
when I receive "changed":
    if ((snail) = 1) then:
        show
    else:
        hide

when flag clicked:
    forever:
        repeat 40:
            change x by 0.5
        point in direction -90
        repeat 40:
            change x by -0.5
        point in direction 90
`,
    Bubble: `
when flag clicked:
    hide
    forever:
        if ((photo) > 0.2) then:
            create clone of "myself"
            wait (0.6 / (photo)) seconds
        wait 0.05 seconds

when I start as a clone:
    go to x: (pick random -165 to -115) y: (pick random -60 to 10)
    show
    repeat until ((y position) > 42):
        change y by 3
        change x by (pick random -1 to 1)
    delete this clone
`,
    Shade: `
when I receive "changed":
    set "ghost" effect to (light %)
`,
    Lamp: `
when I receive "changed":
    set "ghost" effect to ((100 - (light %)) * 0.7)
`,
    'Plant switch': jarToggleScript('plant'),
    'Snail switch': jarToggleScript('snail'),
    Dimmer: lightButtonScript(-25),
    Brighter: lightButtonScript(25),
  },
  picture: [[330]],
  check: [{ frames: 700 }, { expect: { 'balance light': 50, 'light %': 75 } },
    { click: 'Snail switch' }, { frames: 20 }, { expect: { 'balance light': 8 } }, { click: 'Dimmer' }, { click: 'Dimmer' }, { frames: 100 },
    { press: 'q' }, { frames: 5 }, { answer: '6' }, { frames: 5 }, { answer: 'yes' }, { frames: 5 }, { answer: 'yellow' }, { frames: 20 }, { expect: { score: 3 } }],
};

export default [plantParts, frogCycle, sortAnimals, energyPyramid, digestion, germDefenders, rabbitsFoxes, dnaProtein, pepperedMoths, plantNeeds, habitatMatch, fiveSenses, circulation, waggleDance, reactionTime, punnett, enzymes, osmosis, sealedJar];
