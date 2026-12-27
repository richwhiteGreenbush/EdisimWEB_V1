# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Edusim: Web Edition is a single-user, browser-based 3D sandbox (Second Life-inspired): walk a
rolling-terrain world with the arrow keys / on-screen D-pad, import glTF/OBJ models
and images, freehand-draw shapes that inflate into 3D balloons, build your own models
out of stretchable primitives, drop glowing light
orbs, place live interactive web browser panels, and save/load the world.

## Edusim HiFi lives in `HiFi/`, and it RUNS THIS APP'S CODE

`HiFi/` is a high-fidelity edition rendered with **Babylon.js** for machines with discrete
GPUs (`cd HiFi && npm run dev`, port 5183; the root `npm install` must be done first). It is
NOT a rewrite: its `main.js` imports this app's own classes from `src/` and runs them against
a three.js scene that is never drawn, and `HiFi/src/bridge/ThreeBridge.js` mirrors that scene
into Babylon every frame. So every world, prop, block and record kind here exists there too.

**What that means when editing `src/`:**

- A class must keep taking `scene` / `camera` / `canvas` by INJECTION and must not reach for a
  three.js renderer. `VRView` and `PhotoMode` are the only two that do, and HiFi replaces the
  first and hands the second a stub. A new module that constructs or requires a
  `WebGLRenderer` will not work in HiFi.
- Anything visual has to be expressible as scene-graph state the bridge can read: geometry,
  standard/basic materials, textures with a `version`, sprites, points, lines, point lights.
  A custom `ShaderMaterial` or an `onBeforeCompile` effect (the wind) does NOT cross.
- `WorldStore` takes an optional `changesKey` and `WorldDatabase` takes its gallery by injection,
  because `/app/` and `/hifi/` share an origin and have separate galleries.

Its gallery is `EdusimHiFiWorldDatabase/` (served at `/hifiworlds/`, link parameter
`?hifiworld=`). See `HiFi/CLAUDE.md` before working there.

**The Build & Code front page carries it as `#hifi`** (`docs/build-and-code/index.html`; the home page
carried it until it became the three-toolkit hub on 2026-12-09). It is that page's one DARK band, in the logo's own deep field blue,
with six cards -- The Moon, On Mars, Dinosaur Island, The Park, Machu Picchu, The Neighborhood
-- whose screenshots are `docs/assets/screenshots/hifi_<key>.jpg`, captured from the HiFi app
with `?ui=0&still=1&preset=<key>&x=&z=&yaw=&pitch=`. Three rules it keeps, all this file's own:
links are ABSOLUTE with a trailing slash (`https://edusim3dweb.com/hifi/`), because `docs/` is
also on GitHub Pages; each card opens `?hifiworld=<id>` using the HIFI gallery's ids, which are
NOT the main gallery's (Park 1, Moon 4, Mars 5, Dinosaur Island 6, Machu Picchu 21, The
Neighborhood 40 -- keyed by title, re-check after any re-seed from scratch); and link text names
the world. The honesty line -- "best on a recent computer with a dedicated graphics card; on a
Chromebook use the standard Edusim" -- is load-bearing for the same reason the research
section's is.

**Deploying it:** `./deploy.sh hifi` and `./deploy.sh hifidb` (both are part of a bare
`./deploy.sh`) put `HiFi/dist/` at `/hifi/` and the gallery at `/hifiworlds/`, siblings of
`/app/` and `/worlds/` in the one docroot. The site rsync's `--delete` exclude list now names
all SIX sibling directories (`stages/` and `wonderhalls/` are the newest); another payload has to join that
list or `./deploy.sh site` deletes it. `./serve-local.sh` mounts the same layout locally.

## Edusim Stages lives in `Stages/`, and it does NOT run this app's blocks

`Stages/` is a third app, per Rich (2026-11-27): games, stories and animations with blocks on a flat
2D stage, in a layout anyone who has used Scratch expects. It is served at **`/stages/`**, a sibling of
`/app/` (`cd Stages && npx vite --port 5193`; `./deploy.sh stages`, also part of a bare `./deploy.sh`).
**`Stages/CLAUDE.md` is its guide** and `edusim-stages-plan.md` at the repo root is the plan, Rich's
decisions (Scratch timing, real reporter slots, Scratch's words, Edusim models plus Kenney's CC0
cartoons, no microphone, 100 clones, official projects only) and where the build departed from it.

**What it means for this app**: almost nothing, on purpose. Stages has its OWN block table, runner
and editor, because its blocks mean different things (steps on a flat stage, a loop body per frame,
reporters nested in slots) and saved Edusim worlds depend on this app's meanings. It imports from
`src/` only the Model Database (lazily: any model becomes a 12-costume sprite), `studio/Mp4Muxer.js` and
the Studio's tunes. **Its sprite library shows this app's `public/models/thumbs/` pictures through
`../app/models/thumbs/`**, so renaming or moving that folder breaks the Stages picker, and `/stages/`
must stay a sibling of `/app/`. Its IndexedDB is `edusim-stages`, never `3dcoder-world`.

**The home page carries it as toolkit 2, `#stages`** (`docs/index.html`), and its own front page is
`docs/edusim-stages/` (served at `/edusim-stages/`, outside the app's service-worker scope; see
`Stages/CLAUDE.md`), whose project cards open official projects by id (`?project=catch`, `moon-trip` and
the rest: Stages' own `GALLERY` ids, add-only). The app's Build ▸ 2D Stage opens the app itself. `docs/guide/stages.html` and `docs/assets/stages/` are
GENERATED by `node tools/build-stages-page.mjs` from Stages' tables; re-run it after
`node Stages/tools/gallery-pictures.mjs`. **The Edusim Stages Project Database** (per Rich, 2026-11-28)
is the official projects plus more than a hundred and thirty learning projects for grades 3 to 12, searchable by grade and
subject: in the app it is the Projects panel, and on the site `docs/guide/stages-projects.html`,
GENERATED by `node tools/build-stages-projects-page.mjs` and linked from `#stages` beside "Projects and
tutorials", from `#resources` and from the footer. `Stages/CLAUDE.md` says how a learning project is written. The website feedback popup refuses to run under `/stages/` too.

**CONVERT TO 3D WORLD puts a Stages project into this app as ONE record, `stages-project`, and runs it
with the Stages runtime itself** (per Rich, 2026-11-28; plan: `edusim-stages-to-3d-plan.md`). Nothing is
translated into this app's blocks, which have no key or click hats, no touching, no costumes and no
sound, so a translated game would not work; hosted, it runs frame for frame as it does in 2D, and
`Stages/tools/check-stages3d.mjs` holds every official project to exactly that. What it changed here:

- **`src/stages3d/StageObject.js`** draws the stage (a `set` standing up, or a `board` on the ground,
  at `small`/`life`/`huge`) and hosts the runtime. Bridge-safe for HiFi: unlit planes, canvas textures,
  sprites, no ShaderMaterial, so the 2D shader's effects become material settings (pixelate is not drawn).
  A Model Database sprite (`library: 'model:<id>'`) comes back as the real model, its costume number
  turning it. Clicking the stage offers **▶ Play** (a camera rig; the keys, the mouse and clicks go to the
  project, `body.stages-playing` stops ObjectMenu picking, and anything between camera and stage is
  hidden until play ends) and **✎ Edit in Stages**.
- **The record**: `{ kind: 'stages-project', title, layout, size, files: [project], transform }`. The
  project rides in `files`, so WorldFile, IndexedDB and duplication need nothing new. The new-kind
  checklist is done: `rehydrateOne`, `objectLabel`, `ewd_known_kinds` in BOTH galleries, `stats.php`.
- **`src/stages3d/link.js`**: `/app/?from-stages=<token>` (and `/hifi/`) brings a project in. The
  token names a handoff Stages stored in the SHARED same-origin IndexedDB `edusim-stages` a moment ago
  (`Stages/src/project/handoff.js`, imported by both apps), never a project or an address, single use,
  swept after an hour, stripped from the address before anything loads. A conversion builds the chosen
  preset round the stage (My World without its three building signboards) and places it with the Model
  Database's `findPlacementSpot`. While both apps are open, Stages' **Back to 3D world** updates the
  stage in place over the BroadcastChannel `edusim-stages-link`.
- **A STAGE AND THE WORLD NOW TALK, BOTH WAYS** (Pop-Up World, per Rich, 2026-12-03; plan:
  `edusim-hour-of-code-plan.md`). A stage's `broadcast` reaches `ProgramManager.broadcast()`, so a 3D
  `when an object says` starts; every 3D `say`/`tell` (and world events like `sunset`) reaches each stage's
  `when I receive`, through `ProgramManager.onBroadcast()` listeners. The runtime's host hook is
  `onBroadcast`, and outside words arrive through `Runtime.receive()`, which matches ignoring case like the
  3D app and never offers a word back to the host, so nothing bounces. A stage never hears its own word
  back, a `tell` reaches a stage only by its `objectName`, intro stages take no part, and a word that starts
  a hat on a stage nobody pressed Play on starts it running. The ▶ Play camera (`measureActors()`) widens up
  to 2.2 times to take in models with programs standing within 40ft beside the stage (one in front is still
  hidden). **A Stages project may carry `world3d`** (an additive saved field): Model Database models with
  typed Basic Beginner programs, placed beside the stage by `placePopUpModels()` in `link.js` when it is
  converted. `tools/check-popup-world.mjs` holds all of it (`--prod` runs the classroom path on production
  builds).
- **THE STAGES RUNTIME IS NOW SHARED CODE.** This app and HiFi import `Stages/src/runtime/`, `project/`,
  `audio/AudioEngine.js` and `render/overlay.js` + `penLayer.js` through `src/stages3d/`. A change there has to pass
  Stages' checks AND `check-stages3d.mjs` and `check-roundtrip.mjs` (the latter on production builds on one
  origin, since separate dev ports cannot share IndexedDB).

## Edusim Wonderhalls live in `WonderHalls/`, and they are separate Babylon.js apps

Per Rich (2026-12-09), Edusim has three parts: **Build & Code** (this app and HiFi, with the World and Model
Databases), **Stages** (with its Project Database) and **Wonderhalls**: large museum-inspired worlds, each a hub
whose spokes are the other two ("Curiosity first. Everything else follows."). The first two are the Natural History
Museum (`WonderHalls/NaturalHistoryMuseum/`, the framework) and Air and Space (`WonderHalls/AirandSpaceMuseum/`).
**`WonderHalls/CLAUDE.md` is the guide**, and each museum's own `CLAUDE.md` holds its rules. They do not import
`src/`, and nothing here imports them. **Wonderhalls models stay separate from the Model Database** (per Rich,
2026-12-09). The planned doorways from a Wonderhall into lesson worlds open them by gallery id; they are not built yet.

## Commands

```bash
npm install
npm run dev       # Vite dev server
npm run build     # production build to dist/
npm run preview   # serve the production build locally
```

There is no lint or test setup in this project.

## Architecture

### Composition root

`src/main.js` is where everything is wired up: it creates the renderer/scene/camera,
then `PlayerController`, `ProgramManager`, `PlacedRegistry`, `Menu`, `PlayIconManager`,
`WebBrowserManager`, `ConstructionManager`, `WorldStore`, `ImportManager`, `DrawTool`,
`ProgramEditor`, `ObjectMenu`, `BuildGizmo`, `PrimitiveMenu`, and `TouchNav`.
`ConstructionManager` sits **before** `PlayIconManager` and `ObjectMenu` on purpose — see
the Create Model notes for why that ordering is load-bearing. Boot sequence: `worldStore.rehydrateAll()` restores
whatever's in IndexedDB, and only if that leaves the registry **completely empty** does
it build the Park (`loadPresetWorld(BOOT_WORLD)`) — so a first visit gets a world, a
refresh keeps the student's own edits, and a loaded preset is never overwritten.
The animate loop ticks `registry`,
`programManager`, `playIconManager`, `webBrowserManager`, `constructionManager` and
`buildGizmo`, in that order, before `renderer.render()`. The body of that loop is
`frame(dt, { render })`, split out of `animate()` so the Social Media Studio's exporter can
step the whole app on a virtual clock (see that section); `animate()` itself is now just
the timer and one call.

`?studio` on the address boots the **Social Media Studio** instead of a student's world:
nothing is rehydrated, nothing is saved, and `src/studio/` is a lazy chunk a normal boot
never fetches.

### Units: everything is feet

`config.js`'s `EYE_HEIGHT = 5` and `MODEL_TARGET_HEIGHT = 5` are the calibration
point — the camera is a 5ft-tall person, and every imported/rehydrated model is
auto-scaled to exactly 5ft tall (see "Model scaling" below). `SPAWN_DISTANCE` and
`SPAWN_SPACING` are tuned relative to each other on purpose: the golden-angle
placement spiral's radius grows as `SPAWN_SPACING·√n`, and if that ever exceeds
`SPAWN_DISTANCE` for realistic values of n, new placements wrap around *behind* the
camera instead of fanning out in front of it. If either constant changes, re-check
this relationship.

### The hardware target, and the quality bar that follows from it

**The target machine is an Intel Core i5 or i7 Chromebook** — Iris Xe / UHD integrated
graphics, a real desktop-class CPU, 8GB+ of shared RAM. Not a Celeron, not a phone, not
a bottom-of-the-cart loaner. Every budget in this file is set against that machine, and
the earlier notes that read "this app has to run on school Chromebooks" were written
against a much weaker assumption.

**So the quality bar goes up, deliberately.** These worlds are meant to be *more*
capable and the models in them *higher fidelity* than the first pass allowed. Where a
prop was coarsened to save triangles and the coarsening is visible — a faceted limb, a
silhouette that reads as a polygon, a detail dropped that carried the identification —
the fidelity is now the right call. The old counts are a **floor to build up from, not a
ceiling to stay under**. When a rebuild makes something read better up close, take it.

**What that does NOT relax, because none of it was ever about triangle count:**

- **Merging stays mandatory.** Draw calls are CPU and driver cost, and that cost did not
  move — a faster CPU raises the ceiling, it does not remove the wall. Integrated
  graphics is memory-bandwidth-bound, so state changes and per-mesh overhead still hurt
  far more per unit than geometry does. A hundred small meshes remains the wrong answer
  at any triangle budget; a hundred *thousand* triangles in one merged mesh is cheap.
- **Transparency and point lights stay expensive.** Both are fill-rate and per-light
  forward-pass costs, which is exactly where an integrated GPU falls over regardless of
  how good the CPU is. The Under the Sea and New York transparency counts (6 and 21
  meshes) and light counts (1 and 4) are still the discipline to aim at.
- **Every mesh is still drawn twice**, main pass plus the sun's shadow map.
- **Texture memory still comes out of system RAM** on shared-memory graphics. Fresh
  textures per prop stay small for the disposal reason (see `relief()`), and that
  reason is about correctness, not about VRAM.

**Revised working budgets, stated as targets to verify rather than as measurements.**
The per-world figures recorded further down are real, taken with `renderer.info`; these
are the headroom that opens up on the new target and they have **not** been confirmed on
the hardware yet. Treat roughly **1.5M triangles** and **under ~1000 draw calls** as the
new envelope, against the current spread of 95k–592k triangles and 134–777 calls. Measure
on an actual i5/i7 Chromebook before trusting a world that lands near the top of it, and
record what you find here the way every other world's numbers are recorded — **"measured
rather than assumed" is the rule that does not change.**

### Terrain: a height-displaced, vertex-colored plane, retinted per theme

`SceneSetup.js` builds the ground as a subdivided `PlaneGeometry` (`TERRAIN_SEGMENTS`
per side) with each vertex's local Z displaced by `terrainHeightAt(theme, worldX, worldZ)`
before `computeVertexNormals()` — there's no separate heightmap asset or texture.
**Gotcha**: `PlaneGeometry` is authored flat in local XY; the mesh is then rotated
`-90°` about X to lay it down, which maps local Z → world Y (up) and local Y → world
`-Z`. Displacing the wrong axis (e.g. local Y) silently produces a vertical wall
instead of hills. `terrainHeightAt()` sums a few sine/cosine terms at irrational-ish
frequency ratios (deliberately not a random-per-vertex noise, which would create
seams) and multiplies by a `smoothstep` radial falloff that's exactly 0 within
`TERRAIN_FLAT_RADIUS` of the origin — this keeps the spawn point and the boot-time
library/tree/billboard on level ground regardless of the hill amplitude elsewhere.
Height-based vertex colors (dark green in valleys → lighter green on rises, via
`MeshStandardMaterial({ vertexColors: true })`) replace the old flat single-color
ground + `GridHelper` — a rigid technical grid read as visually wrong once the ground
actually has relief, so it was removed rather than kept alongside real terrain.

Nothing outside `SceneSetup.js` needed to change for this: `PlayerController` and
every placement path (`ImportManager`, `DrawTool`, `StartupAssets`, `LightOrb`) already
get ground height by raycasting straight down against the actual `ground` mesh
(`groundHeightAt`/`this.raycaster.intersectObject(this.ground)`), so they automatically
follow whatever height the mesh's real geometry has — flat or hilly.

**World themes.** Every visual property of the environment — sky/fog color, ground
relief (`amplitude`/`flatRadius`/`blendRadius`/`pockAmplitude`), ground color ramp,
hemisphere + sun color/intensity/direction, and whether the starfield is visible —
lives in `config.js`'s `WORLD_THEMES`
(`default`/`park`/`museum`/`library`/`moon`/`mars`/`dinosaur`/`voyage`/`newyork`/`sea`).
`applyWorldTheme(name)` rewrites the ground's **existing** position/color attributes
**in place** on the **same** `BufferGeometry` and the same `Mesh` — deliberately, since
`PlayerController` and every placement path hold a reference to that mesh; swapping the
object out would strand them, whereas mutating it means they all pick up the new
terrain on their very next raycast with no notification plumbing at all. It's a no-op
when the requested theme is already live, which is what lets `WorldPresets` apply a
theme up front (to read correct ground heights) and then have that world's own
`world-theme` record re-apply it harmlessly during rehydration.

The `default` theme's numbers are exactly the old hardcoded constants, so a world with
no theme record looks precisely as it did before themes existed.

### PlacedRegistry is the hub

`PlacedRegistry` (in `PlacedRegistry.js`) is the single source of truth for every
live `Object3D` currently in the scene, regardless of kind (model/image/gif/balloon/
startup asset). `add()` tags `object3D.userData.placedId`; `resolveRoot()` walks up
from a raycast hit to find which registered id owns it (this is how `ObjectMenu`
turns a click into "which placed thing did you click"); `tick()` is called every
frame from `main.js`'s animate loop to drive per-frame updates (currently just
animated-GIF canvas redraws); `remove()`/`clear()` dispose geometry/material/texture
and call each item's `tick.dispose()`.

### Share My World and Share My Stage, and a student's work by link

Per Rich (2026-11-28): **Share My World** (the menu, after the file pair, in the 3D app and HiFi) and
**Share My Stage** (Stages' File menu and its 🔗 Share button) make a link to the student's own work that
ANYONE can open. Rich chose "anyone with the link" (unlisted) and all three of Copy link / Facebook /
Instagram with an "ask a parent or teacher first" line, since both networks are 13+.

- **`src/share/ShareDialog.js` is the one dialog for all three apps** (DOM with its own injected styles).
  It uploads the same text Save would download (`worldPayloadText` in WorldFile.js, `toFileText` in
  Stages) plus a 1200 x 630 picture (Facebook's size), only when the student presses Create my link.
  The picture is drawn from a frame rendered in the same task (no drawing buffer is kept); a browser
  panel is DOM over the canvas, so it shows as a black rectangle in a world's picture.
- **`EdusimWorldDatabase/shared.php` + `lib/shared.php`**, at `/worlds/shared.php`, root-relative and
  same-origin from `/app/`, `/hifi/` and `/stages/`: a FOURTH SQLite file (`data/shared.sqlite`) and
  `data/shared/<id>.json|.jpg`. **`deploy.sh` excludes both from `--delete`; a new deploy path must too,
  or every shared link dies.** The id is 12 letters and digits, checked by pattern, never an address
  (the `?world=` rule). GET `?id=` is the public page (preview picture, Open button, Copy / Facebook /
  Instagram, Report), `&raw=1` the file, `&pic=1` the picture. POST JSON: `share`, `unshare` (needs
  the key the student's browser keeps in localStorage `edusim.shares`; only its sha256 is stored) and
  `report` (emailed to Inventorium Lab). `admin.php?view=shared` lists links, reported first, and
  takes one down. Pages and files say `noindex`; nothing lists them.
- **My shared links** (`/worlds/my-links.php`, per Rich, 2026-11-28) is the student's portfolio: every link
  this browser made, from all three apps, with Open, Copy link and Stop sharing (two presses). It reads the
  same localStorage list, which only works because the page is on the apps' origin, and asks the server
  only for each link's state with POST `mine` ({id, key} pairs; the opens count goes only to the key's
  holder). The share dialog links to it in a new tab, and so do both galleries' footers.
  `noindex`, and it renders no student content server-side.
- **Opening a link**: `?shared=<id>` on `/app/`, `/hifi/` or `/stages/` is stripped from the address
  first and fetched before anything is replaced. The 3D apps replace without asking, as `?world=`
  does; Stages asks if the student has work open, as `?project=` does.
- **The privacy page (`#sharing`) and the IT brief say all of this**, including that a school can block
  `/worlds/shared.php` in its filter to turn sharing off. They promised student work never reached the
  server; that promise now has this one stated exception. Change them with `lib/shared.php`.

### Opening a shared world from a link

`?world=24` on the app's own address loads world 24 straight out of the gallery — no
download, no file picker. `WorldLink.js` reads it, `main.js` acts on it during boot, and
the gallery's world page carries the button (`▶ Open this world in Edusim`).

**The parameter carries an ID, never a URL, and that is the security design.** A parameter
naming an arbitrary address turns every copy of Edusim into something that will fetch and
display whatever a link tells it to, from a url that still begins with the real app's
address — the exact shape a convincing phishing link wants. An integer resolved against a
fixed base (`WORLD_LINK_BASE`) cannot point anywhere but the gallery, so there is no
allowlist to maintain and no way to aim it elsewhere.

**The fetch must be SAME-ORIGIN, and that is a hosting fact, not a preference.** A page may
not fetch across a scheme boundary — browsers block http-from-https as mixed content and
nothing client-side gets round it. That is the entire reason the app is deployed to **`/app/`
in the gallery's own docroot** rather than to a host of its own: it is what makes
`WORLD_LINK_BASE` resolvable whatever scheme the site is on. It deliberately does not fall
back to an absolute address if the fetch fails, because that produces a mixed-content console
error that reads like a bug in this code rather than the hosting fact it is. Note this held
through the domain gaining TLS with no change at all, which is the point of a root-relative
base: it is same-origin by construction.

### The app is served from ONE place, and every link says so

`https://edusim3dweb.com/app/`. The Railway deployment it used to run on is retired; nothing
in the repo configures it and no link points at it.

`EWD_APP_URL` was the one deliberately-absolute constant in `lib/config.php`; now that the
app is a directory in the same docroot it is `'../app/'`, like `EWD_SITE_URL` and
`EWD_GUIDE_URL` beside it, and the gallery emits no absolute links at all except Google
Fonts (`smoke-test.sh` asserts exactly that). `EWD_APP_OPEN_URL` holds the same value and
is still a separate constant, because only *it* carries the same-origin requirement above —
whatever `EWD_APP_URL` is ever repointed at, that one has to stay on this host.

`docs/` is the exception that keeps an absolute `https://edusim3dweb.com/app/` (48 links
across 13 files): the same files are also published to GitHub Pages, where a relative `app/`
is a dead end. The links carry the **trailing slash** on purpose — `/app` alone is a 301, and
that is a wasted round trip on the button whose job is to start the app. **They are `https:`
for the same reason**: the server now 301s every http url to https, so an http link costs
exactly the round trip the trailing slash exists to avoid.

**THE DOMAIN HAS A CERTIFICATE NOW, and the server 301s every http url to https.** That
arrived from the host rather than from anything in this repo, and it landed on the exact trap
this section had been carrying a warning about for months, so the warning is worth keeping
alongside what actually happened.

Immersive VR is back: `navigator.xr` is secure-context-only, and measured on the live site
`window.isSecureContext` is now true and `navigator.xr` is present, so `VRView` can take the
real `immersive-vr` path instead of always falling back to side-by-side stereo.
`crypto.randomUUID` is a second secure-context API and is likewise available again — though
`src/Uuid.js` stays, because it is what stopped a *blank page at boot* on the http deployment
and nothing guarantees the next host.

**The browser panels broke, exactly as predicted, and the fix is NOT the one the old warning
named.** `WEB_BROWSER_DEFAULT_URL` was `http://edusim3dweb.com`, so once the app was served
over https every panel became mixed content — the live console said *"requested an insecure
frame 'http://edusim3dweb.com/'. This request has been blocked"* and every panel in every
world went blank. Changing the constant is necessary and **not sufficient**, because that url
is **PERSISTED**: it is baked into the `web-browser` record of twenty-odd already-published
gallery worlds, into every world file a student has downloaded, and into every copy anybody
has sent a classmate, none of which can be edited from here. The seeder has no update path
either — it dedupes on `world_sha256` and every route through it ends in an insert — so
re-exporting and re-seeding would publish a second copy of every world rather than fix one.

So the fix is `secureFrameUrl()` in `WebUrl.js`, applied where the iframe's `src` is set
rather than where the url is written. On an https page it rewrites `http:` to `https:`; on an
http page it is a no-op, so a local dev server behaves exactly as before. That repairs every
already-published world and every already-downloaded file at once, with no re-seeding. It
rewrites every http url and not merely this host's, deliberately: an http frame in an https
page is blocked outright, so there is no case where leaving it as http works, and a host with
no https answers with a connection error, which reads better than a silent blank rectangle.
`WEB_BROWSER_DEFAULT_URL` is `https:` as well, so newly written records are correct at source.

**The general lesson, which is bigger than this one url: a constant that ends up inside a
saved record is not a constant.** Changing it only affects what is written from now on. The
same is true of `DB_NAME`, of every `PROP_BUILDERS` key and of every block type — this file
says so about each of them — and the browser panel's url quietly joined that list the day the
first world was seeded.

**Two things that had to change to serve the app from a subdirectory:**

- **`vite.config.js` sets `base: './'`.** The default `'/'` writes `/assets/index-xxxx.js`
  into the built page, which is right at a root and a 404 one directory down.
- **`StartupAssets.js`'s urls are relative** (`tree/…`, not `/tree/…`). They are fetched by
  url at runtime, so a leading slash resolves against the **domain root** — which under
  `/app/` is the marketing site, where the file is not. `SurfaceTextures.js` already did
  this correctly. `fetchAsFile()` now strips a leading slash itself rather than relying on
  each call site: the first pass converted the tree urls by hand and missed the billboard,
  so the Park's welcome banner 404'd in production for weeks. **The failure is invisible in
  dev**, because `npm run dev` serves the app at an origin root where both spellings work —
  which is the whole argument for putting the guard in the one funnel they share.

  `WORLD_LINK_BASE` is the deliberate opposite: root-relative, because it points at the
  *gallery*, not at the bundle.

**The link is stripped from the address bar before the world loads** (`history.replaceState`
in `takeLinkedWorldId`). Loading replaces everything, so a link left in the url would wipe
the student's work again on every refresh — including the refresh they do to try to get
back what they just lost.

**It resets the player; Load World File does not.** There the student chose a file while
standing somewhere and moving them would be rude. A link is the opposite: they may have
arrived from another world entirely and be standing 150ft out in fog that no longer exists,
and a world file carries no spawn of its own. `player.resetTo()` with no arguments is the
app's own default spot.

**Failure leaves the existing world alone**, because the fetch and the parse both happen
*before* `loadFromRecords` wipes anything. A dead link toasts the reason and rehydrates
whatever was already saved.

**The Build & Code page leads with the ten main worlds; it does not list the rest** (per Rich, 2026-12-27; before
that it featured eight worlds, and before October every one of them, which was longer than the rest of the page).
**`#ten-worlds`** is the first band under the hero and the page's loudest: `EWD_MAIN_WORLDS`, in Rich's order, one
solid-colour card each with buttons that peek at three trail stops, and a dice that picks one. The hero's button and
the menu's Worlds link go to it. `#worlds`, the World Database chapter, keeps the panel's picture, the gallery's
`?tag=` topic links and five more favorites (Alice 40, Volcanoes 37, Butterfly 43, Solar System 12, Egypt 11). Rules:

- **The Grand Pavilion's wide card (`.ten-gate`) stands over the ten**, with its own gallery id in the link. It is not a `.tw`, so the peek buttons and the dice leave it alone.
- **If the main ten change, change this band too**: it is static HTML and nothing fails if it drifts.
- **Pictures come from `tools/ten-worlds-pictures.mjs`** into `docs/build-and-code/assets/ten/<key>_0..3.jpg`, each
  stop from its own viewpoint with the signs hidden. The folder is not called `worlds` because `deploy.sh site` skips every folder of that name.
  `data-peeks` names them, so the names must be the signs' own.
- **The card to id map is keyed by TITLE.** Never feature a world that is unpublished on production (13 Water
  Cycle, 28 A Rabbit's Den, 30 Whimsical World, as of 2026-12-27): that card is a dead link.
- **Link text names the world**, not only "Let's go!" ten times, which is what a screen reader would read out. The
  ten carry the name in a `.sr-only` span.
- **The link's `::after` covers the whole card and the peek buttons sit above it.** A test tool will refuse to click
  the picture for that reason; click by position.
- **The hunt line says "some worlds have secret doors"**, which is true of both portal worlds.

**The sitemap no longer reads these cards.** `tools/build-sitemap.mjs` used to take the
published gallery ids off the `.world-open` links; it now crawls the live gallery's paged
index, excluding My World and 1940's New York **by title**. It needs the network and stops
rather than writing a sitemap with the gallery missing. Switching it over picked up
Simon in the Land of Chalk Drawings (39) and Sunflower (42), which had been published but
never given a card, so they had been out of the sitemap all along.

**THE HOME PAGE IS THE HUB FOR EDUSIM'S THREE TOOLKITS** (rebuilt per Rich, 2026-12-09): **Wonderhalls**,
**Build & Code** and **Stages**, each with a front page of its own. **That is the order of a kid's journey**, per
Rich (get curious, build and code it, tell its story, the `#together` steps), and the hero cards, the numbered
bands, the nav and the last buttons all keep it. **Hazel the owl is Edusim's mascot and stands in
the home page's logo** (`docs/assets/hazel.svg` beside the live-text "Edusim" wordmark; `hazel-mark.svg`, her head,
is the favicon and the nav mark). She wears a different hat on each front page: a hard hat for Build & Code, a
director's beret for Stages, her scarf for the Wonderhalls (and a pilot's cap in Air and Space's 3D model).

- **The home page** (`docs/index.html`, `docs/styles.css`): the hero (Hazel, the wordmark, three numbered toolkit
  cards, `.kits`, `id="start"`), `#together` (Curiosity first: get curious, build and code it, tell its story),
  one band per toolkit (`#wonderhalls`, the page's one DARK band, in violet, then `#build-and-code` and
  `#stages`),
  `#hazel` (the mascot in every hat), `#teachers` (the research card, kept word for word), `#resources` and
  `#play`. **There is no Pop-Up World on it**, per Rich. The old page's sections live on the Build & Code page,
  and a script at the bottom forwards an old link (`#worlds`, `#learn`, `#book`, `#hifi`...) to the matching
  section there. `styles.css` is used by `index.html` alone; its first half is the front pages' shared sheet.
  `assets/edusim-social-hazel.jpg` is the social card, rendered from HTML.
- **Build & Code: `docs/build-and-code/`**, served at `/build-and-code/` and deployed with the site. It
  covers the app, HiFi, the World Database, the Model Database and the lessons. It cannot be at `/app/`,
  which IS the app. It keeps `docs/`'s rules: links to other `docs/` pages are relative, links into the apps
  are absolute with a trailing slash, and its scripts are `../assets/edusim-*.js`. It reuses `../assets/`
  pictures and has its own `assets/shots/` (the in-app World Database and Model Database panels, the Program
  panel's Blocks and Basic Beginner views). It keeps the HiFi honesty line, the HiFi gallery's ids, no world
  or model counts (the ten main worlds are a fixed list, not a count), and the worlds' title-keyed ids.
- **Stages: `docs/edusim-stages/`**, served at `/edusim-stages/` and deployed with the site (moved there from
  `Stages/site/`). See `Stages/CLAUDE.md`.
- **Wonderhalls: `WonderHalls/site/`**, served at `/wonderhalls/`, with the Natural History Museum at
  `/wonderhalls/natural-history/` and Air and Space at `/wonderhalls/air-and-space/`, all deployed by
  `./deploy.sh wonderhalls` (also part of a bare `./deploy.sh`). Each museum's PHP API, with its SQLite
  database and secret key, lives OUTSIDE the docroot in `/usr/home/richwhite/wonderhalls-api/<museum>/`, and
  the deploy rewrites each museum's `api/index.php` shim to require it there (in the repo the two shims would
  both reach the same `../../api`). See `WonderHalls/CLAUDE.md`. The home page's `#wonderhalls` band uses real
  frames from the museums (`docs/assets/wonderhalls/`), and all three front pages link to `/wonderhalls/`.
- **Every front page links home to `https://edusim3dweb.com/`** (absolute, per Rich, so it is right on the
  GitHub Pages mirror too) with a bold raspberry 🏠 pill (`a.nav-home`, the same rule appended to
  `build-and-code.css`, `stages-site.css` and `wonderhalls.css`) and a gold `foot-home` link in the footer.

**`#resources` is the one list of everything**, sorted by who is reading: Open & play, Learn
the tools, World guide cards, For teachers, The research, For schools & IT. Before it the
spatial-reasoning guides were reachable only from the footer, and the two school briefs and
the seven world guide cards were not linked from the landing page at all. **Anything new
published under `docs/` belongs in one of those six lists** (and, if it is a top-level
destination, in the footer's shorter copy). Every sub-site nav — guide, research, schools,
spatial-reasoning, privacy — carries an **All resources** link to `index.html#resources`. Its link back
to the home page ("Main site" or "Home", and "Main site" in both galleries' top bar) carries
`class="nav-home"`, which every sub-site stylesheet (`doc.css`, `guide.css`, `research.css`, both
`database.css`) draws bold in #c42d4a and a little larger than its neighbours, per Rich, so it is easy to find. It is the LAST link in the bar, just before the Open Edusim button. A new sub-page or page generator
has to carry the class too; the footer copies deliberately do not.

Card and postcard pictures come from `docs/assets/screenshots/thumbs/`: 800px copies made with
`sips -s format jpeg -s formatOptions 78 -Z 800`; regenerate a thumb whenever its source screenshot is recaptured.

**THE WEBSITE HAS A FEEDBACK POPUP, AND ONLY THE WEBSITE** (2026-11, per Rich).
`docs/assets/edusim-feedback.js`, "Help us share and improve Edusim": Facebook and LinkedIn share
buttons (plain links to each network's share page; nothing of theirs is loaded), a feedback box with
topic chips, and an email field that appears only after "I am 18 or older" is ticked. It posts to
`/worlds/feedback.php` (`EdusimWorldDatabase/lib/feedback.php`), which keeps every message in
`data/feedback.sqlite` (gitignored, and excluded from the deploy rsync, which runs with `--delete`) and
emails it to `EWD_FEEDBACK_TO`, inventoriumlab@gmail.com, from `feedback@edusim3dweb.com` with the
visitor's address in Reply-To. Teacher tools (`admin.php?view=feedback`) list and delete them, because a
web server's mail can land in spam, and `stats.php` lists them read-only under "Website feedback", over the
same 7/30/90-day range as the traffic, per Rich. **The first test never arrived**: `mail()` was called without `-f`, so
sendmail's envelope sender was the hosting account's default and did not match From, and edusim3dweb.com had
no SPF record (checked with `dig TXT`), so Gmail could not authenticate it. `mail()` now passes
`-f feedback@edusim3dweb.com`; the domain also needs an SPF TXT record naming pair's mail servers, which is a
DNS change at the host, not anything in this repo. It appears about 1.8s after the page is ready (per Rich: within two
seconds). ONLY the "Not now" button snoozes it for a month, per Rich; the x, Esc and a click outside keep
it away for the rest of the browser session only (a sessionStorage flag), and sending snoozes it for 182
days. The snooze is one localStorage date; with storage blocked it never appears by itself.

- **Every site page loads it with its own tag** (`edusim-feedback.js?v=<date>`, written by the five
  page generators too). It was first loaded BY `edusim-analytics.js`, and Rich never saw it: ad and
  tracker blockers block a file with "analytics" in its name, and a browser can reuse an old cached
  copy of that file for days, because the server sent no Cache-Control (`docs/.htaccess` now sends
  `no-cache` for html, js and css). The analytics loader stays as a fallback for a page without the tag.
  Bump `?v=` when the script changes. The snooze key is `edusim.feedback.notnow`, renamed so the
  first version's snoozes (which the x and a click outside also set) were forgotten.
- **The APP'S `index.html` AND BOTH GALLERIES load `edusim-analytics.js` too**, so the popup refuses to run under
  `/app/`, `/hifi/`, `/worlds/` and `/hifiworlds/` and on any page with the app's `#scene` canvas. The
  app asking a child for nothing is the promise in `privacy.html` and the IT brief, and Rich chose
  website-only over putting this in the app. `privacy.html` has a section saying exactly what it keeps.
- Only on edusim3dweb.com and localhost, since the GitHub Pages mirror has no `feedback.php`.
- **IT NEVER RUNS INSIDE A FRAME** (2026-12-26). The path test above was not enough: almost every world has a live
  panel by its spawn showing this site, so the popup opened inside the app anyway, share buttons included, and its
  `focus()` took the keyboard with it. **A student's arrow keys went to the popup, and they could not walk until they
  clicked the world.** Any page here that can be shown in a panel must not take focus by itself.
- The home page footer's "Share & give feedback" (`data-edusim-feedback`) opens it on purpose.

**POP-UP WORLD is the Computer Science Education Week project** (Dec 7-13, 2026, per Rich): a 45-minute
project for grades 4-6, Stages → 🌍 3D → three programmed Model Database models. Its page,
`docs/guide/pop-up-world.html`, is GENERATED by `node tools/build-popup-page.mjs` from the six example
projects in `Stages/src/templates/learning/popup.js` (which carry their `world3d`), with a student card and a
teacher plan that each print alone. **It is no longer on the home page** (per Rich, 2026-12-09, when the home
page became the three-toolkit hub; its banner, promo section, buttons and `#resources` entries went with the old
page). The guide hub and the Build & Code and Stages front pages still link it, and an old `#pop-up-world` link
to the home page is forwarded to it.
**"Hour of Code" is Code.org's registered trademark and it is now called the Hour of AI**: the site names the
week and its own project, and mentions the Hour of Code only in one factual sentence, never as our brand or
in a title (plan, section 0.1).

**The home page footer opens with an InventOrium Labs badge** (2026-11, per Rich): "Edusim is a project by the
InventOrium Labs Team: Digital tools for the curious mind", linking to `https://inventoriumlabs.com/`. It is the
first child of `.site-footer .wrap`, lifted over the hills by a negative margin, with the logo's own colours
shimmering round its border (it stops under reduced motion). The bulb, `docs/assets/inventorium-labs-bulb.jpg`, is
cut from the full-size logo in `../MainLandingPage/logo.jpeg`; the wordmark is live text, not the image.

**Every book link now opens the book's own PDF** (2026-11, per Rich), not Amazon:
`docs/assets/book/The-Official-Edusim-Tutorial-and-Projects-Book-Vol-1.pdf`, a copy of the KDP interior
file in `book/dist/` (24.7MB, no PDF tools on this machine to shrink it). **Re-copy it whenever the book
is rebuilt**, or the site serves an old edition. The paperback is still on Amazon, just not linked.
The paragraph below is the history of how the links were placed.

**The print book is sold from the page** (2026-10, per Rich): The Official Edusim Tutorial &
Projects Book, Vol. 1 (`book/`), on Amazon at `https://www.amazon.com/dp/B0HM6LRHSX` — the
plain address the `a.co/d/06dUEcGP` share link resolves to — ISBN 9798160064970. It appears
on the Build & Code page's `#lessons` and, on the home page, as the first entry in `#resources`'
"Learn the tools" and in the footer's Learn & teach column; plus a JSON-LD `Book` block in
the head. Three rules: **no price anywhere** (static HTML drifts silently, the ISBN cannot);
**the copy says the app stays free**, because a hero that says "Free" and "No ads" must not
make the book read as the price of admission; and **every picture is rendered from the book's
own sources** — `docs/assets/book/cover.jpg` is `book/src/cover.html`'s front at trim, and the
three spreads are pages 50–51, 92–93 and 28–29 of the real interior — so re-render them if
the book is revised. The Amazon listing's own title reads "Project Book", singular; the cover
and this page say "Projects".

**The seven per-world guide cards carry the same link in three places** (`docs/guide/`:
park 1, museum 2, library 3, moon 4, mars 5, dinosaur 6, voyage 7). The other five guide
pages — builder, coding, index, teachers, tutorials — are not about one world and keep the
plain `/app/` link.

**Adding it exposed a stale instruction, which is the more important half.** Every card's
"Getting there" line read `☰ Menu → Load World → <that world>`, and `MENU_WORLDS` is down to
four — so The Museum, The Library, On Mars and Fantastic Voyage were each telling a student
to find a menu entry that is not there. The button is now the route and the menu is the
alternative, phrased per world from `inMenu`. The guide hub's "How to use a world card" step
1 said the same thing generically and was corrected the same way. **Anything that changes
`MENU_WORLDS` has to come back through these eight files**, since they are static HTML with
no build step and nothing will fail if they drift.

**Twenty-two world cards, fifteen Edusim Stages cards, fifteen more tutorials and a lesson plan for each are
GENERATED** (per Rich, 2026-11-28) by `node tools/build-guide-cards.mjs` from `tools/guide-cards/` (`worlds`, `stages`,
`tutorials`, `extra`). It writes `docs/guide/<slug>.html` and `stage-<slug>.html`, and the regions between
`<!-- BEGIN generated:NAME -->` markers in `guide/index.html`, `tutorials.html` and `teachers.html`; the rest of those pages
is hand-written. A world card's quick starts are READ from the world's own boards in
`EdusimWorldDatabase/seed/worlds/<key>.json`, so re-run it after a world's boards change. Every block sequence is compiled
as Basic Beginner (the card prints the typed version), every Stages script by the Stages Text view's parser, and model and
project ids are looked up: a failure stops the build. Every new card and tutorial carries a `path` (building, blocks,
typing) tying it to one of the home page's three "Pick a path" tracks, which link to the hub's `#path-<name>` lists.
`node tools/guide-world-shots.mjs` (dev server on 5199) photographs a world's arrival and its first two boards into
`docs/guide/shots/<slug>_1..3.jpg`: look at them, and write the captions in `worlds.mjs`. **The object menu has had no
Size or Move rows since August** (resizing and moving are blocks now), so no card may tell a student to use them.

**A link on a printable page needs the address written out.** These cards have a Print
button, and `@media print` hides `.gfoot` — which is where the typed url lived — so a
printed card would have named no way into the world at all. `.print-only` carries
`edusim3dweb.com/app/?world=<id>` and `.gbtn-world` is hidden, since on paper the button is
just a dead amber lozenge.

`.gbtn-world` **floats** rather than sitting inline-block: these sentences run to three or
four lines, and an inline-block button on the first one drags that line's height with it
and leaves a visible gap above the rest. `.howto-warn` therefore needs `clear: both`.

### The Research Library (`docs/research/`), and the research-based claim

Five static pages (index / evidence / brain / classroom / sources) rebuilt from a cited
research synthesis on spatial reasoning and 3D virtual worlds, in the site's own theme.
The landing page carries the claim in three places — the `.hero-research` pill, the
`Research` nav link, and the `.research-card` that leads the teachers section (whose h2 is
**"Made for Learning"**, per Rich, 2026-08-23) — and every one of them is a LINK into this
library, because the claim is substantiated there, not asserted on the landing page.

- **`research.css` COPIES the design tokens from `styles.css`, never links them** — the
  same deliberate choice `database.css` made. Change brand tokens in both.
- **The charts are pure CSS bars, not a chart library.** The site's only external asset
  is Google Fonts, and that stays true here; the numbers are real measured effect sizes,
  so styled divs at true scale are both cheaper and more honest than a canvas chart.
- **The honesty framing is load-bearing.** The library says plainly that the studies
  tested 3D learning environments and spatial training as a category, not Edusim itself.
  School audiences respect that line; erasing it would damage the very credibility the
  section exists to build. The invented-precision figures from the source dashboard (a
  "100% gap closure", fabricated PFC-load percentages) were deliberately NOT carried
  over — only claims the underlying report actually cites appear, and the equity finding
  is stated qualitatively.
- **No hard world-counts in research copy.** The gallery grows; the library says "more
  than thirty" where the landing page's own counts say 33. Anything stating an exact
  count joins the list of static HTML that drifts silently.
- Sources on ResearchGate link the **bare publication id** (`/publication/NNNN`), which
  redirects to the slugged URL — hand-reconstructed slugs from the PDF's line-wrapped
  works-cited list are how a reference page fills up with 404s.

### Two independent persistence systems — don't conflate them

**`config.js`'s `DB_NAME` is still `'3dcoder-world'` and must stay that way.** The project
was renamed to Edusim everywhere a person can see it — the tab title, the world-file
downloads, the error messages — but that string is the IndexedDB database every student's
saved work lives in. Renaming it migrates nothing; it silently opens a new empty database
and every world anyone has built disappears. The same goes for the `startup-*` and
`preset-prop` record kinds and the prop-builder keys: they are persisted, not cosmetic.

- **`WorldStore`** (`WorldStore.js`) — automatic, silent, IndexedDB-backed. Every
  placement or edit calls `onPlaced`/`persistTransform` → `worldStore.saveObject()`.
  `rehydrateAll()` runs once at boot.
- **`WorldFile`** (`WorldFile.js`) — explicit, user-triggered, portable `.json`
  export/import, reached from the menu's **Save World** / **Load World File**.
  Base64-encodes any Blob file data for JSON transport.
  `WorldStore.loadFromRecords()` wipes the live world + IndexedDB and rehydrates +
  re-persists from a given record set — this is what Load World File ultimately calls.
  Keep both halves in the menu: export alone gives a student no way to open what a
  classmate sent them, and import alone gives them no way to send their own.

Both funnel through the same `record.kind` dispatch in `WorldStore.rehydrateOne()`:
`'gltf' | 'obj' | 'image' | 'gif' | 'balloon' | 'light-orb' | 'web-browser' |
'preset-prop' | 'primitive' | 'built-model' | 'world-theme' | 'startup-library' |
'startup-tree' | 'startup-billboard'`. gltf/obj/image/gif/balloon all carry
`files: [{name, type, data: Blob}]` (balloon's file is the painted canvas as
a PNG — geometry is *regenerated* via `BalloonInflator.inflateFromCanvas()`, never
stored); `light-orb`, `web-browser`, `preset-prop`, `world-theme`, and the three
`startup-*` kinds carry no `files` at all — a `light-orb` record is just
`{ color, transform }`, a `web-browser` record is `{ url, transform }`, and a
`preset-prop` record is `{ prop, options, transform }`, since
`LightOrb.createLightOrb(color)`, `WebBrowserManager.createPanel(record, worldStore)`
and `props/index.js`'s `buildProp(name, options)` all rebuild everything procedurally
every time, same philosophy as the balloon regenerating its geometry instead of
storing it. Create Model's `primitive`/`built-model` sit in between: they rebuild their
geometry from named parameters like the above, and carry `files` **only** when the student
has applied an uploaded image to a surface.

A `catalog-model` record (`{ model, connections, transform, program?, programIdle?,
homeFromRecord? }`) is the Model Database's kind and joins this dispatch; see that section.

`loadFromRecords()` settles the theme up front from
`records.find(r => r.kind === 'world-theme')?.theme || DEFAULT_THEME` **before**
rehydrating anything, so a world file with no theme of its own resets a leftover moon
sky back to daylight instead of inheriting it.

### The main ten, the trail, and one file per world (2026-12-26, per Rich)

Rich asked for ten worlds rebuilt at higher fidelity and every other world made easier to get round, using Model
Database models where the database has the thing. **The ten, always first and in this order in both World
Databases** (`EWD_MAIN_WORLDS` in each gallery's `lib/helpers.php`; `catalog.php` sends the rank as `main`): The Park,
Dinosaur Island, On Mars, The Moon, The Library, The Museum, Under the Sea, Fantastic Voyage, A Bug's Life, Robot
Challenge World. Under the Sea is therefore no longer secret; 1940's New York still is.

**THE PER-WORLD SECTIONS BELOW WERE WRITTEN BEFORE THIS.** Their lessons hold. Their positions, record counts and
"measured" lines do not: run `check-worlds` for today's numbers.

- **A world is `src/worlds/<key>.js`**, a function returning `{ theme, spawn, items, trail }`, written with the helpers in
  `src/worlds/kit.js` (`prop`, `model`, `block`, `orb`, `facing`, `activity`, `browserStation`). `WorldPresets.js` only keeps the
  table and turns items into records. `model(id, x, z)` stands a Model Database model in a world as an ordinary
  `catalog-model` record; it carries the card's own three-quarter turn, so pass `square: true` against a wall. The big
  new props are in folders (`src/props/park/`, `dino/`, `space/`, `halls/`, `sea/`, `body/`, `bugs/`, `robots/`), with shared masonry,
  foliage and cut-bank kits beside them.
- **THE TRAIL is how a student gets round.** Every world but My World and Turkle Street has five to nine numbered stops:
  a painted map board at the arrival (usually on the left, the welcome stage opposite), a signpost at each stop, a path, and **Back / Map / Next in the middle
  of the menu bar** (`src/trail/Trail.js`). Next carries the student along the path, never through a wall. It is three
  props (`trail-map`, `trail-stop`, `trail-path`), so it saves, exports, shares and runs in HiFi with no other code.
  A layout gives `trail.stops` with `{ title, at, view: [x, z, lookX, lookZ, lookY?] }` and `expandTrail()` does the rest,
  including keeping the welcome stage clear of the map. Two stops closer than 13ft are told apart by index, not by distance.
- **A WORLD ALREADY SAVED KEEPS ITS OLD GROUND.** Eighteen themes' terrain changed. A theme record now carries
  `ground: 2` (`GROUND_NOW`), and one without it gets `<theme>-first`, the old numbers in `src/OldGround.js`; otherwise
  every tree in a downloaded world would hang over or sink into new hills. **Change any theme's terrain again and
  that table needs a third entry**, and HiFi's theme overrides are looked up with `-first` stripped.
- **PROPS THAT MOVE BY THEMSELVES** use `userData.tick` on inner groups, never the root, and honour `reducedMotion()`:
  birds, fish, butterflies, a rover on its circuit, the heart. Never set `visible` or cull inside a tick.

**Tools** (all want the dev server; `APP_URL=` points them elsewhere, and any of them can run in several processes on
different worlds at once): `check-worlds.mjs <keys|all>` walks Next all the way round each world, tests that every stop can
see what it names, and holds the draw cost (faults at 950 calls or 1.6M triangles drawn). `check-trail.mjs` drives the
control itself. `world-sheet.mjs <key> [--stops]` and `world-sheet-hifi.mjs` make contact sheets: LOOK at them.
`world-pictures.mjs [--hifi]` retakes the gallery pictures (`PHOTO` holds hand-picked cameras). `check-winding.mjs [--where]`
lists solids that face inwards.

**After changing a layout**: `check-worlds`, export both seeds (`export-preset-world.mjs`, `--hifi` for the second gallery), then
`world-pictures`, `Stages/tools/build-intros.mjs` (an intro shows the world's picture), `guide-world-shots`, `build-guide-cards`
and `build-stats-vocab`, and read what the gallery description, guide card and lesson card SAY about it. **Do not retake a lesson card's own
`_2`/`_3` photos with `guide-world-shots`** (atomhall, halloflight, microbitlab, midway, smallchange, standonearth): those were posed
by hand. **Going live: `./deploy.sh site` must FINISH before the main gallery's `seed-presets.php` runs on the server**, because that
gallery reads its pictures from the site's `assets/screenshots/`. Run together, worlds keep their old picture (2026-12-27); `--force`
puts that right in place, since it finds each world by its slug. A layout that throws
stops the whole app at import, so load it in node first.

What the rebuild taught, beyond the per-world notes:

- **LoftKit's `tube`, `sweepProfile` and `revolve` were wound inwards** (stems and pipes lit from the wrong side, which reads as
  dark and muddy, not as missing). Fixed at the source: tubes and sweeps by their index order, a closed `revolve` by
  measuring (`faceOut`). **An OPEN `revolve` profile still faces by its direction**, because a ceiling is one. Do not flip
  a LoftKit tube locally any more: that turns it inside out again. `check-winding` was the way it was found, and what it
  still lists is rooms, backdrops, cut faces and floors, which are meant to face in, or slivers.
- **A ground photo never appeared the first time a world was opened.** three allocates immutable storage for the
  1 x 1 stand-in, so the swap failed silently. `SurfaceTextures` now disposes the texture before swapping the picture in.
- **The shadow pass was the budget.** Almost every world over the limit came back under it by turning `castShadow` off for
  things whose shadow falls where nobody looks: interiors, backdrops, ground cover.
- **`block('repeat')` takes `count`, and a wrong parameter name is ignored without a word.** `glide` defaults to smooth.
  Run an activity's program for thirty seconds and look where the thing ends up; several drove through a wall.
- Indoor paint and partitions need a little emissive, or a room with a roof is brown. A `tutorial-board`'s steps are
  `{ lead, text }`. Noise that wraps round a closed shape has to be periodic, or there is a seam up the back.
- **HiFi**: point lights cost it more, so `ThreeBridge.lampIntensity` flattens above 2, which stopped lit rooms washing out.
  A native HiFi model is keyed by prop name, so a rebuilt prop whose native is worse has to leave `native.js`.

### The Grand Pavilion, and portals a student walks through (2026-12-27, per Rich)

**A first visit starts here** (`BOOT_WORLD = 'pavilion'`, in BOTH `src/config.js` and `HiFi/src/config.js`): an old world's fair.
Hazel stands under a glass dome with ten portals round her, one for each main world in Rich's order. An eleventh opens the World
Database, and one on the avenue goes to My World. Eight booths outside each show one thing the app does. Anyone with a saved world still
opens on their own. Layout `src/worlds/pavilion.js`, props `src/props/pavilion/` (`plan.js` holds the hall's measurements).

- **A portal is one prop, `walk-portal`** (`{ world, title, subtitle, picture, accent, number, from }`), and **`src/portals/Portals.js` is
  the one place that reads them**, in both editions. It tests the student crossing the doorway's plane and ignores jumps over 6ft and
  every camera rig but Fly, so the trail's Next never falls through one. A click walks the student in. It is a different thing from the
  older `world-portal` billboards, which are clicked and stay as they are.
- **Coming back arrives at the door you left by**: `loadPresetWorld(name, { from })` and `doorwaySpawn()`.
- **It asks first when `worldStore.hasChanges`** (`menu.askLeave`), because building a world replaces the one there and there is no undo.
- **The way back in the ten worlds and My World is added by `buildPresetWorldRecords`** (`HUB_SPOKES` in `WorldPresets.js`), 17ft behind
  the arrival, so turning round finds it. A layout can say `home: [x, z]` instead (the museum has a hedge there, the robots an arch).
  A copy of a world saved before this has no portal back.
- **`@worlds` as a portal's `world` opens the World Database** and goes nowhere.
- **Portal pictures**: `node tools/portal-pictures.mjs` writes `public/portals/` and HiFi's copy. Retake one when its world's arrival changes.
- **The Little Theatre is a real game**: kit.js's `stage()` places an official Stages project exported to `public/intros/theatre...json`
  by `build-intros.mjs --project catch=theatre`.
- **Over twelve stops, the trail map draws numbers only and lists the names beside them** (`many` in `TrailMap.js`, `.tm-many`).
- `noShadow` on a record turns its shadow casting off (`WorldStore.addAndRun`). It is how 190 records stay in budget: the shadow pass was
  the cost, and so was one world-globe model that took over two seconds to build.
- **`EWD_MAIN_WORLDS` in both galleries now starts with `the-grand-pavilion`**, so `main` is 1 for it and 2 to 11 for the ten.

**Checking it**: `node tools/check-portals.mjs [keys|extras]` walks into every portal and back with the real arrow keys (`APP_URL=` for HiFi;
run several with different worlds). **Measured on the development Mac**: 802 calls / 1.36M drawn at the arrival, 300 to 500 calls
elsewhere, 2 point lights, 65.5 KB world file. With the processor slowed four times, a first visit took 14.3s to be usable against 11.5s for
The Park. **NOT YET TRIED ON AN i5/i7 CHROMEBOOK OR A REAL TABLET.** The print book still says the app opens in The Park.

### Prebuilt worlds: Park / Museum / Library / Moon / Mars / Dinosaur Island / Fantastic Voyage / the curriculum set / My World / (New York, Under the Sea)

**THE MENU IS A BAR OF PICTURE BUTTONS ACROSS THE TOP** (`Menu.js` + `menu.css` + `MenuIcons.js`; designed and
approved by Rich, 2026-12-26, live the same day): **Help, Worlds, Models, Build, Look** on the left and **Save,
Share, More** on the right. It replaced a ☰ panel of eleven text rows, two of which opened submenus. Hazel is the
Help button. Build, Look and More open a **tray** (`#menu-build`, `#menu-look`, `#menu-more`); the rest act at once.

- **Build**: the four shapes, then Draw, Light, My file, Web page, YouTube, then **2D Stage** (Edusim Stages in a
  new tab, so the world stays open). **Look**: Photo, Fly, VR, Ant / Me / Giant, the Time of day slider. **More**:
  Open a saved world, Settings, Hide the buttons, Clear this world (on phones Help moves in here).
- **`data-menu="<id>"` is the hook** on every button, and the check tools and the book's capture script use it. Do
  not find a button by its words. `menu.open(id | null)`, `menu.close()`; there is no `setCollapsed`.
- **One tray at a time, and it closes when something else opens.** Ant / Me / Giant and the slider leave it open,
  because a student tries them one after another.
- **The red dot on Save is `WorldStore.hasChanges`**, pushed through `worldStore.onChanged`.
- **Clear this world asks first** and offers to save, because there is no undo. In VR, where a DOM card cannot be
  seen, `VRMenu` makes it two steps instead.
- **`#menu` and `#touch-nav` keep their ids**: photo mode, VR, the studio, the inspect room, HiFi's `?ui=0` and half
  a dozen tools hide the app's chrome through them.
- **Fredoka is served from `src/fonts/`**, not from Google, so the bar needs no outside request.
- **HiFi runs these same files.** Its corner chip moves up over the look control on a touch screen.

**THE OLD NAMES ARE INSIDE SAVED WORLDS, SO THEY ARE TRANSLATED WHEN DRAWN** (`src/MenuWords.js`, called once in
`buildProp()`). A board's text is persisted in every published world, every downloaded file and every seed, and
"Menu ▸ Create Model" would send a student looking for a button that is gone. It is `secureFrameUrl()`'s answer
again: the record is never changed, only what is drawn. The galleries do the same for two descriptions
(`ewd_menu_words()`), and `build-guide-cards.mjs` prints a seed's boards through it. **If a button is renamed, add
to that table**, and re-run the page generators.

**Checking it**: `node tools/check-menu.mjs [part]` (touch, laptop, looking, clearing, fit, corners, stage, shots;
`HIFI=1` with HiFi's `APP_URL`). The parts are independent, so run them side by side. Checked in headless Chrome
with simulated touch. **NOT YET TRIED ON A REAL TABLET OR CHROMEBOOK.**

**THERE IS NO LOAD WORLD DROPDOWN.** It used to hold a short allowlist of four presets
(`MENU_WORLDS` in `WorldPresets.js`, folded together with the `hidden` flag by
`isMenuWorld()` so the DOM menu and `VRMenu` could never drift apart) with the Save/Load
file pair underneath. Both the list and the predicate are gone.

The reason is arithmetic: the gallery holds more than forty worlds, every one openable by a
`?world=` link, against the four a dropdown could reasonably show. The World Database panel is
a better answer than any list.

**What this costs, stated because it is easy to rediscover as a bug: `BOOT_WORLD` has no button
of its own.** A first visit still builds it and a refresh still restores whatever the
student did to it, but "give me a fresh one" now means finding The Grand Pavilion in the World Database.

**`loadPreset` stays wired up regardless, and must.** World portals call it — the billboard
behind the Library into 1940's New York, the one behind the Park's nature centre into Under
the Sea — and so does the `?world=` link path in `main.js`. Only the *menu* stopped calling
it. `VRView`'s `preset:` dispatch branch is now unreachable and is deliberately left in
place: re-adding preset rows to `VRMenu` should work rather than silently do nothing.

**`hidden: true` survives on the two portal worlds as documentation**, and `catalog.php` keeps
the same fact by slug for 1940's New York, which has no door except a billboard inside another world, so the
panel does not list it. Under the Sea keeps its billboard and is listed too. See the World Database section.

**Save and Open a saved world both have to be there**: a student who can only open a file can receive someone
else's world but never send their own.

**`VRMenu` carries the file pair and both databases**, all `leavesVR`, since all four need the flat
screen.

**2D Stage is the only way out of the app from the bar**, and it opens a new tab. The database panel's own links are
`noopener,noreferrer`, because a page opened without it can reach back through `window.opener`
and navigate the app out from under the student. Those are top-level navigations, so the
mixed-content limitation on `WEB_BROWSER_DEFAULT_URL` (an `http:` iframe in an `https:` page)
does not apply to them, and it is also why every `https://edusim3dweb.com/app/` link in `docs/`
is fine on the **https** GitHub Pages mirror.

**The Park was the boot world until 2026-12-27; the Grand Pavilion is now** (`config.js`'s `BOOT_WORLD`). A first visit — or any
visit where `rehydrateAll()` comes back with an empty registry — builds it via the same
`loadPresetWorld()` helper the menu uses. It then persists like any other world, so a
plain page refresh restores whatever the student actually did to it rather than
resetting their work; The Park in the World Database is the deliberate way back to a fresh copy.
This replaced `placeStartupAssets()`, which no longer exists — `StartupAssets.js` is now
just the three loaders, and the Park places two of those assets as records (the maple as
specimen trees, the Edusim image as the welcome banner).

**The Park no longer uses `startup-library` at all.** The downloaded little-library
`.obj` stood in as the nature centre and was the wrong object for the job twice over: it
is a street-corner book box, so blown up to a 12ft ridge it read as a garden shed with a
glass front rather than a building anyone could enter, and because these assets are
sized by *height*, that 12ft gave it a ~36ft-square footprint it did not visually earn.
`ParkProps.natureCentre()` replaces it — long, low, deep-eaved, with a porch that reads
as an entrance from across the lawn — and drops one fetch from every load of this world.
The loader and the `startup-library` record kind both stay: worlds saved before this
still carry those records, and `WorldStore` must keep rehydrating them.

Two things that building caught, both general:

- **A window has to sit on the OUTER face of a wall.** These buildings have no interior —
  the walls are solid boxes — so a pane placed at the instinctive "inner face"
  (`width / 2 - wall`) is sealed inside the timber and can never be seen from anywhere a
  student can stand. Only the doorway is different, because it is a real opening.
- **Glazing a whole door opening as one sheet is always wrong.** A 7ft × 7ft pane of lit
  glass has no features, so it reads as a blank illuminated board, not a way in. What
  makes it a door is the divisions — a dark reveal behind it, a transom, a centre
  mullion, rails at handle height — and the glass has to be dimmer than instinct says,
  since it sits in permanent shade under the porch.

A preset world is *just a list of records* — the same record shape IndexedDB and a
world file already hold — handed to the existing `WorldStore.loadFromRecords()`. So
presets need no loading path of their own, and once loaded every object in them is
clickable, resizable, movable, **programmable** and saveable like anything else the
user placed. Nothing stores geometry or image bytes.

**Every world except My World puts a live web browser panel by its spawn point**,
via `WorldPresets.browserStation()`. It emits **two** records, not one: the panel (a
`web-browser`, carrying nothing but its URL) and a `browser-kiosk` prop under it. They
stay separate objects deliberately — a browser panel is one bezel mesh that the whole
Size/Move/Program and persistence machinery already understands, and folding scenery into
it would mean every one of those paths growing a special case for this one kind. The
price is that resizing the panel does not resize its stand, which is the right trade.
Two placement details:

- `rotY` is `atan2(dx, dz)`, not `atan2(dz, dx)` — a plain `Object3D`'s **+Z** is its
  facing direction, and the bezel's `PlaneGeometry` is authored in XY looking down +Z.
- Each station sits about **10ft ahead of the spawn and 8ft to one side**, ~39° off the
  arrival sightline. The first pass used ~11ft to the side and 3ft ahead, which is 75°
  off — outside the frame on any screen, so a student arrived with the panel behind their
  shoulder. Note the camera's `fov: 70` is **vertical**; a 16:9 screen actually sees about
  51° either side, which is what makes 39° comfortable rather than marginal.

**My World is the deliberate exception to almost everything above.** No buildings, no
placards, no activity boards and no browser station: it exists so Create Model has
somewhere with an empty horizon, and every one of those would be an obstacle to walk round
while building. (Its `PRESET_WORLDS` **key is still `empty`** — that string is persisted,
since a world portal carries a target world name in its options and it is what
`buildPresetWorldRecords` is called with, so only the label changed.) It runs the
`default` theme — the one whose numbers are exactly the old pre-theme constants — and
holds five of the Park's own trees. They are not
decoration either: a genuinely featureless plane has no landmarks, so walking any distance
across it stops registering as movement, and nothing else gives the ground a sense of
scale. Their positions are randomised with `Math.random()` at **build** time and then baked
into records, which is why that is safe here and is not safe inside a prop builder — a
fresh load gives a different field, a reload of a saved one gives back exactly the field
the student left. The bearings are an even sweep with jitter rather than five free
draws: independent bearings leave a 3% chance of all five landing behind the student, who
then arrives facing the emptiest possible view of an already empty world.

**The three boards are the one thing standing in it, and they are grouped at the far side
of the working area for exactly the reason above.** An empty field tells a student who has
just arrived nothing about what to do with it, and the two tutorials that turn it into a
workshop were only ever on a website they had to leave the app to read. So My World now
carries a `welcome-board` saying what the place is for, flanked by two `tutorial-board`s —
build a rocket, then program it — at `x = ±15, z = -6`, all facing the spawn.

Three numbers decide that placement, and every one of them is a rule this project has hit
before:

- **Everything from the spawn to about `z = 0` stays clear**, because a fresh construction
  piece lands `PRIMITIVE_SPAWN_DISTANCE` (10ft) ahead and spirals out from there. Boards
  inside that are things to walk round while building, which is the one thing this world
  exists not to have.
- **The outer two sit ~31° off the arrival sightline**, not more. `fov: 70` is *vertical*,
  so a 16:9 screen sees about 51° either side — the same arithmetic that governs where a
  browser station goes.
- **The boards are 10 × 8ft, bigger than an activity board's 6.4 × 5.5, and the copy is
  cut to match.** Type size follows from board size, and `tutorialBoard` auto-fits its
  steps into whatever room the title left (as `cardTexture` does). Feed it a web page's
  worth of prose and the fit drops to a size nobody can read from anywhere — the first
  pass did exactly that, and the fix was to cut the words, not to enlarge the sign.

`tutorialBoard` draws its **block chips before its numbered steps**: a coding card reads
"here is the stack, now go and change it". The chips come from `CATEGORIES` in
`BlockDefs.js`, the same import trick `activityBoard` uses, so the orange `forever` painted
on the board is the orange `forever` the student then drags. `welcomeBoard` exists because
`standingSign` is built around one line plus a subtitle — give it three and the third falls
off the bottom of its own canvas, since it sizes type off the panel height and starts at a
fixed fraction of it. `welcomeBoard` measures its whole block of text and centres it, and
its face is **dark** where the two cards are cream: in an open field the only things to see
are green ground and blue sky, so a third cream rectangle in the row would read as one more
of the same.

`buildPresetWorldRecords(name, { groundHeightAt })` (`WorldPresets.js`) **applies the
theme first, then reads each object's Y off the freshly reshaped terrain.** That order
is load-bearing: doing it the other way grounds every object to the *previous* world's
hills. `main.js`'s `onLoadPresetClick` then calls `player.resetTo(spawn)` — without it
a student who walked 100ft away reappears inside a wall when the world under them is
replaced.

**Everything is generated in code** — `PropKit.js` (shared helpers) plus `src/props/`
(`CommonProps` / `ParkProps` / `MuseumProps` / `LibraryProps` / `MoonProps` /
`MarsProps` / `DinoProps` / `BodyProps` / `CityProps` / `SeaProps` / `Earth`), with `props/index.js`'s
`PROP_BUILDERS` as the name→builder table. **Those keys are
persisted**, so renaming one silently breaks every already-saved world using it; add a
new key instead. `buildProp()` throws on an unknown name rather than silently dropping
the object, so a typo in a layout surfaces immediately instead of leaving a hole.

House rules every builder follows (also stated at the top of `PropKit.js`):

- Authored directly in **feet at scale 1** — these are not user imports, so they never
  go through `ModelLoader.scaleToHeight()`. Sizes are real: the LRV is 10.2ft long, the
  LM ~20ft tall, a bookshelf 7ft, a bench seat 1.5ft.
- A builder returns a `Group` whose **origin is its base centre**, so a layout can place
  it with `position.set(x, groundHeightAt(x, z), z)` and nothing else. Anything that
  deliberately floats (Earth in the moon sky, wall-hung paintings) takes an explicit
  `y`/`absoluteY` in the layout instead of breaking the rule.
- **Materials and textures are built fresh per call, never shared between builders.**
  `PlacedRegistry.disposeObject3D()` disposes a removed object's materials/maps
  outright, so a material shared across two registry roots gets destroyed out from
  under the survivor.
- Randomness goes through `seededRandom()`, never `Math.random()` — a world rebuilt
  from its records must look identical to the one the student first saw, not reshuffle
  every bookshelf and boulder field on each rehydrate.
- Surfaces get their texture from `PropKit.relief(kind, { seed, repeat, strength })`,
  spread into a material's params (`bark` / `wood` / `stone` / `metal` / `soil` /
  `weave` / `hide`). `hide` is the odd one out and the newest: it is a wrapped CELL pattern
  rather than noise -- a mosaic of tubercles with a crease between each pair, which is what
  reptile skin actually is. `soil` was standing in for it and reads as grit, because clumped
  noise has no characteristic size and skin does.

`relief()` exists because every prop here is built from smooth analytic solids, and a
smooth solid under a single sun reads as plastic whatever colour it is painted. It
returns a small tileable greyscale height field wired in as a **`bumpMap`** — and it has
to be a bumpMap, not a colour map, for two reasons. First, nearly every prop is a merged
**vertex-coloured** mesh, and a material carrying both a `map` and `vertexColors`
multiplies the two — the exact mistake that turned the bear dens' facade near-black. A
bump map does not touch colour, so it composes safely with vertex colours, with a real
map, or with a flat colour. Second, getting the same relief out of triangles would
multiply the vertex count of every object in every world.

Four things to know about it:

- **A fresh texture per call, never a cached shared one.** `disposeObject3D()` disposes a
  removed object's `bumpMap` outright, so one cached tile handed to two props is
  destroyed out from under whichever survives. That is why the tile is only 96px square.
- **`NoColorSpace`, not the sRGB `canvasTexture()` sets.** A bump map is data, not
  colour; the sRGB decode would silently reshape every height in it.
- **The patterns are anisotropic on purpose.** A material's character is mostly *which
  direction its detail runs* — bark stretches the noise vertically into fibres, brushed
  metal stretches it the other way, and only stone is left isotropic.
- **It fakes lighting, not silhouette.** It vanishes at grazing angles and never
  self-shadows, so it is right for grain and weathering and wrong for anything whose
  outline should visibly change.

Where a prop *already* has a colour map whose light and dark **are** its relief — the
Park's puddingstone and pond ripples, the Library's wood — that same texture is passed as
`bumpMap` as well rather than generating a second one. A texture's `dispose()` is
idempotent, so pointing two material slots at one texture is safe.

`mergeColored()`/`mergedMesh()` collapse many small solids into one vertex-colored
geometry (a 30-book shelf, a 40-part wire wheel, a whole arcaded wall) so the scene
stays at a few hundred draw calls. **Merging is not optional polish, and the i5/i7 target
does not soften this** — every mesh is drawn twice (main pass + the sun's shadow map), and
draw-call overhead is CPU and driver cost that a bigger triangle budget does nothing to
pay off. Anything the layouts place *many* of must be one mesh. Trees, benches and info placards were each originally 6–15 meshes;
merging them took the Park from ~1430 draw calls to ~1125. Three traps:

- **`mergeGeometries()` refuses a mix of indexed and non-indexed inputs**, and three.js
  is inconsistent about which it returns (Box/Cylinder/Sphere/Torus are indexed;
  `IcosahedronGeometry` and anything else from `PolyhedronGeometry` is not).
  `mergeColored()` drops everything to non-indexed when the batch is mixed rather than
  making every caller remember that.
- **A material with BOTH a `map` and `vertexColors` multiplies the two.** Tinting the
  vertices to the same colour the map already is squares it: the bear dens' facade came
  out near black that way. Where both are used, the vertex colours must be near-white
  brightness variation and the map supplies the colour.
- **Never jitter a non-indexed geometry per vertex index.** Each triangle owns its own
  copy of every corner, so per-index randomness moves the copies apart and the surface
  tears into loose overlapping shards — which is exactly how the puddingstone outcrops
  and the moon's boulders first looked. `PropKit.roughenSphere()` displaces by a smooth
  function of *direction* instead, so every copy of a shared corner moves identically.

**Arch geometry, in three places** (the bear dens, the park's bridge, the library's
arcaded walls): a voussoir rotated by `angle - 90°` only lies flush if the ring is a
true **circle** — give the arch an independent `rise` and the blocks splay outward like
a starburst. And the pier width between two arched openings is fixed at
`bay - 2 × archRadius`; padding the piers "so they overlap" narrows every opening while
the ring keeps its radius, leaving voussoirs apparently floating in the wall.

**Interior lighting is a shadow-map problem, not a materials problem.** three.js has no
light transmission through translucent materials, so the *only* thing deciding whether
sun reaches an interior floor is whether something above it casts a shadow. Anything
with `castShadow = false` lets the sun straight through — that's how both the museum's
skylight and the library's glazed lantern roof work. Two traps this hit in practice:

1. **A "cornice" or "roof" that is one solid box spanning the footprint caps the whole
   building.** It's invisible from inside (you're looking at the roof above it) but it
   silently cancels every bit of glazing above it. `libraryHall()` builds its cornice as
   a *ring* of four strips for exactly this reason.
2. **The glazed opening has to be generous.** Sun arrives at an angle, so a beam lands
   roughly `(height above floor) / tan(elevation)` further along — 12ft+ for a 22ft
   drop. A modest central skylight therefore throws its one patch of daylight against a
   wall and leaves the room dark. The library additionally uses a deliberately steep
   `sunPosition`, since it's the only preset with a roofed interior.

Light orbs are used as the in-world fill lighting (that's the app's own mechanism), but
`ORB_LIGHT_INTENSITY`/`ORB_LIGHT_DISTANCE` give a `decay: 2` falloff that is nearly
spent at ~12ft — hang them around 9ft indoors, not up at the ceiling, or the floor sits
at the edge of the cone. On the moon they're kept low (5–6ft) and close to hardware:
against a black sky a high orb reads as a floating ball rather than as a lamp.

The Mars dome's glazing works the same way (`castShadow = false` on the shell, the ribs
and the apex hub), but its **floor is at ground level**, unlike the museum's and the
library's raised ones. `PlayerController` walks on the terrain mesh, never on props, so
a raised interior floor puts the student's eyes below the deck they appear to be
standing on — tolerable in a gallery you look across, obvious in a room you walk into.
Mars therefore has no `MARS_FLOOR` constant: everything indoors is placed at `y = 0`.

**A big flat surface facing away from the sun is a black silhouette, not a dark
surface.** This bit three separate props in the Mars world and is worth recognising
early, because no amount of picking a lighter `color` fixes it:

- The airlock's swung-open hatch leaf — a 7ft disc has one face permanently unlit at
  every hinge angle, so it read as a black slab parked in the doorway. Deleted; the
  collar ring says "hatch" on its own.
- The relay dish — three compounding mistakes: too deep a cap (a 67° sweep is a bowl,
  and its convex back reads as a solid ball on a stick), the *north* cap (which opens
  downward, aiming the concave side at the ground), and raked so the approach saw the
  back. It now uses a shallow **south** cap tipped toward the walk-up. Note that a cap
  is authored around the sphere's pole, so the sphere centre must be offset by exactly
  the radius to put the bowl's vertex on the mount — otherwise the dish floats several
  feet clear of the mast it is bolted to.
- The life-support cabinet — an 8×7ft slab at `metalness: 0.7` has almost no diffuse
  response and, indoors under orb light, renders as a hole in the room.

Two more shape/texture traps from the same world:

- **A smoothly curved, zero-thickness surface is the worst case for shadow-map acne.**
  The dome's ring wall and airlock tube showed wavy bands right across them inside and
  out; both set `receiveShadow = false`, which costs nothing since neither has any
  thickness to shadow itself with.
- **`CircleGeometry` laid down by a −90° X rotation flips its texture's handedness** —
  the dome floor's "MUSTER" marking has to be drawn mirrored to read correctly underfoot.
- **Painted rectangles do not survive being wrapped on a cylinder.** The dust devil's
  first texture was random `fillRect` streaks; on a 40ft column they read as literal
  floating panels over the landscape. Soft-edged ellipses filled with a gradient that
  fades at both ends, plus a vertical fade over the whole sheet, is what makes it dust.
- **A shield volcano needs `baseRadius` several times its `height`.** Built to the
  proportions of a hill, `distantMountain()` came out as a sharp dark cone — the one
  silhouette Mars does not have.

`moonCrater()` and `moonRocks()` take `rimColor`/`floorColor` and `colors` options
because the Mars world reuses them: an impact is the same physics on both worlds and
only the mineral colour differs. The defaults are the original lunar greys, so every
already-saved moon world is untouched. `dustDevil()` gained `color`/`tint` for the same
reason — Dinosaur Island uses it as a volcanic smoke plume, and `moonRocks()` again as
mossy jungle boulders.

**Closing the gaps where primitives meet.** Three rules, and every visible "the leg does
not join the body" complaint in this project traced to one of them:

1. **`taperedTube`'s `radialSegments` default is 14, not 8, and that is load-bearing.** A
   tube's rendered surface is inset from its nominal radius by `cos(π/n)` at the flats —
   7.6% at 8 sides, 2.5% at 14. Where a limb plugs into a torso BOTH surfaces retreat by
   that much, and since two tubes' Frenet frames are unrelated their flats meet at
   arbitrary angles, so the worst case is a genuine V-notch. On a 3ft torso and a 2ft
   thigh that was nearly half a foot of apparent gap. Small details still pass an explicit
   low count — a 0.3ft dendrite gains nothing.
2. **Two tubes meeting at an angle cannot close on their own — put a ball in the socket.**
   Each ends in an open ring lying in its own plane, so wherever the planes disagree the
   surfaces cross. `DinoProps.joint()` is a sphere slightly larger than the thicker tube;
   sized to *match* it, its silhouette lands exactly on theirs and the seam only moves.
   Every hip, knee, ankle, shoulder and elbow has one, and so does every bronchial
   bifurcation. Root the limb a little way INSIDE the body too, not on its surface.
3. **`taperedTube` does not cap its ends — it is a sleeve.** A tube stopping in mid-air
   shows the hole straight through it, which is what made every great vessel on the heart
   look broken. `BodyProps.capEnd()` closes one with a sphere of the tube's own end radius,
   and reads as a cut vessel, which is what an anatomical specimen has. Ending at radius 0
   also closes it but turns the last segment into a cone — right for a tail, a frond or a
   dendrite, wrong for a bronchus, where it reads as a pale blade stuck through the tissue.

**A belly is a wide flattened mass inside the torso, not a tube slung under it.** Every
animal here originally carried its pale countershading as a narrow tube a foot *below* the
body, which read as a plank strapped on: too small to be the body, too separate to be part
of it, and leaving a hard step down the whole flank. They are now wide tubes whose axis
sits inside the torso, `scaleAbout`-flattened to ~0.65 vertically, clearing the torso's own
underside by a few inches. Countershading needs a broad pale underside, not a keel.

**Stacked transparency reads as creases.** The lungs' lobes are `FrontSide`, not
`DoubleSide`: with DoubleSide each lobe contributes two transparent layers, so where three
lobes overlap the viewer looks through six surfaces and the overlaps darken into what look
like hard cracks between them. Culling back faces halves the stack, and the airway inside
is still perfectly visible through the front shell — which was the only thing DoubleSide
was buying.

**Animals are swept tubes, not boxes.** `PropKit.taperedTube(points, radii)` sweeps a
Catmull-Rom curve with a per-control-point radius; three.js's own `TubeGeometry` is
constant-radius, which is useless here because the taper *is* the shape of a neck, a
tail or a limb. It returns an indexed geometry with real normals, so a whole animal is
a dozen tubes plus some cones going through `mergeColored()` into **one** mesh — which
is why Dinosaur Island holds 129 records at 343 draw calls, fewer than any other world --
and why rebuilding all six animals from 34k triangles to 322k moved that number not at all. Two things to know when editing `DinoProps.js`:

- `scaleAbout(geometry, centre, scale)` exists because a plain `geometry.scale()` also
  multiplies position. Deepening a skull 14ft up an animal with a bare `.scale(1,1.28,1)`
  quietly relocates it to 18ft.
- The `scale` option on each animal multiplies **coordinates**, never `Object3D.scale`.
  `WorldStore.applyTransform()` replaces an object's scale from its record, so a builder
  that scaled its own Group would have that silently discarded on the next reload —
  the same trap the `startup-*` assets' `targetHeight` field exists to work around.

**What makes a theropod read as a theropod** (from rebuilding `tyrannosaurus()` against a
reference illustration — 41ft nose to tail, 13ft at the hip, 12.8k triangles), in order of
how much each one buys:

- **THE DRUMSTICK, and it has to hang BELOW the belly line.** The femur is twice the
  thickness of the shin under it and carries a muscle mass the size of the ribcage. Sized
  correctly but tucked up against the body it hides *inside the body's own silhouette* and
  buys nothing — the first pass had a full-size thigh and still read as a barrel on stilts.
  A separate caudofemoral bulge behind and below the hip is what pushes it clear.
- **A SHORT, THICK, S-CURVED NECK.** Five feet, not ten. A long smooth neck turns the
  animal into a sauropod with teeth.
- **A jaw that is actually ARTICULATED.** Build it closed — which is what "a lower jaw
  under the upper one" produces if you are not thinking about it — and the two tooth rows
  interpenetrate into one welded saw. The jaw line and its tooth row are swung about the
  hinge together, as one piece, by a single `GAPE` angle.
- **A skull built in THREE segments, not one sweep.** Its width has to change along its
  length — wide and deep at the back for the jaw muscles and forward-facing eyes, narrow at
  the snout — and `scaleAbout` can only be applied once per geometry.
- **Countershading plus a dark dorsal stripe and a banded tail**, rather than one flat
  olive from nose to tip. Two gotchas there: the stripe's centre line has to sit **on the
  back's surface**, not on the body axis, or it is entirely inside the ribcage and
  invisible — and the ribcage is scaled 1.12 taller *after* it is swept, so the surface is
  higher than the control-point radii alone say. The `band`/`flank`/`snout` tones are all
  derived from the two colours a record can set, so a custom-coloured animal stays coherent.

Three things this world got wrong first and are easy to reintroduce:

- **A closed canopy needs a much lighter `hemiGround` than an open world.** The hemi
  light is all that fills a hide standing in tree shade, and at the moon-ish `0x2c3418`
  first used here a Triceratops under a conifer read as a featureless black silhouette.
  It is now `0x57633c` at 1.45 intensity, and the animal hides were lightened too.
- **A frond that tapers to almost nothing reads as a black needle, not a leaf.** The
  shared `frond()` helper narrows to a third of its base width, never to a point, and
  builds at 8×5 segments because it gets flattened to 30% thickness and placed by the
  hundred in the ground-fern patches. At the 4 radial sides it started with, the flattened
  blade became a visible diamond in cross-section the moment smooth shading came in.
- **Bones have to clear the trench floor they lie on.** `fossilDig()`'s excavation floor
  is a slab with its top face at y≈0.27; with the spine at 0.55 the ribs swept down into
  it and disappeared, leaving a row of neural spines that read as a picket fence.

#### The rebuild: SMOOTH shading, and closing every gap by construction

All six animals were rebuilt against the i5/i7 target. They had been 2.7k–12.8k triangles
each — 34k for all six, which was 8% of this world's geometry while being essentially all
of its point. They are now 38k–85k each, and the world sits at **762k triangles of
geometry / 1.48M drawn a frame (the sun's shadow map is the doubling) / 343 draw calls /
1.29ms of CPU render**, against 426k drawn and the same 343 calls before. Draw calls did
not move at all, because every animal is still ONE merged mesh.

**Flat shading was hiding the seams, and dropping it is what forced everything else.**
`creature()` used `flatShading: true`, which read as faceted hide and, more usefully,
concealed the crossings where a dozen separately-swept tubes intersect. Smooth shading is
what makes higher segment counts worth paying for and it shows every one of those
crossings — so the gap work below is not tidiness, it is the price of the change.

- **`limb()` replaces hand-placed joints.** It takes the nodes of a limb and emits a tube
  per span, a socket ball at every interior node, and a cap at each open end. An unclosed
  junction is now impossible rather than remembered.
- **Socket size comes from the BEND, not from the fattest nearby radius.** Both tubes
  already have that node's radius there, so the ball only has to cover the flats' inset
  plus the wedge the two end planes leave on the outside of the bend — a factor of
  `1/cos(phi/2)`. Sized from neighbouring radii instead, a 1.5ft joint got a 2.4ft ball and
  every limb in the world read as a stack of balloons.
- **A cone on a curved surface leaves a crescent of daylight**, so `spike()` is rooted by
  default: a ball at three quarters of the base radius, pushed a third of the length back
  down the axis so it straddles the base disc rather than sitting on it.
- **A tube that stops at a real thickness needs a ball; one that tapers to 0 must not have
  one.** Radius 0 closes the end but turns the last segment into a cone — right for a tail
  tip or a horn, wrong for a jaw, a wing finger or a toe.
- **`scute()` sinks its equator into the parent.** A hemisphere placed exactly on a curved
  surface meets it along a circle that only closes if both curvatures agree, and they never
  do.

**Per-vertex colour from POSITION is what replaced the countershading tube.** `mergeColored`
gives each part one flat colour, so hide tone could only change where one solid stopped and
the next began — which is why the pale underside used to be a separate tube and read as a
panel bolted on. A colour map is the obvious fix and the wrong one: `map` × `vertexColors`
multiplies, and every part here has its own UV scale (a 20ft tail and a 1ft toe both run u
from 0 to 1), so no single repeat is right for both. `hideTint()` shades the merged colour
attribute by world position instead — countershading as a smooth gradient up the flank, a
darker back, and a 3D dapple that cannot show a seam. Teeth, eyes and claws are merged in a
second batch the tint never touches.

Five things this rebuild got wrong first, each found only by looking:

- **`geometry.scale()` after a translate moves the part.** The T. rex's antorbital fenestra
  panels were scaled 1.5× wide *after* `scute()` had placed them at x=17.3, so they flew out
  to x=26 and hung six feet in front of the animal's snout as two black lenses. `scaleAbout`
  exists for exactly this and the trap is in this file twice over now.
- **An options object that is SPREAD must use the receiver's key names.** The segment
  constants were `{ tubular, radial }` where `taperedTube` takes `{ tubularSegments,
  radialSegments }`. They spread in cleanly, three.js ignored them, every tube in the world
  silently fell back to the library defaults, and tuning the constants did nothing. Nothing
  errors and nothing warns — the only symptom is that the numbers are fiction.
- **Where the back IS has to be derived from the sweep, not guessed.** Ankylosaurus' carapace
  worked its height out as `3.65 * 0.78 + 3.3 * 0.22`, a plausible-looking line that is not
  what `scaleAbout` does to a swept tube: the real back is at 5.87 and every one of ~120
  osteoderms sat at 3.57, buried two feet inside the animal. An ankylosaur with no armour on
  it is a hippopotamus. Both it and Triceratops' flank scutes now place onto a surface
  function built from the same control points the torso was swept from.
- **RADIAL segments are worth paying for and TUBULAR ones are not.** Radial sides close the
  notch where two tubes meet and stop a limb reading as a prism; tubular segments only
  subdivide along a length that is already smooth. The first pass spent on both, hit 2.2M
  triangles, and the honest reading was that tessellation is not what makes these animals
  better — the anatomy is. A 30-side tube and a 22-side tube are indistinguishable at ten
  feet; the drumstick, the socketed knee and the gum line read from across the clearing.
- **A background prop's cost is multiplied by its placement count.** `araucariaTree` is
  planted **28 times**; rebuilt at nine whorls of eight it came out at 61k each — 1.71M
  triangles of background conifer, more than everything else in the world put together, for
  a backdrop to six animals that between them used 22% of that. It is 7.6k now, still eight
  times the old faceted version, with a real upcurved branch sweep it never had.

Two smaller notes. Triceratops' frill is a **closed lens** — a sphere flattened on one axis
— rather than a cut disc, because a partial cylinder's rim is three surfaces meeting at hard
edges and the seam where it enters the skull is visible from below; and it is **wider than it
is tall**, after one pass stood it ten feet high (a dorsal sail) and another buried its lower
half in the neck (a mane). And the epoccipitals are low **scallops**: thirteen bone-white
0.85ft spikes read as a crown of thorns, which was the loudest wrong thing on the animal.

**Fantastic Voyage** is the human body, and it is the one world built around a
**deliberate split between geometry and images**: the four organs the brief named —
lungs, stomach, liver, kidneys — are walk-around 3D models, while whole *systems* are
`anatomyChart()` diagrams. That is not a shortcut. A system is a set of relationships
(what drains into what, what feeds what), and a labelled drawing carries relationships
that no amount of walking around a 3D organ can. The charts are canvas-drawn onto a
768×1024 portrait panel; `bodyOutline()` + `withBody()` give every chart the same
silhouette coordinate space, so an organ drawn at (-40, 430) lands in the same place on
every chart it appears on, and `withBody()` hands back a mapper so a label's leader line
can anchor to a body-space point from canvas space.

Everything is enlarged roughly fifteen to twenty times — a real liver is football-sized
and cannot be walked around — and **each placard states the real size**, so the
enlargement teaches instead of misleading.

Traps this world hit, several of them re-runs of earlier ones:

- **The environment is coloured AGAINST the exhibits.** Every organ here is warm, so the
  `voyage` theme is cool: teal plasma sky over a mauve-grey membrane floor. A warm
  "inside the body" sky was tried first and swallowed every model into one red mush —
  the same failure mode as the Mars props that came out as black silhouettes.
- **Translucency is a balance with two wrong ends.** The lungs' lobes are `opacity: 0.68`
  with `castShadow = false`: opaque hides the bronchial tree that is the whole reason for
  the model, and much below that the lobes stop reading as tissue and become glass bulbs
  with sticks in them. A see-through surface also loses most of its apparent colour, so
  the lobe pink is deliberately more saturated than a real lung.
- **A ring wrapped on a swept tube must take the INTERPOLATED radius at its own point on
  the curve** — the same lerp `taperedTube()` does internally, not the nearest control
  point's value. Sized from the nearest control point, the stomach's rugae down in the
  narrowing antrum hung outside the wall like loose bangles. `ringOnCurve()` exists for
  this, and bakes its orientation into the geometry with a matrix because `mergeColored()`
  only carries axis-aligned Euler rotations.
- **A helix whose rise per turn is smaller than its own tube diameter is not a coil, it
  is a stack.** The small intestine's turns merged into flat parallel sausages until the
  radius, height and depth were each given a different wobble frequency — which is also
  closer to what a real gut looks like than a clean spring is.
- **A lobed mass on a vertical stem is a tree, not a brain,** and thinning the stem does
  not fix it. The brain sits in a cut-away bone cradle that is deliberately *narrower*
  than the brain: sized to actually contain it, the bowl's rim rose above a 5ft student's
  eye line and hid the entire exhibit inside itself.
- **A dendrite that tapers to a point is a spike.** They end in a fork with a non-zero
  tip radius — the same lesson as Dinosaur Island's fronds.
- **An organelle's own half-length adds to its centre distance**, so placement radii that
  look safe on paper put the outermost mitochondria through the cell membrane.
- **A big flat panel viewed from behind is a black slab.** `anatomyChart()` puts a solid
  dark backing board behind its face for exactly this reason, and the micro-sub's name
  decals are emissive and mounted on both flanks, since one flank always faces away.
- **The walk-through artery's axis sits BELOW its own radius** (`radius * 0.45`), so the
  ground plane cuts the tube well below its centre line and leaves a wide opening at foot
  level with the vessel arching overhead. `PlayerController` walks on the terrain and
  never on props, so a tube centred at head height would put its floor underground and
  its walls in the student's face.

`cardTexture()` in `PropKit.js` now **fits the body text to whatever room the title left**
rather than drawing at a fixed 25px and letting it run off the card. How many lines a
title wraps to is not something a caller can predict from the outside, and a placard
whose last sentence is clipped is worse than one set a point smaller. `wrapLines()` was
split out of `wrapText()` to make that measurable. This is shared, so it silently
improves any over-long placard in the older worlds too.

#### The rebuild: HALF WHOLE AND HALF SECTIONED, and grooves instead of rings

Rebuilt against the i5/i7 target, the same pass Dinosaur Island, Under the Sea and New York
each had. The world was **442 calls / 310k drawn / 35 transparent / 24 point lights / 90
records** and is now **385 calls / 633k drawn / 17 transparent / 16 point lights / 88 textures
/ 76 records**, 852ms to build. Draw calls went DOWN, transparency and lighting halved, and
the geometry doubled — every number that costs an integrated GPU moved the right way.

**Every primary organ is now HALF WHOLE AND HALF SECTIONED, and that one decision drove
most of the rest.** A lung, a kidney, a stomach and a cell each teach two unrelated things —
what the outside looks like and what is inside it — and the first pass tried to show both at
once by making the outside *see-through*: five translucent lung lobes, a 55%-opacity stomach
wall, a 22%-opacity cell membrane. That is why this world had the highest transparency and the
highest light count in the app, and it did not even work: a see-through surface loses most of
its apparent colour, so the lungs read as glass bulbs with sticks in them and the cell as a
bubble with confetti in it. A cut face is opaque, costs nothing, shows far more, and is what a
real specimen is. The cuts also stay honest — `cutOutline` closes the section over a flat face,
so every one of these is still a closed solid.

**An organ's identity lives in its SECTION, not in its size.** `organLoft` is the helper the
file turns on: a closed solid whose cross-section changes *shape* along a curving axis, with
control points splined station to station and each ring resampled by a closed Catmull-Rom.
`taperedTube` sweeps a circle and `SphereGeometry` scales an ellipsoid, so with either of them
the only thing that can vary along the length is scale — which is exactly why the first pass
came out as a hall of eggs. A liver is a dome on top of a flat plate meeting at a knife-sharp
anterior border; a lung is domed laterally and flat against the mediastinum; neither is
expressible as an ellipsoid at any resolution.

**A GROOVE IS A MODULATION OF ONE SURFACE, and that is how "leave no open spaces" became
structural here.** `organLoft`'s `warp` callback supplies every fissure, sulcus, hilum, rugal
fold, haustral pucker, tracheal ring and coronary sulcus in the world, and a displacement of a
surface cannot open a gap in it. The first pass built all of those as separate solids laid on
top, and each one had to be sized against a radius it did not own: the stomach's rugae hung
outside the antrum like loose bangles, the lung lobes had daylight between them from every
angle, and the tracheal cartilages read as a spring balanced on a wishbone.

Five more helpers back it up, and none has a path that leaves an open ring: `shellLoft`
(returns `{outer, inner}` so a sectioned hollow organ can be two tissues, with real wall
thickness at the cut mouth), `vessel` (ONE smooth sweep, capped only at free ends — a vessel
is a continuous curve, so unlike an animal's limb it has no interior joins to close),
`vesselTree` (sockets at bifurcations), `blister` and `tint`.

Traps this rebuild hit, most of which generalise:

- **`mergeVertices` + `computeVertexNormals` on a merged organ DESTROYS it.** Every part
  arriving at the merge already carries correct smooth normals, and `mergeColored` passes the
  normal attribute straight through. Re-welding afterwards throws away `organLoft`'s seam weld
  — so a hard line runs up the flank of every organ — and where a cut face has left zero-area
  triangles it computes garbage normals from them and smears those across the neighbours. A
  whole lung rendered as creased fabric. It is also 300ms per organ, which at eighteen
  exhibits is the difference between a world that loads and one a student waits for.
- **A cut outline's kept points are one CYCLICALLY contiguous run.** Scanning 0..n-1 and
  pushing every point past the plane looks equivalent and is not: the moment the run wraps
  past index 0 the array comes out as `[0, 6, 7, …]`, the outline crosses itself, and the loft
  renders as a folded curtain you can see through.
- **A per-vertex tint MULTIPLIES, so it cannot turn red into blue.** The heart's red-left /
  blue-right convention is applied across one solid with the boundary in the interventricular
  sulcus — which means the colour change lands on a real landmark instead of on the seam
  between two balls, which is what the first pass had. It only works because the ventricular
  mass is painted with a WHITE sentinel and the tint supplies the actual colour; painted
  myocardium red first, the tint could only ever produce darker reds.
- **EVERY WARP FREQUENCY IS BOUNDED BY THE SAMPLE COUNT.** The brain's gyral field ran at 26
  cycles over 66 rows — two and a half samples per ridge, under Nyquist — so instead of gyri it
  produced aliasing and the brain rendered as a crumpled paper bag with tears in it. Nine
  samples per cycle is what makes a ridge a ridge, and where detail has to be finer the sample
  count goes up rather than the frequency.
- **A SULCUS IS A NARROW CUT, not the trough of a wave.** Feeding a wave field straight in as
  a displacement gives rolling undulation, which at any amplitude reads as a dented pillow
  because the ridges and the valleys are the same width. Cutting only where the field crosses
  ZERO turns the same field into a branching network of clefts between broad gyri — and the
  transfer function has to be a GAUSSIAN, not a clamped ramp on `|field|`, because anything
  built on an absolute value has a kink at zero, which is the bottom of every sulcus, so each
  one came out as a hard crease.
- **Cleft WIDTH is bounded by the mesh, not by anatomy.** A real sulcus is ~3mm on a 14cm
  brain, which at this model's twelvefold enlargement is one quad. These gyri are deliberately
  broader and fewer than a real cortex's.
- **Several independent displacements that each look reasonable can exceed the section
  radius**, at which point the surface passes through its own axis and turns inside out. The
  brain clamps the total to a third of the local radius.
- **`blister` must be a CLOSED sphere, never a partial one.** A partial sphere's rim is a hole
  and its inside is back faces, so unless the rim is completely buried you see straight
  through it — and half the time it is not, because the pons is fatter than the brainstem it
  bulges from and an adrenal gland is wider than the pole of the kidney it caps. Both rendered
  as pale wedges with holes in them. `sink` now flattens a closed sphere instead of cutting it.
  Same rule killed the neuron's target cell, which was rendering as an odd floating hoop.
- **A `CircleGeometry` cannot be displaced into a dimpled surface.** It is a triangle fan with
  one centre vertex and no interior vertices, so displacing it just swings each rim vertex
  about the centre and shreds the fan into loose triangles standing at angles. The villi
  patch's mucosal floor left half a dozen of them lying on the ground like dropped petals; it
  is a low cylinder now.
- **A capillary net GRAZES its alveolus, and the tolerance either side is inches.** At 2.05
  against a cluster reaching 2.28 each ring was buried and only the arc crossing the front
  showed, so a net read as one red bar and one blue bar laid across the sac; at 2.62 they
  cleared it entirely and read as three hoops orbiting it, like a diagram of an atom.
- **A shellLoft's two cut rims wind opposite ways, and so do its two end annuli.** Each of the
  four strips faces a different direction, so one winding rule cannot serve all of them — and
  getting one wrong does not make it invisible, it makes it *lit from behind*, so it renders
  as a hard black band along the cut.
- **A sectioned face wants FLAT PLATES, not solids.** The kidney's medullary pyramids were
  real cones and its calyces real hemispherical cups, and eight of those stacked up an arc read
  unmistakably as a spine with vertebrae. A section shows *cut* surfaces, so a triangle drawn
  in the plane says "pyramid" and a solid does not. The pyramids also have to be broad-based
  and short: taller than wide — which is what the word suggests — they are a row of shark's
  teeth.
- **A vessel has to come from somewhere.** The four renal vessels ran halfway to the midline
  and stopped, so the exhibit had four fat coloured bars floating between the kidneys. Two
  short trunks for the aorta and the vena cava turn that into a circuit.
- **Work out which way the model is LYING.** The rib cage is a row of hoops spread along Z with
  the spine on top — a cage on its back — which puts the breastbone down the middle of the
  tunnel floor, not upright at one end where the first pass parked it, twenty feet from the
  nearest cartilage it was meant to join. Vertebral BODIES are drums whose axis runs along the
  spine, so they lie on their sides; left upright they are a stack of coins seen end on.
- **A cutaway has to open TOWARD THE APPROACH.** The cell's wedge was centred on the section's
  u = 0, which is +X, so the exhibit presented a smooth pale ball to everybody who walked up to
  it. Section fraction 0.75 is +Z, and the covered range has to wrap past 1.
- **A wide shallow dome at eye height is seen edge on, so what a student looks at is its
  UNDERSIDE.** The lungs' diaphragm rendered as a black smile slung under the exhibit until
  its skirt was run down to the plinth top, leaving no underside to see.
- **A missing import silently deletes a whole class of exhibit.** `buildProp` throws and
  `WorldStore` catches per record, so dropping `box` from the import list took out all nine
  anatomy charts and the only symptom was a record count nine short and nine console lines.

**The palette was WIDENED, which is the second half of this pass.** Anatomical models are
polychrome and the first pass was not: nearly everything was one of four warm red-browns, so a
liver, a kidney and a heart read as the same object three times. Specimen colour is a code a
student can learn — scarlet is oxygenated, indigo is not, yellow is nerve, green is bile,
blue-white is cartilage — and `TISSUE` now uses the whole of it. On top of that, **one accent
hue per body SYSTEM** (respiratory sky blue, circulatory crimson, digestive amber, urinary
green, nervous violet, skeletal bone, cellular magenta) is carried by every exhibit's plinth
ring, name plate and placards. It is the cheapest legibility in the world: from the far end of
the hall the only thing a student can resolve is a coloured ring, so a violet one means nervous
system before a single word is readable. The `voyage` theme itself kept its cool-against-warm
logic — that is still the whole reason the exhibits read — but over a much wider range, since a
near-monochrome slate hall reads as fog whatever is standing in it.

**Four kinds of prop were REMOVED to pay for the organs**, and none of them was about human
anatomy: four park benches, the project's own logo banner reused as an entrance sign, the two
charts that drew in two dimensions what the rebuilt models now show in three a few feet away,
and eight of the twenty-four light orbs. Orbs are the most expensive thing in this world — a
per-fragment forward-pass cost on integrated graphics — and each chart is a 768×1024 canvas
texture out of shared system memory.

**Per-prop, measured**: brain 33.2k triangles (was 4.8k), lungs 31.9k (was 15.2k), cell 31.1k
(was 9.2k), intestines 22.1k (was 11.3k), neuron 20.9k (was 8.1k), heart 19.7k (was 10.3k),
villi 19.0k (was 6.2k), DNA 17.1k (was 7.4k), stomach 16.9k (was 8.5k), rib cage 16.3k (was
5.2k), kidneys 15.3k (was 8.0k), alveoli 12.8k (was 11.7k), micro-sub 11.7k (was 4.8k), artery
tunnel 10.2k (was 3.9k), liver 9.7k (was 3.7k), blood cells 7.5k (was 5.1k), plinth 1.3k,
chart 0.13k. There is well over half the envelope spare, recorded as headroom rather than
spent.

The museum's paintings are generated **in the style of** a movement (De Stijl, Colour
Field, Post-Impressionist, Ukiyo-e, Pointillist, Geometric Abstraction) rather than
copied from a specific canvas — that's the educational point (each frame's built-in
plaque names the movement) and it means the gallery ships no third-party image files.

`main.js`'s boot check is `registry.count === 0`, **not** "no `startup-*` records came
back" — every preset world is built from `preset-prop` records, so the narrower check
would rebuild the Park on top of whichever world the student last loaded. Clearing the
world also calls `applyWorldTheme(DEFAULT_THEME)`, since the theme is carried by a
record that `registry.clear()` just removed.

**Reusing the fetched `public/` assets at preset scale** needs two optional record
fields, both handled in `WorldStore.rehydrateOne()`'s `startup-*` branch and both absent
from older records:

- `targetHeight` (feet) — because `applyTransform()` **replaces** scale wholesale, which
  silently discards the `scaleToHeight()` normalization the loaders just applied. A
  record asking for "scale 4" therefore gets four times the model's *raw authored* size,
  not four times 5ft; the maple came back hundreds of feet tall. Re-normalizing after
  the transform is self-correcting whatever scale it left behind. Layouts size these
  assets in feet via `asset(kind, x, z, { height })` and never with a scale factor.
- `baseOnGround` — where a model's pivot sits relative to its base is a property of the
  file and depends on the final scale, so the record stores the ground height and
  `ModelLoader.seatBaseAt()` drops the model's bottom onto it.

Note that sizing by *height* means a wide, low model gets a big footprint: the little
library normalized to a 15ft ridge is 45ft square, and the Edusim banner at 6ft tall is
24ft wide. Both are held smaller in the Park layout for exactly that reason.

### 1940's New York, and world portals

Broadway at Times Square in the summer of 1949, modelled from a colour photograph, in
`src/props/CityProps.js` + `newYorkLayout()`. It is the only world **not listed in either
menu**: `PRESET_WORLDS.newyork` carries `hidden: true`, and both `Menu.js` and
`VRMenu.js` skip any preset with that flag. Everything else about it is an ordinary
preset — `buildPresetWorldRecords` looks it up by name like any other.

**A world portal is a door, and it is four lines of plumbing.** `CommonProps.worldPortal()`
stamps `object3D.userData.portalWorld` on the billboard it builds; `ObjectMenu.tryPick()`
reads that off the picked object and calls `onPortalClick` instead of opening
Size/Move/Program; `main.js` wires that to the same `menuActions.loadPreset` the Load
World menu uses. Nothing else in the app knows portals exist — a portal is a plain
`preset-prop` record, so it saves, exports to a world file, rehydrates and duplicates with
no per-kind code, and the flag comes back on every rebuild because the builder always sets
it. The cost is that a portal cannot itself be resized, moved or programmed, since this is
the only path to that panel for a prop. That is the right trade for a door.

Two placement decisions that are the feature, not decoration:

- The billboard is **behind** the Library hall, in the 20ft slot between its rear wall and
  the sign, and it faces **back toward the building**. A student rounding either rear
  corner walks into that slot and meets the face square on; turned the other way it shows
  them its blank back. A `standing-sign` out on the approach ("TIME TRAVEL EXHIBIT ·
  BEHIND THE LIBRARY") is the only signpost to it — a portal nobody finds is a portal
  nobody has.
- **The door goes both ways.** New York carries a return portal on the corner plaza under
  BOND. It is deliberately not beside the spawn: a way home where you arrive is one most
  students press before they have seen anything.

The board says `CLICK THIS SIGN TO GO` in as many words. Every other object in this app
opens a menu when clicked, so a sign that silently replaces the entire world would be a
nasty surprise; the call-to-action strip is what makes it a door rather than a trapdoor.

**The street's coordinate system**, which every number in the layout hangs off: the
roadway is `x = -17..17`, the sidewalks `x = ±17..27`, the building faces `x = ±27`.
Every building and vehicle in `CityProps.js` is authored **facing +Z**, so a west-side
building is placed at `x = -(27 + depth/2)` with `rotY = +PI/2` and an east-side one
mirrors it. Anything standing ON the sidewalk takes `y = 0.5`, because the sidewalk is a
6in slab of its own and the terrain is underneath it; vehicles take `y = 0.12`.

**54ft between facades is narrower than the real Broadway, deliberately.** The camera's
70° fov is *vertical*, so a 16:9 screen sees about 51° either side; at the true street
width the marquee across the road sits outside the frame and a student arrives looking at
empty asphalt. The spawn is also turned 14° west rather than straight up the sidewalk,
which swings the marquee into the view, puts BOND almost dead ahead, and takes the nearest
lamp post off the exact centre of the screen where it was standing like a bollard.

Traps this world hit, several of which generalise:

- **`Raycaster` does not update `matrixWorld`, and the ground's is the identity until the
  first rendered frame.** `PlaneGeometry` is authored upright in XY and the ground mesh is
  laid down by a -90° rotation — so a ground-height probe before that first frame does not
  *miss* (harmless, it returns 0), it **hits the plane still standing up** and returns a
  vertex row's local Y as a height. That put a 96ft theatre 157ft underground. `SceneSetup`
  now calls `ground.updateMatrixWorld()` at build time; the ground never moves again
  (`applyWorldTheme` rewrites its vertices in place, never its transform), so once is enough.
- **A partial `CylinderGeometry` is CAPPED at its flat ends.** Wheel arches built as half
  cylinders came out with a solid half-disc exactly where the wheel should be visible, and
  every car in the world read as a bulldozer. They are seven small blocks stepped round the
  axle instead — the same voussoir trick the stone arches use.
- **A cabin built as one solid box hides its own glass.** At any body width the window
  panels end up inside the box and the greenhouse reads as a painted black slab. It is a
  *frame* — belt rail, three pillars a side, roof panel — with the glass hung outside it and
  a dark interior filler within.
- **A swept tube is as deep as it is wide.** A statue torso sized to look right from the
  front is a 5ft-deep barrel from the side; the Bond figures are `geometry.scale(1.3, 1, 0.72)`
  after sweeping, which moves nothing (every control point is on x = 0) and is the whole
  difference between a figure and a snowman.
- **`metalness: 0.9` with no environment map renders BLACK.** There is no env map anywhere
  in this app, so chrome sits at 0.55 and headlight lenses are their own low-metalness,
  slightly emissive merge — at 0.9 every bumper looked like cast iron and every headlight
  was a dark blob stuck to a fender.
- **The hemisphere fill is the entire lighting budget for one side of a street.** A city
  block is a canyon and the sun can only ever light one face of it, so `hemiGround` is
  `0x6b6459` at 1.8 — far lighter than any other outdoor world, for the same reason
  Dinosaur Island needed it under a closed canopy.
- **Nothing tall stands between z = -20 and z = 23.** That band is the two theatre
  marquees, which project 8-9ft over the sidewalk at 11-19ft up; a 21ft lamp post inside
  one grows through the roof of it. Lamps also sit at `x = ±20`, three feet in from the
  kerb, because the shop awnings reach out to 22.
- **Clear of a box is not the same as readable.** A traffic signal ten feet in front of the
  return portal passed every overlap sweep and hid half the sign — found only by standing
  where a student stands and looking, the same lesson as the activity boards.

Three choices keep this world the lightest-rendering populated one in the app: every prop
merges to one or a few vertex-coloured meshes, marquee bulbs are *painted* on the sign
canvas everywhere except the one marquee a student stands directly under, and the lamps'
lit glass is **opaque and merged into a single mesh per lamp**. A dozen lamps at three
translucent glass meshes apiece was 36 transparent draws — the largest block of
transparency in any world here — for glass at opacity 0.92 that was visually
indistinguishable from solid.

#### The rebuild: LOFTED HULLS, MITRED MOULDINGS, and five cars instead of ten

Rebuilt against the i5/i7 target, the same pass Dinosaur Island and Under the Sea had. The
world was **383 calls / 234k drawn / 21 transparent** and is now **396 calls / 667k drawn /
12 transparent / 4 point lights / 57 records**. Draw calls barely moved and transparency
went DOWN, because every prop still merges to one or a few meshes and there are half as
many vehicles.

**The whole file was axis-aligned boxes, and for a city of stone that is nearly
defensible.** A building IS a box; the interesting part of one is its mouldings. It was
never defensible for the object this world is actually about. A 1948 automobile has no flat
panel anywhere on it — the hood crowns, the fenders are pontoons swept over the wheels, the
roof falls into the deck in a single curve — and the hero cab is parked 24ft from the spawn
*facing the student*, which is as close as anything in this app is ever looked at. It read
as a carton on four cylinders.

Four helpers replace the boxes, and between them they make the gap rule STRUCTURAL rather
than remembered: `bodyLoft()` (a closed hull whose section changes shape along its length),
`sweepProfile()` (a closed outline swept on a **parallel-transport** frame — not Frenet,
which flips through the inflection every wheel arch has), `mouldedRing()` (a moulding
mitred round a rectangle) and `extrudeOutline()`. None of them has a path that leaves an
open ring or an unmatched edge.

**The car is two lofted hulls and everything else is applied to their own surface
functions.** The lower hull is one closed solid from tail to nose — deck, doors, cowl, hood
and the prow the grille hangs on — whose superellipse roundness changes along the length:
near-rectangular with a soft corner through the doors, a broad shallow crown over the hood,
fully round at the prow. The cabin is a second hull rooted four inches INSIDE it at the belt
line, and the glass is applied to the cabin's own surface, so **the body colour left showing
between the panes IS the pillar** — it cannot be a hair out of line with the roof it holds
up, because it is the roof.

`mouldedRing()` is most of what separates the rebuilt buildings from the first pass, and the
trick that makes the mitre exact is that a profile point standing `out` proud of every face
traces a rectangle of half-size `(halfW + out, halfD + out)` — so a cornice is just a stack
of rectangles and the corners meet at 45° with no mitre arithmetic anywhere.

**Encrusting soot is a COLOUR problem, not a geometry one.** `soot()` runs on the merged
geometry, multiplying vertex colours by broad blotching plus vertical grime that strengthens
toward the bottom of the elevation. Real coursed masonry is never one flat colour and sooty
1949 New York least of all; as geometry that would be hundreds of solids per facade.

Traps this rebuild hit, most of which generalise:

- **A patch lying on a faceted loft has to clear the host's SAGITTA, not its surface.** Both
  the patch and the body approximate the same smooth section at *different* sample spacings,
  so between two of the patch's samples its quad cuts inside the body's by about
  `r(1 - cos(π/sides))` — 0.017ft on a 2.3ft cabin at 26 sides. Lifted the 0.004 that looks
  generous on paper, every roof in the world z-fought into a black-and-yellow checkerboard,
  which reads as a texture bug rather than a depth one.
- **A windscreen and a fastback backlight sit on the section's CROWN (u = ¼), not its flank
  (u = 0).** Both are surfaces swept by the top of the section as z advances. Centred on the
  equator by mistake they land down the side of the car where the doors are, and the symptom
  is "the cabin has no glass at all".
- **Translucent glass needs something dark behind it.** Every pane is a slab on the cabin's
  own surface, and what you see through it is the cabin — which, once the cabin was painted
  body colour, was yellow. The windows read as dirty plastic. One inset dark loft is the fix.
- **A prow that tapers to a point has nowhere to hang a grille.** A 1948 front end is
  essentially the grille: the body carries a full section right up to a gently bowed face.
  Run the loft to a rounded tip and every chrome bar ends up buried inside the bodywork.
- **A bumper is wider than the nose and hangs below the fender crowns, so its ends have
  nothing behind them.** The blade stood in mid-air past the corner of the bodywork with
  daylight above and below. The valance APRON under the grille is what a real car closes
  that with, and it doubles as the thing the blade bolts to. Same for the headlights: seated
  0.12ft too high they float clear of the wing, which is the loudest possible "these are two
  separate objects".
- **A lathe is built about +Y, so its detailing lives on the +Y face** — `rotateZ(+90°)`
  sends that inboard and seals the whitewall and hubcap inside the car. The symptom is a
  wheel that is a plain black disc, which looks like a missing material rather than a sign
  error. And the whitewall is a BAND: run it from hubcap to tread and the wheel is a pale
  disc with a thin dark rim, which is a modern low-profile tyre and the exact opposite of
  what these cars ran.
- **`extrudeOutline` lays its UVs out in FEET**, which is right for a curb carrying a tiling
  bump map and wrong for a canvas awning whose stripe must span the awning exactly once —
  clamped past u = 1 the whole canopy came out as one flat off-white slab.
- **A scallop lathed about Y is a saucer.** The awning valance has to be a scalloped
  *outline* extruded through its own thickness, or every tab lies flat instead of hanging.
- **A bus needs TUMBLEHOME or its wheels cannot be seen.** At a boxy section the body is full
  width to the ground and the wheels, which sit inboard, are sealed inside the skirt. Rounding
  the section below the waist frees them — and then pinches the underside to a keel, so a
  flat-bottomed skirt has to go back inside it or the wheels emerge from an edge and read as
  hanging in space. Its end stations also carry a full section: tapered to nothing, the front
  bumper had no bodywork within four feet of it.
- **`surfacePatch` can only lie on a loft's swept SIDES, never its end cap.** Asking for the
  bus's windscreen gave a band across the roof; the screens at each end are flat panels.
- **`detail: 'far'` is what makes eight background towers affordable.** A window a student can
  walk up to earns a frame, mullion, transom, moulded sill and lintel; one on the next street
  at 130ft earns its reveal and a sill, and nothing else survives the distance.

**Five cars, down from ten** (three cabs, two sedans, plus the bus, which is a different
vehicle and the only thing on the street giving the cars a size to be judged against). Each
car is about nine times the model it was, and a street packed kerb to kerb spends that
entirely on cars nobody walks up to while hiding the road, the kerbs and the markings under
a solid rank of metal. The two the activity boards name are both still there, which is the
one constraint here that is not a matter of taste.

**Per-prop, measured**: taxi 25.8k triangles (was 2.4k), sedan 25.0k, bus 7.1k, bishop's
crook lamp 5.0k (was 2.3k), near city building 8.6k (was 3.0k), far city building 4.6k,
Broadway theatre 20.9k (was 12.7k), Bond building 22.9k (was 13.4k), theatre front 12.5k,
subway entrance 6.5k (was 1.4k), storefront row 2.4k, street 2.3k. There is still roughly
half the envelope spare, which is recorded here as headroom rather than spent: the models
read correctly at the distances they are actually seen from, and tessellation nobody can
resolve buys nothing at any budget.

### Under the Sea, and how to make a world feel like a VOLUME

A tropical coral reef thirty feet down, modelled from a photograph, in
`src/props/SeaProps.js`, `src/props/sea/` + `src/worlds/sea.js`. One of the main ten, so the World Database
lists it; it can still be reached through the portal in the Park as well (see the New York section above for how a
door works).

**Everything specific to this world follows from one problem: it is the only world that is
not a landscape.** Every other preset is objects standing on a floor under a sky, and the
sky is empty because there is nothing in it. Water is a *material* the student is inside,
and the entire difference between this world and a blue field with fish standing in it is
four props that carry no information and teach nothing:

- **`waterSurface()` — the ceiling, and it is OPAQUE.** The instinct is to make water
  translucent; from beneath, a wind-rippled surface is a *mirror*, and you cannot see
  through it except at the steepest angles. So an opaque plane is both more accurate and
  free, where a transparent one at 360ft square would be the most expensive object in the
  app. It is self-lit (`emissive` + `emissiveMap`), because the sun is on the far side of
  it and without that the brightest thing in the scene renders as a dark grey slab.
  `castShadow = false`, or it seals the sun out of the entire world — the museum
  skylight's trap at world scale.
- **`lightShafts()` — additive quads, `fog: false`, and ALL LEANING THE SAME WAY.** Sunbeams
  are parallel; they only appear to fan out through perspective. The first version gave each
  shaft its own bearing and the result was unmistakably a laser show. `fog` must be off
  because three.js fogs a fragment *before* blending, so a fully-fogged additive fragment
  adds the fog colour onto a background that is already the fog colour and the far end of
  every shaft becomes a bright blue wall. They also have to be **wide** — narrower than
  about 1:10 against their length and a beam of light becomes a rod of glass falling
  through the water.
- **`marineSnow()` — a `THREE.Points` cloud**, one draw call for the whole volume, and the
  cheapest immersion in the file by a wide margin. Deliberately faint: turned up far enough
  to actually notice, it stops reading as debris and starts reading as a starfield.
- **`bubbleColumn()` — bubbles that GROW as they rise**, because the pressure squeezing them
  drops the whole way up. All of them in one translucent mesh.

**The `sea` theme's numbers are the other half of it.** The fog is by far the closest in the
app (30/155) and is the single biggest reason the world reads as water — open it up to the
Park's distances and it becomes a blue field. `hemiGround` is `0x9db2a8`, the *lightest*
ground bounce anywhere in this project, for two reasons that only apply here: light in
water is scattered by the water itself so it genuinely arrives from every direction, and
the floor is white carbonate sand, which is a far better reflector than grass. What forced
the number was the shark — its white belly faces down, so the sun never touches it and the
ground bounce is the entire light it gets. At a normal outdoor value the countershading
rendered as the same olive grey as its back and the animal read as a lump.

**The composition is the photograph's, and the pairing is the point**: reef wall across the
front-left, open sand to the right. The reef alone is a wall of clutter with nowhere to
stand back and look at it from; the open sand alone is a desert. The sharks are placed with
a `y` (15–20ft above the floor), which is what makes the world a volume rather than a
field, and the far one is smaller and half-lost in the fog — a single animal at a known
size gives the fog nothing to measure itself against.

The four primary models, and what carries each:

- **Reef shark** — the first dorsal has to be BIG with a concave trailing edge; hard-edged
  countershading; a heterocercal tail (upper lobe much longer, or it is a tuna); pectorals
  held out and down like wings, since it cannot stop swimming; five raked gill slits.
- **Moray eel** — the mouth never closes, because a moray has no gill covers and breathes
  by gaping. Built closed, the two tooth rows also interpenetrate into one welded saw, so it
  uses the same single-angle jaw swing the T. rex does. No paired fins anywhere: add
  pectorals and it becomes a fish.
- **Octopus** — the eye is the whole animal: a domed lens set high with a **horizontal bar**
  pupil, not a round one. Eight arms that each do something different (an even fan of eight
  is a fairground ride). Suckers are placed from each arm's own sampled curve, not from the
  tube's UVs, because a swept tube's Frenet frame twists unpredictably along a curling path
  and there is no fixed `v` that means "underside".
- **Sea star** — arms taper from a real disc, not from a point; flat on the bottom and domed
  on top; and the beaded tubercles are the animal, the same way the goose's feather edging is.

Traps this world hit that generalise:

- **A hole has to be built VOID FIRST.** `reefCave()` builds the five faces of the recess
  and then places rock around them from those dimensions. Built the other way — boulders
  with dark slabs shoved in behind — it produced neither a hole nor a cave: the slabs stuck
  out through the rock as black fins and the mouth was a two-foot slot with a boulder in it.
  The void is also deliberately **1.6× the opening**, because sized to match, its four
  straight edges land exactly at the gap and the cave reads as a black *rectangle* cut into
  the reef. Oversized, every edge hides behind rock.
- **Flat colonies are right on sand and wrong on a slope.** `coralGarden`'s `mound` option
  drapes a garden over a bommie (without it the rock stays bare grey and the coral rings its
  foot, which is exactly backwards — reef rock *is* old coral). But plates and encrusting
  mats are essentially flat, so on a mound's flank they lie against the rock and read as
  coloured stickers. Same colonies, opposite verdict, purely because of what they are seen
  against — so a draped garden picks from a different kind list. The lean is also capped
  near 17°: at the rock's true slope a coloured slab reads as litter dropped on it.
- **`SphereGeometry`'s height-segment floor is where the triangles go.** `ball()` floors at
  3, not 5, and that one character was worth about 60,000 triangles: nearly everything here
  is a *small* sphere asked for at detail 4 or 5 — a fish's eye, a tentacle tip, a tubercle
  — and a floor of 5 quietly made each one a 50-triangle ball a few inches across. The
  opposite bound matters too, though: at **4 width segments a sphere is square in
  cross-section**, and 130 anemone tentacles tipped with detail-4 balls read as pale cubes
  on sticks. Six is two dozen triangles and unmistakably a bead.
- **A near-field colony has to be big enough to have a shape.** Scaled down to a few inches
  the sand-level gardens between the spawn and the reef came out as scattered coloured chips
  — litter on the sand rather than life on it. Fewer and bigger is the fix, not more.
- **Open water gives a light orb nothing to be attached to.** Five orbs through the reef each
  read as a glowing ball hanging in mid-water — the Moon's lesson with no roof anywhere to
  rescue it. There is now exactly ONE in the world, buried *behind* the cave's back wall:
  orbs do not cast shadows here, so its light passes through the rock and lifts the recess
  off pure black while the core itself can never be seen.
- **Caustics need a MIN of wave trains, not a sum.** Summed, the strongest train dominates
  and the ceiling comes out looking combed; taking the minimum lights a pixel wherever any
  train is at a node, and the three families of bright lines overlap into the closed
  cellular web a real caustic pattern is. Every frequency must be an integer multiple of
  2π/size or the sheet's seam draws a straight line across the sky.

#### The rebuild: NO THIN SHEETS, NO OPEN ENDS, and a section that changes shape

Rebuilt against the i5/i7 target, the same pass Dinosaur Island had. The world was **271
calls / 484k drawn** and is now **277 calls / 1.53M drawn / 763k of geometry / 1.35ms of
CPU / 6 transparent meshes / 1 point light / 86 textures**, 160ms to build and 1.4s to load.
Draw calls barely moved, because every prop still merges to one or two meshes.

**Three things were capping the whole file and they only make sense together.**

- **Everything was `flatShading: true`.** It reads as low-poly art, and — exactly as on
  Dinosaur Island — it was also hiding the crossings where a dozen swept tubes intersect.
- **Every fin, blade and frond was a flat extrusion rendered `DoubleSide`.** A shark's
  dorsal at 0.07ft thick with a square edge is a piece of card, and edge-on it vanishes.
  `solidSurface()` replaces them all with closed lens-section solids and `DoubleSide` is
  gone from every animal in the file.
- **Every body was a constant-aspect sweep.** `taperedTube` sweeps a CIRCLE, so lateral
  compression could only be faked by scaling the finished sweep — one ratio for the whole
  animal. But a fish's section changes shape ALONG its length: a shark is round amidships,
  wider than deep across the head, and a thin vertical blade at the tail stalk.
  **`bodySweep()` splines width, depth above the axis and depth below it independently**,
  and it carries more realism than any amount of tessellation.

**The gap rules, which are the answer to "leave no open spaces", and every one is structural
rather than remembered:** `chain()` emits a tube per span, a socket ball at every interior
node sized from the BEND (`1/cos(phi/2)`, not from the fattest nearby radius) and a cap at
each open end; a tube stopping at a real thickness gets a ball and one tapering to 0 must
not; `spike()` is rooted; `dome()` sinks its equator; and `solidSurface()` closes its own
rim with BOTH windings — eighty triangles against a whole class of inside-out bug.

Traps this rebuild hit, most of which generalise:

- **`computeVertexNormals()` on a NON-INDEXED geometry can only compute FACE normals.**
  Everything from `PolyhedronGeometry` is non-indexed, so every rock in this world was
  flat-shaded whatever the material said, and subdividing only made the facets smaller.
  `mergeVertices()` first is the whole fix — and it drops the vertex count sixfold.
- **A wrapped grid's duplicated SEAM column needs its normals welded.** A swept body or a
  lathe has to duplicate the vertices at u=0 as u=1, because one vertex cannot carry both
  ends of the texture coordinate — and `computeVertexNormals` then treats the copies as
  unrelated and creases the surface exactly where it should be smoothest. On a reef mound
  that is a hard line from the apex to the sand, visible from across the world.
- **A garden draped over a mound and the mound itself must read ONE height function.** The
  first pass had the rock as a heap of random lumps and the garden assuming a smooth dome;
  they disagreed by several feet and a third of every draped garden hung in open water
  beside its own rock. `moundHeight()` is now shared, so the mound can be as irregular as it
  likes. Making the rock a clean half-ellipsoid instead was the SECOND mistake — that reads
  as a giant marshmallow, and satellites seated at a fraction of the local height sit
  *inside* it and contribute nothing.
- **Countershading cannot be a function of height alone.** A pectoral fin is a plate held
  well below the body's centre line, so every vertex on it — top face and bottom alike —
  sits at a height the belly rule calls white, and both pectorals rendered as solid white
  paddles. What countershading IS, is which way a surface faces, so anything outboard of the
  body takes its tone from its own **normal** instead.
- **`mergeColored` OVERWRITES a part's existing vertex colours**, which wiped a finished sea
  fan to white the moment it was handed back as one part. `mergeParts()` in this file adds
  `keepColor` and a per-part `tint` — and the tint is applied BEFORE the part's transform,
  so "distance from the axis" is measured from an axis that is still where it was authored.
- **A relief tile has to be sized to the SURFACE, not to the number of parts.** A mound
  shell's u runs once round fifty feet and its v across nine, so a square repeat of 6 put a
  nine-foot stone cell on the rock — which is not grain, it is another lump. Same arithmetic
  stretched the shark's denticles 3:1 into lengthwise streaks down its flank.
- **Encrusting growth is a COLOUR problem, not a geometry one.** There is almost no bare
  rock on a living reef, and covering a nine-foot mound in solids costs hundreds of them —
  fourteen mounds later that is the world's whole budget spent on scenery. A per-vertex
  paint of irregular patches does it for free. Two calibration notes: six saturated hues at
  full strength turns every mound into a pastel Easter egg, and the patch SCALE is a spatial
  frequency in feet — at 0.5 one patch spans twelve feet and a mound comes out as one flat
  wash.
- **A branching recursion cannot draw a net**, because it can only ever divide. A gorgonian's
  branches REJOIN, and without those cross-links a sea fan is a small purple tree. Link every
  node rather than only the tips, and collect the candidate pairs and SHUFFLE them before
  capping — an in-order pass spends the whole allowance on the first sub-branch the
  depth-first walk reaches, and meshes one corner solid while the rest stays bare.
- **A ceiling of caustics is a contrast problem.** A caustic web genuinely is a net of bright
  lines, and drawn at full strength that is what the sky reads as: lace wallpaper. Thirty
  feet of water diffuses it into soft dapple, so the highlight only ever sits a little above
  the water colour. Inverting the exponent to broaden the bright regions is the other wrong
  answer — most of the sheet goes bright and the pattern reads as dark speckles on white.
- **A sprawled octopus's web sags into the seabed.** Its arms are already almost on the sand,
  so a catenary of any realistic depth buried the one feature that separates an octopus from
  a spider. Clamp it above the floor.
- **Papillae scattered in unrotated coordinates on a mantle that IS rotated** hang in the
  water above the animal like flies. Keep the mantle's frame as a matrix and place onto it.
- **Colour on open sand is litter.** The five gardens between the spawn and the reef take a
  muted olive-and-ochre palette, because a handful of full-strength reef colours scattered
  on bare pale sand reads as rubbish dropped on it — and the reef's own colour then arrives
  all at once when a student reaches the wall, which is the point.
- **The reef has to be a WALL.** A ten-foot mound thirty-five feet away stands under ten
  degrees above a 5ft eye line, which is a rock. Height is also free here: a bommie's cost
  goes with its RADIUS, since that sets the crust count and the shell's ring spacing.

**`tools/export-preset-world.mjs` exists because of this rebuild.** A preset world is a list
of records and building it touches no geometry, so it runs in node — except that the ground
height under each object comes from raycasting the real terrain mesh, which needs a renderer
and a rendered frame. The tool calls `SceneSetup`'s own `terrainHeightAt` (exported for
exactly this) and builds TWICE: once to discover which theme the layout asked for, and once
for real. Skip that and every object comes out a foot off the sea floor, grounded against
the default theme's hills. Validated against the committed `dinosaur.json`: every prop,
option and x/z identical, y within 1/8 inch (analytic vs raycast-interpolated terrain).

### LoftKit, and the rebuild of Ancient Egypt / Ellis Island / Da Vinci's Studio

`src/props/LoftKit.js` is the shared solid-modelling kit those three worlds were rebuilt on.
It exists because all three failed in the *same* three ways, and one copy of the answer is
better than three: a hull that is a scaled tube, detail laid on a curved surface as separate
solids, and cloth built as a zero-thickness `DoubleSide` plane.

**CityProps keeps its own private originals and that is deliberate.** It is verified and
shipped, and refactoring 3,500 lines to import from here would risk world 9 for no gain a
student can see. Two implementations of `bodyLoft` therefore exist; the drift risk is
accepted and recorded rather than traded for that one.

**What it provides**: `solidLoft` (a closed solid whose SECTION CHANGES SHAPE along a
curving axis, with a `warp` callback), `loftSampler` (+ `tAtD`/`uAtB` inverses so anything
applied to a loft is placed by asking the loft where its own surface is), `grooveAt`,
`sweepProfile` on parallel-transport frames, `mouldedRing`, `extrudeOutline`, `revolve`,
`solidSurface`, `chain`/`spike`/`dome`, `gearWheel`, `tintGeometry`/`weather`, `mergeParts`,
`smoothed`.

Five bugs came out of this rebuild that are worth more than the models, because each one is
invisible in the obvious way and each cost a real amount of looking:

- **AN ODD PERMUTATION FLIPS HANDEDNESS, SO EVERY `axis: 'y'` LOFT WAS INSIDE OUT.** `'z'` is
  the identity; `'y'` and `'x'` move the third coordinate into another slot, which is a
  single transposition, and a mirrored basis reverses every cross product — so triangles
  wound counter-clockwise in the loft's frame come out clockwise in the world. Under a
  `FrontSide` material that does NOT look like a missing surface: the outward faces are
  culled and you see the far inner wall lit by its own inverted normals, which reads as a
  dark, muddy, roughly-right shape. It survived a first inspection on the Statue of Liberty
  and was only caught on the Sphinx, whose nemes came out flat dark brown while its vertex
  colours *measured lighter than the body's*. Fixed by XOR-ing the winding with the axis's
  handedness, not by re-ordering the mapping — re-ordering silently swaps which lateral `w`
  and `up`/`dn` mean and breaks every existing caller.
- **A CAP MUST NOT SHARE VERTICES WITH THE SIDES.** `computeVertexNormals` averages every
  face touching a vertex, so an extruded block's corners blended their two side normals with
  the cap's and tilted them diagonally outward. A plain rectangular block then shades like a
  pillow, and a wall built of them reads as a grid of **diamond studs** rather than as
  masonry — which is exactly how the valley temple and every mastaba first came out.
  Duplicating the rim for the caps costs 2n vertices and buys flat faces.
- **A CENTRE FAN, NOT A FAN FROM VERTEX 0.** A vertex fan is correct only for a CONVEX
  outline, and two of the shapes this kit exists to extrude are a GEAR and an eleven-pointed
  STAR FORT. Fanning a gear from a vertex on its root circle throws triangles straight across
  the tooth gaps.
- **A WARPED LOFT'S END CAP IS A VISIBLE ROSETTE.** The fan runs from the section's
  *un-warped* centre out to the *warped* rim, so wherever a warp is running the cap shows as
  a ring of scalloped wedges. It is still closed — but it has to finish somewhere you cannot
  see it. The Sphinx's body ended 0.7ft outside the chest meant to cover it and had a stone
  rosette sitting between its front paws.
- **A WARP THAT RECOVERS HEIGHT FROM THE SECTION IS AXIS-SPECIFIC.** `bandWarp` gets a
  point's height from `sin(2πu) × half-height`, which is right on a loft running along Z
  because its `up`/`dn` *are* the vertical. Reused on a loft running along Y those are DEPTH,
  and the same expression produces rings concentric about the vertical axis: the Sphinx's
  breast came out with a radial fan carved into it that read unmistakably as a scallop shell.
  On a vertical loft the height is simply `d`.

**Nyquist bit twice more, and the symptom was different both times.** The Sphinx's weathering
bands ran thirteen 0.9ft bands over the ~23 samples the +X flank gets from 46 sides — under
two samples each — and the body rendered as a featureless bar of soap rather than as anything
faceted. The nemes ran eighteen pleats at three samples each and rendered *dark*, because an
under-sampled warp computes garbage normals from near-degenerate quads. **A flank spans only
HALF a section's u range**, which is the arithmetic that catches people out: sides ÷ 2 is the
budget, not sides.

**Under a bright sky a dark surface cannot render dark.** The Ellis theme carries a
1.45-intensity hemisphere over a 2.2 sun, and a black hull authored at 0.10 albedo measured
about 45% grey on screen — so the steamship read as battleship grey and no amount of adjusting
the paint BANDS touched it, because the bands were never wrong. Ship's paint also is not
metallic: metalness 0.22 plus a `metal` relief at repeat 12 scattered a specular sheen across
the whole flank. This is the exact inverse of the CityProps `metalness: 0.9` trap.

**A WINDOW HAS TO BE BUILT FORWARD OF A SOLID WALL.** There is no CSG here, so a lofted brick
body has no opening in it and anything placed at a z inside the wall plane is sealed in the
brickwork. Ellis's three great Registry Room windows had their reveal 1.35ft back and their
glazing 0.5ft back and rendered as **bare brick with a stone frame round nothing**. Same rule
as Machu Picchu's niches: dark panel a hair proud, glazing proud of that, mullions proud of
that, architrave projecting furthest — the frame's own shadow is what reads as a recess.

**A DECK CANNOT BE WIDER THAN THE HULL AT ITS OWN STATION.** The steamship's planking was
laid `beam × 1.7` wide and `halfL × 1.5` long on a hull whose ends taper to 2.7ft, so at both
ends it hung feet out past the plating as one pale slab covering the black topsides. Clipping
each plank to the hull's own half-width along its run is what `tAtD` is for. The same fix
applies to the solar barque.

**A LOFT IS A CLOSED SOLID, SO ITS TOP IS THE DECK.** A white sheer strake defined only by
HEIGHT painted the whole weather deck as well as the sides — and at the bow, where the section
is narrow and tall, that came out as a broad flat white wedge reading as polystyrene stuck to
the front of the ship. Qualify the band by how far OUT the point is, not just how high.

**Paint bands follow the LOCAL SHEER, not absolute height.** The hull's sheer rises 3.5ft
toward the stem, so bands fixed in world Y are right amidships and wrong at both ends.

#### What each world's models actually needed

**Ancient Egypt.** The obelisk was **36 triangles** — a four-sided prism with a photograph of
glyphs on it, for the most heavily carved object in Egypt. It is now a lofted shaft carrying
real **sunk relief** (`sunkRelief`), which is the technique Egypt used outdoors because raised
carving goes flat by noon; the paint survives *in the cuts*, recovered in the tint by
comparing a point's radius against the section's nominal one. **Egypt was polychrome**, and
the six-mineral palette (Egyptian blue, malachite, red and yellow ochre, carbon black, gypsum
white) is one a student can learn — it is by far the most striking thing the palette widening
added, and it is visible on the Dream Stela from across the plateau.

The Sphinx's weathering bands are grooves derived from the section's own height, so they
cannot float off the flank the way eight box beams did. **The height budget is the thing to
get right**: the back is 44ft and the nemes tops out at 66ft, so the body takes two thirds and
the head and neck the rest. Built with the body's back at 13.0 of a 13.2 total the head had
nowhere to go and sat sunk into the shoulders.

Pyramids gained the RUIN — courses of visibly different heights, blocks missing from the
arrises, a rubble apron of fallen casing, a worn broken summit. Two traps: the notches were
placed on the CORNER diagonals at the face's half-width, but a square's corner is
`half × √2` from the axis, so every one floated *outside* the stone and six pyramids came out
furry; and the entrance's relieving gable was sized off `baseWidth`, which on Khufu made two
11ft slabs leaning off the side of the monument.

**Ellis Island.** Liberty's drapery was fourteen boxes stuck round a tapered tube; it is now a
fold field warping one lofted robe. **The drift has to be almost nothing** — 0.16·sin(2.1h) +
0.28h walked each fold half way round her and produced a barley-twist column. **Two fold
families at counts sharing no common factor** (8 and 19) is what separates cloth from fluting.
And the applied face features had to go: she stands 223ft off, so her head is six feet tall and
subtends about two degrees, at which size a modelled eyeball is one pixel and a DARK solid one
pixel across is a smudge. The two "sleeve gathering" domes at the top of the chest were the
loudest mistake in the file — a pair of dark hemispheres at chest height on a female figure
reads as exactly one thing.

`lampPost` gained an additive `lit` option (default TRUE, so every saved world is untouched).
Ellis was carrying **ten point lights on street lamps in a world set on a bright morning** —
more than either night world — and unlit it drops to two.

`standingSign` now shrinks its title and subtitle to fit. It drew both at a fixed fraction of
the panel height with no measurement, so "1907 — twelve million people came through this door"
arrived as "07 — twelve million people came through this do". Shared prop, so this quietly
fixes every world that has ever passed it a long line.

**Da Vinci's Studio.** This world was **199 draw calls for 63,000 triangles** — the worst
ratio in the app — because the small props each added legs and panels to a Group one mesh at a
time: a codex stand was FIVE meshes for 126 triangles. It is 185 calls for three times the
geometry now.

**A gear is its teeth.** The cart's gear train was a brass disc with 24 boxes round the rim, so
the machine this world calls the first robot — whose entire point is that it is PROGRAMMED by
pegs set between gear teeth — had no teeth a peg could sit between. `gearWheel` cuts root
circle, flanks and tips as one closed outline, and the cart now shows iron pegs in some gaps
and empty holes in the others, which is what makes it a thing you could change.

**The aerial screw is ONE helicoid**, not 56 box planks whose Euler order had to be defeated
(the old file's own comment records that the first attempt "rendered as an exploding heap of
splinters"). Sweep a radial line up a helix and the surface a screw sail IS falls out, with
real thickness and no orientation arithmetic anywhere.

`baulk()` and `lashing()` are why the frames read as worked timber: a Renaissance machine is
mortised square stock tied with cord, and a world built from cylinders reads as scaffolding
poles.

#### Performance, measured

| World | records | calls | drawn | geometry | textures | meshes | transparent | lights |
|---|---|---|---|---|---|---|---|---|
| Ancient Egypt | 65 (65) | 125 (114) | 731k (191k) | 612k (163k) | 36 (28) | 100 (97) | 3 (3) | 3 (3) |
| Da Vinci's Studio | 59 (59) | **185 (199)** | 259k (63k) | 169k (54k) | 56 (35) | **133 (160)** | 3 (3) | 3 (3) |
| Ellis Island | 57 (58) | 134 (122) | 312k (74k) | 226k (74k) | 28 (18) | 129 (133) | 4 (5) | **2 (13)** |

Baselines in brackets. All three sit well inside the ~1.5M / <1000 envelope, and Egypt's
612k is the highest — of which the **date palm is 26k planted fifteen times, about 390k, or
two thirds of the world's geometry for a backdrop at x = 98..154**. That is the araucaria trap
again ("a background prop's cost is multiplied by its placement count") and it is recorded here
as the first thing to trim if this world ever needs headroom.

**`tools/export-preset-world.mjs`** exported all three; `vite.config.js` carries a dev-only
`captureSink` plugin (`apply: 'serve'`) so a rendered frame can be POSTed to disk, because a
canvas can make a data URL but a page has no filesystem and a sandboxed viewer blocks a
download the page starts itself.

### The four world landmarks: Colosseum / Machu Picchu / Taj Mahal / Red Square

`RomeProps.js`, `AndesProps.js`, `TajProps.js`, `MoscowProps.js`. Ordinary presets in every
respect — the interest is in what they forced, most of which generalises.

**Scaling a building that does not fit.** `WORLD_BOUND_RADIUS` is 195ft, so the Colosseum
(615 × 510 × 157) is built at **1/3** and the Taj (240ft tall, 300ft plinth) at about
**1/2.4**, the same compromise Egypt makes at 1/5. Machu Picchu and Red Square are close to
TRUE SIZE, because a house is a house and a 155ft cathedral fits — what is compressed there
is the *ground between* the buildings, which is the right thing to compress: nobody
remembers how wide Red Square is and everybody remembers the domes. Every placard states
the real dimension, so the reduction teaches instead of misleading.

The Colosseum's one deliberately-preserved ratio is the **arch to the person**: at 1/3 the
ground arcade comes out 8ft tall and 4.7ft wide, so a 5ft student passes through it looking
the right size. Get that and nobody can judge the rest.

**`mergeColored` cannot compose two rotations, and an arcade needs three.** A voussoir is
rotated about Z to sit in its ring and then the whole arch is swung about Y to face out of
an elliptical wall; the part fields apply rotateX → rotateY → rotateZ in that fixed order,
which applies the swing FIRST and flings the blocks off the building. `RomeProps.xformed()`
bakes a full `Matrix4` into the geometry instead — the same escape hatch `gooseSolid()` uses.

**Even steps in an ellipse's parametric angle are not even steps along it.** On a building
whose signature is eighty identical arches, uniform `t` bunches the bays at the ends of the
long axis. `ellipseStations()` walks a fine arc-length table once and resamples it.

**A stepped bank must be SOLID underneath.** The cavea was treads and risers with nothing
below, and since nothing in this app has collision a student walks straight in under thirty
feet of seating and looks up at the underside of the marble. One open cone from the arena
edge to the top closes it. Then two things make it read as *seating* rather than as a ramp:
risers tinted darker than their own treads (a bank of seats is read almost entirely from
the shadow line under each row), and **radial staircases** cutting the rings into wedges —
without something crossing the horizontal lines it stays a ramp however many steps it has.

**Mortarless polygonal masonry needs a dark slab BEHIND it.** Inca ashlar built as polygons
with nothing behind them reads as a heap of river cobbles, because wherever two faces fail
to meet you see another block further back and every joint becomes a rounded edge. With a
solid backing the gaps become *joints*. Three numbers matter: the blocks are overfilled to
**1.42 × 1.34** (at the 1.22 first tried, four corners of backing show through per block and
it turns into crazy paving), they are 6–8 sided rather than 5–8, and each is rotated by
`π/sides` **plus a small jitter** so every block has a flat edge top and bottom. That last
one is what keeps the courses level while no two stones are the same shape.

**A recess cannot be cut back into a wall that is already solid.** `ashlarPanel` knows
nothing about niches, so a dark panel set behind the stonework simply disappears. Build the
niche FORWARD instead: dark panel a hair proud of the blocks, frame projecting further
still. The frame casts the shadow, and the shadow is what says "hole". (A dark box set
*proud* of the wall with no frame is the other failure — it reads as a black sticker.)

**Two roof-pitch traps, both silent, both in the same six lines.** Thatch courses rotated
by `atan2(run, rise)` — the angle from VERTICAL — sit 20° off the plane they are meant to
lie in and splay apart into a venetian blind. And the sign is per-side: a box's long axis is
bidirectional, so the *same* rotation that is right for the −Z slope is mirrored on the +Z
one. It is `side * atan2(rise, run)`. Section matters too: half a step thick and two and a
half steps long buries most of each course and reads as thatch; square-section bars spaced
about their own thickness are a woodpile from any angle.

**A retaining kerb must be built as steps, not as one raked slab.** A box tall enough to
retain a fourteen-step flight and long enough to run beside it is 20ft × 8ft, and tipped to
the rake it projects past both ends — a grey ramp lying on the grass.

**A horn does not taper to a point.** `andeanPeak`'s `(1-t)^1.9` is zero at the top, so the
last rings collapse into a needle. The profile bottoms out at a `summit` fraction (0.14) and
only the top tenth is rounded off — a dome sitting on a horn. Snow lines follow the ridges
(`t + sin(a·5)·0.06`), because a level contour reads as a knitted hat.

**A decorative gable is a flat plate with its point UP.** `MoscowProps.kokoshnik()` exists
because building one as a 3-sided cone laid on its side — which is what "rotate it to face
outward" produces if you are not thinking about it — turns every one into a horizontal
spike, and a cathedral with nine drums grows about a hundred white thorns.

**A LatheGeometry dome's texture must tile horizontally.** `u` runs 0→1 once round, so any
pattern whose left and right edges differ draws a seam straight down the dome. Every one of
`domeTexture`'s patterns is built from a whole number of repeats across the width.

**The nine domes are written out as a table, not generated.** A loop varying hue by index
gives eight domes that are obviously the same dome eight times, and "no two alike" is the
single most-repeated fact about St Basil's.

Composition lessons that cost a rebuild each:

- **A terrace bank is 31ft of stone and must not cross the arrival sightline.** Machu
  Picchu's first pass put two of them straight across it and walled the entire citadel off
  behind a rampart. Turned side-on they frame the walk in *and* you can read the steps.
- **Fog erased the mountain.** 55/330 is what a cloud forest looks like and it reduced
  Huayna Picchu — 300ft away and the reason anyone recognises the place — to a grey ghost.
  The atmosphere is carried by `cloud-bank` props lying in the valley instead, at around eye
  height: lifted into the sky they stop being weather and become lumps on the hillside.
- **Distance is set by HEIGHT.** St Basil's at 155ft needs 220ft of run-up or its domes sit
  above the top of the frame; the spawn moved, not the building.
- **Snow is a contrast problem.** Bare setts at near-black against a white terrain made Red
  Square a chessboard with a road down the middle. Wet granite under a winter sky is a mid
  grey, snow that has only been walked on is mostly still there, and three drift frequencies
  rather than two stop the swept edge drawing one clean sine curve across the whole square.
- **Check the arrival frame for things at 45–50°.** The Spasskaya Tower at x=-92 was 49° off
  and clipped by the bezel; the browser panel at 41° covered an activity board at 47°. A 70°
  *vertical* fov is only ~51° either side on 16:9, so 49 is not "just inside".

### The Machu Picchu rebuild, and a SHIPPED MODEL as a record kind

World 21 rebuilt against the i5/i7 target: every prop remade at much higher fidelity, the
palette widened, and the three procedural llamas replaced by a supplied `Llama.glb`. It was
**60 records / 126 draw calls / 240k drawn / 183k of geometry**; it is now **77 records /
262 calls / 1.27M drawn / 928k of geometry / 177 meshes / 85 textures / 5 transparent / 3 point lights**,
23.3KB of world file. Draw calls roughly doubled for five times the geometry, which is the
right direction: every prop still merges to one or a few meshes.

**`AndesProps.js` IS NOW A BARREL over `src/props/andes/`.** Four families at 500-1,100
lines each — `peaks`, `masonry`, `buildings`, `ground` — plus `llama-retired`. Merged into
one file that is 3,500 lines with four sets of private helpers competing for names in one
scope. The split is by VIEWING DISTANCE, which is also how the fidelity budget is argued:
`peaks` is read at 170-300ft and spends everything on silhouette, `masonry` is read at arm's
length and spends it on the face of the stone. `props/index.js` imports the namespace, so
every `PROP_BUILDERS` key is unchanged and no saved world can tell.

#### A supplied model, baked and shipped: `startup-llama`

**The llamas are a NEW RECORD KIND, not a prop, and not embedded bytes.** `startup-llama`
joins `startup-library`/`startup-tree`/`startup-billboard` in `WorldStore.rehydrateOne()`:
the model is fetched from `public/llama/` on every load and the record carries only a
transform, a `targetHeight` and an `options` object. Seven llamas therefore cost ONE 117KB
fetch and about 200 bytes of world file between them. Embedding the glb in `gltf` records
instead would have put a base64 copy in each of the seven, in IndexedDB, in every export and
in every copy a student sends a classmate.

**The `options` field is new on a startup record and is the only one that takes it.** The
other three loaders take no arguments, and every record written before this simply has none,
which is why `rehydrateOne` reads it with `?.` and the loader defaults it.

**THE SUPPLIED FILE WAS 1,053,804 BYTES FOR 2,060 TRIANGLES.** 26 animation clips, a
46-joint skeleton and a pile of IK/pole-target nodes — none of which this app can use, since
there is no `AnimationMixer` anywhere in it. `tools/bake-llama.mjs` evaluates the skin once
at the bind pose and writes plain geometry: **117,656 bytes, 89% smaller, same 2,060
triangles.** Two things about that bake:

- **Normals are transformed by three's OWN skinning expression**, the upper 3x3 of
  `bindMatrixInverse * (sum w_i * boneWorld_i * boneInverse_i) * bindMatrix`. An
  inverse-transpose "correction" is more textbook-correct and would shade differently from
  the file it replaces. Verified vertex by vertex against the original: **mean normal dot
  1.000000, worst 1.000000, max position error 2.7e-5** on a 5.43-unit model.
- **The bind pose already faced +Z**, which is this project's own convention, so nothing
  had to be reoriented. It is re-centred to base-on-ground and x/z-centred at bake time.

**ONE FILE BECOMES A HERD, because the fleece is recoloured by MATERIAL NAME at load.** The
model ships a three-tone scheme (`Main`, a lighter `Main_Light`, a much darker desaturated
`Main_Dark`) and `llamaFleeceTones()` reproduces those two RELATIONSHIPS rather than picking
three flat colours — measured off the file, Light is Main at +0.057 lightness and Dark is
Main at 0.62 of it with the saturation pulled out. Whatever fleece a record asks for, the
model's own shading survives. Two traps:

- **HSL is read and written in sRGB explicitly.** Colour management is on, so the working
  space is linear-sRGB where "lightness" is not the perceptual quantity those offsets were
  measured in. Left to the default a white llama comes out grey.
- **The BYTES are cached and the Object3D is NOT**, the same one-level-lower rule
  `SurfaceTextures.js` follows. `disposeObject3D()` destroys a removed object's geometries,
  materials and maps outright, so a shared Object3D would be torn out from under every other
  llama the moment one was deleted. An ArrayBuffer is not a GPU resource.

**The woven pack blanket is draped by RAYCASTING the animal**, not by hand-picked
coordinates — the "ask the host where its surface is" rule that `RobotProps.onShell` and the
volcano's `surfaceAt` exist for. It is a CLOSED solid (outer face, inner face and a rim strip
all the way round): measured, **0 boundary edges**. A zero-thickness sheet is invisible
edge-on and leaves an open boundary, which is the one thing this rebuild was not allowed to do.

**`llama` the prop builder is RETIRED, NOT DELETED** (`andes/llama-retired.js`). The key is
persisted — it is inside every copy of world 21 already saved, downloaded or shared — and
`buildProp()` throws on an unknown name, so deleting it would turn three objects in somebody's
saved world into three console lines. Same rule the retired `moveX/moveY/moveZ` blocks follow.

#### What the rebuild cost, and the traps it hit

**A VERTEX COLOUR IS LINEAR, AND THAT IS THE MOST EXPENSIVE MISTAKE IN THIS FILE.** Three
separate props were written with tint expressions returning 0.5-0.9 as if those were sRGB
values: the fountain apron rendered as a sheet of white paving, the Intihuatana — a hero
teaching object — as chalk, and the temple's bedrock as pale concrete. 0.55 linear is 0.78
sRGB. The wall beside them measured 0.39. Anything computed as a bare `k` and written into
a colour attribute has to be pitched in LINEAR, or converted.

**A PALETTE AUTHORED FOR FLAT FACES CLIPS ONCE THE FACES ARE DOMED.** The granite constants
(0x9a958c through 0xc0bbaf) came straight from the pre-rebuild file and were fine there.
With `ashlarPanel` giving every block a pillowed face that catches a highlight, under this
world's 2.75 sun plus a 1.5 hemisphere the walls rendered as pale cushions — bubble wrap.
Darkened about 22% across both `masonry` and `buildings`. The peaks had the identical
problem and were worse: authored 0xa89a84 to 0xc0b6a6, the hero rendered as a **white chalk
spike**. Same trap VolcanoProps hit with marble, and the inverse of Ellis Island's black hull.

**THE FOG WAS STILL EATING THE HERO.** This world had already been moved off 55/330 once for
exactly this reason and had not been moved far enough: at 70/520 the peak 296ft from the
spawn was a FIFTY PER CENT blend into the sky. It is 110/800, the citadel inside 200ft is
essentially unfogged, and the atmosphere is carried by the `cloud-bank` props — which is what
they are for.

**A CLIFF BAND MUST BE ABLE TO DIE.** The first pass phase-shifted the bands by ±0.45 of a
band, which wobbles them and leaves every one a continuous ring: both ridge peaks read
unmistakably as WEDDING CAKES, and because vegetation was gated on slope and the bands make
the slope, the green striped along the same rings. Fixed by swinging the phase ±1.2 bands (so
a band on one flank lines up with the GAP on another), by a per-bearing amplitude that goes
to ~0.16 on some bearings, and by breaking the vegetation's correlation with a patch field.
`tb` stays continuous in bearing however far the phase swings, so a big swing costs no cracks.

**...AND THEN THE SAME SWING SHATTERED THE SUMMITS.** The ridge profile `cos(x·π/2)^0.75` has
an unbounded derivative as x→1, so near the top a small wander in the height the profile is
READ at becomes a huge wander in radius. Measured on both ridge peaks: in t = [0.80, 0.95)
nearly a third of adjacent radial samples stepped further than the arc between them (worst
3.13ft of radius over 0.19ft of arc), adjacent normals reached 148° apart, and the top of both
peaks — the part standing against open sky, the only part that is pure silhouette — came out
as a ring of thin radial fins speckled black and white, with the snow line painting it. The
band mix now fades out from t=0.58 on the concave branch and 0.90 on the sugarloaf, whose
`SUMMIT` floor makes it immune.

**A TEXTURE WHOSE TILE IS SMALLER THAN THE MESH MIPS TO A FLAT MULTIPLY.** The peaks' canopy
map was added because a vertex tint can only resolve ~11ft patches and 11ft green blobs read
as camouflage — and then it inherited the peak's own UVs, which are built for the relief bump
(u tiles ~43 times round, v every 9ft). One texel came out at **0.42 inches** and the
"crowns" at under two. Measured, the tile's mean was 0.961 with an sd of 0.024 and at 296ft
one texel was 0.077 screen pixels: the GPU mipped it straight to its mean, so the whole map
was a uniform 4% darkening and solved nothing. It carries its own `repeat` now (~65ft tile),
and `uTiles * repeat.x` is kept a whole number or the wrapped seam stops landing on an
integer u and draws a line down the mountain.

**A GATE WIDE ENOUGH TO CLEAR A DOOR IS WIDER THAN THE NICHES' OWN SPACING.** `incaWall`
spaced its niches across the full width and skipped whichever landed on the doorway; at
`width/(niches+0.7)` two niches sit at 0.185·width while the gate is about 0.28·width, so
BOTH were skipped on every doorway wall. Measured, the wall built byte-identical geometry at
`niches: 2` and at `niches: 0`, and both of this world's doorway walls were a blank field of
stone with 26 lines of comment above describing a feature that never rendered once. Niches
are spaced over the PIERS now, which cannot fail that way because a pier is by construction
the part of the wall that is not the door.

**A REJECTION SAMPLER WITH A FRACTIONAL GAP IS SCALE-INVARIANT.** `ichuGrass` used
`minGap = radius * 0.42`, and the number of points that fit at 0.42R inside radius R is a
constant near 14 whatever R is — so `count` saturated and was inert above it. Measured, the
default (radius 5, count 18) built 14 and the world's own call (radius 6, count 20) built 13
and 16: every ichu patch on the ridge was a third barer than the layout asked for, and
doubling `count` to compensate returned the identical clumps. The gap is a foot now, in feet,
and the sampler relaxes and retries rather than silently under-delivering a PERSISTED option.

**NYQUIST, AGAIN, ON A DIRECTION VECTOR.** `smoothNoise3` has a period of one lattice unit,
so a unit direction scaled by k traces 2πk cycles round a sphere's equator. The Polylepis
foliage puff ran k = 3.2 against 12 azimuthal samples — 0.6 samples per cycle, fifteen times
past the nine this project requires. It did not make fine foliage, it made aliasing: adjacent
equator radii jumped 0.31ft over a 0.63ft step, a 27° surface tilt of pure noise that
`computeVertexNormals` then smooth-shaded into blotches reading as a rendering fault. Crown
texture comes from having twelve puffs, not from denting each one.

**A REGULAR COLOUR CYCLE TURNS A MASS BACK INTO SLATS.** `incaHouse`'s thatch is thirteen
overlapping wavy bars — already a mass — coloured `[mid, dark, pale][i % 3]`, which is a
light-dark-light band every three rows. That stripe, not the geometry, is what made every
roof in the village read as painted planks. A seeded pick over a tighter range, dirtier
toward the eave, reads as one weathered thatch.

**THE PEAKS DO NOT CAST SHADOWS, and that is 17% of the frame.** Every mesh is drawn twice,
main pass plus the sun's shadow map, and three peaks are 247k triangles of the world's 950k.
They stand 170-300ft out with the sun high and behind them, so what they would cast falls
away from the citadel and off the back of the world. They still RECEIVE, which is free.

**`LoftKit.tube()` was wound inward**, found while rebuilding `ground.js`. It is fixed at the source now (see "The main
ten"); `ground.js` still carries its own swept solid.

**AN INVERTED TRAPEZOID ON THE HERO BUILDING.** `bd_place` composes `T·Ry·Rx·Rz`, so a
`Math.PI` yaw flips the local X axis and a Z-roll applied with it leans the jambs the WRONG
WAY. The Torreon's back doorway therefore splayed OUTWARD as it rose — measured, a clear
opening of 2.40ft at the sill and 3.12ft at the head, when it must be 3.72 → 2.98. That is
the one feature this whole world exists to teach, upside down on the hero building, while the
house door and both Torreon windows were correct — so a student comparing them saw the temple
contradicting every other opening on the site. **The roll must be negated whenever the yaw is
π.** Better still, bake the matrix in the order actually wanted rather than relying on a fixed
Euler order — the trap `RomeProps.xformed()` and `gooseSolid()` both exist to escape.

**A BACKING SLAB MUST BE THINNER THAN WHAT IT BACKS.** `incaHouse`'s gable backing was
extruded the full `WALL`, so it spanned exactly the same ±WALL/2 that the coursed blocks —
`WALL * 0.92` wide — are centred in, leaving it 0.86in proud on BOTH faces. Both gable ends
of all five roofed houses rendered as one flat near-black triangle from eaves to ridge, and
the block loop that builds them was invisible from anywhere, inside or out. `ashlarPanel`
already had this right (`MS_BACKING_FRONT` 0.14 against `MS_FACE_Z` 0.42).

**A TANGENTIAL OFFSET ON A CURVED WALL IS A CHORD, AND A CHORD FALLS OUTSIDE THE CIRCLE.**
The Torreon's drilled bosses were stepped `off` sideways from the window centre and then
seated along the WINDOW's radial, which leaves them `r(sec θ − 1)` proud — 0.71ft at 3.8ft
round a 10.5ft wall, measured as 0.31ft of open air behind every one. Four pale nubs hovering
off the masonry, each casting its own shadow, which is exactly the failure their own comment
claimed to avoid. Place by BEARING (`a2 = a + off / r`) and yaw the boss by `a2`. They were
also far too big: a 0.52-radius knob projecting six inches on a 12ft tower is not a tie point,
it is a ball on a stick, and four of them round two windows read as eyes.

**`tools/check-andes.mjs` is the regression check for all of this**, and it exists because
"leave no open spaces" is mechanically testable: an edge used by exactly one triangle is a
hole. It welds by POSITION, not by index — a merged geometry keeps each part's own corner
copies, so an index-based count calls a closed solid open — and it runs TWO cell sizes and
takes the minimum, because a vertex sitting exactly on a lattice boundary in one grid will
not in the other. **Do not add a half-cell offset to the key**: that shifts the lattice and
splits vertices that share a position, which invents boundary edges — it reported 324 on a
peak that has none. Current state: every solid in the world is closed, and the only two open
meshes in it are the fountain's translucent water JET and `andeanFlowers`' DoubleSide petal
discs, which are surfaces rather than solids and are supposed to be open.

**Per-prop, measured**: andean-peak 82.4k triangles each (was ~1.6k), inca-terraces 55.2k
(was 23.0k, of which crops are most — `crops: 'none'` drops one to 22.8k), inca-house 12.5k,
andean-flowers 11.8k, polylepis-tree 11.3k, ichu-grass 8.4k, granite-outcrop 5.9k (was **48**),
temple-of-the-sun 28.9k, terrace-crop 13.4k, intihuatana 11.2k, cloud-bank 7.2k, inca-wall
4.1k, inca-fountain 5.4k, inca-stairs 2.5k, **startup-llama 2.5k**. The hero llamas are 2% of
the world's geometry, which is what a supplied 2,060-triangle model costs; the hero mountains
are 26%.

### Inside an Animal Cell, and Inside a Twister

`CellProps.js` / `cellLayout()` and `StormProps.js` / `twisterLayout()`. Both are gallery
worlds: they are in `PRESET_WORLDS` (so they can be built and exported) and deliberately
**not** in `MENU_WORLDS`.

**A prop can now ship WITH a program on it, and the twister is why.** `prop()` takes a
`program`, `toRecord()` passes it through, and `WorldStore.addAndRun()` starts it on load
with no new code path — so the funnel is turning before anybody clicks anything, it gets a
green ▶ like any other programmed object, and a student can open it and change the number.
It survives export into a world file, which is verified rather than assumed: the downloaded
copy rehydrates with the runner active. Blocks go through `createBlockInstance()` and never
an object literal, so every param comes from the block's own schema — a hand-written block
that omits one renders an empty field the moment the editor opens it.

**`forever` yields once per pass ON TOP of the yield from the block inside it**, so one
turn of `forever { rotate N }` costs two frames and the effective rate is **N/2 per frame**.
That is deliberate in the runner (it is what stops a `forever` holding an empty body from
hanging the tab) and it silently halves every program written this way. Measure it; do not
compute it.

**A surface of revolution spun about its own axis is pixel-identical at every angle.** A
smooth grey cone rotating at any speed is a smooth grey cone standing still, so "animate the
tornado" is a GEOMETRY problem before it is an animation one. `helicalShell()` corrugates
the funnel into ribs whose phase shifts with height — a helix, not flutes — and the three
nested shells are wound at *different* rates so they shear past one another. Two
sub-vortices spiral up the outside and the debris at the base is individual chunks rather
than a haze. Any one of those alone would carry the spin; none of them would.

**A CUTAWAY shell cannot use `FrontSide`.** Looking into an opening means looking at the
*inside* of the far wall, and the inside of a sphere is its back faces: culled, so the whole
interior vanishes and all that is left is the two rim arcs of the cut. The nucleus rendered
as a pair of purple claws with a ball floating between them until this was found. The
lungs' `FrontSide` rule is for CLOSED shells and does not transfer — `shellMaterial()` takes
a `cutaway` flag for exactly this.

**A near sign competes with a far landmark on ANGLE, not on size.** The welcome board is
12ft wide on 9.2ft posts, so from 14ft its top subtends ~25° — *more* than the 50ft nucleus
does from 108ft — and it hid the hero object of the world completely. The fix is to push the
board back, not to shrink it. Both worlds had this and both are fixed by distance.

**`rotY` cannot lay an upright model down.** The mitochondrion was authored along Y with the
layout meant to tip it; `rotY` spins about the vertical, so it stayed a barrel on end however
much it was turned. A record carries only `rotX`/`rotY` and the base-on-ground convention
fights `rotX`, so the tipping belongs inside the builder.

**Damage carries no identity on its own.** The farmhouse tore all four walls evenly and came
out as a ring of grey battlements — unmistakably a ruined castle. One INTACT gable end with a
chimney and a window is what makes it a house; the storm side then tears away from there.

Two more, both cheap to re-hit: `welcomeBoard` and `organelleTag` drew their text at a fixed
size with no measurement, so an over-long line ran off both edges clipped mid-word — both now
shrink to fit, and `welcomeBoard` measures *before* `blockH` so the vertical centring still
holds. And the cell's scale is consistent across the five main organelles with every label
stating the real micrometre figure; the free ribosomes are the one exception and **their own
label says so**, because at true scale they are three inches across.

### Whimsical World and Space Station Survival

`WhimsyProps.js` / `whimsyLayout()` and `StationProps.js` / `stationLayout()`. Gallery worlds
— in `PRESET_WORLDS`, deliberately not in `MENU_WORLDS`. One is five *coding* challenges, the
other five *building* challenges, and both are led by colour.

**The best first coding challenge is CHANGING a program, not writing one.** The carousel is
already turning when a student arrives (a `program` on the prop, the mechanism the twister
introduced), and board 5 is "open it and change one number". Four boards ask for a program
from nothing; the fifth asks for an edit, and it is the one that works for the student who
has never done either. It also means the first thing anyone sees in this world is a program
running, which no amount of signage says as well.

**A planet you are orbiting has to have its CENTRE above the horizon.** Not a framing
preference — the only arrangement that reads as a sphere. A flat deck with the eye 5ft above
it hides everything below about −2°, so a planet centred lower is cut *above* its own
equator, and a circle cut above its equator is a dome. Mars was built three times and the
first two were hills: radius 150 at 320ft was a hill close up, radius 400 at 780ft was a hill
700ft wide. 340ft at ~780ft with the centre ~6° up spans 48° across, reaches 28° up, and
curves back in on both sides.

**The station theme paints the TERRAIN OUT.** `groundLow`/`groundHigh` are near-black, so the
only floor is the 230ft-square `station-deck` prop and everything past its edge is space. Left
at deck grey the terrain ran to the horizon and gave Mars a flat line to sit on — which is the
other half of why it read as a hill. It is the one theme whose ground is not meant to be seen.

**The sun is on the student's side here**, which no other outdoor world does. A planet takes
the same directional light as everything else, so a sun behind it lights its far side and
hands the arrival view a dark disc.

Traps, most of them re-runs:

- **A partial `SphereGeometry`'s phi is measured from −X, not +Z.** The EVA suits' gold
  visors were authored around phi = 0 and sat on each suit's left ear, so every one presented
  a blank white ball to anyone walking up. And a visor must be BIGGER than the helmet it
  covers — at a hair under, it is sealed inside the shell, the same mistake as a window on
  the inner face of a wall.
- **A dish must open toward the walk-up, and then it needs `DoubleSide`.** Turned the wrong
  way, `antennaDish` rendered as a smooth white egg on a post (`MarsProps`' relay dish, again).
  Turned the right way it rendered as a hoop with three spokes and no dish, because the
  surface you now see is the cap's *inside* — its back faces. Note `BufferGeometry.rotateX`
  turns about the geometry's origin, so a cap has to be seated with its vertex at the origin
  before it is tipped.
- **A window module built as mullions with panes between them and nothing behind is a box.**
  The cupola's six dark panes *were* its drum — a blue shipping container on a white pedestal.
  A cupola is a white pressure vessel that happens to have windows, so the solid wall goes in
  first and the glass sits proud of it, narrower and shorter than its bay.
- **Draw a planet from soft fills, never outlines.** Craters and shield volcanoes as stroked
  circles — which is how a crater is drawn on a *diagram* — turned Mars into a screenful of
  soap bubbles. A bright crescent offset inside a dark disc, the second attempt, did the same.
  Filled, faint, slightly elliptical, no rim.
- **A dark arc under two dark patches is a smile under two eyes.** Valles Marineris at the
  width and contrast the feature deserves on a map gave the planet a face. It is now a thin
  scar you notice second.
- **A large smooth gradient needs grain or the JPEG bands it.** The gallery screenshot came
  back with broad vertical bands across Mars that are not in the render. A pixel of noise
  across the texture fixes it and reads as dust.
- **Axial tilt is what makes a polar cap exist.** Upright, the north pole sits exactly on the
  top limb and the cap paints a sliver a pixel or two deep. The `rotate` block turns the root
  about the world vertical, so a tilted child precesses rather than spinning on its own axis —
  at 0.04°/frame that is one circuit in over two minutes, and the cap is worth the pedantry.
- **Both worlds' arrival frames had to be cleared twice.** Whimsical World's welcome board sat
  56° off the sightline (outside the ~51° a 16:9 screen sees) and was clipped by the bezel with
  a lollipop tree in front of it; the station's bay 3 board sat two degrees off it and hid the
  entire station. The five bays are now an avenue down both sides with the middle strip empty —
  which is also what a world full of construction needs, since a fresh piece lands
  `PRIMITIVE_SPAWN_DISTANCE` ahead and spirals out.
- `tutorialBoard` takes a `postColor` now. Dark iron is right in every outdoor world and is
  timber-on-a-deck in orbit.

**Performance**: Whimsical World is 40 records / 134 draw calls / 127k triangles; Space Station
Survival is 44 / 156 / 95k. Both world files are well under 20 KB.

### The Constellations and Telescope Observatory, and how to render NIGHT

`SkyProps.js` / `constellationsLayout()` and `ObservatoryProps.js` / `observatoryLayout()`.
Gallery worlds — in `PRESET_WORLDS`, deliberately not in `MENU_WORLDS`. They are the app's first
**dark** worlds, and they share a sky: `milky-way`, `moon-in-sky`, `sky-constellation` and
`sky-star` are `SkyProps` keys used by both layouts.

**ONE TABLE OF REAL STARS FEEDS FOUR THINGS.** `CONSTELLATIONS` in `SkyProps.js` holds eight
figures as chart-accurate positions plus real magnitudes and spectral classes, and it is used
by the walk-up board, by the giant sky pattern, by the planisphere's printed disc and by the
`chart-table`'s paper map. That it is ONE table is why they agree: Orion on the board is the
same Orion overhead with Betelgeuse the same red. Anything that edits star data edits it once.

**A `MeshBasicMaterial` SPHERE IS A FLAT DISC**, and that ruined the first pass of this world.
An unlit material gives every pixel the same colour, so a star core rendered as a hard-edged
coloured button and a bigger translucent sphere around it added a second hard edge — a row of
buttons with rings, nothing reading as light. What the eye recognises as a star is the
*gradient*, so the bloom is a **textured quad**: one painted radial falloff with four faint
diffraction spikes, merged per figure, tinted per star by `map × vertexColors` (the multiply
this file usually warns about, used deliberately, exactly as the flower beds do). Stars keep a
small sphere core as well, which is what gives a board's stars presence as objects standing off
its face.

**In a dark world every surface that carries information must be emissive or unlit.** A lit
panel at night is a dim panel. Every board, placard, chart and screen in both worlds is
emissive; every star, label, milky way and moon is `MeshBasicMaterial` with `fog: false`, or the
sky fades to the fog colour and the constellations dissolve.

**Neither theme is as dark as night really is.** Both were tuned down and then brought back up:
at a physically plausible hemisphere fill the observing field read as a void with signs floating
in it, and a student could not see the ground they were walking on. What matters is what a
dark-adapted eye *reports* — you can see your feet, and colour is nearly gone.

**A NIGHT WORLD NEEDS A COMPASS DECISION, and it is not reversible.** North in The
Constellations is **+Z**, which is behind a student who spawns facing −Z. Facing away from the
pole means facing SOUTH, which is where the bright winter constellations are — so the arrival
view is Orion, given away before anything is read, and Polaris, Ursa Major and Cassiopeia are
over the entrance, which makes "turn round" an instruction with a payoff. The Polaris sight
stands 16ft *behind* the spawn.

**The sky is ONE SEASON, and that is a correctness rule.** Orion and Scorpius are never up
together. Hanging all eight figures overhead at once would put a plainly false sky over a world
whose whole job is teaching what is really up there, so only the winter and circumpolar figures
are in the sky, a placard says exactly why, and the planisphere is the tool that answers it.

**The Moon is FULL, after two failed phases.** A phase is a range of longitudes, so which part
of it faces the camera depends on where the layout hung it and how the prop is turned — every
angle but the intended one gave a bright ball with a dark bite out of one corner. Painting the
dark side near-black made it a *hole in the sky* (darker than the sky itself); erasing its alpha
made it a hole wherever the sky was dark, which is most of both worlds. A full Moon reads
correctly from every angle and is right for both — a full Moon rises as the Sun sets.

**The Milky Way is three quads showing three THIRDS of one texture**, not three copies of it.
The sheet is faded to nothing at `u = 0` and `u = 1`; with three copies every panel ended at
full brightness and the band had two hard diagonal cuts across the sky. It also has to be tipped
most of the way to horizontal and run roughly north-south through the zenith: hung upright and
east-west it crossed one corner of the frame as a tapering wedge, which the eye insists on
reading as a comet.

**The dome and the telescope are SEPARATE OBJECTS running the same program**, and that is the
observatory's whole idea. `observatory-drum` is fixed (door, walls, stone base), `observatory-dome`
sits on it with an `absoluteY` and `forever { rotate 0.05 }`, and `great-telescope` carries the
same number — so the slit stays in front of the tube, which is what a dome is FOR. The drum's
door and the dome's slit are both authored on +Z but given *different* yaws: a building whose
door and shutter line up perfectly reads as one object.

**A FLAT SIGN ON A ROUND WALL MUST BE TANGENT, AND PLACED BY AZIMUTH.** Both wall signs were
first positioned in Cartesian coordinates with a hand-guessed yaw, and because a chord cuts
inside the circle it joins, one end of each sank into the corrugation — the Greenbush wordmark
rendered as "GREENBUS", clipped dead straight by the wall it was mounted on. `observatoryDrum`'s
`mount(object3D, azimuth, y)` fixes it by construction: a tangent's points are all further from
the axis than the point it touches. Note the yaw is the azimuth *itself*, not its negative —
`CylinderGeometry` measures theta from +Z as `x = r·sinθ`, the same convention `rotation.y` uses.

**Astrological sign characters (U+2648…) are COLOUR EMOJI.** A canvas draws them from an emoji
font that ignores `fillStyle`, so twelve engraved brass zodiac sectors came out as twelve purple
stickers on the hero model. Anything drawn on a canvas texture here has to be ordinary text or
drawn geometry — which also applies to the Greenbush mark, drawn in code rather than shipped as
an image file so the world file stays a few kilobytes.

**Two coplanar rings z-fight, and it looks like a material bug.** The armillary's zodiac band was
built at the ecliptic ring's exact radius; the two shimmered violet along their whole
intersection. The band now sits inside the ring, which is also what the real instrument looks
like — the ring is structure, the band is the plate it carries.

**Interior scale is set by what has to FIT.** The dome started at a photo-accurate 26ft, which is
right for a real 36-inch and wrong for this app: a student who walks in is already at the
telescope with nowhere to stand back. At 30ft it is a room. The truss length is likewise set by
clearance rather than by optics — lengthen it and the tube goes through its own roof, which is
invisible outside and unmissable from the floor. The floor stays at ground level, the shell sets
`castShadow = false` (or the dome caps the building), and curved zero-thickness shells set
`receiveShadow = false`.

**All three orbs are INSIDE the dome and there are none on the site.** A 30° slit at dusk is
nowhere near enough to read a room by, and the interior is the whole reason the building has a
door. Outdoors gets one hooded red lamp, which is what a real observatory site allows itself —
and both worlds have a placard on why: red light barely touches rhodopsin, and dark adaptation
takes twenty to thirty minutes to build and one glance at white light to destroy.

**An orb is a visible glowing ball.** One hung on the arrival sightline reads as a bright
artifact floating beside the hero model rather than as lighting — and one placed at the
armillary's own position sits *inside* the rings next to the Earth at the centre of the
instrument.

**Performance**: The Constellations is 40 records / ~185 draw calls / 71k triangles / 29
transparent meshes / 4 point lights; Telescope Observatory is 45 / ~290 / 202k / 13 / 5. Both
world files are about 15 KB — the whole star and sky machinery costs nothing to store because
every star is a name and a number in `CONSTELLATIONS`, rebuilt on load.

### Seattle Center, and a world about a SKYLINE

`SeattleProps.js` + `seattleLayout()`. A gallery world -- in `PRESET_WORLDS`, deliberately not
in `MENU_WORLDS`. Three hero models (Space Needle, International Fountain, Monorail), the
Pacific Science Center carrying the three coding challenges, and the campus round them.

**This is the first world dominated by ONE OBJECT SEEN FROM 220FT**, and that moves the whole
budget. Every other world here is things you walk between; this one is a 151ft tower in the
middle distance, and detail that lives in a surface -- grain, weathering, tooling -- is
invisible at that range. What reads is SILHOUETTE and PROFILE: the wasp waist of the tripod,
the flare of the saucer's underside, the step of the halo. So the Needle spends its triangles
on a 120-sided saucer and a nine-station leg loft and almost none on texture, while the
fountain, the science exhibits and the planting -- all things a student stands next to -- get
the surface work instead.

**Scale**: Needle 1/4 (151ft), fountain 1/3, arches 1/2.4, monorail near full size because a
train is the one thing whose size a student already knows. Every placard states the real
figure.

**The 1962 colours are a real, named, teachable palette**, which is what this world adds:
Astronaut White, Orbital Olive, Re-entry Red and Galaxy Gold. The tower is painted as it is
today -- white with the gold roof it got back for the 50th in 2012 -- and the placard names
all four. MoPOP's six anodised metals and Chihuly's glass hues carry the rest.

**Five bugs came out of this build, and four of them are silent in a way that matters more
than the models:**

- **`extrudeOutline` IS CENTRED ON ITS OWN DEPTH**, running from `-depth/2` to `+depth/2`.
  That is right for the mouldings it was written for and a trap for anything authored from
  the ground up: the science pavilion's floor sat 7.8ft underground, the Armory's 9.5ft, and
  every arcade column was half buried. Nothing errors -- the buildings just come out squat,
  which reads as a proportion mistake rather than an offset one. `upright()`/`slab()` in this
  file exist so no caller has to remember.
- **`mergeParts` OVERWRITES a part's colour attribute unless `keepColor: true` is set, so a
  `tint` without it is computed and thrown away.** The Space Needle's glazing bands, gold
  roof and halo, the monorail's livery and MoPOP's six colours were all correct and all
  discarded; the symptom was that the most-looked-at object in the world was uniformly white.
- **`revolve` DECIDES ITS WINDING FROM THE PROFILE'S DIRECTION.** A profile written bottom-up
  -- which is how anybody writes one -- comes out INSIDE OUT. Measured: `[[3,0],[3,2]]` gives
  a mean radial normal dot of **-0.999**, and the same two points reversed give **+0.999**.
  Under a FrontSide material that does not look like a missing surface, it looks like a DARK
  one, because you are seeing the far inner wall lit by its own inverted normals. The
  fountain's grass amphitheatre rendered as a black ring 72ft across. `lathed()` wraps it.
  (A CLOSED profile is turned outward by `revolve` itself since 2026-12-26; an open one is not.)
- **`emissive` IS A FLAT MATERIAL COLOUR AND `vertexColors` DOES NOT MULTIPLY IT.** So
  `emissive: 0xffffff` on a vertex-coloured mesh adds the same white glow to every triangle:
  the Chihuly tower's amber, vermilion and rose all came out the same pale cream, and raising
  `emissiveIntensity` to make the glass "glow" destroyed more of its colour. Where a glow is
  wanted the emissive is now a colour from the same family; elsewhere it is gone.
- **`THREE.MathUtils.smoothstep` takes `(x, min, max)`**, and `smoothstep(0.36, 0.1, t)`
  reads as "from 0.36 down to 0.1 over t" while doing nothing of the kind. The saucer's rib
  field ran over the glazing and the roof instead of stopping at the halo.

**Two more that generalise:**

- **A SATURATED GROUND BOUNCE PAINTS EVERY DOWNWARD FACE.** The saucer is a 35ft disc of white
  paint facing straight down 126ft up; the sun can never touch it, so `hemiGround` is the
  entire light it gets, and at an honest grass green it rendered as an olive-brown mushroom
  cap. What was wrong was the SATURATION, not the brightness -- `0x8d9384` at 1.5. Under the
  Sea's lesson (the shark's white belly) arriving at a building.
- **WHICH YAW TURNS A PART RADIAL DEPENDS ON WHICH AXIS HAS TO END UP RADIAL.** The orrery's
  arm runs along its extrusion (Z) and takes `pi/2 - a`; a rocket fin's span is the outline's
  own X and takes `-a`. Getting it wrong does not look like a rotation error -- the fins
  simply stand tangentially and the rocket reads as having a collar.

**Composition.** One sightline: spawn at the south end looking north, fountain dead ahead at
118ft, Needle 10 degrees left at 213ft. Nothing tall inside that cone -- the science centre
goes west, MoPOP and the monorail east, so a student turns to find them. Two cherry trees
started at 28ft from the spawn with 34ft crowns and hid all three hero models between them;
a tree beats a landmark on ANGLE, not size, which is the same arithmetic that governs signs.

**The monorail arrives already moving** -- a `program` on the prop, the mechanism the twister
and the carousel introduced -- so the first thing anyone sees in this world is a program
running. The three challenges target three EXHIBITS rather than scenery, one block family
each: `forever`+`rotate` on the orrery, `repeat`+`move forward`+`rotate` on the rover (360
divided by the number of sides), and `move up by`+`wait`+`go back to start` on the rocket.

**The YouTube panel at the spawn** is an ordinary `browserStation` whose url goes through
`youtubeEmbedUrl()`, so the record stores the embeddable form and the panel simply works --
see the video-panel section above for why a `watch?v=` link cannot.

**Performance, measured**: 49 records / **170 draw calls** / 695k drawn / 376k geometry / 93
meshes / **3 transparent** / **0 point lights** / 51 textures / 1.72ms warm CPU render. 792ms
to build, 292ms to load, 14.7KB world file. Per-prop the heaviest are MoPOP 35k, fountain 25k,
Needle 21k, chihuly glasshouse 12k; the four Douglas firs are about 8k each, which is the
araucaria trap watched rather than repeated.

### Greenbush Science Center, and a hero you walk INSIDE

`GreenbushProps.js` + `greenbushLayout()`. A gallery world -- in `PRESET_WORLDS`, deliberately
not in `MENU_WORLDS`. The education service centre this app is made in, modelled from a
photograph of its front elevation, with the exhibit hall behind the door built out as a room
a student can walk into.

**It is the first hero in this project that has an INSIDE**, and that is what shapes the file.
Every other building here is looked at: the museum and the library have interiors, but they
are galleries you look across from a raised floor, and Mars' dome is a shell. This one is a
146ft frontage whose front door is a real opening into a 70 x 42ft hall holding fifteen
exhibits, and three constraints fall out of that immediately.

- **THE FLOOR IS AT GROUND LEVEL.** `PlayerController` walks on the terrain and never on
  props, so a raised interior floor puts a student's eyes below the deck they appear to be
  standing on. Mars learned this; the museum and the library are the counter-example and they
  get away with it only because you look across them rather than walk into them.
- **THERE IS NO CSG, SO AN OPENING CANNOT BE CUT.** `wallWithOpening` assembles the front wall
  as two piers and a header, the way a real one is built. A dark panel laid on a solid wall is
  the trap Machu Picchu's niches and Ellis Island's windows both hit.
- **AN OPEN DOOR HAS TO LOOK OPEN.** The first pass glazed the opening with one sheet of dark
  glass, which is a WINDOW -- and a student who reads it as a window does not try to walk
  through it, collision or no collision. It is two narrow sidelights at the jambs with a
  transom over and eight feet of nothing in the middle, so from under the canopy you see the
  lit hall and the robots standing in it. That view is the only invitation that works.

**Four bugs, and the first two are the ones worth carrying forward.**

- **THE VAULTS WERE THE CEILING, AND TWO ARCS DO NOT COVER A RECTANGLE.** Arcs 30 and 40ft
  wide over a hall 70ft wide leave open strips at both ends, and from inside those were bands
  of BLUE SKY across the top of the room. The ceiling is now a flat deck at the wall head and
  the vaults sit on it as roof form -- which is what the real building has anyway. **The deck
  is its own MESH**, because `castShadow` lives on the Mesh and not on a merged part: anything
  that has to let the sun through cannot be merged with anything that has to block it.
- **A REUSED PROP CARRIES ITS OWN WORLD'S SCALE.** Nine exhibits here come from Fantastic
  Voyage, Seattle Center, the observatory and the space station, and measured in place the
  robot arm was 28.5ft across, the DNA helix 22.4ft TALL against a 19.4ft ceiling, and the
  orrery's 14.2ft span put it a foot through the right wall. Reuse is the house pattern and
  it is right; re-measuring is not optional. The check is worth automating -- a sweep for
  anything whose box escapes the room found all four in one pass.
- **A GRID OF BOXES STEPPING UP A CURVE IS A STAIRCASE.** The gable infill under each vault
  was 22 brick boxes climbing the arch and read as exactly that. An arch's infill is a
  half-disc, its centroid lies inside it, and so `extrudeOutline`'s centre fan caps it
  correctly with no special case at all. (The related trap is why the vault SHELL cannot use
  `extrudeOutline`: an arc BAND's centroid is in the hollow, so its cap would throw triangles
  across the opening -- `barrelShell` emits the end strips directly.)
- **RADIUS, NOT WIDTH, DECIDES WHICH OF TWO CONCENTRIC BANDS DOMINATES.** The cream fascia was
  placed at `halfSpan + 0.9`, making it the OUTERMOST ring of each arch, so from the road every
  vault read as a cream dome with a thin green rim -- the exact inverse of the photograph.
  Moved inside the green it became the slim line it is meant to be.

**A ROOM NEEDS AN INTERIOR FINISH, and that is legibility rather than decoration.** A deck
soffit in roof green and walls in face brick are both surfaces facing away from every light
in the world, so the ceiling rendered pure black and the walls dark red: the hall read as a
cave with exhibits in it. A pale lining, a dark skirting and six orbs at 9ft is what an
exhibit hall actually has, and it is also what the orbs bounce off.

**Two things carry the building's likeness and neither is geometry.** Coursed brick is a
COLOUR problem -- horizontal course banding plus a broad blotch and a grime wash, since as
geometry it is thousands of solids per elevation. And the roof's standing seams are a tint,
because a seam stands about an inch proud on a roof 30ft up seen from 90ft, which is
sub-pixel; as geometry it would need ten samples per seam to escape aliasing and buy nothing.

**The hero was the LIGHTEST thing in its own world at 6.7k triangles** -- lighter than one
tree -- because a building is boxes. What brick architecture is read from is its horizontal
lines, so a stone base course, a soldier band under the eaves, sills and lintels round every
opening and a soldier arch over the door took it to 8.6k. Each is a mitred `mouldedRing` or a
flat band: a handful of triangles apiece and the cheapest fidelity in the file.

**Composition.** The spawn stands in the parking lot 92ft back: the tower's left edge is 33
degrees off the sightline and the far gable 41, both inside the ~51 a 16:9 screen sees, and
the tall vault's ridge is 18 degrees up against a 35 degree half-fov. On a facade this wide
something is always behind something -- the rule that matters is that it is never the door,
which sits 12 degrees left while the kiosk is 40 right and the welcome board 43 left.

**Performance, measured**: 71 records / **297 draw calls** / 699k drawn / 384k geometry / 159
meshes / 7 transparent / 6 point lights / 75 textures / 0.72ms warm CPU render. 625ms to
build, 317ms to load, 17.7KB world file. The building itself is 8.6k triangles in five meshes
(brick, roof, metal, trim, glass); the heaviest props in the world are all reused exhibits --
cell model 31.1k, robot 28.6k, Douglas fir 22.9k, DNA helix 17.1k.

The world holds exactly what the brief asked for: 15 science exhibits in the hall, 5 robots
along its back wall, and 30 accessory models outside.

### Robot Challenge World, and a hero model read from SIX FEET

`RobotProps.js` + `robotLayout()`. A gallery world -- in `PRESET_WORLDS`, deliberately not in
`MENU_WORLDS`. Five programmable robots on painted test pads down an avenue, one challenge
each, plus the workshop that services them.

**The one decision that shapes the file: this hero model is read at SIX FEET.** Every other
hero here is read at forty (a dinosaur), a hundred and thirty (a fountain) or two hundred and
twenty (the Space Needle), and the budget goes to silhouette because that is all that
survives the distance. A student walks right onto these pads and stands nose to nose with the
robot, and at that range every join, every seam and every crescent of daylight between two
solids is not merely visible, it is the only thing you can see. So the whole file is built on
one rule -- **NOTHING IS PLACED ON A SURFACE, IT IS SUNK INTO ONE** -- with three helpers to
make it structural rather than remembered:

- **`onShell(centre, radii, dir)`** returns a point on an ellipsoid *and that surface's true
  normal*, and every button, port, grille and panel is positioned through it. Hand-picked
  coordinates near a sphere are either floating or buried, the two failures look nothing
  alike, and hunting each one separately is the whole afternoon. Note the normal is **not**
  the direction -- on an ellipsoid it is the gradient, which points somewhere else entirely
  wherever the three radii differ, and using the direction tips every stud on a flattened face.
- **`stud`** is a closed flattened ball sunk along that normal: every button, boss, lens,
  grille and port on the robot is one. Closed, never partial -- the rule Fantastic Voyage's
  `blister` was rewritten for.
- **`shellPatch`** lays a panel on a sphere as a real patch of a slightly larger concentric
  sphere, with the **mid-surface radius varying**: proud of the host in the middle, inside it
  at every edge, thickness going to zero at the border so `solidSurface` emits no rim there.
  A flat plate cannot lie on a sphere -- sink it far enough for its rim to disappear and its
  middle goes too. The first chest yoke was a flat rounded box and read as a black card taped
  to the robot with its bottom corners an inch clear of the shell.

**What makes it read as this kind of robot**, in the order the identification depends on:
the EYE SENSORS -- a stereo PAIR, each a stack of accent bezel ring, white spoked LED disc,
domed black lens and one specular highlight, with an accent band bridging them; the TRI-LOBE body (two big
lobes side by side with a third pushed forward between them, all the same family of size --
two lobes is a scooter, four is a car); the head sitting IN THE NOTCH rather than on a neck,
with a black collar filling the crease; and exactly TWO colours.

**TWO SENSORS, NOT ONE, AND THAT IS A TRADEMARK DECISION RATHER THAN A STYLISTIC ONE.** The
first build gave this robot a single enormous central eye, which is the signature of one
specific commercial classroom robot; a model in this app has no business being mistaken for
it. A stereo pair reads just as clearly as a robot, is what a machine that actually judges
distance would have, and belongs to nobody. The change is only in `robot()`, so it reached
both worlds that use the prop at once — the geometry is rebuilt from the record on every
load, which is why nothing had to be re-seeded and only the gallery's screenshots needed
recapturing.

**A PAIR'S FACE HAS TO CLEAR THE HEAD AT ITS INNER EDGE, NOT AT ITS OWN CENTRE.** A pod
centred at x = 0.78 sits over a head surface only 1.13 deep, but its inner edge reaches back
to x = 0.06 where the head is 1.263. Sized from the pod's own centre the face cleared by
seventeen thousandths of a foot and the shell bulged through the inner third of both sensors.
This is the single-eye clearance problem again, and it is harder off-axis, not easier.

**THE HEAD'S FRONT IS SQUASHED TO 0.72 AND THAT IS WHAT MAKES THE EYES POSSIBLE.** A round head
of radius 1.76 reaches z = 1.76 at its pole and the sensors' faces sit at 1.42, so on a round
head the shell bulges straight THROUGH both of them and the robot appears to have a blue ball
where each lens should be. On a `'y'`-axis loft `up` is the +Z half-extent and `dn`
the -Z one, so flattening the front only leaves the back of the head perfectly round -- which
is what those two channels are for. Each pod is ONE closed lathe running from deep inside
the head out to the bezel crown, so the join between a sensor and the head is not a join: the
pod simply emerges. Two colours on one solid, split by radius in the tint rather than built
as two rings, which is what guarantees there is no seam between them to leave a gap at.

**Seven bugs came out of this build. The first is the most general thing in this file.**

- **`mergeParts` APPLIES A PART'S ROTATION AS ONE EULER IN XYZ ORDER, WHICH COMPOSES AS
  Rx·Ry·Rz -- so a middle Y term is applied BEFORE the X term, not after it.** For a plate
  authored upright in XY and then laid down by Rx(pi/2), that is the entire difference between
  turning it IN PLAN and TILTING it out of the ground. Measured: the plate's own normal, which
  should stay at |y| = 1 however far it is turned, comes back 0.958 at 0.29 radians, 0.894 at
  0.4636 and **0.697 at 0.8** -- a 45 degree tilt. Every painted lane, square and chevron on
  the five pads was standing at an angle out of the paving, and the symptom was not a rotation
  that looked wrong so much as **pads whose bounding boxes measured four to nine FEET tall
  instead of six inches**. `laid()` bakes the pair as a matrix in the order actually wanted and
  returns 1.000 at every angle. **`SeattleProps`' `slab`/`upright` carry the same latent bug**
  and are only safe because no caller there passes a non-zero `rotY`.
- **`welcomeBoard` fitted its big `lines` and NOT its `lead` or `footnote`.** Both were drawn
  at a fixed fraction of the board's height with no measurement, so one sentence a few words
  too long ran off both edges clipped mid-word. Shared prop, so fixing it quietly improves
  every world that has ever passed it a long lead. Two notes: the font string handed to the
  fitter has to be the REAL one (the footnote is an italic serif and measuring it in the
  headings' sans is a tenth out), and this is the third time this exact failure has been
  found in this project -- `cardTexture`'s body, `standingSign`'s title, now this.
- **A PARTIAL LATHE HAS A SIDE IT IS MEANT TO BE READ FROM, AND `start` DECIDES WHICH.** The
  charge dock's back shield was swept about +Z, so the shell arced forward over its own ramp
  and presented a smooth convex grey back to everybody walking up, with the accent stripe and
  all three lamps hidden behind it. Swept about -Z its concave side faces the walk-up. That is
  MarsProps' relay dish and the space station's antenna for the third and fourth time.
- **A lathe profile that does not start and end ON THE AXIS is an open tube**, and the hole is
  at the top of the post where a student looking up sees straight down it. Every mast, post and
  cone here goes through `closed()`.
- **`gearWheel` takes `hub`, not `bore`.** Nothing errors, the option is simply ignored and the
  gears come out solid -- the "an options object that is SPREAD must use the receiver's key
  names" trap this file already records once for `taperedTube`'s segment counts.
- **A crate's contents have to break the LIP LINE.** Sitting below it they are visible only
  from above, which is not an angle anybody has, and the crate reads as empty.
- **The arch hid bay 1.** At span 24 its legs stand at 26.6 degrees off the sightline, which
  is exactly where the first robot is -- so the gate telling a student to go and look at it
  was standing in front of it. Narrowing to 20 was the move rather than shifting the bay,
  because the only other place bay 1 fits is inside the browser kiosk's own 30-to-48 degree
  shadow. Third arrival-frame correction in three worlds.

**THE PAINT ON EACH PAD IS THE PATH ITS PROGRAM ACTUALLY TRACES, VERIFIED BY RUNNING IT.**
`repeat 4 { move forward 8, rotate 90 }` walks (0,0) -> (0,8) -> (8,8) -> (8,0) -> (0,0) in the
pad's own frame, so **the robot starts on a CORNER of the painted square rather than in the
middle of it**, and the layout offsets it there (`start: [lx, lz]`, rotated into world feet by
the pad's own yaw). Painted round the centre with the robot standing at that centre, a correct
program traces a square of exactly the right size five feet away from the paint, and a student
comparing the two concludes their program is broken. All five programs were run and measured
rather than reasoned about: Blip travels 9.00ft and returns to 0.000 from home; Spark turns
120 degrees in 60 ticks (the documented `forever` half-rate); Hopper hops exactly 3.00ft and
its furthest point is 12.45ft, which is 8.8·sqrt(2) and so closes its square; Echo does not
move at all until Hopper says the word and then runs 9.90ft, which is 7·sqrt(2).

**The five challenges are a real ramp, and the order was chosen so the first one has no loop
in it at all.** 1 a plain three-block sequence; 2 one block inside `forever`; 3 nested C-blocks
plus 360-divided-by-the-sides; 4 a six-block sequence mixing all three block categories; 5 the
only challenge needing TWO objects -- a `whenSaid` hat on one robot and a `say` on another,
which is the one construct nothing else in this world uses. Two ornaments (the gear pylon and
the ball run) ship already turning, because the easiest way to learn a program is to open one
somebody else wrote and change a number.

**Layout.** The middle strip is empty (|x| < 13) from the spawn to the far end, for the reason
A Bug's Life found: a fresh construction piece lands 10ft ahead of the student, so anything in
the middle is something to build round. The five bays get DEEPER as they get harder -- bay 1 at
52ft, bay 5 at 134ft -- so walking further into the world *is* the difficulty curve. Zero point
lights and zero transparent meshes: a bright midday world with nothing roofed in it, where an
orb would read as an artifact hanging beside the model rather than as lighting.

**The theme's `hemiGround` is `0x969a8d`, the Seattle number arriving for a much smaller
object.** A robot is a cluster of large smooth spheres, so at any sun angle the lower third of
every lobe faces the ground and takes its entire illumination from the bounce; at an honest
grass green the cyan robot's underside came out olive. The sun also comes from BEHIND the
student (+Z), which only the space station does otherwise: every robot faces the spawn and its
face is the whole model, so a sun from the far side puts that one eye in its own shade.

**Performance, measured**: 45 records / **179 draw calls** / 671k drawn / 350k geometry / 89
meshes / **0 transparent** / **0 point lights** / 54 textures / 0.48ms warm CPU render. 332ms
to build, 360ms to load, 14.2KB world file. Per prop: douglas fir 22.9k triangles, **robot
28.6k**, flowering cherry 14.6k, japanese maple 12.1k, tool bench 9.2k, ball run 8.0k,
rhododendron bed 5.2k, gear pylon 4.2k, flower bed 4.0k, signal arch 3.1k, pad 2.4k, crate
2.4k, charge dock 1.4k, beacon 0.8k, cone 0.4k. The robot was 17.8k on the first pass and was
deliberately raised: more than half this world's budget was unspent, and on the one object the
whole world exists for, spare budget is not a virtue.

The PNW planting is reused from Seattle Center rather than rebuilt -- the maple, the cherry and
the rhododendron bed are already the most vividly coloured plants in the app and already
verified. Reuse across worlds is the house pattern (`moonCrater` serves Mars, `dustDevil`
serves Dinosaur Island).

### Volcanoes & Rocks, and why a TINT CAN ONLY BE AS DETAILED AS THE MESH UNDER IT

`VolcanoProps.js` + `volcanoLayout()`. A gallery world -- in `PRESET_WORLDS`, deliberately not
in `MENU_WORLDS`. A cut-away stratovolcano with its plumbing exposed, the lava it is making,
and the twelve rocks of the rock cycle laid out where a student can walk round each one.

**The one decision that shapes the file: a volcano teaches two different things and only one
of them is visible from outside.** The cone is a landform -- a silhouette, a slope angle, a
crater. The interesting half is the plumbing. So a quarter is cut out and the cut face is
OPAQUE, which is what a real museum model does; making the outside translucent is the trap
Fantastic Voyage spent a rebuild learning.

#### A ROCK IS NOT A LUMPY SPHERE

`boulder()` was a noise-displaced sphere, which is a potato: convex in every direction, the
same size along every axis, without one flat face or sharp edge on it. What makes stone read
as stone is that IT BROKE. Three things now come out of one RADIAL displacement -- radial
because a shared corner must move identically from every triangle that owns it or the surface
tears, which the puddingstone and the reef rocks each learned:

- **FRACTURE is the SUPPORT FUNCTION of a convex polyhedron.** The distance to a set of
  cutting planes along direction d is `min(h_i / (d . n_i))` over the planes facing that way
  -- a pure function of DIRECTION, so evaluating it per vertex cuts genuine flats into a
  sphere with no CSG and no risk of tearing. Plane normals come off a golden-angle spiral
  WITH jitter: nine free directions reliably leave one flank uncut, and an uncut flank is a
  bare piece of the original sphere.
- **MASS is a low-frequency lobe field plus a per-rock anisotropic scale.** This is the half
  that fixes "too symmetrical" -- a rock 1.2 long, 0.85 wide and 0.95 tall has stopped being
  a ball before any surface detail is applied.
- **`toCreasedNormals` is what makes it worth paying for.** It welds normals only where
  neighbouring faces are near coplanar, so fracture flats stay flat, arrises stay sharp and
  the weathered curve between them stays smooth. Flat-shading the lot instead (`toNonIndexed`
  + `computeVertexNormals`) shows the sphere's own latitude tessellation on every rounded
  part, which is the low-poly look this is getting away from. **The crease angle is bounded
  BELOW by the tessellation**: at `detail` d a smooth sphere already turns 360/d per step, so
  anything under that welds nothing and the rock flat-shades. 26 degrees against a detail-22
  sphere's ~16.

**`boulder()` hands back `geometry.userData.surfaceAt(dir)`**, the same displacement as a
function, because anything laid ON the rock has to ask where its surface actually is.
Hand-picked radii near a non-spherical surface are either floating or buried, the two
failures look nothing alike, and hunting each one separately is the whole afternoon. Pumice's
vesicles, the conglomerate's clasts, the schist's mica and the ammonite all go through it --
this is `RobotProps`' `onShell` lesson arriving on a shape with no closed form.

#### The grain map: the multiply this file warns about, used deliberately

Every specimen carries ONE near-white `grainTexture(kind, seed)` as both `map` and `bumpMap`.
A material with both `map` and `vertexColors` MULTIPLIES them -- normally the bug that turned
the bear dens black -- and here it is the whole point: the map has no colour of its own, so it
carries texture at a scale vertices cannot reach while the vertex tint goes on carrying hue
and large-scale structure. Same trick as the flower beds.

**THAT VERTICES CANNOT REACH IT IS THE ARGUMENT.** At detail 46 a 2.4ft specimen samples every
0.16ft and granite's crystals are an inch; pushing the tint frequency up to meet them is the
Nyquist trap, and under two samples per cycle it does not produce crystals, it produces BLUR.
The granite, marble and gneiss tint frequencies were all lowered to what the mesh can resolve
and the inch-scale detail moved into the texture. Dots are drawn NINE TIMES, wrapped by one
tile in both axes, because a rock is a closed surface and a seam draws a straight line down it.

Calibration notes: dots at r = 3..8.5px on a 256 tile read as POLKA DOTS, not grain -- small
and low-contrast, with a second much coarser and fainter blotch pass, is what reads as rock.
And **a near-white albedo CLIPS under this world's sun+hemi**: marble's veining measured a
0.41-to-0.82 spread in the buffer and rendered as a white egg, so the pale rocks were darkened
and `hemiIntensity` came down from 1.85 to 1.7.

#### THE CUT FACE, and three bugs stacked behind one another

Each one hid the next, and the third is the most generally useful thing in this file.

1. **`revolve` closes a partial sweep with its own radial caps and they are NOT usable here.**
   It picks each cap's winding assuming the profile runs in its natural direction, and this
   profile is REVERSED because that is what makes the outer surface face outward (measured
   +0.701 against -0.701). Reversing fixes the cone and inverts both caps with it, so the one
   surface the model exists to show was back-face culled: it rendered as a hollow tent.
2. **An `extrudeOutline` replacement looked right and was still wrong.** AN EXTRUDED OUTLINE
   HAS NO INTERIOR VERTICES -- a fan from the centroid to the outline points, exactly like a
   `CircleGeometry` -- so a per-vertex tint had nowhere to land and eleven correctly-computed
   strata interpolated across four enormous triangles into a smooth wash. The data was right
   and there was nothing to draw it on. Fantastic Voyage's villi floor died the same way.
3. **A grid fixed that and exposed Nyquist again.** Eleven nested bands over a 58-column grid
   is two or three samples per band near the base, and a hard threshold cannot do better than
   the mesh under it: the section came out as a STAIRCASE, which reads as a rendering bug
   rather than as geology.

**So the section is a TEXTURE.** The face is a flat plane with known extents, painted per texel
by the same region predicates the solids are built from -- razor sharp at any mesh density --
and it carries an `emissiveMap` as well, which is the only way the chamber and the conduit can
glow while the rock around them stays rock (`emissive` is a flat material colour and
`vertexColors` does not multiply it). It gets its own mesh, since a material cannot carry both
a map and vertex colours without multiplying them.

**`createImageData` returns an ImageData, not the array.** Writing indices straight onto the
object silently does nothing and `putImageData` then lays down the all-zero buffer it was
created with -- a completely black cut face, indistinguishable at a glance from inside-out
normals, which is what it was first mistaken for. `.data`.

**A canvas holds sRGB bytes and `THREE.Color` works in linear**, so anything computed as a
Color and written into an ImageData has to be converted back or every band lands about a stop
too dark.

**ONE description of the plumbing, used twice.** The chamber, conduit, dikes and sill are each
a region of the (radius, height) plane, used both to build the solids that fill the notch and
to paint the same structure onto the face. With two descriptions a chamber's painted outline
and its own wall drift apart and the model stops reading as one cut object.

Four more that generalise:

- **AN EVEN ALTERNATION OF EQUAL BANDS IS A BEACH UMBRELLA.** Real beds differ in thickness by
  an order of magnitude, so the band coordinate is WARPED before it is quantised -- two sines,
  and the single biggest thing separating a section from a stripe. Eleven layers over an 82ft
  radius is 7ft a bed and reads as a tent however it is coloured; 27 reads as bedding.
- **A CUT FACE IS LIT ENTIRELY BY THE HEMISPHERE**, because it faces sideways and opens toward
  the spawn while the sun rakes from behind. Painted at basalt's honest near-black the strata
  were eleven distinct colours in the buffer rendering as one flat black wall.
- **MAGMA CHILLS AGAINST THE ROCK IT SITS IN.** One `meltHeat(r, y)` ramp serves the chamber,
  the conduit, the dikes and the sill, dark and crystal-rich at the contact and incandescent
  only at the core. Painted at one flat bright colour the chamber is a lightbulb in the
  mountain and the dikes are drinking straws -- which is exactly how two passes rendered.
- **EVERY DIKE HAS TO DIE INSIDE THE ROCK**, and its far end has to be checked against the
  flank rather than guessed. Two of the first three ran to r = 27 at y = 55, where the flank is
  20 wide, and stood off the mountain as orange spikes. Both cut faces show the same set
  mirrored, so three apiece reads as a sunburst; two thin ones read as intrusions.
- **A "cutaway" solid buried in the SOLID sector is invisible from every angle.** The dikes and
  the sill are painted only. Built as solids the only thing they contributed was breaking out
  through the flank.

#### A STRATOVOLCANO IS DARK, and a flow follows the slope it is on

The first cone lerped its flank most of the way to pale ash and rendered as a smooth tan
circus tent -- which no amount of gullying would have rescued, because the problem was ALBEDO
rather than shape. It is old dark basalt streaked with pale ash where the last fall settled,
and RED round the vent, where steam and air have been at the rock while it was still hot.

**The gullies have to be DEEP and they have to VARY.** 3.5% of the radius is a traffic cone; a
barranca is tens of feet, and it bites hardest at mid-height because it has nothing to cut at
the summit and fans out into the apron before the base. An even comb of them at one depth is a
fluted column, which is the other way to make a smooth object look manufactured.

**A FLOW HAS TO START ON THE CONE'S OWN SURFACE, and hand-picked x/z cannot do it.** The flank
is 82ft at the base and 20ft at 55ft up, so a placement that looks right on the plan is either
buried in the mountain or hanging beside it -- one sat 14ft inside the rock and read as a black
slab floating in the notch. `flankFlow` in the layout solves for the radius at the height asked
for, sets the yaw to the same bearing, and takes the run and the fall off the cone as well.

**`lavaFlow`'s `curve` exponent is measured off the cone, not chosen.** It was 1.25, which
falls SLOWEST at the start -- exactly where a stratovolcano falls fastest -- so every flow left
the flank within a few feet and arched over the mountain like a flying buttress. Solving the
flank's own profile for the half-way point gives 0.908.

#### Lava: a crack network as an EMISSIVE MAP

A flow is a dark crust with incandescent cracks in it, and the cracks are the whole reason it
reads as molten. They cannot be a vertex tint, for the reason above, so `crackTexture()` paints
them as an emissiveMap -- **Worley F2-F1 on a jittered grid**, the distance between the two
nearest sites, which is near zero exactly on a cell boundary. That is not a stylistic choice: a
crust cracks into polygons because it is contracting as it cools, and the boundaries of a
random point set are what those polygons are. Only the 3x3 neighbouring cells are searched and
the indices wrap, so it is fast and it tiles. **The cooling gradient is baked into the texture
along v**, because with one flat `emissive` there is nowhere else to put it -- otherwise the
toe of a 60ft flow glows as brightly as the vent.

Three lava props, and the two new ones are where the lava a student can actually reach lives:
`lavaLake` in the crater (a fountain plays above a HOLE otherwise, and looking down into a
summit crater is what a student walks up the model to do) and `pahoehoeField` at ground level.
Everything else is 20 to 90ft up the cone, where ropes, cracks and glow are all below what the
eye can resolve. **Pahoehoe ropes are one term in the surface function** -- the skin chills
first and is dragged forward by the fluid underneath, so it wrinkles into arcs that bow
DOWNSTREAM at the middle and lag at the levees -- and a displacement of a surface cannot open a
gap in it.

**Three orbs, each buried in something.** An orb is a visible glowing ball as well as a light,
so one hung in the open notch reads as an artifact floating in front of the hero. The crater
one sits below the rim; the two on the plain sit inside their own sheet's crust.

#### The red

The theme's `sky` is the FOG, so it is the single biggest red decision in the world -- every
distant scoria field and the whole horizon fade into it. Pushed to a real sunset it stops
reading as daylight and starts reading as Mars, which this app already has: `0xb07a63` is a
dusty iron haze, and it still leaves the pale ash ground brighter than the sky, which daylight
requires. The ground ramp reddens without dropping its top end, because the pallor is
load-bearing -- against a dark ground the basalt, obsidian and slate specimens all vanish.

**The red is IRON and it belongs where the heat has been.** Basalt is about a tenth iron by
weight and oxidises the moment steam and air get at it hot, which is why the inside of a cinder
cone and the top of a cooling flow are brick red while the same rock a foot deeper is grey. At
full saturation those colours came out as traffic cones scattered on the plain: oxidised basalt
is a dull brick, and what makes it read as iron is that it is DARKER than the ash around it,
not more colourful than everything else in the world.

**Performance, measured**: 61 records (55 props) / **155 draw calls** / 410k drawn / 110
geometries / 110 meshes / **7 transparent** / **3 point lights** / 44 textures. 377ms to build,
889ms to load. Well inside the ~1.5M / <1000 envelope, with the section's two 640px canvases
the largest single cost.

### JavaScript Basics, and a world whose exhibits ARE its programs

**Now "Python-Style Coding Basics"** (preset key and gallery slug unchanged): its six programs are typed
text (`prop()`'s `text` option, compiled to blocks at build time; a layout typo throws), its boards paint
the text with `colorRuns()` (`codeBoard`'s `lang: 'text'`; the default stays `'js'` because board options
are persisted), and Ping, Pong, the lamp and the patrol robot carry names. What follows describes the
JavaScript build; the layout and machines are unchanged.

`JsBasicsProps.js` + `jsbasicsLayout()`. A gallery world -- in `PRESET_WORLDS`, deliberately
not in `MENU_WORLDS`. The world that teaches the Program panel's JavaScript mode: five
lessons down an avenue, each taught by a working machine beside a board showing its code,
with the Code Beacon -- a lighthouse in JavaScript yellow -- at the far end.

**`prop()` takes `programJs` now, and that one field is the world's mechanism.** It rides
into the record as `programJs` + `programMode: 'js'` (persisted fields, like everything in a
record), so a preset prop ships RUNNING JavaScript through the same `startFromRecord`
funnel a student's own saved code uses. Six objects here do: the beacon's lamp, the golden
screw, the mood stone, a patrolling robot, and Ping and Pong. The carousel introduced
ship-with-a-program for blocks; this is the same idea in the other language, and the whole
point of the world is that a student can open any of them and READ it.

**The hero is two objects on purpose.** The tower stands still; the lamp -- a separate prop
at `BEACON_DECK_Y`, an exported constant so the two agree without asking each other --
turns on `forever { rotate 2 }`. That is the observatory's dome-and-telescope pattern
promoted to the hero itself, and the placard by the door prints the four lines. The lamp
carries two opposed beam cones (apex AT the lamp -- a beam is narrow at its source; the
first pass had the cones backwards), `fog: false`, additive-ish translucency, so the
rotation reads from anywhere in the world.

**A TINT CAN ONLY BE AS DETAILED AS THE MESH UNDER IT, hit within the hour of writing it
down.** The beacon's spiral daymark is a per-vertex tint, and the first shaft was lathed
from its six authored stations -- so the spiral's diagonal edge had a whole storey of
vertical interpolation to smear across and the tower rendered airbrushed. The lathe now
runs over the profile resampled at 1.2ft rows. Same lesson, third file: the fix is always
more mesh or a texture, never a hotter tint.

**Ping and Pong are an eternal conversation as a teaching exhibit.** Each robot's
`whenSaid()` answers the other's `say()` after a polite spin (`repeat(12, rotate(30))` --
twelve small turns, because one `rotate(360)` is instant and therefore invisible); Ping's
main script opens the conversation once at boot. The hats' no-re-entry guard is what keeps
politeness from becoming runaway, and the pair demonstrates say/whenSaid/wait/repeat in one
glance of speech bubbles.

Smaller things worth keeping:

- **The code boards paint real syntax highlighting on canvas**, with the editor's own token
  colours copied into `TOKEN_COLORS` -- the board a student reads and the pane they then
  type into must be one palette. Fit-to-longest-line before drawing (the cardTexture rule);
  `map` + `emissiveMap` from the same texture so the dark panel stays legible at any sun
  angle; posts OUTSIDE the panel because the text is left-aligned (the activity-board rule).
- **The mood stone is NEAR-WHITE because a colour tint multiplies** -- white is the only
  base every colour in its cycle actually shows on. Its facets are flat because
  IcosahedronGeometry is non-indexed and `computeVertexNormals` can only make face normals
  -- the reef-rock trap, used deliberately for once.
- **The toy blocks are a soft loft, not a box**: a vertical `solidLoft` whose section
  rounds harder at top and bottom closes every edge and corner. Letter plates are
  alpha-tested planes proud of each face, one shared canvas per block.
- **The patrol robot's square is `glide` + instant `rotate`** -- glide is the only smooth
  translation, so patrols read as driving; `moveUp` bobbing was rejected because moveUp is
  stepwise and reads as teleporting.
- **The browser station points at the app's own coding guide** (`guide/coding.html`) --
  same-origin, so it frames.

**Performance, measured**: 30 records (27 props) / **100 draw calls** / 378k drawn / 61
meshes / **5 transparent** / **0 point lights** / 23 textures. 322ms to build; the world
file is 9.0 KB. The beacon is ~20k triangles, the screw 6k, the boards 0.3k each --
the whole world is lighter than one of the volcano's rock specimens, and it reads better
from the spawn than anything half its cost.

### Simon in the Land of Chalk Drawings, and rendering a world as a DRAWING

`ChalkProps.js` + `chalkLayout()`. A gallery world -- in `PRESET_WORLDS` (key `chalk`),
deliberately not in any menu, seeded with **creator "Simon"** (`seed-presets.php` takes a
per-world `creator` now; `SEED_CREATOR` stays the default). A bright meadow of chalk
drawings come alive, entered -- as the story is entered -- over a fence that stands BEHIND
the spawn, so turning round explains how you arrived.

**The world's one idea is the app's own idea, and that is why it exists**: a flat drawing
becomes a thing (the Draw-to-balloon tool -- invited by the easel, the DRAW IT tutorial
board and the blackboard), and a thing can draw (the marker blocks -- demonstrated live).
The puppy lays a pink chalk circle on the meadow and then trots it all day; the rocket
flies a loop at 21ft drawing a six-colour rainbow ring under itself and then rides it,
which is the book-cover image the world is built around. A butterfly circles the flowers
and the kite sways on `forever { rotate 1 }` -- four objects ship animated, all four
openable.

**TWO TECHNIQUES CARRY THE WHOLE LOOK, and every builder uses both:**

- **SCRIBBLE FILL.** One near-white tileable canvas of rough parallel chalk strokes plus
  speckle, multiplied by per-vertex colour (`map` x `vertexColors`, the flower-bed trick)
  and riding again as a linear-space bumpMap over one shared canvas. Stroke values must
  reach ~190/255 with alpha to ~0.7 -- the first pass at 208+ was invisible from ten feet
  and the world read as vinyl toys.
- **INK HULL.** Every solid gets a copy of itself displaced along its own normals,
  rendered `BackSide` in an unlit ink navy (`MeshBasicMaterial`) -- the classic
  inverted-hull toon outline, one extra merged mesh per prop, no shadow. The hull is
  welded BY POSITION ONLY (every attribute but position stripped before `mergeVertices`):
  a UV seam or a cap/side normal split would tear the hull exactly where the outline must
  hold, and the weld is also what rounds a box's corner into a drawn line's corner.
  Unlit BackSide on a thin tube renders exactly like FrontSide, so hand-drawn DETAIL
  lines (window crosses, kite string and crossbars, the two-arc scribble sky birds --
  which are ink-only props) live in the same mesh.

**The line has to SCALE WITH THE DRAWING, and there is a floor to it.** grow 0.05 was
correct at arm's length and sub-pixel at gameplay distance; shipped values run 0.06 on a
puppy's leg to 0.15 on the house walls and sun. The converse trap: **a hull on a thin
tube or a tightly-curled one swallows the colour whole** -- the smoke curl's overlapping
loops read as solid navy (its hull filled every crevice between loops), and the rain rods
read as ink threads. Soft things (smoke, rain) go OUTLINE-FREE; legs read as dark
leggings at range and that is accepted as what a real drawing does at distance.

**`chalkPuff()` is the app's own Draw-to-balloon idea as a prop vocabulary**: outline ->
grid -> BFS distance -> mirrored sheets meeting at a ZERO-HEIGHT shared rim (watertight by
construction, the BalloonInflator trick), rim nodes snapped to the true outline so the
edge is the drawn line rather than the grid's staircase. The train's whole side profile is
one puff -- the most literal "flat drawing puffed into a thing" in the world, which is why
the train is the second activity's target. **But a puff rounds what must stay SHARP**: the
kite diamond's snapped rim cut off the very corners that make a diamond a kite, and it
read as a leaf. A paper kite is genuinely flat -- it is an `extrudeOutline` now, with the
ink hull softening the arris. Know which objects' identity lives in their corners.

Traps this world hit, most of them re-runs with new faces:

- **`lathed()` wants its profile BOTTOM-UP** (it reverses for `revolve`'s winding). The
  train funnel was authored top-down -- doubly reversed, inside out, rendering as a dark
  mass that read as "black material", not "missing surface". Same lesson as Seattle,
  opposite direction.
- **A door outlined left-to-right over its arc is CLOCKWISE** and extrudes inside out.
  Check the shoelace sign on every hand-authored outline.
- **Text plates must take their board's own jitter transform.** The signpost's arrow
  boards get a hand-drawn yaw; a flat plate laid at z = const sank into the wood at one
  end and clipped "ART SHOW" to "SHOW". The plate now carries the identical
  position/rotation with its offset baked into the geometry.
- **The rainbow headline is the FOURTH fit-to-measure lesson** (cardTexture, standingSign,
  welcomeBoard, now chalkBlackboard): five coloured words drawn at a guessed 78px ran off
  the board's right edge; measured and shrunk to fit like everything else.
- **A detail placed "along the wing direction" floats off the wing.** The butterfly's
  spots were positioned along the wing's outboard axis in world space and hung past the
  tip; anything on a basis-placed plate is positioned THROUGH that same basis and sunk
  half-in so it bulges from both faces.
- **A positive `rotate` turns CLOCKWISE seen from above -- measured, not assumed.** The
  rocket's ring centre and the puppy's circle both hang off the performer's RIGHT, and
  both clear zones in the layout are sized to that.
- **The marker performers draw ONCE and then fly forever with the pen UP.** A forever loop
  that never lifts the pen runs into `MARKER_MAX_POINTS` and stops the show with a toast;
  an erase-per-lap loop wipes out whatever the student is drawing elsewhere. Draw-once,
  move-forever has no failure mode, and a restart (the green play button) simply retraces.
- **Clouds are ALL underside, so they take a flat emissive lift** (`emissive` on the
  near-white body material at 0.3): the hemi bounce is the only light a downward face
  gets and a drawn cloud must not have a grey belly. Flat emissive is safe here ONLY
  because the prop is near-white -- the bleach trap bites saturated tints.
- **The chalk in Simon's hand is seated INSIDE the hand ball.** A stick placed by eye
  floated half a foot in front of the grip: the open-joint rule applies to props a hand
  is holding.

**Performance, measured**: 31 records (28 props + browser) / **113 draw calls** / 201k
drawn / 79 meshes / **3 transparent** / **0 point lights** / 55 textures. 38ms to build,
303ms to load; the world file is 13.2 KB. Per prop: rainbow 13.7k triangles, flowers
12.5k, rocket 11.5k, Simon 10.1k, puppy 6.0k, train 5.6k, tree 5.3k, butterfly 4.3k. The
lightest populated world in the app -- the look is carried by outline and scribble, and
tessellation the style cannot show buys nothing at any budget.

### Alice in Wonderland, and building CHARACTERS read at six feet

`WonderProps.js` + `wonderlandLayout()`. Gallery world 40 (seeded with creator "Lewis
Carroll", the way chalk seeds as "Simon"), key `wonderland`, in `PRESET_WORLDS` and
deliberately not in any menu. Four hero characters -- Alice, the Cheshire Cat, the Mad
Hatter, the White Rabbit -- around one arrival frame: Alice waving dead ahead, the mad
tea party filling the left, the Cat fading in and out on his branch to the right, the
Rabbit announcing his lateness on the path to his hole.

**This is the robot world's problem four times over: a character is read at SIX FEET and
almost entirely in its FACE.** The whole file runs on RobotProps' local idiom -- `onShell`
(a point on an ellipsoid plus its TRUE normal), `stud` (a closed flattened ball sunk along
that normal -- every eye, iris, pupil, nose, blush, spot and button), `chain` for every
limb, and closed `lathed()` profiles. Three constructions are new and worth reusing:

- **`shellArc()` + `sweepProfile` is how a MOUTH is built.** A run of points lying ON the
  head's ellipsoid along an azimuth/elevation path, pushed a hair proud, swept with a
  rounded-rectangle profile: the Cat's ear-to-ear grin is a dark backing band, a white
  tooth band on top of it, thirteen plum divider chains lying ON the white band, and two
  lip-line chains framing it -- all following the head's own surface, so no part of the
  grin can float. The Hatter's smaller grin and every character's smile/brow/lash arc are
  the same construction. The eyes stack studs (bezel, iris, pupil) with ONE glow-mesh
  highlight ball each -- without the highlight a matte pupil reads as a hole in the face.
- **A garment is PAINTED ONTO the body loft, never built over it.** Alice's dress and
  apron are one loft (white sentinel + tint by (y, azimuth): bib, panel, waistband,
  pleat shading); the Hatter's vest and lapels ride his coat loft; the Rabbit's
  waistcoat, pinstripes and shirt front ride his body. One solid, two garments, no seam
  to open -- the Liberty tint technique doing costume work. Pinstripes obey Nyquist as
  tints: 8 stripes over 80 sides is the floor.
- **Hair is a cap that BURIES ITSELF around the face.** Alice's hair is a closed shell
  slightly larger than the head whose front extent drops below the head's own at face
  height -- hair inside the head is invisible, it emerges over the crown and back, and
  the transition row is the hairline. No open edge exists anywhere in that arrangement.

**`mergeParts`' Euler composes Rx·Ry·Rz -- Rz FIRST, then Ry -- so `[pi/2, yaw, 0]` aims
every cone at +Z whatever the yaw says.** Bit twice in one file (the Cat's cheek ruffs and
the Rabbit's tufts sprayed along the crown like a mohawk). `aimRot(dir)` (tip about Z,
then swing about Y) is the local fix; laid()/xformed() remain the general one.

Composition traps, each found by looking:

- **An eyeless grin is a SKULL.** The Hatter's hat brim plus his hair ring swallowed his
  closed-happy eyes and the friendliest character in the world came out sinister. Face
  features sit LOW on a hatted head, the hair ring stops short of the face (|azimuth| <
  2.15) at temple height, and the hat lifted 0.18ft. Related: his band stripes read only
  as pink-on-CREAM -- pink on deep red was one dark band.
- **A canopy of separate balls is a bunch of balloons.** wonderTree's crown puffs are
  pulled 0.68 toward the trunk axis and a central mass bridges the trunk top into the
  cluster; every pair overlaps by construction.
- **The tablecloth carries the table's mass.** With the hem stopped a foot up, thin
  turned legs read as nothing and the whole tea table floated. The hem hangs to 0.8ft
  with its ripple warp, and the legs fattened anyway.
- **The rabbit hole is the Machu niche rule at landscape scale.** A mouth CARVED into
  the mound (a warp) is invisible from thirty feet -- what reads as "hole" is a
  near-black ARCH standing forward inside the carved funnel, with the tiny door ajar on
  its face and a dark floor tongue running out of it. Carve alone was tried twice.
- **An activity's path is geometry to CLEAR, not prose.** `forever { forward 0.5,
  rotate 5 }` is 72 passes = a 36ft circumference = a 5.7ft-radius circle hanging off
  the performer's right (clockwise, the measured direction). The Rabbit was moved until
  that circle stays 2.8ft clear of Alice. Compute r = steps x feet / 2pi for any board
  before placing its target.
- **The Cat's perch is the observatory pattern.** `PERCH` (exported constants, tree-local)
  is where wonderTree's `perch: true` branch tops out; the layout carries it through the
  tree's yaw and stands `cheshire-cat` there as its OWN record -- so the hero of the
  world is clickable and programmable, and ships with the vanishing setOpacity program
  activity 2 then teaches. His stripes are tints in the authored frame (bands along the
  body axis; bands by ANGLE about the curl centre on the tail, which follows the curl).

**`tools/check-wonder.mjs` holds every builder to a RECORDED open-edge baseline** rather
than to zero, and the reason is structural: these characters are chains, and a chain
tube's rim is geometrically open but buried inside its socket ball -- sealed visually,
with a 2% cover margin. A winding-number cover test was tried and cannot verify a margin
that thin (the probe steps through it); coarse-grid welding only fuses rims smaller than
the cell. So the tool asserts no prop EXCEEDS its inspected baseline -- a regression
shows as a rise -- and inter-part gaps, which produce no open edges at all, stay a
visual-pass responsibility.

**Performance, measured at the spawn**: 48 records (45 props + browser) / **196 draw
calls** / 730k drawn / 95 geometries / 96 meshes / **1 transparent** / **0 point
lights** / 72 textures. 830ms to build, 315ms to load; the world file is 15.2 KB. Per
prop: cheshire-cat 54.5k triangles, alice 55.8k, white-rabbit 38.8k, mad-hatter 34.3k,
tea-table 16.0k, card-soldier 9.8k, wonder-tree 6.9-8.3k. The heroes are ~60% of the
world's geometry, which is the budget doing what this world exists for.

### The Neighborhood, and building a world around a STREET

`NeighborhoodProps.js` + `neighborhoodLayout()`. Gallery world 41 (seeded with creator
"Fred Rogers", the way chalk seeds as "Simon" and wonderland as "Lewis Carroll"), key
`neighborhood`, in `PRESET_WORLDS` and deliberately not in any menu. A mid-century model
town after the miniature neighborhood of a certain television program's opening titles:
brick blocks and a factory at the back, painted shops and houses down the middle, a
trolley on rails set into Main Street, and mid-century cars at the curbs. The heroes are
the BUILDINGS, the STREET and the CARS, at 114 models -- the biggest world in the app.

**SURFACE COURSES ARE TEXTURE, NEVER GEOMETRY AND NEVER TINT, and that one decision
carries all nineteen buildings.** A building's wall is a flat extruded shell with no
interior vertices, so a per-vertex clapboard tint has nothing to land on (the villi-floor
lesson), and courses as geometry are thousands of solids per facade (the Greenbush
lesson). Every wall and roof carries a NEAR-WHITE tileable canvas -- clapboard courses,
brick bond, shingle butts, barn boards, sidewalk expansion joints, asphalt aggregate as
luminance only -- multiplied by the material's own colour, so ONE 128px clapboard tile
serves a mustard shop, the barn-red block and a white cottage. `extrudeOutline` lays its
UVs in FEET, which is what makes a 0.5ft board course land at 0.5ft on every building
regardless of size, and a 6ft concrete tile put a sidewalk joint every six feet by
construction. Two calibration lessons: clapboard gets NO vertical joints (they turned
every wall into brick -- the whole clapboard read is the shadow under each butt edge),
and the canvas is cached per KIND while the THREE.Texture wrapping it is fresh per call,
the SurfaceTextures one-level-lower rule.

**The wall shell is an extruded PLAN with doubled corner points** (`cornerRect`): the
side band shares one vertex per outline point, so an undoubled corner smears the two wall
normals into a 45-degree pillow edge. Doubling each corner (offset by 4 thousandths, so
no zero-length edge confuses the run-length UVs) gives each wall its own corner vertex
and a crisp arris. Windows are BUILT FORWARD of the solid wall (the Machu niche / Ellis
Registry rule): pane 0.03 proud, muntins 0.065, frame 0.1, sill projecting furthest --
and LIT panes go to a separate emissive mesh per building, because in the reference model
the big red block's rows of warm yellow windows are most of its identity.

**A ROOF SLAB'S PITCH SIGN IS INVISIBLE FROM THE STREET AND WRONG FROM EVERYWHERE ELSE.**
rotX(pi/2 - pitch) RAISES the slab's outer edge, so every gable in the first pass was a
VALLEY -- and it read fine from eye level for three whole verification rounds, because
from below the near slab looks the same either way and the gable infill hides the
profile. From the first quartering view every roof in the village was a butterfly. The
outer edge must FALL: pi/2 + pitch on the positive side, mirrored on the other, and the
same sign rule runs the barn's two gambrel pitches and the factory's shed slabs up to its
clerestory monitor.

**The street is ONE prop** (`nb-street-grid`): every asphalt slab, sidewalk, kerb,
painted marking and trolley rail in the world, merged to three meshes (asphalt with
feet-tiled aggregate, concrete with jointed tiles, markings+rails vertex-coloured). One
prop because the seams between separately-placed segments are exactly where z-fighting
and hairline gaps live. The decomposition rules are worked out on paper in the builder:
asphalt owns the intersections; N-S sidewalks run THROUGH the corner zones and E-W walk
slabs abut their outer edges exactly (abutment shares an edge, never an area); and every
sidewalk edge that meets asphalt is TUCKED 0.1ft into it so no vertical face is coplanar
with another. Lane numbers are stated in a comment (`Main x=+-6, track x=0, Maple z=-26,
Orchard z=-96, Elm x=-74, Oak x=74`) because every drive program's corners are written
against them.

**The trolley scoots BACKWARD, because `glide` takes negative feet.** The runner
multiplies the facing vector by `Number(block.params.feet)` with no clamp, so
`forever { glide 148, wait, glide -148, wait }` shuttles Main Street exactly the way the
television trolley does, with no turnaround. It ships running (the monorail rule), as
does the green sedan lapping the Oak Street block on the correct side of every street.

**POSITIVE `rotate` TURNS LEFT, MEASURED TWICE -- and the measurement that can be trusted
is a POSITION LOG, not a glance at a screenshot.** rotation.y += deg takes a -Z heading
toward -X; a first screenshot read led the wrong way, +90 sent the sedan through the
shops' backyards, and only sampling the object's position at its corners settled it:
right turns are rotate -90, and the activity board teaches "minus 90 turns the car to the
RIGHT". (The Alice world's note reads as the opposite convention -- trust coordinates,
not prose.) Also learned here: A HIDDEN BROWSER PANE STOPS rAF, which freezes every
program and makes runners look dead -- two long debugging detours were the pane's
visibility, not the runner's health. Never diagnose program state without the pane
fronted, and never use requestAnimationFrame in verification scripts.

**The cars are two lofts two-toned by tint, and THE TINT IS ONLY AS SHARP AS THE MESH --
hit within the hour of writing it down.** Painted pillars over a 30-sample cabin smeared
into a black slug; at 110 samples they have edges. The pillar bands must run to the
loft's closing domes, and the domes themselves are painted body colour -- glass wrapped
over a dome reads as a dark ring around the roof (it made the coupe read as a pickup).
Painted wheel arches (a dark half-disc in the hull tint) do the work a cut-out cannot;
wheels are lathes tinted by radius (whitewall band, chrome cap) and sit flush with the
body's widest point, because tucked 0.2ft under the bulge they vanish into the rocker
shadow entirely. Styles sedan/coupe/wagon/pickup/van from one builder; the van carries
SPEEDY DELIVERY boards and is activity 1's target.

Composition and placement notes: the arrival is one-point perspective up Main with the
Town Hall cupola terminating the vista 230ft out (the height-sets-distance rule run in
reverse -- a 40ft cupola holds a street of 20ft buildings together); the four nearest
street trees stepped back from the spawn twice before the frame cleared; and the tractor
and pickup were both first parked INSIDE the barn's rotated footprint -- an AABB check on
paper against the rotY'd building would have caught what only a walk round the corner
did. Tree crowns are five puffs pulled to 0.6 of the crown radius around a bridging
centre mass (the wonder-tree balloon-cluster lesson, relearned at 0.85).

**Performance, measured at the spawn**: 116 records (113 props + browser) / **513 draw
calls** / 650k triangles drawn / 292 meshes / **0 point lights** / 7 transparent / 189
textures / 1.9ms warm CPU render. The 30KB world file is the biggest in the app and
still loads in about a second; 513 calls is the highest count of any world -- the price
of ~19 buildings at 3-5 texture-split meshes each -- and sits comfortably under the
<1000 wall. `tools/check-neighborhood.mjs` holds all 31 builder cases to recorded
open-edge baselines (zero everywhere except the chain-built trees).

### The Butterfly Garden, and a model whose whole identity is a PAINTING

`ButterflyProps.js` + `butterflyLayout()`. A gallery world -- in `PRESET_WORLDS`,
deliberately not in any menu, and therefore reachable ONLY by its gallery link:
**`/app/?world=43`**. A planted nectar garden at twelve times life size, five
species of butterfly with thirty of them in the air, and a monarch's life cycle laid out as
a walk down the west side.

**THE SCALE IS INVERTED, the way Sunflower and A Bug's Life invert it**, and one number
does the work: `GARDEN_SCALE = 12`. A monarch's wingspan is 98mm, which comes out at 3.9ft
-- wide enough that a student on the path reads the black veins and the white spots in its
border as it goes past. At TRUE scale it is four inches, and there is no amount of
modelling that rescues a four-inch animal next to a five-foot student: nothing about it is
ever more than a few pixels. **The flowers go up with it and that is the point of using one
number**: a coneflower's HEAD comes out at 3ft, almost exactly a monarch's wingspan, so a
butterfly settled on one covers it exactly as it does in life. Sizes picked to look right
one at a time cannot produce that.

**THERE IS NO MAN-MADE GARDEN FURNITURE, which is a consequence rather than an omission.**
An arch is 8ft and would come out at 96ft; a bench 4ft and 48ft. Sunflower hit this and
answered it the same way -- the world is plants, ground and the app's own boards, which
stay at student scale in every world here because they are read by the student.

#### A BUTTERFLY IS ITS WING PATTERN, so the pattern is a painting

Take the pattern off a monarch and what is left is a generic insect. So the pattern carries
the model, and it cannot be a per-vertex tint: a monarch's veins are ~1mm on a 50mm wing,
which at any affordable mesh density is well under one sample. **A TINT CAN ONLY BE AS
DETAILED AS THE MESH UNDER IT** -- this project's most repeated rule, and the answer is
always more mesh or a texture, never a hotter tint.

It is painted **per texel from the same three splines the geometry is swept from**, so a
marginal band is "within 7% of a half-span of the real margin" and lands on the margin at
any wing shape, including out along a swallowtail's scallops. One description, used twice.

**THE UPPER AND UNDER SURFACES ARE DIFFERENT PAINTINGS**, and for two of the five that is
most of the animal: a Blue Morpho is brilliant blue above and a cryptic brown leaf with
eyespots below, a Peacock is four staring eyes above and near-black below. It is also why a
morpho FLASHES as it flies. `solidSurface` lays its two sheets down consecutively, so
remapping the second half's u into another band buys that for no extra geometry -- **but
WHICH sheet is the upper one cannot be assumed.** The sheet it builds first is the one along
`cross(du, dv)`, and a mirrored wing has one of those tangents reversed, so the first sheet
is the top on one side of the animal and the bottom on the other. `solidSurface`'s own
`flip` test fixes the WINDING and says nothing about this. Summing the first sheet's
`normal.y` settles it by measurement, and `tools/check-butterfly.mjs` asserts it for all
five species on both wings -- because the failure is silent: no crash, no hole, no change in
any count, just a morpho flying upside-down-coloured.

**Four bugs came out of painting the atlas and LOOKING at it**, and three of them were
invisible in every triangle count:

- **A VEIN FAN MUST NOT CONVERGE TO A POINT.** At `spread = v^0.5` every vein meets at
  u = 0.5 at the root, which does not read as a wing base -- it paints a solid black wedge
  across the bottom of every band, so every monarch had a black wing root. Veins also have
  to FADE OUT there, which is true of the animal: the last half-inch of every vein is under
  the thorax fur.
- **THE ALONG-MARGIN COORDINATE DEGENERATES AT THE TIP.** Where the chord goes to zero,
  `span + (1-u)*chord` stops depending on u at all, so a whole row of texels shares one
  phase and a row of marginal spots smears into a solid cream bar across the apex. It
  happened on four of the five species at once. The row now stops short of the tip and the
  apex carries its own named spots, which is what the animal has anyway.
- **THE ATLAS HAS TO BE NEAR-WHITE, AND "NEAR" IS STRICTER THAN IT LOOKS.** The map is
  sRGB-decoded and multiplied in LINEAR space, so a texel of 150 is not 59% of the colour,
  it is **30%** of it. The floral atlas's floret band floored at 150 and every coneflower
  cone came out dark brown instead of orange.
- **A `tint` MUST SUPPLY THE COLOUR, NOT MULTIPLY THE ONE BESIDE IT.** This is Sunflower's
  `keepColor` trap arriving from the other direction. `stud` sets `keepColor` whenever a
  tint is given, so `mergeParts` does not write the colour argument at all, and
  `tintGeometry` seeds an absent colour attribute to **WHITE**. Multiplying that by
  0.72-1.27 gave a luminance near 1.0, so every butterfly in the garden had two white
  ping-pong balls for eyes -- measured at 246 near-white vertices over a region three times
  the width of the catchlight that was first blamed for them.

#### The flutter, which is the thing nobody can say is wrong but everybody can see is

- **THE WINGBEAT IS SLOW ENOUGH TO SEE.** A monarch beats at about 9-10Hz against a
  bumblebee's 200, which is why Sunflower's bee draws a BLUR and this one draws the actual
  stroke. At 60fps that is six frames a beat. **Per species, measured**: monarch 9.5,
  peacock 11.2, swallowtail 7.4, zebra 6.0, morpho 5.4 -- wingbeat goes UP as size comes
  down, and a morpho bounces (a few slow flaps, then a glide) while a zebra longwing
  drifts. Five species that fly differently is most of what makes thirty of them in one
  garden read as five species rather than as thirty copies.
- **THE STROKE IS NOT A SINE.** The downstroke is the power stroke and it is quick; the
  recovery is slower. A phase-warped sine, `sin(p + 0.52 sin p)`, compresses one half of
  the cycle for one multiply. Symmetric, it reads as a mechanical toy.
- **THE ARC IS ENORMOUS** -- about +72 to -40 degrees, very nearly clapping over the back.
  Anything shy of that is a bird.
- **THE BODY BOB IS `-cos(phase)` AGAINST A FLAP OF `+sin(phase)`.** Lift is made on the
  DOWNstroke, so the body rises through it; the sign backwards looks like it is being
  dropped.
- **Euler order is load-bearing.** three composes 'XYZ' as Rx·Ry·Rz, so `rotation.set(twist,
  sweep, flap)` flaps FIRST, then sweeps, then twists -- the order a wing actually moves in.
  Written the other way the sweep turns the flap axis and the wing scythes sideways.
- **A TARGET HAS TO TIME OUT, not merely be arrived at.** The wander term is deliberately
  strong -- the erratic path is the whole point, it is an anti-predator adaptation -- and it
  is strong enough that the animal often never comes within an arrival radius of where it
  was heading. With arrival as the only trigger, a butterfly given five-to-twenty feet of
  air flew a measured **13.3 to 17.9** over thirty seconds, because it repicked its height
  twice in that time. Height now runs on its own, faster clock.
- **THE ROOT NEVER MOVES.** Everything happens on an inner rig -- RootMotion.js's contract,
  asserted in the check tool for all four poses. (Sunflower's `bumbleBee` animates its own
  root and is the counter-example.)
- **A FLYING BUTTERFLY TUCKS ITS LEGS.** Splayed in mid-air it reads as a spider, which is
  the second time this file had to stop an insect reading as the wrong order of animal --
  the first was the monarch caterpillar's filaments, which as thin bristles read as hairs
  rather than as the fleshy black tentacles that identify it.

#### The life cycle, and why the stations are NOT to one scale

The four stages span 1.2mm to 100mm -- a factor of eighty -- so no single magnification can
show all four: at the garden's own 12x an egg is half an inch. Each station is blown up to
roughly the same DISPLAY size so the shapes can be compared, **and every placard states the
true size and the magnification**, with a board at the head of the walk saying plainly that
they are not to one scale. That is Fantastic Voyage's rule, and here the mismatch IS the
lesson. The milkweed patch on the other side of the garden is where the same four stages
happen at the garden's own scale, which is what closes it.

- **A HANGING STAGE NEEDS SOMETHING TO HANG FROM.** A prop's origin is its base centre, so
  a chrysalis placed without a twig sits on the ground -- the one place a chrysalis is never.
- **A FRESHLY EMERGED BUTTERFLY'S WINGS ARE TINY**, about a third of their final span and
  crumpled, and it hangs for an hour pumping them open. Modelled with full-size wings the
  station says nothing at all.
- **AN EMPTY CASE IS A SHELL, NOT A SOLID.** A partial `revolve` looks like the right tool
  and is not: it closes a part-sweep with radial caps to the axis, so what comes out is a
  solid wedge and the split reads as a slice cut out of a bar of soap.
- **A SPLIT HAS TO FACE THE WALK-UP.** Centred 61 degrees off it, the exhibit presented a
  smooth closed egg to everybody looking at it -- MarsProps' relay dish and the space
  station's antenna for the fifth time in this project.
- **GOLD STAYS NEAR metalness 0.45.** At the 0.9 that "gold" suggests it renders BLACK:
  there is no environment map anywhere in this app (the chrome-bumper trap from New York).

#### A PROP IS GROUNDED ONCE, SO THE TERRAIN UNDER A LONG ONE HAS TO BE FLAT

`garden-path` is ONE prop covering 300ft of ground and it is grounded at its own origin, so
any relief under it buries one end and floats the other. Measured at `flatRadius: 130` the
ground rose **1.49ft** by the far end of the path while the slabs stayed at 0.11 -- which
put the path UNDER THE GROUND at the spawn, so a student arrived standing on a path they
could not see. The garden is flat to `flatRadius: 186` now, outside `WORLD_BOUND_RADIUS`,
and the horizon is broken by the planting (25-45ft of flower at r = 130-176) rather than by
the terrain. **Sunflower's `mouse-runway` has the same shape and the same latent problem**
at `flatRadius: 120` with a path running to z = 168; it is recorded here rather than changed,
because moving that world's terrain would move every object in it.

#### The arrival frame, audited rather than eyeballed

The half-angle a 16:9 screen sees is **51.2 degrees** (`fov: 70` is VERTICAL). The first
rendered arrival had three separate faults and each was found by listing every prop's
bearing and angular width from the spawn, not by looking:

- **A garden flower at 22ft measured 46 DEGREES WIDE and reached 52 degrees up** against a
  35-degree half-frame, and covered the welcome board beside it. A plant beats a board on
  ANGLE, not on size. Nothing tall now stands within 42ft of the spawn, by predicate.
- **TWO BOARDS AT THE SAME BEARING: the nearer one simply hides the other.** Build board 1
  at 33ft spanned -49..-31 against the welcome board's -43..-26 at 40ft; coding board 1 at
  31ft spanned 36..49 against the kiosk's 33..43 at 24ft. Both moved down the avenue, which
  is where a challenge board belongs anyway -- it is read walking past, not on arrival.
- **THE SPECIMEN PLANTING IS PLACED BY SEARCH, not by hand.** It has to satisfy four things
  at once (beside a path, 20ft from every board, outside the arrival frame, off every
  sightline) and hand-placed coordinates cannot hold all four through one board moving six
  feet. It walks the path, alternates sides, and takes the first offset that passes -- and
  it was planted BEFORE the boards existed, so `clear` was reading an empty list and beds
  could land on top of specimens.

#### Two more that generalise

- **A PROP MUST NOT READ ITS OWN TEXTURE BACK.** `ctx.getImageData` exists in a browser and
  does not in the node canvas stub that `tools/check-butterfly.mjs` and
  `tools/export-preset-world.mjs` run against, so `speciesBoard` reading its own atlas back
  worked in the app and threw in every tool. The painter already has the array; caching it
  beside the canvas costs one reference.
- **THE ARAUCARIA TRAP, ANSWERED WITH COUNTS RATHER THAN TESSELLATION.** A bed of eleven
  plants measured 128k triangles, and halving every petal's mesh only took it to 90k --
  because the cost is in HOW MANY petals there are. `density` scales rays, rows, florets,
  leaves **and stems**, and that last one was the big lever left out of the first pass: a
  bed plant was inheriting the specimen's full five-to-eight-stem clump, so a border of
  eleven came out with sixty-six flower heads on it. A milkweed floret also went from twelve
  solids to a star plate and a bead -- 51k triangles on one plant to 11k.

**Performance, measured at the spawn**: 151 records / **282 draw calls** / 758k triangles of
geometry / ~1.52M drawn / **2 transparent** / **0 point lights** / 255 textures. 1.06s to
build; the world file is 51.4 KB, the biggest in the app. Per prop: butterfly 7.3k triangles
each (x40, hero 8.7k / field 4.8k / far 2.6k), nectar-bed 9.0k (x26), garden-flower 8.5k
(x17), butterfly-egg 16.9k, emerging-adult 14.0k, monarch-caterpillar 10.2k, chrysalis 8.3k,
lifecycle-plinth 1.3k, garden-grass 0.6k (x36). The forty butterflies are 39% of the world's
geometry and 120 of its 282 draw calls, which is the budget doing exactly what this world
exists for: thirty of them in the air, eight settled on flowers, one already running a
program, and one pinned open on the last plinth of the life-cycle walk.

**NOT YET MEASURED IN THE APP.** These figures come from building every record's geometry in
node and counting it, which is the same arithmetic `renderer.info` reports but is not the
same thing as a frame: it has no shadow pass, no overdraw and no CPU render time. The
doubling to 1.52M assumes every mesh is drawn twice, which is what the sun's shadow map
costs everywhere else in this project. Confirm it on the hardware before trusting a world
this close to the top of the envelope -- "measured rather than assumed" is the rule that
does not change.

### Turkle Street, and building a world from PHOTOGRAPHS OF A REAL ADDRESS

`src/props/TurkleProps.js` + `src/props/turkle/plan.js` + `turkleLayout()`, and its real half,
`HiFi/src/props/Turkle.js`. The 1400 block of North Turkle Avenue at West 7th Street in Park
City, Kansas, on a clear afternoon in the first week of October, built from six Street View
photographs of the corner. A gallery world -- in `PRESET_WORLDS`, deliberately not in any
menu -- and **HiFi world 44**, which is where it is meant to be opened.

**IT IS THE FIRST HiFi-FIRST WORLD, and that inverts the usual split.** Everywhere else the
three.js app is the thing and HiFi re-draws the handful of props a student stands next to;
here the world was laid out for the Babylon edition and **every single `PROP_BUILDERS` key in
it has a native model** (`HiFi/src/props/native.js`). The three.js side is still a real world
-- it renders at 322 draw calls and 476k triangles and is perfectly legible -- but it carries
the MASSING, the openings and the palette, and the photographic surfaces live in the edition
that can afford them. A mirrored three.js house on this street would be the one object that
gave the game away.

**IT IS ALSO THE ONLY WORLD WITH NO BOARDS IN IT**, by direction: no welcome board, no
challenge board, no tutorial board, no placard and no browser kiosk. Every other world here is
somewhere you are sent to DO something and the boards are how it says what; this one is a
place. A cream sign on posts in a front yard would be the only object on the street that is
not a real thing somebody in Kansas owns, and it would break the single effect the world has.
The gallery description says so in as many words, because "nothing to do" has to be offered
rather than discovered.

#### THE PLAN IS A SHARED MODULE, and that is the load-bearing decision

`src/props/turkle/plan.js` is pure arithmetic -- it imports nothing and builds no geometry --
and **both editions read it**. The street is drawn twice, and a street whose two copies
disagree by a foot is a street with a kerb running through the middle of its own gutter. One
description, two renderers.

It also answers the question that decides whether a paved intersection reads as paved at all:
**HOW HIGH IS THE ROAD HERE.** A real kerbed street is a shallow trough -- the gutter flowline
five inches below the lawn, the pan rising two feet to the edge of pavement, the asphalt
crowning back up to nearly lawn level at the centre line. Lay it as one flat slab, which is
what every first pass does, and the kerb has nothing to do and the gutter is a painted stripe.

**THE HEIGHT COMES FROM ONE GLOBAL DISTANCE FUNCTION, not from each piece's cross section,
and that is what makes the intersection correct for free.** `curbDistance(x, z)` is the
distance to the nearest KERB wherever it is -- a straight run, or one of the four R=18 corner
returns. Feed it to `roadHeight()` and the gutter follows the returns round the corner, dies
out across the mouth of the junction (there is no kerb there to run beside), and leaves the
middle of the crossing as one flat plateau, which is what a real one is. A per-piece cross
section cannot do any of that without a special case at every corner.

The pavement is decomposed so that **nothing overlaps anything**: two bands (the through
street owns the junction, The Neighborhood's rule) and four flares. And the station lists are
built ONCE so that two pieces which meet **share their vertices rather than merely their
edge** -- `tools/turkle/audit.mjs`'s seam check asserts it, and it is why there is not a
hairline crack anywhere in three hundred feet of road.

#### Six bugs, and five of them are invisible in any count

- **A GRID'S WINDING DEPENDS ON THE HANDEDNESS OF ITS (ROW, COLUMN) ORDER, AND TWO PATCHES
  OF THE SAME ROAD CAN DISAGREE.** Turkle Avenue's rows run along +x with columns across +z;
  West 7th's run along +z with columns across +x -- the axes swapped, which reverses the face
  normal. Emitted at a fixed index order, 7th Street's carriageway came out with its top faces
  pointing DOWN: culled by a `FrontSide` material, so the road was simply NOT THERE and the
  lawn ran between two kerbs for two hundred feet. It survived several verification renders
  because every one of them was pointed at Turkle Avenue, which is wound the other way and was
  right. The HiFi edition never had it, because `tri()` there measures each triangle's own
  normal and flips it -- so the fix is to do the same in `gridSolid`, and the general rule is
  that a hand-built grid should MEASURE its winding rather than assume it. (Note the test is
  the OPPOSITE way round in the two editions: three wants a front face counter-clockwise from
  outside, Babylon clockwise.) The driveway and the walks are indexed the same way as 7th
  Street and were correct only because their rows run along -z rather than +z, which flips the
  handedness back -- which is to say they were right by accident.
- **THE TERRAIN DRAWS OVER A ROAD THAT IS BELOW IT.** The trough means the whole carriageway
  sits under the ground plane, and the ground is a solid mesh: the street rendered as a strip
  of pale gravel with a kerb standing beside it on the grass. HiFi can cut -- `Height.js`'s
  carve now takes a RECTANGLE as well as a pond's circle, declared in `GroundMask.js`'s
  `PROP_CARVES` -- and this app cannot, so `tsStreet` takes `flow`/`squash` and re-datums the
  same section to sit a quarter-inch ABOVE the lawn at 55% depth. The kerb stands four inches
  proud instead of seven; from a 5ft eye line nobody can tell, and the x/z plan -- the half
  the two editions must agree about -- is untouched.
- **A KERB RETURN'S FLARE IS NOT CENTRED ON ITS ARC'S CENTRE.** The flare is the crescent
  between an arc of radius 18 and the square corner outside it, deepest on the 45-degree
  bearing; its arc CENTRE is the middle of the quarter-disc of LAWN it curves around. Stamped
  there, every return painted eighteen feet of somebody's front garden as gravel and cut a
  wedge out of the grass beside the hackberry. The band is centred on the mid-radius, 21.7ft
  out, and laid along the tangent.
- **A WORLD LAYOUT'S COLOURS ARE NUMBERS AND A BOARD'S ARE STRINGS**, and they are written the
  same way. `siding: '#e9e6dc'` looks identical to `accent: '#e0b054'` and is not: a siding
  colour goes to `linear()`/`mix()`, which do hex arithmetic, and came out BLACK for every
  neighbour house on the block. Worse is the fix: a regex over the file converting `'#rrggbb'`
  to `0xrrggbb` also converts every board's `accent`, every `face` and all four orb constants,
  which are `ctx.fillStyle` strings and must stay strings. **Convert inside the one layout,
  never across the file** -- the diff for a new world should be purely additive, and
  `git diff --numstat` saying `244 0` is the check.
- **A PLANTING BED WILL HAPPILY BE PLACED OVER THE ONE DETAIL THE HOUSE HAS.** The cellar
  bulkhead -- the white steel doors leaning on the foundation, in three of the six photographs
  and modelled for exactly that reason -- spent three passes underneath a twelve-foot
  foundation bed. The overlap audit did not catch it because a bed against the wall it belongs
  to is a legitimate overlap and is whitelisted.
- **THE CELLAR DOOR IS ON THE FRONT WALL, NOT THE SIDE.** Against the west wall it is behind
  the side-yard fence and can never be seen from the street. Reading a photograph wrong is a
  bug like any other and it took three passes; the thing that settled it was asking which
  surface the object is casting its shadow on.

#### What the layout is, in numbers

Turkle Avenue runs east-west with its kerb faces at `z = 21` and `z = 47`; West 7th crosses it
north-south at `x = -83` and `x = -57`; the four returns are R=18. The hero lot is the
north-east corner, `x = -50..56`, running back to `z = -95`. The house is 46 x 28 with its
front wall at `z = -24`, so the front lawn is thirty-seven feet from the kerb to the porch --
which is what these lots have and is most of why the block reads as roomy rather than as a
subdivision.

The arrival is the third photograph: the spawn stands in the roadway a little east of the
house, looking north-north-west. The house spans 22 degrees left of the sightline to 27 right,
the garage and the drive fill the right-hand third, and the hackberry's canopy comes into the
top-left at about 41 degrees -- all inside the 51 a 16:9 screen sees, with the one big tree
deliberately clipped by the frame, which is what every one of these photographs does.

**`tools/turkle/audit.mjs` is what keeps that true.** It builds every record's real geometry
in node and then lists, for every prop, its BEARING and ANGULAR WIDTH from the spawn, its
footprint clashes, and -- the check that found four trees planted in the carriageway -- whether
anything is standing in the road. A tree is judged on its TRUNK, because a crown is supposed to
overhang a street; that is what a street lined with hackberry looks like.

#### What makes the house that house

Five things carry the likeness and the budget goes on them, in order: **the roof is a HIP with
a cross gable over the west third** (a plain hip is a bungalow, a plain gable is a farmhouse,
and it is the pair together that makes it this kind of house); **the porch is shallow and its
posts are dark** -- four slender verticals in the trim colour, not white columns; **the picture
window**, three lights and eight and a half feet of it, the only large opening on the
elevation; **the aluminium storm door**, because at any distance the door itself is invisible
and what you see is a bright frame round a dark rectangle -- leaving it off is the easiest way
to make an American house look European; and **the flag on its angled bracket**, the one
saturated object on an otherwise quiet front.

The porch roof is a SEPARATE SHED whose low fascia sits at exactly the main roof's fascia
height. That is what makes the eave read as one continuous straight line across the whole
front -- what the photographs show -- without the hip having to grow a stepped eave over the
porch section.

#### Performance, measured

**Three.js edition, at the spawn**: 98 records / **322 draw calls** / 476k triangles drawn /
219 meshes. **HiFi edition, headless Chrome on an M3 Pro at 1600x900, `high`**: 98 records /
~707 meshes, 213-226 active / 119 materials / 106 textures / **3 point lights** / 50-54 fps.
The world file is 24.4 KB. Per prop in the three.js build: ts-street-tree 6.3k triangles each
(x32, and 69% of the world's geometry -- the araucaria trap, watched), ts-street 20.1k,
ts-neighbor-house 1.2k each (x12), ts-leaf-drift 5.2k, ts-utility-pole 1.6k, ts-privacy-fence
2.1k, ts-ranch-house 2.8k, ts-mulch-ring 2.5k, ts-garage 0.9k.

`tools/check-turkle.mjs` holds all 30 builder cases to recorded open-edge baselines. Four are
deliberately non-zero and each is a SURFACE rather than a solid: the street (the pan and the
asphalt are cut from one grid and abut along a shared edge, so each half is open along the
seam and closed everywhere else), the utility pole (a wire has no end caps because it has no
ends inside this world), and the sign blades and chain-link fabric, which are planes.

### Small Change, and a world whose exhibits are FINANCIAL MODELS

`MoneyProps.js` + `MoneyModel.js` + `smallChangeLayout()`. Gallery world 44 -- in
`PRESET_WORLDS` (key `smallchange`), deliberately not in any menu. High school personal
finance on a kitchen table at sixty times life size.

**ITS LESSON CARD LIVES ON THE WORLD'S OWN GALLERY PAGE, per Rich.** The student worksheet and
teacher plan are one static fragment, `EdusimWorldDatabase/lib/lessons/small-change.html`, named
by a `lesson_card` key in `lib/teaching.php` and rendered full-width by `world.php`. There is no
copy under `docs/guide/`. Each print button clones its half into `#lc-print-root` and hides the
rest of the page, so a student's copy carries no answer key. Everything links to it by SLUG
(`worlds/world.php?slug=small-change#lesson-card`) rather than by id, because ids differ between
databases, and that is the url in the world's own browser panel, which works because the gallery
sends `X-Frame-Options: SAMEORIGIN` and `/app/` is the same origin. A future world's card is one
more fragment and one more table key.

**IT IS A BLOCK CODE LESSON, per Rich, and no record in it carries JavaScript.** It first shipped
with every model in JavaScript, because blocks had no variables. The Math blocks removed that
reason, so the programs were rewritten in `src/props/MoneyPrograms.js` and the world's `code-board`s
became `block-board`s. Copies of the old world already saved or downloaded keep their JavaScript,
which still runs. Each exhibit is a small model that ships running, with its assumptions as the
green `set` blocks at the top of its own stack, and the interaction is what a spreadsheet offers:
change an assumption, watch the result. Two activity boards keep a way in for a student who has
never coded. Booleans became `insured` = 0 or 1, and a list became one `change monthly by` block per
subscription, so adding your own is adding a block.

**`MoneyModel.js` is the one table, the `CONSTELLATIONS` rule.** Boards, shipped programs and
the check tool all read it. `tools/check-smallchange.mjs` RUNS every program through the real block
runner (the debt model at every payment on its board, the emergency model insured and not),
compares what it says with the model, and then holds the static lesson card to the same figures.
A wrong number in a finance lesson is the failure this world cannot afford, so that check matters
more than the geometry one beside it. The JavaScript view of a program is checked against its
blocks too, since the toggle is still there in the editor.

**Every rate is labelled as an example, and that is load-bearing, like the research library's
honesty line.** Real rates move and a world file cannot be updated once it is in somebody's
hands. The only figures stated as fact are FICA, FICO's five published weights, the free credit
freeze and the FDIC limit. The money is invented: no portraits, no seals, one side only, marked
SAMPLE, and no real bank, app or stock appears. There is deliberately no fake "YOU WON" portal:
a portal replaces the student's world, so the scam would really destroy their work.

Things this world learned, most of which generalise:

- **`top`, `parent`, `self`, `open`, `close` and `location` are SHADOWED in student JavaScript.**
  `const top = 36` is a compile error ("already declared"), found only by loading the world.
- **A uniform `setSize` exaggerates growth.** Height grows 24x, volume 13,000x. So the sprouts
  stand against a ruler with a money column, and a placard says to read the height, not the bulk.
  That is a chart-literacy lesson the engine handed us for free.
- **A sprout growing 24x needs its pot to be a separate object**, the observatory's two-object
  rule. The same goes for the coins in a jar: shrink the program's object and the glass stays.
- **`depthTest: false` on a speech bubble means every program in the world talks across the sign
  in front of you.** `SpeechBubbleManager` now takes an optional `camera`: bubbles hold their
  on-screen size out to 16ft x 3.2, and only those within 24ft draw over everything. HiFi does
  not pass a camera and is unchanged.
- **A photo on the terrain cannot be a tabletop.** `wood-floor.jpg` through the luminance path
  came out as flat orange. `sc-kitchen-room` lays a painted sheet at `TABLE_TOP_Y`, which is why
  anything authored at y = 0 that must sit ON the table has to add it, and the sheet and the
  room are scenery with a no-op `raycast`, so an empty click does not open a panel for the kitchen.
- **BoxGeometry is six draw calls.** `threeGroups()` folds a printed sheet to three.
- **Stacked coins were the triangle budget**: 860 lathes, drawn twice. Dropping the raised rim on
  the ones nobody can see took the world from 1.14M drawn to 486k.

**Performance, measured at the spawn before the move to blocks**: 90 records / **439 draw calls** /
486k drawn / 198 meshes / **4 transparent** / **0 point lights** / 129 textures / 1.6ms warm CPU
render, on the development Mac. The geometry did not change, but the world file grew from 38.6 KB
to 55.1 KB, since a block program is longer than the text it replaced. **Not yet measured on an
i5/i7 Chromebook.**

### The Math blocks, and how a program holds a number

`BlockDefs.js`' `math` category (`setVar`, `changeVar`, `calc`, `mathFn`, `randomVar`, `sayValue`,
`shareVar`), plus `ifCompare` and `repeatUntil` in Control and `moveBoth` and `setTilt` in Motion.
Block types and their `op`/`fn` values are persisted, so they are only ever added to.

- **MATH BLOCKS TAKE NO FRAME.** A calculation is not something the world can watch, and at one
  frame a block a six-line physics step would take a tenth of a second to happen. The cost is that
  a loop of nothing but math never yields, so `runPass()` counts passes that yielded nothing and
  hands the frame back every `SPIN_LIMIT` (2000) of them. A short loop finishes inside one frame and
  `repeat until` on a condition that never comes true cannot lock up the page. `repeat` goes through
  it too, which is why an empty `repeat 1000000` no longer hangs either.
- **A NUMERIC PARAM CAN NOW HOLD A NAME.** `variable: true` on a schema means the value is a number or
  a string naming a variable, and `read()`/`val()` in the runner resolve it. A plain number goes
  through exactly as `Number(x) || 0` did. `tools/check-blocks.mjs` holds every seeded world to that:
  no saved param reads as a name, every saved move lands where it did, and every saved JavaScript
  program still compiles against the longer list of runtime names.
- **THE EDITOR'S PICKER APPEARS ONLY ONCE THE PROGRAM HAS A VARIABLE**, so a program with no Math
  blocks looks exactly as it always did. It is a list rather than typing a name into the field,
  because a touch number pad has no letters and a list cannot produce a typo. A name nothing sets
  turns red and toasts at Save, and reads as 0 with one message per run.
- **VARIABLES BELONG TO THE OBJECT**, in its `programs` entry, so hats on that object share them, and
  they start afresh on every run. `share` copies one into `programManager.worldVars`, which any
  object can read by name after its own variables. Those are cleared wherever `markerTrail.clear()`
  is, and they are not saved. **PROGRAMS START IN RECORD ORDER, so whatever shares a value has to come
  before whatever reads it in the layout**; `tools/check-midway.mjs` asserts that for the world.
- **`say` CAN CARRY VALUES**: `Month {month}: you owe ${debt}`. A {word} that is not a variable stays
  exactly as written, so every `say` saved before this is unchanged. Whole numbers print whole.
- **`move forward and up` EXISTS BECAUSE THE MARKER SAMPLES ONCE A FRAME.** Separate forward and up
  blocks land on different frames, so a parabola is drawn as a staircase.
- **`set tilt` TURNS ABOUT THE WAY THE OBJECT FACES.** That is `rotation.z`, which three applies
  first, so it never changes the facing and `rotate` still works on a tilted object (the swing
  chairs do both). It also means something travelling along its own forward cannot pitch to follow a
  slope, which is why the coaster's car and the big wheel's cars are spheres. To tilt a thing in the
  plane you view it from, author it along +X, as the cannon barrel is.
- **`homeFromRecord` IS A PERSISTED FLAG ON A RECORD, and it exists because `go back to start` means
  wherever the object was when its program started.** Press Save while a ball is in mid-air and
  mid-air is its new start, for good. An exhibit with this flag goes back to `record.transform`
  first, and lifts its pen, or that teleport draws a line. Moving it with the object menu rewrites
  the record, so that still works. Both lesson worlds use it and nothing else does.
- **`blocksToJs` translates all of it**, and every program in both worlds is checked in both views.
  Two gaps remain, both JavaScript-view only: a `say` reading `{x}` where x is another object's shared
  value stays literal, and `whenWorld` still transpiles to a comment, as it did before this.

`src/BlockKit.js` is how a table of programs is written (`calc('v', 'v', '-', 'dv')`), and
`programSteps()` turns blocks into the rows a board paints, so a `block-board` quotes the real
program. `tools/lib/run-blocks.mjs` runs a program through the real runner with the clock taken out.

### Stand on the Earth, and a dome you can really walk on

`EarthSkyProps.js` + `EarthSkyModel.js` + `EarthSkyPrograms.js` + `standOnEarthLayout()`. Gallery
world 47, and HiFi gallery world 48 -- in `PRESET_WORLDS` (key `standonearth`), deliberately not in
any menu, seeded with creator "Galileo Galilei". Moon phases and seasons, with the student as the Earth:
the classroom ball-and-lamp activity, except that they are the one standing in the middle.

**THE CODING IS BLOCKS ONLY**, as Atom Hall's is, and `tools/check-standonearth.mjs` fails otherwise.
**Its lesson cards are one fragment**, `lib/lessons/stand-on-the-earth.html`, with the student guide and
the teacher card printing separately. Every figure on them is checked against `EarthSkyModel.js`. HiFi's
page links there through `lesson_page`.

**THE ONE ENGINE CHANGE IS A THEME'S `cap: { radius, height }`**, a spherical dome at the origin.
`PlayerController` walks on the terrain mesh and on nothing else, so walking over a curve means changing
the terrain: `capHeightAt` in `SceneSetup.js`, and again in `HiFi/src/engine/Height.js`, because HiFi
keeps its own copy of the height function. The check tool holds the two identical across the dome. A
theme with no cap is unchanged. The globe is 110ft in radius and stands 44ft out of the ground, so from
the pole the horizon is 33ft away and the student can walk as far as Kansas, 87ft out.

**THE PRINTED EARTH IS A SHELL OVER THE TERRAIN, and its last stretch flares up.** Terrain quads are
3.3ft, and where a triangle spans the dome's foot it cannot follow the curve and pokes through by up to a
foot. **`CONTINENTS` is drawn onto a polar plan**, because the equirectangular map is at its worst exactly
where a student stands on it, and type lying on the ground is unreadable past about 15ft from a 5ft eye,
so the times are printed at 12.5.

**THE LIGHT ON THE MOONS AND BOTH EARTHS IS WORKED OUT PER VERTEX, and that is the decision to keep.**
An unlit material whose vertex colours are the dot product with one fixed direction. A lit sphere fails
three ways in a lesson about phases: the Time of Day slider moves that sun, HiFi's environment lifts a
dark limb, and the fill the boards need would wash out the dark side. So the boards can have as much
hemisphere as they like. It is not painted either, which is what the Constellations world's two failed
phases were: a phase here comes from the geometry at any angle, and the check tool MEASURES the lit share
of each disc from the pole and which side it is on. The eight fixed moons are lit once at build, and the
moving one repaints only when it has turned.

**THE MOON'S ORBIT IS `move forward` AND `rotate`, and nothing points it at the Earth.** Turning once per
trip round is what keeps one face inward, which is the lesson, and Activity 2 is taking that block out.

**THE SEASON GLOBE IS NOT A BLOCK PROGRAM, because it cannot be.** `rotate` is the only way a program has
of changing direction, so a program-driven Earth would swing its axis round with it, teaching exactly the
misconception the exhibit exists to correct. It is a child of one prop reading the shared `yearDay`, and
the check tool holds the axis to one direction in every month. The lamp sits at the orbit's true focus,
off-centre by the real eccentricity: about seven inches on a 34ft orbit, which is the point.

**A CHAIN AGAIN, IN RECORD ORDER.** Clock before Moon, dial before column. The clock waits a moment before
reading `moonDay`, because that does not exist until the Moon, which reads the clock, has started. The
column ships WITHOUT a guard on its arccosine, on purpose: past the polar circle it has no answer and
Activity 4 is fixing that.

Things it hit, most of which generalise:

- **Near-black terrain under a low sun reads as a brown hillside**, since anything seen at a grazing angle
  reflects, and in HiFi it would be lit sand. The floor is an unlit black ring over the terrain.
- **A hard-edged shell round a sphere is a brown ring, not a glow.** The Sun's is a gradient on a sprite.
- **A board on a dome throws a shadow 150ft at this sun height**, across the instruments at the far side.
  The gauge and its column take no shadows, because a shadow across a reading reads as part of it.
- **A polar ice cap to 80 degrees is everything a student at the pole can see.** It is 7.5ft now.
- **A gibbous moon is lit on both sides of its middle**, so "lit on the right" has to mean more on the right.
- **Two paths on one circle z-fight.** June and today are the same circle by default, so today is thicker.
- **A plate's "right" is outward x up for someone looking outward.** Taken the other way the plate's back
  faces the pole, and the name above every moon rendered as a black rectangle.

**Performance, measured at the pole on the development Mac, in the app**: 38 records / **109 draw calls** /
87k drawn / 81k of geometry / 99 meshes / **0 transparent meshes** / **0 point lights** / 325ms to load,
25 KB world file. The lightest populated world in the app, and the moving Moon's repaint does not show in
a 0.6ms warm render. Per prop: moon ring 24.8k triangles, shell 18.4k, season orrery 16.6k, sky bowl 6.8k,
moving Moon 4k. **Not yet measured on an i5/i7 Chromebook.** In HiFi it needs two theme overrides, both
in `themes.js`: no disc in the sky, or from the floor there are two Suns, and a `haze` of -0.3, which
zeroes the shader's glow round the sun and stops space looking hazy. The black floor ring runs to 9000ft
because `FAR_TERRAIN_RADIUS` does.

### Atom Hall, and a chart you walk through

`AtomProps.js` + `AtomModel.js` + `AtomPrograms.js` + `atomHallLayout()`. Gallery world 46, and HiFi
gallery world 47 -- in `PRESET_WORLDS` (key `atomhall`), deliberately not in any menu, seeded with
creator "Dmitri Mendeleev". The periodic table as a skyline, seven walk-around molecules, a salt crystal, and a
tank of particles run by one temperature.

**THE CODING IS BLOCKS ONLY, per Rich.** No record carries `programJs`, and neither the boards nor
the cards mention JavaScript; `tools/check-atomhall.mjs` fails if that changes. The editor's toggle
is app-wide and stays. It leans on the Math blocks and `share`.

**Its lesson cards live on the world's own gallery page**, the Small Change mechanism: one fragment,
`lib/lessons/atom-hall.html`, named by `lesson_card` in `lib/teaching.php`, with a student guide and
a teacher card that each print alone. Every figure on them is checked against `AtomModel.js`.

**ONE TABLE, AND A MISSING VALUE STAYS MISSING.** `AtomModel.js` is pure arithmetic and feeds
everything. Radii are Cordero's 2008 covalent values (not van der Waals, which would break the trend
at the noble gases), electronegativity is Pauling as WebElements and the CRC tabulate it (so lead is
2.33), and nothing past curium is used, because what gets printed beyond it is convention rather
than measurement. He, Ne, Ar and Rn have no value and stand as dark stumps reading "no value". An
estimate at full height would look exactly like a measurement.

**THE SKYLINE IS ONE PROP WITH FOUR MESHES, and that needed the one engine change this world makes.**
118 towers as objects would be 236 draw calls and 118 green icons. But a merged prop cannot run a
program, so `PlacedRegistry.tick` now passes `programManager.worldVars` as the third argument of
`tick.update()`, and the skyline reads the `trend` two buttons `share`. Note `composeTicks` had to
forward it too. Two additive record fields exist for the same reason: `programIdle` (waits for its
▶ instead of running on load, or two buttons sharing one value race every time the world opens) and
`programQuiet` (runs, no ▶, or 24 particles are 24 green icons in front of what they are showing).

**A TOWER RISES, IT DOES NOT STRETCH.** Each is built 66ft tall and sunk until what is above ground
is its value, the Midway energy bar's idea. So the windows and the roof band ride up with it and
only positions ever change. That is not a nicety: `ThreeBridge` re-uploads position, normal and
colour on a version bump and NOT uv, so a stretched tower with rewritten UVs would look right here
and smear in HiFi. The position attribute is `DynamicDrawUsage` (which is what makes the bridge's
Babylon buffer updatable), the bounding sphere is set by hand or the near side culls once a tower
moves, and nothing is written while nothing moves. It needs flat ground: `amplitude: 0`.

**THE GROUND IS TRUE ZERO, and it forced the shopfront.** 1ft = 5pm and 15ft = 1 Pauling unit, both
stated on the boards. A label on a tower's face would ride off with it and a stump has no face, so
every cell has a fixed 5.2ft plinth whose four faces are the printed tile. That only works because
every real value is taller than 5.2ft (helium, 5.6, is the smallest); the check tool holds it.

**THE ARRIVAL IS THE HELIUM CORNER AND THAT IS THE COMPOSITION.** Radius grows down and to the left,
so from the printed table's bottom edge the tallest row hides everything. From helium the smallest
atoms are at your feet and the city climbs away. Electronegativity runs the opposite way, so it
gets its own corner and buttons at francium. A table seen from a corner is mirrored, which is what
the two `ah-table-map` "you are here" boards are for. **A street must be readable across**: at a
13ft pitch a shopfront subtended over 120 degrees from mid-street, so the pitch is 14 and the plinths
narrower. A shopfront read at 3.3ft fills the 51 degrees either side and no more.

**A CHAIN OF THREE, IN RECORD ORDER.** The thermostat owns the numbers and stops. The thermometer's
column reads `temperature` and is the one place it becomes `speed` and `state`. A particle reads only
those two. So the thermostat must precede the column and the column the particles, or the first frame
warns of an unknown variable. Because the thermostat stops rather than looping, a program on the
burner takes over by sharing a newer `temperature`, and the thermostat's ▶ takes it back.

**WHAT THE TANK IS HONEST ABOUT, and this is load-bearing like the research section's line.** Speed
is k x sqrt(T), so 4 times hotter really is 2 times faster, in feet per step. But a particle melts
because an `if` says so: no forces, no mass, and no plateau at a melting point. A placard and the
teacher card both say so, and the guide's last question is built on the missing plateau.
**A particle never changes colour**, because the commonest misconception here is that particles melt.
It moves forward and up only (`moveBoth`), which is why the tank is wide and shallow: full 3D would
need sin and cos per particle, doubling a stack a student is invited to read.

**The crystal is half packed and half open**, Fantastic Voyage's half-whole-half-sectioned argument.
Same positions, 7ft apart so a student fits between them; the true ionic radii add to 2.83 A against
a 2.82 spacing, so the packed half really touches. The open half is north, facing the city.

Things it hit:

- **A record's programs are per-particle, so the file is the app's biggest at 130 KB**, twice Midway.
  Each of the 24 particles carries about 3.5 KB of block JSON, because block ids must be fresh per
  object. It still loads in 270ms.
- **A column in the middle of a thermometer covers its own labels** the moment the reading is hot.
- **A stand taken to the atom nearest the axis** ran straight up through caffeine's rings.
- **A kiosk at `#lesson-card` floated above its stand, and only on the live site.** A same-origin
  frame opened at a fragment scrolls its ancestors, and `#css3d-layer` was `overflow: hidden`, which
  script can still scroll, so the whole layer moved 133px. It cannot be seen on localhost, where the
  gallery is cross-origin. The layer is `overflow: clip` now, which is not a scroll container at all.
- **The arrival frame had to be cleared twice.** At full size the two buttons and a placard covered
  the city, so the buttons shrank and the placards moved down the east avenue. The map board stands
  on 5.4ft legs so the kiosk in front of it hides only its posts.

**Performance, measured at the spawn on the development Mac, in the app**: 77 records / **205 draw
calls** / 393k drawn / 200k of geometry / 147 meshes / **1 transparent** / **0 point lights** / 63
textures / 0.9ms warm CPU render. 270ms to load, 130 KB world file. Per prop: salt crystal 97k
triangles, caffeine 25k, benzene 13k, hall ring 9k, ethanol 9k, skyline 6k, methane 6k. **Not yet
measured on an i5/i7 Chromebook.** Runs unchanged in HiFi, including the rising towers and their
shadows.

**The HiFi gallery carries it, Small Change (45) and Newton's Midway (46) without their cards.** A
world page there links to the main gallery's card through `lesson_page` in its `teaching.php`, so the
static figures stay in one copy. Its screenshots are from the HiFi production build, which has no
`window.__debug`: to catch the city risen, press the real green arrow.

### Newton's Midway, and a world whose rides are physics models in blocks

`MidwayProps.js` + `MidwayModel.js` + `MidwayPrograms.js` + `midwayLayout()`. Gallery world 45, in
`PRESET_WORLDS` (key `midway`), seeded with creator "Isaac Newton". High school mechanics on a
fairground, blocks only: **no record carries JavaScript, and neither lesson card mentions it**, per
Rich. Six stations: Drop Tower, Big Cannon, Test Track, Coaster Hill, Bumper Cars, Swing Rides.

**Its student lesson guide and teacher lesson card are on the world's own gallery page**, through the
same mechanism as Small Change: `lib/lessons/newtons-midway.html`, named by `lesson_card` in
`lib/teaching.php` under the slug `newton-s-midway`, each half printing alone.

**1 WORLD FOOT = 1 METRE, stated on the welcome board, the rulers and the card.** A student types
g = 9.8 and reads metres with no conversion in any program. The cost is that the student is a
five-metre giant.

**TIME IS THE MODEL'S OWN CLOCK.** Each pass adds a fixed `dt`, so every computer gets the same answer
and the answer key holds, while a slow machine shows slower motion. That is why the card tells
students to read the number the ride says rather than a stopwatch. A pass with one move in it takes
one frame, so at `dt` 0.02 the rides run about 1.2x real time at 60fps. The programs step
velocity first and position second (semi-implicit Euler), the simplest rule that does not gain energy.

**`MidwayModel.js` carries TWO answers for everything**, the textbook's formula and a run stepped
exactly as the program steps it. The gap between them is part of the lesson: `dt` = 0.5 turns a
40.7 m shot into 35.4 m with no error message.

Things this world learned:

- **`tintGeometry`'s callback returns an ARRAY, not the Color it was handed.** Returning `c` writes
  undefined into the colour attribute, with no error.
- **The check tool found what looking could not.** The drop tower's lift overshot by up to a step, so
  a 10 m run really fell from 10.1 and said 1.44 s against the model's 1.42. The fall now starts
  from the number, not from wherever the lift stopped.
- **The first reversal of a pendulum is half a swing**, because it starts from rest at one side. Timed
  from there, the first report is half the period.
- **A cannon has to fire once per run, not in a loop.** The arc is left in the air so a second shot at
  another angle can be compared with it, and a loop would use up `MARKER_MAX_POINTS` inside a lesson.
- **A bar chart is a box standing underground.** `set size` is uniform, so a bar scaled by it grows
  wide as well as tall. Each energy bar is laid out with its top at ground level and raised by `move
  up`, so the terrain hides the rest and its visible height is exactly its share.
- **Boards go at the ends of a ride, not along it.** A ride is read side on from the midway, so a
  board in the gap hides what it is about.
- **The landing deck is at the muzzle's height less the ball's radius**, so "landed" in the program
  and landed in the world are one moment and the range formula holds exactly.
- **The scoreboard is the only place to change the crash.** Both cars read what it shares, which is
  what makes `share` worth teaching rather than a change to make twice.

**Performance, measured at the spawn on the development Mac**: 86 records / **344 draw calls** / 365k
drawn / 165 meshes / **1 transparent** / **0 point lights** / 78 textures. 65.7 KB world file. Per
prop: ferris wheel 21.9k triangles, flowering cherry 14.6k, japanese maple 12.1k, drop tower 5.1k,
bumper arena 4.4k, coaster track 4.1k, cannon barrel 2.5k. There is a lot of headroom, recorded as
that rather than spent: the rides read at the distances they are seen from, and the Midway is one of
the lightest populated worlds in the app. **Not yet measured on an i5/i7 Chromebook.** It is not in
the HiFi gallery, though the Math blocks work there because HiFi runs this editor.

### The Hall of Light, and a world where every beam is a program

`OpticsProps.js` + `OpticsModel.js` + `OpticsPrograms.js` + `hallOfLightLayout()`. Gallery world in both
galleries, in `PRESET_WORLDS` (key `halloflight`), deliberately not in any menu, seeded with creator
"Ibn al-Haytham". Geometric optics, blocks only, per Rich: six light benches round a roofless hall (mirror,
periscope, water tank, light pipe, prism, lens). The plan is `edusim-hall-of-light-plan.md` with Rich's other
plan documents.

**EVERY BEAM IS A PROGRAM DRAWING WITH THE MARKER, and a beam cannot see the glass.** There is no "touching"
block and no position reporter, so each beam keeps its own `x` (along the bench) and `y` (up) and is TOLD
where every surface is in its green blocks. The honesty placard says so: that is also how a real ray tracer
works. Beams travel with `move forward and up` (one tick, so the marker draws a straight diagonal) and never
`rotate`: reflection and refraction are changes to one variable, `angle`.

**A straight run is cut into `steps` EQUAL moves, never a fixed step.** That lands a beam exactly on its
surface, where a fixed step overshoots by up to a step (Newton's Midway's drop tower), and it still lets the
light be watched travelling. `travel()` in OpticsPrograms.js is the seven blocks every segment repeats.

**A BENCH IS ITS OWN FRAME**: (u, y), u along the board and to the right of a student facing it. Every part is
placed through the layout's `bench().part()` / `.beam()`, which turns bench feet into world feet, and a beam's
yaw is the board's plus a quarter turn, because a prop's forward is its +Z. The marker draws 0.125 ft above
an object's origin, so a beam stands that much below the line it draws. `OpticsModel.js` holds every bench's
geometry and an exact tracer for each, and `tools/check-hall-of-light.mjs` runs every beam through the real
runner and compares the path with the tracer vertex by vertex, at every setting the boards and the card name.

**THE LIGHT PIPE SHIPS WITHOUT ITS GUARD, on purpose**, the Stand on the Earth column's trick. Past the
critical angle `asin` of n sin i has no answer, `setResult` turns NaN into 0, and the existing toast fires.
Its wording now says "divided by zero, or asin of more than 1?" (`ProgramManager.js`). Activity 2 is two `if`
blocks; the check tool holds the shipped version to failing at 45 degrees and the fixed one to not.

**CUES HAVE TO FIND THEIR LISTENERS ALREADY RUNNING, so record order matters both ways.** The six prism
colours (`programQuiet` hats on "split the light") come before the white beam that says it; the five lens
beams come before the lens, which owns `f` and shares it; the water laser shares `aim` before the grey
spear line reads it. A hat-only beam starts its hat with `marker up, go back to start`, and every beam has
`homeFromRecord`, so a restart always begins at its laser.

Things it hit, by looking:

- **Dispersion is small.** In crown glass red and violet leave a prism 1.4 degrees apart, narrower than a
  3-inch tube over the bench. The prism is dense flint (Schott SF11, from its Sellmeier coefficients, which
  reproduce the published n_d and n_C, and the check tool says so) at about 10 degrees.
- **A periscope's mirror must face the side the light arrives from.** Both mirrors lie at -45, but the upper
  one's silver faces down-left and the lower one's up-right: turned the same way, one is backwards.
- **Text painted on a board must clear what stands in front of it.** The how-to lines sit top right, the one
  part of every bench the beams leave empty (`info`, and `infoRight` where a screen is in the way), and the
  prism legend sits past the screen's depth, since a 1.7 ft deep screen hides more board than its width.
- **A crowded arrival.** The benches leave a 14 degree window round the prism; the welcome board and kiosk sit
  outside it and the station placards moved ONTO the boards. The check tool holds the window clear.
- **Metal mirrors render black** (no environment map), so a mirror is a pale matte face with the textbook's
  hatching down its front edge, which also teaches the symbol.

**Performance, measured at the spawn on the development Mac, in the app**: 73 records / **132 draw calls** /
220k drawn / **5 transparent** (water, glass block, rod, prism, lens) / **0 point lights** / 104 KB world
file, the size coming from block programs, as Midway's does. Runs unchanged in HiFi, with bloom on the beams.
**Not yet measured on an i5/i7 Chromebook.**

### A Cabin Christmas, and a warm room against a blue night

`ChristmasProps.js` + `christmasLayout()`. A gallery world -- in `PRESET_WORLDS` (key `christmas`),
deliberately not in any menu, seeded with creator "Santa Claus". Built from a photograph of a decorated
tree beside a fieldstone fireplace in a log cabin, and THE ARRIVAL IS THAT PHOTOGRAPH: the spawn stands
inside, the tree 24 degrees left against the big back windows, the fire 18 degrees right. Outside is a
snowy spruce forest at twilight, the yard (lantern path, snowman, sleigh, a tree in coloured lights) and
a deck behind the French doors. `tools/check-christmas.mjs` runs both boards' programs and the train's.

**THE THEME CARRIES NO WARM LIGHT AT ALL.** Blue twilight sky, cool moonlight, a cool hemisphere fill;
every warm photon comes from three point lights the props carry (fire, tree, chandelier). That contrast
is the photograph. Windows glow from outside through a second pane facing OUTWARD only (additive,
FrontSide), so it is culled from inside and the view out stays clear.

Things it hit:

- **`photoMap` without an overlay never shows the photo on a mesh drawn before it loads.** It hands back a
  texture backed by a 1 x 1 pixel and swaps the image in later, and three allocates immutable storage at
  the first upload, so the swap logs `glTexSubImage2D: Offset overflows texture dimensions` and the
  surface stays blank. The library dodges it by passing a full-size `overlay`. The same warning appears
  while the Park boots, so something there may have this problem; it was not traced. The cabin floor is a
  canvas of wide pine boards instead, since `wood-floor.jpg` is narrow strip flooring anyway.
- **SNOW ON A BRANCH NEEDS THICKNESS.** A white vertex colour on the needles reads as frost, and a dark
  needle map multiplies it to grey. `snowCap()` copies each whorl's top surface, pushes it OUT along its
  normal where snow lies and IN under the needles where it does not, reusing the whorl's own index so it
  cannot be wound inside out. Where the two meet the copy dives through the branch, which is the ragged
  edge of a snow patch. The needle map is kept light for the same reason.
- **A SPRUCE IS A STACK OF CLOSED BRANCH WHORLS**, each lobed into drooping tips with a sub-branch ripple
  on the rim. Wound by measurement (`paramSurface` flips any triangle facing away from a reference), the
  Turkle Street rule. The hero tree adds 1,600 needle tufts along its branches, or the tiers read as paddles.
- **INTERIOR PROPS CAST NO SHADOW.** The roof already puts the room in the Moon's shadow, so drawing the
  tree, the fireplace and the furniture into the shadow map changed nothing on screen and cost about
  400k triangles a frame. `indoors()` turns it off.
- **A FIRE'S LIGHT GOES IN FRONT OF THE OPENING.** Inside the firebox it lit the brick and nothing else,
  and the stone face round the fire sat in the cool fill as grey pebbles in grout.
- **A `forever { forward f, rotate d }` WALKS A POLYGON whose circle is centred half a step AHEAD of
  "a radius to the left".** Placed against the naive centre the train ran 0.15ft off its rails.
  `TRAIN_CENTRE` is the real one; doubling both numbers (the board) then runs within 0.15ft of the middle.
- **Fieldstone has to fill its slot unevenly**: shorter than its course, nudged up or down, skewed, with
  pale mortar behind. Full-height stones on dark mortar are a grid of pillows.

**Performance, measured in the app on the development Mac**: 94 records / **331 draw calls** / 1.15M
triangles drawn at the arrival, 1.40M from the front yard (the most anywhere) / 3 point lights / 27.8 KB
world file. Per prop: fireplace ~120k triangles, hero tree ~125k, 55 spruces ~45% of the world's geometry
(near ones within 55ft at full detail with snow caps, the rest at about a third). **Not yet measured on an
i5/i7 Chromebook**, and 1.40M is near the top of the envelope. Not seeded into the HiFi gallery, and its
additive glows and flame cards have not been looked at in HiFi.

### The Laboratory, a walk-in lab whose equipment is also in the Model Database

`LabBuildingProps.js` + `LabEquipmentProps.js` + `laboratoryLayout()`, per Rich (2026-11-28). A gallery
world (key `laboratory`, creator "Marie Curie"), not in any menu: a 90 x 60ft school science lab you walk
into, with chemistry apparatus on the west islands and physics on the east, and outside a welcome board,
a web panel and two block-code activities (spin the centrifuge; flash the test tubes red and purple like
an indicator). Built by two helpers in parallel, one for the building and one for the twelve tools.

- **Every piece is a PROP_BUILDERS key AND a Model Database card**: the world places `lab-*` props, and
  `src/models/catalogLab.js` (spread into MODELS) gives each a `prop:` card, so a student can place more
  anywhere. Cards: `school-laboratory`, `bunsen-burner`, `test-tube-rack`, `titration-setup`,
  `hot-plate-stirrer`, `benchtop-centrifuge`, `fume-hood`, `air-track`, `hookes-law-spring`,
  `oscilloscope`, `ripple-tank`, `electromagnet`, `lab-safety-station`. Keys and ids are persisted.
- **The building exports `LAB_SPOTS`** (bench-top height, 22 bench spots, 6 floor spots, the door, the
  inside box) and the layout places by those labels, so the two cannot drift apart.
- **Bench tools are true size in their builders and enlarged in the world** by the record's scale (2 to
  2.5x for the small ones); the welcome board says so. The front-row islands are left clear for building.
- **The `laboratory` theme is flat to 100ft**, because the player walks on terrain and terrain rising
  under the 0.1ft floor shows through it. **`blendRadius` is an absolute radius, not a width**: set
  below `flatRadius` it reverses the smoothstep and raises hills INSIDE the flat zone, which is how the
  first pass buried the lab's floor under 0.4 to 0.8ft of grass.
- Moving parts (the centrifuge's lid-interlocked spin cycle, the titration drip, the stirrer, the air
  track's elastic exchange, the oscilloscope's sine, the ripple tank's interference) run on inner groups
  under `userData.tick` and honour `reducedMotion()`. The building can carry up to 6 point lights
  (`options.lights`); the world uses 3, its card none.

**Measured on the development Mac, at the spawn**: 30 records / 84 draw calls / 227k triangles drawn.
**NOT YET MEASURED ON AN i5/i7 CHROMEBOOK**, not looked at in HiFi, and not seeded into the HiFi gallery.
Facts on the cards were partly web-checked by the helpers (Hooke 1678, fume hood face velocity,
indicator colours) and partly from standard teaching, so **a teacher should still read them.**

### Sunflower, and the arithmetic of an ARRIVAL FRAME

`SunflowerProps.js` + `sunflowerLayout()`. A gallery world -- in `PRESET_WORLDS`,
deliberately not in any menu. A Kansas sunflower field in September seen by a deer mouse,
laid out along one worn path from the field edge to a nest dug into a bank, with five
challenge boards down it and four other mice already working it.

**THE SCALE IS INVERTED, the way A Bug's Life inverts it**, and one number does most of the
work: `MOUSE_SCALE = 40`. A deer mouse is 3.4in nose to rump, so at 40x it is 11.3ft long
with its eye about 3.7ft up -- a head shorter than the student, which is what makes the
other mice read as PEERS rather than as pets or as monsters. **The flowers are NOT at that
scale and could not be**: a real sunflower is 8ft, which at 40x is 320ft -- past the world
bound, past the fog and past the sky, at which point the field stops being a field and
becomes a cave. They are built at about 8x, so a stalk is 45-75ft and a head 11-17ft
across, and every placard states the real figure.

**The theme is the warm-against-cool argument run the other way.** The sky is the most
saturated in the app (`0x5fb4ea`) because the field is gold and green and a washed sky
under a gold field reads as haze; the ground ramp is tilled prairie soil (`0x6b5330` to
`0xa89154`) rather than grass, because what a mouse runs on is cracked earth and husks.
`hemiGround` is `0xa39872` at 1.7: every animal here is countershaded and all of it faces
the ground, which the sun never reaches -- at an honest soil brown the bellies came out
olive, which is Under the Sea's shark-belly lesson arriving on a mouse. The sun is BEHIND
the spawn (+Z, which is east here), so the same decision that lights the mice from the
front turns two hundred flower faces toward the arrival instead of showing it their backs.

#### The arrival frame, stated as arithmetic instead of as a warning

This project has recorded "check the arrival frame" for five worlds and hit it again here
in three different ways. The half-angle a 16:9 screen sees is **51.2 degrees** -- `fov: 70`
is VERTICAL, so it is `atan(tan(35) * 16/9)` -- and on a 16:10 gallery screenshot it is
only 48.3.

- **A board's own WIDTH is half the problem.** A 13ft board subtends 30 degrees at 25ft and
  18 at 40ft, so the fix for a clipped board is usually to push it FURTHER AWAY at the same
  bearing, not to swing it inward. The welcome board here stood 24.7ft out at 58 degrees
  and the title sign at 68, and the first render of the world delivered "MO SE." and "TH".
  Measured across the app, a welcome board sits **22-47ft out at 36-45 degrees** and a
  browser kiosk **13-31ft at 38-40**; this one is now 34ft at 35, with its far edge at 46.
- **TWO BIG BOARDS CANNOT SHARE ONE ARRIVAL FRAME.** Any 17ft sign inside the forward 50
  degrees either lands outside the bezel or sits behind the welcome board, and the browser
  station already owns 42 on one side. The title sign went to **105 degrees** -- square on
  to the first look round -- which is what the chalk world's fence and the observatory's
  Polaris sight are both doing.
- **A board has to be READABLE, and that is a SIGHTLINE rule, not an overlap rule.** A Bug's
  Life says this in words; here it is code. A grass clump is 25ft across and 20ft tall, so
  one standing 12ft from the reader hides a board 30ft behind it, and the first arrival had
  exactly that -- a single clump four feet off the line from the spawn to the welcome board,
  laying two stalks across its headline, having passed every overlap check there is. What is
  protected is the **segment from a board's own reading point to the board**: the spawn for
  the arrival pair, the nearest point on the path for a challenge board, and its own facing
  for anything else that is meant to be looked at square on. An `info-placard` is
  deliberately excluded -- it is read at arm's length, and protecting one cuts a 50ft
  corridor through the field for a sign a student is standing on top of anyway.
- **Planting takes a clearance, and the number comes from the LEAF CANOPY.** A hero
  sunflower's leaves reach about 12.5ft and a board is 5.5ft to its own edge, so 20ft is the
  floor for a plant and 34ft for a seven-plant stand. A leaf off the plant 14.3ft from the
  first building board lay across its whole kicker and title, and that plant overlapped
  nothing.

The board list for all of this is **read back out of `items`**, so a board added to the
layout later is protected by construction rather than by anybody remembering the rule.

#### A HILL IS SOLID, and a comment is not a measurement

`nestBank`'s own comment said its face and mouth were at `z ~= -99`. Built at width 118 and
depth 66 the prop MEASURES x = -59.3..59.0 and z = -39.9..47.9 about its origin -- the slope
and the crown tufts overhang both numbers it is given -- so the toe is at z = -78 and the
comment was 21ft out. Twelve props stood inside the footprint, and three of them were the
cut-through section and both info placards: the only explanation in the world of what is
behind that hole, all of it invisible inside sixty feet of soil. `inBank()` is now a
predicate the scatter and the stands both go through, and the three exhibits stand out in
front of the toe. **Found by walking to the nest and looking for them**, which is the only
way this kind of thing is ever found.

#### A CUTAWAY CANNOT HAVE A HOLE IN IT, so everything inside one has to stand PROUD

`extrudeOutline` fans the block's front face from its own centroid, so a cut face is solid
across the whole outline, and there is no CSG here to open it. Everything at z < 0 is
therefore behind an opaque wall whatever it is made of.

The first pass got half of this right and the half it got wrong cost the exhibit. Its
chambers were **closed ellipsoids pushed back until a shallow cap stood proud of the face**,
which is correct and is exactly how Machu Picchu's niches and Ellis Island's windows are
built -- a dark thing a hair proud reads as a hole because the lit soil around it is the
frame. But the nest, the three pups and the thirty-four stored seeds were then placed at
z = -0.9 to -2.8: inside that closed ellipsoid and behind the face twice over. All of it
modelled, merged, shipped and invisible, rendering as two black blobs on a bank.

So a chamber now hands back **the function that says where its own front surface is**, and
everything that goes in one is seated proud of that -- `RobotProps.onShell` and the
volcano's `surfaceAt`, for the same reason: hand-picked depths near a curved surface are
either buried or floating, and the two failures look nothing alike. It also hands back the
radius out to which its cap still clears the face, which is what decides how big the nest
inside it is allowed to be; woven out to 0.98 of the ellipsoid, as it was, most of the nest
sat where the wall is even after the depth was fixed.

Two smaller ones from the same exhibit. **A run has to sit ON the face, not behind it** --
sunk to `-r * 0.55` a tunnel is simply inside the block, where half-proud it reads as a
channel for the same reason the chambers do. And the three pups were placed on a small arc
of radius 1.9 at 0.5 radians apart, which puts all three at x = 1.6..1.9 and spreads them
0.29ft -- less than a fifth of one pup's width. They rendered as a single pink mass, and
**the count is the point**: the placard beside them says three.

#### `keepColor` IS THE DOCUMENTED TRAP RUN BACKWARDS

The rule this file already records is that `mergeParts` OVERWRITES a part's colour attribute
unless `keepColor: true` is set. The reflex that follows from it -- set it everywhere -- is
what `sunflowerStand` did, and it is wrong: **`keepColor` on a part that has no colour
attribute of its own does not preserve anything, because there is nothing to preserve, and
the merge fills WHITE.**

`sunflowerParts` sets `keepColor` on exactly the parts it has tinted per vertex and leaves
it off the ones carrying a single flat colour -- the receptacle and the phyllaries. Forced
on, those came out pure white: measured, 56 vertices at 1.00,1.00,1.00 where a standalone
plant has them at `SUN.bract`. The receptacle is the green cushion on the BACK of a head, so
the symptom only showed walking south down the field -- every flower in every stand
presenting a white disc instead of a green one, and a field of sunflowers seen from behind
reading as a field of daisies.

#### `tutorialBoard`'s tip was never measured

The fifth instance of this project's most repeated bug -- after `cardTexture`'s body,
`standingSign`'s title, `welcomeBoard`'s lead and the chalk blackboard's headline. `tipTop`
was a fixed `h - 156`, room for about three lines of the 28px italic below it, which takes
two decisions blind at once: the steps were fitted to whatever was left ABOVE a line that
had nothing to do with how long the tip actually was, and the tip was then drawn from that
line at a fixed size with no fit at all. Hand the board a four-line tip and both halves fail
together -- the last step runs INTO the tip and the tip runs off the bottom of the panel.
The tip is measured now and `tipTop` follows from it; a three-line tip at 28px lands within
three pixels of the old fixed number, so every board already shipped is untouched. This is a
shared prop, and the three longest tips in the app are in **this** world, My World and A
Bug's Life.

#### What the two hero models are read from

- **A SUNFLOWER IS ITS HEAD**, and a head is three surfaces that are nothing like each
  other: a spiral-packed disc, a ring of long veined ray petals, and a collar of green
  bracts. The disc is the one everybody recognises and the one no amount of geometry can pay
  for at field counts -- 1,200 florets at a real 137.5 degrees is 30k triangles a head and
  there are eighty heads -- so it is a **painted canvas carried as `map` AND `bumpMap`** on a
  domed grid. **One near-white atlas** in four u bands (leaf / petal / stem / blank) is what
  lets stalk, leaves, petals and bracts share ONE material and therefore one mesh.
- **A MOUSE IS ITS FACE AND ITS SILHOUETTE**: a pointed muzzle, two enormous thin round
  ears, two black beads standing proud of the fur, a long bicoloured tail and white feet.
  Everything is placed through `onShell`, and the limbs through `chain`, which sockets every
  joint by construction.
- **Three detail tiers**, the araucaria trap written down for a field of a hundred and fifty
  plants: `hero` 22.4k triangles, `field` 4.4k, `far` 1.2k, and a STAND of seven plants
  merges to three meshes rather than seven times two.

**Performance, measured in the app at the spawn**: 117 records / **403 draw calls** /
1.42M drawn / 773k of geometry / 256 meshes / 4 transparent / **1 point light** / 338
textures. 45.3 KB world file. Per prop: sunflower 22.4k triangles each (x15), fallen-head
22.2k, field-mouse 20.8k, mouse-runway 20.2k, mouse-nest-cutaway 16.6k, nest-bank 13.9k,
prairie-flower 7.1k, sunflower-stand 4.4k each (x25), prairie-grass 1.5k. The one orb is
buried behind the section -- the reef cave's trick, because a cut face is lit entirely by
the hemisphere and an orb in the open reads as an artifact hanging in front of the exhibit.

### A Bug's Life, and building a world around CHALLENGES

`BugProps.js` + `bugsLayout()`. The only preset laid out as a **workshop** rather than as a
place to look at: an avenue from the spawn to the nest, five `tutorial-board` building
challenges down the left, five `activity-board` coding challenges down the right, and the
whole middle strip deliberately empty. That emptiness is the design — a fresh construction
piece lands `PRIMITIVE_SPAWN_DISTANCE` ahead of the student and spirals out, so anything in
the middle is something to build round. My World found that out; this world is laid out to
it from the start, with every prop pushed to the sides and the far end.

**The scale is inverted.** Every other world shrinks the scenery to fit a 5ft person; this
one leaves the person at 5ft and grows the world to about **60×** around them, so a grass
blade is a fifty-foot tower and a breadcrumb is a boulder. Not the literal 300× an
ant-to-human ratio gives: at 300× one blade is past the world bound and past the fog, and
you lose the sky — at which point it stops being a meadow and becomes a cave.

**What makes an ant read as an ant**, in order: a genuinely narrow **petiole** (waist)
between the middle and rear sections; **elbowed** antennae, bent sharply partway, not smooth
feelers; and six legs on the **middle section only**. Two things nearly cost it:

- **Thick dark legs make a spider.** The first pass had them at 0.11 radius in the darkest
  tone available, and six heavy black legs splayed round a body is unmistakably the wrong
  animal. They are wiry now and the same colour as the body.
- **Near-black detail on a near-black silhouette is not detail.** The antennae were drawn in
  the darkest tone and vanished against the body and the soil. They carry half the
  identification, so they are the *lightest* tone on the model, thicker than instinct says,
  and have a bead at the elbow to say "this bends here".

Traps that generalise:

- **A curved stem has to be sampled along a real curve.** `grassBlade` first placed each
  segment at its own height and rotated it by the local slope — but the sideways
  displacement grows far faster than the vertical spacing, so by halfway up the pieces no
  longer touched and a clump read as green dashes hanging in mid-air. It now walks a
  `QuadraticBezierCurve3` and derives each segment's rotation FROM the two points it lies
  between, which cannot come apart.
- **A hole needs a real crater, not a dark spot.** `antHill`'s pellets stop well short of
  the middle; ringing them all the way in left a dome with a smudge on top.
- **Anything inside a cutaway chamber must sit in FRONT of the void's own front face.** The
  granary's seeds were at the slab's mid-depth, which is *inside* the dark box, so the
  chamber came out empty while the identically-built nursery next to it showed its eggs.
- **A grid of boxes is pixel art.** `nestCutaway`'s soil face staggers alternate courses by
  half a cell and varies every lump's size; on a straight grid the vertical joints line up
  all the way down and a wall of earth reads as Minecraft.

### Photo textures, but only on the big flat surfaces

`SurfaceTextures.js` loads photographic maps from `public/textures/` for the handful of
genuinely large **flat** surfaces: the terrain, the museum and library hall floors, and
the Mars dome deck. Everything else stays generated in code.

The line is drawn there on purpose. A photograph wins where a surface is big, flat and
seen close up — real material has colour variation at several scales at once, which no
amount of summed sine waves invents — and "a photo has no silhouette" costs nothing when
the surface genuinely is flat. On anything a student walks around, generated geometry
plus `PropKit.relief()` is still right: a photo cannot give a T. rex a profile. Sources
are CC0 (ambientCG), so nothing here carries an attribution obligation.

Four things hold it together:

- **Missing files degrade, they do not break.** `photoMap()` returns a Texture
  immediately, backed by a 1×1 white pixel (or by the overlay canvas, below). A map
  multiplies the material's colour, so white is a no-op — with `public/textures/` empty
  the whole app renders exactly as it did before this existed, with one console warning
  per file and no errors. These are fetched over HTTP at runtime, so a 404 must never
  take a world down.
- **Decoded images are cached; Textures are not.** `disposeObject3D()` disposes a removed
  object's `map` outright, so one cached Texture handed to two props dies with the first
  removal — the same trap that governs materials throughout `src/props/`. Caching one
  level lower, at the `HTMLImageElement`, keeps the decode and the request shared while
  every caller still owns its own Texture. (The ground mesh is the one exception: it is
  created once and mutated in place forever, never disposed, so `SceneSetup` caches its
  detail textures per file.)
- **The terrain's ground maps are converted to pure LUMINANCE first** (`luminance: true`,
  Rec. 709 weights). Normalising per channel removes a photo's average colour cast but
  keeps the *relative* differences between channels, so a mossy patch in the source stays
  greener than the grit around it — fine on grass, and quite wrong on the Moon, where it
  left the regolith visibly mottled with green. Discarding hue entirely means the theme's
  ramp owns the ground colour completely and the photo contributes only grain, grit and
  wear, which is the whole reason it is there. Rec. 709 weights rather than a flat channel
  average: the eye is far more sensitive to green, and a flat average visibly darkens
  foliage.
- **`neutralized()` is what lets a photo coexist with `vertexColors`.** The terrain is
  vertex-coloured from each theme's `groundLow`/`groundHigh` ramp, and a material with
  both a `map` and `vertexColors` multiplies them — dropping a grass photo straight on
  would stain Mars and the Moon green. Normalising the photo **per channel** to a mean of
  white makes the multiply a no-op on average: the theme still decides the hue, the photo
  contributes grain, grit and wear. Per channel, not by luminance — a single luminance
  divisor leaves the photo's colour *cast* intact, which is exactly the green-Mars bug.
- **Composite the existing canvas over the photo; never replace it with a bumpMap.** The
  instinct is to promote the photo to `map` and demote the canvas to `bumpMap`. That is
  wrong wherever the canvas carries **colour that means something** — the museum floor's
  two-tone checker is a checkerboard *because of its colour*, and the Mars deck's yellow
  hazard ring and painted MUSTER marking are not markings once they are relief.
  `photoMap({ overlay })` multiplies the canvas over the photo instead, and the canvas can
  still be passed separately as `bumpMap` for the joints. It also makes the no-file
  fallback exact rather than merely acceptable, since the composite degrades to the canvas
  alone.

Three tuning rules, each learned the hard way:

- **`neutralize` has to be set against how much the OVERLAY needs to stay readable, not
  against how good the photo looks.** The library's boards and the Mars deck plate take
  0.85 because their overlays are low-contrast seams. The museum floor takes **0.3**: its
  overlay is the entire design of the room, and at 0.85 a high-contrast blue-grey marble
  buried the checkerboard completely and the gallery came out looking like camouflage.
- **`overlayTiles` exists for overlays that do not tile.** The Mars deck's canvas is one
  circular layout drawn once across a 44ft floor, so at 1:1 the photograph was stretched
  to 44ft as well and turned to mush. Tiling the photo 6× *inside* the composite gives the
  plate a ~7ft repeat while the hazard ring and MUSTER marking stay where they were drawn.
- **The terrain wants the photo TWICE** — neutralized as `map`, and again raw as
  `bumpMap`. Neutralizing is what keeps the photo's colour out of the theme's way, but a
  bump map wants the full range; flattening it toward white flattens the relief with it.
  The rebalanced colour map on its own is too washed out to read at standing height, and
  the bump is what actually puts grain under a student's feet.

`photoMap` takes `repeat`/`repeatY` separately because the library floor tiles 24×18 — a
scalar repeat stretches the boards.

### Programming activities: two per world

Every preset world carries two `activity-board` props — big, bright signs setting a
programming challenge for one particular object in that world, with the exact blocks to
snap together. `WorldPresets.activity()` places one; `ctrlStep`/`moveStep`/`lookStep`
build its block list.

**The chips are coloured from `CATEGORIES` in `BlockDefs.js`, not from a copy of those
hex values.** That import is the whole trick: the orange chip on the sign is the same
orange as the `repeat` block the student is about to go and drag, so the board teaches
the palette while it sets the task. A local copy of the colours would drift silently and
produce exactly the confusion the board exists to prevent.

**Every sequence on these boards has been run.** That used to carry a hard constraint:
`move X/Y/Z` shifted an object along the **WORLD** axes, so rotating something did not
change where it then travelled, "drive around the field in a square" was not writable at
all, and every patrol had to be an out-and-back with a `rotate 180 degrees` in the middle.

**`move forward` and `glide` removed that constraint**, and the boards were rewritten
when they landed. Both follow the object's own facing (`getWorldDirection()`, i.e. its
local **+Z** — the same forward every prop in `src/props/` is authored to), so a `rotate`
now genuinely steers. `repeat 4 { move forward 10, rotate 90 }` returns to its exact
starting point, and several boards teach that as "360 divided by the number of sides".

**Motion is `move forward` / `move up by` / `glide` / `rotate` / `go back to start`.**
`move up by` is the one that is NOT relative to facing, deliberately: up is up whichever
way a thing is pointing, and a lift that tilted with its object would be useless for the
jobs it exists for — raising a dome onto a building, floating a balloon, dropping rain
(negative goes down). Everything else follows the object's own +Z, so a `rotate` genuinely
steers and `repeat 4 { move forward 10, rotate 90 }` closes a square.

There was a period with no vertical block at all, and five boards that had raised an
obelisk, a dome, an ash column, a rain curtain and a helicopter were rewritten onto
`changeSize`/`setSize`, `setOpacity` or `say`/`whenSaid`. Those rewrites are still there
and still work — they were not reverted when `move up by` landed, because a board that
teaches two blocks at once is not improved by teaching one.

`moveX`/`moveY`/`moveZ` are a different thing entirely and are **retired** — see below.
Do not confuse `moveY` (retired, world axis, absent from the palette) with `moveUp`
(current, world axis, in the palette). They do the same arithmetic; only one of them is
something a student can still find.

`moveX`/`moveY`/`moveZ` still exist in `BLOCK_DEFS` and in the runner, flagged `retired`
and absent from `PALETTE_ORDER`. **They must stay there.** A block type is persisted
inside every saved program — in IndexedDB, in an exported world file, in the copy a
student sent a classmate — so deleting them would not tidy anything up, it would turn
somebody's working program into a silent no-op with no way to see why.

Two placement rules, both learned by getting them wrong:

- **The posts go OUTSIDE the panel**, unlike `standingSign`, which tucks them inside its
  edges. That works there because its text is centred; an activity board's text is
  left-aligned and starts a few inches in, so an inset post stands in front of the first
  character of every single line.
- **A board has to be readable, which is a stronger condition than not overlapping.** The
  automated overlap sweep passes things that are visually hopeless — a tree fern's fronds
  or a bridge abutment can sit clear of the board's box and still cover half of it from
  the angle a student actually approaches from. Boards need eyes on them, not just a
  clean audit.

`pondGeese()` exists because of this feature. The geese were built into `parkPond()`, so
clicking one selected the entire pond — "program the geese to paddle about" moved the
water, the bank and the cattails with them. **Anything a student is invited to program has
to be a thing they can pick**, which is a placement decision as much as a modelling one.
`parkPond` still draws its own pair by default (`geese: true`) so every world already
saved with a pond is untouched; the Park asks for `geese: false` and places the pair
separately on top.

### Flowers: geometry for the shape, a texture for everything else

`flowerBed()` and `wildflowers()` both plant the same thing — a balloon flower
(*Platycodon grandiflorus*) modelled from a photograph: a five-pointed star of fused
petals with darker radiating veins, a deeper throat, and five pale stamens round a short
style. They were spheres on sticks.

**The whole design turns on one idea: the shape is geometry and everything else is a
texture MULTIPLIED by a per-flower vertex colour.** That is normally the trap this file
warns about — a material carrying both `map` and `vertexColors` multiplies the two, which
is what turned the bear dens black — and here it is the entire point. The map is a
near-*white* veined disc, so it carries pattern and no colour of its own; the vertex
colour carries the hue and is different on every bloom. One 256px canvas and one merge
therefore give a drift where no two flowers share a colour, each correctly veined. Painting
veins as geometry would be fifteen extra solids on each of ~740 flowers.

Four things worth keeping:

- **A more detailed flower is a CHEAPER one here.** The head is a 10-segment
  `CircleGeometry` with alternate rim vertices pushed out to the tips — ten triangles,
  against roughly forty for the 5×4 sphere it replaces. The Park's triangle count went
  *down* by ~48k. Its UVs must be rewritten from the final outline, though: `CircleGeometry`
  lays them out for the circle it started as, and leaving them squeezes the veins into the
  notches.
- **Draw the veins FAT in texture space.** A bloom is ~30 screen pixels across with a
  student standing over it, so a 3px line on a 256px canvas lands under one screen pixel
  and mips to nothing — the first pass came out as flat coloured stars with no veining at
  all.
- **`notch: 0.66`, not 0.58.** A balloon flower's petals are fused for half their length;
  a deep notch makes a starfish, and narrow petals have no room to show veins.
- **Size and colour are randomised, but height and bloom size are the SAME roll.** Rolled
  independently a drift is big flowers on stubby stems beside pinheads on tall ones, which
  reads as broken rather than varied. Hue, saturation and lightness are then jittered per
  flower on top of the palette pick — eight flat colours across 170 flowers still reads as
  eight kinds of plastic.

`flowerTemplates()` pre-builds eight size buckets, each with its stem and two leaves
already merged into one stalk geometry, so **every plant costs `mergeColored` exactly two
parts** — a stalk and a head, the same as the old sphere-on-a-stick. The first version
built a fresh stem, two leaves and a head per plant: ~3,700 geometries and 2,960 parts for
the Park. Nobody can tell 170 continuously varied stem heights from 170 drawn out of eight
once each also has its own lean, yaw and colour.

**Deliberately not replaced**: `floweringTree()`'s blossom canopy (a crown mass, not a
flower model), Dinosaur Island's `magnoliaShrub()` (a Cretaceous magnolia, and that world
teaches it as one of the first flowering plants — a modern garden perennial there would be
wrong), and the water-lily dots on the pond's lily pads.

### The Canada goose, and how a small animal is built here

`canadaGoose()` in `ParkProps.js` is the app's one detailed bird, modelled from a
photograph, and `pondGeese()` is now just a pair of them swimming. It is registered as
`canada-goose` too, so a single one can be placed anywhere. Both poses come out of the
same builder: `pose: 'swim'` sinks the bird to its waterline and drops the legs, which is
the one deliberate break from "origin is the base centre" — a floating bird has no base.

**A species is a list of field marks, not a silhouette.** The first version was three
spheres and it was unmistakably a duck-ish blob; what makes this one a Canada goose is,
in order of how much each one buys: the **white chinstrap** (a strap, narrow at the eye
and broadening to meet its twin under the throat — not a white disc on the cheek), a
**long** black neck carrying the head a full body-depth clear of the back, a **pale**
greyish breast that is nearly as light as the belly, and pale-edged feathers over a brown
wing. Get the chinstrap and the neck length and it reads at fifty feet.

Four things this hit that generalise to any small animal here:

- **Feathers need something underneath them.** Rows of blocks on a bare flank read as
  planks stacked on a goose. A solid wing *shell* supplies the mass and silhouette, and
  the rows are laid over it purely for the barring — neither does the other's job.
- **They have to OVERLAP.** The step along a row is half a feather, not a whole one;
  spaced feather-to-feather the shell shows between them and it becomes a fence.
- **A row sunk inside the shell is invisible**, and the shell is a flattened tube, so it
  is widest at its middle and narrows toward the spine and the flank. Each row's lateral
  offset is set to its own height, which is why they are not a straight line.
- **The wing must start behind the shoulder.** The pale breast in front of it is a third
  of what you see from the side; buried, the bird is a dark lump.

Two mechanical notes. `gooseSolid()` bakes a full `Matrix4` into each geometry rather than
using `mergeColored`'s per-part Euler+translate, because nearly every piece is a squashed
sphere or a feather rolled about its own long axis — and because it lets a whole pair
merge into **three** meshes total (matte underparts, matte plumage, glossy head) instead
of three per bird. Its `about` argument is the pivot for that rotation and scale, and it
is not optional decoration: the swept tubes are authored in absolute bird coordinates, so
flattening the belly by 0.6 around the default origin does not squash the belly, it drops
it half a foot through the floor.

**Segment counts here are low because of VIEWING DISTANCE, not because of the budget** —
4.4k triangles a bird, ~7.8k for the Park's pair, against 11.5k before a pass over every
sweep and sphere. These are read from across a pond, where an 18-segment sweep and a
26-segment one are the same goose. That argument is perceptual and survives the move to
an i5/i7 target unchanged: spending triangles on detail nobody can resolve buys nothing
at any budget.

**The inverse is now the live question, though.** `canada-goose` is registered as a
standalone prop, so one can be placed anywhere — including somewhere a student walks
right up to it, which is exactly where 18 segments *does* show. A near-field rebuild at
higher segment counts is well within the new envelope and is the kind of fidelity the
hardware-target section is asking for; the pond pair is simply not the case that needs
it. The Park is 752 draw calls / 592k triangles / 3.5ms with the new pair in it, against
748 / 578k before: two extra draw calls for the whole flock.

### Startup assets always re-fetch, never store bytes

`StartupAssets.js`'s `loadLibraryModel()` / `loadTreeModel()` / `loadBillboardImage()`
always fetch fresh from their fixed `public/` URL, on first boot *and* on every
rehydrate/load — their records only ever store a transform. This is deliberate: they're
project assets, not user uploads, so duplicating their bytes into IndexedDB or a save
file would be pure waste, and it's the only way the tree's manually-applied textures
(next paragraph) survive a reload.

`public/tree/MapleTree.obj` ships with a `mtllib` reference but no matching `.mtl`
file, so `loadTreeModel()` hand-matches bark/leaf textures to hardcoded internal mesh
names (`tree_Mesh`, `leaves`, `leaves.001` — confirmed by inspecting the file, not
guessed). If that model file is ever replaced, this mapping can break silently (no
error, textures just don't apply).

### Shared loading/placement utilities — the real dedup points

- `ModelLoader.js`: `buildBatchLoadingManager()` + `loadModelFile()` is the *only*
  place glTF/OBJ loading happens — used by `ImportManager` (fresh imports),
  `WorldStore` (rehydration), and `StartupAssets`. Don't reimplement loading
  elsewhere.
- `Placement.js`: `nextPlacementXZ()` (the golden-angle spiral) and `faceCamera()`
  are shared by `ImportManager`, `DrawTool`, and `StartupAssets`.
- **Gotcha**: `Object3D.lookAt()` orients a plain object's local **+Z** toward the
  target — the opposite of `Camera.lookAt()`, which orients **-Z** toward it (three.js
  swaps the eye/target args internally for non-camera/light objects). `faceCamera()`
  targets `camera.position` directly *because of this*; targeting a point beyond the
  mesh (the original implementation) silently produces mirrored/backwards textures on
  images and balloons.

### Model-height normalization

`ModelLoader.scaleToHeight(object3D, targetHeight)` measures the current bounding-box
height via `Box3` and rescales to hit the target exactly. It's translation-invariant
and idempotent (safe to call on an already-scaled, already-positioned object), so the
same function backs both the import-time auto-scale and the object menu's "Reset to
5ft tall" action. `groundLiftFor()` computes how far to lift the model after scaling
so its *base* — not its local origin — touches the ground.

### Click-to-edit object menu

`ObjectMenu` listens for `pointerdown`/`pointerup` on the canvas and distinguishes a
tap (small movement, short duration) from `PlayerController`'s own look-drag, which
runs independently and is unaffected. On a genuine click it raycasts against
`registry.getRootObjects()`, resolves the hit via `registry.resolveRoot()`, and opens
a floating panel (Size % / Move ft / Program stub) at the click point. Edits mutate
the live object3D directly, then `persistTransform()` re-derives `record.transform`
and calls `worldStore.saveObject()`.

### Motion and camera: the animation contract, one spring, and the borrowed eye

Five modules, and the reason they are five rather than fifteen is that half the app's
"add an ease" and "point the camera somewhere else" jobs turn out to be the same two
pieces of plumbing invented over and over.

**`PlacedRegistry.tick()` has been calling `item.tick?.update?.()` on every placed record
every frame since the beginning, and only animated GIFs ever used it** — because
`WorldStore.rehydrateOne()`'s `preset-prop` branch was the one branch that never passed a
tick through. That is a single argument, and until it was added not one of the 511 prop
builders could animate itself. The `primitive` and `built-model` branches had the same
gap. `tick(dt, camera)` now: a tick that counts FRAMES runs at a different speed on every
machine, which is exactly why `glide` reads a real clock, and the camera goes through
because a creature that turns to watch the student has to know where they are standing.

**`RootMotion.js` is the contract, and it had to exist BEFORE anything animated.** Four
places read the live transform off a registered object and write it somewhere permanent —
`BuildGizmo.persist()`, `Duplicator`, `ProgramManager.captureHome()` and
`renderModelFromCluster()`. So an object that has been bobbing since load gets that
mid-air pose baked into IndexedDB the moment anybody touches it with the gizmo, and again
on the next refresh, and again, so it walks away across sessions. There is no migration
for that: a record's transform is the only truth there is. All four now read
`restTransform()`, which returns the rest pose while something is animating the root and
the live transform otherwise. Anything that moves a root calls `beginRootMotion()` first;
`resetToRest()` every frame is what stops two motions on one object integrating each
other's output.

**`Motion.js` is one spring, one array, one tick, and it is time-boxed and guarded on
purpose.** Six separate things were each secretly "add an ease" — a glide that lands, a
piece that pops in, a world that arrives instead of cutting. Written apart they are six
easing curves that disagree and six places that forget the guard above. The guard is
`programManager.isRunning(id)` — which had existed since programs shipped and was called
by NOTHING in `src/` — plus `buildGizmo.activeId`. The birth pop hooks
`PlacedRegistry.add()`, a genuine single funnel covering all seven call sites and all
fifteen record kinds, and is suppressed while a world bulk-loads: popping all 116 records
of The Neighborhood at once is not an arrival, it is a fireworks display in front of
somebody trying to look at a town.

**Motion stickers are a persisted `record.motion = { kind, speed }`**, attached in
`WorldStore.addAndRun` — the one funnel every rehydration path goes through — so they
work on all fifteen kinds including a balloon painted thirty seconds ago. Seven of them;
`watch` is the one that makes a world feel inhabited, and it is deliberately the whole
object rather than a head, because `partRanges` do not survive `DinoProps.creature()`'s
second merge for the detail batch. The base tick and the sticker tick are kept separate on
the registry item, or swapping stickers would dispose an animated GIF's canvas timer.

**`Cinema.js` writes THE SAME camera object, and that is the load-bearing decision.** The
instinctive move — a second camera at the render line — is wrong here specifically:
`WebBrowserPanel` renders the whole CSS3D layer through the app camera captured at its
construction, and `browserStation()` puts a live panel at the spawn of every preset but My
World, so every one of those panels would stay painted for a viewpoint nobody is looking
through while ObjectMenu, PlayIcon, ConstructionManager and BuildGizmo all missed their
clicks at the same moment. It is the INVERSE of `VRView`, which needs proxies only because
`WebXRManager` overwrites whatever it is handed. `main.js` is `if (!cinema.active)
player.update(dt)`, and `cinema.tick(dt)` runs AFTER `programManager.tick()` because the
program is what moves a ridden object this frame — reading it earlier is one frame stale,
invisible under `glide` and eight feet of lag under `forever { moveForward 8 }`.

Things the rigs had to learn:

- **Arrow-key TURNING lives inside `PlayerController.update()`**, which is the thing being
  suppressed. `driveRig` applies `TURN_SPEED` itself off `player.keys`.
- **`WORLD_BOUND_RADIUS` only ever clamped the PLAYER.** Anything a rig drives has to
  reimplement it or it walks out into the fog and cannot be got back — this app has no undo.
- **Do not parent the camera to the ridden object**: `changeSize` multiplies
  `object3D.scale` and a parented camera inherits that into its near and far planes.
- **Framing takes the MAX of the vertical and horizontal solves.** `fov 70` is VERTICAL, so
  a 41ft T. rex seen broadside overflows a height-only distance — and both clamps really
  fire: a wildflower solves to 0.4ft (inside `camera.near`) and Whimsical World's Mars to
  593ft, outside `WORLD_BOUND_RADIUS` and past every theme's `fogFar`, so the hero shot
  would be a rectangle of fog.
- **The way out cannot be Escape alone.** There is no Escape key on a tablet and a rig
  takes the whole screen, so `.cinema-chip` copies `.stretch-done-chip` exactly: z-index
  41, above the drag ghost and below toasts, clear of the toast band.

**Zoom To** (per Rich) is the object menu's first row whenever the student is more than
`ZOOM_MIN_DISTANCE` (10ft) from what they clicked, and walks them to `ZOOM_GAP` (5ft) in
front of it (`zoomTo` / `zoomPose` / `zoomToRig` in `Cinema.js`). It is the one rig that does
NOT hand back to where it started: its `end()` rewrites `cinema.returnPose` to the destination,
the fly rig's trick, so Skip, Esc and the object being deleted mid-move all land there too.
Things it decides, each for a reason:

- **It stands in front of the POINT CLICKED, not the bounding box.** A box is mostly empty
  air for a turned or spread-out prop, so 5ft from a T. rex's box can be 15ft from the animal.
  `ObjectMenu.tryPick` hands `hits[0].point` to `open()`, stored relative to the object's
  POSITION, so a gliding object is chased and a spinning one does not swing the destination
  round in a circle. The web browser panel's edit icon opens the menu with no point, so a
  panel uses its centre, approached from its FRONT (it is backface-hidden).
- **Both distances are HORIZONTAL**, because the student walks. Measured in 3D, a shark
  overhead would offer a Zoom To that goes nowhere.
- **It looks at the point but tilts up no more than 25 degrees.** Centring a tree's crown 5ft
  away leaves a screen of sky and leaf with no ground in it.
- **The rig sets `easeIn: false`**, which `take()` now honours: it tweens from the student's
  own pose, and Cinema's 0.55s blend stacked on top made the move crawl and then rush. It
  moves along the ground, not in a straight line, which would cut through the hill between.
- With camera movement off (Settings) it is a single cut through `player.resetTo()`.

**Photo mode captures inside `animate()`, immediately after `renderer.render()` and in the
same task.** The renderer is built without `preserveDrawingBuffer`, so a read from a click
handler on a later tick returns a BLACK RECTANGLE with no error at all. Do not reach for a
`WebGLRenderTarget` to fix it: three forces the linear working space and `NoToneMapping`
for non-XR targets, so the picture comes back dark and flat and visibly not the frame the
student composed. "Hang it here" makes the photograph an ordinary `image` record — so it
saves, exports, rehydrates on a classmate's machine and duplicates with no per-kind code —
downscaled to 1024px, because a full capture is 650KB against a world file that is 9–30KB.
A photo can never contain a browser panel: the CSS3D layer is composited OVER the canvas.

**`Wind.js` is the app's first custom shader**, and the constraint that looks like it
forbids the wind is exactly what makes it free. Every prop is one merged mesh, which is why
a limb cannot be rotated — and why displacing every leaf is a per-vertex ALU cost on
triangles already being drawn. Zero draw calls, measured. Four things that would otherwise
bite, none of which errors:

- **DO NOT ADD A SWAY ATTRIBUTE.** `mergeGeometries` refuses a batch whose inputs do not
  share an identical attribute set — it returns null and the prop SILENTLY DISAPPEARS —
  and `LoftKit.mergeParts` strips everything outside `position/normal/uv/color`. The weight
  comes from local `position.y`, which already IS height above the base in feet because
  every prop here is authored origin-at-base-centre.
- **The weight must reach zero at the base**, or a grass field slides sideways across the
  ground like a sheet of paper.
- **A `customDepthMaterial` carries the same injection.** `PropKit.mesh()` sets
  `castShadow = true` unconditionally, so without it every swaying tree casts a rigid
  rest-pose shadow — which reads as a lighting bug, not a missing feature.
- **Wrap `uTime`.** Unbounded elapsed time in a `mediump` vertex shader bands visibly
  inside one lesson. And `customProgramCacheKey` must vary with the constants, or two
  differently-tuned props share a compiled program and the second renders with the first's
  numbers.

Applied in `buildProp()` **by `PROP_BUILDERS` key** — one place, no edits to forty prop
files, opt-in by name because "does this sway" is a judgement about what a thing IS: a
hedge does and a stone wall does not, and no property of the geometry can tell you which.
All 48 keys are verified against the real table. The **Nudge** rides the same shader —
grass parting as you walk through it — which in an app where nothing collides with
anything is the only acknowledgement the world ever gives that the student has a body.
`normalize(vec2(0.0))` is NaN and one NaN vertex takes the whole merged mesh off screen,
which presents as the prop being deleted when you stand exactly on it; hence the epsilon.

**The environment overlay sits OVER the theme, never instead of it**, and is re-applied at
the end of `applyWorldTheme` for a specific reason: that function replaces `scene.fog` with
a BRAND NEW `THREE.Fog` every time, so anything caching the old instance silently modulates
an orphan from the next world load onward — the symptom is "my sunset stops working when I
load a world", which reads as a bug in the world. Nothing caches; the fog is re-read.
The sun's elevation is clamped to about a fifth of the theme's own while the COLOUR runs
all the way to night, because `sun.shadow.camera` is an ortho box 400ft deep measured along
the light and the ground's footprint along that axis grows as `1/sin(elevation)` — at a
true sunset the far half of the world loses its shadows. Nobody notices the sun stopping at
twenty degrees; everybody notices the shadows going. The control is a **slider, not a
draggable sun**: a slider is operable by keyboard and by touch, and it does not have to win
a fight with `PlayerController`'s look-drag, which is registered on the canvas at boot where
`stopImmediatePropagation` from a later listener cannot reach it.

**`whenWorld` is a second hat type matched in the loop `broadcast()` already runs**, so a
JavaScript `whenSaid('sunset')` hears it too across the language boundary, with no new
mechanism. Events fire on the CROSSING of a threshold, never on the value, or dragging the
slider through dusk restarts every lamp in the world sixty times. `ProgramManager`'s hat
filter now asks the schema whether a block is a hat rather than naming `whenSaid` — and
forgetting a hat type in that line does not error, it silently RUNS the hat's body at
startup, which is the worst available symptom.

**`Settings.js` is the screen that did not exist.** Head bob plus shake plus swoops plus
wind plus a scrubbing sun is a real vestibular hazard for a fraction of any class of
thirty, and there was nowhere to turn any of it down. It is localStorage and not IndexedDB,
because settings are per-MACHINE and must survive Clear World, a loaded world file and an
evicted database — and every read is wrapped, because localStorage THROWS rather than
returning null in a browser configured to block site data, and a throw at module load takes
the app down with a blank page. `reducedMotion()` still ARRIVES: it runs the final frame
immediately rather than refusing, so "reduced motion" never quietly means "broken".

**Three `PROP_BUILDERS` keys were declared TWICE** — `rain-curtain`, `solar-array` and
`flag-pole` — and an object literal keeps the last silently. The Water Cycle was drawing
the twister's rain curtain, the Moon and Mars were drawing the space station's 40ft truss
where a 7ft lunar panel belongs, and `Capitol.flagPole` never rendered anywhere at all. The
bare keys still resolve where they already resolved, because a `PROP_BUILDERS` key is
persisted inside every saved and published world that uses it; the shadowed builders got
NEW keys (`lunar-solar-array`, `water-rain-curtain`, `capitol-flag-pole`) and their own
layouts were moved onto them. Add-only, like every other key in that table.

**`nextPlacementXZ` was still being handed `registry.count` in four places.** At
`SPAWN_SPACING = 6` against `SPAWN_DISTANCE = 20` the spiral radius passes the drop point
at n = 12, so in the Park's 118-record world an imported model, a balloon or a light orb
landed 65ft away behind the student's shoulder while the toast said "placed".
`Placement.countOfKind()` counts live records of the kind being placed, which is what
`placePrimitive` and `placeWebBrowser` already did.

**Testing note, and it costs an afternoon to rediscover: a hidden browser pane stops
`requestAnimationFrame`.** Nothing ticks, no program runs, no spring advances, and every
symptom looks like the feature being broken. `document.hidden` is the check. Related: a
dynamic `import()` from the console under Vite gives a SEPARATE MODULE INSTANCE, so
`setSunPhase()` called that way writes to a `state` whose `scene` is null and silently does
nothing — drive the app through `window.__debug` or the real DOM, never through a
re-import.

### The World Database, and a list that lives on the server

**Worlds** in the bar (`src/WorldDatabase.js`, `src/WorldCatalog.js`, `catalog.php` in both
galleries) browses, searches and opens the gallery's worlds from inside the app, with the Model
Database's layout and `.mdb-*` styles. It replaced Get More Worlds, per Rich, which left for a new
tab. The gallery is still there and the panel links to it. `tools/check-world-database.mjs` is the
whole student path in either edition.

**THE LIST IS FETCHED, unlike the models.** A model has a builder in the bundle; a world is a file
in the gallery, and ids differ between databases. So it can be slow or fail, and the panel says
so, with Try Again and Load World File. A 200 that is not JSON is a failure: a filter's block page
sends one and so does a Vite server with no gallery. **`vite dev` proxies `/worlds/` and
`/hifiworlds/` to `serve-local.sh`'s mirror**, which is what keeps `window.__debug` usable here.

**`catalog.php` NAMES EVERY FIELD.** `ewd_list_worlds()` selects `w.*`, which includes
`manage_key_hash` and `submitter_ip_hash`, and `smoke-test.sh` greps the live list for them.

**OFFICIAL WORLDS ONLY, per Rich, and the filter is on the server.** The gallery checks that an
upload is shaped like a world and not what it does, and a shared world can carry JavaScript that
runs inside the app, whose shadow list is accident prevention and not a security boundary. A
gallery page is somewhere a student chose to go; this list sits inside the app in front of a class.
**Lift it once uploads go through approval** (`EWD_REQUIRE_APPROVAL` is false in the repo's config).
So a student does not see their own shared world in the panel, only in the gallery.

**OPENING REPLACES AND THERE IS NO UNDO, so Open asks if anything changed.**
`WorldStore.hasChanges` is the one place that knows: every edit that lasts goes through
`saveObject()` or `deleteObject()`, a load clears it, and so does Save World. It is in localStorage
because it must survive a refresh with the work it describes, with a key per edition because
`/app/` and `/hifi/` share an origin. **No record of it counts as changed**, so anyone with work from
before this was added gets asked once. A student who has only walked around goes straight through.
The question is inside the panel, with focus on Keep. World portals and Load World File still
replace without asking, as they always did.

**`openGalleryWorld()` is the one way a gallery world arrives**, from the panel or a `?world=` link.
It fetches and parses before anything is wiped, so a failure throws with the world untouched. It
then does what arriving mid-session needs: releases a camera rig, the gizmo and any floating menu,
resets the sun and the student's size, and gives the arrival swoop and `broadcast('start')`. Linked
worlds used to get neither of those last two, so a `when this world opens` program never fired on
one, which is a behaviour change for every `?world=` link.

**THE SECRET WORLD**: browsing does not list 1940's New York. Two words that are both in the title find it, so
"new york" does and "york" does not. The gallery itself still lists it.

**The main ten come first, in Rich's order, then most opened first**, by `downloads`, which is what `download.php` counts. Sunflower has no
entry in `lib/teaching.php` (nor does HiFi's Turkle Street), so each shows under All and leaves the
grade filter rather than carrying an invented grade band.

**The print book says Get More Worlds in copies already sold**, which is why the button's tooltip
says "this used to be Get More Worlds". The sources now describe the panel, so a new printing needs
`npm run build` and a KDP upload.

### The Model Database, and a model a student can pull out of shape

**Models** in the bar: 269 ready-made educational models in twelve types, searchable,
placeable in every world in both editions, and shapeable with the same hammer tools as a cube.
`src/models/catalog.js` is the one table, `src/ModelDatabase.js` the panel, `src/models/index.js`
the placing, and `src/models/builders/` holds the 248 built for it, one lazy chunk per family. The
other 17 are `PROP_BUILDERS` entries from worlds. **`src/models/ModelKit.js` is the shared kit:** the
signed-distance `Sculpt`, plus a closed `tube`, a correct `lathe`, `outward` and `alongMatrix`. It came
out of `builders/Life.js`, proven byte-identical by hashing all six models before and after. `docs/guide/models.html` is GENERATED from the
table by `tools/build-models-page.mjs`, and stays linked from `#resources` and the footer.

**IT IS A TABLE IN THE BUNDLE, NOT A SERVER DATABASE**, on purpose: no query means nothing a school
filter can block, nothing to go down, and nothing HiFi has to do differently. A server only earns
its place if students start contributing models.

**A RECORD IS AN ID.** `{ kind: 'catalog-model', model: 'human-heart', transform }` is about 280
bytes, so one costs a world file nothing and `WorldFile` never sees a blob. Therefore **every `id`
in the table is persisted and the table is add-only**, the `PROP_BUILDERS` rule. It is its own
kind rather than a flag on `preset-prop` because `BUILD_PIECE_KINDS` is what earns a hammer, and
every prop in every world having one would be several hundred hammers. A saved rebuild changes every
saved copy, so a builder must keep its origin and roughly its bounds, or stretched models shift.

**A NEW KIND HAS TO BE TAUGHT TO THE RENDER PATH, AND FORGETTING DOES NOT ERROR.** The import branch
of `renderModelFromCluster` hoists files and writes no shape, so a part with no files reaches
`createShapeMesh` with `shape` undefined and comes back as a 2ft yellow cube. Hence its own branch
in both directions, and an assertion in `tools/check-models-app.mjs`. It also joined `pieceLabel`,
`objectLabel` (`catalog:<id>`), `ewd_known_kinds` in BOTH galleries, and `stats.php`'s vocabulary.

**BEING IN A WORLD DOES NOT MAKE A PROP GOOD ENOUGH, AND A TRIANGLE COUNT CANNOT SAY SO.** The first
plan called 21 world props ready on their measured counts. Rendered at six feet, Fantastic Voyage's
heart, lungs and brain and Egypt's Sphinx did not hold up, so those four were built afresh. Those
organs point at a bug still live in that world: **measured, `lungs-model` and `kidney-model` have
NEGATIVE signed volume and `brain-model` is near zero, and the likely cause is `BodyProps.organLoft`'s
winding depending on the handedness of its transport frames** (`heart-model` totals positive but
shows the same torn shells). The cause is unconfirmed, and it reads as torn shells rather than as
missing surfaces. Those props were deliberately left alone, since changing them needs that world
re-verified. `tools/check-models.mjs` now fails any built model with a negative signed volume.
`LoftKit.sweepProfile` and `tube` had the same fault and are fixed at the source since 2026-12-26.

**The weakest are the reused ones**: the perched monarch, whose legs are spidery, is the first candidate when this
table is next improved. (The Tyrannosaurus, Triceratops, octopus and reef shark were rebuilt with their worlds.)

**Placement is not the golden-angle spiral, and THE RULE IS THAT THE STUDENT CAN SEE IT.** (Since 2026-12-26 it also
looks all round when nothing ahead is clear, and turns the student to face the spot it chose: `mayTurn` in
`findPlacementSpot`, `faceBearing` in the panel. At the Park gate a castle used to land in the gate itself.)
`findPlacementSpot()` scores spots in FRONT of the student by what is wrong with each, worst first:
hidden (real rays against real meshes, since a tree's box reaches the ground and its canopy does
not), outside the frame, inside their own models, on top of scenery. **This shipped wrong once and
was caught on the live site:** the first version took the nearest EMPTY ground, which for anything
big in a populated world was 120ft off behind a building, so the Parthenon arrived out of sight
while the toast said "placed". Every test had used the small heart, which always fits. Measured now
with nine sample points per model, at least five seen, each model placed alone: the Park and The
Neighborhood 50 of 50, Dinosaur Island 48, where the forest really is in the way, and My World 46,
where a big model sits behind the three boards. **Known limit:** the rule puts visible above tidy,
so twelve heavy models placed in the Park without moving overlap in 12 of 66 pairs, and a second
very wide model can still land mostly behind a first one in a narrow view. `framingDistance()` solves
height and width separately because `fov 70` is vertical. A record's `y` is ground plus
`hover`, never a bounding-box seat, since parts below a prop's origin are meant to be there.

**The panel never draws 3D**, because a second `WebGLRenderer` does not exist in HiFi. Its turntable
is a strip of twelve pictures from `tools/model-pictures.mjs`, which writes `public/models/` AND
`HiFi/public/models/` (HiFi has its own public folder) and `docs/assets/models/`. 2.7MB in total,
fetched only when the panel opens, and a missing picture degrades to the category's icon. **The tool
must measure a model after turning it**, or a long one placed broadside overflows the picture.

**A model carries no text a stretch would ruin that the student needs**, so **Place an Info Sign**
drops an ordinary `info-placard` beside it. **Reset Shape** exists because this app has no undo.
Starter programs (`src/models/programs.js`) ship `programIdle` plus `homeFromRecord`: nothing moves
until a student asks, and `go back to start` means where they put it.

**Rules a card keeps**, the research library's honesty line again: every figure in `facts` and
`realSize` must be one a reference would back, and when a model departs from the subject the card
says so. That is why the Parthenon says all 46 columns stand so they can be counted, the Rosetta
Stone that its writing is representative, the printing press that none of Gutenberg's survives, and
the orrery that it turns as one piece. **The first 225 cards have been fact-checked against published
sources, by an agent with web search rather than by a person.** It reviewed about 860 claims and
corrected 64 of them, and the kinds worth remembering are a wrong term (the prism's "refraction"
for dispersion) and a popular factoid (the monarch's great-grandchild). Most checks read a search
summary rather than the page, and it did not cover a model's own details, such as which Stonehenge
lintels survive, which came from memory: **a teacher or subject expert should still read them before
they are relied on.** Excluded
by rule: mummies and Pompeii's body casts, sacred objects, and real people's likenesses, since
students can squash and spin anything they place.

**LOOK AT A MODEL FROM WHERE A STUDENT STANDS.** `tools/model-arrival.mjs id,id` places each one through the
panel in My World and photographs the first view from a 5ft eye under a bright sky. The shipped pictures come
from a raised camera against a dark backdrop, and four science models passed every check and looked fine in
those while failing in the app: the Archimedes screw's water could not be seen at all from below about 25
degrees, the magnetosphere's pale lines vanished against the sky, the black hole's disk was an edge-on stripe,
and the comet was a smudge over an empty plate.

**A card on `docs/guide/models.html` opens a modal, and the modal opens the inspect space.** The modal
shows the model turning slowly, from `docs/assets/models/spin/<id>.webp`: 36 pictures of 480px, 6 x 6,
crossfaded, about 53MB for all of them and fetched only on a click. `tools/model-pictures.mjs --guide
[--only id,id]` writes them and took 2 minutes for all 262; a plain run of the tool writes them too.
They hold one camera distance for the whole turn, where the panel's refit each frame, and they have a
flat backdrop with the vignette in CSS, because a gradient at that compression shows as a plaid of
blocks. It is pictures rather than a live view because the page has to open at once on any school
computer and not depend on the app. The words are cloned from the card, so there is no second copy.
`#model-<id>` opens one, and is where the inspect space's All Models link comes back to.

**`/app/?inspect=<id>` (`src/InspectSpace.js`, a 17KB lazy chunk) is one model alone in a room of its
own, and it NEVER TOUCHES THE STUDENT'S WORLD.** main.js sets `worldStore.persistent = false` and skips
`rehydrateAll`, so IndexedDB and the changed flag are untouched. `tools/check-inspect.mjs` opens it over
a saved world and compares both, and that is the check that matters. Unlike `?world=` the parameter stays
in the address bar, because a refresh here destroys nothing. It is an id checked against `MODEL_BY_ID`, never
an address, the `?world=` security rule; anything else boots the student's world normally. Inspect Model opens
in the same tab, on purpose: ten inspected models in ten tabs is ten WebGL contexts on a Chromebook.

- **THE THEME IS `subjects[0]`, AND THE COLOUR IS MEASURED.** The model is rendered once at 72px against
  nothing and the pixels give its hue, a second hue, how colourful it is and how light. A table of 262
  palettes would be one more thing to maintain, and reading materials would miss every canvas map, so a new
  model has its room already. A new SUBJECT needs an entry in `THEMES`, or it falls back to Science and
  the check tool fails.
- **MATCHING HUE, CONTRASTING VALUE.** A warm organ in a warm room is Fantastic Voyage's first sky, so a
  pale model gets a deep room and the rest a light one. Astronomy and Space Exploration are always night.
- **THE STAGE IS SCENE FURNITURE, NOT RECORDS**, so it cannot be clicked or stretched and adds no
  persisted `PROP_BUILDERS` key. `WORLD_THEMES.inspect` is written at runtime, which is safe only because
  the menu is hidden, so Save World cannot export a record naming it. **If the menu ever comes back here, this
  has to change.** The floor is painted at ground level, since a raised one puts the student's eyes below it
  and Reset Shape would bury the model.
- **`scene.background` IS NOT TONE MAPPED AND FOG IS**, so fogged ground ends in a hard line against the
  sky in every world here. The room's sky is a dome through the same tone mapping, which closes it. Night keeps
  the plain background, because a dome would shut out the stars.
- **A wall's canvas must take the wall's proportions**, or every letter comes out squeezed. The word goes in the
  wall's top third, since a wide model covers the middle, and the HUD is a bar along the top, since a corner
  panel sat on the left word.

**Measured in the app on the development Mac, every model opened in turn**: 262 of 262 with no page
errors, at most 33 draw calls (Taj Mahal) and 160k triangles drawn (Colosseum). The room itself is 9
meshes, 8.7k triangles and 3 transparent, plus two canvases of 2048 and 3072px. **NOT YET MEASURED ON AN i5/i7 CHROMEBOOK.** HiFi
does not have this: the link is to `/app/`.

**How to check it**: `node tools/check-models.mjs` (the table, budget, inside-out, origin, sharing,
determinism, open-edge baselines), `node tools/model-pictures.mjs --shot <id>` (nine views; LOOK at
them), `node tools/check-models-app.mjs` (the whole student path through the real DOM, in either
edition, against a dev server on 5199, or `APP_URL=http://localhost:5183/` for HiFi).

**Performance, measured on the development Mac in headless Chrome at 1366x768**: the Park alone is
757 calls / 544k drawn. The Park plus twelve of the heaviest models is 855 calls / **1.84M drawn**,
at 60fps there, which is OVER the 1.5M working target and is why the panel carries a fullness meter
(750k of geometry, half of what is drawn) and warns without blocking. One of each of the first 225 is
about 8.6M triangles of geometry, and of all 240 about 9.2M. Builders take up to about 300ms on the main thread once loaded and
about 1s on a first build; the signed-distance models in `builders/Life.js` are the slowest. **NOT YET MEASURED ON AN
i5/i7 CHROMEBOOK**, and several models carry 2048px canvases, which is the first place to look if
shared memory runs short.

**Building many at once**: the second fifty were built by nine parallel agents from one shared brief.
Run Vite with `server.hmr: false`, or one agent's save reloads the page out from under another's
render. A 5-hour usage limit stopped all nine partway; their work was saved and they resumed cleanly.
`model-pictures --shot <id> --look ex,ey,ez,tx,ty,tz --name detail` is the close-up camera.

**A MODEL CAN MOVE ITS OWN PARTS, under an inner group with `userData.tick`**, and the root must never move.
Seven do: the Foucault pendulum, the Archimedes screw, Galileo's ramp, the seismograph's drum, the weather
station's cups, the black hole's disk and the windmill's sails. A motion is held to the physics it teaches, and
each has a reason to be built the way it is: **a rotating helix is the same set of points as that helix sliding
along its axis**, so the screw's water pockets keep their heading and only slide up the shaft. Parented to the
turning blades, the water would orbit the shaft and teach something false. The black hole's bright side is
vertex colour repainted against the viewer, not painted into the turning texture, or it would ride round with
the gas. Every one honours `reducedMotion()`.

**Adding a model**: an entry in the table, a builder (or a `prop`), then `check-models`,
`model-pictures --only <id>`, `build-models-page`, and `build-stats-vocab`.

**The latest fifteen filled gaps rather than adding more of the same** (`MathLab.js`, `EngineeringLab.js`, `FieldLab.js`): the table had no computing, no ecology, no seasons and no engine, so it gained a binary counter, Babbage's Difference Engine, a pond ecosystem, a frog's life cycle, the seasons, a four-stroke engine, a hydroelectric dam, four kinds of bridge, a knee, Pascal's triangle, the unit circle, Archimedes' 1 : 2 : 3, a rolling pi wheel, the Pont du Gard and the Ziggurat of Ur. Things they learned:

- **A THING THAT TURNS NEEDS A MESH, AND THE BUDGET IS SIX.** Eight counter drums or twelve number wheels cannot each be an inner group. Both keep every wheel in one merged mesh and rewrite position and normal only for the wheels turning right now (`DynamicDrawUsage`, a hand-set bounding sphere). HiFi follows that: it was stepped in the main app and photographed moving in HiFi. Do not animate UVs: the bridge does not re-upload them.
- **THE NUMBERS ON A MACHINE ARE COMPUTED, NOT PAINTED ON.** The Difference Engine's wheels really run the method of differences (1, 4, 9 ... from a constant 2), the engine's valves open by a real 720-degree cycle, the bridge's suspension cable is the parabola, and the volumes' tubes are filled from the formulas. Each builder exports its table (`DIFF_ENGINE`, `ENGINE`, `VOLUMES`, `PASCAL`, `SEASON_MARKERS`), so a script can hold it to the rule.
- **A WHEEL SHOWS FIVE DIGITS, AND NOTHING SAYS WHICH IS THE ANSWER.** Thin red rails in front only added two lines to a wall of digits. Two iron bars leaving one slot cover the neighbours, the way a real counter's window does.
- **BEFORE CUTTING SOMETHING OPEN, CHECK WHETHER THE TEXTBOOK NEEDS TO.** The knee's first version cut a quarter away, leaving a bottle-shaped slab with torn edges. The standard anatomy view cuts nothing: from the front, kneecap folded down, the crossed ligaments stand in the notch. Its first pose is nearly straight, because bent further the shin is foreshortened behind the joint and the thing reads as a mask.
- **The seasons globe is lit against the lamp**, as unlit vertex colour repainted from the direction to it, because the world's sun is somewhere else. Its axis is checked over a whole year to hold one direction.
- **`check-models` prints "All checks passed" for ids it does not know, having checked nothing.** In zsh an unquoted `$IDS` does not split, so a whole list becomes one unknown id. If no rows print, nothing ran.

**Facts on these fifteen**: checked against web sources during the build. Eleven claims changed, and the kinds worth remembering are a figure that includes something (Babbage's 8,000 parts and 5 tons include the printer) and a date nobody could source (Archimedes' 225 BCE, now "the 200s BCE"). Some checks read search summaries rather than pages, Wikipedia carries several of them, and a few well-known claims went unsearched (Earth's perihelion, tadpole tails, the knee being the largest joint), so **a teacher or subject expert should still read them.**

**Performance, measured in node, not in a frame**: 7.6k to 57.9k triangles, 4 to 6 meshes, at most 1 transparent, no point lights. All fifteen were placed and photographed in both editions on the development Mac with no page errors. The largest canvas is the unit circle's, at about 3072 x 1560. **NOT YET MEASURED ON AN i5/i7 CHROMEBOOK.**

### Four more: a Chladni plate, Venice, the carbon cycle and a thunderstorm

`builders/Chladni.js` (Chemistry & Physics), `CitiesVenice.js` (the sixth City Diorama), `CarbonCycle.js` (World
Geography) and `Thunderstorm.js` (Earth & Space), per Rich, one lazy chunk each. They were built by four agents in
parallel from one brief, each owning only its own builder file, after the catalogue entries, the chunk wiring and the
starter program were in place. A Vite config with `server.hmr: false` (and file watching left ON, or edits are
served stale) kept one agent's save from reloading another's render. **The picture tool returns a 500 for
`src/models/index.js` while any builder it names is missing**, so write placeholders before starting agents next time.

**A MODEL CAN NOW READ ITS OWN PROGRAM'S VARIABLES.** `ProgramManager.start()` puts the running program's `vars` Map
on `object3D.userData.programVars`, and `stop()` takes it away again. It is per object, unlike `share`, so two
plates never fight over one name. The Chladni plate's tick reads `mode` from it, and its starter program
`chladniModes` sets `mode` to 1 and steps it every 5 seconds, wrapping after 6. Checked in the app: the sand
moves to the new pattern after the first step. **`stop()` must not assume an entry exists**: `PlacedRegistry.remove`
calls it for every object, and the first version threw on every removal.

- **Chladni plate: the sand marks the part that does not move.** `Z = cos(n pi u)cos(m pi v) +/- cos(m pi u)cos(n pi v)`,
  the free-edge square-plate first approximation, not an exact solution (the file says so). `CHLADNI_MODES` is
  exported, every mode is zero at the centre (the plate is clamped there), and it supports 8, so a student can type
  past 6. 7,000 grains in one mesh, bounced off the antinodes and settled on the nodes over about 2.2 s. Brass looked like a
  wooden table against the walnut, so the plate is steel.
- **Venice: a city on water.** 158 islands traced from one field, each its own `City.land()` with quay walls, so water
  shows down every canal. **Only the main canals are real: the small ones are a jittered Voronoi pattern** of the right
  size, and the card says so. The front edge is cut through Giudecca to show water, lagoon mud, the caranto clay and the
  wooden piles under each island. The gondola is the `mover()`. It calls CityKit's `c._free()`, `c.halos` and
  `c.labels`, so a rename there has to follow through, and it skips the kit's front title because that would cover
  the piles.
- **Carbon cycle: the arrow from burning fuel has no partner.** Shaft width is proportional to the flow, 1 ft for about
  70 GtC a year. Gross flows are IPCC AR6 WG1 Figure 5.12 (2010 to 2019); fuel and forest clearing are the Global Carbon
  Budget 2024 (for 2023). `CARBON_FLUXES` and `CARBON_STORES` carry each figure's source. Clearing forests (1) and volcanoes
  (0.1) are drawn wider than to scale and striped, and the legend says so. **A label must not contradict the card**: the
  fuel arrow first read "Nothing takes it back", while the card says land and ocean absorb about half; it now reads
  "No arrow back to match it". Figure 5.12's numbers came out of the PDF out of order and were matched by checking the sums.
- **Thunderstorm: one scale up and across**, about 1 : 6,250, anvil at the tropopause, painted cut face with the freezing
  level, -40 and the tripole charge. **Hail is shown growing on one pass**, with only a few stones looping once, because
  NSSL says stones do not grow by many trips to the top. That is also why the card's answer was reworded. The lightning
  is geometry collapsed to a point when off (no point light), and the model opens on a bolt so the picture shows one.

**Facts**: each agent checked its card with web search and the corrections were applied. Among them: Venice's island count is
given as "usually counted as 118" (Wikipedia gives 118 and 126), "millions of piles" was dropped as unconfirmed, the storm's width
is "about 15 miles", and lightning is "about five times hotter than the Sun's surface". Several came through search summaries
rather than pages, and Venice's coastlines were traced by hand, so **a teacher or subject expert should still read them.**

**Performance, measured in node, not in a frame**: Chladni 38.9k triangles / 5 meshes, Venice 49.7k / 6, carbon cycle 49.1k / 6,
thunderstorm 51.0k / 6 with 1 transparent (the rain); no point lights. Open-edge baselines: carbon 1376, thunderstorm 920,
Venice 11500 (about 160 islands' quay walls). The Chladni plate may hitch for a frame on its first notes while it works out the
next mode's layout. **NOT YET MEASURED ON AN i5/i7 CHROMEBOOK, and none of the four has been looked at in HiFi**, where the
plate's hum and the beads depend on the bridge re-uploading position and normal.

### World Geography, and a landscape as a block cut out of the Earth

The Model Database's eleventh type (`category: 'geography'`), per Rich: fifteen models in
`builders/GeoLand.js`, `GeoLand2.js` and `GeoEarth.js`, on the kit in `src/models/geo/`. Six are about
maps (a globe, latitude and longitude, climate zones, why maps stretch, a compass rose, contour lines)
and nine are places: the Nile Delta, a meandering river, the Himalaya, the Grand Canyon, the Sahara, a
Norwegian fjord, a Pacific atoll, the Amazon and the Philippine rice terraces.

**`GeoKit.terrainBlock` IS ONE DESCRIPTION USED THREE TIMES**: a height function gives the mesh, the
per-texel painting of the top and the per-texel painting of the four cut faces, so a river on top and
the same river in the cut face cannot disagree. A tint can only be as detailed as the mesh under it,
so everything finer than a grid cell is in the painting, including a second `fine` height used only
to shade it.

**A CUT FACE HAS TO CUT THROUGH THE SUBJECT.** The Grand Canyon first ran left to right and its front
was six feet of flat stripes with the canyon hidden behind them. It runs front to back now, so the
face is its profile. The atoll's centre sits on the front edge for the same reason, which is what
puts the sunken volcano in view, and the Sahara's pool is cut by the front to show the water table.

**The Grand Canyon's cliffs come from a table.** `CANYON_LAYERS` gives each real layer a top height
and a horizontal run, hard rock a short run and shale a long one, so cliffs and benches are the
consequence of the geology instead of being sculpted, and the cut face reads the same table.

**COASTLINES ARE REAL.** `geo/landData.js` is Natural Earth's public-domain 1:50m land, simplified to
about 5,300 points (50 KB, in the lazy chunk only). Deserts, forests and ranges in `geo/GeoEarth.js`
are hand-placed ellipses and the climate zones are rules of thumb, and the cards say simplified. **No
country borders anywhere**, because they would date and some are disputed.

Things it hit:

- **A distance to a winding river cannot be asked per texel, and rounding it to a cache shows.** Both
  the water and the bank came out dotted. `sampledField` samples once on a grid and reads back smoothly.
- **A height grid cannot draw a terrace**: a step at an angle across the grid is a sawtooth. The rice
  terraces are rings that follow the contours, every tread and riser a real strip.
- **Baked light has to have a floor.** Down to zero, the steep face of a dune is a black hole.
- **A contour at the zero level wanders across the plain tracing noise**, so lines start at level 1.
- **A globe's white mountain spine reads as a line drawn on the map.** Only Tibet shows white.
- **A wide sign's shadow is a dark bar across what it names**, so label plates cast none.
- **Why Maps Stretch has its curl only as a picture of unrolling.** The sheet's longitudes are not
  aligned with the globe in front of it. A real projected sheet would have its printed side outward,
  away from anyone looking at it, so this one is chosen so Greenland and Africa are clear of the globe.

**Facts**: an agent with web search checked about 40 claims. None was wrong, and six were softened
(the Sahara's area and sand share, the Amazon's area, light on the forest floor, when the Himalaya
began, how tall emergents get). Most were confirmed from search summaries, not source pages, so **a
teacher or subject expert should still read them.**

**Performance, measured in node**: 19k to 60k triangles each, 2 to 6 meshes, no transparency, no point
lights. Landscapes each carry two canvases of about 1400px and take up to about a second to paint on
the main thread. **NOT YET MEASURED ON AN i5/i7 CHROMEBOOK.**

### The Giza Plateau, and a monument that needs its surroundings

`builders/Giza.js`, one model in Landmarks, per Rich, alongside the single `pyramid-of-giza`, which is still what a search for "great pyramid" finds first. **Its one idea is that a pyramid was never alone**: each is the far end of a machine that starts at the water, so the model is the whole plateau around 2500 BCE, harbor, valley temple, causeway, mortuary temple, pyramid, queens' pyramids, officials' tombs, and the builders' town to the south. The casing is on, because white and smooth is what these were, and that surprises a student more than anything else in it.

- **The plan is real and the monuments are not to its scale, and the model says so on its own front face.** Positions are metres from the Great Pyramid's centre through `planX`/`planZ`, north at the back like the city dioramas. Monuments are 1.4 times larger, and that number is a measurement: much past it, Khufu's and Khafre's footprints collide. The harbor and the Nile channel are a reconstruction, and the real channel lay farther east.
- **The inside is not cut into the plan's pyramid.** The chambers lie in a north-south plane, which a student standing to the south sees edge-on, and cutting away enough to show them takes the silhouette with it. So the Great Pyramid also stands beside the plan, cut in half, at its own scale. Its `INSIDE` table is computed from the measured lengths and the passage angle, and the drawing reads that table: the ascending passage and the gallery reaching the King's Chamber's level is a check that the numbers agree.
- **It stands on a shelf beside the plan rather than in front.** In front, a 4ft half-pyramid hides Menkaure from every student at the front. The cost is that the model is 26ft wide, so it arrives small and has to be walked up to.
- **White on pale is nothing.** The first desert was the colour of the casing, and the pyramids vanished. The desert is a warmer, darker orange-tan now, paved courts stay light, and the pyramids stand out by contrast rather than by being any brighter.
- **A Sphinx is far longer and lower than instinct says.** At the first proportions it read as a seated dog with a hood. Real figures, 73m long and 20m high, give about 1.8ft by 0.5ft here, with a small head on a very long lion.
- **Long black poles draw lines across everything.** Signs stand on short poles beside what they name, and a soft pole colour stops them reading as bars across the view.

**Facts**: checked against Wikipedia's Great Pyramid and Giza complex pages and Ancient Egypt Research Associates' pages on the town. Menkaure's dimensions and a few details of the plan's layout came from memory, not a page read this time, and the queens' pyramids and temples are placed approximately, so **a teacher or subject expert should still read them.** The existing `pyramid-of-giza` card says "more than 3,800 years" and this card follows it; Wikipedia says "over 3,700", and both are true.

**Performance, measured in node, not in a frame**: 45k triangles, 6 meshes, 0 transparent, 0 point lights. About 1.5s to build on the development Mac, mostly painting the ground. **NOT YET MEASURED ON AN i5/i7 CHROMEBOOK.**

### The Great Barrier Reef, and a landscape with a room in it

`builders/GeoReef.js`, one model in the World Geography type, per Rich. **Its one idea is that a reef is a thin living skin on rock its ancestors built**, so the block runs coast, lagoon, ribbon reef, Coral Sea, and the front is opened like a display case: corals and fish in the room, and the limestone in section directly under them. From above it is the turquoise map everyone knows, painted on the water from the same `bed()` the mesh is built from. The stretch is made up, and both the plate and the card say so: it gathers Heart Reef (the Whitsundays), ribbon reefs (the north) and rainforest down to the coast.

- **It cannot use `terrainBlock`, which is four meshes and has no room.** Six is the budget, whatever the coral count: ground, water, coral, fish, scenery, labels. The room's back wall stands exactly on a row of the ground's grid, so the wall and the floor share stations and no crack can open.
- **The water casts no shadow, or the sun never reaches the corals.** The museum skylight's rule, on a sheet covering the whole model.
- **Every fish is one mesh.** Each animal's slice of the buffer is rewritten from its own path, and a body wave grows toward the tail so it swims rather than slides. The wave's sine is split into per-vertex constants so that a vertex only multiplies, and half the animals update each frame. The turtle's flippers carry their own hinges.
- **A wide section label is clipped by the outline it sits under.** The reef is narrower at the top than at the bottom, so text has to fit the width at its own height.
- **A slope up to the coast is not a reef.** Painting the floor by height alone turned the coastal shallows pink, so anything reef-coloured is also gated on distance from the shore.
- **Depth is applied to colour, in both the painting and the vertex tint**: water takes the red out first, so the wall's corals are visibly bluer than the lagoon's.

**Facts**: checked against Wikipedia and NOAA's coral pages. The Great Barrier Reef Marine Park Authority's own page timed out, so **its figures reached the card second-hand, and a teacher or subject expert should still read them.**

**Performance, measured in node, not in a frame**: 58.5k triangles, 6 meshes, 0 transparent, 0 point lights. About 1.9s to build on the development Mac, nearly all of it painting the ground and water canvases, against the up-to-a-second recorded for the other landscapes, and those canvases are the first thing to cut if a Chromebook stalls on it. **NOT YET MEASURED ON AN i5/i7 CHROMEBOOK.**

### Three science dioramas: a beaver dam, Tranquility Base and Jezero Crater

`builders/BeaverDam.js` (Plants & Animals), `builders/Tranquility.js` and `builders/Jezero.js` (Earth & Space),
per Rich, one lazy chunk each. They were built by three agents in parallel, each owning only its own builder file,
with the catalog entries and chunk wiring done first so that no two of them edited the same file. **Each is built
round one idea, and the cut face is where that idea is shown**:

- **Beaver dam: an animal that engineers its own landscape.** The front face runs along the stream, through the
  pond, the lodge, the food cache, the dam and the wet meadow. Under the meadow, a solid line marks the water table
  now and a dashed one marks it before the dam, and **the soil between the two lines is its own colour**: tinted
  the same as the rest of the saturated ground, the dam's effect disappears. There are two water levels (the pond
  above the dam, the stream below it), which `terrainBlock`'s single `water` cannot do, so it builds its own the way
  GeoReef does. The lodge's room is a real opening: the hole in the face uses exactly the rim stations of the room
  behind it, and the room is its own mesh with shadows off. One beaver swims the pond with a wake, by buffer
  rewrite, and honours `reducedMotion()`.
- **Tranquility Base: the whole moonwalk covered a very small area.** **NASA's comparison is a SOCCER pitch** (the
  Apollo Lunar Surface Journal overlay) and a baseball field, never an American football field, which is what
  memory says. The plan is true scale (1ft = 6.5m) and the soccer field is drawn on the same ground at the same
  scale. The reflector and seismometer are placed from NASA site coordinates, and the rest from the traverse maps.
  The hardware is 1.4 times larger, and any more puts the lander's footpads on the flag. No astronauts, under the
  real-likeness rule. The model cannot set the world's sun, so it bakes no shadows, and its card points at Time of Day.
- **Jezero Crater: a dried-up lake whose delta may have kept traces of life.** Half the crater, cut on the line
  from the delta to the middle of the floor, so the face is the delta's own profile (topsets, foresets, bottomsets
  on the volcanic floor). **That line runs about 35 degrees north of west, so the plan is turned** and a north arrow
  is painted on, because a cut with north kept at the back misses the delta. The lake is shown as gone: a dashed
  shoreline, the pale carbonate band, and one glass sheet at the cut face from the floor to the old water level.

Things they hit, worth keeping:

- **A per-texel query against paths or line markings dominates a `terrainBlock` build.** `pathDistance` per sample
  was 5.8s of Jezero's 7s; sampling each path once, within its bounding box plus a margin, took it to 0.86s.
  Tranquility stamps its soccer lines and trails into a raster and looks them up, 2.2s down to 1.2s.
- **Water shown on a terrain block has to be clipped to its own basin.** Ground outside Jezero's rim is lower than
  the old lake surface, so a plain "below the water level" test flooded the plain with a lake that was never there.
- **A crater wall drawn wider than the real one buries the delta at its foot.** Pin the floor diameter first.
- **GeoKit `signs()` posts are sized for landscapes** and read as telegraph poles beside small hardware. Set
  `ground` just under `y` to suppress them and draw thin posts in the batch.
- **A white glow on a material that mixes a map with vertex colours greys out the coloured parts.** The lodge
  room's glow is warm brown for that reason.
- **A water-table line that falls more slowly than the dam's downstream face is drawn ON the dam.** Make it fall faster.

**Facts**: researched by the three agents with web search, then spot-checked. Two of their claims did not hold and
are not on the cards: the height of Jezero's delta front (proposed as 60m; one source says its cliffs are about 40m)
and the length of the largest beaver dam. The Mars Sample Return funding situation was left off as something that
will date. Most checks read search summaries rather than source pages, so **a teacher or subject expert should
still read them.**

**Performance, measured in node, not in a frame**: beaver dam 50.9k triangles, Tranquility Base 41.3k, Jezero 44.5k,
6 meshes each, 1 transparent (Jezero's glass), no point lights. Each takes about a second to build on the
development Mac, mostly painting. All three were placed and photographed in both editions with no page errors.
**NOT YET MEASURED ON AN i5/i7 CHROMEBOOK.**

### City Dioramas, and a whole city as one record

The Model Database's twelfth type (`category: 'cities'`), per Rich, who called these the first five:
New York City, Boston, London, Paris and Moscow, on a walnut base about 17ft across. `src/models/city/CityKit.js`
is the kit, and `builders/CitiesAmerica.js` and `builders/CitiesEurope.js` hold the cities. **Adding a
sixth is a new function using the kit, a card, and a chunk entry if it needs a new file.**

**EVERY CITY IS BUILT ROUND ONE IDEA ABOUT WHY IT HAS ITS SHAPE**, and that is what makes them learning
models rather than souvenirs: New York's grid against the older Broadway, Boston's landfill (warm ground was
land in 1630, pale ground was water), London's two centers and no plan (the Roman wall is painted on it),
Paris's boulevards cut through an old city, Moscow's rings round a fortress. Compare two of them and the
question asks itself. A new city needs its own idea before it needs any buildings.

**THE PLAN IS REAL AND THE HEIGHTS ARE NOT, AND THE BASE SAYS SO.** Everything is placed from a true latitude
and longitude through `City.at(lat, lon)`, at one horizontal scale per city, north at the back of every one.
Buildings and landmarks are far bigger and taller than that scale, because to scale a skyscraper on this map
is about six inches. Each landmark's own footprint is enlarged too, and a few are nudged to fit (the Eiffel
Tower stands a little further from the river than it does in life, because its legs would otherwise stand in
it). The scale and that warning are printed on the front of the base as well as on the card. **Only main roads
are drawn; the buildings between them are filler, not real blocks.** Coastlines and roads were traced by hand
from approximate coordinates, not from map data.

**ONE DESCRIPTION USED THREE TIMES.** A coast, a road or a park is declared once in feet. It gets painted on
the map, stamped into a 0.04ft occupancy mask, and (for land) built as a solid slab with quay walls. `fill()`
then places buildings on whatever the mask leaves free, so landmarks and roads go FIRST and a diagonal avenue
cuts a grid exactly as Broadway does, with no keep-out list to maintain.

**SIX MESHES AND NO MORE, WHATEVER THE CITY**: base plus landmarks, land, water, facades, labels, the one thing
that moves. A building is about twelve triangles in one merged mesh. Facades are one near-white window tile
multiplied by vertex colour, with UVs in feet, so a tile serves every stone in the city; a constant UV on a
roof has no derivative, so it samples the top mip and stays clean at any distance.

**Things it hit, worth keeping:**

- **The filler drowns the heroes unless it is kept low.** The first Moscow and Paris were a sea of buildings
  with landmarks you could not find. Filler is about a quarter of a foot tall now, and the plans were cropped
  so the hero stands nearer the front edge. In a landmark's terms, a low city is what makes a tall thing tall.
- **Windows make a cathedral an office block.** Anything not a modern building takes `windows: false`, with
  its openings built forward of the wall.
- **Everything outside the plan has to be checked.** Gorky Park's trees rolled off the base and hung in the air
  in front of it, a London bridge floated past the rim, and a Moscow boat sat on the base's front face. `park()`
  and `bridge()` check now; `check-models` printing a depth larger than the plan plus base is how to catch the rest.
- **A detail-0 blob is a hexagon up close.** Park trees are detail 1; only the long avenue rows stay at detail 0.
- **The Seine's width has to swell round the islands**, or the islands fill it and the river stops.
- **Labels fight the view.** 0.2ft plates read at arrival and are large up close. That is the trade, and it is
  why a card lists about ten rather than every landmark.
- **`bank()`'s side depends on the direction of travel.** Heading west, side 1 is north; heading east, it is south.

**Facts**: an agent with web search checked every card and corrected about a dozen claims. The one worth
remembering: New York's answer first replaced the bedrock myth with a rail-terminal claim the leading researcher
also rejects. Several sites would not load, and most pages were read through a summarising fetch tool, so **a
teacher or subject expert should still read them.**

**Each carries one moving thing** through `mover()` (a ferry, a sailboat, a river boat) or `rotor()` (the London
Eye), an inner group with `userData.tick` that honours `reducedMotion()`. Each also ships an idle `spinSlow`, so a
student's first program can turn the whole table.

**Performance, measured in node, not in a frame**: New York 37.5k triangles, Boston 25.9k, London 37k, Paris 55.5k
(the budget is 60k), Moscow 42.5k, each 6 meshes, 0 transparent, 0 point lights. Each carries a land canvas at
128 pixels per foot, about 2048px, plus a water canvas, which is the first thing to watch for memory. Rendered in
both editions on the development Mac with no page errors. **NOT YET MEASURED ON AN i5/i7 CHROMEBOOK.**

### Build a Village, a kit rather than twenty-five models

The Model Database's tenth type (`category: 'village'`), per Rich: homes, workshops, livestock and
crops a child places together, plus six activities in `docs/guide/village.html`, which is GENERATED by
`tools/build-village-page.mjs` and linked from the type's own tab through the category's `guide` field.
The builders are `builders/Village{Homes,Craft,Works,Livestock,Crops}.js`.

**Everything else in the table is judged alone and these are judged together**, so the rules differ:
real life size, no stands or labels, a foundation running down to y = -0.4, walk-in buildings, one
palette, and much lower budgets (25k for a building, 20k for an animal, 18k for a plot, 12k for small
works). The 60k ceiling is wrong for something a child is invited to place dozens of.

**A 10-FOOT GRID IS THE KIT'S MATH.** A plot is exactly 20ft square and a fence section exactly 10ft, so
fencing a plot is 8 sections, two side by side 12, and perimeter and area visibly grow differently.

**`grid` ON A CARD SQUARES THE PLACEMENT, and it has two values because `duplicate` always copies along
world +X.** `grid: true` snaps to quarter turns so that streets line up. `grid: 'row'`, on everything that
tiles, allows only half turns: a fence placed by a student facing east would otherwise lay its copies side
by side like rungs. A builder's agent found that by reading the code, after the tile itself had measured
perfect. **Animals have no `grid`**, since a cow lines up with nothing and turned a little she arrives side
on. A row's copies inherit no program, which is why the row programs use `duplicate` with an offset and
never `move forward`: a copy would run the moves too and walk off.

**The sails are the one thing that moves by itself**, through `userData.tick` on an inner group, and they
honour `reducedMotion()`. Animals ship idle, like every other starter program.

**The activities are run, not asserted.** `tools/check-village.mjs` presses the row arrows from every
facing, runs each animal's program, runs the field-to-loaf chain across four objects exactly as printed,
and rings the school bell by moving the time of day. Run it in both editions (`APP_URL=` for HiFi). The
kit deliberately mixes places and centuries, and the page says so: comparing why the homes differ is the
lesson, and a child's village is their own invention rather than a place in history.

**Performance, measured on the development Mac**: one of each piece is 371k triangles of geometry, 217 calls
and 776k drawn, with about 40MB of textures. A demonstration village of 55 pieces in My World draws 1.2M
triangles in 270 calls with all of it in view, inside the 1.5M target. Plots carry the largest textures, at
roughly 3MB each, so a very large field is the first thing to watch. **NOT YET MEASURED ON AN i5/i7
CHROMEBOOK.**

### Build a City, thirty pieces on one street grid

The Model Database's thirteenth type (`category: 'citykit'`), per Rich, for grades 3-8: homes and shops
(`builders/CityHomes.js`), community buildings (`CityCivic.js`), big and small vehicles
(`CityVehicles.js`, `CityCars.js`), streets (`CityStreets.js`) and parks and utilities (`CityWorks.js`),
with private helpers in `src/models/town/`. Six activities live in `docs/guide/city.html`, GENERATED by
`tools/build-city-page.mjs`, and `tools/check-city.mjs` runs every one of them in the real app (`--shots`
also lays out a small city and photographs it for the page). It is the village kit's twin, so the village
section's rules apply; what is new:

- **`src/models/town/TownKit.js` is the kit's one description of a street**: a road is 40ft across (two
  12ft lanes, an 8ft sidewalk each side, a 6-inch kerb), `road-straight` is 20ft long and
  `road-intersection` 40ft square with the same cross-section on all four edges, measured identical to
  0.00000ft. Footprints are whole 10ft cells. Four 20ft sections between intersections puts their centres
  120ft apart, which is the number the vehicles' `blockLoop` uses.
- **`seat: true` STANDS A PIECE ON THE HIGHEST GROUND UNDER IT.** A prop is grounded at one point, and My
  World's hills rise about a foot within 40ft (measured: median 0.94, worst 2.25), so the first city had
  grass growing through the asphalt and a lawn in the fire station's bay. `seatHeight()` in
  `models/index.js` samples the footprint and is used by placement, Reset Shape and `Duplicator` (which
  now takes `groundHeightAt`, in both editions, so a row laid down a hill re-seats every copy). To leave no
  gap on the downhill side, `buildCatalogModel` carries every vertex a seated builder put at its
  foundation's bottom (y < -0.33) down to -2.5, and `check-models` allows that depth for seated cards only.
  A new seated builder must keep the kit's rule of a foundation at y = -0.4, or this does nothing for it.
- **The traffic light reads its own program's `green`, `yellow` and `red`** (the Chladni mechanism), and
  toggles three lit-lens meshes' `visible`, which the bridge mirrors. Its two heads face back to back,
  because one lit mesh per colour means both heads always show the same colour.
- **For a vehicle facing +Z, the driver's side is +X** (right = forward x up = -X). The brief got this
  backwards; the school bus's STOP arm and every curb-side door follow the real rule.
- `PALETTE.asphalt` was 0x3a3b3f and rendered nearly black under the sun with its map; it is 0x54565b.
- New starter programs: `busRoute` and `houseStops` (40ft and 20ft stops, three then turn round, so
  nothing drives off into the fog), `blockLoop`, `trafficTimer`; roads and row houses reuse `plotRow`.

**Performance, measured in the app on the development Mac**: one of each piece is 382k triangles of
geometry, 320 calls and 774k drawn, and **about 124MB of textures** (against the village's 40MB), which is
the first thing to cut if a Chromebook runs short. Per piece 0.4k (a road section) to 24k (the apartment
building), at most 6 meshes, at most 1 transparent, no point lights. Passes `check-city` in HiFi as well.
**NOT YET MEASURED ON AN i5/i7 CHROMEBOOK.** **Facts**: an agent with web search checked every card and
eight claims changed; the kinds worth remembering are an "every state" that is not (school-bus stop laws
exempt the far side of a divided road), a "first" that is disputed (Cleveland's 1914 light; Salt Lake City
had one in 1912) and a figure that grew stale (the 60-day can now means a new can, not a stocked shelf).
Most checks read search summaries rather than pages, so **a teacher should still read them.**

### Build a Future City, the same grid a hundred years on

The fourteenth type (`category: 'futurecity'`), per Rich: "creative, colourful and fun", a city about a
hundred years from now, for grades 3-8. `builders/FutureHomes.js`, `FutureCivic.js`, `FutureVehicles.js`,
`FutureRobots.js`, `FutureStreets.js` and `FutureWorks.js`, with private helpers in `src/models/town/Future*`
and the colours in `TownKit.FUTURE`. Activities in `docs/guide/futurecity.html` (GENERATED by
`tools/build-futurecity-page.mjs`), run by `tools/check-future.mjs` in both editions.

- **IMAGINED PIECES, REAL FACTS.** Every piece whose technology does not exist yet says "imagined" on its
  card (the check tool holds the list), and every `fact` is about something real today that it grows out
  of. That split is the research library's honesty line applied to the future, and the fact-check changed
  twenty claims to keep it: a maglev touches its track below about 150 km/h, only one hoverboard ever used
  superconductors, wind trees were tried and the maker folded, cargo airships are being built but carry
  nothing yet, and a tiny floating 3D image has been made in a lab.
- **It joins Build a City.** `smart-road` and `smart-intersection` reproduce the city kit's kerb profile
  exactly (verified sample by sample), so old and new streets butt together. `maglev-track` and
  `hyperloop-tube` are 40ft rows (`trackRow`); the beam top is 3.2ft, which is the maglev train's `hover`,
  and the tube's centre line is 12ft with a 5ft radius, which the station's stub matches.
- **`maglev-train` is a row piece turned a quarter turn** (`grid: 'row', yaw: PI/2`). A row's copies always
  run along world X, so a track always does, and a train squared to quarter turns arrived across it half
  the time.
- **Much of the kit moves by itself** (rotors, turbines, fans, belts, a hologram, a bobbing house, a printer
  head, a sun-following solar flower), always on inner groups under the root's `userData.tick`, honouring
  `reducedMotion()`. Several rewrite position and normal per frame, the Chladni method. **The spaceport's
  rocket is part of its pad**, so a program cannot fly it without taking the pad along: `rocketLaunch` sets
  `height` and the model flies its own rocket to it.
- **`deepenFoundation` only touches untransformed meshes straight under the root.** Its first version also
  stretched whatever hung below an inner group's origin, and the drone port's circling drone carried an
  eleven-foot bar. The picture tool now builds with `{ skirt: false }`, since its empty backdrop showed every
  seated road and building as a 2.5ft-thick block (the city kit's pictures were re-rendered for this).

**Performance, measured in the app on the development Mac**: one of each piece is 499k triangles of
geometry, 323 calls and 900k drawn, with 72MB of textures. Pieces run 4k to 30k triangles, at most 6 meshes
and 1 transparent, no point lights. **NOT YET MEASURED ON AN i5/i7 CHROMEBOOK**, and several pieces rewrite
geometry every frame, which is CPU the city kit does not spend. Facts were checked by an agent with web
search, mostly from search summaries, so **a teacher should still read them.**

### The marker: an in-world 3D pen

`MarkerTrail.js`, driven by four Look blocks — `marker color`, `marker down`, `marker up`,
`erase all marks`. With the marker down an object leaves a **3-inch coloured tube** behind
it wherever it goes, in three dimensions: `move up by` lifts the line off the ground with
the object.

**A TUBE AND NOT A LINE, and that is not a stylistic choice.** `THREE.Line` ignores
`linewidth` on essentially every platform — the WebGL spec makes it optional and Chrome has
never implemented it — so a "line" is always exactly one pixel wide however close you get,
which is invisible from across a world and unusable in VR. A tube is a real object: it takes
the sun, casts a shadow, and stays legible at any distance.

**THE COST MODEL IS THE WHOLE DESIGN, and both obvious implementations are unusable.** One
small mesh per segment reaches hundreds of draw calls within seconds of a `forever` loop,
which is the single thing an integrated GPU cannot survive; rebuilding one `TubeGeometry`
from the whole path each time it grows is O(n²) and stalls the frame. So a **stroke is ONE
mesh with PRE-ALLOCATED buffers and a growing draw range**: appending a segment writes a
ring of vertices and bumps a counter — O(1), no allocation, no index rewrite (the index is
written once for the full capacity, and indices for rings that do not exist yet are simply
never reached). A full stroke is closed and the next starts **from its last point**, so a
`forever` loop draws one unbroken line across as many meshes as it needs at constant cost.

Six things worth keeping:

- **The frame is PARALLEL TRANSPORTED from ring to ring**, not recomputed. A Frenet frame
  flips through every inflection and is undefined on a straight run, and a marker's path is
  mostly straight runs with corners in them — the same reason `LoftKit.sweepProfile`
  transports its frame.
- **Both ends are capped with a zero-radius ring.** An open tube end is a hole, and a hole
  is exactly what a 3-inch pipe viewed end-on shows. Two extra rings per stroke.
- **`frustumCulled = false`.** The buffer is allocated up front and mostly zeroed, so a
  bounding sphere computed from it is wrong and the stroke vanishes when you look away. One
  extra draw call is much cheaper than a line that disappears.
- **THERE IS NO TELEPORT DETECTION, deliberately.** `move forward 8` completes inside a
  single tick, so an 8ft step in one frame is an ordinary line — any jump threshold would
  chop legitimate strokes in half. `go back to start` therefore draws its return line, which
  is what Scratch's pen does and is the more predictable rule.
- **Sampled once a frame, not driven from the motion blocks.** `glide` interpolates across
  many frames and a rotating object moves without any block firing, so watching the object's
  actual position catches every case with no per-block plumbing.
- **A colour change closes the stroke and opens a new one AT THE SAME POINT.** A stroke is
  one colour; sharing the point is what keeps the join solid rather than leaving a gap the
  width of one frame's travel. There is ONE material for every mark in the world, carrying
  per-vertex colour — a material per stroke would be one to create and dispose per colour
  change.

**The tip is at the object's own origin lifted by the tube's radius.** Every prop here is
authored with its origin at its BASE CENTRE, so that rests the tube on the ground rather
than half-burying it.

**`erase all marks` clears EVERY mark in the world, not only this object's** — that is what
the block says, and it is what makes it useful when five robots have been scribbling. An
object still holding its marker down keeps drawing from where it now is, because lifting
every pen would make the block silently switch the marker off, which is not what it says.

**MARKS ARE NOT PERSISTED, and that is deliberate rather than unfinished.** They are the
*output* of a program, and the program itself is saved — press ▶ and they come back. Scratch
does not save its pen canvas either. Persisting them would mean a new record kind, a world
file that grows without bound as a `forever` loop runs, and a rehydration path for geometry
this project otherwise never stores.

`MARKER_MAX_POINTS` (24,000, about 60 meshes) exists for the same reason `MAX_WORLD_OBJECTS`
does: `forever { move forward }` with the marker down is unbounded by nature. Hitting it
toasts once and stops drawing rather than degrading the frame rate.

**`markerTrail.clear()` must be called anywhere `registry.clear()` is** — Clear World and
`WorldStore.loadFromRecords`. The two are not linked automatically, which is the same trap
`PlayIconManager.clear()` carries.

### Block-based object programming

Clicking **Program** in `ObjectMenu` opens `ProgramEditor`, a Scratch-style
drag-and-drop block editor. The pieces:

- `BlockDefs.js` — the schema: block type → category/color, label tokens, and param
  defaults (`repeat`/`forever`/`wait`/`duplicate` control; `moveX/Y/Z`/`rotate` motion;
  `changeSize`/`changeColor` look). `createBlockInstance()`/`cloneBlockTree()` are the
  only ways block instances get created — always with fresh `id`s.
- **The blocks are drawn in Scratch's shapes** (2026-12-27, per Rich): `BlockShapes.js` makes the outlines and
  `blocks.css` the rest, for HiFi too. One SVG outline per block, worked out from the size its words came to, because a
  border has to run round the notch and two overlapping boxes cannot do that. **Call `drawShapes()` after anything that
  changes a block's size**, and only once the panel is on screen, since a hidden block measures 0. Fields are as wide as
  their contents (`fitField()`, whose font must match `.pe-field`). Hats have a domed top and their children hang below
  them; `forever` has no tab and nothing can be dropped after it; a hat drops only between scripts. The program is
  still one ordered tree with no positions, so blocks do not float free as Scratch's do, and dragging a block takes what
  is inside it but not what is below it. Drop places are measured ONCE as a drag starts: measuring again would measure
  the gap the grey marker has opened, and it would flicker. `#program-palette`'s width is sized to the widest block
  (`glide`), which `tools/check-block-editor.mjs` checks along with the whole student path, mouse and finger
  (`APP_URL=` for HiFi, `--shots <folder>` for pictures).
- `ProgramRunner.js` — a **generator-based** interpreter (`function*`). Every action
  yields once (`{type:'tick'}` or `{type:'wait', seconds}`) instead of running to
  completion, so a `forever` loop can be stepped one action per frame without ever
  blocking the main thread. **Gotcha**: `forever` yields unconditionally after each
  pass over its children, not just when they're empty — otherwise a nested `repeat 0
  times` (which yields nothing) would make the loop spin synchronously forever and
  hang the tab.
- `ProgramManager.js` — schedules one generator per running object (`Map<id,
  {generator, waitUntil}>`), stepped from `main.js`'s animate loop via `tick()`. A
  `wait` block sets `waitUntil`; the runner is skipped (not stepped) until
  `performance.now()` passes it.
- `ProgramEditor.js` — the palette + workspace UI. Drag/drop uses raw **Pointer
  Events**, not HTML5 drag-and-drop, matching every other custom-drag feature in this
  codebase. Drop targets are computed by walking the live tree and reading
  `getBoundingClientRect()` on the corresponding DOM nodes (`computeDropZones()`),
  not tracked abstractly — so the DOM is the source of truth for "where can this
  drop." Dragging a block *out of* the workspace (`onWorkspaceDragStart`) splices it
  out of the tree and re-renders *before* the drag begins; this is also what makes
  dropping a C-block onto its own descendants impossible for free — by the time a
  drop zone search runs, that subtree isn't part of the tree being searched anymore.

`WorldStore.addAndRun()` is the single funnel every rehydration path (IndexedDB
boot, Load World, startup assets) goes through, and it's what makes a saved program
resume automatically no matter how the object entered the scene — it starts the
`ProgramManager` runner if `record.program?.length` and refreshes the play icon (next
section). `ProgramEditor.save()` is the only other place a program is written; both
call `programManager.start()`, which always calls `stop()` first, so re-saving or
re-clicking play cleanly replaces any prior runner rather than stacking multiple.

**The `duplicate` block is the only one whose effect leaves its own object**, and
everything awkward about it follows from that (`Duplicator.js`):

- It copies the **record**, not the `Object3D`. Every kind already knows how to rebuild
  itself from a record, so cloning it and handing it back to `WorldStore.rehydrateOne()`
  duplicates all nine kinds with no per-kind code. `object3D.clone()` would instead share
  materials and maps with the original — which `PlacedRegistry.disposeObject3D()` then
  destroys out from under the survivor — and would leave the copy with no record, so it
  could never be saved, reloaded or edited.
- The transform comes from the **live** `object3D`, not `record.transform`. A program
  that has been moving its object has not written those changes back to the record
  (`persistTransform` only runs on an `ObjectMenu` edit), so the record can be many feet
  stale and the copy would appear at the object's starting point.
- **`stripDuplicateBlocks()` is what stops the block being exponential.** A copy that
  inherited an unmodified program would start duplicating on its own next frame, and each
  of its copies after that, so `forever { duplicate }` would double the world every few
  frames. Removing just this one block leaves the rest intact — a spinning object still
  produces spinning copies, they simply do not breed. A loop left holding nothing after
  the strip is dropped too, or `repeat 4 { duplicate }` hands every copy an empty
  `repeat` — a non-empty program that does nothing, which still earns a green play icon.
- **The offset is stepped per run**, counted in the closure `ProgramManager.start()`
  builds. Without it `repeat 3 { duplicate 4 ft }` puts all three copies at the same
  point, because the object never moved between them and each measured from the same
  origin — a student sees one object and concludes the block is broken.
- `MAX_WORLD_OBJECTS` (400) exists only because of this block: it is the one thing in the
  app that adds objects without a human clicking each time.
- `ProgramManager` is constructed at the top of `main.js` (`PlacedRegistry` takes it as a
  constructor argument), long before the registry and world store exist, so
  `programManager.onDuplicate` is **assigned afterwards** rather than injected. That is
  safe because nothing calls it until a program is actually running.

### Text coding: Basic Beginner and Basic Pro, compiled to blocks

The Program panel's switch is **Blocks | Basic Beginner | Basic Pro** (`src/textcode/`, per Rich,
2026-11). The two text levels are VisualHedy's L1 and L2 (`../VisualHedy`), and the landing page
and guide describe them as **Python-style code**, per Rich. Python Beginner and Python Pro stay
in VisualHedy only. It **replaced the student-facing JavaScript view**, whose runner stays (below).
`src/textcode/README.md` is the module's own map. The design and Rich's decisions are in
`edusim-text-coding-phase1-language.md` with his plan documents.

**TEXT COMPILES TO BLOCKS, and that is the decision everything else follows from.** `compile()`
returns an ordinary block tree built with `createBlockInstance()`. Save stores it as `record.program`,
and the existing `ProgramRunner` runs it, so ProgramManager, HiFi, `duplicate`, the play icon, the
stats signature and an older copy of the app all see blocks. The text rides beside them in three
PERSISTED, add-only fields: `programText`, `programLevel` (1 or 2) and `programMode: 'text'`.
`startFromRecord` only special-cases `'js'`, so `'text'` runs blocks with no change there. The
consequence: **text can only say what blocks can say.** `else`, `and`/`or`, `not`, `while`, lists,
`define` and two sums on a line each get an E150/E151 card with a workaround.

- **Basic Beginner reads like the block, word for word** (`move forward 10 feet`, `say Good morning`).
  Basic Pro is Beginner with quotes, `=`, symbols in checks and no unit words, and Beginner forms
  still work at Pro. **The object is never named in a line**, which is the deliberate break from
  VisualHedy (`move cat right 10`), and the reason its core could not simply be shared.
- **`commands.js` is the ONE table**: every block's forms at both levels and its printer. Parsing and
  printing read the same entry, so a line and its block cannot drift.
- **The fork**: `lexer.js`, `patterns.js` and `didYouMean.js` came from VisualHedy (commit 457a9cb).
  A fix to them in either repo has to be copied to the other by hand. The rest of VisualHedy's core
  is ~60 hard-coded 2D statements and could not come.
- **`RESERVED` is a list of names students lose**, so it was checked against every program in both
  galleries. `root` (Atom Hall) is why `square root of` reserves only `square`.
- **Three round trips change a block without changing what it does**: `sayValue` prints as `say` with
  `{x}` (3, not 3.00), `x = x + b` reads back as `changeVar`, and a negative change prints as
  `x = x - 3`. The check tool compares behaviour across them, not block identity.
- **Comments live only in text.** The editor keeps `programText` when Save happens in Blocks as long
  as it still compiles to the same blocks, so the `#` notes come back. Converting levels keeps them.
  `duplicate` reprints a copy's text from its stripped blocks.
- **A glide with no ease word is `straight`**, which is how every glide saved before eases existed
  runs. Do not default it to `smooth`, or old blocks change on a round trip.

**Objects have names now** (`record.objectName`, persisted, optional, unique per world, one word, not
a `RESERVED` word). They are set from the object menu's TITLE ROW (Name it / Rename), not from a fifth
row, because that panel is kept short on purpose. A name is what the new **`tell [object] [text]`**
block talks to. It shows the bubble like `say`, but `broadcast(text, from, { to })` delivers it only to
the hats of the object with that name. ProgramManager learns names in `startFromRecord`, the one place
it holds a record, and `setObjectName()` is how a rename reaches a running program. Copies get no
name. A `tell` to a name nobody has is a warning (W312), not an error, since it can be named later.

**The JavaScript runner stays, and nothing new is written in JavaScript.** A record with
`programMode: 'js'` opens read-only with a note. Saving a new program over it drops `programMode`
and leaves `programJs` on the record untouched. Six objects in the JavaScript Basics world used to
depend on it; they are typed text now, but every copy saved before that, and every student file,
still does.

**The editor** is the textarea-over-`<pre>` trick again, now with `white-space: pre` (no wrapping),
because the gutter and the autocomplete popup find a line by arithmetic. Colouring is
`textcode/highlight.js`: a line's command words take their block CATEGORY's colour, the palette's.
Words in a student's own text are text even when one is a command word (`tell robot2 go`). Retired
forms and one-letter words do not colour as commands, or `x` and `i` would. Fix it and autocomplete
go through `execCommand('insertText')`, so Ctrl+Z undoes them in one step. **`askConfirm` takes its
answer BEFORE hiding the box**: `hideConfirm()` answers "no" to any pending question, and the first
version therefore refused every level switch.

**Codes** keep VisualHedy's numbers where the meaning is the same. Edusim-only codes start at E150 / W310.
Every message obeys VisualHedy's wording rules, and the check tool lints them.

**How to check it**: `node tools/check-textcode.mjs` covers every block variant, every block program in
both galleries (the same blocks AND the same run, on a virtual clock, at both levels), the examples, every
Problems card and its fix, wording, 6000 random programs, and the student card.
`node tools/check-textcode-app.mjs` drives the student path through the real DOM, against
`npx vite --port 5199`, or `APP_URL=http://localhost:5183/` for HiFi.

**The student card is generated**: `node tools/build-text-coding-card.mjs` writes
`docs/guide/text-coding.html` from the language, colouring and compiling every sample.
`docs/guide/javascript.html` is now a pointer to it, kept because the address is printed and shared,
and excluded from the sitemap.

**Not done, and recorded so it is not rediscovered**: the print book's sources and the site's PDF teach
Basic Beginner and Basic Pro (commit d2a2508; rebuilt and checked 2026-11-28), but the paperback on Amazon
changes only when `book/dist/`'s two PDFs are uploaded to KDP, and copies already sold cannot change. The live
galleries still serve the JavaScript version of world 38 until the seeder runs there: the entry keeps
`slug => 'javascript-basics'` so it UPDATES in place under the same id. The marketing page's
`07_program_editor.jpg` still shows the old Block Code / JavaScript switch.

### The BBC micro:bit: a controller and a display in all three apps

Per Rich (2026-12-02), plan `edusim-microbit-plan.md` (its section 10 recommendations were taken: USB
first, sound level included, flash from the app plus a download, the category behind Add micro:bit, its
own world). A micro:bit V2 on a USB cable (or the **on-screen micro:bit**) drives programs in the 3D app,
HiFi and Stages. **The board runs one fixed program, the Edusim Link; the student's program stays in
Edusim**, so a world or project file holds the whole program and one board works everywhere unreflashed.

- **The Edusim Link** is `microbit/edusim-link/main.py`, built by `node tools/build-microbit-hex.mjs`
  into `public/`, `HiFi/public/` and `Stages/public/microbit/edusim-link.hex` (1.2MB, fetched only when
  flashing). **The runtime is MicroPython V2 2.0.0-beta.5**, the V2 half of what the `uflash` package
  bundles, because GitHub downloads were blocked when this was built; it has everything main.py uses.
  A current release drops in with `--runtime <hex>`. V1 boards cannot run it.
- **`src/microbit/protocol.js` and `main.py` are the two halves of one text-line protocol** (115200 baud;
  documented at the top of protocol.js). Bump `LINK_VERSION` and main.py's `VERSION` together; the build
  tool refuses otherwise. Light, compass and sound are off on the board until a program reads them (the
  compass makes a student play its calibration game; the microphone lights its LED). Icons are frames
  drawn in protocol.js, so the real and on-screen boards show the same picture. **Tilt is worked out in
  ONE function, `tiltFromAccel`** (roll positive when the right edge dips, pitch positive when the top
  dips away): if a real board shows a sign backwards, fix it there. Not yet confirmed on hardware.
- **`MicrobitHub.js` is the page's one board** (`getMicrobit()` in `index.js`), pure and node-testable.
  Real and on-screen boards feed it the same lines; on-screen lines are ignored while a real board is
  ready. Hats fire on the CROSSING (tilts have a 25/15 degree gap); frames are coalesced to one per 40ms;
  a scroll still running is not restarted. **Its timer defaults must stay wrapped in arrow functions**:
  a bare `setTimeout` stored on the hub throws "Illegal invocation" in a browser and not in node.
- **USB is `@microbit/microbit-connection` (MIT, the micro:bit Foundation's own), lazy-loaded** in
  `UsbTransport.js`. One WebUSB connection does choosing, flashing and serial. It **pauses when the tab is
  hidden**, which is what lets `/app/` and `/stages/` (one origin, one USB device) take turns.
  `MicrobitPanel.js` is the DOM panel and pill (z-index 37, hidden under `body.vr-active`), standing above the
  walking controls and, open, below the menu bar.
- **3D app and HiFi**: ten blocks in a `microbit` category behind **Add micro:bit**; readings go into a
  variable (`microbitRead`, no frame). `src/microbit/wire3d.js` is the one place both main.js files wire
  it (never `?studio` or `?inspect=`); `WorldStore.onRecordAdded`/`onWorldReplaced` show the pill for any
  world using it and release the board on replace. Text forms exist at both levels. **`tilt` and `go` are
  RESERVED in typed code**, so the default variable is `turn`; `x / -10` reads as two sums (E151).
  `blocksToJs` now writes hats first (that fixed `whenSaid`/`whenWorld` in the JS view too). Opening the
  panel slides the Program panel left through a `:has()` rule in `style.css` sized to the panel.
- **Stages**: 25 `microbit_*` blocks; the first ten are Scratch 3's opcodes, inputs and menus exactly.
  `project.extensions: ['microbit']` (additive), a real 5x5 MATRIX picker, the board injected as
  `host.microbit` so the shared runtime works hosted in 3D. See `Stages/CLAUDE.md`. Two official projects:
  `microbit-catch` (Tilt Catch) and `light-detective` (Light and Heat Detective).
- **The world is micro:bit Lab** (below). The site carries `docs/guide/microbit.html` (in `#resources`,
  the footer and the guide hub), a `#microbit` section on `privacy.html` and the WebUSB policies in the IT
  brief (`DefaultWebUsbGuardSetting`, `WebUsbAskForUrls`, `WebUsbAllowDevicesForUrls` with vendor 0x0D28
  product 0x0204, names checked against Edge's Chromium policy docs, not Google's own page).
- **Decision E in Stages is amended for this one thing**: a sound LEVEL measured on the board, a number
  0-255, never audio; the computer's microphone is still never asked for.
- **`node tools/check-microbit.mjs`** (328 checks): the protocol, the hub, **the real main.py run under
  Python against a stand-in `microbit` module** (`tools/lib/microbit-sim/`), the built hex carrying exactly
  main.py, and every project in `tools/lib/microbit-projects/`. **Nothing has been tried on a real board,**
  over USB or otherwise; that is the first thing to do, with `tiltFromAccel`'s signs.

### micro:bit Lab, and a table that must move as one

`MicrobitProps.js` + `MicrobitPrograms.js` + `microbitLabLayout()`, key `microbitlab`, slug `microbit-lab`,
creator "Ada Lovelace", gallery world 51 and HiFi gallery world 50 (live since 2026-12-27), in no menu. An outdoor
yard with Tilt Rover on the left (the Robot Challenge `robot` on a painted figure-eight) and Shake Table on
the right, a giant micro:bit closing the avenue. Blocks only; its lesson card is
`lib/lessons/microbit-lab.html` (HiFi links to it through `lesson_page`).

- **The welcome board is a gateway over the avenue, 10-15ft up**, because every bearing a sign could stand
  at is one a station stands at.
- **Tilt right, turn right is measured**: the rover uses `0 - roll` then `/ 10` (two blocks for the E151
  reason above), and `speed`, not `go`.
- **The shaker reads; the deck and buildings follow one shared `shake`.** A loop's speed is its frame cost:
  a deck that also drew the LED bar would run three frames a pass against a building's two, and the
  buildings would walk off it. The followers are `programQuiet` hats on a spoken cue, placed before the
  shaker in record order, and move by the difference from where they are. The base isolator is one number.
- **A program on a prop's whole footprint puts its ▶ in the middle of whatever stands on it**, so the shaker
  is its own record (`mb-shaker`).
- **The seismograph pen draws four rows and stops**, lifting the pen for each return, rather than running
  into `MARKER_MAX_POINTS`.
- Earthquake figures on its placard are second-hand (Wikipedia's peak ground acceleration page); a teacher
  should check them.

**Measured at the spawn on the development Mac**: 38 records / **149 draw calls** / 290k drawn / 80 meshes /
**0 transparent** / **0 point lights** / 57 textures / 23.4 KB world file. **Not yet measured on an i5/i7
Chromebook or looked at in HiFi**, where its new props have no native models.

### The Block Code / JavaScript toggle, and how one program has two frontends

**This section describes the JavaScript view as it was built.** Students no longer see it: text
coding replaced it (see the section above). The runtime, `JsProgram.js` and every rule below still apply
to the JavaScript programs that exist in saved worlds and files.

The Program panel's title row carries a toggle: **[Block Code] [JavaScript]**, blocks by
default. In JavaScript view the palette and workspace are replaced by a syntax-highlighted
code pane where the object is programmed in real JavaScript. `src/JsProgram.js` holds all
three pieces -- the blocks→JS transpiler, the highlighter, and the runtime -- and
`ProgramManager` runs both kinds.

**THE RUNTIME IS ASYNC/AWAIT OVER THE SAME EFFECTS OBJECT THE BLOCK RUNNER USES.** Every
api function (`moveForward`, `rotate`, `glide`, `say`, the marker four, all of them)
performs the identical side effect its block performs -- most ported line for line from
`ProgramRunner`'s cases, the rest delegated to the very same `effectsFor()` callbacks --
and then awaits one scheduler tick. `ProgramManager.tick()` resolves pending ticks once per
frame, so JavaScript steps at exactly the block cadence: `glide` interpolates over real
time, `forever` runs at the documented half-rate (body + one unconditional tick), and
`wait` holds on a timestamp. One implementation of what "move forward" MEANS, two ways of
writing it -- that is what stops the frontends drifting.

**Why async/await and not an interpreter:** arbitrary JS can only pause where it awaits,
and instrumenting bare loops to yield needs a real parser this project does not carry. So
`repeat()`/`forever()` are supplied functions that guarantee at least one tick per pass
even when the body awaits nothing (`repeat(1e9, () => {})` is a slow counter, not a hung
tab). A bare `while (true) {}` still hangs -- the starter template and the hint line under
the editor both steer loops through `forever()` for exactly that reason.

**Switching views never destroys either representation.** The blocks and the JavaScript
live side by side on the record and BOTH are saved: `program` (blocks, as ever), plus three
new PERSISTED fields -- `programJs` (the text), `programMode` (`'js'` runs the JavaScript;
absent means blocks), and `programJsAuto` (the JS was generated from the blocks and never
hand-edited). While `programJsAuto` holds, entering the JavaScript view regenerates from
the current blocks, so the code tracks what the student just built; the first keystroke in
the pane clears it and their text is thereafter left alone. All three fields ride through
IndexedDB, world files and duplication untouched -- like every persisted field, they are
only ever added, never renamed.

**`recordHasProgram(record)` in ProgramManager.js is the one predicate** for "does this
record carry anything runnable", and `startFromRecord()` is the one dispatch; WorldStore's
`addAndRun`, PlayIcon's refresh/click and ProgramEditor's save all go through them, so a
saved JavaScript program resumes on load, earns a green ▶ and restarts from it exactly as
blocks do.

Things this feature learned or must not lose:

- **`eval` and `arguments` must never join the shadowed-globals list** -- strict mode
  forbids them as parameter names and the whole compile throws. The shadow list
  (`window`, `document`, `alert`, `location`...) is accident-prevention, not a security
  boundary: it stops `alert()` freezing the animate loop and `location=` navigating the
  app away, nothing more.
- **A syntax error is caught at Save**, with the editor still open and the code still in
  the pane -- nothing saved, nothing lost. Runtime errors (a misspelled name is a
  ReferenceError) toast via `programManager.onScriptError`, because a student never opens
  the console; blocks keep their console-only behaviour since blocks cannot fail that way.
- **Copies do not breed, by flag rather than by strip.** JavaScript cannot have its
  `duplicate()` calls stripped the way `stripDuplicateBlocks` rewrites a block tree, so
  `Duplicator.cloneRecord` sets a persisted `programNoDuplicate` on js-mode copies and the
  runtime makes their `duplicate()` a no-op. The copy keeps the rest of its behaviour.
- **JS hats hear block broadcasts and vice versa** -- `whenSaid('go', fn)` registers into
  the same `broadcast()` a block `say` feeds, with the same normalisation and the same
  no-re-entry guard, so challenge-5-style pairs work across the language boundary.
- **Stopping a JS run is dropping its pending resolvers.** Nothing resolves them again, so
  every await in the user's code simply never returns and the async frames become
  unreachable -- no flags to poll, nothing to leak. A run whose main script ends stays
  registered only if it holds hats, mirroring "a program that is nothing but hats sits
  still until somebody speaks".
- **The editor is the textarea-over-highlighted-`<pre>` trick.** The textarea owns text,
  caret and scrollbar (text transparent, caret white); the `<pre>` under it owns the
  colours; every metric -- font, padding, wrapping, tab-size -- must be identical on both
  layers or the caret sits beside the wrong character. The highlight layer is
  `overflow: hidden` and scrolled programmatically in the textarea's scroll handler.
  `#program-palette`/`#program-workspace`/`#program-js-pane` all carry explicit `[hidden]`
  rules because their id styles' `display` would otherwise beat the UA's hidden default.
- **Tab inserts two spaces** instead of leaving the field, and the arrow keys are safe in
  the pane because `PlayerController.isEditableTarget` already covers TEXTAREA.

### Play icon: manual (re)start for programmed objects

`PlayIcon.js`'s `PlayIconManager` shows a green ▶ `THREE.Sprite` (billboards to the
camera for free — no custom `faceCamera` needed) floating above any object whose
record has a non-empty `program`. It mirrors `ObjectMenu`'s click-vs-drag pointer
logic (`pointerdown`/`pointerup` + movement/time thresholds) so a look-drag never
misfires as a click, and raycasts only against the tracked icon sprites — never
against `registry.getRootObjects()` — so it can't intercept clicks meant for
`ObjectMenu`. Clicking a hit icon calls `programManager.start()` again, which is a
deliberate *restart*, not a resume/no-op — useful for re-running a script that has
already finished or drifted. **A hit calls `e.stopImmediatePropagation()`**, because
`ObjectMenu`'s window `pointerup` is registered after this one and would otherwise raycast
the object under the ▶ and open its menu over the program that just started. That only
works while `PlayIconManager` is constructed before `ObjectMenu` in `main.js`.

Icon lifecycle is driven entirely by `refresh(id, record, object3D)`, called from
`WorldStore.addAndRun()` and `ProgramEditor.save()`: it adds a sprite if the record
now has a program and didn't have an icon, removes it if the program was cleared,
and just repositions it otherwise. `tick()` (called every frame from `main.js`)
recomputes each icon's position from a fresh `Box3` of its object every frame, so it
correctly follows an object that a running program is moving/resizing. `clear()` must
be called anywhere `registry.clear()` is (Clear World, `WorldStore.loadFromRecords`)
— the two aren't linked automatically, so a new bulk-removal path that forgets this
call will leak orphaned icons.

**Gotcha**: `tryPick()` explicitly refreshes `camera.matrixWorld` and each candidate
icon's `modelViewMatrix` immediately before raycasting (`updateMatrixWorld()` +
`modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, icon.matrixWorld)`),
rather than trusting the values `tick()` last left in place. `Sprite.raycast()` reads
`modelViewMatrix`, and three.js only refreshes that as a side effect of an actual
`renderer.render()` call — `tick()`'s position update alone doesn't touch it. A click
is an async DOM event that can land between frames, so without this the raycast can
silently miss a sprite sitting right under the cursor (found via `WebBrowserPanel.js`'s
identical edit-icon sprite, which shares this exact click-to-open pattern — see that
file's notes for the full story, including a second, unrelated bug this same testing
surfaced).

### Create Model: building a model out of primitives

**"Create Model" is this section's old name for what the bar calls Build**, whose tray has one button per shape and
the other things a student can add beside them. Each shape button drops a 2ft yellow construction
piece on the ground ahead of the student, carrying a floating amber **hammer** icon that
opens `PrimitiveMenu`: Apply Texture / Stretch to Shape / Rotate/Move Shape / Connect to
Primitive / Remove Shape / Render Model / Close. Render Model fuses a connected cluster
into one ordinary placed object, after which Size/Move/Program, saving and duplicating all
work on it like anything else. Remove Shape sits directly above it, because those two are
the panel's only irreversible buttons and both are coloured as commitments rather than as
steps.

**There is no CSG, and "seam the pieces together" does not need any.** Connecting is a
recorded link, and rendering builds a `THREE.Group` of the same overlapping solids
registered as ONE root — which is all "one solid model" has to mean here, since
`resolveRoot()` already maps a click on any child back to the single id. A real boolean
union would mean a dependency this project doesn't carry (`three@0.185` only, no
`three-bvh-csg`) and would throw away the per-part data that keeps the record small and
rebuildable.

Two record kinds, both in `rehydrateOne()`'s dispatch and both storing parameters rather
than geometry, exactly like `light-orb` and `preset-prop`:

- `primitive` — `{ shape, color, files?: [texture], connections: [ids], transform }`
- `built-model` — `{ parts: [{shape, color, fileIndex, position, rotation, scale}], files, transform }`

They must be handled **before the gltf/obj fall-through**, which assumes everything in
`files` is a model file and would hand a texture PNG to the glTF parser. Because both
rebuild from their record, world-file export (`WorldFile` base64s anything under `files`
unprompted), IndexedDB rehydration and the `duplicate` block all work with no per-kind
code — a duplicated model comes back with its own materials and its own decoded texture,
which matters because `disposeObject3D()` destroys a removed object's `map` outright.

Things worth knowing before editing this:

- **IMPORTED MODELS ARE BUILD PIECES TOO** (`isBuildPiece()` in `Primitives.js`: kinds
  `primitive`, `gltf`, `obj`). Every import carries the same floating hammer and the same
  menu -- Stretch to Shape, Rotate/Move Shape, Connect to Primitive, Remove Shape, Render
  Model -- with two deliberate differences. An import KEEPS its ordinary click-to-edit
  menu (unlike a primitive it is a finished object in its own right, so Size/Move/Program
  stay reachable and the hammer is additive), and it has NO Apply Texture: its materials
  are its own, and a texture PNG appended to a gltf/obj record's `files` would be handed
  to the model parser on the next rehydrate, since everything in those records' files is
  a model file. Because an import can carry a program, the hammer STACKS a full icon
  above the green ▶ when one exists -- ConstructionManager runs first in the pointer
  dispatch and stops propagation on its own hits, so overlapping icons would make the
  play icon unclickable. Rendering a mixed cluster hoists the import's files into the
  built-model's TOP-LEVEL `files` array with per-part index ranges (`kind`, `fileStart`,
  `fileCount`, `primaryFileName`): top-level because WorldFile's base64 walker only knows
  `record.files`, so a Blob nested anywhere else would silently serialise as `{}`. Part
  `scale` is absolute -- the import-time 5ft normalization is baked into the live scale --
  so the rebuild applies it directly and never re-normalizes. The primary import format
  is `.glb`; obj/gltf ride the same path.
- **THE GIZMO NO LONGER ASSUMES THE ORIGIN IS THE CENTRE.** `localBoxOf()` caches the
  piece's bounding box in its own frame (a Mesh's geometry box, or every child geometry's
  box carried into the root's frame for an imported Group), and `frame()` carries
  `localCentre` -- the offset between origin and box centre, zero for every primitive,
  arbitrary for an import (the file's author put the origin wherever they liked).
  `stretchByCorner()` then places `position = centre - R*(scale ∘ localCentre)`; for a
  primitive that is the old `position = centre` exactly, for an import it is what keeps
  the model under the box being stretched instead of teleporting it. Verified to 0.0000
  against an OBJ authored 3.7ft off its own origin, rotated and pre-scaled.
- **Construction pieces are excluded from `ObjectMenu`'s raycast** (`userData.isConstruction`,
  alongside the existing `isWebBrowser` exclusion). Until it is rendered a piece is a
  *part*, not an object, and Size/Move/Program are whole-object actions. The model that
  replaces the pieces carries no such flag and picks up normally. Imported build pieces
  deliberately do NOT carry the flag -- see above.
- **`ConstructionManager` must be constructed before `PlayIconManager` and `ObjectMenu`.**
  All three register their own pointerdown/pointerup pair on the same canvas/window and run
  in registration order within one dispatch, so a hammer hit calls
  `e.stopImmediatePropagation()` to stop ObjectMenu raycasting the same click, finding
  nothing where the icon floats, and `close()`ing the panel that was just opened. Same
  arbitration, same reason, as the web browser panel's edit icon — and the sprite raycast
  needs the same explicit `modelViewMatrix` refresh.
- **Hammer icons self-sync from the registry every frame** instead of being pushed at from
  `WorldStore`/clear paths the way play icons are. Whether a piece has a hammer is a pure
  function of "is there a live record of kind `primitive` with this id" — unlike a play
  icon, which tracks a program being written or cleared — so deriving it in `tick()` means
  there is no `refresh()` call a future bulk-removal path can forget.
- **`BuildGizmo` listens on `window` in the CAPTURE phase, and has to.**
  `PlayerController` registers its look-drag `pointerdown` on the canvas at boot, long
  before this class exists, and `stopImmediatePropagation` from a later listener on the
  same element cannot suppress an earlier one. A capture-phase window listener runs before
  every target-phase canvas listener regardless of order, which is the only way a corner
  grab can be claimed away from the camera. It only stops propagation when the raycast
  actually hits, so a drag on empty ground still turns the view.
- **The gizmo carries THREE grabs, and the third one is load-bearing.** Corner handles
  stretch, the box body slides, and a green **move handle** floating above the box does all
  three axes in mid-air. Without a grab that leaves the ground *nothing could ever be
  stacked on anything else* — no head on a body, no snowman, no roof on walls — which is
  what the tutorials ran into the moment they tried to describe building one.
- **Every horizontal move preserves ELEVATION ABOVE THE TERRAIN, not absolute Y**
  (`BuildGizmo.elevationOf()` / `seat()`). This is what makes stacking usable rather than
  merely possible. Re-seating a dragged piece flat on the ground is what makes it follow
  hills, but it also means a piece lifted onto another one drops straight back to the grass
  the instant it is slid an inch sideways — so it could be raised to the right height and
  never lined up over the thing it was meant to sit on. Carrying elevation keeps both:
  a grounded piece has elevation 0 and stays grounded, a raised one rides the hills at its
  own height. Lifting rewrites `drag.elevation` mid-drag, or raising and then sliding within
  one grab would undo the raise.
- **The green handle picks lift-vs-slide from the first 8px of pointer travel, and then
  holds it.** One drag is 2 degrees of freedom and the handle needs 3, so something has to
  choose; the alternatives were a modifier key (no such thing on a tablet) or a fourth
  handle. Mostly-vertical travel wins ties and means lift, because dragging up the screen to
  raise something is what everyone tries first. Consequence worth knowing: *pure* forward/back
  through this handle needs the drag to start sideways, so the box body — which is a much
  bigger target and slides freely in both flat axes — stays the primary way to move a piece
  horizontally.
- **A flat slide must not be measured on a horizontal plane the grab ray only grazes.**
  `beginFlatDrag()` exists because of rotate mode: the rings push the green handle up to
  ~4ft, within a foot of the 5ft eye line, so every ray through it meets a horizontal
  plane at ~5° — and no choice of plane HEIGHT rescues that, since the intersection just
  slides out to wherever the near-horizontal ray finally comes down (~44ft out for a
  plane at ground level). Measured there, pixels of vertical pointer wobble threw the
  piece 20ft in Z, and a pointer drifting above the plane's horizon lost the
  intersection entirely and froze the piece — which presented as "the gizmo can't move
  things sideways". Steep grabs (a body grab on a knee-high piece) still track a
  horizontal plane directly, keeping the piece glued under the pointer; below
  `FLAT_DRAG_MIN_SIN` (15°) the drag is measured on a camera-facing VERTICAL plane and
  decomposed — sideways travel slides laterally, up/down pushes away and pulls back, 1:1
  at the grab's own distance.
- **A ring seen edge-on is skipped in picking (`RING_PICK_MIN_DOT`), and a fresh piece
  always has one edge-on.** A piece placed straight ahead puts one upright ring's plane
  through the camera by construction, so it projects as a hairline straight down the
  middle of the piece — exactly where a student clicks meaning to grab the body — and a
  grab on it is dead anyway, since the pointer's angle around an axis parallel to the
  view is numerical noise (the drag accumulated nothing and the piece simply froze).
  Skipping it lets the click fall through to the body slide that was almost certainly
  meant. The guide's "walk two steps sideways" tip for edge-on rings still applies to
  *using* one; this is about not letting the unusable ring eat clicks.
- **The move handle and the hammer icon occupy the same airspace**, and a sprite with
  `depthTest: false` draws straight over a mesh. `ConstructionManager.suppressId` is set by
  the gizmo while a piece is active, so that piece loses its hammer until Done — which costs
  nothing, since its menu is closed and the gizmo owns the pointer anyway.
- **Everything the gizmo measures works in the piece's OWN frame, not in its world AABB**
  (`BuildGizmo.frame()`). Rotate/Move Shape is why. The AABB of a turned box is bigger than the
  box and its sides do not line up with it, so an overlay or a stretch sized from it pulls
  the piece along the wrong directions entirely. `frame()` returns centre + half-extents
  along the object's own axes + its quaternion; `stretchByCorner()` then projects the drag
  onto those axes (`reach.dot(axes[i])`) instead of reading `hit[key] - anchor[key]`. With
  an unturned piece the two are identical arithmetic, which is why this could be swapped in
  under the existing behaviour rather than beside it. The **one remaining invariant** is
  that every primitive geometry is authored centred on its own origin — that is what makes
  `object3D.position` the centre of its own box at any rotation.
- **Rotate/Move Shape turns about the WORLD axis the ring is drawn on, and the rings do not
  turn with the piece.** Rings that follow the object are the CAD convention and they are
  wrong here: the control a student is holding slides out from under them as they use it.
  Fixed rings mean the flat amber one always spins the piece on the spot and the upright
  ones always tip it, whatever state it is already in. Implementation follows from that —
  `q_new = axisAngle(delta) · q_start`, pre-multiplied. Post-multiplying would turn about
  the piece's own axis, which is not the ring being held.
- **A rotate drag accumulates wrapped increments; it does not diff against the start
  angle.** A raw difference reads the ±180° crossing as a near-full turn the other way, so
  a drag could never wind past a half turn.
- **Rotation snaps to `ROTATE_SNAP_DEGREES` (15°)**, which is what makes it useful for
  building rather than merely possible: square corners and 45° braces are most of what a
  model needs and neither is hittable by eye on a trackpad.
- **A turn has to HOLD the piece's elevation, not clamp it out of the ground.** Turning
  swings the corners about, so the lowest point moves without the piece being dragged
  anywhere — a 2ft cube on the grass reaches 0.41ft below itself at 45°. The obvious
  version of this is a one-way "push it up if it is underground" clamp, and it is wrong:
  it lifts the piece at 45° and has nothing to bring it back down at 90°, so every quarter
  turn leaves it hovering a few inches in the air. `rotateByRing()` instead recomputes the
  origin-to-base offset each frame (the rotation is what just changed it) and re-seats at
  the elevation captured when the drag began.
- **`touchingPrimitives()` is no longer exact.** It is an AABB test, and the AABB of a
  turned piece is bigger than the piece, so Connect now errs toward listing a near-miss.
  That is the right direction to err in: an invisible hair of a gap in a joint costs
  nothing, against telling a student nothing is touching a piece that visibly is.
- **Dragging the blue box body is the primary move affordance**: pieces have to be brought
  into contact before they can be connected, and folding that into the same mode as
  stretching avoids a second menu screen for it. It re-seats on the terrain each frame
  (`groundHeightAt` + the elevation and base offset captured at grab), so a piece dragged
  across hills follows them at whatever height it is already at.
- **`Remove Shape` is `removePrimitive()` in `Primitives.js`, not a call to
  `registry.remove()` at the menu.** It lives next to the connection code because deleting a
  piece is a graph edit: every OTHER piece's `connections` has to stop naming the id.
  `clusterIds()` already skips links it cannot resolve, so a dangling link breaks nothing at
  runtime — but the record is persisted, exported into world files, and read by whatever
  eventually re-splits a built model, so it must not keep claiming a partner that is gone.
  It is deliberately unconfirmed: nothing else in this app asks "are you sure", and the
  button exists precisely for the student who put down the wrong shape.
- **`PRIMITIVE_SPAWN_DISTANCE` is a framing number, not a reach number.** Eyes are at 5ft
  and a fresh piece is 2ft tall, so its base sits 5ft below the sightline; at the 8ft this
  started at that is 32° down against a **vertical** 70° fov (35° either side), and the
  shape a student just asked for arrived half off the bottom of the screen. 10ft fixes it.
- **The placement spiral counts LIVE PRIMITIVES, not `registry.count`.** In a preset world
  the registry is already in the hundreds, and `SPACING·√n` would put the first piece
  ~28ft off to one side of a 10ft drop point.
- **`WorldStore.deleteObject(id)` is the only path that removes ONE record** rather than
  wiping the world; Render Model and Remove Shape are its two callers. Without it the
  consumed pieces come back on the next refresh alongside the model built from them.
- The gizmo's Done chip clears the toast band (`bottom: 76px`, not 22) — `#toast-host` is
  also bottom-centred and entering stretch mode fires a toast, so at the same offset the
  hint covers the only exit button. `main.js`'s VR toggle deactivates the gizmo for the
  related reason that the chip is hidden in VR.
- **Colour and an uploaded image are mutually exclusive on a piece**, and applying either
  clears the other: a material carrying both multiplies them, so a "yellow" photo-textured
  cube comes out muddy with nothing on screen to explain why. The same multiply trap as
  `map` × `vertexColors` in the props.
- Create Model is deliberately **absent from `VRMenu`**: placing a shape would work, but
  the hammer panel, the file picker and the Done chip are all flat-screen DOM, so a student
  in a headset would be left with pieces they could not build with.

### Light orbs: a Group, not a special case

`LightOrb.js`'s `createLightOrb(color)` returns a plain `THREE.Group` containing a
small emissive core mesh, a larger backside-only translucent "halo" mesh (a cheap
fake-bloom trick — no post-processing pipeline in this app), and a real
`THREE.PointLight` — all as children. Because it's a normal `Group` used as the
object3D everywhere else expects one, Size/Move/Program, `PlacedRegistry`'s raycast
picking (`resolveRoot()` walks up to whichever ancestor has `userData.placedId`, which
`registry.add()` sets on the group), and `PlayIconManager`'s `Box3`-from-object all
work on it with zero special-casing. `castShadow` is deliberately left off the light
(and the light has no shadow map to dispose) so placing many orbs stays cheap.

`ColorTint.js`'s `applyColorTint(object3D, hex)` is shared by the "change color to"
program block and `ObjectMenu`'s light-orb-only **Color** action, so both paths stay
in sync. **Gotcha**: it only touches a mesh's `material.emissive` when
`node.userData.isGlowMesh` is set (which only the orb's core/halo meshes have) —
`MeshStandardMaterial.emissive` defaults to black but always *exists*, so blindly
setting it on every tinted mesh would make an ordinary "change color to" on a tree or
balloon make it start glowing, which is not what that block means for non-glow
objects. It also updates `node.color` for any `isLight` child, which is what makes an
orb's actual cast light track its visible color.

`PALETTE_SWATCHES` in `config.js` is the one shared color list — `DrawTool`'s swatch
row, the `changeColor` block's default, and light-orb placement (which cycles through
it by `registry.count % length` for a new color each click) all read from it, instead
of three independently-guessed color arrays that would drift out of sync over time.

### Web browser panels: a second renderer, not a WebGL texture

There is no way to pipe a live, interactive `<iframe>` into a WebGL texture — no
browser API lets you rasterize cross-origin iframe content into a canvas (that would
be a security hole), and even same-origin content has no `captureStream()`-style
continuous-capture path. `WebBrowserPanel.js`'s `WebBrowserManager` uses
`CSS3DRenderer` (`three/examples/jsm/renderers/CSS3DRenderer.js`) instead: a *second*
renderer that positions real DOM elements with CSS 3D transforms, sharing the same
`camera` object as the main `WebGLRenderer` so the two layers' perspective stays in
sync every frame (`cssRenderer.render(cssScene, camera)` right alongside
`renderer.render(scene, camera)` in `main.js`'s animate loop).

Each panel is really two synchronized objects, split deliberately so the *existing*
placement/picking/persistence machinery needs zero special-casing:

- A normal WebGL **bezel mesh** (`PlaneGeometry` + `MeshStandardMaterial`) — this is
  the thing registered with `PlacedRegistry`, raycast-picked by `ObjectMenu`, and
  whose `record.transform` is what actually persists. Size/Move/Program all just work
  on it like any other placed object.
- A **`CSS3DObject`** wrapping a real `<iframe>` (plus an address-bar toolbar div),
  which `WebBrowserManager.tick()` makes follow the bezel's position/quaternion/scale
  every frame. **Gotcha**: since every placed object in this app is parented directly
  to `scene` (no nested transforms anywhere), a mesh's own `.position`/`.quaternion`/
  `.scale` *are* its effective world transform — the sync code copies those directly
  rather than reading `matrixWorld`, which avoids a real staleness bug (`matrixWorld`
  is only recomputed during a render traversal, so reading it immediately after a
  synchronous ObjectMenu edit would lag a frame).
- The DOM element is authored at a fixed pixel size (`WEB_BROWSER_DOM_WIDTH/HEIGHT`)
  for crisp text, then the `CSS3DObject` is scaled by `WEB_BROWSER_WIDTH /
  WEB_BROWSER_DOM_WIDTH` (a pixels→feet conversion) so it matches the bezel's real
  size in world units, and by the bezel's own `.scale` on top of that — so a
  Size-menu resize (or a Program's `changeSize` block) visibly resizes the iframe too.

**Known limitation, accepted rather than solved**: CSS3D content always renders *on
top of* the WebGL canvas — there's no per-pixel depth-buffer occlusion against other
3D geometry (that would need a stencil-mask trick well beyond this feature's scope).
`.wb-panel` does set `backface-visibility: hidden` so walking behind a panel makes it
disappear rather than showing its content mirrored, which is the one occlusion case
cheap enough to fix directly.

**Real-world content is out of this app's control**: many sites (Google, YouTube,
Facebook, X, most banks/SaaS) send `X-Frame-Options`/CSP `frame-ancestors` headers
that block being framed at all — there is no client-side workaround (a server-side
proxy would fix it but contradicts this project's no-backend design), and JS cannot
reliably detect the block from the parent page (a blocked frame just shows the
browser's own blank/error page inside the iframe, with no readable signal — accessing
`iframe.contentWindow.location`/`contentDocument` throws/returns null for *any*
successfully-navigated cross-origin frame, blocked or not, so that isn't a usable
signal either). `WEB_BROWSER_DEFAULT_URL` defaults to Wikipedia specifically because
it's known to allow framing; the panel's own persistent `.wb-hint` text is the honest
way of surfacing this constraint to the user instead of pretending to detect it.

**Gotcha this feature exposed in existing code**: `PlayerController.onKeyDown`
unconditionally captured `ArrowUp/Down/Left/Right` (`preventDefault()` + added to the
movement `keys` set) regardless of what had focus. That was latent but low-impact
before — every existing text input lives inside a full-screen modal where camera
movement doesn't matter. A web browser panel's always-visible, non-modal address bar
made it a real, disruptive bug (typing a URL with arrow-key cursor movement would also
spin/walk the avatar), so `onKeyDown` now early-returns via `isEditableTarget(e.target)`
(`INPUT`/`TEXTAREA`/`contentEditable`) before touching arrow keys at all.

Pointer-event coordination: `WebBrowserManager` sets every panel's `pointer-events` to
`none` for the duration of any canvas-originated mouse/touch-down (restored on
`pointerup`) — without this, a look-drag that started on the canvas and swept over a
panel would get "eaten," since mouse events occurring inside a cross-document iframe
never bubble to the parent window's listeners at all, so `PlayerController`'s
`window`-level `mouseup` would never fire and the drag would appear stuck.

**A floating edit icon for Size/Move/Program**: every mouse action on a panel goes to
the web page itself (left-click follows links, right-click opens the page's own
context menu, scroll scrolls the page) — `ObjectMenu`'s normal canvas-raycast
click-to-open path can never fire for a panel, since the CSS3D layer always sits on
top and consumes the click first, and deliberately intercepting any of those clicks
would break normal browsing. Instead, `createPanel()` also creates a small WebGL
`THREE.Sprite` ("edit" badge, blue pencil glyph on a canvas-drawn texture, visually
distinct from `PlayIcon.js`'s green ▶) floating `EDIT_ICON_MARGIN` feet above the
panel's bounding-box top — same billboard-sprite-hovering-above-the-object pattern as
the play icon, and for the same reason: a WebGL object floating *above* the CSS3D
panel's screen-space rect is never covered by it, so it's reachable by an ordinary
canvas click regardless of what the panel/iframe underneath is doing.

`WebBrowserManager` runs its own click-vs-drag detection for this icon (`downPos`/
`downTime` + the same movement/time thresholds `ObjectMenu` and `PlayIconManager`
each already use independently) on the *same* canvas `pointerdown` / window
`pointerup` pair that also drives the drag-suspend logic below — a genuine click (not
a look-drag) raycasts only against the tracked edit-icon sprites and, on a hit, calls
an `onEditClick(id, clientX, clientY)` callback wired in `main.js` to
`objectMenu.open(...)` (passed in as a closure over `objectMenu`, which is
constructed *after* `WebBrowserManager` — safe because the callback only ever runs on
a later click, well past full construction, same pattern as `menu`'s own button
callbacks referencing `worldStore`).

**Two gotchas found via real click testing (not caught by calling internal methods
directly — see below):**

1. **Competing click-arbitration systems race on the same event.** `ObjectMenu` also
   registers its own independent `pointerdown`/`pointerup` pair on this same
   canvas/window, and is constructed *after* `WebBrowserManager` — so on any click
   that reaches the canvas, `WebBrowserManager`'s `pointerup` listener runs first,
   then `ObjectMenu`'s runs second, in the same event dispatch. A click on the edit
   icon *does* reach the canvas (the icon floats in otherwise-empty screen space
   above the panel), so `ObjectMenu`'s own raycast fires for it too — finds nothing
   there, and calls `close()` right after `WebBrowserManager`'s handler just opened
   the menu, silently undoing it before the user ever sees it. `tryPickEditIcon()`
   calls `e.stopImmediatePropagation()` immediately after a confirmed icon hit
   (before invoking `onEditClick`) specifically to stop `ObjectMenu`'s
   later-registered listener from running at all for that event. It's a narrow,
   conditional call — only on an actual hit — so every other click (ground, other
   objects, misses) reaches `ObjectMenu` exactly as before.
2. **`Sprite.raycast()` depends on `modelViewMatrix`, which three.js only refreshes
   as a side effect of an actual `renderer.render()` call** — repositioning a sprite
   (or moving the camera) via `tick()` alone does *not* update it. A click is an
   async DOM event that can land between animation frames with no render in
   between, so a raycast immediately after a `tick()`-only reposition can silently
   miss a sprite that's visually right under the cursor. Both `tryPickEditIcon()`
   here and `PlayIconManager.tryPick()` now explicitly call
   `camera.updateMatrixWorld()` + `icon.updateMatrixWorld(true)` +
   `icon.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,
   icon.matrixWorld)` for every candidate icon immediately before raycasting,
   rather than relying on an incidentally-recent render to have already done it.

Both of these were invisible to earlier verification that called `tryPickEditIcon()`
directly with a hand-built event object — that bypasses the real
`pointerdown`→`pointerup` pipeline entirely, so neither the competing-listener race
nor the stale-matrix raycast miss can occur in that harness. They only showed up once
tested with real `PointerEvent`s dispatched through the actual DOM (and even then,
dispatching directly on `window` instead of `canvas` produces `event.target ===
window`, not a real hit-tested target — a synthetic-event artifact distinct from
both bugs above, worth remembering if this code needs re-testing this way again.

**Gotcha, and why the bezel is explicitly excluded from `ObjectMenu`'s raycast**: the
first version of this relied *only* on the CSS3D DOM layer occluding clicks from ever
reaching the canvas over a panel — reasonable in principle, but `<iframe>` +
`transform: matrix3d()` hit-testing has known cross-browser inconsistencies (iframes
are commonly promoted to their own compositor layer, and some browsers' hit-testing
for that layer doesn't perfectly track the CSS 3D transform the way painting does).
That gap showed up in practice as ordinary clicks on a panel sometimes still reaching
the canvas and raycasting straight into the bezel mesh underneath, popping the object
menu instead of browsing. The fix isn't a better occlusion trick — it's removing the
dependency on occlusion entirely: `ObjectMenu.tryPick()` filters
`registry.getRootObjects()` down to `obj => !obj.userData.isWebBrowser` (the flag
`createPanel()` already sets on the bezel) before raycasting. A web-browser bezel is
now *never* pickable through the generic path, full stop, regardless of what the DOM
layer does or doesn't intercept — Size/Move/Program for a panel is reachable only
through its edit icon, by construction, not by convention.

**FILTERING THE BEZEL OUT OF THE RAYCAST WAS HALF A FIX, and the other half is that a
panel has to OCCLUDE.** Removing it from the pickable set does not make the ray stop at
it — the ray carries straight on and returns whatever is BEHIND the panel. So a click on
a video's play button that came through the hit-test gap opened Program on the workbench
standing behind the screen, which reads as the panel having opened a menu and is worse
than the bug the filter was added to prevent. The bezel is therefore left IN the pickable
set and rejected *after* the raycast, on `hits[0]` only (`ObjectMenu.isBehindPanel`): a
panel hides what is behind it, so a click on one selects nothing at all. Note the panel's
bottom edge sits on the ground, so a prop the panel is standing on can legitimately be
nearer than that last inch of bezel and still open its own menu — that is correct, not a
leak. Construction pieces are still filtered out *before* the raycast, because a build
piece deliberately does not occlude the world behind it.

### Putting a YouTube video in the world

Build ▸ **YouTube**. There is no way to put a YouTube
video on a mesh: a `THREE.VideoTexture` needs a `<video>` element it can read pixels out
of, YouTube serves no direct file, and a canvas that has drawn a cross-origin frame is
tainted so readback throws. The browser panel already in the app *is* the answer — a real
`<iframe>` positioned by `CSS3DRenderer`, interactive because it is still DOM.

**The whole feature is one URL rewrite** (`src/WebUrl.js`), and it exists because
`youtube.com/watch` sends `X-Frame-Options` and will not frame at all. A blocked frame is
undetectable from the parent page — `contentDocument` throws for *any* cross-origin frame,
blocked or not — so a student who pastes the link out of their address bar gets a blank
rectangle and no explanation. Only `/embed/` frames. `youtubeEmbedUrl()` accepts every form
(`watch?v=`, `youtu.be`, `shorts`, `live`, `playlist`, an already-correct `embed`), carries
`t=`/`start=` across as seconds, and returns **null** rather than a guess for a channel, a
search or a non-YouTube address — the menu action toasts that instead of placing a dead
panel. `normalizeBrowserUrl()` wraps it for the panel's own address bar, so a watch link
pasted *there* is rewritten too.

Four things that were wrong and are worth keeping:

- **`referrerpolicy="no-referrer"` BREAKS YouTube outright.** The player checks the
  referrer against the video's embedding permissions and answers a request carrying none
  with "Error 153 — Video player configuration error", rendered in YouTube's own dark
  chrome, which looks exactly like a broken app rather than a policy answer. It is
  `origin` now: scheme and host, never the path, so which page a student is on still does
  not leave the machine and it is stricter than the browser's own default.
- **A framed player is inert without `allow` and `allowfullscreen`.** Autoplay and
  encrypted-media are what let it start and play protected streams; the fullscreen button
  is present and does nothing without the attribute. Camera, microphone, geolocation and
  clipboard-write are deliberately NOT granted — they would go to every site a student
  ever types in, not just to the video.
- **The placement spiral counted `registry.count`.** `SPAWN_SPACING·√n` exceeds
  `SPAWN_DISTANCE` for any populated world, so on Da Vinci's Studio (59 records) a fresh
  panel landed 51ft away *behind* the student: the toast said "placed" and there was
  nothing in front of them. It counts live panels now — the same correction
  `placePrimitive()` already carries, and the same trap the units section predicts.
- **The embed is `https:` inside an `http:` page, which is allowed.** That is the opposite
  direction from `WEB_BROWSER_DEFAULT_URL`'s mixed-content problem, so this works today
  and keeps working if the domain ever gets a certificate.

`UrlPrompt.js` asks for the link — a one-field modal rather than `window.prompt()`, which
blocks the page and stops the animate loop dead, and which has nowhere to put the sentence
explaining which kind of link works. Its Esc listener is **capture-phase on window** so it
closes the box rather than reaching `VRView`'s Esc. The VR row is `leavesVR: true`, since a
text box to paste into is exactly what a headset cannot show.

### VR: WebXR when there's a headset, fullscreen side-by-side when there isn't

Look ▸ **VR** (`VRView.js`) has two paths behind one button, picked at
click time by `navigator.xr.isSessionSupported('immersive-vr')`:

- **`'xr'`** — a real immersive session. The headset does its own per-eye projection,
  lens distortion and 6DoF tracking. This is the path a Quest browsing to the page takes.
- **`'stereo'`** — `StereoEffect` side-by-side in fullscreen, plus hand-rolled
  `deviceorientation` head-look. This is what a phone in a Cardboard-style holder needs,
  and it's the only way a student on a plain laptop sees what the stereo view is at all.

**ArrayCamera was considered and is deliberately not used directly**: `WebXRManager`
already builds and drives one internally for the XR path, so hand-rolling it would mean
reimplementing the pose plumbing that `renderer.xr` gives for free — and it would do
nothing for the phone case.

**Neither path touches `PlayerController` or the app camera.** Both drive a *separate*
camera that reads the player's state each frame:

- XR uses a `dolly` Group with its own `xrCamera` child. `WebXRManager` overwrites the
  transform of whatever camera it's handed (`updateUserCamera`), so handing it the real
  camera would fight `PlayerController` for control every frame. Instead the dolly is
  positioned from `camera.position` and `player.yaw`, and the headset pose is applied
  on top — walking with the arrow keys and leaning in the room both work, and neither
  knows about the other. The dolly sits at the player's **feet** (`y - EYE_HEIGHT`)
  because `local-floor` measures head height from the floor.
- Stereo uses a proxy `viewCamera`, for the same reason: `PlayerController` owns
  `camera.rotation` and overwrites anything written there on its next `update()`.

**The units trap, and it is a big one.** One world unit here is a **foot**; WebXR
reference spaces and `THREE.StereoCamera` both work in **metres**. So:

- `dolly.scale` is `3.280839895`. `WebXRManager` computes the eye transform as
  `dolly.matrixWorld × pose`, so scaling the dolly is what converts the pose's metres to
  feet. Without it a 1.7m-tall person is 1.7ft tall and the world renders 3.28×
  oversized around them.
- `setEyeSeparation` is `0.064 × 3.28 = 0.21`, not `StereoCamera`'s default `0.064`,
  which in feet is two thirds of an *inch* between the eyes. Measured against the real
  projection matrices, the correction takes the near-to-infinity parallax range from
  ~11px to ~36px per eye — the difference between a flat picture and actual depth.

Three smaller things worth keeping:

- **`main.js` uses `renderer.setAnimationLoop(animate)`, not `requestAnimationFrame`.**
  Inside an XR session frames have to come from the device's loop with that frame's pose
  attached; `setAnimationLoop` swaps the two over and is plain rAF otherwise.
- **`StereoEffect.render()` leaves the viewport and scissor set to the right-eye half
  and never restores them.** `VRView.exit()` resets both explicitly — without it the flat
  view comes back squeezed into the right-hand side of the canvas.
- **`body.vr-active` hides every DOM overlay** (`#css3d-layer`, `#menu`, `#touch-nav`,
  `#object-menu`). The web browser panels matter most: CSS3D draws real DOM over the
  canvas as ONE flat image, so in a split view it would straddle both eyes at once.
  Toasts stay, moved to the top — they're how "press Esc to come back" is delivered.
  `#menu` stays hidden too, and `VRMenu`'s in-scene panel replaces it (below) — the DOM
  menu is not merely inconvenient in VR, it is unrenderable.

Exit is reachable three ways and they all converge on the same cleanup: the menu button
(now labelled *Exit VR Headset View*), `Esc`, and the headset's own menu button, which
fires the session's `end` event without going through the menu at all — hence
`onNotice({type:'exited'})` calling back into `menu.setVRActive(false)`.

**The menu inside VR is a 3D object, and it has to be** (`VRMenu.js`). Un-hiding `#menu`
achieves nothing: in an `immersive-vr` session the headset displays only what the WebGL
renderer draws into the XR framebuffer, and HTML is never composited into it (WebXR's
`dom-overlay` exists but is specified for immersive-**AR** on handheld devices). In the
stereo path the DOM *is* visible — drawn ONCE, flat, straddling both eye halves, which in
a Cardboard holder is doubled and unfocusable. One panel in the scene fixes both at once,
because the headset projects it per-eye and `StereoEffect` draws it twice with correct
parallax for free.

`main.js` extracts every menu action into one `menuActions` object keyed by the row ids
`VRMenu` emits, so the DOM menu and the in-scene panel run literally the same code.
Rows that need a file picker, a 2D modal or a CSS3D panel (Import / Draw / Web Browser /
Save World / Load World File) are marked `leavesVR` and drop out of VR before running —
a real answer, where a greyed-out button is not. Everything else (all seven worlds,
Light Orb, Clear World, Exit) runs without leaving the headset.

Five things this got wrong first, four of them only visible once actually driven:

- **`rotation.y` must be the bearing FROM the player TO the panel, with no half turn.**
  Adding `Math.PI` — the instinctive "turn it round to face me" — aims the face directly
  away, and with a `FrontSide` material the panel then renders as *nothing at all*:
  present, correctly placed, in the scene, and completely invisible.
- **A body-locked panel welded to `player.yaw` can never be reached by gaze.** On
  anything without head tracking the view direction *is* the yaw, so a panel held at a
  fixed offset from it sits permanently beside the crosshair. Hence `FOLLOW_DEAD_ANGLE`:
  the panel only starts following after ~31° of turn, which is what lets a student look
  at it while it stays still.
- **The header is pinned to the horizon, and the offset must stay smaller than half the
  header's own height.** Pinning the panel's *top edge* left the collapsed tab ~10° up;
  even a 0.25ft lift missed, because a 0.32ft tab at 4.6ft only spans ±2° while that lift
  is 3.1°. The header is deliberately chunky for the same reason — it is the one target a
  student must find before anything else is reachable.
- **A resized canvas needs a NEW `CanvasTexture`, not `needsUpdate` on the old one.**
  three allocates immutable GPU storage at first upload, so a re-upload at a different
  size is silently dropped and the panel keeps showing the previous drawing stretched
  over the new quad — which looks exactly like the menu having failed to open.
- **VR offsets have to be far smaller than the flat UI's.** Split side-by-side, each eye
  gets roughly 32° either side of centre, so the flat menu's "up in the corner" placement
  (~24° left, ~18° up) put the panel off the edge of the frame entirely.

**Eye height is 5ft in every mode, and in a headset that takes calibration.** Flat and
stereo both put the camera at `EYE_HEIGHT` because both read `PlayerController`'s camera
directly. XR cannot: the dolly sits on the floor and `local-floor` adds the WEARER's real
head height on top, so a tall adult stood at 5.9ft, a seated student at 3.9ft, and — since
`local-floor` is only an *optional* session feature — a runtime that declines it measures
from wherever the headset was at session start, which on a desk puts the eyes at ground
level with the world towering overhead. Every size in these worlds is calibrated against a
5ft person ("the T. rex's hip is taller than a grown-up" is only true from 5ft), so
`calibrateEyeHeight()` measures the head's height above the dolly and sinks or lifts the
dolly by the difference.

It is a **constant offset measured once**, not a per-frame clamp. Clamping would also
cancel out ducking, leaning and crouching — the very things a headset is for. Calibrating
maps the wearer's standing height to 5ft and lets every movement away from standing come
through at full size. The measurement is the *tallest* sample from the first ~60 frames,
because a wearer settles into position rather than out of it (the first frames catch them
still lifting the headset on), and because taking the max makes a stray low reading
harmless — including the zero-valued first frame before any pose exists.

**Two teardown races that only exist because the animate loop never stops.** `exit()`
awaits `session.end()` and `exitFullscreen()`, and `render()` keeps being called straight
through both — so `this.mode` is cleared FIRST, before any await, rather than last.
Separately, `updateMenu()` can itself *end the session* (a dwell or trigger landing on
Exit runs `exit()` synchronously as far as its first await), so both render branches
re-read `this.mode` immediately after calling it and return `false` to hand that frame
back to `main.js` for the flat view.

**Gaze-dwell is gated on there being no `tracked-pointer` input source.** With
controllers in hand, letting the panel also fire on a timer wherever the student happened
to be *looking* would select things they never chose. The trigger arbitrates the other
way: `onSelectStart()` gives the menu first refusal, and only starts a look-drag if the
ray missed — otherwise pressing a menu item would also start swinging the world around.

**Testing gotcha:** a three.js XR controller has `matrixAutoUpdate = false` (the pose is
written straight into `.matrix`), so posing one by hand for a test needs
`.matrix.compose(...)` — setting `.position`/`.quaternion` alone does nothing and the
ray silently misses. The real pose path is unaffected: `WebXRManager` decomposes into
`.position`/`.quaternion` itself, which is why `controllerYaw()` can read `.quaternion`.

**Controllers: trigger-drag to turn, thumbstick to walk.** Both controllers are parented
to the **dolly**, not to the scene — `WebXRManager` writes the raw pose into each one's
local matrix, so a controller under the dolly is carried along as the player walks and
turns for free, and its local transform stays in metres for the dolly's scale to
convert (the ray line each one carries is therefore authored 1 unit long, ≈3.3ft in the
world). Neither input touches the camera: the trigger drag writes `player.yaw` and the
thumbstick calls `player.setAnalogMove(forward, strafe)`, so terrain following and the
world-bound clamp keep applying, and the arrow keys keep working at the same time.

- **Read the controller's yaw in the DOLLY's frame, never in world space.** `player.yaw`
  rotates the dolly, and the controller is a child of it — so a world-space yaw contains
  the player's own yaw, and feeding its delta back into `player.yaw` is a positive
  feedback loop that spins the world up like a flywheel the moment the trigger is held.
  `controller.quaternion` is local, which is exactly the measurement that can't do this.
- **Only yaw is applied.** Pitching the rig from a controller tilts the horizon under
  someone wearing a headset, which is a well-known way to make them ill — and looking up
  and down is what the headset's own tracking already does. This is deliberate, not an
  omission: `render()`'s dolly only ever takes `rotation.y`.
- **The yaw delta has to be wrapped to ±π.** Swinging across the ±180° seam otherwise
  reads as a 350° flick the other way.
- **`three` decomposes the pose into `targetRay.rotation` (an Euler), not the
  quaternion** — that works only because `Euler` also has `setFromRotationMatrix` and
  its `onChange` syncs `Object3D.quaternion`. Reading `.quaternion` is safe; assuming
  the Euler's *order* is not, so `controllerYaw()` extracts through a `'YXZ'` Euler of
  its own.
- **Sticks are read from `session.inputSources` every frame, not cached on connect.** A
  controller can wake, sleep or change hands mid-session.
- **xr-standard puts the touchpad on axes 0/1 and the thumbstick on axes 2/3**, and a
  controller may report either or both — whichever pair is actually deflected wins, so
  older touchpad-only hardware still walks.
- **A deadzone is not optional, and it has to rescale from its own edge.** Sticks rest
  slightly off centre and drift as they wear, so a raw reading is never reliably zero;
  returning the raw value past the threshold makes a barely-nudged stick jump straight
  to a fifth of full walking speed.
- **`releaseControllers()` runs on both exit paths** (`exit()` and the session's own
  `end` event). Leaving VR with a stick held or a trigger down otherwise strands the
  player walking forever in the flat view, where nothing is feeding those values any
  more.

### Touch input is fully decoupled from PlayerController

**TWO CONTROLS, CHOSEN BY THE DEVICE** (2026-12-26). `body[data-nav='touch']` gets a round thumb pad at the lower
right (forward, back and the two turns, sliding between them without lifting) and a look up / down control at the
lower left; `data-nav='keys'` gets four small drawn arrow keys that light up with the real ones. The browser's
`(pointer: coarse)` answer decides, and it is asked again when a convertible Chromebook is folded. **`--nav-pad` and `--nav-top` in `menu.css` say how much room they take**, and the micro:bit
button, HiFi's chip, toasts and the Done chips all sit clear by them: anything new in a bottom corner must too. The
micro:bit button used to sit ON the arrow pad.

`TouchNav.js` drives walking and turning without touching `PlayerController`'s movement — it dispatches synthetic
`KeyboardEvent('keydown'/'keyup', { code: 'Arrow...', key: 'Arrow...' })` on `window` (**`key` too: a Stages game
standing in the world reads it, so without it the pad could not steer one**), identical to
what a physical keyboard produces, which `PlayerController`'s existing listeners pick
up unmodified. **Gotcha**: `Element.setPointerCapture()` throws `NotFoundError` for
any pointerId the browser doesn't consider "active" (reliably happens with
programmatic multi-touch) — it's wrapped in try/catch so a capture failure can never
block the key dispatch; `pointerleave` is the release fallback for when capture isn't
available.

**Look, though, is `PlayerController`'s own job, and it is Pointer Events — not mouse
events.** A browser only synthesises compatibility mouse events for a *tap*; a drag
produces `pointermove`/`touchmove` and nothing else. So a `mousemove`-based look
simply did not exist on a phone or tablet, and touch users could only turn with the
D-pad. `PlayerController` now listens for `pointerdown`/`pointermove`/`pointerup`/
`pointercancel`, which covers mouse, finger and stylus in one handler set (and matches
how every other custom drag in this codebase is built). Four things it depends on:

- **`#scene` sets `touch-action: none`.** Left on `auto`, the browser claims the
  gesture as a pan/zoom a few pixels in and fires `pointercancel` — the look starts and
  then dies mid-drag, which is a far more confusing failure than not working at all.
- **The active look pointer is held by *id*, not as a boolean.** A second finger
  landing (on the D-pad, or a pinch) must not hijack the look another finger started,
  and must not end it on its own `pointerup` — which a `dragging = true/false` flag
  cannot express. Walking with one thumb while looking with the other is the whole
  point of doing this on a tablet.
- **`pointercancel` is bound to the same handler as `pointerup`.** The browser takes a
  touch away without a `pointerup` (a system gesture, an incoming call), and a look
  left attached to a finger that no longer exists then follows the next unrelated
  `pointermove`.
- **Touch gets its own, larger `TOUCH_LOOK_SENSITIVITY`.** A handset screen is a few
  hundred pixels wide where a mouse has a whole desktop display, so at the mouse's
  radians-per-pixel a full swipe turns the view by well under 45°.

Click-vs-drag arbitration elsewhere (`ObjectMenu`, `PlayIconManager`,
`WebBrowserManager`) needed no changes and must not grow any: each already runs its own
movement/time threshold over this same pointer stream, so a tap still opens an object's
menu and a drag across that same object looks around instead.

### Balloon inflation is a custom heightfield sampled from the actual painting

`DrawTool` is a real multi-stroke paint canvas (adjustable brush size, multiple
colors, strokes accumulate — nothing clears until the user hits Clear).
`BalloonInflator.inflateFromCanvas(canvas)` rasterizes the *painted pixels*
(alpha > threshold within the tight bounding box of paint) onto a grid — deliberately
not `THREE.ShapeGeometry`, whose ear-clipping triangulation only ever uses a polygon's
own boundary points as vertices (no interior samples), and not a point-in-polygon test
against a single closed outline either, since a real painting is rarely one clean
closed stroke. A multi-source BFS from every grid cell touching unpainted space (the
"rim") gives each inside cell its grid-step distance inward, driving both the puffy
sqrt-falloff height (rim = 0, same front/back-meet-at-zero trick as before, so no
separate stitching pass) and generalizing for free to concave blobs / multiple
disconnected strokes. The mesh is UV-mapped and textured with a `CanvasTexture`
cropped to that bounding box — via `MeshStandardMaterial.map`, not a flat `color` —
which is *why* multiple brush colors actually show up on the result.

**Gotcha (found via testing, easy to reintroduce)**: the grid-quad triangle winding
must be `(a, d, b)` / `(b, d, e)`, not the more "obvious" `(a, b, d)` / `(b, e, d)` —
the latter is clockwise as seen from +Z given this code's axis mapping (`x` from the
column index, `y` = `-`row index), so `computeVertexNormals()` produces normals
pointing *away* from the camera. `side: THREE.DoubleSide` still renders it (nothing
gets culled), but `MeshStandardMaterial` lights it as if it were facing away —
reads as an almost-black surface, not a missing/invisible one. If the balloon ever
renders dark again, check this first: print the position/normal at the max-Z (peak)
vertex and confirm the normal is `~[0,0,1]`, not `[0,0,-1]`.

Persistence: balloon records store the painted canvas as a PNG in `files` (same shape
as image/gif records) rather than points+color — `WorldStore` rehydration decodes it
back to a canvas and calls `inflateFromCanvas()` again, so the mesh (and its winding
gotcha above) is always regenerated fresh, never stored as geometry.

### UI stacking: toasts must outrank every modal

`#toast-host` is `z-index: 50` — deliberately higher than every overlay in the app
(`#css3d-layer`=5, the bar=12, touch-nav=15, the Help and Clear cards=45, Draw=30, object-menu=25, Program=35/36, drag
ghost=40). `#css3d-layer` sits just above the plain canvas but below all of the app's
own UI chrome, so a web browser panel's projected screen position can never cover the
Menu/toast/an open modal. Several flows show an error
toast *without* closing the modal that triggered it (e.g. `DrawTool.finish()`'s "paint
a bigger shape first" when the canvas is empty) — if a toast's z-index ever drops
below a modal's again, that toast silently renders behind the modal's background and
the user never sees why their action failed. `ObjectMenu.positionAt()` also clamps its
on-screen position synchronously (not via a deferred `requestAnimationFrame`) for the
same class of reason: the panel is already laid out by the time it runs, so measuring
a frame later just adds a visible jump when opening near a screen edge.

### The Social Media Studio (`?studio`), and a video that is RENDERED, not recorded

`src/studio/` (Studio, StudioScripts, StudioOverlay, StudioAudio, Mp4Muxer, studio.css) +
`tools/studio-render.mjs`. Open the app with `?studio` (`npm run dev`, then
`localhost:5173/?studio`) and it boots a film set instead of a student's world: pick a
template (Showcase / World Tour / Build It / Code It / Spotlight), a length (15/30/45/60s),
a shape (9:16 Reel, 4:5 feed, 1:1, 16:9), the worlds, the words and the sound; Preview plays
it live and Export writes an MP4 -- or **All platforms** writes the Reel, the 4:5 and the
square in one go, each with Instagram / Facebook / LinkedIn captions to paste.

**It is the whole app with a director on the camera**, which is the point: the worlds, the
build pieces, the block runner, the JavaScript runtime and the marker are the real ones, so
a video cannot show anything the app cannot do. It drives the camera through `Cinema.take()`
with an empty rig (blend forced to 1), like every other camera feature.

**THREE DECISIONS CARRY IT.**

1. **EXPORT RENDERS FRAME BY FRAME ON A VIRTUAL CLOCK.** It stops the animation loop, pins
   `performance.now()` to its own clock (every glide, wait, program tick and speech bubble
   reads it), and calls `frame(1/60)` itself, encoding every second frame at 30fps with
   WebCodecs (H.264 High@4.0, AAC 160k) into `Mp4Muxer`. So a world that takes a second to
   build costs no frames, a slow machine makes a slower export rather than a juddery one, and
   the result is identical every time. Measured on the development Mac: a 30s 1080x1920
   Showcase renders in 7-11s. `delete performance.now` in a `finally` restores the native
   method -- an export that throws must not leave the app on a frozen clock.
2. **EVERYTHING IN THE VIDEO IS ON ONE 2D CANVAS.** The renderer draws at the video's own
   size into the (hidden, off-screen) `#scene` canvas; `afterRender()` copies it onto a 2D
   canvas in the same task (PhotoMode's drawing-buffer rule) and draws the captions, program
   card and end card over it. That canvas is both the stage preview and the encoder's input,
   so the preview IS the video. DOM can never be in a frame -- which is why the studio
   **filters `web-browser` records and their `browser-kiosk` out of every world it loads**: a
   CSS3D panel would be a blank dark rectangle in the video.
3. **NOTHING IS SAVED.** `WorldStore.persistent = false` (set by main.js before anything
   loads) turns saveObject/clearAll/deleteObject into no-ops. `loadFromRecords` wipes and
   re-persists IndexedDB, so without it a studio session filming six worlds would replace
   the browser's own saved world with the last one filmed.

**WHY NOT MediaRecorder, measured rather than assumed** (Chrome 156): it records MP4 now,
but **fragmented**, with an `mvhd` duration of 0 -- a phone's picker shows 0:00 -- and after a
`pause()`/`resume()` its AAC sample durations come out compressed (81 frames of 1024
samples written as 442 units each), so the audio plays squeezed. Worse, a live
`AudioContext` that was `suspend()`ed stopped feeding the MediaStreamDestination 0.4s after
`resume()`. `Mp4Muxer` writes a plain progressive file instead -- faststart, one sample per
chunk, AAC durations fixed at 1024 by definition -- and `avconvert` (AVFoundation, what
iPhone Photos uses) decodes every frame and sample of its output.

**THE SOUNDTRACK IS SYNTHESISED AND RENDERED OFFLINE**, before the first frame
(`StudioAudio.renderSoundtrack`, an `OfflineAudioContext`): four generative music styles,
ten ambience beds (auto-matched to each world's theme -- crickets in a night world, a
heartbeat in Fantastic Voyage, the Apollo Quindar beep on the Moon), and sound effects on
the action. Nothing is a recording, so there is nothing to license; a user's own track can
be dropped in and is looped and faded to fit. Every random choice is seeded, so one plan
gives one mix and the three formats of a pack share it. Because the mix exists before the
frames, **sound-effect cues are fixed at plan time** from the same timeline functions the
beats animate with (`buildTimeline`, `codeTimeline`) -- a pop is scheduled before the shape
it belongs to exists. Beat boundaries are snapped to the music's beat grid, so cuts land on
the beat and the button chord lands on the end card. Peak-normalised to -1 dBFS; a 30s mix
measures a steady -17 dB RMS.

**Preview's clock IS the audio player's position**, so picture and sound cannot drift; when
a beat needs a different world the source is STOPPED and later restarted at the same offset
(never `suspend()` -- see above) while the last frame holds on screen.

**A beat is data plus setup/update/pose/draw/teardown** (`StudioScripts.js` explains the
order). Heroes are found by `PROP_BUILDERS` key (`STUDIO_WORLDS`), never by coordinates, and
every caption fact is one this file supports -- captions that go out to strangers are the last
place to invent a number. Things the camera code learned, each by looking at frames:

- **FIT TO WHAT IS SEEN FROM THE BEARING, NOT TO A BOUNDING SPHERE**, and on a tall frame let
  a wide hero run off both sides. Fitted edge to edge, a T. rex in a Reel put the camera 130ft
  back, through a forest, where it was a speck behind trees.
- **A SHOT MUST BE ABLE TO SEE ITS HERO**: five samples along the move, at least three of
  five sight lines clear at each, the camera not standing inside anything, and the OPENING
  frame clear outright (it is the thumbnail). "Inside" is measured against boxes of OPAQUE
  meshes only, skipping anything over 60ft wide (streets, paths) or under 4ft tall (chairs,
  flower beds): `wonder-sparkles`' box covers the whole tea party and rejected every camera
  near the Mad Hatter. Foreground near the lens is usually GOOD (a teapot in the corner is
  the tea party), so the lens check only objects to anything within 4ft and to a board,
  placard or sign within 12 -- the back of a board is a black slab. Failing all that, the
  world's own arrival frame, which every layout is composed around.
- **CHECK A FOLLOW CAMERA AT THE WIDEST IT WILL PULL BACK TO.** The rocket's spiral camera
  was checked only where it started; as the spiral climbed it backed into My World's tutorial
  board and rendered over a second of solid black. `clearBearing` tests every radius and
  height the move will use, then takes the clear bearing with the emptiest background.
- **DON'T BUILD DOWN THE SPAWN'S SIGHTLINE.** It ends at whatever the world put there -- in My
  World, the welcome board, so the first rocket was built in front of a wall of text.
  `siteFor` scores four spots round the spawn from eight sides by a fan of rays across the
  frame (`clutterBehind`) and builds facing the emptiest view.
- **A card takes part of the frame, so the subject is framed into what is left**:
  `setViewOffset` holds it at `L.subject` and the fit uses `L.span`. Each format's SAFE box
  is what the platform's own UI leaves alone (a Reel loses ~12% at the top to "Reels", ~22%
  at the bottom to the caption and the right edge to the buttons), and the corner wordmark
  sits INSIDE it with everything else stepped below (`L.top`).
- **THE BUILD GIZMO IN A VIDEO IS DRAWN, NOT DRIVEN**: the same colours as BuildGizmo, fitted
  round the piece being worked on, over real `createShapeMesh` pieces; "Render it into one
  model" registers them as an ordinary `built-model`, which the code beat then programs with
  the real runner.

**`tools/studio-render.mjs`** is the same studio with nobody at the keyboard: it writes the
options into the studio's localStorage, opens `?studio` in headless Chrome (GPU via
ANGLE/Metal, as book/tools does), calls `window.__studio.exportFormats()`, and saves each MP4
plus a `.captions.txt` into `studio-output/` (gitignored). It borrows the book's
`playwright-core` rather than making the app depend on it.

#### The Pop-Up World template (`--template popup`)

`StudioPopUp.js`, per the Pop-Up World plan: the Mission Control example stands in My World through the
real `rehydrateOne` and `placePopUpModels()`, the drawn Stages editor shows its real Button script, and the
real click on LAUNCH counts down on the stage, whose `broadcast "launch"` crosses the bridge and lifts the
real Saturn V. Needs `node tools/studio-stages-prep.mjs` (writes the project and `scripts.json`'s
`popupButton`). **My World now arrives with an intro stage of its own**, which stood in front of the stage
and hid the LAUNCH button until the template removed it; the `stages` template never met it.

#### The Monthly Stats template (`--template stats`)

Per Rich (2026-12-20): two headline numbers that count up with confetti, and between them a
colourful robot (`RECIPES.funbot`) built and programmed in the chosen world. The numbers are
words (`--stat1`, `--stat1Label`, `--stat2`, `--stat2Label`, `--chip`), never computed, so each
month's video needs that month's figures from the admin hub. `STATS_SITES` picks the build spot by
hand for what is behind it, unlike `siteFor`'s emptiest view: in the Park, the wildflower lawn with
the blossom trees behind. Things it hit:

- **A good camera angle at one shape can be blocked at another**, because wide frames stand
  further back. The Park's spot is clear from due east only close in (the Reel); at 25ft the
  ball field's backstop is in the way, so the other three shapes film from the south-east.
- **A `say` bubble outlives its shot** and floats into whatever is drawn next; the second number
  removes it (`S.speechBubbles`).
- On wide frames the number goes on the left and the robot on the right, as the code card does.

#### The Model Museum template, and making a video for a new request

**The steps for any marketing video are in `.claude/skills/edusim-marketing-video/SKILL.md`**, per
Rich. A new museum is one entry in `src/studio/StudioCollections.js`, held to the catalogue's own
cards by `tools/check-studio-collections.mjs`. `tools/studio-check-video.mjs` makes a contact sheet
and a loudness report with no ffmpeg (this machine has none). `StudioMuseum.js` is the template: cubes
stretched into a hall, a search, Place, the hammer, more exhibits, an Info Sign, a walk through, and
a real starter program as the finale. The panels are drawn but read the real `MODELS` and
`searchModels()`, so a search on screen returns what a viewer's search returns.

**`discovery` is the only style that follows the picture.** The other four loop four bars with one
intro bar. It takes `plan.energy` (a level from 0 to 3 per beat) and carries a written eight-bar
tune. The template's beats are in half bars, so the walk-through lands on the chorus. A style's cuts
snap to its own bar lines, which is why `buildPlan` has a `gridBeats`.

**`--samples <file>` cuts a supplied recording into bars and re-arranges it to `plan.energy`**
(`StudioSampler.js`), where `--music-file` plays one straight through. It assumes a steady pulse and no
voice, and prints a `pulse` figure: under about 0.2 means no tempo was really found. It has only been
tested on this app's own score, where it found 112.0 BPM with a `pulse` of 0.45. **A supplied recording is the one thing
here that is not generated**, so its rights are on whoever supplies it, and the panel says so.

Things it hit, by looking at frames:

- **Point the hall's door at the sun.** With the door facing away, the arrival, the sign and the front
  of every exhibit were all in shade. The default theme's sun is at +X +Z, so the right wall still
  shades its third of the floor, which is what the Light Orbs along it are for. An orb against a wall
  reads as a lamp, and out in the open against the sky it reads as a floating ball.
- **A tour camera has to search for a clear spot.** One that assumed the aisle was clear drifted into the
  Archimedes screw's water while filming the telescope beside it, and rendered a second of solid blue.
  `clearOrbit` tests the whole move against every other exhibit's box.
- **Fit the opening frame to the sign's width.** On a Reel the first pass opened on "IENCE HISTORY MUSEU",
  and that frame is the thumbnail.
- **A wide shot cannot simply stand further back on a tall frame.** Past about 150ft the fog washes it
  out, so a Reel crops the hall instead.
- **A camera that stays low while something lifts off films its underside**, which is black here. It
  climbs at 0.72 of the rise, so the shot stays on the side of the craft.
- **`rotate` and lifts in a program are fast.** `liftOff` climbs about 15ft a second, so the press comes
  early in its beat or the craft is gone before anyone has seen it.

Fonts (Fredoka, Gluten, Nunito, JetBrains Mono) are fetched from Google Fonts at studio
start only -- the brand's own faces, since the video is brand material -- with a 5s timeout
to system fonts. Settings live in localStorage `edusim-studio`, per machine, never in a
world.

### Build detail on the stats page

`worlds/stats.php` opens each day's Built figure into which world, which kind of object and
which program. `src/BuildStats.js` reports it and `build_counts` in `lib/stats.php` holds it.

**ONLY NAMES OFF A FIXED LIST CAN BE STORED, and the privacy page and the IT brief both say so.**
A program is sent as its shape (`forever(rotate),say`, or `js:rotate,say`), never its numbers,
text or source. The server checks every value against `lib/stats-vocab.php` and stores `other`
for anything else, so a modified client cannot put a student's words in the table either. Do not
add a free-text field to this path: "student work never reaches us" depends on it.

`lib/stats-vocab.php` is generated: run `node tools/build-stats-vocab.mjs` after adding a world,
prop or block (a new name counts as `other` until then, with no count lost), and
`node tools/check-build-stats.mjs` after touching the signature code. A count is one per
(world, object, program) per app session, the `built` rule. Copies made by a `duplicate` block
are not counted, and neither HiFi nor `?studio` calls `enableBuildStats()`, so neither reports.

### Build/tooling notes

- `vite.config.js`'s `optimizeDeps.include` must list `three` alongside the specific
  `three/examples/jsm/loaders/*.js`, `renderers/*.js` and `utils/*.js` paths in use —
  omitting this produces a "multiple instances of three.js" runtime warning, because
  Vite's dev-time pre-bundling otherwise treats the deep-imported files as a separate
  module graph from the bare `three` import. `CSS3DRenderer.js` was added here when the
  web browser panel was built, `BufferGeometryUtils.js` when the preset worlds started
  merging geometry, and `effects/StereoEffect.js` for the VR view.
- Vite only serves `public/` verbatim over HTTP. Anything that needs to be
  `fetch()`-able at runtime by a fixed URL (the startup assets) must live under
  `public/`, not the project root.
- `main.js` exposes `window.__debug` (camera, player, renderer, scene, THREE, menu,
  registry, importManager, drawTool, worldStore, objectMenu, touchNav, programManager,
  programEditor, playIconManager, webBrowserManager, vrView, constructionManager,
  primitiveMenu, buildGizmo) gated behind `import.meta.env.DEV`
  and stripped from production builds — useful for console-driven testing during
  development.
