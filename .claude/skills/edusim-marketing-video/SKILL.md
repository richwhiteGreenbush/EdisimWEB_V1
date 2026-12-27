---
name: edusim-marketing-video
description: Make a custom Edusim marketing or how-to video with the Social Media Studio, with an engaging soundtrack, in every social format, with captions. Use for any request to create, film, render or re-cut an Edusim promo, reel, short, explainer or feature video, including a new "build a museum from the Model Database" video.
---

# Making an Edusim marketing video

The studio (`src/studio/`, `?studio` on the app) renders real worlds, models and programs frame by
frame into an MP4. CLAUDE.md's "Social Media Studio" section explains why it works the way it does.
A video cannot show anything the app cannot do, so check that a claim is true before filming it.

## 1. Pin down the brief

Decide these and state them. Ask only if the answer really changes the video.

- **The one thing it shows**, and who it is for (teachers, students, IT).
- **Length.** 15, 30, 45 or 60 seconds. A how-to needs 45 to 60.
- **Shapes.** Default to all four: `reel,portrait,square,landscape`.
- **Sound.** Every video has an engaging soundtrack, per Rich. Never ship one silent or on ambience alone.

## 2. Pick the template

| Request | Template | Set |
|---|---|---|
| Fill a hall from the Model Database | `museum` | a new entry in `StudioCollections.js` |
| Everything Edusim does | `showcase` | `--worlds` |
| A montage of worlds | `tour` | `--worlds` |
| One world from several angles | `spotlight` | `--spotlight` |
| Building from shapes | `build` | `--model`, `--build-world` |
| Blocks, then JavaScript | `code` | `--demo` |
| A Stages project that becomes a 3D world | `stages` | `tools/studio-stages-prep.mjs` first |
| Pop-Up World: a 2D countdown launches a 3D rocket | `popup` | `tools/studio-stages-prep.mjs` first |

**A Wonderhalls video cannot use the studio**: the museums are Babylon.js, not the three.js app. Use the rig in
`WonderHalls/promotionalVideos/make/` (its README), which films both museums on a virtual clock and reuses the
studio's soundtrack and muxer.

Something none of these covers gets a new file of beats, like `StudioMuseum.js`: a beat is data plus
`setup/update/pose/draw/teardown` (top of `StudioScripts.js`), and `buildPlan` gets a branch for it.
Prefer data over a new template.

**A new museum:** add an entry to `COLLECTIONS`, choosing exhibits with `src/models/catalog.js` open,
since `year` and `line` must come from each card. Then run `node tools/check-studio-collections.mjs`.
Keep the tallest exhibit at the far end and big ones where they do not block the aisle.

## 3. Words

- Hook: under eight words, with `*stars*` round the words to turn amber.
- **Every fact comes from a card, a world's notes or CLAUDE.md. Never invent a number** for a caption.
- Derive counts from the data, because static counts drift. A year on a card is safe to quote.
- No price, and "free" stays true. Keep any honesty line a card carries.

## 4. Sound

| Option | Use | Rights |
|---|---|---|
| `--music discovery` | 45 to 60s. Written tune, builds with the picture. | Generated, ours to post |
| `--music upbeat`, `playful`, `wonder`, `chill` | Up to about 30s. They loop four bars. | Generated, ours to post |
| `--samples <file>` | Cut a supplied recording into bars, re-arranged to the video's sections | **On whoever supplied it** |
| `--music-file <file>` | Play a supplied track straight through | **On whoever supplied it** |

- Get a supplied track **as a file from its owner**. Do not rip it from YouTube or any other site.
- Read the printed `samples:` line. A `pulse` under about 0.2 means no beat was found, usually speech or
  free-tempo audio. Do not ship that arrangement.
- A claim that a track is free is not a licence. Note where it came from, and warn that a platform's
  copyright matching can still flag a track.

## 5. Render

```bash
npx vite --port 5199        # skip if it is already running
node tools/studio-render.mjs --template museum --collection science-history --length 60 \
     --formats reel,portrait,square,landscape --music discovery
```

Output goes to `studio-output/` (gitignored), each MP4 with a `.captions.txt`. Other flags: `--hook`,
`--sub`, `--band`, `--tagline`, `--url`, `--cta`, `--small`, `--ambience`, `--no-watermark`, `--out`.
About 15 to 20 seconds of render per format for a 60s video on the development Mac.

## 6. Look at it, in every shape

```bash
node tools/studio-check-video.mjs studio-output/<file>.mp4 --every 2.5 --cols 6 --out /tmp/sheet.jpg
```

Read the sheet. No count catches any of these, and all of them have happened:

- [ ] **Frame 0 works as a thumbnail**, with nothing clipped. Check the Reel specifically.
- [ ] No solid-colour frame, which means the camera is inside something.
- [ ] No overlay on top of another, and none under the platform's own UI.
- [ ] The subject is lit and readable. Fog washes out anything past about 150ft in the default theme.
- [ ] The cursor really lands on what it clicks.
- [ ] Tags are readable for long enough, on the narrow formats too.
- [ ] Use `--from`, `--to` and a small `--every` for fast moments such as the finale.

## 7. Check the sound

The same tool prints loudness per section:

- [ ] Peak near -1 dB, and no silence longer than about half a second before the end.
- [ ] **Quiet sections at least 3 dB under the chorus**, or the arrangement is not going anywhere.

**These numbers cannot say whether it sounds good, and Claude cannot hear it.** Say so when handing
over, and ask a person to listen on phone speakers before posting.

## 8. Deliver

Give the file paths, the captions file, and plainly: what sound it uses and its rights, what was not
checked by ear, and anything on screen simplified. Do not post anything or commit unless asked.

## Add to this skill

When a video teaches something new, add it to CLAUDE.md's "Model Museum" notes or to the checklist above.
