// Edusim Stages' micro:bit blocks and its two micro:bit projects, through the REAL Stages runtime
// against a real MicrobitHub fed protocol lines as a board (or the on-screen micro:bit) would send
// them. Run by tools/check-microbit.mjs (section 5).
//
//   1. every block in the micro:bit category is one the runtime knows, prints and reads back as text;
//   2. Tilt Catch: tilting the board right moves the catcher right, left moves it left, level hands
//      it back to the arrow keys, lives show on the LEDs, a miss plays on the board, A restarts;
//   3. Light and Heat Detective: light 30 then 200 raises the graph's pen, the LEDs show a bar, B
//      switches to temperature, A starts the graph again;
//   4. with no hub every reading is at rest and nothing throws; dispose() stops listening;
//   5. a student's own variable called "light level" stays theirs in the Text view;
//   6. project.extensions is set from the blocks and survives a file round trip.
import { MicrobitHub } from '../../../src/microbit/MicrobitHub.js';
import { ICONS, barFrame } from '../../../src/microbit/protocol.js';
import { BLOCKS, CATEGORIES } from '../../../Stages/src/blocks/defs.js';
import { createBlock } from '../../../Stages/src/blocks/make.js';
import { FRAME_RATE, Runtime, matrixFrame } from '../../../Stages/src/runtime/Runtime.js';
import { emptyProject, makeSprite, normalise, toFileText, fromFileText } from '../../../Stages/src/project/Project.js';
import { parseScripts, printScripts } from '../../../Stages/src/text/text.js';
import learning from '../../../Stages/src/templates/learning/microbit.js';

const MB = [...BLOCKS.values()].filter((d) => d.cat === 'microbit');

// The project from its spec, with stand-in costumes and sounds (node has no canvas): the scripts
// are the real ones, compiled from the spec's text exactly as the app compiles them.
function projectFrom(spec) {
  const p = emptyProject(spec.title);
  const stage = p.targets[0];
  stage.variables = { ...spec.variables };
  stage.costumes = (spec.backdrops || []).map((b, i) => ({ id: `bd${i}`, name: typeof b === 'string' ? b : b.name, assetId: `bda${i}`, cx: 240, cy: 180, resolution: 1, width: 480, height: 360 }));
  for (const s of spec.sprites) {
    const { name, lib, use, emoji, costumes, sounds = [], ...props } = s;
    const t = makeSprite(name, props);
    const names = use || (costumes || [[name]]).map(([n]) => n);
    t.costumes = names.map((n, i) => ({ id: `${name}c${i}`, name: n, assetId: `${name}a${i}`, cx: 10, cy: 10, resolution: 1, width: 20, height: 20 }));
    t.sounds = sounds.map((id) => ({ id: `${name}-${id}`, name: id, assetId: `${name}-${id}`, duration: 0.3 }));
    p.targets.push(t);
  }
  for (const [who, text] of Object.entries(spec.scripts)) {
    const t = who === 'Stage' ? stage : p.targets.find((x) => x.name === who);
    t.scripts = parseScripts(text, { variables: Object.keys(stage.variables) }).map((blocks, i) => ({ id: `s${i}`, x: 0, y: 0, blocks }));
  }
  if (spec.extensions) p.extensions = [...spec.extensions];
  return normalise(p);
}

function setup(spec, { withHub = true } = {}) {
  const clock = { t: 0 };
  let seed = 11;
  const hub = withHub ? new MicrobitHub({ now: () => clock.t * 1000, setTimer: () => 0, clearTimer: () => {} }) : null;
  const calls = { note: 0, sound: [], number: [] };
  if (hub) {
    const { playNote, playSound, showNumber } = hub;
    hub.playNote = (...a) => { calls.note++; return playNote.apply(hub, a); };
    hub.playSound = (n) => { calls.sound.push(n); return playSound.call(hub, n); };
    hub.showNumber = (n) => { calls.number.push(n); return showNumber.call(hub, n); };
  }
  const lines = [];
  const project = projectFrom(spec);
  const rt = new Runtime(project, {
    now: () => clock.t,
    random: () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; },
    maskFor: () => null,
    audio: { play: (t, s) => s.duration || 0.3, stopAll: () => {}, note: () => {} },
    pen: { line: (...a) => lines.push(a.slice(0, 4)), dot: () => {}, stamp: () => {}, clear: () => lines.push('clear') },
    microbit: hub,
  });
  const step = (n = 1) => { for (let i = 0; i < n; i++) { rt.step(); clock.t += 1 / FRAME_RATE; } };
  const send = (...ls) => { for (const l of ls) hub.receiveLine(l, { fromVirtual: true }); };
  return { project, rt, hub, step, send, lines, calls, sprite: (n) => rt.spriteNamed(n), vars: () => project.targets[0].variables };
}

const lit = (frame) => frame.filter((d) => d > 0).length;
const sameFrame = (a, icon) => a.join('') === [...ICONS[icon]].join('');

export default async function ({ ok }) {
  // --- 1. the category ------------------------------------------------------------------------
  ok(CATEGORIES.microbit?.fill === '#0f9fa8' && CATEGORIES.microbit?.dark === '#0b7a81', 'the micro:bit category has its colours');
  const scratch = ['whenButtonPressed', 'isButtonPressed', 'whenGesture', 'displaySymbol', 'displayText', 'displayClear', 'whenTilted', 'isTilted', 'getTiltAngle', 'whenPinConnected'];
  for (const op of scratch) ok(BLOCKS.has(`microbit_${op}`), `Scratch's microbit_${op} is a block`);
  ok(JSON.stringify(BLOCKS.get('microbit_whenButtonPressed').inputs.BTN.options) === '["A","B","any"]', "BTN is Scratch's A / B / any");
  ok(JSON.stringify(BLOCKS.get('microbit_whenTilted').inputs.DIRECTION.options) === '["any","front","back","left","right"]', "DIRECTION is Scratch's");
  ok(JSON.stringify(BLOCKS.get('microbit_whenGesture').inputs.GESTURE.options) === '["moved","shaken","jumped"]', "GESTURE is Scratch's");
  for (const d of MB) {
    const text = printScripts([{ blocks: [createBlock(d.type)] }]);
    let back;
    try { back = parseScripts(text, { variables: [] })[0]; } catch (e) { back = null; }
    const b = back && (d.shape === 'hat' || back[0].type !== 'event_whenflagclicked') ? back : null;
    ok(b && JSON.stringify(b).includes(`"${d.type}"`), `${d.type} round-trips as text`);
  }
  ok(matrixFrame('1000001000001000001000001').filter(Boolean).length === 5 && matrixFrame('heart').join('') === ICONS.heart, 'a display slot takes 25 digits or an icon name');

  // --- 2. Tilt Catch ----------------------------------------------------------------------------
  {
    const spec = learning.find((s) => s.id === 'microbit-catch');
    const g = setup(spec);
    const catcher = g.sprite('Catcher');
    g.rt.greenFlag();
    g.step(75); // past the 2-second hello
    ok(g.calls.number.at(-1) === 3, 'lives (3) go to the micro:bit as a number');
    const level = catcher.x;
    g.send('A 512 0 -887'); // 30 degrees to the right
    g.step(30);
    ok(Math.abs(g.hub.tiltAngle('right') - 30) < 0.5, 'the hub reads 30 degrees right');
    ok(catcher.x > level + 100, `tilted right for a second, the catcher's x rises (${level} -> ${catcher.x})`);
    g.send('A -512 0 -887');
    g.step(30);
    ok(catcher.x < -100, `tilted left, it goes left (${catcher.x})`);
    g.send('A 0 0 -1024');
    g.step(2);
    const before = catcher.x;
    g.rt.keys = new Set(['right arrow']);
    g.step(10);
    g.rt.keys = new Set();
    ok(catcher.x > before + 80, `level again, the arrow keys still steer (${before} -> ${catcher.x})`);
    // Stand at the far edge and let the coins fall: three misses, each on the board, then game over.
    g.send('A -1000 0 -200');
    let frames = 0;
    while (Number(g.vars().lives) > 0 && frames < 30 * 120) { g.step(10); frames += 10; }
    g.step(10);
    ok(Number(g.vars().lives) === 0, `three misses end the game (lives ${g.vars().lives} after ${frames} frames)`);
    ok(g.calls.sound.filter((s) => s === 'sad').length === 3, `each miss plays "sad" on the micro:bit (${g.calls.sound.join(',')})`);
    ok(sameFrame(g.hub.display, 'sad'), 'game over shows the sad face on the LEDs');
    g.send('A 0 0 -1024', 'B A 1', 'B A 0');
    g.step(3);
    ok(Number(g.vars().lives) === 3 && Number(g.vars().score) === 0, `button A starts again (${JSON.stringify(g.vars())}, buttons ${JSON.stringify(g.hub.buttons)})`);
    // A catch plays a note on the board: stand under a coin and wait.
    let caught = 0;
    for (let i = 0; i < 30 * 40 && !caught; i += 5) {
      const coins = g.rt.drawOrder.filter((t) => t.isClone && t.visible);
      if (coins.length) catcher.x = coins[0].x;
      g.step(5);
      caught = Number(g.vars().score);
    }
    ok(caught > 0 && g.calls.note > 0, `a catch scores and plays a note on the micro:bit (score ${caught}, notes ${g.calls.note})`);
    g.rt.dispose();
  }

  // --- 3. Light and Heat Detective --------------------------------------------------------------
  {
    const spec = learning.find((s) => s.id === 'light-detective');
    const g = setup(spec);
    g.rt.greenFlag();
    g.step(10);
    g.send('E 21 30 0');
    g.step(12);
    const probe = g.sprite('Probe');
    const yDark = probe.y;
    ok(Number(g.vars().reading) === 30 && yDark === 30 - 128, `light 30 puts the pen at ${yDark}`);
    g.send('E 21 200 0');
    g.step(12);
    const lastLine = g.lines.filter(Array.isArray).at(-1);
    ok(probe.y === 200 - 128 && probe.y > yDark && lastLine && lastLine[3] > yDark, `light 200 raises the graph's pen (${yDark} -> ${probe.y})`);
    ok(lit(g.hub.display) === lit(barFrame(200, 255)) && lit(g.hub.display) > 15, `the LEDs show a bar of ${lit(g.hub.display)} lights`);
    ok(g.hub.wants.L, 'reading the light level asks the board to switch its light sensor on');
    g.send('B B 1', 'B B 0');
    g.step(12);
    ok(g.vars().mode === 'temperature' && Number(g.vars().reading) === 21, `B switches to temperature (${g.vars().mode}, ${g.vars().reading})`);
    ok(g.project.targets[0].currentCostume === 1, 'and the stage shows the temperature graph');
    g.send('E 30 200 0');
    g.step(12);
    ok(probe.y === 30 * 4 - 80, `30 °C draws at ${probe.y}`);
    const clears = g.lines.filter((l) => l === 'clear').length;
    g.send('B A 1', 'B A 0');
    g.step(3);
    ok(g.lines.filter((l) => l === 'clear').length === clears + 1 && probe.x < -190, 'A starts the graph again');
    g.send('B B 1', 'B B 0');
    g.step(3);
    ok(g.vars().mode === 'light', 'B again goes back to light');
    g.rt.dispose();
  }

  // --- 4. no hub; dispose -------------------------------------------------------------------------
  {
    const g = setup(learning.find((s) => s.id === 'microbit-catch'), { withHub: false });
    let threw = null;
    try { g.rt.greenFlag(); g.step(120); } catch (e) { threw = e; }
    ok(!threw && g.rt.warnings.length === 0, `with no micro:bit, Tilt Catch runs and nothing warns${threw ? `: ${threw.message}` : ''}`);
    const tilt = g.rt.evalBlock(createBlock('microbit_getTiltAngle', { DIRECTION: 'right' }), { target: g.sprite('Catcher') });
    const pressed = g.rt.evalBlock(createBlock('microbit_isButtonPressed'), { target: g.sprite('Catcher') });
    ok(tilt === 0 && pressed === false, 'with no micro:bit, tilt reads 0 and buttons read not pressed');
  }
  {
    const g = setup(learning.find((s) => s.id === 'light-detective'));
    g.rt.greenFlag();
    g.step(5);
    g.rt.dispose();
    g.send('B B 1', 'B B 0');
    g.step(5);
    ok(g.vars().mode === 'light', 'after dispose() the runtime no longer hears the board');
  }

  // --- 5. a student's own variable keeps its name ------------------------------------------------
  {
    const own = parseScripts('when flag clicked:\n    say (light level)', { variables: ['light level'] })[0][1].inputs.MESSAGE.block.type;
    const board = parseScripts('when flag clicked:\n    say (light level)', { variables: [] })[0][1].inputs.MESSAGE.block.type;
    ok(own === 'data_variable' && board === 'microbit_lightLevel', `"(light level)" is the student's variable when they have one (${own}, ${board})`);
    const temp = parseScripts('when flag clicked:\n    say (temperature)', { variables: ['temperature'] })[0][1].inputs.MESSAGE.block.type;
    ok(temp === 'data_variable', 'and "(temperature)" stays a variable in the projects that have one');
  }

  // --- 6. extensions --------------------------------------------------------------------------------
  {
    const p = emptyProject('x');
    p.targets[0].scripts = [{ id: 's', x: 0, y: 0, blocks: [createBlock('event_whenflagclicked'), createBlock('microbit_displayIcon')] }];
    normalise(p);
    ok(JSON.stringify(p.extensions) === '["microbit"]', 'a project using a micro:bit block gets extensions: ["microbit"]');
    const plainP = normalise(emptyProject('y'));
    ok(!('extensions' in plainP), 'a project without one has no extensions field (old files are unchanged)');
    const back = fromFileText(await toFileText(p));
    ok(JSON.stringify(back.extensions) === '["microbit"]', 'extensions survive a file round trip');
    const added = normalise({ ...emptyProject('z'), extensions: ['microbit'] });
    ok(JSON.stringify(added.extensions) === '["microbit"]', '"Add micro:bit" with no blocks yet is kept');
  }
}
