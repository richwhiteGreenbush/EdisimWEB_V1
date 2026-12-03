// Holds the micro:bit link to what it promises, with no board attached:
//
//   1. the protocol (protocol.js): every icon is 25 dots, every line round-trips, tilt inverts;
//   2. the hub (MicrobitHub.js): events fire on the crossing, frames are coalesced, a running
//      scroll is not restarted, the on-screen board cannot fight a real one;
//   3. THE FIRMWARE: the real microbit/edusim-link/main.py is run under Python against a
//      stand-in `microbit` module (tools/lib/microbit-sim/), and everything it sends is parsed by
//      protocol.js. This is the check that the two halves of the protocol agree;
//   4. the built hex carries exactly main.py, in all three apps' public folders;
//   5. the projects (sections added below by the app integrations).
//
//   node tools/check-microbit.mjs

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  parseLine, frameCommand, scrollCommand, noteCommand, soundCommand, wantCommand, tiltFromAccel,
  accelFromTilt, ICONS, ICON_NAMES, LINK_VERSION, cleanText, barFrame, SOUNDS,
} from '../src/microbit/protocol.js';
import { MicrobitHub } from '../src/microbit/MicrobitHub.js';
import { textColumns } from '../src/microbit/font.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
let passes = 0;
function ok(cond, what) {
  if (cond) passes++;
  else { failures++; console.error(`  FAIL: ${what}`); }
}
function section(name) { console.log(name); }

// --- 1. Protocol ----------------------------------------------------------------------------
section('protocol');
for (const name of ICON_NAMES) ok(/^[0-9]{25}$/.test(ICONS[name]), `icon ${name} is 25 digits`);
ok(parseLine('HI edusim-link 1')?.version === 1, 'hello parses');
ok(parseLine('HI something 1') === null, 'a foreign hello is ignored');
ok(parseLine('B A 1')?.down === true && parseLine('B P2 0')?.down === false, 'buttons parse');
ok(parseLine('B Q 1') === null && parseLine('B A 2') === null, 'bad buttons are ignored');
ok(parseLine('A 10 -20 -1000')?.y === -20, 'acceleration parses');
ok(parseLine('A 10 x -1000') === null, 'a broken acceleration line is ignored');
ok(parseLine('E 22 -1 -1')?.light === -1, 'environment parses');
ok(parseLine('Traceback (most recent call last):') === null, 'a traceback is ignored');
ok(parseLine('') === null && parseLine(null) === null, 'empty lines are ignored');
ok(frameCommand(new Array(25).fill(1)) === `D ${'1'.repeat(25)}`, 'frames encode');
ok(frameCommand([12, -3]) === `D 90${'0'.repeat(23)}`, 'frames clamp to 0..9');
ok(cleanText('héllo\nthere') === 'h llo there', 'text is ASCII on one line');
ok(scrollCommand('x'.repeat(80)).length === 42, 'scrolls are cut to 40 characters');
ok(noteCommand(262, 0.5) === 'P 262 500', 'notes encode');
ok(soundCommand('giggle') === 'F giggle' && soundCommand('nope') === null, 'only known sounds are sent');
ok(wantCommand('S', true) === 'W S 1', 'wants encode');
for (const [roll, pitch] of [[0, 0], [30, 0], [-45, 10], [0, -60], [20, 20]]) {
  const a = accelFromTilt(roll, pitch);
  const t = tiltFromAccel(a.x, a.y, a.z);
  ok(Math.abs(t.roll - roll) < 1.5 && Math.abs(t.pitch - pitch) < 1.5, `tilt ${roll},${pitch} round-trips`);
}
ok(Math.abs(tiltFromAccel(0, 0, -1024).strength - 1024) < 1, 'a board at rest reads 1g');
ok(barFrame(25, 25).every((v) => v === 9) && barFrame(0, 25).every((v) => v === 0), 'bars fill');
ok(barFrame(5, 25).slice(20).every((v) => v === 9) && barFrame(5, 25)[19] === 0, 'a bar fills from the bottom');
ok(textColumns('A').length > 10, 'the on-screen font scrolls');

// --- 2. The hub -----------------------------------------------------------------------------
section('hub');
function fakeHub() {
  let t = 0;
  const timers = [];
  const hub = new MicrobitHub({
    now: () => t,
    setTimer: (fn, ms) => { timers.push({ fn, at: t + ms }); return timers.length; },
    clearTimer: () => {},
  });
  const sent = [];
  hub.attach({ write: (line) => sent.push(line) });
  hub.advance = (ms) => {
    t += ms;
    for (const timer of timers.splice(0)) {
      if (timer.at <= t) timer.fn(); else timers.push(timer);
    }
  };
  return { hub, sent };
}
{
  const { hub, sent } = fakeHub();
  const events = [];
  hub.on('event', (e) => events.push(`${e.kind}:${e.value}`));
  hub.setUsbStatus('connected');
  ok(sent[0] === 'H', 'a new connection asks for hello');
  ok(!hub.ready, 'not ready before hello');
  hub.receiveLine('HI edusim-link 1');
  ok(hub.ready && !hub.outOfDate, 'ready after hello');
  hub.receiveLine('B A 1');
  hub.receiveLine('B A 1');
  hub.receiveLine('B A 0');
  ok(events.filter((e) => e === 'button:A').length === 1, 'a button fires once per press');
  ok(hub.read('A') === 0, 'a released button reads 0');
  hub.receiveLine('G shake');
  ok(events.includes('gesture:shaken'), 'shake is "shaken"');
  const tilt = (roll, pitch) => { const a = accelFromTilt(roll, pitch); hub.receiveLine(`A ${a.x} ${a.y} ${a.z}`); };
  tilt(30, 0); tilt(35, 0); tilt(20, 0); tilt(32, 0);
  ok(events.filter((e) => e === 'gesture:tilted right').length === 1, 'tilt fires on the crossing, with a gap');
  tilt(10, 0); tilt(30, 0);
  ok(events.filter((e) => e === 'gesture:tilted right').length === 2, 'tilt fires again after levelling');
  ok(Math.abs(hub.read('roll') - 30) < 1.5 && hub.tiltAngle('left') < 0, 'roll reads, left is the negative');
  hub.receiveLine('A 0 0 -1024', { fromVirtual: true });
  ok(Math.abs(hub.read('roll') - 30) < 1.5, 'the on-screen board cannot override a real one');
  sent.length = 0;
  hub.read('sound'); hub.read('sound');
  ok(sent.filter((l) => l === 'W S 1').length === 1, 'reading sound asks for it once');
  hub.receiveLine('HI edusim-link 1');
  ok(sent.includes('W S 1'), 'a board that restarts is asked again');
  sent.length = 0;
  hub.showIcon('heart'); hub.showIcon('happy'); hub.showIcon('sad');
  ok(sent.length === 1, 'frames are coalesced');
  hub.advance(50);
  ok(sent.length === 2 && sent[1] === frameCommand(hub.display), 'the latest frame follows');
  hub.advance(50);
  hub.showIcon('sad');
  ok(sent.length === 2, 'an unchanged frame is not resent');
  hub.scrollText('Hello'); hub.scrollText('Hello');
  ok(sent.filter((l) => l === 'X Hello').length === 1, 'a running scroll is not restarted');
  hub.advance(10000);
  hub.scrollText('Hello');
  ok(sent.filter((l) => l === 'X Hello').length === 2, 'a finished scroll can run again');
  hub.showNumber(7);
  ok(sent.at(-1).startsWith('D '), 'one digit stays on the display');
  hub.showNumber(42);
  ok(sent.at(-1) === 'X 42', 'two digits scroll');
  hub.setUsbStatus('disconnected');
  ok(!hub.ready && hub.linkVersion === 0, 'unplugging forgets the link');
}
{
  const { hub } = fakeHub();
  hub.setVirtualActive(true);
  hub.receiveLine('B L 1', { fromVirtual: true });
  ok(hub.read('logo') === 1 && hub.available, 'the on-screen board works with no real one');
}

// --- 3. The firmware --------------------------------------------------------------------------
section('firmware (main.py under Python)');
function runFirmware(steps) {
  const out = execFileSync('python3', ['-I', path.join(ROOT, 'tools/lib/microbit-sim/run.py'),
    path.join(ROOT, 'microbit/edusim-link/main.py')], { input: JSON.stringify(steps), encoding: 'utf8' });
  return out.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
}
const pyVersion = Number(/^VERSION = (\d+)/m.exec(fs.readFileSync(path.join(ROOT, 'microbit/edusim-link/main.py'), 'utf8'))[1]);
ok(pyVersion === LINK_VERSION, 'main.py VERSION matches LINK_VERSION');
{
  const log = runFirmware([
    { rx: `H\nD ${'9'.repeat(5)}${'0'.repeat(20)}\nX Hi there\nP 262 500\nP 0 0\nF giggle\nF bogus\nW S 1\nW L 1\nW C 1\nK\n` },
    { pressed: ['A'], advance: 60 },
    { pressed: ['A', 'B'], gestures: ['shake', 'face up'], loud: true },
    { pressed: ['L'], accel: [512, -256, -800], advance: 500 },
    { pressed: [] },
    { rx: 'garbage that is not a command\nZ 1\n' },
  ]);
  const tx = log.filter(([k]) => k === 'tx').map(([, v]) => v.replace(/\n$/, ''));
  ok(log.some(([k, v]) => k === 'uart' && v === 115200), 'uart at 115200');
  const parsed = tx.map(parseLine);
  ok(parsed.every(Boolean), `every line the board sends parses (${tx.filter((l, i) => !parsed[i]).join(' | ')})`);
  ok(parsed.filter((m) => m.type === 'hello').length >= 2 && parsed.find((m) => m.type === 'hello').version === LINK_VERSION,
    'the board says hello on start and when asked');
  ok(log.some(([k, v]) => k === 'show' && v === '99999:00000:00000:00000:00000'), 'D draws the frame row by row');
  ok(log.some(([k, v]) => k === 'scroll' && v === 'Hi there'), 'X scrolls');
  ok(log.some(([k, v]) => k === 'pitch' && v === '262 500') && log.some(([k, v]) => k === 'pitch' && v === 'stop'), 'P plays and stops');
  ok(log.filter(([k]) => k === 'sound').length === 1, 'F plays only known sounds');
  ok(log.some(([k]) => k === 'clear'), 'K clears');
  const buttons = parsed.filter((m) => m.type === 'button').map((m) => `${m.name}${m.down ? 1 : 0}`);
  ok(buttons.join(',') === 'A1,B1,AB1,A0,B0,AB0,L1,L0', `buttons are edges (${buttons.join(',')})`);
  ok(parsed.some((m) => m.type === 'gesture' && m.name === 'shake') && parsed.some((m) => m.name === 'face_up'),
    'gestures are sent, with spaces made underscores');
  ok(parsed.some((m) => m.type === 'gesture' && m.name === 'loud'), 'a loud sound is sent once asked for');
  ok(parsed.some((m) => m.type === 'accel' && m.x === 512 && m.y === -256), 'acceleration is sent');
  ok(parsed.some((m) => m.type === 'compass' && m.heading === 90), 'the compass is sent once asked for');
  const env = parsed.filter((m) => m.type === 'env');
  ok(env.length >= 1 && env.at(-1).light === 77 && env.at(-1).sound === 40 && env.at(-1).temp === 23,
    'temperature, light and sound are sent once asked for');
}
{
  const log = runFirmware([{ advance: 600 }, {}]);
  const env = log.filter(([k]) => k === 'tx').map(([, v]) => parseLine(v)).filter((m) => m?.type === 'env');
  ok(env.length && env[0].light === -1 && env[0].sound === -1, 'light and sound stay off until asked for');
  ok(!log.some(([k, v]) => k === 'tx' && v.startsWith('C ')), 'the compass stays off until asked for');
}

// --- 4. The hex -------------------------------------------------------------------------------
section('hex');
{
  const { MicropythonFsHex } = await import('@microbit/microbit-fs');
  const main = fs.readFileSync(path.join(ROOT, 'microbit/edusim-link/main.py'), 'utf8');
  const hexes = ['public', 'HiFi/public', 'Stages/public'].map((d) => path.join(ROOT, d, 'microbit/edusim-link.hex'));
  const texts = hexes.map((p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''));
  ok(texts.every((t) => t.length > 100000), 'every app has the hex (run tools/build-microbit-hex.mjs)');
  ok(texts.every((t) => t === texts[0]), 'all three copies are the same');
  if (texts[0]) {
    const runtime = fs.readFileSync(path.join(ROOT, 'microbit/edusim-link/micropython-v2.0.0-beta.5.hex'), 'utf8');
    const fsHex = new MicropythonFsHex([{ hex: runtime, boardId: 0x9903 }]);
    fsHex.importFilesFromIntelHex(texts[0], { overwrite: true });
    ok(fsHex.read('main.py') === main, 'the hex carries exactly main.py (rebuild after editing it)');
  }
}
ok(SOUNDS.length === 10, 'ten built-in sounds');

// --- 5. Projects ------------------------------------------------------------------------------
// Each app's integration adds its projects here.
const projectChecks = path.join(ROOT, 'tools/lib/microbit-projects');
if (fs.existsSync(projectChecks)) {
  for (const file of fs.readdirSync(projectChecks).filter((f) => f.endsWith('.mjs')).sort()) {
    section(`projects: ${file}`);
    const mod = await import(path.join(projectChecks, file));
    await mod.default({ ok, ROOT });
  }
}

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
