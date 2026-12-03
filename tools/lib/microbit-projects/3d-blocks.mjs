// The 3D app's (and HiFi's) ten micro:bit blocks, through the REAL ProgramRunner and the real
// ProgramManager, against a real MicrobitHub fed protocol lines as a board would send them.
// Run by tools/check-microbit.mjs (section 5).
//
//   1. every sensor `microbitRead` offers reads what the board sent, and takes no frame;
//   2. the hats fire on the right button and gesture and not on the others, through the hub's
//      own events, in run-blocks AND in ProgramManager (which is what the app uses);
//   3. every output block reaches the hub's display and the line the board would be sent;
//   4. tilt steers: `forever { set turn to micro:bit tilt left-right; rotate turn }` turns the
//      object by the tilt, and the other way when tilted the other way;
//   5. with no board, readings are 0 and the output blocks do nothing (and nothing throws);
//   6. the same program typed at Basic Beginner and Basic Pro is the same blocks, and the
//      JavaScript view (blocksToJs) reads and shows the same.
import * as THREE from 'three';
import { MicrobitHub } from '../../../src/microbit/MicrobitHub.js';
import { accelFromTilt, ICONS, frameCommand } from '../../../src/microbit/protocol.js';
import { makeBlock, BLOCK_DEFS, MICROBIT_TYPES, programUsesMicrobit } from '../../../src/BlockDefs.js';
import { runBlocks, runBlocksAsJs } from '../run-blocks.mjs';
import { ProgramManager } from '../../../src/ProgramManager.js';
import { compile, printBlocks } from '../../../src/textcode/index.js';

const B = (type, params = {}, ...children) => makeBlock(type, params, children.length ? children : undefined);
const say = (text) => B('say', { text });

// A hub on a fake clock with a fake board attached, recording every line it sends.
function scriptedHub() {
  let t = 0;
  const timers = [];
  const hub = new MicrobitHub({
    now: () => t,
    setTimer: (fn, ms) => { timers.push({ fn, at: t + ms }); return timers.length; },
    clearTimer: () => {},
  });
  const sent = [];
  hub.attach({ write: (line) => sent.push(line) });
  hub.setUsbStatus('connected');
  hub.receiveLine('HI edusim-link 1');
  hub.advance = (ms) => {
    t += ms;
    for (const timer of timers.splice(0)) {
      if (timer.at <= t) timer.fn(); else timers.push(timer);
    }
  };
  hub.tilt = (roll, pitch) => { const a = accelFromTilt(roll, pitch); hub.receiveLine(`A ${a.x} ${a.y} ${a.z}`); };
  return { hub, sent };
}

export default async function ({ ok }) {
  ok(MICROBIT_TYPES.size === 10, `ten micro:bit block types (${MICROBIT_TYPES.size})`);
  ok([...MICROBIT_TYPES].every((t) => BLOCK_DEFS[t].category === 'microbit'), 'every one is in the micro:bit category');

  // --- 1. every sensor ------------------------------------------------------------------------
  {
    const { hub } = scriptedHub();
    hub.tilt(30, -20);
    hub.receiveLine('C 271');
    hub.receiveLine('E 24 133 41');
    hub.receiveLine('B A 1');
    hub.receiveLine('B L 1');
    const expected = {
      roll: hub.read('roll'), pitch: hub.read('pitch'), strength: hub.read('strength'), heading: 271,
      temperature: 24, light: 133, sound: 41, A: 1, B: 0, logo: 1, x: hub.x, y: hub.y, z: hub.z,
    };
    ok(Math.abs(expected.roll - 30) < 1.5 && Math.abs(expected.pitch + 20) < 1.5, 'the scripted tilt is 30 right, 20 back');
    for (const { value: sensor } of BLOCK_DEFS.microbitRead.params.sensor.options) {
      const r = runBlocks([B('microbitRead', { name: 'v', sensor }), say('{v}')], { microbit: hub });
      ok(r.log.says[0] === String(expected[sensor]), `micro:bit ${sensor} reads ${expected[sensor]} (said ${r.log.says[0]})`);
      ok(r.log.steps === 1, `reading ${sensor} takes no frame`);
    }
  }

  // --- 2. hats, through the hub's own events --------------------------------------------------
  const hatProgram = [
    ...BLOCK_DEFS.whenMicrobitButton.params.button.options.map(({ value }) => B('whenMicrobitButton', { button: value }, say(`button ${value}`))),
    ...BLOCK_DEFS.whenMicrobitGesture.params.gesture.options.map(({ value }) => B('whenMicrobitGesture', { gesture: value }, say(`gesture ${value}`))),
  ];
  {
    const { hub } = scriptedHub();
    const runner = runBlocks(hatProgram, { microbit: hub });
    hub.on('event', (e) => runner.microbitEvent(e));
    const says = runner.log.says;
    ok(says.length === 0, 'nothing runs before the board does anything');
    hub.receiveLine('B A 1');
    ok(says.join('|') === 'button A', `A starts only the A hat (${says.join('|')})`);
    hub.receiveLine('B A 1');
    ok(says.length === 1, 'holding A does not start it again');
    hub.receiveLine('B A 0'); hub.receiveLine('B B 1'); hub.receiveLine('B B 0');
    hub.receiveLine('B AB 1'); hub.receiveLine('B L 1'); hub.receiveLine('B P1 1');
    ok(says.slice(1).join('|') === 'button B|button AB|button L|button P1', `B, A+B, logo and pin 1 start their own hats (${says.slice(1).join('|')})`);
    says.length = 0;
    hub.receiveLine('G shake'); hub.receiveLine('G face_down'); hub.receiveLine('G freefall'); hub.receiveLine('G loud');
    ok(says.join('|') === 'gesture shaken|gesture face down|gesture dropped|gesture loud', `gestures start their own hats (${says.join('|')})`);
    says.length = 0;
    hub.tilt(35, 0);
    hub.tilt(35, 0);
    ok(says.join('|') === 'gesture tilted right', `tilting right starts "tilted right", once (${says.join('|')})`);
    says.length = 0;
    hub.tilt(0, 0); hub.tilt(-35, 0); hub.tilt(0, 0); hub.tilt(0, 35); hub.tilt(0, 0); hub.tilt(0, -35);
    ok(says.join('|') === 'gesture tilted left|gesture tilted forward|gesture tilted back',
      `left, forward and back each start their own (${says.join('|')})`);
  }
  {
    // ProgramManager: what the app runs. Hats start through microbitEvent and are stepped by tick.
    const { hub } = scriptedHub();
    const manager = new ProgramManager();
    manager.microbit = hub;
    let pills = 0;
    manager.onMicrobitProgram = () => { pills++; };
    const says = [];
    manager.onSay = (id, o, text) => says.push(`${id}:${text}`);
    hub.on('event', (e) => manager.microbitEvent(e));
    manager.start('one', hatProgram, new THREE.Object3D());
    manager.start('two', [B('whenMicrobitButton', { button: 'A' }, B('microbitIcon', { icon: 'happy' }), say('two A'))], new THREE.Object3D());
    hub.receiveLine('B A 1');
    for (let i = 0; i < 5; i++) manager.tick();
    ok(says.includes('one:button A') && says.includes('two:two A') && says.length === 2, `A reaches every object's A hat (${says.join('|')})`);
    ok(hub.display.join('') === ICONS.happy, 'a hat\'s output reaches the hub');
    ok(pills === 1, `the first use of the board asks for the pill once (${pills})`);
    hub.receiveLine('B A 0');
    hub.receiveLine('B B 1');
    for (let i = 0; i < 5; i++) manager.tick();
    ok(says.at(-1) === 'one:button B', 'B reaches only the B hat');
    manager.stop('one');
    says.length = 0;
    hub.receiveLine('B B 0'); hub.receiveLine('B B 1');
    for (let i = 0; i < 5; i++) manager.tick();
    ok(says.length === 0, 'a stopped program hears nothing');
  }

  // --- 3. outputs -----------------------------------------------------------------------------
  {
    const { hub, sent } = scriptedHub();
    const out = (block) => { sent.length = 0; runBlocks([B('setVar', { name: 's', value: 12 }), block], { microbit: hub }); hub.advance(100); return sent.slice(); };
    let lines = out(B('microbitIcon', { icon: 'heart' }));
    ok(hub.display.join('') === ICONS.heart && lines.includes(frameCommand([...ICONS.heart].map(Number))), 'show icon draws the heart and sends it');
    lines = out(B('microbitNumber', { value: 7 }));
    ok(lines.length === 1 && lines[0].startsWith('D '), 'show number 7 stays on the display');
    lines = out(B('microbitNumber', { value: 's' }));
    ok(lines.includes('X 12'), `show number reads a name (${lines.join('|')})`);
    lines = out(B('microbitBar', { value: 's', max: 25 }));
    ok(hub.display.filter((v) => v > 0).length === 12, `show bar 12 out of 25 lights 12 dots (${hub.display.filter((v) => v > 0).length})`);
    lines = out(B('microbitText', { text: 'Score {s}' }));
    ok(lines.includes('X Score 12'), `scroll fills in {s} (${lines.join('|')})`);
    lines = out(B('microbitNote', { note: '440', seconds: 0.25 }));
    ok(lines.includes('P 440 250'), `play note A for 0.25 seconds (${lines.join('|')})`);
    lines = out(B('microbitSound', { sound: 'giggle' }));
    ok(lines.includes('F giggle'), 'play sound giggle');
    lines = out(B('microbitClear'));
    ok(lines.includes('K') && hub.display.every((v) => v === 0), 'clear');
    const r = runBlocks([B('microbitIcon'), B('microbitNumber'), B('microbitClear')], { microbit: hub });
    ok(r.log.steps === 3, 'each output block takes one frame');
  }

  // --- 4. tilt steers -------------------------------------------------------------------------
  {
    const { hub } = scriptedHub();
    const program = [B('forever', {}, B('microbitRead', { name: 'turn', sensor: 'roll' }), B('rotate', { degrees: 'turn' }))];
    hub.tilt(20, 0);
    const right = runBlocks(program, { microbit: hub, maxSteps: 20 });
    hub.tilt(-20, 0);
    const left = runBlocks(program, { microbit: hub, maxSteps: 20 });
    hub.tilt(0, 0);
    const level = runBlocks(program, { microbit: hub, maxSteps: 20 });
    const deg = (r) => THREE.MathUtils.radToDeg(r.object3D.rotation.y);
    // forever's documented half rate: 20 frames is 10 passes of one rotate.
    ok(Math.abs(deg(right) - 200) < 1, `tilted 20 right, 10 passes turn 200 degrees (${deg(right).toFixed(1)})`);
    ok(Math.abs(deg(left) + 200) < 1, `tilted 20 left turns the other way (${deg(left).toFixed(1)})`);
    ok(Math.abs(deg(level)) < 1e-9, 'held level, it does not turn');
  }

  // --- 5. no board ----------------------------------------------------------------------------
  {
    const all = [
      B('microbitRead', { name: 'v', sensor: 'light' }), say('{v}'), B('microbitIcon'), B('microbitNumber'), B('microbitBar'),
      B('microbitText'), B('microbitNote'), B('microbitSound'), B('microbitClear'),
    ];
    let threw = null;
    let r;
    try { r = runBlocks(all, { microbit: null }); } catch (err) { threw = err; }
    ok(!threw && r.log.says[0] === '0', 'with no hub, a reading is 0 and nothing throws');
    const hub = new MicrobitHub();
    r = runBlocks(all, { microbit: hub });
    ok(r.log.says[0] === '128' && !hub.available, 'with no board attached, a hub reads its resting values');
    const manager = new ProgramManager();
    manager.microbit = hub;
    const warnings = [];
    manager.onProgramWarning = (id, m) => warnings.push(m);
    manager.start('x', [B('forever', {}, B('microbitRead', { name: 'v', sensor: 'roll' }))], new THREE.Object3D());
    for (let i = 0; i < 10; i++) manager.tick();
    ok(warnings.length === 1 && /micro:bit/.test(warnings[0]), `one quiet warning per run with no board (${warnings.length})`);
  }

  // --- 6. text and JavaScript -----------------------------------------------------------------
  {
    const beginner = `forever
    set turn to micro:bit tilt left-right
    rotate turn degrees
when micro:bit button A is pressed
    micro:bit show icon heart
    micro:bit play note high C for 0.5 seconds
when the micro:bit is shaken
    micro:bit scroll Wow {turn}
`;
    const r1 = compile(beginner, 1);
    ok(r1.ok && r1.diagnostics.length === 0, `the Tilt program compiles at Basic Beginner (${r1.diagnostics.map((d) => d.code).join(',')})`);
    ok(programUsesMicrobit(r1.blocks), 'and the editor will show its category');
    const pro = printBlocks(r1.blocks, 2).text;
    const r2 = compile(pro, 2);
    const shape = (b) => JSON.stringify((function walk(l) { return (l || []).map((x) => [x.type, x.params, walk(x.children)]); })(b));
    ok(r2.ok && shape(r2.blocks) === shape(r1.blocks), `and at Basic Pro is the same blocks:\n${pro}`);
    ok(compile('set t to microbit tilt left right\nt = microbit acceleration x\nwhen micro:bit pin 2 is touched\n    microbit clear\n', 2).ok,
      'microbit, a hyphen left out, and "touched" all read');

    const { hub } = scriptedHub();
    hub.tilt(20, 0);
    const js = await runBlocksAsJs(r1.blocks, {
      microbit: hub, frames: 60, events: [{ frame: 10, kind: 'button', value: 'A' }, { frame: 20, kind: 'gesture', value: 'shaken' }],
    });
    ok(/microbitRead\('roll'\)/.test(js.code) && /whenMicrobitButton\('A'/.test(js.code), 'blocksToJs writes the micro:bit calls');
    ok(THREE.MathUtils.radToDeg(js.object3D.rotation.y) > 100, 'the JavaScript view steers by tilt too');
    ok(hub.display.join('') === ICONS.heart || hub.scroll.text.startsWith('Wow'), 'and its hats reach the hub');
    ok(hub.scroll.text === 'Wow 20', `the shake hat scrolls the reading (${hub.scroll.text})`);
  }
}
