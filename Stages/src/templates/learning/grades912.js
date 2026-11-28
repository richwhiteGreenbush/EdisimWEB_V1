// Learning projects, round 3 (per Rich, 2026-11-28): ten for one grade band, across subjects.
// Written with ./kit.js; see featured.js for worked examples. Ids are PERSISTED: add only.
//
// Grades 9-12, ten projects:
//   newtons-cannon (Earth & Space)          carrying-capacity (Life Science)
//   photoelectric-effect (Physics & Chem.)  limiting-reactant (Physics & Chem.)
//   monte-carlo-pi (Math)                   derivative-slope (Math)
//   supply-and-demand (History & Geog.)     harmonics-timbre (Art & Music)
//   sonnet-anatomy (Language Arts)          fractal-tree (Coding)
//
// Every number a student is told is worked out by the scripts (and held by each spec's `expect`):
// Newton's cannon integrates gravity, F = GM/r², step by step; the herd follows the logistic equation;
// a photon's energy is hc/λ; the reaction counts whole sets of 2 H2 + O2; the market finds where
// supply meets demand. Where a model simplifies, a caption says so.
import { emoji, label, circle, rect, paint } from './kit.js';

// --- shared painting ------------------------------------------------------------------------------

const INK = '#1e2a3a';
const FONT = '"Fredoka", "Nunito", system-ui, sans-serif';
const PX = (x) => (x + 240) * 2;   // stage x to backdrop pixels
const PY = (y) => (180 - y) * 2;   // stage y to backdrop pixels

function gradient(ctx, w, h, top, bottom, from = 0, to = h) {
  const g = ctx.createLinearGradient(0, from, 0, to);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, from, w, to - from);
}

function text(ctx, s, x, y, { px = 22, fill = INK, align = 'center', weight = 700, font = FONT, base = 'middle' } = {}) {
  ctx.font = `${weight} ${px}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

function panel(ctx, x0, y0, x1, y1, fill, stroke = INK, lw = 4, r = 18) {
  ctx.beginPath();
  ctx.roundRect(PX(x0), PY(y1), PX(x1) - PX(x0), PY(y0) - PY(y1), r);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function starfield(ctx, w, h, seed = 11, n = 160) {
  const rnd = seeded(seed);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.6})`;
    ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, rnd() * 2 + 0.5, 0, Math.PI * 2); ctx.fill();
  }
}

// A button: a label with a smaller font, for clicking.
const button = (t, fill, ink = INK, px = 20) => label(t, fill, ink, px);

// The repeated lines of a script, written once.
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('\n');

// ==================================================================================================
// 1. NEWTON'S CANNON: ORBITS AND ESCAPE VELOCITY (Earth & Space, 9-12)
// ==================================================================================================

// Earth's centre on the stage, and how many steps one Earth radius (6,371 km) is.
const EARTH = { x: -140, y: -5, s: 45 };

function cannonBackdrop(ctx, w, h) {
  const g = ctx.createRadialGradient(PX(EARTH.x), PY(EARTH.y), 40, PX(EARTH.x), PY(EARTH.y), 900);
  g.addColorStop(0, '#1b2b5a'); g.addColorStop(1, '#04060f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  starfield(ctx, w, h, 17, 220);
  const ex = PX(EARTH.x), ey = PY(EARTH.y), r = EARTH.s * 2;
  // A thin glow of air: thinner than this, really.
  ctx.fillStyle = 'rgba(120,190,255,0.25)';
  ctx.beginPath(); ctx.arc(ex, ey, r + 7, 0, Math.PI * 2); ctx.fill();
  const sea = ctx.createRadialGradient(ex - 30, ey - 30, 10, ex, ey, r);
  sea.addColorStop(0, '#5fb4ff'); sea.addColorStop(1, '#1f5fb8');
  ctx.fillStyle = sea;
  ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#4fb85a';
  for (const [dx, dy, rx, ry, a] of [[-30, -35, 28, 40, 0.4], [25, 10, 34, 26, -0.3], [-10, 50, 22, 18, 0.2], [45, -45, 16, 12, 0]]) {
    ctx.beginPath(); ctx.ellipse(ex + dx, ey + dy, rx, ry, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f2f6ff';
  ctx.beginPath(); ctx.ellipse(ex, ey - r + 6, 40, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.lineWidth = 4; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.stroke();
  // Newton's impossibly tall mountain, on Earth's west side.
  ctx.fillStyle = '#8a7a66'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ex - r + 6, ey - 18); ctx.lineTo(ex - r - 8, ey); ctx.lineTo(ex - r + 6, ey + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
  text(ctx, 'EARTH', ex, ey + 4, { px: 22, fill: '#ffffff' });
  text(ctx, 'no air, a still Earth', PX(EARTH.x), PY(EARTH.y - EARTH.s - 14), { px: 15, fill: '#9fc4ff', weight: 600 });
}

function cannonPicture() {
  // Lying on its side: the mountain top is the "ground" to its right, and it fires up the screen.
  return paint(70, 90, (ctx) => {
    ctx.fillStyle = '#3a3f4a'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(14, 4, 26, 64, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a606c'; ctx.fillRect(18, 8, 18, 8);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.roundRect(30, 46, 26, 36, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c98a3e';
    ctx.beginPath(); ctx.arc(52, 70, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
}

// One step of gravity: a = -GM/r² towards Earth's centre, in units where Earth's radius is 1 and the
// speed of a skimming orbit is 1. Velocity first, then position (semi-implicit Euler).
const CANNON_STEP = `
        set "r" to ("sqrt" of (((px) * (px)) + ((py) * (py))))
        set "k" to (-0.02 / (((r) * (r)) * (r)))
        change "vx" by ((k) * (px))
        change "vy" by ((k) * (py))
        change "px" by ((vx) * 0.02)
        change "py" by ((vy) * 0.02)`;

const newtonsCannon = {
  id: 'newtons-cannon', title: "Newton's Cannon: Orbits and Escape Velocity", kind: 'Simulation', grades: [9, 12], subject: 'Earth & Space',
  blurb: "Fire Isaac Newton's imaginary cannon faster and faster: it falls back, then it orbits, then it escapes Earth for ever.",
  learn: 'An orbit is falling while moving sideways fast enough to keep missing the ground. Circular speed √(GM/R) is about 7.9 km/s at Earth\'s surface and escape speed √(2GM/R) about 11.2 km/s, and Kepler\'s third law gives how long a lap takes.',
  backdrops: [{ name: 'Space', paint: cannonBackdrop }],
  variables: {
    'launch speed km/s': 7.9, 'circular speed km/s': 0, 'escape speed km/s': 0, 'flight minutes': 0, 'lap minutes': 0,
    outcome: '', u: 0, px: 0, py: 0, vx: 0, vy: 0, r: 1, k: 0, t: 0, tau: 0, energy: 0, a: 0, flying: 0, sx: 0, sy: 0, angle: 0, 'distance km': 0,
  },
  monitors: [['launch speed km/s', 'normal', 8, 8], ['flight minutes', 'normal', 8, 36], ['circular speed km/s', 'normal', 8, 64], ['escape speed km/s', 'normal', 8, 92]],
  sounds: ['tune-wonder'],
  sprites: [
    { name: 'Cannon', costumes: [['cannon', cannonPicture()]], x: EARTH.x - EARTH.s - 12, y: EARTH.y + 14, size: 55 },
    { name: 'Ball', costumes: [['ball', circle(9, '#ffd34a', INK, 3)]], x: EARTH.x - EARTH.s * 1.0157, y: EARTH.y, size: 100, sounds: ['explosion', 'hit', 'win'] },
    { name: 'Slower', costumes: [['b', button('◀ slower', '#9fd3ff')]], x: -40, y: 158, sounds: ['click'] },
    { name: 'Faster', costumes: [['b', button('faster ▶', '#ffd34a')]], x: 40, y: 158, sounds: ['click'] },
    { name: 'Orbit speed', costumes: [['b', button('7.9', '#7ee08a')]], x: 112, y: 158, sounds: ['click'] },
    { name: 'Escape speed', costumes: [['b', button('11.2', '#ff9ad5')]], x: 172, y: 158, sounds: ['click'] },
    { name: 'Newton', lib: 'toon-sam', use: ['idle', 'talk', 'cheer0', 'think'], x: 205, y: -70, size: 40 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "launch speed km/s" to 7.9
    # Earth: GM = 398,600 km³/s², radius R = 6,371 km.
    set "circular speed km/s" to ((round (("sqrt" of (398600 / 6371)) * 100)) / 100)
    set "escape speed km/s" to ((round (("sqrt" of ((2 * 398600) / 6371)) * 100)) / 100)
    show caption "Isaac Newton imagined a cannon on a mountain so tall it pokes above the air. How fast must the ball go to never land?"
    start sound "tune-wonder"
    wait 4 seconds
    # A demonstration: five shots, each faster than the last.
    set "launch speed km/s" to 6.9
    broadcast "fire"
    wait 2.5 seconds
    set "launch speed km/s" to 7.4
    broadcast "fire"
    wait 3 seconds
    set "launch speed km/s" to 7.9
    broadcast "fire"
    wait 4 seconds
    set "launch speed km/s" to 9.4
    broadcast "fire"
    wait 5 seconds
    set "launch speed km/s" to 11.2
    broadcast "fire"
    wait 5 seconds
    show caption "Your turn! LEFT/RIGHT arrows (or the buttons) change the speed and fire. SPACE fires again, C clears the paths."

when "right arrow" key pressed:
    broadcast "faster"
when "left arrow" key pressed:
    broadcast "slower"
when "space" key pressed:
    broadcast "fire"
when "c" key pressed:
    erase all

when I receive "faster":
    if ((launch speed km/s) < 12) then:
        set "launch speed km/s" to ((round (((launch speed km/s) + 0.5) * 10)) / 10)
    broadcast "fire"
when I receive "slower":
    if ((launch speed km/s) > 5) then:
        set "launch speed km/s" to ((round (((launch speed km/s) - 0.5) * 10)) / 10)
    broadcast "fire"
`,
    Ball: `
when flag clicked:
    hide
    erase all

when I receive "fire":
    set "flying" to 0
    start sound "explosion"
    # The time unit: how long a skimming orbit takes to go one Earth radius, in seconds.
    set "tau" to (6371 / ("sqrt" of (398600 / 6371)))
    set "u" to ((launch speed km/s) / ("sqrt" of (398600 / 6371)))
    # Fired sideways from the mountain top, 100 km up.
    set "px" to (-6471 / 6371)
    set "py" to 0
    set "vx" to 0
    set "vy" to (u)
    set "t" to 0
    set "flight minutes" to 0
    # Energy per kilogram: moving (v²/2) plus height (-GM/r). Below zero, gravity wins in the end.
    set "energy" to ((((u) * (u)) / 2) - (6371 / 6471))
    if ((energy) < 0) then:
        set "a" to (-1 / (2 * (energy)))
        # Kepler's third law: one lap takes 2π √(a³/GM).
        set "lap minutes" to (round (((6.28319 * ((a) * ("sqrt" of (a)))) * (tau)) / 60))
        if (((2 * (a)) - (6471 / 6371)) < 1) then:
            set "outcome" to "falls back"
        else:
            set "outcome" to "orbits"
    else:
        set "lap minutes" to 0
        set "outcome" to "escapes"
    go to x: (${EARTH.x} + (${EARTH.s} * (px))) y: (${EARTH.y} + (${EARTH.s} * (py)))
    # Each speed draws its path in its own colour.
    set pen color to "#ff0000"
    set pen "color" to (((launch speed km/s) - 5) * 14)
    set pen size to 3
    show
    pen down
    set "flying" to 1
    repeat until ((flying) = 0):
${CANNON_STEP}${CANNON_STEP}${CANNON_STEP}${CANNON_STEP}${CANNON_STEP}${CANNON_STEP}
        change "t" by 0.12
        set "flight minutes" to (round (((t) * (tau)) / 60))
        set "sx" to (${EARTH.x} + (${EARTH.s} * (px)))
        set "sy" to (${EARTH.y} + (${EARTH.s} * (py)))
        if ((r) < 1) then:
            set "flying" to 0
            broadcast "landed"
        else:
            if ((((sx) > 236) or ((sx) < -236)) or (((sy) > 176) or ((sy) < -176))) then:
                set "flying" to 0
                broadcast "off screen"
            else:
                go to x: (sx) y: (sy)

when I receive "landed":
    pen up
    start sound "hit"
    # How far round the Earth it went: the angle from where it started.
    set "angle" to ("acos" of ((0 - (px)) / (r)))
    if ((py) < 0) then:
        set "angle" to (360 - (angle))
    set "distance km" to ((round ((((angle) / 360) * (6.28319 * 6371)) / 100)) * 100)
    show caption (join (join (join "Too slow: it lands after " (flight minutes)) " minutes, about ") (join (distance km) " km away, part of the way round the Earth."))

when I receive "off screen":
    pen up
    hide
    if ((outcome) = "escapes") then:
        start sound "win"
        show caption "It ESCAPES! From about 11.2 km/s up it has the energy to climb away from Earth for ever, as space probes to other planets do."
    else:
        show caption (join (join "Off the screen, but not free: gravity turns it round and it comes back after about " (round ((lap minutes) / 60))) " hours.")
`,
    Newton: `
when flag clicked:
    switch costume to "talk"
    say "Gravity pulls the ball down. But Earth's surface curves away beneath it..." for 4 seconds
    switch costume to "idle"

when I receive "fire":
    wait 0.5 seconds
    if ((outcome) = "orbits") then:
        switch costume to "cheer0"
        if ((lap minutes) < 120) then:
            show caption (join (join (join "An ORBIT at " (launch speed km/s)) " km/s: it falls all the time but keeps missing the ground! One lap takes about ") (join (lap minutes) " minutes."))
        else:
            show caption (join (join (join "A stretched orbit, an ELLIPSE, at " (launch speed km/s)) " km/s. The higher it climbs, the slower it goes. One lap: about ") (join (round ((lap minutes) / 60)) " hours."))
        say "It is falling round the Earth!" for 3 seconds
    if ((outcome) = "falls back") then:
        switch costume to "think"
        say "Faster! Press the right arrow." for 3 seconds
    if ((outcome) = "escapes") then:
        switch costume to "cheer0"
        say "Goodbye, cannonball!" for 3 seconds
    switch costume to "idle"
`,
    Slower: `
when this sprite clicked:
    start sound "click"
    broadcast "slower"
`,
    Faster: `
when this sprite clicked:
    start sound "click"
    broadcast "faster"
`,
    'Orbit speed': `
when this sprite clicked:
    start sound "click"
    set "launch speed km/s" to 7.9
    broadcast "fire"
`,
    'Escape speed': `
when this sprite clicked:
    start sound "click"
    set "launch speed km/s" to 11.2
    broadcast "fire"
`,
  },
  picture: [[640]],
  check: [{ frames: 300 }, { expect: { 'circular speed km/s': 7.91, 'escape speed km/s': 11.19, outcome: 'orbits', 'lap minutes': 88 } },
    { frames: 460 }, { expect: { 'launch speed km/s': 11.2, outcome: 'escapes', flying: 0 } },
    { click: 'Orbit speed' }, { press: 'right arrow' }, { press: 'right arrow' }, { press: 'right arrow' }, { press: 'right arrow' }, { press: 'right arrow' }, { frames: 60 },
    { expect: { 'launch speed km/s': 10.4, outcome: 'orbits', 'lap minutes': 716 } },
    { click: 'Orbit speed' }, { press: 'left arrow' }, { press: 'left arrow' }, { frames: 100 }, { expect: { 'launch speed km/s': 6.9, outcome: 'falls back', flying: 0, 'distance km': 2000 } }],
};

// ==================================================================================================
// 2. CARRYING CAPACITY: THE S-CURVE (Life Science, 9-12)
// ==================================================================================================

// The graph: years 0..30 across, population 0..700 up.
const HERD = { x0: -60, sx: 9.5, y0: -62, sy: 0.225 };
const herdX = (t) => HERD.x0 + t * HERD.sx;
const herdY = (n) => HERD.y0 + n * HERD.sy;

function herdBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#8fd3ff', '#d8f3ff', 0, PY(108));
  // Hills and the meadow where the herd grazes.
  ctx.fillStyle = '#7cc26a';
  ctx.beginPath(); ctx.moveTo(0, PY(130)); ctx.quadraticCurveTo(240, PY(160), 480, PY(132)); ctx.quadraticCurveTo(720, PY(110), 960, PY(140)); ctx.lineTo(960, PY(108)); ctx.lineTo(0, PY(108)); ctx.fill();
  gradient(ctx, w, h, '#5fae4a', '#4a9a3a', PY(125), PY(108));
  ctx.fillStyle = '#4a9a3a'; ctx.fillRect(0, PY(126), w, PY(108) - PY(126));
  const rnd = seeded(8);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = ['#ffe14a', '#ffffff', '#ff9ad5'][i % 3];
    ctx.beginPath(); ctx.arc(rnd() * w, PY(110 + rnd() * 14), 3, 0, Math.PI * 2); ctx.fill();
  }
  // The lower half: a field notebook.
  ctx.fillStyle = '#f4ecd8'; ctx.fillRect(0, PY(108), w, h);
  ctx.fillStyle = '#3e7a35'; ctx.fillRect(0, PY(108), w, 6);
  panel(ctx, -95, -80, 232, 104, '#fffdf6', INK, 4, 14);
  // Grid: every 100 animals and every 5 years.
  for (let n = 0; n <= 700; n += 100) {
    ctx.strokeStyle = n ? 'rgba(30,42,58,0.15)' : INK; ctx.lineWidth = n ? 2 : 4;
    ctx.beginPath(); ctx.moveTo(PX(herdX(0)), PY(herdY(n))); ctx.lineTo(PX(herdX(30)), PY(herdY(n))); ctx.stroke();
    text(ctx, String(n), PX(herdX(0)) - 8, PY(herdY(n)), { px: 15, align: 'right', weight: 600 });
  }
  for (let t = 0; t <= 30; t += 5) {
    ctx.strokeStyle = t ? 'rgba(30,42,58,0.15)' : INK; ctx.lineWidth = t ? 2 : 4;
    ctx.beginPath(); ctx.moveTo(PX(herdX(t)), PY(herdY(0))); ctx.lineTo(PX(herdX(t)), PY(herdY(700))); ctx.stroke();
    text(ctx, String(t), PX(herdX(t)), PY(herdY(0)) + 14, { px: 15, weight: 600 });
  }
  text(ctx, 'years →', PX(herdX(30)), PY(-77), { px: 14, align: 'right', weight: 600 });
  // The key.
  ctx.fillStyle = '#ff4d4d'; ctx.fillRect(PX(-50), PY(97), 26, 7);
  text(ctx, 'no limits (exponential)', PX(-50) + 34, PY(97) + 4, { px: 15, align: 'left' });
  ctx.fillStyle = '#2e9e44'; ctx.fillRect(PX(90), PY(97), 26, 7);
  text(ctx, 'with limits (logistic)', PX(90) + 34, PY(97) + 4, { px: 15, align: 'left' });
}

const carryingCapacity = {
  id: 'carrying-capacity', title: 'Carrying Capacity: The S-Curve', kind: 'Simulation', grades: [9, 12], subject: 'Life Science',
  blurb: 'Ten deer arrive on an island. Watch the herd grow, then level off when food runs short. Change the food and the birth rate.',
  learn: 'Exponential growth (a J-curve) against logistic growth, dN = rN(1 − N/K): limiting factors make a population level off at the carrying capacity K, and it grows fastest at about half of K.',
  backdrops: [{ name: 'Island', paint: herdBackdrop }],
  variables: { year: 0, population: 10, 'no limits': 10, 'K': 400, 'r': 0.5, N: 10, E: 10, dN: 0, best: 0, 'fastest at': 0, peak: 0, lx: 0, ln: 0, le: 0, score: 0, running: 0 },
  monitors: [['year', 'normal', 8, 80], ['population', 'normal', 8, 106], ['no limits', 'normal', 8, 132], ['K', 'normal', 8, 158], ['r', 'normal', 8, 184]],
  sounds: ['tune-playful', 'win'],
  sprites: [
    { name: 'Deer', costumes: [['deer', emoji('🦌', 60)]], x: 0, y: 140, size: 60, visible: false, rotationStyle: 'left-right', variables: { idx: 0 } },
    { name: 'Plotter', costumes: [['dot', circle(3, INK, null)]], x: herdX(0), y: herdY(10), visible: false },
    { name: 'Food', costumes: [['b', button('🌿 food (K)', '#c8f2a0')]], x: -178, y: -45, sounds: ['click'] },
    { name: 'Births', costumes: [['b', button('🍼 births (r)', '#ffd6e8')]], x: -178, y: -75, sounds: ['click'] },
    { name: 'Ranger', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: 205, y: 140, size: 34 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "K" to 400
    set "r" to 0.5
    start sound "tune-playful"
    broadcast "run"

when "space" key pressed:
    broadcast "run"

when I receive "run":
    set "running" to 1
    set "year" to 0
    set "N" to 10
    set "E" to 10
    set "population" to 10
    set "no limits" to 10
    set "best" to 0
    set "peak" to 10
    show caption (join (join "Ten deer reach an island with food for about " (K)) ". Red: if nothing ran out. Green: real life.")
    broadcast "grow" and wait
    set "running" to 0
    if ((peak) > ((K) + 5)) then:
        show caption (join (join "Fast breeders OVERSHOOT: they pass K, food runs short, and the herd swings back. It settles at K = " (K)) ".")
    else:
        show caption (join (join (join "An S-curve, levelling off at the CARRYING CAPACITY K = " (K)) ". Fastest growth: at about ") (join (fastest at) ", near K/2."))
    wait 6 seconds
    show caption "Click FOOD or BIRTHS to change K or r. Food, water, space, disease and predators all limit a population. Q: quiz."

when "q" key pressed:
    set "score" to 0
    ask "K is 400. At about what population does the herd grow FASTEST?" and wait
    if (((answer) contains "200" ?) or ((answer) contains "half" ?)) then:
        change "score" by 1
        show caption "Yes: about K/2 = 200. There are many parents AND still plenty of food."
    else:
        show caption "About 200, half of K: many parents and still plenty of food."
    ask "With no limits, 10 deer grow by 50% a year. How many after 2 years?" and wait
    if (((answer) contains "22" ?) or ((answer) contains "23" ?)) then:
        change "score" by 1
        show caption "Right: 10 x 1.5 x 1.5 = 22.5. Multiplying every year is exponential growth."
    else:
        show caption "10 x 1.5 = 15, then 15 x 1.5 = 22.5. Exponential growth multiplies."
    ask "The herd has reached K. Births and deaths each year are now...?" and wait
    if ((((answer) contains "equal" ?) or ((answer) contains "same" ?)) or ((answer) contains "balance" ?)) then:
        change "score" by 1
        show caption "Yes, equal (balanced): the population stops growing."
    else:
        show caption "Equal: as many die as are born, so the number stays at K."
    if ((score) = 3) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3!")
`,
    Plotter: `
when flag clicked:
    hide

when I receive "grow":
    erase all
    # The carrying capacity, dashed.
    pen up
    set pen size to 2
    set pen color to "#8a7a5a"
    go to x: ${herdX(0)} y: (${HERD.y0} + ((K) * ${HERD.sy}))
    repeat 15:
        pen down
        change x by ${HERD.sx}
        pen up
        change x by ${HERD.sx}
    set pen size to 4
    repeat 30:
        # One year: each animal adds r more, times the share of food still free, (1 - N/K).
        set "dN" to (((r) * (N)) * (1 - ((N) / (K))))
        if ((dN) > (best)) then:
            set "best" to (dN)
            set "fastest at" to (round (N))
        set "lx" to (${HERD.x0} + ((year) * ${HERD.sx}))
        set "ln" to (N)
        set "le" to (E)
        change "N" by (dN)
        change "E" by ((r) * (E))
        change "year" by 1
        set "population" to (round (N))
        if ((E) < 1000000) then:
            set "no limits" to (round (E))
        else:
            set "no limits" to "over a million"
        if ((N) > (peak)) then:
            set "peak" to (N)
        if ((le) < 700) then:
            pen up
            go to x: (lx) y: (${HERD.y0} + ((le) * ${HERD.sy}))
            set pen color to "#ff4d4d"
            pen down
            if ((E) < 700) then:
                go to x: ((lx) + ${HERD.sx}) y: (${HERD.y0} + ((E) * ${HERD.sy}))
            else:
                go to x: ((lx) + ((${HERD.sx} * (700 - (le))) / ((E) - (le)))) y: ${herdY(700)}
            pen up
        go to x: (lx) y: (${HERD.y0} + ((ln) * ${HERD.sy}))
        set pen color to "#2e9e44"
        pen down
        go to x: ((lx) + ${HERD.sx}) y: (${HERD.y0} + ((N) * ${HERD.sy}))
        pen up
        wait 0.15 seconds
`,
    Deer: `
when flag clicked:
    hide
    set "idx" to 0
    repeat 30:
        change "idx" by 1
        create clone of "myself"

when I start as a clone:
    # Each deer on the meadow stands for 20 animals.
    go to x: (pick random -225 to 150) y: (pick random 118 to 160)
    forever:
        if ((population) > (((idx) - 0.5) * 20)) then:
            show
        else:
            hide
        if ((pick random 1 to 40) = 1) then:
            point in direction ((((pick random 0 to 1) * 2) - 1) * 90)
            glide 1 secs to x: ((x position) + (pick random -30 to 30)) y: (pick random 118 to 160)
        wait 0.1 seconds
`,
    Food: `
when this sprite clicked:
    if ((running) = 0) then:
        start sound "click"
        change "K" by 200
        if ((K) > 600) then:
            set "K" to 200
        broadcast "run"
`,
    Births: `
when this sprite clicked:
    if ((running) = 0) then:
        start sound "click"
        if ((r) = 1.8) then:
            set "r" to 0.3
        else:
            if ((r) = 0.8) then:
                set "r" to 1.8
            else:
                if ((r) = 0.5) then:
                    set "r" to 0.8
                else:
                    set "r" to 0.5
        broadcast "run"
`,
    Ranger: `
when flag clicked:
    switch costume to "talk"
    say "Each deer up here stands for 20." for 4 seconds
    switch costume to "idle"

when I receive "run":
    wait 4 seconds
    switch costume to "think"
    say "Plenty of food at first..." for 2 seconds
    wait until ((running) = 0)
    switch costume to "cheer0"
    say "Now births = deaths." for 3 seconds
    switch costume to "idle"
`,
  },
  picture: [[300]],
  check: [{ frames: 330 }, { expect: { year: 30, population: 400, 'fastest at': 178, 'no limits': 'over a million' } },
    { click: 'Births' }, { frames: 300 }, { click: 'Births' }, { frames: 300 }, { expect: { 'r': 1.8, population: 400 } },
    { click: 'Food' }, { frames: 300 }, { expect: { 'K': 600, population: 600 } },
    { press: 'q' }, { frames: 10 }, { answer: '200' }, { frames: 10 }, { answer: '22.5' }, { frames: 10 }, { answer: 'equal' }, { frames: 10 }, { expect: { score: 3 } }],
};

// ==================================================================================================
// 3. THE PHOTOELECTRIC EFFECT (Physics & Chemistry, 10-12)
// ==================================================================================================

// Wavelengths the lamp can make, in nm, with the colour each one looks.
const LIGHTS = [[250, 'uv'], [300, 'uv'], [350, 'uv'], [400, 'violet'], [450, 'blue'], [500, 'cyan'], [550, 'green'], [600, 'orange'], [650, 'red'], [700, 'deepred']];
const LIGHT_FILL = { uv: '#c58cff', violet: '#8b3dff', blue: '#2f6bff', cyan: '#12c2b0', green: '#6fd23a', orange: '#ff9a1f', red: '#ff3b2f', deepred: '#c4121a' };
const specX = (nm) => -70 + (nm - 250) * 0.4;   // the spectrum strip along the top

function photoBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#17213a', '#2b3a5c');
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  // The glass vacuum tube.
  ctx.fillStyle = 'rgba(190,230,255,0.12)'; ctx.strokeStyle = 'rgba(200,235,255,0.7)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(PX(-110), PY(48), PX(215) - PX(-110), PY(-100) - PY(48), 60); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(PX(-90), PY(40), 300, 10, 5); ctx.fill();
  text(ctx, 'VACUUM', PX(52), PY(-90), { px: 15, fill: 'rgba(220,240,255,0.7)' });
  // The sodium plate (emitter) and the collector.
  const metal = ctx.createLinearGradient(PX(-70), 0, PX(-50), 0);
  metal.addColorStop(0, '#9aa3b0'); metal.addColorStop(0.6, '#e6ebf2'); metal.addColorStop(1, '#b8c0cc');
  ctx.fillStyle = metal; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(PX(-70), PY(25), PX(-50) - PX(-70), PY(-85) - PY(25), 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c98a3e';
  ctx.beginPath(); ctx.roundRect(PX(168), PY(25), PX(184) - PX(168), PY(-85) - PY(25), 6); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(PX(-60), PY(-30)); ctx.rotate(-Math.PI / 2);
  text(ctx, 'SODIUM', 0, 0, { px: 18 }); ctx.restore();
  ctx.save(); ctx.translate(PX(176), PY(-30)); ctx.rotate(-Math.PI / 2);
  text(ctx, 'COLLECTOR', 0, 0, { px: 15, fill: '#ffffff' }); ctx.restore();
  text(ctx, 'sodium metal:', PX(-172), PY(-22), { px: 16, fill: '#ffe14a' });
  text(ctx, 'work function', PX(-172), PY(-36), { px: 16, fill: '#ffe14a' });
  text(ctx, 'about 2.3 eV', PX(-172), PY(-50), { px: 16, fill: '#ffe14a' });
  // The spectrum strip: ultraviolet on the left, red on the right.
  for (let nm = 250; nm < 700; nm += 2) {
    const c = nm < 380 ? '#5a3a8a' : `hsl(${Math.max(0, 270 - (nm - 380) * 0.84)}, 95%, 55%)`;
    ctx.fillStyle = c; ctx.fillRect(PX(specX(nm)), PY(170), 2 * 0.8 + 0.5, 18);
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(PX(specX(250)), PY(170), PX(specX(700)) - PX(specX(250)), 18);
  for (const nm of [300, 400, 500, 600, 700]) text(ctx, String(nm), PX(specX(nm)), PY(150), { px: 13, fill: '#ffffff', weight: 600 });
  text(ctx, 'UV', PX(specX(270)), PY(150), { px: 13, fill: '#c58cff' });
  // The threshold: 1240 / 2.3 is about 539 nm.
  ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(PX(specX(539)), PY(175)); ctx.lineTo(PX(specX(539)), PY(140)); ctx.stroke(); ctx.setLineDash([]);
  text(ctx, 'threshold', PX(specX(539)), PY(136), { px: 12, fill: '#ffe14a' });
}

function lampPicture(fill) {
  return paint(110, 90, (ctx) => {
    ctx.save(); ctx.translate(55, 45); ctx.rotate(-1.1);
    ctx.fillStyle = '#5a6270'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-34, -18, 52, 36, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.ellipse(22, 0, 12, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  });
}

function photonPicture(fill) {
  return paint(44, 44, (ctx) => {
    const g = ctx.createRadialGradient(22, 22, 2, 22, 22, 20);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, fill); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(22, 22, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = fill; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 4; x <= 40; x += 1) ctx.lineTo(x, 22 + Math.sin((x - 4) / 3) * 7);
    ctx.stroke();
  });
}

function electronPicture() {
  return paint(30, 30, (ctx) => {
    ctx.fillStyle = '#7ef0ff'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(15, 15, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.fillRect(9, 13, 12, 4);
  });
}

const LIGHT_NAMES = ['uv', 'violet', 'blue', 'cyan', 'green', 'orange', 'red', 'deepred'];
const costumeByWavelength = (indent) => LIGHTS.map(([nm, c]) => `${indent}if ((wavelength nm) = ${nm}) then:\n${indent}    switch costume to "${c}"`).join('\n');

const photoelectric = {
  id: 'photoelectric-effect', title: 'The Photoelectric Effect', kind: 'Simulation', grades: [10, 12], subject: 'Physics & Chemistry',
  blurb: 'Shine light on sodium metal. Bright red light frees no electrons at all, yet dim violet light does. Find out why.',
  learn: 'Light arrives in packets (photons) of energy E = hc/λ, about 1240/λ eV for λ in nm. An electron escapes only if one photon beats the metal\'s work function; brighter light means more photons, not more energy each (Einstein, 1905).',
  backdrops: [{ name: 'Lab', paint: photoBackdrop }],
  variables: { 'wavelength nm': 650, brightness: 5, 'photon energy eV': 0, 'electron energy eV': 0, 'electron speed km/s': 0, 'electrons out': 0, score: 0 },
  monitors: [['wavelength nm', 'normal', 8, 8], ['brightness', 'normal', 8, 36], ['photon energy eV', 'normal', 8, 64], ['electron energy eV', 'normal', 8, 92], ['electron speed km/s', 'normal', 8, 120], ['electrons out', 'normal', 8, 148]],
  sounds: ['win', 'tune-wonder'],
  sprites: [
    { name: 'Lamp', costumes: LIGHT_NAMES.map((c) => [c, lampPicture(LIGHT_FILL[c])]), x: 22, y: 110, size: 90 },
    { name: 'Photon', costumes: [...LIGHT_NAMES.map((c) => [c, photonPicture(LIGHT_FILL[c])]), ['electron', electronPicture()]], x: 8, y: 92, size: 100, visible: false, variables: { clone: 0 } },
    { name: 'Marker', costumes: [['arrow', paint(22, 16, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(11, 14); ctx.lineTo(2, 2); ctx.lineTo(20, 2); ctx.closePath(); ctx.fill(); ctx.stroke(); })]], x: specX(650), y: 175 },
    { name: 'Shorter', costumes: [['b', button('◀ shorter λ', '#c9b0ff')]], x: 188, y: 160, sounds: ['click'] },
    { name: 'Longer', costumes: [['b', button('longer λ ▶', '#ffb0a8')]], x: 188, y: 131, sounds: ['click'] },
    { name: 'Brighter', costumes: [['b', button('brighter +', '#ffe14a')]], x: 188, y: 102, sounds: ['click'] },
    { name: 'Dimmer', costumes: [['b', button('dimmer −', '#d9d2c3')]], x: 188, y: 73, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    start sound "tune-wonder"
    set "brightness" to 5
    set "wavelength nm" to 650
    broadcast "new light"
    show caption "Very BRIGHT red light shines on sodium metal. Old physics said: bright enough light will shake electrons loose. Watch..."
    wait 6 seconds
    show caption "Not one electron! Now try DIM violet light..."
    wait 2 seconds
    set "brightness" to 2
    set "wavelength nm" to 400
    broadcast "new light"
    wait 7 seconds
    show caption "Change the wavelength and brightness with the buttons or the arrow keys. Which one decides IF electrons escape? Q: quiz."

when "left arrow" key pressed:
    broadcast "shorter"
when "right arrow" key pressed:
    broadcast "longer"
when "up arrow" key pressed:
    broadcast "brighter"
when "down arrow" key pressed:
    broadcast "dimmer"

when I receive "shorter":
    if ((wavelength nm) > 250) then:
        change "wavelength nm" by -50
        broadcast "new light"
when I receive "longer":
    if ((wavelength nm) < 700) then:
        change "wavelength nm" by 50
        broadcast "new light"
when I receive "brighter":
    if ((brightness) < 5) then:
        change "brightness" by 1
        show caption "BRIGHTER light: more photons each second, so MORE electrons. But each one has exactly the same energy as before!"
when I receive "dimmer":
    if ((brightness) > 1) then:
        change "brightness" by -1
        show caption "DIMMER light: fewer photons, fewer electrons. Their energy does not change."

when I receive "new light":
    set "electrons out" to 0
    # A photon's energy E = h c / wavelength. With E in eV and the wavelength in nm, hc is about 1240.
    set "photon energy eV" to ((round ((1240 / (wavelength nm)) * 100)) / 100)
    if ((1240 / (wavelength nm)) > 2.3) then:
        # What is left after paying the work function becomes the electron's energy of motion.
        set "electron energy eV" to ((round (((1240 / (wavelength nm)) - 2.3) * 100)) / 100)
        # From E = ½mv²: v = √(2E/m), which is about 593 km/s for each √eV.
        set "electron speed km/s" to (round (593 * ("sqrt" of ((1240 / (wavelength nm)) - 2.3))))
        show caption (join (join (join (wavelength nm) " nm photons carry ") (photon energy eV)) (join " eV, over sodium's 2.3 eV: each frees an electron with up to " (join (electron energy eV) " eV to spare.")))
    else:
        set "electron energy eV" to 0
        set "electron speed km/s" to 0
        show caption (join (join (join (wavelength nm) " nm photons carry only ") (photon energy eV)) " eV, less than 2.3 eV. NO electrons, however bright the light!")

when "q" key pressed:
    set "score" to 0
    ask "Ultraviolet light of 248 nm: how much energy does one photon carry, in eV? (1240 / wavelength)" and wait
    if ((answer) = 5) then:
        change "score" by 1
        show caption "Yes: 1240 / 248 = 5 eV."
    else:
        show caption "1240 / 248 = 5 eV."
    ask "That 5 eV photon hits sodium (work function 2.3 eV). The electron's energy, in eV?" and wait
    if ((answer) = 2.7) then:
        change "score" by 1
        show caption "Right: 5 - 2.3 = 2.7 eV of energy of motion."
    else:
        show caption "5 - 2.3 = 2.7 eV: the photon's energy minus the work function."
    ask "Will much BRIGHTER red light (650 nm) free electrons from sodium? (yes or no)" and wait
    if ((answer) contains "no" ?) then:
        change "score" by 1
        show caption "No! Each red photon has only 1.91 eV. More of them does not help: one photon, one electron."
    else:
        show caption "No: each red photon has only 1.91 eV, too little. More photons do not add up."
    if ((score) = 3) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3! Einstein won the 1921 Nobel Prize in Physics for explaining this.")
`,
    Lamp: `
when flag clicked:
    forever:
        create clone of "Photon"
        # Brightness is how many photons come each second, not how strong each one is.
        wait (0.5 / (brightness)) seconds

when I receive "new light":
${costumeByWavelength('    ')}
`,
    Photon: `
when flag clicked:
    hide
    set "clone" to 0

when I start as a clone:
    set "clone" to 1
${costumeByWavelength('    ')}
    go to x: 8 y: 92
    show
    glide 0.45 secs to x: -48 y: (pick random -70 to 10)
    if ((1240 / (wavelength nm)) > 2.3) then:
        # One photon frees one electron, which flies at a speed set by its energy.
        switch costume to "electron"
        point in direction (pick random 80 to 100)
        repeat until ((x position) > 162):
            move (2 + (7 * ("sqrt" of (electron energy eV)))) steps
        change "electrons out" by 1
    else:
        # Too little energy: the metal just warms up a tiny bit.
        repeat 5:
            change "ghost" effect by 20
    delete this clone

when I receive "new light":
    if ((clone) = 1) then:
        delete this clone
`,
    Marker: `
when flag clicked:
    go to x: ${specX(650)} y: 175

when I receive "new light":
    glide 0.3 secs to x: (${specX(250)} + (((wavelength nm) - 250) * 0.4)) y: 175
`,
    Shorter: `
when this sprite clicked:
    start sound "click"
    broadcast "shorter"
`,
    Longer: `
when this sprite clicked:
    start sound "click"
    broadcast "longer"
`,
    Brighter: `
when this sprite clicked:
    start sound "click"
    broadcast "brighter"
`,
    Dimmer: `
when this sprite clicked:
    start sound "click"
    broadcast "dimmer"
`,
  },
  picture: [[330]],
  check: [{ frames: 150 }, { expect: { 'wavelength nm': 650, 'photon energy eV': 1.91, 'electron energy eV': 0, 'electrons out': 0 } },
    { frames: 150 }, { expect: { 'wavelength nm': 400, 'photon energy eV': 3.1, 'electron energy eV': 0.8, 'electron speed km/s': 530 } },
    { press: 'left arrow' }, { press: 'left arrow' }, { press: 'left arrow' }, { click: 'Brighter' }, { frames: 60 },
    { expect: { 'wavelength nm': 250, 'photon energy eV': 4.96, 'electron energy eV': 2.66, 'electron speed km/s': 967, brightness: 3 } },
    { click: 'Longer' }, { click: 'Longer' }, { click: 'Longer' }, { click: 'Longer' }, { click: 'Longer' }, { click: 'Longer' }, { frames: 90 }, { expect: { 'wavelength nm': 550, 'electrons out': 0 } },
    { frames: 200 },
    { press: 'q' }, { frames: 10 }, { answer: '5' }, { frames: 10 }, { answer: '2.7' }, { frames: 10 }, { answer: 'no' }, { frames: 10 }, { expect: { score: 3 } }],
};

// ==================================================================================================
// 4. LIMITING REACTANT: MAKING WATER (Physics & Chemistry, 9-11)
// ==================================================================================================

const RX = {
  h: { x: [-205, -173, -141], y0: 22, dy: -26 },   // the hydrogen grid in the reactant box
  o: { x: [-100, -66, -32], y0: 22, dy: -26 },     // the oxygen grid
  w: { x: [44, 90, 136, 182], y0: -12, dy: -30 },  // the water grid in the product box
};

// One molecule: atoms as [dx, dy, r, fill], drawn at twice stage scale.
function moleculePicture(atoms, w, h) {
  return paint(w, h, (ctx) => {
    for (const [dx, dy, r, fill] of atoms) {
      const g = ctx.createRadialGradient(w / 2 + dx - r / 3, h / 2 + dy - r / 3, 2, w / 2 + dx, h / 2 + dy, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, fill);
      ctx.fillStyle = g; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(w / 2 + dx, h / 2 + dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  });
}
const H2_ATOMS = [[-9, 0, 11, '#dfe6ee'], [9, 0, 11, '#dfe6ee']];
const O2_ATOMS = [[-12, 0, 15, '#ff5a4a'], [12, 0, 15, '#ff5a4a']];
const H2O_ATOMS = [[-15, 10, 10, '#dfe6ee'], [15, 10, 10, '#dfe6ee'], [0, -2, 16, '#ff5a4a']];

// A formula with real subscripts, such as [['H', '2'], ['O', '']].
function formula(ctx, parts, x, y, px, fill = INK) {
  ctx.font = `700 ${px}px ${FONT}`;
  let width = 0;
  const sub = `700 ${Math.round(px * 0.6)}px ${FONT}`;
  const measure = parts.map(([big, small]) => {
    ctx.font = `700 ${px}px ${FONT}`; const a = ctx.measureText(big).width;
    ctx.font = sub; const b = small ? ctx.measureText(small).width : 0;
    width += a + b; return [a, b];
  });
  let cx = x - width / 2;
  ctx.fillStyle = fill; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  parts.forEach(([big, small], i) => {
    ctx.font = `700 ${px}px ${FONT}`; ctx.fillText(big, cx, y); cx += measure[i][0];
    if (small) { ctx.font = sub; ctx.fillText(small, cx, y + px * 0.3); cx += measure[i][1]; }
  });
}

function reactionBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#e9f4ff', '#cfe3f7');
  ctx.strokeStyle = 'rgba(30,60,90,0.06)'; ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  // The equation, balanced.
  panel(ctx, -232, 134, 120, 176, '#ffffff', INK, 4, 20);
  formula(ctx, [['2 H', '2'], [' + O', '2'], ['  →  2 H', '2'], ['O', '']], PX(-56), PY(155), 34);
  panel(ctx, -232, -98, -8, 128, 'rgba(255,255,255,0.75)', '#3a6ea5', 5, 18);
  panel(ctx, 8, -98, 232, 128, 'rgba(255,255,255,0.75)', '#3aa55a', 5, 18);
  text(ctx, 'REACTANTS', PX(-120), PY(117), { px: 22, fill: '#3a6ea5' });
  text(ctx, 'PRODUCTS', PX(120), PY(117), { px: 22, fill: '#2e8a4a' });
  text(ctx, 'hydrogen', PX(-173), PY(37), { px: 15, fill: '#5a6b80' });
  text(ctx, 'oxygen', PX(-66), PY(37), { px: 15, fill: '#5a6b80' });
  ctx.fillStyle = '#ffb02e'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(PX(-14), PY(-4)); ctx.lineTo(PX(14), PY(10)); ctx.lineTo(PX(-14), PY(24)); ctx.closePath(); ctx.fill(); ctx.stroke();
}

const moleculeScript = (who, grid, count, used) => `
when flag clicked:
    hide
    set "clone" to 0

when I receive "setup":
    if ((clone) = 1) then:
        delete this clone
    set "idx" to 0
    repeat ${count}:
        change "idx" by 1
        create clone of "myself"

when I start as a clone:
    set "clone" to 1
    clear graphic effects
    # Row by row, ${grid.x.length} to a row.
    go to x: (${grid.x[0]} + ((((idx) - 1) mod ${grid.x.length}) * ${grid.x[1] - grid.x[0]})) y: (${grid.y0} + (("floor" of (((idx) - 1) / ${grid.x.length})) * ${grid.dy}))
    show
    repeat 3:
        change size by 10
        change size by -10

when I receive "collide":
    if ((clone) = 1) then:
        if ((idx) > ${used}) then:
            # Nothing left to react with: this one is left over.
            repeat 2:
                change size by 15
                wait 0.15 seconds
                change size by -15
                wait 0.15 seconds
        else:
            glide 0.8 secs to x: (pick random -8 to 8) y: (pick random -6 to 22)
            hide
`;

const limitingReactant = {
  id: 'limiting-reactant', title: 'Limiting Reactant: Making Water', kind: 'Simulation', grades: [9, 11], subject: 'Physics & Chemistry',
  blurb: 'Hydrogen and oxygen molecules react to make water, two to one. Choose how many of each and find out which runs out first.',
  learn: 'Stoichiometry: a balanced equation (2 H₂ + O₂ → 2 H₂O) fixes the ratio molecules react in, so the reactant that runs out first, the limiting reactant, decides how much product forms, and the other is left in excess.',
  backdrops: [{ name: 'Lab', paint: reactionBackdrop }],
  variables: { 'H2 molecules': 6, 'O2 molecules': 5, 'H2O made': 0, 'H2 left over': 0, 'O2 left over': 0, limiting: '', reactions: 0, busy: 0, score: 0 },
  monitors: [['H2 molecules', 'normal', 12, 80], ['O2 molecules', 'normal', 12, 108], ['H2O made', 'normal', 252, 74], ['H2 left over', 'normal', 252, 100], ['O2 left over', 'normal', 252, 126], ['limiting', 'normal', 252, 152]],
  sounds: ['tune-chill', 'win'],
  sprites: [
    { name: 'Hydrogen', costumes: [['h2', moleculePicture(H2_ATOMS, 50, 30)]], x: RX.h.x[0], y: RX.h.y0, visible: false, variables: { clone: 0, idx: 0 } },
    { name: 'Oxygen', costumes: [['o2', moleculePicture(O2_ATOMS, 64, 38)]], x: RX.o.x[0], y: RX.o.y0, visible: false, variables: { clone: 0, idx: 0 } },
    { name: 'Water', costumes: [['h2o', moleculePicture(H2O_ATOMS, 60, 50)]], x: RX.w.x[0], y: RX.w.y0, visible: false, variables: { clone: 0, idx: 0 }, sounds: ['pop'] },
    { name: 'More H2', costumes: [['b', button('+', '#ffffff', INK, 22)]], x: -38, y: 88, sounds: ['click'] },
    { name: 'Less H2', costumes: [['b', button('−', '#ffffff', INK, 22)]], x: -72, y: 88, sounds: ['click'] },
    { name: 'More O2', costumes: [['b', button('+', '#ffd2cc', INK, 22)]], x: -38, y: 60, sounds: ['click'] },
    { name: 'Less O2', costumes: [['b', button('−', '#ffd2cc', INK, 22)]], x: -72, y: 60, sounds: ['click'] },
    { name: 'React', costumes: [['b', button('REACT!', '#ffb02e', INK, 26)]], x: 178, y: 155, sounds: ['explosion'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "H2 molecules" to 6
    set "O2 molecules" to 5
    start sound "tune-chill"
    broadcast "setup"
    show caption "Hydrogen and oxygen react to make water. The balanced equation says: every 2 H2 molecules need exactly 1 O2."
    wait 5 seconds
    broadcast "react"

when I receive "setup":
    set "busy" to 0
    set "H2O made" to 0
    set "H2 left over" to 0
    set "O2 left over" to 0
    set "limiting" to ""

when "space" key pressed:
    broadcast "react"

when I receive "react":
    if ((busy) = 0) then:
        set "busy" to 1
        # Whole sets of 2 H2 + 1 O2: as many as the scarcer one allows.
        if (("floor" of ((H2 molecules) / 2)) < (O2 molecules)) then:
            set "reactions" to ("floor" of ((H2 molecules) / 2))
        else:
            set "reactions" to (O2 molecules)
        set "H2O made" to (2 * (reactions))
        set "H2 left over" to ((H2 molecules) - (2 * (reactions)))
        set "O2 left over" to ((O2 molecules) - (reactions))
        if (((O2 left over) = 0) and ((H2 left over) = 0)) then:
            set "limiting" to "neither"
        else:
            if ((O2 left over) = 0) then:
                set "limiting" to "oxygen"
            else:
                set "limiting" to "hydrogen"
        broadcast "collide" and wait
        broadcast "make water" and wait
        if ((limiting) = "neither") then:
            show caption (join (join "A perfect 2 : 1 mix! " (H2O made)) " water molecules and nothing left over: the stoichiometric ratio.")
        else:
            if ((limiting) = "hydrogen") then:
                show caption (join (join "Hydrogen ran out first: it is the LIMITING reactant. " (H2O made)) " H2O formed, and spare oxygen is left in EXCESS.")
            else:
                show caption (join (join "Oxygen ran out first: it is the LIMITING reactant. " (H2O made)) " H2O formed, and spare hydrogen is left in EXCESS.")
        wait 1 seconds
        set "busy" to 2

when "q" key pressed:
    set "score" to 0
    ask "8 H2 molecules and 3 O2 molecules react. How many H2O molecules can form?" and wait
    if ((answer) = 6) then:
        change "score" by 1
        show caption "Yes: 3 O2 can only use 6 of the H2, making 6 H2O."
    else:
        show caption "6: each O2 needs 2 H2, so 3 O2 use 6 H2 and make 6 H2O."
    ask "In that mix, which reactant is the LIMITING one: hydrogen or oxygen?" and wait
    if ((answer) contains "oxy" ?) then:
        change "score" by 1
        show caption "Right: the oxygen runs out, and 2 H2 are left in excess."
    else:
        show caption "Oxygen: it runs out first, and 2 H2 are left over."
    ask "4 g of hydrogen gas is 2 moles of H2. Burnt with plenty of oxygen, how many grams of water? (1 mole of H2O = 18 g)" and wait
    if ((answer) = 36) then:
        change "score" by 1
        show caption "Correct: 2 moles of H2 make 2 moles of H2O, and 2 x 18 g = 36 g."
    else:
        show caption "36 g: 2 moles of H2 make 2 moles of H2O, which is 2 x 18 g."
    if ((score) = 3) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3!")
`,
    Hydrogen: moleculeScript('Hydrogen', RX.h, '(H2 molecules)', '(2 * (reactions))'),
    Oxygen: moleculeScript('Oxygen', RX.o, '(O2 molecules)', '(reactions)'),
    Water: `
when flag clicked:
    hide
    set "clone" to 0

when I receive "setup":
    if ((clone) = 1) then:
        delete this clone

when I receive "make water":
    if ((clone) = 0) then:
        set "idx" to 0
        repeat (H2O made):
            change "idx" by 1
            create clone of "myself"
            start sound "pop"
            wait 0.12 seconds

when I start as a clone:
    set "clone" to 1
    go to x: 0 y: 8
    show
    glide 0.3 secs to x: (${RX.w.x[0]} + ((((idx) - 1) mod 4) * ${RX.w.x[1] - RX.w.x[0]})) y: (${RX.w.y0} + (("floor" of (((idx) - 1) / 4)) * ${RX.w.dy}))
`,
    'More H2': `
when this sprite clicked:
    if (((busy) = 0) or ((busy) = 2)) then:
        if ((H2 molecules) < 12) then:
            start sound "click"
            change "H2 molecules" by 1
            broadcast "setup"
`,
    'Less H2': `
when this sprite clicked:
    if (((busy) = 0) or ((busy) = 2)) then:
        if ((H2 molecules) > 0) then:
            start sound "click"
            change "H2 molecules" by -1
            broadcast "setup"
`,
    'More O2': `
when this sprite clicked:
    if (((busy) = 0) or ((busy) = 2)) then:
        if ((O2 molecules) < 12) then:
            start sound "click"
            change "O2 molecules" by 1
            broadcast "setup"
`,
    'Less O2': `
when this sprite clicked:
    if (((busy) = 0) or ((busy) = 2)) then:
        if ((O2 molecules) > 0) then:
            start sound "click"
            change "O2 molecules" by -1
            broadcast "setup"
`,
    React: `
when flag clicked:
    forever:
        change size by 4
        wait 0.4 seconds
        change size by -4
        wait 0.4 seconds

when this sprite clicked:
    if ((busy) = 0) then:
        start sound "explosion"
        broadcast "react"
`,
  },
  picture: [[240]],
  check: [{ frames: 260 }, { expect: { 'H2O made': 6, 'H2 left over': 0, 'O2 left over': 2, limiting: 'hydrogen' } },
    { click: 'More H2' }, { click: 'More H2' }, { click: 'More H2' }, { click: 'More H2' }, { click: 'More H2' }, { click: 'More H2' }, { frames: 30 },
    { click: 'React' }, { frames: 120 }, { expect: { 'H2 molecules': 12, 'H2O made': 10, 'H2 left over': 2, 'O2 left over': 0, limiting: 'oxygen' } },
    { click: 'Less O2' }, { frames: 30 }, { click: 'Less H2' }, { click: 'Less H2' }, { click: 'Less H2' }, { click: 'Less H2' }, { frames: 30 }, { press: 'space' }, { frames: 120 },
    { expect: { 'H2 molecules': 8, 'O2 molecules': 4, 'H2O made': 8, limiting: 'neither' } },
    { press: 'q' }, { frames: 10 }, { answer: '6' }, { frames: 10 }, { answer: 'oxygen' }, { frames: 10 }, { answer: '36' }, { frames: 10 }, { expect: { score: 3 } }],
};

// ==================================================================================================
// 5. MONTE CARLO: FIND PI WITH RANDOM DARTS (Math, 9-12)
// ==================================================================================================

// The dartboard: a square from -1 to 1 each way, with the circle of radius 1 inside it.
const MC = { cx: -128, cy: 8, r: 100 };
// One dart: a random point in the square, and is it in the circle (x² + y² < 1)?
const MC_DART = `        set "x" to ((pick random -10000 to 10000) / 10000)
        set "y" to ((pick random -10000 to 10000) / 10000)
        change "darts" by 1
        go to x: (${MC.cx} + ((x) * ${MC.r})) y: (${MC.cy} + ((y) * ${MC.r}))
        if ((((x) * (x)) + ((y) * (y))) < 1) then:
            change "inside" by 1
            set pen color to "#2bd96b"
        else:
            set pen color to "#ff8a1f"
        pen down
        pen up`;
// The graph of the estimate: darts 0..5000 across, the estimate 2.9..3.4 up.
const MCG = { x0: 22, sx: 0.042, y0: -66, lo: 2.9, sy: 200 };

function dartBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#2a1f4a', '#4a2f6a');
  const rnd = seeded(31);
  for (let i = 0; i < 60; i++) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, rnd() * 30 + 5, 0, Math.PI * 2); ctx.fill(); }
  // The square board and the circle.
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.fillRect(PX(MC.cx - MC.r), PY(MC.cy + MC.r), MC.r * 4, MC.r * 4);
  ctx.strokeRect(PX(MC.cx - MC.r), PY(MC.cy + MC.r), MC.r * 4, MC.r * 4);
  ctx.fillStyle = '#e6f2ff';
  ctx.beginPath(); ctx.arc(PX(MC.cx), PY(MC.cy), MC.r * 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2f6db5'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(30,42,58,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(PX(MC.cx - MC.r), PY(MC.cy)); ctx.lineTo(PX(MC.cx + MC.r), PY(MC.cy));
  ctx.moveTo(PX(MC.cx), PY(MC.cy - MC.r)); ctx.lineTo(PX(MC.cx), PY(MC.cy + MC.r)); ctx.stroke();
  text(ctx, 'square 2 x 2: area 4.  circle of radius 1: area π', PX(MC.cx), PY(MC.cy + MC.r + 12), { px: 15, fill: '#ffffff' });
  // The graph of the estimate.
  panel(ctx, 6, -80, 234, 48, '#fffaf0', INK, 4, 12);
  const gy = (v) => PY(MCG.y0 + (v - MCG.lo) * MCG.sy);
  for (const v of [2.9, 3.0, 3.1, 3.2, 3.3, 3.4]) {
    ctx.strokeStyle = 'rgba(30,42,58,0.15)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(PX(MCG.x0), gy(v)); ctx.lineTo(PX(MCG.x0 + 5000 * MCG.sx), gy(v)); ctx.stroke();
    text(ctx, v.toFixed(1), PX(MCG.x0) - 4, gy(v), { px: 13, align: 'right', weight: 600 });
  }
  ctx.strokeStyle = '#d6336c'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(PX(MCG.x0), gy(Math.PI)); ctx.lineTo(PX(MCG.x0 + 5000 * MCG.sx), gy(Math.PI)); ctx.stroke(); ctx.setLineDash([]);
  text(ctx, 'π = 3.14159...', PX(MCG.x0 + 5000 * MCG.sx) - 4, gy(Math.PI) - 12, { px: 14, fill: '#d6336c', align: 'right' });
  for (const n of [0, 1000, 2000, 3000, 4000, 5000]) text(ctx, String(n), PX(MCG.x0 + n * MCG.sx), PY(MCG.y0) + 13, { px: 12, weight: 600 });
  text(ctx, 'your estimate as the darts add up', PX(120), PY(40), { px: 14, weight: 600 });
}

const monteCarlo = {
  id: 'monte-carlo-pi', title: 'Monte Carlo: Find Pi with Random Darts', kind: 'Simulation', grades: [9, 12], subject: 'Math',
  blurb: 'Throw thousands of random darts at a square with a circle in it. The share that lands in the circle tells you pi.',
  learn: 'The Monte Carlo method: random sampling estimates a quantity. Darts landing in a circle of radius 1 inside a 2 x 2 square land inside with probability π/4, so π ≈ 4 x inside / total, and the error shrinks like 1/√n.',
  backdrops: [{ name: 'Dartboard', paint: dartBackdrop }],
  variables: { darts: 0, inside: 0, 'pi estimate': 0, error: 0, x: 0, y: 0, goal: 1000, score: 0 },
  monitors: [['darts', 'normal', 252, 8], ['inside', 'normal', 252, 34], ['pi estimate', 'normal', 252, 60], ['error', 'normal', 252, 86]],
  sounds: ['tune-upbeat', 'win'],
  sprites: [
    { name: 'Dart', costumes: [['dart', emoji('🎯', 40)]], x: MC.cx, y: MC.cy, size: 60, visible: false },
    { name: 'Grapher', costumes: [['dot', circle(3, INK, null)]], x: MCG.x0, y: MCG.y0, visible: false },
    { name: 'Throw', costumes: [['b', button('throw 1,000 more', '#ffd34a')]], x: 172, y: 122, sounds: ['whoosh'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    start sound "tune-upbeat"
    show caption "Throw darts at random. The circle covers π/4 of the square, so π ≈ 4 x (darts inside) / (all darts)."
    broadcast "reset"
    wait 1 seconds
    broadcast "throw"

when "space" key pressed:
    broadcast "throw"
when "r" key pressed:
    broadcast "reset"
    broadcast "throw"

when I receive "reset":
    set "darts" to 0
    set "inside" to 0
    set "pi estimate" to 0
    set "error" to 0
    set "goal" to 0
    erase all

when "q" key pressed:
    set "score" to 0
    ask "The square's area is 4 and the circle's is π. What fraction of darts should land inside? (a decimal)" and wait
    if (((answer) contains "0.78" ?) or ((answer) contains "0.79" ?)) then:
        change "score" by 1
        show caption "Yes: π/4 is about 0.785, so about 785 darts in every 1,000."
    else:
        show caption "π/4, about 0.785: so about 785 darts in every 1,000."
    ask "Random errors shrink like 1/√n. To be 10 times more accurate, how many times more darts do you need?" and wait
    if ((answer) = 100) then:
        change "score" by 1
        show caption "Right: 100 times more, since √100 = 10. That is why Monte Carlo needs so many samples."
    else:
        show caption "100 times more darts: √100 = 10."
    if ((score) = 2) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 2!")
`,
    Dart: `
when I receive "throw":
    if ((goal) < 5000) then:
        change "goal" by 1000
        broadcast "plot"
        set pen size to 3
        repeat until ((darts) = (goal)):
            # Five darts each frame.
${times(5, () => MC_DART.replace(/^/gm, '    '))}
            set "pi estimate" to ((round (((4 * (inside)) / (darts)) * 10000)) / 10000)
            set "error" to ((round (("abs" of ((pi estimate) - 3.14159265)) * 10000)) / 10000)
        broadcast "thrown"
`,
    Grapher: `
when I receive "reset":
    erase all
    pen up
    go to x: ${MCG.x0} y: ${MCG.y0}

when I receive "plot":
    set pen color to "#6a3fc8"
    set pen size to 2
    repeat until ((darts) = (goal)):
        # Plot only what fits on the graph.
        if ((((pi estimate) > ${MCG.lo}) and ((pi estimate) < 3.4)) and ((darts) > 20)) then:
            go to x: (${MCG.x0} + ((darts) * ${MCG.sx})) y: (${MCG.y0} + (((pi estimate) - ${MCG.lo}) * ${MCG.sy}))
            pen down
        else:
            pen up
        wait 0 seconds
    pen up
`,
    Throw: `
when this sprite clicked:
    start sound "whoosh"
    broadcast "throw"

when I receive "thrown":
    if ((darts) = 1000) then:
        show caption (join (join "1,000 darts: π is about " (pi estimate)) ". Throw more (button or SPACE): watch the purple line settle.")
    else:
        show caption (join (join (join (darts) " darts: π ≈ ") (pi estimate)) ". 100 times the darts buys only 10 times the accuracy. Q: quiz.")
    if ((darts) = 5000) then:
        hide
`,
  },
  picture: [[150]],
  check: [{ frames: 260 }, { expect: { darts: 1000 } }, { click: 'Throw' }, { frames: 230 }, { expect: { darts: 2000 } },
    { press: 'q' }, { frames: 10 }, { answer: '0.785' }, { frames: 10 }, { answer: '100' }, { frames: 10 }, { expect: { score: 2 } }],
};

// ==================================================================================================
// 6. THE DERIVATIVE: SLOPE OF A CURVE (Math, 11-12)
// ==================================================================================================

// Where each curve sits on the stage: origin and steps per unit.
const PARABOLA = { ox: 0, oy: -64, xs: 70, ys: 25 };
const SINE = { ox: 0, oy: -8, xs: 60, ys: 60 };

function curveBackdrop(f, g, xMin, xMax, ticksX, ticksY, name, fill) {
  return (ctx, w, h) => {
    gradient(ctx, w, h, fill[0], fill[1]);
    const sx = (x) => PX(g.ox + x * g.xs);
    const sy = (y) => PY(g.oy + y * g.ys);
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(30,42,58,0.12)';
    for (let x = -4; x <= 4; x += 0.5) { ctx.beginPath(); ctx.moveTo(sx(x), 0); ctx.lineTo(sx(x), h); ctx.stroke(); }
    for (let y = -10; y <= 12; y += ticksY) { ctx.beginPath(); ctx.moveTo(0, sy(y)); ctx.lineTo(w, sy(y)); ctx.stroke(); }
    ctx.lineWidth = 3; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(0, sy(0)); ctx.lineTo(w, sy(0)); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), h); ctx.stroke();
    for (const x of ticksX) if (x) text(ctx, String(x), sx(x), sy(0) + 14, { px: 14, weight: 600 });
    for (let y = ticksY; y <= 12; y += ticksY) if (sy(y) > 10) text(ctx, String(y), sx(0) - 8, sy(y), { px: 14, align: 'right', weight: 600 });
    for (let y = -ticksY; y >= -10; y -= ticksY) if (sy(y) < h - 10) text(ctx, String(y), sx(0) - 8, sy(y), { px: 14, align: 'right', weight: 600 });
    // The curve itself.
    ctx.lineWidth = 7; ctx.strokeStyle = '#2f6db5'; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = xMin; x <= xMax + 1e-9; x += 0.02) { const X = sx(x), Y = sy(f(x)); if (x === xMin) ctx.moveTo(X, Y); else ctx.lineTo(X, Y); }
    ctx.stroke();
    text(ctx, name, 24, 26, { px: 28, fill: '#2f6db5', align: 'left' });
  };
}

const fOf = (v, out) => `
    if ((function) = "x²") then:
        set "${out}" to ((${v}) * (${v}))
    else:
        set "${out}" to ("sin" of ((${v}) * 57.2957795))`;

const derivative = {
  id: 'derivative-slope', title: 'The Derivative: Slope of a Curve', kind: 'Simulation', grades: [11, 12], subject: 'Math',
  blurb: 'Draw a line through two points on a curve, then slide them together. The slope it settles on is the derivative.',
  learn: 'The derivative as a limit: the slope of a secant, (f(x + h) − f(x)) / h, approaches the slope of the tangent as h shrinks to 0. For f(x) = x² it heads for 2x, and for sin x it heads for cos x.',
  backdrops: [
    { name: 'Parabola', paint: curveBackdrop((x) => x * x, PARABOLA, -2.6, 2.6, [-3, -2, -1, 1, 2, 3], 2, 'f(x) = x²', ['#fff8e6', '#ffe8c2']) },
    { name: 'Sine', paint: curveBackdrop((x) => Math.sin(x), SINE, -3.9, 3.9, [-3, -2, -1, 1, 2, 3], 1, 'f(x) = sin x  (x in radians)', ['#eef8ff', '#d6ecff']) },
  ],
  variables: { function: 'x²', x: 1, h: 1, fx: 0, fxh: 0, 'secant slope': 0, 'true slope': 0, ox: 0, oy: -64, xs: 70, ys: 25, score: 0 },
  monitors: [['x', 'normal', 186, 8], ['h', 'normal', 186, 34], ['secant slope', 'normal', 186, 60], ['true slope', 'normal', 186, 86]],
  sounds: ['tune-chill', 'win'],
  sprites: [
    { name: 'Ruler', costumes: [['dot', circle(3, INK, null)]], x: 0, y: 0, visible: false },
    { name: 'P', costumes: [['p', circle(9, '#2f6db5', INK, 4)]], x: 70, y: -50 },
    { name: 'Q', costumes: [['q', circle(9, '#ff8a1f', INK, 4)]], x: 140, y: 10 },
    { name: 'Left', costumes: [['b', button('◀ x', '#ffffff')]], x: -195, y: -90, sounds: ['click'] },
    { name: 'Right', costumes: [['b', button('x ▶', '#ffffff')]], x: -140, y: -90, sounds: ['click'] },
    { name: 'Shrink', costumes: [['b', button('shrink h', '#ffb02e')]], x: 115, y: -90, sounds: ['click'] },
    { name: 'Switch', costumes: [['b', button('new f(x)', '#9fd3ff')]], x: 192, y: -90, sounds: ['whoosh'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "function" to "x²"
    set "x" to 1
    set "h" to 1
    start sound "tune-chill"
    broadcast "new curve"
    show caption "The orange SECANT line joins two points on the curve, x and x + h. Its slope is (f(x + h) − f(x)) / h."
    wait 4 seconds
    repeat 4:
        broadcast "shrink"
        wait 2.5 seconds
    show caption "As h shrinks toward 0, the secant turns into the green TANGENT. Its slope, the DERIVATIVE, of x² is 2x: here 2."
    wait 6 seconds
    show caption "Your turn: arrows (or ◀ x ▶) move the point, S shrinks h, F swaps the curve. Q: quiz."

when "left arrow" key pressed:
    broadcast "left"
when "right arrow" key pressed:
    broadcast "right"
when "s" key pressed:
    broadcast "shrink"
when "f" key pressed:
    broadcast "switch"

when I receive "left":
    if ((x) > -2) then:
        change "x" by -0.25
        broadcast "draw"
when I receive "right":
    if ((x) < 2) then:
        change "x" by 0.25
        broadcast "draw"
when I receive "shrink":
    # h steps down: 1, 0.5, 0.1, 0.01, 0.001, then back to 1.
    if ((h) = 0.001) then:
        set "h" to 1
    else:
        if ((h) = 1) then:
            set "h" to 0.5
        else:
            set "h" to ((h) / 10)
            if ((h) = 0.05) then:
                set "h" to 0.1
    broadcast "draw" and wait
    show caption (join (join (join "h = " (h)) ": the secant's slope is ") (join (secant slope) (join ". The tangent's slope is " (join (true slope) "."))))
when I receive "switch":
    if ((function) = "x²") then:
        set "function" to "sin x"
    else:
        set "function" to "x²"
    set "x" to 0
    set "h" to 1
    broadcast "new curve"

when I receive "new curve":
    if ((function) = "x²") then:
        switch backdrop to "Parabola"
        set "ox" to ${PARABOLA.ox}
        set "oy" to ${PARABOLA.oy}
        set "xs" to ${PARABOLA.xs}
        set "ys" to ${PARABOLA.ys}
        show caption "f(x) = x². Move x and shrink h: the slopes always head for 2x, so the derivative of x² is 2x."
    else:
        switch backdrop to "Sine"
        set "ox" to ${SINE.ox}
        set "oy" to ${SINE.oy}
        set "xs" to ${SINE.xs}
        set "ys" to ${SINE.ys}
        show caption "f(x) = sin x. Shrink h at x = 0, then move x: the slopes match cos x. The derivative of sin x is cos x!"
    broadcast "draw"

when "q" key pressed:
    set "score" to 0
    ask "f(x) = x². What is the slope of its tangent at x = 3?" and wait
    if ((answer) = 6) then:
        change "score" by 1
        show caption "Yes: the derivative is 2x, and 2 x 3 = 6."
    else:
        show caption "6: the derivative of x² is 2x, and 2 x 3 = 6."
    ask "For f(x) = x², what is the SECANT slope from x = 3 with h = 0.1?" and wait
    if ((answer) = 6.1) then:
        change "score" by 1
        show caption "Right: (3.1² − 3²) / 0.1 = (9.61 − 9) / 0.1 = 6.1, just above 6."
    else:
        show caption "(3.1² − 3²) / 0.1 = 0.61 / 0.1 = 6.1: close to 6, and closer as h shrinks."
    ask "The derivative of sin x is...?" and wait
    if ((answer) contains "cos" ?) then:
        change "score" by 1
        show caption "Correct: cos x. Where sin x peaks, cos x is 0, and the tangent is flat."
    else:
        show caption "cos x: where sin x peaks the tangent is flat, and cos x is 0 there."
    if ((score) = 3) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3! Newton and Leibniz each worked out calculus in the late 1600s.")
`,
    Ruler: `
when I receive "draw":
${fOf('x', 'fx')}
${fOf('(x) + (h)', 'fxh')}
    # The secant's slope: rise over run between the two points.
    set "secant slope" to ((round ((((fxh) - (fx)) / (h)) * 1000)) / 1000)
    # The tangent's slope: the derivative, worked out by calculus.
    if ((function) = "x²") then:
        set "true slope" to (2 * (x))
    else:
        set "true slope" to ((round (("cos" of ((x) * 57.2957795)) * 1000)) / 1000)
    erase all
    pen up
    set pen color to "#2e9e44"
    set pen size to 3
    go to x: ((ox) + (((x) - 1.2) * (xs))) y: ((oy) + (((fx) - (1.2 * (true slope))) * (ys)))
    pen down
    go to x: ((ox) + (((x) + 1.2) * (xs))) y: ((oy) + (((fx) + (1.2 * (true slope))) * (ys)))
    pen up
    set pen color to "#ff8a1f"
    set pen size to 6
    go to x: ((ox) + (((x) - 1) * (xs))) y: ((oy) + (((fx) - (((fxh) - (fx)) / (h))) * (ys)))
    pen down
    go to x: ((ox) + (((x) + 1) * (xs))) y: ((oy) + (((fx) + (((fxh) - (fx)) / (h))) * (ys)))
    pen up
    broadcast "points" and wait
`,
    P: `
when I receive "points":
    go to "front" layer
    go to x: ((ox) + ((x) * (xs))) y: ((oy) + ((fx) * (ys)))
`,
    Q: `
when I receive "points":
    go to "front" layer
    glide 0.3 secs to x: ((ox) + (((x) + (h)) * (xs))) y: ((oy) + ((fxh) * (ys)))
`,
    Left: `
when this sprite clicked:
    start sound "click"
    broadcast "left"
`,
    Right: `
when this sprite clicked:
    start sound "click"
    broadcast "right"
`,
    Shrink: `
when this sprite clicked:
    start sound "click"
    broadcast "shrink"
`,
    Switch: `
when this sprite clicked:
    start sound "whoosh"
    broadcast "switch"
`,
  },
  picture: [[170]],
  check: [{ frames: 100 }, { expect: { 'secant slope': 3, 'true slope': 2 } }, { frames: 300 }, { expect: { h: 0.001, 'secant slope': 2.001, 'true slope': 2 } },
    { press: 'right arrow' }, { press: 'right arrow' }, { frames: 20 }, { expect: { x: 1.5, 'secant slope': 3.001, 'true slope': 3 } },
    { click: 'Switch' }, { frames: 20 }, { click: 'Shrink' }, { click: 'Shrink' }, { click: 'Shrink' }, { click: 'Shrink' }, { frames: 20 },
    { expect: { function: 'sin x', x: 0, h: 0.001, 'secant slope': 1, 'true slope': 1 } },
    { press: 'q' }, { frames: 10 }, { answer: '6' }, { frames: 10 }, { answer: '6.1' }, { frames: 10 }, { answer: 'cos x' }, { frames: 10 }, { expect: { score: 3 } }],
};

// ==================================================================================================
// 7. SUPPLY AND DEMAND: THE LEMONADE MARKET (History & Geography: economics, 9-12)
// ==================================================================================================

// The graph: quantity (cups a day) across, price ($) up, the way economists draw it.
const MKT = { x0: -150, sx: 1.8, y0: -80, sy: 14 };
const mX = (q) => MKT.x0 + q * MKT.sx;
const mY = (p) => MKT.y0 + p * MKT.sy;

function marketBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#fff3b0', '#ffd86b');
  // Lemon slices round the edge.
  const rnd = seeded(12);
  for (let i = 0; i < 14; i++) {
    const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 14;
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  panel(ctx, -178, -97, 150, 100, '#fffdf4', INK, 4, 14);
  for (let p = 0; p <= 12; p += 2) {
    ctx.strokeStyle = p ? 'rgba(30,42,58,0.13)' : INK; ctx.lineWidth = p ? 2 : 4;
    ctx.beginPath(); ctx.moveTo(PX(mX(0)), PY(mY(p))); ctx.lineTo(PX(mX(160)), PY(mY(p))); ctx.stroke();
    text(ctx, `$${p}`, PX(mX(0)) - 6, PY(mY(p)), { px: 14, align: 'right', weight: 600 });
  }
  for (let q = 0; q <= 160; q += 20) {
    ctx.strokeStyle = q ? 'rgba(30,42,58,0.13)' : INK; ctx.lineWidth = q ? 2 : 4;
    ctx.beginPath(); ctx.moveTo(PX(mX(q)), PY(mY(0))); ctx.lineTo(PX(mX(q)), PY(mY(12))); ctx.stroke();
    if (q) text(ctx, String(q), PX(mX(q)), PY(mY(0)) + 12, { px: 13, weight: 600 });
  }
  text(ctx, 'cups of lemonade a day →', PX(mX(160)), PY(-93), { px: 14, align: 'right', weight: 600 });
  text(ctx, 'price per cup', PX(mX(0)) + 8, PY(mY(12)) - 2, { px: 14, align: 'left', weight: 600 });
  text(ctx, 'DEMAND', PX(mX(26)), PY(mY(11.3)), { px: 16, fill: '#2f6db5', align: 'left' });
  text(ctx, 'SUPPLY', PX(mX(112)), PY(mY(11.3)), { px: 16, fill: '#d6336c', align: 'right' });
}

const supplyDemand = {
  id: 'supply-and-demand', title: 'Supply and Demand: The Lemonade Market', kind: 'Simulation', grades: [9, 12], subject: 'History & Geography',
  blurb: 'Set the price of lemonade and see who wants to buy and who wants to sell. Then let the market find its own price, and send in a heat wave.',
  learn: 'How a market sets a price: demand falls and supply rises as the price goes up, a shortage pushes the price up and a surplus pushes it down, until they meet at the equilibrium. Shifting a curve moves that point.',
  backdrops: [{ name: 'Market', paint: marketBackdrop }],
  variables: { price: 3, 'cups wanted': 0, 'cups offered': 0, market: '', 'extra demand': 0, 'supply cut': 0, 'best price': 0, busy: 0, score: 0 },
  monitors: [['price', 'normal', 8, 8], ['cups wanted', 'normal', 104, 8], ['cups offered', 'normal', 8, 36], ['market', 'normal', 136, 36]],
  sounds: ['tune-upbeat', 'win'],
  sprites: [
    { name: 'Chart', costumes: [['dot', circle(3, INK, null)]], x: 0, y: 0, visible: false },
    { name: 'Buyers', costumes: [['b', emoji('🙋', 44)]], x: 0, y: 0, size: 90 },
    { name: 'Sellers', costumes: [['s', emoji('🍋', 44)]], x: 0, y: 0, size: 90 },
    { name: 'Stand owner', lib: 'toon-riley', use: ['idle', 'talk', 'cheer0', 'think', 'hurt'], x: 205, y: 140, size: 34 },
    { name: 'Up', costumes: [['b', button('price ▲', '#ffffff')]], x: 197, y: 92, sounds: ['click'] },
    { name: 'Down', costumes: [['b', button('price ▼', '#ffffff')]], x: 197, y: 62, sounds: ['click'] },
    { name: 'Market', costumes: [['b', button('let the market\nwork', '#7ee08a', INK, 17)]], x: 197, y: 22, sounds: ['coin'] },
    { name: 'Heat wave', costumes: [['b', button('☀ heat wave', '#ffb02e')]], x: 197, y: -18, sounds: ['whoosh'] },
    { name: 'Bad harvest', costumes: [['b', button('bad lemon\nharvest', '#c9e86a', INK, 17)]], x: 197, y: -56, sounds: ['whoosh'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "price" to 3
    set "extra demand" to 0
    set "supply cut" to 0
    start sound "tune-upbeat"
    broadcast "draw"
    show caption "At $3 a cup, buyers want 90 cups but stands offer only 15: a SHORTAGE. What happens next?"
    wait 5 seconds
    broadcast "market"

when "up arrow" key pressed:
    broadcast "up"
when "down arrow" key pressed:
    broadcast "down"
when "space" key pressed:
    broadcast "market"

when I receive "up":
    if (((busy) = 0) and ((price) < 12)) then:
        set "price" to ((round (((price) + 0.5) * 10)) / 10)
        broadcast "draw"
when I receive "down":
    if (((busy) = 0) and ((price) > 0.5)) then:
        set "price" to ((round (((price) - 0.5) * 10)) / 10)
        broadcast "draw"

when I receive "draw":
    # Demand: buyers want fewer cups as the price rises. Supply: sellers offer more.
    set "cups wanted" to ((120 + (extra demand)) - (10 * (price)))
    set "cups offered" to (((15 * (price)) - 30) - (supply cut))
    if ((cups offered) < 0) then:
        set "cups offered" to 0
    if ((cups wanted) < 0) then:
        set "cups wanted" to 0
    if ((cups wanted) > (cups offered)) then:
        set "market" to "shortage"
    else:
        if ((cups wanted) < (cups offered)) then:
            set "market" to "surplus"
        else:
            set "market" to "balanced"
    broadcast "chart" and wait

when I receive "market":
    if ((busy) = 0) then:
        set "busy" to 1
        show caption "Shortage: buyers bid the price UP. Surplus: sellers cut it DOWN. Each step closes the gap..."
        repeat until ((market) = "balanced"):
            if ((market) = "shortage") then:
                set "price" to ((round (((price) + 0.1) * 10)) / 10)
            else:
                set "price" to ((round (((price) - 0.1) * 10)) / 10)
            broadcast "draw" and wait
            wait 0.05 seconds
        # Check by algebra: where 120 + extra demand - 10P = 15P - 30 - supply cut.
        set "best price" to ((((120 + (extra demand)) + 30) + (supply cut)) / 25)
        start sound "win"
        show caption (join (join (join "EQUILIBRIUM: $" (price)) (join " a cup, " (cups wanted))) (join " cups a day. Algebra agrees: supply = demand at $" (join (best price) ".")))
        set "busy" to 0

when "q" key pressed:
    set "score" to 0
    ask "Demand is Q = 120 − 10P. How many cups are wanted at $4?" and wait
    if ((answer) = 80) then:
        change "score" by 1
        show caption "Yes: 120 − 40 = 80 cups."
    else:
        show caption "120 − 10 x 4 = 80 cups."
    ask "At $4 sellers offer only 15 x 4 − 30 = 30 cups. Is that a shortage or a surplus?" and wait
    if ((answer) contains "short" ?) then:
        change "score" by 1
        show caption "Right: 80 wanted, 30 offered, a shortage of 50, so the price will rise."
    else:
        show caption "A shortage: 80 wanted but only 30 offered, so the price will rise."
    ask "A heat wave makes everyone thirsty. Does the market price go up or down?" and wait
    if ((answer) contains "up" ?) then:
        change "score" by 1
        show caption "Up: demand shifts right, and the new equilibrium is higher, $7.60 and 84 cups."
    else:
        show caption "Up: demand shifts right, to a higher price ($7.60) and more cups (84)."
    if ((score) = 3) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3! Alfred Marshall's 1890 Principles of Economics made this diagram famous.")
`,
    Chart: `
when I receive "chart":
    erase all
    pen up
    # The demand line, from $12 down to $0.
    set pen color to "#2f6db5"
    set pen size to 5
    go to x: (${MKT.x0} + (((extra demand) + 0) * ${MKT.sx})) y: ${mY(12)}
    pen down
    go to x: (${MKT.x0} + ((120 + (extra demand)) * ${MKT.sx})) y: ${mY(0)}
    pen up
    # The supply line, from where sellers start up to $12.
    set pen color to "#d6336c"
    go to x: ${MKT.x0} y: (${MKT.y0} + (((30 + (supply cut)) / 15) * ${MKT.sy}))
    pen down
    go to x: (${MKT.x0} + ((150 - (supply cut)) * ${MKT.sx})) y: ${mY(12)}
    pen up
    # The price line, and the gap between what is wanted and what is offered.
    set pen color to "#8a7a5a"
    set pen size to 2
    go to x: ${MKT.x0} y: (${MKT.y0} + ((price) * ${MKT.sy}))
    pen down
    go to x: ${mX(160)} y: (${MKT.y0} + ((price) * ${MKT.sy}))
    pen up
    if ((market) = "shortage") then:
        set pen color to "#ff3b2f"
    else:
        set pen color to "#ff9a1f"
    set pen size to 9
    go to x: (${MKT.x0} + ((cups wanted) * ${MKT.sx})) y: (${MKT.y0} + ((price) * ${MKT.sy}))
    pen down
    go to x: (${MKT.x0} + ((cups offered) * ${MKT.sx})) y: (${MKT.y0} + ((price) * ${MKT.sy}))
    pen up
    broadcast "place" and wait
`,
    Buyers: `
when I receive "place":
    go to "front" layer
    go to x: (${MKT.x0} + ((cups wanted) * ${MKT.sx})) y: ((${MKT.y0} + ((price) * ${MKT.sy})) + 12)
`,
    Sellers: `
when I receive "place":
    go to "front" layer
    go to x: (${MKT.x0} + ((cups offered) * ${MKT.sx})) y: ((${MKT.y0} + ((price) * ${MKT.sy})) + 12)
`,
    'Stand owner': `
when flag clicked:
    switch costume to "talk"
    say "Price is my choice... or is it?" for 4 seconds
    switch costume to "idle"

when I receive "place":
    if ((market) = "shortage") then:
        switch costume to "hurt"
        say "Sold out again!"
    if ((market) = "surplus") then:
        switch costume to "think"
        say "Nobody's buying..."
    if ((market) = "balanced") then:
        switch costume to "cheer0"
        say "Just right!"
`,
    Up: `
when this sprite clicked:
    start sound "click"
    broadcast "up"
`,
    Down: `
when this sprite clicked:
    start sound "click"
    broadcast "down"
`,
    Market: `
when this sprite clicked:
    start sound "coin"
    broadcast "market"
`,
    'Heat wave': `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "whoosh"
        if ((extra demand) = 0) then:
            set "extra demand" to 40
            show caption "HEAT WAVE! At every price people want 40 more cups: the whole DEMAND line shifts right. Now let the market work."
        else:
            set "extra demand" to 0
            show caption "The heat wave is over: demand shifts back left."
        broadcast "draw"
`,
    'Bad harvest': `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "whoosh"
        if ((supply cut) = 0) then:
            set "supply cut" to 30
            show caption "A bad LEMON HARVEST: lemons cost more, so at every price stands offer 30 fewer cups. SUPPLY shifts left."
        else:
            set "supply cut" to 0
            show caption "Lemons are back: supply shifts back right."
        broadcast "draw"
`,
  },
  picture: [[260]],
  check: [{ frames: 60 }, { expect: { price: 3, 'cups wanted': 90, 'cups offered': 15, market: 'shortage' } }, { frames: 300 },
    { expect: { price: 6, 'cups wanted': 60, 'cups offered': 60, market: 'balanced', 'best price': 6 } },
    { click: 'Heat wave' }, { frames: 10 }, { expect: { market: 'shortage' } }, { click: 'Market' }, { frames: 200 },
    { expect: { price: 7.6, 'cups wanted': 84, 'best price': 7.6 } },
    { click: 'Heat wave' }, { click: 'Bad harvest' }, { press: 'up arrow' }, { press: 'up arrow' }, { press: 'up arrow' }, { press: 'up arrow' }, { frames: 10 }, { expect: { market: 'surplus' } },
    { press: 'space' }, { frames: 200 }, { expect: { price: 7.2, 'cups wanted': 48, 'cups offered': 48 } },
    { press: 'q' }, { frames: 10 }, { answer: '80' }, { frames: 10 }, { answer: 'shortage' }, { frames: 10 }, { answer: 'up' }, { frames: 10 }, { expect: { score: 3 } }],
};

// ==================================================================================================
// 8. HARMONICS: BUILD A SOUND (Art & Music, 10-12)
// ==================================================================================================

// A string 330 steps long, centred at (65, 135); harmonic n vibrates in n loops.
const STRING = { x: 65, y: 135, len: 330, amp: 26 };
const HARM_NOTES = ['A2', 'A3', 'E4', 'A4', 'C♯5', 'E5', 'G5', 'A5'];

function stringMode(n, sign) {
  const W = STRING.len * 2 + 40, H = STRING.amp * 4 + 30;
  return paint(W, H, (ctx) => {
    const x0 = 20, x1 = W - 20, cy = H / 2, A = STRING.amp * 2;
    const y = (t, s) => cy - s * A * Math.sin(n * Math.PI * t);
    // The other extreme, faint, so the loops read as a standing wave.
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); for (let i = 0; i <= 200; i++) { const t = i / 200; ctx.lineTo(x0 + t * (x1 - x0), y(t, -sign)); } ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffe14a';
    ctx.beginPath(); for (let i = 0; i <= 200; i++) { const t = i / 200; ctx.lineTo(x0 + t * (x1 - x0), y(t, sign)); } ctx.stroke();
    // Nodes: the points that never move.
    ctx.fillStyle = '#ff5a4a'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (let k = 0; k <= n; k++) { ctx.beginPath(); ctx.arc(x0 + (k / n) * (x1 - x0), cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  });
}

function harmonicButton(n) {
  return paint(60, 60, (ctx) => {
    ctx.fillStyle = `hsl(${(n - 1) * 40}, 85%, 60%)`; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(30, 30, 25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, String(n), 30, 32, { px: 28 });
  });
}

function harmonicsBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#24123f', '#3d1f5c');
  const rnd = seeded(5);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, 10 + rnd() * 40, 0, Math.PI * 2); ctx.fill(); }
  // The string's two bridges.
  ctx.fillStyle = '#c98a3e'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  for (const x of [STRING.x - STRING.len / 2, STRING.x + STRING.len / 2]) {
    ctx.beginPath(); ctx.roundRect(PX(x) - 8, PY(STRING.y) - 30, 16, 60, 4); ctx.fill(); ctx.stroke();
  }
  text(ctx, 'click a harmonic to switch it on or off', PX(0), PY(58), { px: 15, fill: '#e2d4ff', weight: 600 });
  // The waveform window.
  panel(ctx, -232, -100, 232, -12, '#120a22', '#b48cff', 3, 12);
  ctx.strokeStyle = 'rgba(180,140,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(PX(-226), PY(-60)); ctx.lineTo(PX(226), PY(-60)); ctx.stroke();
  text(ctx, 'the sound wave: all the switched-on harmonics added together (two cycles)', PX(0), PY(-20), { px: 13, fill: '#b48cff', weight: 600 });
}

// The wave's height at angle (theta): the sum of every harmonic's sine, each at its own amplitude.
const sumOf = (terms) => (terms.length === 1 ? terms[0] : `(${sumOf(terms.slice(0, terms.length >> 1))} + ${sumOf(terms.slice(terms.length >> 1))})`);
const WAVE_SUM = sumOf(Array.from({ length: 8 }, (_, i) => `((a${i + 1}) * ("sin" of (${i ? `${i + 1} * (theta)` : 'theta'})))`));
const WAVE_POINT = `
        change "wx" by 5.5
        set "theta" to ((((wx) + 220) / 440) * 720)
        go to x: (wx) y: (-60 + (18 * ${WAVE_SUM}))`;

const setAmps = (amps) => amps.map((v, i) => `    set "a${i + 1}" to ${v}`).join('\n');

const harmonics = {
  id: 'harmonics-timbre', title: 'Harmonics: Why a Violin and a Flute Sound Different', kind: 'Simulation', grades: [10, 12], subject: 'Art & Music',
  blurb: 'A plucked or bowed string vibrates in many ways at once. Switch its harmonics on and off, see the sound wave they add up to, and listen.',
  learn: 'The harmonic series: a string vibrates in 1, 2, 3... loops at whole-number multiples of its lowest frequency, and the mix of those harmonics, the timbre, is why instruments playing the same note sound different. Adding sine waves builds any shape of wave.',
  backdrops: [{ name: 'Concert', paint: harmonicsBackdrop }],
  variables: { harmonic: 1, 'frequency Hz': 110, 'nearest note': 'A2', 'cents off': 0, a1: 1, a2: 0, a3: 0, a4: 0, a5: 0, a6: 0, a7: 0, a8: 0, theta: 0, wx: 0, score: 0 },
  monitors: [['harmonic', 'normal', 8, 8], ['frequency Hz', 'normal', 8, 34], ['nearest note', 'normal', 8, 60], ['cents off', 'normal', 8, 86]],
  sounds: ['win'],
  sprites: [
    ...Array.from({ length: 8 }, (_, i) => ({ name: `Mode ${i + 1}`, costumes: [['a', stringMode(i + 1, 1)], ['b', stringMode(i + 1, -1)]], x: STRING.x, y: STRING.y, visible: i === 0 })),
    { name: 'Harmonic', costumes: Array.from({ length: 8 }, (_, i) => [String(i + 1), harmonicButton(i + 1)]), x: -196, y: 34, size: 80, variables: { idx: 0, clone: 0 } },
    { name: 'Wave', costumes: [['dot', circle(3, INK, null)]], x: -220, y: -60, visible: false },
    { name: 'Pure', costumes: [['b', button('pure tone', '#9fd3ff', INK, 17)]], x: -178, y: 2, sounds: ['click'] },
    { name: 'Odd', costumes: [['b', button('odd harmonics', '#ffb0a8', INK, 17)]], x: -72, y: 2, sounds: ['click'] },
    { name: 'All', costumes: [['b', button('all harmonics', '#ffd34a', INK, 17)]], x: 50, y: 2, sounds: ['click'] },
    { name: 'Listen', costumes: [['b', button('▶ listen', '#7ee08a', INK, 17)]], x: 170, y: 2 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "harmonic" to 1
    broadcast "pure"
    show caption "A string fixed at both ends can vibrate in 1 loop, 2 loops, 3 loops... These are its HARMONICS."
    wait 3 seconds
    repeat 7:
        change "harmonic" by 1
        broadcast "show harmonic" and wait
        wait 0.9 seconds
    show caption "Harmonic n vibrates n times as fast as the first, so its frequency is n x 110 Hz. A real string does all of these at once!"
    wait 5 seconds
    broadcast "all"
    wait 6 seconds
    show caption "Try the buttons: pure, odd and all. Click ▶ listen. The number keys 1 to 8 show one harmonic. Q: quiz."

${Array.from({ length: 8 }, (_, i) => `when "${i + 1}" key pressed:\n    set "harmonic" to ${i + 1}\n    broadcast "show harmonic"`).join('\n')}

when I receive "show harmonic":
    # Harmonic n: n times the frequency of the first (here A2, 110 Hz).
    set "frequency Hz" to (110 * (harmonic))
    # On a piano, 12 semitones double the frequency: how many semitones above A2 is it?
    set "cents off" to (round (100 * ((12 * (("log" of (harmonic)) / ("log" of 2))) - (round (12 * (("log" of (harmonic)) / ("log" of 2)))))))
${HARM_NOTES.map((n, i) => `    if ((harmonic) = ${i + 1}) then:\n        set "nearest note" to "${n}"`).join('\n')}
    show caption (join (join (join "Harmonic " (harmonic)) (join ": " (harmonic))) (join " loops, " (join (frequency Hz) (join " Hz, about " (join (nearest note) (join " (" (join (cents off) " cents from the piano note).")))))))

when I receive "pure":
${setAmps([1, 0, 0, 0, 0, 0, 0, 0])}
    broadcast "redraw"
    show caption "PURE TONE: only the first harmonic. A smooth sine wave, like a tuning fork, or a soft flute."

when I receive "odd":
${setAmps([1, 0, 0.333, 0, 0.2, 0, 0.143, 0])}
    broadcast "redraw"
    show caption "ODD harmonics (1, 3, 5, 7) at 1/n strength: a square-ish wave, hollow and reedy, like a clarinet's low notes."

when I receive "all":
${setAmps([1, 0.5, 0.333, 0.25, 0.2, 0.167, 0.143, 0.125])}
    broadcast "redraw"
    show caption "ALL harmonics at 1/n strength: a bright, buzzy SAWTOOTH. A bowed violin string pulls on its bridge in close to this shape."

when "q" key pressed:
    set "score" to 0
    ask "A string's first harmonic is 110 Hz. What is the frequency of its 3rd harmonic, in Hz?" and wait
    if ((answer) = 330) then:
        change "score" by 1
        show caption "Yes: 3 x 110 = 330 Hz."
    else:
        show caption "3 x 110 = 330 Hz: harmonic n is n times the first."
    ask "How many nodes (points that stay still) does the 4th harmonic have, counting both ends?" and wait
    if ((answer) = 5) then:
        change "score" by 1
        show caption "Right: 4 loops need 5 nodes, the two ends and 3 between."
    else:
        show caption "5: 4 loops have the two fixed ends plus 3 nodes between."
    ask "A flute and a violin play the same note. What is different about their sound waves?" and wait
    if ((((answer) contains "harmonic" ?) or ((answer) contains "timbre" ?)) or (((answer) contains "shape" ?) or ((answer) contains "overtone" ?))) then:
        change "score" by 1
        show caption "Yes: the same fundamental, but a different mix of harmonics, so a different wave shape: TIMBRE."
    else:
        show caption "Their mix of harmonics, so the wave's shape: that is called TIMBRE."
    if ((score) = 3) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3!")
`,
    ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`Mode ${i + 1}`, `
when flag clicked:
    forever:
        if ((harmonic) = ${i + 1}) then:
            show
            next costume
        else:
            hide
        wait ${(0.16 / Math.sqrt(i + 1)).toFixed(3)} seconds
`])),
    Harmonic: `
when flag clicked:
    set "clone" to 0
    switch costume to "1"
    hide
    set "idx" to 0
    repeat 8:
        change "idx" by 1
        create clone of "myself"
        next costume

when I start as a clone:
    set "clone" to 1
    go to x: (-252 + ((idx) * 56)) y: 34
    set instrument to "flute"
    show
    broadcast "redraw"

when I receive "redraw":
    if ((clone) = 1) then:
${Array.from({ length: 8 }, (_, i) => `        if ((idx) = ${i + 1}) then:\n            if ((a${i + 1}) = 0) then:\n                set "ghost" effect to 65\n            else:\n                set "ghost" effect to 0`).join('\n')}

when this sprite clicked:
    # Switch this harmonic on (at 1/n strength) or off, and show it.
${Array.from({ length: 8 }, (_, i) => `    if ((idx) = ${i + 1}) then:\n        if ((a${i + 1}) = 0) then:\n            set "a${i + 1}" to ${i === 0 ? 1 : (Math.round(1000 / (i + 1)) / 1000)}\n        else:\n            set "a${i + 1}" to 0`).join('\n')}
    set "harmonic" to (idx)
    broadcast "show harmonic"
    broadcast "redraw"
    set volume to (100 / (idx)) %
    play note (45 + (12 * (("log" of (idx)) / ("log" of 2)))) for 1 beats

when I receive "listen":
    if ((clone) = 1) then:
${Array.from({ length: 8 }, (_, i) => `        if (((idx) = ${i + 1}) and ((a${i + 1}) > 0)) then:\n            set volume to (100 * (a${i + 1})) %\n            play note ${(45 + 12 * Math.log2(i + 1)).toFixed(2)} for 3 beats`).join('\n')}
`,
    Wave: `
when I receive "redraw":
    erase all
    pen up
    set pen color to "#7ef0ff"
    set pen size to 4
    set "wx" to -225.5
    set "theta" to 0
    go to x: -220 y: -60
    pen down
    repeat 10:
${times(8, () => WAVE_POINT)}
    pen up
`,
    Pure: `
when this sprite clicked:
    start sound "click"
    broadcast "pure"
`,
    Odd: `
when this sprite clicked:
    start sound "click"
    broadcast "odd"
`,
    All: `
when this sprite clicked:
    start sound "click"
    broadcast "all"
`,
    Listen: `
when this sprite clicked:
    broadcast "listen"
when "space" key pressed:
    broadcast "listen"
`,
  },
  picture: [[480]],
  check: [{ frames: 120 }, { expect: { a1: 1, a2: 0 } }, { frames: 380 }, { expect: { harmonic: 8, 'frequency Hz': 880, a8: 0.125, 'nearest note': 'A5', 'cents off': 0 } },
    { press: '7' }, { frames: 10 }, { expect: { harmonic: 7, 'frequency Hz': 770, 'cents off': -31 } },
    { press: '5' }, { frames: 10 }, { expect: { 'cents off': -14, 'nearest note': 'C♯5' } },
    { click: 'Odd' }, { frames: 20 }, { expect: { a2: 0, a3: 0.333 } }, { click: 'Listen' }, { frames: 30 },
    { press: 'q' }, { frames: 10 }, { answer: '330' }, { frames: 10 }, { answer: '5' }, { frames: 10 }, { answer: 'different harmonics' }, { frames: 10 }, { expect: { score: 3 } }],
};

// ==================================================================================================
// 9. ANATOMY OF A SONNET (Language Arts, 9-12)
// ==================================================================================================

// Shakespeare's Sonnet 18 (published 1609), with its rhyme letters.
const SONNET = [
  ["Shall I compare thee to a summer's day?", 'A'],
  ['Thou art more lovely and more temperate:', 'B'],
  ['Rough winds do shake the darling buds of May,', 'A'],
  ["And summer's lease hath all too short a date;", 'B'],
  ['Sometime too hot the eye of heaven shines,', 'C'],
  ["And often is his gold complexion dimm'd;", 'D'],
  ['And every fair from fair sometime declines,', 'C'],
  ["By chance or nature's changing course untrimm'd;", 'D'],
  ['But thy eternal summer shall not fade,', 'E'],
  ["Nor lose possession of that fair thou ow'st;", 'F'],
  ["Nor shall Death brag thou wander'st in his shade,", 'E'],
  ["When in eternal lines to time thou grow'st:", 'F'],
  ['So long as men can breathe or eyes can see,', 'G'],
  ['So long lives this, and this gives life to thee.', 'G'],
];
const SON = { left: -206, top: 160, pitch: 15 };
const lineY = (k) => SON.top - (k - 1) * SON.pitch;   // line k = 1..14
const RHYME_FILL = { A: '#ff9ad5', B: '#9fd3ff', C: '#ffd34a', D: '#7ee08a', E: '#ffb02e', F: '#c9b0ff', G: '#ff6f6f' };
const GROUPS = [[1, 4, 'QUATRAIN 1', 'the comparison', '#ffe3f1'], [5, 8, 'QUATRAIN 2', 'summer fades', '#e3f1ff'], [9, 12, 'QUATRAIN 3', 'the turn: you will not', '#fff3d6'], [13, 14, 'COUPLET', 'this poem keeps you', '#ffe0e0']];

function pageBackdrop(structure) {
  return (ctx, w, h) => {
    gradient(ctx, w, h, '#6b3b2a', '#3e2016');
    // A parchment page.
    ctx.fillStyle = '#f6ead0'; ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(PX(-236), PY(176), PX(236) - PX(-236), PY(-50) - PY(176), 16); ctx.fill(); ctx.stroke();
    text(ctx, 'SONNET 18', PX(150), PY(166), { px: 18, fill: '#8a3a2a', font: 'Georgia, serif' });
    text(ctx, 'William Shakespeare, published 1609', PX(150), PY(152), { px: 13, fill: '#8a6a3a', weight: 600, font: 'Georgia, serif' });
    if (!structure) return;
    // Rhyme letters down the left margin.
    SONNET.forEach(([, r], i) => {
      const y = PY(lineY(i + 1));
      ctx.fillStyle = RHYME_FILL[r]; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(PX(-224), y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      text(ctx, r, PX(-224), y + 1, { px: 15 });
    });
    // Brackets for the four parts.
    for (const [a, b, name, sub, fill] of GROUPS) {
      const y0 = PY(lineY(a)) - 12, y1 = PY(lineY(b)) + 12;
      ctx.strokeStyle = '#8a3a2a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(PX(66), y0); ctx.lineTo(PX(72), y0); ctx.lineTo(PX(72), y1); ctx.lineTo(PX(66), y1); ctx.stroke();
      ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(PX(78), (y0 + y1) / 2 - 22, 300, 44, 10); ctx.fill();
      text(ctx, name, PX(84), (y0 + y1) / 2 - 9, { px: 16, fill: '#8a3a2a', align: 'left' });
      text(ctx, sub, PX(84), (y0 + y1) / 2 + 11, { px: 14, fill: INK, align: 'left', weight: 600 });
    }
    // The volta.
    text(ctx, '↓ the TURN (volta)', PX(150), PY(lineY(9)) - 30, { px: 13, fill: '#c43d17' });
  };
}

function sonnetLine(t) {
  return paint(540, 28, (ctx) => {
    ctx.fillStyle = 'rgba(255,250,235,0.3)';
    ctx.beginPath(); ctx.roundRect(0, 1, 540, 26, 8); ctx.fill();
    text(ctx, t, 8, 15, { px: 21, fill: '#2a1a0f', align: 'left', weight: 400, font: 'Georgia, "Times New Roman", serif' });
  });
}

function meterStrip() {
  const feet = [['shall', 'I'], ['com', 'PARE'], ['thee', 'TO'], ['a', 'SUM'], ["mer's", 'DAY']];
  return paint(640, 92, (ctx) => {
    ctx.fillStyle = '#2a1a0f'; ctx.beginPath(); ctx.roundRect(0, 0, 640, 92, 16); ctx.fill();
    text(ctx, 'IAMBIC PENTAMETER: five feet of da-DUM, ten syllables', 320, 18, { px: 17, fill: '#ffd34a' });
    feet.forEach(([u, s], i) => {
      const x = 20 + i * 122;
      ctx.fillStyle = i % 2 ? '#3e2a1f' : '#4a3426'; ctx.beginPath(); ctx.roundRect(x, 34, 112, 50, 10); ctx.fill();
      text(ctx, u, x + 30, 52, { px: 18, fill: '#e2d4c0', weight: 500 });
      text(ctx, s, x + 80, 52, { px: 22, fill: '#ffffff' });
      text(ctx, 'da', x + 30, 74, { px: 13, fill: '#b8a890', weight: 600 });
      text(ctx, 'DUM', x + 80, 74, { px: 13, fill: '#ffd34a' });
    });
  });
}

// The rhyme hunt: [the line shown, the line that rhymes with it].
const HUNT = [[1, 3], [6, 8], [9, 11], [13, 14]];

const sonnet = {
  id: 'sonnet-anatomy', title: 'Anatomy of a Sonnet: Shakespeare\'s Sonnet 18', kind: 'Quiz', grades: [9, 12], subject: 'Language Arts',
  blurb: 'Take apart "Shall I compare thee to a summer\'s day?": its 14 lines, its rhyme scheme, its beat and the turn. Then hunt the rhymes.',
  learn: 'The Shakespearean sonnet: 14 lines of iambic pentameter in three quatrains and a couplet, rhyming ABAB CDCD EFEF GG, with a turn (volta) where the argument shifts, here at line 9, and how that structure carries the poem\'s meaning.',
  backdrops: [{ name: 'Page', paint: pageBackdrop(false) }, { name: 'Structure', paint: pageBackdrop(true) }],
  variables: { shown: 0, mode: '', round: 0, target: 0, asked: 0, clicked: 0, missed: 0, score: 0, quiz: 0 },
  monitors: [],
  sounds: ['tune-chill', 'win'],
  sprites: [
    { name: 'Highlight', costumes: [['bar', rect(540, 24, 'rgba(255,211,52,0.75)', null, 0, 8)]], x: SON.left + 135, y: lineY(1), visible: false },
    ...SONNET.map(([t], i) => ({ name: `Line ${i + 1}`, costumes: [['line', sonnetLine(t)]], x: SON.left + 135, y: lineY(i + 1), visible: false, sounds: ['pop', 'hit'] })),
    { name: 'Meter', costumes: [['strip', meterStrip()]], x: -40, y: 60, visible: false },
    { name: 'Guide', lib: 'toon-leo', use: ['idle', 'talk', 'cheer0', 'think'], x: 205, y: -78, size: 34 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "mode" to ""
    set "score" to 0
    set "quiz" to 0
    set "shown" to 0
    switch backdrop to "Page"
    start sound "tune-chill"
    show caption "A SONNET is a 14-line poem. Here is the most famous one in English, by William Shakespeare."
    repeat 14:
        change "shown" by 1
        wait 0.45 seconds
    wait 2 seconds
    switch backdrop to "Structure"
    show caption "RHYME SCHEME: same letter, same rhyme. ABAB CDCD EFEF GG: three QUATRAINS and a COUPLET."
    wait 6 seconds
    broadcast "meter" and wait
    show caption "Line 9's 'But' is the TURN, or volta: summer fades, but you will not. (Many of his sonnets turn at the couplet.)"
    wait 6 seconds
    broadcast "hunt"

when I receive "hunt":
    set "mode" to "hunt"
    set "round" to 0
    set "score" to 0
    broadcast "next round"

when I receive "next round":
    change "round" by 1
    set "missed" to 0
    set "asked" to 0
${HUNT.map(([a, b], i) => `    if ((round) = ${i + 1}) then:\n        set "asked" to ${a}\n        set "target" to ${b}`).join('\n')}
    broadcast "show asked"
    if ((round) > ${HUNT.length}) then:
        set "mode" to "done"
        start sound "win"
        show caption (join (join "Rhyme hunt: " (score)) " out of 4 on the first try! Press Q for three questions about the form.")
    else:
        show caption (join (join "RHYME HUNT: click the line that rhymes with line " (asked)) ". Read the last words aloud.")

when I receive "pick":
    if ((mode) = "hunt") then:
        if ((clicked) = (target)) then:
            if ((missed) = 0) then:
                change "score" by 1
            broadcast "right"
            wait 1.2 seconds
            broadcast "next round"
        else:
            set "missed" to 1
            broadcast "wrong"

when "q" key pressed:
    set "quiz" to 0
    ask "How many lines does a sonnet have?" and wait
    if ((answer) = 14) then:
        change "quiz" by 1
        show caption "Yes: 14 lines, here 4 + 4 + 4 + 2."
    else:
        show caption "14 lines: three quatrains and a couplet."
    ask "Which two letters describe the final couplet's rhyme?" and wait
    if ((answer) = "GG") then:
        change "quiz" by 1
        show caption "Right: GG, lines 13 and 14 rhyme with each other (see, thee)."
    else:
        show caption "GG: lines 13 and 14 rhyme with each other, see and thee."
    ask "In iambic pentameter, how many syllables are in a line?" and wait
    if ((answer) = 10) then:
        change "quiz" by 1
        show caption "Correct: five iambs, da-DUM x 5, make 10 syllables."
    else:
        show caption "10: five iambs (da-DUM) of two syllables each."
    if ((quiz) = 3) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "Quiz: " (quiz)) " out of 3. Now try writing a quatrain of your own, ABAB!")
`,
    Highlight: `
when flag clicked:
    hide

when I receive "show asked":
    if ((asked) > 0) then:
        go to x: ${SON.left + 135} y: (${SON.top} - (((asked) - 1) * ${SON.pitch}))
        go to "back" layer
        show
    else:
        hide
`,
    ...Object.fromEntries(SONNET.map(([t, r], i) => [`Line ${i + 1}`, `
when flag clicked:
    hide
    set "ghost" effect to 100
    wait until ((shown) > ${i})
    show
    repeat 10:
        change "ghost" effect by -10

when this sprite clicked:
    set "clicked" to ${i + 1}
    broadcast "pick"

when I receive "right":
    if ((clicked) = ${i + 1}) then:
        start sound "pop"
        show caption "Yes! They end in the same sound, so they share the letter ${r} in the margin."
        repeat 3:
            set "color" effect to 40
            change size by 6
            wait 0.1 seconds
            clear graphic effects
            change size by -6
            wait 0.1 seconds

when I receive "wrong":
    if ((clicked) = ${i + 1}) then:
        start sound "hit"
        show caption "Not that one. Say the LAST word of each line out loud, and listen for the matching sound."
`])),
    Meter: `
when flag clicked:
    hide

when I receive "meter":
    set instrument to "marimba"
    go to "front" layer
    show
    show caption "Every line has a beat, IAMBIC PENTAMETER: five iambs (da-DUM), so ten syllables."
    repeat 5:
        play note 60 for 0.25 beats
        play note 67 for 0.5 beats
    wait 1.5 seconds
    hide
`,
    Guide: `
when flag clicked:
    switch costume to "talk"
    say "Read it aloud!" for 3 seconds
    switch costume to "idle"

when I receive "right":
    switch costume to "cheer0"
    wait 1 seconds
    switch costume to "idle"

when I receive "wrong":
    switch costume to "think"
    wait 1 seconds
    switch costume to "idle"
`,
  },
  picture: [[300]],
  check: [{ frames: 820 }, { expect: { mode: 'hunt', round: 1, asked: 1 } },
    { click: 'Line 3' }, { frames: 50 }, { click: 'Line 7' }, { frames: 10 }, { click: 'Line 8' }, { frames: 50 }, { click: 'Line 11' }, { frames: 50 }, { click: 'Line 14' }, { frames: 50 },
    { expect: { score: 3, mode: 'done' } },
    { press: 'q' }, { frames: 10 }, { answer: '14' }, { frames: 10 }, { answer: 'GG' }, { frames: 10 }, { answer: '10' }, { frames: 10 }, { expect: { quiz: 3 } }],
};

// ==================================================================================================
// 10. RECURSION: GROW A FRACTAL TREE (Coding, 9-12)
// ==================================================================================================

function nightGardenBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#0e1838', '#3a2f6a', 0, PY(-95));
  starfield(ctx, w, PY(-30), 23, 90);
  ctx.fillStyle = '#f4f1d0'; ctx.beginPath(); ctx.arc(PX(200), PY(156), 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0e1838'; ctx.beginPath(); ctx.arc(PX(191), PY(161), 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2f5a3a';
  ctx.beginPath(); ctx.ellipse(PX(0), PY(-110), 560, 60, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(0, PY(-110), w, h);
  // The recursive rule, written on a sign.
  panel(ctx, -236, 176, -118, 70, 'rgba(255,255,255,0.9)', INK, 3, 12);
  const lines = ['A BRANCH:', '1. draw yourself', '2. if not too deep:', '   make 2 smaller', '   copies, turned', '3. else: blossom!'];
  lines.forEach((l, i) => text(ctx, l, PX(-230), PY(164 - i * 17), { px: i ? 15 : 16, align: 'left', fill: i ? INK : '#c43d17', weight: i ? 600 : 700 }));
}

const fractalTree = {
  id: 'fractal-tree', title: 'Recursion: Grow a Fractal Tree', kind: 'Animation', grades: [9, 12], subject: 'Coding',
  blurb: 'One simple rule, a branch that makes two smaller copies of itself, grows a whole tree. Change the depth and the angle.',
  learn: 'Recursion: a process defined in terms of smaller copies of itself, with a base case that stops it. A branching tree of depth d has 2^(d+1) − 1 branches, so each extra level doubles the work, and self-similar shapes like this are fractals.',
  backdrops: [{ name: 'Garden', paint: nightGardenBackdrop }],
  variables: { 'max depth': 6, angle: 25, branches: 0, formula: 0, wild: 0, busy: 0, score: 0 },
  monitors: [['max depth', 'normal', 366, 56], ['angle', 'normal', 366, 82], ['branches', 'normal', 366, 108], ['formula', 'normal', 366, 134]],
  sounds: ['tune-wonder', 'win'],
  sprites: [
    { name: 'Branch', costumes: [['bud', circle(4, '#ffd6e8', null)]], x: 0, y: -95, visible: false, variables: { length: 70, depth: 0, clone: 0, turn: 0 } },
    { name: 'Gardener', lib: 'toon-zed', use: ['idle', 'talk', 'cheer0', 'think'], x: -200, y: -55, size: 38 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    start sound "tune-wonder"
    set "angle" to 25
    set "wild" to 0
    show caption "RECURSION: a branch draws itself, then makes TWO smaller copies of itself, and each copy does the same."
    set "max depth" to 1
    broadcast "grow" and wait
    wait 2 seconds
    set "max depth" to 3
    broadcast "grow" and wait
    wait 2 seconds
    show caption "It must stop: a branch that is deep enough draws a blossom instead. That is the BASE CASE."
    set "max depth" to 6
    broadcast "grow" and wait
    wait 4 seconds
    show caption "UP/DOWN: depth. LEFT/RIGHT: angle. W: a wild tree. SPACE: grow again. Each level DOUBLES the branches. Q: quiz."

when "up arrow" key pressed:
    if (((busy) = 0) and ((max depth) < 6)) then:
        change "max depth" by 1
        broadcast "grow"
when "down arrow" key pressed:
    if (((busy) = 0) and ((max depth) > 0)) then:
        change "max depth" by -1
        broadcast "grow"
when "right arrow" key pressed:
    if (((busy) = 0) and ((angle) < 60)) then:
        change "angle" by 5
        broadcast "grow"
when "left arrow" key pressed:
    if (((busy) = 0) and ((angle) > 10)) then:
        change "angle" by -5
        broadcast "grow"
when "space" key pressed:
    if ((busy) = 0) then:
        broadcast "grow"
when "w" key pressed:
    if ((busy) = 0) then:
        set "wild" to (1 - (wild))
        broadcast "grow"

when I receive "grow":
    set "busy" to 1
    set "branches" to 0
    # 1 + 2 + 4 + ... + 2^d = 2^(d+1) - 1 branches.
    set "formula" to ((round ("e ^" of (((max depth) + 1) * ("ln" of 2)))) - 1)
    wait until ((branches) = (formula))
    set "busy" to 0
    broadcast "grown"
    if ((wild) = 1) then:
        show caption (join (join "A WILD tree: each copy turns a slightly random angle. Still " (branches)) " branches: the rule is the same, the result looks alive.")

when "q" key pressed:
    set "score" to 0
    ask "A tree of depth 3 (trunk = depth 0): how many branches? (1 + 2 + 4 + 8)" and wait
    if ((answer) = 15) then:
        change "score" by 1
        show caption "Yes: 15, which is 2 to the power 4, minus 1."
    else:
        show caption "15: 1 + 2 + 4 + 8, or 2 to the power 4, minus 1."
    ask "Adding ONE more level to a tree of depth 9 (1,023 branches) gives how many branches?" and wait
    if ((answer) = 2047) then:
        change "score" by 1
        show caption "Right: 2,047. One more level roughly doubles the work, exponential growth."
    else:
        show caption "2,047 = 2 to the power 11, minus 1: one more level doubles it."
    ask "What is the part of a recursive rule that makes it STOP called?" and wait
    if ((answer) contains "base" ?) then:
        change "score" by 1
        show caption "Correct: the BASE CASE. Without it, recursion never ends."
    else:
        show caption "The BASE CASE: here, 'deep enough? draw a blossom'."
    if ((score) = 3) then:
        start sound "win"
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3!")
`,
    Branch: `
when flag clicked:
    hide
    set "clone" to 0

when I receive "grow":
    if ((clone) = 0) then:
        erase all
        set "depth" to 0
        set "length" to 70
        go to x: 0 y: -95
        point in direction 0
        create clone of "myself"

when I start as a clone:
    set "clone" to 1
    # Thick brown wood near the trunk, thin green twigs near the tips.
    set pen size to (14 - (2 * (depth)))
    if ((depth) < 3) then:
        set pen color to "#7a4a24"
    else:
        set pen color to "#4caf50"
    pen down
    repeat 6:
        move ((length) / 6) steps
    pen up
    change "branches" by 1
    if ((depth) < (max depth)) then:
        # The recursive step: two smaller copies of this branch, one turned each way.
        change "depth" by 1
        set "length" to ((length) * 0.72)
        set "turn" to (angle)
        if ((wild) = 1) then:
            set "turn" to ((angle) + (pick random -15 to 15))
            set "length" to (((length) * (pick random 80 to 115)) / 100)
        turn right (turn) degrees
        create clone of "myself"
        turn left ((turn) + (angle)) degrees
        create clone of "myself"
    else:
        # The base case: a blossom.
        set pen color to "#ff8fc8"
        set pen size to 9
        pen down
        pen up
    delete this clone
`,
    Gardener: `
when flag clicked:
    switch costume to "talk"
    say "One rule. A whole tree." for 3 seconds
    switch costume to "idle"

when I receive "grow":
    switch costume to "think"

when I receive "grown":
    switch costume to "cheer0"
    say (join (branches) " branches!") for 2 seconds
    switch costume to "idle"
`,
  },
  picture: [[300]],
  check: [{ frames: 320 }, { expect: { 'max depth': 6, branches: 127, formula: 127 } },
    { frames: 100 }, { press: 'down arrow' }, { frames: 60 }, { expect: { 'max depth': 5, branches: 63, formula: 63 } },
    { press: 'right arrow' }, { frames: 60 }, { expect: { angle: 30, branches: 63 } }, { press: 'w' }, { frames: 60 }, { expect: { wild: 1, branches: 63 } },
    { press: 'q' }, { frames: 10 }, { answer: '15' }, { frames: 10 }, { answer: '2047' }, { frames: 10 }, { answer: 'the base case' }, { frames: 10 }, { expect: { score: 3 } }],
};

export default [
  newtonsCannon,
  carryingCapacity,
  photoelectric,
  limitingReactant,
  monteCarlo,
  derivative,
  supplyDemand,
  harmonics,
  sonnet,
  fractalTree,
];
