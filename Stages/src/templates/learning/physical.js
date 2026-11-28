// Learning projects: physical. Written with ./kit.js; see featured.js for worked examples.
// Ids are PERSISTED in links (?project=<id>), so they are only ever added.
//
// Physics & Chemistry, nine projects:
//   sink-or-float (3-5)   magnet-pickup (3-5)   light-up-circuit (3-6)
//   archimedes-lever (5-8)   heat-it-up (6-8)   make-a-wave (6-8)
//   cannon-arc (9-12)   pendulum-lab (9-12)   build-an-atom (8-11)
//
// Every simulation uses the real relationship, stepped once a frame (30 a second): constant
// acceleration for the cannonball, the pendulum's equation of motion, real specific and latent heats
// for water, turning effect = weight x distance for the lever, frequency x wavelength = 343 m/s.
// Where a model simplifies, a caption says so.
import { emoji, label, circle, rect, paint } from './kit.js';

// --- shared painting ------------------------------------------------------------------------------

// Stage steps to backdrop pixels (a backdrop is painted at twice the stage's scale).
const PX = (x) => (x + 240) * 2;
const PY = (y) => (180 - y) * 2;

function gradient(ctx, w, h, top, bottom, from = 0, to = h) {
  const g = ctx.createLinearGradient(0, from, 0, to);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, from, w, to - from);
}

function text(ctx, s, x, y, { px = 22, fill = '#1e2a3a', align = 'center', weight = 700, font = '"Fredoka", "Nunito", system-ui, sans-serif' } = {}) {
  ctx.font = `${weight} ${px}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

// A button: a label with a slightly smaller font, for clicking.
const button = (t, fill, ink = '#1e2a3a', px = 22) => label(t, fill, ink, px);

// ==================================================================================================
// 1. Sink or Float? (grades 3-5)
// ==================================================================================================

function tankBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#ffeccc', '#ffd59e');
  // A window with sky, and a shelf of beakers, for a classroom feel.
  ctx.fillStyle = '#9fd8ff';
  ctx.fillRect(40, 60, 170, 150);
  ctx.strokeStyle = '#b07a3e'; ctx.lineWidth = 10; ctx.strokeRect(40, 60, 170, 150);
  ctx.beginPath(); ctx.moveTo(125, 60); ctx.lineTo(125, 210); ctx.moveTo(40, 135); ctx.lineTo(210, 135); ctx.stroke();
  // The table.
  ctx.fillStyle = '#b07a3e';
  ctx.fillRect(0, PY(-100), w, 34);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, PY(-100) + 34, w, h);
  // The tank: glass x -120..160, from y 40 down to y -100. Water from y -10.
  const x0 = PX(-120), x1 = PX(160), yt = PY(40), yb = PY(-100), yw = PY(-10);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(x0, yt, x1 - x0, yw - yt);
  const water = ctx.createLinearGradient(0, yw, 0, yb);
  water.addColorStop(0, '#8fd3ff');
  water.addColorStop(1, '#3f9be6');
  ctx.fillStyle = water;
  ctx.fillRect(x0, yw, x1 - x0, yb - yw);
  // Sand and pebbles on the bottom.
  ctx.fillStyle = '#f2d59a';
  ctx.fillRect(x0, yb - 14, x1 - x0, 14);
  const rnd = seeded(3);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = ['#d9b56b', '#c79b55', '#e8c98a'][i % 3];
    ctx.beginPath(); ctx.arc(x0 + 10 + rnd() * (x1 - x0 - 20), yb - 6 - rnd() * 6, 3 + rnd() * 4, 0, Math.PI * 2); ctx.fill();
  }
  // Water weed.
  ctx.strokeStyle = '#3aa35a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (const bx of [x0 + 30, x1 - 26]) {
    ctx.beginPath(); ctx.moveTo(bx, yb - 10);
    ctx.bezierCurveTo(bx + 20, yb - 60, bx - 20, yb - 100, bx + 6, yb - 140); ctx.stroke();
  }
  // The glass walls and rim.
  ctx.strokeStyle = '#2a4a66'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x0, yt); ctx.lineTo(x0, yb); ctx.lineTo(x1, yb); ctx.lineTo(x1, yt); ctx.stroke();
  ctx.fillStyle = '#2a4a66';
  ctx.fillRect(x0 - 10, yt - 8, 20, 12);
  ctx.fillRect(x1 - 10, yt - 8, 20, 12);
  // Shine on the glass.
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x0 + 18, yt + 20); ctx.lineTo(x0 + 18, yt + 120); ctx.stroke();
  text(ctx, 'SINK or FLOAT?', PX(20), 44, { px: 40, fill: '#c2410c' });
}

function waterOverlay() {
  // Inside the glass, in front of the objects, so whatever is under the surface looks under water.
  return paint(552, 180, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(30, 110, 210, 0.30)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 4) ctx.lineTo(x, 3 + Math.sin(x / 18) * 3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (const [x, y, r] of [[60, 120, 5], [72, 96, 3], [300, 140, 4], [470, 90, 5], [482, 66, 3]]) {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  });
}

const SINK_FACTS = [
  'A ROCK sinks. Rock is DENSER than water: a lot of matter is packed into a small space.',
  'A toy DUCK floats. It is hollow and full of air, so overall it is LESS DENSE than water.',
  'An APPLE floats! Apples have lots of air inside them, so they are less dense than water.',
  'A metal KEY sinks. Metal is much denser than water, even when the key is small and light.',
  'A fresh EGG sinks in tap water. Stir in lots of salt and it can float, because salty water is denser.',
  'ICE floats, with most of it under the water. Water gets LESS dense when it freezes, which is unusual!',
];

const sinkOrFloat = {
  id: 'sink-or-float', title: 'Sink or Float?', kind: 'Game', grades: [3, 5], subject: 'Physics & Chemistry',
  blurb: 'Predict whether each thing will sink or float, then drop it in the tank and see if you were right.',
  learn: 'Whether something floats depends on its density compared with water, not just on its size or weight: air inside makes things less dense, metal and rock are denser.',
  backdrops: [{ name: 'Water Tank', paint: tankBackdrop }],
  variables: { score: 0, round: 0, waiting: 0, guess: 0, floats: 0, depth: 0, right: 0 },
  monitors: [['score', 'normal', 8, 8]],
  sounds: ['tune-playful'],
  sprites: [
    { name: 'Thing', costumes: [['rock', emoji('🪨')], ['duck', emoji('🦆')], ['apple', emoji('🍎')], ['key', emoji('🔑')], ['egg', emoji('🥚')], ['ice', emoji('🧊')]], x: -80, y: 125, size: 80, visible: false, sounds: ['splash'] },
    { name: 'Water', costumes: [['water', waterOverlay()]], x: 20, y: -55 },
    { name: 'Float', costumes: [['button', button('FLOAT', '#7fd4ff', '#1e2a3a', 30)]], x: 200, y: 75, sounds: ['click'] },
    { name: 'Sink', costumes: [['button', button('SINK', '#d9a066', '#1e2a3a', 30)]], x: 200, y: 20, sounds: ['click'] },
    { name: 'Scientist', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: -190, y: -40, size: 55, sounds: ['chime', 'boing', 'win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    set "round" to 0
    set "waiting" to 0
    show caption "Some things sink and some things float. Can you predict which?"
    play sound "tune-playful" until done
`,
    Water: `
when flag clicked:
    go to "front" layer
`,
    Thing: `
when flag clicked:
    hide
    erase all
    switch costume to "rock"
    set size to 80 %
    wait 5 seconds
    broadcast "next"

when I receive "next":
    change "round" by 1
    if ((round) > 6) then:
        broadcast "finish"
    else:
        if ((round) > 1) then:
            next costume
        set "floats" to 0
        set "depth" to -76
        if ((costume "number") = 2) then:
            set "floats" to 1
            set "depth" to -4
        if ((costume "number") = 3) then:
            set "floats" to 1
            set "depth" to -14
        if ((costume "number") = 6) then:
            set "floats" to 1
            set "depth" to -28
        go to x: (-80 + (43 * ((round) - 1))) y: 120
        show
        set "waiting" to 1
        show caption (join (join "Thing " (round)) " of 6. Will it FLOAT or SINK? Click a button (or press F or S).")
        repeat until ((waiting) = 0):
            change y by 3
            wait 0.25 seconds
            change y by -3
            wait 0.25 seconds
        set y to 120
        repeat until ((y position) < -8):
            change y by -7
        start sound "splash"
        if ((floats) = 1) then:
            repeat until ((y position) < ((depth) - 12)):
                change y by -2
            repeat until ((y position) > (depth)):
                change y by 1
        else:
            repeat until ((y position) < (depth)):
                change y by -1.5
        set y to (depth)
        set "right" to 0
        if ((guess) = (floats)) then:
            set "right" to 1
            change "score" by 1
        stamp
        hide
        broadcast "explain" and wait
        broadcast "next"
`,
    Float: `
when this sprite clicked:
    broadcast "guess float"

when "f" key pressed:
    broadcast "guess float"

when I receive "guess float":
    if ((waiting) = 1) then:
        set "guess" to 1
        set "waiting" to 0
        start sound "click"
        change size by 15
        wait 0.15 seconds
        change size by -15
`,
    Sink: `
when this sprite clicked:
    broadcast "guess sink"

when "s" key pressed:
    broadcast "guess sink"

when I receive "guess sink":
    if ((waiting) = 1) then:
        set "guess" to 0
        set "waiting" to 0
        start sound "click"
        change size by 15
        wait 0.15 seconds
        change size by -15
`,
    Scientist: `
when flag clicked:
    switch costume to "talk"
    say "Hi! I'm a scientist. Let's test six things in this water tank." for 2.5 seconds
    say "Before each one drops in, PREDICT: will it sink or float?" for 2.5 seconds
    switch costume to "idle"

when I receive "explain":
    if ((right) = 1) then:
        switch costume to "cheer0"
        start sound "chime"
        say "Yes! Good prediction!" for 1.5 seconds
    else:
        switch costume to "think"
        start sound "boing"
        say "Not this time. Let's find out why." for 1.5 seconds
    switch costume to "talk"
${SINK_FACTS.map((f, i) => `    if ((round) = ${i + 1}) then:\n        show caption "${f}"`).join('\n')}
    wait 4 seconds
    switch costume to "idle"

when I receive "finish":
    switch costume to "cheer0"
    start sound "win"
    say (join (join "You got " (score)) " out of 6!")
    show caption "Floating is about DENSITY, not size. A huge steel ship floats because it holds lots of air, while a tiny pebble sinks."
`,
  },
  picture: [[1500]],
  check: [{ frames: 170 }, { click: 'Sink' }, { frames: 280 }, { click: 'Float' }, { frames: 280 }, { click: 'Float' }, { frames: 280 },
    { press: 's' }, { frames: 280 }, { click: 'Sink' }, { frames: 280 }, { click: 'Float' }, { frames: 300 }, { expect: { score: 6, round: 7 } }],
};

// ==================================================================================================
// 2. Magnet Pick-Up (grades 3-5)
// ==================================================================================================

function playroomBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#cdeaff', '#eaf6ff', 0, 230);
  // Bunting.
  const flags = ['#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff'];
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(480, 90, 960, 30); ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const x = 30 + i * 60, y = 30 + Math.sin((x / 960) * Math.PI) * 30;
    ctx.fillStyle = flags[i % flags.length];
    ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x + 18, y); ctx.lineTo(x, y + 34); ctx.closePath(); ctx.fill();
  }
  // A big green desk mat on a wooden table.
  ctx.fillStyle = '#c98b4f';
  ctx.fillRect(0, 220, w, h - 220);
  ctx.fillStyle = '#a86e38';
  for (let y = 250; y < h; y += 46) ctx.fillRect(0, y, w, 4);
  ctx.fillStyle = '#5fbf87';
  ctx.beginPath(); ctx.roundRect(40, 160, 880, 450, 30); ctx.fill();
  ctx.strokeStyle = '#2f8a5a'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  for (let x = 80; x < 920; x += 40) { ctx.beginPath(); ctx.moveTo(x, 165); ctx.lineTo(x, 605); ctx.stroke(); }
  for (let y = 200; y < 610; y += 40) { ctx.beginPath(); ctx.moveTo(45, y); ctx.lineTo(915, y); ctx.stroke(); }
  text(ctx, 'MAGNET PICK-UP', 480, 120, { px: 40, fill: '#d6336c' });
}

function barMagnet(northLeft) {
  return paint(244, 74, (ctx) => {
    const [l, r] = northLeft ? ['#e53935', '#1e63d6'] : ['#1e63d6', '#e53935'];
    const [lt, rt] = northLeft ? ['N', 'S'] : ['S', 'N'];
    ctx.lineWidth = 5; ctx.strokeStyle = '#1e2a3a';
    ctx.fillStyle = l; ctx.beginPath(); ctx.roundRect(4, 4, 118, 66, [14, 0, 0, 14]); ctx.fill();
    ctx.fillStyle = r; ctx.beginPath(); ctx.roundRect(122, 4, 118, 66, [0, 14, 14, 0]); ctx.fill();
    ctx.beginPath(); ctx.roundRect(4, 4, 236, 66, 14); ctx.stroke();
    text(ctx, lt, 63, 38, { px: 40, fill: '#ffffff' });
    text(ctx, rt, 181, 38, { px: 40, fill: '#ffffff' });
  });
}

// [name, emoji, x, y, magnetic, what it is made of, how it hangs off the magnet (dx, dy)]
const MAGNET_ITEMS = [
  ['Paper clip', '📎', -80, 35, 1, 'steel', -16, -38],
  ['Bolt', '🔩', 70, 50, 1, 'steel', 16, -40],
  ['Safety pin', '🧷', 90, -65, 1, 'steel', -4, -52],
  ['Wrench', '🔧', -110, -60, 1, 'steel', 20, -58],
  ['Pencil', '✏️', -5, -10, 0, 'wood', 0, 0],
  ['Teddy', '🧸', 175, -15, 0, 'cloth and stuffing', 0, 0],
  ['Cup', '🥤', -180, -62, 0, 'plastic', 0, 0],
];

const magnetPickup = {
  id: 'magnet-pickup', title: 'Magnet Pick-Up', kind: 'Game', grades: [3, 5], subject: 'Physics & Chemistry',
  blurb: 'Drive a magnet with the arrow keys and find out what it picks up. Then see two magnets attract and repel.',
  learn: 'Magnets pull on things made of iron and steel but not on wood, plastic or cloth; the pull gets stronger as they get closer; and opposite poles attract while like poles repel.',
  backdrops: [{ name: 'Playroom', paint: playroomBackdrop }],
  variables: { collected: 0 },
  monitors: [['collected', 'normal', 8, 8]],
  sounds: ['tune-upbeat'],
  sprites: [
    ...MAGNET_ITEMS.map(([name, em, x, y]) => ({ name, costumes: [[name, emoji(em, 80)]], x, y, size: 90, rotationStyle: "don't rotate", variables: { stuck: 0, told: 0 }, sounds: ['click'] })),
    { name: 'Magnet', costumes: [['magnet', emoji('🧲', 100)]], x: -200, y: 40, size: 100, sounds: ['win'] },
    { name: 'Bar A', costumes: [['N S', barMagnet(true)]], x: -110, y: 30, visible: false },
    { name: 'Bar B', costumes: [['N S', barMagnet(true)], ['S N', barMagnet(false)]], x: 130, y: 30, visible: false, variables: { v: 0, ready: 0 }, sounds: ['knock', 'boing', 'click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "collected" to 0
    show caption "Use the ARROW KEYS to move the magnet. Which things does it pick up?"
    wait until ((collected) = 4)
    show caption "You found all four! Magnets pull on IRON and STEEL. Not on wood, plastic or cloth, and not even on most other metals."
    wait 5 seconds
    broadcast "poles"
    play sound "tune-upbeat" until done
`,
    Magnet: `
when flag clicked:
    go to x: -200 y: 40
    show
    go to "front" layer
    forever:
        if (key "right arrow" pressed?) then:
            change x by 5
        if (key "left arrow" pressed?) then:
            change x by -5
        if (key "up arrow" pressed?) then:
            change y by 5
        if (key "down arrow" pressed?) then:
            change y by -5
        if ((x position) > 205) then:
            set x to 205
        if ((x position) < -205) then:
            set x to -205
        if ((y position) > 110) then:
            set y to 110
        if ((y position) < -85) then:
            set y to -85

when I receive "poles":
    start sound "win"
    hide
`,
    ...Object.fromEntries(MAGNET_ITEMS.map(([name, , x, y, magnetic, stuff, dx, dy]) => [name, `
when flag clicked:
    set "stuck" to 0
    set "told" to 0
    go to x: ${x} y: ${y}
    show
    forever:
        if ((stuck) = 1) then:
            go to x: (("x position" of "Magnet") + ${dx}) y: (("y position" of "Magnet") + ${dy})
        else:
${magnetic ? `            if ((distance to "Magnet") < 90) then:
                point towards "Magnet"
                move ((95 - (distance to "Magnet")) / 8) steps
                if ((distance to "Magnet") < 32) then:
                    set "stuck" to 1
                    change "collected" by 1
                    start sound "click"
                    say "Click! I'm ${stuff}." for 1.5 seconds` : `            if (((distance to "Magnet") < 80) and ((told) = 0)) then:
                set "told" to 1
                say "Not me! I'm made of ${stuff}." for 2 seconds
            if ((distance to "Magnet") > 130) then:
                set "told" to 0`}

when I receive "poles":
    hide
`])),
    'Bar A': `
when flag clicked:
    hide

when I receive "poles":
    go to x: -110 y: 30
    show
`,
    'Bar B': `
when flag clicked:
    hide
    set "ready" to 0

when I receive "poles":
    switch costume to "N S"
    go to x: 130 y: 30
    show
    show caption "These are BAR MAGNETS. Every magnet has a NORTH pole (N) and a SOUTH pole (S)."
    wait 3 seconds
    broadcast "test"

when this sprite clicked:
    if ((ready) = 1) then:
        set "ready" to 0
        start sound "click"
        next costume
        broadcast "test"

when I receive "test":
    set "ready" to 0
    if ((costume "number") = 1) then:
        show caption "Now NORTH faces SOUTH. Opposite poles ATTRACT: they pull together, faster as they get closer!"
        set "v" to 1
        repeat until ((x position) < 12):
            change "v" by 0.35
            change x by (0 - (v))
        set x to 10
        start sound "knock"
        say "Clack! Stuck together." for 2 seconds
    else:
        show caption "Now SOUTH faces SOUTH. Like poles REPEL: push them together and they push apart!"
        glide 1 secs to x: 14 y: 30
        set "v" to 12
        start sound "boing"
        repeat until ((v) < 0.3):
            change x by (v)
            set "v" to ((v) * 0.9)
        say "Whoosh! Pushed away." for 2 seconds
    show caption "Click the right-hand magnet to turn it round and try again. Opposites attract, likes repel."
    set "ready" to 1
`,
  },
  picture: [[90], [80, ['right arrow']], [22, ['down arrow']], [40, ['left arrow']]],
  check: [{ frames: 60 }, { frames: 80, keys: ['right arrow'] }, { frames: 22, keys: ['down arrow'] }, { frames: 84, keys: ['left arrow'] }, { frames: 40 },
    { expect: { collected: 4 } }, { frames: 400 }, { click: 'Bar B' }, { frames: 140 }],
};

// ==================================================================================================
// 3. Light Up the Bulb (grades 3-6)
// ==================================================================================================

// The loop: left x -170 (the battery), right x 90 (the switch), top y 110 (the bulb), bottom y -90 (the gap).
function circuitBackdrop(ctx, w, h) {
  const bg = ctx.createRadialGradient(400, 330, 60, 400, 330, 700);
  bg.addColorStop(0, '#1f4f7a');
  bg.addColorStop(1, '#0d2340');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(120, 200, 255, 0.12)'; ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  // Copper wires, with gaps where the bulb, the switch and the test gap go.
  ctx.strokeStyle = '#e8873a'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  const L = PX(-170), R = PX(90), T = PY(120), B = PY(-55);
  const seg = (a, b, c, d) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
  seg(L, PY(70), L, T); seg(L, T, PX(-62), T); seg(PX(-18), T, R, T);
  seg(R, T, R, PY(57)); seg(R, PY(3), R, B);
  seg(R, B, PX(-4), B); seg(PX(-76), B, L, B); seg(L, B, L, PY(-25));
  // The battery, standing on the left wire, + at the top.
  const bx = L, by0 = PY(70), by1 = PY(-25);
  ctx.fillStyle = '#ffd34a'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(bx - 34, by0, 68, (by1 - by0) * 0.45, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath(); ctx.roundRect(bx - 34, by0 + (by1 - by0) * 0.45, 68, (by1 - by0) * 0.55, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c9ccd4'; ctx.fillRect(bx - 12, by0 - 12, 24, 12);
  text(ctx, '+', bx, by0 + 30, { px: 40 });
  text(ctx, '−', bx, by1 - 28, { px: 40, fill: '#ffffff' });
  // The gap's two clips.
  ctx.fillStyle = '#c9ccd4'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  for (const x of [PX(-76), PX(-4)]) { ctx.beginPath(); ctx.roundRect(x - 10, B - 14, 20, 28, 5); ctx.fill(); ctx.stroke(); }
  // Labels.
  text(ctx, 'BATTERY', L + 80, PY(22), { px: 20, fill: '#ffd34a' });
  text(ctx, 'SWITCH', R - 50, PY(30), { px: 20, fill: '#9fe0ff', align: 'right' });
  text(ctx, 'TEST GAP', PX(-40), B - 36, { px: 20, fill: '#9fe0ff' });
  text(ctx, 'Test me!', PX(190), PY(125), { px: 26, fill: '#ffd34a' });
  ctx.strokeStyle = 'rgba(255,211,74,0.6)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.roundRect(PX(132), PY(108), PX(248) - PX(132), PY(-58) - PY(108), 18); ctx.stroke();
  ctx.setLineDash([]);
}

function bulb(on) {
  return paint(120, 150, (ctx) => {
    if (on) {
      const g = ctx.createRadialGradient(60, 56, 10, 60, 56, 60);
      g.addColorStop(0, 'rgba(255,240,150,0.95)');
      g.addColorStop(1, 'rgba(255,220,80,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 120, 120);
    }
    ctx.fillStyle = on ? '#fff176' : '#e3e7ee';
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(60, 56, 36, Math.PI * 0.8, Math.PI * 2.2); ctx.lineTo(76, 100); ctx.lineTo(44, 100); ctx.closePath(); ctx.fill(); ctx.stroke();
    // The filament.
    ctx.strokeStyle = on ? '#ff8f00' : '#7a7f8a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(50, 98); ctx.lineTo(50, 66); ctx.lineTo(56, 56); ctx.lineTo(62, 66); ctx.lineTo(68, 56); ctx.lineTo(70, 66); ctx.lineTo(70, 98); ctx.stroke();
    // The metal cap.
    ctx.fillStyle = '#b0b6c0'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(42, 100, 36, 30, 6); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(42, 110); ctx.lineTo(78, 110); ctx.moveTo(42, 120); ctx.lineTo(78, 120); ctx.stroke();
  });
}

function switchPicture(closed) {
  return paint(90, 120, (ctx) => {
    ctx.fillStyle = '#5a3a20'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(10, 8, 70, 104, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9ccd4';
    for (const y of [20, 100]) { ctx.beginPath(); ctx.arc(45, y, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = '#e8873a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(45, 100);
    if (closed) ctx.lineTo(45, 22); else ctx.lineTo(80, 36);
    ctx.stroke();
  });
}

// [name, emoji, x, y, conductor, made of]
const CIRCUIT_ITEMS = [
  ['Balloon', '🎈', 165, 80, 0, 'rubber'],
  ['Key', '🔑', 215, 80, 1, 'metal'],
  ['Coin', '🪙', 165, 25, 1, 'metal'],
  ['Cup', '🥤', 215, 25, 0, 'plastic'],
  ['Sock', '🧦', 165, -30, 0, 'wool'],
  ['Paper clip', '📎', 215, -30, 1, 'steel, a metal'],
];

const circuit = {
  id: 'light-up-circuit', title: 'Light Up the Bulb', kind: 'Simulation', grades: [3, 6], subject: 'Physics & Chemistry',
  blurb: 'Close the switch and test things in the gap. Which ones let electricity through to light the bulb?',
  learn: 'Electricity only flows around a complete loop called a circuit; a switch opens and closes the loop; metals are conductors and rubber, plastic and wool are insulators.',
  backdrops: [{ name: 'Circuit Board', paint: circuitBackdrop }],
  variables: { switch: 0, conductor: 0, lit: 0, tested: 0 },
  monitors: [['tested', 'normal', 8, 8]],
  sprites: [
    { name: 'Spark', costumes: [['spark', circle(7, '#ffe14a', '#fff8c2', 3)]], x: -170, y: 70, visible: false },
    { name: 'Bulb', costumes: [['off', bulb(false)], ['on', bulb(true)]], x: -40, y: 146, size: 80, sounds: ['power-up', 'power-down'] },
    { name: 'Switch', costumes: [['open', switchPicture(false)], ['closed', switchPicture(true)]], x: 90, y: 30, size: 90, sounds: ['click'] },
    ...CIRCUIT_ITEMS.map(([name, em, x, y, c]) => ({ name, costumes: [[name, emoji(em, 64)]], x, y, size: 100, variables: { inGap: 0, done: 0 }, sounds: ['pop'] })),
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "switch" to 0
    set "conductor" to 0
    set "lit" to 0
    set "tested" to 0
    show caption "A bulb lights only when electricity can flow all the way round a loop: a CIRCUIT. Click the switch to close it!"
`,
    Bulb: `
when flag clicked:
    switch costume to "off"
    forever:
        if (((switch) = 1) and ((conductor) = 1)) then:
            if ((lit) = 0) then:
                set "lit" to 1
                switch costume to "on"
                start sound "power-up"
                broadcast "flow"
                say "I'm lit! The circuit is complete." for 2 seconds
        else:
            if ((lit) = 1) then:
                set "lit" to 0
                switch costume to "off"
                start sound "power-down"
        wait 0.05 seconds
`,
    Spark: `
when flag clicked:
    hide

when I receive "flow":
    repeat until ((lit) = 0):
        create clone of "myself"
        wait 0.25 seconds

when I start as a clone:
    go to x: -170 y: 70
    go to "back" layer
    show
    point in direction 0
    repeat 10:
        move 5 steps
        if ((lit) = 0) then:
            delete this clone
    point in direction 90
    repeat 52:
        move 5 steps
        if ((lit) = 0) then:
            delete this clone
    point in direction 180
    repeat 35:
        move 5 steps
        if ((lit) = 0) then:
            delete this clone
    point in direction -90
    repeat 52:
        move 5 steps
        if ((lit) = 0) then:
            delete this clone
    point in direction 0
    repeat 6:
        move 5 steps
    delete this clone
`,
    Switch: `
when flag clicked:
    switch costume to "open"

when this sprite clicked:
    start sound "click"
    if ((switch) = 0) then:
        set "switch" to 1
        switch costume to "closed"
        show caption "Switch CLOSED. Now put something in the TEST GAP: click a thing on the right."
    else:
        set "switch" to 0
        switch costume to "open"
        show caption "Switch OPEN. There is a gap in the loop, so no electricity can flow."
`,
    ...Object.fromEntries(CIRCUIT_ITEMS.map(([name, , x, y, c, stuff]) => [name, `
when flag clicked:
    set "inGap" to 0
    set "done" to 0
    go to x: ${x} y: ${y}

when this sprite clicked:
    broadcast "clear gap" and wait
    set "inGap" to 1
    start sound "pop"
    glide 0.4 secs to x: -40 y: -55
    set "conductor" to ${c}
    if ((done) = 0) then:
        set "done" to 1
        change "tested" by 1
${c ? `    if ((switch) = 1) then:
        show caption "The ${name.toLowerCase()} is ${stuff}. Metals are CONDUCTORS: electricity flows through them, so the bulb lights."
    else:
        show caption "The ${name.toLowerCase()} is ${stuff}, a CONDUCTOR. But the switch is open! Close it to complete the circuit."` : `    show caption "The ${name.toLowerCase()} is ${stuff}: an INSULATOR. Electricity can't flow through it, so the bulb stays off."`}
    if ((tested) = 6) then:
        wait 4 seconds
        show caption "You tested all six! Metals conduct, while rubber, plastic and wool insulate. That's why wires are wrapped in plastic."

when I receive "clear gap":
    if ((inGap) = 1) then:
        set "inGap" to 0
        set "conductor" to 0
        glide 0.3 secs to x: ${x} y: ${y}
`])),
  },
  picture: [[20], [60]],
  check: [{ frames: 60 }, { click: 'Switch' }, { frames: 30 }, { click: 'Balloon' }, { frames: 60 }, { click: 'Sock' }, { frames: 60 }, { click: 'Cup' }, { frames: 60 },
    { click: 'Coin' }, { frames: 90 }, { click: 'Key' }, { frames: 90 }, { click: 'Paper clip' }, { frames: 200 }, { expect: { tested: 6, lit: 1 } }],
};

// ==================================================================================================
// 4. Archimedes' Lever (grades 5-8)
// ==================================================================================================

function syracuseBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#5ab4f0', '#d6f0ff', 0, 420);
  // The sea.
  gradient(ctx, w, h, '#2f8fe0', '#7cc6f5', 380, 470);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) { const x = 40 + i * 80, y = 400 + (i % 3) * 20; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30, y); ctx.stroke(); }
  // A hill with a temple on it.
  ctx.fillStyle = '#c9b27c';
  ctx.beginPath(); ctx.moveTo(560, 470); ctx.quadraticCurveTo(760, 300, 960, 380); ctx.lineTo(960, 470); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(700, 300); ctx.lineTo(800, 262); ctx.lineTo(900, 300); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(705, 300, 190, 10); ctx.strokeRect(705, 300, 190, 10);
  for (let i = 0; i < 6; i++) { ctx.fillRect(712 + i * 34, 312, 12, 58); ctx.strokeRect(712 + i * 34, 312, 12, 58); }
  ctx.fillRect(700, 370, 200, 10); ctx.strokeRect(700, 370, 200, 10);
  // Stone ground: y -85 is the top of the ground.
  ctx.fillStyle = '#e6cf98';
  ctx.fillRect(0, PY(-85), w, h);
  ctx.fillStyle = '#d6bb7c';
  for (let x = 0; x < w; x += 120) ctx.fillRect(x, PY(-85), 4, h);
  ctx.fillRect(0, PY(-85), w, 6);
  // Olive trees.
  for (const x of [60, 150]) {
    ctx.fillStyle = '#7a5a3a'; ctx.fillRect(x - 6, 400, 12, 70);
    ctx.fillStyle = '#7a9a4a'; ctx.beginPath(); ctx.ellipse(x, 390, 44, 30, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function fulcrumPicture() {
  return paint(144, 124, (ctx) => {
    ctx.fillStyle = '#8c8c96'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(72, 4); ctx.lineTo(140, 120); ctx.lineTo(4, 120); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b4b4be';
    ctx.beginPath(); ctx.moveTo(72, 20); ctx.lineTo(98, 66); ctx.lineTo(46, 66); ctx.closePath(); ctx.fill();
  });
}

const lever = {
  id: 'archimedes-lever', title: "Archimedes' Lever", kind: 'Story', grades: [5, 8], subject: 'Physics & Chemistry',
  blurb: 'Archimedes shows Maya how a plank and a pivot can lift a rock five times heavier than she is. Slide the fulcrum to do it.',
  learn: 'A lever turns about a fulcrum, and its turning effect is weight times distance from the fulcrum. Move the fulcrum close to a heavy load and a small effort far away can lift it.',
  backdrops: [{ name: 'Syracuse', paint: syracuseBackdrop }],
  variables: { f: 0, dL: 150, dR: 150, angle: 11, target: 11, 'rock turning': 225, 'Maya turning': 45, lifted: 0, balanced: 0 },
  monitors: [['rock turning', 'normal', 8, 8], ['Maya turning', 'normal', 8, 40]],
  sounds: ['tune-wonder'],
  sprites: [
    { name: 'Plank', costumes: [['dot', circle(3, '#8a5a2b', null)]], x: 0, y: 0, visible: false },
    { name: 'Fulcrum', costumes: [['fulcrum', fulcrumPicture()]], x: 0, y: -55, sounds: ['click'] },
    { name: 'Rock', costumes: [['rock', emoji('🪨', 150)]], x: -150, y: 20, size: 85 },
    { name: 'Maya', lib: 'toon-maya', use: ['idle', 'cheer0', 'think', 'jump'], x: 150, y: 20, size: 45, sounds: ['tada'] },
    { name: 'Archimedes', lib: 'toon-leo', use: ['idle', 'talk', 'cheer0', 'think'], x: 205, y: -50, size: 50 },
    { name: 'Load', costumes: [['sign', label('LOAD 150 kg', '#ffc93c', '#1e2a3a', 20)]], x: -150, y: 100 },
    { name: 'Effort', costumes: [['sign', label('EFFORT 30 kg', '#8fd0ff', '#1e2a3a', 20)]], x: 150, y: 100 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "f" to 0
    set "lifted" to 0
    set "balanced" to 0
    show caption "Syracuse, on the island of Sicily, more than 2,200 years ago..."
    play sound "tune-wonder" until done

when flag clicked:
    wait 1 seconds
    forever:
        if (((target) = -11) and ((lifted) = 0)) then:
            set "lifted" to 1
            broadcast "lifted"
        if ((target) = 0) then:
            if ((balanced) = 0) then:
                set "balanced" to 1
                broadcast "balanced"
        else:
            set "balanced" to 0
        wait 0.1 seconds
`,
    Plank: `
when flag clicked:
    hide
    set "angle" to 11
    forever:
        set "dL" to ((f) + 150)
        set "dR" to (150 - (f))
        set "rock turning" to ((150 * (dL)) / 100)
        set "Maya turning" to ((30 * (dR)) / 100)
        if ((rock turning) > (Maya turning)) then:
            set "target" to 11
        else:
            if ((rock turning) < (Maya turning)) then:
                set "target" to -11
            else:
                set "target" to 0
        change "angle" by (((target) - (angle)) / 6)
        erase all
        set pen color to "#7a4a1f"
        set pen size to 14
        go to x: ((f) - ((dL) * ("cos" of (angle)))) y: (-19 - ((dL) * ("sin" of (angle))))
        pen down
        go to x: ((f) + ((dR) * ("cos" of (angle)))) y: (-19 + ((dR) * ("sin" of (angle))))
        pen up
        set pen color to "#c48a4a"
        set pen size to 5
        go to x: ((f) - ((dL) * ("cos" of (angle)))) y: (-16 - ((dL) * ("sin" of (angle))))
        pen down
        go to x: ((f) + ((dR) * ("cos" of (angle)))) y: (-16 + ((dR) * ("sin" of (angle))))
        pen up
`,
    Fulcrum: `
when flag clicked:
    forever:
        set x to (f)

when "left arrow" key pressed:
    if ((f) > -140) then:
        change "f" by -10
        start sound "click"

when "right arrow" key pressed:
    if ((f) < 140) then:
        change "f" by 10
        start sound "click"
`,
    Rock: `
when flag clicked:
    forever:
        go to x: (((f) - ((dL) * ("cos" of (angle)))) + 20) y: ((-19 - ((dL) * ("sin" of (angle)))) + 36)
`,
    Load: `
when flag clicked:
    forever:
        go to x: (("x position" of "Rock") - 10) y: (("y position" of "Rock") + 56)
`,
    Effort: `
when flag clicked:
    forever:
        go to x: (("x position" of "Maya") - 6) y: (("y position" of "Maya") + 72)
`,
    Maya: `
when flag clicked:
    switch costume to "think"
    forever:
        go to x: (((f) + ((dR) * ("cos" of (angle)))) - 14) y: ((-19 + ((dR) * ("sin" of (angle)))) + 32)

when I receive "balanced":
    switch costume to "idle"
    say "It's balanced! Our turning effects are equal." for 2.5 seconds

when I receive "lifted":
    start sound "tada"
    switch costume to "cheer0"
    say "I lifted it!" for 2 seconds
`,
    Archimedes: `
when flag clicked:
    switch costume to "talk"
    say "I am Archimedes, a thinker and inventor of Syracuse." for 3 seconds
    say "Maya weighs 30 kg. This rock is 150 kg: five times heavier!" for 3.5 seconds
    say "A plank on a pivot is a LEVER. The pivot is the FULCRUM." for 3.5 seconds
    show caption "Press the LEFT and RIGHT arrow keys to slide the fulcrum. Can you help Maya lift the rock?"
    say "Slide the fulcrum and watch the turning effects!" for 3 seconds
    switch costume to "think"

when I receive "balanced":
    show caption "BALANCED: 150 kg x 0.5 m = 30 kg x 2.5 m = 75. Turning effect = weight x distance from the fulcrum."

when I receive "lifted":
    switch costume to "cheer0"
    show caption "Lifted! Close to the fulcrum the heavy rock turns the plank less than light Maya does far away. Levers trade distance for force."
    wait 3 seconds
    say "Seesaws, crowbars and bottle openers are all levers." for 3.5 seconds
    say "I'm said to have boasted: give me a place to stand, and I will move the Earth!" for 4 seconds
    switch costume to "idle"
`,
  },
  picture: [[60], [120, ['left arrow']]],
  check: [{ frames: 200 }, { press: 'left arrow' }, { press: 'left arrow' }, { press: 'left arrow' }, { press: 'left arrow' }, { press: 'left arrow' },
    { press: 'left arrow' }, { press: 'left arrow' }, { press: 'left arrow' }, { press: 'left arrow' }, { press: 'left arrow' }, { frames: 90 },
    { expect: { balanced: 1, lifted: 0 } }, { press: 'left arrow' }, { frames: 200 }, { expect: { lifted: 1 } }],
};

// ==================================================================================================
// 5. Heat It Up: Ice, Water, Steam (grades 6-8)
// ==================================================================================================

// Real heats for 1 gram of water: ice warms at about 2.1 J per degree, melting takes about 334 J,
// water warms at about 4.18 J per degree, boiling takes about 2260 J, steam warms at about 2.0 J.
// From ice at -40 C: 84 J to reach 0 C, then 334 to melt (418), 418 to reach 100 C (836),
// 2260 to boil (3096), and 80 more for steam to reach 140 C (3176).
function labBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#e9f2ff', '#cfe0f5');
  // Tiles.
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 520); ctx.stroke(); }
  for (let y = 0; y < 520; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  // The bench.
  ctx.fillStyle = '#3a4a5c'; ctx.fillRect(0, PY(-112), w, h);
  ctx.fillStyle = '#56687e'; ctx.fillRect(0, PY(-112), w, 12);
  // The burner stand under the jar.
  ctx.strokeStyle = '#2a2f38'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(PX(-90), PY(-78)); ctx.lineTo(PX(-110), PY(-112)); ctx.moveTo(PX(90), PY(-78)); ctx.lineTo(PX(110), PY(-112));
  ctx.moveTo(PX(-100), PY(-78)); ctx.lineTo(PX(100), PY(-78)); ctx.stroke();
  // The sealed jar: x -100..100, y -75..140.
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.strokeStyle = '#3d6f99'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(PX(-100), PY(140), PX(100) - PX(-100), PY(-75) - PY(140), 26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3d6f99'; ctx.beginPath(); ctx.roundRect(PX(-108), PY(150), PX(108) - PX(-108), 26, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(PX(-82), PY(110)); ctx.lineTo(PX(-82), PY(20)); ctx.stroke();
  // The thermometer: x 175, from -40 C at y -78 to 140 C at y 129 (1.15 steps a degree).
  const tx = PX(175), ty = (t) => PY(-78 + (t + 40) * 1.15);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(tx - 14, ty(150), 28, ty(-46) - ty(150), 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(tx, ty(-48), 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let t = -40; t <= 140; t += 20) {
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(tx - 26, ty(t)); ctx.lineTo(tx - 16, ty(t)); ctx.stroke();
    const special = t === 0 || t === 100;
    text(ctx, `${t}°C`, tx - 32, ty(t), { px: special ? 22 : 17, fill: special ? '#c62828' : '#3a4a5c', align: 'right' });
  }
  text(ctx, 'melts', tx + 22, ty(0), { px: 17, fill: '#c62828', align: 'left' });
  text(ctx, 'boils', tx + 22, ty(100), { px: 17, fill: '#c62828', align: 'left' });
}

const STATE_CAPTIONS = [
  ['solid (ice)', 'solid', 'SOLID ice. The particles are locked in a pattern and can only vibrate. Hold the UP arrow to heat it (DOWN cools it).'],
  ['melting', 'melting', 'MELTING. The heat breaks particles free of the pattern, so the temperature STAYS at 0 °C until all the ice has melted!'],
  ['liquid (water)', 'liquid', 'LIQUID water. The particles slide past each other but stay close together. Now the heat warms the water up.'],
  ['boiling', 'boiling', 'BOILING. It takes more than 5 times as much heat to boil water away as to warm it from 0 to 100 °C, so this takes a while!'],
  ['gas (steam)', 'gas', 'GAS. The particles fly apart and fill the whole jar, moving fastest of all. (Real steam is invisible, and spreads out far more.)'],
];

const heatItUp = {
  id: 'heat-it-up', title: 'Heat It Up: Ice, Water, Steam', kind: 'Simulation', grades: [6, 8], subject: 'Physics & Chemistry',
  blurb: 'Heat a jar of ice and watch its particles. Why does the thermometer stop at 0 °C and at 100 °C?',
  learn: 'Solids, liquids and gases are the same particles moving in different ways; heating makes particles move faster; and while ice melts or water boils, the heat breaks particles apart instead of raising the temperature.',
  backdrops: [{ name: 'Lab', paint: labBackdrop }],
  variables: { temperature: -40, 'heat added': 0, state: '', melted: 0, steamed: 0, shown: '' },
  monitors: [['temperature', 'normal', 8, 8], ['heat added', 'normal', 8, 40], ['state', 'normal', 8, 72]],
  sprites: [
    { name: 'Particle', costumes: [['water', circle(17, '#4fb3ff', '#1a5fae', 4)]], x: 0, y: 0, visible: false, rotationStyle: "don't rotate", variables: { id: 0, lx: 0, ly: 0, mode: 0, speed: 0 } },
    { name: 'Mercury', costumes: [['dot', circle(3, '#e53935', null)]], x: 175, y: -86, visible: false },
    { name: 'Flame', costumes: [['flame', emoji('🔥', 80)]], x: 0, y: -93, visible: false },
    { name: 'Frost', costumes: [['frost', emoji('❄️', 70)]], x: 0, y: -93, visible: false },
    { name: 'State label', costumes: STATE_CAPTIONS.map(([, name], i) => [name, label(['SOLID', 'MELTING', 'LIQUID', 'BOILING', 'GAS'][i], ['#bfe6ff', '#d7f0ff', '#7fc8ff', '#ffd08a', '#ffb3c1'][i], '#1e2a3a', 26)]), x: -175, y: 10 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "shown" to ""
    forever:
        if (not ((state) = (shown))) then:
            set "shown" to (state)
            broadcast "state changed"
        wait 0.1 seconds
`,
    Mercury: `
when flag clicked:
    hide
    set "heat added" to 0
    set pen color to "#e53935"
    set pen size to 10
    forever:
        if (key "up arrow" pressed?) then:
            change "heat added" by 12
        if (key "down arrow" pressed?) then:
            change "heat added" by -12
        if ((heat added) < 0) then:
            set "heat added" to 0
        if ((heat added) > 3176) then:
            set "heat added" to 3176
        set "melted" to 1
        set "steamed" to 0
        if ((heat added) < 84) then:
            set "temperature" to ((round ((-40 + ((heat added) / 2.1)) * 10)) / 10)
            set "melted" to 0
            set "state" to "solid (ice)"
        else:
            if ((heat added) < 418) then:
                set "temperature" to 0
                set "melted" to (((heat added) - 84) / 334)
                set "state" to "melting"
            else:
                if ((heat added) < 836) then:
                    set "temperature" to ((round ((((heat added) - 418) / 4.18) * 10)) / 10)
                    set "state" to "liquid (water)"
                else:
                    if ((heat added) < 3096) then:
                        set "temperature" to 100
                        set "steamed" to (((heat added) - 836) / 2260)
                        set "state" to "boiling"
                    else:
                        set "temperature" to (100 + (((heat added) - 3096) / 2))
                        set "steamed" to 1
                        set "state" to "gas (steam)"
        erase all
        go to x: 175 y: -88
        pen down
        go to x: 175 y: (-78 + (((temperature) + 40) * 1.15))
        pen up
`,
    Particle: `
when flag clicked:
    hide
    set "id" to 0
    repeat 24:
        change "id" by 1
        create clone of "myself"

when I start as a clone:
    set "lx" to (-60 + (24 * (((id) - 1) mod 6)))
    set "ly" to (-55 + (24 * ("floor" of (((id) - 1) / 6))))
    go to x: (lx) y: (ly)
    show
    forever:
        set "speed" to (0.32 * ("sqrt" of ((temperature) + 273)))
        if (not (((id) / 24) > (steamed))) then:
            if (not ((mode) = 3)) then:
                set "mode" to 3
                point in direction (pick random -180 to 180)
            move (speed) steps
            if ((x position) > 82) then:
                set x to 82
                point in direction (0 - (direction))
            if ((x position) < -82) then:
                set x to -82
                point in direction (0 - (direction))
            if ((y position) > 122) then:
                set y to 122
                point in direction (180 - (direction))
            if ((y position) < -58) then:
                set y to -58
                point in direction (180 - (direction))
        else:
            if (not (((id) / 24) > (melted))) then:
                set "mode" to 2
                change x by ((pick random -10 to 10) * ((speed) / 20))
                change y by ((pick random -10 to 10) * ((speed) / 20))
                if ((x position) > 82) then:
                    set x to 82
                if ((x position) < -82) then:
                    set x to -82
                if ((y position) > 16) then:
                    change y by -6
                if ((y position) < -58) then:
                    set y to -58
            else:
                set "mode" to 1
                go to x: ((lx) + ((pick random -10 to 10) * ((speed) / 25))) y: ((ly) + ((pick random -10 to 10) * ((speed) / 25)))
`,
    Flame: `
when flag clicked:
    forever:
        if (key "up arrow" pressed?) then:
            show
            change size by (pick random -6 to 6)
            if ((size) > 110) then:
                set size to 100 %
            if ((size) < 85) then:
                set size to 100 %
        else:
            hide
`,
    Frost: `
when flag clicked:
    forever:
        if (key "down arrow" pressed?) then:
            show
            turn right 3 degrees
        else:
            hide
`,
    'State label': `
when I receive "state changed":
${STATE_CAPTIONS.map(([state, costume, cap]) => `    if ((state) = "${state}") then:\n        switch costume to "${costume}"\n        show caption "${cap}"`).join('\n')}
    repeat 2:
        change size by 12
        wait 0.1 seconds
        change size by -12
        wait 0.1 seconds
`,
  },
  picture: [[20], [200, ['up arrow']]],
  check: [{ frames: 30 }, { frames: 300, keys: ['up arrow'] }, { expect: { state: 'gas (steam)', temperature: 140 } }, { frames: 150, keys: ['down arrow'] }, { frames: 60 },
    { expect: { state: 'boiling', temperature: 100 } }],
};

// ==================================================================================================
// 6. Make a Wave: See Your Sound (grades 6-8)
// ==================================================================================================

function waveBackdrop(ctx, w, h) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2a1458');
  bg.addColorStop(1, '#0c2a55');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // An oscilloscope grid behind the wave.
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.14)'; ctx.lineWidth = 2;
  for (let x = PX(-170); x < w; x += 50) { ctx.beginPath(); ctx.moveTo(x, PY(105)); ctx.lineTo(x, PY(-35)); ctx.stroke(); }
  for (let y = PY(105); y <= PY(-35); y += 35) { ctx.beginPath(); ctx.moveTo(PX(-170), y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.35)';
  ctx.beginPath(); ctx.moveTo(PX(-170), PY(35)); ctx.lineTo(w, PY(35)); ctx.stroke();
  // Music notes floating about.
  const rnd = seeded(11);
  for (let i = 0; i < 14; i++) text(ctx, ['♪', '♫', '♩'][i % 3], rnd() * w, 30 + rnd() * 560, { px: 26 + rnd() * 20, fill: `rgba(255,255,255,${0.08 + rnd() * 0.1})` });
}

const wave = {
  id: 'make-a-wave', title: 'Make a Wave: See Your Sound', kind: 'Art', grades: [6, 8], subject: 'Physics & Chemistry',
  blurb: 'Play notes and watch their sound waves. Higher notes squeeze the waves closer together; louder notes make them taller.',
  learn: 'A sound has a frequency (how many waves pass each second, heard as pitch) and an amplitude (heard as loudness); because sound travels at about 343 m/s, a higher frequency means a shorter wavelength.',
  backdrops: [{ name: 'Oscilloscope', paint: waveBackdrop }],
  variables: { note: 60, 'note name': 'C4', frequency: 262, wavelength: 1.31, amplitude: 50, wl: 131, shift: 0, exact: 261.6 },
  monitors: [['note name', 'normal', 8, 8], ['frequency', 'normal', 118, 8], ['wavelength', 'normal', 240, 8], ['amplitude', 'normal', 372, 8]],
  sprites: [
    { name: 'Speaker', costumes: [['speaker', emoji('🔊', 90)]], x: -205, y: 35, size: 80 },
    { name: 'Dot', costumes: [['dot', circle(8, '#ff5fa2', '#ffffff', 3)]], x: 0, y: 25, visible: false, variables: { i: 0 } },
    { name: 'Ruler', costumes: [['ruler', label('one wavelength', '#ffd34a', '#1e2a3a', 18)]], x: -100, y: 132 },
    { name: 'Lower', costumes: [['button', button('▼ lower', '#8fd0ff')]], x: -170, y: -66, sounds: ['click'] },
    { name: 'Higher', costumes: [['button', button('▲ higher', '#8fd0ff')]], x: -80, y: -66, sounds: ['click'] },
    { name: 'Quieter', costumes: [['button', button('quieter', '#b9f6ca')]], x: 15, y: -66, sounds: ['click'] },
    { name: 'Louder', costumes: [['button', button('LOUDER', '#b9f6ca')]], x: 110, y: -66, sounds: ['click'] },
    { name: 'Play', costumes: [['button', button('♪ play', '#ffd34a')]], x: 200, y: -66 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "note" to 60
    set "amplitude" to 50
    set "shift" to 0
    broadcast "retune"
    show caption "UP and DOWN arrows change the PITCH. LEFT and RIGHT change the LOUDNESS. SPACE plays the note."
    forever:
        change "shift" by 4

when I receive "retune":
    set "exact" to (440 * ("10 ^" of ((((note) - 69) / 12) * 0.30103)))
    set "frequency" to (round (exact))
    set "wavelength" to ((round ((343 / (exact)) * 100)) / 100)
    set "wl" to (100 * (343 / (exact)))
    set "note name" to (letter ((((note) mod 12) * 2) + 1) of "C-C#D-D#E-F-F#G-G#A-A#B-")
    if ((letter ((((note) mod 12) * 2) + 2) of "C-C#D-D#E-F-F#G-G#A-A#B-") = "#") then:
        set "note name" to (join (note name) "#")
    set "note name" to (join (note name) (("floor" of ((note) / 12)) - 1))

when "up arrow" key pressed:
    broadcast "higher"
when "down arrow" key pressed:
    broadcast "lower"
when "right arrow" key pressed:
    broadcast "louder"
when "left arrow" key pressed:
    broadcast "quieter"
when "space" key pressed:
    broadcast "play"

when I receive "higher":
    if ((note) < 79) then:
        change "note" by 1
        broadcast "retune" and wait
        broadcast "play"
        broadcast "explain"
when I receive "lower":
    if ((note) > 48) then:
        change "note" by -1
        broadcast "retune" and wait
        broadcast "play"
        broadcast "explain"
when I receive "louder":
    if ((amplitude) < 70) then:
        change "amplitude" by 10
        broadcast "play"
        show caption "LOUDER: the AMPLITUDE (the height of the wave) goes up, but the wavelength and the pitch stay the same."
when I receive "quieter":
    if ((amplitude) > 10) then:
        change "amplitude" by -10
        broadcast "play"
        show caption "QUIETER: a smaller AMPLITUDE. The air is squeezed less, so the sound carries less energy."

when I receive "explain":
    show caption (join (join (join (join (join (note name) " is about ") (frequency)) " waves a second (hertz), each ") (wavelength)) " m long. Frequency x wavelength = about 343 m/s, the speed of sound in air.")

when I receive "play":
    set volume to ((amplitude) + 20) %
    set instrument to "flute"
    play note (note) for 0.6 beats
`,
    Speaker: `
when I receive "play":
    repeat 2:
        change size by 10
        wait 0.08 seconds
        change size by -10
        wait 0.08 seconds
`,
    Dot: `
when flag clicked:
    hide
    set "i" to 0
    repeat 53:
        create clone of "myself"
        change "i" by 1

when I start as a clone:
    set x to (-170 + ((i) * 7.5))
    set "color" effect to ((i) * 3.5)
    show
    forever:
        set y to (35 + ((amplitude) * ("sin" of ((((x position) + 170) - (shift)) * (360 / (wl))))))
`,
    Ruler: `
when I receive "retune":
    erase all
    set pen color to "#ffd34a"
    set pen size to 4
    go to x: -170 y: 106
    pen down
    go to x: -170 y: 122
    go to x: -170 y: 114
    go to x: (-170 + (wl)) y: 114
    go to x: (-170 + (wl)) y: 122
    go to x: (-170 + (wl)) y: 106
    pen up
    go to x: (-170 + ((wl) / 2)) y: 133
`,
    ...Object.fromEntries(['Lower', 'Higher', 'Quieter', 'Louder', 'Play'].map((n) => [n, `
when this sprite clicked:
${n === 'Play' ? '' : '    start sound "click"\n'}    broadcast "${n.toLowerCase()}"
    change size by 10
    wait 0.1 seconds
    change size by -10
`])),
  },
  picture: [[20], [60]],
  check: [{ frames: 60 }, { press: 'up arrow' }, { press: 'up arrow' }, { press: 'up arrow' }, { press: 'up arrow' }, { press: 'up arrow' }, { frames: 40 },
    { click: 'Louder' }, { frames: 20 }, { press: 'space' }, { frames: 60 }, { click: 'Lower' }, { frames: 60 }, { expect: { note: 64, 'note name': 'E4', frequency: 330 } }],
};

// ==================================================================================================
// 7. Cannonball Arc (grades 9-12)
// ==================================================================================================

// 1 step = 1 metre. The cannon's pivot is at (-210, -60); the ground is y = -60.
function fieldBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#ffb36b', '#ffe8c2', 0, PY(-60));
  // Sun and far hills.
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(780, 120, 60, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d99a6c';
  ctx.beginPath(); ctx.moveTo(0, PY(-22)); ctx.quadraticCurveTo(250, PY(48), 500, PY(-12)); ctx.quadraticCurveTo(760, PY(-62), 960, PY(8)); ctx.lineTo(960, PY(-60)); ctx.lineTo(0, PY(-60)); ctx.fill();
  ctx.fillStyle = '#b07a52';
  ctx.beginPath(); ctx.moveTo(0, PY(-42)); ctx.quadraticCurveTo(400, PY(-12), 960, PY(-47)); ctx.lineTo(960, PY(-60)); ctx.lineTo(0, PY(-60)); ctx.fill();
  // Grass and soil.
  ctx.fillStyle = '#6cbf4a'; ctx.fillRect(0, PY(-60), w, 14);
  ctx.fillStyle = '#8a5a35'; ctx.fillRect(0, PY(-60) + 14, w, h);
  // Distance posts every 50 m.
  for (let m = 0; m <= 400; m += 50) {
    const x = PX(-210 + m);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, PY(-60) - 14, 4, 14);
    text(ctx, m === 0 ? '0 m' : `${m}`, x, PY(-60) + 30, { px: 17, fill: '#ffe8c2' });
  }
  // The wheel.
  ctx.fillStyle = '#5a3a20'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(PX(-210), PY(-52), 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 3;
  for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.moveTo(PX(-210), PY(-52)); ctx.lineTo(PX(-210) + Math.cos(a) * 20, PY(-52) + Math.sin(a) * 20); ctx.stroke(); }
}

function barrel() {
  // Drawn from the canvas centre to the right, so it turns about its back end.
  return paint(200, 50, (ctx) => {
    const g = ctx.createLinearGradient(0, 8, 0, 42);
    g.addColorStop(0, '#6a7080'); g.addColorStop(0.5, '#2c3038'); g.addColorStop(1, '#4a4f5c');
    ctx.fillStyle = g; ctx.strokeStyle = '#11141a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(92, 8); ctx.lineTo(190, 13); ctx.lineTo(190, 37); ctx.lineTo(92, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(100, 25, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9a227'; ctx.fillRect(150, 11, 8, 28);
  });
}

const cannon = {
  id: 'cannon-arc', title: 'Cannonball Arc', kind: 'Game', grades: [9, 12], subject: 'Physics & Chemistry',
  blurb: 'Set the angle and speed, fire, and land the cannonball on the target. Every shot leaves its arc behind to compare.',
  learn: 'A projectile moves at a steady speed sideways while gravity changes its upward speed by 9.8 m/s every second, which makes a parabola; on flat ground with no air resistance the range is v² sin(2θ) / g, longest at 45°.',
  backdrops: [{ name: 'Firing Range', paint: fieldBackdrop }],
  variables: { angle: 45, speed: 40, range: 0, formula: 0, shots: 0, hits: 0, flying: 0, tx: 0 },
  monitors: [['angle', 'normal', 8, 8], ['speed', 'normal', 8, 40], ['range', 'normal', 8, 72], ['hits', 'normal', 395, 8]],
  sounds: ['explosion', 'win'],
  sprites: [
    { name: 'Ball', costumes: [['ball', circle(9, '#2c3038', '#11141a', 3)]], x: -210, y: -60, visible: false, variables: { vx: 0, vy: 0, px: 0, py: 0, land: 0 }, sounds: ['hit'] },
    { name: 'Cannon', costumes: [['barrel', barrel()]], x: -210, y: -52, direction: 45, sounds: ['explosion'] },
    { name: 'Target', costumes: [['target', emoji('🎯', 60)]], x: 0, y: -50, size: 100, sounds: ['tada'] },
    { name: 'Fire', costumes: [['button', button('FIRE!', '#ff6b4a', '#ffffff', 24)]], x: -195, y: 20 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "angle" to 45
    set "speed" to 40
    set "shots" to 0
    set "hits" to 0
    set "flying" to 0
    show caption "Land on the target! UP/DOWN: angle. LEFT/RIGHT: speed (m/s). SPACE or FIRE! to shoot. C clears the arcs."

when "up arrow" key pressed:
    if ((angle) < 85) then:
        change "angle" by 5
when "down arrow" key pressed:
    if ((angle) > 5) then:
        change "angle" by -5
when "right arrow" key pressed:
    if ((speed) < 60) then:
        change "speed" by 5
when "left arrow" key pressed:
    if ((speed) > 20) then:
        change "speed" by -5
when "space" key pressed:
    if ((flying) = 0) then:
        broadcast "fire"
`,
    Cannon: `
when flag clicked:
    forever:
        point in direction (90 - (angle))

when this sprite clicked:
    if ((flying) = 0) then:
        broadcast "fire"

when I receive "fire":
    start sound "explosion"
    repeat 2:
        move -4 steps
        wait 0.04 seconds
        move 4 steps
`,
    Fire: `
when this sprite clicked:
    if ((flying) = 0) then:
        broadcast "fire"
`,
    Ball: `
when flag clicked:
    hide
    erase all
    set pen color to "#7a2cff"

when "c" key pressed:
    erase all

when I receive "fire":
    set "flying" to 1
    change "shots" by 1
    go to x: -210 y: -60
    go to "back" layer
    set "vx" to ((speed) * ("cos" of (angle)))
    set "vy" to ((speed) * ("sin" of (angle)))
    change pen "color" by 23
    set pen size to 3
    show
    pen down
    repeat until ((y position) < -60):
        set "px" to (x position)
        set "py" to (y position)
        change x by ((vx) / 30)
        change y by (((vy) - (9.8 / 60)) / 30)
        change "vy" by (-9.8 / 30)
    set "land" to ((px) + (((x position) - (px)) * (((py) + 60) / ((py) - (y position)))))
    go to x: (land) y: -60
    pen up
    start sound "hit"
    stamp
    set "range" to (round ((land) + 210))
    set "formula" to (round ((((speed) * (speed)) * ("sin" of (2 * (angle)))) / 9.8))
    if (("abs" of ((land) - (tx))) < 12) then:
        change "hits" by 1
        broadcast "hit target"
    else:
        show caption (join (join (join (join "Landed " (range)) " m away. The formula v² × sin(2 × angle) ÷ 9.8 predicts ") (formula)) " m. Try 45°, then 30° and 60°!")
    hide
    set "flying" to 0
`,
    Target: `
when flag clicked:
    set "tx" to (pick random -60 to 150)
    go to x: (tx) y: -50
    show

when I receive "hit target":
    start sound "tada"
    show caption (join (join "BULLSEYE at " (range)) " m! Sideways the ball keeps a steady speed; upward, gravity takes 9.8 m/s off its speed every second.")
    repeat 3:
        change size by 25
        wait 0.1 seconds
        change size by -25
        wait 0.1 seconds
    wait 1 seconds
    set "tx" to (pick random -60 to 150)
    glide 0.5 secs to x: (tx) y: -50
`,
  },
  picture: [[30], [1, ['space']], [200], [1, ['up arrow']], [1, ['space']], [120]],
  check: [{ frames: 30 }, { press: 'space' }, { frames: 200 }, { expect: { shots: 1, range: 163, formula: 163 } }, { press: 'up arrow' }, { press: 'up arrow' }, { press: 'up arrow' },
    { press: 'space' }, { frames: 220 }, { press: 'down arrow' }, { press: 'down arrow' }, { press: 'down arrow' }, { press: 'down arrow' }, { press: 'down arrow' }, { press: 'down arrow' },
    { click: 'Fire' }, { frames: 200 }, { expect: { shots: 3, angle: 30, formula: 141 } }],
};

// ==================================================================================================
// 8. The Pendulum Lab (grades 9-12)
// ==================================================================================================

// The pivot is at (0, 150) and 1 m of string is 150 steps.
function pendulumBackdrop(sky, skyLow, ground, groundLine, extra) {
  return (ctx, w, h) => {
    gradient(ctx, w, h, sky, skyLow, 0, PY(-95));
    if (extra) extra(ctx, w, h);
    ctx.fillStyle = ground; ctx.fillRect(0, PY(-95), w, h);
    ctx.fillStyle = groundLine; ctx.fillRect(0, PY(-95), w, 8);
    // The wooden stand.
    ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = '#4a2f16'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(PX(-130), PY(166), PX(130) - PX(-130), 24, 6); ctx.fill(); ctx.stroke();
    for (const x of [-130, 112]) { ctx.beginPath(); ctx.roundRect(PX(x), PY(166), 36, PY(-95) - PY(166), 6); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#c9ccd4'; ctx.beginPath(); ctx.arc(PX(0), PY(150), 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // A scale down the right post: metres below the pivot.
    for (let m = 0.25; m <= 1.5; m += 0.25) {
      const y = PY(150 - m * 150);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(PX(112) - 12, y - 2, 12, 4);
      text(ctx, `${m} m`, PX(112) - 18, y, { px: 16, fill: '#ffffff', align: 'right' });
    }
  };
}

const stars = (ctx, w) => {
  const rnd = seeded(5);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 120; i++) { ctx.beginPath(); ctx.arc(rnd() * w, rnd() * 520, rnd() * 2 + 0.5, 0, Math.PI * 2); ctx.fill(); }
  // Earth in the Moon's sky.
  ctx.fillStyle = '#3d8be0'; ctx.beginPath(); ctx.arc(600, 170, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5fbf6a'; ctx.beginPath(); ctx.ellipse(591, 162, 12, 17, 0.5, 0, Math.PI * 2); ctx.fill();
};
const hills = (ctx) => {
  ctx.fillStyle = '#8fd17a';
  ctx.beginPath(); ctx.moveTo(0, PY(-60)); ctx.quadraticCurveTo(300, PY(10), 600, PY(-70)); ctx.quadraticCurveTo(800, PY(-30), 960, PY(-60)); ctx.lineTo(960, PY(-95)); ctx.lineTo(0, PY(-95)); ctx.fill();
};
const dunes = (ctx) => {
  ctx.fillStyle = '#b5542a';
  ctx.beginPath(); ctx.moveTo(0, PY(-55)); ctx.quadraticCurveTo(250, PY(-10), 520, PY(-65)); ctx.quadraticCurveTo(760, PY(-20), 960, PY(-70)); ctx.lineTo(960, PY(-95)); ctx.lineTo(0, PY(-95)); ctx.fill();
};

function planetPicture(kind) {
  return paint(110, 110, (ctx) => {
    const fill = { earth: '#3d8be0', moon: '#c9ccd4', mars: '#c1440e' }[kind];
    ctx.fillStyle = fill; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(55, 55, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(55, 55, 46, 0, Math.PI * 2); ctx.clip();
    if (kind === 'earth') {
      ctx.fillStyle = '#5fbf6a';
      ctx.beginPath(); ctx.ellipse(40, 45, 18, 26, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(78, 72, 14, 18, -0.3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = kind === 'moon' ? '#9a9ea8' : '#8a2f0a';
      for (const [x, y, r] of [[38, 40, 10], [72, 62, 13], [48, 78, 7], [76, 32, 6]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  });
}

const pendulum = {
  id: 'pendulum-lab', title: 'The Pendulum Lab', kind: 'Simulation', grades: [9, 12], subject: 'Physics & Chemistry',
  blurb: 'Change the string, the weight of the bob and even the planet. What changes how long one swing takes?',
  learn: "A pendulum's period depends on its length and on gravity, T = 2π√(L/g), but not on its mass: four times the length doubles the period, and weaker gravity on the Moon or Mars slows it down.",
  backdrops: [
    { name: 'Earth', paint: pendulumBackdrop('#69b9f2', '#d9f1ff', '#5aa646', '#3e8a30', hills) },
    { name: 'Moon', paint: pendulumBackdrop('#05060d', '#1a1d2e', '#9a9ea8', '#7a7e88', stars) },
    { name: 'Mars', paint: pendulumBackdrop('#d99a6a', '#f2c9a0', '#a8441f', '#8a3014', dunes) },
  ],
  variables: { 'string length': 1, gravity: 9.8, 'formula period': 2.01, 'measured period': 0, theta: 20, omega: 0, frames: 0, last: 0, prev: 0, cross: 0 },
  monitors: [['string length', 'normal', 8, 8], ['gravity', 'normal', 8, 40], ['formula period', 'normal', 8, 72], ['measured period', 'normal', 8, 104]],
  sprites: [
    { name: 'Bob', costumes: [['light', circle(16, '#ffc93c', '#7a5a00', 5)], ['heavy', circle(28, '#8a8f9c', '#2c3038', 6)]], x: 0, y: 0, sounds: ['pop'] },
    { name: 'Planet', costumes: [['earth', planetPicture('earth')], ['moon', planetPicture('moon')], ['mars', planetPicture('mars')]], x: 195, y: 125, size: 90, sounds: ['whoosh'] },
    { name: 'Longer', costumes: [['button', button('▼ longer', '#ffd34a', '#1e2a3a', 20)]], x: 195, y: 40, sounds: ['click'] },
    { name: 'Shorter', costumes: [['button', button('▲ shorter', '#ffd34a', '#1e2a3a', 20)]], x: 195, y: 0, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    switch backdrop to "Earth"
    set "string length" to 1
    set "gravity" to 9.8
    broadcast "release"
    show caption "How long does one swing take? UP/DOWN keys (or the buttons): string length. Click the planet to change gravity, or the bob to change its mass."

when I receive "release":
    set "theta" to 20
    set "omega" to 0
    set "frames" to 0
    set "last" to 0
    set "measured period" to 0
    set "formula period" to ((round ((2 * (3.14159 * ("sqrt" of ((string length) / (gravity))))) * 100)) / 100)

when "down arrow" key pressed:
    broadcast "longer"
when "up arrow" key pressed:
    broadcast "shorter"

when I receive "longer":
    if ((string length) < 1.5) then:
        change "string length" by 0.25
        broadcast "release"
        show caption "A LONGER string swings more slowly. Make it 4 times longer and one swing takes 2 times as long: T = 2π√(L/g)."
when I receive "shorter":
    if ((string length) > 0.25) then:
        change "string length" by -0.25
        broadcast "release"
        show caption "A SHORTER string swings faster. The period goes with the square root of the length."
`,
    Bob: `
when flag clicked:
    switch costume to "light"
    set pen color to "#ffffff"
    set pen size to 3
    forever:
        change "omega" by (((0 - ((gravity) / (string length))) * ("sin" of (theta))) * (57.29578 / 30))
        set "prev" to (theta)
        change "theta" by ((omega) / 30)
        change "frames" by 1
        if (((prev) < 0) and (not ((theta) < 0))) then:
            set "cross" to (((frames) - 1) + ((0 - (prev)) / ((theta) - (prev))))
            if ((last) > 0) then:
                set "measured period" to ((round ((((cross) - (last)) / 30) * 100)) / 100)
            set "last" to (cross)
        erase all
        pen up
        go to x: 0 y: 150
        pen down
        go to x: ((150 * (string length)) * ("sin" of (theta))) y: (150 - ((150 * (string length)) * ("cos" of (theta))))
        pen up

when this sprite clicked:
    start sound "pop"
    next costume
    broadcast "release"
    if ((costume "number") = 2) then:
        show caption "A HEAVY bob, about 6 times the mass. Watch: the period stays the same! Mass cancels out (as long as air resistance is small)."
    else:
        show caption "A LIGHT bob again. Same string, same gravity, same period."
`,
    Planet: `
when flag clicked:
    switch costume to "earth"

when this sprite clicked:
    start sound "whoosh"
    next costume
    if ((costume "number") = 1) then:
        set "gravity" to 9.8
        switch backdrop to "Earth"
        show caption "EARTH: gravity is about 9.8 m/s². A 1 m pendulum takes about 2 seconds to swing there and back."
    if ((costume "number") = 2) then:
        set "gravity" to 1.62
        switch backdrop to "Moon"
        show caption "The MOON: gravity is about 1/6 of Earth's, so every pendulum swings about 2.5 times more slowly."
    if ((costume "number") = 3) then:
        set "gravity" to 3.71
        switch backdrop to "Mars"
        show caption "MARS: gravity is about 3.7 m/s². In 1656 Christiaan Huygens built the first pendulum clock. On Mars it would run slow!"
    broadcast "release"
`,
    Longer: `
when this sprite clicked:
    start sound "click"
    broadcast "longer"
`,
    Shorter: `
when this sprite clicked:
    start sound "click"
    broadcast "shorter"
`,
  },
  picture: [[140]],
  check: [{ frames: 160 }, { expect: { 'formula period': 2.01, 'measured period': 2.02 } }, { press: 'up arrow' }, { frames: 120 }, { click: 'Planet' }, { frames: 300 },
    { expect: { gravity: 1.62 } }, { click: 'Bob' }, { frames: 60 }],
};

// ==================================================================================================
// 9. Build an Atom (grades 8-11)
// ==================================================================================================

// The atom's centre is (-20, 10); the two shells have radii 60 and 100.
function atomBackdrop(ctx, w, h) {
  const bg = ctx.createRadialGradient(PX(-20), PY(10), 40, PX(-20), PY(10), 700);
  bg.addColorStop(0, '#3b1d6e');
  bg.addColorStop(1, '#0d0a24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const rnd = seeded(17);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 90; i++) { ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, rnd() * 1.6 + 0.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 3;
  for (const [r, c] of [[120, 'rgba(120, 220, 255, 0.55)'], [200, 'rgba(120, 220, 255, 0.4)']]) {
    ctx.strokeStyle = c;
    ctx.beginPath(); ctx.arc(PX(-20), PY(10), r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.setLineDash([]);
  text(ctx, 'shell 1: up to 2', PX(-20), PY(10) - 132, { px: 15, fill: 'rgba(160,230,255,0.8)' });
  text(ctx, 'shell 2: up to 8', PX(-20), PY(10) - 212, { px: 15, fill: 'rgba(160,230,255,0.8)' });
}

function particle(fill, stroke, sign, r = 11) {
  return paint(r * 2 + 8, r * 2 + 8, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2 - r / 3, h / 2 - r / 3, 1, w / 2, h / 2, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, fill);
    g.addColorStop(1, stroke);
    ctx.fillStyle = g; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (sign) text(ctx, sign, w / 2, h / 2 + 1, { px: r * 1.5, fill: '#ffffff' });
  });
}

const ELEMENTS = [
  [1, 'H', 'Hydrogen', '#8fe08a'], [2, 'He', 'Helium', '#c8a8ff'], [3, 'Li', 'Lithium', '#ff9a8a'], [4, 'Be', 'Beryllium', '#ffc77a'],
  [5, 'B', 'Boron', '#7fe0d0'], [6, 'C', 'Carbon', '#8fe08a'], [7, 'N', 'Nitrogen', '#8fe08a'], [8, 'O', 'Oxygen', '#8fe08a'],
  [9, 'F', 'Fluorine', '#fff07a'], [10, 'Ne', 'Neon', '#c8a8ff'],
];

function elementTile([z, sym, name, fill]) {
  return paint(156, 176, (ctx) => {
    ctx.fillStyle = fill || '#3a3a52'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(5, 5, 146, 166, 14); ctx.fill(); ctx.stroke();
    if (!z) {
      text(ctx, '?', 78, 72, { px: 70, fill: '#ffffff' });
      text(ctx, 'no protons', 78, 138, { px: 19, fill: '#ffffff' });
      return;
    }
    text(ctx, String(z), 20, 26, { px: 24, align: 'left' });
    text(ctx, sym, 78, 82, { px: 68 });
    text(ctx, name, 78, 142, { px: name.length > 8 ? 19 : 22 });
  });
}

const ATOM_TASKS = [
  ['task1', 'Task 1: build a neutral HELIUM-4 atom', '((protons) = 2) and (((neutrons) = 2) and ((electrons) = 2))',
    'Not yet. Helium has 2 protons. "Helium-4" means protons + neutrons = 4. A neutral atom has as many electrons as protons.',
    'Helium! Its 2 protons are what make it helium. Mass number 2 + 2 = 4. It is the gas in party balloons.'],
  ['task2', 'Task 2: build a neutral CARBON-12 atom', '((protons) = 6) and (((neutrons) = 6) and ((electrons) = 6))',
    'Not yet. Carbon has 6 protons. Carbon-12: protons + neutrons = 12. A neutral atom needs 6 electrons too.',
    'Carbon-12! See how the 6 electrons fill shell 1 (2) and then shell 2 (4)? Carbon is in every living thing.'],
  ['task3', 'Task 3: turn it into CARBON-14, an isotope', '((protons) = 6) and (((neutrons) = 8) and ((electrons) = 6))',
    'Not yet. Carbon-14 is still carbon (6 protons), but its mass number is 14, so it has 14 - 6 = 8 neutrons.',
    'Carbon-14 is an ISOTOPE: the same element with more neutrons. Scientists use it to find the age of old wood and bones.'],
  ['task4', 'Task 4: make a lithium-7 ION, Li⁺', '((protons) = 3) and (((neutrons) = 4) and ((electrons) = 2))',
    'Not yet. Lithium has 3 protons and lithium-7 has 4 neutrons. For a +1 charge, have one electron fewer than protons.',
    'Li⁺ is an ION: it has lost an electron, so it has a charge of +1. Lithium ions carry the charge in phone batteries.'],
];

const ATOM_BUTTONS = [
  ['+ proton', 'add proton', '#ff8a8a', 125, 40], ['− proton', 'remove proton', '#ff8a8a', 200, 40],
  ['+ neutron', 'add neutron', '#c9ccd4', 125, 0], ['− neutron', 'remove neutron', '#c9ccd4', 200, 0],
  ['+ electron', 'add electron', '#8fd0ff', 125, -40], ['− electron', 'remove electron', '#8fd0ff', 200, -40],
];

// A nucleon's spot: a sunflower spiral, so the nucleus packs into a round ball as it grows.
const SLOT_X = '(-20 + ((6.5 * ("sqrt" of (slot))) * ("cos" of ((slot) * 137.5))))';
const SLOT_Y = '(10 + ((6.5 * ("sqrt" of (slot))) * ("sin" of ((slot) * 137.5))))';

function nucleonScript(kind, count, slot, max) {
  return `
when flag clicked:
    hide
    set "isClone" to 0
    set "rank" to 0

when I receive "add ${kind}":
    if ((isClone) = 0) then:
        set "rank" to (${count})
        create clone of "myself"

when I start as a clone:
    set "isClone" to 1
    set "slot" to (${slot})
    go to x: ${SLOT_X} y: ${SLOT_Y}
    set size to 30 %
    show
    repeat 7:
        change size by 10

when I receive "remove ${kind}":
    if (((isClone) = 1) and ((rank) = (${count}))) then:
        delete this clone
`;
}

const atom = {
  id: 'build-an-atom', title: 'Build an Atom', kind: 'Quiz', grades: [8, 11], subject: 'Physics & Chemistry',
  blurb: 'Add protons, neutrons and electrons to build real atoms, isotopes and ions, then check your work.',
  learn: 'The number of protons decides the element; protons + neutrons give the mass number; isotopes have different numbers of neutrons; and an ion has a charge because its electrons and protons do not balance.',
  backdrops: [{ name: 'Atom', paint: atomBackdrop }],
  variables: { protons: 0, neutrons: 0, electrons: 0, 'mass number': 0, charge: 0, task: 1, score: 0, spin: 0, element: '' },
  monitors: [['protons', 'normal', 8, 8], ['neutrons', 'normal', 8, 40], ['electrons', 'normal', 8, 72], ['mass number', 'normal', 8, 104], ['charge', 'normal', 8, 136], ['score', 'normal', 8, 168]],
  sounds: ['chime', 'win', 'hit'],
  sprites: [
    { name: 'Proton', costumes: [['proton', particle('#ff4d4d', '#a3121e', '+')]], x: -20, y: 10, visible: false, variables: { isClone: 0, rank: 0, slot: 0 } },
    { name: 'Neutron', costumes: [['neutron', particle('#c9ccd4', '#5a606c', '')]], x: -20, y: 10, visible: false, variables: { isClone: 0, rank: 0, slot: 0 } },
    { name: 'Electron', costumes: [['electron', particle('#4fc3ff', '#0b5fa8', '−', 8)]], x: -20, y: 70, visible: false, variables: { isClone: 0, rank: 0, r: 0, n: 0, a: 0 } },
    { name: 'Tile', costumes: [['none', elementTile([0])], ...ELEMENTS.map((e) => [e[2], elementTile(e)])], x: 162, y: 118, size: 85 },
    { name: 'Task', costumes: [...ATOM_TASKS.map(([c, t]) => [c, label(t, '#ffd34a', '#1e2a3a', 18)]), ['quiz', label('Last question!', '#ffd34a', '#1e2a3a', 18)], ['done', label('All done!', '#7ee08a', '#1e2a3a', 18)]], x: -20, y: 160 },
    ...ATOM_BUTTONS.map(([t, msg, fill, x, y]) => ({ name: t, costumes: [['button', button(t, fill, '#1e2a3a', 18)]], x, y, sounds: ['pop'] })),
    { name: 'Check', costumes: [['button', button('✔ Check my atom', '#7ee08a', '#1e2a3a', 20)]], x: 162, y: -88 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "protons" to 0
    set "neutrons" to 0
    set "electrons" to 0
    set "mass number" to 0
    set "charge" to 0
    set "task" to 1
    set "score" to 0
    show caption "Atoms are made of PROTONS (+), NEUTRONS (no charge) and ELECTRONS (−). Use the buttons to build the atom on the card."
    forever:
        change "spin" by 1
        wait 0.03 seconds

when I receive "update":
    set "mass number" to ((protons) + (neutrons))
    set "charge" to ((protons) - (electrons))

when I receive "check":
${ATOM_TASKS.map(([, , cond, hint, yes], i) => `    if ((task) = ${i + 1}) then:
        if (${cond}) then:
            start sound "chime"
            change "score" by 1
            show caption "${yes.replace(/"/g, "'")}"
            change "task" by 1
            broadcast "next task"
        else:
            start sound "hit"
            show caption "${hint.replace(/"/g, "'")}"
        stop "this script"`).join('\n')}

when I receive "next task":
    if ((task) = 5) then:
        wait 4 seconds
        ask "Last question: which particle decides which ELEMENT an atom is?" and wait
        if ((answer) contains "proton" ?) then:
            change "score" by 1
            start sound "win"
            show caption (join (join "Yes, PROTONS! Change the number of protons and you have a new element. You scored " (score)) " out of 5.")
        else:
            show caption (join (join "It's the PROTONS: their number is the atomic number. Neutrons make isotopes, electrons make ions. You scored " (score)) " out of 5.")
        change "task" by 1
`,
    Proton: nucleonScript('proton', 'protons', '((rank) * 2) - 1', 10),
    Neutron: nucleonScript('neutron', 'neutrons', '(rank) * 2', 12),
    Electron: `
when flag clicked:
    hide
    set "isClone" to 0
    set "rank" to 0

when I receive "add electron":
    if ((isClone) = 0) then:
        set "rank" to (electrons)
        create clone of "myself"

when I start as a clone:
    set "isClone" to 1
    show
    forever:
        if ((rank) < 3) then:
            set "r" to 60
            set "n" to (electrons)
            if ((n) > 2) then:
                set "n" to 2
            set "a" to ((((rank) - 1) * (360 / (n))) + ((spin) * 2))
        else:
            set "r" to 100
            set "n" to ((electrons) - 2)
            set "a" to ((((rank) - 3) * (360 / (n))) - (spin))
        go to x: (-20 + ((r) * ("cos" of (a)))) y: (10 + ((r) * ("sin" of (a))))

when I receive "remove electron":
    if (((isClone) = 1) and ((rank) = (electrons))) then:
        delete this clone
`,
    Tile: `
when flag clicked:
    switch costume to "none"
    set "element" to "none"

when I receive "update":
    switch costume to "none"
    repeat (protons):
        next costume
    if ((protons) > 0) then:
        set "element" to (costume "name")
    else:
        set "element" to "none"
`,
    Task: `
when flag clicked:
    switch costume to "task1"

when I receive "next task":
    repeat 3:
        change size by 10
        wait 0.08 seconds
        change size by -10
        wait 0.08 seconds
    wait 3 seconds
    next costume
`,
    ...Object.fromEntries(ATOM_BUTTONS.map(([t, msg]) => {
      const [verb, kind] = msg.split(' ');
      const count = `${kind}s`;
      const max = { proton: 10, neutron: 12, electron: 10 }[kind];
      return [t, `
when this sprite clicked:
    start sound "pop"
${verb === 'add' ? `    if ((${count}) < ${max}) then:
        change "${count}" by 1
        broadcast "add ${kind}"` : `    if ((${count}) > 0) then:
        broadcast "remove ${kind}" and wait
        change "${count}" by -1`}
    broadcast "update"
    change size by 8
    wait 0.08 seconds
    change size by -8
`];
    })),
    Check: `
when this sprite clicked:
    broadcast "check"
    change size by 8
    wait 0.1 seconds
    change size by -8
`,
  },
  picture: [[10]],
  check: [
    { frames: 30 },
    ...[['+ proton', 2], ['+ neutron', 2], ['+ electron', 2]].flatMap(([b, n]) => Array(n).fill({ click: b })), { click: 'Check' }, { frames: 120 },
    { expect: { score: 1, 'mass number': 4, charge: 0 } },
    ...[['+ proton', 4], ['+ neutron', 4], ['+ electron', 4]].flatMap(([b, n]) => Array(n).fill({ click: b })), { click: 'Check' }, { frames: 120 },
    { click: '+ neutron' }, { click: 'Check' }, { frames: 60 },
    { click: '+ neutron' }, { click: 'Check' }, { frames: 120 },
    ...[['− proton', 3], ['− neutron', 4], ['− electron', 4]].flatMap(([b, n]) => Array(n).fill({ click: b })),
    { expect: { charge: 1, 'mass number': 7, element: 'Lithium' } }, { click: 'Check' }, { frames: 150 },
    { answer: 'protons' }, { frames: 30 }, { expect: { score: 5 } },
  ],
};


// ==================================================================================================
// ROUND 2 (per Rich, 2026-11-28): ten more, for grades 3 to 12.
//   push-pull-friction (3-5)   shadow-puppets (3-5)   separate-the-mixture (3-5)
//   newtons-cart (6-8)   power-the-town (6-8)   cabbage-ph (6-8)
//   colliding-carts (9-12)   ohms-law-lab (9-12)   half-life (9-12)   gas-laws (10-12)
// ==================================================================================================

const EMOJI_FACE = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

function emojiAt(ctx, ch, x, y, px) {
  ctx.font = `${px}px ${EMOJI_FACE}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch, x, y + px * 0.06);
}

// ==================================================================================================
// 10. Push, Pull and Friction (grades 3-5)
// ==================================================================================================

// [button, lane centre y, how much speed the floor takes off the box each frame, button colour, what it says]
// The box starts at x -130, and 1 step is 1 cm on the ruler.
const FLOORS = [
  ['ICE', 100, 0.1, '#bfefff', 'Smooth ice has very little FRICTION, so the box glides a long way.'],
  ['WOOD', 48, 0.35, '#e8b07a', 'Smooth wood has a little more friction than ice, so the box stops sooner.'],
  ['CARPET', -4, 0.7, '#ff9aa6', 'Carpet fibres rub and catch on the box: more friction, a shorter slide.'],
  ['GRASS', -56, 1, '#9be07f', 'Bumpy grass has the most friction here, so the box stops quickly!'],
];

function frictionBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#fff6dc', '#ffe0a8');
  text(ctx, 'PUSH, PULL & FRICTION', PX(0), PY(163), { px: 32, fill: '#c2410c' });
  // The ruler.
  ctx.fillStyle = '#fffdf5'; ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(PX(-142), PY(146), PX(236) - PX(-142), 30, 6); ctx.fill(); ctx.stroke();
  for (let cm = 0; cm <= 350; cm += 10) {
    const x = PX(-130 + cm), big = cm % 50 === 0;
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(x - 1, PY(146) + 30 - (big ? 13 : 6), 2, big ? 13 : 6);
    if (big) text(ctx, cm === 350 ? '350 cm' : `${cm}`, x, PY(146) + 9, { px: 13, fill: '#5a3a1a' });
  }
  // The four floors.
  const rnd = seeded(21);
  for (const [name, y] of FLOORS) {
    const x0 = PX(-182), x1 = PX(236), y0 = PY(y + 23), y1 = PY(y - 23);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 10); ctx.clip();
    if (name === 'ICE') {
      ctx.fillStyle = '#dff6ff'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4;
      for (let i = 0; i < 14; i++) { const x = x0 + rnd() * (x1 - x0); ctx.beginPath(); ctx.moveTo(x, y1 - 8); ctx.lineTo(x + 40, y0 + 8); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(120,190,230,0.7)'; ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) { const x = x0 + rnd() * (x1 - x0), yy = y0 + rnd() * (y1 - y0); ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + 18, yy + 10); ctx.lineTo(x + 30, yy + 4); ctx.stroke(); }
    } else if (name === 'WOOD') {
      ctx.fillStyle = '#c98b4f'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = '#a86e38';
      for (let yy = y0; yy < y1; yy += 23) ctx.fillRect(x0, yy, x1 - x0, 3);
      for (let r = 0; r < 4; r++) for (let x = x0 + (r % 2) * 70; x < x1; x += 140) ctx.fillRect(x, y0 + r * 23, 3, 23);
      ctx.strokeStyle = 'rgba(110,60,20,0.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 20; i++) { const x = x0 + rnd() * (x1 - x0), yy = y0 + 6 + rnd() * (y1 - y0 - 12); ctx.beginPath(); ctx.moveTo(x, yy); ctx.quadraticCurveTo(x + 30, yy - 4, x + 60, yy); ctx.stroke(); }
    } else if (name === 'CARPET') {
      ctx.fillStyle = '#c23b4a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = ['#a8303e', '#d9566a', '#b8323f'][i % 3];
        ctx.fillRect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 3, 3);
      }
    } else {
      ctx.fillStyle = '#5bb84a'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 260; i++) {
        const x = x0 + rnd() * (x1 - x0), yy = y0 + 10 + rnd() * (y1 - y0 - 8);
        ctx.strokeStyle = i % 2 ? '#3f9a35' : '#86d86f';
        ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + (rnd() - 0.5) * 8, yy - 10 - rnd() * 8); ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 10); ctx.stroke();
  }
  // The start line.
  ctx.strokeStyle = 'rgba(30,42,58,0.6)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(PX(-130), PY(126)); ctx.lineTo(PX(-130), PY(-82)); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'START', PX(-130), PY(-90), { px: 15, fill: '#5a3a1a' });
}

const friction = {
  id: 'push-pull-friction', title: 'Push, Pull and Friction', kind: 'Simulation', grades: [3, 5], subject: 'Physics & Chemistry',
  blurb: 'Give a box the same push on ice, wood, carpet and grass. Which floor lets it slide farthest, and why?',
  learn: 'A force is a push or a pull. Friction is a force that slows sliding things down: rough surfaces have more friction than smooth ones, and a bigger push makes a thing go farther.',
  backdrops: [{ name: 'Floors', paint: frictionBackdrop }],
  variables: { lane: 1, laneY: 100, friction: 0.1, speed: 0, push: 8, 'distance slid': 0, sliding: 0, busy: 1, tested: 0, score: 0, ice: 0, wood: 0, carpet: 0, grass: 0 },
  monitors: [['distance slid', 'normal', 368, 4]],
  sounds: ['tune-playful', 'chime'],
  sprites: [
    ...FLOORS.map(([n, y, , fill]) => ({ name: n, costumes: [['button', button(n, fill, '#1e2a3a', 17)]], x: -211, y, sounds: ['click'] })),
    { name: 'Push size', costumes: [['big', button('BIG PUSH', '#ffd34a', '#1e2a3a', 18)], ['small', button('SMALL PUSH', '#fff1a8', '#1e2a3a', 18)]], x: -196, y: 163, sounds: ['click'] },
    { name: 'Box', costumes: [['box', emoji('📦', 76)]], x: -130, y: 100, visible: false, sounds: ['whoosh', 'knock'] },
    { name: 'Riley', lib: 'toon-riley', use: ['idle', 'run0', 'run1', 'cheer0'], x: -168, y: 104, size: 27 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "busy" to 1
    set "sliding" to 0
    set "push" to 8
    set "tested" to 0
    set "score" to 0
    set "distance slid" to 0
    set "ice" to 0
    set "wood" to 0
    set "carpet" to 0
    set "grass" to 0
    show caption "A FORCE is a push or a pull. Watch Riley give a box the SAME big push on two different floors."
    wait 3 seconds
    set "lane" to 1
    broadcast "push" and wait
    wait 2.5 seconds
    set "lane" to 4
    broadcast "push" and wait
    wait 2.5 seconds
    show caption "Same push, very different slides! Your turn: click WOOD and CARPET to test them. Which floor grabs the box most?"
    set "busy" to 0
    wait until ((tested) = 4)
    wait 2.5 seconds
    set "busy" to 1
    ask "Quiz! On which floor did the box slide FARTHEST?" and wait
    if ((answer) contains "ice" ?) then:
        change "score" by 1
        start sound "chime"
        show caption "Yes, ICE! It is smooth and slippery, so there is very little FRICTION to slow the box down."
    else:
        show caption "It was ICE. Ice is smooth and slippery, so there is very little FRICTION to slow the box down."
    wait 3 seconds
    ask "Which floor had the MOST friction?" and wait
    if ((answer) contains "grass" ?) then:
        change "score" by 1
        start sound "chime"
        show caption "Right, GRASS! Its bumps catch on the box and slow it down fastest."
    else:
        show caption "It was GRASS: the box stopped soonest there, so it had the most friction."
    wait 3 seconds
    start sound "tune-playful"
    show caption (join (join "You scored " (score)) " out of 2! Without friction a pushed box would keep on sliding. Try a SMALL PUSH too (top left).")
    set "busy" to 0
`,
    ...Object.fromEntries(FLOORS.map(([n], i) => [n, `
when this sprite clicked:
    if (((busy) = 0) and ((sliding) = 0)) then:
        start sound "click"
        set "lane" to ${i + 1}
        broadcast "push"
`])),
    'Push size': `
when flag clicked:
    switch costume to "big"

when this sprite clicked:
    start sound "click"
    if ((push) = 8) then:
        set "push" to 5
        switch costume to "small"
        show caption "SMALL PUSH: less force, so the box starts more slowly and stops sooner. Now click a floor."
    else:
        set "push" to 8
        switch costume to "big"
        show caption "BIG PUSH: more force gives the box more speed, so it slides farther. Now click a floor."
`,
    Box: `
when flag clicked:
    hide
    erase all

when I receive "push":
    set "sliding" to 1
${FLOORS.map(([, y, f], i) => `    if ((lane) = ${i + 1}) then:
        set "laneY" to ${y}
        set "friction" to ${f}`).join('\n')}
    go to x: -130 y: (laneY)
    show
    go to "front" layer
    broadcast "shove"
    wait 0.4 seconds
    start sound "whoosh"
    set "speed" to (push)
    repeat until ((speed) < 0.01):
        change x by (speed)
        change "speed" by (0 - (friction))
    set "distance slid" to (round ((x position) + 130))
    start sound "knock"
    stamp
${FLOORS.map(([n, , , , says], i) => `    if ((lane) = ${i + 1}) then:
        if ((${n.toLowerCase()}) = 0) then:
            change "tested" by 1
        set "${n.toLowerCase()}" to (distance slid)
        show caption (join (join "${n}: the box slid " (distance slid)) " cm. ${says}")`).join('\n')}
    set "sliding" to 0
`,
    Riley: `
when flag clicked:
    switch costume to "idle"
    go to x: -168 y: 104

when I receive "shove":
    go to x: -186 y: ((laneY) + 4)
    switch costume to "run0"
    glide 0.2 secs to x: -177 y: ((laneY) + 4)
    switch costume to "run1"
    glide 0.2 secs to x: -168 y: ((laneY) + 4)
    wait 0.3 seconds
    switch costume to "cheer0"
    wait 1 seconds
    switch costume to "idle"
`,
  },
  picture: [[300]],
  check: [{ frames: 420 }, { expect: { ice: 324, grass: 36, tested: 2 } }, { click: 'WOOD' }, { frames: 80 }, { click: 'CARPET' }, { frames: 130 },
    { answer: 'ice' }, { frames: 100 }, { answer: 'Grass' }, { frames: 120 }, { expect: { score: 2, wood: 95, carpet: 50, tested: 4 } },
    { click: 'Push size' }, { click: 'ICE' }, { frames: 90 }, { expect: { ice: 128 } }],
};

// ==================================================================================================
// 11. Shadow Puppets (grades 3-5)
// ==================================================================================================

// Light leaves the torch at (-180, 20) and the wall is at x 200: 380 cm away (1 step is 1 cm). The
// puppet is about 46 steps tall (23 above and below y 20) and moves along x from -70 to 150. By similar
// triangles its shadow is (380 / distance from the torch) times as tall as it is.
const RAY_HEIGHTS = [-80, -60, -40, -20, 0, 20, 40, 60, 80, 100, 120, 140];

function shadowRoomBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#141a33', '#2b3766', 0, PY(-90));
  // Floorboards.
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(0, PY(-90), w, h);
  ctx.fillStyle = '#5a3d22';
  for (let x = 0; x < w; x += 90) ctx.fillRect(x, PY(-90), 3, h);
  ctx.fillRect(0, PY(-90), w, 5);
  // The wall the shadow falls on.
  ctx.fillStyle = '#efe6cf'; ctx.fillRect(PX(194), PY(152), PX(212) - PX(194), PY(-90) - PY(152));
  ctx.fillStyle = '#d6c9a8'; ctx.fillRect(PX(194), PY(152), 8, PY(-90) - PY(152));
  text(ctx, 'WALL', PX(203), PY(160), { px: 16, fill: '#efe6cf' });
  // The front view of the wall.
  ctx.fillStyle = '#efe6cf'; ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(PX(-62), PY(173), PX(100) - PX(-62), PY(89) - PY(173), 12); ctx.fill(); ctx.stroke();
  text(ctx, 'what you see on the wall', PX(19), PY(81), { px: 15, fill: '#ffe58a' });
  // Floor marks: every 50 cm from the torch.
  for (let cm = 0; cm <= 350; cm += 50) {
    ctx.fillStyle = '#ffe58a'; ctx.fillRect(PX(-180 + cm) - 1, PY(-90) - 10, 3, 10);
  }
  text(ctx, '0 cm', PX(-180), PY(-98), { px: 13, fill: '#ffe58a' });
  text(ctx, '380 cm', PX(200), PY(-98), { px: 13, fill: '#ffe58a' });
}

function torchPicture(on) {
  return paint(108, 64, (ctx) => {
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.roundRect(4, 18, 66, 28, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1e2a3a'; ctx.fillRect(28, 12, 16, 8);
    ctx.fillStyle = '#c9ccd4';
    ctx.beginPath(); ctx.moveTo(68, 16); ctx.lineTo(98, 5); ctx.lineTo(98, 59); ctx.lineTo(68, 48); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = on ? '#fff3a0' : '#6a6f7a';
    ctx.beginPath(); ctx.ellipse(99, 32, 6, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
}

const PUPPETS = [['rabbit', '🐰'], ['dinosaur', '🦖'], ['tree', '🌲'], ['window', '🪟']];

const shadows = {
  id: 'shadow-puppets', title: 'Shadow Puppets: Light in Straight Lines', kind: 'Simulation', grades: [3, 5], subject: 'Physics & Chemistry',
  blurb: 'Move a puppet between a torch and a wall. Watch the straight rays of light and make its shadow grow and shrink.',
  learn: 'Light travels in straight lines. An opaque object blocks the light and leaves a shadow behind it, and the closer the object is to the light, the bigger its shadow. Clear things like glass let most light through.',
  backdrops: [{ name: 'Dark Room', paint: shadowRoomBackdrop }],
  variables: { px: 125, ratio: 1.24, 'times as tall': 1.2, 'distance from torch': 305, light: 1, blocks: 1, score: 0, challenge: 0, reach: 0 },
  monitors: [['distance from torch', 'normal', 8, 8], ['times as tall', 'normal', 8, 40]],
  sounds: ['tada'],
  sprites: [
    { name: 'Beam', costumes: [['dot', circle(2, '#ffe58a', null)]], x: -180, y: 20, visible: false },
    { name: 'Torch', costumes: [['on', torchPicture(true)], ['off', torchPicture(false)]], x: -206, y: 20, sounds: ['click'] },
    { name: 'Puppet', costumes: PUPPETS.map(([n, e]) => [n, emoji(e, 100)]), x: 125, y: 20, sounds: ['pop'] },
    { name: 'Silhouette', costumes: PUPPETS.map(([n, e]) => [n, emoji(e, 100)]), x: 19, y: 131 },
    { name: 'Closer', costumes: [['button', button('◀ closer to the torch', '#ffd34a', '#1e2a3a', 15)]], x: -100, y: -62, sounds: ['click'] },
    { name: 'Farther', costumes: [['button', button('farther away ▶', '#ffd34a', '#1e2a3a', 15)]], x: 75, y: -62, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "light" to 1
    set "blocks" to 1
    set "score" to 0
    set "challenge" to 0
    set "px" to 125
    broadcast "moved"
    show caption "Light travels in STRAIGHT LINES. When something blocks it, a dark SHADOW is left behind it. Watch the wall."
    wait 5 seconds
    show caption "The CLOSER the puppet is to the torch, the more light it blocks, so the BIGGER its shadow."
    wait 4 seconds
    set "challenge" to 1
    show caption "CHALLENGE 1: make the shadow exactly 2 times as tall as the puppet. Use the arrow keys or the yellow buttons."
    wait until ((times as tall) = 2)
    start sound "tada"
    change "score" by 1
    show caption "Yes! The puppet is 190 cm from the torch, HALF way to the wall, so its shadow is TWICE as tall."
    wait 4 seconds
    set "challenge" to 2
    show caption "CHALLENGE 2: now make the shadow 3 times as tall. Should the puppet go closer to the torch, or farther away?"
    wait until ((times as tall) = 3)
    start sound "tada"
    change "score" by 1
    show caption "Brilliant! About a third of the way to the wall, the shadow is about 3 times as tall."
    wait 4 seconds
    show caption "Now explore: click the puppet to change it (try the window!) and click the torch to switch it off and on."

when I receive "moved":
    set "ratio" to (380 / ((px) + 180))
    set "times as tall" to ((round ((ratio) * 10)) / 10)
    set "distance from torch" to ((px) + 180)
    broadcast "draw"
`,
    Beam: `
when flag clicked:
    hide
    erase all

when I receive "draw":
    erase all
    if ((light) = 1) then:
        set pen color to "#ffe58a"
        set pen "transparency" to 45
        set pen size to 3
${RAY_HEIGHTS.map((yw) => `        pen up
        go to x: -180 y: 20
        pen down
        set "reach" to (20 + ((${yw} - 20) * (((px) + 180) / 380)))
        if (((blocks) = 1) and (("abs" of ((reach) - 20)) < 23)) then:
            go to x: (px) y: (reach)
        else:
            go to x: 196 y: ${yw}`).join('\n')}
        pen up
        set pen color to "#ffb703"
        set pen "transparency" to 0
        set pen size to 3
        go to x: -180 y: 20
        pen down
        go to x: 196 y: (20 + (23 * (ratio)))
        pen up
        go to x: -180 y: 20
        pen down
        go to x: 196 y: (20 - (23 * (ratio)))
        pen up
        if ((blocks) = 1) then:
            set pen color to "#1a1a26"
        else:
            set pen color to "#b9b2a0"
        set pen size to 12
        go to x: 201 y: (20 - (23 * (ratio)))
        pen down
        go to x: 201 y: (20 + (23 * (ratio)))
        pen up
`,
    Torch: `
when flag clicked:
    switch costume to "on"
    go to "front" layer

when this sprite clicked:
    start sound "click"
    if ((light) = 1) then:
        set "light" to 0
        switch costume to "off"
        show caption "Torch OFF. No light, no shadow! A shadow is just a place where the light can't reach."
    else:
        set "light" to 1
        switch costume to "on"
        show caption "Torch ON. The light shoots out in straight lines until something stops it."
    broadcast "draw"
`,
    Puppet: `
when flag clicked:
    switch costume to "rabbit"
    clear graphic effects
    go to x: 125 y: 20
    go to "front" layer
    wait 3 seconds
    repeat 36:
        change "px" by -5
        broadcast "moved"
        wait 0.04 seconds

when I receive "moved":
    set x to (px)

when I receive "draw":
    if ((light) = 1) then:
        set "brightness" effect to 0
    else:
        set "brightness" effect to -60

when "left arrow" key pressed:
    broadcast "closer"
when "right arrow" key pressed:
    broadcast "farther"

when I receive "closer":
    if ((px) > -70) then:
        change "px" by -5
        broadcast "moved"
    else:
        say "Any closer and the shadow won't fit on the wall!" for 2 seconds

when I receive "farther":
    if ((px) < 150) then:
        change "px" by 5
        broadcast "moved"

when this sprite clicked:
    start sound "pop"
    next costume
    broadcast "shape"
    set "blocks" to 1
    if ((costume "number") = 4) then:
        set "blocks" to 0
        show caption "A clear glass WINDOW is TRANSPARENT: most of the light goes straight through, so it makes only a faint shadow."
    else:
        show caption "This puppet is OPAQUE: no light gets through it, so it casts a dark shadow with the same outline."
    broadcast "draw"
`,
    Silhouette: `
when flag clicked:
    switch costume to "rabbit"
    set "brightness" effect to -100

when I receive "shape":
    next costume

when I receive "draw":
    if ((light) = 1) then:
        show
        set size to ((ratio) * 28) %
        if ((blocks) = 1) then:
            set "ghost" effect to 0
        else:
            set "ghost" effect to 80
    else:
        hide
`,
    Closer: `
when this sprite clicked:
    start sound "click"
    broadcast "closer"
`,
    Farther: `
when this sprite clicked:
    start sound "click"
    broadcast "farther"
`,
  },
  picture: [[260]],
  check: [{ frames: 300 }, { expect: { px: -55, 'times as tall': 3, challenge: 1 } },
    ...Array(13).fill({ press: 'right arrow' }), { frames: 30 }, { expect: { 'times as tall': 2, score: 1 } }, { frames: 150 },
    ...Array(12).fill({ press: 'left arrow' }), { click: 'Closer' }, { frames: 30 }, { expect: { 'times as tall': 3, score: 2 } },
    { click: 'Puppet' }, { click: 'Puppet' }, { click: 'Puppet' }, { frames: 10 }, { expect: { blocks: 0 } }, { click: 'Torch' }, { frames: 10 }, { expect: { light: 0 } }],
};

// ==================================================================================================
// 12. Separate the Mixture (grades 3-5)
// ==================================================================================================

function drawClip(ctx, x, y, a, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  ctx.strokeStyle = '#7d8794'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 8); ctx.lineTo(-6, -10); ctx.arc(0, -10, 6, Math.PI, 0); ctx.lineTo(6, 12); ctx.arc(1, 12, 5, 0, Math.PI); ctx.lineTo(-4, -6);
  ctx.stroke();
  ctx.restore();
}

// What is in the bowl: 'mix' | 'no clips' | 'muddy' | 'salt water' | 'salt' | 'empty'.
function bowlPicture(stage) {
  return paint(304, 176, (ctx) => {
    const rnd = seeded(11);
    const path = () => { ctx.beginPath(); ctx.moveTo(16, 24); ctx.quadraticCurveTo(22, 166, 152, 170); ctx.quadraticCurveTo(282, 166, 288, 24); ctx.closePath(); };
    ctx.save(); path(); ctx.clip();
    const water = { mix: '#c7cfb0', 'no clips': '#c7cfb0', muddy: '#cbbf98', 'salt water': '#a9dcff' }[stage];
    if (water) { ctx.fillStyle = water; ctx.fillRect(0, 56, 304, 120); }
    if (['mix', 'no clips', 'muddy'].includes(stage)) {
      ctx.fillStyle = '#e3c27a'; ctx.fillRect(0, 128, 304, 50);
      for (let i = 0; i < 140; i++) { ctx.fillStyle = ['#c9a45a', '#f0d79a'][i % 2]; ctx.fillRect(20 + rnd() * 264, 128 + rnd() * 40, 3, 3); }
    }
    if (['mix', 'no clips'].includes(stage)) {
      for (const [x, y, r] of [[70, 124, 13], [120, 132, 10], [178, 122, 15], [225, 132, 11], [150, 116, 9], [98, 112, 8]]) {
        ctx.fillStyle = '#8c8f99'; ctx.strokeStyle = '#4a4e58'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    if (stage === 'mix') for (const [x, y, a] of [[60, 92, 0.6], [140, 84, -0.4], [205, 96, 1.2], [240, 80, 0.2], [105, 100, -1.1]]) drawClip(ctx, x, y, a);
    if (stage === 'salt') {
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = i % 2 ? '#ffffff' : '#e6eef5'; ctx.strokeStyle = '#9fb3c8'; ctx.lineWidth = 1;
        const x = 60 + rnd() * 184, y = 146 + rnd() * 16;
        ctx.fillRect(x, y, 6, 6); ctx.strokeRect(x, y, 6, 6);
      }
    }
    ctx.restore();
    path();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
    ctx.strokeStyle = '#2a4a66'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(152, 24, 136, 12, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(40, 50); ctx.quadraticCurveTo(44, 110, 70, 140); ctx.stroke();
  });
}

function toolCard(name, fill, pic) {
  return paint(144, 108, (ctx) => {
    ctx.fillStyle = fill; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(4, 4, 136, 100, 16); ctx.fill(); ctx.stroke();
    pic(ctx, 72, 44);
    text(ctx, name, 72, 88, { px: 19 });
  });
}

const sievePic = (ctx, x, y) => {
  ctx.save(); ctx.beginPath(); ctx.arc(x - 8, y, 28, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#e8eef4'; ctx.fillRect(x - 40, y - 30, 64, 60);
  ctx.strokeStyle = '#7d8794'; ctx.lineWidth = 2;
  for (let d = -40; d <= 40; d += 7) { ctx.beginPath(); ctx.moveTo(x - 8 + d, y - 30); ctx.lineTo(x - 8 + d, y + 30); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 40, y + d); ctx.lineTo(x + 24, y + d); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x - 8, y, 28, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 20, y); ctx.lineTo(x + 48, y); ctx.stroke();
};
const filterPic = (ctx, x, y) => {
  ctx.fillStyle = '#d6e6f2'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 32, y - 28); ctx.lineTo(x + 32, y - 28); ctx.lineTo(x + 6, y + 10); ctx.lineTo(x + 6, y + 30); ctx.lineTo(x - 6, y + 30); ctx.lineTo(x - 6, y + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(x - 24, y - 24); ctx.lineTo(x + 24, y - 24); ctx.lineTo(x, y + 6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9ccd4'; ctx.lineWidth = 2; ctx.stroke();
};

// [jar name, what is in it]
function jarPicture(kind) {
  return paint(116, 136, (ctx) => {
    const rnd = seeded(kind.length * 7);
    ctx.save(); ctx.beginPath(); ctx.roundRect(14, 26, 88, 100, 14); ctx.clip();
    if (kind === 'CLIPS') for (let i = 0; i < 9; i++) drawClip(ctx, 30 + (i % 3) * 28, 110 - Math.floor(i / 3) * 20 + rnd() * 4, rnd() * 3, 0.9);
    if (kind === 'PEBBLES') for (let i = 0; i < 9; i++) { ctx.fillStyle = ['#8c8f99', '#a4a7b0', '#767a84'][i % 3]; ctx.strokeStyle = '#4a4e58'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(32 + (i % 3) * 26, 112 - Math.floor(i / 3) * 18, 13, 10, rnd(), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    if (kind === 'SAND') { ctx.fillStyle = '#e3c27a'; ctx.fillRect(0, 70, 116, 70); for (let i = 0; i < 90; i++) { ctx.fillStyle = ['#c9a45a', '#f0d79a'][i % 2]; ctx.fillRect(16 + rnd() * 84, 72 + rnd() * 52, 3, 3); } }
    if (kind === 'SALT') { ctx.fillStyle = '#f4f8fb'; ctx.fillRect(0, 84, 116, 60); ctx.strokeStyle = '#9fb3c8'; ctx.lineWidth = 1; for (let i = 0; i < 40; i++) ctx.strokeRect(18 + rnd() * 78, 86 + rnd() * 34, 5, 5); }
    ctx.restore();
    ctx.fillStyle = 'rgba(200,230,255,0.25)'; ctx.strokeStyle = '#2a4a66'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(14, 26, 88, 100, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e07a2e'; ctx.beginPath(); ctx.roundRect(10, 8, 96, 20, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff8e0'; ctx.beginPath(); ctx.roundRect(18, 42, 80, 24, 6); ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
    text(ctx, kind, 58, 55, { px: 15 });
  });
}

function mixtureBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#eaf8ff', '#cfeaff', 0, PY(0));
  ctx.strokeStyle = 'rgba(120,170,210,0.35)'; ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, PY(0)); ctx.stroke(); }
  for (let y = 0; y < PY(0); y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  // A shelf of flasks.
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(PX(-235), PY(118), 220, 10);
  for (const [x, c] of [[-222, '#ff8fab'], [-196, '#9be07f'], [-170, '#ffd34a']]) {
    ctx.fillStyle = c; ctx.strokeStyle = '#2a4a66'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(PX(x) - 6, PY(140)); ctx.lineTo(PX(x) + 6, PY(140)); ctx.lineTo(PX(x) + 16, PY(118)); ctx.lineTo(PX(x) - 16, PY(118)); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // The bench.
  ctx.fillStyle = '#3d5a80'; ctx.fillRect(0, PY(0), w, h);
  ctx.fillStyle = '#2b4566'; ctx.fillRect(0, PY(0), w, 12);
  text(ctx, 'SEPARATE THE MIXTURE', PX(-55), PY(160), { px: 32, fill: '#7b2cbf' });
}

const MIX_STEPS = [
  'STEP 1: steel paper clips are hiding in the mix. Which tool will pull them out? Click it.',
  'STEP 2: big pebbles and tiny grains of sand. Which tool keeps the big bits and lets the small bits through?',
  'STEP 3: sand is stirred into salty water. Which tool lets the water through but holds back the sand?',
  'STEP 4: the salt has DISSOLVED: it is in the water, too tiny to sieve or filter. How can we get it back?',
];
const MIX_WRONG = [
  'A magnet only pulls things made of IRON or STEEL, and there are none of those left to pull out. Try another tool.',
  'A sieve sorts bits by SIZE: big bits stay in, small bits fall through. That is not what we need right now. Try another tool.',
  'Filter paper lets WATER through and stops solid bits. That is not what we need right now. Try another tool.',
  'Heat would boil the water away, but everything else would still be mixed in with the salt. Keep it for last!',
];
const MIX_TOOLS = [['Magnet', '🧲', '#ffb3b3', 120], ['Sieve', null, '#ffe08a', 62], ['Filter', null, '#bfe3ff', 4], ['Heat', '🔥', '#ffcf99', -54]];

const mixture = {
  id: 'separate-the-mixture', title: 'Separate the Mixture', kind: 'Game', grades: [3, 5], subject: 'Physics & Chemistry',
  blurb: 'Paper clips, pebbles, sand and salt are all mixed in water. Pick the right tool for each step to get every one back.',
  learn: 'In a mixture each substance keeps its own properties, so it can be separated: a magnet pulls out iron and steel, a sieve sorts by size, a filter stops solids but lets water through, and evaporation leaves dissolved salt behind.',
  backdrops: [{ name: 'Lab Bench', paint: mixtureBackdrop }],
  variables: { step: 0, score: 0, busy: 1, wrong: 0, chosen: 0 },
  monitors: [['score', 'normal', 8, 150]],
  sounds: ['tune-wonder', 'chime'],
  sprites: [
    { name: 'Bowl', costumes: ['mix', 'no clips', 'muddy', 'salt water', 'salt', 'empty'].map((s) => [s, bowlPicture(s)]), x: -60, y: 42 },
    { name: 'Clips', costumes: [['clips', paint(80, 50, (ctx) => { drawClip(ctx, 22, 25, 0.5); drawClip(ctx, 44, 22, -0.3); drawClip(ctx, 62, 27, 0.9); })]], x: -55, y: 30, visible: false, sounds: ['click'] },
    ...['CLIPS', 'PEBBLES', 'SAND', 'SALT'].map((k, i) => ({ name: `Jar ${k}`, costumes: [[k, jarPicture(k)]], x: -205 + 65 * i, y: -45, visible: false, sounds: ['pop'] })),
    { name: 'Drop', costumes: [['drop', circle(5, '#5aa9ff', '#1e5fa8', 2)]], x: -60, y: 80, visible: false },
    { name: 'Steam', costumes: [['puff', circle(12, 'rgba(255,255,255,0.9)', 'rgba(200,215,230,0.9)', 2)]], x: -60, y: 60, visible: false },
    ...MIX_TOOLS.map(([n, em, fill, y]) => ({ name: n, costumes: [['card', toolCard(n.toUpperCase(), fill, em ? (ctx, x, yy) => emojiAt(ctx, em, x, yy, 54) : (n === 'Sieve' ? sievePic : filterPic))]], x: 185, y, sounds: ['click', 'boing'] })),
    { name: 'Maya', lib: 'toon-maya', use: ['idle', 'talk', 'think', 'cheer0'], x: 78, y: 42, size: 55, sounds: ['win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "step" to 0
    set "score" to 0
    set "busy" to 1
    set "wrong" to 0
    show caption "Maya made a MIXTURE: steel paper clips, pebbles, sand, salt and water. In a mixture each part stays itself, so we can get them back!"
    wait 5 seconds
    broadcast "prompt"

when I receive "prompt":
    change "step" by 1
    set "wrong" to 0
${MIX_STEPS.map((s, i) => `    if ((step) = ${i + 1}) then:\n        show caption "${s}"`).join('\n')}
    if ((step) = 5) then:
        broadcast "finished"
    else:
        set "busy" to 0

when I receive "tool":
    if ((busy) = 0) then:
        if ((chosen) = (step)) then:
            set "busy" to 1
            if ((wrong) = 0) then:
                change "score" by 1
            start sound "chime"
${['magnet', 'sieve', 'filter', 'heat'].map((t, i) => `            if ((step) = ${i + 1}) then:\n                broadcast "do ${t}" and wait`).join('\n')}
            wait 1 seconds
            broadcast "prompt"
        else:
            set "wrong" to 1
${MIX_WRONG.map((s, i) => `            if ((chosen) = ${i + 1}) then:\n                show caption "${s}"`).join('\n')}

when I receive "finished":
    play sound "tune-wonder" until done

when I receive "finished":
    show caption (join (join "All separated! You picked the right tool first time in " (score)) " of the 4 steps. Each tool used a different property.")
    wait 5 seconds
    show caption "The water went into the air as WATER VAPOUR. Sea salt is made this way: the Sun evaporates seawater and leaves the salt."
`,
    Bowl: `
when flag clicked:
    switch costume to "mix"

when I receive "clips up":
    switch costume to "no clips"
when I receive "sieved":
    switch costume to "muddy"
when I receive "filtered":
    switch costume to "salt water"
when I receive "boiled":
    switch costume to "salt"
when I receive "jar SALT":
    switch costume to "empty"
`,
    Clips: `
when flag clicked:
    hide

when I receive "clips up":
    go to x: -55 y: 40
    show
    go to "front" layer
    start sound "click"
    glide 0.4 secs to x: -60 y: 80

when I receive "carry":
    repeat 22:
        go to x: ("x position" of "Magnet") y: (("y position" of "Magnet") - 30)

when I receive "jar CLIPS":
    hide
`,
    ...Object.fromEntries(['CLIPS', 'PEBBLES', 'SAND', 'SALT'].map((k) => [`Jar ${k}`, `
when flag clicked:
    hide
    set size to 100 %

when I receive "jar ${k}":
    show
    start sound "pop"
    repeat 2:
        change size by 15
        wait 0.08 seconds
        change size by -15
        wait 0.08 seconds
`])),
    Drop: `
when flag clicked:
    hide

when I receive "do filter":
    wait 0.7 seconds
    repeat 6:
        create clone of "myself"
        wait 0.2 seconds

when I start as a clone:
    go to x: -60 y: 80
    show
    repeat until ((y position) < 30):
        change y by -4
    delete this clone
`,
    Steam: `
when flag clicked:
    hide

when I receive "do heat":
    wait 0.7 seconds
    repeat 12:
        create clone of "myself"
        wait 0.2 seconds

when I start as a clone:
    go to x: (pick random -110 to -10) y: 66
    set "ghost" effect to 10
    show
    repeat 25:
        change y by 3
        change x by (pick random -2 to 2)
        change "ghost" effect by 3.6
    delete this clone
`,
    Magnet: `
when this sprite clicked:
    start sound "click"
    set "chosen" to 1
    broadcast "tool"

when I receive "do magnet":
    go to "front" layer
    glide 0.6 secs to x: -60 y: 112
    broadcast "clips up" and wait
    broadcast "carry"
    glide 0.6 secs to x: -205 y: 30
    broadcast "jar CLIPS"
    show caption "A MAGNET pulls things made of iron and steel, like these paper clips. Nothing else in the mix is magnetic."
    wait 0.4 seconds
    glide 0.6 secs to x: 185 y: 120
`,
    Sieve: `
when this sprite clicked:
    start sound "click"
    set "chosen" to 2
    broadcast "tool"

when I receive "do sieve":
    go to "front" layer
    glide 0.6 secs to x: -60 y: 105
    repeat 4:
        change x by 10
        wait 0.08 seconds
        change x by -10
        wait 0.08 seconds
    broadcast "sieved"
    glide 0.6 secs to x: -140 y: 30
    broadcast "jar PEBBLES"
    show caption "The SIEVE's holes let small sand grains and water through, but the big pebbles can't fit. It sorts by SIZE."
    wait 0.4 seconds
    glide 0.6 secs to x: 185 y: 62
`,
    Filter: `
when this sprite clicked:
    start sound "click"
    set "chosen" to 3
    broadcast "tool"

when I receive "do filter":
    go to "front" layer
    glide 0.6 secs to x: -60 y: 108
    wait 1.6 seconds
    broadcast "filtered"
    glide 0.6 secs to x: -75 y: 30
    broadcast "jar SAND"
    show caption "FILTER PAPER has tiny holes. Water and the dissolved salt pass through; the solid sand grains stay on the paper."
    wait 0.4 seconds
    glide 0.6 secs to x: 185 y: 4
`,
    Heat: `
when this sprite clicked:
    start sound "click"
    set "chosen" to 4
    broadcast "tool"

when I receive "do heat":
    go to "front" layer
    glide 0.6 secs to x: -60 y: -28
    show caption "HEAT makes the water EVAPORATE: it turns into water vapour and rises into the air..."
    wait 3 seconds
    broadcast "boiled"
    wait 1 seconds
    broadcast "jar SALT"
    show caption "...and the SALT is left behind as crystals. Evaporation separates a dissolved solid from its water."
    glide 0.6 secs to x: 185 y: -54
`,
    Maya: `
when flag clicked:
    switch costume to "talk"
    say "Can you help me un-mix my mixture?" for 3 seconds
    switch costume to "think"

when I receive "tool":
    if ((step) > 4) then:
        stop "this script"
    if ((chosen) = (step)) then:
        switch costume to "cheer0"
        say "Good choice!" for 1.5 seconds
    else:
        switch costume to "think"
        say "Hmm, not that one." for 1.5 seconds
    switch costume to "think"

when I receive "finished":
    switch costume to "cheer0"
    start sound "win"
    say "Everything is back!" for 3 seconds
`,
  },
  picture: [[170]],
  check: [{ frames: 160 }, { expect: { step: 1 } }, { click: 'Heat' }, { frames: 40 }, { click: 'Magnet' }, { frames: 160 }, { expect: { step: 2 } },
    { click: 'Sieve' }, { frames: 160 }, { click: 'Filter' }, { frames: 180 }, { click: 'Heat' }, { frames: 220 }, { expect: { score: 3, step: 5 } }],
};

// ==================================================================================================
// 13. Newton's Cart (grades 6-8)
// ==================================================================================================

// The track runs from x -200 (0 m) to x 160 (4 m): 90 steps a metre. The cart's wheels sit on y -62.
// Each frame the cart moves by (v + a/60)/30 m and then v grows by a/30, which is exact for a
// constant acceleration, so the measured time matches t = √(2d/a).
function cartLabBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#eaf2ff', '#c9dbff', 0, PY(-62));
  // Window light stripes.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (const x of [120, 300, 640]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 170, PY(-62)); ctx.lineTo(x + 100, PY(-62)); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#d8c3a0'; ctx.fillRect(0, PY(-62), w, h);
  ctx.fillStyle = '#c4ad86';
  for (let x = 0; x < w; x += 80) ctx.fillRect(x, PY(-62), 3, h);
  // The track.
  ctx.fillStyle = '#5b6470'; ctx.fillRect(PX(-222), PY(-62), PX(232) - PX(-222), 12);
  ctx.fillStyle = '#8a94a2'; ctx.fillRect(PX(-222), PY(-62), PX(232) - PX(-222), 4);
  for (let m = 0; m <= 4; m++) {
    const x = PX(-200 + 90 * m);
    ctx.fillStyle = '#1e2a3a'; ctx.fillRect(x - 2, PY(-62) + 12, 4, 12);
    text(ctx, `${m} m`, x, PY(-62) + 36, { px: 18, fill: '#1e2a3a' });
  }
  // The finish line at 4 m, and the bumper.
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#1e2a3a'; ctx.fillRect(PX(160) - 4, PY(-62) - 12 - i * 12, 8, 12); }
  text(ctx, 'FINISH', PX(160), PY(-62) - 112, { px: 16, fill: '#c2410c' });
  ctx.fillStyle = '#e63946'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(PX(226), PY(-20), 22, PY(-62) - PY(-20), 4); ctx.fill(); ctx.stroke();
  text(ctx, "NEWTON'S CART", PX(-10), PY(160), { px: 32, fill: '#1d4ed8' });
}

function cartPicture(m) {
  return paint(120, 110, (ctx) => {
    for (let i = 0; i < m; i++) {
      ctx.fillStyle = '#c0532d'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(40, 48 - i * 15, 40, 15, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(60, 50 - i * 15); ctx.lineTo(60, 61 - i * 15); ctx.stroke();
    }
    ctx.fillStyle = '#ffc93c'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(10, 63, 100, 30, 8); ctx.fill(); ctx.stroke();
    text(ctx, `${m} kg`, 60, 79, { px: 18 });
    ctx.fillStyle = '#2b2b33';
    for (const x of [30, 90]) { ctx.beginPath(); ctx.arc(x, 98, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c9ccd4'; ctx.beginPath(); ctx.arc(x, 98, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2b2b33'; }
  });
}

function fanPicture() {
  return paint(52, 52, (ctx) => {
    ctx.fillStyle = '#4d96ff'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate(26, 26); ctx.rotate((i * 2 * Math.PI) / 3);
      ctx.beginPath(); ctx.ellipse(0, -12, 7, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#c9ccd4'; ctx.beginPath(); ctx.arc(26, 26, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
}

const newtonsCart = {
  id: 'newtons-cart', title: "Newton's Cart: Force, Mass and Acceleration", kind: 'Simulation', grades: [6, 8], subject: 'Physics & Chemistry',
  blurb: 'A fan pushes a cart down a 4 m track. Change the force and the mass, predict, and time the run.',
  learn: "Newton's second law: acceleration = force ÷ mass. Double the force and the cart speeds up twice as fast; double the mass and it speeds up half as fast. The first and third laws explain the coasting cart and the fan's push.",
  backdrops: [{ name: 'Lab', paint: cartLabBackdrop }],
  variables: { force: 2, mass: 1, 'predicted a': 2, 'time to 4 m': 0, 'measured a': 0, running: 0, engine: 0, a: 2, pos: 0, prev: 0, v: 0, frames: 0, t: 0 },
  monitors: [['force', 'normal', 8, 8], ['mass', 'normal', 8, 40], ['predicted a', 'normal', 8, 72], ['time to 4 m', 'normal', 8, 104], ['measured a', 'normal', 8, 136]],
  sounds: ['tune-upbeat'],
  sprites: [
    { name: 'Arrow', costumes: [['dot', circle(2, '#e63946', null)]], x: 0, y: 0, visible: false },
    { name: 'Puff', costumes: [['puff', circle(7, 'rgba(255,255,255,0.95)', 'rgba(150,170,200,0.9)', 2)]], x: -230, y: -48, visible: false },
    { name: 'Cart', costumes: [1, 2, 3, 4].map((m) => [`${m} kg`, cartPicture(m)]), x: -200, y: -35.5, sounds: ['chime', 'knock', 'whoosh'] },
    { name: 'Fan', costumes: [['fan', fanPicture()]], x: -229, y: -48, size: 90 },
    { name: '+ force', costumes: [['button', button('+ force', '#ff9aa6', '#1e2a3a', 21)]], x: 188, y: 150, sounds: ['click'] },
    { name: '− force', costumes: [['button', button('− force', '#ff9aa6', '#1e2a3a', 21)]], x: 188, y: 114, sounds: ['click'] },
    { name: '+ mass', costumes: [['button', button('+ mass', '#ffd34a', '#1e2a3a', 21)]], x: 188, y: 74, sounds: ['click'] },
    { name: '− mass', costumes: [['button', button('− mass', '#ffd34a', '#1e2a3a', 21)]], x: 188, y: 38, sounds: ['click'] },
    { name: 'GO', costumes: [['button', button('GO ▶', '#7ee08a', '#1e2a3a', 24)]], x: 100, y: 105, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "force" to 2
    set "mass" to 1
    set "running" to 0
    set "engine" to 0
    set "time to 4 m" to 0
    set "measured a" to 0
    broadcast "update"
    show caption "A force makes a mass ACCELERATE (speed up): a = F ÷ m. A fan pushes this cart along a 4 m track with almost no friction."
    wait 4 seconds
    broadcast "go" and wait
    show caption "Change the FORCE (fan power, in newtons) or the MASS (bricks, in kg), PREDICT the time, then press GO. Try doubling each one!"

when I receive "update":
    set "predicted a" to ((round (((force) / (mass)) * 100)) / 100)
    broadcast "dress"

when I receive "finished run":
    show caption (join (join (join "a = F ÷ m = " (force)) (join " ÷ " (mass))) (join (join " = " (predicted a)) (join (join " m/s². It took " (time to 4 m)) (join " s, so measured a = 2 × 4 ÷ t² = " (join (measured a) " m/s².")))))
    wait 5 seconds
    if ((running) = 0) then:
        show caption "1st law: with the fan off the cart keeps rolling. 3rd law: the fan pushes air BACK, and the air pushes the cart FORWARD."
`,
    Cart: `
when flag clicked:
    go to x: -200 y: -35.5

when I receive "dress":
${[1, 2, 3, 4].map((m) => `    if ((mass) = ${m}) then:\n        switch costume to "${m} kg"`).join('\n')}

when I receive "go":
    set "running" to 1
    go to x: -200 y: -35.5
    set "a" to ((force) / (mass))
    set "pos" to 0
    set "v" to 0
    set "frames" to 0
    set "engine" to 1
    start sound "whoosh"
    repeat until ((pos) > 4):
        set "prev" to (pos)
        change "pos" by (((v) + ((a) / 60)) / 30)
        change "v" by ((a) / 30)
        change "frames" by 1
        set x to (-200 + (90 * (pos)))
    set "engine" to 0
    set "t" to ((((frames) - 1) + ((4 - (prev)) / ((pos) - (prev)))) / 30)
    set "time to 4 m" to ((round ((t) * 100)) / 100)
    set "measured a" to ((round (800 / ((t) * (t)))) / 100)
    start sound "chime"
    broadcast "finished run"
    repeat until ((x position) > 188):
        change x by ((v) * 3)
    set x to 188
    start sound "knock"
    wait 1.5 seconds
    glide 1 secs to x: -200 y: -35.5
    set "running" to 0
`,
    Fan: `
when flag clicked:
    go to "front" layer
    forever:
        go to x: (("x position" of "Cart") - 29) y: -48
        if ((engine) = 1) then:
            turn right (10 * (force)) degrees
`,
    Puff: `
when flag clicked:
    hide
    forever:
        if ((engine) = 1) then:
            create clone of "myself"
            wait 0.12 seconds
        else:
            wait 0.05 seconds

when I start as a clone:
    go to x: (("x position" of "Cart") - 50) y: (pick random -54 to -42)
    show
    repeat 12:
        change x by -6
        change "ghost" effect by 8
    delete this clone
`,
    Arrow: `
when flag clicked:
    hide
    forever:
        erase all
        set pen color to "#e63946"
        set pen size to 5
        go to x: (("x position" of "Cart") + 33) y: -47
        pen down
        change x by (12 * (force))
        pen up
        change x by 2
        pen down
        change x by -9
        change y by 7
        pen up
        change x by 9
        change y by -7
        pen down
        change x by -9
        change y by -7
        pen up
`,
    '+ force': `
when this sprite clicked:
    if ((running) = 0) then:
        start sound "click"
        if ((force) < 4) then:
            change "force" by 1
        broadcast "update"
        show caption (join (join "Force: " (force)) " newtons. More force, more acceleration. Predict, then press GO.")
`,
    '− force': `
when this sprite clicked:
    if ((running) = 0) then:
        start sound "click"
        if ((force) > 1) then:
            change "force" by -1
        broadcast "update"
        show caption (join (join "Force: " (force)) " newtons. Less force, less acceleration. Predict, then press GO.")
`,
    '+ mass': `
when this sprite clicked:
    if ((running) = 0) then:
        start sound "click"
        if ((mass) < 4) then:
            change "mass" by 1
        broadcast "update"
        show caption (join (join "Mass: " (mass)) " kg. A bigger mass is harder to speed up. Predict, then press GO.")
`,
    '− mass': `
when this sprite clicked:
    if ((running) = 0) then:
        start sound "click"
        if ((mass) > 1) then:
            change "mass" by -1
        broadcast "update"
        show caption (join (join "Mass: " (mass)) " kg. A smaller mass is easier to speed up. Predict, then press GO.")
`,
    GO: `
when this sprite clicked:
    if ((running) = 0) then:
        start sound "click"
        broadcast "go"
`,
  },
  picture: [[175]],
  check: [{ frames: 340 }, { expect: { 'time to 4 m': 2, 'measured a': 2, 'predicted a': 2 } }, { click: '+ mass' }, { click: 'GO' }, { frames: 300 },
    { expect: { 'time to 4 m': 2.83, 'measured a': 1, 'predicted a': 1 } }, { click: '+ force' }, { click: '+ force' }, { click: 'GO' }, { frames: 260 },
    { expect: { force: 4, 'time to 4 m': 2, 'measured a': 2 } }],
};

// ==================================================================================================
// 14. Power the Town (grades 6-8)
// ==================================================================================================

// One hour is 1.5 seconds; the day runs from 6 in the morning round to 6 the next morning. Each hour:
// solar = 6 sin((clock - 6) × 15°) from 7 to 17 o'clock, wind strength = round(2 + 2 sin(hour × 47°))
// with power = strength³ ÷ 8 (a turbine's power grows with the CUBE of the wind speed), and the dam
// gives what its gate is set to while the reservoir lasts (24 units, the river adds 0.5 an hour).
// With the gate left at 4 all day the reservoir runs dry in the night and the town is lit 16 hours.
function townBackdrop(night) {
  return (ctx, w, h) => {
    if (night) {
      gradient(ctx, w, h, '#0b1230', '#27325e', 0, PY(-35));
      const rnd = seeded(9);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 90; i++) { ctx.beginPath(); ctx.arc(rnd() * w, rnd() * PY(-20), rnd() * 1.8 + 0.4, 0, Math.PI * 2); ctx.fill(); }
    } else {
      gradient(ctx, w, h, '#5fb4f0', '#d8f1ff', 0, PY(-35));
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const [x, y] of [[520, 120], [700, 200]]) { ctx.beginPath(); ctx.ellipse(x, y, 50, 18, 0, 0, Math.PI * 2); ctx.ellipse(x + 30, y - 12, 34, 18, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    // Hills and ground.
    ctx.fillStyle = night ? '#1f4a2c' : '#7cc46a';
    ctx.beginPath(); ctx.moveTo(0, PY(-30)); ctx.quadraticCurveTo(200, PY(10), 420, PY(-28)); ctx.quadraticCurveTo(700, PY(0), 960, PY(-30)); ctx.lineTo(960, h); ctx.lineTo(0, h); ctx.fill();
    ctx.fillStyle = night ? '#173a22' : '#5fae4e';
    ctx.fillRect(0, PY(-40), w, h);
    // The river, from the dam to the town.
    ctx.fillStyle = night ? '#2a4f8a' : '#4fa3e8';
    ctx.beginPath(); ctx.moveTo(PX(50), PY(-52)); ctx.quadraticCurveTo(PX(90), PY(-62), PX(240), PY(-75)); ctx.lineTo(PX(240), PY(-95)); ctx.quadraticCurveTo(PX(90), PY(-80), PX(50), PY(-64)); ctx.fill();
    // The turbine tower.
    ctx.fillStyle = '#f2f4f7'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(PX(-104), PY(-42)); ctx.lineTo(PX(-96), PY(-42)); ctx.lineTo(PX(-98), PY(70)); ctx.lineTo(PX(-102), PY(70)); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(PX(-110), PY(76), 30, 14, 5); ctx.fill(); ctx.stroke();
    // The bar chart panel.
    ctx.fillStyle = night ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.92)'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(PX(112), PY(178), PX(236) - PX(112), PY(66) - PY(178), 12); ctx.fill(); ctx.stroke();
    text(ctx, 'MADE', PX(166), PY(74), { px: 15 });
    text(ctx, 'NEEDED', PX(213), PY(74), { px: 15 });
    for (const [c, t, y] of [['#ffc400', 'sun', 168], ['#7fe3ff', 'wind', 152], ['#1f6fe0', 'water', 136]]) {
      ctx.fillStyle = c; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 2; ctx.fillRect(PX(117), PY(y) - 7, 14, 14); ctx.strokeRect(PX(117), PY(y) - 7, 14, 14);
      text(ctx, t, PX(126), PY(y), { px: 15, align: 'left' });
    }
  };
}

function solarPicture() {
  return paint(156, 74, (ctx) => {
    for (let i = 0; i < 3; i++) {
      const x = 6 + i * 50;
      ctx.fillStyle = '#5a6270'; ctx.fillRect(x + 20, 40, 5, 30);
      ctx.fillStyle = '#1d3f8a'; ctx.strokeStyle = '#c9ccd4'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x + 12, 6); ctx.lineTo(x + 46, 6); ctx.lineTo(x + 40, 44); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(160,200,255,0.7)'; ctx.lineWidth = 1.5;
      for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + 4 * k + 0, 44 - 12.7 * k); ctx.lineTo(x + 40 + 2 * k, 44 - 12.7 * k); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(x + 26, 6); ctx.lineTo(x + 21, 44); ctx.stroke();
    }
  });
}

function bladesPicture() {
  return paint(184, 184, (ctx) => {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate(92, 92); ctx.rotate((i * 2 * Math.PI) / 3);
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(-9, -50, -2, -88); ctx.lineTo(4, -86); ctx.quadraticCurveTo(8, -40, 5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#c9ccd4'; ctx.beginPath(); ctx.arc(92, 92, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
}

// level 0..4 quarters of water behind the dam.
function damPicture(level) {
  return paint(164, 156, (ctx) => {
    const top = 140 - level * 28;
    if (level > 0) {
      ctx.fillStyle = '#3a86d8'; ctx.fillRect(4, top, 84, 140 - top);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(10, top + 6); ctx.lineTo(40, top + 6); ctx.moveTo(48, top + 14); ctx.lineTo(80, top + 14); ctx.stroke();
    }
    ctx.fillStyle = '#6b6f78'; ctx.fillRect(4, 140, 84, 12);
    ctx.fillStyle = '#c9c4b8'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(86, 10); ctx.lineTo(112, 10); ctx.lineTo(158, 152); ctx.lineTo(86, 152); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,42,58,0.25)'; ctx.lineWidth = 2;
    for (let y = 40; y < 150; y += 28) { ctx.beginPath(); ctx.moveTo(88, y); ctx.lineTo(112 + (y - 10) * 0.32, y); ctx.stroke(); }
    ctx.fillStyle = '#e8873a'; ctx.beginPath(); ctx.roundRect(110, 112, 30, 22, 4); ctx.fill(); ctx.stroke();
    text(ctx, 'G', 125, 123, { px: 16, fill: '#ffffff' });
  });
}

function townPicture(lit) {
  return paint(232, 116, (ctx) => {
    const houses = [[6, 40, 50, '#ff8fab'], [62, 20, 54, '#ffd34a'], [122, 46, 46, '#9be07f'], [174, 28, 54, '#8fd0ff']];
    for (const [x, y, wd, c] of houses) {
      ctx.fillStyle = c; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.rect(x, y + 20, wd, 112 - y - 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b5482a'; ctx.beginPath(); ctx.moveTo(x - 4, y + 22); ctx.lineTo(x + wd / 2, y); ctx.lineTo(x + wd + 4, y + 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = lit ? '#fff176' : '#3a3f4f';
      for (let wy = y + 30; wy < 92; wy += 22) for (const wx of [x + 8, x + wd - 22]) { ctx.fillRect(wx, wy, 14, 12); ctx.strokeRect(wx, wy, 14, 12); }
      ctx.fillStyle = '#7a4a1f'; ctx.fillRect(x + wd / 2 - 6, 94, 12, 18);
    }
    if (lit) {
      ctx.strokeStyle = 'rgba(255,240,120,0.9)'; ctx.lineWidth = 3;
      for (const [x, y] of [[30, 30], [90, 8], [146, 34], [200, 16]]) { ctx.beginPath(); ctx.moveTo(x - 8, y - 6); ctx.lineTo(x - 14, y - 12); ctx.moveTo(x + 8, y - 6); ctx.lineTo(x + 14, y - 12); ctx.stroke(); }
    }
  });
}

const TOWN_HOURS = [
  [7, 'Morning! SOLAR PANELS turn LIGHT energy from the Sun straight into ELECTRICAL energy.'],
  [9, 'A windy morning: the turbine spins fast. The wind can give a lot of power, but you cannot choose when it blows.'],
  [12, 'Noon: the Sun is highest, so the panels make the most. Is the dam even needed now? Close the gate to SAVE water.'],
  [17, 'Evening: people come home, cook and switch on lights. The town needs MORE power just as the Sun goes down.'],
  [19, 'Sunset: solar panels make nothing at night. Now the water you saved in the reservoir matters.'],
  [0, 'Midnight. The town needs less, but with no sunshine, wind and water must do it all.'],
  [4, 'Nearly dawn. Will the reservoir last until the Sun comes up?'],
];

const town = {
  id: 'power-the-town', title: 'Power the Town: Renewable Energy', kind: 'Game', grades: [6, 8], subject: 'Physics & Chemistry',
  blurb: 'Keep a town lit for a whole day with only sun, wind and a hydro dam. The sun sets and the wind drops: save water for when you need it!',
  learn: 'Solar panels change light into electrical energy, wind turbines change the kinetic energy of moving air, and a dam changes the potential energy of high water. Sun and wind come and go, so a grid has to store energy or save it for later.',
  backdrops: [{ name: 'Day', paint: townBackdrop(false) }, { name: 'Night', paint: townBackdrop(true) }],
  variables: { hour: 6, clock: 6, solar: 0, windS: 0, wind: 0, hydro: 0, gate: 4, reservoir: 24, demand: 4, supply: 0, 'hours lit': 0, playing: 0 },
  monitors: [['clock', 'normal', 8, 8], ['gate', 'normal', 8, 40], ['reservoir', 'normal', 8, 72], ['hours lit', 'normal', 8, 104]],
  sounds: ['tune-chill', 'win'],
  sprites: [
    { name: 'Meter', costumes: [['dot', circle(2, '#1e2a3a', null)]], x: 150, y: 84, visible: false },
    { name: 'Sun', lib: 'scenery-sun-moon', use: ['sun', 'moon'], x: -200, y: -20, size: 45 },
    { name: 'Solar', costumes: [['panels', solarPicture()]], x: -185, y: -58, sounds: ['click'] },
    { name: 'Blades', costumes: [['blades', bladesPicture()]], x: -100, y: 83, sounds: ['click'] },
    { name: 'Dam', costumes: [0, 1, 2, 3, 4].map((l) => [`level ${l}`, damPicture(l)]), x: 10, y: -24, sounds: ['click'] },
    { name: 'Flow', costumes: [['flow', paint(60, 40, (ctx) => { ctx.strokeStyle = '#e6f6ff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (const y of [8, 20, 32]) { ctx.beginPath(); ctx.moveTo(6, y); ctx.quadraticCurveTo(30, y - 6, 54, y + 4); ctx.stroke(); } })]], x: 60, y: -56 },
    { name: 'Town', costumes: [['lit', townPicture(true)], ['dark', townPicture(false)]], x: 174, y: -30, sounds: ['power-down'] },
    { name: 'Less water', costumes: [['button', button('▼ less water', '#bfe3ff', '#1e2a3a', 19)]], x: -45, y: -80, sounds: ['click'] },
    { name: 'More water', costumes: [['button', button('▲ more water', '#7fc4ff', '#1e2a3a', 19)]], x: 78, y: -80, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    switch backdrop to "Day"
    set "hour" to 6
    set "clock" to 6
    set "gate" to 4
    set "reservoir" to 24
    set "hours lit" to 0
    set "playing" to 0
    set "solar" to 0
    set "windS" to 0
    set "wind" to 0
    set "demand" to 4
    broadcast "update"
    show caption "Keep the town's lights on for a whole day using only RENEWABLE energy: sunshine, wind and falling water."
    wait 3 seconds
    show caption "You can't control the Sun or the wind. You CAN control the dam: ▲/▼ buttons or arrow keys. Save water for the night!"
    wait 3.5 seconds
    set "playing" to 1
    repeat 24:
        set "clock" to ((hour) mod 24)
        set "solar" to 0
        if (((clock) > 6) and ((clock) < 18)) then:
            set "solar" to ((round ((6 * ("sin" of (((clock) - 6) * 15))) * 10)) / 10)
        set "windS" to (round (2 + (2 * ("sin" of ((hour) * 47)))))
        set "wind" to ((((windS) * (windS)) * (windS)) / 8)
        set "demand" to 3
        if (((clock) > 5) and ((clock) < 17)) then:
            set "demand" to 4
        if (((clock) > 16) and ((clock) < 22)) then:
            set "demand" to 5
        if (((clock) > 5) and ((clock) < 19)) then:
            switch backdrop to "Day"
        else:
            switch backdrop to "Night"
${TOWN_HOURS.map(([c, s]) => `        if ((clock) = ${c}) then:\n            show caption "${s}"`).join('\n')}
        broadcast "update" and wait
        wait 1.5 seconds
        broadcast "update" and wait
        if (not ((supply) < (demand))) then:
            change "hours lit" by 1
        change "reservoir" by (0.5 - (hydro))
        if ((reservoir) > 24) then:
            set "reservoir" to 24
        change "hour" by 1
    set "playing" to 0
    if ((hours lit) = 24) then:
        start sound "win"
        show caption "ALL 24 HOURS LIT! You used water only when sun and wind were not enough. Real grids use dams and batteries the same way."
    else:
        show caption (join (join "The town had power for " (hours lit)) " of 24 hours. Tip: close the gate when sun and wind make plenty, and save water for the night.")
    play sound "tune-chill" until done

when I receive "update":
    set "hydro" to (gate)
    if ((hydro) > (reservoir)) then:
        set "hydro" to (reservoir)
    set "supply" to (((solar) + (wind)) + (hydro))
    broadcast "redraw"

when "up arrow" key pressed:
    broadcast "more water"
when "down arrow" key pressed:
    broadcast "less water"

when I receive "more water":
    if ((gate) < 5) then:
        change "gate" by 1
    broadcast "update"
when I receive "less water":
    if ((gate) > 0) then:
        change "gate" by -1
    broadcast "update"
`,
    Meter: `
when flag clicked:
    hide

when I receive "redraw":
    erase all
    set pen size to 12
    pen up
    go to x: 166 y: 84
    if ((solar) > 0) then:
        set pen color to "#ffc400"
        pen down
        change y by ((solar) * 5)
        pen up
    if ((wind) > 0) then:
        set pen color to "#7fe3ff"
        pen down
        change y by ((wind) * 5)
        pen up
    if ((hydro) > 0) then:
        set pen color to "#1f6fe0"
        pen down
        change y by ((hydro) * 5)
        pen up
    set pen color to "#e63946"
    go to x: 213 y: 84
    pen down
    change y by ((demand) * 5)
    pen up
    set pen size to 2
    set pen color to "#1e2a3a"
    go to x: 154 y: (84 + ((demand) * 5))
    pen down
    go to x: 225 y: (84 + ((demand) * 5))
    pen up
`,
    Sun: `
when flag clicked:
    switch costume to "sun"
    go to "back" layer

when I receive "redraw":
    if (((clock) > 5) and ((clock) < 19)) then:
        switch costume to "sun"
        go to x: (-150 + (((clock) - 6) * 16)) y: (-20 + (160 * ("sin" of (((clock) - 6) * 15))))
    else:
        switch costume to "moon"
        go to x: -40 y: 140
`,
    Solar: `
when this sprite clicked:
    start sound "click"
    show caption "SOLAR PANELS turn LIGHT energy from the Sun straight into ELECTRICAL energy. Brighter sun, more power; no sun, none."
`,
    Blades: `
when flag clicked:
    forever:
        turn right ((windS) * 4) degrees

when this sprite clicked:
    start sound "click"
    show caption "WIND TURBINE: the moving air's KINETIC energy turns the blades and a generator. Twice the wind speed can give about 8 times the power!"
`,
    Dam: `
when I receive "redraw":
    if ((reservoir) > 18) then:
        switch costume to "level 4"
    else:
        if ((reservoir) > 12) then:
            switch costume to "level 3"
        else:
            if ((reservoir) > 6) then:
                switch costume to "level 2"
            else:
                if ((reservoir) > 0) then:
                    switch costume to "level 1"
                else:
                    switch costume to "level 0"

when this sprite clicked:
    start sound "click"
    show caption "HYDRO DAM: water held up high has gravitational POTENTIAL energy. As it falls through the gate it spins a turbine and generator (G)."
`,
    Flow: `
when I receive "redraw":
    if ((hydro) > 0) then:
        show
        set size to (50 + ((hydro) * 15)) %
    else:
        hide
`,
    Town: `
when I receive "redraw":
    if ((supply) < (demand)) then:
        if ((costume "number") = 1) then:
            start sound "power-down"
        switch costume to "dark"
    else:
        switch costume to "lit"
`,
    'Less water': `
when this sprite clicked:
    start sound "click"
    broadcast "less water"
`,
    'More water': `
when this sprite clicked:
    start sound "click"
    broadcast "more water"
`,
  },
  picture: [[480]],
  check: [{ frames: 300 }, { click: 'Solar' }, { click: 'Blades' }, { click: 'Dam' }, { frames: 1200 }, { expect: { 'hours lit': 16, playing: 0, hour: 30 } }],
};

// ==================================================================================================
// 15. Red Cabbage pH Detective (grades 6-8)
// ==================================================================================================

// The pH scale is drawn from x -128 (pH 0) to x 152 (pH 14), 20 steps a unit.
const PH_X = (ph) => -128 + ph * 20;
const PH_COLOURS = { red: '#d1173b', pink: '#e5487f', purple: '#7d3c98', blue: '#2f5fd0', green: '#1f9d63', yellow: '#b9c82e' };
// [sprite, label lines, pH shown, kind, indicator colour, fact]
const PH_TESTS = [
  ['Lemon juice', ['lemon', 'juice'], 2, 'acid', 'red', 'Lemon juice is an ACID, about pH 2. Its citric acid makes it taste sour, and the juice turns RED.'],
  ['Vinegar', ['vinegar', ''], 3, 'acid', 'pink', 'Vinegar is an ACID too, about pH 3: water with acetic acid in it. The juice turns pinky-red.'],
  ['Pure water', ['pure', 'water'], 7, 'neutral', 'purple', 'Pure water is NEUTRAL, pH 7: neither an acid nor a base, so the juice stays PURPLE.'],
  ['Baking soda', ['baking soda', 'in water'], 8.5, 'base', 'blue', 'Baking soda in water is a weak BASE, about pH 8 to 9, so the juice turns BLUE.'],
  ['Soapy water', ['soapy', 'water'], 10, 'base', 'green', 'Soapy water is a BASE, about pH 10 (soaps vary). Bases often feel slippery. The juice turns GREEN.'],
  ['Ammonia', ['ammonia', 'cleaner'], 11.5, 'base', 'yellow', 'Ammonia cleaner is a stronger BASE, about pH 11 to 12. The juice turns YELLOW-GREEN.'],
];
const TUBE_X = [-180, -108, -36, 36, 108, 180];

function phLabBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#f1fbf4', '#d4f1df', 0, PY(-20));
  // The pH scale.
  const stops = ['#c0102c', '#d1173b', '#e0305a', '#e5487f', '#c44f9e', '#9a47a8', '#7d3c98', '#6a3fb0', '#2f5fd0', '#2a7fc0', '#1f9d63', '#5bb04a', '#9fc23a', '#b9c82e', '#d6d23a'];
  for (let ph = 0; ph <= 14; ph++) {
    const x = PX(PH_X(ph));
    ctx.fillStyle = stops[ph]; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 2;
    ctx.fillRect(x - 20, PY(150), 40, 34); ctx.strokeRect(x - 20, PY(150), 40, 34);
    text(ctx, String(ph), x, PY(150) + 17, { px: 17, fill: '#ffffff' });
  }
  text(ctx, '◀ ACID', PX(PH_X(1.5)), PY(108), { px: 18, fill: '#c0102c' });
  text(ctx, 'pH 7 is NEUTRAL', PX(PH_X(7)), PY(108), { px: 18, fill: '#7d3c98' });
  text(ctx, 'BASE ▶', PX(PH_X(12.5)), PY(108), { px: 18, fill: '#1f9d63' });
  // The rack and the bench.
  ctx.fillStyle = '#e8d2a8'; ctx.fillRect(0, PY(-20), w, h);
  ctx.fillStyle = '#c9a874'; ctx.fillRect(0, PY(-20), w, 8);
  ctx.fillStyle = '#9a6a3a'; ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(PX(-215), PY(-8), PX(215) - PX(-215), 18, 4); ctx.fill(); ctx.stroke();
  PH_TESTS.forEach(([, lines], i) => {
    text(ctx, lines[0], PX(TUBE_X[i]), PY(-38), { px: 18 });
    if (lines[1]) text(ctx, lines[1], PX(TUBE_X[i]), PY(-54), { px: 18 });
  });
}

function tubePicture(fill) {
  return paint(64, 208, (ctx) => {
    const path = () => { ctx.beginPath(); ctx.moveTo(12, 14); ctx.lineTo(12, 172); ctx.arc(32, 172, 20, Math.PI, 0, true); ctx.lineTo(52, 14); };
    ctx.save(); path(); ctx.closePath(); ctx.clip();
    ctx.fillStyle = fill; ctx.fillRect(0, 86, 64, 130);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 86, 64, 6);
    ctx.restore();
    path();
    ctx.strokeStyle = '#2a4a66'; ctx.lineWidth = 5; ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(6, 14); ctx.lineTo(58, 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 30); ctx.lineTo(20, 160); ctx.stroke();
  });
}

function beakerPicture() {
  return paint(104, 124, (ctx) => {
    ctx.save(); ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(18, 112); ctx.lineTo(86, 112); ctx.lineTo(90, 16); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#6f3c9a'; ctx.fillRect(0, 46, 104, 80);
    ctx.restore();
    ctx.strokeStyle = '#2a4a66'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(6, 12); ctx.lineTo(14, 16); ctx.lineTo(18, 112); ctx.lineTo(86, 112); ctx.lineTo(90, 16); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(24, 60, 56, 34, 6); ctx.fill();
    text(ctx, 'cabbage', 52, 70, { px: 12 });
    text(ctx, 'juice', 52, 85, { px: 12 });
  });
}

const cabbage = {
  id: 'cabbage-ph', title: 'Red Cabbage pH Detective', kind: 'Quiz', grades: [6, 8], subject: 'Physics & Chemistry',
  blurb: 'Red cabbage juice changes colour in acids and bases. Predict what each liquid is, then add the juice and see.',
  learn: 'The pH scale runs from 0 to 14: below 7 is acidic, 7 is neutral and above 7 is basic. An indicator such as red cabbage juice changes colour with pH, red in acids and blue, green or yellow in bases.',
  backdrops: [{ name: 'pH Lab', paint: phLabBackdrop }],
  variables: { score: 0, tested: 0, busy: 1, chosen: 0, tubeX: 0, right: 0 },
  monitors: [['score', 'normal', 8, 8], ['tested', 'normal', 8, 40]],
  sounds: ['tune-wonder', 'chime', 'boing'],
  sprites: [
    ...PH_TESTS.map(([n], i) => ({ name: n, costumes: [['clear', tubePicture('#e6f2fb')], ...Object.entries(PH_COLOURS).map(([c, f]) => [c, tubePicture(f)])], x: TUBE_X[i], y: 22, size: 100, variables: { done: 0 }, sounds: ['pop'] })),
    { name: 'Drop', costumes: [['drop', circle(5, '#7d3c98', '#3d1a58', 2)]], x: 0, y: 90, visible: false },
    { name: 'Beaker', costumes: [['beaker', beakerPicture()]], x: 200, y: 122, sounds: ['bubble'] },
    { name: 'Pointer', costumes: [['arrow', paint(36, 30, (ctx) => { ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(32, 4); ctx.lineTo(18, 26); ctx.closePath(); ctx.fill(); })]], x: PH_X(7), y: 168, visible: false },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    set "tested" to 0
    set "busy" to 1
    show caption "Red cabbage juice is an INDICATOR: its colour changes in ACIDS and BASES. (Real shades vary a little with how it is made.)"
    wait 4 seconds
    show caption "First, a test we can trust: pure water. Watch the colour of the juice."
    set "chosen" to 3
    set "tubeX" to ${TUBE_X[2]}
    broadcast "pour" and wait
    show caption "${PH_TESTS[2][5]} Your turn: click a liquid, PREDICT, then watch."
    set "busy" to 0

when I receive "result":
${PH_TESTS.map((t, i) => `    if ((chosen) = ${i + 1}) then:
        if ((right) = 1) then:
            show caption "Correct! ${t[5]}"
        else:
            show caption "Not quite. ${t[5]}"`).join('\n')}
    if ((right) = 1) then:
        change "score" by 1
        start sound "chime"
    else:
        start sound "boing"
    if ((tested) = 6) then:
        wait 4.5 seconds
        start sound "tune-wonder"
        show caption (join (join "You predicted " (score)) " of 5 right! ACIDS turn the juice red or pink; BASES turn it blue, green or yellow.")
        wait 5 seconds
        show caption "Mix an acid with a base and they NEUTRALISE each other. Vinegar and baking soda fizz as they do it: that is carbon dioxide gas."
    set "busy" to 0
`,
    ...Object.fromEntries(PH_TESTS.map(([n, , , kind, col], i) => [n, `
when flag clicked:
    switch costume to "clear"
    set "done" to 0

when this sprite clicked:
    if (((busy) = 0) and ((done) = 0)) then:
        set "busy" to 1
        set "chosen" to ${i + 1}
        set "tubeX" to ${TUBE_X[i]}
        start sound "pop"
        ask "Is ${n.toUpperCase()} an ACID, NEUTRAL, or a BASE? Type your prediction." and wait
        set "right" to 0
        if (${kind === 'acid' ? '(answer) contains "acid" ?' : kind === 'neutral' ? '(answer) contains "neutral" ?' : '((answer) contains "base" ?) or ((answer) contains "alkal" ?)'}) then:
            set "right" to 1
        broadcast "pour" and wait
        broadcast "result"

when I receive "colour":
    if ((chosen) = ${i + 1}) then:
        switch costume to "${col}"
        set "done" to 1
        change "tested" by 1
`])),
    Beaker: `
when flag clicked:
    point in direction 90
    go to x: 200 y: 122
    go to "front" layer

when I receive "pour":
    glide 0.5 secs to x: ((tubeX) + 26) y: 116
    turn left 45 degrees
    broadcast "drip"
    wait 1 seconds
    start sound "bubble"
    broadcast "colour" and wait
    point in direction 90
    glide 0.5 secs to x: 200 y: 122
`,
    Drop: `
when flag clicked:
    hide

when I receive "drip":
    repeat 3:
        create clone of "myself"
        wait 0.2 seconds

when I start as a clone:
    go to x: (tubeX) y: 96
    show
    repeat until ((y position) < 40):
        change y by -5
    delete this clone
`,
    Pointer: `
when flag clicked:
    hide

when I receive "colour":
    show
${PH_TESTS.map(([, , ph], i) => `    if ((chosen) = ${i + 1}) then:\n        glide 0.6 secs to x: ${Math.round(PH_X(ph) * 10) / 10} y: 168`).join('\n')}
`,
  },
  picture: [[200]],
  check: [{ frames: 230 }, { expect: { tested: 1 } }, { click: 'Lemon juice' }, { answer: 'an acid' }, { frames: 160 }, { click: 'Vinegar' }, { answer: 'acid' }, { frames: 160 },
    { click: 'Baking soda' }, { answer: 'base' }, { frames: 160 }, { click: 'Soapy water' }, { answer: 'alkali' }, { frames: 160 },
    { click: 'Ammonia' }, { answer: 'neutral' }, { frames: 200 }, { expect: { score: 4, tested: 6 } }],
};

// ==================================================================================================
// 16. Colliding Carts: Conservation of Momentum (grades 9-12)
// ==================================================================================================

// An air track, 1 m = 100 steps. Cart A starts at x -170 moving at 2 m/s; cart B starts at x 40, at
// rest or moving left at 1 m/s. The carts touch when their centres are 66 steps apart. Final velocities:
// sticky (perfectly inelastic) v = (mA uA + mB uB) / (mA + mB); bouncy (perfectly elastic)
// vA = ((mA - mB) uA + 2 mB uB) / (mA + mB), vB = ((mB - mA) uB + 2 mA uA) / (mA + mB).
function airTrackBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#1b2a4a', '#3b5a8a');
  ctx.strokeStyle = 'rgba(160,200,255,0.12)'; ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  // The track.
  ctx.fillStyle = '#c9ccd4'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(PX(-235), PY(-33), PX(235) - PX(-235), 22, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7a808c';
  for (let x = PX(-225); x < PX(225); x += 18) { ctx.beginPath(); ctx.arc(x, PY(-33) + 11, 3, 0, Math.PI * 2); ctx.fill(); }
  for (const x of [-232, 226]) { ctx.fillStyle = '#ffd34a'; ctx.beginPath(); ctx.roundRect(PX(x), PY(5), 12, PY(-33) - PY(5), 4); ctx.fill(); ctx.stroke(); }
  // A metre scale.
  for (let m = -2; m <= 2; m++) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(PX(m * 100) - 1, PY(-55), 3, 10);
    text(ctx, `${m + 2} m`, PX(m * 100), PY(-68), { px: 14, fill: '#cfe0ff' });
  }
  text(ctx, 'COLLIDING CARTS', PX(-40), PY(162), { px: 30, fill: '#ffd34a' });
}

function momentumCart(m, sticky, side) {
  return paint(140, 92, (ctx) => {
    const fill = side === 'A' ? '#e63946' : '#3d8be0';
    const bx = side === 'A' ? 4 : 36;
    // Mass blocks on top.
    for (let i = 0; i < m; i++) {
      ctx.fillStyle = '#8a8f9c'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(bx + 14 + i * 26, 10, 22, 22, 3); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = fill; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(bx, 32, 100, 44, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(bx + 8, 76, 84, 10);
    text(ctx, `${side}  ${m} kg`, bx + 50, 54, { px: 18, fill: '#ffffff' });
    // The bumper on the side facing the other cart.
    const fx = side === 'A' ? 104 : 4;
    if (sticky) {
      ctx.fillStyle = '#ffd34a'; ctx.fillRect(fx, 36, 32, 36);
      ctx.strokeStyle = '#a07a00'; ctx.lineWidth = 2;
      for (let y = 38; y < 72; y += 4) { ctx.beginPath(); ctx.moveTo(fx + 2, y); ctx.lineTo(fx + 30, y + 2); ctx.stroke(); }
    } else {
      ctx.strokeStyle = '#c9ccd4'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(side === 'A' ? fx : fx + 32, 54);
      for (let k = 1; k <= 6; k++) ctx.lineTo(side === 'A' ? fx + k * 4.5 : fx + 32 - k * 4.5, k % 2 ? 42 : 66);
      ctx.stroke();
      ctx.fillStyle = '#c9ccd4'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(side === 'A' ? fx + 26 : fx, 38, 6, 32, 2); ctx.fill(); ctx.stroke();
    }
  });
}

const r2 = (x) => `((round ((${x}) * 100)) / 100)`;

const carts = {
  id: 'colliding-carts', title: 'Colliding Carts: Conservation of Momentum', kind: 'Simulation', grades: [9, 12], subject: 'Physics & Chemistry',
  blurb: 'Crash two carts on an air track. Change their masses, make them bouncy or sticky, and check the total momentum before and after.',
  learn: 'Momentum p = m × v. With no outside force, the total momentum of the carts is the same before and after a collision. In an elastic (bouncy) collision kinetic energy is kept too; in a sticky one some becomes heat and sound.',
  backdrops: [{ name: 'Air Track', paint: airTrackBackdrop }],
  variables: { 'mass A': 1, 'mass B': 1, sticky: 0, uA: 2, uB: 0, vA: 0, vB: 0, xA: -170, xB: 40, phase: 0, busy: 1,
    'momentum before': 0, 'momentum after': '?', 'KE before': 0, 'KE after': '?' },
  monitors: [['mass A', 'normal', 8, 8], ['mass B', 'normal', 8, 40], ['momentum before', 'normal', 330, 8], ['momentum after', 'normal', 330, 40], ['KE before', 'normal', 330, 72], ['KE after', 'normal', 330, 104]],
  sounds: ['whoosh', 'boing', 'hit'],
  sprites: [
    { name: 'Cart A', costumes: [0, 1].flatMap((s) => [1, 2, 3].map((m) => [`${m} ${s ? 'sticky' : 'bouncy'}`, momentumCart(m, s, 'A')])), x: -170, y: -10, sounds: ['click'] },
    { name: 'Cart B', costumes: [0, 1].flatMap((s) => [1, 2, 3].map((m) => [`${m} ${s ? 'sticky' : 'bouncy'}`, momentumCart(m, s, 'B')])), x: 40, y: -10, sounds: ['click'] },
    { name: 'Type', costumes: [['bouncy', button('BOUNCY springs', '#7fe3ff', '#1e2a3a', 20)], ['sticky', button('STICKY velcro', '#ffd34a', '#1e2a3a', 20)]], x: -55, y: 122, sounds: ['click'] },
    { name: 'B speed', costumes: [['rest', button('B starts at rest', '#c9ccd4', '#1e2a3a', 18)], ['moving', button('B moves left 1 m/s', '#ff9aa6', '#1e2a3a', 18)]], x: -55, y: 84, sounds: ['click'] },
    { name: 'GO', costumes: [['button', button('GO ▶', '#7ee08a', '#1e2a3a', 26)]], x: 62, y: 102, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "mass A" to 1
    set "mass B" to 1
    set "sticky" to 0
    set "uB" to 0
    set "phase" to 0
    set "busy" to 1
    set "xA" to -170
    set "xB" to 40
    set "momentum before" to 0
    set "momentum after" to "?"
    set "KE before" to 0
    set "KE after" to "?"
    broadcast "dress"
    show caption "MOMENTUM = mass × velocity, in kg·m/s. When two carts collide, does the TOTAL momentum change? Watch cart A hit cart B."
    wait 3 seconds
    broadcast "go" and wait
    show caption "Click a cart to change its mass, choose BOUNCY or STICKY, set B moving, then press GO. Predict the speeds first!"

when I receive "go":
    set "busy" to 1
    set "phase" to 1
    set "uA" to 2
    set "xA" to -170
    set "xB" to 40
    set "momentum before" to ${r2('((mass A) * (uA)) + ((mass B) * (uB))')}
    set "KE before" to ${r2('(0.5 * ((mass A) * ((uA) * (uA)))) + (0.5 * ((mass B) * ((uB) * (uB))))')}
    set "momentum after" to "?"
    set "KE after" to "?"
    show caption "Total momentum BEFORE = mA × uA + mB × uB. What will it be after?"
    start sound "whoosh"
    repeat until (((xB) - (xA)) < 66):
        change "xA" by ((uA) * (10 / 3))
        change "xB" by ((uB) * (10 / 3))
    set "xB" to ((xA) + 66)
    if ((sticky) = 1) then:
        set "vA" to ((((mass A) * (uA)) + ((mass B) * (uB))) / ((mass A) + (mass B)))
        set "vB" to (vA)
        start sound "hit"
    else:
        set "vA" to (((((mass A) - (mass B)) * (uA)) + ((2 * (mass B)) * (uB))) / ((mass A) + (mass B)))
        set "vB" to (((((mass B) - (mass A)) * (uB)) + ((2 * (mass A)) * (uA))) / ((mass A) + (mass B)))
        start sound "boing"
    set "phase" to 2
    set "momentum after" to ${r2('((mass A) * (vA)) + ((mass B) * (vB))')}
    set "KE after" to ${r2('(0.5 * ((mass A) * ((vA) * (vA)))) + (0.5 * ((mass B) * ((vB) * (vB))))')}
    repeat 45:
        if ((sticky) = 1) then:
            if ((((xA) > -195) and ((xB) < 195)) and (((xA) < 195) and ((xB) > -195))) then:
                change "xA" by ((vA) * (10 / 3))
                change "xB" by ((vB) * (10 / 3))
        else:
            if (((xB) > -195) and ((xB) < 195)) then:
                change "xB" by ((vB) * (10 / 3))
            if (((xA) > -195) and ((xA) < 195)) then:
                if ((((xA) + 66) + ((vA) * (10 / 3))) < ((xB) + 0.01)) then:
                    change "xA" by ((vA) * (10 / 3))
    show caption (join (join (join "Momentum before: " (momentum before)) (join " kg·m/s. After: " (momentum after))) " kg·m/s. The same! Momentum is CONSERVED.")
    wait 3.5 seconds
    if ((sticky) = 1) then:
        show caption (join (join (join "But kinetic energy fell from " (KE before)) (join " J to " (KE after))) " J: a sticky collision turns some of it into heat and sound.")
    else:
        show caption (join (join "Kinetic energy: " (KE before)) (join (join " J before, " (KE after)) " J after. A perfectly bouncy (elastic) collision keeps it all. Real ones lose a little."))
    set "phase" to 0
    set "busy" to 0
`,
    'Cart A': `
when flag clicked:
    go to "front" layer
    forever:
        set x to (xA)
        if ((phase) = 1) then:
            say (join (uA) " m/s →")
        else:
            if ((phase) = 2) then:
                say (join ${r2('vA')} " m/s")
            else:
                say ""

when this sprite clicked:
    if ((busy) = 0) then:
        start sound "click"
        change "mass A" by 1
        if ((mass A) > 3) then:
            set "mass A" to 1
        broadcast "dress"

when I receive "dress":
${[0, 1].flatMap((s) => [1, 2, 3].map((m) => `    if (((sticky) = ${s}) and ((mass A) = ${m})) then:\n        switch costume to "${m} ${s ? 'sticky' : 'bouncy'}"`)).join('\n')}
`,
    'Cart B': `
when flag clicked:
    forever:
        set x to (xB)
        if ((phase) = 1) then:
            if ((uB) < 0) then:
                say "← 1 m/s"
            else:
                say "at rest"
        else:
            if ((phase) = 2) then:
                say (join ${r2('vB')} " m/s")
            else:
                say ""

when this sprite clicked:
    if ((busy) = 0) then:
        start sound "click"
        change "mass B" by 1
        if ((mass B) > 3) then:
            set "mass B" to 1
        broadcast "dress"

when I receive "dress":
${[0, 1].flatMap((s) => [1, 2, 3].map((m) => `    if (((sticky) = ${s}) and ((mass B) = ${m})) then:\n        switch costume to "${m} ${s ? 'sticky' : 'bouncy'}"`)).join('\n')}
`,
    Type: `
when flag clicked:
    switch costume to "bouncy"

when this sprite clicked:
    if ((busy) = 0) then:
        start sound "click"
        if ((sticky) = 0) then:
            set "sticky" to 1
            switch costume to "sticky"
            show caption "STICKY: velcro bumpers, so the carts stick together and move off as one. (A perfectly INELASTIC collision.)"
        else:
            set "sticky" to 0
            switch costume to "bouncy"
            show caption "BOUNCY: spring bumpers, so the carts bounce apart. (An ELASTIC collision.)"
        broadcast "dress"
`,
    'B speed': `
when flag clicked:
    switch costume to "rest"

when this sprite clicked:
    if ((busy) = 0) then:
        start sound "click"
        if ((uB) = 0) then:
            set "uB" to -1
            switch costume to "moving"
            show caption "Now B moves LEFT. Velocity has a direction, so B's momentum is NEGATIVE: mB × (−1)."
        else:
            set "uB" to 0
            switch costume to "rest"
            show caption "B starts at rest: its momentum is zero."
`,
    GO: `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "click"
        broadcast "go"
`,
  },
  picture: [[150]],
  check: [{ frames: 300 }, { expect: { 'momentum before': 2, 'momentum after': 2, 'KE before': 2, 'KE after': 2 } },
    { click: 'Type' }, { click: 'GO' }, { frames: 220 }, { expect: { 'momentum after': 2, 'KE after': 1 } },
    { click: 'Cart B' }, { click: 'Cart B' }, { click: 'GO' }, { frames: 220 }, { expect: { 'mass B': 3, 'momentum after': 2, 'KE after': 0.5 } },
    { click: 'Type' }, { click: 'B speed' }, { click: 'GO' }, { frames: 220 }, { expect: { 'momentum before': -1, 'momentum after': -1, 'KE before': 3.5, 'KE after': 3.5 } }],
};

// ==================================================================================================
// 17. Ohm's Law Lab (grades 9-12)
// ==================================================================================================

// The loop: left side x -205 (the battery, + at the top), top y 100, right side x -45 (the resistor),
// bottom y -65; 650 steps round. The graph: x = 25 + 22.2 × volts, y = -80 + 190 × amps.
function ohmBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#fffaf0', '#f3ead6');
  // Wires.
  ctx.strokeStyle = '#d9822b'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.rect(PX(-205), PY(100), PX(-45) - PX(-205), PY(-65) - PY(100)); ctx.stroke();
  // Voltmeter leads.
  ctx.strokeStyle = '#7d3c98'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(PX(-100), PY(41)); ctx.lineTo(PX(-100), PY(60)); ctx.lineTo(PX(-45), PY(60));
  ctx.moveTo(PX(-100), PY(9)); ctx.lineTo(PX(-100), PY(-10)); ctx.lineTo(PX(-45), PY(-10)); ctx.stroke();
  ctx.setLineDash([]);
  // The graph.
  const gx = (v) => PX(25 + 22.2 * v), gy = (i) => PY(-80 + 190 * i);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(gx(0), gy(1), gx(9) - gx(0), gy(0) - gy(1));
  ctx.strokeStyle = '#dbe4f0'; ctx.lineWidth = 2;
  for (let v = 1; v <= 9; v++) { ctx.beginPath(); ctx.moveTo(gx(v), gy(0)); ctx.lineTo(gx(v), gy(1)); ctx.stroke(); }
  for (let i = 1; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(gx(0), gy(i / 10)); ctx.lineTo(gx(9), gy(i / 10)); ctx.stroke(); }
  ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(gx(0), gy(1)); ctx.lineTo(gx(0), gy(0)); ctx.lineTo(gx(9), gy(0)); ctx.stroke();
  for (let v = 0; v <= 9; v += 1.5) text(ctx, String(v), gx(v), gy(0) + 14, { px: 14 });
  for (let i = 0; i <= 10; i += 2) text(ctx, (i / 10).toFixed(1), gx(0) - 8, gy(i / 10), { px: 14, align: 'right' });
  text(ctx, 'voltage (V)', gx(4.5), gy(0) + 32, { px: 15 });
  text(ctx, 'current (A)', gx(0) + 6, gy(1) - 12, { px: 15, align: 'left' });
  // Legend.
  for (const [c, t, k] of [['#e63946', '10 Ω', 0], ['#2a9d4a', '20 Ω', 1], ['#1f6fe0', '50 Ω', 2]]) {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(gx(6.2) + k * 46, gy(0.96), 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, t, gx(6.2) + k * 46 + 10, gy(0.96), { px: 13, align: 'left' });
  }
}

function batteryPicture(cells) {
  return paint(64, 272, (ctx) => {
    ctx.fillStyle = '#c9ccd4'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    ctx.fillRect(24, 0, 16, 8); ctx.strokeRect(24, 0, 16, 8);
    for (let k = 0; k < 6; k++) {
      const y = 8 + k * 44;
      if (k < cells) {
        ctx.fillStyle = '#2b2b33'; ctx.beginPath(); ctx.roundRect(6, y, 52, 42, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#2a9d4a'; ctx.fillRect(9, y + 3, 46, 12);
        text(ctx, '1.5 V', 32, y + 28, { px: 13, fill: '#ffffff' });
        text(ctx, '+', 32, y + 9, { px: 12, fill: '#ffffff' });
      } else {
        ctx.strokeStyle = '#d9822b'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(32, y); ctx.lineTo(32, y + 44); ctx.stroke();
        ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
      }
    }
  });
}

// 10 Ω: brown black black, 20 Ω: red black black, 50 Ω: green black black; gold = within 5 %.
function resistorPicture(bands) {
  return paint(44, 124, (ctx) => {
    ctx.fillStyle = '#e7d3a8'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(6, 10, 32, 104, 12); ctx.fill(); ctx.stroke();
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(7, 24 + i * 20, 30, 9); });
  });
}

function meterPicture(letter, fill) {
  return paint(44, 44, (ctx) => {
    ctx.fillStyle = fill; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(22, 22, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, letter, 22, 23, { px: 20 });
  });
}

const OHM_RESISTORS = [[10, '#e63946', ['#7a4a1f', '#1e1e1e', '#1e1e1e', '#d4af37']], [20, '#2a9d4a', ['#d1173b', '#1e1e1e', '#1e1e1e', '#d4af37']], [50, '#1f6fe0', ['#2a9d4a', '#1e1e1e', '#1e1e1e', '#d4af37']]];

const ohm = {
  id: 'ohms-law-lab', title: "Ohm's Law Lab: V = I × R", kind: 'Simulation', grades: [9, 12], subject: 'Physics & Chemistry',
  blurb: 'Add cells to raise the voltage, swap the resistor, and plot the current. Then solve three circuit challenges.',
  learn: "Ohm's law: current = voltage ÷ resistance (I = V/R). For a fixed resistor, current is proportional to voltage, a straight line through zero whose slope is 1/R. The power turned to heat is P = V × I.",
  backdrops: [{ name: 'Circuit Lab', paint: ohmBackdrop }],
  variables: { cells: 1, voltage: 1.5, resistance: 10, current: 0.15, power: 0.23, score: 0, busy: 1, s: 0 },
  monitors: [['voltage', 'normal', 8, 4], ['resistance', 'normal', 118, 4], ['current', 'normal', 248, 4], ['power', 'normal', 368, 4]],
  sounds: ['chime', 'boing', 'win'],
  sprites: [
    { name: 'Charge', costumes: [['charge', circle(4, '#ffe14a', '#a36f00', 2)]], x: -205, y: -65, visible: false, variables: { s: 0, isClone: 0 } },
    { name: 'Battery', costumes: [1, 2, 3, 4, 5, 6].map((c) => [`${c} cells`, batteryPicture(c)]), x: -205, y: 17 },
    { name: 'Resistor', costumes: OHM_RESISTORS.map(([r, , b]) => [`${r} ohms`, resistorPicture(b)]), x: -45, y: 25, sounds: ['click'] },
    { name: 'Ammeter', costumes: [['A', meterPicture('A', '#ffd34a')]], x: -125, y: 100 },
    { name: 'Voltmeter', costumes: [['V', meterPicture('V', '#d9b3ff')]], x: -100, y: 25 },
    { name: 'Plot', costumes: OHM_RESISTORS.map(([r, c]) => [`${r}`, circle(6, c, '#1e2a3a', 2)]), x: 25, y: -80, visible: false },
    { name: '+ cell', costumes: [['button', button('+ cell', '#7ee08a', '#1e2a3a', 18)]], x: -170, y: 134, sounds: ['click'] },
    { name: '− cell', costumes: [['button', button('− cell', '#ffb3b3', '#1e2a3a', 18)]], x: -95, y: 134, sounds: ['click'] },
    { name: 'Challenge', costumes: [['button', button('Challenge!', '#ffd34a', '#1e2a3a', 19)]], x: 175, y: 134, sounds: ['chime', 'boing', 'win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "cells" to 1
    set "resistance" to 10
    set "score" to 0
    set "busy" to 1
    broadcast "update" and wait
    show caption "Ohm's law: CURRENT = VOLTAGE ÷ RESISTANCE (I = V ÷ R). Each cell adds 1.5 volts. Watch the current as we add cells."
    wait 2 seconds
    repeat 5:
        wait 1 seconds
        change "cells" by 1
        broadcast "update" and wait
    show caption "A STRAIGHT LINE through zero: double the voltage, double the current. Click the resistor to change it, then add or take away cells."
    set "busy" to 0

when I receive "update":
    set "voltage" to ((cells) * 1.5)
    set "current" to ((round (((voltage) / (resistance)) * 1000)) / 1000)
    set "power" to ((round ((((voltage) * (voltage)) / (resistance)) * 100)) / 100)
    broadcast "plot"

when "up arrow" key pressed:
    broadcast "add cell"
when "down arrow" key pressed:
    broadcast "remove cell"

when I receive "add cell":
    if (((busy) = 0) and ((cells) < 6)) then:
        change "cells" by 1
        broadcast "update"
when I receive "remove cell":
    if (((busy) = 0) and ((cells) > 1)) then:
        change "cells" by -1
        broadcast "update"
`,
    Charge: `
when flag clicked:
    hide
    set "isClone" to 0
    set "s" to 0
    repeat 12:
        create clone of "myself"
        change "s" by 54

when I start as a clone:
    set "isClone" to 1
    go to "back" layer
    show
    forever:
        change "s" by ((current) * 8)
        if ((s) > 650) then:
            change "s" by -650
        if ((s) < 165) then:
            go to x: -205 y: (-65 + (s))
        else:
            if ((s) < 325) then:
                go to x: (-205 + ((s) - 165)) y: 100
            else:
                if ((s) < 490) then:
                    go to x: -45 y: (100 - ((s) - 325))
                else:
                    go to x: (-45 - ((s) - 490)) y: -65
`,
    Battery: `
when I receive "update":
${[1, 2, 3, 4, 5, 6].map((c) => `    if ((cells) = ${c}) then:\n        switch costume to "${c} cells"`).join('\n')}
`,
    Resistor: `
when flag clicked:
    switch costume to "10 ohms"
    go to "front" layer

when I receive "update":
${OHM_RESISTORS.map(([r]) => `    if ((resistance) = ${r}) then:\n        switch costume to "${r} ohms"`).join('\n')}
    set "brightness" effect to ((power) * 2.5)

when this sprite clicked:
    if ((busy) = 0) then:
        start sound "click"
        if ((resistance) = 10) then:
            set "resistance" to 20
            show caption "Now 20 Ω: its colour bands red, black, black mean 2, 0, × 1 = 20 ohms. Twice the resistance: what happens to the current?"
        else:
            if ((resistance) = 20) then:
                set "resistance" to 50
                show caption "Now 50 Ω: green, black, black = 5, 0, × 1. A big resistance lets only a small current through, so the line is less steep."
            else:
                set "resistance" to 10
                show caption "Back to 10 Ω: brown, black, black = 1, 0, × 1. The gold band means within 5 %. The line's slope is 1 ÷ R."
        broadcast "update"
`,
    Plot: `
when flag clicked:
    hide
    erase all

when I receive "plot":
${OHM_RESISTORS.map(([r, c]) => `    if ((resistance) = ${r}) then:\n        switch costume to "${r}"\n        set pen color to "${c}"`).join('\n')}
    set pen size to 2
    pen up
    go to x: 25 y: -80
    pen down
    go to x: (25 + ((voltage) * 22.2)) y: (-80 + ((current) * 190))
    pen up
    show
    stamp
    hide
`,
    '+ cell': `
when this sprite clicked:
    start sound "click"
    broadcast "add cell"
`,
    '− cell': `
when this sprite clicked:
    start sound "click"
    broadcast "remove cell"
`,
    Challenge: `
when this sprite clicked:
    if ((busy) = 0) then:
        set "busy" to 1
        set "score" to 0
        ask "Challenge 1: 9 V pushes 0.45 A through a mystery resistor. What is its resistance, in ohms? (R = V ÷ I)" and wait
        if ((answer) contains "20" ?) then:
            change "score" by 1
            start sound "chime"
            show caption "Yes: R = 9 ÷ 0.45 = 20 Ω."
        else:
            start sound "boing"
            show caption "R = V ÷ I = 9 ÷ 0.45 = 20 Ω."
        ask "Challenge 2: 6 V across a 20 Ω resistor. What current flows, in amps? (I = V ÷ R)" and wait
        if ((answer) contains ".3" ?) then:
            change "score" by 1
            start sound "chime"
            show caption "Yes: I = 6 ÷ 20 = 0.3 A. Check it on the graph!"
        else:
            start sound "boing"
            show caption "I = V ÷ R = 6 ÷ 20 = 0.3 A. Check it on the graph!"
        ask "Challenge 3: how much power does that resistor turn into heat, in watts? (P = V × I)" and wait
        if ((answer) contains "1.8" ?) then:
            change "score" by 1
            start sound "win"
        else:
            start sound "boing"
        show caption (join (join "P = 6 × 0.3 = 1.8 W. You scored " (score)) " out of 3. (A real battery has a little resistance of its own; this model leaves it out.)")
        set "busy" to 0
`,
  },
  picture: [[260]],
  check: [{ frames: 290 }, { expect: { voltage: 9, current: 0.9, power: 8.1 } }, { click: 'Resistor' }, { click: '− cell' }, { click: '− cell' }, { frames: 20 },
    { expect: { resistance: 20, voltage: 6, current: 0.3, power: 1.8 } }, { press: 'down arrow' }, { frames: 10 }, { expect: { voltage: 4.5, current: 0.225 } },
    { click: 'Challenge' }, { answer: '20' }, { answer: '0.3 A' }, { answer: '1.8 W' }, { frames: 20 }, { expect: { score: 3 } }],
};

// ==================================================================================================
// 18. Radioactive Half-Life (grades 9-12)
// ==================================================================================================

// 64 atoms in an 8 x 8 grid (clones). Each half-life every undecayed atom has a 1 in 2 chance of
// decaying, chosen at random. The graph: x = -10 + 36 × half-lives, y = -75 + 2.6 × atoms.
function decayBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#0f1630', '#22305c');
  // The sample tray.
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.strokeStyle = 'rgba(160,220,255,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(PX(-232), PY(102), PX(-64) - PX(-232), PY(-64) - PY(102), 14); ctx.fill(); ctx.stroke();
  // Legend.
  ctx.fillStyle = '#5dfc8d'; ctx.beginPath(); ctx.arc(PX(-222), PY(-77), 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'not decayed', PX(-213), PY(-77), { px: 15, fill: '#dfe8ff', align: 'left' });
  ctx.fillStyle = '#9aa6b8'; ctx.beginPath(); ctx.arc(PX(-140), PY(-77), 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'decayed', PX(-131), PY(-77), { px: 15, fill: '#dfe8ff', align: 'left' });
  // The graph.
  const gx = (n) => PX(-10 + 36 * n), gy = (a) => PY(-75 + 2.6 * a);
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(gx(0), gy(68), gx(6.3) - gx(0), gy(0) - gy(68));
  ctx.strokeStyle = '#dbe4f0'; ctx.lineWidth = 2;
  for (let n = 1; n <= 6; n++) { ctx.beginPath(); ctx.moveTo(gx(n), gy(0)); ctx.lineTo(gx(n), gy(68)); ctx.stroke(); }
  for (let a = 16; a <= 64; a += 16) { ctx.beginPath(); ctx.moveTo(gx(0), gy(a)); ctx.lineTo(gx(6.3), gy(a)); ctx.stroke(); }
  // The prediction, 64 × (1/2)^n, dashed.
  ctx.strokeStyle = '#ff9f1c'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
  ctx.beginPath();
  for (let n = 0; n <= 6.01; n += 0.05) { const x = gx(n), y = gy(64 * 0.5 ** n); if (n === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
  ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(gx(0), gy(68)); ctx.lineTo(gx(0), gy(0)); ctx.lineTo(gx(6.3), gy(0)); ctx.stroke();
  for (let n = 0; n <= 6; n++) text(ctx, String(n), gx(n), gy(0) + 14, { px: 14, fill: '#dfe8ff' });
  for (let a = 0; a <= 64; a += 16) text(ctx, String(a), gx(0) - 8, gy(a), { px: 14, fill: '#dfe8ff', align: 'right' });
  text(ctx, 'half-lives', gx(5.4), gy(0) + 30, { px: 15, fill: '#dfe8ff' });
  text(ctx, '- - prediction: 64 × ½ⁿ', gx(1.6), gy(66) + 2, { px: 15, fill: '#c25e00', align: 'left' });
}

const HALF_LIFE_ISOTOPES = [
  ['carbon-14', 'CARBON-14: half-life about 5,730 years', 5730, 'years', 'Carbon-14 dates things that were once alive, like old bones and wood.'],
  ['iodine-131', 'IODINE-131: half-life about 8 days', 8, 'days', 'Iodine-131 decays so fast that it is used in medicine: it is mostly gone within weeks.'],
  ['uranium-238', 'URANIUM-238: half-life about 4.5 billion years', 4.5, 'billion years', "Uranium-238's half-life is about the age of the Earth, so about half the Earth's first uranium-238 is still here."],
];

const halfLife = {
  id: 'half-life', title: 'Radioactive Half-Life', kind: 'Simulation', grades: [9, 12], subject: 'Physics & Chemistry',
  blurb: 'Watch 64 radioactive atoms decay at random. Each half-life about half are left: plot it and compare with the prediction.',
  learn: 'Radioactive decay is random for each atom, but a large sample is predictable: after every half-life about half of the undecayed atoms remain, N = N₀ × (½)ⁿ. Each isotope has its own half-life.',
  backdrops: [{ name: 'Decay Lab', paint: decayBackdrop }],
  variables: { 'half lives': 0, undecayed: 64, predicted: 64, iso: 1, busy: 1 },
  monitors: [['half lives', 'normal', 8, 4], ['undecayed', 'normal', 130, 4], ['predicted', 'normal', 252, 4]],
  sounds: ['zap', 'chime'],
  sprites: [
    { name: 'Atom', costumes: [['undecayed', particle('#5dfc8d', '#13843f', '', 8)], ['decayed', particle('#9aa6b8', '#4a5466', '', 8)]], x: -220, y: 90, visible: false, variables: { isClone: 0, state: 0, row: 0, col: 0 } },
    { name: 'Plot', costumes: [['dot', circle(5, '#e63946', '#1e2a3a', 2)]], x: -10, y: 91.4, visible: false },
    { name: 'Isotope', costumes: HALF_LIFE_ISOTOPES.map(([n, t]) => [n, label(t, '#8fd0ff', '#1e2a3a', 15)]), x: -138, y: 128, sounds: ['click'] },
    { name: 'Wait', costumes: [['button', button('WAIT ONE HALF-LIFE', '#7ee08a', '#1e2a3a', 17)]], x: 56, y: 128, sounds: ['click'] },
    { name: 'New sample', costumes: [['button', button('NEW SAMPLE', '#ffd34a', '#1e2a3a', 17)]], x: 185, y: 128, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "iso" to 1
    set "busy" to 1
    show caption "Each green atom is RADIOACTIVE. Nobody can say WHEN one will decay: in each half-life, each has a 50 : 50 chance."
    broadcast "new sample" and wait
    wait 1 seconds
    repeat 3:
        broadcast "half life" and wait
        wait 1.5 seconds
    show caption "Press WAIT (or space) for more half-lives. Is about HALF left each time? Then try NEW SAMPLE: the dots change, the pattern does not."

when I receive "new sample":
    set "busy" to 1
    broadcast "clear atoms" and wait
    set "half lives" to 0
    set "undecayed" to 64
    set "predicted" to 64
    broadcast "make atoms" and wait
    broadcast "plot start" and wait
    set "busy" to 0

when "space" key pressed:
    broadcast "half life"

when I receive "half life":
    if ((busy) = 0) then:
        if ((half lives) < 6) then:
            set "busy" to 1
            start sound "zap"
            broadcast "decay" and wait
            change "half lives" by 1
            set "predicted" to ((predicted) / 2)
            broadcast "plot" and wait
${HALF_LIFE_ISOTOPES.map(([, , t, unit], i) => `            if ((iso) = ${i + 1}) then:
                show caption (join (join (join "After " (half lives)) (join " half-lives, about " ((half lives) * ${t}))) (join (join " ${unit}: " (undecayed)) (join " atoms left, and 64 × ½ⁿ predicts " (predicted))))`).join('\n')}
            set "busy" to 0
        else:
            show caption "After 6 half-lives only about 1 atom in 64 is left. Press NEW SAMPLE to run it again and compare."
`,
    Atom: `
when flag clicked:
    hide
    set "isClone" to 0

when I receive "make atoms":
    if ((isClone) = 0) then:
        set "row" to 0
        repeat 8:
            set "col" to 0
            repeat 8:
                create clone of "myself"
                change "col" by 1
            change "row" by 1

when I start as a clone:
    set "isClone" to 1
    set "state" to 0
    switch costume to "undecayed"
    go to x: (-218 + ((col) * 20)) y: (88 - ((row) * 20))
    show

when I receive "decay":
    if (((isClone) = 1) and ((state) = 0)) then:
        if ((pick random 1 to 2) = 1) then:
            set "state" to 1
            switch costume to "decayed"
            change "undecayed" by -1

when I receive "clear atoms":
    if ((isClone) = 1) then:
        delete this clone
`,
    Plot: `
when flag clicked:
    hide
    erase all
    set pen color to "#e63946"
    set pen size to 3

when I receive "plot start":
    change pen "color" by 30
    pen up
    go to x: -10 y: (-75 + (64 * 2.6))
    show
    stamp
    hide

when I receive "plot":
    pen down
    go to x: (-10 + ((half lives) * 36)) y: (-75 + ((undecayed) * 2.6))
    pen up
    show
    stamp
    hide
`,
    Isotope: `
when flag clicked:
    switch costume to "carbon-14"

when this sprite clicked:
    start sound "click"
    next costume
    change "iso" by 1
    if ((iso) > 3) then:
        set "iso" to 1
${HALF_LIFE_ISOTOPES.map(([, , , , fact], i) => `    if ((iso) = ${i + 1}) then:\n        show caption "${fact.replace(/"/g, "'")} The pattern of halving is the same for every isotope."`).join('\n')}
`,
    Wait: `
when this sprite clicked:
    start sound "click"
    broadcast "half life"
`,
    'New sample': `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "click"
        broadcast "new sample"
`,
  },
  picture: [[330]],
  check: [{ frames: 340 }, { expect: { 'half lives': 3, predicted: 8 } }, { press: 'space' }, { frames: 20 }, { press: 'space' }, { frames: 20 }, { click: 'Wait' }, { frames: 20 },
    { expect: { 'half lives': 6, predicted: 1 } }, { click: 'Isotope' }, { frames: 10 }, { expect: { iso: 2 } }, { click: 'New sample' }, { frames: 120 }, { expect: { 'half lives': 0, undecayed: 64 } }],
};

// ==================================================================================================
// 19. The Gas Laws (grades 10-12)
// ==================================================================================================

// One mole of an ideal gas: P (kPa) = 8.314 × T (K) ÷ V (litres). The cylinder's inside runs from
// x -175 to -25 with its floor at y -80, and its height is 4.5 steps per litre, so the gas reaches
// y = -80 + 4.5 V. Particle speed goes with √T (their average kinetic energy is proportional to T).
function gasBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#e8eef8', '#c8d4ea');
  // The cylinder.
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(PX(-175), PY(130), PX(-25) - PX(-175), PY(-80) - PY(130));
  ctx.fillStyle = '#5a606c';
  ctx.fillRect(PX(-185), PY(130), 20, PY(-90) - PY(130)); ctx.fillRect(PX(-25), PY(130), 20, PY(-90) - PY(130));
  ctx.fillRect(PX(-185), PY(-80), PX(-15) - PX(-185), 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(PX(-170), PY(120)); ctx.lineTo(PX(-170), PY(-70)); ctx.stroke();
  // The volume scale.
  for (let v = 10; v <= 45; v += 5) {
    const y = PY(-80 + 4.5 * v);
    ctx.fillStyle = '#1e2a3a'; ctx.fillRect(PX(-15), y - 2, 12, 4);
    text(ctx, `${v} L`, PX(-1), y, { px: 14, align: 'left' });
  }
  // The thermometer: y = -62 + 0.35 (T - 100).
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(PX(35) - 12, PY(92), 24, PY(-66) - PY(92), 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(PX(35), PY(-72), 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let t = 100; t <= 500; t += 100) {
    const y = PY(-62 + 0.35 * (t - 100));
    ctx.fillStyle = '#1e2a3a'; ctx.fillRect(PX(35) + 12, y - 2, 10, 4);
    text(ctx, `${t} K`, PX(35) + 26, y, { px: 13, align: 'left' });
  }
  // The pressure gauge at (125, 105): 0 to 500 kPa over 240 degrees.
  const cx = PX(125), cy = PY(105), R = 96;
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let p = 0; p <= 500; p += 50) {
    const a = ((-120 + p * 0.48) * Math.PI) / 180;
    const big = p % 100 === 0;
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = big ? 4 : 2;
    ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * (R - 6), cy - Math.cos(a) * (R - 6)); ctx.lineTo(cx + Math.sin(a) * (R - (big ? 20 : 14)), cy - Math.cos(a) * (R - (big ? 20 : 14))); ctx.stroke();
    if (big) text(ctx, String(p), cx + Math.sin(a) * (R - 36), cy - Math.cos(a) * (R - 36), { px: 15 });
  }
  text(ctx, 'kPa', cx, cy + 48, { px: 16, fill: '#5a606c' });
  text(ctx, 'PV = nRT', PX(25), PY(160), { px: 28, fill: '#1d4ed8' });
}

function pistonPicture() {
  return paint(300, 160, (ctx) => {
    ctx.fillStyle = '#8a8f9c'; ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
    ctx.fillRect(138, 16, 24, 118); ctx.strokeRect(138, 16, 24, 118);
    ctx.beginPath(); ctx.roundRect(100, 4, 100, 20, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b5bac4';
    ctx.beginPath(); ctx.roundRect(2, 132, 296, 26, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a606c'; ctx.fillRect(2, 150, 296, 6);
  });
}

function needlePicture() {
  return paint(180, 16, (ctx) => {
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(90, 3); ctx.lineTo(172, 8); ctx.lineTo(90, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.arc(90, 8, 7, 0, Math.PI * 2); ctx.fill();
  });
}

const gasLaws = {
  id: 'gas-laws', title: 'The Gas Laws: Pressure, Volume, Temperature', kind: 'Simulation', grades: [10, 12], subject: 'Physics & Chemistry',
  blurb: 'Heat, cool and squeeze a mole of gas in a cylinder. Watch the particles and the gauge, and find the three gas laws.',
  learn: "For a fixed amount of gas PV = nRT. At constant temperature P × V stays the same (Boyle's law); at constant pressure V is proportional to the kelvin temperature (Charles's law); at constant volume P is proportional to T (Gay-Lussac's law).",
  backdrops: [{ name: 'Gas Lab', paint: gasBackdrop }],
  variables: { temperature: 300, vol: 24.94, volume: 24.9, P: 100, pressure: 100, mode: 0, top: 32, speed: 5.2 },
  monitors: [['pressure', 'normal', 8, 8], ['volume', 'normal', 8, 40], ['temperature', 'normal', 8, 72]],
  sounds: ['tune-wonder'],
  sprites: [
    { name: 'Particle', costumes: [['p', particle('#ff9f1c', '#b45309', '', 6)]], x: -100, y: -40, visible: false, variables: { isClone: 0, vx: 1, vy: 0 } },
    { name: 'Piston', costumes: [['piston', pistonPicture()]], x: -100, y: 72 },
    { name: 'Mercury', costumes: [['dot', circle(2, '#e63946', null)]], x: 35, y: -66, visible: false },
    { name: 'Needle', costumes: [['needle', needlePicture()]], x: 125, y: 105, rotationStyle: 'all around' },
    { name: 'Mode', costumes: [['free', button('piston: FREE', '#7fe3ff', '#1e2a3a', 17)], ['locked', button('piston: LOCKED', '#ffb3b3', '#1e2a3a', 17)]], x: 125, y: 34, sounds: ['click'] },
    { name: 'Heat', costumes: [['button', button('HEAT +50 K', '#ff9aa6', '#1e2a3a', 17)]], x: 192, y: -2, sounds: ['click'] },
    { name: 'Cool', costumes: [['button', button('COOL −50 K', '#8fd0ff', '#1e2a3a', 17)]], x: 192, y: -36, sounds: ['click'] },
    { name: 'Push in', costumes: [['button', button('PUSH IN −5 L', '#ffd34a', '#1e2a3a', 17)]], x: 96, y: -2, sounds: ['click'] },
    { name: 'Pull out', costumes: [['button', button('PULL OUT +5 L', '#ffe9a8', '#1e2a3a', 17)]], x: 96, y: -36, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "temperature" to 300
    set "mode" to 0
    broadcast "update" and wait
    show caption "This cylinder holds 1 mole of gas: about 6 × 10²³ particles (we draw 20). They hit the walls, and that push is PRESSURE."
    wait 5 seconds
    show caption "Watch: we HEAT the gas while the piston is free to move..."
    wait 1.5 seconds
    broadcast "heat"
    wait 4 seconds
    show caption "Your turn: heat it, cool it, then LOCK the piston and PUSH it in. Temperatures are in KELVIN: 0 K is about −273 °C."

when I receive "update":
    if ((mode) = 0) then:
        set "vol" to ((8.314 * (temperature)) / 100)
    set "P" to ((8.314 * (temperature)) / (vol))
    set "pressure" to ((round ((P) * 10)) / 10)
    set "volume" to ((round ((vol) * 10)) / 10)
    set "top" to (-80 + (4.5 * (vol)))
    set "speed" to (0.3 * ("sqrt" of (temperature)))
    broadcast "redraw"

when "up arrow" key pressed:
    broadcast "heat"
when "down arrow" key pressed:
    broadcast "cool"
when "left arrow" key pressed:
    broadcast "push"
when "right arrow" key pressed:
    broadcast "pull"

when I receive "heat":
    if ((temperature) < 500) then:
        change "temperature" by 50
        broadcast "update"
        if ((mode) = 0) then:
            show caption "Heated at constant PRESSURE, the gas EXPANDS: V is proportional to the kelvin temperature (Charles's law)."
        else:
            show caption "Heated at constant VOLUME: faster particles hit the walls harder and more often, so PRESSURE rises with T (Gay-Lussac's law)."
    else:
        show caption "That is as hot as this lab goes: 500 K, about 227 °C."

when I receive "cool":
    if ((temperature) > 150) then:
        change "temperature" by -50
        broadcast "update"
        if ((mode) = 0) then:
            show caption "Cooled, the particles slow down and the gas CONTRACTS. Halve the kelvin temperature and the volume halves too."
        else:
            show caption "Cooled at constant volume, the particles slow down and the PRESSURE falls."
    else:
        show caption "150 K is about −123 °C. Real gases turn to liquid if you cool them enough; this ideal gas never does."

when I receive "push":
    if ((mode) = 0) then:
        show caption "The piston is FREE, so it slides back out: the gas stays at 100 kPa, about the air pressure around us. LOCK it first!"
    else:
        if ((vol) > 12) then:
            change "vol" by -5
            broadcast "update"
            show caption "Squeezed at constant TEMPERATURE, the pressure goes UP: P × V stays the same, so half the volume means double the pressure (Boyle's law)."

when I receive "pull":
    if ((mode) = 0) then:
        show caption "The piston is FREE, so it settles where the gas pressure is 100 kPa. LOCK it first to set the volume yourself."
    else:
        if ((vol) < 40) then:
            change "vol" by 5
            broadcast "update"
            show caption "More room: the particles hit each part of the wall less often, so the PRESSURE falls (Boyle's law)."
`,
    Particle: `
when flag clicked:
    hide
    set "isClone" to 0
    wait 0.1 seconds
    repeat 20:
        create clone of "myself"

when I start as a clone:
    set "isClone" to 1
    go to x: (pick random -165 to -35) y: (pick random -70 to ((top) - 10))
    point in direction (pick random 0 to 359)
    set "vx" to ("sin" of (direction))
    set "vy" to ("cos" of (direction))
    point in direction 90
    show
    forever:
        change x by ((vx) * (speed))
        change y by ((vy) * (speed))
        if ((x position) < -168) then:
            set "vx" to ("abs" of (vx))
            set x to -168
        if ((x position) > -32) then:
            set "vx" to (0 - ("abs" of (vx)))
            set x to -32
        if ((y position) < -73) then:
            set "vy" to ("abs" of (vy))
            set y to -73
        if ((y position) > ((top) - 7)) then:
            set "vy" to (0 - ("abs" of (vy)))
            set y to ((top) - 7)
`,
    Piston: `
when flag clicked:
    go to x: -100 y: (-40 + (4.5 * (vol)))

when I receive "redraw":
    glide 0.4 secs to x: -100 y: (-40 + (4.5 * (vol)))
`,
    Mercury: `
when flag clicked:
    hide

when I receive "redraw":
    erase all
    set pen color to "#e63946"
    set pen size to 12
    go to x: 35 y: -66
    pen down
    go to x: 35 y: (-62 + (0.35 * ((temperature) - 100)))
    pen up
`,
    Needle: `
when I receive "redraw":
    point in direction (-120 + ((P) * 0.48))
`,
    Mode: `
when flag clicked:
    switch costume to "free"

when this sprite clicked:
    start sound "click"
    if ((mode) = 0) then:
        set "mode" to 1
        switch costume to "locked"
        show caption "LOCKED: now YOU set the volume. Heat it (Gay-Lussac's law), or push and pull the piston (Boyle's law)."
    else:
        set "mode" to 0
        switch costume to "free"
        show caption "FREE: the piston moves until the gas is at 100 kPa. Heat or cool it and watch the volume (Charles's law)."
    broadcast "update"
`,
    Heat: `
when this sprite clicked:
    start sound "click"
    broadcast "heat"
`,
    Cool: `
when this sprite clicked:
    start sound "click"
    broadcast "cool"
`,
    'Push in': `
when this sprite clicked:
    start sound "click"
    broadcast "push"
`,
    'Pull out': `
when this sprite clicked:
    start sound "click"
    broadcast "pull"
`,
  },
  picture: [[330]],
  check: [{ frames: 20 }, { expect: { volume: 24.9, pressure: 100 } }, { frames: 300 }, { expect: { temperature: 350, volume: 29.1, pressure: 100 } },
    { click: 'Mode' }, { press: 'up arrow' }, { frames: 10 }, { expect: { temperature: 400, volume: 29.1, pressure: 114.3 } },
    { click: 'Push in' }, { frames: 10 }, { expect: { volume: 24.1, pressure: 138 } }, { press: 'down arrow' }, { press: 'down arrow' }, { frames: 10 }, { expect: { pressure: 103.5 } },
    { click: 'Mode' }, { frames: 10 }, { expect: { pressure: 100, volume: 24.9 } }],
};

export default [sinkOrFloat, magnetPickup, circuit, lever, heatItUp, wave, cannon, pendulum, atom,
  friction, shadows, mixture, newtonsCart, town, cabbage, carts, ohm, halfLife, gasLaws];
