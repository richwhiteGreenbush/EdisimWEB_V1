// Learning projects, round 3 (per Rich, 2026-11-28): ten for one grade band, across subjects.
// Written with ./kit.js; see featured.js for worked examples. Ids are PERSISTED: add only.
//
// GRADES 6-8: Sea Breeze, Land Breeze; Muscles Work in Pairs; Distance-Time Graphs; Conservation of
// Mass; Integers on a Thermometer; Fill the Box (volume and surface area); Maya Numbers; Tessellations;
// Da-DUM (poetry meter); The Thermostat Bug (conditionals and testing).
import { emoji, label, circle, rect, paint } from './kit.js';

// --- shared painting ------------------------------------------------------------------------------

const FONT = '"Fredoka", "Nunito", system-ui, sans-serif';
// Stage steps to backdrop pixels (backdrops are painted at twice stage scale, 960 x 720).
const PX = (x) => 480 + 2 * x;
const PY = (y) => 360 - 2 * y;

function vgrad(ctx, x, y, w, h, top, bottom) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function rr(ctx, x, y, w, h, r, fill, stroke = '#1e2a3a', lw = 5) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function text(ctx, s, x, y, px, color = '#1e2a3a', align = 'center', weight = 700) {
  ctx.font = `${weight} ${px}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function poly(ctx, pts, fill, stroke = '#1e2a3a', lw = 5) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

// Plain painted words (no pill), shrunk to fit a width.
function words(s, w, h, px, color = '#1e2a3a', weight = 700) {
  return paint(w, h, (ctx) => {
    let size = px;
    ctx.font = `${weight} ${size}px ${FONT}`;
    while (ctx.measureText(s).width > w - 8 && size > 10) { size -= 1; ctx.font = `${weight} ${size}px ${FONT}`; }
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(s, w / 2, h / 2);
    ctx.fillStyle = color;
    ctx.fillText(s, w / 2, h / 2);
  });
}

// --- 1. Sea Breeze, Land Breeze (Earth & Space) ---------------------------------------------------

function beachBackdrop(night) {
  return (ctx, w, h) => {
    vgrad(ctx, 0, 0, w, 445, night ? '#0b1536' : '#47b2ff', night ? '#2d4380' : '#d6f2ff');
    if (night) {
      const r = seeded(11);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 90; i++) { ctx.beginPath(); ctx.arc(r() * w, r() * 380, 1 + r() * 2, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const [x, y] of [[150, 90], [800, 120]]) {
        for (const [dx, dy, rad] of [[0, 0, 30], [32, -12, 36], [70, 0, 28]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, rad, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    // The sea on the left.
    vgrad(ctx, 0, 440, 490, 280, night ? '#1f4f8c' : '#2a96df', night ? '#0b2448' : '#135aa3');
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    for (const [x, y] of [[60, 470], [180, 500], [300, 465], [110, 540], [380, 520], [250, 560]]) {
      ctx.beginPath(); ctx.arc(x, y, 16, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    // The land on the right: a beach, then grass, houses and a palm.
    poly(ctx, [[470, 442], [960, 420], [960, 720], [440, 720]], night ? '#8a7a55' : '#f1d384', null);
    poly(ctx, [[640, 436], [960, 418], [960, 720], [600, 720]], night ? '#2f5a35' : '#5cb85f', null);
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 440); ctx.lineTo(470, 442); ctx.lineTo(960, 420); ctx.stroke();
    for (const [x, c] of [[690, '#ff8a65'], [770, '#ffd54f']]) {
      rr(ctx, x, 380, 60, 48, 4, c, '#1e2a3a', 4);
      poly(ctx, [[x - 8, 382], [x + 30, 350], [x + 68, 382]], '#8d4b32', '#1e2a3a', 4);
      rr(ctx, x + 20, 396, 18, 16, 2, night ? '#ffe680' : '#bfe8ff', '#1e2a3a', 3);
    }
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(560, 440); ctx.quadraticCurveTo(570, 380, 545, 330); ctx.stroke();
    ctx.fillStyle = night ? '#2c6b3a' : '#3fa34d';
    for (const a of [-2.6, -1.9, -1.2, -0.5, 0.2]) {
      ctx.beginPath(); ctx.ellipse(545 + Math.cos(a) * 34, 330 + Math.sin(a) * 18, 40, 10, a, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, 'SEA', 230, 520, 40, 'rgba(255,255,255,0.85)');
    text(ctx, 'LAND', 800, 520, 40, night ? 'rgba(255,255,255,0.8)' : 'rgba(30,42,58,0.75)');
  };
}

const seaBreeze = {
  id: 'sea-breeze', title: 'Sea Breeze, Land Breeze', kind: 'Simulation', grades: [6, 8], subject: 'Earth & Space',
  blurb: 'Spend a day and a night at the beach and watch the wind turn round. Click the Sun to make it night.',
  learn: 'Land warms up and cools down faster than water. Warm air rises and cooler air flows in to take its place (convection), so by day a SEA BREEZE blows onto the land, and at night a LAND BREEZE blows out to sea.',
  backdrops: [{ name: 'Day', paint: beachBackdrop(false) }, { name: 'Night', paint: beachBackdrop(true) }],
  variables: { day: 1, land: 18, sea: 18, tick: 0, breeze: 'calm', score: 0 },
  monitors: [['sea', 'normal', 8, 8], ['land', 'normal', 398, 8]],
  sprites: [
    { name: 'Sun', costumes: [['sun', emoji('☀️', 110)], ['moon', emoji('🌙', 110)]], x: 0, y: 146, size: 70, sounds: ['whoosh'] },
    { name: 'Air', costumes: [['warm', circle(9, '#ffb15c', '#ffffff', 3)], ['cool', circle(9, '#7fd1ff', '#ffffff', 3)]], x: 0, y: 0, visible: false, variables: { s: 0, k: 1, f: 0 } },
    { name: 'Breeze', costumes: [['calm', label('CALM AIR', '#ffffff', '#1e2a3a', 24)], ['sea', label('SEA BREEZE  →', '#9be0ff', '#1e2a3a', 24)], ['land', label('←  LAND BREEZE', '#ffd38a', '#1e2a3a', 24)]], x: -15, y: 37 },
    { name: 'Flag', lib: 'item-flag', use: ['flag red a', 'flag red b', 'flag off'], x: 50, y: -8, size: 55, rotationStyle: 'left-right' },
    { name: 'Sam', lib: 'toon-sam', use: ['idle', 'talk', 'think', 'cheer0'], x: 196, y: -2, size: 40, sounds: ['win', 'hit'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "day" to 1
    set "land" to 18
    set "sea" to 18
    set "tick" to 0
    set "score" to 0
    set "breeze" to "calm"
    switch backdrop to "Day"
    show caption "A sunny morning at the beach, and the land and sea are both 18 °C. Watch which one warms up faster."
    forever:
        wait 0.5 seconds
        change "tick" by 1
        if ((day) = 1) then:
            if ((land) < 28) then:
                change "land" by 1
            if ((((tick) mod 8) = 0) and ((sea) < 19)) then:
                change "sea" by 1
        else:
            if ((land) > 14) then:
                change "land" by -1
            if ((((tick) mod 8) = 0) and ((sea) > 18)) then:
                change "sea" by -1
        if ((land) > (sea)) then:
            set "breeze" to "sea breeze"
        else:
            if ((land) < (sea)) then:
                set "breeze" to "land breeze"
            else:
                set "breeze" to "calm"

when I receive "night":
    show caption "Night falls. The land loses its heat quickly, but the sea stays warm. Click the Moon to bring the day back."

when I receive "day":
    show caption "Morning again: the Sun heats the land quickly. A simple model: the numbers are made up, but the pattern is real."
`,
    Sun: `
when flag clicked:
    switch costume to "sun"

when this sprite clicked:
    start sound "whoosh"
    if ((day) = 1) then:
        set "day" to 0
        switch costume to "moon"
        switch backdrop to "Night"
        broadcast "night"
    else:
        set "day" to 1
        switch costume to "sun"
        switch backdrop to "Day"
        broadcast "day"
`,
    Air: `
when flag clicked:
    hide
    repeat 18:
        create clone of "myself"

when I start as a clone:
    set "s" to ((pick random 0 to 399) / 100)
    set "k" to ((pick random 70 to 100) / 100)
    show
    forever:
        change "s" by (((land) - (sea)) * 0.004)
        if ((s) < 0) then:
            change "s" by 4
        if (not ((s) < 4)) then:
            change "s" by -4
        set "f" to ((((s) mod 1) * 2) - 1)
        if ((s) < 1) then:
            go to x: (-15 + ((k) * (135 * (f)))) y: (37 - ((k) * 62))
        else:
            if ((s) < 2) then:
                go to x: (-15 + ((k) * 135)) y: (37 + ((k) * (62 * (f))))
            else:
                if ((s) < 3) then:
                    go to x: (-15 - ((k) * (135 * (f)))) y: (37 + ((k) * 62))
                else:
                    go to x: (-15 - ((k) * 135)) y: (37 - ((k) * (62 * (f))))
        if ((x position) > -15) then:
            if ((land) > (sea)) then:
                switch costume to "warm"
            else:
                switch costume to "cool"
        else:
            if ((land) > (sea)) then:
                switch costume to "cool"
            else:
                switch costume to "warm"
`,
    Breeze: `
when flag clicked:
    go to "front" layer
    forever:
        if ((breeze) = "sea breeze") then:
            switch costume to "sea"
        else:
            if ((breeze) = "land breeze") then:
                switch costume to "land"
            else:
                switch costume to "calm"
        wait 0.2 seconds
`,
    Flag: `
when flag clicked:
    forever:
        if ((breeze) = "calm") then:
            switch costume to "flag off"
            wait 0.3 seconds
        else:
            if ((breeze) = "sea breeze") then:
                point in direction 90
            else:
                point in direction -90
            switch costume to "flag red a"
            wait 0.25 seconds
            switch costume to "flag red b"
            wait 0.25 seconds
`,
    Sam: `
when flag clicked:
    switch costume to "talk"
    say "In sunshine, land heats up fast. Water heats up slowly." for 4 seconds
    switch costume to "idle"
    wait until (((land) - (sea)) > 4)
    switch costume to "talk"
    say "The warm air over the land RISES, and cooler air from the sea flows in to take its place." for 5 seconds
    say "Wind from the sea is a SEA BREEZE. Click the Sun to make it night!" for 5 seconds
    switch costume to "idle"

when I receive "night":
    stop "other scripts in sprite"
    switch costume to "talk"
    say "At night the land cools down fast. The sea stays warm for longer." for 4 seconds
    switch costume to "think"
    wait until ((land) < (sea))
    switch costume to "talk"
    say "Now the air over the warmer SEA rises, and the wind blows from land to sea: a LAND BREEZE." for 5 seconds
    say "Press Q for a quick quiz." for 3 seconds
    switch costume to "idle"

when I receive "day":
    stop "other scripts in sprite"
    switch costume to "talk"
    say "The Sun is back. Watch the land warm up and the breeze turn round again." for 4 seconds
    switch costume to "idle"

when "q" key pressed:
    stop "other scripts in sprite"
    set "score" to 0
    switch costume to "think"
    ask "In sunshine, which heats up faster: land or water?" and wait
    if ((answer) contains "land" ?) then:
        change "score" by 1
        start sound "win"
        say "Yes! Land heats up and cools down faster than water." for 2 seconds
    else:
        start sound "hit"
        say "It's the land. Water takes much longer to warm up." for 2 seconds
    ask "By day, where does the breeze blow FROM: the sea or the land?" and wait
    if ((answer) contains "sea" ?) then:
        change "score" by 1
        start sound "win"
        say "Right! By day, cool air flows in from the sea: a sea breeze." for 2 seconds
    else:
        start sound "hit"
        say "From the sea: the air rises over the warm land and sea air flows in." for 2 seconds
    ask "At night, which is warmer: the land or the sea?" and wait
    if ((answer) contains "sea" ?) then:
        change "score" by 1
        start sound "win"
        say "Yes! The sea holds its heat, so at night it is the warmer one." for 2 seconds
    else:
        start sound "hit"
        say "The sea: it cools down slowly, so at night it is warmer than the land." for 2 seconds
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 3!")
`,
  },
  picture: [[420]],
  check: [{ frames: 420 }, { expect: { breeze: 'sea breeze', land: 28 } }, { click: 'Sun' }, { frames: 600 }, { expect: { breeze: 'land breeze', day: 0, land: 14 } },
    { press: 'q' }, { frames: 10 }, { answer: 'land' }, { frames: 140 }, { answer: 'the sea' }, { frames: 140 }, { answer: 'sea' }, { frames: 140 }, { expect: { score: 3 } }],
};

// --- 2. Muscles Work in Pairs (Life Science) -------------------------------------------------------

function armBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#e6fcf5', '#b2f2d9');
  // The person, side on, facing right: body, neck and head.
  rr(ctx, 148, 118, 112, 600, 44, '#5c7cfa', '#1e2a3a', 5);
  rr(ctx, 196, 92, 40, 36, 8, '#f5c49c', '#1e2a3a', 4);
  ctx.beginPath(); ctx.arc(220, 58, 46, 0, Math.PI * 2); ctx.fillStyle = '#f5c49c'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
  ctx.beginPath(); ctx.arc(214, 30, 40, Math.PI * 1.05, Math.PI * 1.95); ctx.fillStyle = '#5b3a1f'; ctx.fill();
  ctx.fillStyle = '#1e2a3a'; ctx.beginPath(); ctx.arc(246, 52, 5, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(244, 70, 12, 0.2, 1.3); ctx.stroke();
  // The information panel.
  rr(ctx, 540, 26, 400, 306, 24, 'rgba(255,255,255,0.88)', '#1e2a3a', 4);
  text(ctx, 'MUSCLES WORK IN PAIRS', 740, 64, 30, '#c92a2a');
  text(ctx, 'Hold UP to bend the elbow', 740, 274, 24, '#1e2a3a', 'center', 600);
  text(ctx, 'Hold DOWN to straighten it    Q = quiz', 740, 306, 22, '#1e2a3a', 'center', 600);
  // A key to the drawing.
  ctx.lineCap = 'round';
  for (const [y, c, wd, s] of [[408, '#fff8e6', 12, 'bone'], [446, '#ffffff', 4, 'tendon'], [484, '#d9363e', 16, 'muscle']]) {
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = wd + 4; ctx.beginPath(); ctx.moveTo(600, y); ctx.lineTo(660, y); ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(600, y); ctx.lineTo(660, y); ctx.stroke();
    text(ctx, s, 680, y, 24, '#1e2a3a', 'left', 600);
  }
}

const muscles = {
  id: 'muscle-pairs', title: 'Muscles Work in Pairs', kind: 'Simulation', grades: [6, 8], subject: 'Life Science',
  blurb: 'Bend and straighten an arm and watch the biceps and triceps take turns. A muscle can only pull!',
  learn: 'Skeletal muscles move bones by contracting (getting shorter and fatter) and can only pull, never push. So they work in antagonistic pairs: the biceps bends the elbow and the triceps straightens it. Tendons join muscle to bone, and the elbow works as a hinge joint.',
  backdrops: [{ name: 'Arm', paint: armBackdrop }],
  variables: { elbow: 170, last: 170, working: 'none', hx: -140, hy: -80, ux: 0, uy: -1, score: 0 },
  monitors: [['elbow', 'normal', 8, 8]],
  sprites: [
    { name: 'Arm', costumes: [['pen', circle(2, '#1e2a3a', null)]], x: -140, y: 110, visible: false, variables: { bx: 0, by: 0, tx: 0, ty: 0, len: 1 } },
    { name: 'Apple', costumes: [['apple', emoji('🍎', 54)]], x: -120, y: -80, size: 100 },
    { name: 'Biceps', costumes: [['rest', label('BICEPS: relaxed', '#e9ecef', '#1e2a3a', 22)], ['pull', label('BICEPS: CONTRACTS', '#ff6b6b', '#1e2a3a', 22)]], x: 130, y: 112 },
    { name: 'Triceps', costumes: [['rest', label('TRICEPS: relaxed', '#e9ecef', '#1e2a3a', 22)], ['pull', label('TRICEPS: CONTRACTS', '#ff6b6b', '#1e2a3a', 22)]], x: 130, y: 72 },
    { name: 'Sam', lib: 'toon-sam', use: ['idle', 'talk', 'think', 'cheer0'], x: 176, y: -58, size: 40, sounds: ['win', 'hit'] },
  ],
  scripts: {
    Arm: `
when flag clicked:
    hide
    set "elbow" to 170
    set "last" to 170
    set "working" to "none"
    forever:
        if (key "up arrow" pressed?) then:
            if ((elbow) > 40) then:
                change "elbow" by -2
        if (key "down arrow" pressed?) then:
            if ((elbow) < 170) then:
                change "elbow" by 2
        if ((elbow) < (last)) then:
            set "working" to "biceps"
        else:
            if ((elbow) > (last)) then:
                set "working" to "triceps"
            else:
                set "working" to "none"
        set "last" to (elbow)
        set "ux" to ("sin" of (elbow))
        set "uy" to ("cos" of (elbow))
        set "hx" to (-140 + (95 * (ux)))
        set "hy" to (15 + (95 * (uy)))
        erase all
        set pen color to "#f5c49c"
        set pen "transparency" to 45
        set pen size to 58
        go to x: -140 y: 110
        pen down
        go to x: -140 y: 15
        go to x: (hx) y: (hy)
        pen up
        set pen size to 42
        pen down
        pen up
        set pen color to "#fff8e6"
        set pen "transparency" to 0
        set pen size to 13
        go to x: -140 y: 110
        pen down
        go to x: -140 y: 15
        go to x: (hx) y: (hy)
        pen up
        set pen size to 22
        go to x: -140 y: 15
        pen down
        pen up
        set "bx" to ((-140 + (24 * (ux))) - (8 * (uy)))
        set "by" to ((15 + (24 * (uy))) + (8 * (ux)))
        set "len" to ("sqrt" of ((((bx) + 124) * ((bx) + 124)) + (((by) - 92) * ((by) - 92))))
        set pen color to "#ffffff"
        set pen size to 4
        go to x: -124 y: 92
        pen down
        go to x: (bx) y: (by)
        pen up
        if ((working) = "biceps") then:
            set pen color to "#ff2e3f"
        else:
            set pen color to "#b9474f"
        set pen size to (2000 / (len))
        go to x: (-124 + (0.22 * ((bx) + 124))) y: (92 + (0.22 * ((by) - 92)))
        pen down
        go to x: (-124 + (0.78 * ((bx) + 124))) y: (92 + (0.78 * ((by) - 92)))
        pen up
        set "tx" to ((-140 - (12 * (ux))) + (6 * (uy)))
        set "ty" to ((15 - (12 * (uy))) - (6 * (ux)))
        set "len" to ("sqrt" of ((((tx) + 156) * ((tx) + 156)) + (((ty) - 92) * ((ty) - 92))))
        set pen color to "#ffffff"
        set pen size to 4
        go to x: -156 y: 92
        pen down
        go to x: (tx) y: (ty)
        pen up
        if ((working) = "triceps") then:
            set pen color to "#ff2e3f"
        else:
            set pen color to "#9c3b45"
        set pen size to (2000 / (len))
        go to x: (-156 + (0.22 * ((tx) + 156))) y: (92 + (0.22 * ((ty) - 92)))
        pen down
        go to x: (-156 + (0.78 * ((tx) + 156))) y: (92 + (0.78 * ((ty) - 92)))
        pen up
`,
    Apple: `
when flag clicked:
    go to "front" layer
    forever:
        go to x: ((hx) - (17 * (uy))) y: ((hy) + (17 * (ux)))
`,
    Biceps: `
when flag clicked:
    forever:
        if ((working) = "biceps") then:
            switch costume to "pull"
        else:
            switch costume to "rest"
`,
    Triceps: `
when flag clicked:
    forever:
        if ((working) = "triceps") then:
            switch costume to "pull"
        else:
            switch costume to "rest"
`,
    Sam: `
when flag clicked:
    set "score" to 0
    switch costume to "talk"
    show caption "The biceps and triceps are SKELETAL MUSCLES. White TENDONS tie each muscle to the bones."
    say "Watch the arm lift the apple!" for 2 seconds
    switch costume to "idle"
    show caption "To BEND the elbow, the biceps CONTRACTS: it gets shorter and fatter and PULLS the forearm up."
    repeat 60:
        change "elbow" by -2
    wait 3 seconds
    show caption "A muscle can only pull. To straighten, the TRICEPS pulls and the biceps relaxes: an ANTAGONISTIC PAIR."
    repeat 60:
        change "elbow" by 2
    switch costume to "talk"
    say "Your turn! Hold UP or DOWN. Press Q for a quiz." for 4 seconds
    switch costume to "idle"

when "q" key pressed:
    stop "other scripts in sprite"
    set "score" to 0
    switch costume to "think"
    ask "Which muscle contracts to BEND your elbow?" and wait
    if ((answer) contains "bicep" ?) then:
        change "score" by 1
        start sound "win"
        say "Yes! The biceps pulls the forearm up." for 2 seconds
    else:
        start sound "hit"
        say "It's the biceps, on the front of the upper arm." for 2 seconds
    ask "Can a muscle PUSH, or can it only PULL?" and wait
    if ((answer) contains "pull" ?) then:
        change "score" by 1
        start sound "win"
        say "Right! That's why muscles work in pairs." for 2 seconds
    else:
        start sound "hit"
        say "A muscle can only pull, so it needs a partner to pull the other way." for 2 seconds
    ask "What joins a muscle to a bone?" and wait
    if ((answer) contains "tendon" ?) then:
        change "score" by 1
        start sound "win"
        say "Correct! (Ligaments join bone to bone.)" for 2 seconds
    else:
        start sound "hit"
        say "A TENDON. Ligaments join bone to bone." for 2 seconds
    ask "The elbow works like which kind of joint: a hinge, or a ball and socket?" and wait
    if ((answer) contains "hinge" ?) then:
        change "score" by 1
        start sound "win"
        say "Yes! It swings one way, like a door. Your shoulder is the ball and socket." for 3 seconds
    else:
        start sound "hit"
        say "A hinge: it swings one way, like a door. The shoulder is a ball and socket." for 3 seconds
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 4!")
`,
  },
  picture: [[100]],
  check: [{ frames: 470 }, { expect: { elbow: 170 } }, { frames: 80, keys: ['up arrow'] }, { expect: { elbow: 40 } }, { frames: 80, keys: ['down arrow'] }, { expect: { elbow: 170 } },
    { press: 'q' }, { frames: 10 }, { answer: 'biceps' }, { frames: 140 }, { answer: 'only pull' }, { frames: 140 }, { answer: 'a tendon' }, { frames: 140 }, { answer: 'hinge' }, { frames: 200 },
    { expect: { score: 4 } }],
};

// --- 3. Distance-Time Graphs (Physics & Chemistry) -------------------------------------------------

// The graph: origin at stage (-175, -70); 18 steps a second across, 1.6 steps a metre up.
// The track: 3.6 steps a metre, start at x = -175, finish at x = 185.
const LANES = { Dog: 160, Runner: 135, Walker: 110 };

function raceBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#d0ebff', '#f1f8ff');
  // The track.
  rr(ctx, 0, 14, w, 152, 0, '#e8590c', null);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
  for (const y of [14, 64, 114, 166]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(PX(-175) - 3, 14, 6, 152);
  for (let r = 0; r < 10; r++) for (let c = 0; c < 2; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#1e2a3a' : '#ffffff';
    ctx.fillRect(PX(185) - 8 + c * 8, 14 + r * 15.2, 8, 15.2);
  }
  // The graph panel, grid and axes.
  rr(ctx, 30, 176, 900, 400, 18, '#ffffff', '#1e2a3a', 4);
  ctx.strokeStyle = '#dee2e6'; ctx.lineWidth = 2;
  for (let s = 5; s <= 20; s += 5) { ctx.beginPath(); ctx.moveTo(PX(-175 + s * 18), PY(-70)); ctx.lineTo(PX(-175 + s * 18), PY(92)); ctx.stroke(); }
  for (let m = 25; m <= 100; m += 25) { ctx.beginPath(); ctx.moveTo(PX(-175), PY(-70 + m * 1.6)); ctx.lineTo(PX(190), PY(-70 + m * 1.6)); ctx.stroke(); }
  ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(PX(-175), PY(94)); ctx.lineTo(PX(-175), PY(-70)); ctx.lineTo(PX(195), PY(-70)); ctx.stroke();
  for (let s = 0; s <= 20; s += 5) text(ctx, String(s), PX(-175 + s * 18), PY(-81), 22);
  text(ctx, 'time (s)', 922, PY(-58), 20, '#1e2a3a', 'right');
  for (let m = 0; m <= 100; m += 25) text(ctx, String(m), PX(-181), PY(-70 + m * 1.6), 22, '#1e2a3a', 'right');
  ctx.save(); ctx.translate(PX(-222), PY(10)); ctx.rotate(-Math.PI / 2); text(ctx, 'distance (m)', 0, 0, 22); ctx.restore();
  // The key.
  rr(ctx, PX(-168), PY(88), 170, 104, 12, 'rgba(255,255,255,0.9)', '#adb5bd', 3);
  [['Dog', '#f76707'], ['Runner', '#1c7ed6'], ['Walker', '#2f9e44']].forEach(([n, c], i) => {
    const y = PY(88) + 20 + i * 32;
    ctx.strokeStyle = c; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(PX(-160), y); ctx.lineTo(PX(-138), y); ctx.stroke();
    text(ctx, n, PX(-130), y, 22, '#1e2a3a', 'left');
  });
}

function racerScript(who, colour, distance) {
  return `
when flag clicked:
    point in direction -90
    go to x: -175 y: ${LANES[who]}
    go to "front" layer

when I receive "go":
    set "gx" to -175
    set "gy" to -70
    set pen size to 5
    set pen color to "${colour}"
    go to x: -175 y: ${LANES[who]}
    repeat until ((racing) = 0):
${distance}
        pen up
        go to x: (gx) y: (gy)
        set "gx" to (-175 + ((time) * 18))
        set "gy" to (-70 + ((d) * 1.6))
        pen down
        go to x: (gx) y: (gy)
        pen up
        go to x: (-175 + ((d) * 3.6)) y: ${LANES[who]}
`;
}

const distanceTime = {
  id: 'distance-time-graphs', title: 'Distance-Time Graphs: The Great Race', kind: 'Simulation', grades: [6, 8], subject: 'Physics & Chemistry',
  blurb: 'A dog, a runner and a walker race, and each one draws its own line on a distance-time graph. Read the graph to find their speeds.',
  learn: 'On a distance-time graph, a steeper line means a faster speed, a straight line means a steady speed, and a flat line means stopped. Speed = distance ÷ time, in metres per second.',
  backdrops: [{ name: 'Race', paint: raceBackdrop }],
  variables: { time: 0, tenths: 0, racing: 0, speed: 5, score: 0, far: 0, took: 0 },
  monitors: [['time', 'normal', 6, 3], ['speed', 'normal', 6, 25]],
  sprites: [
    { name: 'Dog', costumes: [['dog', emoji('🐕', 64)]], x: -175, y: LANES.Dog, size: 70, rotationStyle: 'left-right', variables: { gx: -175, gy: -70, d: 0 } },
    { name: 'Runner', costumes: [['runner', emoji('🏃', 64)]], x: -175, y: LANES.Runner, size: 70, rotationStyle: 'left-right', variables: { gx: -175, gy: -70, d: 0 } },
    { name: 'Walker', costumes: [['walker', emoji('🚶', 64)]], x: -175, y: LANES.Walker, size: 70, rotationStyle: 'left-right', variables: { gx: -175, gy: -70, d: 0 } },
  ],
  sounds: ['whoosh', 'win', 'hit', 'tada', 'click'],
  scripts: {
    Stage: `
when flag clicked:
    set "speed" to 5
    set "time" to 0
    set "racing" to 0
    set "score" to 0
    erase all
    show caption "A race! As each racer moves, it plots its DISTANCE (up) against TIME (across) on the graph."
    wait 2 seconds
    broadcast "race"

when I receive "race":
    erase all
    set "racing" to 1
    set "tenths" to 0
    set "time" to 0
    start sound "whoosh"
    broadcast "go"
    show caption "The race clock runs 6 times faster than real life. Watch the slope of each line."
    repeat 200:
        change "tenths" by 1
        set "time" to ((tenths) / 10)
    wait 0.2 seconds
    set "racing" to 0
    start sound "tada"
    show caption "Steeper = faster. Flat = stopped. Q = questions, UP/DOWN = runner's speed, SPACE = race again."

when "space" key pressed:
    if ((racing) = 0) then:
        broadcast "race"

when "up arrow" key pressed:
    if (((racing) = 0) and ((speed) < 8)) then:
        change "speed" by 1
        start sound "click"
        show caption (join (join "The runner's speed is now " (speed)) " m/s. Press SPACE to race and see the new slope.")

when "down arrow" key pressed:
    if (((racing) = 0) and ((speed) > 1)) then:
        change "speed" by -1
        start sound "click"
        show caption (join (join "The runner's speed is now " (speed)) " m/s. Press SPACE to race and see the new slope.")

when "q" key pressed:
    if ((racing) = 0) then:
        set "score" to 0
        ask "Read the green line: how many metres did the WALKER go in 20 seconds?" and wait
        if ((answer) = (1.5 * 20)) then:
            change "score" by 1
            start sound "win"
            show caption "Yes: 30 m in 20 s is 1.5 metres per second, about how fast people walk."
        else:
            start sound "hit"
            show caption "The green line ends at 30 m when the time is 20 s."
        wait 1.5 seconds
        set "far" to ((speed) * 20)
        if ((far) > 100) then:
            set "far" to 100
        set "took" to ((round (((far) / (speed)) * 10)) / 10)
        ask (join (join (join (join "The runner went " (far)) " m in ") (took)) " s. Speed = distance ÷ time. What was the speed in m/s?") and wait
        if ((answer) = (speed)) then:
            change "score" by 1
            start sound "win"
            show caption (join (join (join (join (join (far) " ÷ ") (took)) " = ") (speed)) " metres per second. Right!")
        else:
            start sound "hit"
            show caption (join (join (join (join (join (far) " ÷ ") (took)) " = ") (speed)) " metres per second.")
        wait 1.5 seconds
        ask "The orange line goes flat. For how many seconds did the DOG stop to sniff?" and wait
        if ((answer) = (10 - 4)) then:
            change "score" by 1
            start sound "win"
            show caption "Yes: flat from 4 s to 10 s, 6 seconds. A flat line means the distance is not changing."
        else:
            start sound "hit"
            show caption "It is flat from 4 s to 10 s: 6 seconds. A flat line means the distance is not changing."
        wait 1.5 seconds
        ask "Which line is steepest at the very start: dog, runner or walker?" and wait
        if ((answer) contains "dog" ?) then:
            change "score" by 1
            start sound "win"
            show caption (join (join "Yes! The dog starts at 10 m/s, the fastest. You scored " (score)) " out of 4.")
        else:
            start sound "hit"
            show caption (join (join "The dog: it starts at 10 m/s, the fastest. You scored " (score)) " out of 4.")
`,
    Dog: racerScript('Dog', '#f76707', `
        if ((time) < 4) then:
            set "d" to ((time) * 10)
            say ""
        else:
            if ((time) < 10) then:
                set "d" to 40
                say "Sniff!"
            else:
                say ""
                if ((time) < 16) then:
                    set "d" to (40 + (((time) - 10) * 10))
                else:
                    set "d" to 100`),
    Runner: racerScript('Runner', '#1c7ed6', `
        set "d" to ((speed) * (time))
        if ((d) > 100) then:
            set "d" to 100`),
    Walker: racerScript('Walker', '#2f9e44', `
        set "d" to (1.5 * (time))`),
  },
  picture: [[170]],
  check: [{ frames: 360 }, { expect: { time: 20, racing: 0 } }, { press: 'q' }, { frames: 10 }, { answer: '30' }, { frames: 120 }, { answer: '5' }, { frames: 120 },
    { answer: '6' }, { frames: 120 }, { answer: 'the dog' }, { frames: 30 }, { expect: { score: 4 } },
    { press: 'up arrow' }, { frames: 10 }, { expect: { speed: 6 } }, { press: 'space' }, { frames: 300 }, { expect: { time: 20, racing: 0 } }],
};

// --- 4. Conservation of Mass (Physics & Chemistry) -------------------------------------------------

function atomPainter(letter, r, fill, ink) {
  const R = r * 2;
  return paint(R * 2 + 10, R * 2 + 10, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2 - R * 0.35, h / 2 - R * 0.35, R * 0.1, w / 2, h / 2, R);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, fill);
    g.addColorStop(1, fill);
    ctx.beginPath(); ctx.arc(w / 2, h / 2, R, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
    text(ctx, letter, w / 2, h / 2 + 2, Math.round(R * 1.05), ink);
  });
}

function labBackdrop(after) {
  return (ctx, w, h) => {
    vgrad(ctx, 0, 0, w, h, '#fff4e6', '#e7f5ff');
    rr(ctx, 0, 600, w, 120, 0, '#b08968', null);
    // The equation strip.
    rr(ctx, 40, 52, 880, 70, 18, '#ffffff', '#1e2a3a', 4);
    text(ctx, after ? 'CH₄  +  2 O₂   →   CO₂  +  2 H₂O' : 'methane  +  oxygen   →   ?', 480, 88, 40, '#1e2a3a');
    // The two boxes and the arrow.
    rr(ctx, 20, 136, 440, 314, 22, after ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.9)', '#1e2a3a', 4);
    rr(ctx, 500, 136, 440, 314, 22, after ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.45)', '#1e2a3a', 4);
    text(ctx, 'BEFORE (reactants)', 240, 162, 26, '#c92a2a');
    text(ctx, 'AFTER (products)', 720, 162, 26, '#2b8a3e');
    poly(ctx, [[462, 280], [480, 280], [480, 266], [498, 290], [480, 314], [480, 300], [462, 300]], '#ffd43b', '#1e2a3a', 3);
    const was = after ? '#adb5bd' : '#1e2a3a';
    text(ctx, 'CH₄ (methane)', PX(-165), PY(-12), 22, was);
    text(ctx, 'O₂', PX(-70), PY(40), 22, was);
    text(ctx, 'O₂', PX(-70), PY(-17), 22, was);
    if (after) text(ctx, '(the atoms have moved)', 240, 420, 20, '#adb5bd', 'center', 600);
    if (after) {
      text(ctx, 'CO₂ (carbon dioxide)', PX(120), PY(36), 22);
      text(ctx, 'H₂O (water)', PX(70), PY(-36), 22);
      text(ctx, 'H₂O (water)', PX(170), PY(-36), 22);
    }
  };
}

// Each atom's place before and after: [element, x0, y0, x1, y1].
const ATOMS = [
  ['C', -165, 35, 120, 62],
  ['H', -185, 55, 50, -16], ['H', -145, 55, 90, -16], ['H', -185, 15, 150, -16], ['H', -145, 15, 190, -16],
  ['O', -84, 62, 88, 62], ['O', -56, 62, 152, 62], ['O', -84, 5, 70, 0], ['O', -56, 5, 170, 0],
];

const conservation = {
  id: 'conservation-of-mass', title: 'Conservation of Mass: Count the Atoms', kind: 'Animation', grades: [7, 8], subject: 'Physics & Chemistry',
  blurb: 'Burn methane in oxygen and watch the atoms swap partners. Count them before and after, and weigh them on the scale.',
  learn: 'In a chemical reaction, atoms are rearranged into new substances, but none are made or destroyed, so the total mass stays the same (the law of conservation of mass). That is why a chemical equation must be balanced: CH₄ + 2 O₂ → CO₂ + 2 H₂O.',
  backdrops: [{ name: 'Before', paint: labBackdrop(false) }, { name: 'After', paint: labBackdrop(true) }],
  variables: { carbon: 0, hydrogen: 0, oxygen: 0, mass: 0, massBefore: 0, massAfter: 0, busy: 0, score: 0 },
  monitors: [['carbon', 'normal', 8, 4], ['hydrogen', 'normal', 118, 4], ['oxygen', 'normal', 240, 4], ['mass', 'normal', 362, 4]],
  sounds: ['win', 'hit', 'magic'],
  sprites: [
    { name: 'Atom', costumes: [['C', atomPainter('C', 17, '#495057', '#ffffff')], ['H', atomPainter('H', 11, '#f8f9fa', '#1e2a3a')], ['O', atomPainter('O', 15, '#fa5252', '#ffffff')]], x: 0, y: 0, visible: false, variables: { idx: 0, x0: 0, y0: 0, x1: 0, y1: 0 } },
    { name: 'Flame', costumes: [['flame', emoji('🔥', 80)]], x: 0, y: 30, size: 80, visible: false, sounds: ['explosion'] },
    { name: 'Scale', costumes: [['scale', emoji('⚖️', 80)]], x: 0, y: -72, size: 75 },
  ],
  scripts: {
    Atom: `
when flag clicked:
    hide
    set "idx" to 1
    repeat 9:
        create clone of "myself"
        change "idx" by 1
    broadcast "run"

when I start as a clone:
${ATOMS.map(([el, x0, y0, x1, y1], i) => `    if ((idx) = ${i + 1}) then:
        switch costume to "${el}"
        set "x0" to ${x0}
        set "y0" to ${y0}
        set "x1" to ${x1}
        set "y1" to ${y1}`).join('\n')}
    go to x: (x0) y: (y0)
    show

when I receive "home":
    go to x: (x0) y: (y0)

when I receive "count":
    if ((idx) = 1) then:
        change "carbon" by 1
    if (((idx) > 1) and ((idx) < 6)) then:
        change "hydrogen" by 1
    if (((idx) > 5) and ((idx) < 10)) then:
        change "oxygen" by 1

when I receive "react":
    repeat 15:
        change x by (pick random -3 to 3)
        change y by (pick random -3 to 3)
    glide 1.5 secs to x: (x1) y: (y1)
`,
    Stage: `
when I receive "run":
    set "busy" to 1
    switch backdrop to "Before"
    broadcast "home" and wait
    set "carbon" to 0
    set "hydrogen" to 0
    set "oxygen" to 0
    broadcast "count" and wait
    set "massBefore" to (((12 * (carbon)) + (hydrogen)) + (16 * (oxygen)))
    set "mass" to (massBefore)
    set "massAfter" to 0
    broadcast "weigh"
    show caption "Methane (CH₄) and oxygen (O₂). Count the atoms BEFORE: 1 carbon, 4 hydrogen and 4 oxygen."
    wait 4 seconds
    show caption "Each carbon atom has about 12 units of mass, hydrogen 1 and oxygen 16. So: 12 + 4 + 64 = 80 units."
    wait 4 seconds
    show caption "Now it burns! The bonds break, and the same atoms join up in new ways..."
    start sound "magic"
    broadcast "react" and wait
    switch backdrop to "After"
    set "carbon" to 0
    set "hydrogen" to 0
    set "oxygen" to 0
    broadcast "count" and wait
    set "massAfter" to (((12 * (carbon)) + (hydrogen)) + (16 * (oxygen)))
    set "mass" to (massAfter)
    broadcast "weigh"
    show caption "AFTER: carbon dioxide and 2 waters. The same 9 atoms, so still 80 units. SPACE = again, Q = quiz."
    set "busy" to 0

when "space" key pressed:
    if ((busy) = 0) then:
        broadcast "run"

when "q" key pressed:
    if ((busy) = 0) then:
        set "score" to 0
        ask "How many OXYGEN atoms were there before the reaction?" and wait
        if ((answer) = (oxygen)) then:
            change "score" by 1
            start sound "win"
            show caption "Yes, 4: two O₂ molecules. And there are 4 after: 2 in CO₂ and 1 in each water."
        else:
            start sound "hit"
            show caption "4: two O₂ molecules of 2 atoms each. There are 4 after, too."
        wait 2 seconds
        ask "How many HYDROGEN atoms are in the two water molecules (2 H₂O)?" and wait
        if ((answer) = (2 * 2)) then:
            change "score" by 1
            start sound "win"
            show caption "Right: 2 × 2 = 4, the same 4 hydrogen atoms that were in the methane."
        else:
            start sound "hit"
            show caption "Each H₂O has 2 hydrogen atoms, so 2 × 2 = 4, the same 4 that were in the methane."
        wait 2 seconds
        ask "Balance it: 2 H₂ + ? O₂ → 2 H₂O. How many O₂ molecules are needed?" and wait
        if ((answer) = 1) then:
            change "score" by 1
            start sound "win"
            show caption "Yes, 1. Two waters need 2 oxygen atoms, and one O₂ has exactly 2."
        else:
            start sound "hit"
            show caption "Just 1: two waters need 2 oxygen atoms, and one O₂ has 2."
        wait 2 seconds
        ask "16 g of methane burns with 64 g of oxygen. What is the mass of the products, in grams?" and wait
        if ((answer) = (16 + 64)) then:
            change "score" by 1
            start sound "win"
            show caption (join (join "Yes, 80 g: mass is conserved. You scored " (score)) " out of 4.")
        else:
            start sound "hit"
            show caption (join (join "16 + 64 = 80 g: no atoms are lost, so no mass is lost. You scored " (score)) " out of 4.")
`,
    Flame: `
when flag clicked:
    hide

when I receive "react":
    go to "front" layer
    show
    start sound "explosion"
    repeat 12:
        set size to (pick random 70 to 95) %
        wait 0.12 seconds
    hide
`,
    Scale: `
when I receive "weigh":
    repeat 3:
        turn right 8 degrees
        wait 0.1 seconds
        turn left 16 degrees
        wait 0.1 seconds
        turn right 8 degrees
`,
  },
  picture: [[700]],
  check: [{ frames: 760 }, { expect: { massBefore: 80, massAfter: 80, carbon: 1, hydrogen: 4, oxygen: 4, busy: 0 } },
    { press: 'q' }, { frames: 10 }, { answer: '4' }, { frames: 150 }, { answer: '4' }, { frames: 150 }, { answer: '1' }, { frames: 150 }, { answer: '80' }, { frames: 30 },
    { expect: { score: 4 } }],
};

// --- 5. Integers on a Thermometer (Math) ----------------------------------------------------------

// The scale: y = 30 + 5 × temperature, from -20 °C (y = -70) to 20 °C (y = 130).
function thermoBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#a5d8ff', '#e7f5ff');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(380, 600); ctx.quadraticCurveTo(620, 470, 960, 560); ctx.lineTo(960, 720); ctx.lineTo(380, 720); ctx.fill();
  ctx.fillStyle = '#e3f2ff';
  ctx.beginPath(); ctx.moveTo(0, 640); ctx.quadraticCurveTo(400, 560, 960, 650); ctx.lineTo(960, 720); ctx.lineTo(0, 720); ctx.fill();
  const r = seeded(5);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(420 + r() * 540, r() * 520, 2 + r() * 3, 0, Math.PI * 2); ctx.fill(); }
  // The board and the thermometer.
  rr(ctx, 70, 30, 300, 600, 24, '#fff9db', '#1e2a3a', 5);
  text(ctx, '°C', 180, 62, 30);
  rr(ctx, 164, 84, 32, 460, 16, '#ffffff', '#1e2a3a', 4);
  for (let t = -20; t <= 20; t++) {
    const y = PY(30 + 5 * t);
    const big = t % 5 === 0;
    ctx.strokeStyle = t === 0 ? '#1971c2' : '#1e2a3a';
    ctx.lineWidth = big ? 4 : 2;
    ctx.beginPath(); ctx.moveTo(198, y); ctx.lineTo(big ? 224 : 210, y); ctx.stroke();
    if (big) text(ctx, String(t), 152, y, 26, t < 0 ? '#1971c2' : t > 0 ? '#c92a2a' : '#1e2a3a', 'right');
  }
  ctx.strokeStyle = '#1971c2'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(224, PY(30)); ctx.lineTo(356, PY(30)); ctx.stroke(); ctx.setLineDash([]);
  rr(ctx, 382, PY(92) - 20, 196, 40, 12, 'rgba(255,255,255,0.85)', '#1971c2', 3);
  text(ctx, '0 °C: water freezes', 480, PY(92), 20, '#1971c2', 'center', 600);
  text(ctx, 'positive', 300, PY(110), 22, '#c92a2a', 'center', 600);
  text(ctx, 'negative', 300, PY(-40), 22, '#1971c2', 'center', 600);
  ctx.beginPath(); ctx.arc(180, PY(-88), 30, 0, Math.PI * 2); ctx.fillStyle = '#e03131'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#1e2a3a'; ctx.stroke();
}

const thermometer = {
  id: 'thermometer-integers', title: 'Integers on a Thermometer', kind: 'Quiz', grades: [6, 7], subject: 'Math',
  blurb: 'A thermometer is a number line standing up. Warm up, cool down and cross zero, and work out the new temperature with negative numbers.',
  learn: 'Negative numbers are below zero on a number line, like temperatures below 0 °C. Adding moves up, subtracting moves down, the difference between two temperatures is how far apart they are, and taking away a negative is the same as adding: 2 − (−6) = 8.',
  backdrops: [{ name: 'Winter', paint: thermoBackdrop }],
  variables: { temp: 10, goal: 0, delta: 0, steps: 0, score: 0, free: 0 },
  monitors: [['temp', 'normal', 392, 8], ['steps', 'normal', 392, 32]],
  sounds: ['click'],
  sprites: [
    { name: 'Mercury', costumes: [['pen', circle(2, '#e03131', null)]], x: -150, y: -84, visible: false },
    { name: 'Marker', costumes: [['arrow', paint(70, 40, (ctx) => { poly(ctx, [[4, 20], [30, 4], [30, 13], [66, 13], [66, 27], [30, 27], [30, 36]], '#ffd43b', '#1e2a3a', 3); })]], x: -118, y: 80 },
    { name: 'Water', costumes: [['ice', emoji('🧊', 80)], ['mix', paint(150, 90, (ctx) => {
      ctx.font = `64px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🧊', 45, 48); ctx.fillText('💧', 108, 48);
    })], ['water', emoji('💧', 80)]], x: -10, y: 130, size: 80 },
    { name: 'Riley', lib: 'toon-riley', use: ['idle', 'talk', 'think', 'cheer0'], x: 125, y: -32, size: 48, sounds: ['win', 'hit'] },
  ],
  scripts: {
    Stage: `
when I receive "move":
    set "steps" to 0
    repeat ("abs" of (delta)):
        if ((delta) > 0) then:
            change "temp" by 1
        else:
            change "temp" by -1
        change "steps" by 1
        start sound "click"
        wait 0.12 seconds

when "up arrow" key pressed:
    if (((free) = 1) and ((temp) < 20)) then:
        change "temp" by 1

when "down arrow" key pressed:
    if (((free) = 1) and ((temp) > -20)) then:
        change "temp" by -1
`,
    Mercury: `
when flag clicked:
    hide
    forever:
        erase all
        set pen color to "#e03131"
        set pen size to 16
        go to x: -150 y: -84
        pen down
        go to x: -150 y: (30 + (5 * (temp)))
        pen up
`,
    Marker: `
when flag clicked:
    forever:
        go to x: -118 y: (30 + (5 * (temp)))
`,
    Water: `
when flag clicked:
    forever:
        if ((temp) < 0) then:
            switch costume to "ice"
        else:
            if ((temp) = 0) then:
                switch costume to "mix"
            else:
                switch costume to "water"
`,
    Riley: `
when flag clicked:
    set "temp" to 10
    set "score" to 0
    set "free" to 0
    set "steps" to 0
    switch costume to "talk"
    show caption "A thermometer is a NUMBER LINE standing up. Numbers below zero are NEGATIVE: -5 is 5 below zero."
    say "It's 10 °C this evening, and it's getting colder..." for 3 seconds
    set "delta" to -16
    broadcast "move" and wait
    show caption "It fell 16 degrees: 10 - 16 = -6. Below 0 °C, water freezes into ice."
    say "Brrr! -6 °C. Now you try some." for 3 seconds
    switch costume to "think"
    set "temp" to -8
    set "goal" to ((temp) + 13)
    hide caption
    ask "It is -8 °C at dawn. By noon it warms up by 13 degrees. What is the temperature at noon?" and wait
    set "delta" to 13
    broadcast "move" and wait
    if ((answer) = (goal)) then:
        change "score" by 1
        start sound "win"
        say "Yes! -8 + 13 = 5. Eight steps up to zero, then five more." for 3 seconds
    else:
        start sound "hit"
        say "-8 + 13 = 5. Eight steps up to zero, then five more." for 3 seconds
    set "temp" to 4
    set "goal" to ((temp) - 11)
    hide caption
    ask "It is 4 °C. Overnight the temperature drops by 11 degrees. What is it now?" and wait
    set "delta" to -11
    broadcast "move" and wait
    if ((answer) = (goal)) then:
        change "score" by 1
        start sound "win"
        say "Right! 4 - 11 = -7. Four down to zero, then seven more." for 3 seconds
    else:
        start sound "hit"
        say "4 - 11 = -7. Four down to zero, then seven more." for 3 seconds
    set "temp" to -18
    set "goal" to (4 - -18)
    hide caption
    ask "A freezer is at -18 °C and a fridge is at 4 °C. How many degrees warmer is the fridge?" and wait
    set "delta" to (goal)
    broadcast "move" and wait
    if ((answer) = (goal)) then:
        change "score" by 1
        start sound "win"
        say "Yes! Count the steps: 18 up to zero and 4 more is 22. So 4 - (-18) = 22." for 4 seconds
    else:
        start sound "hit"
        say "Count the steps: 18 up to zero and 4 more is 22. So 4 - (-18) = 22." for 4 seconds
    set "temp" to -6
    set "goal" to (2 - -6)
    hide caption
    ask "What is 2 - (-6)? (How far is it from -6 up to 2?)" and wait
    set "delta" to (goal)
    broadcast "move" and wait
    if ((answer) = (goal)) then:
        change "score" by 1
        start sound "win"
        say "Yes, 8! Taking away a negative is the same as adding: 2 + 6 = 8." for 4 seconds
    else:
        start sound "hit"
        say "It's 8. Taking away a negative is the same as adding: 2 + 6 = 8." for 4 seconds
    switch costume to "cheer0"
    set "free" to 1
    show caption (join (join "You scored " (score)) " out of 4! Now use UP and DOWN to change the temperature yourself.")
    say "Can you make it freeze?" for 3 seconds
    switch costume to "idle"
`,
  },
  picture: [[300]],
  check: [{ frames: 300 }, { answer: '5' }, { frames: 100 }, { expect: { temp: 5, steps: 13 } }, { frames: 60 }, { answer: '-7' }, { frames: 90 }, { expect: { temp: -7 } },
    { frames: 60 }, { answer: '22' }, { frames: 110 }, { expect: { temp: 4, steps: 22 } }, { frames: 130 }, { answer: '8' }, { frames: 200 }, { expect: { score: 4, temp: 2, free: 1 } },
    { press: 'down arrow' }, { frames: 5 }, { expect: { temp: 1 } }],
};

// --- 6. Fill the Box: Volume and Surface Area (Math) ----------------------------------------------

// Isometric cubes 24 steps on a side. Cube (i, j, k) is drawn centred at
// x = -110 + (i - j) × 20.8, y = 20 - (i + j) × 12 + k × 24.
function isoCube() {
  return paint(90, 100, (ctx) => {
    const c = [45, 50];
    const top = [45, 2]; const ur = [86.6, 26]; const lr = [86.6, 74]; const bot = [45, 98]; const ll = [3.4, 74]; const ul = [3.4, 26];
    poly(ctx, [top, ur, c, ul], '#ffe066', '#1e2a3a', 3);
    poly(ctx, [ul, c, bot, ll], '#fcc419', '#1e2a3a', 3);
    poly(ctx, [c, ur, lr, bot], '#f08c00', '#1e2a3a', 3);
  });
}

// The corner (a, b, c) of the box, in cube units, as a stage point.
function isoPoint(a, b, c) {
  return `go to x: (-110 + ((${a} - ${b}) * 20.8)) y: ((20 - (((${a} + ${b}) - 1) * 12)) + ((${c} - 0.5) * 24))`;
}

function boxOutline() {
  const L = '(length)'; const W = '(width)'; const H = '(height)';
  const loops = [
    [[0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0], [0, 0, 0]],
    [[0, 0, H], [L, 0, H], [L, W, H], [0, W, H], [0, 0, H]],
    [[0, 0, 0], [0, 0, H]], [[L, 0, 0], [L, 0, H]], [[L, W, 0], [L, W, H]], [[0, W, 0], [0, W, H]],
  ];
  return loops.map((pts) => pts.map((p, i) => `    ${isoPoint(...p)}${i === 0 ? '\n    pen down' : ''}`).join('\n') + '\n    pen up').join('\n');
}

function boxBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#fff0f6', '#e5dbff');
  ctx.strokeStyle = 'rgba(132,94,247,0.18)'; ctx.lineWidth = 2;
  for (let x = -720; x < 1700; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 720); ctx.lineTo(x + 720 / Math.tan(Math.PI / 6) * 0.58, 0); ctx.stroke();
  }
  rr(ctx, 560, 20, 386, 560, 26, 'rgba(255,255,255,0.92)', '#1e2a3a', 4);
  text(ctx, 'FILL THE BOX', 753, 58, 34, '#7048e8');
  text(ctx, 'Volume = length × width × height', 753, 104, 22, '#1e2a3a', 'center', 600);
  text(ctx, 'Surface area = 2(lw + lh + wh)', 753, 136, 22, '#1e2a3a', 'center', 600);
  text(ctx, 'Click a button to grow the box.  Q = quiz', 753, 548, 19, '#495057', 'center', 600);
}

const prism = {
  id: 'prism-volume', title: 'Fill the Box: Volume and Surface Area', kind: 'Simulation', grades: [6, 7], subject: 'Math',
  blurb: 'Fill a box with unit cubes, one layer at a time, and see why volume is length × width × height.',
  learn: 'The volume of a rectangular prism is the number of unit cubes that fill it: one layer holds length × width cubes, and there are height layers, so V = l × w × h (cubic units). Its surface area is the total area of its six faces, 2(lw + lh + wh) square units.',
  backdrops: [{ name: 'Box', paint: boxBackdrop }],
  variables: { length: 4, width: 3, height: 2, cubes: 0, boxVolume: 0, surfaceArea: 0, building: 0, score: 0 },
  monitors: [['length', 'normal', 395, 80], ['width', 'normal', 395, 112], ['height', 'normal', 395, 144], ['cubes', 'normal', 300, 182], ['boxVolume', 'normal', 300, 206], ['surfaceArea', 'normal', 300, 230]],
  sounds: ['win', 'hit', 'tada'],
  sprites: [
    { name: 'Cube', costumes: [['cube', isoCube()]], x: -110, y: 20, visible: false, variables: { i: 0, j: 0, k: 0 }, sounds: ['pop'] },
    { name: 'Length +1', costumes: [['button', label('Length +1', '#ffd8a8', '#1e2a3a', 22)]], x: 100, y: 90, sounds: ['click'] },
    { name: 'Width +1', costumes: [['button', label('Width +1', '#b2f2bb', '#1e2a3a', 22)]], x: 100, y: 58, sounds: ['click'] },
    { name: 'Height +1', costumes: [['button', label('Height +1', '#a5d8ff', '#1e2a3a', 22)]], x: 100, y: 26, sounds: ['click'] },
  ],
  scripts: {
    Cube: `
when flag clicked:
    hide
    set "length" to 4
    set "width" to 3
    set "height" to 2
    set "score" to 0
    show caption "How many unit cubes fit in this box? Let's fill it one cube at a time."
    wait 1.5 seconds
    broadcast "build" and wait
    show caption "One layer holds 4 × 3 = 12 cubes, and there are 2 layers: 12 × 2 = 24. So V = length × width × height."

when I receive "build":
    set "building" to 1
    erase all
    set "cubes" to 0
    set "boxVolume" to (((length) * (width)) * (height))
    set "surfaceArea" to (2 * ((((length) * (width)) + ((length) * (height))) + ((width) * (height))))
    set pen color to "#7048e8"
    set pen size to 3
${boxOutline()}
    show
    set "k" to 0
    repeat (height):
        set "color" effect to ((k) * 35)
        set "i" to 0
        repeat (length):
            set "j" to 0
            repeat (width):
                go to x: (-110 + (((i) - (j)) * 20.8)) y: ((20 - (((i) + (j)) * 12)) + ((k) * 24))
                stamp
                change "cubes" by 1
                change "j" by 1
            change "i" by 1
        start sound "pop"
        change "k" by 1
    hide
    set "building" to 0
`,
    'Length +1': `
when this sprite clicked:
    if ((building) = 0) then:
        start sound "click"
        change "length" by 1
        if ((length) > 6) then:
            set "length" to 1
        broadcast "build" and wait
        show caption (join (join (join (join "Each layer: " (length)) " × ") (width)) (join (join " cubes. Total: " (cubes)) " cubes."))
`,
    'Width +1': `
when this sprite clicked:
    if ((building) = 0) then:
        start sound "click"
        change "width" by 1
        if ((width) > 4) then:
            set "width" to 1
        broadcast "build" and wait
        show caption (join (join (join (join "Each layer: " (length)) " × ") (width)) (join (join " cubes. Total: " (cubes)) " cubes."))
`,
    'Height +1': `
when this sprite clicked:
    if ((building) = 0) then:
        start sound "click"
        change "height" by 1
        if ((height) > 5) then:
            set "height" to 1
        broadcast "build" and wait
        show caption (join (join (join (join "Each layer: " (length)) " × ") (width)) (join (join " cubes. Total: " (cubes)) " cubes."))
`,
    Stage: `
when "q" key pressed:
    if ((building) = 0) then:
        set "score" to 0
        ask "A box is 5 cubes long, 3 wide and 4 high. How many cubes fill it?" and wait
        set "length" to 5
        set "width" to 3
        set "height" to 4
        broadcast "build" and wait
        if ((answer) = (boxVolume)) then:
            change "score" by 1
            start sound "win"
            show caption "Yes! 5 × 3 = 15 in a layer, and 4 layers: 15 × 4 = 60 cubes."
        else:
            start sound "hit"
            show caption "5 × 3 = 15 in a layer, and 4 layers: 15 × 4 = 60 cubes."
        ask "Now its surface area: how many cube faces cover the outside of the whole box?" and wait
        if ((answer) = (surfaceArea)) then:
            change "score" by 1
            start sound "win"
            show caption "Right! 2 × (15 + 20 + 12) = 94. Top and bottom 15 each, front and back 20, two ends 12."
        else:
            start sound "hit"
            show caption "2 × (15 + 20 + 12) = 94: top and bottom 15 each, front and back 20 each, two ends 12 each."
        wait 2 seconds
        ask "A box holds 36 cubes and its base is 4 by 3. How many layers high is it?" and wait
        set "length" to 4
        set "width" to 3
        set "height" to (36 / (4 * 3))
        broadcast "build" and wait
        if ((answer) = (height)) then:
            change "score" by 1
            start sound "tada"
            show caption (join (join "Yes: 36 ÷ (4 × 3) = 3 layers. You scored " (score)) " out of 3!")
        else:
            start sound "hit"
            show caption (join (join "36 ÷ (4 × 3) = 3 layers. You scored " (score)) " out of 3.")
`,
  },
  picture: [[260]],
  check: [{ frames: 260 }, { expect: { cubes: 24, boxVolume: 24, surfaceArea: 52 } }, { click: 'Length +1' }, { frames: 120 }, { expect: { length: 5, cubes: 30 } },
    { press: 'q' }, { frames: 10 }, { answer: '60' }, { frames: 200 }, { expect: { cubes: 60, boxVolume: 60 } }, { answer: '94' }, { frames: 160 }, { answer: '3' }, { frames: 200 },
    { expect: { score: 3, cubes: 36, height: 3 } }],
};

// --- 7. Maya Numbers (History & Geography) ---------------------------------------------------------

// Three levels, the 1s at the bottom: level n's bars start at y = -40 + 70n.
function stelaBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#2b8a3e', '#0b4f1f');
  const r = seeded(3);
  for (let i = 0; i < 70; i++) {
    const x = r() < 0.5 ? r() * 260 : 700 + r() * 260;
    const y = r() * 720;
    ctx.fillStyle = ['#37b24d', '#2f9e44', '#51cf66', '#1b6e2c'][i % 4];
    ctx.beginPath(); ctx.ellipse(x, y, 40 + r() * 30, 14 + r() * 10, r() * 3, 0, Math.PI * 2); ctx.fill();
  }
  // The carved stone stela.
  rr(ctx, 292, 6, 376, 470, 28, '#c9b79c', '#3b2f22', 7);
  rr(ctx, 312, 26, 336, 430, 20, '#d8c8ae', '#6b5843', 4);
  const s = seeded(9);
  ctx.fillStyle = 'rgba(80,60,40,0.12)';
  for (let i = 0; i < 120; i++) { ctx.beginPath(); ctx.arc(312 + s() * 336, 26 + s() * 430, 1 + s() * 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = 'rgba(80,60,40,0.45)'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
  for (const y of [PY(90), PY(20)]) { ctx.beginPath(); ctx.moveTo(322, y); ctx.lineTo(638, y); ctx.stroke(); }
  ctx.setLineDash([]);
  // The place names, on stone tablets to the left.
  for (const [y, s2] of [[125, '400s'], [55, '20s'], [-15, '1s']]) {
    rr(ctx, PX(-232), PY(y) - 26, 120, 52, 14, '#f1e3c6', '#3b2f22', 4);
    text(ctx, s2, PX(-202), PY(y), 30, '#3b2f22');
  }
  rr(ctx, 10, 10, 250, 34, 10, 'rgba(255,255,255,0.0)', null);
}

const maya = {
  id: 'maya-numbers', title: 'Maya Numbers: Counting in Twenties', kind: 'Quiz', grades: [6, 8], subject: 'History & Geography',
  blurb: 'Write numbers the way the ancient Maya did, with dots, bars and a shell for zero, stacked in levels of twenty.',
  learn: 'The Maya of Mexico and Central America counted in twenties (base 20): a dot is 1, a bar is 5, and a shell is 0, one of the earliest signs for zero anywhere. Each level up is worth 20 times more, like each place in our base-10 numbers is worth 10 times more.',
  backdrops: [{ name: 'Stela', paint: stelaBackdrop }],
  variables: { number: 0, ones: 0, twenties: 0, fourhundreds: 0, levels: 1, score: 0, quiz: 0 },
  monitors: [['number', 'normal', 8, 8], ['fourhundreds', 'normal', 345, 45], ['twenties', 'normal', 345, 115], ['ones', 'normal', 345, 165]],
  sounds: ['win', 'hit', 'chime'],
  sprites: [
    { name: 'Glyph', costumes: [
      ['bar', paint(184, 30, (ctx) => { rr(ctx, 3, 3, 178, 24, 10, '#1f7a8c', '#0b3a44', 4); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(16, 10); ctx.lineTo(168, 10); ctx.stroke(); })],
      ['dot', circle(13, '#1f7a8c', '#0b3a44', 4)],
      ['shell', paint(104, 60, (ctx) => {
        ctx.beginPath(); ctx.ellipse(52, 30, 46, 24, 0, 0, Math.PI * 2); ctx.fillStyle = '#f8f0e0'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#3b2f22'; ctx.stroke();
        ctx.lineWidth = 3;
        for (const dx of [-24, -8, 8, 24]) { ctx.beginPath(); ctx.moveTo(52 + dx * 0.4, 10); ctx.quadraticCurveTo(52 + dx, 30, 52 + dx * 0.4, 50); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(10, 30); ctx.lineTo(94, 30); ctx.stroke();
      })],
    ], x: 0, y: 0, visible: false, variables: { lvl: 0, dd: 0, bars: 0, dots: 0, yy: 0, xx: 0 } },
    { name: 'Scribe', lib: 'toon-maya', use: ['idle', 'talk', 'think', 'cheer0'], x: 205, y: -66, size: 40, sounds: ['win', 'hit', 'chime'] },
  ],
  scripts: {
    Stage: `
when I receive "show":
    set "ones" to ((number) mod 20)
    set "twenties" to (("floor" of ((number) / 20)) mod 20)
    set "fourhundreds" to (("floor" of ((number) / 400)) mod 20)
    if ((number) < 20) then:
        set "levels" to 1
    else:
        if ((number) < 400) then:
            set "levels" to 2
        else:
            set "levels" to 3
    if ((quiz) = 1) then:
        hide variable "number"
        hide variable "ones"
        hide variable "twenties"
        hide variable "fourhundreds"
    else:
        show variable "number"
        show variable "ones"
        if ((levels) > 1) then:
            show variable "twenties"
        else:
            hide variable "twenties"
        if ((levels) > 2) then:
            show variable "fourhundreds"
        else:
            hide variable "fourhundreds"
    broadcast "draw" and wait

when I receive "explain":
    if ((levels) = 1) then:
        show caption (join (join (join (ones) " ones = ") (number)) ". A level holds 0 to 19, then you move up a level.")
    else:
        if ((levels) = 2) then:
            show caption (join (join (join (join (twenties) " × 20 + ") (ones)) " × 1 = ") (number))
        else:
            show caption (join (join (join (join (join (join (fourhundreds) " × 400 + ") (twenties)) " × 20 + ") (ones)) " × 1 = ") (number))
`,
    Glyph: `
when I receive "draw":
    erase all
    show
    set "lvl" to 0
    repeat (levels):
        if ((lvl) = 0) then:
            set "dd" to (ones)
        if ((lvl) = 1) then:
            set "dd" to (twenties)
        if ((lvl) = 2) then:
            set "dd" to (fourhundreds)
        set "yy" to (-40 + ((lvl) * 70))
        if ((dd) = 0) then:
            switch costume to "shell"
            go to x: 0 y: ((yy) + 14)
            stamp
        else:
            set "bars" to ("floor" of ((dd) / 5))
            set "dots" to ((dd) mod 5)
            switch costume to "bar"
            repeat (bars):
                go to x: 0 y: (yy)
                stamp
                change "yy" by 16
            switch costume to "dot"
            set "xx" to (0 - (((dots) - 1) * 10))
            repeat (dots):
                go to x: (xx) y: ((yy) + 2)
                stamp
                change "xx" by 20
        change "lvl" by 1
    hide
`,
    Scribe: `
when flag clicked:
    set "score" to 0
    set "quiz" to 0
    switch costume to "talk"
    show caption "The Maya wrote numbers with just three signs: a DOT is 1, a BAR is 5, and a SHELL is 0."
    set "number" to 7
    broadcast "show" and wait
    say "7 is one bar and two dots." for 3 seconds
    set "number" to 19
    broadcast "show" and wait
    show caption "One level holds 0 to 19. 19 is the biggest: three bars (15) and four dots (4)."
    say "Five dots? No: five dots become a bar!" for 3 seconds
    set "number" to 20
    broadcast "show" and wait
    show caption "20 moves UP a level, the way 10 does in our numbers. The Maya counted in TWENTIES. A shell holds the empty 1s."
    say "One dot up top is one 20." for 4 seconds
    set "number" to 365
    broadcast "show" and wait
    broadcast "explain"
    say "365, the days in our calendar's year: eighteen 20s and five 1s." for 4 seconds
    show caption "Your turn! The bottom level counts 1s, the next 20s, and the next 400s (20 × 20)."
    set "quiz" to 1
    switch costume to "think"
    set "number" to 47
    broadcast "show" and wait
    ask "What number is this?" and wait
    set "quiz" to 0
    broadcast "show" and wait
    broadcast "explain"
    if ((answer) = (number)) then:
        change "score" by 1
        start sound "win"
        say "Yes! Two 20s and seven 1s." for 3 seconds
    else:
        start sound "hit"
        say "Two dots up top are two 20s (40), and a bar and two dots are 7." for 3 seconds
    set "quiz" to 1
    set "number" to 100
    broadcast "show" and wait
    ask "What number is this one?" and wait
    set "quiz" to 0
    broadcast "show" and wait
    broadcast "explain"
    if ((answer) = (number)) then:
        change "score" by 1
        start sound "win"
        say "Right! A bar of 20s is five 20s, and the shell means no 1s." for 3 seconds
    else:
        start sound "hit"
        say "The top bar is five 20s (100), and the shell means no 1s." for 3 seconds
    set "quiz" to 1
    set "number" to 806
    broadcast "show" and wait
    ask "Three levels now! What number is this?" and wait
    set "quiz" to 0
    broadcast "show" and wait
    broadcast "explain"
    if ((answer) = (number)) then:
        change "score" by 1
        start sound "win"
        say "Brilliant! Two 400s, no 20s, and six 1s: 800 + 6." for 3 seconds
    else:
        start sound "hit"
        say "Two 400s (800), a shell for no 20s, and six 1s: 806." for 3 seconds
    switch costume to "cheer0"
    say (join (join "You read " (score)) " out of 3!") for 2 seconds
    switch costume to "talk"
    show caption "In their calendar the Maya made the third level 360 (18 × 20) days. Type any number to see it the Maya way!"
    forever:
        ask "Type a whole number from 0 to 7999:" and wait
        if ((((answer) > -1) and ((answer) < 8000)) and ((round (answer)) = (answer))) then:
            set "number" to (answer)
            start sound "chime"
            broadcast "show" and wait
            broadcast "explain"
        else:
            say "Try a whole number from 0 to 7999." for 2 seconds
`,
  },
  picture: [[420]],
  check: [{ frames: 1080 }, { expect: { number: 47, quiz: 1 } }, { answer: '47' }, { frames: 220 }, { answer: '100' }, { frames: 220 }, { answer: '806' }, { frames: 360 },
    { expect: { score: 3 } }, { answer: '365' }, { frames: 60 }, { expect: { twenties: 18, ones: 5, levels: 2 } }, { answer: '7999' }, { frames: 80 },
    { expect: { fourhundreds: 19, twenties: 19, ones: 19 } }],
};

// --- 8. Tessellations: Which Shapes Tile? (Art & Music) -------------------------------------------

// A regular polygon with sides of 50 steps, one corner pointing straight down, centred.
const TESS = [[3, 'triangle', '#ff6b6b'], [4, 'square', '#ffd43b'], [5, 'pentagon', '#b197fc'], [6, 'hexagon', '#4dabf7'], [8, 'octagon', '#69db7c']];

function polygonPainter(n, fill) {
  const R = 100 / (2 * Math.sin(Math.PI / n));
  const size = Math.ceil(R * 2 + 12);
  return paint(size, size, (ctx) => {
    const pts = [];
    for (let k = 0; k < n; k++) {
      const a = Math.PI / 2 + (k * 2 * Math.PI) / n;
      pts.push([size / 2 + R * Math.cos(a), size / 2 + R * Math.sin(a)]);
    }
    const g = ctx.createRadialGradient(size / 2, size / 2, R * 0.1, size / 2, size / 2, R);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, fill);
    g.addColorStop(1, fill);
    poly(ctx, pts, g, '#1e2a3a', 4);
  });
}

function tessBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#fff9db', '#ffe8cc');
  ctx.strokeStyle = 'rgba(232,89,12,0.12)'; ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y <= h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  rr(ctx, 14, 12, 300, 92, 16, 'rgba(255,255,255,0.9)', '#1e2a3a', 3);
  text(ctx, 'Keys 3, 4, 5, 6, 8: test', 164, 40, 20, '#1e2a3a', 'center', 600);
  text(ctx, 'T: tile   Q: quiz', 164, 74, 20, '#1e2a3a', 'center', 600);
}

// Tile the whole stage: rows and columns of centres, and which way each tile points.
function tilingScript() {
  return `
when I receive "tile":
    erase all
    set "tiles" to 0
    set "angle" to ((180 * ((n) - 2)) / (n))
    set "fit" to (360 / (angle))
    set "gap" to 0
    if ((n) = 4) then:
        switch costume to "square"
        set size to 80 %
        point in direction 135
        set "j" to -4
        repeat 10:
            set "i" to -6
            repeat 13:
                go to x: ((i) * 40) y: (((j) * 40) - 20)
                set "color" effect to ((((i) + (j)) mod 2) * 120)
                show
                stamp
                change "tiles" by 1
                change "i" by 1
            change "j" by 1
    if ((n) = 6) then:
        switch costume to "hexagon"
        set size to 60 %
        point in direction 90
        set "j" to -4
        repeat 9:
            set "i" to -5
            repeat 11:
                go to x: (((i) * 51.96) + (((j) mod 2) * 25.98)) y: ((j) * 45)
                set "color" effect to ((((i) + ((j) * 2)) mod 3) * 60)
                show
                stamp
                change "tiles" by 1
                change "i" by 1
            change "j" by 1
    if ((n) = 3) then:
        switch costume to "triangle"
        set size to 96 %
        set "j" to -4
        repeat 9:
            set "i" to -5
            repeat 11:
                point in direction -90
                go to x: (((i) * 48) + (((j) mod 2) * 24)) y: (((j) * 41.57) + 13.86)
                set "color" effect to 0
                show
                stamp
                point in direction 90
                go to x: ((((i) * 48) + (((j) mod 2) * 24)) + 24) y: (((j) * 41.57) + 27.71)
                set "color" effect to 100
                stamp
                change "tiles" by 2
                change "i" by 1
            change "j" by 1
    hide
    clear graphic effects
`;
}

const tessellations = {
  id: 'tessellations', title: 'Tessellations: Which Shapes Tile?', kind: 'Art', grades: [7, 8], subject: 'Art & Music',
  blurb: 'Fit regular polygons round a corner to find which ones cover a floor with no gaps, then fill the stage with a tiling.',
  learn: 'A tessellation covers a surface with shapes and no gaps or overlaps. Regular polygons tile on their own only if their corner angle, 180 × (n − 2) ÷ n, divides exactly into 360°, so only triangles, squares and hexagons do. Artists from the tile-makers of the Alhambra to M. C. Escher built art from tessellations.',
  backdrops: [{ name: 'Tiles', paint: tessBackdrop }],
  variables: { n: 6, angle: 120, fit: 3, gap: 0, tiles: 0, busy: 1, score: 0 },
  monitors: [['angle', 'normal', 8, 60], ['fit', 'normal', 8, 84], ['gap', 'normal', 8, 108]],
  sprites: [
    { name: 'Tile', costumes: TESS.map(([n, name, c]) => [name, polygonPainter(n, c)]), x: 0, y: 30, visible: false, variables: { k: 0, th: 0, rc: 0, i: 0, j: 0 }, sounds: ['pop'] },
    { name: 'Artist', lib: 'toon-zed', use: ['idle', 'talk', 'think', 'cheer0'], x: 205, y: -38, size: 38, sounds: ['win', 'hit', 'tada'] },
  ],
  scripts: {
    Tile: `
when I receive "around":
    erase all
    clear graphic effects
    set size to 100 %
${TESS.map(([n, name]) => `    if ((n) = ${n}) then:
        switch costume to "${name}"`).join('\n')}
    set "angle" to ((180 * ((n) - 2)) / (n))
    set "fit" to ("floor" of ((360 / (angle)) + 0.0001))
    set "gap" to (360 - ((fit) * (angle)))
    set "rc" to (50 / (2 * ("sin" of (180 / (n)))))
    set "k" to 0
    repeat (fit):
        set "th" to (((k) + 0.5) * (angle))
        go to x: ((rc) * ("cos" of (th))) y: (30 + ((rc) * ("sin" of (th))))
        point in direction (-180 - (th))
        set "color" effect to ((k) * 25)
        show
        stamp
        start sound "pop"
        change "k" by 1
        wait 0.3 seconds
    hide
    if ((gap) > 0) then:
        set pen color to "#e03131"
        set pen size to 6
        go to x: (70 * ("cos" of ((fit) * (angle)))) y: (30 + (70 * ("sin" of ((fit) * (angle)))))
        pen down
        go to x: 0 y: 30
        go to x: 70 y: 30
        pen up
${tilingScript()}`,
    Artist: `
when flag clicked:
    set "score" to 0
    set "busy" to 1
    switch costume to "talk"
    show caption "A TESSELLATION covers a floor with no gaps and no overlaps. Which regular polygons can do it on their own?"
    set "n" to 6
    broadcast "around" and wait
    say "Each hexagon corner is 120°. Three fit: 3 × 120 = 360°. No gap!" for 4 seconds
    set "n" to 5
    broadcast "around" and wait
    say "A pentagon corner is 108°. Three make 324°: a 36° gap, and a fourth would overlap." for 5 seconds
    set "n" to 6
    say "Hexagons fit, so they can tile a whole floor, like a honeycomb." for 3 seconds
    broadcast "tile" and wait
    show caption "Press 3, 4, 5, 6 or 8 to test a shape, T to tile with it, and Q for a quiz."
    switch costume to "idle"
    set "busy" to 0

${[3, 4, 5, 6, 8].map((n) => `when "${n}" key pressed:
    if ((busy) = 0) then:
        set "busy" to 1
        set "n" to ${n}
        broadcast "around" and wait
        broadcast "explain"
        set "busy" to 0
`).join('\n')}
when I receive "explain":
    if ((gap) = 0) then:
        show caption (join (join (join (join (join (join "Each corner is " (angle)) "°. ") (fit)) " fit round a point: ") ((fit) * (angle))) "° exactly. This shape TILES! Press T.")
    else:
        show caption (join (join (join (join (join (join "Each corner is " (angle)) "°. ") (fit)) " fit, leaving a ") (gap)) "° gap. Regular ones cannot tile alone.")

when "t" key pressed:
    if ((busy) = 0) then:
        if ((gap) = 0) then:
            set "busy" to 1
            broadcast "tile" and wait
            show caption (join (join "A tiling of " (tiles)) " tiles with no gaps. Only triangles, squares and hexagons do this alone.")
            set "busy" to 0
        else:
            say "This shape leaves gaps. Press 3, 4 or 6 first." for 3 seconds

when "q" key pressed:
    if ((busy) = 0) then:
        set "busy" to 1
        set "score" to 0
        switch costume to "think"
        ask "What is each corner angle of a regular hexagon, in degrees?" and wait
        if ((answer) = ((180 * (6 - 2)) / 6)) then:
            change "score" by 1
            start sound "win"
            say "Yes: 180 × 4 ÷ 6 = 120°." for 2 seconds
        else:
            start sound "hit"
            say "180 × (6 - 2) ÷ 6 = 120°." for 2 seconds
        ask "How many squares meet at each corner of a square tiling?" and wait
        if ((answer) = (360 / 90)) then:
            change "score" by 1
            start sound "win"
            say "Right: 4 × 90° = 360°." for 2 seconds
        else:
            start sound "hit"
            say "4, because 4 × 90° = 360°." for 2 seconds
        ask "Can regular pentagons tile a floor on their own with no gaps? (yes or no)" and wait
        if ((answer) contains "n" ?) then:
            change "score" by 1
            start sound "win"
            say "Correct! 108° does not divide into 360°." for 2 seconds
        else:
            start sound "hit"
            say "No: 108° does not divide into 360°, so there is always a gap." for 3 seconds
        switch costume to "cheer0"
        start sound "tada"
        show caption (join (join "You scored " (score)) " out of 3! The Dutch artist M. C. Escher turned tilings like these into lizards, fish and birds.")
        set "busy" to 0
`,
  },
  picture: [[545]],
  check: [{ frames: 560 }, { expect: { n: 6, busy: 0, tiles: 99 } }, { press: '5' }, { frames: 60 }, { expect: { angle: 108, fit: 3, gap: 36 } },
    { press: '8' }, { frames: 60 }, { expect: { angle: 135, fit: 2, gap: 90 } }, { press: '4' }, { frames: 60 }, { expect: { fit: 4, gap: 0 } },
    { press: 't' }, { frames: 200 }, { expect: { tiles: 130 } }, { press: '3' }, { frames: 80 }, { expect: { fit: 6, gap: 0 } }, { press: 't' }, { frames: 260 }, { expect: { tiles: 198 } },
    { press: 'q' }, { frames: 10 }, { answer: '120' }, { frames: 80 }, { answer: '4' }, { frames: 80 }, { answer: 'no' }, { frames: 100 }, { expect: { score: 3 } }],
};

// --- 9. Da-DUM: The Beat of a Poem (Language Arts) -------------------------------------------------

const METER = [
  { who: "William Shakespeare, Sonnet 18", line: "Shall I compare thee to a summer's day?", syl: ['Shall', 'I', 'com', 'pare', 'thee', 'to', 'a', 'sum', "mer's", 'day?'], foot: 'iamb' },
  { who: 'Shakespeare, Macbeth (the witches)', line: "Double, double toil and trouble", syl: ['Dou', 'ble,', 'dou', 'ble', 'toil', 'and', 'trou', 'ble'], foot: 'trochee' },
  { who: 'Thomas Gray, Elegy Written in a Country Churchyard', line: "The curfew tolls the knell of parting day", syl: ['The', 'cur', 'few', 'tolls', 'the', 'knell', 'of', 'part', 'ing', 'day'], foot: 'iamb' },
  { who: 'William Blake, The Tyger', line: "Tyger Tyger, burning bright", syl: ['Ty', 'ger', 'Ty', 'ger,', 'burn', 'ing', 'bright'], foot: 'trochee' },
  { who: 'Shakespeare, Romeo and Juliet', line: "But, soft! What light through yonder window breaks?", syl: ['But,', 'soft!', 'what', 'light', 'through', 'yon', 'der', 'win', 'dow', 'breaks?'], foot: 'iamb' },
];
// Iambs are da-DUM, trochees DUM-da: the stress pattern follows from the foot.
const stressOf = (m, i) => (m.foot === 'iamb' ? i % 2 === 1 : i % 2 === 0);
const SYL_GAP = 46;

function syllablePainter(s, stressed) {
  return paint(88, 76, (ctx, w) => {
    if (stressed) rr(ctx, 4, 26, 80, 44, 14, '#ffd43b', '#1e2a3a', 3);
    let px = stressed ? 26 : 22;
    const weight = stressed ? 800 : 500;
    ctx.font = `${weight} ${px}px ${FONT}`;
    while (ctx.measureText(s).width > 76 && px > 12) { px -= 1; ctx.font = `${weight} ${px}px ${FONT}`; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = stressed ? '#1e2a3a' : '#f1f3f5';
    ctx.fillText(s, w / 2, 49);
    // The scansion mark above: / for stressed, a breve for unstressed.
    ctx.strokeStyle = stressed ? '#ffd43b' : '#adb5bd'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    if (stressed) { ctx.moveTo(38, 20); ctx.lineTo(52, 4); } else { ctx.arc(44, 8, 8, 0.15 * Math.PI, 0.85 * Math.PI); }
    ctx.stroke();
  });
}

function meterLineScript(m, n) {
  const count = m.syl.length;
  const start = -((count - 1) * SYL_GAP) / 2;
  const pattern = m.syl.map((_, i) => (stressOf(m, i) ? '/' : '-')).join('');
  const feet = [];
  for (let f = 0; f * 2 < count; f++) {
    const a = start + f * 2 * SYL_GAP - 20;
    const b = start + Math.min(f * 2 + 1, count - 1) * SYL_GAP + 20;
    feet.push(`    set pen color to "${f % 2 ? '#74c0fc' : '#ff8787'}"
    go to x: ${a} y: 8
    pen down
    go to x: ${b} y: 8
    pen up`);
  }
  return `
when I receive "line ${n}":
    erase all
    set "pattern" to "${pattern}"
    set "count" to ${count}
    set "startx" to ${start}
    switch costume to "L${n}S1"
    go to x: (startx) y: 40
    show
    repeat (count):
        stamp
        next costume
        change x by ${SYL_GAP}
    hide
    set pen size to 7
${feet.join('\n')}
`;
}

function meterQuestion(m, n) {
  const right = m.foot === 'iamb' ? '(((answer) contains "iamb" ?) or ((answer) contains "da-dum" ?))' : '(((answer) contains "troch" ?) or ((answer) contains "dum-da" ?))';
  const beat = m.foot === 'iamb' ? 'da-DUM' : 'DUM-da';
  return `    broadcast "line ${n}" and wait
    broadcast "beat" and wait
    ask "Iamb (da-DUM) or trochee (DUM-da)?" and wait
    if ${right} then:
        change "score" by 1
        start sound "win"
        show caption "Yes! ${beat}: ${m.foot === 'iamb' ? 'IAMBS' : 'TROCHEES'}. (${m.who.replace(/"/g, "'")})"
    else:
        start sound "hit"
        show caption "Listen again: ${beat}, so ${m.foot === 'iamb' ? 'IAMBS' : 'TROCHEES'}. (${m.who.replace(/"/g, "'")})"
    wait 3 seconds`;
}

function stageBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, h, '#3b1f4a', '#1a1030');
  // Curtains and a wooden stage floor.
  for (const side of [0, 1]) {
    const x0 = side ? 880 : 0;
    const g = ctx.createLinearGradient(x0, 0, x0 + 80, 0);
    g.addColorStop(0, '#9c1c2b'); g.addColorStop(1, '#d6334a');
    ctx.fillStyle = g; ctx.fillRect(x0, 0, 80, 720);
  }
  rr(ctx, 0, 0, w, 40, 0, '#b8233a', null);
  rr(ctx, 0, 560, w, 160, 0, '#8b5a2b', null);
  ctx.strokeStyle = '#6f4520'; ctx.lineWidth = 3;
  for (let x = 0; x < w; x += 70) { ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x - 50, 720); ctx.stroke(); }
  text(ctx, 'DA-DUM: THE BEAT OF A POEM', 480, 74, 34, '#ffd43b');
  text(ctx, '/  stressed (DUM)        ˘  unstressed (da)        each coloured line is one foot', 480, 114, 20, '#e9ecef', 'center', 600);
  rr(ctx, 30, 196, 900, 220, 26, 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.25)', 3);
}

const meter = {
  id: 'poetry-meter', title: 'Da-DUM: The Beat of a Poem', kind: 'Quiz', grades: [7, 8], subject: 'Language Arts',
  blurb: 'Hear the beat in famous lines by Shakespeare, Blake and Gray, and tell an iamb (da-DUM) from a trochee (DUM-da).',
  learn: 'METER is the pattern of stressed and unstressed syllables in a line of poetry. A foot is one unit of it: an IAMB is da-DUM and a TROCHEE is DUM-da. Five iambs in a line make IAMBIC PENTAMETER, the meter of much of Shakespeare.',
  backdrops: [{ name: 'Theatre', paint: stageBackdrop }],
  variables: { pattern: '', count: 0, startx: 0, score: 0, done: 0 },
  monitors: [['score', 'normal', 60, 250]],
  sprites: [
    { name: 'Syllable', costumes: METER.flatMap((m, l) => m.syl.map((s, i) => [`L${l + 1}S${i + 1}`, syllablePainter(s, stressOf(m, i))])), x: 0, y: 40, visible: false },
    { name: 'Ball', costumes: [['ball', circle(10, '#ff6b6b', '#ffffff', 3)]], x: 0, y: 96, visible: false, variables: { i: 1 } },
    { name: 'Bard', lib: 'toon-leo', use: ['idle', 'talk', 'think', 'cheer0'], x: 186, y: -62, size: 40, sounds: ['win', 'hit', 'tada'] },
  ],
  scripts: {
    Syllable: METER.map((m, i) => meterLineScript(m, i + 1)).join(''),
    Ball: `
when flag clicked:
    hide
    set instrument to "marimba"

when I receive "beat":
    go to x: (startx) y: 96
    show
    set "i" to 1
    repeat (count):
        glide 0.1 secs to x: ((startx) + (((i) - 1) * ${SYL_GAP})) y: 96
        go to x: ((startx) + (((i) - 1) * ${SYL_GAP})) y: 80
        if ((letter (i) of (pattern)) = "/") then:
            set size to 140 %
            set volume to 100 %
            play note 74 for 0.3 beats
        else:
            set size to 70 %
            set volume to 35 %
            play note 62 for 0.3 beats
        change "i" by 1
    hide
    set volume to 100 %
`,
    Bard: `
when flag clicked:
    set "score" to 0
    set "done" to 0
    switch costume to "talk"
    show caption "Poems have a beat. Some syllables are STRESSED (DUM) and some are not (da). The pattern is called METER."
    say "Listen to the beat of Shakespeare's most famous line..." for 3 seconds
    switch costume to "idle"
    broadcast "line 1" and wait
    broadcast "beat" and wait
    show caption "'Shall I compare thee to a summer's day?' da-DUM, da-DUM... Each da-DUM is one foot, called an IAMB."
    switch costume to "think"
    ask "How many feet (da-DUMs) are in that line?" and wait
    if ((answer) = (10 / 2)) then:
        change "score" by 1
        start sound "win"
        show caption "Yes, five! Five iambs make IAMBIC PENTAMETER (penta means five). Shakespeare wrote much of his work in it."
    else:
        start sound "hit"
        show caption "Count the DUMs: five. Five iambs make IAMBIC PENTAMETER (penta means five)."
    wait 4 seconds
    show caption "A TROCHEE is the other way round: DUM-da. Listen to each line and decide: iamb or trochee?"
    wait 3 seconds
${[2, 3, 4, 5].map((n) => meterQuestion(METER[n - 1], n)).join('\n')}
    switch costume to "cheer0"
    start sound "tada"
    set "done" to 1
    show caption (join (join "You scored " (score)) " out of 5! Press 1 to 5 to hear any line again. Try tapping along.")
    say "Bravo!" for 2 seconds
    switch costume to "idle"
${[1, 2, 3, 4, 5].map((n) => `
when "${n}" key pressed:
    if ((done) = 1) then:
        broadcast "line ${n}" and wait
        broadcast "beat"
        show caption "${METER[n - 1].line} (${METER[n - 1].who})"`).join('\n')}
`,
  },
  picture: [[230]],
  check: [{ frames: 300 }, { answer: '5' }, { frames: 500 }, { answer: 'trochee' }, { frames: 330 }, { answer: 'iamb' }, { frames: 330 }, { answer: 'trochee' }, { frames: 330 },
    { answer: 'iambs' }, { frames: 160 }, { expect: { score: 5, done: 1 } }, { press: '3' }, { frames: 60 }],
};

// --- 10. The Thermostat Bug: Conditionals and Testing (Coding) ------------------------------------

const TESTS = [[10, 'on', 'off'], [18, 'on', 'off'], [22, 'off', 'off'], [26, 'off', 'on'], [30, 'off', 'on']];

function testRow(t, heater, fan, pass) {
  return paint(352, 46, (ctx) => {
    ctx.font = `600 16px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f8f9fa';
    ctx.fillText(`${t} °C   wants heater ${heater.toUpperCase()}, fan ${fan.toUpperCase()}`, 6, 23);
    rr(ctx, 270, 5, 78, 36, 12, pass ? '#51cf66' : '#ff6b6b', '#1e2a3a', 3);
    text(ctx, pass ? 'PASS' : 'FAIL', 309, 24, 20, '#1e2a3a');
  });
}

function roomBackdrop(ctx, w, h) {
  vgrad(ctx, 0, 0, w, 500, '#fff3bf', '#ffe8cc');
  rr(ctx, 0, 500, w, 220, 0, '#c08552', null);
  ctx.strokeStyle = '#a0683a'; ctx.lineWidth = 3;
  for (let x = 0; x < w; x += 90) { ctx.beginPath(); ctx.moveTo(x, 500); ctx.lineTo(x, 720); ctx.stroke(); }
  // The rules, on a sign.
  rr(ctx, 14, 12, 520, 104, 16, '#ffffff', '#1e2a3a', 4);
  text(ctx, 'THE RULES', 274, 34, 22, '#c92a2a');
  text(ctx, 'Heater ON at 18 °C or colder.   Fan ON at 26 °C or warmer.', 274, 64, 18, '#1e2a3a', 'center', 600);
  text(ctx, 'Otherwise, both OFF.', 274, 92, 18, '#1e2a3a', 'center', 600);
  // A window.
  rr(ctx, 30, 150, 150, 120, 6, '#a5d8ff', '#6f4520', 8);
  ctx.strokeStyle = '#6f4520'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(105, 150); ctx.lineTo(105, 270); ctx.moveTo(30, 210); ctx.lineTo(180, 210); ctx.stroke();
  // The fan's stand.
  ctx.strokeStyle = '#495057'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(PX(-40), PY(-40)); ctx.lineTo(PX(-40), 500); ctx.stroke();
  rr(ctx, PX(-40) - 36, 494, 72, 14, 7, '#495057', '#1e2a3a', 3);
  // The test board.
  rr(ctx, 548, 132, 404, 380, 18, '#2f4f3a', '#6f4520', 10);
  text(ctx, 'TEST RESULTS  (press T)', 750, 160, 20, '#ffd43b');
}

const thermostat = {
  id: 'thermostat-bug', title: 'The Thermostat Bug: Testing If-Then-Else', kind: 'Game', grades: [6, 8], subject: 'Coding',
  blurb: "A smart thermostat follows its rules with if-then-else. Run the tests, find the two that fail, and see the one-word bug that causes them.",
  learn: 'Programs make decisions with conditionals (if-then-else). Good testers try the BOUNDARY values, where bugs hide: "< 18" is not the same as "18 or colder". Testing finds the bug, debugging fixes it, and testing again proves the fix.',
  backdrops: [{ name: 'Room', paint: roomBackdrop }],
  variables: { temp: 22, version: 1, heater: 'off', fan: 'off', passed: 0, testing: 0, row: 0, result: '', wantHeater: '', wantFan: '', saved: 22 },
  monitors: [['temp', 'normal', 160, 99], ['version', 'normal', 8, 146], ['passed', 'normal', 392, 38]],
  sounds: ['win', 'hit', 'beep', 'click', 'tada'],
  sprites: [
    { name: 'Controller', costumes: [['box', paint(180, 112, (ctx) => {
      rr(ctx, 4, 4, 172, 104, 18, '#f8f9fa', '#1e2a3a', 4);
      rr(ctx, 12, 12, 156, 50, 8, '#1e2a3a', null);
      text(ctx, 'SMART THERMOSTAT', 90, 86, 15, '#495057');
    })]], x: -45, y: 60 },
    { name: 'Heater', costumes: [['off', paint(150, 110, (ctx) => {
      for (let i = 0; i < 6; i++) rr(ctx, 8 + i * 23, 14, 20, 86, 8, '#ced4da', '#1e2a3a', 3);
      rr(ctx, 4, 92, 142, 12, 4, '#868e96', '#1e2a3a', 3);
    })], ['on', paint(150, 110, (ctx) => {
      for (let i = 0; i < 6; i++) rr(ctx, 8 + i * 23, 14, 20, 86, 8, '#ff922b', '#1e2a3a', 3);
      rr(ctx, 4, 92, 142, 12, 4, '#e8590c', '#1e2a3a', 3);
      ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 4;
      for (const x of [30, 75, 120]) { ctx.beginPath(); ctx.moveTo(x, 10); ctx.bezierCurveTo(x - 10, 4, x + 10, -2, x, -8); ctx.stroke(); }
    })]], x: -185, y: -36, sounds: ['click'] },
    { name: 'Fan', costumes: [['fan', paint(110, 110, (ctx) => {
      ctx.beginPath(); ctx.arc(55, 55, 50, 0, Math.PI * 2); ctx.fillStyle = 'rgba(206,212,218,0.5)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#495057'; ctx.stroke();
      ctx.fillStyle = '#4dabf7';
      for (let a = 0; a < 3; a++) { ctx.save(); ctx.translate(55, 55); ctx.rotate(a * 2 * Math.PI / 3); ctx.beginPath(); ctx.ellipse(0, -24, 13, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
      ctx.beginPath(); ctx.arc(55, 55, 9, 0, Math.PI * 2); ctx.fillStyle = '#1e2a3a'; ctx.fill();
    })]], x: -40, y: -40 },
    { name: 'Results', costumes: TESTS.flatMap(([t, hh, ff]) => [[`${t} pass`, testRow(t, hh, ff, true)], [`${t} fail`, testRow(t, hh, ff, false)]]), x: 150, y: 100, visible: false },
    { name: 'Bug', lib: 'creature-ladybug', use: ['walk a', 'walk b', 'rest'], x: 60, y: 60, size: 45, visible: false, rotationStyle: 'left-right' },
    { name: 'Robo', lib: 'toon-robo', use: ['idle', 'talk', 'think', 'cheer0'], x: 30, y: -50, size: 38, sounds: ['win', 'hit', 'beep', 'click', 'tada'] },
  ],
  scripts: {
    Controller: `
when flag clicked:
    set "version" to 1
    set "temp" to 22
    forever:
        if ((version) = 1) then:
            if ((temp) < 18) then:
                set "heater" to "on"
            else:
                set "heater" to "off"
            if ((temp) > 26) then:
                set "fan" to "on"
            else:
                set "fan" to "off"
        else:
            if (((temp) < 18) or ((temp) = 18)) then:
                set "heater" to "on"
            else:
                set "heater" to "off"
            if (((temp) > 26) or ((temp) = 26)) then:
                set "fan" to "on"
            else:
                set "fan" to "off"
`,
    Heater: `
when flag clicked:
    forever:
        if ((heater) = "on") then:
            switch costume to "on"
        else:
            switch costume to "off"
`,
    Fan: `
when flag clicked:
    forever:
        if ((fan) = "on") then:
            turn right 24 degrees
`,
    Results: `
when I receive "clear board":
    erase all

when I receive "stamp row":
${TESTS.map(([t], i) => `    if ((row) = ${i + 1}) then:
        if ((result) = "pass") then:
            switch costume to "${t} pass"
        else:
            switch costume to "${t} fail"`).join('\n')}
    go to x: 146 y: (126 - ((row) * 36))
    show
    stamp
    hide
`,
    Bug: `
when flag clicked:
    hide

when I receive "clear board":
    hide

when I receive "bug found":
    go to x: 42 y: (126 - ((row) * 36))
    show
    repeat 6:
        switch costume to "walk a"
        change x by 2
        wait 0.1 seconds
        switch costume to "walk b"
        change x by -2
        wait 0.1 seconds
    switch costume to "rest"
`,
    Robo: `
when flag clicked:
    switch costume to "talk"
    show caption "Robo's code follows THE RULES with if-then-else blocks. A good programmer TESTS code before trusting it."
    say "My code is perfect! Let's run the tests to prove it." for 4 seconds
    switch costume to "think"
    broadcast "test" and wait
    switch costume to "talk"
    say "Two FAILS? At exactly 18 and 26!" for 3 seconds
    show caption "THE BUG: version 1 checks (temp < 18), which is false AT 18. The rule says 18 OR colder. Press F to fix, then T."
    switch costume to "idle"

when I receive "test":
    set "testing" to 1
    set "saved" to (temp)
    set "passed" to 0
    broadcast "clear board" and wait
    set "row" to 1
    repeat 5:
${TESTS.map(([t, hh, ff], i) => `        if ((row) = ${i + 1}) then:
            set "temp" to ${t}
            set "wantHeater" to "${hh}"
            set "wantFan" to "${ff}"`).join('\n')}
        wait 0.4 seconds
        if (((heater) = (wantHeater)) and ((fan) = (wantFan))) then:
            set "result" to "pass"
            change "passed" by 1
            start sound "beep"
        else:
            set "result" to "fail"
            start sound "hit"
            broadcast "bug found"
        broadcast "stamp row" and wait
        change "row" by 1
    set "temp" to (saved)
    set "testing" to 0
    if ((passed) = 5) then:
        start sound "tada"
        switch costume to "cheer0"
        say "All 5 tests pass. Bug fixed!" for 3 seconds
        show caption "Version 2 says (temp < 18) or (temp = 18). There is no 'or equal' block, so two checks are joined with OR."
        switch costume to "idle"

when "t" key pressed:
    if ((testing) = 0) then:
        broadcast "test"

when "f" key pressed:
    if ((testing) = 0) then:
        start sound "click"
        if ((version) = 1) then:
            set "version" to 2
            say "Now I use version 2, the fixed code. Press T to test it!" for 3 seconds
        else:
            set "version" to 1
            say "Back to version 1, the buggy code." for 3 seconds

when "up arrow" key pressed:
    if (((testing) = 0) and ((temp) < 40)) then:
        change "temp" by 1

when "down arrow" key pressed:
    if (((testing) = 0) and ((temp) > 0)) then:
        change "temp" by -1
`,
  },
  picture: [[300]],
  check: [{ frames: 300 }, { expect: { passed: 3, version: 1, testing: 0, temp: 22 } }, { press: 'f' }, { frames: 10 }, { expect: { version: 2 } },
    { press: 't' }, { frames: 200 }, { expect: { passed: 5, temp: 22 } }, { press: 'up arrow' }, { frames: 5 }, { expect: { temp: 23 } }],
};

export default [seaBreeze, muscles, distanceTime, conservation, thermometer, prism, maya, tessellations, meter, thermostat];
