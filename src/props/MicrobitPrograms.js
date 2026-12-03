import { makeBlock } from '../BlockDefs.js';
import {
  setv, calc, fn, share, forever, repeat, when, whenSaid, wait, forward, both, rotate, goHome, say,
  markerColor, markerDown, markerUp, programSteps,
} from '../BlockKit.js';
import { SEISMO } from './MicrobitProps.js';

// micro:bit Lab's programs, all in blocks. Builders rather than constants, because two objects must
// not share one tree of block ids. tools/lib/microbit-projects/3d-world.mjs runs every one of them
// through the real block runner against a scripted micro:bit, so the signs and the numbers below are
// measured rather than assumed.

// The micro:bit blocks, written the way BlockKit writes the others.
const read = (name, sensor) => makeBlock('microbitRead', { name, sensor });
const icon = (name) => makeBlock('microbitIcon', { icon: name });
const bar = (value, max) => makeBlock('microbitBar', { value, max });
const clearLeds = () => makeBlock('microbitClear');
const onButton = (button, ...children) => makeBlock('whenMicrobitButton', { button }, children);

// --- Tilt Rover ----------------------------------------------------------------
//
// Steering by tilting, every pass of the loop: a human in the loop, deciding every frame. The last
// challenge board asks for the opposite, a square the program drives by itself.
//
// THE SIGN OF THE TURN IS MEASURED, NOT ASSUMED. `rotate` with a positive number turns an object to
// its LEFT (rotation.y increases, anticlockwise seen from above), and the micro:bit's roll is positive
// when its RIGHT edge dips. So the roll is turned round first (0 - roll): tilt right, turn right. The
// check tool tilts a scripted board 30 degrees right and holds rotation.y to going DOWN.
//
// TWO BLOCKS, NOT `roll / -10`: typed out, `turn = roll / -10` reads as two sums to the text view
// (E151), so a student who opened the program as text could not save it.
export const ROVER = {
  turnBy: 10, // roll in degrees / this = degrees turned per pass
  goBy: 90, // pitch in degrees / this = feet moved per pass: 30 degrees is 5 ft a second
  straight: 10, // within this many degrees of level, the LEDs say "straight on"
  ink: '#e0452e',
};

const steerBlocks = () => [
  read('roll', 'roll'),
  read('pitch', 'pitch'),
  calc('turn', 0, '-', 'roll'),
  calc('turn', 'turn', '/', ROVER.turnBy),
  calc('speed', 'pitch', '/', ROVER.goBy),
  rotate('turn'),
  forward('speed'),
];

// Exactly ONE LED block runs on every pass, whichever way the board is tilted, so the loop always
// costs the same number of frames: rotate, move, one picture, and the loop's own frame.
const arrowBlocks = () => [
  fn('lean', 'abs', 'roll'),
  when('roll', '>', ROVER.straight, icon('arrowE')),
  when('roll', '<', -ROVER.straight, icon('arrowW')),
  when('lean', '<=', ROVER.straight,
    when('pen', '=', 1, icon('pen')),
    when('pen', '=', 0, icon('arrowN'))),
];

const buttonBlocks = () => [
  onButton('A', setv('pen', 1), markerColor(ROVER.ink), markerDown(), icon('pen')),
  onButton('B', setv('pen', 0), markerUp(), clearLeds()),
];

export const roverProgram = () => [
  setv('pen', 0),
  forever(...steerBlocks(), ...arrowBlocks()),
  ...buttonBlocks(),
];

// --- Shake Table ---------------------------------------------------------------
//
// THE SHAKER reads the board and owns the number; THE DECK AND THE BUILDINGS follow it. See
// MicrobitProps.js for why the deck is not the object that reads: everything on the table has to move
// in step, frame for frame, and a loop that also drew the LED bar would run at a different speed from
// one that did not.
//
// The cue is a spoken phrase, the Hall of Light's mechanism: the followers are `programQuiet` hats on
// it, so they must come before the shaker in the record order, and they start in the same frame.
export const CUE = 'shake the micro:bit';

export const SHAKE = {
  rest: 1024, // what a micro:bit lying still reads: gravity alone is 1 g, 1024 milli-g
  most: 1500, // milli-g of shaking past which the table moves no further
  gain: 1500, // milli-g of shaking for one foot of table movement
  pause: 0.1, // seconds between swings
};

export const shakerProgram = () => [
  setv('gain', SHAKE.gain),
  setv('side', 1),
  setv('shake', 0),
  share('shake'),
  say(CUE),
  forever(
    read('s', 'strength'),
    calc('s', 's', '-', SHAKE.rest),
    calc('s', 's', 'max', 0),
    calc('s', 's', 'min', SHAKE.most),
    calc('amp', 's', '/', 'gain'),
    calc('side', 'side', '*', -1),
    calc('shake', 'amp', '*', 'side'),
    share('shake'),
    bar('s', SHAKE.most),
    wait(SHAKE.pause),
  ),
];

// The deck and every building: wherever `shake` says, times `isolation`. Moving by the DIFFERENCE
// from where it is (`step`) rather than by `shake` itself is what keeps it centred on its start: two
// swings of different sizes would otherwise walk it off the table.
export const followProgram = ({ isolation = 1 } = {}) => [
  whenSaid(CUE,
    setv('isolation', isolation),
    setv('pos', 0),
    forever(
      calc('target', 'shake', '*', 'isolation'),
      calc('step', 'target', '-', 'pos'),
      forward('step'),
      setv('pos', 'target'),
    )),
];

// The seismograph pen: four lines of record, top to bottom, each `steps` small moves along the paper,
// up or down by how far the table has moved since the last one. `move forward and up` is ONE block,
// so the marker draws a straight segment rather than a staircase (the Math blocks' note).
export const penProgram = ({ ink = '#1d2a6b' } = {}) => [
  whenSaid(CUE,
    markerUp(),
    goHome(),
    markerColor(ink),
    repeat(SEISMO.rows,
      setv('y', 0),
      markerDown(),
      repeat(SEISMO.steps,
        calc('target', 'shake', '*', SEISMO.gain),
        calc('dy', 'target', '-', 'y'),
        both(SEISMO.step, 'dy'),
        setv('y', 'target')),
      // Back to the start of the next line down, with the pen lifted so the return draws nothing.
      markerUp(),
      calc('down', 'y', '+', SEISMO.gap),
      calc('down', 'down', '*', -1),
      both(-SEISMO.rowLength, 'down')),
    // The record is finished: park the pen where it started, ready for the next one.
    goHome()),
];

export const clearProgram = () => [
  makeBlock('eraseMarks'),
  say('Every mark is cleared. Press a green arrow to draw again.'),
];

// --- What the boards show, off the real blocks -----------------------------------
export const BOARD_STEPS = {
  steer: () => programSteps([forever(...steerBlocks())]),
  buttons: () => programSteps(buttonBlocks()),
  shaker: () => programSteps([
    read('s', 'strength'),
    calc('s', 's', '-', SHAKE.rest),
    calc('s', 's', 'max', 0),
    calc('s', 's', 'min', SHAKE.most),
    calc('amp', 's', '/', 'gain'),
    calc('side', 'side', '*', -1),
    calc('shake', 'amp', '*', 'side'),
    share('shake'),
    bar('s', SHAKE.most),
  ]),
  follow: () => programSteps(followProgram()),
  // The first three lines of the tower's program with the one number changed: the whole program
  // (eight blocks) does not fit an activity board with its tip, and only this line changes.
  isolated: () => [
    ...programSteps(followProgram({ isolation: 0.5 })).slice(0, 2),
    { cat: 'control', text: '... the rest stays the same', depth: 1 },
  ],
};
