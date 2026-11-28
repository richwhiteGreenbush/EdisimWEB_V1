// Learning projects: math. Written with ./kit.js; see featured.js for worked examples.
// Ids are PERSISTED in links (?project=<id>), so they are only ever added.
//
// Every number a student reads here is worked out by the scripts (a fraction's simplest form, a
// polygon's turning angle, a die's percentage, a line's equation), never painted in, so changing a
// value in the scripts changes what the project says.
import { emoji, label, circle, rect, paint } from './kit.js';

// --- shared painting ------------------------------------------------------------------------------

// Stage (x, y) in steps to backdrop canvas pixels (a backdrop is 960 x 720, twice stage scale).
const PX = (x) => 480 + x * 2;
const PY = (y) => 360 - y * 2;

function gradient(ctx, w, h, top, bottom, from = 0, to = h) {
  const g = ctx.createLinearGradient(0, from, 0, to);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, from, w, to - from);
}

function text(ctx, s, x, y, { font = '700 26px "Fredoka", "Nunito", system-ui, sans-serif', fill = '#1e2a3a', align = 'center', base = 'middle', stroke = null, lw = 6 } = {}) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

// A coordinate plane, one unit = 20 steps, origin in the middle of the stage. x runs -xMax..xMax,
// y runs yMin..yMax (it stops above the caption band).
function coordinatePlane(ctx, { xMax = 11, yMin = -5, yMax = 8, minor = '#cfd8e6', axis = '#1e2a3a', ink = '#24324a', every = 1, halo = null }) {
  const U = 40;
  ctx.lineWidth = 2;
  ctx.strokeStyle = minor;
  for (let u = -xMax; u <= xMax; u++) { ctx.beginPath(); ctx.moveTo(480 + u * U, 360 - yMax * U); ctx.lineTo(480 + u * U, 360 - yMin * U); ctx.stroke(); }
  for (let v = yMin; v <= yMax; v++) { ctx.beginPath(); ctx.moveTo(480 - xMax * U, 360 - v * U); ctx.lineTo(480 + xMax * U, 360 - v * U); ctx.stroke(); }
  ctx.strokeStyle = axis;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(480 - xMax * U - 10, 360); ctx.lineTo(480 + xMax * U + 10, 360);
  ctx.moveTo(480, 360 - yMin * U + 10); ctx.lineTo(480, 360 - yMax * U - 10);
  ctx.stroke();
  // Arrow heads and axis names.
  ctx.fillStyle = axis;
  const tri = (pts) => { ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]); ctx.closePath(); ctx.fill(); };
  tri([[480 + xMax * U + 24, 360], [480 + xMax * U + 6, 350], [480 + xMax * U + 6, 370]]);
  tri([[480, 360 - yMax * U - 24], [470, 360 - yMax * U - 6], [490, 360 - yMax * U - 6]]);
  const f = '700 20px "Fredoka", "Nunito", system-ui, sans-serif';
  for (let u = -xMax; u <= xMax; u++) {
    if (!u || u % every) continue;
    text(ctx, String(u), 480 + u * U, 384, { font: f, fill: ink, stroke: halo, lw: 5 });
  }
  for (let v = yMin; v <= yMax; v++) {
    if (!v || v % every) continue;
    text(ctx, String(v), 466, 360 - v * U, { font: f, fill: ink, align: 'right', stroke: halo, lw: 5 });
  }
  text(ctx, '0', 466, 384, { font: f, fill: ink, align: 'right', stroke: halo, lw: 5 });
  text(ctx, 'x', 480 + xMax * U + 14, 334, { font: 'italic 700 28px Georgia, serif', fill: axis });
  text(ctx, 'y', 506, 360 - yMax * U - 12, { font: 'italic 700 28px Georgia, serif', fill: axis });
}

// An emoji drawn facing the other way (most fonts draw a turtle facing left).
function emojiFlipped(ch, px) {
  const [w, h, draw] = emoji(ch, px);
  return [w, h, (ctx, cw, ch2) => { ctx.translate(cw, 0); ctx.scale(-1, 1); draw(ctx, cw, ch2); }];
}

// --- 1. Pizza Fractions (grades 3-4) -------------------------------------------------------------

const PIZZA = { x: -70, y: 30 };

function pizzaBackdrop(ctx, w, h) {
  // A red and white checked tablecloth.
  ctx.fillStyle = '#fff4ec';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e8504a';
  for (let y = 0; y < h; y += 60) for (let x = (y / 60) % 2 ? 60 : 0; x < w; x += 120) ctx.fillRect(x, y, 60, 60);
  ctx.fillStyle = 'rgba(232, 80, 74, 0.35)';
  for (let y = 0; y < h; y += 60) for (let x = (y / 60) % 2 ? 0 : 60; x < w; x += 120) ctx.fillRect(x, y, 60, 60);
  // The plate.
  const px = PX(PIZZA.x);
  const py = PY(PIZZA.y);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.arc(px + 10, py + 14, 258, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px, py, 258, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9d6e8'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(px, py, 236, 0, Math.PI * 2); ctx.stroke();
  // A little chalkboard: what the two numbers in a fraction mean.
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath(); ctx.roundRect(650, 30, 290, 250, 16); ctx.fill();
  ctx.fillStyle = '#2f4a3a';
  ctx.beginPath(); ctx.roundRect(664, 44, 262, 222, 10); ctx.fill();
  const chalk = '#f4f1e8';
  text(ctx, 'A FRACTION', 795, 76, { font: '700 28px "Fredoka", "Nunito", system-ui, sans-serif', fill: '#ffd34d' });
  text(ctx, '3', 720, 132, { font: '700 52px "Fredoka", "Nunito", system-ui, sans-serif', fill: chalk });
  ctx.strokeStyle = chalk; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(696, 168); ctx.lineTo(744, 168); ctx.stroke();
  text(ctx, '8', 720, 206, { font: '700 52px "Fredoka", "Nunito", system-ui, sans-serif', fill: chalk });
  const small = '600 20px "Fredoka", "Nunito", system-ui, sans-serif';
  text(ctx, '← slices eaten', 760, 124, { font: small, fill: chalk, align: 'left' });
  text(ctx, '(numerator)', 760, 148, { font: small, fill: '#b8e0c8', align: 'left' });
  text(ctx, '← equal slices', 760, 198, { font: small, fill: chalk, align: 'left' });
  text(ctx, '(denominator)', 760, 222, { font: small, fill: '#b8e0c8', align: 'left' });
}

// One slice of a pizza cut into d equal slices, painted on a canvas whose middle is the pizza's
// middle, so turning the sprite turns the slice round the centre of the pizza.
function sliceCostume(d) {
  return paint(460, 460, (ctx) => {
    const c = 230;
    const R = 216;
    const a = Math.PI / d;
    const mid = -Math.PI / 2;
    const wedge = (r) => { ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, r, mid - a, mid + a); ctx.closePath(); };
    wedge(R); ctx.fillStyle = '#d98a3a'; ctx.fill();
    wedge(R - 20); ctx.fillStyle = '#d8412f'; ctx.fill();
    wedge(R - 28); ctx.fillStyle = '#ffd34d'; ctx.fill();
    const at = (r, ang) => [c + r * Math.cos(mid + ang), c + r * Math.sin(mid + ang)];
    const pep = (r, ang, s) => {
      const [x, y] = at(r, ang);
      ctx.fillStyle = '#b8322a';
      ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a1f1a';
      for (const [dx, dy] of [[-0.35, -0.2], [0.3, 0.1], [-0.05, 0.4]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.14, 0, Math.PI * 2); ctx.fill(); }
    };
    const basil = (r, ang) => {
      const [x, y] = at(r, ang);
      ctx.fillStyle = '#3f9e3a';
      ctx.beginPath(); ctx.ellipse(x, y, 9, 4, ang + 0.6, 0, Math.PI * 2); ctx.fill();
    };
    pep(R * 0.62, 0, d > 8 ? 15 : 19);
    if (d <= 8) {
      pep(R * 0.33, a * 0.4, 12);
      pep(R * 0.8, -a * 0.5, 15);
      basil(R * 0.82, a * 0.55);
      basil(R * 0.42, -a * 0.45);
    } else {
      basil(R * 0.36, 0);
    }
    wedge(R); ctx.lineWidth = 5; ctx.strokeStyle = '#5a3418'; ctx.lineJoin = 'round'; ctx.stroke();
  });
}

const pizzaFractions = {
  id: 'pizza-fractions', title: 'Pizza Fractions', kind: 'Game', grades: [3, 4], subject: 'Math',
  blurb: 'Cut a pizza into equal slices, click slices to eat them, and see the fraction you ate. Press Q for a pizza quiz.',
  learn: 'A fraction is part of a whole: the bottom number (denominator) is how many equal parts, the top number (numerator) is how many you have. Different fractions like 4/8 and 1/2 can be the same amount.',
  backdrops: [{ name: 'Pizza Table', paint: pizzaBackdrop }],
  variables: { slices: 8, eaten: 0, g: 1, score: 0 },
  monitors: [['slices', 'normal', 8, 8], ['eaten', 'normal', 8, 38]],
  sprites: [
    { name: 'Slice', costumes: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((d) => [`d${d}`, sliceCostume(d)]), x: PIZZA.x, y: PIZZA.y, size: 100, rotationStyle: 'all around', variables: { k: 0, isClone: 0, gone: 0 }, sounds: ['pop', 'bubble'] },
    { name: 'Chef', lib: 'toon-sam', use: ['idle', 'talk', 'cheer0', 'think'], x: 178, y: -50, size: 58, sounds: ['tada', 'hit', 'win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "slices" to 8
    set "eaten" to 0
    set "score" to 0
    show caption "Press UP or DOWN to cut the pizza into more or fewer EQUAL slices. Click a slice to eat it!"
    broadcast "cut"

when "up arrow" key pressed:
    if ((slices) < 12) then:
        change "slices" by 1
        set "eaten" to 0
        broadcast "cut"

when "down arrow" key pressed:
    if ((slices) > 2) then:
        change "slices" by -1
        set "eaten" to 0
        broadcast "cut"
`,
    Slice: `
when I receive "cut":
    if ((isClone) = 1) then:
        delete this clone
    set "gone" to 0
    clear graphic effects
    switch costume to "d2"
    repeat ((slices) - 2):
        next costume
    set "k" to 0
    point in direction 90
    show
    repeat ((slices) - 1):
        change "k" by 1
        create clone of "myself"

when I start as a clone:
    set "isClone" to 1
    point in direction (90 + ((k) * (360 / (slices))))

when this sprite clicked:
    if ((gone) = 0) then:
        set "gone" to 1
        set "ghost" effect to 75
        change "eaten" by 1
        start sound "pop"
    else:
        set "gone" to 0
        set "ghost" effect to 0
        change "eaten" by -1
        start sound "bubble"
    broadcast "count"
`,
    Chef: `
when I receive "cut":
    switch costume to "talk"
    say (join (join (join (join "I cut it into " (slices)) " equal slices. Each slice is 1/") (slices)) " of the pizza.")

when I receive "count":
    if ((eaten) = 0) then:
        switch costume to "talk"
        say "Nothing eaten yet: 0 slices. Click a slice!"
    else:
        show caption "The bottom number is how many EQUAL slices. The top number is how many you ate."
        set "g" to (eaten)
        repeat until ((((slices) mod (g)) = 0) and (((eaten) mod (g)) = 0)):
            change "g" by -1
        if ((eaten) = (slices)) then:
            switch costume to "cheer0"
            start sound "tada"
            say (join (join (join (join "You ate " (eaten)) "/") (slices)) ". That is 1 WHOLE pizza!")
        else:
            if ((g) > 1) then:
                switch costume to "cheer0"
                say (join (join (join (join (join (join (join "You ate " (eaten)) "/") (slices)) ". That is the SAME amount as ") ((eaten) / (g))) "/") ((slices) / (g)))
            else:
                switch costume to "talk"
                say (join (join (join (join "You ate " (eaten)) "/") (slices)) " of the pizza.")

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "A pizza has 8 equal slices. You eat 3. What fraction did you eat? (like 1/2)" and wait
    if ((answer) = "3/8") then:
        change "score" by 1
        start sound "win"
        say "Yes! 3 out of 8 slices is 3/8." for 2 seconds
    else:
        start sound "hit"
        say "It's 3/8: 3 slices eaten out of 8 equal slices." for 3 seconds
    ask "Which is MORE pizza: 1/2 or 1/4?" and wait
    if ((answer) = "1/2") then:
        change "score" by 1
        start sound "win"
        say "Right! Cut into 2, each slice is much bigger than when it's cut into 4." for 3 seconds
    else:
        start sound "hit"
        say "It's 1/2. Fewer slices means BIGGER slices." for 3 seconds
    ask "4/8 is the same as 1 over what? Type the bottom number." and wait
    if ((answer) = 2) then:
        change "score" by 1
        start sound "win"
        say "Yes! 4/8 = 1/2. Try it: cut 8 slices and eat 4." for 3 seconds
    else:
        start sound "hit"
        say "It's 2: 4/8 = 1/2, half the pizza." for 3 seconds
    ask "You eat all 6 slices of a 6-slice pizza. What fraction is that?" and wait
    if (((answer) = "6/6") or ((answer) = 1)) then:
        change "score" by 1
        start sound "win"
        say "Yes! 6/6 is one whole pizza." for 2 seconds
    else:
        start sound "hit"
        say "It's 6/6, which is 1 whole." for 3 seconds
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 4!")
`,
  },
  picture: [[60]],
  check: [{ frames: 40 }, { press: 'down arrow' }, { frames: 20 }, { press: 'down arrow' }, { frames: 20 }, { press: 'up arrow' }, { frames: 30 },
    { expect: { slices: 7 } }, { press: 'up arrow' }, { frames: 30 }, { click: 'Slice' }, { frames: 10 }, { expect: { slices: 8, eaten: 1, g: 1 } },
    { press: 'q' }, { frames: 10 }, { answer: '3/8' }, { frames: 70 }, { answer: '1/2' }, { frames: 100 }, { answer: '2' }, { frames: 100 }, { answer: '6/6' }, { frames: 80 },
    { expect: { score: 4 } }],
};

// --- 2. The Array Garden (grades 3-4) ------------------------------------------------------------

function gardenBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#8fd3ff', '#d8f2ff', 0, 200);
  ctx.fillStyle = '#7cc95a';
  ctx.fillRect(0, 160, w, h - 160);
  ctx.fillStyle = '#6ab84b';
  for (let i = 0; i < 70; i++) { const x = (i * 137) % w; const y = 180 + ((i * 89) % 540); ctx.beginPath(); ctx.ellipse(x, y, 14, 5, 0, 0, Math.PI * 2); ctx.fill(); }
  // Hills behind.
  ctx.fillStyle = '#5fb04a';
  ctx.beginPath(); ctx.moveTo(0, 170); ctx.quadraticCurveTo(250, 90, 520, 170); ctx.quadraticCurveTo(760, 100, 960, 170); ctx.lineTo(960, 200); ctx.lineTo(0, 200); ctx.fill();
  // The soil bed the flowers are planted in.
  ctx.fillStyle = '#7a4f2a';
  ctx.beginPath(); ctx.roundRect(28, 44, 616, 552, 18); ctx.fill();
  ctx.fillStyle = '#8f5e33';
  ctx.beginPath(); ctx.roundRect(40, 56, 592, 528, 12); ctx.fill();
  // A furrow under every possible row.
  ctx.strokeStyle = '#6b4322'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let r = 0; r < 9; r++) { const y = PY(140 - r * 30) + 16; ctx.beginPath(); ctx.moveTo(56, y); ctx.lineTo(616, y); ctx.stroke(); }
  // A wooden fence round the bed.
  ctx.fillStyle = '#f3e2c0'; ctx.strokeStyle = '#8a6a3f'; ctx.lineWidth = 3;
  for (let x = 20; x <= 650; x += 42) { ctx.beginPath(); ctx.roundRect(x, 600, 18, 46, 4); ctx.fill(); ctx.stroke(); }
  ctx.fillRect(16, 614, 640, 10);
  // Little signs: which way are rows and columns?
  text(ctx, 'COLUMNS →', 336, 26, { font: '700 24px "Fredoka", "Nunito", system-ui, sans-serif', fill: '#1e2a3a', stroke: '#ffffff' });
  ctx.save(); ctx.translate(14, 320); ctx.rotate(Math.PI / 2);
  text(ctx, 'ROWS →', 0, 0, { font: '700 22px "Fredoka", "Nunito", system-ui, sans-serif', fill: '#1e2a3a', stroke: '#ffffff' });
  ctx.restore();
}

const arrayGarden = {
  id: 'array-garden', title: 'The Array Garden', kind: 'Simulation', grades: [3, 4], subject: 'Math',
  blurb: 'Plant flowers in rows and columns. Change the rows and columns with the arrow keys and count by rows to multiply.',
  learn: 'Multiplication as an array: rows × columns = total. Skip counting by rows gives the same answer, turning the array round (3 × 5 and 5 × 3) does not change the product, and an array can show division too.',
  backdrops: [{ name: 'Garden', paint: gardenBackdrop }],
  variables: { rows: 3, columns: 5, planted: 0, counting: '', temp: 0, turned: 0, score: 0 },
  monitors: [['rows', 'normal', 340, 8], ['columns', 'normal', 340, 38]],
  sprites: [
    { name: 'Flower', costumes: [['tulip', emoji('🌷', 60)], ['sunflower', emoji('🌻', 60)], ['blossom', emoji('🌸', 60)], ['daisy', emoji('🌼', 60)]], x: -200, y: 140, size: 80, variables: { r: 0, c: 0 }, sounds: ['pop'] },
    { name: 'Gardener', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: 175, y: -45, size: 50, sounds: ['win', 'hit', 'chime'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "rows" to 3
    set "columns" to 5
    set "turned" to 0
    set "score" to 0
    show caption "UP and DOWN change the ROWS. LEFT and RIGHT change the COLUMNS. Press T to turn the garden, Q for a quiz."
    broadcast "plant"

when "up arrow" key pressed:
    if ((rows) < 9) then:
        change "rows" by 1
        set "turned" to 0
        broadcast "plant"

when "down arrow" key pressed:
    if ((rows) > 1) then:
        change "rows" by -1
        set "turned" to 0
        broadcast "plant"

when "right arrow" key pressed:
    if ((columns) < 9) then:
        change "columns" by 1
        set "turned" to 0
        broadcast "plant"

when "left arrow" key pressed:
    if ((columns) > 1) then:
        change "columns" by -1
        set "turned" to 0
        broadcast "plant"

when "t" key pressed:
    set "temp" to (rows)
    set "rows" to (columns)
    set "columns" to (temp)
    set "turned" to 1
    broadcast "plant"
`,
    Flower: `
when I receive "plant":
    erase all
    show
    set "planted" to 0
    set "counting" to ""
    set "r" to 0
    repeat (rows):
        switch costume to "tulip"
        repeat ((r) mod 4):
            next costume
        set "c" to 0
        repeat (columns):
            go to x: (-200 + ((c) * 34)) y: (140 - ((r) * 30))
            stamp
            change "planted" by 1
            change "c" by 1
        start sound "pop"
        change "r" by 1
        if ((r) = 1) then:
            set "counting" to (planted)
        else:
            set "counting" to (join (join (counting) ", ") (planted))
        broadcast "row done"
    hide
    broadcast "planted"
`,
    Gardener: `
when I receive "row done":
    switch costume to "talk"
    say (join "Count by rows: " (counting))

when I receive "planted":
    switch costume to "cheer0"
    start sound "chime"
    say (join (join (join (join (join (join (rows) " rows of ") (columns)) " = ") (planted)) " flowers. ") (join (join (join (join (rows) " × ") (columns)) " = ") ((rows) * (columns))))
    if ((turned) = 1) then:
        show caption (join (join (join (join "Turned round, it is " (rows)) " × ") (columns)) ", and still the same number of flowers. Order doesn't change the product!")
    else:
        show caption (join (join (join (join (join "Count the ARRAY by rows: " (counting)) ". So ") (rows)) " × ") (join (join (columns) " = ") (planted)))

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "A garden has 4 rows with 6 flowers in each row. How many flowers?" and wait
    set "rows" to 4
    set "columns" to 6
    set "turned" to 0
    if ((answer) = ((rows) * (columns))) then:
        change "score" by 1
        start sound "win"
    else:
        start sound "hit"
    broadcast "plant" and wait
    say "4 rows of 6: 6, 12, 18, 24. That's 24!" for 3 seconds
    switch costume to "think"
    ask "Another garden has 6 rows of 4. How many flowers is that?" and wait
    set "rows" to 6
    set "columns" to 4
    set "turned" to 1
    if ((answer) = ((rows) * (columns))) then:
        change "score" by 1
        start sound "win"
    else:
        start sound "hit"
    broadcast "plant" and wait
    say "6 × 4 = 24 too. It's the same array, turned round!" for 3 seconds
    switch costume to "think"
    ask "I plant 12 flowers in 3 equal rows. How many go in each row?" and wait
    set "rows" to 3
    set "columns" to (12 / (rows))
    set "turned" to 0
    if ((answer) = (columns)) then:
        change "score" by 1
        start sound "win"
    else:
        start sound "hit"
    broadcast "plant" and wait
    say "12 ÷ 3 = 4, because 3 × 4 = 12. Arrays show dividing too!" for 3 seconds
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 3!")
`,
  },
  picture: [[90]],
  check: [{ frames: 60 }, { expect: { planted: 15 } }, { press: 'up arrow' }, { frames: 60 }, { expect: { planted: 20, counting: '5, 10, 15, 20' } },
    { press: 't' }, { frames: 60 }, { expect: { rows: 5, columns: 4, planted: 20 } },
    { press: 'q' }, { frames: 10 }, { answer: '24' }, { frames: 180 }, { answer: '24' }, { frames: 180 }, { answer: '4' }, { frames: 180 },
    { expect: { score: 3, planted: 12 } }],
};

// --- 3. Frog Hops on the Number Line (grades 3-5) ------------------------------------------------

const LINE_Y = -40;
const NX = (n) => -200 + n * 20;

function pondBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#bfe9ff', '#e9f8ff', 0, 230);
  // Far bank with reeds.
  ctx.fillStyle = '#6cbf5a';
  ctx.beginPath(); ctx.moveTo(0, 230); ctx.quadraticCurveTo(300, 170, 600, 220); ctx.quadraticCurveTo(800, 190, 960, 220); ctx.lineTo(960, 260); ctx.lineTo(0, 260); ctx.fill();
  const water = ctx.createLinearGradient(0, 250, 0, 720);
  water.addColorStop(0, '#4fb3e8');
  water.addColorStop(1, '#2477c4');
  ctx.fillStyle = water;
  ctx.fillRect(0, 250, w, h - 250);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) { const x = (i * 211) % w; const y = 280 + ((i * 97) % 380); ctx.beginPath(); ctx.ellipse(x, y, 30, 5, 0, 0, Math.PI * 2); ctx.stroke(); }
  for (const x of [30, 70, 900, 935]) {
    ctx.strokeStyle = '#3f8a3a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, 270); ctx.lineTo(x - 6, 150); ctx.stroke();
    ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.ellipse(x - 6, 150, 7, 20, 0, 0, Math.PI * 2); ctx.fill();
  }
  // The number line: a log across the pond, one lily pad on every whole number.
  const y = PY(LINE_Y);
  ctx.fillStyle = '#9a6a3c';
  ctx.beginPath(); ctx.roundRect(PX(NX(0)) - 30, y - 7, PX(NX(20)) - PX(NX(0)) + 60, 14, 7); ctx.fill();
  for (let n = 0; n <= 20; n++) {
    const x = PX(NX(n));
    ctx.fillStyle = n % 5 ? '#5cc16b' : '#3fa553';
    ctx.beginPath(); ctx.ellipse(x, y, 17, 9, 0, 0.25, Math.PI * 2 - 0.25); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1e5a2a'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(n), x, y + 32, { font: `700 ${n % 5 ? 22 : 28}px "Fredoka", "Nunito", system-ui, sans-serif`, fill: '#ffffff', stroke: '#14406e', lw: 6 });
  }
}

const numberLine = {
  id: 'number-line-hops', title: 'Frog Hops the Number Line', kind: 'Game', grades: [3, 5], subject: 'Math',
  blurb: 'Help a hungry frog catch flies by typing how far to hop. Plus hops right, minus hops left.',
  learn: 'Adding moves right on a number line and subtracting moves left. The distance between two numbers is the bigger one minus the smaller one, so to get from 4 to 11 you add 11 − 4 = 7.',
  backdrops: [{ name: 'Pond', paint: pondBackdrop }],
  variables: { frogAt: 4, target: 11, level: 0, score: 0, hop: 0, from: 0, dir: 1, vy: 0 },
  monitors: [['score', 'normal', 8, 8]],
  sprites: [
    { name: 'Fly', lib: 'creature-fly', use: ['a', 'b'], x: 120, y: 110, size: 60 },
    { name: 'Frog', lib: 'creature-frog', use: ['idle', 'jump'], x: NX(4), y: LINE_Y + 18, size: 60, rotationStyle: 'left-right', sounds: ['jump', 'coin', 'hit', 'win'] },
  ],
  scripts: {
    Fly: `
when flag clicked:
    hide
    go to x: 120 y: 110
    forever:
        next costume
        wait 0.08 seconds

when I receive "fly moves":
    show
    glide 0.8 secs to x: (-200 + ((target) * 20)) y: 18

when I receive "gulp":
    hide
`,
    Frog: `
when flag clicked:
    set "score" to 0
    set "level" to 0
    set "frogAt" to 4
    switch costume to "idle"
    point in direction 90
    erase all
    set pen size to 4
    go to x: (-200 + ((frogAt) * 20)) y: -22
    show caption "Type how far to hop. A plus number hops RIGHT (adding). A minus number like -5 hops LEFT (subtracting)."
    repeat 4:
        change "level" by 1
        if ((level) = 1) then:
            set "target" to 11
        if ((level) = 2) then:
            set "target" to 6
        if ((level) = 3) then:
            set "target" to 15
        if ((level) = 4) then:
            set "target" to 2
        broadcast "fly moves" and wait
        ask (join (join (join (join "I'm on " (frogAt)) ". The fly is on ") (target)) ". How far should I hop?") and wait
        set "hop" to (round (answer))
        set "from" to (frogAt)
        if ((((frogAt) + (hop)) < 0) or (((frogAt) + (hop)) > 20)) then:
            start sound "hit"
            say "That would hop right off the number line!" for 2 seconds
        else:
            erase all
            set "dir" to 1
            set pen color to "#2bd94e"
            if ((hop) < 0) then:
                set "dir" to -1
                set pen color to "#ff8a1f"
            point in direction ((dir) * 90)
            switch costume to "jump"
            repeat ("abs" of (hop)):
                pen down
                set "vy" to 7
                repeat 8:
                    change x by ((dir) * 2.5)
                    change y by (vy)
                    change "vy" by -2
                pen up
                change "frogAt" by (dir)
                start sound "jump"
                say (frogAt)
            switch costume to "idle"
            if ((hop) < 0) then:
                say (join (join (join (join (from) " − ") ("abs" of (hop))) " = ") (frogAt)) for 2 seconds
            else:
                say (join (join (join (join (from) " + ") (hop)) " = ") (frogAt)) for 2 seconds
        if ((frogAt) = (target)) then:
            change "score" by 1
            broadcast "gulp"
            start sound "coin"
            say "Gulp! Got it!" for 1.5 seconds
        else:
            say (join (join (join (join (join "To get from " (from)) " to ") (target)) ", hop ") ((target) - (from))) for 3 seconds
    point in direction 90
    start sound "win"
    say (join (join "I caught " (score)) " out of 4 flies. Yum!")
    show caption "Adding hops RIGHT, subtracting hops LEFT. How far apart? Take the smaller number from the bigger."
`,
  },
  picture: [[40]],
  check: [{ frames: 60 }, { answer: '7' }, { frames: 260 }, { expect: { frogAt: 11, score: 1 } }, { answer: '-5' }, { frames: 220 },
    { answer: '9' }, { frames: 280 }, { answer: '-13' }, { frames: 330 }, { expect: { frogAt: 2, score: 4 } }],
};

// --- 4. Pirate Coordinates (grades 5-7) ----------------------------------------------------------

function mapBackdrop(ctx, w, h) {
  // A treasure map: parchment over the sea, with the coordinate plane drawn on it.
  ctx.fillStyle = '#3f8fd4';
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(480, 330, 120, 480, 330, 560);
  g.addColorStop(0, '#fbeed0');
  g.addColorStop(1, '#e8cf9a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(12, 12, 936, 600, 24); ctx.fill();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 6; ctx.stroke();
  // Islands in each corner of the map, faint, under the grid.
  ctx.globalAlpha = 0.55;
  for (const [x, y, r, c] of [[730, 150, 70, '#9bd17a'], [210, 170, 60, '#9bd17a'], [200, 480, 55, '#d9c27a'], [740, 470, 50, '#d9c27a']]) {
    ctx.fillStyle = '#8fd3ff'; ctx.beginPath(); ctx.arc(x, y, r + 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  coordinatePlane(ctx, { xMax: 10, yMin: -5, yMax: 7, minor: 'rgba(122, 86, 44, 0.35)', axis: '#5a3418', ink: '#5a3418' });
  const q = '700 30px "Fredoka", "Nunito", system-ui, sans-serif';
  text(ctx, 'II  (−, +)', 280, 80, { font: q, fill: 'rgba(90,52,24,0.55)' });
  text(ctx, 'I  (+, +)', 690, 80, { font: q, fill: 'rgba(90,52,24,0.55)' });
  text(ctx, 'III  (−, −)', 280, 530, { font: q, fill: 'rgba(90,52,24,0.55)' });
  text(ctx, 'IV  (+, −)', 660, 530, { font: q, fill: 'rgba(90,52,24,0.55)' });
}

const treasure = {
  id: 'coordinate-treasure', title: 'Pirate Coordinates', kind: 'Quiz', grades: [5, 7], subject: 'Math',
  blurb: 'Read the coordinates of four hidden gems on a treasure map. Type x, then y, and the X walks there to dig.',
  learn: 'Every point on the coordinate plane is an ordered pair (x, y): x first, left or right of the origin, then y, up or down. Negative numbers go left and down, and the signs tell you which of the four quadrants a point is in.',
  backdrops: [{ name: 'Treasure Map', paint: mapBackdrop }],
  variables: { score: 0, level: 0, gx: 0, gy: 0, guessX: 0, guessY: 0 },
  monitors: [['score', 'normal', 8, 8]],
  sprites: [
    { name: 'Gem', costumes: [['gem', emoji('💎', 60)]], x: 80, y: 60, size: 75, visible: false, sounds: ['coin', 'magic'] },
    { name: 'Marker', costumes: [['x', emoji('❌', 44)]], x: 0, y: 0, size: 70, visible: false, sounds: ['footsteps'] },
    { name: 'Captain', lib: 'toon-riley', use: ['idle', 'talk', 'cheer0', 'think'], x: 207, y: -52, size: 40, sounds: ['win', 'hit'] },
  ],
  scripts: {
    Captain: `
when flag clicked:
    set "score" to 0
    set "level" to 0
    switch costume to "talk"
    show caption "A point is a pair (x, y). x: how far right (minus: left). y: how far up (minus: down). Both from (0, 0)."
    say "Ahoy! Tell me where each gem is, and my X will walk there to dig." for 3 seconds
    repeat 4:
        change "level" by 1
        if ((level) = 1) then:
            set "gx" to 4
            set "gy" to 3
        if ((level) = 2) then:
            set "gx" to -6
            set "gy" to 2
        if ((level) = 3) then:
            set "gx" to -3
            set "gy" to -4
        if ((level) = 4) then:
            set "gx" to 7
            set "gy" to -2
        broadcast "new gem" and wait
        switch costume to "think"
        ask (join (join "Gem " (level)) ": what is its x? (right is +, left is −)") and wait
        set "guessX" to (round (answer))
        ask "And its y? (up is +, down is −)" and wait
        set "guessY" to (round (answer))
        broadcast "walk" and wait
        if (((guessX) = (gx)) and ((guessY) = (gy))) then:
            change "score" by 1
            switch costume to "cheer0"
            start sound "win"
            broadcast "found"
            say (join (join (join (join "Treasure! The gem was at (" (gx)) ", ") (gy)) ")") for 2 seconds
        else:
            switch costume to "talk"
            start sound "hit"
            say (join (join (join (join "Arr, not there! The gem is at (" (gx)) ", ") (gy)) "). Go across first, then up or down.") for 3 seconds
    switch costume to "cheer0"
    say (join (join "You found " (score)) " out of 4 gems!")
    show caption "The signs give the quadrant: I (+, +), II (−, +), III (−, −), IV (+, −). Click the map to see any point."
`,
    Gem: `
when flag clicked:
    hide
    erase all

when I receive "new gem":
    hide
    go to x: ((gx) * 20) y: ((gy) * 20)
    set size to 40 %
    clear graphic effects
    show
    start sound "magic"
    repeat 7:
        change size by 5

when I receive "found":
    start sound "coin"
    repeat 12:
        turn right 30 degrees
        change "brightness" effect by 5
    point in direction 90
    clear graphic effects
    stamp
`,
    Marker: `
when flag clicked:
    hide

when I receive "walk":
    go to x: 0 y: 0
    show
    set pen color to "#e8590c"
    set pen size to 4
    pen down
    start sound "footsteps"
    glide 1 secs to x: ((guessX) * 20) y: 0
    glide 1 secs to x: ((guessX) * 20) y: ((guessY) * 20)
    pen up
    say (join (join (join (join "(" (guessX)) ", ") (guessY)) ")") for 1 seconds

when stage clicked:
    go to x: ((round ((mouse x) / 20)) * 20) y: ((round ((mouse y) / 20)) * 20)
    show
    say (join (join (join (join "(" ((x position) / 20)) ", ") ((y position) / 20)) ")") for 2 seconds
`,
  },
  picture: [[110]],
  check: [{ frames: 120 }, { answer: '4' }, { frames: 5 }, { answer: '3' }, { frames: 200 }, { expect: { score: 1 } },
    { answer: '-6' }, { frames: 5 }, { answer: '2' }, { frames: 200 },
    { answer: '-3' }, { frames: 5 }, { answer: '-4' }, { frames: 200 },
    { answer: '7' }, { frames: 5 }, { answer: '-2' }, { frames: 200 }, { expect: { score: 4 } }],
};

// --- 5. The Polygon Turtle (grades 5-8) ----------------------------------------------------------

function paperBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#fffaf0', '#fff1d6');
  ctx.fillStyle = '#e8d9b8';
  for (let y = 20; y < h; y += 40) for (let x = 20; x < w; x += 40) { ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill(); }
  // A protractor in the corner: a full turn is 360 degrees.
  const cx = 870;
  const cy = 450;
  ctx.fillStyle = 'rgba(120, 190, 255, 0.35)';
  ctx.strokeStyle = '#3a7bd5';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 70, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let a = 0; a < 360; a += 30) {
    const r = a % 90 ? 58 : 50;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a * Math.PI / 180) * r, cy - Math.sin(a * Math.PI / 180) * r);
    ctx.lineTo(cx + Math.cos(a * Math.PI / 180) * 70, cy - Math.sin(a * Math.PI / 180) * 70); ctx.stroke();
  }
  text(ctx, '360°', cx, cy, { font: '700 30px "Fredoka", "Nunito", system-ui, sans-serif', fill: '#1d4f9a' });
  text(ctx, 'one full turn', cx, cy - 92, { font: '600 20px "Fredoka", "Nunito", system-ui, sans-serif', fill: '#1d4f9a' });
}

const POLY = { x: 30, y: 30, R: 100 };

const polygons = {
  id: 'polygon-turtle', title: 'The Polygon Turtle', kind: 'Art', grades: [5, 8], subject: 'Math',
  blurb: 'A turtle draws any regular polygon, or a star, by walking and turning. Find out why the turns always add up to 360°.',
  learn: 'To draw a regular polygon you turn 360 ÷ (number of sides) at every corner (the exterior angle). The interior angle is 180° minus that, and the interior angles add up to (sides − 2) × 180°. A star turns twice as far, 720° in all.',
  backdrops: [{ name: 'Dotted Paper', paint: paperBackdrop }],
  variables: { sides: 5, turn: 72, inside: 108, sum: 540, star: 0 },
  monitors: [['sides', 'normal', 8, 8], ['turn', 'normal', 8, 36], ['inside', 'normal', 8, 64], ['sum', 'normal', 8, 92]],
  sprites: [
    { name: 'Turtle', costumes: [['turtle', emojiFlipped('🐢', 70)]], x: POLY.x, y: POLY.y, size: 70, rotationStyle: 'all around', variables: { side: 0, i: 0, exact: 72 }, sounds: ['pop', 'chime', 'magic'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "sides" to 5
    set "star" to 0
    broadcast "draw"

when "up arrow" key pressed:
    if ((sides) < 12) then:
        change "sides" by 1
        set "star" to 0
        broadcast "draw"

when "down arrow" key pressed:
    if ((sides) > 3) then:
        change "sides" by -1
        set "star" to 0
        broadcast "draw"

when "space" key pressed:
    set "star" to 0
    broadcast "draw"

when "s" key pressed:
    if ((((sides) mod 2) = 1) and ((sides) > 4)) then:
        set "star" to 1
        broadcast "draw"
    else:
        show caption "A star like this needs an ODD number of points, 5 or more. Press UP, then S."
`,
    Turtle: `
when I receive "draw":
    erase all
    if ((star) = 0) then:
        set "exact" to (360 / (sides))
        set "side" to (${POLY.R * 2} * ("sin" of (180 / (sides))))
        go to x: (${POLY.x} - ((side) / 2)) y: (${POLY.y} - (${POLY.R} * ("cos" of (180 / (sides)))))
        point in direction 90
        set "sum" to (((sides) - 2) * 180)
    else:
        set "exact" to (720 / (sides))
        set "side" to (${POLY.R * 2} * ("sin" of (360 / (sides))))
        go to x: (${POLY.x} - (${POLY.R} * ("sin" of (180 / (sides))))) y: (${POLY.y} - (${POLY.R} * ("cos" of (180 / (sides)))))
        point in direction (90 - (180 / (sides)))
        set "sum" to (((sides) - 4) * 180)
    set "turn" to ((round ((exact) * 10)) / 10)
    set "inside" to ((round ((180 - (exact)) * 10)) / 10)
    if ((star) = 0) then:
        show caption (join (join (join (join "At each corner the turtle turns 360 ÷ " (sides)) " = ") (turn)) "°. Inside angle = 180 − turn. UP/DOWN: sides. S: star.")
    else:
        show caption (join (join (join (join (join (join "A star turns 720 ÷ " (sides)) " = ") (turn)) "° at each point: TWO full turns. Its points add up to ") (sum)) "°.")
    say ""
    set pen size to 6
    set "i" to 0
    repeat (sides):
        set pen "color" to ((i) * (100 / (sides)))
        pen down
        repeat 10:
            move ((side) / 10) steps
        pen up
        start sound "pop"
        repeat 6:
            turn left ((exact) / 6) degrees
        change "i" by 1
    start sound "chime"
    say (join (join (join (join (join (sides) " turns of ") (turn)) "° = ") (round ((sides) * (exact)))) "°: back where I started!")
`,
  },
  picture: [[140]],
  check: [{ frames: 120 }, { expect: { turn: 72, inside: 108, sum: 540 } }, { press: 'up arrow' }, { frames: 140 }, { expect: { sides: 6, turn: 60, inside: 120, sum: 720 } },
    { press: 's' }, { frames: 20 }, { expect: { star: 0 } }, { press: 'up arrow' }, { frames: 20 }, { press: 's' }, { frames: 140 },
    { expect: { sides: 7, star: 1, turn: 102.9, inside: 77.1, sum: 540 } }, { press: 'down arrow' }, { frames: 20 }, { press: 'down arrow' }, { frames: 20 }, { press: 's' }, { frames: 130 },
    { expect: { sides: 5, turn: 144, inside: 36, sum: 180 } }],
};

// --- 6. Smoothie Ratios (grades 6-7) -------------------------------------------------------------

const ROW0 = 100;
const ROW_H = 38;

function smoothieBackdrop(ctx, w, h) {
  // A juice bar: striped awning, a counter, and a ratio table to fill in.
  gradient(ctx, w, h, '#fff1f6', '#ffe0ec');
  for (let x = 0; x < w; x += 80) { ctx.fillStyle = (x / 80) % 2 ? '#ffffff' : '#ff7eb3'; ctx.fillRect(x, 0, 80, 36); }
  ctx.fillStyle = '#ff7eb3';
  for (let x = 0; x < w; x += 80) { ctx.beginPath(); ctx.arc(x + 40, 36, 40, 0, Math.PI); ctx.fill(); }
  // The table: header and five rows, one row for every smoothie.
  const L = PX(-228);
  const R = PX(64);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#d14d8a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(L, PY(ROW0 + 44), R - L, PY(ROW0 - 4.5 * ROW_H) - PY(ROW0 + 44), 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath(); ctx.roundRect(L, PY(ROW0 + 44), R - L, 50, [14, 14, 0, 0]); ctx.fill(); ctx.stroke();
  const hf = '700 20px "Fredoka", "Nunito", system-ui, sans-serif';
  text(ctx, 'BANANAS', PX(-178), PY(ROW0 + 31), { font: hf });
  text(ctx, 'STRAWBERRIES', PX(-97), PY(ROW0 + 31), { font: hf });
  text(ctx, 'MAKES', PX(7), PY(ROW0 + 31), { font: hf });
  ctx.strokeStyle = '#f3b6d1';
  ctx.lineWidth = 3;
  for (let r = 1; r < 5; r++) { const y = PY(ROW0 - r * ROW_H + ROW_H / 2); ctx.beginPath(); ctx.moveTo(L + 8, y); ctx.lineTo(R - 8, y); ctx.stroke(); }
  for (const x of [-144, -50]) { ctx.beginPath(); ctx.moveTo(PX(x), PY(ROW0 + 44) + 50); ctx.lineTo(PX(x), PY(ROW0 - 4.5 * ROW_H)); ctx.stroke(); }
  // The recipe card.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1e2a3a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(PX(84), PY(166), PX(232) - PX(84), 126, 14); ctx.fill(); ctx.stroke();
  text(ctx, 'SECRET RECIPE', PX(158), PY(150), { font: '700 22px "Fredoka", "Nunito", system-ui, sans-serif', fill: '#d14d8a' });
  text(ctx, '2 bananas', PX(158), PY(127), { font: '700 24px "Fredoka", "Nunito", system-ui, sans-serif' });
  text(ctx, 'to 3 strawberries', PX(158), PY(110), { font: '600 22px "Fredoka", "Nunito", system-ui, sans-serif' });
  // The counter.
  ctx.fillStyle = '#c97a4a';
  ctx.fillRect(0, PY(-100), w, h - PY(-100));
  ctx.fillStyle = '#a65f34';
  ctx.fillRect(0, PY(-100), w, 12);
}

const smoothie = {
  id: 'smoothie-ratios', title: 'Smoothie Ratios', kind: 'Story', grades: [6, 7], subject: 'Math',
  blurb: "Leo's smoothie stand uses 2 bananas for every 3 strawberries. Scale the recipe up to serve hungry animal customers.",
  learn: 'A ratio compares two amounts, like 2 bananas : 3 strawberries. Multiplying both parts by the same number makes an equivalent ratio (4 : 6, 6 : 9), which is how you scale a recipe up and still get the same taste.',
  backdrops: [{ name: 'Smoothie Stand', paint: smoothieBackdrop }],
  variables: { smoothies: 1, bananas: 2, strawberries: 3, score: 0, row: 0 },
  monitors: [['smoothies', 'normal', 340, 92]],
  sprites: [
    { name: 'Fruit', costumes: [['banana', emoji('🍌', 60)], ['strawberry', emoji('🍓', 60)], ['smoothie', emoji('🥤', 60)]], x: -194, y: ROW0, size: 78, visible: false, sounds: ['pop'] },
    { name: 'Customer', costumes: [['panda', emoji('🐼', 110)], ['monkey', emoji('🐵', 110)], ['penguin', emoji('🐧', 110)], ['rabbit', emoji('🐰', 110)]], x: 300, y: -60, size: 85, visible: false, sounds: ['chime'] },
    { name: 'Leo', lib: 'toon-leo', use: ['idle', 'talk', 'cheer0', 'think'], x: 190, y: -62, size: 46, sounds: ['win', 'hit', 'whoosh'] },
  ],
  scripts: {
    Stage: `
when "up arrow" key pressed:
    if ((smoothies) < 5) then:
        change "smoothies" by 1
        broadcast "blend"

when "down arrow" key pressed:
    if ((smoothies) > 1) then:
        change "smoothies" by -1
        broadcast "blend"
`,
    Fruit: `
when I receive "blend":
    erase all
    set "bananas" to ((smoothies) * 2)
    set "strawberries" to ((smoothies) * 3)
    show
    set "row" to 0
    repeat (smoothies):
        switch costume to "banana"
        go to x: -203 y: (${ROW0} - ((row) * ${ROW_H}))
        repeat 2:
            stamp
            change x by 34
        switch costume to "strawberry"
        go to x: -121 y: (${ROW0} - ((row) * ${ROW_H}))
        repeat 3:
            stamp
            change x by 24
        switch costume to "smoothie"
        go to x: 7 y: (${ROW0} - ((row) * ${ROW_H}))
        stamp
        start sound "pop"
        change "row" by 1
    hide
    broadcast "blended"
`,
    Leo: `
when flag clicked:
    set "score" to 0
    set "smoothies" to 1
    switch costume to "talk"
    show caption "A RATIO compares two amounts. Leo's recipe: 2 bananas for every 3 strawberries, or 2 : 3."
    broadcast "blend"
    say "Welcome to my smoothie stand! One smoothie takes 2 bananas and 3 strawberries." for 4 seconds
    say "For more smoothies I add the WHOLE recipe again, one row each." for 3 seconds
    repeat 2:
        change "smoothies" by 1
        broadcast "blend" and wait
        wait 0.8 seconds
    say "3 smoothies: 6 bananas and 9 strawberries. 6 : 9 is still 2 : 3!" for 4 seconds
    switch costume to "idle"
    broadcast "customers"

when I receive "blended":
    show caption (join (join (join (join (join (join (smoothies) " smoothies need ") (bananas)) " bananas : ") (strawberries)) " strawberries. ") (join (join (join "Divide both by " (smoothies)) ": 2 : 3. ") "Same ratio, same taste!"))

when I receive "customers":
    start sound "whoosh"
    switch costume to "think"
    broadcast "next customer" and wait
    ask "Panda wants 4 smoothies. How many strawberries do I need?" and wait
    set "smoothies" to 4
    if ((answer) = ((smoothies) * 3)) then:
        change "score" by 1
        start sound "win"
        say "Yes! 4 × 3 = 12 strawberries." for 3 seconds
    else:
        start sound "hit"
        say "4 smoothies × 3 strawberries = 12." for 3 seconds
    broadcast "blend" and wait
    broadcast "next customer" and wait
    ask "Monkey brought 10 bananas. How many smoothies can I make?" and wait
    set "smoothies" to (10 / 2)
    if ((answer) = (smoothies)) then:
        change "score" by 1
        start sound "win"
        say "Right! 10 ÷ 2 = 5 smoothies." for 3 seconds
    else:
        start sound "hit"
        say "Each smoothie takes 2 bananas: 10 ÷ 2 = 5." for 3 seconds
    broadcast "blend" and wait
    broadcast "next customer" and wait
    ask "Penguin has 6 bananas. How many strawberries go with them?" and wait
    set "smoothies" to (6 / 2)
    if ((answer) = ((smoothies) * 3)) then:
        change "score" by 1
        start sound "win"
        say "Yes! 6 bananas is 3 smoothies, so 3 × 3 = 9 strawberries." for 4 seconds
    else:
        start sound "hit"
        say "6 bananas is 3 lots of 2, so 3 lots of 3: 9 strawberries." for 4 seconds
    broadcast "blend" and wait
    broadcast "next customer" and wait
    ask "Rabbit's recipe is 4 bananas to 5 strawberries. Does it taste the same as mine? (yes or no)" and wait
    if ((answer) contains "n" ?) then:
        change "score" by 1
        start sound "win"
        say "Right! 4 bananas would need 6 strawberries. 4 : 5 has too few." for 4 seconds
    else:
        start sound "hit"
        say "No: 2 : 3 doubled is 4 : 6, not 4 : 5." for 4 seconds
    switch costume to "cheer0"
    say (join (join "You served " (score)) " out of 4 customers just right! UP/DOWN makes more or fewer smoothies.")
`,
    Customer: `
when flag clicked:
    hide
    switch costume to "rabbit"

when I receive "next customer":
    next costume
    go to x: 300 y: -58
    show
    start sound "chime"
    glide 0.8 secs to x: 112 y: -58
`,
  },
  picture: [[460]],
  check: [{ frames: 530 }, { expect: { smoothies: 3, bananas: 6, strawberries: 9 } }, { answer: '12' }, { frames: 200 }, { expect: { smoothies: 4, strawberries: 12 } },
    { answer: '5' }, { frames: 200 }, { answer: '9' }, { frames: 220 }, { answer: 'no' }, { frames: 160 },
    { expect: { score: 4 } }, { press: 'down arrow' }, { frames: 40 }, { expect: { smoothies: 2, bananas: 4, strawberries: 6 } }],
};

// --- 7. Roll Two Dice (grades 7-10) --------------------------------------------------------------

const SX = (s) => -200 + (s - 2) * 34;

function diceBackdrop(ctx, w, h) {
  // Green felt, a white chart board, and the totals 2 to 12 along the bottom.
  const g = ctx.createRadialGradient(480, 360, 100, 480, 360, 700);
  g.addColorStop(0, '#2fa36b');
  g.addColorStop(1, '#156b44');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const L = PX(-232);
  const R = PX(176);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.roundRect(L, PY(170), R - L, PY(-128) - PY(170), 16); ctx.fill();
  ctx.strokeStyle = '#e3e9f2';
  ctx.lineWidth = 2;
  const f = '600 16px "Fredoka", "Nunito", system-ui, sans-serif';
  for (let c = 20; c <= 120; c += 20) {
    const y = PY(-78 + c * 2);
    ctx.beginPath(); ctx.moveTo(L + 34, y); ctx.lineTo(R - 10, y); ctx.stroke();
    text(ctx, String(c), L + 18, y, { font: f, fill: '#8a97ab' });
  }
  ctx.strokeStyle = '#1e2a3a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(L + 34, PY(-78)); ctx.lineTo(R - 10, PY(-78)); ctx.stroke();
  for (let s = 2; s <= 12; s++) text(ctx, String(s), PX(SX(s)), PY(-91), { font: '700 22px "Fredoka", "Nunito", system-ui, sans-serif' });
  text(ctx, 'how many times each total came up', PX(40), PY(158), { font: '600 16px "Fredoka", "Nunito", system-ui, sans-serif', fill: '#5a6a80' });
}

function dieFace(n) {
  return paint(96, 96, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e2a3a';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(6, 6, 84, 84, 16); ctx.fill(); ctx.stroke();
    const P = { a: [28, 28], b: [68, 28], c: [28, 48], d: [48, 48], e: [68, 48], f: [28, 68], g: [68, 68] };
    const dots = ['d', 'ag', 'adg', 'abfg', 'abdfg', 'abcefg'][n - 1];
    ctx.fillStyle = n === 1 ? '#e53935' : '#1e2a3a';
    for (const k of dots) { const [x, y] = P[k]; ctx.beginPath(); ctx.arc(x, y, n === 1 ? 11 : 8, 0, Math.PI * 2); ctx.fill(); }
  });
}

const DIE_COSTUMES = ['one', 'two', 'three', 'four', 'five', 'six'];
const dieScript = (v) => `
when I receive "${v === 'd1' ? 'roll' : 'rolled'}":
${v === 'd1' ? `    set "d1" to (pick random 1 to 6)
    set "d2" to (pick random 1 to 6)
    set "sum" to ((d1) + (d2))
    change "rolls" by 1
    if ((sum) = 7) then:
        change "sevens" by 1
    set "pct" to ((round (((sevens) / (rolls)) * 1000)) / 10)
` : ''}${DIE_COSTUMES.map((c, i) => `    if ((${v}) = ${i + 1}) then:\n        switch costume to "${c}"`).join('\n')}
    point in direction (90 + (pick random -15 to 15))
${v === 'd1' ? '    broadcast "rolled"\n' : ''}`;

const dice = {
  id: 'two-dice-probability', title: 'Roll Two Dice', kind: 'Simulation', grades: [7, 10], subject: 'Math',
  blurb: 'Roll two dice hundreds of times and watch a bar chart grow. Why does 7 come up so much more than 2 or 12?',
  learn: 'Experimental and theoretical probability. Two dice can land 36 equally likely ways; 6 of them total 7 but only 1 totals 2, so P(7) = 6/36 ≈ 16.7%. The more you roll, the closer the results come to the theory (the law of large numbers).',
  backdrops: [{ name: 'Dice Table', paint: diceBackdrop }],
  variables: { rolls: 0, d1: 1, d2: 1, sum: 2, sevens: 0, pct: 0, full: 0, theory: 0 },
  monitors: [['rolls', 'normal', 8, 8]],
  sprites: [
    { name: 'Bar', costumes: [['slab', rect(52, 4, '#ff3d6e', null, 0, 0)]], x: 0, y: -79, visible: false, variables: { mysum: 0, count: 0 } },
    { name: 'Expected', costumes: [['dash', rect(40, 5, '#1e2a3a', '#ffffff', 2, 2)]], x: 0, y: -78, visible: false, variables: { mysum: 0, ways: 0 } },
    { name: 'Die1', costumes: DIE_COSTUMES.map((c, i) => [c, dieFace(i + 1)]), x: 208, y: 132, size: 90 },
    { name: 'Die2', costumes: DIE_COSTUMES.map((c, i) => [c, dieFace(i + 1)]), x: 208, y: 78, size: 90, sounds: ['knock'] },
    { name: 'Scientist', lib: 'toon-robo', use: ['idle', 'talk', 'cheer0', 'think'], x: 207, y: -45, size: 40 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "rolls" to 0
    set "sevens" to 0
    set "pct" to 0
    set "full" to 0
    set "theory" to 0
    show caption "Hold SPACE to roll two dice, or press R for 100 rolls. Which total comes up most? T shows the theory."
    forever:
        if ((key "space" pressed?) and ((full) = 0)) then:
            broadcast "roll" and wait

when "r" key pressed:
    repeat 100:
        if ((full) = 0) then:
            broadcast "roll" and wait

when "t" key pressed:
    if ((theory) = 0) then:
        set "theory" to 1
        show caption "Two dice land 36 ways. 6 make 7 (1+6, 2+5, 3+4...) but just 1 makes 2. Dashes: what theory predicts."
    else:
        set "theory" to 0
        hide caption
`,
    Bar: `
when flag clicked:
    hide
    erase all
    set "mysum" to 1
    repeat 11:
        change "mysum" by 1
        create clone of "myself"
    set "mysum" to 0

when I start as a clone:
    set "count" to 0
    go to x: (-200 + (((mysum) - 2) * 34)) y: -79
    set "color" effect to (((mysum) - 2) * 16)

when I receive "rolled":
    if ((mysum) = (sum)) then:
        change "count" by 1
        set y to (-79 + (2 * (count)))
        show
        stamp
        if ((count) > 119) then:
            set "full" to 1
`,
    Expected: `
when flag clicked:
    hide
    set "mysum" to 1
    repeat 11:
        change "mysum" by 1
        create clone of "myself"
    set "mysum" to 0

when I start as a clone:
    set "ways" to (6 - ("abs" of ((mysum) - 7)))
    go to x: (-200 + (((mysum) - 2) * 34)) y: -78
    go to "front" layer
    forever:
        set y to (-78 + (2 * (((rolls) * (ways)) / 36)))
        if ((theory) = 1) then:
            show
        else:
            hide
`,
    Die1: dieScript('d1'),
    Die2: dieScript('d2') + `
when I receive "roll":
    start sound "knock"
`,
    Scientist: `
when flag clicked:
    switch costume to "talk"
    say "Two dice. Which total do you think will win?" for 3 seconds
    switch costume to "idle"
    wait until ((full) = 1)
    switch costume to "cheer0"
    say (join (join (join "Chart full after " (rolls)) " rolls! 7 came up ") (join (pct) "%. Theory: 6/36 = 16.7%"))

when I receive "rolled":
    if (((rolls) mod 50) = 0) then:
        switch costume to "think"
        say (join (join (join (join "After " (rolls)) " rolls, 7 came up ") (pct)) "% of the time. Theory says 16.7%.")
`,
  },
  picture: [[20], [330, ['space']], [10]],
  check: [{ frames: 30 }, { press: 'r' }, { frames: 320 }, { expect: { rolls: 100 } }, { press: 't' }, { frames: 10 }, { expect: { theory: 1 } }, { frames: 120, keys: ['space'] }],
};

// --- 8. Line Up: y = mx + b (grades 8-10) --------------------------------------------------------

function graphBackdrop(ctx, w, h) {
  // A night-time blueprint: the plane drawn in light lines on deep blue.
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#13234a');
  g.addColorStop(1, '#1e3a73');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  coordinatePlane(ctx, { xMax: 11, yMin: -5, yMax: 8, minor: 'rgba(140, 180, 255, 0.22)', axis: '#cfe0ff', ink: '#9fc0ff' });
}

const MISSIONS = [[0, 1, 2, 5], [-4, 5, 4, 1], [-3, -4, 3, 2], [-6, 4, 5, 4]];

const slope = {
  id: 'graph-y-mx-b', title: 'Line Up: y = mx + b', kind: 'Game', grades: [8, 10], subject: 'Math',
  blurb: 'Steer a line through two stars by changing its slope m and its y-intercept b. Four missions, from steep to flat.',
  learn: 'In y = mx + b, b is where the line crosses the y-axis and m is the slope: how far the line rises for every 1 step to the right (rise ÷ run). A negative slope falls, and a slope of 0 is a flat line.',
  backdrops: [{ name: 'Blueprint', paint: graphBackdrop }],
  variables: { m: 1, b: 0, mission: 0, solved: 0, done: 0, sx1: 0, sy1: 0, sx2: 0, sy2: 0, x1: 0, x2: 0, t: 0, eq: '' },
  monitors: [['m', 'normal', 8, 8], ['b', 'normal', 8, 38]],
  sprites: [
    { name: 'Line', costumes: [['dot', circle(2, '#ffffff', null)]], x: 0, y: 0, visible: false },
    { name: 'Intercept', costumes: [['dot', circle(9, '#ffd43b', '#1e2a3a', 4)]], x: 0, y: 0 },
    { name: 'Star1', costumes: [['star', emoji('⭐', 50)]], x: 0, y: 20, size: 70, sounds: ['magic'] },
    { name: 'Star2', costumes: [['star', emoji('⭐', 50)]], x: 40, y: 100, size: 70 },
    { name: 'Grapher', lib: 'toon-zed', use: ['idle', 'talk', 'cheer0', 'think'], x: 205, y: -80, size: 40, sounds: ['win', 'tada'] },
  ],
  scripts: {
    Stage: `
when "up arrow" key pressed:
    if ((m) < 4) then:
        change "m" by 0.5
        broadcast "draw"

when "down arrow" key pressed:
    if ((m) > -4) then:
        change "m" by -0.5
        broadcast "draw"

when "right arrow" key pressed:
    if ((b) < 8) then:
        change "b" by 1
        broadcast "draw"

when "left arrow" key pressed:
    if ((b) > -5) then:
        change "b" by -1
        broadcast "draw"
`,
    Grapher: `
when flag clicked:
    set "m" to 1
    set "b" to 0
    set "solved" to 0
    set "done" to 0
    set "mission" to 0
    show caption "UP/DOWN change the slope m (rise for every 1 step right). LEFT/RIGHT move b, where the line crosses the y-axis."
    broadcast "next mission"

when I receive "next mission":
    change "mission" by 1
${MISSIONS.map(([a, b2, c, d], i) => `    if ((mission) = ${i + 1}) then:
        set "sx1" to ${a}
        set "sy1" to ${b2}
        set "sx2" to ${c}
        set "sy2" to ${d}`).join('\n')}
    if ((mission) > ${MISSIONS.length}) then:
        switch costume to "cheer0"
        start sound "tada"
        say "All four lines found! You can read y = mx + b like a map."
        show caption "Steep up: big m. Falling: negative m. Flat: m = 0. And b is always where the line meets the y-axis."
        stop "this script"
    broadcast "stars"
    broadcast "draw"
    switch costume to "talk"
    show caption (join (join (join (join (join "Mission " (mission)) ": make the line pass through both stars, (") (sx1)) ", ") (join (join (join (sy1) ") and (") (sx2)) (join ", " (join (sy2) ")."))))

when I receive "eq":
    say (eq)

when I receive "solved":
    if ((done) < (mission)) then:
        set "done" to (mission)
        change "solved" by 1
        switch costume to "cheer0"
        start sound "win"
        say (join (eq) " goes through both stars!") for 2 seconds
        switch costume to "talk"
        broadcast "next mission"
`,
    Line: `
when I receive "draw":
    erase all
    if ((m) = 0) then:
        set "x1" to -11
        set "x2" to 11
    else:
        set "x1" to ((-5 - (b)) / (m))
        set "x2" to ((8 - (b)) / (m))
        if ((x1) > (x2)) then:
            set "t" to (x1)
            set "x1" to (x2)
            set "x2" to (t)
        if ((x1) < -11) then:
            set "x1" to -11
        if ((x2) > 11) then:
            set "x2" to 11
    set pen color to "#ff5fb0"
    set pen size to 5
    if ((x1) < (x2)) then:
        go to x: ((x1) * 20) y: ((((m) * (x1)) + (b)) * 20)
        pen down
        go to x: ((x2) * 20) y: ((((m) * (x2)) + (b)) * 20)
        pen up
    if ((((b) + (m)) < 9) and (((b) + (m)) > -6)) then:
        set pen color to "#ffb84d"
        set pen size to 3
        go to x: 0 y: ((b) * 20)
        pen down
        go to x: 20 y: ((b) * 20)
        go to x: 20 y: (((b) + (m)) * 20)
        pen up
    if ((m) = 0) then:
        set "eq" to (join "y = " (b))
    else:
        if ((m) = 1) then:
            set "eq" to "y = x"
        else:
            if ((m) = -1) then:
                set "eq" to "y = −x"
            else:
                set "eq" to (join (join "y = " (m)) "x")
        if ((b) > 0) then:
            set "eq" to (join (join (eq) " + ") (b))
        if ((b) < 0) then:
            set "eq" to (join (join (eq) " − ") ("abs" of (b)))
    broadcast "eq"
    if (((((m) * (sx1)) + (b)) = (sy1)) and ((((m) * (sx2)) + (b)) = (sy2))) then:
        broadcast "solved"
`,
    Intercept: `
when I receive "draw":
    go to x: 0 y: ((b) * 20)
    go to "front" layer
`,
    Star1: `
when I receive "stars":
    go to x: ((sx1) * 20) y: ((sy1) * 20)
    start sound "magic"
    repeat 2:
        change size by 20
        wait 0.1 seconds
        change size by -20
        wait 0.1 seconds

when I receive "solved":
    repeat 12:
        turn right 30 degrees
`,
    Star2: `
when I receive "stars":
    go to x: ((sx2) * 20) y: ((sy2) * 20)
    repeat 2:
        change size by 20
        wait 0.1 seconds
        change size by -20
        wait 0.1 seconds

when I receive "solved":
    repeat 12:
        turn left 30 degrees
`,
  },
  picture: [[30]],
  check: [{ frames: 30 }, { press: 'up arrow' }, { frames: 5 }, { press: 'up arrow' }, { frames: 5 }, { press: 'right arrow' }, { frames: 90 },
    { expect: { solved: 1, mission: 2 } },
    ...Array(5).fill(0).flatMap(() => [{ press: 'down arrow' }, { frames: 5 }]), { press: 'right arrow' }, { frames: 5 }, { press: 'right arrow' }, { frames: 90 },
    { expect: { solved: 2, mission: 3 } },
    ...Array(3).fill(0).flatMap(() => [{ press: 'up arrow' }, { frames: 5 }]), ...Array(4).fill(0).flatMap(() => [{ press: 'left arrow' }, { frames: 5 }]), { frames: 90 },
    { expect: { solved: 3, mission: 4 } },
    ...Array(2).fill(0).flatMap(() => [{ press: 'down arrow' }, { frames: 5 }]), ...Array(5).fill(0).flatMap(() => [{ press: 'right arrow' }, { frames: 5 }]), { frames: 90 },
    { expect: { solved: 4, mission: 5, eq: 'y = 4' } }],
};

// --- 9. The Sine Wave Machine (grades 10-12) -----------------------------------------------------

const CIRCLE = { x: -150, y: 30 };
const WAVE_X0 = -60;
const WAVE_K = 0.6;

function sineBackdrop(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#120a2e');
  g.addColorStop(1, '#2a1550');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 90; i++) { ctx.beginPath(); ctx.arc((i * 233) % w, (i * 137) % 600, (i % 3) + 1, 0, Math.PI * 2); ctx.fill(); }
  // The circle's axes.
  const cx = PX(CIRCLE.x);
  const cy = PY(CIRCLE.y);
  ctx.strokeStyle = 'rgba(180, 200, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 180, cy); ctx.lineTo(cx + 180, cy); ctx.moveTo(cx, cy - 180); ctx.lineTo(cx, cy + 180); ctx.stroke();
  // The wave's axis, with a tick every 90 degrees.
  const x0 = PX(WAVE_X0);
  const x1 = PX(WAVE_X0 + 480 * WAVE_K);
  ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1 + 10, cy); ctx.stroke();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(180, 200, 255, 0.25)';
  for (let a = 90; a <= 450; a += 90) { const x = PX(WAVE_X0 + a * WAVE_K); ctx.beginPath(); ctx.moveTo(x, cy - 170); ctx.lineTo(x, cy + 170); ctx.stroke(); }
  ctx.setLineDash([]);
  const f = '700 20px "Fredoka", "Nunito", system-ui, sans-serif';
  for (let a = 0; a <= 450; a += 90) text(ctx, `${a}°`, PX(WAVE_X0 + a * WAVE_K), cy + 192, { font: f, fill: '#c9d6ff' });
  text(ctx, 'θ →', x1 + 4, cy - 22, { font: 'italic 700 24px Georgia, serif', fill: '#c9d6ff' });
  text(ctx, '+1', PX(WAVE_X0) - 26, PY(CIRCLE.y + 60), { font: '600 18px "Fredoka", "Nunito", system-ui, sans-serif', fill: '#8fa3d9' });
  text(ctx, '−1', PX(WAVE_X0) - 26, PY(CIRCLE.y - 60), { font: '600 18px "Fredoka", "Nunito", system-ui, sans-serif', fill: '#8fa3d9' });
}

function ring() {
  return paint(412, 412, (ctx) => {
    ctx.strokeStyle = '#7fd8ff';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(206, 206, 200, 0, Math.PI * 2); ctx.stroke();
  });
}

function radiusArm() {
  // A line from the middle of the canvas to its right edge: the costume turns about the circle's centre.
  return paint(412, 20, (ctx) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(206, 10); ctx.lineTo(404, 10); ctx.stroke();
  });
}

function guide() {
  return paint(780, 6, (ctx) => {
    ctx.strokeStyle = '#ffd84a';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(780, 3); ctx.stroke();
  });
}

const sine = {
  id: 'unit-circle-sine', title: 'The Sine Wave Machine', kind: 'Animation', grades: [10, 12], subject: 'Math',
  blurb: 'A dot goes round a circle while a pen plots its height. Out comes a sine wave. Press C for cosine, UP/DOWN to change the size.',
  learn: 'On the unit circle the point at angle θ is (cos θ, sin θ), so sin θ is its height and cos θ is how far across it is. Plotting the height against θ draws a sine wave that repeats every 360°; a bigger circle gives a bigger amplitude.',
  backdrops: [{ name: 'Night Lab', paint: sineBackdrop }],
  variables: { theta: 0, A: 60, mode: 0, paused: 0, h: 0, s: 0, c: 0, score: 0 },
  monitors: [['A', 'normal', 8, 8]],
  sprites: [
    { name: 'Guide', costumes: [['line', guide()]], x: 40, y: CIRCLE.y, size: 100 },
    { name: 'Ring', costumes: [['ring', ring()]], x: CIRCLE.x, y: CIRCLE.y, size: 60 },
    { name: 'Arm', costumes: [['arm', radiusArm()]], x: CIRCLE.x, y: CIRCLE.y, size: 60, rotationStyle: 'all around' },
    { name: 'Tracer', costumes: [['dot', circle(3, '#ff4fa3', null)]], x: WAVE_X0, y: CIRCLE.y, visible: false },
    { name: 'Dot', costumes: [['dot', circle(10, '#ff4fa3', '#ffffff', 4)], ['blue', circle(10, '#3fd8ff', '#ffffff', 4)]], x: CIRCLE.x + 60, y: CIRCLE.y },
    { name: 'Professor', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: -205, y: -82, size: 38, sounds: ['win', 'hit'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "theta" to 0
    set "A" to 60
    set "mode" to 0
    set "paused" to 0
    set "score" to 0
    show caption "On the unit circle the dot is at (cos θ, sin θ). Plot its HEIGHT, sin θ, as θ grows: a sine wave!"

when "space" key pressed:
    set "paused" to (1 - (paused))

when "c" key pressed:
    set "mode" to (1 - (mode))
    set "theta" to 0
    broadcast "restart"
    if ((mode) = 1) then:
        show caption "Now the pen plots cos θ: how far ACROSS the dot is (left or right). Same wave, shifted 90°."
    else:
        show caption "Back to sin θ: the dot's HEIGHT. Press C for cosine again."

when "up arrow" key pressed:
    if ((A) < 80) then:
        change "A" by 10
        set "theta" to 0
        broadcast "restart"
        show caption "A bigger circle makes a taller wave. The height is A × sin θ, and A is the AMPLITUDE."

when "down arrow" key pressed:
    if ((A) > 30) then:
        change "A" by -10
        set "theta" to 0
        broadcast "restart"
        show caption "A smaller circle makes a smaller wave: A × sin θ, with a smaller amplitude A."
`,
    Tracer: `
when flag clicked:
    erase all
    pen up
    set pen size to 4
    forever:
        if ((paused) = 0) then:
            if ((mode) = 0) then:
                set "h" to ((A) * ("sin" of (theta)))
                set pen color to "#ff4fa3"
            else:
                set "h" to ((A) * ("cos" of (theta)))
                set pen color to "#3fd8ff"
            go to x: (${WAVE_X0} + ((theta) * ${WAVE_K})) y: (${CIRCLE.y} + (h))
            pen down
            if ((theta) > 477) then:
                pen up
                wait 0.6 seconds
                erase all
                set "theta" to 0
            else:
                change "theta" by 3

when I receive "restart":
    pen up
    erase all
`,
    Ring: `
when flag clicked:
    forever:
        set size to (A) %
`,
    Arm: `
when flag clicked:
    forever:
        set size to (A) %
        point in direction (90 - (theta))
`,
    Guide: `
when flag clicked:
    set "ghost" effect to 20
    go to "back" layer
    forever:
        set y to (${CIRCLE.y} + ((A) * ("sin" of (theta))))
        if ((mode) = 0) then:
            show
        else:
            hide
`,
    Dot: `
when flag clicked:
    go to "front" layer
    forever:
        go to x: (${CIRCLE.x} + ((A) * ("cos" of (theta)))) y: (${CIRCLE.y} + ((A) * ("sin" of (theta))))
        if ((mode) = 0) then:
            switch costume to "dot"
        else:
            switch costume to "blue"
        set "s" to ((round (("sin" of (theta)) * 100)) / 100)
        set "c" to ((round (("cos" of (theta)) * 100)) / 100)
        say (join (join (join (join (join "θ = " ((theta) mod 360)) "°  (") (c)) ", ") (join (s) ")"))
`,
    Professor: `
when flag clicked:
    switch costume to "talk"
    say "Watch the dot's height!" for 3 seconds
    switch costume to "idle"
    say "Press Q for a quiz." for 3 seconds

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "What is sin 90°? (Where is the dot at 90°?)" and wait
    if ((answer) = ("sin" of 90)) then:
        change "score" by 1
        start sound "win"
        say "Yes: at 90° the dot is at the very top, height 1." for 3 seconds
    else:
        start sound "hit"
        say "It's 1: at 90° the dot is at the top of the circle." for 3 seconds
    ask "What is sin 180°?" and wait
    if ((answer) = ("sin" of 180)) then:
        change "score" by 1
        start sound "win"
        say "Right: at 180° the dot is back on the axis, height 0." for 3 seconds
    else:
        start sound "hit"
        say "It's 0: at 180° the dot is level with the centre." for 3 seconds
    ask "What is cos 180°?" and wait
    if ((answer) = ("cos" of 180)) then:
        change "score" by 1
        start sound "win"
        say "Yes: at 180° the dot is all the way LEFT, at −1." for 3 seconds
    else:
        start sound "hit"
        say "It's −1 (type -1): at 180° the dot is at the far left." for 3 seconds
    ask "What is sin 270°?" and wait
    if ((answer) = ("sin" of 270)) then:
        change "score" by 1
        start sound "win"
        say "Right: at 270° the dot is at the bottom, −1." for 3 seconds
    else:
        start sound "hit"
        say "It's −1: at 270° the dot is at the bottom." for 3 seconds
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 4!")
`,
  },
  picture: [[150]],
  check: [{ frames: 100 }, { press: 'up arrow' }, { frames: 60 }, { expect: { A: 70 } }, { press: 'c' }, { frames: 60 }, { expect: { mode: 1 } }, { press: 'c' }, { frames: 30 },
    { press: 'q' }, { frames: 10 }, { answer: '1' }, { frames: 100 }, { answer: '0' }, { frames: 100 }, { answer: '-1' }, { frames: 100 }, { answer: '-1' }, { frames: 100 },
    { expect: { score: 4, mode: 0 } }, { frames: 60 }],
};


// ===== Round 2 (2026-11-28): ten more, grades 3 to 12 ==============================================

// Indent every line of a block of script text by n levels (4 spaces each).
const ind = (s, n) => s.split('\n').map((l) => (l ? ' '.repeat(4 * n) + l : l)).join('\n');
// An "if (v) = value" list, one case per entry: [value, body].
const ifCases = (v, cases) => cases.map(([val, body]) => `if ((${v}) = ${val}) then:\n${ind(body, 1)}`).join('\n');
const FONT = (px, w = 700) => `${w} ${px}px "Fredoka", "Nunito", system-ui, sans-serif`;

// --- 10. Base-Ten Builder (grades 3-4) -----------------------------------------------------------

// Base-ten blocks drawn as real grids of 12 px cubes (6 steps each), so a rod really is 10 cubes and
// a flat really is 10 rods.
function baseTen(cols, rows, fill, light) {
  const s = 12;
  return paint(cols * s + 4, rows * s + 4, (ctx) => {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      ctx.fillStyle = fill;
      ctx.fillRect(2 + c * s, 2 + r * s, s, s);
      ctx.fillStyle = light;
      ctx.fillRect(3 + c * s, 3 + r * s, s - 5, 3);
      ctx.strokeStyle = 'rgba(30, 42, 58, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(2.5 + c * s, 2.5 + r * s, s - 1, s - 1);
    }
    ctx.strokeStyle = '#1e2a3a';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, cols * s + 1, rows * s + 1);
  });
}

const BT_PANELS = [[-236, -44, 'HUNDREDS', '#e8590c', '#ffe8d6'], [-38, 66, 'TENS', '#1c7ed6', '#dbeeff'], [72, 152, 'ONES', '#2f9e44', '#dcf7e1']];

function baseTenBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#fff6d8', '#ffe3b0');
  ctx.fillStyle = 'rgba(255, 180, 80, 0.18)';
  for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc((i * 173) % w, (i * 97) % h, 10 + (i % 4) * 4, 0, Math.PI * 2); ctx.fill(); }
  for (const [l, r, name, ink, bg] of BT_PANELS) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.roundRect(PX(l) + 6, PY(144) + 8, (r - l) * 2, 560, 22); ctx.fill();
    ctx.fillStyle = bg;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(PX(l), PY(144), (r - l) * 2, 560, 22); ctx.fill(); ctx.stroke();
    text(ctx, name, PX((l + r) / 2), PY(134), { font: FONT(22), fill: ink });
  }
}

function digitCard(n, ink) {
  return paint(60, 76, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(3, 3, 54, 70, 10); ctx.fill(); ctx.stroke();
    text(ctx, String(n), 30, 41, { font: FONT(54), fill: ink });
  });
}

const BT_DIGITS = [['DigitH', 'hundreds', -140, '#e8590c'], ['DigitT', 'tens', 14, '#1c7ed6'], ['DigitO', 'ones', 112, '#2f9e44']];

// A button that adds one block of a place, and refuses while the blocks are still moving.
const btButton = (msg) => `
when this sprite clicked:
    if ((busy) = 0) then:
        set "busy" to 1
        start sound "click"
        broadcast "${msg}" and wait
        set "busy" to 0
`;

const baseTenBuilder = {
  id: 'base-ten-builder', title: 'Base-Ten Builder', kind: 'Simulation', grades: [3, 4], subject: 'Math',
  blurb: 'Build numbers with hundreds, tens and ones blocks. Ten ones snap together into a ten, and ten tens into a hundred!',
  learn: 'Place value: each place is worth ten times the place to its right. 10 ones make 1 ten and 10 tens make 1 hundred, so 347 is 3 hundreds, 4 tens and 7 ones, and the 4 in it is worth 40.',
  backdrops: [{ name: 'Place Value Mat', paint: baseTenBackdrop }],
  variables: { hundreds: 1, tens: 4, ones: 8, number: 148, busy: 0, score: 0 },
  sprites: [
    { name: 'Blocks', costumes: [['flat', baseTen(10, 10, '#ff922b', '#ffc078')], ['rod', baseTen(1, 10, '#4dabf7', '#a5d8ff')], ['cube', baseTen(1, 1, '#51cf66', '#b2f2bb')]], visible: false, variables: { i: 0 } },
    { name: 'Trader', costumes: [['rod', baseTen(1, 10, '#4dabf7', '#a5d8ff')], ['flat', baseTen(10, 10, '#ff922b', '#ffc078')]], visible: false, sounds: ['magic'] },
    ...BT_DIGITS.map(([name, , x, ink]) => ({ name, costumes: Array.from({ length: 10 }, (_, d) => [`d${d}`, digitCard(d, ink)]), x, y: -86, size: 100 })),
    { name: 'PlusHundred', costumes: [['b', label('+ 100', '#ff922b', '#1e2a3a', 24)]], x: -140, y: 160, sounds: ['click'] },
    { name: 'PlusTen', costumes: [['b', label('+ 10', '#4dabf7', '#1e2a3a', 24)]], x: 14, y: 160, sounds: ['click'] },
    { name: 'PlusOne', costumes: [['b', label('+ 1', '#69db7c', '#1e2a3a', 24)]], x: 112, y: 160, sounds: ['click'] },
    { name: 'Teacher', lib: 'toon-leo', use: ['idle', 'talk', 'cheer0', 'think'], x: 200, y: -30, size: 46, sounds: ['win', 'hit', 'tada'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "hundreds" to 1
    set "tens" to 4
    set "ones" to 8
    set "score" to 0
    set "busy" to 1
    broadcast "draw" and wait
    show caption "Click +1, +10 or +100 to build a number. Ten of any block trade up for ONE of the next block. Q: quiz."
    wait 2 seconds
    broadcast "add1" and wait
    wait 1 seconds
    broadcast "add1" and wait
    set "busy" to 0

when I receive "add1":
    if ((number) < 999) then:
        change "ones" by 1
        if ((ones) = 10) then:
            broadcast "draw" and wait
            broadcast "trade ones" and wait
        broadcast "draw" and wait
    else:
        broadcast "too big"

when I receive "add10":
    if ((number) < 990) then:
        change "tens" by 1
        if ((tens) = 10) then:
            broadcast "draw" and wait
            broadcast "trade tens" and wait
        broadcast "draw" and wait
    else:
        broadcast "too big"

when I receive "add100":
    if ((number) < 900) then:
        change "hundreds" by 1
        broadcast "draw" and wait
    else:
        broadcast "too big"

when "r" key pressed:
    set "hundreds" to 0
    set "tens" to 0
    set "ones" to 0
    broadcast "draw"
`,
    Blocks: `
when I receive "draw":
    set "number" to (((hundreds) * 100) + (((tens) * 10) + (ones)))
    erase all
    show
    switch costume to "flat"
    set "i" to 0
    repeat (hundreds):
        go to x: (-205 + (((i) mod 3) * 64)) y: (98 - (("floor" of ((i) / 3)) * 64))
        stamp
        change "i" by 1
    switch costume to "rod"
    set "i" to 0
    repeat (tens):
        go to x: (-30 + ((i) * 10)) y: 60
        stamp
        change "i" by 1
    switch costume to "cube"
    set "i" to 0
    repeat (ones):
        go to x: (92 + (((i) mod 3) * 14)) y: (92 - (("floor" of ((i) / 3)) * 14))
        stamp
        change "i" by 1
    hide
    broadcast "digits"
`,
    Trader: `
when I receive "trade ones":
    switch costume to "rod"
    go to x: 106 y: 71
    go to "front" layer
    show
    start sound "magic"
    broadcast "say trade ones"
    wait 1 seconds
    set "ones" to 0
    broadcast "draw" and wait
    glide 0.7 secs to x: (-30 + ((tens) * 10)) y: 60
    change "tens" by 1
    broadcast "draw" and wait
    hide
    if ((tens) = 10) then:
        broadcast "draw" and wait
        broadcast "trade tens" and wait

when I receive "trade tens":
    switch costume to "flat"
    go to x: 14 y: 60
    go to "front" layer
    show
    start sound "magic"
    broadcast "say trade tens"
    wait 1 seconds
    set "tens" to 0
    broadcast "draw" and wait
    glide 0.7 secs to x: (-205 + (((hundreds) mod 3) * 64)) y: (98 - (("floor" of ((hundreds) / 3)) * 64))
    change "hundreds" by 1
    broadcast "draw" and wait
    hide
`,
    ...Object.fromEntries(BT_DIGITS.map(([name, v]) => [name, `
when I receive "digits":
${ind(ifCases(v, Array.from({ length: 11 }, (_, d) => [d, `switch costume to "d${Math.min(d, 9)}"`])), 1)}
`])),
    PlusHundred: btButton('add100'),
    PlusTen: btButton('add10'),
    PlusOne: btButton('add1'),
    Teacher: `
when I receive "digits":
    switch costume to "talk"
    say (join (join (join (join (join (join (hundreds) " hundreds + ") (tens)) " tens + ") (ones)) " ones = ") (number))

when I receive "say trade ones":
    switch costume to "cheer0"
    say "10 ones! Snap them together into 1 TEN." for 1 seconds

when I receive "say trade tens":
    switch costume to "cheer0"
    say "10 tens! Snap them together into 1 HUNDRED." for 1 seconds

when I receive "too big":
    switch costume to "think"
    start sound "hit"
    say "That would pass 999, the biggest 3-digit number. 1000 needs a new place: THOUSANDS!" for 3 seconds

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "What number is 3 hundreds, 0 tens and 6 ones?" and wait
    if ((answer) = 306) then:
        change "score" by 1
        start sound "win"
        say "Yes! 306. The 0 holds the tens place open." for 2 seconds
    else:
        start sound "hit"
        say "It's 306: 3 hundreds, NO tens (a 0) and 6 ones." for 3 seconds
    ask "In the number 472, what is the 7 worth?" and wait
    if ((answer) = 70) then:
        change "score" by 1
        start sound "win"
        say "Right! The 7 is in the tens place: 7 tens = 70." for 2 seconds
    else:
        start sound "hit"
        say "It's 70: the 7 is in the TENS place, so it means 7 tens." for 3 seconds
    ask "12 ones make 1 ten and how many ones left over?" and wait
    if ((answer) = 2) then:
        change "score" by 1
        start sound "win"
        say "Yes! 12 = 1 ten and 2 ones." for 2 seconds
    else:
        start sound "hit"
        say "It's 2: trade 10 of the ones for a ten, and 2 ones are left." for 3 seconds
    ask "10 tens are the same as what number?" and wait
    if ((answer) = 100) then:
        change "score" by 1
        start sound "win"
        say "Yes! 10 tens = 1 hundred = 100." for 2 seconds
    else:
        start sound "hit"
        say "It's 100: 10 tens snap together into 1 hundred." for 3 seconds
    switch costume to "cheer0"
    start sound "tada"
    say (join (join "You scored " (score)) " out of 4!")
`,
  },
  picture: [[200]],
  check: [{ frames: 330 }, { expect: { number: 150, hundreds: 1, tens: 5, ones: 0 } },
    { click: 'PlusOne' }, { frames: 40 }, { click: 'PlusHundred' }, { frames: 40 }, { expect: { number: 251 } },
    ...Array(5).fill(0).flatMap(() => [{ click: 'PlusTen' }, { frames: 120 }]), { frames: 60 }, { expect: { number: 301, hundreds: 3, tens: 0, ones: 1 } },
    { press: 'q' }, { frames: 10 }, { answer: '306' }, { frames: 70 }, { answer: '70' }, { frames: 70 }, { answer: '2' }, { frames: 70 }, { answer: '100' }, { frames: 70 },
    { expect: { score: 4 } }],
};

// --- 11. Tell the Time (grades 3-4) --------------------------------------------------------------

const CLOCK = { x: -95, y: 22, R: 120 };

function clockBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#b7e4ff', '#e9f7ff');
  // Wallpaper stripes.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let x = 0; x < w; x += 80) ctx.fillRect(x, 0, 36, h);
  const cx = PX(CLOCK.x);
  const cy = PY(CLOCK.y);
  const R = CLOCK.R * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.arc(cx + 10, cy + 14, R + 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8590c';
  ctx.beginPath(); ctx.arc(cx, cy, R + 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff9db';
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  // The two halves: minutes PAST the hour on the right, minutes TO the next hour on the left.
  ctx.fillStyle = 'rgba(77, 171, 247, 0.16)';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, -Math.PI / 2, Math.PI / 2); ctx.fill();
  ctx.fillStyle = 'rgba(240, 101, 149, 0.14)';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, Math.PI / 2, Math.PI * 1.5); ctx.fill();
  text(ctx, 'PAST', cx + R * 0.42, cy + R * 0.5, { font: FONT(22), fill: '#1c7ed6' });
  text(ctx, 'TO', cx - R * 0.42, cy + R * 0.5, { font: FONT(22), fill: '#c2255c' });
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
    const big = m % 5 === 0;
    const r0 = big ? R - 22 : R - 12;
    ctx.strokeStyle = '#1e2a3a';
    ctx.lineWidth = big ? 6 : 3;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * (R - 3), cy + Math.sin(a) * (R - 3)); ctx.stroke();
    if (big) {
      // The minute count, small, just outside the rim.
      text(ctx, String(m), cx + Math.cos(a) * (R + 11), cy + Math.sin(a) * (R + 11), { font: FONT(15, 600), fill: '#ffffff' });
    }
  }
  for (let n = 1; n <= 12; n++) {
    const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
    text(ctx, String(n), cx + Math.cos(a) * (R - 50), cy + Math.sin(a) * (R - 50), { font: FONT(40), fill: '#1e2a3a' });
  }
}

// A clock hand drawn pointing right from the middle of its picture, so "point in direction" aims it.
function clockHand(len, width, fill) {
  const L = len * 2;
  const Wd = width * 2;
  const cw = L * 2 + 24;
  const ch = Wd + 12;
  return paint(cw, ch, (ctx) => {
    const cx = cw / 2;
    const cy = ch / 2;
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#1e2a3a';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy - Wd / 2);
    ctx.lineTo(cx + L - Wd * 1.4, cy - Wd / 2);
    ctx.lineTo(cx + L, cy);
    ctx.lineTo(cx + L - Wd * 1.4, cy + Wd / 2);
    ctx.lineTo(cx - 20, cy + Wd / 2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  });
}

const HOUR_NAMES = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

const tellTheTime = {
  id: 'tell-the-time', title: 'Tell the Time', kind: 'Quiz', grades: [3, 4], subject: 'Math',
  blurb: 'Turn the hands of a big clock, read the time in numbers and in words, and race the clock with SPACE. Q for a time quiz.',
  learn: 'Reading an analogue clock: the long hand counts minutes (each number is 5 more), the short hand points to the hour and creeps toward the next number as the minutes pass. Times can be said as minutes PAST or minutes TO an hour, and elapsed time is counted on from a start time.',
  backdrops: [{ name: 'Clock Wall', paint: clockBackdrop }],
  variables: { t: 900, hour: 3, minute: 0, time: '3:00', ampm: 'p.m.', clock: '3:00 p.m.', running: 0, score: 0 },
  monitors: [['clock', 'normal', 300, 14]],
  sprites: [
    { name: 'HourHand', costumes: [['hand', clockHand(64, 9, '#1c7ed6')]], x: CLOCK.x, y: CLOCK.y, rotationStyle: 'all around' },
    { name: 'MinuteHand', costumes: [['hand', clockHand(100, 6, '#e03131')]], x: CLOCK.x, y: CLOCK.y, rotationStyle: 'all around' },
    { name: 'Pin', costumes: [['pin', circle(9, '#ffd43b', '#1e2a3a', 4)]], x: CLOCK.x, y: CLOCK.y },
    { name: 'Narrator', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: 178, y: -40, size: 52, variables: { next: 1, hourname: '', nextname: '', words: '' }, sounds: ['win', 'hit', 'tada', 'chime'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "t" to 900
    set "running" to 0
    set "score" to 0
    broadcast "tick"
    show caption "RIGHT/LEFT: 5 minutes on or back. UP/DOWN: one hour. SPACE starts or stops the clock. Q: time quiz."
    wait 2 seconds
    set "running" to 1
    wait until ((t) > 944)
    set "running" to 0
    broadcast "tick"

when flag clicked:
    forever:
        if ((running) = 1) then:
            change "t" by 1
            if ((t) > 1439) then:
                set "t" to 0
            broadcast "tick" and wait
        else:
            wait 0.05 seconds

when I receive "tick":
    set "minute" to ((t) mod 60)
    set "hour" to (("floor" of ((t) / 60)) mod 12)
    if ((hour) = 0) then:
        set "hour" to 12
    if ((t) < 720) then:
        set "ampm" to "a.m."
    else:
        set "ampm" to "p.m."
    if ((minute) < 10) then:
        set "time" to (join (join (hour) ":0") (minute))
    else:
        set "time" to (join (join (hour) ":") (minute))
    set "clock" to (join (join (time) " ") (ampm))
    broadcast "hands"
    broadcast "words"

when "right arrow" key pressed:
    change "t" by 5
    if ((t) > 1439) then:
        change "t" by -1440
    broadcast "tick"

when "left arrow" key pressed:
    change "t" by -5
    if ((t) < 0) then:
        change "t" by 1440
    broadcast "tick"

when "up arrow" key pressed:
    change "t" by 60
    if ((t) > 1439) then:
        change "t" by -1440
    broadcast "tick"

when "down arrow" key pressed:
    change "t" by -60
    if ((t) < 0) then:
        change "t" by 1440
    broadcast "tick"

when "space" key pressed:
    if ((running) = 0) then:
        set "running" to 1
    else:
        set "running" to 0
`,
    MinuteHand: `
when I receive "hands":
    point in direction ((minute) * 6)
`,
    HourHand: `
when I receive "hands":
    point in direction ((((hour) mod 12) * 30) + ((minute) / 2))
`,
    Pin: `
when flag clicked:
    go to "front" layer
`,
    Narrator: `
when flag clicked:
    switch costume to "talk"
    say "The LONG hand counts minutes. The SHORT hand shows the hour. Watch them move!" for 3 seconds

when I receive "words":
    set "next" to (((hour) mod 12) + 1)
${ind(ifCases('hour', HOUR_NAMES.slice(1).map((n, i) => [i + 1, `set "hourname" to "${n}"`])), 1)}
${ind(ifCases('next', HOUR_NAMES.slice(1).map((n, i) => [i + 1, `set "nextname" to "${n}"`])), 1)}
    if ((minute) = 0) then:
        set "words" to (join (hourname) " o'clock")
    if (((minute) > 0) and ((minute) < 30)) then:
        set "words" to (join (join (minute) " minutes past ") (hourname))
    if ((minute) > 30) then:
        set "words" to (join (join (60 - (minute)) " minutes to ") (nextname))
    if ((minute) = 1) then:
        set "words" to (join "1 minute past " (hourname))
    if ((minute) = 59) then:
        set "words" to (join "1 minute to " (nextname))
    if ((minute) = 15) then:
        set "words" to (join "quarter past " (hourname))
    if ((minute) = 30) then:
        set "words" to (join "half past " (hourname))
    if ((minute) = 45) then:
        set "words" to (join "quarter to " (nextname))
    if ((running) = 0) then:
        switch costume to "talk"
        say (join (join (time) " is ") (words))

when "q" key pressed:
    set "running" to 0
    set "score" to 0
    switch costume to "think"
    set "t" to 450
    broadcast "tick" and wait
    ask "What time does the clock show? Type it like 7:30" and wait
    if ((answer) = "7:30") then:
        change "score" by 1
        start sound "win"
        say "Yes! Half past seven: the long hand is on the 6 (30 minutes)." for 3 seconds
    else:
        start sound "hit"
        say "It's 7:30. The long hand on the 6 means 30 minutes." for 3 seconds
    set "t" to 855
    broadcast "tick" and wait
    ask "And now? Type it like 7:30" and wait
    if ((answer) = "2:15") then:
        change "score" by 1
        start sound "win"
        say "Right! Quarter past two." for 2 seconds
    else:
        start sound "hit"
        say "It's 2:15: the long hand on the 3 means 15 minutes past." for 3 seconds
    set "t" to 650
    broadcast "tick" and wait
    ask "And this one? (Count on by 5s with the long hand.)" and wait
    if ((answer) = "10:50") then:
        change "score" by 1
        start sound "win"
        say "Yes! 10:50 is 10 minutes to eleven." for 3 seconds
    else:
        start sound "hit"
        say "It's 10:50. The short hand is nearly at 11, so it is still 10 o'clock and something." for 3 seconds
    set "t" to 945
    broadcast "tick" and wait
    ask "It is 3:45. What time will it be 30 minutes later?" and wait
    if ((answer) = "4:15") then:
        change "score" by 1
        start sound "win"
        say "Yes! 15 minutes gets to 4:00, 15 more is 4:15." for 3 seconds
    else:
        start sound "hit"
        say "It's 4:15: 15 minutes to reach 4:00, then 15 more." for 3 seconds
    switch costume to "cheer0"
    start sound "tada"
    say (join (join "You scored " (score)) " out of 4!")
`,
  },
  picture: [[220]],
  check: [{ frames: 240 }, { expect: { t: 945, time: '3:45', ampm: 'p.m.' } }, { press: 'right arrow' }, { frames: 10 }, { expect: { time: '3:50' } },
    { press: 'up arrow' }, { frames: 10 }, { expect: { time: '4:50', t: 1010 } }, { press: 'left arrow' }, { frames: 10 }, { expect: { time: '4:45' } },
    { press: 'q' }, { frames: 10 }, { answer: '7:30' }, { frames: 100 }, { answer: '2:15' }, { frames: 70 }, { answer: '10:50' }, { frames: 100 }, { answer: '4:15' }, { frames: 100 },
    { expect: { score: 4, time: '3:45' } }],
};

// --- 12. The Corner Shop: Making Change (grades 3-4) ---------------------------------------------

// US coins, drawn roughly to scale with one another (a dime really is the smallest).
const COINS = [['Quarter', 25, 22, '#d5dbe3', '#8a96a8', -195], ['Dime', 10, 16, '#d5dbe3', '#8a96a8', -142], ['Nickel', 5, 19, '#c9ced6', '#7b8698', -97], ['Penny', 1, 17, '#e0925a', '#9a4f22', -55]];

function coinPicture(r, value, face, rim) {
  const R = r * 2;
  return paint(R * 2 + 8, R * 2 + 8, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2 - R * 0.35, h / 2 - R * 0.35, R * 0.1, w / 2, h / 2, R);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, face);
    g.addColorStop(1, rim);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(30,42,58,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, R - 6, 0, Math.PI * 2); ctx.stroke();
    text(ctx, `${value}¢`, w / 2, h / 2 + 2, { font: FONT(Math.round(R * 0.62)), fill: '#1e2a3a' });
  });
}

function shopBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#ffe8cc', '#ffd8a8');
  // Shelves of jars behind the counter.
  const jar = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#da77f2', '#ff922b'];
  for (const y of [60, 170]) {
    ctx.fillStyle = '#a0522d';
    ctx.fillRect(0, y + 70, w, 14);
    for (let i = 0; i < 16; i++) {
      const x = 30 + i * 60;
      ctx.fillStyle = jar[(i + y) % jar.length];
      ctx.beginPath(); ctx.roundRect(x, y + 18, 40, 52, 10); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(x + 6, y + 26, 8, 30);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 4, y + 10, 32, 10);
    }
  }
  // The counter.
  ctx.fillStyle = '#c0703a';
  ctx.fillRect(0, PY(-10), w, h - PY(-10));
  ctx.fillStyle = '#d9894f';
  ctx.fillRect(0, PY(-10), w, 18);
  // The change tray.
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath(); ctx.roundRect(PX(-40), PY(78), 400, 196, 20); ctx.fill();
  ctx.fillStyle = '#f8f0e3';
  ctx.beginPath(); ctx.roundRect(PX(-40) + 10, PY(78) + 10, 380, 176, 14); ctx.fill();
  text(ctx, 'CHANGE TRAY', PX(60), PY(86), { font: FONT(18), fill: '#7a4a22', stroke: '#ffe8cc', lw: 5 });
  // Coin names over the coin row.
  for (const [name, , , , , x] of COINS) text(ctx, name.toLowerCase(), PX(x), PY(-28), { font: FONT(17, 600), fill: '#fff4e6' });
}

const SHOP_ITEMS = [['cookie', '🍪', 63], ['apple', '🍎', 45], ['juice', '🧃', 85], ['pencil', '✏️', 28], ['balloon', '🎈', 39]];

const coinScript = (value) => `
when this sprite clicked:
    if ((isClone) = 0) then:
        if (((done) = 0) and ((coins) < 18)) then:
            set "tx" to (-15 + (((coins) mod 6) * 32))
            set "ty" to (55 - (("floor" of ((coins) / 6)) * 30))
            change "coins" by 1
            change "given" by ${value}
            start sound "coin"
            create clone of "myself"
            broadcast "gave"

when I start as a clone:
    set "isClone" to 1
    go to "front" layer
    glide 0.3 secs to x: (tx) y: (ty)

when I receive "clear tray":
    if ((isClone) = 1) then:
        delete this clone
`;

// "2 quarters, 1 dime": add one coin kind to the list, if there are any of it.
const fewest = (v, one, many) => `
if ((${v}) > 0) then:
    if (not ((list) = "")) then:
        set "list" to (join (list) ", ")
    if ((${v}) = 1) then:
        set "list" to (join (list) "1 ${one}")
    else:
        set "list" to (join (join (list) (${v})) " ${many}")`;

const makingChange = {
  id: 'making-change', title: 'The Corner Shop: Making Change', kind: 'Game', grades: [3, 4], subject: 'Math',
  blurb: 'Run the shop! Each customer pays with a dollar. Click coins into the tray to give back exactly the right change.',
  learn: 'Making change: a dollar is 100 cents, so the change is 100 minus the price. Count up from the price to 100, and use bigger coins first (quarters 25¢, dimes 10¢, nickels 5¢, pennies 1¢) to give the fewest coins.',
  backdrops: [{ name: 'Corner Shop', paint: shopBackdrop }],
  variables: { item: 0, price: 0, paid: 100, owed: 0, given: 0, coins: 0, solved: 0, done: 1 },
  monitors: [['price', 'normal', 8, 8], ['paid', 'normal', 8, 38], ['given', 'normal', 8, 68]],
  sprites: [
    { name: 'Item', costumes: SHOP_ITEMS.map(([n, e]) => [n, emoji(e, 100)]), x: -80, y: 112, size: 100 },
    { name: 'Bill', costumes: [['bill', paint(132, 64, (ctx) => {
      ctx.fillStyle = '#b2f2bb'; ctx.strokeStyle = '#2b8a3e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(3, 3, 126, 58, 8); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(66, 32, 20, 22, 0, 0, Math.PI * 2); ctx.stroke();
      text(ctx, '$1', 66, 34, { font: FONT(24), fill: '#2b8a3e' });
      text(ctx, '1', 18, 18, { font: FONT(16), fill: '#2b8a3e' }); text(ctx, '1', 114, 46, { font: FONT(16), fill: '#2b8a3e' });
    })]], x: -150, y: 30, direction: 80, sounds: ['whoosh'] },
    { name: 'Customer', lib: 'toon-riley', use: ['idle', 'walk0', 'walk1', 'walk2', 'walk3', 'cheer0'], x: -200, y: 30, size: 48 },
    ...COINS.map(([name, value, r, face, rim, x]) => ({ name, costumes: [[name.toLowerCase(), coinPicture(r, value, face, rim)]], x, y: -62, variables: { isClone: 0, tx: 0, ty: 0 }, sounds: ['coin'] })),
    { name: 'Clear', costumes: [['b', label('CLEAR TRAY', '#ff8787', '#1e2a3a', 20)]], x: 60, y: -40, sounds: ['whoosh'] },
    { name: 'Shopkeeper', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: 200, y: -45, size: 50, variables: { r: 0, q: 0, d: 0, n: 0, p: 0, list: '' }, sounds: ['tada', 'hit', 'win'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "item" to 0
    set "solved" to 0
    set "paid" to 100
    show caption "Each customer pays $1 (100¢). Click coins into the tray to give their change. Too much? CLEAR TRAY."
    broadcast "next customer"

when I receive "next customer":
    set "done" to 1
    change "item" by 1
    broadcast "clear tray"
    set "given" to 0
    set "coins" to 0
    if ((item) > ${SHOP_ITEMS.length}) then:
        broadcast "closing"
        stop "this script"
${ind(ifCases('item', SHOP_ITEMS.map(([, , p], i) => [i + 1, `set "price" to ${p}`])), 1)}
    set "owed" to ((paid) - (price))
    broadcast "new item" and wait
    set "done" to 0
`,
    Item: `
when I receive "new item":
${ind(ifCases('item', SHOP_ITEMS.map(([n], i) => [i + 1, `switch costume to "${n}"`])), 1)}
    set size to 30 %
    repeat 7:
        change size by 10
`,
    Bill: `
when I receive "new item":
    show
    go to x: -150 y: 30
    start sound "whoosh"
    glide 0.4 secs to x: 150 y: 112

when I receive "clear tray":
    hide
`,
    Customer: `
when I receive "new item":
    go to x: -250 y: 30
    repeat 8:
        next costume
        change x by 6
        wait 0.04 seconds
    switch costume to "idle"
`,
    ...Object.fromEntries(COINS.map(([name, value]) => [name, coinScript(value)])),
    Clear: `
when this sprite clicked:
    if ((done) = 0) then:
        start sound "whoosh"
        broadcast "clear tray"
        set "given" to 0
        set "coins" to 0
`,
    Shopkeeper: `
when I receive "new item":
    switch costume to "talk"
    say (join (join "That's " (price)) "¢ please. You gave me $1, which is 100¢. What change do I owe you?")

when I receive "gave":
    if ((given) = (owed)) then:
        set "done" to 1
        change "solved" by 1
        switch costume to "cheer0"
        start sound "tada"
        set "r" to (owed)
        set "q" to ("floor" of ((r) / 25))
        set "r" to ((r) mod 25)
        set "d" to ("floor" of ((r) / 10))
        set "r" to ((r) mod 10)
        set "n" to ("floor" of ((r) / 5))
        set "p" to ((r) mod 5)
        set "list" to ""
${ind(fewest('q', 'quarter', 'quarters'), 2)}
${ind(fewest('d', 'dime', 'dimes'), 2)}
${ind(fewest('n', 'nickel', 'nickels'), 2)}
${ind(fewest('p', 'penny', 'pennies'), 2)}
        say (join (join (join (join "Perfect! " (price)) "¢ + ") (owed)) (join "¢ = 100¢. The fewest coins: " (list))) for 4 seconds
        broadcast "next customer"
    else:
        if ((given) > (owed)) then:
            switch costume to "think"
            start sound "hit"
            say (join (join "That's " (given)) (join "¢, but I only owe " (join (owed) "¢. Click CLEAR TRAY and try again.")))
        else:
            switch costume to "talk"
            say (join (join "Count up from the price: " ((price) + (given))) "¢ so far. Keep going to 100¢!")

when I receive "closing":
    switch costume to "cheer0"
    start sound "win"
    say (join (join "You served " (solved)) " customers. Shop's closed. Thanks for the help!")
`,
  },
  picture: [[40]],
  check: [{ frames: 80 }, { expect: { price: 63, owed: 37 } }, { click: 'Quarter' }, { frames: 15 }, { click: 'Dime' }, { frames: 15 }, { click: 'Penny' }, { frames: 15 },
    { expect: { given: 36, solved: 0 } }, { click: 'Penny' }, { frames: 15 }, { expect: { given: 37, solved: 1 } }, { frames: 200 },
    { expect: { item: 2, owed: 55, given: 0 } }, { click: 'Quarter' }, { frames: 15 }, { click: 'Quarter' }, { frames: 15 }, { click: 'Nickel' }, { frames: 15 }, { expect: { solved: 2 } },
    { frames: 200 }, { expect: { item: 3, owed: 15 } }, { click: 'Quarter' }, { frames: 15 }, { expect: { given: 25, solved: 2 } },
    { click: 'Clear' }, { frames: 15 }, { expect: { given: 0 } }, { click: 'Dime' }, { frames: 15 }, { click: 'Nickel' }, { frames: 30 }, { expect: { solved: 3 } }],
};

// --- 13. Fence the Garden: Area and Perimeter (grades 3-5) ---------------------------------------

const AP = { x0: -222, y0: -80, U: 22, cols: 10, rows: 7 };

function apBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#a5e3ff', '#e7f8ff', 0, 300);
  ctx.fillStyle = '#8ce99a';
  ctx.fillRect(0, 280, w, h - 280);
  ctx.fillStyle = '#69db7c';
  ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(300, 200, 620, 290); ctx.quadraticCurveTo(820, 230, 960, 290); ctx.lineTo(960, 320); ctx.lineTo(0, 320); ctx.fill();
  // The plot of land, marked out in square feet.
  const L = PX(AP.x0);
  const T = PY(AP.y0 + AP.rows * AP.U);
  const S = AP.U * 2;
  ctx.fillStyle = '#c99a6b';
  ctx.fillRect(L, T, AP.cols * S, AP.rows * S);
  ctx.strokeStyle = 'rgba(90, 55, 25, 0.5)';
  ctx.lineWidth = 2;
  for (let c = 0; c <= AP.cols; c++) { ctx.beginPath(); ctx.moveTo(L + c * S, T); ctx.lineTo(L + c * S, T + AP.rows * S); ctx.stroke(); }
  for (let r = 0; r <= AP.rows; r++) { ctx.beginPath(); ctx.moveTo(L, T + r * S); ctx.lineTo(L + AP.cols * S, T + r * S); ctx.stroke(); }
  const f = FONT(18);
  for (let c = 1; c <= AP.cols; c++) text(ctx, String(c), L + (c - 0.5) * S, T - 14, { font: f, fill: '#1e4a2a', stroke: '#ffffff', lw: 4 });
  for (let r = 1; r <= AP.rows; r++) text(ctx, String(r), L + AP.cols * S + 14, T + AP.rows * S - (r - 0.5) * S, { font: f, fill: '#1e4a2a', stroke: '#ffffff', lw: 4 });
  text(ctx, 'each square is 1 square foot', PX(170), PY(165), { font: FONT(19, 600), fill: '#1e3a5a' });
}

function grassTile(flower) {
  const s = AP.U * 2;
  return paint(s, s, (ctx) => {
    ctx.fillStyle = '#40c057';
    ctx.fillRect(1, 1, s - 2, s - 2);
    ctx.fillStyle = '#69db7c';
    ctx.fillRect(4, 4, s - 8, 6);
    if (flower) {
      ctx.font = '24px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(flower, s / 2, s / 2 + 2);
    }
    ctx.strokeStyle = '#2b8a3e'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, s - 2, s - 2);
  });
}

// One fence piece, one foot long, lying along the side it is put on.
const fencePiece = paint(AP.U * 2 + 4, 20, (ctx) => {
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(0, 7, AP.U * 2 + 4, 6);
  ctx.fillStyle = '#f1e3c6';
  ctx.strokeStyle = '#6b4322';
  ctx.lineWidth = 2;
  for (const x of [3, AP.U - 2, AP.U * 2 - 7]) { ctx.beginPath(); ctx.roundRect(x, 1, 8, 18, 3); ctx.fill(); ctx.stroke(); }
});

const AP_SHAPES = [[9, 1], [8, 2], [7, 3], [6, 4], [5, 5]];

// An arrow key that changes one side, then starts again with a fresh garden.
const apKey = (key, v, test, by) => `
when "${key}" key pressed:
    if (${test}) then:
        change "${v}" by ${by}
        set "shape" to 0
        broadcast "build"
`;

const areaPerimeter = {
  id: 'fence-the-garden', title: 'Fence the Garden: Area and Perimeter', kind: 'Simulation', grades: [3, 5], subject: 'Math',
  blurb: 'Plant a rectangle of grass square by square, then walk a fence round it. Change its length and width and compare.',
  learn: 'Area is how many unit squares cover a shape (length × width); perimeter is the distance round its edge (add all four sides). Shapes with the same perimeter can have different areas, and a square holds the most.',
  backdrops: [{ name: 'Garden Plot', paint: apBackdrop }],
  variables: { length: 6, width: 4, area: 0, perimeter: 0, shape: 0, best: 0, score: 0 },
  monitors: [['length', 'normal', 268, 40], ['width', 'normal', 268, 70], ['area', 'normal', 268, 100], ['perimeter', 'normal', 268, 130]],
  sprites: [
    { name: 'Tile', costumes: [['grass', grassTile('')], ['daisy', grassTile('🌼')], ['clover', grassTile('🍀')], ['tulip', grassTile('🌷')]], visible: false, variables: { i: 0, j: 0 } },
    { name: 'Fence', costumes: [['piece', fencePiece]], visible: false, rotationStyle: 'all around', variables: { i: 0 }, sounds: ['knock'] },
    { name: 'Gardener', lib: 'toon-sam', use: ['idle', 'talk', 'cheer0', 'think'], x: 175, y: -45, size: 50, sounds: ['win', 'hit', 'tada'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "length" to 6
    set "width" to 4
    set "shape" to 0
    set "best" to 0
    set "score" to 0
    show caption "Arrow keys change the length and width. S tries shapes with the SAME perimeter. Q: quiz."
    broadcast "build"
${apKey('right arrow', 'length', '(length) < 10', 1)}${apKey('left arrow', 'length', '(length) > 1', -1)}${apKey('up arrow', 'width', '(width) < 7', 1)}${apKey('down arrow', 'width', '(width) > 1', -1)}
when "s" key pressed:
    change "shape" by 1
    if ((shape) > ${AP_SHAPES.length}) then:
        set "shape" to 1
${ind(ifCases('shape', AP_SHAPES.map(([l, w2], i) => [i + 1, `set "length" to ${l}\nset "width" to ${w2}`])), 1)}
    broadcast "build"
`,
    Tile: `
when I receive "build":
    erase all
    set "area" to 0
    set "perimeter" to 0
    show
    set "j" to 0
    repeat (width):
        set "i" to 0
        repeat (length):
            go to x: (${AP.x0 + AP.U / 2} + ((i) * ${AP.U})) y: (${AP.y0 + AP.U / 2} + ((j) * ${AP.U}))
            switch costume to "grass"
            repeat (((i) + ((j) * 3)) mod 4):
                next costume
            stamp
            change "area" by 1
            change "i" by 1
        change "j" by 1
    hide
    broadcast "fence"
`,
    Fence: `
when I receive "fence":
    show
    go to "front" layer
    point in direction 90
    set "i" to 0
    repeat (length):
        go to x: (${AP.x0 + AP.U / 2} + ((i) * ${AP.U})) y: ${AP.y0}
        stamp
        change "perimeter" by 1
        change "i" by 1
    point in direction 0
    set "i" to 0
    repeat (width):
        go to x: (${AP.x0} + ((length) * ${AP.U})) y: (${AP.y0 + AP.U / 2} + ((i) * ${AP.U}))
        stamp
        change "perimeter" by 1
        change "i" by 1
    point in direction -90
    set "i" to 0
    repeat (length):
        go to x: (${AP.x0 + AP.U / 2} + ((((length) - 1) - (i)) * ${AP.U})) y: (${AP.y0} + ((width) * ${AP.U}))
        stamp
        change "perimeter" by 1
        change "i" by 1
    point in direction 180
    set "i" to 0
    repeat (width):
        go to x: ${AP.x0} y: (${AP.y0 + AP.U / 2} + ((((width) - 1) - (i)) * ${AP.U}))
        stamp
        change "perimeter" by 1
        change "i" by 1
    start sound "knock"
    hide
    broadcast "measured"
`,
    Gardener: `
when I receive "build":
    switch costume to "think"
    say "Planting one square at a time..."

when I receive "measured":
    if ((shape) > 0) then:
        if ((area) > (best)) then:
            set "best" to (area)
        switch costume to "talk"
        say (join (join (join (join (join (join "Perimeter is still " (perimeter)) " feet, but the area is ") (area)) " square feet. Biggest so far: ") (best)) ". Press S again!")
        if ((area) = 25) then:
            switch costume to "cheer0"
            start sound "tada"
            say "The 5 × 5 SQUARE holds the most grass: 25 square feet, with the same 20 feet of fence!"
    else:
        switch costume to "talk"
        say (join (join (join (join (join (join (join (join "Area = " (length)) " × ") (width)) " = ") (area)) " square feet. Perimeter = ") (join (join (join (length) " + ") (width)) (join (join " + " (length)) (join " + " (width))))) (join " = " (join (perimeter) " feet of fence.")))

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "What is the AREA of a garden 4 feet wide and 6 feet long? (square feet)" and wait
    if ((answer) = 24) then:
        change "score" by 1
        start sound "win"
        say "Yes! 4 × 6 = 24 squares." for 2 seconds
    else:
        start sound "hit"
        say "It's 24: 4 rows of 6 squares is 4 × 6 = 24." for 3 seconds
    ask "How many feet of FENCE go round that 4 by 6 garden?" and wait
    if ((answer) = 20) then:
        change "score" by 1
        start sound "win"
        say "Right! 6 + 4 + 6 + 4 = 20 feet." for 2 seconds
    else:
        start sound "hit"
        say "It's 20: add all four sides, 6 + 4 + 6 + 4." for 3 seconds
    ask "A square garden has sides of 5 feet. What is its area?" and wait
    if ((answer) = 25) then:
        change "score" by 1
        start sound "win"
        say "Yes! 5 × 5 = 25 square feet." for 2 seconds
    else:
        start sound "hit"
        say "It's 25: 5 rows of 5 squares." for 3 seconds
    ask "A 3 by 8 garden has the same area (24). How much fence does it need?" and wait
    if ((answer) = 22) then:
        change "score" by 1
        start sound "win"
        say "Yes! 3 + 8 + 3 + 8 = 22 feet: same area, more fence." for 3 seconds
    else:
        start sound "hit"
        say "It's 22: 3 + 8 + 3 + 8. Same area as 4 by 6, but more fence!" for 3 seconds
    switch costume to "cheer0"
    start sound "tada"
    say (join (join "You scored " (score)) " out of 4!")
`,
  },
  picture: [[110]],
  check: [{ frames: 120 }, { expect: { area: 24, perimeter: 20 } }, { press: 'right arrow' }, { frames: 120 }, { expect: { length: 7, area: 28, perimeter: 22 } },
    { press: 's' }, { frames: 80 }, { expect: { length: 9, width: 1, area: 9, perimeter: 20 } },
    ...Array(4).fill(0).flatMap(() => [{ press: 's' }, { frames: 110 }]), { expect: { area: 25, perimeter: 20, best: 25 } },
    { press: 'q' }, { frames: 10 }, { answer: '24' }, { frames: 70 }, { answer: '20' }, { frames: 70 }, { answer: '25' }, { frames: 70 }, { answer: '22' }, { frames: 100 },
    { expect: { score: 4 } }],
};

// --- 14. Mean, Median, Mode (grades 6-8) ---------------------------------------------------------

const MM = { x0: -215, step: 25, line: -45, dot0: -32, dotStep: 14, max: 15 };
const MMX = (v) => MM.x0 + v * MM.step;
const MM_VALUES = Array.from({ length: MM.max + 1 }, (_, v) => v);
const MM_START = { 2: 1, 3: 2, 4: 3, 5: 1, 6: 1, 7: 1 };

function statsBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#f3e8ff', '#fff0f6');
  // Bookshelf stripes along the top.
  const spines = ['#ff8787', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#ffa94d', '#63e6be'];
  for (let i = 0; i < 48; i++) {
    const x = i * 20;
    ctx.fillStyle = spines[(i * 3) % spines.length];
    ctx.fillRect(x + 1, 0, 18, 26 + ((i * 7) % 3) * 6);
  }
  ctx.fillStyle = '#8d5a2b';
  ctx.fillRect(0, 44, w, 8);
  text(ctx, 'Books each student read this summer', PX(-60), PY(150), { font: FONT(26), fill: '#5f3dc4' });
  text(ctx, '(a made-up class: one dot is one student)', PX(-60), PY(132), { font: FONT(18, 600), fill: '#7950f2' });
  // The number line.
  const y = PY(MM.line);
  ctx.strokeStyle = '#1e2a3a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(PX(MMX(0) - 12), y); ctx.lineTo(PX(MMX(MM.max) + 12), y); ctx.stroke();
  for (const v of MM_VALUES) {
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(PX(MMX(v)), y); ctx.lineTo(PX(MMX(v)), y + 12); ctx.stroke();
    text(ctx, String(v), PX(MMX(v)), y + 30, { font: FONT(20), fill: '#1e2a3a' });
  }
  text(ctx, 'books', PX(MMX(MM.max) + 30), y + 30, { font: FONT(16, 600), fill: '#5a6a80' });
}

// A pointer with a word on it: points UP (a balance point under the line) or DOWN (from above).
function marker(word, fill, up) {
  return paint(110, 76, (ctx) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#1e2a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (up) { ctx.moveTo(55, 3); ctx.lineTo(73, 30); ctx.lineTo(37, 30); } else { ctx.moveTo(55, 73); ctx.lineTo(73, 46); ctx.lineTo(37, 46); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    text(ctx, word, 55, up ? 52 : 24, { font: FONT(22), fill: fill, stroke: '#ffffff', lw: 5 });
  });
}

const mmLookup = (v, into) => ifCases(v, MM_VALUES.map((x) => [x, `set "${into}" to (c${x})`]));

const meanMedianMode = {
  id: 'mean-median-mode', title: 'Mean, Median, Mode', kind: 'Simulation', grades: [6, 8], subject: 'Math',
  blurb: 'A dot plot of how many books a class read. Add and remove dots, drop in an outlier, and watch the mean and median move.',
  learn: 'Three ways to describe the middle of a data set: the mean (add them up and share equally; the balance point), the median (the middle value when sorted) and the mode (the most common). An outlier drags the mean a long way but hardly moves the median.',
  backdrops: [{ name: 'Reading Survey', paint: statsBackdrop }],
  variables: {
    ...Object.fromEntries(MM_VALUES.map((v) => [`c${v}`, 0])),
    n: 0, sum: 0, mean: 0, median: 0, mode: '', range: 0, cursor: 5, cc: 0, cv: 0, v: 0, cum: 0,
    k1: 0, k2: 0, m1: 0, m2: 0, lo: 0, hi: 0, best: 0, oldmean: 0, oldmedian: 0, score: 0,
  },
  monitors: [['n', 'normal', 336, 8], ['mean', 'normal', 336, 36], ['median', 'normal', 336, 64], ['mode', 'normal', 336, 92], ['range', 'normal', 336, 120]],
  sprites: [
    { name: 'Cursor', costumes: [['band', rect(30, 300, '#ffe066', null, 0, 12)]], x: MMX(5), y: 30 },
    { name: 'Dot', costumes: [['dot', circle(12, '#4dabf7', '#1e2a3a', 3)]], visible: false, variables: { dv: 0, cnt: 0, j: 0 } },
    { name: 'MeanMarker', costumes: [['mean', marker('mean', '#e64980', true)]], x: MMX(4), y: -78 },
    { name: 'MedianMarker', costumes: [['median', marker('median', '#f76707', false)]], x: MMX(4), y: 104 },
    { name: 'Teacher', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: 214, y: -22, size: 40, sounds: ['win', 'hit', 'tada', 'pop', 'boing'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "cursor" to 5
    set "score" to 0
    broadcast "class data" and wait
    show caption "LEFT/RIGHT move the yellow column. SPACE adds a student there, X removes one. O adds an outlier, R resets."
    wait 6 seconds
    set "oldmean" to (mean)
    set "oldmedian" to (median)
    broadcast "outlier"

when I receive "class data":
${ind(MM_VALUES.map((v) => `set "c${v}" to ${MM_START[v] || 0}`).join('\n'), 1)}
    set "n" to ${Object.values(MM_START).reduce((a, b) => a + b, 0)}
    set "sum" to ${Object.entries(MM_START).reduce((a, [v, c]) => a + v * c, 0)}
    broadcast "stats" and wait

when I receive "outlier":
    change "c${MM.max}" by 1
    change "n" by 1
    change "sum" by ${MM.max}
    broadcast "stats" and wait
    if ((median) = (oldmedian)) then:
        show caption (join (join (join (join (join "One student read ${MM.max} books! The mean jumped from " (oldmean)) " to ") (mean)) ", but the median stayed at ") (join (median) "."))
    else:
        show caption (join (join (join (join (join (join (join "One student read ${MM.max} books! The mean jumped from " (oldmean)) " to ") (mean)) ", but the median only moved from ") (oldmedian)) " to ") (join (median) "."))

when I receive "stats":
    set "k1" to ("floor" of (((n) + 1) / 2))
    set "k2" to (("floor" of ((n) / 2)) + 1)
    set "cum" to 0
    set "m1" to -1
    set "m2" to -1
    set "lo" to -1
    set "hi" to 0
    set "best" to 0
    set "mode" to ""
    set "v" to 0
    repeat ${MM_VALUES.length}:
${ind(mmLookup('v', 'cv'), 2)}
        if ((cv) > 0) then:
            if ((lo) = -1) then:
                set "lo" to (v)
            set "hi" to (v)
        change "cum" by (cv)
        if (((m1) = -1) and (not ((cum) < (k1)))) then:
            set "m1" to (v)
        if (((m2) = -1) and (not ((cum) < (k2)))) then:
            set "m2" to (v)
        if ((cv) > (best)) then:
            set "best" to (cv)
            set "mode" to (v)
        else:
            if (((cv) = (best)) and ((best) > 0)) then:
                set "mode" to (join (join (mode) " and ") (v))
        change "v" by 1
    set "median" to (((m1) + (m2)) / 2)
    set "mean" to ((round (((sum) / (n)) * 10)) / 10)
    set "range" to ((hi) - (lo))
    broadcast "draw dots" and wait

when "right arrow" key pressed:
    if ((cursor) < ${MM.max}) then:
        change "cursor" by 1

when "left arrow" key pressed:
    if ((cursor) > 0) then:
        change "cursor" by -1

when "space" key pressed:
${ind(mmLookup('cursor', 'cc'), 1)}
    if ((cc) < 9) then:
${ind(ifCases('cursor', MM_VALUES.map((v) => [v, `change "c${v}" by 1`])), 2)}
        change "n" by 1
        change "sum" by (cursor)
        broadcast "stats"

when "x" key pressed:
${ind(mmLookup('cursor', 'cc'), 1)}
    if (((cc) > 0) and ((n) > 1)) then:
${ind(ifCases('cursor', MM_VALUES.map((v) => [v, `change "c${v}" by -1`])), 2)}
        change "n" by -1
        change "sum" by (0 - (cursor))
        broadcast "stats"

when "o" key pressed:
    set "oldmean" to (mean)
    set "oldmedian" to (median)
    broadcast "outlier"

when "r" key pressed:
    hide caption
    broadcast "class data"
`,
    Cursor: `
when flag clicked:
    set "ghost" effect to 72
    go to "back" layer
    forever:
        set x to (${MM.x0} + ((cursor) * ${MM.step}))
`,
    Dot: `
when I receive "draw dots":
    erase all
    show
    set "dv" to 0
    repeat ${MM_VALUES.length}:
${ind(mmLookup('dv', 'cnt'), 2)}
        set "j" to 0
        set "color" effect to ((dv) * 11)
        repeat (cnt):
            go to x: (${MM.x0} + ((dv) * ${MM.step})) y: (${MM.dot0} + ((j) * ${MM.dotStep}))
            stamp
            change "j" by 1
        change "dv" by 1
    hide
    broadcast "markers"
`,
    MeanMarker: `
when I receive "markers":
    go to "front" layer
    glide 0.5 secs to x: (${MM.x0} + ((mean) * ${MM.step})) y: -78
`,
    MedianMarker: `
when I receive "markers":
    go to "front" layer
    glide 0.5 secs to x: (${MM.x0} + ((median) * ${MM.step})) y: 104
`,
    Teacher: `
when I receive "markers":
    switch costume to "talk"
    start sound "pop"
    say (join (join (join (join (join (join (join (join "Mean = " (sum)) " ÷ ") (n)) " ≈ ") (mean)) (join ". Median (middle) = " (median))) (join ". Mode (most common) = " (mode))) ".")

when I receive "outlier":
    switch costume to "think"
    start sound "boing"

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "What is the MEAN of 2, 4 and 9?" and wait
    if ((answer) = 5) then:
        change "score" by 1
        start sound "win"
        say "Yes! 2 + 4 + 9 = 15, and 15 ÷ 3 = 5." for 2 seconds
    else:
        start sound "hit"
        say "It's 5: add them (15) and share between 3 (15 ÷ 3)." for 3 seconds
    ask "What is the MEDIAN of 1, 3, 3, 8, 10?" and wait
    if ((answer) = 3) then:
        change "score" by 1
        start sound "win"
        say "Right! The middle of the 5 values is the 3rd: 3." for 2 seconds
    else:
        start sound "hit"
        say "It's 3: sorted, the middle (3rd) value is 3." for 3 seconds
    ask "What is the MEDIAN of 2, 4, 6, 10? (Two middle values!)" and wait
    if ((answer) = 5) then:
        change "score" by 1
        start sound "win"
        say "Yes! Halfway between the two middle values, 4 and 6, is 5." for 3 seconds
    else:
        start sound "hit"
        say "It's 5: with an even count, take the mean of the two middle values, 4 and 6." for 3 seconds
    ask "Add an outlier. Which moves MORE: the mean or the median?" and wait
    if ((answer) = "mean") then:
        change "score" by 1
        start sound "win"
        say "Yes! Every value counts in the mean, however far out it is." for 3 seconds
    else:
        start sound "hit"
        say "The MEAN: the median only cares which value is in the middle." for 3 seconds
    switch costume to "cheer0"
    start sound "tada"
    say (join (join "You scored " (score)) " out of 4!")
`,
  },
  picture: [[330]],
  check: [{ frames: 100 }, { expect: { n: 9, sum: 38, mean: 4.2, median: 4, mode: 4, range: 5 } },
    { frames: 220 }, { expect: { n: 10, mean: 5.3, median: 4, range: 13 } },
    { press: 'space' }, { frames: 70 }, { press: 'space' }, { frames: 70 }, { expect: { n: 12, mean: 5.3, median: 4.5, mode: '4 and 5' } },
    { press: 'x' }, { frames: 70 }, { expect: { n: 11, median: 4, mode: 4 } },
    { press: 'left arrow' }, { frames: 5 }, { expect: { cursor: 4 } },
    { press: 'q' }, { frames: 10 }, { answer: '5' }, { frames: 70 }, { answer: '3' }, { frames: 70 }, { answer: '5' }, { frames: 100 }, { answer: 'mean' }, { frames: 100 },
    { expect: { score: 4 } }],
};

// --- 15. Roll Out Pi (grades 6-7) ----------------------------------------------------------------

const PI = { ground: -40, x0: -220, U: 20 };

function piBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#74c0fc', '#d0ebff', 0, PY(PI.ground));
  // Distant hills and a road.
  ctx.fillStyle = '#8ce99a';
  ctx.beginPath(); ctx.moveTo(0, 470); ctx.quadraticCurveTo(240, 360, 520, 450); ctx.quadraticCurveTo(760, 380, 960, 440); ctx.lineTo(960, PY(PI.ground)); ctx.lineTo(0, PY(PI.ground)); ctx.fill();
  ctx.fillStyle = '#495057';
  ctx.fillRect(0, PY(PI.ground), w, h - PY(PI.ground));
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(0, PY(PI.ground), w, 6);
  // A ruler along the road, one mark per unit, numbered from where the wheel starts.
  for (let u = 0; u <= 22; u++) {
    const x = PX(PI.x0 + u * PI.U);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, PY(PI.ground)); ctx.lineTo(x, PY(PI.ground) + 14); ctx.stroke();
    text(ctx, String(u), x, PY(PI.ground) + 50, { font: FONT(17), fill: '#ffffff' });
  }
  text(ctx, 'units', PX(PI.x0 + 22 * PI.U) - 6, PY(PI.ground) + 70, { font: FONT(14, 600), fill: '#dee2e6', align: 'right' });
}

// A wheel 100 steps across at size 100, with a red mark on its rim at the bottom.
const wheelPicture = paint(208, 208, (ctx) => {
  const c = 104;
  ctx.fillStyle = '#343a40';
  ctx.beginPath(); ctx.arc(c, c, 100, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath(); ctx.arc(c, c, 78, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f08c00';
  ctx.lineWidth = 8;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + Math.cos(a) * 76, c + Math.sin(a) * 76); ctx.stroke();
  }
  ctx.fillStyle = '#e8590c';
  ctx.beginPath(); ctx.arc(c, c, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff2d55';
  ctx.beginPath(); ctx.arc(c, c + 90, 12, 0, Math.PI * 2); ctx.fill();
});

// One diameter's length (100 steps at size 100), to lay along the track.
const diameterStick = paint(204, 20, (ctx) => {
  ctx.fillStyle = '#ff2d55';
  ctx.strokeStyle = '#1e2a3a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(3, 4, 198, 12, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(98, 6, 8, 8);
});

const rollOutPi = {
  id: 'roll-out-pi', title: 'Roll Out Pi', kind: 'Animation', grades: [6, 7], subject: 'Math',
  blurb: 'Roll a wheel exactly one turn and measure its track. Lay the diameter along it: just over 3 fit, for every wheel. That is pi!',
  learn: 'The circumference of any circle is about 3.14 times its diameter, and that number is pi (π): C = π × d. The area of a circle is π × r × r. The red dot on the rim traces a curve called a cycloid.',
  backdrops: [{ name: 'Test Road', paint: piBackdrop }],
  variables: { d: 3, r: 30, side: 0, turned: 0, rolled: 0, rolling: 0, C: 0, ratio: 0, area: 0, sticks: 0, score: 0 },
  monitors: [['d', 'normal', 8, 8], ['C', 'normal', 8, 36], ['ratio', 'normal', 8, 64]],
  sprites: [
    { name: 'Stick', costumes: [['d', diameterStick]], visible: false, sounds: ['pop'] },
    { name: 'Tape', costumes: [['dot', circle(2, '#fcc419', null)]], visible: false },
    { name: 'Wheel', costumes: [['wheel', wheelPicture]], x: PI.x0, y: PI.ground + 30, size: 60, rotationStyle: 'all around', sounds: ['whoosh'] },
    { name: 'Mark', costumes: [['dot', circle(6, '#ff2d55', '#1e2a3a', 2)]], x: PI.x0, y: PI.ground },
    { name: 'Narrator', lib: 'toon-zed', use: ['idle', 'talk', 'cheer0', 'think'], x: 200, y: 40, size: 42, sounds: ['win', 'hit', 'tada'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "d" to 3
    set "score" to 0
    show caption "UP/DOWN change the wheel's diameter d, SPACE rolls it again. It rolls exactly ONE turn. Q: quiz."
    broadcast "roll"

when "up arrow" key pressed:
    if (((d) < 5) and ((rolling) = 0)) then:
        change "d" by 1
        broadcast "roll"

when "down arrow" key pressed:
    if (((d) > 1) and ((rolling) = 0)) then:
        change "d" by -1
        broadcast "roll"

when "space" key pressed:
    if ((rolling) = 0) then:
        broadcast "roll"
`,
    Wheel: `
when I receive "roll":
    erase all
    set "r" to (((d) * ${PI.U}) / 2)
    set size to ((d) * ${PI.U}) %
    point in direction 90
    go to x: ${PI.x0} y: (${PI.ground} + (r))
    set "turned" to 0
    set "rolled" to 0
    set "side" to ((2 * (r)) * ("sin" of 1))
    set "rolling" to 1
    broadcast "trace"
    start sound "whoosh"
    repeat 90:
        change x by (side)
        turn right 2 degrees
        change x by (side)
        turn right 2 degrees
        change "turned" by 4
        change "rolled" by (2 * (side))
    set "rolling" to 0
    set "C" to ((round (((rolled) / ${PI.U}) * 100)) / 100)
    set "ratio" to ((round ((((rolled) / ${PI.U}) / (d)) * 100)) / 100)
    set "area" to ((round (((((rolled) / ${PI.U}) / (d)) * (((d) / 2) * ((d) / 2))) * 100)) / 100)
    broadcast "measure"
`,
    Tape: `
when I receive "trace":
    set pen color to "#fcc419"
    set pen size to 7
    pen up
    go to x: ${PI.x0} y: ${PI.ground}
    pen down
    repeat until ((rolling) = 0):
        go to x: ("x position" of "Wheel") y: ${PI.ground}
    go to x: ("x position" of "Wheel") y: ${PI.ground}
    pen up
`,
    Mark: `
when I receive "trace":
    set pen color to "#ff2d55"
    set pen size to 3
    pen up
    go to x: ${PI.x0} y: ${PI.ground}
    go to "front" layer
    pen down
    repeat until ((rolling) = 0):
        go to x: (("x position" of "Wheel") - ((r) * ("sin" of (turned)))) y: ((${PI.ground} + (r)) - ((r) * ("cos" of (turned))))
    go to x: (("x position" of "Wheel") - ((r) * ("sin" of (turned)))) y: ((${PI.ground} + (r)) - ((r) * ("cos" of (turned))))
    pen up
`,
    Stick: `
when I receive "measure":
    set size to ((d) * ${PI.U}) %
    set "sticks" to 0
    repeat 3:
        go to x: (${PI.x0} + ((((sticks) + 0.5) * (d)) * ${PI.U})) y: ${PI.ground - 14}
        set "color" effect to ((sticks) * 35)
        show
        stamp
        hide
        start sound "pop"
        broadcast "count sticks"
        wait 0.5 seconds
        change "sticks" by 1
    broadcast "explain"
`,
    Narrator: `
when I receive "roll":
    switch costume to "think"
    say "One full turn..."

when I receive "count sticks":
    switch costume to "talk"
    say (join (join "Diameter " ((sticks) + 1)) "...")

when I receive "explain":
    switch costume to "cheer0"
    say (join (join (join (join (join (join "The track is " (C)) " units. That's 3 diameters and a bit more: C ÷ d = ") (ratio)) ". That's pi (π)! Area = π × r × r ≈ ") (area)) " square units.")
    show caption "Every wheel: the track is about 3.14 diameters. The red dot drew a curve called a cycloid."

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "A wheel is 10 units across. About how far does ONE turn roll it? (1 decimal place)" and wait
    if (((answer) > 31.35) and ((answer) < 31.45)) then:
        change "score" by 1
        start sound "win"
        say "Yes! C = π × d ≈ 3.14 × 10 = 31.4 units." for 3 seconds
    else:
        start sound "hit"
        say "It's about 31.4: C = π × d ≈ 3.14 × 10." for 3 seconds
    ask "C ÷ d is the same for every circle. What is it, to 2 decimal places?" and wait
    if ((answer) = 3.14) then:
        change "score" by 1
        start sound "win"
        say "Right! That's pi, about 3.14." for 2 seconds
    else:
        start sound "hit"
        say "It's 3.14, the number called pi (π)." for 3 seconds
    ask "A circle has a radius of 3. What is its area, to the nearest whole number?" and wait
    if ((answer) = 28) then:
        change "score" by 1
        start sound "win"
        say "Yes! π × 3 × 3 ≈ 3.14 × 9 = 28.26, about 28." for 3 seconds
    else:
        start sound "hit"
        say "It's about 28: π × r × r = 3.14 × 3 × 3 ≈ 28.26." for 3 seconds
    switch costume to "cheer0"
    start sound "tada"
    say (join (join "You scored " (score)) " out of 3!")
`,
  },
  picture: [[200]],
  check: [{ frames: 200 }, { expect: { ratio: 3.14, C: 9.42, area: 7.07, rolling: 0 } },
    { press: 'up arrow' }, { frames: 200 }, { expect: { d: 4, ratio: 3.14, area: 12.57 } },
    ...Array(3).fill(0).flatMap(() => [{ press: 'down arrow' }, { frames: 200 }]), { expect: { d: 1, ratio: 3.14, C: 3.14 } },
    { press: 'q' }, { frames: 10 }, { answer: '31.4' }, { frames: 100 }, { answer: '3.14' }, { frames: 70 }, { answer: '28' }, { frames: 100 },
    { expect: { score: 3 } }],
};

// --- 16. Balance the Scale: Solving Equations (grades 6-8) ---------------------------------------

const BAL = { pivotY: 30, arm: 120 };
const BAL_MISSIONS = [[1, 5, 8, 3], [2, 3, 11, 4], [3, 1, 16, 5], [4, 2, 10, 2]];

function balanceBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#d3f9d8', '#fff9db');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc((i * 211) % w, (i * 131) % h, 26 + (i % 3) * 10, 0, Math.PI * 2); ctx.fill(); }
  // The stand.
  const px = PX(0);
  ctx.fillStyle = '#868e96';
  ctx.beginPath(); ctx.moveTo(px - 14, PY(BAL.pivotY)); ctx.lineTo(px + 14, PY(BAL.pivotY)); ctx.lineTo(px + 26, PY(-82)); ctx.lineTo(px - 26, PY(-82)); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#495057';
  ctx.beginPath(); ctx.roundRect(px - 90, PY(-82), 180, 30, 10); ctx.fill();
  ctx.strokeStyle = '#1e2a3a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px - 14, PY(BAL.pivotY)); ctx.lineTo(px - 26, PY(-82)); ctx.moveTo(px + 14, PY(BAL.pivotY)); ctx.lineTo(px + 26, PY(-82)); ctx.stroke();
}

const beamPicture = paint(2 * BAL.arm * 2 + 24, 28, (ctx, w) => {
  ctx.fillStyle = '#e67700';
  ctx.strokeStyle = '#1e2a3a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(6, 6, w - 12, 16, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath(); ctx.arc(w / 2, 14, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
});

// A pan: a hook at the top (the sprite's middle is 30 steps below the hook) and a plate at the bottom.
const panPicture = paint(284, 128, (ctx) => {
  ctx.strokeStyle = '#495057';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(142, 4); ctx.lineTo(16, 106); ctx.moveTo(142, 4); ctx.lineTo(268, 106); ctx.stroke();
  ctx.fillStyle = '#adb5bd';
  ctx.strokeStyle = '#1e2a3a';
  ctx.beginPath(); ctx.ellipse(142, 110, 136, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1e2a3a';
  ctx.beginPath(); ctx.arc(142, 5, 5, 0, Math.PI * 2); ctx.fill();
});

const bagPicture = paint(56, 68, (ctx) => {
  ctx.fillStyle = '#b197fc';
  ctx.strokeStyle = '#1e2a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(20, 16); ctx.quadraticCurveTo(2, 40, 8, 60); ctx.quadraticCurveTo(28, 68, 48, 60); ctx.quadraticCurveTo(54, 40, 36, 16); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7048e8';
  ctx.beginPath(); ctx.roundRect(16, 8, 24, 10, 4); ctx.fill(); ctx.stroke();
  text(ctx, 'x', 28, 42, { font: 'italic 700 30px Georgia, serif', fill: '#ffffff' });
});

const blockPicture = paint(28, 28, (ctx) => {
  ctx.fillStyle = '#ffd43b';
  ctx.strokeStyle = '#1e2a3a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(2, 2, 24, 24, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff3bf';
  ctx.fillRect(6, 6, 12, 4);
});

const balanceScale = {
  id: 'balance-the-scale', title: 'Balance the Scale: Solving Equations', kind: 'Game', grades: [6, 8], subject: 'Math',
  blurb: 'Mystery bags and blocks on a balance. Keep it level while you take blocks away and split it into groups, and find x.',
  learn: 'An equation is a balance: both sides weigh the same. To solve 3x + 1 = 16, do the same thing to both sides: take 1 from each (3x = 15), then split each side into 3 equal groups (x = 5). Doing it to one side only tips the scale.',
  backdrops: [{ name: 'Balance', paint: balanceBackdrop }],
  variables: { mission: 0, a: 1, b: 0, c: 0, xval: 1, solved: 0, tilt: 0, target: 0, bias: 0, equation: '', busy: 1, groups: 0 },
  monitors: [['equation', 'normal', 196, 10]],
  sprites: [
    { name: 'Beam', costumes: [['beam', beamPicture]], x: 0, y: BAL.pivotY, rotationStyle: 'all around' },
    { name: 'LeftPan', costumes: [['pan', panPicture]], x: -BAL.arm, y: BAL.pivotY - 30 },
    { name: 'RightPan', costumes: [['pan', panPicture]], x: BAL.arm, y: BAL.pivotY - 30 },
    { name: 'Thing', costumes: [['bag', bagPicture], ['block', blockPicture]], visible: false, variables: { kind: 0, slot: 0, leaving: 0, isClone: 0, ly: 0 } },
    { name: 'TakeEach', costumes: [['b', label('TAKE 1 FROM EACH SIDE', '#69db7c', '#1e2a3a', 20)]], x: -125, y: 160, sounds: ['pop'] },
    { name: 'Split', costumes: [['b', label('SPLIT INTO EQUAL GROUPS', '#74c0fc', '#1e2a3a', 20)]], x: -125, y: 131, sounds: ['magic'] },
    { name: 'LeftOnly', costumes: [['b', label('TAKE 1 FROM LEFT ONLY', '#ffa8a8', '#1e2a3a', 18)]], x: -125, y: 102, sounds: ['boing'] },
    { name: 'Teacher', lib: 'toon-robo', use: ['idle', 'talk', 'cheer0', 'think'], x: 214, y: 58, size: 38, sounds: ['win', 'hit', 'tada'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "mission" to 0
    set "solved" to 0
    set "bias" to 0
    set "tilt" to 0
    show caption "Each bag holds the same mystery number x of blocks. Keep the scale level and get ONE bag on its own."
    broadcast "next mission"

when I receive "equation":
    if ((a) = 1) then:
        set "equation" to "x"
    else:
        set "equation" to (join (a) "x")
    if ((b) > 0) then:
        set "equation" to (join (join (equation) " + ") (b))
    set "equation" to (join (join (equation) " = ") (c))

when I receive "take each":
    if ((b) > 0) then:
        change "b" by -1
        change "c" by -1
        broadcast "update"
        broadcast "equation"
        broadcast "took"
        broadcast "check"
    else:
        broadcast "no blocks"

when I receive "split":
    if (((b) = 0) and ((a) > 1)) then:
        set "groups" to (a)
        set "c" to ((c) / (a))
        set "a" to 1
        broadcast "update"
        broadcast "equation"
        broadcast "did split"
        broadcast "check"
    else:
        broadcast "cannot split"

when I receive "left only":
    if (((b) > 0) and ((bias) = 0)) then:
        set "bias" to 1
        broadcast "tipped"
        wait 2.5 seconds
        set "bias" to 0

when I receive "check":
    if (((a) = 1) and ((b) = 0)) then:
        set "busy" to 1
        change "solved" by 1
        broadcast "solved"

when "down arrow" key pressed:
    if ((busy) = 0) then:
        broadcast "take each"

when "d" key pressed:
    if ((busy) = 0) then:
        broadcast "split"

when "l" key pressed:
    if ((busy) = 0) then:
        broadcast "left only"
`,
    Beam: `
when flag clicked:
    go to "back" layer
    forever:
        set "target" to (((c) - ((((a) * (xval)) + (b)) - (bias))) * 4)
        if ((target) > 14) then:
            set "target" to 14
        if ((target) < -14) then:
            set "target" to -14
        change "tilt" by (((target) - (tilt)) / 5)
        point in direction (90 + (tilt))
`,
    LeftPan: `
when flag clicked:
    forever:
        go to x: (${-BAL.arm} * ("cos" of (tilt))) y: ((${BAL.pivotY} + (${BAL.arm} * ("sin" of (tilt)))) - 30)
`,
    RightPan: `
when flag clicked:
    forever:
        go to x: (${BAL.arm} * ("cos" of (tilt))) y: ((${BAL.pivotY} - (${BAL.arm} * ("sin" of (tilt)))) - 30)
`,
    Thing: `
when I receive "fill":
    broadcast "empty" and wait
    set "leaving" to 0
    set "kind" to 1
    set "slot" to 0
    repeat (a):
        create clone of "myself"
        change "slot" by 1
    set "kind" to 2
    set "slot" to 0
    repeat (b):
        create clone of "myself"
        change "slot" by 1
    set "kind" to 3
    set "slot" to 0
    repeat (c):
        create clone of "myself"
        change "slot" by 1

when I receive "empty":
    if ((isClone) = 1) then:
        delete this clone

when I start as a clone:
    set "isClone" to 1
    if ((kind) = 1) then:
        switch costume to "bag"
    else:
        switch costume to "block"
        go to "front" layer
    show
    forever:
        if ((leaving) = 0) then:
            if ((kind) = 3) then:
                set "ly" to (((${BAL.pivotY} - (${BAL.arm} * ("sin" of (tilt)))) - 51) + 7)
                go to x: (${BAL.arm} + ((((slot) mod 8) - 3.5) * 14)) y: ((ly) + (("floor" of ((slot) / 8)) * 14))
            else:
                set "ly" to (((${BAL.pivotY} + (${BAL.arm} * ("sin" of (tilt)))) - 51) + 7)
                if ((kind) = 1) then:
                    go to x: (${-BAL.arm} + (((slot) - (((a) - 1) / 2)) * 28)) y: ((ly) + 16)
                else:
                    go to x: (${-BAL.arm} + ((((slot) mod 8) - 3.5) * 14)) y: (ly)
                    if ((slot) < ((b) - (bias))) then:
                        show
                    else:
                        hide

when I receive "update":
    if ((isClone) = 1) then:
        if ((((kind) = 1) and ((slot) > ((a) - 1))) or ((((kind) = 2) and ((slot) > ((b) - 1))) or (((kind) = 3) and ((slot) > ((c) - 1))))) then:
            set "leaving" to 1
            glide 0.5 secs to x: (x position) y: 175
            delete this clone

when I receive "solved":
    if (((isClone) = 1) and ((kind) = 1)) then:
        say (join "x = " (xval)) for 3 seconds
`,
    TakeEach: `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "pop"
        broadcast "take each"
`,
    Split: `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "magic"
        broadcast "split"
`,
    LeftOnly: `
when this sprite clicked:
    if ((busy) = 0) then:
        start sound "boing"
        broadcast "left only"
`,
    Teacher: `
when I receive "next mission":
    set "busy" to 1
    change "mission" by 1
    if ((mission) > ${BAL_MISSIONS.length}) then:
        switch costume to "cheer0"
        start sound "tada"
        say "All four solved! Same thing to BOTH sides, every time: that's how you solve any equation."
        stop "this script"
${ind(ifCases('mission', BAL_MISSIONS.map(([a, b, c, x], i) => [i + 1, `set "a" to ${a}\nset "b" to ${b}\nset "c" to ${c}\nset "xval" to ${x}`])), 1)}
    broadcast "fill" and wait
    broadcast "equation" and wait
    switch costume to "talk"
    say (join (join "Mission " (mission)) (join ": " (join (equation) ". What is x?")))
    set "busy" to 0

when I receive "took":
    switch costume to "talk"
    say (join "1 block off EACH side, so it stays level: " (equation))

when I receive "no blocks":
    switch costume to "think"
    say "No loose blocks left on the bag side. Try SPLIT INTO EQUAL GROUPS." for 2 seconds

when I receive "did split":
    switch costume to "talk"
    say (join (join (join (join (groups) " bags balance ") ((c) * (groups))) " blocks, so ONE bag balances ") (join ((c) * (groups)) (join " ÷ " (join (groups) (join " = " (c))))))

when I receive "cannot split":
    switch costume to "think"
    if ((a) = 1) then:
        say "There's only one bag already!" for 2 seconds
    else:
        say "Take the loose blocks away first, so only bags are left on that side." for 3 seconds

when I receive "tipped":
    switch costume to "think"
    start sound "hit"
    say "It tipped! Take from ONE side only and it's not equal any more." for 2.5 seconds

when I receive "solved":
    switch costume to "cheer0"
    start sound "win"
    say (join (join "Solved! x = " (xval)) (join (join ". Check: put " (xval)) " blocks in every bag and both sides match.")) for 3 seconds
    broadcast "next mission"
`,
  },
  picture: [[90]],
  check: [{ frames: 100 }, { expect: { mission: 1, equation: 'x + 5 = 8', busy: 0 } },
    ...Array(5).fill(0).flatMap(() => [{ click: 'TakeEach' }, { frames: 30 }]), { expect: { solved: 1, equation: 'x = 3' } },
    { frames: 160 }, { expect: { mission: 2, equation: '2x + 3 = 11' } },
    { click: 'Split' }, { frames: 20 }, { expect: { a: 2 } },
    ...Array(3).fill(0).flatMap(() => [{ click: 'TakeEach' }, { frames: 30 }]), { expect: { equation: '2x = 8' } },
    { click: 'Split' }, { frames: 30 }, { expect: { solved: 2, equation: 'x = 4' } },
    { frames: 160 }, { expect: { mission: 3, equation: '3x + 1 = 16' } },
    { click: 'LeftOnly' }, { frames: 20 }, { expect: { bias: 1, b: 1 } }, { frames: 90 }, { expect: { bias: 0, b: 1 } },
    { press: 'down arrow' }, { frames: 30 }, { press: 'd' }, { frames: 30 }, { expect: { solved: 3, equation: 'x = 5' } }],
};

// --- 17. Parabola Fountains: y = a(x − h)² + k (grades 9-11) -------------------------------------

function fountainBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#4dabf7', '#d0ebff', 0, 360);
  // A pond below the x-axis: where each jet of water lands.
  gradient(ctx, w, h, '#1971c2', '#0b3d7a', 360, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) { const y = 390 + i * 24; ctx.beginPath(); ctx.moveTo(((i * 131) % 300), y); ctx.quadraticCurveTo(((i * 131) % 300) + 60, y - 8, ((i * 131) % 300) + 120, y); ctx.stroke(); }
  coordinatePlane(ctx, { xMax: 11, yMin: -5, yMax: 8, minor: 'rgba(255, 255, 255, 0.35)', axis: '#ffffff', ink: '#0b2545', halo: 'rgba(255,255,255,0.85)' });
}

// [x, y] for the three stars of each mission: a vertex and two points level with each other.
const PARA_MISSIONS = [[[-2, 0], [0, 4], [2, 0]], [[1, 0], [3, 2], [5, 0]], [[-6, -1], [-4, -3], [-2, -1]], [[-1, 0], [3, 4], [7, 0]]];

// A number with its sign as a word-ready piece: " + 3" or " − 3" (nothing for 0).
const signed = (into, v, suffix = '') => `
if ((${v}) > 0) then:
    set "${into}" to (join (join (${into}) " + ") (join (${v}) "${suffix}"))
if ((${v}) < 0) then:
    set "${into}" to (join (join (${into}) " − ") (join ("abs" of (${v})) "${suffix}"))`;

const onCurve = (i) => `((((a) * (((s${i}x) - (h)) * ((s${i}x) - (h)))) + (k)) = (s${i}y))`;

const parabolaFountains = {
  id: 'parabola-fountains', title: 'Parabola Fountains: y = a(x − h)² + k', kind: 'Game', grades: [9, 11], subject: 'Math',
  blurb: 'Shape a fountain jet, a parabola, so it passes through all three stars. Change a, h and k and see the vertex, roots and standard form.',
  learn: 'Quadratic functions in vertex form y = a(x − h)² + k: the vertex is (h, k), the axis of symmetry is x = h, a sets how wide the parabola is and whether it opens up or down, and the roots are where it crosses y = 0, at x = h ± √(−k/a). Expanding gives the standard form ax² + bx + c.',
  backdrops: [{ name: 'Fountain Graph', paint: fountainBackdrop }],
  variables: {
    a: 1, h: 0, k: 0, mission: 0, solved: 0, done: 0, px: 0, py: 0, disc: 0, roots: '', vform: '', sform: '', bb: 0, cc: 0,
    s1x: 0, s1y: 0, s2x: 0, s2y: 0, s3x: 0, s3y: 0,
  },
  monitors: [['a', 'normal', 8, 8], ['h', 'normal', 8, 36], ['k', 'normal', 8, 64], ['roots', 'normal', 8, 92]],
  sprites: [
    { name: 'Jet', costumes: [['drop', circle(3, '#ffffff', null)]], visible: false },
    { name: 'Star1', costumes: [['star', emoji('⭐', 50)]], x: 0, y: 0, size: 64, sounds: ['magic'] },
    { name: 'Star2', costumes: [['star', emoji('⭐', 50)]], x: 0, y: 0, size: 64 },
    { name: 'Star3', costumes: [['star', emoji('⭐', 50)]], x: 0, y: 0, size: 64 },
    { name: 'Vertex', costumes: [['dot', circle(9, '#ffd43b', '#1e2a3a', 4)]], x: 0, y: 0 },
    { name: 'Root1', costumes: [['splash', emoji('💦', 40)]], x: 0, y: 0, size: 70 },
    { name: 'Root2', costumes: [['splash', emoji('💦', 40)]], x: 0, y: 0, size: 70 },
    { name: 'Grapher', lib: 'toon-zed', use: ['idle', 'talk', 'cheer0', 'think'], x: 205, y: -78, size: 40, sounds: ['win', 'tada', 'splash'] },
  ],
  scripts: {
    Stage: `
when "up arrow" key pressed:
    if ((a) < 2) then:
        change "a" by 0.25
        if ((a) = 0) then:
            change "a" by 0.25
        broadcast "draw"

when "down arrow" key pressed:
    if ((a) > -2) then:
        change "a" by -0.25
        if ((a) = 0) then:
            change "a" by -0.25
        broadcast "draw"

when "right arrow" key pressed:
    if ((h) < 9) then:
        change "h" by 1
        broadcast "draw"

when "left arrow" key pressed:
    if ((h) > -9) then:
        change "h" by -1
        broadcast "draw"

when "w" key pressed:
    if ((k) < 8) then:
        change "k" by 1
        broadcast "draw"

when "s" key pressed:
    if ((k) > -5) then:
        change "k" by -1
        broadcast "draw"

when I receive "draw":
    if ((a) = 1) then:
        set "vform" to "y = "
    else:
        if ((a) = -1) then:
            set "vform" to "y = −"
        else:
            set "vform" to (join (join "y = " (a)) " ")
    if ((h) = 0) then:
        set "vform" to (join (vform) "x²")
    if ((h) > 0) then:
        set "vform" to (join (vform) (join (join "(x − " (h)) ")²"))
    if ((h) < 0) then:
        set "vform" to (join (vform) (join (join "(x + " ("abs" of (h))) ")²"))
${ind(signed('vform', 'k'), 1)}
    set "bb" to (-2 * ((a) * (h)))
    set "cc" to (((a) * ((h) * (h))) + (k))
    if ((a) = 1) then:
        set "sform" to "y = x²"
    else:
        if ((a) = -1) then:
            set "sform" to "y = −x²"
        else:
            set "sform" to (join (join "y = " (a)) "x²")
${ind(signed('sform', 'bb', 'x'), 1)}
${ind(signed('sform', 'cc'), 1)}
    set "disc" to ((0 - (k)) / (a))
    if ((disc) < 0) then:
        set "roots" to "none: it never meets y = 0"
    else:
        if ((disc) = 0) then:
            set "roots" to (join "x = " (h))
        else:
            set "roots" to (join (join (join "x = " ((round (((h) - ("sqrt" of (disc))) * 100)) / 100)) " and ") ((round (((h) + ("sqrt" of (disc))) * 100)) / 100))
`,
    Jet: `
when I receive "draw":
    erase all
    pen up
    set pen color to "#ffffff"
    set pen size to 2
    go to x: ((h) * 20) y: -100
    pen down
    go to x: ((h) * 20) y: 160
    pen up
    set pen color to "#a5f3ff"
    set pen size to 6
    set "px" to -11
    repeat 45:
        set "py" to (((a) * (((px) - (h)) * ((px) - (h)))) + (k))
        if (((py) < 8.5) and ((py) > -5.5)) then:
            go to x: ((px) * 20) y: ((py) * 20)
            pen down
        else:
            pen up
        change "px" by 0.5
    pen up
    broadcast "drawn"
`,
    Vertex: `
when I receive "draw":
    go to x: ((h) * 20) y: ((k) * 20)
    go to "front" layer
`,
    Root1: `
when I receive "draw":
    if ((disc) < 0) then:
        hide
    else:
        go to x: (((h) - ("sqrt" of (disc))) * 20) y: 6
        show
`,
    Root2: `
when I receive "draw":
    if ((disc) < 0) then:
        hide
    else:
        go to x: (((h) + ("sqrt" of (disc))) * 20) y: 6
        show
`,
    ...Object.fromEntries([1, 2, 3].map((i) => [`Star${i}`, `
when I receive "stars":
    go to x: ((s${i}x) * 20) y: ((s${i}y) * 20)
${i === 1 ? '    start sound "magic"\n' : ''}    repeat 2:
        change size by 20
        wait 0.1 seconds
        change size by -20
        wait 0.1 seconds

when I receive "solved":
    repeat 12:
        turn right 30 degrees
`])),
    Grapher: `
when flag clicked:
    set "a" to 1
    set "h" to 0
    set "k" to 0
    set "solved" to 0
    set "done" to 0
    set "mission" to 0
    show caption "UP/DOWN change a (width, and up or down). LEFT/RIGHT move h, W/S move k. The vertex is (h, k)."
    broadcast "next mission"

when I receive "next mission":
    change "mission" by 1
${PARA_MISSIONS.map((stars, m) => `    if ((mission) = ${m + 1}) then:\n${stars.map(([x, y], i) => `        set "s${i + 1}x" to ${x}\n        set "s${i + 1}y" to ${y}`).join('\n')}`).join('\n')}
    if ((mission) > ${PARA_MISSIONS.length}) then:
        switch costume to "cheer0"
        start sound "tada"
        say "All four fountains! Vertex form hands you the vertex (h, k); a sets the width and which way it opens."
        show caption "Roots are where the jet lands on y = 0: x = h ± √(−k ÷ a). No roots when the jet never reaches the water."
        stop "this script"
    broadcast "stars"
    broadcast "draw"
    switch costume to "talk"
    show caption (join (join "Mission " (mission)) ": shape the fountain so the water passes through all three stars.")

when I receive "drawn":
    say (join (join (vform) ",  so  ") (sform))
    if ((${onCurve(1)} and ${onCurve(2)}) and ${onCurve(3)}) then:
        broadcast "solved"

when I receive "solved":
    if ((done) < (mission)) then:
        set "done" to (mission)
        change "solved" by 1
        switch costume to "cheer0"
        start sound "win"
        say (join (join (vform) " hits all three! Vertex: ") (join (join (join (join "(" (h)) ", ") (k)) ")")) for 3 seconds
        switch costume to "talk"
        broadcast "next mission"
`,
  },
  picture: [[70]],
  check: [{ frames: 70 }, { expect: { mission: 1, vform: 'y = x²', roots: 'x = 0' } },
    ...Array(7).fill(0).flatMap(() => [{ press: 'down arrow' }, { frames: 5 }]), ...Array(4).fill(0).flatMap(() => [{ press: 'w' }, { frames: 5 }]), { frames: 150 },
    { expect: { solved: 1, mission: 2 } },
    ...Array(2).fill(0).flatMap(() => [{ press: 'up arrow' }, { frames: 5 }]), ...Array(3).fill(0).flatMap(() => [{ press: 'right arrow' }, { frames: 5 }]), ...Array(2).fill(0).flatMap(() => [{ press: 's' }, { frames: 5 }]), { frames: 150 },
    { expect: { solved: 2, mission: 3, vform: 'y = -0.5 (x − 3)² + 2', sform: 'y = -0.5x² + 3x − 2.5', roots: 'x = 1 and 5' } },
    ...Array(3).fill(0).flatMap(() => [{ press: 'up arrow' }, { frames: 5 }]), ...Array(7).fill(0).flatMap(() => [{ press: 'left arrow' }, { frames: 5 }]), ...Array(5).fill(0).flatMap(() => [{ press: 's' }, { frames: 5 }]), { frames: 150 },
    { expect: { solved: 3, mission: 4, roots: 'x = -6.45 and -1.55' } },
    ...Array(2).fill(0).flatMap(() => [{ press: 'down arrow' }, { frames: 5 }]), ...Array(7).fill(0).flatMap(() => [{ press: 'right arrow' }, { frames: 5 }]), ...Array(7).fill(0).flatMap(() => [{ press: 'w' }, { frames: 5 }]), { frames: 150 },
    { expect: { solved: 4, a: -0.25, h: 3, k: 4 } }, { frames: 60 }],
};

// --- 18. Add or Multiply? Linear vs Exponential Growth (grades 9-11) -----------------------------

const EX = { x0: -200, y0: -75, day: 12, perDollar: 0.5, top: 400 };
const EX_FACTORS = [1.5, 2, 3];

function growthBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#fff9db', '#ffec99');
  const L = PX(EX.x0);
  const B = PY(EX.y0);
  const R = PX(EX.x0 + 30 * EX.day);
  const T = PY(EX.y0 + EX.top * EX.perDollar);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(L, T, R - L, B - T);
  ctx.strokeStyle = '#e9ecef';
  ctx.lineWidth = 2;
  for (let d = 1; d <= 30; d++) { const x = PX(EX.x0 + d * EX.day); ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, B); ctx.stroke(); }
  for (let m = 50; m <= EX.top; m += 50) { const y = PY(EX.y0 + m * EX.perDollar); ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); }
  ctx.strokeStyle = '#1e2a3a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(L, T - 10); ctx.lineTo(L, B); ctx.lineTo(R + 10, B); ctx.stroke();
  const f = FONT(18);
  for (let d = 0; d <= 30; d += 5) text(ctx, String(d), PX(EX.x0 + d * EX.day), B + 20, { font: f });
  for (let m = 100; m <= EX.top; m += 100) text(ctx, `$${m}`, L - 8, PY(EX.y0 + m * EX.perDollar), { font: f, align: 'right' });
  text(ctx, 'day', R + 30, B + 20, { font: FONT(16, 600), fill: '#5a6a80' });
  text(ctx, 'money in each jar', PX(EX.x0 + 15 * EX.day), T - 16, { font: FONT(18, 600), fill: '#5a6a80' });
}

const growthPen = (who) => `
when I receive "plot":
    pen up
    set pen color to "${who === 'A' ? '#1c7ed6' : '#e8590c'}"
    set pen size to 4
    set "day" to 0
    set "off" to 0
    set "prev" to 0
${who === 'B' ? '    set "cents" to 1\n' : ''}    go to x: ${EX.x0} y: ${EX.y0}
    show
    pen down
    repeat 30:
        change "day" by 1
${who === 'A' ? '        set "jarA" to ((add) * (day))\n        set "val" to (jarA)' : '        if ((day) > 1) then:\n            set "cents" to ((cents) * (factor))\n        set "jarB" to ((round (cents)) / 100)\n        set "val" to ((cents) / 100)'}
        if ((off) = 0) then:
            if ((val) > ${EX.top}) then:
                go to x: ((${EX.x0} + (((day) - 1) * ${EX.day})) + (${EX.day} * ((${EX.top} - (prev)) / ((val) - (prev))))) y: ${EX.y0 + EX.top * EX.perDollar}
                pen up
                set "off" to 1
                broadcast "off chart ${who}"
            else:
                go to x: (${EX.x0} + ((day) * ${EX.day})) y: (${EX.y0} + ((val) * ${EX.perDollar}))
                stamp
        set "prev" to (val)
    pen up
    hide
`;

const linearVsExponential = {
  id: 'linear-vs-exponential', title: 'Add or Multiply? Linear vs Exponential', kind: 'Simulation', grades: [9, 11], subject: 'Math',
  blurb: 'Jar A gains $10 a day. Jar B starts with 1 cent and doubles every day. Which would you pick? Graph them and find the day B wins.',
  learn: 'A linear function grows by the same DIFFERENCE each step (y = mx + b); an exponential function grows by the same RATIO each step (y = a × bˣ). However slowly it starts, an exponential with b > 1 always overtakes a linear one in the end.',
  backdrops: [{ name: 'Growth Chart', paint: growthBackdrop }],
  variables: { add: 10, factor: 2, f: 2, cross: 0, jarA: 0, jarB: 0, n: 0, cb: 0, score: 0 },
  monitors: [['add', 'normal', 62, 6], ['factor', 'normal', 62, 34], ['cross', 'normal', 62, 62], ['jarA', 'normal', 62, 90], ['jarB', 'normal', 62, 118]],
  sprites: [
    { name: 'PenA', costumes: [['dot', circle(5, '#1c7ed6', '#ffffff', 2)]], visible: false, variables: { day: 0, val: 0, prev: 0, off: 0 } },
    { name: 'PenB', costumes: [['dot', circle(5, '#e8590c', '#ffffff', 2)]], visible: false, variables: { day: 0, val: 0, prev: 0, off: 0, cents: 1 } },
    { name: 'LegendA', costumes: [['a', label('JAR A\nADDS', '#a5d8ff', '#1e2a3a', 18)]], x: 207, y: 112 },
    { name: 'LegendB', costumes: [['b', label('JAR B\nMULTIPLIES', '#ffc078', '#1e2a3a', 18)]], x: 207, y: 62 },
    { name: 'Crossing', costumes: [['star', emoji('⭐', 44)]], visible: false, size: 70, sounds: ['magic'] },
    { name: 'Arrow', costumes: [['up', emoji('⬆️', 40)]], visible: false, size: 60 },
    { name: 'Banker', lib: 'toon-sam', use: ['idle', 'talk', 'cheer0', 'think'], x: 205, y: -40, size: 44, sounds: ['win', 'hit', 'tada', 'coin'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "add" to 10
    set "f" to 2
    set "score" to 0
    show caption "LEFT/RIGHT: what jar A ADDS each day. UP/DOWN: what jar B MULTIPLIES by each day. Q: quiz."
    broadcast "draw"

when "right arrow" key pressed:
    if ((add) < 50) then:
        change "add" by 5
        broadcast "draw"

when "left arrow" key pressed:
    if ((add) > 5) then:
        change "add" by -5
        broadcast "draw"

when "up arrow" key pressed:
    if ((f) < ${EX_FACTORS.length}) then:
        change "f" by 1
        broadcast "draw"

when "down arrow" key pressed:
    if ((f) > 1) then:
        change "f" by -1
        broadcast "draw"

when I receive "draw":
${ind(ifCases('f', EX_FACTORS.map((x, i) => [i + 1, `set "factor" to ${x}`])), 1)}
    erase all
    broadcast "plot" and wait
    set "n" to 1
    set "cb" to 1
    repeat until (((cb) > (((add) * 100) * (n))) or ((n) > 500)):
        change "n" by 1
        set "cb" to ((cb) * (factor))
    set "cross" to (n)
    broadcast "explain"
`,
    PenA: growthPen('A'),
    PenB: growthPen('B'),
    Crossing: `
when I receive "draw":
    hide

when I receive "explain":
    if ((cross) < 31) then:
        go to x: (${EX.x0} + ((cross) * ${EX.day})) y: (${EX.y0} + (((add) * (cross)) * ${EX.perDollar}))
        if ((y position) > ${EX.y0 + EX.top * EX.perDollar}) then:
            set y to ${EX.y0 + EX.top * EX.perDollar}
        show
        start sound "magic"
`,
    Arrow: `
when I receive "draw":
    hide

when I receive "off chart B":
    go to x: ("x position" of "PenB") y: 140
    show
`,
    Banker: `
when I receive "draw":
    switch costume to "think"
    say "Plotting 30 days..."

when I receive "explain":
    switch costume to "talk"
    if ((cross) < 31) then:
        say (join (join (join (join (join (join "Jar A: + $" (add)) " a day, the same DIFFERENCE (linear). Jar B: × ") (factor)) " a day, the same RATIO (exponential). B passes A on day ") (cross)) "!")
    else:
        say (join (join (join (join "Jar B starts so small it hasn't caught up in 30 days... but it passes A on day " (cross)) ". An exponential ALWAYS wins in the end (") (factor)) " > 1).")
    wait 5 seconds
    say (join (join (join "On day 30: jar A has $" (jarA)) ", jar B has $") (jarB))

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "Jar B starts at 1 cent and doubles every day. How many cents on day 8?" and wait
    if ((answer) = 128) then:
        change "score" by 1
        start sound "win"
        say "Yes! 1, 2, 4, 8, 16, 32, 64, 128: that's 2 to the power 7." for 3 seconds
    else:
        start sound "hit"
        say "It's 128 = 2⁷: day 1 is 1, then 7 doublings." for 3 seconds
    ask "Which kind of growth adds the SAME AMOUNT each step? Type linear or exponential." and wait
    if ((answer) = "linear") then:
        change "score" by 1
        start sound "win"
        say "Right! Linear: a constant difference. Exponential: a constant ratio." for 3 seconds
    else:
        start sound "hit"
        say "Linear: the same amount added each step. Exponential multiplies." for 3 seconds
    ask "A town of 1000 people grows by 10% every year. How many after 2 years?" and wait
    if ((answer) = 1210) then:
        change "score" by 1
        start sound "win"
        say "Yes! 1000 × 1.1 × 1.1 = 1210. Not 1200: the 10% grows too." for 3 seconds
    else:
        start sound "hit"
        say "It's 1210: 1000 × 1.1 = 1100, then 1100 × 1.1 = 1210." for 3 seconds
    ask "y = 5 × 3ˣ. What is y when x = 2?" and wait
    if ((answer) = 45) then:
        change "score" by 1
        start sound "win"
        say "Yes! 5 × 3 × 3 = 45." for 2 seconds
    else:
        start sound "hit"
        say "It's 45: 3² = 9, and 5 × 9 = 45." for 3 seconds
    switch costume to "cheer0"
    start sound "tada"
    say (join (join "You scored " (score)) " out of 4!")
`,
  },
  picture: [[110]],
  check: [{ frames: 120 }, { expect: { cross: 15, jarA: 300, jarB: 5368709.12, factor: 2 } },
    { press: 'up arrow' }, { frames: 120 }, { expect: { cross: 10, factor: 3 } },
    { press: 'down arrow' }, { frames: 10 }, { press: 'down arrow' }, { frames: 120 }, { expect: { cross: 27, factor: 1.5, jarB: 1278.34 } },
    { press: 'right arrow' }, { frames: 120 }, { expect: { cross: 28, add: 15, jarA: 450 } },
    { press: 'q' }, { frames: 10 }, { answer: '128' }, { frames: 100 }, { answer: 'linear' }, { frames: 100 }, { answer: '1210' }, { frames: 100 }, { answer: '45' }, { frames: 100 },
    { expect: { score: 4 } }],
};

// --- 19. The Galton Board: How a Bell Curve Forms (grades 10-12) ---------------------------------

const GB = { top: 160, row: 13, half: 10, base: -88 };
const BINS = Array.from({ length: 11 }, (_, k) => k);

function galtonBackdrop(ctx, w, h) {
  gradient(ctx, w, h, '#2b1d4e', '#4c2a85');
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath(); ctx.roundRect(PX(-122), PY(172), 488, PY(GB.base) - PY(172) + 20, 26); ctx.fill();
  // Pegs.
  for (let r = 0; r < 10; r++) {
    for (let j = 0; j <= r; j++) {
      const x = PX((j - r / 2) * 2 * GB.half);
      const y = PY(GB.top - 6 - r * GB.row);
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Bin walls.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  for (let k = 0; k <= 11; k++) {
    const x = PX((k - 5.5) * 2 * GB.half);
    ctx.beginPath(); ctx.moveTo(x, PY(30)); ctx.lineTo(x, PY(GB.base)); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(PX(-112), PY(GB.base)); ctx.lineTo(PX(112), PY(GB.base)); ctx.stroke();
  text(ctx, 'GALTON BOARD', PX(178), PY(166), { font: FONT(24), fill: '#ffd43b' });
  text(ctx, 'p = the chance of', PX(178), PY(140), { font: FONT(17, 600), fill: '#e5dbff' });
  text(ctx, 'bouncing RIGHT', PX(178), PY(124), { font: FONT(17, 600), fill: '#e5dbff' });
  text(ctx, 'dashes = theory', PX(178), PY(100), { font: FONT(17, 600), fill: '#ffffff' });
}

// The number of rights in 10 bounces, each one RIGHT with chance pp% (one random draw per peg).
const BERNOULLI = '("floor" of (((pick random 0 to 99) + (pp)) / 100))';
const TEN_BOUNCES = Array(10).fill(BERNOULLI).reduce((acc, b) => (acc ? `(${acc} + ${b})` : b), '');

const STATS = (v) => `
change "balls" by 1
change "sumk" by (${v})
change "sumk2" by ((${v}) * (${v}))
set "mean" to ((round (((sumk) / (balls)) * 100)) / 100)
set "sd" to ((round (("sqrt" of ("abs" of (((sumk2) / (balls)) - (((sumk) / (balls)) * ((sumk) / (balls)))))) * 100)) / 100)`;

const galtonBoard = {
  id: 'galton-board', title: 'The Galton Board: How a Bell Curve Forms', kind: 'Simulation', grades: [10, 12], subject: 'Math',
  blurb: 'Hundreds of balls bounce left or right off ten rows of pegs. Each fall is random, yet together they always build the same bell shape.',
  learn: 'Each ball makes 10 independent left-or-right choices, so the number of rights follows a binomial distribution with mean np and standard deviation √(np(1 − p)). With many rows it is very close to the normal (bell) curve, and the more balls fall, the closer the results come to the theory.',
  backdrops: [{ name: 'Galton Board', paint: galtonBackdrop }],
  variables: {
    ...Object.fromEntries(BINS.map((k) => [`b${k}`, 0])),
    balls: 0, sumk: 0, sumk2: 0, mean: 0, sd: 0, pp: 50, p: 0.5, theoryMean: 5, theorySD: 1.58, running: 1, full: 0, theory: 1, fk: 0, fc: 0,
  },
  monitors: [['balls', 'normal', 8, 8], ['p', 'normal', 8, 36], ['mean', 'normal', 8, 64], ['theoryMean', 'normal', 8, 92], ['sd', 'normal', 8, 120], ['theorySD', 'normal', 8, 148]],
  sprites: [
    { name: 'Bar', costumes: [['slab', rect(36, 4, '#69db7c', null, 0, 0)]], visible: false, variables: { mybin: 0, drawn: 0, mycount: 0, isClone: 0 } },
    { name: 'Expected', costumes: [['dash', rect(30, 4, '#ffffff', '#1e2a3a', 2, 2)]], visible: false, variables: { mybin: 0, ways: 1, i: 0, prob: 0, isClone: 0 } },
    { name: 'Ball', costumes: [['ball', circle(9, '#ff6b6b', '#ffffff', 3)]], visible: false, variables: { rights: 0, step: 0, top: 0, isClone: 0 }, sounds: ['click'] },
    { name: 'Narrator', lib: 'toon-robo', use: ['idle', 'talk', 'cheer0', 'think'], x: 180, y: -40, size: 42, variables: { next: 100 }, sounds: ['tada'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "pp" to 50
    set "theory" to 1
    set "running" to 1
    broadcast "odds" and wait
    show caption "Each ball bounces RIGHT with chance p at each of 10 pegs. F: drop 100 fast. P: change p. T: theory."
    forever:
        if (((running) = 1) and ((full) = 0)) then:
            create clone of "Ball"
            wait 0.15 seconds
        else:
            wait 0.1 seconds

when I receive "odds":
    set "p" to ((pp) / 100)
    set "theoryMean" to ((pp) / 10)
    set "theorySD" to ((round (("sqrt" of (10 * ((p) * (1 - (p))))) * 100)) / 100)
    broadcast "reset" and wait

when I receive "reset":
    erase all
${ind(BINS.map((k) => `set "b${k}" to 0`).join('\n'), 1)}
    set "balls" to 0
    set "sumk" to 0
    set "sumk2" to 0
    set "mean" to 0
    set "sd" to 0
    set "full" to 0

when "f" key pressed:
    set "running" to 0
    repeat 100:
        if ((full) = 0) then:
            set "fk" to ${TEN_BOUNCES}
${ind(ifCases('fk', BINS.map((k) => [k, `change "b${k}" by 1\nset "fc" to (b${k})`])), 3)}
${ind(STATS('fk').trim(), 3)}
            if ((fc) > 59) then:
                set "full" to 1
    set "running" to 1

when "p" key pressed:
    if ((pp) = 50) then:
        set "pp" to 70
    else:
        if ((pp) = 70) then:
            set "pp" to 30
        else:
            set "pp" to 50
    broadcast "odds"

when "t" key pressed:
    set "theory" to (1 - (theory))

when "space" key pressed:
    set "running" to (1 - (running))
`,
    Ball: `
when I start as a clone:
    set "isClone" to 1
    go to x: 0 y: ${GB.top + 10}
    show
    set "rights" to 0
    repeat 10:
        set "step" to ((${BERNOULLI} * 2) - 1)
        if ((step) = 1) then:
            change "rights" by 1
        repeat 3:
            change x by ((step) * ${(GB.half / 3).toFixed(4)})
            change y by ${(-GB.row / 3).toFixed(4)}
${ind(ifCases('rights', BINS.map((k) => [k, `set "top" to (${GB.base + 5} + (2 * (b${k})))`])), 1)}
    repeat until ((y position) < (top)):
        change y by -9
${ind(ifCases('rights', BINS.map((k) => [k, `change "b${k}" by 1\nif ((b${k}) > 59) then:\n    set "full" to 1`])), 1)}
${ind(STATS('rights').trim(), 1)}
    delete this clone

when I receive "reset":
    if ((isClone) = 1) then:
        delete this clone
`,
    Bar: `
when flag clicked:
    hide
    set "mybin" to -1
    repeat 11:
        change "mybin" by 1
        create clone of "myself"

when I start as a clone:
    set "isClone" to 1
    set "drawn" to 0
    set x to (((mybin) - 5) * ${2 * GB.half})
    set "color" effect to ((mybin) * 9)
    forever:
${ind(ifCases('mybin', BINS.map((k) => [k, `set "mycount" to (b${k})`])), 2)}
        if ((mycount) = 0) then:
            set "drawn" to 0
            hide
        else:
            show
        if ((drawn) < (mycount)) then:
            set y to (${GB.base + 1} + (2 * (drawn)))
            stamp
            change "drawn" by 1

when I receive "reset":
    set "drawn" to 0
`,
    Expected: `
when flag clicked:
    hide
    set "mybin" to -1
    repeat 11:
        change "mybin" by 1
        create clone of "myself"

when I start as a clone:
    set "isClone" to 1
    set "ways" to 1
    set "i" to 0
    repeat (mybin):
        set "ways" to (((ways) * (10 - (i))) / ((i) + 1))
        change "i" by 1
    set x to (((mybin) - 5) * ${2 * GB.half})
    go to "front" layer
    forever:
        set "prob" to ((ways) * ("e ^" of (((mybin) * ("ln" of (p))) + ((10 - (mybin)) * ("ln" of (1 - (p)))))))
        set y to (${GB.base} + (2 * ((balls) * (prob))))
        if ((theory) = 1) then:
            show
        else:
            hide
`,
    Narrator: `
when flag clicked:
    set "next" to 100
    switch costume to "talk"
    say "Every bounce is a coin toss. Where will all the balls end up?" for 4 seconds
    forever:
        wait until ((balls) > ((next) - 1))
        switch costume to "think"
        say (join (join (join (join (join "After " (balls)) " balls: mean ") (mean)) (join ", theory says " (theoryMean))) (join (join ". Spread: " (sd)) (join ", theory says " (join (theorySD) "."))))
        change "next" by 100

when I receive "reset":
    set "next" to 100
    switch costume to "talk"
    say (join (join "New odds: p = " (p)) (join ". Theory says the middle will be at " (join (theoryMean) " rights.")))
`,
  },
  picture: [[440]],
  check: [{ frames: 300 }, { expect: { theoryMean: 5, theorySD: 1.58, p: 0.5, full: 0 } }, { press: 'f' }, { frames: 140 },
    { press: 't' }, { frames: 10 }, { expect: { theory: 0 } }, { press: 't' }, { frames: 10 },
    { press: 'p' }, { frames: 20 }, { expect: { p: 0.7, theoryMean: 7, theorySD: 1.45 } }, { frames: 400 }],
};

export default [pizzaFractions, arrayGarden, numberLine, treasure, polygons, smoothie, dice, slope, sine,
  baseTenBuilder, tellTheTime, makingChange, areaPerimeter, meanMedianMode, rollOutPi, balanceScale,
  parabolaFountains, linearVsExponential, galtonBoard];

