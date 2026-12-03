// Learning projects for the BBC micro:bit (per Rich, 2026-12; plan: ../../../../edusim-microbit-plan.md).
// Ids are PERSISTED in links (?project=<id>), so they are only ever added.
//
// Both are written to work three ways: with a real micro:bit on a USB cable, with the on-screen
// micro:bit (the Connect button in the micro:bit category opens it), and with no micro:bit at all,
// so a class with one board between five computers can still play. A board that is not there reads
// at rest: tilt 0, buttons up, light 128 and 21 °C on the on-screen board.
import { paint } from './kit.js';

const FONT = '"Fredoka", "Nunito", system-ui, sans-serif';
// Stage steps to backdrop pixels (a backdrop is painted at twice stage scale, 960 x 720).
const px = (x) => (x + 240) * 2;
const py = (y) => (180 - y) * 2;

function text(ctx, s, x, y, { size = 24, fill = '#1e2a3a', align = 'center', weight = 700, stroke = null } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

// A micro:bit drawn as a sticker: what a student holds, with its A and B buttons.
function microbitSticker(ctx, x, y, w, accent = '#0f9fa8') {
  const h = w * 0.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, w * 0.08);
  ctx.fillStyle = '#1e2a3a';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();
  const led = w * 0.07;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const on = (r + c) % 2 === 0;
      ctx.fillStyle = on ? '#ff4b4b' : '#3a4a60';
      ctx.fillRect(x + w * 0.3 + c * led * 1.7, y + h * 0.18 + r * led * 1.7, led, led);
    }
  }
  for (const [bx, label] of [[0.12, 'A'], [0.88, 'B']]) {
    ctx.beginPath();
    ctx.arc(x + w * bx, y + h * 0.5, w * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    text(ctx, label, x + w * bx, y + h * 0.76, { size: w * 0.1, fill: '#ffffff' });
  }
}

// =================================================================================================
// 1. Tilt Catch (grades 3-5): the Catch game, steered by tilting a micro:bit
// =================================================================================================

const TILT_CATCH_STAGE = `when flag clicked:
    broadcast "start"

when "A" button pressed:
    broadcast "start"

when I receive "start":
    set "score" to 0
    set "lives" to 3
    show number (lives)

when I receive "game over":
    display icon "sad"`;

// The catcher reads the tilt every frame. Tilted past 3 degrees, the tilt decides where it stands
// (1 degree is 4 steps, so 60 degrees reaches the edge); level or with no micro:bit, the arrow keys
// still work.
const TILT_CATCH_CATCHER = `when I receive "start":
    go to x: 0 y: -125
    say "Tilt the micro:bit to catch the coins! Arrow keys work too." for 2 seconds
    forever:
        if (("abs" of (tilt angle "right")) > 3) then:
            set x to ((tilt angle "right") * 4)
        if (key "right arrow" pressed?) then:
            change x by 9
        if (key "left arrow" pressed?) then:
            change x by -9

when I receive "start":
    forever:
        next costume
        wait 0.15 seconds

when I receive "game over":
    stop "other scripts in sprite"
    start sound "game-over"
    say (join "Game over! You caught " (join (score) " coins. Press A to play again."))`;

const TILT_CATCH_COIN = `when I receive "start":
    hide
    wait 2 seconds
    repeat until ((lives) < 1):
        create clone of "myself"
        wait (pick random 0.7 to 1.3) seconds

when I start as a clone:
    go to x: (pick random -220 to 220) y: 170
    show
    repeat until ((y position) < -165):
        change y by -4
        if (touching "Catcher" ?) then:
            change "score" by 1
            start sound "coin"
            play note 76 for 0.1 beats on micro:bit
            delete this clone
    if ((lives) > 0) then:
        change "lives" by -1
        show number (lives)
        start sound "power-down"
        play sound "sad" on micro:bit
        if ((lives) < 1) then:
            broadcast "game over"
    delete this clone

when I receive "game over":
    delete this clone`;

const tiltCatch = {
  id: 'microbit-catch',
  title: 'Tilt Catch',
  kind: 'Game',
  grades: [3, 5],
  subject: 'Coding',
  blurb: 'Catch the falling coins by tilting a micro:bit. Lives show on its lights; press A to play again.',
  learn: 'A sensor turns a movement into a number: the tilt angle is degrees, and one block turns it into where the catcher stands. Works with a real micro:bit, the on-screen one, or the arrow keys.',
  extensions: ['microbit'],
  backdrops: ['scene-hills'],
  variables: { score: 0, lives: 3 },
  monitors: [['score', 'normal', 8, 8], ['lives', 'normal', 8, 36]],
  sprites: [
    { name: 'Catcher', lib: 'hero-green', use: ['walk a', 'walk b'], x: 0, y: -125, size: 65, rotationStyle: "don't rotate", sounds: ['game-over'] },
    { name: 'Coin', lib: 'item-coin', use: ['coin gold'], x: 0, y: 160, size: 55, visible: false, sounds: ['coin', 'power-down'] },
  ],
  scripts: { Stage: TILT_CATCH_STAGE, Catcher: TILT_CATCH_CATCHER, Coin: TILT_CATCH_COIN },
  // Tilt right 30 degrees for the picture, so the catcher is off-centre and coins are falling.
  picture: [[40], [60, [], ['A 512 0 -887']]],
  check: [
    { frames: 60 },
    { microbit: ['A 512 0 -887'] },
    { frames: 30 },
    { frames: 30, keys: ['left arrow'] },
    { microbit: ['A 0 0 -1024', 'B A 1', 'B A 0'] },
    { frames: 200 },
  ],
};

// =================================================================================================
// 2. Light and Heat Detective (grades 5-8): a live graph of the micro:bit's light and temperature
// =================================================================================================
// The honesty lines follow MakeCode's own reference pages (input/light-level, input/temperature,
// read 2026-12-02): light is measured "by using some of the LEDs" on a scale "from 0 (dark) to 255
// (bright)", with no unit; temperature is how hot the CPU is, "usually close to" the room's, and the
// board "might warm up a little if you make it work hard".

// The graph area runs from x -200 to 220 and from y -130 to 130 on the stage.
function graphBackdrop(kind) {
  const light = kind === 'light';
  return (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, light ? '#fff6d8' : '#ffe7e2');
    g.addColorStop(1, light ? '#ffe9a8' : '#ffc9bd');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // The paper.
    ctx.beginPath();
    ctx.roundRect(px(-232), py(140), px(230) - px(-232), py(-140) - py(140), 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1e2a3a';
    ctx.stroke();
    // Grid lines and the scale. Light: 0 to 255 is y - 128. Temperature: -10 to 50 °C is 4y - 80.
    const ticks = light ? [0, 64, 128, 192, 255] : [-10, 0, 10, 20, 30, 40, 50];
    const yOf = (v) => (light ? v - 128 : v * 4 - 80);
    ctx.lineWidth = 2;
    for (const v of ticks) {
      ctx.strokeStyle = 'rgba(30,42,58,0.15)';
      ctx.beginPath();
      ctx.moveTo(px(-200), py(yOf(v)));
      ctx.lineTo(px(220), py(yOf(v)));
      ctx.stroke();
      text(ctx, String(v), px(-205), py(yOf(v)), { size: 18, align: 'right', fill: '#5a6578' });
    }
    text(ctx, light ? 'LIGHT LEVEL (0 to 255)' : 'TEMPERATURE (°C)', px(-35), py(160), { size: 32, fill: light ? '#b07800' : '#c0392b', stroke: '#ffffff' });
    text(ctx, 'time →', px(200), py(-150), { size: 20, fill: '#5a6578' });
    const note = light
      ? 'A scale from 0 to 255, not lux: the LEDs measure the light. Cover them to make it darker.'
      : "The chip's own temperature: close to the room's, and a little warm when it works hard.";
    text(ctx, note, px(0), py(-168), { size: 19, fill: '#1e2a3a', weight: 600 });
    microbitSticker(ctx, px(-170), py(176), 64);
  };
}

const DETECTIVE_STAGE = `when I receive "clear":
    if ((mode) = "light") then:
        switch backdrop to "Light graph"
    else:
        switch backdrop to "Temperature graph"`;

// One reading every tenth of a second, drawn as a line with the pen and as a bar on the
// micro:bit's own lights. The graph wraps round when it reaches the right-hand edge.
const DETECTIVE_PROBE = `when flag clicked:
    set "mode" to "light"
    broadcast "clear"
    say "Cover the micro:bit, or shine a light on it. B: temperature. A: start again." for 4 seconds

when "B" button pressed:
    if ((mode) = "light") then:
        set "mode" to "temperature"
    else:
        set "mode" to "light"
    broadcast "clear"

when "A" button pressed:
    broadcast "clear"

when I receive "clear":
    pen up
    erase all
    set pen size to 4
    set x to -200
    forever:
        if ((mode) = "light") then:
            set "reading" to (light level)
            set pen color to "#e0a100"
            set y to ((reading) - 128)
            plot bar graph of (reading) up to 255
        else:
            set "reading" to (temperature °C)
            set pen color to "#e5484d"
            set y to (((reading) * 4) - 80)
            plot bar graph of ((reading) + 10) up to 60
        pen down
        change x by 2
        if ((x position) > 220) then:
            pen up
            erase all
            set x to -200
        wait 0.1 seconds`;

const detective = {
  id: 'light-detective',
  title: 'Light and Heat Detective',
  kind: 'Simulation',
  grades: [5, 8],
  subject: 'Physics & Chemistry',
  blurb: 'A live graph of a micro:bit\'s light level, or its temperature with B. The lights show a bar.',
  learn: 'A sensor reading over time is a graph: cover the micro:bit, warm it in a hand, and see the line answer. Light level is a scale from 0 to 255 (not lux), and the temperature is the chip\'s own: close to the room\'s, and a little warm when the board works hard.',
  extensions: ['microbit'],
  backdrops: [{ name: 'Light graph', paint: graphBackdrop('light') }, { name: 'Temperature graph', paint: graphBackdrop('temperature') }],
  variables: { mode: 'light', reading: 0 },
  monitors: [['reading', 'large', 8, 8], [{ opcode: 'microbit_lightLevel' }, 'normal', 336, 8], [{ opcode: 'microbit_temperature' }, 'normal', 336, 36]],
  sprites: [
    {
      name: 'Probe', x: -200, y: 0, size: 60,
      costumes: [['probe', paint(64, 64, (ctx, w, h) => {
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 18, 0, Math.PI * 2);
        ctx.fillStyle = '#0f9fa8';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#1e2a3a';
        ctx.stroke();
      })]],
    },
  ],
  scripts: { Stage: DETECTIVE_STAGE, Probe: DETECTIVE_PROBE },
  // The light rises and falls through the picture, as a hand is lifted off the board and put back.
  picture: [
    [30, [], ['E 21 60 0']], [20, [], ['E 21 90 0']], [20, [], ['E 21 140 0']], [20, [], ['E 21 200 0']],
    [20, [], ['E 21 220 0']], [20, [], ['E 21 160 0']], [20, [], ['E 21 80 0']], [20, [], ['E 21 30 0']],
    [20, [], ['E 21 70 0']], [20, [], ['E 21 150 0']],
  ],
  check: [
    { frames: 30 },
    { microbit: ['E 21 30 0'] },
    { frames: 20 },
    { microbit: ['E 21 200 0'] },
    { frames: 20 },
    { expect: { mode: 'light', reading: 200 } },
    { microbit: ['B B 1', 'B B 0'] },
    { frames: 20 },
    { expect: { mode: 'temperature', reading: 21 } },
  ],
};

export default [tiltCatch, detective];
