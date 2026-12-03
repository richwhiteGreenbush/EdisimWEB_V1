import * as THREE from 'three';
import { restTransform } from './RootMotion.js';
import { runProgram, runBranch } from './ProgramRunner.js';
import { BLOCK_DEFS } from './BlockDefs.js';
import { compileJs, buildJsRuntime, JS_RUNTIME_NAMES } from './JsProgram.js';

// Does this record carry anything runnable? The one predicate every "has a program"
// check goes through -- WorldStore.addAndRun, PlayIconManager, ProgramEditor -- so the
// JavaScript mode cannot drift out of one of them. `programMode`, `programJs` and
// `programJsAuto` are PERSISTED fields, exactly like `program`: they ride inside every
// saved record, every exported world file and every copy a student sends a classmate,
// so they are only ever added to, never renamed.
export function recordHasProgram(record) {
  if (!record) return false;
  if (record.programMode === 'js') return !!record.programJs?.trim();
  return !!record.program?.length;
}

// Tracks the active generators for placed objects with programs, and steps each one once
// per frame (or holds it if it's mid-`wait`). Kept separate from PlacedRegistry because
// that's about render/dispose bookkeeping, not program execution.
//
// **One object can now have SEVERAL scripts running at once**, which is the structural
// change `when an object says` forced. Before it, a program was one stack with one
// generator, so a Map keyed by placed id was enough. A hat block is a second entry point:
// an object can be walking its main program and, at the same time, react to something
// another object said. So runners are keyed by their own token and carry the object id,
// and stop(id) sweeps every runner belonging to that object.
export class ProgramManager {
  constructor() {
    this.runners = new Map(); // runnerKey -> { id, generator, waitUntil }
    this.programs = new Map(); // placedId -> { program, object3D, home }
    // JavaScript runs, keyed like runners. One entry per object in JS mode:
    // { id, pending: [{resolve, at}], hats: [{key, body, running}], ticks, noDuplicate }.
    // `pending` is how the async runtime is paced -- every api action pushes a resolver
    // and tick() below releases the ones whose time has come, once per frame, so a
    // JavaScript program steps at exactly the cadence a block program does.
    this.jsRuns = new Map();
    this.nextKey = 1;
    // What `share` publishes. Not saved, and cleared whenever the world is replaced.
    this.worldVars = new Map();
    this.activeHats = new Set(); // hats currently mid-run, so a message cannot re-enter one

    // Where a JavaScript program's runtime errors go. Assigned by main.js (a toast);
    // console.error regardless, matching the block runner's behaviour. Worth surfacing
    // for JS where it is not for blocks because hand-typed code fails in ways blocks
    // cannot -- a misspelled function name is a ReferenceError, and a student who never
    // opens the console would otherwise just see their object stand still.
    this.onScriptError = null;

    // Set from main.js once the registry and world store exist. This manager is
    // constructed before both of them (PlacedRegistry takes it as a constructor
    // argument), so these effects are handed over afterwards rather than injected here --
    // they are only ever called from a running program, long past boot.
    this.onDuplicate = null;
    this.onSay = null;

    // placedId -> the name a student gave the object (`record.objectName`), which is how
    // `tell` finds who it is talking to. Kept from startFromRecord, the one place a program
    // starts with its record in hand; setObjectName() is how a rename reaches a running one.
    this.objectNames = new Map();

    // The page's micro:bit hub (src/microbit/), assigned by main.js like `marker`. Null in a
    // tool that never meets one. `onMicrobitProgram` is told when a running program first uses
    // the board, so the app can show the micro:bit pill.
    this.microbit = null;
    this.onMicrobitProgram = null;

    // Who else hears a broadcast: a converted Edusim Stages project standing in the world
    // (src/stages3d/StageObject.js). Each listener is called as (key, from, target) after the
    // world's own hats, with `from` the sender so a stage can ignore its own message.
    this.broadcastListeners = new Set();
  }

  // Listen to every broadcast in the world. Returns the function that stops listening.
  onBroadcast(fn) {
    this.broadcastListeners.add(fn);
    return () => this.broadcastListeners.delete(fn);
  }

  setObjectName(id, name) {
    if (name) this.objectNames.set(id, String(name));
    else this.objectNames.delete(id);
  }

  // The transform to send `go back to start` and `set size to` back to.
  //
  // Captured when the program is STARTED, not when the object was placed. That is the
  // meaning a student expects from "start" -- press play, watch it wander, press play
  // again and it begins from where it now is -- and it is also the only definition that
  // survives an object having been dragged, rendered from primitives or duplicated, none
  // of which write back to the record.
  // Where `go back to start` goes back to.
  //
  // Read through restTransform() so that "start" means where the object actually LIVES,
  // not where a bob or a spin happened to have it on the frame the program was started.
  // Without this, pressing play on a bobbing object teaches it a home half an inch above
  // or below its own record, and every `go back to start` after that drifts.
  captureHome(object3D) {
    const rest = restTransform(object3D);
    return {
      position: new THREE.Vector3().fromArray(rest.position),
      quaternion: new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rest.rotation[0], rest.rotation[1], rest.rotation[2]),
      ),
      scale: new THREE.Vector3().fromArray(rest.scale),
    };
  }

  effectsFor(id, object3D, home) {
    // Each copy is placed one offset FURTHER out than the last, counted per run.
    //
    // Without this, `repeat 3 { duplicate 4 ft }` puts all three copies at the same point
    // 4ft away -- the object never moved between them, so every copy measured from the
    // same origin. A student sees one object and reasonably concludes the block is
    // broken. Stepping the offset turns the same program into a neat row of three.
    let copies = 0;
    return {
      home,
      vars: this.programs.get(id)?.vars ?? new Map(),
      worldVars: this.worldVars,
      onUnknownVariable: (name) => this.warnOnce(id, `unknown:${name}`,
        `This program reads "${name}", but nothing has set it yet. Using 0.`),
      onMathProblem: (name) => this.warnOnce(id, `math:${name}`,
        `"${name}" has no answer (divided by zero, or asin of more than 1?). Using 0.`),
      duplicate: (offset) => this.onDuplicate?.(id, offset * ++copies),
      say: (text) => {
        this.onSay?.(id, object3D, text);
        this.broadcast(text, id);
      },
      // `tell robot2 go`: the same bubble, heard only by the object of that name.
      tell: (name, text) => {
        this.onSay?.(id, object3D, text);
        this.broadcast(text, id, { to: name });
      },
      // The marker. `this.marker` is assigned by main.js after construction, exactly as
      // `onDuplicate` is and for the same reason: ProgramManager is built at the top of
      // main.js, before the scene the marker draws into exists. Safe, because nothing here
      // runs until a program is actually playing.
      markerColor: (hex) => this.marker?.setColor(id, hex, object3D),
      markerDown: () => this.marker?.down(id, object3D),
      markerUp: () => this.marker?.up(id),
      eraseMarks: () => this.marker?.eraseAll(),
      microbit: this.microbit,
      onMicrobitUse: (opts) => this.microbitUsed(id, opts),
    };
  }

  // One message per problem per run. These are read inside loops, and the same toast sixty
  // times a second is worse than none.
  warnOnce(id, key, message) {
    const entry = this.programs.get(id);
    if (!entry || entry.warned.has(key)) return;
    entry.warned.add(key);
    console.warn(`Program for object ${id}: ${message}`);
    this.onProgramWarning?.(id, message);
  }

  // Once per run: show the micro:bit pill, and if nothing is there to read from, say so once.
  microbitUsed(id, { js = false } = {}) {
    const entry = this.programs.get(id);
    if (!entry && js) {
      // An old JavaScript program: not in `programs`, and its runtime calls this once per run.
      this.onMicrobitProgram?.(id);
      if (this.microbit && !this.microbit.available) {
        this.onProgramWarning?.(id, 'This program uses a micro:bit. Connect one, or open the on-screen micro:bit (the micro:bit button).');
      }
      return;
    }
    if (!entry || entry.warned.has('microbit:used')) return;
    entry.warned.add('microbit:used');
    this.onMicrobitProgram?.(id);
    if (this.microbit && !this.microbit.available) {
      this.warnOnce(id, 'microbit:none',
        'This program uses a micro:bit. Connect one, or open the on-screen micro:bit (the micro:bit button).');
    }
  }

  // A micro:bit event (src/microbit/MicrobitHub.js emits { kind, value }): starts every matching
  // hat, through the same re-entry guard as `when an object says`.
  //   kind 'button'  -> `whenMicrobitButton` with that button
  //   kind 'gesture' -> `whenMicrobitGesture` with that gesture ('shaken', 'tilted left', ...)
  microbitEvent({ kind, value }) {
    const type = kind === 'button' ? 'whenMicrobitButton' : kind === 'gesture' ? 'whenMicrobitGesture' : null;
    if (!type) return;
    const param = kind === 'button' ? 'button' : 'gesture';
    for (const [id, entry] of this.programs) {
      for (const block of entry.program) {
        if (block.type !== type || block.params?.[param] !== value) continue;
        this.startHat(id, entry, block);
      }
    }
    // JavaScript hats (blocksToJs writes whenMicrobitButton('A', ...)), with the same guard.
    for (const run of this.jsRuns.values()) {
      for (const hat of run.hats) {
        if (!hat.microbit || hat.microbit.kind !== kind || hat.microbit.value !== value || hat.running) continue;
        hat.running = true;
        Promise.resolve()
          .then(() => hat.body())
          .catch((err) => this.reportScriptError(run.id, err))
          .finally(() => { hat.running = false; });
      }
    }
  }

  startHat(id, entry, block) {
    if (!block.children?.length) return;
    const hatKey = `${id}@${block.id}`;
    if (this.activeHats.has(hatKey)) return;
    this.activeHats.add(hatKey);
    const generator = runBranch(block.children, entry.object3D, this.effectsFor(id, entry.object3D, entry.home));
    this.runners.set(`${id}#${this.nextKey++}`, { id, generator, waitUntil: 0, hatKey });
  }

  clearWorldVars() {
    this.worldVars.clear();
  }

  // The dispatch every caller goes through: run whichever representation the record says
  // is live. Blocks remain the default for every record that has never seen the toggle.
  startFromRecord(id, record, object3D) {
    this.setObjectName(id, record?.objectName);
    // `go back to start` means wherever the object is when its program starts, so pressing
    // Save while a ball is in mid-air would make mid-air its home for good. A record carrying
    // this flag is an exhibit whose start is where it was PLACED, so it goes back there first.
    // Moving it with the object menu rewrites record.transform, so that still works.
    if (record?.homeFromRecord && record.transform) {
      // A pen left down would draw a line from where the object was to where it now is.
      this.marker?.up(id);
      const { position, rotation, scale } = record.transform;
      object3D.position.fromArray(position);
      object3D.rotation.set(rotation[0], rotation[1], rotation[2]);
      object3D.scale.fromArray(scale);
    }
    if (record?.programMode === 'js' && record.programJs?.trim()) {
      this.startJs(id, record.programJs, object3D, { noDuplicate: !!record.programNoDuplicate });
    } else {
      this.start(id, record?.program, object3D);
    }
  }

  reportScriptError(id, err) {
    console.error(`JavaScript program for object ${id} raised an error and was stopped:`, err);
    this.onScriptError?.(id, err);
  }

  startJs(id, code, object3D, { noDuplicate = false } = {}) {
    this.stop(id);
    const { fn, error } = compileJs(code);
    if (error) {
      // A compile error can arrive from a LOADED record, not only from the editor (a
      // world file written by a newer version, or hand-edited): report rather than throw,
      // so one broken program cannot take down a whole world's rehydration.
      this.reportScriptError(id, error);
      return;
    }

    const home = this.captureHome(object3D);
    const effects = this.effectsFor(id, object3D, home);
    const run = { id, pending: [], hats: [], ticks: 0, noDuplicate };
    const key = `${id}#js${this.nextKey++}`;
    this.jsRuns.set(key, run);

    const api = buildJsRuntime({ object3D, effects, run });
    fn(...JS_RUNTIME_NAMES.map((name) => api[name]))
      .then(() => {
        // The main script finished. The run object stays if it registered hats -- an
        // object whose program is nothing but whenSaid() should keep listening, the same
        // as a block program that is nothing but hats.
        if (!run.hats.length) this.jsRuns.delete(key);
      })
      .catch((err) => {
        this.reportScriptError(id, err);
        if (!run.hats.length) this.jsRuns.delete(key);
      });
  }

  start(id, program, object3D) {
    this.stop(id);
    if (!program || !program.length) return;

    const home = this.captureHome(object3D);
    const vars = new Map();
    this.programs.set(id, { program, object3D, home, vars, warned: new Set() });
    // A model's own moving parts may read the variables of the program running on it (the
    // Chladni plate's `mode`). Per object, unlike `share`, so two plates never fight over one
    // name. It is replaced on every start, so a restart begins from what the program sets.
    if (object3D) object3D.userData.programVars = vars;

    // Top-level hats are registered, not run. If the program is nothing BUT hats there is
    // no main runner at all -- which is correct: an object whose only script is "when an
    // object says X" should sit still until somebody says X.
    // Generalised from `!== 'whenSaid'` when whenWorld landed: ask the schema whether a
    // block is a hat rather than naming them here, so the next hat type cannot be
    // forgotten in this one line -- and forgetting it here does not error, it silently
    // RUNS the hat's body once at start-up, which is the worst possible symptom.
    const main = program.filter((block) => !BLOCK_DEFS[block.type]?.hat);
    if (main.length) {
      this.spawn(id, runProgram(main, object3D, this.effectsFor(id, object3D, home)));
    }
  }

  spawn(id, generator) {
    this.runners.set(`${id}#${this.nextKey++}`, { id, generator, waitUntil: 0 });
  }

  // Every object that owns a matching hat starts a fresh run of that hat's children.
  //
  // `from` is the object that spoke and it is NOT excluded, deliberately: an object
  // answering its own message is a legitimate (and useful) thing to build, and excluding
  // it would be a silent special case a student could not see. What IS guarded is the
  // obvious runaway -- a hat whose body says the very text that triggered it -- which is
  // caught by refusing to re-enter a hat that is already running on the same object.
  //
  // `to` is `tell`: only the object with that name hears it (names match ignoring case, the
  // same way the words themselves do).
  broadcast(text, from, { to = null } = {}) {
    const key = String(text ?? '').trim().toLowerCase();
    if (!key) return;
    const target = to == null ? null : String(to).trim().toLowerCase();

    for (const [id, entry] of this.programs) {
      if (target != null && (this.objectNames.get(id) ?? '').trim().toLowerCase() !== target) continue;
      for (const block of entry.program) {
        // Two hat types, one loop. `whenSaid` matches a spoken phrase and `whenWorld`
        // matches a world event, and both arrive here as the same normalised key -- so a
        // student can also make one object `say` "sunset" and drive every lamp in the
        // world from a block, which is a perfectly good thing to discover.
        let want = null;
        if (block.type === 'whenSaid') want = block.params?.text;
        else if (block.type === 'whenWorld') want = block.params?.event;
        else continue;
        if (String(want ?? '').trim().toLowerCase() !== key) continue;
        this.startHat(id, entry, block);
      }
    }

    // JavaScript hats hear the same broadcasts, so a block `say` can start a JS script
    // and a JS say() can start a block hat -- challenge 5's two robots work across the
    // language boundary. Same re-entry guard as activeHats: a hat mid-run is not
    // restarted by its own trigger phrase.
    for (const run of this.jsRuns.values()) {
      if (target != null && (this.objectNames.get(run.id) ?? '').trim().toLowerCase() !== target) continue;
      for (const hat of run.hats) {
        if (hat.key !== key || hat.running) continue;
        hat.running = true;
        Promise.resolve()
          .then(() => hat.body())
          .catch((err) => this.reportScriptError(run.id, err))
          .finally(() => { hat.running = false; });
      }
    }
    for (const fn of [...this.broadcastListeners]) {
      try { fn(key, from, target); } catch (err) { console.error('[broadcast listener]', err); }
    }
  }

  stop(id) {
    for (const [key, runner] of [...this.runners]) {
      if (runner.id !== id) continue;
      if (runner.hatKey) this.activeHats.delete(runner.hatKey);
      this.runners.delete(key);
    }
    // Dropping a JS run's pending resolvers is the whole stop: nothing ever resolves
    // them again, so every await in the user's code simply never returns and the async
    // frames become unreachable -- no flags to poll, nothing to leak.
    for (const [key, run] of [...this.jsRuns]) {
      if (run.id !== id) continue;
      run.pending.length = 0;
      run.hats.length = 0;
      this.jsRuns.delete(key);
    }
    const entry = this.programs.get(id);
    if (entry && entry.object3D?.userData.programVars === entry.vars) delete entry.object3D.userData.programVars;
    this.programs.delete(id);
  }

  isRunning(id) {
    for (const runner of this.runners.values()) if (runner.id === id) return true;
    for (const run of this.jsRuns.values()) if (run.id === id) return true;
    return false;
  }

  tick() {
    if (!this.runners.size && !this.jsRuns.size) return;
    const now = performance.now();

    // Release every JavaScript await whose time has come. Resolution queues a microtask,
    // so the user code's next step runs after this frame's work -- one action per frame,
    // the block cadence. `ticks` feeds repeat()'s guarantee of a tick per pass.
    for (const run of this.jsRuns.values()) {
      if (!run.pending.length) continue;
      const due = [];
      run.pending = run.pending.filter((p) => (p.at <= now ? (due.push(p), false) : true));
      run.ticks += due.length;
      for (const p of due) p.resolve();
    }

    if (!this.runners.size) return;
    for (const [key, runner] of [...this.runners]) {
      if (runner.waitUntil > now) continue;

      let result;
      try {
        result = runner.generator.next();
      } catch (err) {
        console.error(`Program for object ${runner.id} raised an error and was stopped:`, err);
        if (runner.hatKey) this.activeHats.delete(runner.hatKey);
        this.runners.delete(key);
        continue;
      }

      if (result.done) {
        if (runner.hatKey) this.activeHats.delete(runner.hatKey);
        this.runners.delete(key);
        continue;
      }

      if (result.value?.type === 'wait') {
        runner.waitUntil = now + Math.max(0, result.value.seconds) * 1000;
      }
    }
  }
}
