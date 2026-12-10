# Edusim Wonderhalls — agent instructions

**Wonderhalls are the third part of Edusim** (per Rich, 2026-12-09). Edusim is made of three parts:

1. **Edusim Build & Code**: the 3D app (`../src/`, HiFi in `../HiFi/`), with its **World Database** and **Model Database**.
2. **Edusim Stages** (`../Stages/`), with its **Project Database**.
3. **Edusim Wonderhalls** (this folder): large, high-detail, museum-inspired worlds that kids explore for longer and more deeply than a single lesson.

**The guiding idea is "Curiosity first. Everything else follows."** A kid gets curious in a Wonderhall and then acts on
that curiosity everywhere else in Edusim. Each Wonderhall is a **hub**; Build & Code and Stages are its **spokes**.

## The Wonderhalls

Each one is its own app in its own folder, with its own rules. **Before working in one, read that folder's
`CLAUDE.md`, then `notes/Home.md`, `notes/Status.md`, the newest `notes/Sessions/` entry and `plan.md`.** Its rules
override anything general here.

| # | Wonderhall | Folder | Notes |
|---|---|---|---|
| 1 | Natural History Museum | `NaturalHistoryMuseum/` | The framework. One level: rotunda hub, marble floors, high arches, painted ceilings, streamed halls, up to 60 hero exhibits. |
| 2 | Air and Space Museum | `AirandSpaceMuseum/` | Built on the NHM framework (same engine, rotunda, wings, Hazel, pipeline). Framework fixes that would help the NHM go in its `notes/Decisions.md` under "Port back". |

A new Wonderhall starts from the NHM framework the way Air and Space did, gets its own folder, `CLAUDE.md`,
`plan.md` and `notes/` vault, and a row in this table.

**They are NOT the 3D app's code.** The Wonderhalls run on **Babylon.js** (vendored, static files, PHP + SQLite API,
no Node on the server), not on three.js and not through `../src/`. Nothing in the 3D app's `CLAUDE.md` about
`PROP_BUILDERS`, `WorldStore` or record kinds applies inside a Wonderhall, and nothing here should be imported into
`../src/`.

## How a Wonderhall connects (Rich's diagram, 2026-12-09)

| Link | Direction | What it means | State |
|---|---|---|---|
| ~~Models database~~ | — | **Dropped (per Rich, 2026-12-09): Wonderhalls models stay separate from the Model Database.** The diagram's "lighter hero models" arrow is not to be built | Will not be built |
| **Lesson worlds** | Wonderhall → World Database | Doorways from a hall into short, focused lesson worlds | Not built |
| **Edusim Stages** | Stages → Wonderhall | Projects kids make and share become exhibits | Not built |
| **Hazel the Owl** | guides kids | The face of Edusim; the docent in both Wonderhalls (aviator goggles in Air and Space) | Built in both, as each hall's docent |
| **Field-trip mode** | teacher → Wonderhall | A teacher's tour code starts a class on a tour | Built as the 🏫 Class code panel + `teacher.html` in both |
| Inside the hub | | Halls, hero exhibits, coded exhibits, journal, **Kids' Wing** | Halls, heroes, coded exhibits (🧩 Museum Script) and journal are built; **no Kids' Wing yet** |

Things any spoke work has to respect, because they are the other apps' rules:

- **Wonderhalls models stay separate from the Model Database** (per Rich, 2026-12-09). Do not add hero models to
  `../src/models/catalog.js` or convert them into three.js builders; each Wonderhall's heroes live in its own
  `public/assets/` and manifest.
- **Doorways open worlds by id, never by address** (`/app/?world=<id>`, `/hifi/?hifiworld=<id>`, a Stages project by
  `?project=<id>` or `?shared=<id>`). Gallery ids differ between the main and HiFi galleries, so a doorway table is
  keyed by title or slug and checked against the live gallery, like the marketing page's cards.
- **Kids' privacy is the same promise everywhere**: no accounts, no personal information, which `privacy.html` and the
  IT brief state for all of Edusim. Each Wonderhall's `Stage3-Builder-Guide.md` carries its own privacy rules.
- **No museum, agency, airline or manufacturer branding, no copied art, no faces of real people** (each hall's rule 5).

**Hosting is settled**: the Wonderhalls are on the same origin as `/app/` and `/stages/` (edusim3dweb.com), so a
Stages project could hand off through the shared IndexedDB, as `/app/` and `/stages/` already do. **Still open with
Rich before building a spoke**: whether the 🧩 Museum Script panel's allowed-origins list needs Edusim's, and what the
Kids' Wing is.

## The landing page: `site/` → https://edusim3dweb.com/wonderhalls/

Per Rich (2026-12-09). `site/` is a static page (`index.html`, `wonderhalls.css`, `assets/`) in the Edusim home
page's look, and it is what `/wonderhalls/` serves. It features the open museums and the ones coming soon
(Technology History Museum, World Geography Museum).

- **The museums are its subfolders**: `/wonderhalls/natural-history/` and `/wonderhalls/air-and-space/`, each one
  museum's `public/`. Links from the page are RELATIVE (`natural-history/`); links to the rest of Edusim are
  absolute with a trailing slash (`https://edusim3dweb.com/app/`), the home page's rule. Renaming a museum's
  folder breaks the page's links, its teacher links and every shared museum link.
- **The logo is Hazel plus the wordmark** (per Rich). `assets/hazel.svg` is drawn from her 3D model's own colours
  (`learn/docent/model.js`); `assets/favicon.svg` is the same drawing cropped to her head and is also the nav mark.
  The word "Wonderhalls" is TEXT in Gluten with a violet ramp (Edusim's own wordmark is amber), so the h1 stays
  readable, searchable and scalable.
- **`wonderhalls.css` COPIES Edusim's tokens** from `../docs/styles.css` rather than linking them (the
  `research.css` rule). The hall chips and the nav's seam use each hall's colour from its museum's `js/layout.js`.
- **Pictures** are real frames from the museums, canvas only: `assets/shots/*.jpg` (1600x1000) and
  `assets/shots/thumbs/` (800px). Retake them when a hall changes; the capture recipe is in the session note.
- **Its link home is `https://edusim3dweb.com/`** (per Rich), as the bold raspberry 🏠 `nav-home` pill and the
  footer's gold `foot-home` link, the same as the other two toolkit front pages (`../docs/build-and-code/`,
  `../docs/edusim-stages/`), which link here.
- The page loads `/assets/edusim-analytics.js` and `/assets/edusim-feedback.js` like every edusim3dweb.com page.
  The popup may appear on `/wonderhalls/` itself; the museums do not load it, and must not.
- Every fact on the page was checked against the museums' catalogues (`js/catalog.js`, `heroText/`, tours
  data). A treasure named on the page must exist in its museum; keep it that way when either changes.
- **Deployed by `../deploy.sh wonderhalls`** (per Rich, 2026-12-09). It gates on each museum's API tests and
  asset validation, as `pipeline/tools/bundle.sh` does, and stages a copy: `site/` at `/wonderhalls/`, each
  museum's `public/` under it (without `embed-demo.html`), and each museum's `api/` (without `tests/`,
  `dev-router.php` and `data/`) in `/usr/home/richwhite/wonderhalls-api/<natural-history|air-and-space>/`,
  OUTSIDE the docroot. Each museum's `public/api/index.php` shim requires `__DIR__/../../api/...`, which for two
  museums under one folder would be the same `api/`, so the staged shim is rewritten to require that museum's own
  API by its absolute path. The repo's shim is unchanged, so local serving and `bundle.sh` still work. The server's
  `api/data/` (database, `secret.key`, error log) is made there on the first request and is never uploaded or
  deleted by a deploy. `wonderhalls/` is in the site rsync's `--delete` exclude list.

## Repository hygiene

`WonderHalls/` is **not yet tracked** in the Edusim git repo. Before it is: `NaturalHistoryMuseum/pipeline/sources/`
is ~850 MB of raw sources and `AirandSpaceMuseum/dist/` holds a deploy tarball, and neither belongs in git (each
hall's rule 7 keeps raw sources out of `public/` already). Add a `.gitignore` for those first.
