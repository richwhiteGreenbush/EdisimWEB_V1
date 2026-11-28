// Learning projects: humanities. Written with ./kit.js; see featured.js for worked examples.
// Ids are PERSISTED in links (?project=<id>), so they are only ever added.
//
//   History & Geography: Write Like an Egyptian Scribe (3-5), The Silk Roads (6-8), Longitude by the Clock (9-12)
//   Art & Music:         Melody Maker (3-5), The Colour Wheel (6-8), Seurat's Dots (9-12)
//   Language Arts:       The Sentence Machine (3-5), Haiku Garden (6-8), Ethos, Pathos, Logos (9-12)
import { emoji, label, circle, rect, paint } from './kit.js';

const INK = '#1e2a3a';
const FONT = '"Fredoka", "Nunito", system-ui, sans-serif';

// --- shared painting ------------------------------------------------------------------------------

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

function shape(ctx, pts, fill, stroke = INK, lw = 4) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

// A thick line with a dark outline: draw(ctx) makes the path, it is stroked twice.
function rope(ctx, draw, colour, w = 10) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  draw(); ctx.strokeStyle = INK; ctx.lineWidth = w + 6; ctx.stroke();
  draw(); ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.stroke();
}

function text(ctx, s, x, y, px, colour = INK, weight = 700, align = 'center', font = FONT) {
  ctx.font = `${weight} ${px}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function seeded(seed) {
  return () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
}

// A round badge with an emoji and a word under it (cities, choices).
function badge(ch, word, fill, px = 56, w = 150) {
  return paint(w, px + 70, (ctx) => {
    ctx.beginPath();
    ctx.arc(w / 2, px / 2 + 14, px / 2 + 10, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.font = `${px * 0.8}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, w / 2, px / 2 + 16);
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff';
    ctx.font = `700 28px ${FONT}`;
    ctx.strokeText(word, w / 2, px + 50);
    text(ctx, word, w / 2, px + 50, 28);
  });
}

// =================================================================================================
// 1. WRITE LIKE AN EGYPTIAN SCRIBE (History & Geography, 3-5)
// =================================================================================================

const OCHRE = '#d9a23a';
const NILE = '#2f6db5';
const LEAF = '#3a9a4a';
const CLAY = '#c8402a';

// Each sign is drawn in a 150 x 140 box, flat colours with a dark outline, the way painted
// hieroglyphs look on a tomb wall.
const SIGN = {
  vulture(ctx) {
    ctx.lineWidth = 4; ctx.strokeStyle = INK;
    shape(ctx, [[118, 82], [140, 118], [112, 104]], NILE);
    ctx.beginPath(); ctx.ellipse(82, 78, 42, 25, 0.35, 0, Math.PI * 2); ctx.fillStyle = OCHRE; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(90, 72, 30, 14, 0.35, 0, Math.PI * 2); ctx.fillStyle = NILE; ctx.fill(); ctx.stroke();
    rope(ctx, () => { ctx.beginPath(); ctx.moveTo(52, 66); ctx.lineTo(40, 44); }, OCHRE, 9);
    ctx.beginPath(); ctx.arc(38, 38, 13, 0, Math.PI * 2); ctx.fillStyle = OCHRE; ctx.fill(); ctx.stroke();
    shape(ctx, [[27, 34], [12, 40], [18, 50], [27, 44]], CLAY, INK, 3);
    ctx.beginPath(); ctx.arc(36, 35, 3, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    rope(ctx, () => { ctx.beginPath(); ctx.moveTo(74, 98); ctx.lineTo(70, 132); ctx.moveTo(92, 98); ctx.lineTo(94, 132); }, OCHRE, 5);
  },
  foot(ctx) { shape(ctx, [[58, 12], [86, 12], [90, 96], [132, 104], [134, 128], [52, 128]], OCHRE); },
  basket(ctx) {
    ctx.beginPath(); ctx.moveTo(16, 58); ctx.lineTo(120, 58); ctx.bezierCurveTo(120, 124, 16, 124, 16, 58); ctx.closePath();
    ctx.fillStyle = LEAF; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = '#1f6a2c'; ctx.lineWidth = 3;
    for (const y of [72, 86]) { ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(112, y); ctx.stroke(); }
    rope(ctx, () => { ctx.beginPath(); ctx.arc(122, 80, 16, -Math.PI / 2, Math.PI / 2); }, LEAF, 6);
  },
  reed(ctx) {
    ctx.beginPath(); ctx.moveTo(70, 132); ctx.bezierCurveTo(50, 90, 56, 42, 80, 18); ctx.bezierCurveTo(94, 44, 92, 96, 84, 132); ctx.closePath();
    ctx.fillStyle = LEAF; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    shape(ctx, [[80, 18], [104, 10], [96, 28]], LEAF);
    ctx.strokeStyle = '#1f6a2c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(77, 126); ctx.quadraticCurveTo(68, 70, 80, 28); ctx.stroke();
  },
  viper(ctx) {
    rope(ctx, () => { ctx.beginPath(); ctx.moveTo(24, 98); ctx.bezierCurveTo(44, 56, 72, 56, 82, 98); ctx.bezierCurveTo(92, 126, 122, 112, 138, 98); }, OCHRE, 14);
    ctx.beginPath(); ctx.ellipse(20, 98, 15, 11, 0, 0, Math.PI * 2); ctx.fillStyle = OCHRE; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    rope(ctx, () => { ctx.beginPath(); ctx.moveTo(14, 88); ctx.lineTo(8, 72); ctx.moveTo(24, 88); ctx.lineTo(28, 72); }, OCHRE, 4);
    ctx.beginPath(); ctx.arc(15, 96, 2.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  },
  jarStand(ctx) { shape(ctx, [[42, 22], [108, 22], [92, 78], [110, 132], [40, 132], [58, 78]], CLAY); },
  flax(ctx) {
    for (let i = 0; i < 3; i++) rope(ctx, () => { ctx.beginPath(); ctx.ellipse(75, 32 + i * 37, 26, 17, 0, 0, Math.PI * 2); }, OCHRE, 7);
  },
  cobra(ctx) {
    rope(ctx, () => { ctx.beginPath(); ctx.moveTo(22, 124); ctx.lineTo(108, 124); ctx.bezierCurveTo(134, 124, 126, 86, 102, 74); }, LEAF, 12);
    ctx.beginPath(); ctx.ellipse(96, 50, 15, 26, -0.15, 0, Math.PI * 2); ctx.fillStyle = LEAF; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(90, 36, 2.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  },
  water(ctx) {
    rope(ctx, () => { ctx.beginPath(); ctx.moveTo(12, 72); for (let i = 1; i <= 10; i++) ctx.lineTo(12 + i * 12.6, i % 2 ? 56 : 88); }, NILE, 7);
  },
  lasso(ctx) {
    rope(ctx, () => { ctx.beginPath(); ctx.ellipse(75, 50, 34, 30, 0, 0, Math.PI * 2); ctx.moveTo(58, 76); ctx.lineTo(86, 130); ctx.moveTo(92, 76); ctx.lineTo(64, 130); }, OCHRE, 8);
  },
  stool(ctx) {
    shape(ctx, [[30, 50], [120, 50], [120, 118], [30, 118]], NILE);
    ctx.strokeStyle = '#a8c8f0'; ctx.lineWidth = 4;
    for (const y of [66, 84, 102]) { ctx.beginPath(); ctx.moveTo(36, y); ctx.lineTo(114, y); ctx.stroke(); }
  },
  hill(ctx) {
    ctx.beginPath(); ctx.moveTo(14, 120); ctx.bezierCurveTo(28, 38, 122, 38, 136, 120); ctx.closePath();
    ctx.fillStyle = OCHRE; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#a06e1f';
    for (const [x, y] of [[50, 90], [75, 75], [100, 92], [64, 106], [88, 108], [75, 96]]) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
  },
  mouth(ctx) {
    ctx.beginPath(); ctx.ellipse(75, 72, 60, 22, 0, 0, Math.PI * 2); ctx.fillStyle = CLAY; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  },
  cloth(ctx) {
    shape(ctx, [[60, 38], [90, 38], [94, 132], [56, 132]], CLAY);
    shape(ctx, [[60, 38], [38, 14], [74, 18], [90, 38]], '#e8704f');
  },
  bread(ctx) {
    ctx.beginPath(); ctx.moveTo(18, 108); ctx.arc(75, 108, 57, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = OCHRE; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  },
  bolt(ctx) {
    shape(ctx, [[38, 40], [54, 40], [54, 108], [38, 108]], OCHRE);
    shape(ctx, [[96, 40], [112, 40], [112, 108], [96, 108]], OCHRE);
    shape(ctx, [[12, 64], [138, 64], [138, 84], [12, 84]], NILE);
  },
};
SIGN.twoReeds = (ctx) => {
  for (const dx of [-26, 22]) { ctx.save(); ctx.translate(75 + dx, 140); ctx.scale(0.85, 0.95); ctx.translate(-77, -140); SIGN.reed(ctx); ctx.restore(); }
};
SIGN.basketCloth = (ctx) => {
  ctx.save(); ctx.translate(4, 34); ctx.scale(0.55, 0.6); SIGN.basket(ctx); ctx.restore();
  ctx.save(); ctx.translate(66, 18); ctx.scale(0.6, 0.85); SIGN.cloth(ctx); ctx.restore();
};

// The "alphabet" museums print for writing a name, a modern simplification of how the signs worked.
const GLYPHS = [
  ['a', 'vulture', SIGN.vulture], ['b', 'foot', SIGN.foot], ['c', 'basket', SIGN.basket], ['d', 'hand', '✋'],
  ['e', 'reed', SIGN.reed], ['f', 'horned viper', SIGN.viper], ['g', 'jar stand', SIGN.jarStand], ['h', 'twisted flax', SIGN.flax],
  ['i', 'reed', SIGN.reed], ['j', 'cobra', SIGN.cobra], ['k', 'basket', SIGN.basket], ['l', 'lion', '🦁'],
  ['m', 'owl', '🦉'], ['n', 'water', SIGN.water], ['o', 'lasso', SIGN.lasso], ['p', 'stool', SIGN.stool],
  ['q', 'hill', SIGN.hill], ['r', 'mouth', SIGN.mouth], ['s', 'folded cloth', SIGN.cloth], ['t', 'bread loaf', SIGN.bread],
  ['u', 'quail chick', '🐤'], ['v', 'horned viper', SIGN.viper], ['w', 'quail chick', '🐤'], ['x', 'basket + cloth', SIGN.basketCloth],
  ['y', 'two reeds', SIGN.twoReeds], ['z', 'door bolt', SIGN.bolt],
];

// Which sign a letter is: one plain "if" per letter, so the whole lookup runs in a single frame.
const FIND = (pad) => GLYPHS.map(([l], i) => `${pad}if ((letter (i) of (name)) = "${l}") then:\n${pad}    set "found" to ${i + 1}`).join('\n');

function glyphCostume(letter, word, sign) {
  return paint(150, 204, (ctx) => {
    if (typeof sign === 'string') {
      ctx.font = '92px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(sign, 75, 74);
    } else sign(ctx);
    text(ctx, letter.toUpperCase(), 75, 166, 32);
    text(ctx, word, 75, 192, 17, '#6b3f12', 600);
  });
}

function egyptBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, 250, ['#ffb35c', '#ffe3a8']);
  ctx.fillRect(0, 0, w, 250);
  ctx.fillStyle = '#fff4c4'; ctx.beginPath(); ctx.arc(120, 90, 46, 0, Math.PI * 2); ctx.fill();
  // Pyramids and the Nile behind the papyrus.
  shape(ctx, [[540, 250], [660, 110], [780, 250]], '#e0b060', '#a07030', 4);
  shape(ctx, [[660, 110], [780, 250], [700, 250]], '#c89448', null);
  shape(ctx, [[720, 250], [820, 140], [920, 250]], '#e8c070', '#a07030', 4);
  shape(ctx, [[820, 140], [920, 250], [860, 250]], '#cf9e50', null);
  ctx.fillStyle = '#f2d38a'; ctx.fillRect(0, 236, w, 30);
  ctx.fillStyle = '#4fa3e0'; ctx.fillRect(0, 248, w, 12);
  for (const x of [330, 400, 460]) {
    ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, 250); ctx.quadraticCurveTo(x + 6, 200, x - 2, 160); ctx.stroke();
    ctx.fillStyle = '#3f9a4a';
    for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.ellipse(x - 2 + Math.cos(a) * 22, 160 + Math.sin(a) * 6, 26, 8, a, 0, Math.PI * 2); ctx.fill(); }
  }
  // The papyrus sheet, with its fibres and rolled ends.
  ctx.fillStyle = '#f3e2b3';
  ctx.fillRect(50, 262, 860, 340);
  const rnd = seeded(11);
  ctx.strokeStyle = 'rgba(160, 120, 60, 0.18)'; ctx.lineWidth = 2;
  for (let i = 0; i < 70; i++) { const y = 268 + rnd() * 330; ctx.beginPath(); ctx.moveTo(56, y); ctx.lineTo(904, y + rnd() * 4 - 2); ctx.stroke(); }
  for (let i = 0; i < 40; i++) { const x = 56 + rnd() * 848; ctx.beginPath(); ctx.moveTo(x, 266); ctx.lineTo(x + rnd() * 4 - 2, 598); ctx.stroke(); }
  for (const x of [32, 928]) {
    ctx.fillStyle = gradient(ctx, x - 22, 0, x + 22, 0, ['#c8a060', '#f3e2b3', '#b08848']);
    ctx.beginPath(); ctx.roundRect(x - 22, 250, 44, 364, 20); ctx.fill();
    ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 4; ctx.stroke();
  }
  text(ctx, 'WRITE LIKE AN EGYPTIAN SCRIBE', 480, 300, 30, '#7a3f12');
  // A border of little coloured squares, the way painted walls were framed.
  const band = [CLAY, OCHRE, NILE, LEAF];
  for (let x = 60; x < 900; x += 24) {
    ctx.fillStyle = band[(x / 24) % 4 | 0]; ctx.fillRect(x, 568, 20, 16);
  }
}

const hieroglyphs = {
  id: 'hieroglyph-names', title: 'Write Like an Egyptian Scribe', kind: 'Art', grades: [3, 5], subject: 'History & Geography',
  blurb: 'Type your name and a scribe writes it in hieroglyphs, inside a royal cartouche.',
  learn: 'Ancient Egyptians wrote with picture signs called hieroglyphs, many of which stood for sounds, and royal names were written inside an oval rope called a cartouche.',
  backdrops: [{ name: 'Papyrus', paint: egyptBackdrop }],
  variables: { name: 'Cleopatra', count: 0, gap: 60, cy: -40 },
  sprites: [
    { name: 'Glyph', costumes: GLYPHS.map(([l, word, sign]) => [l, glyphCostume(l, word, sign)]), x: 0, y: -40, visible: false, variables: { i: 0, found: 0, n: 0 }, sounds: ['pop'] },
    { name: 'Rope', costumes: [['dot', circle(3, '#7a4a12', null)]], x: 0, y: 0, visible: false, variables: { half: 0, r: 0, a: 0 } },
    { name: 'Scribe', lib: 'toon-riley', use: ['idle', 'talk', 'cheer0', 'think'], x: -175, y: 100, size: 42, sounds: ['chime'] },
    { name: 'Write button', costumes: [['button', label('✍️ Write my name', '#ffc93c', INK, 24)]], x: 120, y: 145, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "name" to "Cleopatra"
    set "count" to 0
    show caption "Hieroglyphs are picture signs. Many of them stand for a SOUND, a bit like our letters."
`,
    Scribe: `
when flag clicked:
    switch costume to "talk"
    say "I'm a scribe. In ancient Egypt, scribes wrote with pictures called HIEROGLYPHS." for 4 seconds
    switch costume to "think"
    say "Watch me write a royal name: CLEOPATRA." for 2 seconds
    broadcast "write" and wait
    switch costume to "talk"
    show caption "Royal names were written inside an oval rope called a CARTOUCHE. In 1822 Champollion used names like Cleopatra's to help crack the code."
    say "See the oval rope? That's a CARTOUCHE. It shows this is a royal name." for 5 seconds
    broadcast "ask"

when I receive "ask":
    switch costume to "talk"
    show caption "Real hieroglyphs often left out vowels, and some signs meant whole words. This chart is a simple, fun version."
    ask "What is your name? I'll write it in hieroglyphs." and wait
    if ((length of (answer)) > 0) then:
        set "name" to (answer)
    broadcast "write" and wait
    switch costume to "cheer0"
    start sound "chime"
    say (join (join "Your name took " (count)) " signs! Click the yellow button to write another.") for 4 seconds
    switch costume to "idle"
`,
    'Write button': `
when this sprite clicked:
    start sound "click"
    broadcast "ask"
`,
    Glyph: `
when I receive "write":
    hide
    erase all
    set "count" to 0
    set "i" to 0
    repeat (length of (name)):
        change "i" by 1
        set "found" to 0
${FIND('        ')}
        if (((found) > 0) and ((count) < 10)) then:
            change "count" by 1
    if ((count) > 0) then:
        set "gap" to (440 / ((count) + 1.6))
        if ((gap) > 72) then:
            set "gap" to 72
        set size to ((gap) * 1.25) %
        broadcast "rope" and wait
        set "i" to 0
        set "n" to 0
        repeat (length of (name)):
            change "i" by 1
            set "found" to 0
${FIND('            ')}
            if (((found) > 0) and ((n) < (count))) then:
                change "n" by 1
                switch costume to "a"
                repeat ((found) - 1):
                    next costume
                go to x: ((0 - (((count) * (gap)) / 2)) + ((gap) * ((n) - 0.5))) y: (cy)
                show
                stamp
                hide
                start sound "pop"
                wait 0.3 seconds
`,
    Rope: `
when I receive "rope":
    set "half" to (((count) * (gap)) / 2)
    set "r" to ((gap) * 0.78)
    set pen size to 11
    set pen color to "#6b3f12"
    broadcast "trace" and wait
    set pen size to 4
    set pen color to "#f0b83a"
    broadcast "trace" and wait

when I receive "trace":
    pen up
    go to x: (0 - (half)) y: ((cy) + (r))
    pen down
    go to x: (half) y: ((cy) + (r))
    set "a" to 90
    repeat 18:
        change "a" by -10
        go to x: ((half) + ((r) * ("cos" of (a)))) y: ((cy) + ((r) * ("sin" of (a))))
    go to x: (0 - (half)) y: ((cy) - (r))
    repeat 18:
        change "a" by -10
        go to x: ((0 - (half)) + ((r) * ("cos" of (a)))) y: ((cy) + ((r) * ("sin" of (a))))
    pen up
    go to x: (((half) + (r)) + 10) y: ((cy) + ((r) * 0.8))
    pen down
    go to x: (((half) + (r)) + 10) y: ((cy) - ((r) * 0.8))
    pen up
`,
  },
  picture: [[400]],
  check: [{ frames: 700 }, { answer: 'Amira' }, { frames: 220 }, { expect: { count: 5 } }],
};

// =================================================================================================
// 2. THE SILK ROADS (History & Geography, 6-8)
// =================================================================================================

function silkBackdrop(ctx, w, h) {
  ctx.fillStyle = '#ead29a';
  ctx.fillRect(0, 0, w, h);
  // Seas.
  const sea = '#5aa8e8';
  ctx.fillStyle = sea;
  ctx.beginPath(); ctx.ellipse(120, 175, 80, 42, -0.1, 0, Math.PI * 2); ctx.fill();               // Black Sea
  shape(ctx, [[0, 290], [50, 282], [96, 320], [150, 352], [200, 392], [196, 446], [120, 470], [0, 476]], sea, null); // Mediterranean
  ctx.beginPath(); ctx.ellipse(345, 225, 26, 74, 0.1, 0, Math.PI * 2); ctx.fill();               // Caspian
  shape(ctx, [[268, 448], [334, 474], [366, 530], [330, 536], [282, 486]], sea, null);            // Persian Gulf
  shape(ctx, [[0, 610], [300, 560], [420, 600], [560, 600], [640, 720], [0, 720]], sea, null);    // Indian Ocean
  shape(ctx, [[900, 420], [960, 400], [960, 720], [860, 720], [880, 560]], sea, null);            // the China seas
  // Deserts.
  const dune = (x, y, rx, ry, fill) => {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(160, 110, 40, 0.45)'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(x + i * rx * 0.35, y + 10, rx * 0.2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  };
  dune(400, 300, 62, 34, '#f5d77a');
  dune(690, 262, 84, 34, '#f8da6e');
  dune(810, 120, 110, 40, '#f2d68a');
  dune(240, 540, 70, 36, '#f5d77a');
  text(ctx, 'Taklamakan Desert', 690, 300, 18, '#8a5a1a', 600);
  text(ctx, 'Gobi Desert', 810, 166, 18, '#8a5a1a', 600);
  // China, greener and wetter, with the Yellow River.
  shape(ctx, [[830, 0], [960, 0], [960, 400], [900, 420], [860, 560], [820, 470], [800, 330], [840, 230]], '#a8d77a', null);
  rope(ctx, () => { ctx.beginPath(); ctx.moveTo(820, 330); ctx.bezierCurveTo(850, 230, 920, 230, 900, 300); ctx.bezierCurveTo(880, 360, 940, 360, 960, 340); }, '#d8b040', 6);
  // Mountains: the Pamirs, the Tian Shan, the Himalaya.
  const peak = (x, y, s) => {
    shape(ctx, [[x - s, y], [x, y - s * 1.3], [x + s, y]], '#9a7a55', '#6b5030', 3);
    shape(ctx, [[x - s * 0.32, y - s * 0.88], [x, y - s * 1.3], [x + s * 0.32, y - s * 0.88]], '#ffffff', null);
  };
  for (const [x, y] of [[540, 230], [565, 270], [530, 300], [590, 220]]) peak(x, y, 26);
  for (let x = 620; x <= 780; x += 40) peak(x, 175, 22);
  for (let x = 600; x <= 820; x += 44) peak(x, 410 + (x % 3) * 4, 30);
  text(ctx, 'Himalaya', 710, 440, 18, '#5a3f20', 600);
  text(ctx, 'Pamir Mountains', 560, 322, 16, '#5a3f20', 600);
  // Rivers by Baghdad.
  rope(ctx, () => { ctx.beginPath(); ctx.moveTo(190, 290); ctx.quadraticCurveTo(220, 380, 300, 452); ctx.moveTo(225, 280); ctx.quadraticCurveTo(250, 370, 300, 452); }, '#5aa8e8', 4);
  // The trade route.
  const route = [[80, 250], [230, 390], [440, 240], [610, 210], [770, 190], [890, 300]];
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = '#8a3f1f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); route.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  ctx.setLineDash([]);
  // Title and compass.
  ctx.fillStyle = 'rgba(255, 248, 225, 0.85)';
  ctx.beginPath(); ctx.roundRect(300, 18, 360, 64, 18); ctx.fill();
  ctx.strokeStyle = '#8a3f1f'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'THE SILK ROADS', 480, 50, 38, '#8a3f1f');
  text(ctx, 'N', 900, 36, 26, INK);
  shape(ctx, [[900, 54], [890, 96], [900, 88], [910, 96]], '#c0392b');
  text(ctx, 'EUROPE', 220, 120, 20, '#5a3f20', 600);
  text(ctx, 'CHINA', 900, 200, 22, '#2f6a2c', 700);
}

// West to east is the story backwards, so the caravan starts in the east, at Chang'an.
const CITIES = [
  { name: "Chang'an", ch: '🏮', fill: '#ff7a6a', x: 205, y: 30, cargo: 'silk',
    fact: "Chang'an (today's Xi'an) in China. Chinese silk was so prized that the way to make it was kept secret for centuries." },
  { name: 'Dunhuang', ch: '🏜️', fill: '#ffd36a', x: 145, y: 85, cargo: 'silk, water',
    fact: 'Dunhuang, an oasis at the edge of the desert. Its Mogao Caves are full of Buddhist paintings: Buddhism travelled into China along these roads.' },
  { name: 'Kashgar', ch: '🐎', fill: '#9fd7ff', x: 65, y: 75, cargo: 'silk, jade, horses',
    fact: 'Kashgar, an oasis between the Taklamakan Desert and the Pamir Mountains. Traders swapped horses, jade and cotton in its markets.' },
  { name: 'Samarkand', ch: '📜', fill: '#b8f0a0', x: -20, y: 60, cargo: 'silk, paper',
    fact: 'Samarkand, home of the Sogdian merchants. By about the 700s paper was being made here, and the skill spread west.' },
  { name: 'Baghdad', ch: '📚', fill: '#ffb0e0', x: -125, y: -15, cargo: 'silk, paper, spices',
    fact: 'Baghdad, founded in 762, became a great centre of learning. Scholars there copied and wrote books on paper.' },
  { name: 'Constantinople', ch: '⛵', fill: '#c8b8ff', x: -186, y: 55, cargo: 'silk, paper, spices',
    fact: "Constantinople (today's Istanbul), the bridge to Europe. Around 550 CE, monks are said to have smuggled silkworm eggs here." },
];

function cityScript(c, num) {
  return `
when flag clicked:
    set size to 78 %
    show
    forever:
        if (((cities) = ${num - 1}) and (touching "Caravan" ?)) then:
            set "cities" to ${num}
            set "cargo" to "${c.cargo}"
            start sound "coin"
            show caption "${c.fact}"
            repeat 3:
                change size by 12
                wait 0.1 seconds
                change size by -12
                wait 0.1 seconds
            if ((cities) = 6) then:
                broadcast "journey over"

when this sprite clicked:
    if ((cities) = ${num - 1}) then:
        set "tx" to (x position)
        set "ty" to ((y position) - 20)
        broadcast "travel"
    else:
        if ((cities) < ${num}) then:
            say "Travel the road in order: east to west!" for 2 seconds
        else:
            say "${c.name}: you have been here." for 2 seconds
`;
}

function mirroredEmoji(ch, px) {
  return paint(px + 16, px + 16, (ctx, w, h) => {
    ctx.translate(w, 0); ctx.scale(-1, 1);
    ctx.font = `${px}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, w / 2, h / 2 + px * 0.06);
  });
}

const silkRoad = {
  id: 'silk-road', title: 'The Silk Roads', kind: 'Game', grades: [6, 8], subject: 'History & Geography',
  blurb: "Lead a camel caravan from Chang'an in China to Constantinople, trading goods and ideas at every oasis city.",
  learn: 'The Silk Roads were a web of trade routes linking China with western Asia and Europe for about 1,500 years, carrying goods like silk and paper, and ideas and religions too.',
  backdrops: [{ name: 'Silk Roads map', paint: silkBackdrop }],
  variables: { cities: 1, cargo: 'silk', tx: 0, ty: 0 },
  monitors: [['cities', 'normal', 8, 8], ['cargo', 'normal', 8, 34]],
  sounds: ['tune-wonder'],
  sprites: [
    ...CITIES.map((c) => ({ name: c.name, costumes: [['city', badge(c.ch, c.name, c.fill, 54, 230)]], x: c.x, y: c.y, size: 78, sounds: ['coin'] })),
    { name: 'Caravan', costumes: [['camel', mirroredEmoji('🐫', 96)]], x: 196, y: 0, size: 70, rotationStyle: 'left-right', direction: -90, sounds: ['footsteps'] },
    { name: 'Merchant', lib: 'toon-leo', use: ['idle', 'talk', 'cheer0'], x: 205, y: -58, size: 40 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "cities" to 1
    set "cargo" to "silk"
    show caption "The Silk Roads linked China and the Mediterranean for about 1,500 years, from about 130 BCE. Click the next city, or drive with the arrow keys."
    play sound "tune-wonder" until done

when I receive "journey over":
    wait 5 seconds
    show caption "Most traders only travelled one part of the way. Goods passed from hand to hand, and so did ideas, religions and inventions like paper."
`,
    ...Object.fromEntries(CITIES.map((c, i) => [c.name, i === 0 ? `
when flag clicked:
    set size to 78 %
    show

when this sprite clicked:
    say "Chang'an: you start here, with a load of silk." for 2 seconds
` : cityScript(c, i + 1)])),
    Caravan: `
when flag clicked:
    go to x: 196 y: 0
    point in direction -90
    go to "front" layer
    erase all
    set pen color to "#c0392b"
    set pen size to 4
    pen down
    forever:
        if (key "left arrow" pressed?) then:
            point in direction -90
            change x by -3
        if (key "right arrow" pressed?) then:
            point in direction 90
            change x by 3
        if (key "up arrow" pressed?) then:
            change y by 3
        if (key "down arrow" pressed?) then:
            change y by -3

when I receive "travel":
    start sound "footsteps"
    if ((tx) < (x position)) then:
        point in direction -90
    else:
        point in direction 90
    go to "front" layer
    glide 2 secs to x: (tx) y: (ty)
`,
    Merchant: `
when flag clicked:
    switch costume to "talk"
    say "Let's carry silk west! The road crosses deserts and mountains." for 4 seconds
    say "It wasn't one road: it was many routes, and the name 'Silk Road' was only made up in the 1870s." for 5 seconds
    switch costume to "idle"

when I receive "journey over":
    switch costume to "cheer0"
    say "We made it to Constantinople! But few traders ever went the whole way." for 5 seconds
    switch costume to "idle"
`,
  },
  picture: [[60], [10, ['left arrow']]],
  check: [{ frames: 30 }, { click: 'Dunhuang' }, { frames: 90 }, { click: 'Kashgar' }, { frames: 90 }, { click: 'Samarkand' }, { frames: 90 },
    { click: 'Baghdad' }, { frames: 90 }, { click: 'Constantinople' }, { frames: 120 }, { expect: { cities: 6 } }],
};

// =================================================================================================
// 3. LONGITUDE BY THE CLOCK (History & Geography, 9-12)
// =================================================================================================

// Rough outlines, [longitude, latitude], good enough to recognise the continents at this size.
const LAND = [
  [[-168, 66], [-160, 71], [-140, 70], [-125, 72], [-95, 72], [-80, 73], [-62, 66], [-55, 52], [-66, 45], [-70, 42], [-76, 35], [-81, 31], [-80, 25], [-83, 29], [-90, 29], [-97, 26], [-97, 20], [-92, 18], [-87, 21], [-88, 15], [-83, 9], [-77, 8], [-80, 7], [-85, 11], [-92, 14], [-105, 20], [-110, 23], [-112, 30], [-117, 32], [-124, 40], [-124, 48], [-133, 56], [-150, 60], [-165, 60]],
  [[-55, 60], [-45, 60], [-20, 70], [-20, 80], [-60, 80], [-72, 78], [-55, 70]],
  [[-77, 8], [-72, 12], [-62, 10], [-50, 0], [-35, -6], [-39, -15], [-48, -26], [-58, -35], [-65, -42], [-68, -52], [-72, -50], [-74, -40], [-71, -30], [-70, -18], [-76, -13], [-81, -5], [-80, 0]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [5, 53], [8, 57], [5, 62], [12, 66], [20, 70], [30, 71], [40, 68], [60, 68], [70, 73], [100, 78], [140, 73], [180, 68], [180, 64], [160, 58], [155, 50], [140, 47], [135, 35], [122, 30], [120, 22], [109, 20], [105, 10], [100, 13], [100, 3], [104, 1], [98, 8], [92, 22], [80, 15], [78, 8], [73, 20], [67, 24], [57, 25], [56, 22], [52, 17], [43, 12], [34, 28], [35, 35], [28, 41], [26, 38], [22, 37], [20, 40], [15, 38], [12, 44], [8, 44], [3, 43], [-1, 37], [-6, 36]],
  [[-6, 50], [2, 51], [0, 53], [-2, 57], [-5, 59], [-6, 56], [-5, 54]],
  [[-17, 21], [-10, 30], [-6, 36], [10, 37], [20, 32], [32, 31], [34, 28], [43, 12], [51, 12], [40, -2], [40, -15], [35, -24], [32, -29], [20, -35], [18, -30], [12, -17], [13, -6], [9, 4], [-8, 4], [-17, 14]],
  [[44, -25], [50, -15], [49, -12], [44, -17]],
  [[114, -22], [122, -18], [130, -12], [137, -12], [142, -11], [146, -19], [153, -25], [150, -37], [140, -38], [135, -35], [129, -32], [115, -34]],
  [[130, 31], [136, 34], [141, 36], [142, 43], [140, 41], [135, 35]],
  [[95, 5], [105, -6], [115, -8], [110, -2], [100, 0]],
  [[110, 1], [118, 7], [119, 0], [115, -4], [110, -2]],
  [[131, -1], [141, -3], [150, -10], [141, -9], [133, -4]],
  [[167, -46], [174, -41], [178, -38], [173, -35], [172, -41], [167, -46]],
];
const EQUATOR_PX = 232;   // stage y 64; 1 degree = 4/3 steps = 8/3 px
const lonPx = (lon) => (lon + 180) * 960 / 360;
const latPx = (lat) => EQUATOR_PX - lat * 960 / 360;

function longitudeBackdrop(ctx, w, h) {
  const top = latPx(78);
  const bottom = latPx(-56);
  ctx.fillStyle = '#4c88c8';
  ctx.fillRect(0, top, w, bottom - top);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, top, w, bottom - top); ctx.clip();
  for (const poly of LAND) shape(ctx, poly.map(([lo, la]) => [lonPx(lo), latPx(la)]), '#8cc66a', '#3f6a2a', 2.5);
  // The grid: every 30 degrees.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)'; ctx.lineWidth = 1.5;
  for (let lo = -150; lo <= 150; lo += 30) { ctx.beginPath(); ctx.moveTo(lonPx(lo), top); ctx.lineTo(lonPx(lo), bottom); ctx.stroke(); }
  for (let la = -30; la <= 60; la += 30) { ctx.beginPath(); ctx.moveTo(0, latPx(la)); ctx.lineTo(w, latPx(la)); ctx.stroke(); }
  ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, latPx(0)); ctx.lineTo(w, latPx(0)); ctx.stroke();
  ctx.strokeStyle = '#ff7a6a';
  ctx.beginPath(); ctx.moveTo(lonPx(0), top); ctx.lineTo(lonPx(0), bottom); ctx.stroke();
  for (let lo = -150; lo <= 150; lo += 30) text(ctx, lo === 0 ? '0°' : `${Math.abs(lo)}°${lo < 0 ? 'W' : 'E'}`, lonPx(lo) + 4, bottom - 12, 15, '#ffffff', 700, 'left');
  for (const la of [-30, 30, 60]) text(ctx, `${Math.abs(la)}°${la < 0 ? 'S' : 'N'}`, w - 6, latPx(la) - 10, 15, '#ffffff', 700, 'right');
  text(ctx, 'EQUATOR 0°', 150, latPx(0) - 12, 16, '#ffe14a', 700, 'left');
  text(ctx, 'PRIME MERIDIAN (Greenwich)', lonPx(0) + 6, latPx(70) + 8, 15, '#ffd0c8', 700, 'left');
  ctx.restore();
  // The navigator's desk under the map.
  ctx.fillStyle = gradient(ctx, 0, bottom, 0, h, ['#7a4a26', '#4a2a14']);
  ctx.fillRect(0, bottom, w, h - bottom);
  const panel = (x, w2, title) => {
    ctx.fillStyle = '#10223f'; ctx.beginPath(); ctx.roundRect(x, bottom + 8, w2, 146, 14); ctx.fill();
    ctx.strokeStyle = '#e0b050'; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, title, x + w2 / 2, bottom + 24, 16, '#ffd36a');
  };
  panel(14, 290, 'STAR SIGHT: LATITUDE');
  panel(318, 324, 'THE RULE');
  panel(656, 290, 'NOON SIGHT: LONGITUDE');
  // Star sight: horizon and a quarter-circle protractor round (60, 520).
  ctx.strokeStyle = '#7fd0ff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(30, 520); ctx.lineTo(290, 520); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(60, 520, 120, -Math.PI / 2, 0); ctx.stroke();
  for (const d of [0, 30, 60]) {
    const a = -d * Math.PI / 180;
    text(ctx, `${d}°`, 60 + Math.cos(a) * 140, 520 + Math.sin(a) * 132, 14, '#ffffff', 600);
  }
  text(ctx, 'horizon', 250, 532, 13, '#7fd0ff', 600);
  // The rule.
  const rule = ['Earth turns 360° in 24 hours,', 'so 15° every hour.', 'Hours from Greenwich noon × 15°', '= your longitude.', 'Noon LATER than Greenwich: WEST', 'Noon EARLIER: EAST'];
  rule.forEach((s, i) => text(ctx, s, 480, bottom + 46 + i * 19, 15, i > 3 ? '#ffd36a' : '#ffffff', i > 3 ? 700 : 600));
  // Noon sight: a horizon and the Sun's arc.
  ctx.strokeStyle = '#7fd0ff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(670, 525); ctx.lineTo(932, 525); ctx.stroke();
  ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(255, 220, 120, 0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(790, 525, 96, Math.PI, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
}

const longitude = {
  id: 'longitude-clock', title: 'Longitude by the Clock', kind: 'Simulation', grades: [9, 12], subject: 'History & Geography',
  blurb: 'Find two lost ships the way 18th-century navigators did: latitude from the North Star, longitude from a clock.',
  learn: 'Latitude and longitude as angles; how the height of Polaris gives latitude; and how Earth turning 15° an hour lets a clock set to Greenwich time give longitude, the problem John Harrison\'s sea clocks solved.',
  backdrops: [{ name: 'Chart and desk', paint: longitudeBackdrop }],
  variables: { score: 0, latitude: '0°', longitude: '0°', star: 0, clock: '12:00', mode: 'quiz', tx: 0, ty: 0 },
  monitors: [['latitude', 'normal', 8, 8], ['longitude', 'normal', 110, 8], ['score', 'normal', 220, 8]],
  sounds: ['tune-chill', 'chime', 'hit'],
  sprites: [
    { name: 'Ship', costumes: [['ship', emoji('🚢', 80)]], x: 0, y: 64, size: 75, rotationStyle: "don't rotate", visible: false, variables: { lat: 0, lon: 0 }, sounds: ['splash'] },
    { name: 'Polaris', costumes: [['star', emoji('⭐', 50)]], x: -150, y: -80, size: 60, variables: { a: 0 } },
    { name: 'Sun', costumes: [['sun', emoji('☀️', 60)]], x: 110, y: -82, size: 50, visible: false, variables: { a: 170 } },
    { name: 'Clock', costumes: [['clock', emoji('🕰️', 70)]], x: 214, y: -42, size: 55 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    set "mode" to "quiz"
    show caption "LATITUDE says how far north or south of the Equator you are. LONGITUDE says how far east or west of Greenwich. Two ships are lost!"
    start sound "tune-chill"
    wait 5 seconds
    broadcast "mystery 1" and wait
    broadcast "mystery 2" and wait
    show caption (join (join "You found both ships: " (score)) " out of 4. In 1714 Britain offered a prize for this. John Harrison's sea clocks solved it. Now steer with the arrow keys!")
    set "mode" to "explore"

when I receive "mystery 1":
    set "star" to 40
    broadcast "sight" and wait
    show caption "Ship 1: Polaris, the North Star, is 40° above the horizon. Polaris sits almost straight above the North Pole."
    ask "What is ship 1's LATITUDE, in degrees north?" and wait
    if ((answer) contains "40" ?) then:
        change "score" by 1
        start sound "chime"
        show caption "Yes! The height of Polaris is about the same as your latitude: 40°N."
    else:
        start sound "hit"
        show caption "The height of Polaris is about the same as your latitude, so ship 1 is at 40°N."
    wait 4 seconds
    set "clock" to "16:00"
    broadcast "noon" and wait
    show caption "At LOCAL NOON the Sun is highest. The ship's clock, still on Greenwich time, says 16:00: 4 hours after noon in Greenwich."
    ask "What is ship 1's LONGITUDE? (degrees, and E or W)" and wait
    if (((answer) contains "60" ?) and ((answer) contains "w" ?)) then:
        change "score" by 1
        start sound "chime"
        show caption "Right! 4 hours × 15° = 60°, and noon came LATER than Greenwich, so the ship is WEST."
    else:
        start sound "hit"
        show caption "4 hours × 15° = 60°. Noon came LATER than in Greenwich, so the ship is 60° WEST."
    set "tx" to -80
    set "ty" to 117
    broadcast "reveal" and wait

when I receive "mystery 2":
    set "star" to 20
    broadcast "sight" and wait
    show caption "Ship 2: Polaris is only 20° above the horizon. The ship must be further south."
    ask "What is ship 2's LATITUDE, in degrees north?" and wait
    if ((answer) contains "20" ?) then:
        change "score" by 1
        start sound "chime"
        show caption "Yes: 20°N."
    else:
        start sound "hit"
        show caption "Polaris is 20° up, so the ship is at about 20°N."
    wait 3 seconds
    set "clock" to "08:00"
    broadcast "noon" and wait
    show caption "Local noon! But the Greenwich clock says only 08:00. Noon came 4 hours EARLIER than in Greenwich."
    ask "What is ship 2's LONGITUDE? (degrees, and E or W)" and wait
    if ((((answer) contains "60" ?) and ((answer) contains "e" ?)) and (not ((answer) contains "w" ?))) then:
        change "score" by 1
        start sound "chime"
        show caption "Right! 4 hours × 15° = 60°, and noon came EARLIER, so the ship is EAST."
    else:
        start sound "hit"
        show caption "4 hours × 15° = 60°. Noon came EARLIER, so the ship is 60° EAST."
    set "tx" to 80
    set "ty" to 91
    broadcast "reveal" and wait
`,
    Ship: `
when flag clicked:
    hide
    go to x: 0 y: 64

when I receive "reveal":
    go to x: 0 y: 64
    show
    start sound "splash"
    glide 2 secs to x: (tx) y: (ty)
    if ((tx) < 0) then:
        say "40°N 60°W: the open Atlantic Ocean!" for 3 seconds
    else:
        say "20°N 60°E: the Arabian Sea, off Oman!" for 3 seconds

when I receive "noon":
    hide

when flag clicked:
    forever:
        if ((mode) = "explore") then:
            show
            if (key "left arrow" pressed?) then:
                change x by -2
            if (key "right arrow" pressed?) then:
                change x by 2
            if (key "up arrow" pressed?) then:
                change y by 2
            if (key "down arrow" pressed?) then:
                change y by -2
            if ((y position) > 168) then:
                set y to 168
            if ((y position) < -8) then:
                set y to -8
        set "lat" to (round (((y position) - 64) * 0.75))
        set "lon" to (round ((x position) * 0.75))
        if ((lat) < 0) then:
            set "latitude" to (join (0 - (lat)) "°S")
        else:
            set "latitude" to (join (lat) "°N")
        if ((lon) < 0) then:
            set "longitude" to (join (0 - (lon)) "°W")
        else:
            set "longitude" to (join (lon) "°E")
`,
    Polaris: `
when flag clicked:
    go to x: -150 y: -80

when I receive "sight":
    go to x: -150 y: -80
    say "Polaris" for 1 seconds
    glide 1.5 secs to x: (-210 + (60 * ("cos" of (star)))) y: (-80 + (60 * ("sin" of (star))))
    say (join (star) "° up")

when I receive "noon":
    say ""
`,
    Sun: `
when flag clicked:
    hide

when I receive "noon":
    set "a" to 175
    go to x: (155 + (48 * ("cos" of (a)))) y: (-82.5 + (48 * ("sin" of (a))))
    show
    repeat 17:
        change "a" by -5
        go to x: (155 + (48 * ("cos" of (a)))) y: (-82.5 + (48 * ("sin" of (a))))
        wait 0.06 seconds
    say "Local noon!" for 1.5 seconds
`,
    Clock: `
when flag clicked:
    say "Greenwich time" for 3 seconds

when I receive "noon":
    wait 1 seconds
    say (join "Greenwich: " (clock))
`,
  },
  picture: [[260]],
  check: [{ frames: 260 }, { answer: '40' }, { frames: 260 }, { answer: '60 W' }, { frames: 320 }, { answer: '20' }, { frames: 240 },
    { answer: '60 E' }, { frames: 200 }, { expect: { score: 4 } }, { frames: 30, keys: ['up arrow'] }],
};

// =================================================================================================
// 4. MELODY MAKER (Art & Music, 3-5)
// =================================================================================================

// Note, name, the computer key that plays it, and a colour (the rainbow order many classroom bells use).
const KEYS = [
  [60, 'C', 'a', '#ff4d4d'], [62, 'D', 's', '#ff9a3d'], [64, 'E', 'd', '#ffd93d'], [65, 'F', 'f', '#5ccf5c'],
  [67, 'G', 'g', '#3dc7c7'], [69, 'A', 'h', '#4d8dff'], [71, 'B', 'j', '#a35cff'], [72, 'C', 'k', '#ff4da6'],
];
const keyX = (i) => -196 + i * 56;
const INSTRUMENTS = ['piano', 'marimba', 'flute', 'bell'];

function concertBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#2a1a5e', '#5a2a8a', '#8a3a8a']);
  ctx.fillRect(0, 0, w, h);
  // Curtains.
  for (const side of [0, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side ? w - 20 - i * 22 : 20 + i * 22;
      ctx.fillStyle = i % 2 ? '#b0213a' : '#d42e4a';
      ctx.beginPath(); ctx.moveTo(x - 14, 0); ctx.lineTo(x + 14, 0); ctx.lineTo(x + 18, h); ctx.lineTo(x - 18, h); ctx.fill();
    }
  }
  // Spotlight on the keyboard.
  const spot = ctx.createRadialGradient(480, 420, 40, 480, 420, 460);
  spot.addColorStop(0, 'rgba(255, 240, 200, 0.35)');
  spot.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = spot; ctx.fillRect(0, 0, w, h);
  // The staff: five lines, and each key's note sitting on it, so you can see pitch go UP.
  const staff = [186, 171, 156, 141, 126];
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath(); ctx.roundRect(46, 106, 868, 116, 16); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  for (const y of staff) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(900, y); ctx.stroke(); }
  text(ctx, 'THE STAFF', 100, 115, 13, '#5a2a8a');
  KEYS.forEach(([note, name], i) => {
    const x = (keyX(i) + 240) * 2;
    const y = 201 - i * 7.5;
    if (i === 0) { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x + 20, y); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(x, y, 11, 8, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = KEYS[i][3]; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 10, y - 2); ctx.lineTo(x + 10, y - 44); ctx.stroke();
  });
  // Floor.
  ctx.fillStyle = '#3a2210'; ctx.fillRect(0, 610, w, 110);
}

function pianoKey(name, kb, fill) {
  return paint(104, 224, (ctx) => {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(4, 4, 96, 216, [6, 6, 20, 20]); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'; ctx.fillRect(14, 60, 18, 110);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(52, 172, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, name, 52, 174, 38);
    text(ctx, `key ${kb.toUpperCase()}`, 52, 40, 18, INK, 700);
  });
}

function keyScript([note, name, kb], i) {
  const play = (beats) => `
    change "played" by 1
    set "nx" to (x position)
    set "ny" to ${note}
    broadcast "sparkle"
    set "brightness" effect to 45
    set y to -30
    play note ${note} for ${beats} beats
    set y to -25
    clear graphic effects`;
  return `
when flag clicked:
    set instrument to "piano"
    set y to -25
    clear graphic effects

when this sprite clicked:${play(0.4)}

when "${kb}" key pressed:${play(0.4)}

when I receive "play":
    if ((now) = ${note}) then:${play('(dur)').split('\n').join('\n    ')}
${INSTRUMENTS.map((ins) => `
when I receive "${ins}":
    set instrument to "${ins}"`).join('\n')}
`;
}

const melody = {
  id: 'melody-maker', title: 'Melody Maker', kind: 'Game', grades: [3, 5], subject: 'Art & Music',
  blurb: 'Play a rainbow keyboard with the mouse or the A to K keys, hear famous tunes, then write your own song in letters.',
  learn: 'Notes have letter names, C D E F G A B C is a scale that climbs in pitch, an octave is eight notes up, and rhythm is how long each note lasts.',
  backdrops: [{ name: 'Concert hall', paint: concertBackdrop }],
  variables: { song: 'CCGGAAGFFEEDDC', beats: '22222242222224', now: 60, dur: 0.5, nx: 0, ny: 60, played: 0, instrument: 'piano', inst: 1, i: 0 },
  monitors: [['song', 'normal', 8, 8], ['beats', 'normal', 8, 32], ['instrument', 'normal', 330, 8]],
  sprites: [
    ...KEYS.map(([note, name, kb, fill], i) => ({ name: i === 7 ? 'High C' : name, costumes: [['key', pianoKey(name, kb, fill)]], x: keyX(i), y: -25, size: 100 })),
    { name: 'Note', costumes: [['note', emoji('🎵', 60)], ['notes', emoji('🎶', 60)]], x: 0, y: 50, visible: false },
    { name: 'Twinkle', costumes: [['button', label('▶ Twinkle Twinkle', '#ffc93c', INK, 22)]], x: -150, y: 50, sounds: ['click'] },
    { name: 'Ode to Joy', costumes: [['button', label('▶ Ode to Joy', '#8fd0ff', INK, 22)]], x: 10, y: 50, sounds: ['click'] },
    { name: 'Instrument', costumes: [['button', label('🎹 Change sound', '#ff9ad5', INK, 22)]], x: 160, y: 50, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "played" to 0
    set "instrument" to "piano"
    set "inst" to 1
    set "song" to "CCGGAAGFFEEDDC"
    set "beats" to "22222242222224"
    show caption "Click the keys or press A to K. Keys to the right are HIGHER. C up to C is a SCALE of 8 notes: one OCTAVE."
    wait 6 seconds
    show caption "Press SPACE to play the song variable. Change its letters, and its beats (2 short, 4 long), to write a tune!"

when "space" key pressed:
    broadcast "song"

when I receive "song":
    set "i" to 0
    repeat (length of (song)):
        change "i" by 1
        set "now" to 0
${KEYS.slice(0, 7).map(([note, name]) => `        if ((letter (i) of (song)) = "${name}") then:
            set "now" to ${note}`).join('\n')}
        set "dur" to ((letter (i) of (beats)) * 0.25)
        if ((dur) = 0) then:
            set "dur" to 0.5
        if ((now) > 0) then:
            broadcast "play" and wait
        else:
            wait (dur) seconds
`,
    ...Object.fromEntries(KEYS.map((k, i) => [i === 7 ? 'High C' : k[1], keyScript(k, i)])),
    Note: `
when flag clicked:
    hide

when I receive "sparkle":
    create clone of "myself"

when I start as a clone:
    go to x: (nx) y: 35
    set size to 55 %
    set "color" effect to (((ny) - 60) * 16)
    if ((pick random 1 to 2) = 2) then:
        next costume
    show
    repeat 22:
        change y by 3
        change x by (pick random -2 to 2)
        change "ghost" effect by 4.5
    delete this clone
`,
    Twinkle: `
when this sprite clicked:
    start sound "click"
    set "song" to "CCGGAAGFFEEDDC"
    set "beats" to "22222242222224"
    show caption "Twinkle, Twinkle, Little Star: an old tune. It leaps from C up to G, climbs to A, then steps back down."
    broadcast "song"
`,
    'Ode to Joy': `
when this sprite clicked:
    start sound "click"
    set "song" to "EEFGGFEDCCDEEDD"
    set "beats" to "222222222222314"
    show caption "Ode to Joy, by Beethoven (1824). It moves mostly in STEPS, to the very next key: easy to sing!"
    broadcast "song"
`,
    Instrument: `
when this sprite clicked:
    start sound "click"
    change "inst" by 1
    if ((inst) > 4) then:
        set "inst" to 1
${INSTRUMENTS.map((ins, i) => `    if ((inst) = ${i + 1}) then:
        set "instrument" to "${ins}"
        broadcast "${ins}"`).join('\n')}
    show caption "Same notes, new instrument! The PITCH stays the same; the TIMBRE (the sound's colour) changes."
`,
  },
  picture: [[40], [1], [80]],
  check: [{ frames: 20 }, { press: 'a' }, { frames: 20 }, { press: 'g' }, { frames: 20 }, { expect: { played: 2 } }, { click: 'Instrument' }, { click: 'Twinkle' }, { frames: 330 },
    { expect: { played: 16 } }, { click: 'Ode to Joy' }, { frames: 60 }],
};

// =================================================================================================
// 5. THE COLOUR WHEEL (Art & Music, 6-8)
// =================================================================================================

// The painter's (red-yellow-blue) wheel, clockwise from yellow at the top, one step every 30 degrees.
const WHEEL = [
  ['yellow', '#ffe11a', 'primary'], ['yellow-orange', '#ffb81a', 'tertiary'], ['orange', '#ff8c1a', 'secondary'],
  ['red-orange', '#ff5a1f', 'tertiary'], ['red', '#e8262a', 'primary'], ['red-violet', '#c2247a', 'tertiary'],
  ['violet', '#7b2fa8', 'secondary'], ['blue-violet', '#4a3fb5', 'tertiary'], ['blue', '#1f5fd1', 'primary'],
  ['blue-green', '#16a39a', 'tertiary'], ['green', '#2fae3e', 'secondary'], ['yellow-green', '#a6d02a', 'tertiary'],
];
const WHEEL_X = -80;
const WHEEL_Y = 15;

function wheelBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, w, h, ['#fff7ea', '#ffe9f2', '#eaf4ff']);
  ctx.fillRect(0, 0, w, h);
  // Paint splats.
  const rnd = seeded(5);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = `${WHEEL[i % 12][1]}33`;
    ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, 20 + rnd() * 40, 0, Math.PI * 2); ctx.fill();
  }
  const cx = (WHEEL_X + 240) * 2;
  const cy = (180 - WHEEL_Y) * 2;
  WHEEL.forEach(([name, col, type], i) => {
    const a0 = (i * 30 - 15 - 90) * Math.PI / 180;
    const a1 = (i * 30 + 15 - 90) * Math.PI / 180;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 248, a0, a1); ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    const am = (i * 30 - 90) * Math.PI / 180;
    const tag = type[0].toUpperCase();
    ctx.beginPath(); ctx.arc(cx + Math.cos(am) * 205, cy + Math.sin(am) * 205, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, tag, cx + Math.cos(am) * 205, cy + Math.sin(am) * 206, 19);
  });
  ctx.beginPath(); ctx.arc(cx, cy, 248, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 64, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 5; ctx.stroke();
  // The key, and titles over the swatches.
  text(ctx, 'P = primary   S = secondary   T = tertiary', 320, 652 - 50, 20, INK, 600);
  text(ctx, 'YOUR COLOUR', 680, 116, 20, INK);
  text(ctx, 'ITS COMPLEMENT', 860, 116, 20, INK);
}

function swatch(col) {
  return paint(154, 174, (ctx) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(2, 2, 150, 170, 10); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  });
}

function pointer() {
  return paint(60, 500, (ctx) => {
    // Solid end: your colour. Ring end: the colour opposite it, the complement.
    rope(ctx, () => { ctx.beginPath(); ctx.moveTo(30, 60); ctx.lineTo(30, 440); }, '#ffffff', 8);
    shape(ctx, [[30, 8], [52, 58], [8, 58]], '#ffffff', INK, 4);
    ctx.beginPath(); ctx.arc(30, 462, 22, 0, Math.PI * 2); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.beginPath(); ctx.arc(30, 250, 14, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  });
}

const colourWheel = {
  id: 'colour-wheel', title: 'The Colour Wheel', kind: 'Simulation', grades: [6, 8], subject: 'Art & Music',
  blurb: 'Spin the pointer round the painter\'s colour wheel and see every colour beside its complement, then take the quiz.',
  learn: 'Primary, secondary and tertiary colours on the painter\'s wheel, and complementary colours: opposites that make each other look brighter side by side and turn brown or grey when mixed.',
  backdrops: [{ name: 'Colour wheel', paint: wheelBackdrop }],
  variables: { seg: -1, comp: 6, score: 0 },
  monitors: [['score', 'normal', 8, 8]],
  sounds: ['tune-playful'],
  sprites: [
    { name: 'Pointer', costumes: [['pointer', pointer()]], x: WHEEL_X, y: WHEEL_Y, size: 100, rotationStyle: 'all around', variables: { s: 0 }, sounds: ['pop'] },
    { name: 'Your colour', costumes: WHEEL.map(([, col], i) => [`c${i}`, swatch(col)]), x: 100, y: 75 },
    { name: 'Complement', costumes: WHEEL.map(([, col], i) => [`c${i}`, swatch(col)]), x: 180, y: 75 },
    { name: 'Your name', costumes: WHEEL.map(([n, , t], i) => [`c${i}`, label(`${n} (${t})`, '#ffffff', INK, 21)]), x: 140, y: 18 },
    { name: 'Its name', costumes: WHEEL.map(([n, , t], i) => [`c${i}`, label(`opposite: ${n}`, '#fff3c4', INK, 21)]), x: 140, y: -14 },
    { name: 'Artist', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: -212, y: 105, size: 36 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    show caption "This is the PAINTER'S colour wheel. RED, YELLOW and BLUE are the PRIMARY colours: you can't mix them from other paints."
    start sound "tune-playful"
    wait 6 seconds
    show caption "Mix two primaries for a SECONDARY (orange, green, violet). Mix a primary with a secondary beside it for a TERTIARY."
    wait 6 seconds
    show caption "Opposite colours are COMPLEMENTS. Drag the pointer round the wheel, or press the arrow keys. Press Q for the quiz."
`,
    Pointer: `
when flag clicked:
    go to x: ${WHEEL_X} y: ${WHEEL_Y}
    point in direction 0
    set "seg" to -1
    repeat 12:
        wait 0.8 seconds
        turn right 30 degrees
    forever:
        if (((mouse down?) and ((mouse x) < 50)) and ((distance to "mouse-pointer") > 12)) then:
            point towards "mouse-pointer"

when flag clicked:
    forever:
        set "s" to ((round ((direction) / 30)) mod 12)
        if (not ((s) = (seg))) then:
            set "seg" to (s)
            set "comp" to (((s) + 6) mod 12)
            start sound "pop"
            broadcast "update"

when "right arrow" key pressed:
    point in direction (((seg) + 1) * 30)

when "left arrow" key pressed:
    point in direction (((seg) - 1) * 30)
`,
    'Your colour': `
when I receive "update":
    switch costume to "c0"
    repeat (seg):
        next costume
`,
    Complement: `
when I receive "update":
    switch costume to "c0"
    repeat (comp):
        next costume
`,
    'Your name': `
when I receive "update":
    switch costume to "c0"
    repeat (seg):
        next costume
`,
    'Its name': `
when I receive "update":
    switch costume to "c0"
    repeat (comp):
        next costume
`,
    Artist: `
when flag clicked:
    switch costume to "talk"
    say "Look at the two big squares. Complements make each other look BRIGHTER." for 5 seconds
    say "Mix them as paint, though, and they cancel out into a brown or grey." for 5 seconds
    say "Van Gogh used clashing reds and greens in The Night Café (1888) to show strong feelings." for 5 seconds
    say "This wheel is for paint. Light mixes differently: screens use red, green and blue." for 5 seconds
    switch costume to "idle"

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "What is the complement of BLUE?" and wait
    if ((answer) contains "orange" ?) then:
        change "score" by 1
        say "Yes! Blue and orange." for 1.5 seconds
    else:
        say "It's orange, opposite blue." for 2 seconds
    ask "What is the complement of RED?" and wait
    if ((answer) contains "green" ?) then:
        change "score" by 1
        say "Right! Red and green." for 1.5 seconds
    else:
        say "It's green." for 2 seconds
    ask "What is the complement of YELLOW?" and wait
    if (((answer) contains "violet" ?) or ((answer) contains "purple" ?)) then:
        change "score" by 1
        say "Yes! Yellow and violet (purple)." for 1.5 seconds
    else:
        say "It's violet, also called purple." for 2 seconds
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 3!")
`,
  },
  picture: [[150]],
  check: [{ frames: 330 }, { press: 'right arrow' }, { frames: 10 }, { press: 'q' }, { frames: 10 }, { answer: 'orange' }, { frames: 60 },
    { answer: 'green' }, { frames: 60 }, { answer: 'purple' }, { frames: 60 }, { expect: { score: 3, seg: 1 } }],
};

// =================================================================================================
// 6. SEURAT'S DOTS (Art & Music, 9-12)
// =================================================================================================

function galleryBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#1f4a52', '#2c6068', '#1a3a40']);
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)'; ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  // The gold frame round the canvas (stage x -145..145, y -50..145).
  ctx.fillStyle = gradient(ctx, 0, 40, 0, 500, ['#f7d774', '#b8862a', '#f0c860', '#9a6a1a']);
  ctx.fillRect(170, 18, 620, 476);
  ctx.strokeStyle = '#6b4410'; ctx.lineWidth = 5; ctx.strokeRect(170, 18, 620, 476);
  ctx.strokeRect(186, 34, 588, 444);
  ctx.fillStyle = '#fbf6e8'; ctx.fillRect(190, 70 - 40, 580, 430);
  // A floor bench line and a plaque.
  ctx.fillStyle = '#3a2412'; ctx.fillRect(0, 640, w, 80);
  ctx.fillStyle = '#f3e7c8'; ctx.beginPath(); ctx.roundRect(318, 474, 324, 28, 6); ctx.fill();
  ctx.strokeStyle = '#6b4410'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'In the style of Georges Seurat (1859-1891)', 480, 488, 15, '#5a3a14', 700, 'center', 'Georgia, serif');
}

const PALETTE = [['red', '#e8262a'], ['orange', '#ff8c1a'], ['yellow', '#ffe11a'], ['green', '#2fae3e'], ['blue', '#1f5fd1'], ['violet', '#8a3fd0'], ['white', '#ffffff']];

// Zones of the painting, and the PURE colours each is made of: never a mixed paint.
const ZONES = [
  ['grass', ['#36a845', '#b5d930', '#ffe14a']],
  ['shadow', ['#1f7a4a', '#3d5be0', '#8a5ad0']],
  ['water', ['#2a62d1', '#ffffff', '#2fb3a8']],
  ['sky', ['#3f7fe0', '#9cc8ff', '#c9b6ff']],
  ['trunk', ['#d8402a', '#ff8a1f', '#1f8a3a']],
  ['tree', ['#1f8a3a', '#5cc24a', '#2b55c8']],
  ['sun', ['#ffd21f', '#ff9a1f', '#fff6c2']],
];

function dotPot(col, name) {
  return paint(84, 90, (ctx) => {
    ctx.fillStyle = '#e8e0d0'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(10, 30, 64, 52, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(42, 32, 32, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, name, 42, 62, 13);
  });
}

const seurat = {
  id: 'seurat-dots', title: "Seurat's Dots", kind: 'Art', grades: [9, 12], subject: 'Art & Music',
  blurb: 'Watch a park scene appear from thousands of dots of pure colour, then dab your own and see the colours mix in your eye.',
  learn: 'Pointillism, the Neo-Impressionist method Georges Seurat developed in the 1880s: small dots of unmixed colour placed side by side, so the colours blend in the viewer\'s eye rather than on the palette.',
  backdrops: [{ name: 'Gallery', paint: galleryBackdrop }],
  variables: { paint: '#1f5fd1', dot: 6, score: 0, done: 0 },
  monitors: [['dot', 'normal', 8, 8], ['score', 'normal', 8, 34]],
  sounds: ['tune-chill'],
  sprites: [
    { name: 'Painter', costumes: [['dot', circle(3, '#1e2a3a', null)]], x: 0, y: 0, visible: false, variables: { r: 1, zone: '' } },
    { name: 'Brush', costumes: [['brush', emoji('🖌️', 60)]], x: 200, y: 40, size: 80, variables: { } },
    ...PALETTE.map(([n, col], i) => ({ name: n[0].toUpperCase() + n.slice(1), costumes: [['pot', dotPot(col, n)]], x: -195 + i * 65, y: -90, size: 80, sounds: ['pop'] })),
    { name: 'Curator', lib: 'toon-sam', use: ['idle', 'talk', 'cheer0', 'think'], x: -205, y: 40, size: 40 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "dot" to 6
    set "done" to 0
    set "score" to 0
    show caption "Pointillism: in the 1880s Georges Seurat painted with tiny dots of PURE colour, side by side, instead of mixing paint on a palette."
    play sound "tune-chill" until done

when "d" key pressed:
    if ((dot) > 4) then:
        set "dot" to 3
        show caption "Tiny dots! From a distance they blend more smoothly in your eye."
    else:
        set "dot" to 10
        show caption "Big dots: now you can see every colour on its own."

when "c" key pressed:
    erase all
    show caption "A fresh canvas. Click a paint pot, then hold the mouse down on the canvas to dab dots."
`,
    Painter: `
when flag clicked:
    erase all
    hide
    repeat 24:
        create clone of "myself"
    wait 5 seconds
    set "done" to 1
    show caption "Lean back from the screen. The grass looks yellow-green, and the trunk's red and green dots read as brown. The mixing happens in YOUR EYE."

when I start as a clone:
    set pen size to 6
    repeat 120:
        go to x: (pick random -144 to 144) y: (pick random -48 to 144)
        set "zone" to "grass"
        if ((((x position) > -125) and ((x position) < -30)) and ((y position) < 0)) then:
            set "zone" to "shadow"
        if ((y position) > 25) then:
            set "zone" to "water"
        if ((y position) > 60) then:
            set "zone" to "sky"
        if ((((x position) > -87) and ((x position) < -73)) and ((y position) < 25)) then:
            set "zone" to "trunk"
        if (((((x position) + 80) * ((x position) + 80)) + (((y position) - 45) * ((y position) - 45))) < 1100) then:
            set "zone" to "tree"
        if (((((x position) - 85) * ((x position) - 85)) + (((y position) - 112) * ((y position) - 112))) < 420) then:
            set "zone" to "sun"
        set "r" to (pick random 1 to 3)
${ZONES.map(([z, cols]) => cols.map((c, i) => `        if (((zone) = "${z}") and ((r) = ${i + 1})) then:
            set pen color to "${c}"`).join('\n')).join('\n')}
        pen down
        pen up
    delete this clone
`,
    Brush: `
when flag clicked:
    set pen color to (paint)
    go to "front" layer
    forever:
        go to x: ((mouse x) + 12) y: ((mouse y) + 12)
        if ((((done) = 1) and (mouse down?)) and (((mouse y) > -48) and ((mouse y) < 144))) then:
            if (((mouse x) > -144) and ((mouse x) < 144)) then:
                set pen size to (dot)
                set pen color to (paint)
                go to x: ((mouse x) + (pick random -8 to 8)) y: ((mouse y) + (pick random -8 to 8))
                pen down
                pen up
`,
    ...Object.fromEntries(PALETTE.map(([n, col]) => [n[0].toUpperCase() + n.slice(1), `
when this sprite clicked:
    start sound "pop"
    set "paint" to "${col}"
    repeat 2:
        change size by 10
        wait 0.08 seconds
        change size by -10
`])),
    Curator: `
when flag clicked:
    switch costume to "talk"
    say "Seurat's most famous painting, A Sunday on La Grande Jatte, took him about two years." for 5 seconds
    say "He read the colour science of his day, like the chemist Michel-Eugène Chevreul." for 5 seconds
    say "Try it: put RED dots right next to BLUE dots, then lean back. Press D for dot size, C to clear, Q for a quiz." for 6 seconds
    switch costume to "idle"

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "In pointillism, where do the colours mix: on the palette, or in the viewer's eye?" and wait
    if ((answer) contains "eye" ?) then:
        change "score" by 1
        say "Yes, in the eye!" for 1.5 seconds
    else:
        say "In the viewer's eye." for 2 seconds
    ask "Lots of red and blue dots side by side look like what colour from far away?" and wait
    if (((answer) contains "purple" ?) or ((answer) contains "violet" ?)) then:
        change "score" by 1
        say "Right, purple!" for 1.5 seconds
    else:
        say "They read as purple." for 2 seconds
    ask "Which French painter developed this style in the 1880s?" and wait
    if ((answer) contains "seurat" ?) then:
        change "score" by 1
        say "Georges Seurat, yes!" for 1.5 seconds
    else:
        say "Georges Seurat." for 2 seconds
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 3!")
`,
  },
  picture: [[170]],
  check: [{ frames: 200 }, { click: 'Red' }, { press: 'd' }, { frames: 10 }, { press: 'q' }, { frames: 10 }, { answer: 'in the eye' }, { frames: 60 },
    { answer: 'purple' }, { frames: 60 }, { answer: 'Seurat' }, { frames: 60 }, { expect: { score: 3, dot: 3, done: 1 } }],
};

// =================================================================================================
// 7. THE SENTENCE MACHINE (Language Arts, 3-5)
// =================================================================================================

const PARTS = {
  Adjective: { colour: '#7ee08a', x: -110, words: ['tiny', 'giant', 'glowing', 'ghostly'],
    tip: 'ADJECTIVES describe a noun: what kind, how big, what it looks like.' },
  Noun: { colour: '#8fc8ff', x: -15, words: ['dragon', 'robot', 'penguin', 'cat'],
    tip: 'NOUNS name a person, place, animal or thing.' },
  Verb: { colour: '#ff8f8f', x: 80, words: ['jumps', 'spins', 'dances', 'sings'],
    tip: 'VERBS are action words. They tell what the noun DOES.' },
  Adverb: { colour: '#ffc06a', x: 180, words: ['slowly', 'quickly', 'happily', 'sadly'],
    tip: 'ADVERBS describe a verb: HOW it happens. Lots of them end in -ly.' },
};
const ACTORS = [['dragon', '🐉'], ['robot', '🤖'], ['penguin', '🐧'], ['cat', '🐈']];

function sentenceBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#fff3c4', '#ffe0ec', '#d8ecff']);
  ctx.fillRect(0, 0, w, h);
  // Bunting.
  const flags = ['#ff6b6b', '#ffc93c', '#5ccf5c', '#4d8dff', '#a35cff'];
  ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 14); ctx.quadraticCurveTo(480, 50, 960, 14); ctx.stroke();
  for (let i = 0; i < 20; i++) {
    const x = 24 + i * 48;
    const y = 14 + 36 * (1 - Math.pow((x - 480) / 480, 2)) * 0.9;
    shape(ctx, [[x - 14, y], [x + 14, y], [x, y + 26]], flags[i % 5], null);
  }
  // The word track the cards sit on, and a tag under each card.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath(); ctx.roundRect(20, 46, 920, 136, 22); ctx.fill();
  ctx.strokeStyle = '#c8a0d8'; ctx.lineWidth = 4; ctx.stroke();
  const tags = [['ARTICLE', '', '#bbbbbb', -195], ['ADJECTIVE', 'describes a noun', PARTS.Adjective.colour, PARTS.Adjective.x], ['NOUN', 'person, place, thing', PARTS.Noun.colour, PARTS.Noun.x], ['VERB', 'an action', PARTS.Verb.colour, PARTS.Verb.x], ['ADVERB', 'how it is done', PARTS.Adverb.colour, PARTS.Adverb.x]];
  for (const [t, sub, col, x] of tags) {
    const px = (x + 240) * 2;
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(px - 78, 128, 156, 26, 13); ctx.fill();
    text(ctx, t, px, 142, 17);
    if (sub) text(ctx, sub, px, 168, 14, '#5a3a6a', 600);
  }
  // The little theatre where the sentence is acted out.
  ctx.fillStyle = '#9a5a2a'; ctx.beginPath(); ctx.ellipse(480, 520, 260, 46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c47a3a'; ctx.beginPath(); ctx.ellipse(480, 508, 250, 40, 0, 0, Math.PI * 2); ctx.fill();
  const spot = ctx.createRadialGradient(480, 420, 20, 480, 420, 240);
  spot.addColorStop(0, 'rgba(255, 255, 210, 0.75)'); spot.addColorStop(1, 'rgba(255, 255, 210, 0)');
  ctx.fillStyle = spot; ctx.fillRect(200, 220, 560, 330);
}

function partScript(part, varName) {
  const p = PARTS[part];
  return `
when flag clicked:
    switch costume to "${p.words[0]}"
    set "${varName}" to 1

when this sprite clicked:
    start sound "pop"
    next costume
    set "${varName}" to (costume "number")
    show caption "${p.tip}"
    repeat 2:
        change size by 8
        wait 0.06 seconds
        change size by -8
`;
}

const sentence = {
  id: 'sentence-machine', title: 'The Sentence Machine', kind: 'Animation', grades: [3, 5], subject: 'Language Arts',
  blurb: 'Click the word cards to build a silly sentence, then watch it acted out: tiny dragons, giant penguins, robots that sing.',
  learn: 'The parts of speech in a sentence: nouns name things, verbs are actions, adjectives describe nouns and adverbs describe how the action happens.',
  backdrops: [{ name: 'Word theatre', paint: sentenceBackdrop }],
  variables: { adj: 1, noun: 1, verb: 1, adv: 1, score: 0 },
  monitors: [['score', 'normal', 8, 100]],
  sounds: ['tune-playful'],
  sprites: [
    { name: 'The', costumes: [['the', label('The', '#eeeeee', INK, 30)]], x: -195, y: 140 },
    ...Object.entries(PARTS).map(([part, p]) => ({ name: part, costumes: p.words.map((wd) => [wd, label(part === 'Adverb' ? `${wd}.` : wd, p.colour, INK, 30)]), x: p.x, y: 140, sounds: ['pop'] })),
    { name: 'Actor', costumes: ACTORS.map(([n, ch]) => [n, emoji(ch, 150)]), x: 0, y: -30, size: 100, rotationStyle: 'all around', variables: { spd: 1 }, sounds: ['boing', 'whoosh'] },
    { name: 'Go', costumes: [['button', label('▶ Act it out!', '#ffc93c', INK, 26)]], x: 172, y: -70, sounds: ['click'] },
    { name: 'Teacher', lib: 'toon-sam', use: ['idle', 'talk', 'cheer0', 'think'], x: -192, y: -55, size: 45 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    show caption "Click a coloured word card to change it. Then click 'Act it out!' to see your sentence come alive."
    play sound "tune-playful" until done
`,
    Adjective: partScript('Adjective', 'adj'),
    Noun: partScript('Noun', 'noun'),
    Verb: partScript('Verb', 'verb'),
    Adverb: partScript('Adverb', 'adv'),
    Go: `
when this sprite clicked:
    start sound "click"
    broadcast "act"
`,
    Actor: `
when flag clicked:
    go to x: 0 y: -30
    switch costume to "dragon"
    point in direction 90
    set size to 100 %
    clear graphic effects

when this sprite clicked:
    broadcast "act"

when I receive "act":
    stop "other scripts in sprite"
    show caption (join (join (join (join "The " ("costume name" of "Adjective")) (join " " ("costume name" of "Noun"))) (join " " ("costume name" of "Verb"))) (join (join " " ("costume name" of "Adverb")) "."))
    go to x: 0 y: -30
    point in direction 90
    clear graphic effects
    set size to 100 %
    say ""
    switch costume to "dragon"
    repeat ((noun) - 1):
        next costume
    if ((adj) = 1) then:
        set size to 55 %
    if ((adj) = 2) then:
        set size to 165 %
    if ((adj) = 3) then:
        set "brightness" effect to 45
    if ((adj) = 4) then:
        set "ghost" effect to 65
    set "spd" to 1
    if ((adv) = 2) then:
        set "spd" to 4
    if ((adv) = 3) then:
        set "spd" to 2
        say "Wheee!"
    if ((adv) = 4) then:
        say "Boo hoo..."
    if ((verb) = 1) then:
        start sound "boing"
        repeat 3:
            repeat (24 / (spd)):
                change y by (2.5 * (spd))
            repeat (24 / (spd)):
                change y by (-2.5 * (spd))
    if ((verb) = 2) then:
        start sound "whoosh"
        repeat (72 / (spd)):
            turn right (10 * (spd)) degrees
    if ((verb) = 3) then:
        repeat 3:
            repeat (8 / (spd)):
                change x by (3 * (spd))
            repeat (16 / (spd)):
                change x by (-3 * (spd))
            repeat (8 / (spd)):
                change x by (3 * (spd))
    if ((verb) = 4) then:
        set instrument to "flute"
        say "♪ La la la! ♪"
        play note 60 for (0.6 / (spd)) beats
        play note 64 for (0.6 / (spd)) beats
        play note 67 for (0.6 / (spd)) beats
        play note 72 for (1.2 / (spd)) beats
    point in direction 90
    go to x: 0 y: -30
    say ""
`,
    Teacher: `
when flag clicked:
    switch costume to "talk"
    say "Every sentence needs a NOUN (who) and a VERB (what they do)." for 4 seconds
    say "Adjectives and adverbs add the fun details! Press Q for a quiz." for 4 seconds
    switch costume to "idle"

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    show caption "Quiz sentence: The tiny dragon dances happily."
    ask "In 'The tiny dragon dances happily', which word is the VERB?" and wait
    if ((answer) contains "danc" ?) then:
        change "score" by 1
        say "Yes, dances is the action!" for 1.5 seconds
    else:
        say "The verb is dances: it is the action." for 2 seconds
    ask "Which word is the NOUN?" and wait
    if ((answer) contains "dragon" ?) then:
        change "score" by 1
        say "Right, dragon names a thing!" for 1.5 seconds
    else:
        say "The noun is dragon." for 2 seconds
    ask "Which word is the ADJECTIVE?" and wait
    if ((answer) contains "tiny" ?) then:
        change "score" by 1
        say "Yes, tiny describes the dragon!" for 1.5 seconds
    else:
        say "The adjective is tiny." for 2 seconds
    ask "Which word is the ADVERB?" and wait
    if ((answer) contains "happily" ?) then:
        change "score" by 1
        say "Yes, happily tells HOW it dances!" for 1.5 seconds
    else:
        say "The adverb is happily." for 2 seconds
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 4!")
`,
  },
  picture: [[20], [1]],
  check: [{ frames: 20 }, { click: 'Adjective' }, { click: 'Noun' }, { click: 'Verb' }, { click: 'Go' }, { frames: 40 },
    { press: 'q' }, { frames: 10 }, { answer: 'dances' }, { frames: 60 }, { answer: 'dragon' }, { frames: 60 }, { answer: 'tiny' }, { frames: 60 },
    { answer: 'happily' }, { frames: 60 }, { expect: { score: 4, noun: 2, adj: 2 } }, { click: 'Go' }, { frames: 25 }],
};

// =================================================================================================
// 8. HAIKU GARDEN (Language Arts, 6-8)
// =================================================================================================

// Each line's choices, written with a dot between syllables, and how many syllables each has.
const LINES = [
  { name: 'Line 1', y: 104, choices: [['Red leaves', 'Red leaves', 2], ['Cherry blossoms fall', 'Cher·ry blos·soms fall', 5], ['Rain taps on the window pane', 'Rain taps on the win·dow pane', 7], ['A sleepy green frog', 'A sleep·y green frog', 5]] },
  { name: 'Line 2', y: 66, choices: [['Splash!', 'Splash!', 1], ['Pink petals drift on the wind', 'Pink pet·als drift on the wind', 7], ['Quiet snow', 'Qui·et snow', 3], ['Leaps into the cool still pond', 'Leaps in·to the cool still pond', 7]] },
  { name: 'Line 3', y: 28, choices: [['The moon', 'The moon', 2], ['Spring has come at last', 'Spring has come at last', 5], ['Birds sing in the tall green trees', 'Birds sing in the tall green trees', 7], ['Ripples spreading out', 'Rip·ples spread·ing out', 5]] },
];

function gardenBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, 470, ['#ffd1dc', '#ffe8d0', '#d8f0ff']);
  ctx.fillRect(0, 0, w, 470);
  // A far mountain with snow.
  shape(ctx, [[520, 470], [720, 230], [920, 470]], '#a8b8d8', null);
  shape(ctx, [[672, 287], [720, 230], [768, 287], [745, 280], [720, 296], [695, 280]], '#ffffff', null);
  // Ground and pond.
  ctx.fillStyle = '#9fd38a'; ctx.fillRect(0, 440, w, 280);
  ctx.fillStyle = '#5aa8e8'; ctx.beginPath(); ctx.ellipse(760, 560, 170, 46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'; ctx.lineWidth = 3;
  for (const r of [30, 60]) { ctx.beginPath(); ctx.ellipse(790, 560, r, r * 0.27, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = '#3f9a4a'; ctx.beginPath(); ctx.ellipse(700, 566, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  // A cherry tree on the left.
  ctx.strokeStyle = '#6a3f2a'; ctx.lineCap = 'round';
  ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(110, 600); ctx.quadraticCurveTo(130, 420, 90, 300); ctx.stroke();
  ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(115, 420); ctx.quadraticCurveTo(170, 360, 230, 330); ctx.stroke();
  const rnd = seeded(3);
  for (let i = 0; i < 120; i++) {
    const a = rnd() * Math.PI * 2; const r = Math.sqrt(rnd());
    ctx.fillStyle = ['#ff9ac0', '#ffc2d8', '#ff7aa8', '#ffffff'][i % 4];
    ctx.beginPath(); ctx.arc(130 + Math.cos(a) * 120 * r, 300 + Math.sin(a) * 80 * r, 10 + rnd() * 8, 0, Math.PI * 2); ctx.fill();
  }
  // The poem paper.
  ctx.fillStyle = 'rgba(255, 252, 244, 0.93)';
  ctx.beginPath(); ctx.roundRect(170, 126, 620, 250, 18); ctx.fill();
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.roundRect(740, 140, 34, 34, 4); ctx.fill();
  text(ctx, '俳', 757, 158, 22, '#ffffff');
  text(ctx, 'HAIKU GARDEN', 480, 50, 40, '#b0213a');
  text(ctx, '5 syllables  ·  7 syllables  ·  5 syllables', 480, 96, 22, '#6a3f5a', 600);
}

function lineScript(l, n) {
  return `
when flag clicked:
    switch costume to "${l.choices[0][0]}"
    set "count" to ${l.choices[0][2]}

when this sprite clicked:
    start sound "pop"
    next costume
    set "count" to (letter (costume "number") of "${l.choices.map((c) => c[2]).join('')}")
    set "line${n}" to 0
`;
}

const haiku = {
  id: 'haiku-garden', title: 'Haiku Garden', kind: 'Story', grades: [6, 8], subject: 'Language Arts',
  blurb: 'Click each line of a poem to change it, then clap out the syllables. Get 5-7-5 and the cherry blossoms fall.',
  learn: 'What a syllable is and how to count one by clapping, and the form of a haiku: three lines of 5, 7 and 5 syllables in English, often with a word for a season.',
  backdrops: [{ name: 'Japanese garden', paint: gardenBackdrop }],
  variables: { line1: 0, line2: 0, line3: 0, haiku: 0, score: 0 },
  monitors: [['line1', 'large', 8, 62], ['line2', 'large', 8, 100], ['line3', 'large', 8, 138]],
  sounds: ['tune-wonder', 'chime'],
  sprites: [
    ...LINES.map((l, i) => ({ name: l.name, costumes: l.choices.map(([nm, shown]) => [nm, label(shown, ['#ffe4ee', '#e4ffe6', '#e4f2ff'][i], INK, 31)]), x: 0, y: l.y, variables: { count: 0 }, sounds: ['pop'] })),
    { name: 'Clapper', costumes: [['clap', emoji('👏', 70)]], x: 185, y: 104, size: 70, visible: false, sounds: ['clap'] },
    { name: 'Clap button', costumes: [['button', label('👏 Clap the syllables', '#ffc93c', INK, 24)]], x: 140, y: -62, sounds: ['click'] },
    { name: 'Blossom', costumes: [['b', emoji('🌸', 40)]], x: 0, y: 190, visible: false },
    { name: 'Poet', lib: 'toon-maya', use: ['idle', 'talk', 'cheer0', 'think'], x: -195, y: -55, size: 42, sounds: ['chime'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "line1" to 0
    set "line2" to 0
    set "line3" to 0
    set "haiku" to 0
    show caption "A HAIKU is a short poem from Japan. In English it has 3 lines of 5, 7 and 5 SYLLABLES (beats). Click a line to change it."
`,
    ...Object.fromEntries(LINES.map((l, i) => [l.name, lineScript(l, i + 1)])),
    'Clap button': `
when this sprite clicked:
    start sound "click"
    broadcast "clap" and wait
    if ((((line1) = 5) and ((line2) = 7)) and ((line3) = 5)) then:
        set "haiku" to 1
        broadcast "haiku"
    else:
        set "haiku" to 0
        show caption "Not 5-7-5 yet. Change the line with the wrong number of claps, then clap again."
`,
    Clapper: `
when I receive "clap":
    show caption "Clap once for each syllable. The dots split each word into its syllables."
${[1, 2, 3].map((n) => `    set "line${n}" to 0
    go to x: 190 y: ${LINES[n - 1].y}
    show
    repeat ("count" of "Line ${n}"):
        start sound "clap"
        change "line${n}" by 1
        set size to 85 %
        wait 0.18 seconds
        set size to 70 %
        wait 0.18 seconds
    wait 0.3 seconds`).join('\n')}
    hide
`,
    Blossom: `
when flag clicked:
    hide

when I receive "haiku":
    repeat 25:
        create clone of "myself"
        wait 0.12 seconds

when I start as a clone:
    go to x: (pick random -230 to 230) y: 185
    set size to (pick random 50 to 110) %
    show
    repeat until ((y position) < -120):
        change y by -3
        change x by (pick random -2 to 2)
        turn right 4 degrees
    delete this clone
`,
    Poet: `
when flag clicked:
    switch costume to "talk"
    say "Haiku come from Japan. Matsuo Bashō, who lived in the 1600s, is the most famous haiku poet." for 5 seconds
    say "Japanese haiku count sound units, not quite syllables. In English we count syllables." for 5 seconds
    switch costume to "idle"

when I receive "haiku":
    switch costume to "cheer0"
    start sound "chime"
    show caption (join (join (join ("costume name" of "Line 1") " / ") (join ("costume name" of "Line 2") " / ")) ("costume name" of "Line 3"))
    say "5-7-5: a haiku! Most haiku also have a season word, a KIGO. Can you spot yours? Press Q for a quiz." for 6 seconds
    switch costume to "idle"

when "q" key pressed:
    set "score" to 0
    switch costume to "think"
    ask "Clap it: how many syllables are in BUTTERFLY?" and wait
    if ((answer) = 3) then:
        change "score" by 1
        say "Yes! but-ter-fly." for 1.5 seconds
    else:
        say "Three: but-ter-fly." for 2 seconds
    ask "How many syllables are in HAIKU?" and wait
    if ((answer) = 2) then:
        change "score" by 1
        say "Right! hai-ku." for 1.5 seconds
    else:
        say "Two: hai-ku." for 2 seconds
    ask "How many syllables are in the middle line of a haiku?" and wait
    if ((answer) = 7) then:
        change "score" by 1
        say "Yes, seven!" for 1.5 seconds
    else:
        say "Seven: 5, 7, then 5." for 2 seconds
    switch costume to "cheer0"
    say (join (join "You scored " (score)) " out of 3!")
`,
  },
  picture: [[60]],
  check: [{ frames: 30 }, { click: 'Line 1' }, { click: 'Line 1' }, { click: 'Line 1' }, { click: 'Line 2' }, { click: 'Line 2' }, { click: 'Line 2' },
    { click: 'Line 3' }, { click: 'Line 3' }, { click: 'Line 3' }, { click: 'Clap button' }, { frames: 300 }, { expect: { haiku: 1, line2: 7 } },
    { press: 'q' }, { frames: 10 }, { answer: '3' }, { frames: 60 }, { answer: '2' }, { frames: 60 }, { answer: '7' }, { frames: 40 }, { expect: { score: 3 } }],
};

// =================================================================================================
// 9. ETHOS, PATHOS, LOGOS (Language Arts, 9-12)
// =================================================================================================

const CLAIMS = [
  ['ethos', 'As a dentist for twenty years, I tell all\nmy patients the same thing: brush twice a day.'],
  ['pathos', 'Imagine a puppy shivering alone in the\ncold tonight. Please, give a pet a home.'],
  ['logos', 'Bikes give off no exhaust, so more bike\nlanes would mean cleaner air for our town.'],
  ['pathos', "Don't let your little sister down.\nBuckle up, every single trip."],
  ['ethos', 'Trusted by nurses and firefighters\nacross the country.'],
  ['logos', 'Our class survey found most students skip\nbreakfast, so a breakfast club would be used.'],
];
const APPEALS = [
  ['Ethos', '🎓', 'who is speaking', '#8fc8ff', -150, 'ETHOS: trust in the SPEAKER, their character and expertise.'],
  ['Pathos', '❤️', 'feelings', '#ff9a9a', 0, 'PATHOS: an appeal to the audience\'s EMOTIONS.'],
  ['Logos', '📊', 'facts and reasons', '#9ae0a0', 150, 'LOGOS: an appeal to LOGIC, evidence and reasons.'],
];

function templeBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#7ec8ff', '#d8f0ff', '#fff4dc']);
  ctx.fillRect(0, 0, w, h);
  // Pediment and columns of a Greek temple.
  shape(ctx, [[60, 70], [480, 8], [900, 70]], '#f4efe4', '#a89a80', 4);
  ctx.fillStyle = '#e8e0cc'; ctx.fillRect(60, 70, 840, 24);
  for (let i = 0; i < 8; i++) {
    const x = 96 + i * 110;
    ctx.fillStyle = gradient(ctx, x - 26, 0, x + 26, 0, ['#d8d0bc', '#ffffff', '#cfc6b0']);
    ctx.fillRect(x - 24, 94, 48, 460);
    ctx.strokeStyle = 'rgba(150, 140, 120, 0.5)'; ctx.lineWidth = 2;
    for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(x + dx, 100); ctx.lineTo(x + dx, 550); ctx.stroke(); }
    ctx.fillStyle = '#e8e0cc'; ctx.fillRect(x - 32, 94, 64, 14); ctx.fillRect(x - 32, 546, 64, 14);
  }
  // Steps.
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#e0d8c4' : '#ece4d0'; ctx.fillRect(20 - i * 10, 560 + i * 40, 920 + i * 20, 40); }
  text(ctx, 'THE ART OF PERSUASION', 480, 50, 24, '#6a5a3a');
}

function appealBadge(word, ch, sub, fill) {
  return paint(220, 200, (ctx) => {
    ctx.beginPath(); ctx.arc(110, 100, 94, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.font = '62px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, 110, 64);
    text(ctx, word.toUpperCase(), 110, 124, 32);
    text(ctx, sub, 110, 158, 18, '#2a3a4a', 600);
  });
}

function appealScript([word, , , , , def], key) {
  const pick = `
    if ((round) < 7) then:
        if ((mode) = "${word.toLowerCase()}") then:
            if ((missed) = 0) then:
                change "score" by 1
            start sound "coin"
            show caption "${def}"
            repeat 3:
                change size by 10
                wait 0.06 seconds
                change size by -10
            broadcast "next"
        else:
            set "missed" to 1
            start sound "hit"
            say "Not this one. Is it about WHO is speaking, FEELINGS, or REASONS?" for 2.5 seconds`;
  return `
when this sprite clicked:${pick}

when "${key}" key pressed:${pick}
`;
}

const persuasion = {
  id: 'ethos-pathos-logos', title: 'Ethos, Pathos, Logos', kind: 'Quiz', grades: [9, 12], subject: 'Language Arts',
  blurb: 'Six persuasive messages, three ways to persuade. Sort each one: does it lean on trust, feelings, or reasons?',
  learn: 'Aristotle\'s three modes of persuasion: ethos (the speaker\'s credibility), pathos (the audience\'s emotions) and logos (logic and evidence), and how to spot which one an argument is using.',
  backdrops: [{ name: 'Temple', paint: templeBackdrop }],
  variables: { round: 0, mode: '', missed: 0, score: 0 },
  monitors: [['score', 'normal', 8, 8]],
  sounds: ['tune-chill', 'win'],
  sprites: [
    { name: 'Claim', costumes: [['start', label('Click a badge, or press 1, 2 or 3.\nIs it ETHOS, PATHOS or LOGOS?', '#fffaf0', INK, 24)], ...CLAIMS.map(([, t], i) => [`c${i + 1}`, label(t, '#fffaf0', INK, 24)]), ['done', label('All six sorted!\nReal arguments often use all three.', '#fff3c4', INK, 24)]], x: 0, y: 92, sounds: ['whoosh'] },
    ...APPEALS.map(([word, ch, sub, fill, x]) => ({ name: word, costumes: [['badge', appealBadge(word, ch, sub, fill)]], x, y: -52, size: 100, sounds: ['coin', 'hit'] })),
    { name: 'Coach', lib: 'toon-leo', use: ['idle', 'talk', 'cheer0', 'think'], x: 205, y: 120, size: 36 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    set "round" to 0
    set "missed" to 0
    set "mode" to ""
    show caption "Over 2,300 years ago the Greek thinker Aristotle described three ways to persuade: ETHOS, PATHOS and LOGOS."
    start sound "tune-chill"
    wait 5 seconds
    broadcast "next"

when I receive "next":
    change "round" by 1
    set "missed" to 0
${CLAIMS.map(([m], i) => `    if ((round) = ${i + 1}) then:
        set "mode" to "${m}"`).join('\n')}
    if ((round) = 7) then:
        set "mode" to ""
        start sound "win"
        show caption (join (join "You scored " (score)) " out of 6 on the first try. Good readers notice which appeal is being used on them!")
`,
    Claim: `
when flag clicked:
    switch costume to "start"

when I receive "next":
    wait 1 seconds
    start sound "whoosh"
    switch costume to "start"
    repeat (round):
        next costume
    set "ghost" effect to 100
    repeat 10:
        change "ghost" effect by -10
`,
    ...Object.fromEntries(APPEALS.map((a, i) => [a[0], appealScript(a, String(i + 1))])),
    Coach: `
when flag clicked:
    switch costume to "talk"
    say "Ask: is this message about WHO is talking, how I FEEL, or the REASONS?" for 5 seconds
    switch costume to "idle"

when I receive "next":
    if ((round) = 7) then:
        switch costume to "cheer0"
        say "Now try writing one message that uses all three!" for 5 seconds
        switch costume to "idle"
`,
  },
  picture: [[200]],
  check: [{ frames: 200 }, { click: 'Ethos' }, { frames: 40 }, { click: 'Logos' }, { frames: 20 }, { click: 'Pathos' }, { frames: 40 }, { press: '3' }, { frames: 40 },
    { click: 'Pathos' }, { frames: 40 }, { click: 'Ethos' }, { frames: 40 }, { click: 'Logos' }, { frames: 60 }, { expect: { score: 5, round: 7 } }],
};


// =================================================================================================
// ROUND 2 (per Rich, 2026-11-28): ten more.
//   History & Geography: Treasure Island Map Skills (3-5), Build a Roman Aqueduct (6-8),
//                        Checks and Balances (9-12), Eight Billion People (9-12)
//   Art & Music:         The Beat Maker (3-5), One-Point Perspective (6-8), The Maths of a Scale (9-12)
//   Language Arts:       ABC Order Detectives (3-5), The Plot Mountain (6-8), Greek and Latin Roots (9-12)
// =================================================================================================

const EMOJI_FACE = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
const px2 = (x) => (x + 240) * 2;   // stage x to backdrop pixels
const py2 = (y) => (180 - y) * 2;   // stage y to backdrop pixels

function emojiAt(ctx, ch, x, y, px) {
  ctx.font = `${px}px ${EMOJI_FACE}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.fillText(ch, x, y);
}

function outlined(ctx, s, x, y, px, fill = '#ffffff', align = 'center') {
  ctx.font = `700 ${px}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = px / 5; ctx.strokeStyle = INK;
  ctx.strokeText(s, x, y);
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}

// A round button with a letter or a short word on it.
function roundButton(word, fill, r = 26, px = 30) {
  return paint(r * 2 + 8, r * 2 + 8, (ctx, w, h) => {
    ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, word, w / 2, h / 2 + 2, px);
  });
}

// =================================================================================================
// 10. TREASURE ISLAND MAP SKILLS (History & Geography, 3-5)
// =================================================================================================

// The grid: column c (A..H) and row r (1..5) is the square centred on stage (-160 + 40c, -50 + 40r).
const cellX = (c) => -160 + 40 * c;
const cellY = (r) => -50 + 40 * r;

function islandBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#6fd0f5', '#3a9be0', '#2470c0']);
  ctx.fillRect(0, 0, w, h);
  const rnd = seeded(21);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) { const x = rnd() * w; const y = rnd() * h; ctx.beginPath(); ctx.arc(x, y, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  // The island: a sandy beach round a green middle.
  const blob = (s) => {
    const pts = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const r = s * (1 + 0.05 * Math.sin(a * 5 + 1) + 0.035 * Math.cos(a * 3));
      pts.push([430 + Math.cos(a) * 400 * r, 300 + Math.sin(a) * 252 * r]);
    }
    return pts;
  };
  ctx.lineJoin = 'round';
  shape(ctx, blob(1.04), '#bfe8ff', null);
  shape(ctx, blob(1), '#f4dd9a', '#c8a050', 5);
  shape(ctx, blob(0.88), '#8fd06a', '#5aa040', 4);
  ctx.fillStyle = '#6fbf52';
  for (let i = 0; i < 60; i++) { const a = rnd() * Math.PI * 2; const r = Math.sqrt(rnd()) * 0.8; ctx.beginPath(); ctx.arc(430 + Math.cos(a) * 400 * r, 300 + Math.sin(a) * 252 * r, 6 + rnd() * 8, 0, Math.PI * 2); ctx.fill(); }
  // A lake at E3, and the treasure's X at G2.
  ctx.fillStyle = '#4fa8e8'; ctx.beginPath(); ctx.ellipse(px2(cellX(4)), py2(cellY(2)), 52, 32, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#2f6db5'; ctx.stroke();
  const tx = px2(cellX(6)); const ty = py2(cellY(1));
  rope(ctx, () => { ctx.beginPath(); ctx.moveTo(tx - 22, ty - 22); ctx.lineTo(tx + 22, ty + 22); ctx.moveTo(tx + 22, ty - 22); ctx.lineTo(tx - 22, ty + 22); }, '#e02a2a', 9);
  // The grid, its letters and numbers.
  ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.lineWidth = 2;
  for (let c = 0; c <= 8; c++) { ctx.beginPath(); ctx.moveTo(120 + c * 80, 100); ctx.lineTo(120 + c * 80, 500); ctx.stroke(); }
  for (let r = 0; r <= 5; r++) { ctx.beginPath(); ctx.moveTo(120, 100 + r * 80); ctx.lineTo(760, 100 + r * 80); ctx.stroke(); }
  ctx.setLineDash([]);
  'ABCDEFGH'.split('').forEach((l, c) => outlined(ctx, l, 160 + c * 80, 84, 26));
  for (let r = 0; r < 5; r++) outlined(ctx, String(r + 1), 100, 460 - r * 80, 26);
  outlined(ctx, 'TREASURE ISLAND', 300, 34, 36, '#ffe14a');
  // The side panel: compass rose, map key and scale.
  ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.roundRect(778, 26, 172, 496, 18); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#8a5a2a'; ctx.stroke();
  const cx = px2(193); const cy = py2(105);
  ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2); ctx.fillStyle = '#ffe8b0'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a2a'; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 - Math.PI / 2;
    const tip = [cx + Math.cos(a) * 56, cy + Math.sin(a) * 56];
    const l = [cx + Math.cos(a - Math.PI / 2) * 13, cy + Math.sin(a - Math.PI / 2) * 13];
    const r = [cx + Math.cos(a + Math.PI / 2) * 13, cy + Math.sin(a + Math.PI / 2) * 13];
    shape(ctx, [tip, l, [cx, cy], r], i === 0 ? '#e0402a' : '#3a5a8a', INK, 3);
  }
  text(ctx, 'COMPASS ROSE', cx, 254, 14, '#6b3f12');
  text(ctx, 'MAP KEY', cx, 280, 22, '#6b3f12');
  const keyRows = [['⚓', 'Dock'], ['🌲', 'Forest'], ['🏠', 'Village'], ['⛰️', 'Mountain'], ['lake', 'Lake'], ['x', 'Treasure']];
  keyRows.forEach(([ch, word], i) => {
    const y = 308 + i * 27;
    if (ch === 'lake') { ctx.fillStyle = '#4fa8e8'; ctx.beginPath(); ctx.ellipse(808, y, 15, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#2f6db5'; ctx.stroke(); }
    else if (ch === 'x') rope(ctx, () => { ctx.beginPath(); ctx.moveTo(799, y - 9); ctx.lineTo(817, y + 9); ctx.moveTo(817, y - 9); ctx.lineTo(799, y + 9); }, '#e02a2a', 4);
    else emojiAt(ctx, ch, 808, y + 1, 24);
    text(ctx, word, 832, y, 20, INK, 600, 'left');
  });
  text(ctx, 'SCALE', cx, 476, 18, '#6b3f12');
  ctx.fillStyle = INK; ctx.fillRect(826, 490, 40, 10); ctx.fillStyle = '#ffffff'; ctx.fillRect(866, 490, 40, 10);
  ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.strokeRect(826, 490, 80, 10);
  text(ctx, '1 square = 1 mile', cx, 510, 15, INK, 600);
}

function dirScript(axis, d, cond, key) {
  const move = `
    start sound "pop"
    if ((moving) = 0) then:
        if (${cond}) then:
            change "${axis}" by ${d}
            change "miles" by 1
            broadcast "step"
        else:
            say "That's the edge of the map!" for 1.5 seconds`;
  return `
when this sprite clicked:${move}

when "${key}" key pressed:${move}
`;
}

const mapSkills = {
  id: 'map-skills', title: 'Treasure Island Map Skills', kind: 'Game', grades: [3, 5], subject: 'History & Geography',
  blurb: 'Read the compass rose, the map key and the scale to walk an explorer across Treasure Island to the X.',
  learn: 'The parts of a map: a compass rose shows the directions north, south, east and west, a map key (legend) explains the symbols, a scale turns squares into real distance, and grid squares like G2 name a place.',
  backdrops: [{ name: 'Treasure Island', paint: islandBackdrop }],
  variables: { gx: 0, gy: 0, mission: 1, miles: 0, score: 0, tx: 0, ty: 3, moving: 0, best: 0 },
  monitors: [['miles', 'normal', 250, 6], ['score', 'normal', 325, 6]],
  sounds: ['tune-playful', 'coin', 'win'],
  sprites: [
    { name: 'Dock', costumes: [['dock', emoji('⚓', 90)]], x: cellX(0), y: cellY(0), size: 62 },
    { name: 'Forest', costumes: [['forest', emoji('🌲', 90)]], x: cellX(0), y: cellY(3), size: 66 },
    { name: 'Village', costumes: [['village', emoji('🏠', 90)]], x: cellX(3), y: cellY(3), size: 62 },
    { name: 'Mountain', costumes: [['mountain', emoji('⛰️', 90)]], x: cellX(6), y: cellY(4), size: 70 },
    { name: 'Treasure', costumes: [['treasure', emoji('💰', 90)]], x: cellX(6) + 16, y: cellY(1) - 4, size: 60, visible: false },
    { name: 'Ship', costumes: [['ship', emoji('⛵', 80)]], x: -218, y: -70, size: 60, rotationStyle: 'left-right' },
    { name: 'Explorer', lib: 'toon-riley', use: ['idle', 'walk0', 'talk', 'cheer0', 'think'], x: cellX(0), y: cellY(0), size: 34 },
    { name: 'North', costumes: [['n', roundButton('N', '#ff8a7a', 22, 26)]], x: 193, y: 140, sounds: ['pop'] },
    { name: 'South', costumes: [['s', roundButton('S', '#8fc8ff', 22, 26)]], x: 193, y: 70, sounds: ['pop'] },
    { name: 'East', costumes: [['e', roundButton('E', '#8fc8ff', 22, 26)]], x: 229, y: 105, sounds: ['pop'] },
    { name: 'West', costumes: [['w', roundButton('W', '#8fc8ff', 22, 26)]], x: 157, y: 105, sounds: ['pop'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "gx" to 0
    set "gy" to 0
    set "mission" to 0
    set "miles" to 0
    set "score" to 0
    set "tx" to 0
    set "ty" to 3
    set "moving" to 0
    start sound "tune-playful"
    show caption "A map shows a place from above. The COMPASS ROSE shows directions, the MAP KEY shows symbols, the SCALE shows distance."
    wait 5 seconds
    set "mission" to 1
    broadcast "mission"

when I receive "arrived":
    if ((((gx) = (tx)) and ((gy) = (ty))) and (((mission) > 0) and ((mission) < 4))) then:
        start sound "coin"
        change "mission" by 1
        broadcast "mission"

when I receive "mission":
    if ((mission) = 1) then:
        show caption "You are at the DOCK, square A1. The Forest is 3 squares NORTH. Click N on the compass rose (or press the up arrow) 3 times."
    if ((mission) = 2) then:
        set "tx" to 3
        set "ty" to 3
        show caption "You reached the Forest, square A4! Find the VILLAGE in the map key, then walk there. Which direction is it?"
    if ((mission) = 3) then:
        set "tx" to 6
        set "ty" to 1
        show caption "The Village is in square D4. The treasure X is 3 squares EAST and 2 squares SOUTH of it. Go and dig it up!"
    if ((mission) = 4) then:
        broadcast "found"

when I receive "found":
    start sound "win"
    set "best" to ((("abs" of (0 - 0)) + ("abs" of (3 - 0))) + ((("abs" of (3 - 0)) + ("abs" of (3 - 3))) + (("abs" of (6 - 3)) + ("abs" of (1 - 3)))))
    show caption (join (join (join "Treasure in square G2! You walked " (miles)) " miles. 1 square = 1 mile, so the shortest trip was ") (join (best) " miles."))
    wait 5 seconds
    ask "Look at the SCALE: 1 square = 1 mile. How many miles is it from the Dock straight north to the Forest?" and wait
    if ((answer) = 3) then:
        change "score" by 1
        show caption "Yes! 3 squares, and each square is 1 mile: 3 miles."
    else:
        show caption "It is 3 squares, and each square stands for 1 mile, so 3 miles."
    ask "On a compass rose, which direction is opposite EAST?" and wait
    if ((answer) contains "west" ?) then:
        change "score" by 1
        show caption "Right! East and west are opposites, and so are north and south."
    else:
        show caption "WEST is opposite east, just as south is opposite north."
    ask "Which part of a map tells you what each symbol means? (It has two names.)" and wait
    if (((answer) contains "key" ?) or ((answer) contains "legend" ?)) then:
        change "score" by 1
        show caption "Yes: the map KEY, also called the LEGEND."
    else:
        show caption "The map KEY, also called the LEGEND, explains the symbols."
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3. Now draw a map of your own room, with a key and a compass rose!")
`,
    Explorer: `
when flag clicked:
    go to x: ${cellX(0)} y: ${cellY(0)}
    go to "front" layer
    switch costume to "talk"
    say "I'm ready to explore! Help me read the map." for 4 seconds
    switch costume to "idle"

when I receive "step":
    set "moving" to 1
    switch costume to "walk0"
    glide 0.3 secs to x: (-160 + ((gx) * 40)) y: (-50 + ((gy) * 40))
    switch costume to "idle"
    set "moving" to 0
    broadcast "arrived"

when I receive "found":
    go to "front" layer
    switch costume to "cheer0"
    say "I found the treasure!" for 3 seconds
    switch costume to "think"
`,
    North: dirScript('gy', 1, '(gy) < 4', 'up arrow'),
    South: dirScript('gy', -1, '(gy) > 0', 'down arrow'),
    East: dirScript('gx', 1, '(gx) < 7', 'right arrow'),
    West: dirScript('gx', -1, '(gx) > 0', 'left arrow'),
    Treasure: `
when flag clicked:
    hide
    set size to 60 %

when I receive "found":
    show
    repeat 4:
        change size by 10
        wait 0.08 seconds
        change size by -10
        wait 0.08 seconds
`,
    Ship: `
when flag clicked:
    go to x: -218 y: -70
    forever:
        glide 7 secs to x: -218 y: 120
        point in direction -90
        wait 1 seconds
        glide 7 secs to x: -218 y: -70
        point in direction 90
        wait 1 seconds
`,
  },
  picture: [[150]],
  check: [{ frames: 330 }, { click: 'North' }, { frames: 25 }, { click: 'North' }, { frames: 25 }, { click: 'North' }, { frames: 40 }, { expect: { mission: 2 } },
    { click: 'East' }, { frames: 25 }, { click: 'East' }, { frames: 25 }, { click: 'East' }, { frames: 40 }, { expect: { mission: 3 } },
    { click: 'East' }, { frames: 25 }, { press: 'right arrow' }, { frames: 25 }, { click: 'East' }, { frames: 25 }, { click: 'South' }, { frames: 25 }, { click: 'South' }, { frames: 360 },
    { answer: '3' }, { frames: 30 }, { answer: 'west' }, { frames: 30 }, { answer: 'the map key' }, { frames: 60 }, { expect: { score: 3, miles: 11, best: 11, mission: 4 } }],
};



// =================================================================================================
// 11. BUILD A ROMAN AQUEDUCT (History & Geography, 6-8)
// =================================================================================================

// The valley's ground height at stage x: a hill with the spring on the left, a lower hill with the
// city on the right, and a deep valley the aqueduct has to cross on arches.
const valley = (x) => -60 + 120 * Math.exp(-(((x + 215) / 55) ** 2)) + 85 * Math.exp(-(((x - 215) / 50) ** 2));
const AQ_PIERS = [-135, -70, -5, 60, 125];   // x of each pier; the channel's height there is 4 × its level
const AQ_SPRING = [-200, 16];                 // x, level
const AQ_CITY = [190, 4];
const AQ_START = [14, 15, 9, 10, 5];          // a badly built channel, to start with

function aqueductBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#8ccfff', '#cdeaff', '#fff0d0']);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(820, 80, 40, 0, Math.PI * 2); ctx.fill();
  // Far blue hills, then the valley itself.
  ctx.fillStyle = '#a8c8a0';
  ctx.beginPath(); ctx.moveTo(0, 330);
  for (let x = 0; x <= w; x += 20) ctx.lineTo(x, 300 + Math.sin(x / 90) * 30 + Math.cos(x / 41) * 12);
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, h);
  for (let x = -240; x <= 240; x += 4) ctx.lineTo(px2(x), py2(valley(x)));
  ctx.lineTo(w, h); ctx.closePath();
  ctx.fillStyle = gradient(ctx, 0, 200, 0, h, ['#7cc05a', '#5a9a40', '#4a7a32']); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#3f6a2a'; ctx.stroke();
  // A stream in the valley bottom, and cypress trees.
  ctx.fillStyle = '#5aa8e8'; ctx.beginPath(); ctx.ellipse(px2(-5), py2(-62), 90, 8, 0, 0, Math.PI * 2); ctx.fill();
  for (const x of [-232, -175, 150, 232]) {
    const gx = px2(x); const gy = py2(valley(x));
    ctx.fillStyle = '#2f6a2c'; ctx.beginPath(); ctx.ellipse(gx, gy - 34, 11, 36, 0, 0, Math.PI * 2); ctx.fill();
  }
  // The spring: a pool in the rocks on the left hilltop.
  const sx = px2(AQ_SPRING[0]); const sy = py2(AQ_SPRING[1] * 4);
  ctx.fillStyle = '#9a8a70'; ctx.beginPath(); ctx.ellipse(sx - 22, sy + 8, 40, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4fa8e8'; ctx.beginPath(); ctx.ellipse(sx - 22, sy + 4, 28, 11, 0, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'SPRING', sx + 4, sy - 30, 18, '#1f4a7a');
  text(ctx, 'BUILD A ROMAN AQUEDUCT', 230, 26, 26, '#7a3f12');
  // The notch ruler, so a level can be read off the screen.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'; ctx.beginPath(); ctx.roundRect(px2(-238), py2(80) - 8, 30, py2(0) - py2(80) + 16, 6); ctx.fill();
  for (let l = 0; l <= 20; l++) {
    const y = py2(l * 4);
    ctx.strokeStyle = INK; ctx.lineWidth = l % 4 ? 1.5 : 3;
    ctx.beginPath(); ctx.moveTo(px2(-238), y); ctx.lineTo(px2(-238) + (l % 4 ? 8 : 16), y); ctx.stroke();
    if (l % 4 === 0) text(ctx, String(l), px2(-238) + 23, y, 12, INK, 700);
  }
}

// One stone cap per pier: click its top half to raise the channel a notch, its bottom half to lower it.
function capStone() {
  return paint(48, 64, (ctx) => {
    ctx.fillStyle = '#e8d6a8'; ctx.beginPath(); ctx.roundRect(4, 4, 40, 56, 8); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, 32); ctx.lineTo(42, 32); ctx.lineWidth = 2; ctx.stroke();
    shape(ctx, [[24, 10], [36, 26], [12, 26]], '#3fa04a', INK, 2);
    shape(ctx, [[24, 54], [36, 38], [12, 38]], '#e0503a', INK, 2);
  });
}

function pierScript(i) {
  return `
when this sprite clicked:
    start sound "click"
    if ((mouse y) > (y position)) then:
        if ((L${i}) < 18) then:
            change "L${i}" by 1
    else:
        if ((L${i}) > 2) then:
            change "L${i}" by -1
    broadcast "draw"

when I receive "draw":
    set y to (((L${i}) * 4) + 18)
`;
}

// The channel and its arches, drawn with the pen whenever a level changes.
function aqueductDraw() {
  const lines = ['when I receive "draw":', '    erase all', '    pen up', '    set pen color to "#cdb98a"', '    set pen size to 14'];
  AQ_PIERS.forEach((x, i) => lines.push(`    go to x: ${x} y: ${Math.round(valley(x))}`, '    pen down', `    go to x: ${x} y: (((L${i + 1}) * 4) - 6)`, '    pen up'));
  lines.push('    set pen size to 8', '    set pen color to "#a8905e"');
  for (let i = 1; i < AQ_PIERS.length; i++) {
    const mx = (AQ_PIERS[i - 1] + AQ_PIERS[i]) / 2;
    const r = 25;
    lines.push(`    set "cy" to ((L${i}) * 4)`, `    if ((L${i + 1}) < (L${i})) then:`, `        set "cy" to ((L${i + 1}) * 4)`, `    change "cy" by -${12 + r}`);
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI - (k * Math.PI) / 8;
      lines.push(`    go to x: ${(mx + r * Math.cos(a)).toFixed(1)} y: ((cy) + ${(r * Math.sin(a)).toFixed(1)})`);
      if (k === 0) lines.push('    pen down');
    }
    lines.push('    pen up');
  }
  // The channel itself: from the spring, over each pier, to the city.
  lines.push('    set pen size to 10', '    set pen color to "#8a6a42"', `    go to x: ${AQ_SPRING[0]} y: ${AQ_SPRING[1] * 4}`, '    pen down');
  AQ_PIERS.forEach((x, i) => lines.push(`    go to x: ${x} y: ((L${i + 1}) * 4)`));
  lines.push(`    go to x: ${AQ_CITY[0]} y: ${AQ_CITY[1] * 4}`, '    pen up');
  return lines.join('\n');
}

// Test every span in order: each must drop 1 to 3 notches.
function aqueductTest() {
  const lv = ['16', 'L1', 'L2', 'L3', 'L4', 'L5', '4'].map((v) => (/^\d+$/.test(v) ? v : `(${v})`));
  const pts = [...AQ_PIERS.map((x, i) => [x, `((L${i + 1}) * 4)`]), [AQ_CITY[0], AQ_CITY[1] * 4]];
  const checks = [];
  for (let s = 1; s <= 6; s++) {
    checks.push(`    if ((bad) = 0) then:
        if ((${lv[s - 1]} - ${lv[s]}) < 1) then:
            set "bad" to ${s}
            set "why" to "uphill"
        else:
            if ((${lv[s - 1]} - ${lv[s]}) > 3) then:
                set "bad" to ${s}
                set "why" to "steep"`);
  }
  const flow = pts.map(([x, y], i) => `    if (((bad) = 0) or ((bad) > ${i + 1})) then:
        glide 0.45 secs to x: ${x} y: ${y}`).join('\n');
  return `
when I receive "test":
    set "flowed" to 0
    set "bad" to 0
    set "why" to ""
${checks.join('\n')}
    go to x: ${AQ_SPRING[0]} y: ${AQ_SPRING[1] * 4}
    show
    start sound "splash"
    set pen color to "#3fa8ff"
    set pen size to 5
    pen down
${flow}
    pen up
    if ((bad) = 0) then:
        set "flowed" to 1
        start sound "win"
        hide
        show caption "Water reaches the city! The channel drops 12 notches over 6 spans: a gentle, steady slope all the way, carried by gravity."
    else:
        start sound "hit"
        if ((why) = "uphill") then:
            show caption (join (join "Span " (bad)) " goes UPHILL or stays flat. Water only flows DOWNHILL. Click a stone: green half raises it, red half lowers it.")
        else:
            show caption (join (join "Span " (bad)) " drops too fast. Racing water wears the channel away. Each span should drop 1 to 3 notches.")
        repeat 3:
            change y by 4
            wait 0.1 seconds
            change y by -4
            wait 0.1 seconds
`;
}

const aqueduct = {
  id: 'roman-aqueduct', title: 'Build a Roman Aqueduct', kind: 'Simulation', grades: [6, 8], subject: 'History & Geography',
  blurb: 'Set the height of each arch so water runs downhill from the spring to the city, the way Roman engineers did.',
  learn: 'Roman aqueducts carried water using only gravity, so the channel had to slope gently downhill the whole way, crossing valleys on rows of arches; and how dividing the total drop by the number of spans gives an even slope.',
  backdrops: [{ name: 'Valley', paint: aqueductBackdrop }],
  variables: { L1: 14, L2: 15, L3: 9, L4: 10, L5: 5, bad: 0, why: '', flowed: 0, drop: 0 },
  sounds: ['tune-wonder', 'win', 'hit', 'splash'],
  sprites: [
    { name: 'Builder', costumes: [['dot', circle(3, '#8a6a42', null)]], x: 0, y: 0, visible: false, variables: { cy: 0 } },
    ...AQ_PIERS.map((x, i) => ({ name: `Pier ${i + 1}`, costumes: [['stone', capStone()]], x, y: AQ_START[i] * 4 + 18, size: 70, sounds: ['click'] })),
    { name: 'Water', costumes: [['drop', emoji('💧', 60)]], x: AQ_SPRING[0], y: AQ_SPRING[1] * 4, size: 45, visible: false, sounds: ['splash', 'win', 'hit'] },
    { name: 'City', costumes: [['city', emoji('🏛️', 100)]], x: 212, y: 34, size: 72 },
    { name: 'Test', costumes: [['button', label('Test the water', '#8fd0ff', INK, 22)]], x: -20, y: 148, sounds: ['click'] },
    { name: 'Chorobates', costumes: [['button', label('Use a chorobates', '#ffc93c', INK, 22)]], x: 140, y: 148, sounds: ['click'] },
    { name: 'Engineer', lib: 'toon-leo', use: ['idle', 'talk', 'think', 'cheer0'], x: -102, y: -48, size: 32 },
  ],
  scripts: {
    Stage: `
when flag clicked:
${AQ_START.map((l, i) => `    set "L${i + 1}" to ${l}`).join('\n')}
    set "flowed" to 0
    set "drop" to 0
    broadcast "draw"
    start sound "tune-wonder"
    show caption "Romans brought fresh water to their cities in AQUEDUCTS: channels that use only GRAVITY, so they must slope DOWNHILL all the way."
    wait 5 seconds
    show caption "Our builders got it wrong! Let's test it: does the water reach the city?"
    wait 2 seconds
    broadcast "test" and wait
    wait 3 seconds
    show caption "Click the green half of a stone to raise that arch a notch, the red half to lower it. Or ask the engineer's level, the chorobates."
`,
    Builder: aqueductDraw(),
    Water: `
when flag clicked:
    hide
${aqueductTest()}`,
    ...Object.fromEntries(AQ_PIERS.map((x, i) => [`Pier ${i + 1}`, pierScript(i + 1)])),
    Test: `
when this sprite clicked:
    start sound "click"
    broadcast "test"
`,
    Chorobates: `
when this sprite clicked:
    start sound "click"
    set "drop" to ((16 - 4) / 6)
${AQ_PIERS.map((x, i) => `    set "L${i + 1}" to (16 - ((drop) * ${i + 1}))`).join('\n')}
    broadcast "draw"
    show caption (join (join "Spring at 16, city at 4: a drop of 12 notches over 6 spans, so each span drops 12 ÷ 6 = " (drop)) " notches. Now test it!")
`,
    Engineer: `
when flag clicked:
    switch costume to "talk"
    say "Rome's first aqueduct, the Aqua Appia, was built in 312 BCE." for 4 seconds
    say "By the early 200s CE, eleven aqueducts brought water to the city of Rome." for 4 seconds
    switch costume to "think"

when I receive "test":
    switch costume to "think"
    wait 3.5 seconds
    if ((flowed) = 1) then:
        switch costume to "cheer0"
        say "The Pont du Gard in France is about 49 m tall. Its channel drops only about 2.5 cm in 456 m!" for 6 seconds
        say "Our slope is far steeper than a real one, so you can see it." for 4 seconds
        switch costume to "idle"
    else:
        switch costume to "talk"
        say "Arches carry the weight down into the piers, and use far less stone than a solid wall." for 5 seconds
        switch costume to "think"
`,
  },
  picture: [[480]],
  check: [{ frames: 620 }, { expect: { flowed: 0, bad: 2 } }, { click: 'Pier 2' }, { frames: 10 }, { expect: { L2: 14 } },
    { click: 'Chorobates' }, { frames: 20 }, { expect: { drop: 2, L3: 10, L5: 6 } }, { click: 'Test' }, { frames: 360 }, { expect: { flowed: 1, bad: 0 } }],
};


// =================================================================================================
// 12. CHECKS AND BALANCES (History & Geography, 9-12)
// =================================================================================================

const BRANCH_BOX = [
  ['HOUSE', '435 members', '🏛️', '#ffd6a0', -179],
  ['SENATE', '100 members', '🏛️', '#ffe6a0', -63],
  ['PRESIDENT', 'signs or vetoes', '🖋️', '#c8e6ff', 57],
  ['SUPREME COURT', '9 justices', '⚖️', '#e0d0ff', 177],
];

function capitolBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#dff1ff', '#f6f0ff', '#fff6e6']);
  ctx.fillRect(0, 0, w, h);
  // Stars along the bottom, and a soft floor.
  ctx.fillStyle = '#e8dcc8'; ctx.fillRect(0, 560, w, 160);
  const rnd = seeded(7);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w; const y = 580 + rnd() * 130;
    ctx.fillStyle = i % 2 ? 'rgba(200, 60, 60, 0.18)' : 'rgba(40, 80, 160, 0.18)';
    ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 15; const a = (k * Math.PI) / 5 - Math.PI / 2; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.fill();
  }
  // The three branches.
  const head = (s, x0, x1, fill) => {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(px2(x0), 8, px2(x1) - px2(x0), 30, 15); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, s, (px2(x0) + px2(x1)) / 2, 24, 17, '#ffffff');
  };
  head('LEGISLATIVE: CONGRESS makes laws', -234, -8, '#c0503a');
  head('EXECUTIVE', 2, 112, '#2f6db5');
  head('JUDICIAL', 120, 234, '#6a3fb0');
  BRANCH_BOX.forEach(([name, sub, ch, fill, x]) => {
    const cx = px2(x);
    ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(cx - 108, 50, 216, 150, 18); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    emojiAt(ctx, ch, cx, 96, 52);
    text(ctx, name, cx, 148, name.length > 10 ? 20 : 24);
    text(ctx, sub, cx, 176, 17, '#3a3a5a', 600);
  });
  // What the court does, written in its box's footer.
  ctx.fillStyle = '#f4eeff'; ctx.beginPath(); ctx.roundRect(px2(177) - 108, 210, 216, 70, 14); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, 'can rule that a law', px2(177), 232, 16, '#3a2a6a', 600);
  text(ctx, 'breaks the Constitution', px2(177), 256, 16, '#3a2a6a', 600);
  // The path a bill takes.
  ctx.setLineDash([10, 8]); ctx.strokeStyle = '#8a7a6a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px2(-121) - 6, 125); ctx.lineTo(px2(-121) + 6, 125); ctx.moveTo(px2(-3) - 6, 125); ctx.lineTo(px2(-3) + 6, 125); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'House votes', px2(-179), 300, 16, '#5a4a3a', 600);
  text(ctx, 'Senate votes', px2(-63), 300, 16, '#5a4a3a', 600);
}

const checks = {
  id: 'checks-and-balances', title: 'Checks and Balances', kind: 'Simulation', grades: [9, 12], subject: 'History & Geography',
  blurb: 'Set the votes in the House and Senate and the President\'s choice, then send a made-up bill through and see if it becomes law.',
  learn: 'How a bill becomes a federal law in the United States: majorities in the House and Senate, the President\'s signature or veto, a two-thirds vote of both houses to override a veto, and judicial review by the Supreme Court.',
  backdrops: [{ name: 'Three branches', paint: capitolBackdrop }],
  variables: { houseYes: 250, senateYes: 55, sign: 1, law: 0, override: 0, result: 'not sent yet', hMaj: 0, sMaj: 0, hTwo: 0, sTwo: 0, busy: 0, sOK: 0, score: 0 },
  monitors: [['houseYes', 'normal', 22, 160], ['senateYes', 'normal', 136, 160], ['result', 'normal', 8, 250], ['score', 'normal', 400, 250]],
  sounds: ['tune-chill', 'win', 'hit', 'chime'],
  sprites: [
    { name: 'House minus', costumes: [['b', roundButton('-10', '#ffb0a0', 20, 18)]], x: -210, y: 46, sounds: ['click'] },
    { name: 'House plus', costumes: [['b', roundButton('+10', '#a8e8a0', 20, 18)]], x: -148, y: 46, sounds: ['click'] },
    { name: 'Senate minus', costumes: [['b', roundButton('-5', '#ffb0a0', 20, 20)]], x: -94, y: 46, sounds: ['click'] },
    { name: 'Senate plus', costumes: [['b', roundButton('+5', '#a8e8a0', 20, 20)]], x: -32, y: 46, sounds: ['click'] },
    { name: 'President', costumes: [['sign', label('will SIGN', '#a8e8a0', INK, 20)], ['veto', label('will VETO', '#ff9a8a', INK, 20)]], x: 57, y: 46, sounds: ['click'] },
    { name: 'Send', costumes: [['button', label('Send the bill', '#ffc93c', INK, 24)]], x: -120, y: -20, sounds: ['click'] },
    { name: 'Bill', costumes: [['bill', emoji('📜', 70)]], x: -215, y: -20, size: 70 },
    { name: 'Stamp', costumes: [['law', label('IT IS A LAW!', '#5ccf5c', INK, 28)], ['dead', label('NOT A LAW', '#ff7a6a', INK, 28)]], x: 50, y: -22, visible: false, sounds: ['win', 'hit'] },
    { name: 'Clerk', lib: 'toon-maya', use: ['idle', 'talk', 'think', 'cheer0'], x: 198, y: -40, size: 34 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "houseYes" to 250
    set "senateYes" to 55
    set "sign" to 1
    set "law" to 0
    set "override" to 0
    set "busy" to 0
    set "score" to 0
    set "result" to "not sent yet"
    set "hMaj" to (("floor" of (435 / 2)) + 1)
    set "sMaj" to (("floor" of (100 / 2)) + 1)
    set "hTwo" to ("ceiling" of ((435 * 2) / 3))
    set "sTwo" to ("ceiling" of ((100 * 2) / 3))
    start sound "tune-chill"
    show caption "The US Constitution splits power into three branches, and each one can CHECK the others. Let's send a made-up bill through."
    wait 5 seconds
    broadcast "run"

when I receive "run":
    set "busy" to 1
    set "law" to 0
    set "override" to 0
    set "result" to "voting..."
    broadcast "hide stamp"
    broadcast "to house" and wait
    show caption (join (join (join "HOUSE: " (houseYes)) (join " yes, " (435 - (houseYes)))) (join " no. If all 435 vote, a majority is " (join (hMaj) ".")))
    wait 3 seconds
    if ((houseYes) < (hMaj)) then:
        set "result" to "failed in the House"
        show caption "Not enough yes votes. The bill dies in the House."
    else:
        broadcast "to senate" and wait
        show caption (join (join (join "SENATE: " (senateYes)) (join " yes, " (100 - (senateYes)))) (join " no. If all 100 vote, a majority is " (join (sMaj) ".")))
        wait 3 seconds
        set "sOK" to 0
        if ((senateYes) > 50) then:
            set "sOK" to 1
        if ((senateYes) = 50) then:
            set "sOK" to 1
            show caption "A 50-50 tie! The Vice President, as President of the Senate, can break a tie. In this run, they vote yes."
            wait 4 seconds
        if ((sOK) = 0) then:
            set "result" to "failed in the Senate"
            show caption "Not enough yes votes. The bill dies in the Senate."
        else:
            broadcast "to president" and wait
            if ((sign) = 1) then:
                set "law" to 1
                set "result" to "signed into law"
                show caption "The President SIGNS the bill, and it becomes a law. That is the EXECUTIVE branch's part."
            else:
                show caption "The President VETOES the bill and sends it back. That is the President's check on Congress."
                wait 3 seconds
                show caption (join (join "Congress can OVERRIDE a veto with TWO-THIRDS of each house: " (hTwo)) (join " of 435 and " (join (sTwo) " of 100.")))
                broadcast "to house" and wait
                wait 2 seconds
                if (((houseYes) > ((hTwo) - 1)) and ((senateYes) > ((sTwo) - 1))) then:
                    set "law" to 1
                    set "override" to 1
                    set "result" to "veto overridden"
                    show caption "Both houses reach two-thirds: the veto is OVERRIDDEN and the bill becomes a law anyway. Congress checks the President."
                else:
                    set "result" to "veto stands"
                    show caption "Not two-thirds in both houses, so the veto stands. The bill does not become a law."
    wait 3 seconds
    broadcast "stamp" and wait
    wait 3 seconds
    show caption "One more check: the Supreme Court can rule that a law breaks the Constitution. That is JUDICIAL REVIEW (Marbury v. Madison, 1803)."
    broadcast "home"
    set "busy" to 0

when "q" key pressed:
    set "score" to 0
    ask "The President vetoes a bill. What fraction of EACH house must vote to override the veto?" and wait
    if ((((answer) contains "2/3" ?) or ((answer) contains "two thirds" ?)) or ((answer) contains "two-thirds" ?)) then:
        change "score" by 1
        show caption "Yes: two-thirds of each house."
    else:
        show caption "Two-thirds (2/3) of each house."
    ask "How many senators make two-thirds of 100? (Round up: you can't have part of a senator.)" and wait
    if ((answer) = (sTwo)) then:
        change "score" by 1
        show caption "Right: 200 ÷ 3 = 66.67, so it takes 67."
    else:
        show caption (join (sTwo) ": 2/3 of 100 is 66.67, and you need at least that many, so 67.")
    ask "Which branch can rule that a law breaks the Constitution?" and wait
    if (((answer) contains "court" ?) or ((answer) contains "judicial" ?)) then:
        change "score" by 1
        show caption "Yes: the JUDICIAL branch, led by the Supreme Court."
    else:
        show caption "The JUDICIAL branch: the Supreme Court and the other federal courts."
    wait 2 seconds
    show caption (join (join "You scored " (score)) " out of 3. Each branch can stop the others from taking too much power.")
`,
    'House minus': `
when this sprite clicked:
    start sound "click"
    if ((houseYes) > 0) then:
        change "houseYes" by -10
        if ((houseYes) < 0) then:
            set "houseYes" to 0
`,
    'House plus': `
when this sprite clicked:
    start sound "click"
    change "houseYes" by 10
    if ((houseYes) > 435) then:
        set "houseYes" to 435
`,
    'Senate minus': `
when this sprite clicked:
    start sound "click"
    if ((senateYes) > 0) then:
        change "senateYes" by -5
`,
    'Senate plus': `
when this sprite clicked:
    start sound "click"
    if ((senateYes) < 100) then:
        change "senateYes" by 5
`,
    President: `
when flag clicked:
    switch costume to "sign"

when this sprite clicked:
    start sound "click"
    if ((sign) = 1) then:
        set "sign" to 0
        switch costume to "veto"
    else:
        set "sign" to 1
        switch costume to "sign"
`,
    Send: `
when this sprite clicked:
    start sound "click"
    if ((busy) = 0) then:
        broadcast "run"
    else:
        say "Wait for this bill to finish!" for 1.5 seconds
`,
    Bill: `
when flag clicked:
    go to x: -215 y: -20
    go to "front" layer

when I receive "to house":
    glide 1 secs to x: -179 y: 112

when I receive "to senate":
    glide 1 secs to x: -63 y: 112

when I receive "to president":
    glide 1 secs to x: 57 y: 112

when I receive "home":
    glide 1 secs to x: -215 y: -20
`,
    Stamp: `
when flag clicked:
    hide

when I receive "hide stamp":
    hide

when I receive "stamp":
    go to "front" layer
    if ((law) = 1) then:
        switch costume to "law"
        start sound "win"
    else:
        switch costume to "dead"
        start sound "hit"
    set size to 160 %
    show
    repeat 6:
        change size by -10
`,
    Clerk: `
when flag clicked:
    switch costume to "talk"
    say "I'm the clerk. Set the votes with the buttons, then click Send the bill." for 5 seconds
    say "If the President does nothing for 10 days (not counting Sundays) while Congress is meeting, the bill becomes law anyway." for 6 seconds
    say "Try a veto, and see how many votes an override needs. Press Q for a quiz." for 5 seconds
    switch costume to "idle"
`,
  },
  picture: [[700]],
  check: [{ frames: 1300 }, { expect: { law: 1, result: 'signed into law', hMaj: 218, sMaj: 51, hTwo: 290, sTwo: 67 } },
    { click: 'House plus' }, { click: 'House plus' }, { click: 'House plus' }, { click: 'House plus' }, { click: 'House plus' },
    { click: 'Senate plus' }, { click: 'Senate plus' }, { click: 'Senate plus' }, { click: 'President' }, { click: 'Send' }, { frames: 1500 },
    { expect: { houseYes: 300, senateYes: 70, sign: 0, law: 1, override: 1 } },
    { click: 'House minus' }, { click: 'House minus' }, { click: 'Send' }, { frames: 1500 }, { expect: { law: 0, result: 'veto stands' } },
    { press: 'q' }, { frames: 10 }, { answer: 'two-thirds' }, { frames: 30 }, { answer: '67' }, { frames: 30 }, { answer: 'the courts' }, { frames: 30 }, { expect: { score: 3 } }],
};


// =================================================================================================
// 13. EIGHT BILLION PEOPLE (History & Geography, 9-12)
// =================================================================================================

// The years the world reached each billion, as the UN estimates them (all rounded: nobody counted).
const BILLIONS = [[1804, 1], [1927, 2], [1960, 3], [1974, 4], [1987, 5], [1999, 6], [2011, 7], [2022, 8]];
const yearX = (yr) => -215 + (yr - 1800) * 1.1;
const billionY = (b) => -60 + 18 * b;

function populationBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, w, h, ['#16224a', '#2a2f6a', '#3a2a5a']);
  ctx.fillRect(0, 0, w, h);
  // The chart's paper.
  ctx.fillStyle = '#fbf8f0'; ctx.beginPath(); ctx.roundRect(8, 14, 726, 530, 18); ctx.fill();
  ctx.strokeStyle = '#a8a0c8'; ctx.lineWidth = 1.5;
  for (let yr = 1850; yr <= 2100; yr += 50) { ctx.beginPath(); ctx.moveTo(px2(yearX(yr)), py2(billionY(0))); ctx.lineTo(px2(yearX(yr)), py2(billionY(11))); ctx.stroke(); }
  for (let b = 2; b <= 10; b += 2) { ctx.beginPath(); ctx.moveTo(px2(yearX(1800)), py2(billionY(b))); ctx.lineTo(px2(yearX(2100)), py2(billionY(b))); ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px2(yearX(1800)), py2(billionY(11.2))); ctx.lineTo(px2(yearX(1800)), py2(billionY(0))); ctx.lineTo(px2(yearX(2100)) + 10, py2(billionY(0))); ctx.stroke();
  for (let yr = 1800; yr <= 2100; yr += 50) text(ctx, String(yr), px2(yearX(yr)), py2(billionY(0)) + 18, 16, INK, 600);
  for (let b = 0; b <= 10; b += 2) text(ctx, String(b), px2(yearX(1800)) - 16, py2(billionY(b)), 16, INK, 600);
  ctx.save(); ctx.translate(16, py2(billionY(5.5))); ctx.rotate(-Math.PI / 2); text(ctx, 'billions of people', 0, 0, 16, '#5a4a8a', 700); ctx.restore();
  text(ctx, 'WORLD POPULATION', px2(yearX(1880)), 42, 28, '#3a2a7a');
  // The UN's 2024 projection, dashed: a peak of about 10.3 billion in the mid-2080s.
  ctx.setLineDash([10, 8]); ctx.strokeStyle = '#9a7ad8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px2(yearX(2022)), py2(billionY(8)));
  ctx.quadraticCurveTo(px2(yearX(2060)), py2(billionY(10.3)), px2(yearX(2085)), py2(billionY(10.3)));
  ctx.lineTo(px2(yearX(2100)), py2(billionY(10.2))); ctx.stroke(); ctx.setLineDash([]);
  text(ctx, 'UN projection (2024)', px2(yearX(2058)), py2(billionY(10.9)), 14, '#6a4ab0', 700);
  // The doubling-time calculator.
  ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.roundRect(744, 14, 208, 530, 18); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#c89a3a'; ctx.stroke();
  text(ctx, 'DOUBLING TIME', 845, 42, 22, '#7a4a12');
  text(ctx, 'growth % a year', 845, 72, 15, INK, 600);
  text(ctx, 'Rule of 70: years to double', 845, 284, 14, INK, 700);
  text(ctx, '= 70 ÷ growth %', 845, 306, 15, INK, 600);
}

const population = {
  id: 'world-population', title: 'Eight Billion People', kind: 'Simulation', grades: [9, 12], subject: 'History & Geography',
  blurb: 'Plot how the world got from one billion people to eight, then use the Rule of 70 to see how fast a growing population doubles.',
  learn: 'How world population grew from about 1 billion around 1804 to about 8 billion in 2022, why growth at a steady percentage is exponential, and how to estimate a doubling time with the Rule of 70 (70 ÷ growth rate).',
  backdrops: [{ name: 'Chart', paint: populationBackdrop }],
  variables: { gap: 0, prev: 0, rate: 2, rule70: 35, exact: 35, simyears: 0, pop: 100, busy: 0, score: 0 },
  monitors: [['rate', 'normal', 392, 44], ['rule70', 'normal', 384, 166], ['exact', 'normal', 384, 190], ['simyears', 'normal', 384, 214], ['score', 'normal', 300, 8]],
  sounds: ['tune-wonder', 'chime', 'coin'],
  sprites: [
    { name: 'Plotter', costumes: [['dot', circle(7, '#ff6a3d', INK, 3)]], x: yearX(1804), y: billionY(1), visible: false, variables: { b: 0 }, sounds: ['coin'] },
    { name: 'Slower', costumes: [['b', roundButton('-', '#ffb0a0', 20, 30)]], x: 162, y: 98, sounds: ['click'] },
    { name: 'Faster', costumes: [['b', roundButton('+', '#a8e8a0', 20, 30)]], x: 222, y: 98, sounds: ['click'] },
    { name: 'Grow', costumes: [['button', label('Grow it!', '#ffc93c', INK, 22)]], x: 192, y: 66, sounds: ['click'] },
    { name: 'People', costumes: [['people', emoji('👫', 80)]], x: 192, y: -70, size: 50, sounds: ['chime'] },
    { name: 'Demographer', lib: 'toon-sam', use: ['idle', 'talk', 'think', 'cheer0'], x: -150, y: 80, size: 34 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "rate" to 2
    set "score" to 0
    set "busy" to 0
    broadcast "calc"
    start sound "tune-wonder"
    show caption "For almost all of history there were fewer than 1 billion people. Watch the next 200 years."

when I receive "calc":
    set "rule70" to (round (70 / (rate)))
    set "exact" to ((round ((("ln" of 2) / ("ln" of (1 + ((rate) / 100)))) * 10)) / 10)

when "q" key pressed:
    set "score" to 0
    ask "Growth of 1% a year, every year. Use the Rule of 70: about how many years to double?" and wait
    if (((answer) > 65) and ((answer) < 75)) then:
        change "score" by 1
        show caption "Yes: 70 ÷ 1 = 70 years."
    else:
        show caption "70 ÷ 1 = about 70 years."
    ask "From 1 billion (1804) to 2 billion (1927): how many years did it take?" and wait
    if ((answer) = (1927 - 1804)) then:
        change "score" by 1
        show caption "Right: 1927 - 1804 = 123 years."
    else:
        show caption "1927 - 1804 = 123 years."
    ask "Growth peaked in the 1960s. Today it is under 1% a year. Does the population still grow? (yes or no)" and wait
    if ((answer) contains "yes" ?) then:
        change "score" by 1
        show caption "Yes: a smaller percentage of a much bigger number still adds many people each year."
    else:
        show caption "It still grows: less than 1% of 8 billion is still tens of millions of people a year."
    wait 3 seconds
    show caption (join (join "You scored " (score)) " out of 3.")
`,
    Plotter: `
when flag clicked:
    hide
    erase all
    pen up
    set "prev" to 0
    set pen color to "#ff6a3d"
    set pen size to 5
    wait 3 seconds
${BILLIONS.map(([yr, b], i) => `    pen up
    ${i ? 'pen down\n    ' : ''}glide ${i ? 0.9 : 0.1} secs to x: ${yearX(yr).toFixed(1)} y: ${billionY(b)}
    pen up
    show
    stamp
    hide
    start sound "coin"
    set "b" to ${b}
${i ? `    set "gap" to (${yr} - (prev))
    show caption (join (join (join "${b} billion people in about ${yr}: " (gap)) " years after ") (join (${b} - 1) " billion."))` : `    show caption "About 1 billion people in about 1804."`}
    set "prev" to ${yr}
    wait ${i ? 2.2 : 2} seconds`).join('\n')}
    show caption "1 to 2 billion took about 123 years; 7 to 8 billion took about 11. The UN expects a peak of about 10.3 billion in the mid-2080s."
    wait 6 seconds
    show caption "Growth peaked at a little over 2% a year in the early 1960s, and has been under 1% since about 2019. Try the calculator: click Grow it!"
    broadcast "chart done"
`,
    Demographer: `
when flag clicked:
    switch costume to "talk"
    say "A demographer studies populations." for 3 seconds
    switch costume to "think"

when I receive "chart done":
    switch costume to "talk"
    say "Growing by the same PERCENT each year means growing by more PEOPLE each year: that's exponential." for 6 seconds
    say "Press Q for a quiz!" for 3 seconds
    switch costume to "idle"
`,
    Slower: `
when this sprite clicked:
    start sound "click"
    if ((rate) > 0.5) then:
        change "rate" by -0.5
    broadcast "calc"
`,
    Faster: `
when this sprite clicked:
    start sound "click"
    if ((rate) < 4) then:
        change "rate" by 0.5
    broadcast "calc"
`,
    Grow: `
when this sprite clicked:
    start sound "click"
    if ((busy) = 0) then:
        broadcast "grow"
`,
    People: `
when flag clicked:
    set size to 50 %

when I receive "grow":
    set "busy" to 1
    set "pop" to 100
    set "simyears" to 0
    set size to 50 %
    repeat until ((pop) > 199.999):
        set "pop" to ((pop) * (1 + ((rate) / 100)))
        change "simyears" by 1
        set size to ((pop) / 2) %
    start sound "chime"
    show caption (join (join (join "At " (rate)) (join "% a year the people doubled after " (simyears))) (join (join " years. Rule of 70: " (rule70)) (join ". Exact: " (exact))))
    set "busy" to 0
`,
  },
  picture: [[830]],
  check: [{ frames: 1300 }, { expect: { gap: 11, prev: 2022, rate: 2, rule70: 35, exact: 35 } }, { click: 'Grow' }, { frames: 80 },
    { expect: { simyears: 36 } }, { click: 'Slower' }, { frames: 5 }, { click: 'Slower' }, { frames: 5 }, { expect: { rate: 1, rule70: 70, exact: 69.7 } },
    { click: 'Grow' }, { frames: 120 }, { expect: { simyears: 70 } },
    { press: 'q' }, { frames: 10 }, { answer: '70' }, { frames: 30 }, { answer: '123' }, { frames: 30 }, { answer: 'yes' }, { frames: 30 }, { expect: { score: 3 } }],
};


// =================================================================================================
// 14. THE BEAT MAKER (Art & Music, 3-5)
// =================================================================================================

const DRUMS = [['kick', 'KICK', '#ff6a5a'], ['snare', 'SNARE', '#ffc93c'], ['hihat', 'HI-HAT', '#5ac8ff']];
const padX = (c) => -190 + c * 40;   // column 1..8
const padY = (r) => -50 + r * 40;    // row 1 (kick) .. 3 (hi-hat)

function beatBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, w, h, ['#3a1a6a', '#6a2a8a', '#2a2a7a']);
  ctx.fillRect(0, 0, w, h);
  // Disco lights.
  const rnd = seeded(9);
  for (let i = 0; i < 18; i++) {
    const g = ctx.createRadialGradient(rnd() * w, rnd() * h, 2, 0, 0, 1);
    ctx.fillStyle = ['rgba(255,120,200,0.18)', 'rgba(120,220,255,0.18)', 'rgba(255,230,120,0.18)'][i % 3];
    ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, 30 + rnd() * 50, 0, Math.PI * 2); ctx.fill();
  }
  outlined(ctx, 'THE BEAT MAKER', 480, 36, 40, '#ffe14a');
  // The drum machine's panel, with each BEAT shaded as one pair of columns.
  ctx.fillStyle = '#1a1030'; ctx.beginPath(); ctx.roundRect(px2(-235), py2(128), px2(152) - px2(-235), py2(-40) - py2(128), 22); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#ffb0e0'; ctx.stroke();
  for (let b = 0; b < 4; b++) {
    ctx.fillStyle = b % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(px2(padX(1 + b * 2) - 19), py2(122), 160, py2(-37) - py2(122), 12); ctx.fill();
  }
  const counts = ['1', '&', '2', '&', '3', '&', '4', '&'];
  counts.forEach((c, i) => text(ctx, c, px2(padX(i + 1)), py2(108), c === '&' ? 24 : 32, c === '&' ? '#c8b0ff' : '#ffffff'));
  DRUMS.forEach(([, name, col], i) => text(ctx, name, px2(-212), py2(padY(i + 1)), 19, col, 700));
  text(ctx, 'beat 1', px2(padX(1) + 20), py2(-32), 14, '#c8b0ff', 600);
  text(ctx, 'beat 2', px2(padX(3) + 20), py2(-32), 14, '#c8b0ff', 600);
  text(ctx, 'beat 3', px2(padX(5) + 20), py2(-32), 14, '#c8b0ff', 600);
  text(ctx, 'beat 4', px2(padX(7) + 20), py2(-32), 14, '#c8b0ff', 600);
  // A stage floor for the dancer.
  ctx.fillStyle = '#2a1a4a'; ctx.beginPath(); ctx.ellipse(px2(200), py2(-12), 70, 16, 0, 0, Math.PI * 2); ctx.fill();
}

function pad(fill) {
  return paint(68, 68, (ctx) => {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(4, 4, 60, 60, 12); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#0a0618'; ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'; ctx.beginPath(); ctx.roundRect(12, 10, 34, 12, 6); ctx.fill();
  });
}

const padLook = `
    if ((on) = 0) then:
        switch costume to "off"
    else:
${DRUMS.map(([id], i) => `        if ((row) = ${i + 1}) then:
            switch costume to "${id}"`).join('\n')}`;

const beatMaker = {
  id: 'beat-maker', title: 'The Beat Maker', kind: 'Game', grades: [3, 5], subject: 'Art & Music',
  blurb: 'A drum machine with 8 steps in a bar: click pads to make a beat, and hear the difference between quarter notes and eighth notes.',
  learn: 'The beat is music\'s steady pulse; in 4/4 time a bar has 4 beats; a quarter note lasts 1 beat and an eighth note half a beat, so you count eighth notes "1 and 2 and 3 and 4 and"; and tempo is how fast the beats go.',
  backdrops: [{ name: 'Disco', paint: beatBackdrop }],
  variables: { bpm: 100, pattern: 1, step: 0, playing: 0, hats: 0, score: 0 },
  monitors: [['bpm', 'normal', 8, 8], ['hats', 'normal', 8, 32]],
  sprites: [
    { name: 'Pad', costumes: [['off', pad('#4a3a6a')], ...DRUMS.map(([id, , col]) => [id, pad(col)])], x: padX(1), y: padY(1), visible: false,
      variables: { row: 0, col: 0, on: 0, isClone: 0 }, sounds: ['kick', 'snare', 'hihat'] },
    { name: 'Playhead', costumes: [['arrow', paint(40, 34, (ctx) => shape(ctx, [[4, 4], [36, 4], [20, 30]], '#ffe14a', INK, 3))]], x: padX(1), y: 92 },
    { name: 'Rock beat', costumes: [['b', label('Rock beat', '#ff9ad5', INK, 21)]], x: -172, y: -57, sounds: ['click'] },
    { name: 'Quarter notes', costumes: [['b', label('Quarter notes', '#8fd0ff', INK, 21)]], x: -62, y: -57, sounds: ['click'] },
    { name: 'Eighth notes', costumes: [['b', label('Eighth notes', '#a8e8a0', INK, 21)]], x: 52, y: -57, sounds: ['click'] },
    { name: 'Clear', costumes: [['b', label('Clear', '#ffffff', INK, 21)]], x: 150, y: -57, sounds: ['click'] },
    { name: 'Dancer', lib: 'toon-zed', use: ['cheer0', 'cheer1', 'idle'], x: 200, y: 34, size: 52 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "bpm" to 100
    set "pattern" to 1
    set "step" to 0
    set "playing" to 0
    set "score" to 0
    show caption "A BEAT is the steady pulse you tap your foot to. In 4/4 time each BAR has 4 beats: count 1, 2, 3, 4."
    wait 1 seconds
    set "playing" to 1
    forever:
        if ((playing) = 1) then:
            change "step" by 1
            if ((step) > 8) then:
                set "step" to 1
            broadcast "tick"
            wait (30 / (bpm)) seconds
        else:
            wait 0.1 seconds

when flag clicked:
    wait 6 seconds
    show caption "The hi-hat plays EIGHTH NOTES: two in every beat. Count along: 1 and 2 and 3 and 4 and."
    wait 6 seconds
    show caption "Click pads to make your own beat. SPACE starts and stops. The up and down arrows change the TEMPO. Press Q for a quiz."

when "space" key pressed:
    if ((playing) = 1) then:
        set "playing" to 0
    else:
        set "playing" to 1

when "up arrow" key pressed:
    if ((bpm) < 160) then:
        change "bpm" by 10
    show caption (join (join "TEMPO: " (bpm)) " beats per minute. Faster!")

when "down arrow" key pressed:
    if ((bpm) > 60) then:
        change "bpm" by -10
    show caption (join (join "TEMPO: " (bpm)) " beats per minute. Slower.")

when "q" key pressed:
    set "score" to 0
    ask "How many EIGHTH notes fit in ONE beat?" and wait
    if ((answer) = 2) then:
        change "score" by 1
        show caption "Yes! Two eighth notes: 1 and."
    else:
        show caption "Two: an eighth note lasts half a beat. Count 1 and."
    ask "In 4/4 time, how many QUARTER notes fill one bar?" and wait
    if ((answer) = 4) then:
        change "score" by 1
        show caption "Right! 4 quarter notes, one on each beat."
    else:
        show caption "4: one quarter note on each of the 4 beats."
    ask "A HALF note lasts twice as long as a quarter note. How many beats is that?" and wait
    if ((answer) = 2) then:
        change "score" by 1
        show caption "Yes, 2 beats!"
    else:
        show caption "2 beats: 1 + 1."
    wait 2 seconds
    show caption (join (join "You scored " (score)) " out of 3!")
`,
    Pad: `
when flag clicked:
    hide
    set "isClone" to 0
    set "hats" to 0
    set "row" to 0
    repeat 3:
        change "row" by 1
        set "col" to 0
        repeat 8:
            change "col" by 1
            go to x: (-190 + ((col) * 40)) y: (-50 + ((row) * 40))
            create clone of "myself"
    broadcast "preset"

when I start as a clone:
    set "isClone" to 1
    set "on" to 0
    switch costume to "off"
    show

when I receive "preset":
    if ((isClone) = 1) then:
        set "on" to 0
        if ((pattern) = 1) then:
            if (((row) = 1) and (((col) = 1) or ((col) = 5))) then:
                set "on" to 1
            if (((row) = 2) and (((col) = 3) or ((col) = 7))) then:
                set "on" to 1
            if ((row) = 3) then:
                set "on" to 1
        if ((pattern) = 2) then:
            if (((row) = 3) and (((col) mod 2) = 1)) then:
                set "on" to 1
        if ((pattern) = 3) then:
            if ((row) = 3) then:
                set "on" to 1
        if (((row) = 3) and ((on) = 1)) then:
            change "hats" by 1
${padLook.split('\n').map((l) => (l ? `    ${l}` : l)).join('\n')}

when this sprite clicked:
    if ((on) = 1) then:
        set "on" to 0
        if ((row) = 3) then:
            change "hats" by -1
    else:
        set "on" to 1
        if ((row) = 3) then:
            change "hats" by 1
        broadcast "dummy"
${DRUMS.map(([id], i) => `        if ((row) = ${i + 1}) then:
            start sound "${id}"`).join('\n')}
${padLook}

when I receive "tick":
    if ((isClone) = 1) then:
        if ((col) = (step)) then:
            set "brightness" effect to 25
            if ((on) = 1) then:
${DRUMS.map(([id], i) => `                if ((row) = ${i + 1}) then:
                    start sound "${id}"`).join('\n')}
                set size to 118 %
            wait 0.1 seconds
            set size to 100 %
            clear graphic effects
`,
    Playhead: `
when I receive "tick":
    set x to (-190 + ((step) * 40))
`,
    Dancer: `
when flag clicked:
    switch costume to "idle"

when I receive "tick":
    if (((step) mod 2) = 1) then:
        if ((costume "number") = 1) then:
            switch costume to "cheer1"
        else:
            switch costume to "cheer0"

when I receive "dummy":
    say "Nice!" for 0.6 seconds
`,
    'Rock beat': `
when this sprite clicked:
    start sound "click"
    set "pattern" to 1
    set "hats" to 0
    broadcast "preset"
    show caption "A classic ROCK BEAT: the kick drum on beats 1 and 3, the snare on beats 2 and 4, and the hi-hat in eighth notes."
`,
    'Quarter notes': `
when this sprite clicked:
    start sound "click"
    set "pattern" to 2
    set "hats" to 0
    broadcast "preset"
    show caption "QUARTER NOTES: one hi-hat on every beat, 4 in a bar. Each one lasts 1 beat."
`,
    'Eighth notes': `
when this sprite clicked:
    start sound "click"
    set "pattern" to 3
    set "hats" to 0
    broadcast "preset"
    show caption "EIGHTH NOTES: two hi-hats in every beat, 8 in a bar. Each lasts HALF a beat. Hear how they feel twice as busy?"
`,
    Clear: `
when this sprite clicked:
    start sound "click"
    set "pattern" to 4
    set "hats" to 0
    broadcast "preset"
    show caption "All clear! Click the pads to build a beat of your own. Try the snare on beats 2 and 4."
`,
  },
  picture: [[200]],
  check: [{ frames: 200 }, { expect: { hats: 8, playing: 1 } }, { click: 'Quarter notes' }, { frames: 10 }, { expect: { hats: 4, pattern: 2 } },
    { click: 'Eighth notes' }, { frames: 10 }, { expect: { hats: 8 } }, { press: 'up arrow' }, { frames: 60 }, { expect: { bpm: 110 } },
    { press: 'q' }, { frames: 10 }, { answer: '2' }, { frames: 30 }, { answer: '4' }, { frames: 30 }, { answer: '2' }, { frames: 30 },
    { expect: { score: 3 } }, { press: 'space' }, { frames: 10 }, { expect: { playing: 0 } }],
};


// =================================================================================================
// 15. ONE-POINT PERSPECTIVE (Art & Music, 6-8)
// =================================================================================================

// Every box's front face is fixed; its back face is the front pulled VP_K of the way towards the
// vanishing point (vx, vy), which is all one-point perspective is. The scene is drawn with the pen,
// one straight unrolled script, so a redraw takes a single frame.
const VP_K = 0.55;
const VP_BOXES = [
  { x1: -225, y1: -75, x2: -135, y2: 105, k: 0.6, front: '#ff8a5c', side: '#c95a34', top: '#ffc2a0', windows: true },
  { x1: 135, y1: -75, x2: 225, y2: 125, k: 0.6, front: '#5c9dff', side: '#3566c0', top: '#a8ccff', windows: true },
  { x1: -62, y1: -80, x2: -12, y2: -42, front: '#ffd23f', side: '#c89a18', top: '#fff0a0', k: 0.85 },
  { x1: 25, y1: 118, x2: 95, y2: 152, front: '#c78aff', side: '#8a52c8', top: '#e4c8ff', k: 0.8 },
];
let boxK = VP_K;
const vbx = (X) => `((vx) + ((${X} - (vx)) * ${boxK}))`;
const vby = (Y) => `((vy) + ((${Y} - (vy)) * ${boxK}))`;
const num = (n) => String(+n.toFixed(1));
const seg = (ax, ay, bx, by) => [`go to x: ${ax} y: ${ay}`, 'pen down', `go to x: ${bx} y: ${by}`, 'pen up'];
const block = (lines, depth) => lines.map((l) => ' '.repeat(4 * depth) + l).join('\n');

function vpBox({ x1, y1, x2, y2, front, side, top, windows, k = VP_K }) {
  boxK = k;
  const N = 24;
  const W = x2 - x1;
  const H = y2 - y1;
  const out = [];
  // Construction lines from each front corner to the vanishing point.
  out.push(block(['set pen color to "#9a88c8"', 'set pen size to 1', ...[[x1, y1], [x2, y1], [x1, y2], [x2, y2]].flatMap(([x, y]) => seg(x, y, '(vx)', '(vy)'))], 1));
  const sideFace = (cond, col, size, from, to, back) => {
    const lines = [`set pen color to "${col}"`, `set pen size to ${num(size)}`];
    for (let i = 0; i <= N; i++) lines.push(...seg(...from(i / N), ...to(i / N)));
    lines.push('set pen color to "#1e2a3a"', 'set pen size to 2', ...back);
    out.push(`    if (${cond}) then:\n${block(lines, 2)}`);
  };
  // Right side shows when the box is left of the vanishing point; left side, when it is right of it.
  sideFace(`${x2} < (vx)`, side, H / N + 2, (t) => [x2, num(y1 + H * t)], (t) => [vbx(x2), vby(num(y1 + H * t))],
    [...seg(vbx(x2), vby(y1), vbx(x2), vby(y2)), ...seg(x2, y1, vbx(x2), vby(y1)), ...seg(x2, y2, vbx(x2), vby(y2))]);
  sideFace(`${x1} > (vx)`, side, H / N + 2, (t) => [x1, num(y1 + H * t)], (t) => [vbx(x1), vby(num(y1 + H * t))],
    [...seg(vbx(x1), vby(y1), vbx(x1), vby(y2)), ...seg(x1, y1, vbx(x1), vby(y1)), ...seg(x1, y2, vbx(x1), vby(y2))]);
  // The top shows when the box is below eye level; the bottom, when it is above.
  sideFace(`${y2} < (vy)`, top, W / N + 2, (t) => [num(x1 + W * t), y2], (t) => [vbx(num(x1 + W * t)), vby(y2)],
    [...seg(vbx(x1), vby(y2), vbx(x2), vby(y2)), ...seg(x1, y2, vbx(x1), vby(y2)), ...seg(x2, y2, vbx(x2), vby(y2))]);
  sideFace(`${y1} > (vy)`, side, W / N + 2, (t) => [num(x1 + W * t), y1], (t) => [vbx(num(x1 + W * t)), vby(y1)],
    [...seg(vbx(x1), vby(y1), vbx(x2), vby(y1)), ...seg(x1, y1, vbx(x1), vby(y1)), ...seg(x2, y1, vbx(x2), vby(y1))]);
  // The front face never changes: fill it with thick strokes inset by half the pen, then outline it.
  const ps = Math.min(H / 10 + 3, W - 2);
  const fill = [`set pen color to "${front}"`, `set pen size to ${num(ps)}`];
  const rows = Math.ceil((H - ps) / (ps - 3)) + 1;
  for (let i = 0; i < rows; i++) {
    const y = num(y1 + ps / 2 + ((H - ps) * i) / Math.max(1, rows - 1));
    fill.push(...seg(num(x1 + ps / 2), y, num(x2 - ps / 2), y));
  }
  if (windows) {
    fill.push('set pen color to "#fff3a8"', 'set pen size to 9');
    for (let y = y1 + 22; y < y2 - 12; y += 28) for (let x = x1 + 18; x < x2 - 10; x += 27) fill.push(...seg(x, y, x + 5, y));
  }
  fill.push('set pen color to "#1e2a3a"', 'set pen size to 3', `go to x: ${x1} y: ${y1}`, 'pen down', `go to x: ${x2} y: ${y1}`, `go to x: ${x2} y: ${y2}`, `go to x: ${x1} y: ${y2}`, `go to x: ${x1} y: ${y1}`, 'pen up');
  out.push(block(fill, 1));
  return out.join('\n');
}

function vpScene() {
  const sky = ['#7ec8ff', '#8fd0ff', '#a0d8ff', '#b2e0ff', '#c4e8ff', '#d4eeff', '#e2f4ff', '#f0f8ff'];
  const ground = ['#a8dc78', '#9cd46c', '#90cc62', '#84c458', '#78bc4e', '#6cb444', '#62ac3c', '#58a434'];
  const lines = ['erase all', 'pen up'];
  lines.push('set pen size to (((180 - (vy)) / 8) + 4)');
  sky.forEach((c, i) => lines.push(`set pen color to "${c}"`, ...seg(-240, `(180 - ((180 - (vy)) * ${(i + 0.5) / 8}))`, 240, `(180 - ((180 - (vy)) * ${(i + 0.5) / 8}))`)));
  lines.push('set pen size to ((((vy) + 180) / 8) + 4)');
  ground.forEach((c, i) => lines.push(`set pen color to "${c}"`, ...seg(-240, `((vy) - (((vy) + 180) * ${(i + 0.5) / 8}))`, 240, `((vy) - (((vy) + 180) * ${(i + 0.5) / 8}))`)));
  lines.push('set pen color to "#5a4a8a"', 'set pen size to 2', ...seg(-240, '(vy)', 240, '(vy)'));
  // The road: a fan of grey strokes to the vanishing point, white edges, and dashes that shrink.
  lines.push('set pen color to "#7a7a88"', 'set pen size to 22');
  for (let x = -100; x <= 100; x += 20) lines.push(...seg(x, -125, '(vx)', '(vy)'));
  lines.push('set pen color to "#ffffff"', 'set pen size to 3', ...seg(-112, -125, '(vx)', '(vy)'), ...seg(112, -125, '(vx)', '(vy)'));
  const along = (k, X, Y) => [`((vx) + ((${X} - (vx)) * ${k}))`, `((vy) + ((${Y} - (vy)) * ${k}))`];
  for (const [a, b] of [[1, 0.86], [0.72, 0.62], [0.52, 0.45], [0.38, 0.33], [0.28, 0.25]]) {
    lines.push('set pen color to "#ffe14a"', `set pen size to ${num(1 + 5 * a)}`, ...seg(...along(a, 0, -125), ...along(b, 0, -125)));
  }
  return block(lines, 1);
}

function vpPoles() {
  const lines = [];
  for (const k of [1, 0.75, 0.56, 0.42, 0.32, 0.25]) {
    const [bx, by] = [`((vx) + ((122 - (vx)) * ${k}))`, `((vy) + ((-110 - (vy)) * ${k}))`];
    lines.push('set pen color to "#7a4a22"', `set pen size to ${num(2 + 6 * k)}`, ...seg(bx, by, bx, `(${by} + ${num(120 * k)})`));
    lines.push(`set pen size to ${num(1 + 3 * k)}`, ...seg(`(${bx} - ${num(16 * k)})`, `(${by} + ${num(108 * k)})`, `(${bx} + ${num(16 * k)})`, `(${by} + ${num(108 * k)})`));
  }
  return block(lines, 1);
}

const perspective = {
  id: 'one-point-perspective', title: 'One-Point Perspective', kind: 'Art', grades: [6, 8], subject: 'Art & Music',
  blurb: 'Move the vanishing point and watch a whole street redraw itself in perspective: roads narrow, poles shrink, and boxes show their sides.',
  learn: 'Linear perspective, the Renaissance method for drawing depth: lines going straight away from the viewer meet at a vanishing point on the horizon line, which is at the viewer\'s eye level, and things further away look smaller.',
  backdrops: [{ name: 'Paper', paint: (ctx, w, h) => { ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, w, h); } }],
  variables: { vx: 0, vy: 30, score: 0 },
  monitors: [['vx', 'normal', 8, 8], ['vy', 'normal', 8, 32]],
  sounds: ['tune-chill'],
  sprites: [
    { name: 'Pencil', costumes: [['dot', circle(3, INK, null)]], x: 0, y: 0, visible: false },
    { name: 'VP', costumes: [['vp', paint(64, 40, (ctx) => {
      ctx.beginPath(); ctx.arc(14, 20, 10, 0, Math.PI * 2); ctx.fillStyle = '#ff3a3a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.font = `700 20px ${FONT}`; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.strokeText('VP', 28, 21); ctx.fillStyle = '#c0102a'; ctx.fillText('VP', 28, 21);
    })]], x: 9, y: 30, sounds: ['pop'] },
    { name: 'Artist', lib: 'toon-maya', use: ['idle', 'talk', 'think', 'cheer0'], x: -196, y: -64, size: 30 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "vx" to 0
    set "vy" to 30
    set "score" to 0
    broadcast "draw"
    start sound "tune-chill"
    show caption "LINEAR PERSPECTIVE: lines going straight away from you seem to meet at one point on the horizon, the VANISHING POINT (VP)."
    wait 4 seconds
    set "vx" to -110
    broadcast "draw"
    wait 2 seconds
    set "vx" to 110
    broadcast "draw"
    wait 2 seconds
    set "vx" to 0
    broadcast "draw"
    show caption "Watch the road narrow and the poles shrink: far-away things look SMALLER. Same size, further away."
    wait 5 seconds
    show caption "The HORIZON LINE is at your EYE LEVEL. Below it you see the tops of things; above it, their bottoms."
    wait 5 seconds
    show caption "Click anywhere to move the vanishing point, or use the arrow keys. Press Q for a quiz."

when stage clicked:
    set "vx" to (round (mouse x))
    set "vy" to (round (mouse y))
    broadcast "move"

when "right arrow" key pressed:
    change "vx" by 20
    broadcast "move"

when "left arrow" key pressed:
    change "vx" by -20
    broadcast "move"

when "up arrow" key pressed:
    change "vy" by 20
    broadcast "move"
    show caption "Higher eye level: like standing on a ladder. You look DOWN on more things, and see more of their tops."

when "down arrow" key pressed:
    change "vy" by -20
    broadcast "move"
    show caption "Lower eye level: like lying on the grass. Things above the horizon show you their undersides."

when I receive "move":
    if ((vx) > 160) then:
        set "vx" to 160
    if ((vx) < -160) then:
        set "vx" to -160
    if ((vy) > 110) then:
        set "vy" to 110
    if ((vy) < -30) then:
        set "vy" to -30
    broadcast "draw"

when "q" key pressed:
    set "score" to 0
    ask "Lines going straight away from you seem to meet at one point. What is it called?" and wait
    if ((answer) contains "vanishing" ?) then:
        change "score" by 1
        show caption "Yes: the vanishing point."
    else:
        show caption "The VANISHING POINT."
    ask "The horizon line is always at the viewer's ... ? (two words)" and wait
    if ((answer) contains "eye" ?) then:
        change "score" by 1
        show caption "Right: eye level."
    else:
        show caption "Eye level: raise your eyes and the horizon rises with them."
    ask "Two poles are the same size, but one is further away. Does it look bigger or smaller?" and wait
    if ((answer) contains "small" ?) then:
        change "score" by 1
        show caption "Yes, smaller!"
    else:
        show caption "Smaller: the further away, the smaller it looks."
    wait 2 seconds
    show caption (join (join "You scored " (score)) " out of 3. Now draw your own street with a ruler and one vanishing point!")
`,
    Pencil: `
when I receive "draw":
${vpScene()}
${VP_BOXES.map(vpBox).join('\n')}
${vpPoles()}
`,
    VP: `
when I receive "draw":
    go to x: ((vx) + 9) y: (vy)
    go to "front" layer
`,
    Artist: `
when flag clicked:
    go to "front" layer
    switch costume to "talk"
    say "In Florence, around 1420, Filippo Brunelleschi showed how perspective works." for 5 seconds
    say "In 1435 Leon Battista Alberti wrote the rules down for painters." for 4 seconds
    switch costume to "idle"
`,
  },
  picture: [[110]],
  check: [{ frames: 1300 }, { press: 'right arrow' }, { frames: 5 }, { press: 'right arrow' }, { frames: 5 }, { expect: { vx: 40, vy: 30 } },
    { press: 'up arrow' }, { frames: 5 }, { press: 'up arrow' }, { frames: 5 }, { press: 'up arrow' }, { frames: 5 }, { press: 'up arrow' }, { frames: 5 }, { expect: { vy: 110 } },
    { press: 'q' }, { frames: 10 }, { answer: 'the vanishing point' }, { frames: 30 }, { answer: 'eye level' }, { frames: 30 }, { answer: 'smaller' }, { frames: 30 },
    { expect: { score: 3 } }],
};


// =================================================================================================
// 16. THE MATHS OF A SCALE (Art & Music, 9-12)
// =================================================================================================

// One octave of a keyboard, middle C to the C above: [name, MIDI note, computer key, x, black?].
const CHROMATIC = [
  ['C', 60, 'a', -168, false], ['C#', 61, 'w', -144, true], ['D', 62, 's', -120, false], ['D#', 63, 'e', -96, true],
  ['E', 64, 'd', -72, false], ['F', 65, 'f', -24, false], ['F#', 66, 't', 0, true], ['G', 67, 'g', 24, false],
  ['G#', 68, 'y', 48, true], ['A', 69, 'h', 72, false], ['A#', 70, 'u', 96, true], ['B', 71, 'j', 120, false],
  ['High C', 72, 'k', 168, false],
];

function scaleBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#0f1a3a', '#1f2a5a', '#3a1f4a']);
  ctx.fillRect(0, 0, w, h);
  // The oscilloscope panel.
  ctx.fillStyle = '#06121f'; ctx.beginPath(); ctx.roundRect(14, py2(150), 932, py2(56) - py2(150), 18); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#3fd0a0'; ctx.stroke();
  ctx.strokeStyle = 'rgba(63, 208, 160, 0.18)'; ctx.lineWidth = 1.5;
  for (let x = px2(-150); x <= px2(210); x += 30) { ctx.beginPath(); ctx.moveTo(x, py2(148)); ctx.lineTo(x, py2(58)); ctx.stroke(); }
  for (const y of [122, 80]) { ctx.beginPath(); ctx.moveTo(px2(-150), py2(y)); ctx.lineTo(px2(210), py2(y)); ctx.stroke(); }
  text(ctx, 'middle C', px2(-185), py2(126), 18, '#7fd0ff', 700);
  text(ctx, '261.63 Hz', px2(-185), py2(112), 15, '#7fd0ff', 600);
  text(ctx, 'your note', px2(-185), py2(80), 18, '#ffb35c', 700);
  // A wooden case for the keyboard.
  ctx.fillStyle = gradient(ctx, 0, py2(58), 0, py2(-62), ['#6a3a1a', '#3a1f0a']);
  ctx.beginPath(); ctx.roundRect(px2(-200), py2(58), px2(200) - px2(-200), py2(-62) - py2(58), 16); ctx.fill();
}

function whiteKey(name, kb) {
  return paint(92, 204, (ctx) => {
    ctx.fillStyle = '#fffdf6'; ctx.beginPath(); ctx.roundRect(3, 3, 86, 198, [4, 4, 14, 14]); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, name === 'High C' ? 'C' : name, 46, 168, 28);
    text(ctx, kb.toUpperCase(), 46, 136, 16, '#8a7aa8', 700);
  });
}

function blackKey(name, kb) {
  return paint(56, 124, (ctx) => {
    ctx.fillStyle = '#1a1622'; ctx.beginPath(); ctx.roundRect(3, 3, 50, 118, [3, 3, 9, 9]); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#000000'; ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)'; ctx.fillRect(10, 8, 8, 80);
    text(ctx, name, 28, 98, 15, '#ffffff');
    text(ctx, kb.toUpperCase(), 28, 76, 13, '#b8a8e8', 700);
  });
}

function scaleKeyScript([name, note, kb, x, black]) {
  const play = `
    set "n" to ${note}
    broadcast "note"
    change y by -3
    set "brightness" effect to ${black ? 45 : -25}
    play note ${note} for 0.5 beats
    clear graphic effects
    change y by 3`;
  return `
when flag clicked:
    set instrument to "piano"

when this sprite clicked:${play}

when "${kb}" key pressed:${play}
`;
}

const INTERVAL_CAPTIONS = [
  [60, '"Middle C: 261.63 hertz, or vibrations per second. Every other note is measured against it."'],
  [64, '(join (join "C to E is 4 semitones, a MAJOR THIRD. The ratio is " (ratio)) ", close to the simple fraction 5 : 4 = 1.25.")'],
  [65, '(join (join "C to F is 5 semitones, a PERFECT FOURTH. The ratio is " (ratio)) ", close to 4 : 3 = 1.3333.")'],
  [67, '(join (join "C to G is 7 semitones, a PERFECT FIFTH. The ratio is " (ratio)) ", very close to 3 : 2. See 3 waves of G for every 2 of C!")'],
  [69, '(join (join "A = " (freq)) " Hz: the note orchestras tune to. The A above it is 880 Hz, and the one below 220 Hz.")'],
  [72, '(join (join "C to C is 12 semitones, an OCTAVE. The frequency exactly DOUBLES: ratio " (ratio)) ". That is why the two notes sound so alike.")'],
];

const scaleMaths = {
  id: 'scale-maths', title: 'The Maths of a Scale', kind: 'Simulation', grades: [9, 12], subject: 'Art & Music',
  blurb: 'Play a keyboard that shows each note\'s frequency and draws its sound wave, and find the maths behind octaves, fifths and the twelve semitones.',
  learn: 'Pitch is frequency; an octave doubles it; equal temperament splits the octave into 12 semitones that each multiply the frequency by the twelfth root of 2 (about 1.0595), f = 440 × 2^((n − 69) / 12); and why a fifth, at a ratio close to 3 : 2, sounds so smooth.',
  backdrops: [{ name: 'Studio', paint: scaleBackdrop }],
  variables: { n: 60, freq: 261.63, cfreq: 261.63, ratio: 1, semitones: 0, step: 0, scale: 0, score: 0 },
  monitors: [['freq', 'normal', 8, 6], ['ratio', 'normal', 116, 6], ['semitones', 'normal', 214, 6]],
  sounds: ['chime'],
  sprites: [
    ...CHROMATIC.filter((k) => !k[4]).map(([name, , kb, x]) => ({ name, costumes: [['key', whiteKey(name, kb)]], x, y: 0, sounds: [] })),
    ...CHROMATIC.filter((k) => k[4]).map(([name, , kb, x]) => ({ name, costumes: [['key', blackKey(name, kb)]], x, y: 20, sounds: [] })),
    { name: 'C wave', costumes: [['dot', circle(3, '#7fd0ff', null)]], x: -150, y: 122, visible: false, variables: { t: 0 } },
    { name: 'Note wave', costumes: [['dot', circle(3, '#ffb35c', null)]], x: -150, y: 80, visible: false, variables: { t: 0 } },
    { name: 'Play the scale', costumes: [['button', label('Play the scale', '#ffc93c', INK, 20)]], x: 178, y: 164, sounds: ['click'] },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "score" to 0
    set "scale" to 0
    set "cfreq" to ((round ((440 * ("e ^" of ((("ln" of 2) * (60 - 69)) / 12))) * 100)) / 100)
    set "step" to ((round (("e ^" of (("ln" of 2) / 12)) * 10000)) / 10000)
    set "n" to 60
    broadcast "note"
    show caption "A note's PITCH is its FREQUENCY: how many times a second the air vibrates, in hertz (Hz). Click the keys, or type A to K."
    wait 6 seconds
    show caption (join (join "Each SEMITONE (one key to the next, black or white) multiplies the frequency by " (step)) ", the twelfth root of 2.")
    wait 6 seconds
    show caption "Over 2,000 years ago, Greek thinkers found that strings with simple length ratios like 2 : 1 and 3 : 2 sound good together."
    wait 6 seconds
    show caption "Pianos today use EQUAL TEMPERAMENT: 12 equal steps, so a fifth is a tiny bit off 3 : 2. Click G and compare the waves. Q for a quiz!"

when I receive "note":
    set "freq" to ((round ((440 * ("e ^" of ((("ln" of 2) * ((n) - 69)) / 12))) * 100)) / 100)
    set "ratio" to ((round (((freq) / (cfreq)) * 10000)) / 10000)
    set "semitones" to ((n) - 60)
    if ((scale) = 0) then:
        broadcast "wave"
${INTERVAL_CAPTIONS.map(([note, cap]) => `    if ((n) = ${note}) then:
        show caption ${cap}`).join('\n')}
    if (not ((((n) = 60) or ((n) = 64)) or ((((n) = 65) or ((n) = 67)) or (((n) = 69) or ((n) = 72))))) then:
        show caption (join (join (join "Up " (semitones)) (join " semitones: " (freq))) (join " Hz. That is 261.63 × " (join (step) (join " multiplied " (join (semitones) " times.")))))

when "q" key pressed:
    set "score" to 0
    ask "A4 is 440 Hz. What is the frequency of A5, one octave higher?" and wait
    if ((answer) = (440 * 2)) then:
        change "score" by 1
        show caption "Yes: an octave doubles the frequency. 2 × 440 = 880 Hz."
    else:
        show caption "880 Hz: going up an octave doubles the frequency."
    ask "How many semitones are in one octave?" and wait
    if ((answer) = 12) then:
        change "score" by 1
        show caption "Right: 12, so 1.0595 multiplied by itself 12 times is 2."
    else:
        show caption "12: count every key, black and white, from C up to the next C."
    ask "A perfect fifth has a frequency ratio of about 3 : ?" and wait
    if ((answer) = 2) then:
        change "score" by 1
        show caption "Yes: 3 : 2. G vibrates about 3 times for every 2 vibrations of C."
    else:
        show caption "3 : 2, a ratio of 1.5."
    wait 2 seconds
    show caption (join (join "You scored " (score)) " out of 3!")
`,
    ...Object.fromEntries(CHROMATIC.map((k) => [k[0], scaleKeyScript(k)])),
    'C wave': `
when I receive "wave":
    erase all
    broadcast "wave 2"
    set pen color to "#7fd0ff"
    set pen size to 3
    pen up
    set "t" to 0
    go to x: -150 y: 122
    pen down
    repeat 72:
        change "t" by 5
        go to x: (-150 + (t)) y: (122 + (16 * ("sin" of ((t) * 2))))
    pen up
`,
    'Note wave': `
when I receive "wave 2":
    set pen color to "#ffb35c"
    set pen size to 3
    pen up
    set "t" to 0
    go to x: -150 y: 80
    pen down
    repeat 72:
        change "t" by 5
        go to x: (-150 + (t)) y: (80 + (16 * ("sin" of (((t) * 2) * (ratio)))))
    pen up
`,
    'Play the scale': `
when this sprite clicked:
    start sound "click"
    set "scale" to 1
    set instrument to "piano"
    set "n" to 59
    repeat 13:
        change "n" by 1
        broadcast "note" and wait
        play note (n) for 0.4 beats
    set "scale" to 0
    broadcast "wave"
    show caption "All 12 semitones of the octave. Twelve equal steps, each × 1.0595, take you from 261.63 Hz to 523.25 Hz: exactly double."
`,
  },
  picture: [[90]],
  check: [{ frames: 60 }, { expect: { cfreq: 261.63, step: 1.0595, freq: 261.63 } }, { click: 'G' }, { frames: 20 }, { expect: { freq: 392, ratio: 1.4983, semitones: 7 } },
    { press: 'h' }, { frames: 10 }, { expect: { freq: 440 } }, { click: 'F#' }, { frames: 10 }, { expect: { n: 66, freq: 369.99 } },
    { click: 'Play the scale' }, { frames: 420 }, { expect: { n: 72, freq: 523.25, ratio: 2 } },
    { press: 'q' }, { frames: 10 }, { answer: '880' }, { frames: 30 }, { answer: '12' }, { frames: 30 }, { answer: '2' }, { frames: 30 }, { expect: { score: 3 } }],
};


// =================================================================================================
// 17. ABC ORDER DETECTIVES (Language Arts, 3-5)
// =================================================================================================

// Three rounds of five word cards. Each card has a word per round: [word, emoji, its place in ABC
// order]. The letter that decides the order is drawn in red.
const ABC_ROUNDS = [
  { look: 0, words: [['cat', '🐱', 3], ['apple', '🍎', 1], ['egg', '🥚', 5], ['bear', '🐻', 2], ['dog', '🐶', 4]] },
  { look: 1, words: [['star', '⭐', 4], ['sun', '☀️', 5], ['ship', '🚢', 1], ['sock', '🧦', 3], ['snake', '🐍', 2]] },
  { look: 2, words: [['bat', '🦇', 4], ['bag', '👜', 1], ['bath', '🛁', 5], ['banana', '🍌', 3], ['ball', '⚽', 2]] },
];
const ABC_START = [[-170, -12], [-85, -6], [0, -16], [85, -8], [170, -14]];

function abcCard(word, ch, look, edge) {
  return paint(156, 176, (ctx) => {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(4, 4, 148, 168, 18); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = edge; ctx.stroke();
    emojiAt(ctx, ch, 78, 66, 74);
    ctx.font = `700 34px ${FONT}`;
    const widths = word.split('').map((l) => ctx.measureText(l).width);
    let x = 78 - widths.reduce((a, b) => a + b, 0) / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    word.split('').forEach((l, i) => {
      ctx.fillStyle = i === look ? '#e0202a' : INK;
      ctx.fillText(l, x, 140);
      if (i === look) { ctx.fillRect(x, 158, widths[i], 4); }
      x += widths[i];
    });
  });
}

function abcBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#ffe6a8', '#ffd0dc', '#d6ecff']);
  ctx.fillRect(0, 0, w, h);
  // Bookshelves along the bottom.
  const rnd = seeded(4);
  ctx.fillStyle = '#8a5a2a'; ctx.fillRect(0, 610, w, 110);
  for (let x = 6; x < w; x += 22 + rnd() * 10) {
    const bh = 60 + rnd() * 34;
    ctx.fillStyle = ['#e0503a', '#3a8ae0', '#3fae5a', '#f0b030', '#9a5ad8'][Math.floor(rnd() * 5)];
    ctx.fillRect(x, 700 - bh, 18 + rnd() * 6, bh);
  }
  // The five numbered slots the words go into.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'; ctx.beginPath(); ctx.roundRect(40, 58, 880, 200, 24); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const cx = px2(-180 + i * 90); const cy = py2(112);
    ctx.setLineDash([10, 8]); ctx.lineWidth = 4; ctx.strokeStyle = '#a07ac8';
    ctx.beginPath(); ctx.roundRect(cx - 80, cy - 90, 160, 180, 18); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, String(i + 1), cx, cy, 64, 'rgba(160, 122, 200, 0.35)');
  }
  text(ctx, 'ABC ORDER DETECTIVES', 480, 30, 30, '#7a3a8a');
  text(ctx, 'a b c d e f g h i j k l m n o p q r s t u v w x y z', 480, 274, 24, '#5a4a8a', 700);
}

function abcCardScript(i) {
  const [sx, sy] = ABC_START[i];
  const ranks = ABC_ROUNDS.map((r) => r.words[i][2]);
  return `
when flag clicked:
    set "done" to 0
    switch costume to "r1"
    go to x: ${sx} y: ${sy}
    set size to 85 %

when I receive "round":
    set "done" to 0
    if ((round) = 2) then:
        switch costume to "r2"
    if ((round) = 3) then:
        switch costume to "r3"
    glide 0.5 secs to x: ${sx} y: ${sy}

when this sprite clicked:
    if (((done) = 0) and ((ready) = 1)) then:
${ranks.map((r, k) => `        if ((round) = ${k + 1}) then:
            set "rank" to ${r}`).join('\n')}
        if ((rank) = (next)) then:
            set "done" to 1
            set "slot" to (next)
            change "next" by 1
            start sound "coin"
            go to "front" layer
            glide 0.4 secs to x: (-270 + ((slot) * 90)) y: 112
            if ((slot) = 5) then:
                broadcast "sorted"
        else:
            set "missed" to 1
            start sound "hit"
            repeat 3:
                change x by 5
                wait 0.04 seconds
                change x by -5
                wait 0.04 seconds
            broadcast "hint"
`;
}

const abcOrder = {
  id: 'abc-order', title: 'ABC Order Detectives', kind: 'Game', grades: [3, 5], subject: 'Language Arts',
  blurb: 'Put word cards in alphabetical order, first by the first letter, then the second, then the third, and use guide words like a dictionary.',
  learn: 'How to put words in alphabetical order by comparing the first letter, and the next letter when the first ones match; that a shorter word comes first when it is the start of a longer one (bat, bath); and how a dictionary\'s guide words show which words are on a page.',
  backdrops: [{ name: 'Library', paint: abcBackdrop }],
  variables: { round: 1, next: 1, ready: 0, missed: 0, rounds: 0, quiz: 0 },
  monitors: [['rounds', 'normal', 392, 238], ['quiz', 'normal', 392, 262]],
  sounds: ['tune-playful', 'win', 'chime'],
  sprites: [
    ...ABC_START.map((p, i) => ({
      name: `Card ${i + 1}`,
      costumes: ABC_ROUNDS.map((r, k) => [`r${k + 1}`, abcCard(r.words[i][0], r.words[i][1], r.look, ['#ff8a5c', '#5c9dff', '#3fae5a'][k])]),
      x: p[0], y: p[1], size: 85, variables: { done: 0, rank: 0, slot: 0 }, sounds: ['coin', 'hit'],
    })),
    { name: 'Guide words', costumes: [['page', label('guide words:  frog ... fun', '#fff3c4', INK, 24)]], x: 40, y: -66, visible: false },
    { name: 'Detective', lib: 'toon-sam', use: ['idle', 'talk', 'think', 'cheer0'], x: -212, y: -60, size: 34 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "round" to 1
    set "next" to 1
    set "ready" to 0
    set "rounds" to 0
    set "quiz" to 0
    set "missed" to 0
    start sound "tune-playful"
    show caption "Dictionaries and indexes put words in ALPHABETICAL (ABC) ORDER, so you can find them fast."
    wait 4 seconds
    set "ready" to 1
    show caption "Click the word that comes FIRST in the alphabet, then the next one. Look at the FIRST letter (in red)."

when I receive "hint":
    if ((round) = 1) then:
        show caption "Not that one yet! Find the red first letter that comes earliest in a, b, c, d, e..."
    if ((round) = 2) then:
        show caption "They all start with S, so look at the SECOND letter: h comes before n, o, t and u."
    if ((round) = 3) then:
        show caption "They all start with BA. Look at the THIRD letter. If one word runs out of letters first, it goes first."

when I receive "sorted":
    set "ready" to 0
    if ((missed) = 0) then:
        start sound "chime"
    change "rounds" by 1
    set "missed" to 0
    if ((round) = 1) then:
        show caption "apple, bear, cat, dog, egg: sorted by their FIRST letters!"
    if ((round) = 2) then:
        show caption "ship, snake, sock, star, sun: same first letter, so the SECOND letter decides."
    if ((round) = 3) then:
        show caption "bag, ball, banana, bat, bath. BAT comes before BATH: when one word runs out of letters, the shorter word comes first."
    wait 4 seconds
    if ((round) < 3) then:
        change "round" by 1
        set "next" to 1
        broadcast "round" and wait
        set "ready" to 1
        if ((round) = 2) then:
            show caption "Round 2: every word starts with S! Look at the SECOND letter."
        if ((round) = 3) then:
            show caption "Round 3: every word starts with BA. Look at the THIRD letter."
    else:
        start sound "win"
        broadcast "quiz"

when I receive "quiz":
    show caption "A dictionary prints two GUIDE WORDS at the top of each page: the first and last words on that page."
    wait 4 seconds
    ask "This page's guide words are FROG and FUN. Is the word FRUIT on this page? (yes or no)" and wait
    if ((answer) contains "yes" ?) then:
        change "quiz" by 1
        show caption "Yes! fro- then fru-: o comes before u. And fr- comes before fu-. So fruit fits between."
    else:
        show caption "It is! frog, fruit, fun: fruit fits between them."
    ask "Is FISH on the page between FROG and FUN? (yes or no)" and wait
    if ((answer) contains "no" ?) then:
        change "quiz" by 1
        show caption "Right! fi- comes before fr-, so fish is on an earlier page."
    else:
        show caption "No: fi- comes before fr-, so fish is on an earlier page."
    ask "Is FULL on the page between FROG and FUN? (yes or no)" and wait
    if ((answer) contains "yes" ?) then:
        change "quiz" by 1
        show caption "Yes! ful- comes before fun-, because l comes before n."
    else:
        show caption "It is: ful- comes before fun-, because l comes before n."
    wait 3 seconds
    show caption (join (join "Detective work done! Quiz: " (quiz)) " out of 3. Try putting your friends' names in ABC order.")
`,
    ...Object.fromEntries(ABC_START.map((p, i) => [`Card ${i + 1}`, abcCardScript(i)])),
    'Guide words': `
when flag clicked:
    hide

when I receive "quiz":
    show
`,
    Detective: `
when flag clicked:
    switch costume to "talk"
    say "Detectives look closely, one letter at a time!" for 4 seconds
    switch costume to "think"

when I receive "sorted":
    switch costume to "cheer0"
    wait 2 seconds
    switch costume to "think"
`,
  },
  picture: [[300]],
  check: [{ frames: 260 },
    { click: 'Card 2' }, { frames: 30 }, { click: 'Card 1' }, { frames: 20 }, { expect: { next: 2, missed: 1 } }, { click: 'Card 4' }, { frames: 30 },
    { click: 'Card 1' }, { frames: 30 }, { click: 'Card 5' }, { frames: 30 }, { click: 'Card 3' }, { frames: 330 }, { expect: { round: 2, rounds: 1 } },
    { click: 'Card 3' }, { frames: 30 }, { click: 'Card 5' }, { frames: 30 }, { click: 'Card 4' }, { frames: 30 }, { click: 'Card 1' }, { frames: 30 }, { click: 'Card 2' }, { frames: 330 },
    { expect: { round: 3, rounds: 2 } },
    { click: 'Card 2' }, { frames: 30 }, { click: 'Card 5' }, { frames: 30 }, { click: 'Card 4' }, { frames: 30 }, { click: 'Card 1' }, { frames: 30 }, { click: 'Card 3' }, { frames: 600 },
    { answer: 'yes' }, { frames: 30 }, { answer: 'no' }, { frames: 30 }, { answer: 'yes' }, { frames: 30 }, { expect: { rounds: 3, quiz: 3 } }],
};


// =================================================================================================
// 18. THE PLOT MOUNTAIN (Language Arts, 6-8)
// =================================================================================================

// The five parts of a plot: [sign, station x, y, emoji, what it is, this story's scene].
const PLOT = [
  ['Exposition', -185, -36, '🏠', 'EXPOSITION: the beginning. It introduces the characters, the setting (where and when) and how things normally are.',
    'Mia lives by the sea with her grandpa,\nwho keeps the old lighthouse.'],
  ['Rising action', -96, 36, '⛈️', 'RISING ACTION: a problem appears and things get harder. The tension builds, scene by scene.',
    'A storm blows in. Grandpa hurts his ankle,\nand the lighthouse lamp goes out.'],
  ['Climax', 0, 108, '🔥', 'CLIMAX: the turning point, the most exciting moment, when the main character faces the problem head on.',
    'In the dark, Mia climbs the tower and relights\nthe lamp just as a boat nears the rocks.'],
  ['Falling action', 96, 36, '⛵', 'FALLING ACTION: what happens because of the climax. The tension eases and loose ends start to tie up.',
    'The fishing boat sees the light, turns,\nand sails safely into the harbour.'],
  ['Resolution', 185, -36, '🎉', 'RESOLUTION: the ending. The problem is solved and we see how life has changed.',
    'The village thanks Mia, and Grandpa says\nshe will make a fine lighthouse keeper.'],
];
const PLOT_ORDER = [3, 1, 5, 2, 4];   // the scenes are shown mixed up, in this order

function plotBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#ffb88a', '#ffd8a8', '#bfe4ff']);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  for (const [x, y, r] of [[120, 90, 34], [160, 80, 44], [205, 92, 30], [760, 120, 36], [805, 108, 46], [850, 122, 30]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  // The sea in the distance and the mountain.
  ctx.fillStyle = '#5aa8e8'; ctx.fillRect(0, py2(-30), w, h);
  shape(ctx, [[px2(-250), py2(-62)], [px2(-120), py2(60)], [px2(0), py2(128)], [px2(120), py2(60)], [px2(250), py2(-62)]], '#7fbf5a', '#3f6a2a', 5);
  shape(ctx, [[px2(-38), py2(98)], [px2(0), py2(128)], [px2(38), py2(98)], [px2(16), py2(104)], [px2(0), py2(94)], [px2(-16), py2(104)]], '#ffffff', null);
  ctx.fillStyle = '#6aaf4a';
  const rnd = seeded(14);
  for (let i = 0; i < 30; i++) { const x = px2(-200 + rnd() * 400); const y = py2(-50 + rnd() * 60); ctx.beginPath(); ctx.arc(x, y, 6 + rnd() * 8, 0, Math.PI * 2); ctx.fill(); }
  // The trail, and a flag at each of the five stations.
  ctx.setLineDash([12, 10]);
  rope(ctx, () => { ctx.beginPath(); PLOT.forEach(([, x, y], i) => (i ? ctx.lineTo(px2(x), py2(y)) : ctx.moveTo(px2(x), py2(y)))); }, '#fff3c4', 5);
  ctx.setLineDash([]);
  PLOT.forEach(([, x, y], i) => {
    const fx = px2(x) + 26; const fy = py2(y);
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 52); ctx.stroke();
    shape(ctx, [[fx, fy - 52], [fx + 30, fy - 42], [fx, fy - 32]], ['#ff6a5a', '#ffb33a', '#e0202a', '#3a8ae0', '#3fae5a'][i], INK, 3);
    text(ctx, String(i + 1), fx + 11, fy - 42, 15, '#ffffff');
  });
  outlined(ctx, 'THE PLOT MOUNTAIN', 480, 34, 34, '#ffe14a');
}

function plotSignScript(k) {
  const pick = `
    if ((ready) = 1) then:
        if ((part) = ${k}) then:
            set "ready" to 0
            if ((missed) = 0) then:
                change "score" by 1
            change "placed" by 1
            start sound "coin"
            show caption "${PLOT[k - 1][4]}"
            broadcast "placed"
            wait 5 seconds
            broadcast "next"
        else:
            set "missed" to 1
            start sound "hit"
            show caption "Not quite. Is this scene the START, the BUILD-UP, the PEAK, the WIND-DOWN or the ENDING?"`;
  return `
when this sprite clicked:${pick}

when "${k}" key pressed:${pick}
`;
}

const plotMountain = {
  id: 'plot-mountain', title: 'The Plot Mountain', kind: 'Story', grades: [6, 8], subject: 'Language Arts',
  blurb: 'A story\'s five scenes arrive mixed up. Put each on the plot mountain, from exposition to resolution, then climb it and hear the story in order.',
  learn: 'The five parts of a plot (exposition, rising action, climax, falling action and resolution), how tension rises to a turning point and then eases, and Freytag\'s pyramid, the "plot mountain" drawn by Gustav Freytag in 1863.',
  backdrops: [{ name: 'Mountain', paint: plotBackdrop }],
  variables: { card: 0, part: 0, ready: 0, missed: 0, placed: 0, score: 0 },
  monitors: [['score', 'normal', 8, 8]],
  sounds: ['tune-wonder', 'win'],
  sprites: [
    ...PLOT.map(([name, x, y, ch], i) => ({ name: `Icon ${i + 1}`, costumes: [['icon', emoji(ch, 80)]], x: x - 20, y: y + 12, size: 75, visible: false })),
    { name: 'Climber', lib: 'toon-riley', use: ['idle', 'walk0', 'climb0', 'cheer0', 'think'], x: -150, y: -32, size: 30, sounds: ['win'] },
    { name: 'Scene', costumes: PLOT.map((p, i) => [`s${i + 1}`, label(p[5], '#fffaf0', INK, 21)]), x: 0, y: 4, visible: false, sounds: ['whoosh'] },
    ...PLOT.map(([name], i) => ({ name, costumes: [['sign', label(name, ['#ff9a8a', '#ffc96a', '#ff6a7a', '#8fc8ff', '#9ae0a0'][i], INK, 18)]], x: [-196, -101, -12, 82, 186][i], y: -64, sounds: ['coin', 'hit'] })),
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "card" to 0
    set "ready" to 0
    set "placed" to 0
    set "score" to 0
    start sound "tune-wonder"
    show caption "Most stories have a shape called a PLOT. Draw it as a mountain: the tension climbs to a peak, then falls."
    wait 5 seconds
    show caption "Here come the 5 scenes of a story, all mixed up. Read each one, then click the part of the plot it belongs to."
    wait 4 seconds
    broadcast "next"

when I receive "next":
    change "card" by 1
    set "missed" to 0
${PLOT_ORDER.map((p, i) => `    if ((card) = ${i + 1}) then:
        set "part" to ${p}`).join('\n')}
    if ((card) < 6) then:
        broadcast "show scene"
    else:
        broadcast "retell"
`,
    Scene: `
when flag clicked:
    hide

when I receive "show scene":
    go to x: 0 y: 4
    set size to 100 %
${PLOT.map((p, i) => `    if ((part) = ${i + 1}) then:
        switch costume to "s${i + 1}"`).join('\n')}
    go to "front" layer
    set "ghost" effect to 100
    show
    start sound "whoosh"
    repeat 10:
        change "ghost" effect by -10
    set "ready" to 1

when I receive "placed":
${PLOT.map(([, x, y], i) => `    if ((part) = ${i + 1}) then:
        glide 0.5 secs to x: ${x} y: ${y + 10}`).join('\n')}
    hide
`,
    ...Object.fromEntries(PLOT.map((p, i) => [`Icon ${i + 1}`, `
when flag clicked:
    hide

when I receive "placed":
    if ((part) = ${i + 1}) then:
        wait 0.5 seconds
        show
        repeat 3:
            change size by 12
            wait 0.06 seconds
            change size by -12
`])),
    ...Object.fromEntries(PLOT.map((p, i) => [p[0], plotSignScript(i + 1)])),
    Climber: `
when flag clicked:
    go to x: -150 y: -32
    switch costume to "think"

when I receive "retell":
    start sound "win"
    show caption (join (join "All five placed! You got " (score)) " right first time. Now let's climb the mountain and hear the story in order.")
    wait 4 seconds
${PLOT.map(([name, x, y], i) => `    switch costume to "${i < 2 ? 'climb0' : i === 2 ? 'cheer0' : 'walk0'}"
    glide 1 secs to x: ${x} y: ${y + 18}
    show caption "${name.toUpperCase()}: ${p5(PLOT[i][5])}"
    wait 3.5 seconds`).join('\n')}
    switch costume to "cheer0"
    show caption "Gustav Freytag drew this 'pyramid' in 1863 after studying ancient Greek plays and Shakespeare. Many stories bend the shape: watch for it!"
`,
  },
  picture: [[620]],
  check: [{ frames: 580 }, { click: 'Exposition' }, { frames: 10 }, { expect: { missed: 1, part: 3 } }, { click: 'Climax' }, { frames: 340 },
    { click: 'Exposition' }, { frames: 340 }, { press: '5' }, { frames: 340 }, { click: 'Rising action' }, { frames: 340 }, { click: 'Falling action' }, { frames: 400 },
    { expect: { score: 4, placed: 5, card: 6 } }, { frames: 900 }],
};
function p5(s) { return s.replace('\n', ' '); }


// =================================================================================================
// 19. GREEK AND LATIN ROOTS (Language Arts, 9-12)
// =================================================================================================

const ROOT_A = [['tele', 'far'], ['micro', 'small'], ['bio', 'life'], ['geo', 'earth'], ['thermo', 'heat'], ['chrono', 'time']];
const ROOT_B = [['graph', 'write, draw'], ['scope', 'look at'], ['logy', 'study of'], ['phone', 'sound, voice'], ['meter', 'measure']];
// The combinations that are common English words, and what each one means.
const ROOT_WORDS = [
  ['telegraph', 'a machine that sends written messages far away by wire'],
  ['telescope', 'an instrument for looking at faraway things'],
  ['telephone', 'a device that carries a voice far away'],
  ['microscope', 'an instrument for looking at very small things'],
  ['microphone', 'a device that picks up sound so it can be recorded or made louder'],
  ['micrometer', 'a tool for measuring very small distances'],
  ['biography', 'the written story of a person\'s life'],
  ['biology', 'the study of living things'],
  ['geography', 'the study of the Earth\'s surface, its places and its people'],
  ['geology', 'the study of the Earth\'s rocks and how they formed'],
  ['thermometer', 'an instrument for measuring temperature'],
  ['chronology', 'the order in which events happened in time'],
  ['chronometer', 'a very accurate clock, once used at sea to find longitude'],
  ['chronograph', 'a watch that can also time events, like a stopwatch'],
];

function rootsBackdrop(ctx, w, h) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, h, ['#2a3a6a', '#4a3a7a', '#7a4a6a']);
  ctx.fillRect(0, 0, w, h);
  // Scrolls and stars.
  const rnd = seeded(31);
  ctx.fillStyle = 'rgba(255, 240, 200, 0.12)';
  for (let i = 0; i < 40; i++) { ctx.font = `700 ${18 + rnd() * 20}px Georgia, serif`; ctx.fillText('αβγδεζηθλμπσφω'[i % 14], rnd() * w, rnd() * h); }
  // The parchment the roots are joined on.
  ctx.fillStyle = '#f6e8c4'; ctx.beginPath(); ctx.roundRect(24, 66, 912, 300, 22); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#a07a3a'; ctx.stroke();
  outlined(ctx, 'GREEK AND LATIN ROOTS', 600, 34, 34, '#ffd36a');
  text(ctx, '+', px2(-98), py2(100), 60, '#a0502a');
  text(ctx, '=', px2(38), py2(100), 60, '#a0502a');
  text(ctx, 'Greek root', px2(-168), py2(140), 18, '#7a4a12', 700);
  text(ctx, 'Greek root', px2(-30), py2(140), 18, '#7a4a12', 700);
  text(ctx, 'English word', px2(140), py2(140), 18, '#7a4a12', 700);
  text(ctx, 'click a root card to change it', px2(-100), py2(55), 16, '#7a5a3a', 600);
  text(ctx, 'gold = a real, common word', px2(140), py2(55), 16, '#7a5a3a', 600);
  // Latin roots work the same way.
  ctx.fillStyle = 'rgba(255, 248, 225, 0.92)'; ctx.beginPath(); ctx.roundRect(60, 392, 620, 112, 18); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#c0392b'; ctx.stroke();
  text(ctx, 'LATIN ROOTS work the same way', 370, 416, 20, '#a0301a');
  text(ctx, 'port = carry (transport)     scrib = write (describe)', 370, 450, 18, INK, 600);
  text(ctx, 'dict = say (predict)     spect = look (inspect)', 370, 480, 18, INK, 600);
}

function rootCard(root, meaning, prefix) {
  return label(prefix ? `${root.toUpperCase()}-\n${meaning}` : `-${root.toUpperCase()}\n${meaning}`, prefix ? '#ffe4a8' : '#c8e4ff', INK, 26);
}

const roots = {
  id: 'word-roots', title: 'Greek and Latin Roots', kind: 'Game', grades: [9, 12], subject: 'Language Arts',
  blurb: 'Snap Greek roots together to build words like telescope and chronometer, then decode hard words like anachronism from their parts.',
  learn: 'Etymology: many English words, especially in science, are built from Greek and Latin roots, so knowing a root like chrono (time), graph (write) or bene (well) lets you work out the meaning of a word you have never seen.',
  backdrops: [{ name: 'Scriptorium', paint: rootsBackdrop }],
  variables: { word: '', meaning: '', found: 0, foundList: '|', real: 0, m1: '', m2: '', score: 0 },
  monitors: [['found', 'normal', 8, 6], ['score', 'normal', 100, 6], ['meaning', 'normal', 150, 146]],
  sounds: ['tune-chill', 'chime', 'pop'],
  sprites: [
    { name: 'First root', costumes: ROOT_A.map(([r, m]) => [r, rootCard(r, m, true)]), x: -168, y: 100, sounds: ['pop'] },
    { name: 'Second root', costumes: ROOT_B.map(([r, m]) => [r, rootCard(r, m, false)]), x: -30, y: 100, sounds: ['pop'] },
    { name: 'Word', costumes: ROOT_A.flatMap(([a]) => ROOT_B.map(([b]) => [a + b, label(a + b, ROOT_WORDS.some(([wd]) => wd === a + b) ? '#ffd23f' : '#e4e0f0', INK, 30)])), x: 140, y: 100 },
    { name: 'Scholar', lib: 'toon-maya', use: ['idle', 'talk', 'think', 'cheer0'], x: 195, y: -40, size: 34 },
  ],
  scripts: {
    Stage: `
when flag clicked:
    set "found" to 0
    set "foundList" to "|"
    set "score" to 0
    broadcast "combine"
    start sound "tune-chill"
    show caption "Many English words are built from Greek and Latin ROOTS, like bricks. TELE means far and GRAPH means write: a telegraph writes far away."

when I receive "combine":
    set "word" to (join ("costume name" of "First root") ("costume name" of "Second root"))
${ROOT_A.map(([r, m]) => `    if (("costume name" of "First root") = "${r}") then:
        set "m1" to "${m}"`).join('\n')}
${ROOT_B.map(([r, m]) => `    if (("costume name" of "Second root") = "${r}") then:
        set "m2" to "${m}"`).join('\n')}
    set "meaning" to (join (join (m1) " + ") (m2))
    set "real" to 0
${ROOT_WORDS.map(([wd, def]) => `    if ((word) = "${wd}") then:
        set "real" to 1
        show caption "${wd.toUpperCase()}: ${def}."`).join('\n')}
    if ((real) = 1) then:
        if (not ((foundList) contains (join "|" (join (word) "|")) ?)) then:
            change "found" by 1
            set "foundList" to (join (foundList) (join (word) "|"))
            start sound "chime"
    else:
        show caption (join (join "'" (word)) (join "' would mean " (join (join (m1) " + ") (join (m2) ". It isn't a common English word, but you can still decode it!"))))

when "q" key pressed:
    set "score" to 0
    ask "ANACHRONISM: Greek ana (back, against) + chronos (time). An anachronism is something placed in the wrong ...?" and wait
    if ((((answer) contains "time" ?) or ((answer) contains "period" ?)) or ((answer) contains "era" ?)) then:
        change "score" by 1
        show caption "Yes: something in the wrong TIME, like a wristwatch in a play about ancient Rome."
    else:
        show caption "The wrong TIME: like a wristwatch in a play about ancient Rome."
    ask "PHILANTHROPIST: Greek philos (loving) + anthropos (human being). A philanthropist loves ...?" and wait
    if ((((answer) contains "human" ?) or ((answer) contains "people" ?)) or (((answer) contains "mankind" ?) or ((answer) contains "humanity" ?))) then:
        change "score" by 1
        show caption "Right: people. A philanthropist gives time or money to help others."
    else:
        show caption "People, humanity: a philanthropist gives time or money to help others."
    ask "BENEVOLENT: Latin bene (well) + volens (wishing). Is a benevolent ruler kind or cruel?" and wait
    if ((answer) contains "kind" ?) then:
        change "score" by 1
        show caption "Yes, kind: wishing others well. Its opposite, MALEVOLENT, starts with Latin male (badly)."
    else:
        show caption "Kind: wishing others well. Its opposite, MALEVOLENT, starts with Latin male (badly)."
    wait 3 seconds
    show caption (join (join "You decoded " (score)) " of 3. Latin roots work the same way: PORT means carry (portable), SCRIB means write (scribble).")
`,
    'First root': `
when flag clicked:
    switch costume to "tele"

when this sprite clicked:
    start sound "pop"
    next costume
    broadcast "combine"

when "left arrow" key pressed:
    start sound "pop"
    next costume
    broadcast "combine"
`,
    'Second root': `
when flag clicked:
    switch costume to "graph"
    wait 6 seconds
    next costume
    broadcast "combine"

when this sprite clicked:
    start sound "pop"
    next costume
    broadcast "combine"

when "right arrow" key pressed:
    start sound "pop"
    next costume
    broadcast "combine"
`,
    Word: `
when I receive "combine":
    switch costume to "telegraph"
    repeat (((("costume #" of "First root") - 1) * 5) + (("costume #" of "Second root") - 1)):
        next costume
    if ((real) = 1) then:
        repeat 2:
            change size by 8
            wait 0.05 seconds
            change size by -8
`,
    Scholar: `
when flag clicked:
    switch costume to "talk"
    say "Can you find all 14 real words? Click the cards, or use the left and right arrow keys." for 6 seconds
    say "Press Q to decode three hard words." for 4 seconds
    switch costume to "think"

when I receive "combine":
    if ((real) = 1) then:
        switch costume to "cheer0"
    else:
        switch costume to "think"
`,
  },
  picture: [[420]],
  check: [{ frames: 420 }, { expect: { word: 'telescope', found: 2 } }, { click: 'Second root' }, { frames: 10 }, { expect: { word: 'telelogy', real: 0, found: 2 } },
    { click: 'Second root' }, { frames: 10 }, { click: 'First root' }, { frames: 10 }, { expect: { word: 'microphone', found: 4, meaning: 'small + sound, voice' } },
    { press: 'left arrow' }, { frames: 10 }, { press: 'right arrow' }, { frames: 10 }, { expect: { word: 'biometer' } },
    { press: 'q' }, { frames: 10 }, { answer: 'time' }, { frames: 30 }, { answer: 'people' }, { frames: 30 }, { answer: 'kind' }, { frames: 30 }, { expect: { score: 3 } }],
};

export default [hieroglyphs, silkRoad, longitude, melody, colourWheel, seurat, sentence, haiku, persuasion, mapSkills, aqueduct, checks, population, beatMaker, perspective, scaleMaths, abcOrder, plotMountain, roots];
