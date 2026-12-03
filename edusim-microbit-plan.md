# Edusim and the BBC micro:bit: plan

micro:bit blocks for **Edusim Stages** and for the **Edusim 3D Worlds app** (and, at no extra cost, HiFi),
so a student can hold a real micro:bit and use it to control what is on the screen, and have the
screen send things back to the board's lights and speaker. The plan also includes **two projects for
each app**.

The hardware it is planned against is the **KEYESTUDIO Micro:bit V2 Go Kit**: one micro:bit V2 (v2.2),
a micro USB cable, an AAA battery holder and a quick-start card. There are **no add-on sensors, motors
or breakout boards**, so every block here uses only what is on the board itself.

**Rules (the same as the Stages plan's):**
- Work on a branch (`microbit`).
- No deploys to the live sites without Rich's say-so.
- Finish each phase with a short summary and wait for approval.
- No accounts and no student data. Nothing the board measures leaves the student's computer.
- Saved worlds and projects that use no micro:bit blocks must behave exactly as before.

---

## Status (2026-12-02): built, phases 0 to 4, on branch `microbit`

Rich approved the plan and its recommendations (A USB first, B sound level in, C flash plus download,
D the category behind Add micro:bit, E its own world). Built: the Edusim Link and its protocol, the shared
`src/microbit/` (hub, USB through `@microbit/microbit-connection` 1.0.3, panel and on-screen micro:bit),
ten blocks in the 3D app and HiFi with text forms at both levels, 25 blocks in Stages (Scratch's names where
Scratch has them), Tilt Catch and Light and Heat Detective in Stages, the micro:bit Lab world with Tilt Rover
and Shake Table, the guide card, the privacy section and the IT brief. CLAUDE.md's micro:bit sections are the
reference now. Departures from the plan:

- **WebUSB, not Web Serial.** The micro:bit Foundation's library does choosing, flashing and serial over one
  WebUSB connection and pauses itself when its tab is hidden, which answered section 4.1's two-tab problem.
- **MicroPython, not MakeCode.** The Link is `main.py` on MicroPython V2 2.0.0-beta.5, the only V2 runtime
  reachable when this was built. A current release should replace it (`--runtime`).
- **Not done:** phase 5 (Bluetooth), any test on a real board or on an i5/i7 Chromebook, HiFi native models for
  the world's props, seeding the world into either gallery, a generated world card in `tools/guide-cards/`.

---

## 1. The idea in one paragraph

**The micro:bit is a controller and a display, and the program stays in Edusim.** The board runs one
fixed program that Edusim provides (the **Edusim Link**, flashed once). It reports what it senses
(buttons, the touch logo, tilt, shake, compass, temperature, light) and does what it is told (show an
icon, scroll text, play a note). The student's code lives in an Edusim project or world and is written
with the same blocks and text as everything else. This is how Scratch's micro:bit extension works, and
it means a student needs no other editor, a world file keeps the whole program, and the same board
works in all three apps with no reflashing.

Programming the board itself (MakeCode, MicroPython) is a different activity and is out of scope. The
guide page links to MakeCode for students who want to go there next.

---

## 2. What the board can do with nothing attached

| On the board (V2) | Use in Edusim | Notes |
|---|---|---|
| Buttons A and B | hats and true/false checks | A+B is reported as its own event |
| Touch logo (V2) | hat and check | |
| Accelerometer | tilt angles, shake, gestures, strength (milli-g) | the main controller |
| Compass (magnetometer) | heading 0 to 359 | needs the board's calibration game once (it starts itself) |
| Temperature | degrees C | measures the chip, so it reads a little warm |
| Light level | 0 to 255, measured by the LED display | |
| Microphone (V2) | **sound level 0 to 255, only if Rich chooses (decision B)** | |
| Speaker (V2) | play a note, play a built-in sound (giggle, happy...) | |
| 5 x 5 LEDs | show an icon, a number, scrolling text, plot a dot | |
| Pins 0, 1, 2 | "when pin touched" (hold GND with the other hand) | works with fingers, no wires |
| Battery holder | lets the board go wireless over Bluetooth (phase 5) | |

---

## 3. What I checked in the code (2026-12-02)

- **Stages has its own block table** (`Stages/src/blocks/defs.js`), nine categories, Scratch 3 opcode
  names, real reporter and boolean slots, and a Text view generated from the table itself. Scratch 3
  already has a micro:bit extension whose opcodes are `microbit_whenButtonPressed`,
  `microbit_isButtonPressed`, `microbit_whenGesture`, `microbit_displaySymbol`, `microbit_displayText`,
  `microbit_displayClear`, `microbit_whenTilted`, `microbit_isTilted`, `microbit_getTiltAngle` and
  `microbit_whenPinConnected`. **Using those names exactly** keeps the Stages rule that a Scratch block
  and an Edusim Stages block of the same name are the same block. Blocks Scratch does not have (the
  logo, the speaker, temperature and so on) take new names with the same `microbit_` prefix.
- **Stages decision E is "no microphone"**: no `loudness` block and no microphone prompt. The board's
  microphone is a separate device and the browser never asks for the computer's microphone, but a
  "sound level" block is still the thing decision E ruled out, so it is decision B below and not
  assumed.
- **The 3D app's blocks** are `src/BlockDefs.js`: four categories (Control, Motion, Look, Math), no
  reporter slots, and numbers carried in variables (`variable: true` params). Hats are marked
  `hat: true`, and `ProgramManager`'s hat filter asks the schema, so a new hat type needs no change
  there. `whenWorld` is the model to copy: an event matched in the same loop `broadcast()` already runs,
  firing on a **crossing**, never on a value.
- **Every block type, param name and option value is persisted** in both apps, so everything in this
  plan is add-only from the first commit.
- **Text coding in the 3D app** (`src/textcode/commands.js`) is the one table of text forms, and
  `tools/check-textcode.mjs` fails if a block has no form at both levels. New blocks need Basic
  Beginner and Basic Pro forms.
- **HiFi runs `src/`'s editor and runner**, so 3D blocks work there with no HiFi work. The connection
  module must use only browser APIs (no renderer), which it would anyway.
- **The Stages runtime is shared with the 3D app** (a `stages-project` record hosts it). A Stages
  project with micro:bit blocks, converted to a 3D world, has to keep working, so the runtime takes the
  board by **injection**, the way HiFi takes `scene`.
- **Stages imports from `src/` only the Model Database, `Mp4Muxer` and the tunes.** Putting the board
  connection in `src/microbit/` adds a fourth import (lazy, like the Model Database). That changes a
  rule written in `Stages/CLAUDE.md`, so it is stated here rather than slipped in.

---

## 4. The design

### 4.1 The connection: USB first, Bluetooth later

| | USB cable (Web Serial / WebUSB) | Bluetooth (Web Bluetooth) |
|---|---|---|
| Classroom of 30 | **the cable is the pairing**: no wrong board | a chooser listing 30 boards by a 5-letter name |
| Setup | plug in, pick "BBC micro:bit" once | board needs the Link hex built with Bluetooth on; pairing |
| Works on ChromeOS Chrome | yes | yes, but Chromebook Bluetooth is the less reliable half |
| Freedom of movement | 32cm cable | full: the kit's battery holder |
| Speed | fast enough at 20 to 50 readings a second | fine at about 10 to 20 a second |

**Recommendation (decision A): USB in phases 1 to 4, Bluetooth in phase 5.** Every block and project works
over the cable. Bluetooth is what the battery holder is for and is worth having (tilt-to-steer is better
untethered), but it is where support questions come from, so it comes after everything else works.

**The micro:bit Foundation's `@microbit/microbit-connection` library** (MIT, TypeScript) does USB flashing,
USB serial and Web Bluetooth in the browser, and is what micro:bit CreateAI runs on. It is still published
as **alpha** releases, and its README and npm page describe different APIs, so phase 0 decides between
(a) depending on it at a pinned version, (b) vendoring the parts we use, or (c) writing a small Web Serial
link ourselves and using the library only for flashing. My expectation is (a) for flashing plus our own
thin serial reader, since the protocol below is ours either way.

**Browser support, stated honestly in the app:** Chrome and Edge on ChromeOS, Windows and Mac. Not Firefox
and not Safari (including iPad), which have none of these APIs. The connect button says so instead of
failing silently.

**One origin, one port.** `/app/`, `/hifi/` and `/stages/` share an origin, so a student who allows the
board once has allowed it for all three (`navigator.serial.getPorts()` reconnects with no prompt). But only
**one page can hold the port open at a time**. If Stages and the 3D app are open in two tabs (which "Edit in
Stages" and "Back to 3D world" make common), the link **releases the port when its tab is hidden** and takes
it back when the tab is shown again. A hidden tab stops `requestAnimationFrame` anyway, so its programs are
paused and lose nothing.

### 4.2 The Edusim Link hex and its protocol

One program on the board, written in MakeCode (TypeScript), source in `microbit/edusim-link/` and the built
`.hex` committed beside it and served from `public/microbit/` (fetched only when a student sets up a board).
When nothing is connected it **scrolls its own 5-letter name**, so a student picking a board over Bluetooth
can see which is theirs.

The protocol is short text lines, so it can be read in a serial monitor and works unchanged over Bluetooth
UART (whose packets are 20 bytes):

```
board → Edusim
  HI edusim-link 1          version handshake (the app asks for an update if the number is old)
  B A 1 / B A 0             button A down / up (also B, AB, L for the logo, P0 P1 P2 for pins)
  G shake                   gesture: shake, logoup, logodown, faceup, facedown, left, right, freefall
  T -12 34                  tilt: roll and pitch in degrees, about 20 times a second
  S 1042                    acceleration strength in milli-g
  C 271                     compass heading
  E 24 133 [41]             environment: temperature, light, [sound level, decision B], twice a second

Edusim → board
  I heart                   show a built-in icon
  N 42                      show a number
  X Hello                   scroll text (cut to 40 characters)
  D 0110010010...           draw 25 dots
  K                         clear
  P 262 500                 play a note: hertz, milliseconds
  F giggle                  play a built-in sound
```

**Events are sent, not polled.** A press that starts and ends between two frames still arrives as a down and
an up, so a hat never misses a quick tap. Readings are sent at a fixed rate and a block always reads the
**latest** value without waiting, which keeps Stages' 30-frames-a-second timing and the 3D runner's
one-action-per-frame cadence untouched.

### 4.3 The on-screen micro:bit (no board needed)

A drawn micro:bit beside the stage or the Program panel: click A, B and the logo, drag it to tilt, press
Shake, and its LEDs show what the program sends. **It speaks the same protocol as the real board**, so:

- a class with five boards for thirty students can still do every project;
- a project opened with no board attached still runs, with every reading at rest (0 tilt, no buttons);
- the check tools can drive every project in node with a scripted board, which is what makes section 7
  possible.

### 4.4 One module, shared

`src/microbit/` holds the link (`MicrobitLink.js`: connect, reconnect, release on hide, parse, send), the
virtual board, the latest readings and an event emitter. Stages imports it lazily; the 3D app and HiFi import
it directly. The Stages runtime receives it by injection (`runtime.io.microbit`), so a converted
`stages-project` uses the 3D app's own link.

---

## 5. The blocks

### 5.1 Edusim Stages: a tenth category, added the Scratch way

An **Add micro:bit** button at the foot of the category list adds a **micro:bit** category (Scratch's
extension button, in the same place). It is saved with the project (`project.extensions: ['microbit']`, an
additive field), so a project that uses it opens with the category showing, and nobody else's palette
changes. The category header carries the connection dot and the Connect button.

| Block | Shape | Type (persisted) | Scratch has it |
|---|---|---|---|
| when [A / B / any] button pressed | hat | `microbit_whenButtonPressed` | yes |
| [A / B / any] button pressed? | boolean | `microbit_isButtonPressed` | yes |
| when logo touched | hat | `microbit_whenLogoTouched` | |
| logo touched? | boolean | `microbit_isLogoTouched` | |
| when [moved / shaken / jumped] | hat | `microbit_whenGesture` | yes |
| when tilted [any / front / back / left / right] | hat | `microbit_whenTilted` | yes |
| tilted [any / front / back / left / right]? | boolean | `microbit_isTilted` | yes |
| tilt angle [front / back / left / right] | reporter | `microbit_getTiltAngle` | yes |
| when pin [0 / 1 / 2] connected | hat | `microbit_whenPinConnected` | yes |
| acceleration [x / y / z / strength] | reporter | `microbit_acceleration` | |
| compass heading | reporter | `microbit_compassHeading` | |
| temperature | reporter | `microbit_temperature` | |
| light level | reporter | `microbit_lightLevel` | |
| sound level | reporter | `microbit_soundLevel` | **decision B** |
| display [5 x 5 picker] | stack | `microbit_displaySymbol` | yes |
| display text [Hello!] | stack | `microbit_displayText` | yes |
| show number (0) | stack | `microbit_showNumber` | |
| clear display | stack | `microbit_displayClear` | yes |
| plot x (2) y (2) / unplot | stack | `microbit_plot`, `microbit_unplot` | |
| play note (60) for (0.5) beats | stack | `microbit_playNote` | |
| play sound [giggle / happy / hello / ...] | stack | `microbit_playSound` | |

Every reporter can be a **monitor** on the stage. The Text view needs no hand-written forms (it is generated
from the table), and `Stages/tools/check-text.mjs` holds every new block to a round trip.

### 5.2 The 3D app (and HiFi): a fifth category

Hidden until **Add micro:bit** in the Program panel (and shown automatically for a program that already has
micro:bit blocks), so the panel stays as it is for everyone else. Its colour must differ from all four
existing categories and from Stages' Pen green; a teal such as `#0f9fa8` is the proposal.

The 3D app has no reporter slots, so **readings go into variables**, the Math blocks' way. One block reads
any sensor, and the number can then be used by every `move`, `rotate`, `if`, `say` and `set size` that takes
a variable.

| Block | Kind | Type (persisted) |
|---|---|---|
| when micro:bit [A / B / A+B / logo / pin 0 / pin 1 / pin 2] is pressed | hat | `whenMicrobitButton` |
| when micro:bit is [shaken / tilted left / tilted right / tilted forward / tilted back / face up / face down / dropped] | hat | `whenMicrobitGesture` |
| set [var] to micro:bit [tilt left-right / tilt forward-back / heading / strength / temperature / light / button A / button B / logo] | math | `microbitRead` |
| micro:bit show icon [heart / happy / arrow N ...] | look | `microbitIcon` |
| micro:bit show [number or var] | look | `microbitNumber` |
| micro:bit scroll [text, with {var}] | look | `microbitText` |
| micro:bit play note [262] for [0.5] seconds | look | `microbitNote` |
| micro:bit play sound [giggle / happy / ...] | look | `microbitSound` |
| micro:bit clear | look | `microbitClear` |

Rules each block keeps, from rules already in CLAUDE.md:

- **Hats fire on the crossing, not the value** (the `whenWorld` rule), and use the existing no-re-entry guard,
  so holding a button down does not restart a script sixty times a second.
- **`microbitRead` takes no frame**, like every Math block, so `forever { read, move, rotate }` steps once per
  pass at the usual rate. Buttons read as 1 or 0.
- **With no board, everything reads 0 and output blocks do nothing**, with one quiet toast per run ("This
  program uses a micro:bit. Connect one, or use the on-screen micro:bit.").
- **Copies made by `duplicate` keep their micro:bit blocks**: one press of A moving thirty copies together is
  a feature.
- **Text forms** at both levels, settled against `commands.js` in phase 3. Beginner reads like the block
  (`when micro:bit button A is pressed`, `set tilt to micro:bit tilt left right`, `micro:bit show icon heart`).
  Pro follows the existing Pro rules (quotes, `=`, no unit words), for example `tilt = microbit tilt left right`.
  No dotted-object syntax: the object is never named in a line, and that holds for the board too.
- `blocksToJs` gets a translation for each, so `tools/check-blocks.mjs` stays green; old JavaScript worlds are
  unaffected.

### 5.3 Connecting, in both apps

- **Set up my micro:bit** (first time): plug in, Chrome's device picker, and the Link hex is flashed over
  WebUSB in about 20 seconds with a progress bar. If flashing is blocked, **Download the Edusim Link file**
  and a three-picture guide to dragging it onto the MICROBIT drive. (Decision C.)
- **Connect** (every other time): one button; after the first time the browser reconnects without asking.
- A coloured dot shows not connected / connected / connected but out of date (old hex version).
- Not in VR's in-scene menu (the device picker is flat-screen DOM), but **a board connected before entering
  VR keeps working inside it**, which makes the micro:bit the only tilt controller a Cardboard viewer has.

---

## 6. The four projects

All four are official (decision G for Stages): built by us, opened by link, and held by a check tool that
runs them against a scripted on-screen board. Each gets a lesson card in the house style (student guide and
teacher card printing separately).

### Stages project 1: **Tilt Catch** (grades 3 to 5)

The official Catch game (`?project=catch`) rebuilt so the bowl is steered by tilting the micro:bit.
Fruit falls; the bowl follows the board; the LEDs show lives as dots; the speaker plays a rising note for
each catch and a sad sound for a miss; **A** restarts.

- **Blocks taught**: `when green flag clicked`, `forever`, `set x to ((tilt angle right) * 4)`,
  `microbit_displaySymbol`, `microbit_playNote`, `when A button pressed`, a `lives` variable.
- **The idea**: an input from the real world becomes a number, and a number becomes a position. The "* 4" is
  the lesson: try 2, try 8, and feel the controller get lazier or twitchier.
- **Without a board**: drag the on-screen micro:bit, or the original arrow keys still work.
- **Extensions on the card**: use `tilt angle front` to move the bowl up and down; show the score with
  `show number`; shake to drop a bonus fruit.
- **Assets**: the existing Catch project's sprites and sounds. Id `microbit-catch`.

### Stages project 2: **Light and Heat Detective** (grades 5 to 8, science)

A live line graph on the stage, drawn with the pen: a pencil sprite moves right one step a frame and its
height is the **light level**. Students cover the board, shine a torch on it, carry it to a window, and
watch the graph. Press **B** to switch the graph to **temperature** (hold the board in a closed hand and
watch it climb), **A** to clear and start again. The LEDs show a bar the height of the reading.

- **Blocks taught**: `pen down`, `go to x: (...) y: ((light level) - 128)`, `if x position > 230 then`
  (wrap and clear), a `mode` variable switched by a hat, monitors on `light level` and `temperature`.
- **The idea**: a sensor turns something you can feel into a number, and a graph makes change over time
  visible. The card asks for a prediction before each test.
- **Honesty line on the card** (the research library's kind): the light level is measured by the LEDs
  themselves and is a relative number, not lux; the temperature is the chip's own and reads a few degrees
  warm. Both are good for **comparing**, not for measuring.
- Id `light-detective`.

### 3D project 1: **Tilt Rover** (grades 4 to 8)

A robot on a big painted test pad, driven by tilting the micro:bit like a steering wheel: tilt forward to go,
tilt left and right to turn. **A** puts the marker down and **B** lifts it, so the rover draws its path on the
ground in 3D. The LEDs show an arrow for the way it is turning. The challenge boards: drive the figure-eight
painted on the pad, then draw your initials, then write a program that drives a square **by itself** and
compare it with your hand-driven one.

```
when this world opens
  forever
    set turn to micro:bit tilt left-right
    set go to micro:bit tilt forward-back
    calc turn = turn / -15          (positive rotate turns LEFT, measured; see Neighborhood notes)
    calc go = go / 30
    rotate turn
    move forward go
when micro:bit A is pressed  ->  marker color red, marker down, show icon "pen"
when micro:bit B is pressed  ->  marker up, micro:bit clear
```

- **The idea**: the difference between steering (a human in the loop, every frame) and programming (the
  plan decided in advance). The last board is the payoff.
- Reuses the Robot Challenge World's `robot`, `test-pad` and the marker. Nothing new to model.
- The sign of the turn has to be **measured** in the app, not assumed (CLAUDE.md records that positive
  `rotate` turns left and that a screenshot once misled this).

### 3D project 2: **Shake Table** (grades 6 to 9, Earth science)

An earthquake engineering bench: a shake table carrying three model buildings from the Build a City kit, and
a seismograph drum beside it. Shake the micro:bit and the table shakes with the **same strength**; the
seismograph pen (the marker, on an object that `move forward and up`s along the drum) draws the trace; the
LEDs show the strength as a bar. A placard shows the strengths of real earthquakes for comparison.

- **Blocks taught**: `set s to micro:bit strength`, `calc s = s - 1000` (gravity is 1000 milli-g: **at rest
  the board already reads 1g**, which is the surprise worth teaching), `if s > 800 then say "Strong!"`,
  `move up by` scaled from `s`.
- **Challenge**: one building has a "base isolator" option. Program it to move only half as much as the table,
  and compare the traces.
- **Honesty line**: shaking a micro:bit is not a model of an earthquake's physics; it is a model of **how a
  seismograph turns motion into a record**, and the card says so.
- Reuses `city-*` and Model Database pieces plus a small new `shake-table` prop (one merged mesh).

**Both 3D projects live in one new gallery world, "micro:bit Lab"** (preset key `microbitlab`, add-only, in
`PRESET_WORLDS`, not in any menu), with a welcome board saying "plug in your micro:bit, then press Connect",
a browser kiosk pointing at the guide, and the two stations down an avenue. Programs ship `programIdle` so
nothing moves until a student asks, with `homeFromRecord` so "go back to start" means the pad.

---

## 7. How it is checked

- `tools/check-microbit.mjs`: parses every line of the protocol, fuzzes it (garbage, half lines, wrong
  version), and runs **all four projects** through their real runners (Stages runtime; the 3D
  `ProgramRunner` via `tools/lib/run-blocks.mjs`) against a scripted board. Examples: tilt right 30
  degrees for one second and the Catch bowl's x rises; press A then drive and the rover's marker has
  points; shake at 2500 milli-g and the table's peak displacement is the formula's.
- The existing tools stay green: `check-text.mjs`, `check-textcode.mjs`, `check-blocks.mjs`,
  `check-stages3d.mjs` (a converted Tilt Catch must run the same hosted), `build-stats-vocab.mjs` (new block
  names join the vocabulary, or they count as `other`).
- **On a real board, on a real Chromebook**: connect, unplug mid-run, replug, two tabs, sleep and wake,
  an old hex. Measured latency from tilt to screen. None of this can be faked in node.

---

## 8. Phases

### Phase 0: Spike (about a day)
Web Serial and WebUSB flashing on a target i5/i7 Chromebook with the Keyestudio board; decide on the
library (section 4.1); measure round-trip latency. **Stop and report.**

### Phase 1: The link (2 to 3 days)
The Link hex and protocol, `src/microbit/`, the on-screen micro:bit, connect/reconnect/release-on-hide,
flash-from-the-app and the download fallback, `check-microbit.mjs` for the protocol.

### Phase 2: Stages blocks and its two projects (2 to 3 days)
The category, Add micro:bit, the runtime by injection, Text view round trips, Tilt Catch and Light and Heat
Detective with their cards, the guide page section.

### Phase 3: 3D blocks and its two projects (3 to 4 days)
The category in `BlockDefs.js`, runner cases, text forms at both levels, `blocksToJs`, micro:bit Lab with
Tilt Rover and Shake Table, lesson cards. Check in HiFi.

### Phase 4: Words for schools (1 day)
`privacy.html` and the IT brief (below), a guide page (`docs/guide/microbit.html`, linked from
`#resources`), the stats vocabulary.

### Phase 5: Bluetooth (2 days, only if Rich wants it)
A Bluetooth build of the Link hex (or one hex with both), pairing UI that shows the board's name, the same
protocol over UART.

---

## 9. What schools need told

- **Privacy**: the board's readings stay on the student's computer and are never sent anywhere. The browser
  asks permission to use a USB device; that is a permission for a device, not data. If decision B adds sound
  level, the board sends a number from 0 to 255 and never audio.
- **IT brief**: Chromebook admins can block these APIs by policy. The settings to name are the Web Serial,
  WebUSB and Web Bluetooth "guard" policies in the Google Admin console (`DefaultSerialGuardSetting`,
  `DefaultWebUsbGuardSetting`, `DefaultWebBluetoothGuardSetting`, and the matching allow-for-URLs lists).
  **Check these names against Google's current policy list before printing them.** An allow-list entry for
  `https://edusim3dweb.com` is all a school needs.
- **Kit**: one micro:bit per computer. AAA batteries are needed only for Bluetooth; listings disagree on
  whether the Keyestudio kit includes them.

---

## 10. Decisions for Rich

**A. USB first, Bluetooth later?** Recommended: yes (section 4.1).

**B. Sound level.** Stages' decision E says no `loudness` block. The micro:bit measures sound on the board and
would send only a number, and the browser never asks for the computer's microphone. Options: (1) leave it out
of both apps, keeping decision E as written; (2) include it in both, with the privacy page saying exactly what
it is. **My recommendation is (2)**: a "clap to jump" game is one of the most-loved micro:bit activities, and
no audio exists anywhere for anyone to worry about. But it reverses something you decided, so it is yours.

**C. Flash from the app, or download only?** Recommended: both, with flashing as the first choice.

**D. Category always visible, or behind Add micro:bit?** Recommended: behind the button in both apps, and shown
automatically for any program or project already using it.

**E. A gallery world for the 3D projects ("micro:bit Lab"), or activity boards added to Robot Challenge World?**
Recommended: its own world, because the welcome board has to start with "plug in your board", and an existing
world should not change for students without one.

**F. Later: a radio bridge.** A second micro:bit plugged in by USB can relay a battery-powered one by radio,
which is wireless without Chromebook Bluetooth (CreateAI does this). It needs two boards per student, so it is
noted, not planned.

---

## 11. Facts to check before anything ships

- `@microbit/microbit-connection`'s current API and status (alpha when checked; its README and npm page
  disagree).
- Web Serial and WebUSB flashing on the school Chromebook image, not only on a Mac.
- The Chrome policy names in section 9.
- That MakeCode's Bluetooth build of the Link hex fits alongside everything else it needs on a V2.
- Every fact on the four lesson cards (earthquake strengths, what the light sensor measures, the chip
  temperature offset), by a person and not only by search.
