# Edusim Stages

Make games, stories and animations with blocks, on a flat stage, in a layout anyone who has used
Scratch expects. A sibling of the main app (`../src/`) and of HiFi (`../HiFi/`), served at
**`https://edusim3dweb.com/stages/`**. The plan, the decisions behind it and what is still open are in
`../edusim-stages-plan.md`.

```bash
cd Stages && npm install          # the root `npm install` must be done first (three comes from there)
npx vite --port 5193 --strictPort # dev server
npm run build                     # Stages/dist, deployed by ../deploy.sh stages
```

## The front page: `../docs/edusim-stages/` → https://edusim3dweb.com/edusim-stages/

Per Rich (2026-12-09): a landing page for Stages, one of the three toolkit front pages the home page
(edusim3dweb.com) points at. It was built in `Stages/site/` and moved into `docs/` so it deploys with the site
(`./deploy.sh site`). `index.html`, `stages-site.css` (tokens copied rather than linked) and `assets/`. Hazel,
Edusim's mascot, is in the logo in a director's beret (`assets/hazel.svg`; `favicon.svg` is its head). The
wordmark ramp is blue, and the nav seam and sky stickers use the block category colours. "Into 3D" is its one
dark band.

- **It cannot live under `/stages/`.** The app's service worker answers every navigation in its scope and
  caches the response as `./`, so a page at `/stages/home/` would replace the app's offline copy with itself.
- **Its link home is `https://edusim3dweb.com/`**, absolute, as the bold raspberry 🏠 `nav-home` pill and the
  footer's gold `foot-home` link, per Rich. Its Wonderhalls links go to the home page's `#wonderhalls` sneak
  peek until the Wonderhalls are deployed.
- **Links into the app are absolute** (`https://edusim3dweb.com/stages/?project=<id>`). Every project on it is
  a real GALLERY entry, with title, grades, subject and blurb copied from `src/templates/`; keep them in step
  when either changes.
- **Hazel is not in the app yet**: the page says she is "on her way" to Stages as a tutor, and gives her tips
  as page text. Change that line when she arrives.
- **Fonts are self-hosted** (`assets/fonts/`). Scripts are `../assets/edusim-analytics.js` and
  `../assets/edusim-feedback.js`, relative, like every `docs/` page.
- **Pictures**: `assets/shots/` are real frames (the editor with The Water Cycle, its Text view, the Project
  Database, and the Park's intro stage in 3D); `assets/projects/` are copies of `docs/assets/stages/`. Retake
  them when the editor changes.

## What it is made of

| Folder | What |
|---|---|
| `src/blocks/` | `defs.js`, THE one table of blocks; `make.js`, creating blocks and the `B/C/C2/R/V` writing kit |
| `src/runtime/` | `Runtime.js` (threads, timing, every block), `geometry.js` (where sprites are, touching), `cast.js` (Scratch's value rules) |
| `src/project/` | `Project.js` (the saved format), `assets.js` (pictures, masks, sounds), `Store.js` (IndexedDB autosave) |
| `src/render/` | `StageRenderer.js`: three.js, orthographic, plus a 2D overlay for bubbles, monitors, captions |
| `src/editor/` | `BlockEditor.js`: the palette, the script area, drag and drop |
| `src/ui/` | `App.js` (the composition root), the costume and sound editors, the libraries, Projects, Tutorials |
| `src/text/` | `text.js`: the Text view, blocks to text and back |
| `src/templates/` | the official projects (`index.js`), their kit (`kit.js`), the tutorials (`tutorials.js`) and the learning projects (`learning/`) |
| `src/library/` | `cartoons.js` (GENERATED), `backdrops.js`, `libraryAdd.js` (incl. Edusim models as sprites) |
| `src/audio/` | `AudioEngine.js` (play, notes, record for export), `soundLibrary.js` (every sound generated) |
| `src/export/` | `VideoExport.js`: MP4 on a virtual clock |
| `tools/` | the checks and the picture makers (below) |

## Rules that are not obvious from the code

- **EVERYTHING SAVED IS ADD-ONLY**: block `type`s (Scratch 3's opcode names, so an import of a
  Scratch project's sprites is a lookup), input names, menu values, the project format
  (`format: 'edusim-stages'`, `version: 1`), library ids (`toon-robo`, `scene-hills`, `model:human-heart`)
  and gallery ids (links carry them: `?project=catch`). The IndexedDB name is `edusim-stages` and must
  never be the main app's `3dcoder-world`: /stages/ and /app/ share an origin, so they share IndexedDB.
- **IT DOES NOT USE THE MAIN APP'S BLOCKS, RUNNER OR EDITOR**, on purpose (plan, section 3): those
  move objects in feet along their facing and take a frame per block, and saved Edusim worlds depend
  on both. Stages imports from `../src/` only the Model Database (lazily, when the Models tab opens),
  `Mp4Muxer.js` and the Studio's tunes (`StudioAudio.js`). Nothing in `../src/` was changed for it.
- **TIMING IS SCRATCH'S**: 30 frames a second (`FRAME_RATE`), a loop yields once per pass, motion and
  looks take no frame, and a frame keeps running passes until something changed on screen (capped at
  `MAX_PASSES`, not wall time, so exports and checks are repeatable). A speed in a Scratch tutorial is
  the same speed here.
- **"STOP ALL" CLEARS EVERY SPEECH BUBBLE**, as Scratch's does. A game-over script that says its message
  and then stops all shows nothing. The official projects end with `stop other scripts in sprite`
  instead, and the tutorials say why.
- **CLONES ARE LIMITED TO 100** (decision F), counted across the project. Clones share their original's
  costumes, sounds and scripts, and their textures: the renderer counts users per texture, which is safe
  because Stages owns its own disposal (the main app's fresh-material rule exists only because of
  `PlacedRegistry.disposeObject3D()`).
- **THERE IS NO MICROPHONE** (decision E): no record button, no `loudness` block, no permission prompt.
  The micro:bit's `sound level` and `when loud sound` (micro:bit decision B) are a number the board
  measures and sends; the computer's microphone is still never asked for.
- **COLOURS PASS THROUGH UNCHANGED**: textures are `NoColorSpace`, output is linear, no tone mapping. The
  sprite shader samples with `flipY` off (an ImageBitmap ignores flipY) and flips in the shader.
- **TOUCHING IS PICTURE-ACCURATE**: boxes first, then the two costumes' alpha masks over the overlap
  (`geometry.js`). Masks are built when a picture is decoded; without one (node) a costume is solid.
- **EVERYTHING IN A VIDEO IS DRAWN, NEVER DOM**: bubbles, monitors, captions and the ask box are painted
  on the overlay canvas, so `compositeTo()` is exactly the stage.
- **AN ASSET NEVER CHANGES ONCE MADE**: a painted costume or an effected sound is saved as a new asset,
  so every cache keyed on asset id stays right.
- **A DRAG READS ITS DROP FROM THE DRAG IT WAS GIVEN.** `onUp` clears `this.drag` first, so `findDrop`
  takes the drag as an argument. The first version read `this.drag` and nothing ever snapped.
- **KENNEY'S SCENERY TILES ARE OPAQUE WITH WHITE SKY**: `strip()` crops at the first row that is not
  white (measured per tile), or every outdoor backdrop has a white band across the middle.
- **The `.is-cap` class is not the `cap` shape.** A forever loop is a C block that is a cap; giving it the
  shape's class made it a flex row and collapsed its mouth.

## The look

Per Rich (2026-11-29): Stages is dressed as Edusim, the marketing site's "sticker book" (`docs/styles.css`)
brought into an app. `src/styles.css` says the rules at its top; the ones that bite:

- **The block colours are not theme colours.** They are Scratch's categories from `defs.js`, reaching the
  blocks, the category dots and the tutorial chips as inline values. Restyle around them, never them.
- **The fonts are self-hosted** in `public/fonts/` (Fredoka, Nunito, Gluten; SIL OFL, licence beside them).
  The IT brief promises no fonts from Google, and a school filter blocking Google would drop the whole
  look. The CSS names them as `/fonts/...`, which Vite rewrites to `../fonts/` under `base: './'`; the
  service worker keeps them offline. The stage overlay (bubbles, monitors) keeps its system font, since
  the 3D apps draw it too.
- **The top bar is 52px** and `App.resize()` subtracts that (and the grid's padding) for the player's
  stage. Change both together.
- **The stage's ring is a box-shadow, not a border**, so the canvas keeps exactly the size `resize()` sets.
- In 3D, `src/stages3d/StageObject.js`'s `buildFurniture()` matches it: toy-block frame in the six site
  colours, gold star and corner balls, a blue base with a yellow lip and footlights (striped as a podium
  when tall). Unlit, with the light baked into the vertex colours, and merged into two meshes.

## Every 3D world's intro stage

Per Rich (2026-11-29): every 3D world (51, both galleries, the presets in code too) has a Small Edusim
Stage near its spawn that introduces it, plays by itself on arrival, and says on its pedestal how to open
it in Stages (object menu > ✎ Edit in Stages, which opens /stages/ with the project). Four pieces:

- **The intros are DATA**, one spec per world in `src/templates/intros/worlds-*.js` (title, tagline,
  presenter, accent, hello, three real things to find, one real coding challenge), built by
  `intros/kit.js` into an ordinary project through the learning kit: the world's screenshot as a JPEG
  backdrop, a looping Stage script of `broadcast ... and wait` scenes. Keys are the PRESET_WORLDS keys and
  are PERSISTED. `node Stages/tools/build-intros.mjs [--only=k,k] [--shots dir]` checks the limits and
  writes `public/intros/<key>.edusim-stages.json` in BOTH the main app and HiFi (~530 KB each).
- **The record carries a key, not the project**: `{ kind: 'stages-project', size: 'small', intro: key,
  autoplay: true }` (`../src/stages3d/intros.js`). `buildStageObject` fetches the project by key and,
  with `autoplay`, presses the green flag without taking the camera or the keys. Once edited in Stages and
  sent back, the project rides in `files`, which wins. So an intro can be rebuilt and improved with no
  world re-seeded.
- **The spots** (`INTRO_SPOTS`) come from `node tools/place-intro-stages.mjs` (main app on 5173), which
  loads each world and scores places near the spawn against the real meshes: nothing standing on the
  footprint or against it, level, seen from the spawn, whole inside 42 degrees, 10.5 ft or more away,
  hiding as little as possible (boards, signs and the web panel count most). `--shots dir` photographs
  every arrival: LOOK at them. A spot can carry a `y` where the stage stands on paving.
- **The galleries**: `node tools/add-intro-stages.mjs` appends the record to every seed world in both
  galleries as TEXT (nothing else in a file changes, and a second run replaces its own record). Then each
  gallery's `tools/seed-presets.php`, which updates in place by slug. A world built round a converted
  project (`link.js`) is loaded with `intro: false`, so it holds only the student's stage.

Things it hit: Stages has no custom blocks (each scene's handler is generated in JavaScript); the
`hello` bubble wraps greedily at about 20 characters, so the kit splits a long one at its middle with a
marker swapped for a line break after parsing (the Text language cannot write one); a library sprite
brings every costume's picture, so `pruneAssets` runs after the build; 🗼 draws as Tokyo Tower, 🛞 as a
car tyre and 🪧 as a blank board on a Mac. `menuActions.loadPreset` does not wait for the world, so a
tool must wait for its "is ready" toast, and the spawn comes from the layout, not the flying camera.

## The learning projects and the Project Database

Per Rich (2026-11-28): the official projects grew from eleven to a hundred and forty-one with **a hundred
and thirty learning projects for grades 3 to 12** (fifty, then fifty more with high school given its full
share, then thirty spread evenly over the three grade bands, one file per band: `grades35`, `grades68`,
`grades912`),
focused on learning and meant to be colourful, fun and engaging. The
Projects button opens **the Edusim Stages Project Database** (`src/ui/Gallery.js`): search, grade-band
chips (3-5, 6-8, 9-12) and subject chips, learning projects first. The website has the same list at
`docs/guide/stages-projects.html`, GENERATED by `node tools/build-stages-projects-page.mjs`.

- **A learning project is DATA** (`src/templates/learning/`): one spec per project, its scripts written
  in the Text view's own language and compiled by `src/text/text.js`, built by `learning/kit.js`'s
  `buildLearning()`. The spec format is at the top of `kit.js`; `featured.js` holds Rich's five named
  examples (The Water Cycle, A Volcano with Lava, Da Vinci's Paint Shop, A Butterfly Garden, Inside an
  Animal Cell); the rest are one file per subject group (`earth`, `life`, `physical`, `math`,
  `humanities`, `coding`). Every gallery entry now carries `grades: [min, max]` and `subject` (one of `SUBJECTS`).
- **Painters draw at twice stage scale** (resolution 2) and run when the project is built, in the
  browser: `emoji()` uses the computer's own emoji font, so a picture looks a little different on each
  machine, and a project must never name a species an emoji might not look like (the butterfly).
  `label()` measures lazily so the list can be read in node (the page generators).
- **Text-language limits found writing them**: a costume or backdrop menu cannot take a reporter (use
  `next costume` in a loop), and "when key pressed" hats need a key-DOWN (`runtime.keyDown`), which a
  held key in `runVirtual` does not give, hence the check's `press` step.
- **`tools/check-learning.mjs`** builds and runs each one on the virtual clock, driven by the spec's
  `check` (frames and keys, presses, clicks, answers, `expect`), and fails on a bad block, sprite,
  sound, costume or unheard broadcast, a runtime warning, a page error, 100 clones, or nothing visibly
  happening. `--shots dir` writes a picture of each: LOOK at them. A check server with no HMR
  (`server.hmr: false`) stops one person's save reloading another's run.
- Pictures: `node Stages/tools/gallery-pictures.mjs` photographs them too, from each spec's `picture`.
- **Writing many at once** (two rounds of five helpers, one file each): give each helper its own
  check server (`--bypass-lock` with the no-HMR config) and its OWN scratch folder. In round 2 the helpers
  shared one scratch folder, generic names (`part1.js`, `splice.py`) collided, and one helper's script
  rewrote another's subject file; it was caught by checking every file's subjects and ids afterwards.
  Round 3 gave each helper its own folder and none collided, but two still chose the same topic (a golden
  spiral) and the id clash was caught by the check: give each helper the list of existing ids and titles.
- Lessons the helpers found: a 2-line caption reaches about y = -107 (keep things above it); a large
  monitor shows no name; setting a variable counts as a screen change, so each loop pass that sets one
  takes a frame; `stamp` on a hidden sprite draws nothing; a `picture` plan cannot click, so a project
  should do something visible on its own after the flag.

## Pop-Up World (Computer Science Education Week)

Per Rich (2026-12-03; plan: `../edusim-hour-of-code-plan.md`). Six examples in `learning/popup.js`
(`popup-mission-control`, `-dino-escape`, `-ocean-rescue`, `-band-night`, `-future-city`, `-polar-party`; ids
PERSISTED), each sending one message word at its big moment. A spec's `popup` puts it under the Project
Database's **🎪 Pop-Up World** chip, and its `world3d` (three models: one always moving, one waiting for the
word, one that talks) becomes `project.world3d`, an additive saved field `normalise()` cleans and the 3D app
places on conversion. **A stage's broadcasts now reach the 3D world and the world's `say`s reach the stage**
(root CLAUDE.md, Convert to 3D World): `host.onBroadcast` and `Runtime.receive()`. `check-learning` counts a
word a `world3d` program says as a broadcast, so a `when I receive` for it is not reported unheard.
Things it hit: a backdrop called "Stage" parses as the Stage target (Band Night's is "Concert"), and the 3D
models must stand BESIDE the stage, since the Play camera hides anything in front of it.

## Share My Stage

File, then Share My Stage, or the 🔗 Share button, opens the main app's `../src/share/ShareDialog.js`
(one dialog for all three apps; root CLAUDE.md has the whole design): the project file Save would
download plus a picture of the stage, uploaded to `/worlds/shared.php` only when the student presses
Create my link. `?shared=<id>` opens a shared stage, asking first if the student has work open.

## Convert to 3D World, and the code the 3D apps share

`src/export/To3D.js` is the dialog (layout, size, where, a preview picture) and the handoff; the main
app's `src/stages3d/` is the other half and runs the project with THIS runtime (root CLAUDE.md; plan:
`../edusim-stages-to-3d-plan.md`). So these files are imported by the main app and HiFi too, and must
stay free of anything only Stages has (no StageRenderer, no DOM panels):

- `src/runtime/*`, `src/project/Project.js`, `assets.js`, `handoff.js`, `src/audio/AudioEngine.js`,
  `src/render/overlay.js` (bubbles, monitors, captions) and `src/render/penLayer.js` (the pen).
- `overlay.js` and `penLayer.js` were split out of `StageRenderer.js` so the 2D and 3D stages draw them
  with one piece of code.

**The handoff** (`handoff.js`): a token in the address naming a record in IndexedDB `edusim-stages`
(key `handoff:<token>`), single use, an hour at most. `?from-world=<token>` here is **Edit in Stages**
from a 3D world: the project opens with a **↩ Back to 3D world** button, the link kept in sessionStorage
(`edusim-stages.link`) so a refresh keeps it. Back to 3D posts the project on the BroadcastChannel
`edusim-stages-link`; the open 3D tab updates the stage and answers, and with no answer in 1.5 s a new 3D
tab opens with an `update` handoff. A new project, a loaded file or a gallery project ends the link.

Checks for this half: `tools/check-stages3d.mjs` (both dev servers: every official project run in 2D and
3D on one virtual clock with the same dice and keys, held to identical state, plus the drawing positions,
a world-file round trip, the token rules and the object menu) and `tools/check-roundtrip.mjs` (the whole
student path through the real DOM, on PRODUCTION builds served together on one origin).

## The libraries

- **Cartoons**: Kenney's CC0 packs. `node Stages/tools/build-library.mjs <folder of unzipped packs>` copies
  a hand-picked set into `public/library/kenney/`, keeps each pack's `License.txt` beside its pictures and
  writes `src/library/cartoons.js`. A pack with no licence file is refused.
- **Edusim models**: any Model Database card, built in the browser by `../src/models/index.js` and
  photographed from 12 sides into 12 costumes. The picker shows the main app's card pictures from
  `../app/models/thumbs/` (a dev middleware serves that path locally), so /stages/ must stay a sibling of /app/.
- **World backdrops**: Edusim's own world screenshots, cropped to 4:3 in `public/library/worlds/`.
- **Sounds**: all generated (`soundLibrary.js`), stored in a project as small mono WAVs.

## The micro:bit

Per Rich (2026-12; plan: `../edusim-microbit-plan.md`): a **micro:bit** category, added to a project with
the **+ Add micro:bit** button at the foot of the category list, as Scratch adds an extension. One hub per
page, `../src/microbit/` (shared with the 3D app and HiFi): a real board over USB, or the on-screen one.

- **Blocks** (`defs.js`, category `microbit`, `#0f9fa8`): Scratch 3's ten micro:bit blocks with Scratch's
  opcodes, input names and menu values (`microbit_whenButtonPressed` BTN A/B/any, `isButtonPressed`,
  `whenGesture` moved/shaken/jumped, `displaySymbol` MATRIX, `displayText`, `displayClear`, `whenTilted`,
  `isTilted`, `getTiltAngle`, `whenPinConnected`), then new ones with the same prefix: logo touched (hat and
  boolean), `whenLoud`, `displayIcon`, `showNumber`, `plot`/`unplot`, `plotBarGraph`, `playNote`,
  `playSound`, and the monitorable readings `acceleration`, `compassHeading`, `temperature`, `lightLevel`,
  `soundLevel`. All PERSISTED. Two names are deliberate: `playSound`'s input is **EXPRESSION, not SOUND**
  (the app renames every SOUND input when a sprite sound is renamed, and the checks look SOUND up among a
  sprite's sounds), and the reading is labelled **`temperature °C`**, because learning projects already have
  a variable called `temperature`.
- **`matrix` is an input kind**: Scratch's 25 characters of `0`/`1`, row by row. The editor draws it as a
  tiny 5x5 picture and opens a picker; the Text view always quotes it (a leading 0 would be lost as a
  number). The runtime also takes an icon name there.
- **The hub is INJECTED** (`host.microbit`), never imported by the runtime: `App.makeHost()` and
  `../src/stages3d/StageObject.js` pass `getMicrobit()`, the checks pass a scripted `MicrobitHub`. With
  none, readings are at rest and outputs do nothing. Board events start hats at once, like a key press;
  `Runtime.dispose()` stops listening (the 3D stage calls it). A project with `when loud sound` asks the
  board for its microphone level as it opens and at each green flag, since nothing else would read it.
- **`project.extensions: ['microbit']`** is an additive saved field. `normalise()` sets it from the blocks
  too, so pasted text or a hand-made file still shows its category; a project with none has no field.
  Opening such a project shows the micro:bit pill. Display blocks count as a screen change (one per frame),
  `display text` waits for the scroll, `play note` waits its beats (a beat is a second, as in Sound).
- **The Text view gives a student's own variable priority** over a micro:bit reading of the same words
  (`(light level)` stays their variable), because the readings arrived after students had named things.
- **Two learning projects** (`learning/microbit.js`): Tilt Catch (`microbit-catch`) and Light and Heat
  Detective (`light-detective`); both also work with the on-screen board and with none.
  `check-learning` steps and `picture` plans take micro:bit lines (`{ microbit: ['E 21 200 0'] }`,
  `[frames, keys, lines]`), sent as the on-screen board sends them; the page's hub is reset per project.
- **Checks**: `node tools/check-microbit.mjs` runs `../tools/lib/microbit-projects/stages.mjs` (both
  projects through the real runtime with a scripted hub, every block's text round trip, no-hub behaviour,
  extensions round trip). `check-stages3d` runs both projects in 2D and 3D.

## Checks

```bash
node Stages/tools/check-blocks.mjs       # the runtime, in node: timing, every category, a file round trip
node Stages/tools/check-text.mjs         # the Text view: every block round-trips, mistakes get good messages
node Stages/tools/check-templates.mjs    # the original eleven projects, run in Chrome on a virtual clock (dev server on 5193)
node Stages/tools/check-learning.mjs     # the learning projects (--only id,id --file earth --shots dir)
node tools/check-microbit.mjs            # the micro:bit, including Stages' blocks and its two projects
node Stages/tools/gallery-pictures.mjs   # re-render the project pictures (then node tools/build-stages-page.mjs)
node Stages/tools/shot.mjs out.png [--steps script.mjs] [--eval js]   # look at it
```

`window.__stages` is the app in dev. `app.runVirtual(frames, keys, { flag })` runs the project on the
virtual clock; `app.loadGallery()` gives the templates through the app's own module graph (a console
`import()` is a separate copy).

**Measured on the development Mac** (headless Chrome): 100 moving clones are 103 draw calls, 0.14 ms of
runtime and 0.19 ms of drawing a frame; a 4-second 1280x720 export takes 0.8 s. **NOT YET MEASURED ON AN
i5/i7 CHROMEBOOK.**
