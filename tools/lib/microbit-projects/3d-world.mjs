// micro:bit Lab, the 3D app's two micro:bit projects (Tilt Rover and Shake Table), held to what they
// promise with a scripted micro:bit and no board attached. Run by tools/check-microbit.mjs.
//
// What it holds, most important first:
//
//  1. THE SIGNS ARE MEASURED. Tilt the scripted board right and the rover's heading turns clockwise
//     seen from above (rotation.y goes DOWN); tilt it forward and the rover moves forward; the LEDs
//     show the arrow for the way it is turning. Button A puts the marker down and B lifts it.
//  2. THE SHAKE TABLE MOVES TOGETHER. At rest nothing moves at all. A burst at 2500 milli-g moves the
//     deck by the formula, every building on it in step with it, frame for frame (one frame out and a
//     building jumps off the deck), and the pen draws the record. A building given isolation 0.5 moves
//     exactly half as far.
//  3. The world: every prop key real, no JavaScript, record order for the cue, the welcome board's first
//     line, and open edges per new builder against a recorded baseline.
//
// The scheduler here is ProgramManager's in miniature: one generator per running program, stepped once
// a frame in the order they were started (a hat started mid-frame is stepped in that same frame, as a
// Map iteration does), `wait` held on a clock, hats started by a spoken cue or a board event through the
// same no-re-entry guard. It uses the REAL ProgramRunner, so a block's meaning is not re-implemented.
import * as THREE from 'three';

export default async function microbitLab({ ok: record, ROOT }) {
  // The harness's `ok` takes no detail; measured numbers are printed here, so a run shows them.
  const ok = (cond, what, detail) => {
    record(cond, detail ? `${what} (${detail})` : what);
    if (cond && detail) console.log(`    ${what}: ${detail}`);
  };
  if (typeof globalThis.document === 'undefined') {
    const ctx = new Proxy({
      measureText: (t) => ({ width: String(t).length * 9 }),
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
    }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
    globalThis.document = { createElement: () => ({ getContext: () => ctx, width: 0, height: 0, style: {} }) };
  }
  if (!globalThis.crypto) globalThis.crypto = (await import('node:crypto')).webcrypto;

  const { runProgram, runBranch } = await import('../../../src/ProgramRunner.js');
  const { BLOCK_DEFS } = await import('../../../src/BlockDefs.js');
  const { MicrobitHub } = await import('../../../src/microbit/MicrobitHub.js');
  const { accelFromTilt, iconFrame, barFrame } = await import('../../../src/microbit/protocol.js');
  const { buildPresetWorldRecords } = await import('../../../src/WorldPresets.js');
  const { buildProp, PROP_BUILDERS } = await import('../../../src/props/index.js');
  const Props = await import('../../../src/props/MicrobitProps.js');
  const P = await import('../../../src/props/MicrobitPrograms.js');

  const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

  // --- the scripted board ----------------------------------------------------------
  function scriptedHub() {
    let t = 0;
    const timers = [];
    const hub = new MicrobitHub({
      now: () => t,
      setTimer: (fn, ms) => { timers.push({ fn, at: t + ms }); return timers.length; },
      clearTimer: () => {},
    });
    hub.setVirtualActive(true);
    hub.advance = (ms) => {
      t += ms;
      for (const timer of timers.splice(0)) { if (timer.at <= t) timer.fn(); else timers.push(timer); }
    };
    hub.tilt = (roll, pitch) => { const a = accelFromTilt(roll, pitch); hub.receiveLine(`A ${a.x} ${a.y} ${a.z}`, { fromVirtual: true }); };
    hub.accel = (x, y, z) => hub.receiveLine(`A ${x} ${y} ${z}`, { fromVirtual: true });
    hub.press = (name) => { hub.receiveLine(`B ${name} 1`, { fromVirtual: true }); hub.receiveLine(`B ${name} 0`, { fromVirtual: true }); };
    return hub;
  }

  // --- ProgramManager in miniature -----------------------------------------------------
  function world(hub) {
    const w = { t: 0, runners: [], entries: [], worldVars: new Map(), activeHats: new Set(), says: [], problems: [] };
    const effects = (entry) => ({
      home: entry.home,
      vars: entry.vars,
      worldVars: w.worldVars,
      microbit: hub,
      onMicrobitUse: () => {},
      onUnknownVariable: (name) => w.problems.push(`${entry.name}: unknown ${name}`),
      onMathProblem: (name) => w.problems.push(`${entry.name}: math ${name}`),
      say: (text) => { w.says.push({ from: entry.name, text }); w.broadcast(text); },
      markerColor: (hex) => { entry.ink = hex; },
      markerDown: () => { entry.pen = true; entry.strokes.push([]); },
      markerUp: () => { entry.pen = false; },
      eraseMarks: () => { for (const e of w.entries) e.strokes = e.pen ? [[]] : []; },
    });
    w.add = (name, program, object3D) => {
      const entry = {
        name, program, object3D, vars: new Map(), pen: false, strokes: [], ink: null,
        home: { position: object3D.position.clone(), quaternion: object3D.quaternion.clone(), scale: object3D.scale.clone() },
      };
      w.entries.push(entry);
      return entry;
    };
    w.start = (entry) => {
      const main = entry.program.filter((b) => !BLOCK_DEFS[b.type]?.hat);
      if (main.length) w.runners.push({ entry, gen: runProgram(main, entry.object3D, effects(entry)), waitUntil: 0 });
    };
    w.startHat = (entry, block) => {
      const key = `${entry.name}@${block.id}`;
      if (w.activeHats.has(key) || !block.children?.length) return;
      w.activeHats.add(key);
      w.runners.push({ entry, gen: runBranch(block.children, entry.object3D, effects(entry)), waitUntil: 0, hatKey: key });
    };
    w.broadcast = (text) => {
      const key = String(text).trim().toLowerCase();
      for (const entry of w.entries) {
        for (const block of entry.program) {
          if (block.type === 'whenSaid' && String(block.params.text).trim().toLowerCase() === key) w.startHat(entry, block);
        }
      }
    };
    hub.on('event', ({ kind, value }) => {
      const type = kind === 'button' ? 'whenMicrobitButton' : 'whenMicrobitGesture';
      const param = kind === 'button' ? 'button' : 'gesture';
      for (const entry of w.entries) {
        for (const block of entry.program) if (block.type === type && block.params[param] === value) w.startHat(entry, block);
      }
    });
    w.frame = () => {
      w.t += 1 / 60;
      hub.advance(1000 / 60);
      for (let i = 0; i < w.runners.length; i++) {
        const r = w.runners[i];
        if (r.done || w.t < r.waitUntil) continue;
        const { value, done } = r.gen.next();
        if (done) { r.done = true; if (r.hatKey) w.activeHats.delete(r.hatKey); } else if (value?.type === 'wait') r.waitUntil = w.t + (Number(value.seconds) || 0);
      }
      // The marker samples once a frame, at the object's origin lifted by its radius (MarkerTrail).
      for (const e of w.entries) {
        if (e.pen) e.strokes.at(-1).push(e.object3D.position.clone().setY(e.object3D.position.y + 0.125));
      }
    };
    w.run = (frames) => { for (let i = 0; i < frames; i++) w.frame(); };
    return w;
  }

  const objectFor = (record) => {
    const o = new THREE.Object3D();
    o.position.fromArray(record.transform.position);
    o.rotation.set(...record.transform.rotation);
    o.updateMatrixWorld();
    return o;
  };

  // --- the world's records ---------------------------------------------------------------
  const built = buildPresetWorldRecords('microbitlab', { groundHeightAt: () => 0 });
  const records = built.records;
  const props = records.filter((r) => r.kind === 'preset-prop');
  const named = (name) => records.find((r) => r.objectName === name);
  ok(props.every((r) => PROP_BUILDERS[r.prop]), 'micro:bit Lab: every prop key is a real builder');
  ok(records.every((r) => !r.programJs && r.programMode !== 'js'), 'micro:bit Lab: no JavaScript anywhere, a block code world');
  const walk = (blocks, f) => (blocks || []).forEach((b) => { f(b); walk(b.children, f); });
  let unknownBlocks = 0;
  for (const r of records) walk(r.program, (b) => { if (!BLOCK_DEFS[b.type]) unknownBlocks++; });
  ok(unknownBlocks === 0, 'micro:bit Lab: every block type exists');
  const rover = named('rover');
  ok(rover?.prop === 'robot' && rover.programIdle && rover.homeFromRecord, 'the rover is the Robot Challenge robot, idle until ▶, home from its record');
  const shaker = named('shaker');
  ok(shaker?.prop === 'mb-shaker' && shaker.programIdle, 'the shaker waits for its ▶');
  const followers = ['deck', 'tower', 'flats', 'house', 'pen'].map(named);
  ok(followers.every((r) => r?.programQuiet && r.homeFromRecord && !r.programIdle), 'the deck, the three buildings and the pen listen from load, with no ▶ of their own');
  const index = (r) => records.indexOf(r);
  ok(followers.every((r) => index(r) < index(shaker)), 'every follower comes before the shaker that gives the cue');
  const welcome = props.find((r) => r.prop === 'welcome-board');
  ok(/^Plug in your micro:bit/.test(welcome?.options?.lines?.[0] ?? ''), 'the welcome board starts with plugging the micro:bit in');
  ok(/micro:bit button \(bottom right\)/.test(welcome.options.lines.join(' ')) && /on-screen micro:bit/.test(welcome.options.lines.join(' ')),
    'the welcome board names the micro:bit button and the on-screen board');
  ok(records.some((r) => r.kind === 'web-browser' && /guide\/microbit\.html$/.test(r.url)), 'the kiosk opens the micro:bit guide');
  ok(!records.some((r) => r.kind === 'light-orb'), 'no light orbs');

  // The arrival frame, by arithmetic: everything that stands up within 48 degrees of the sightline
  // that matters, and the low kiosk outside it.
  const spawn = built.spawn;
  const bearing = (x, z) => Math.atan2(x - spawn.x, -(z - spawn.z)) * 180 / Math.PI;
  const at = (r) => bearing(r.transform.position[0], r.transform.position[2]);
  ok(Math.abs(at(rover)) < 48 && Math.abs(at(shaker)) < 48, 'both stations are inside the arrival frame',
    `rover ${at(rover).toFixed(1)}, table ${at(shaker).toFixed(1)}`);
  const kiosk = props.find((r) => r.prop === 'browser-kiosk');
  ok(at(kiosk) > 44, 'the kiosk stands clear of everything else, off to the right', at(kiosk).toFixed(1));
  const standing = props.filter((r) => ['block-board', 'activity-board'].includes(r.prop));
  ok(standing.every((r) => Math.abs(at(r)) < 46), 'every challenge board is inside the arrival frame',
    standing.map((r) => at(r).toFixed(0)).join(', '));

  // --- 1. Tilt Rover -----------------------------------------------------------------------
  {
    const drive = (roll, pitch, frames = 120) => {
      const hub = scriptedHub();
      const w = world(hub);
      const o = objectFor(rover);
      const entry = w.add('rover', P.roverProgram(), o);
      w.start(entry);
      hub.tilt(roll, pitch);
      const yaw0 = o.rotation.y;
      const p0 = o.position.clone();
      w.run(frames);
      return { hub, w, entry, o, dyaw: o.rotation.y - yaw0, moved: o.position.clone().sub(p0) };
    };
    const right = drive(30, 0);
    ok(right.dyaw < -0.5, 'tilted 30° right, the rover turns clockwise seen from above (rotation.y goes down)', `${(right.dyaw * 180 / Math.PI).toFixed(1)}°`);
    ok(right.moved.length() < 1e-9, '  and with no forward tilt it turns on the spot');
    ok(right.hub.display.join('') === iconFrame('arrowE').join(''), '  and the LEDs show the arrow pointing right');
    const left = drive(-30, 0);
    ok(left.dyaw > 0.5 && close(left.dyaw, -right.dyaw, 1e-9), 'tilted 30° left it turns the other way, by the same amount');
    ok(left.hub.display.join('') === iconFrame('arrowW').join(''), '  and the LEDs point left');
    // 120 frames at 4 frames a pass is 30 passes: the turn is 30 / -10 = -3 degrees a pass.
    ok(close(right.dyaw * 180 / Math.PI, -3 * 30, 1e-6), '  3 degrees a pass at 30° of tilt, 4 frames a pass', (right.dyaw * 180 / Math.PI).toFixed(3));
    const fwd = drive(0, 30);
    // Facing its own +Z (the robot faces the gate), forward is world +Z.
    const forwardDir = new THREE.Vector3(0, 0, 1).applyQuaternion(objectFor(rover).quaternion);
    ok(fwd.moved.dot(forwardDir) > 10 && close(fwd.dyaw, 0), 'tilted forward 30°, it drives straight forward', `${fwd.moved.dot(forwardDir).toFixed(2)} ft`);
    ok(close(fwd.moved.dot(forwardDir), 30 * (30 / P.ROVER.goBy), 1e-6), `  a third of a foot a pass at 30° (30 ÷ ${P.ROVER.goBy})`);
    ok(fwd.hub.display.join('') === iconFrame('arrowN').join(''), '  and the LEDs show straight on');
    const back = drive(0, -30);
    ok(close(back.moved.dot(forwardDir), -fwd.moved.dot(forwardDir), 1e-9), 'tilted back, it reverses by the same amount');

    // Buttons: A puts the pen down and shows it; B lifts it. Driving with the pen down leaves a mark.
    const hub = scriptedHub();
    const w = world(hub);
    const o = objectFor(rover);
    const entry = w.add('rover', P.roverProgram(), o);
    w.start(entry);
    hub.tilt(0, 0);
    w.run(8);
    hub.press('A');
    w.run(4);
    ok(entry.pen && entry.ink === P.ROVER.ink, 'button A: marker down, in the rover\'s red');
    w.run(8);
    ok(hub.display.join('') === iconFrame('pen').join(''), '  and the LEDs show the pen while it goes straight');
    hub.tilt(25, 25);
    w.run(240);
    const stroke = entry.strokes.at(-1);
    const span = stroke.length ? stroke[0].distanceTo(stroke.at(-1)) : 0;
    ok(stroke.length > 100 && span > 5, 'driving with the pen down draws the path', `${stroke.length} samples, ${span.toFixed(1)} ft end to end`);
    hub.tilt(0, 0);
    hub.press('B');
    w.run(12);
    ok(!entry.pen, 'button B: marker up');
    ok(hub.display.join('') === iconFrame('arrowN').join(''), '  and the pen picture goes');
    ok(w.problems.length === 0, 'the rover program reads no unknown variable and does no impossible sum', w.problems.join('; '));
  }

  // --- 2. Shake Table ------------------------------------------------------------------------
  {
    const table = (strength, frames, { isolation = null } = {}) => {
      const hub = scriptedHub();
      const w = world(hub);
      const objects = {};
      // Record order, as WorldStore starts them: the followers (hat-only programs) first.
      for (const name of ['deck', 'tower', 'flats', 'house', 'pen', 'shaker']) {
        const r = named(name);
        let program = name === 'shaker' ? P.shakerProgram() : name === 'pen' ? P.penProgram() : P.followProgram();
        if (name === 'tower' && isolation != null) program = P.followProgram({ isolation });
        objects[name] = w.add(name, program, objectFor(r));
      }
      w.start(objects.shaker); // the student's ▶
      hub.accel(0, 0, -strength);
      const deck = objects.deck.object3D;
      const x0 = Object.fromEntries(Object.entries(objects).map(([k, e]) => [k, e.object3D.position.x]));
      const peak = { deck: 0, tower: 0, flats: 0, house: 0 };
      let outOfStep = 0;
      let isolated = 0;
      for (let i = 0; i < frames; i++) {
        w.frame();
        const d = deck.position.x - x0.deck;
        for (const k of Object.keys(peak)) peak[k] = Math.max(peak[k], Math.abs(objects[k].object3D.position.x - x0[k]));
        for (const k of ['flats', 'house', ...(isolation == null ? ['tower'] : [])]) {
          if (!close(objects[k].object3D.position.x - x0[k], d, 1e-9)) outOfStep++;
        }
        if (isolation != null && !close(objects.tower.object3D.position.x - x0.tower, d * isolation, 1e-9)) isolated++;
      }
      const still = Object.entries(objects).every(([k, e]) => k === 'pen' || (
        close(e.object3D.position.z, e.home.position.z) && close(e.object3D.position.y, e.home.position.y)));
      return { hub, w, objects, peak, outOfStep, isolated, still };
    };

    // At rest the board reads 1g (1024 milli-g) and nothing moves.
    const rest = table(1024, 300);
    ok(Object.values(rest.peak).every((v) => v === 0), 'at rest (1024 milli-g, gravity alone) nothing on the table moves');
    ok(rest.hub.display.every((v) => v === 0), '  and the LED bar is empty');
    const restPen = rest.objects.pen.strokes.flat();
    ok(restPen.length > 50 && restPen.every((p) => close(p.y, Props.SEISMO.firstRow, 1e-9) || p.y < Props.SEISMO.firstRow - 1),
      '  and the pen draws flat lines', `${restPen.length} samples`);
    ok(rest.w.says.length === 1 && rest.w.says[0].text === P.CUE, 'the shaker gives the cue once, when it starts');

    // A burst at 2500 milli-g: 2500 - 1024 = 1476 of shaking, 1476 / 1500 = 0.984 ft each way.
    const burst = table(2500, 600);
    const want = (2500 - P.SHAKE.rest) / P.SHAKE.gain;
    ok(close(burst.peak.deck, want, 1e-9), 'a 2500 milli-g burst swings the deck (2500 - 1024) ÷ 1500 ft each way', `${burst.peak.deck.toFixed(4)} ft`);
    ok(burst.outOfStep === 0, 'every building moves exactly with the deck, every frame');
    ok(burst.still, '  and only along the rails');
    ok(burst.hub.display.join('') === barFrame(2500 - 1024, P.SHAKE.most).join(''), '  and the LEDs show the strength as a bar');
    const trace = burst.objects.pen.strokes.flat();
    const ys = trace.map((p) => p.y - Props.SEISMO.firstRow).filter((y) => y > -1);
    const swing = Math.max(...ys) - Math.min(...ys);
    ok(close(swing, 2 * want * Props.SEISMO.gain, 1e-6), 'the pen draws the shaking, 0.6 ft of trace per foot of table', `${swing.toFixed(3)} ft peak to peak`);
    ok(burst.w.problems.length === 0, 'no unknown variables anywhere on the table', burst.w.problems.join('; '));

    // A harder shake than the table can follow is clamped.
    const hard = table(4000, 200);
    ok(close(hard.peak.deck, P.SHAKE.most / P.SHAKE.gain, 1e-9), 'past 1500 milli-g of shaking the table moves no further');

    // The base isolator: the tower at isolation 0.5 moves exactly half as far as the deck.
    const iso = table(2500, 400, { isolation: 0.5 });
    ok(iso.isolated === 0 && close(iso.peak.tower, want / 2, 1e-9), 'the base-isolator challenge: at 0.5 the tower moves half as far', `${iso.peak.tower.toFixed(4)} ft`);

    // The record: four lines, each rowLength long, one gap apart, and then the pen stops.
    const full = table(2500, Props.SEISMO.rows * (Props.SEISMO.steps + 6) + 60);
    const strokes = full.objects.pen.strokes.filter((s) => s.length);
    ok(strokes.length === Props.SEISMO.rows, `the pen draws ${Props.SEISMO.rows} lines of record`, String(strokes.length));
    const lengths = strokes.map((s) => s.at(-1).x - s[0].x);
    ok(lengths.every((l) => Math.abs(l - Props.SEISMO.rowLength) < Props.SEISMO.step * 1.5), '  each one a full line of paper', lengths.map((l) => l.toFixed(2)).join(', '));
    const starts = strokes.map((s) => s[0].y);
    ok(starts.every((y, i) => close(y, Props.SEISMO.firstRow - i * Props.SEISMO.gap, 1e-6)), '  starting on the lines printed on the paper', starts.map((y) => y.toFixed(2)).join(', '));
    ok(!full.objects.pen.pen, '  and then the pen lifts');
    const paperBottom = Props.SEISMO.paperBottom;
    ok(Math.min(...trace.map((p) => p.y)) > paperBottom && Math.min(...strokes.flat().map((p) => p.y)) > paperBottom,
      '  and the record stays on the paper');
  }

  // --- The lesson card quotes these programs: hold its figures to them -------------------------
  {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const card = fs.readFileSync(path.join(ROOT, 'EdusimWorldDatabase/lib/lessons/microbit-lab.html'), 'utf8');
    const has = (text) => card.includes(text);
    const shake = (2500 - P.SHAKE.rest) / P.SHAKE.gain;
    ok(has(`(2500 − ${P.SHAKE.rest}) ÷ ${P.SHAKE.gain} = ${shake.toFixed(2)} feet`), 'the card states the 2500 milli-g swing the program makes', shake.toFixed(2));
    ok(has(`about ${(shake / 2).toFixed(2)} feet against ${shake.toFixed(2)}`), 'the card states the isolated tower\'s half swing');
    ok(has(`the pen draws ${Props.SEISMO.gain} feet of zigzag`), 'the card states the seismograph\'s gain');
    ok(has(`full at ${P.SHAKE.most} milli-g of shaking`), 'the card states where the LED bar fills');
    ok(has(`turns ${30 / P.ROVER.turnBy}° every time round the loop`), 'the card states the rover\'s turn per pass at 30°');
    ok(has(`about ${Math.round(15 * 30 / P.ROVER.goBy)} feet a second`), 'the card states the rover\'s speed at 30° (15 passes a second)');
    ok(has(`${(P.SHAKE.rest / P.SHAKE.gain).toFixed(2)}`) || has('two thirds of a foot'), 'the card states what forgetting gravity would do');
    ok(has('slug=microbit-lab'), 'the card points at its own slug');
  }

  // --- 3. The new props: closed solids, against a recorded baseline -----------------------------
  // [builder, open edges]. Every non-zero entry is a printed plane lying on a solid, 4 edges each:
  // the pad's name plate; the table's name plate; the shaker's LED face; the seismograph's paper and header;
  // the clear button's plate; the giant micro:bit's LED face and its A and B labels.
  const BASELINES = [
    ['roverPad', 4], ['shakeTable', 4], ['shaker', 4], ['shakeTableDeck', 0], ['modelBuilding', 0], ['seismograph', 8],
    ['seismoPen', 0], ['marksClearButton', 4], ['giantMicrobit', 12], ['labYard', 0],
  ];
  const boundaryEdges = (geometry, cell) => {
    const pos = geometry.attributes.position;
    const key = (i) => `${Math.round(pos.getX(i) / cell)},${Math.round(pos.getY(i) / cell)},${Math.round(pos.getZ(i) / cell)}`;
    const seen = new Map();
    const count = geometry.index ? geometry.index.count : pos.count;
    const idx = (t) => (geometry.index ? geometry.index.getX(t) : t);
    for (let t = 0; t < count; t += 3) {
      const a = key(idx(t)); const b = key(idx(t + 1)); const c = key(idx(t + 2));
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        if (p === q) continue;
        const e = p < q ? `${p}|${q}` : `${q}|${p}`;
        seen.set(e, (seen.get(e) || 0) + 1);
      }
    }
    let open = 0;
    for (const v of seen.values()) if (v === 1) open++;
    return open;
  };
  const rows = [];
  for (const [name, baseline] of BASELINES) {
    const variants = name === 'modelBuilding' ? ['tower', 'block', 'house'].map((style) => Props[name]({ style })) : [Props[name]({})];
    let open = 0; let tris = 0; let meshes = 0; let transparent = 0;
    for (const obj of variants) {
      obj.traverse((o) => {
        if (!o.isMesh) return;
        meshes++;
        if (o.material.transparent) transparent++;
        const g = o.geometry;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
        open += Math.min(boundaryEdges(g, 0.004), boundaryEdges(g, 0.0071));
      });
    }
    rows.push(`${name.padEnd(18)} ${String(meshes).padStart(3)} meshes ${String(Math.round(tris)).padStart(7)} tris  open ${open} (baseline ${baseline})`);
    ok(open <= baseline, `${name}: no open edges past its baseline (${open} > ${baseline})`);
    ok(transparent === 0, `${name}: nothing transparent`);
  }
  for (const row of rows) console.log(`    ${row}`);
  // Every new key is used in the world, so nothing here is dead weight.
  for (const key of ['mb-rover-pad', 'shake-table', 'mb-shaker', 'shake-table-deck', 'mb-model-building', 'mb-seismograph', 'mb-seismo-pen', 'mb-clear-button', 'mb-giant-microbit', 'mb-lab-yard']) {
    ok(props.some((r) => r.prop === key) && buildProp(key, props.find((r) => r.prop === key).options), `${key} is in the world and builds`);
  }
}
