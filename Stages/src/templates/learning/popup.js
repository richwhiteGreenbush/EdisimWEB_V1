// Pop-Up World (per Rich, 2026-12-03; plan: ../../../../edusim-hour-of-code-plan.md): six finished
// examples of the 45-minute Computer Science Education Week project. Each is a Stages project that
// sends ONE message word at its big moment, plus a `world3d` list: the three Model Database models
// that stand round the stage when it is converted to a 3D world, each with a program in Basic
// Beginner that reacts to that word (src/stages3d/link.js places them, src/textcode compiles them).
//
// The three models always have the same three jobs, the ones the student card asks for:
//   1. ALWAYS MOVING   a `forever` loop from the start
//   2. WAITS FOR THE MESSAGE   `when an object says <word>` then something big
//   3. TALKS   `say`, and in two of them it talks BACK, so the stage hears the 3D world too
//
// Ids are PERSISTED in links (?project=<id>), so they are only ever added. `world3d.slot` is where a
// model stands beside the stage: 'left' / 'right' next to it, 'left2' / 'right2' one further out.
import { emoji, label, paint } from './kit.js';

const FONT = '"Fredoka", "Nunito", system-ui, sans-serif';
const cx = (x) => (x + 240) * 2;
const cy = (y) => (180 - y) * 2;

function text(ctx, s, x, y, { px = 34, fill = '#ffffff', stroke = '#1e2a3a' } = {}) {
  ctx.font = `700 ${px}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

function sky(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function stars(ctx, w, h, n, seed = 3) {
  let s = seed;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.6})`;
    ctx.beginPath();
    ctx.arc(rnd() * w, rnd() * h * 0.7, 1 + rnd() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- backdrops ------------------------------------------------------------------------------------

function launchPad(ctx, w, h) {
  sky(ctx, w, h, ['#140b3c', '#3b2a8f', '#ff7aa8']);
  stars(ctx, w, h, 90);
  // A big ringed planet, for colour.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(cx(160), cy(120), 60, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(cx(160), cy(120), 110, 26, -0.3, 0, Math.PI * 2); ctx.stroke();
  // The ground and the launch tower.
  ctx.fillStyle = '#2b2350'; ctx.fillRect(0, cy(-120), w, h);
  ctx.fillStyle = '#ff5a5f';
  for (let i = 0; i < 9; i++) ctx.fillRect(cx(-120) - 26, cy(-120) - 40 - i * 52, 52, 10);
  ctx.fillRect(cx(-120) - 26, cy(140), 10, cy(-120) - cy(140));
  ctx.fillRect(cx(-120) + 16, cy(140), 10, cy(-120) - cy(140));
  text(ctx, 'MISSION CONTROL', w / 2, 48, { px: 40, fill: '#ffd93d' });
}

function bandStage(ctx, w, h) {
  sky(ctx, w, h, ['#1a0b2e', '#4a1a6b']);
  // Spotlights.
  const beams = [['#ff4fa3', -150], ['#4fd2ff', 0], ['#ffe14f', 150]];
  for (const [c, x] of beams) {
    const g = ctx.createLinearGradient(cx(x), 0, cx(x), h);
    g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.moveTo(cx(x) - 20, 0); ctx.lineTo(cx(x) + 20, 0); ctx.lineTo(cx(x) + 150, h); ctx.lineTo(cx(x) - 150, h); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#7a3e1d'; ctx.fillRect(0, cy(-110), w, h);
  ctx.fillStyle = '#a65a2a';
  for (let x = 0; x < w; x += 80) ctx.fillRect(x, cy(-110), 4, h);
  text(ctx, 'BAND NIGHT', w / 2, 52, { px: 48, fill: '#ff8ad8' });
}

function bandLights(ctx, w, h) {
  bandStage(ctx, w, h);
  let s = 5;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const colours = ['#ff4fa3', '#4fd2ff', '#ffe14f', '#7dff6b', '#ff8a3d'];
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = colours[i % colours.length];
    ctx.save(); ctx.translate(rnd() * w, rnd() * h * 0.7); ctx.rotate(rnd() * 3);
    ctx.fillRect(-7, -3, 14, 6); ctx.restore();
  }
  text(ctx, 'BRAVO!', w / 2, 130, { px: 64, fill: '#ffe14f' });
}

function iceField(ctx, w, h) {
  sky(ctx, w, h, ['#1d6fb8', '#7ec8f2', '#d9f2ff']);
  // Northern lights.
  for (const [c, y] of [['rgba(110,255,190,0.35)', 90], ['rgba(190,120,255,0.3)', 140]]) {
    ctx.strokeStyle = c; ctx.lineWidth = 34;
    ctx.beginPath(); ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 40) ctx.lineTo(x, y + Math.sin(x / 90) * 30);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, cy(-60)); ctx.lineTo(cx(-170), cy(10)); ctx.lineTo(cx(-90), cy(-60)); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx(80), cy(-60)); ctx.lineTo(cx(180), cy(30)); ctx.lineTo(w, cy(-60)); ctx.fill();
  ctx.fillStyle = '#eaf7ff'; ctx.fillRect(0, cy(-60), w, h);
  ctx.fillStyle = '#bfe6fb';
  for (let i = 0; i < 6; i++) ctx.fillRect(i * 170 + 20, cy(-120), 120, 8);
  text(ctx, 'POLAR PARTY', w / 2, 50, { px: 44, fill: '#ffffff', stroke: '#1d4f8a' });
}

function cityStreet(ctx, w, h) {
  sky(ctx, w, h, ['#ff9a8b', '#ffd36e', '#8fe3ff']);
  const towers = [['#5a4fcf', 40, 260], ['#ff6f91', 180, 200], ['#2ec4b6', 320, 300], ['#ffb400', 480, 230], ['#845ec2', 640, 280], ['#00a6ed', 800, 210]];
  for (const [c, x, ht] of towers) {
    ctx.fillStyle = c; ctx.fillRect(x, cy(-80) - ht, 120, ht);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let yy = cy(-80) - ht + 20; yy < cy(-80) - 20; yy += 36) for (let xx = x + 14; xx < x + 110; xx += 30) ctx.fillRect(xx, yy, 16, 20);
  }
  ctx.fillStyle = '#3d3d5c'; ctx.fillRect(0, cy(-80), w, h);
  ctx.fillStyle = '#ffe66d';
  for (let x = 20; x < w; x += 90) ctx.fillRect(x, cy(-130), 50, 8);
  text(ctx, 'FUTURE CITY', w / 2, 48, { px: 42, fill: '#ffffff', stroke: '#3d3d5c' });
}

// A model that is always moving must stay BESIDE the stage and in the ▶ Play camera's frame. A walking
// circle does neither for a big animal: a positive rotate turns a left-hand model toward the stage, and a
// lap one foot at 2 degrees is 57ft across, so it leaves the frame. So walkers PATROL, toward the student
// and back with an instant rotate 180, the air taxi bobs, and the triceratops (whose model's forward is
// 26 degrees off its body) looks round instead. tools/check-popup-world.mjs watches a lap.

// Every program that answers the word starts with `go back to start` (the models carry homeFromRecord, so
// that is where it was placed, at its placed size): a word heard again mid-way restarts the hat, and a
// `change size by 5 percent` cut off before its `-5` would otherwise ratchet the model bigger each time.

// --- the six projects -----------------------------------------------------------------------------

const MISSION = {
  id: 'popup-mission-control', title: 'Pop-Up World: Mission Control', kind: 'Animation',
  grades: [4, 6], subject: 'Coding', popup: { theme: 'Mission Control', icon: '🚀', word: 'launch' },
  blurb: 'Click the button, count down from 10, and launch! Convert it to 3D and a real rocket lifts off.',
  learn: 'Events, a repeat loop and a message: the button sends "launch", and everything that hears it starts.',
  backdrops: [{ name: 'Launch pad', paint: launchPad }],
  sounds: ['tune-wonder'],
  variables: { count: 10 },
  monitors: [['count', 'large', 8, 8]],
  sprites: [
    { name: 'Button', costumes: [['button', label('LAUNCH', '#ff5a5f', '#1e2a3a', 40)]], x: 140, y: -150 },
    { name: 'Rocket', emoji: '🚀', x: -120, y: -60, size: 110, direction: 45, sounds: ['whoosh'] },
    { name: 'Satellite', emoji: '🛰️', x: 60, y: 60, size: 60 },
  ],
  scripts: {
    Stage: `when I receive "landed":
    show caption "The rover has landed on Mars!"`,
    Button: `when flag clicked:
    say "Click me!"
when this sprite clicked:
    set "count" to 10
    repeat 10:
        say (count) for 0.5 seconds
        change "count" by -1
    say "Liftoff!"
    broadcast "launch"`,
    Rocket: `when flag clicked:
    show
    point in direction 45
    go to x: -120 y: -60
when I receive "launch":
    start sound "whoosh"
    repeat 50:
        change y by 6
        turn right 0 degrees
    hide`,
    Satellite: `when flag clicked:
    go to x: 60 y: 60
    forever:
        move 4 steps
        turn right 3 degrees`,
  },
  world3d: [
    { slot: 'right', model: 'saturn-v', name: 'rocket', job: 'waits', program: `when an object says launch
    go back to start
    say Liftoff!
    repeat 60 times
        move up by 2 feet` },
    { slot: 'left', model: 'solar-system-orrery', name: 'orrery', job: 'moving', program: `forever
    rotate 2 degrees` },
    { slot: 'right2', model: 'mars-rover', name: 'rover', job: 'talks', program: `when an object says launch
    go back to start
    wait 3 seconds
    say Mars, here I come!
    rotate 90 degrees
    repeat 30 times
        move forward 0.5 feet
    say landed` },
  ],
  picture: [[60]],
  check: [{ frames: 30 }, { click: 'Button' }, { frames: 240 }],
};

const DINO = {
  id: 'popup-dino-escape', title: 'Pop-Up World: Dino Escape', kind: 'Game',
  grades: [4, 6], subject: 'Coding', popup: { theme: 'Dino Escape', icon: '🦖', word: 'escape' },
  blurb: 'Use the arrow keys to reach the helicopter before the dinosaur catches you. In 3D, the dinosaurs answer.',
  learn: 'Key events, a forever loop that checks "touching", and a message sent when you win.',
  backdrops: ['world-dinosaur'],
  sprites: [
    { name: 'Explorer', emoji: '🧒', x: -180, y: -110, size: 80, sounds: ['tada', 'boing'] },
    { name: 'Helicopter', emoji: '🚁', x: 170, y: 110, size: 110 },
    { name: 'Dino', emoji: '🦖', x: -200, y: 110, size: 100 },
  ],
  scripts: {
    Explorer: `when flag clicked:
    go to x: -180 y: -110
    say "Get to the helicopter!" for 2 seconds
    forever:
        if (touching "Helicopter" ?) then:
            start sound "tada"
            say "We made it!"
            broadcast "escape"
            stop "this script"
        if (touching "Dino" ?) then:
            start sound "boing"
            say "Oh no! Try again." for 1 seconds
            go to x: -180 y: -110
when "right arrow" key pressed:
    change x by 15
when "left arrow" key pressed:
    change x by -15
when "up arrow" key pressed:
    change y by 15
when "down arrow" key pressed:
    change y by -15`,
    Dino: `when flag clicked:
    go to x: -200 y: 110
    wait 2 seconds
    forever:
        point towards "Explorer"
        move 1 steps
when I receive "escape":
    stop "other scripts in sprite"
    say "ROAR!"`,
    Helicopter: `when flag clicked:
    forever:
        change y by 3
        wait 0.2 seconds
        change y by -3
        wait 0.2 seconds
when I receive "escape":
    stop "other scripts in sprite"
    repeat 40:
        change y by 6`,
  },
  world3d: [
    { slot: 'left', model: 'triceratops', name: 'trike', job: 'moving', program: `forever
    rotate 20 degrees
    wait 1 seconds
    rotate -20 degrees
    wait 1 seconds` },
    { slot: 'right', model: 'cutaway-volcano', name: 'volcano', job: 'waits', program: `when an object says escape
    go back to start
    say The volcano is rumbling!
    repeat 6 times
        change size by 5 percent
        wait 0.1 seconds
        change size by -5 percent
        wait 0.1 seconds` },
    { slot: 'right2', model: 'tyrannosaurus-rex', name: 'rex', job: 'talks', program: `when an object says escape
    go back to start
    wait 1 seconds
    say ROAR! Come back here!
    repeat 8 times
        rotate 45 degrees` },
  ],
  picture: [[60]],
  check: [{ frames: 60 }, { press: 'right arrow' }, { press: 'up arrow' }, { frames: 60 }],
};

const OCEAN = {
  id: 'popup-ocean-rescue', title: 'Pop-Up World: Ocean Rescue', kind: 'Game',
  grades: [4, 6], subject: 'Coding', popup: { theme: 'Ocean Rescue', icon: '🐙', word: 'clean' },
  blurb: 'Move the net with the arrow keys and catch the falling trash. Catch 5 and the whole ocean celebrates.',
  learn: 'Clones, a score variable, and a message sent when the score reaches 5.',
  backdrops: ['world-sea'],
  variables: { score: 0 },
  monitors: [['score', 'large', 8, 8]],
  sprites: [
    { name: 'Net', emoji: '🥅', x: 0, y: -140, size: 90, sounds: ['pop', 'win'] },
    { name: 'Trash', emoji: '🥤', x: 0, y: 200, size: 50, visible: false },
  ],
  scripts: {
    Net: `when flag clicked:
    set "score" to 0
    go to x: 0 y: -140
    say "Catch 5 pieces of trash!" for 2 seconds
when "right arrow" key pressed:
    change x by 25
when "left arrow" key pressed:
    change x by -25
when I receive "clean":
    start sound "win"
    say "The ocean is clean!"`,
    Trash: `when flag clicked:
    hide
    repeat until ((score) > 4):
        create clone of "myself"
        wait 1.2 seconds
    broadcast "clean"
when I start as a clone:
    go to x: (pick random -200 to 200) y: 180
    show
    repeat until ((y position) < -170):
        change y by -4
        if (touching "Net" ?) then:
            change "score" by 1
            delete this clone
    delete this clone`,
  },
  world3d: [
    { slot: 'left', model: 'octopus', name: 'octopus', job: 'moving', program: `forever
    repeat 16 times
        move forward 0.5 feet
    rotate 180 degrees` },
    { slot: 'right', model: 'blue-whale', name: 'whale', job: 'waits', program: `when an object says clean
    go back to start
    say Hooray!
    repeat 36 times
        rotate 10 degrees
    repeat 3 times
        move up by 3 feet
        wait 0.2 seconds
        move up by -3 feet
        wait 0.2 seconds` },
    { slot: 'right2', model: 'reef-shark', name: 'shark', job: 'talks', program: `when an object says clean
    go back to start
    wait 2 seconds
    say Thank you for cleaning my home!` },
  ],
  picture: [[60]],
  check: [{ frames: 200, keys: ['left arrow'] }],
};

const BAND = {
  id: 'popup-band-night', title: 'Pop-Up World: Band Night', kind: 'Animation',
  grades: [4, 6], subject: 'Coding', popup: { theme: 'Band Night', icon: '🎵', word: 'encore' },
  blurb: 'Press the space bar to clap along. Clap 8 times for an encore, and the 3D band answers "bravo".',
  learn: 'A key event, a counter, a message out to the 3D world, and a message back in.',
  backdrops: [{ name: 'Concert', paint: bandStage }, { name: 'Lights', paint: bandLights }],
  sounds: ['clap', 'cymbal'],
  variables: { claps: 0 },
  monitors: [['claps', 'large', 8, 8]],
  sprites: [
    { name: 'Singer', emoji: '🎤', x: 0, y: -40, size: 110 },
    { name: 'Guitar', emoji: '🎸', x: -150, y: -60, size: 100 },
    { name: 'Drums', emoji: '🥁', x: 150, y: -70, size: 100, sounds: ['drum-beat'] },
  ],
  scripts: {
    Stage: `when flag clicked:
    switch backdrop to "Concert"
    set "claps" to 0
    show caption "Press SPACE to clap. 8 claps for an encore!"
when "space" key pressed:
    start sound "clap"
    change "claps" by 1
    if ((claps) = 8) then:
        broadcast "encore"
when I receive "bravo":
    start sound "cymbal"
    switch backdrop to "Lights"
    show caption "The 3D band says BRAVO!"`,
    Singer: `when flag clicked:
    forever:
        change y by 8
        wait 0.25 seconds
        change y by -8
        wait 0.25 seconds
when I receive "encore":
    say "Encore! Encore!" for 2 seconds`,
    Guitar: `when flag clicked:
    forever:
        turn right 10 degrees
        wait 0.25 seconds
        turn left 10 degrees
        wait 0.25 seconds`,
    Drums: `when flag clicked:
    forever:
        change size by 8
        wait 0.25 seconds
        change size by -8
        wait 0.25 seconds
when I receive "encore":
    play sound "drum-beat" until done`,
  },
  world3d: [
    { slot: 'left', model: 'drum-kit', name: 'drums', job: 'moving', program: `forever
    change size by 3 percent
    wait 0.25 seconds
    change size by -3 percent
    wait 0.25 seconds` },
    { slot: 'right', model: 'steelpan', name: 'steelpan', job: 'waits', program: `when an object says encore
    go back to start
    repeat 12 times
        rotate 30 degrees` },
    { slot: 'right2', model: 'grand-piano', name: 'piano', job: 'talks', program: `when an object says encore
    go back to start
    wait 1 seconds
    say bravo` },
  ],
  picture: [[60]],
  check: [{ frames: 30 }, { press: 'space' }, { press: 'space' }, { frames: 30 }],
};

const CITY = {
  id: 'popup-future-city', title: 'Pop-Up World: Future City', kind: 'Animation',
  grades: [4, 6], subject: 'Coding', popup: { theme: 'Future City', icon: '🤖', word: 'delivered' },
  blurb: 'Click the robot and it carries a package across the city. When it arrives, the 3D city gets to work.',
  learn: 'Glide blocks for a path, a click event, and a message sent at the end of the trip.',
  backdrops: [{ name: 'City', paint: cityStreet }],
  sprites: [
    { name: 'Robot', emoji: '🤖', x: -190, y: -120, size: 90, sounds: ['beep', 'tada'] },
    { name: 'Package', emoji: '📦', x: -160, y: -100, size: 50 },
    { name: 'House', emoji: '🏠', x: 180, y: -100, size: 110 },
  ],
  scripts: {
    Robot: `when flag clicked:
    go to x: -190 y: -120
    say "Click me to deliver!"
when this sprite clicked:
    start sound "beep"
    say ""
    glide 1 secs to x: -60 y: -40
    glide 1 secs to x: 40 y: -130
    glide 1 secs to x: 130 y: -120
    start sound "tada"
    say "Delivered!"
    broadcast "delivered"`,
    Package: `when flag clicked:
    show
    forever:
        go to "Robot"
        change y by 30
when I receive "delivered":
    hide`,
  },
  world3d: [
    { slot: 'left', model: 'air-taxi', name: 'taxi', job: 'moving', program: `forever
    repeat 15 times
        move up by 0.5 feet
    repeat 15 times
        move up by -0.5 feet` },
    { slot: 'right', model: 'delivery-drone', name: 'drone', job: 'waits', program: `when an object says delivered
    go back to start
    say Next package, coming up!
    repeat 20 times
        move up by 1 feet
    repeat 36 times
        rotate 10 degrees
    repeat 20 times
        move up by -1 feet` },
    { slot: 'right2', model: 'helper-robot', name: 'helper', job: 'talks', program: `when an object says delivered
    go back to start
    say Great teamwork!
    repeat 2 times
        rotate 360 degrees
        move up by 1 feet
        wait 0.2 seconds
        move up by -1 feet` },
  ],
  picture: [[60]],
  check: [{ frames: 20 }, { click: 'Robot' }, { frames: 120 }],
};

const POLAR = {
  id: 'popup-polar-party', title: 'Pop-Up World: Polar Party', kind: 'Game',
  grades: [4, 6], subject: 'Coding', popup: { theme: 'Polar Party', icon: '🐧', word: 'party' },
  blurb: 'Click the sliding penguin to make it jump. Five jumps and the polar party begins, in 2D and in 3D.',
  learn: 'A click event, a jump made of two repeat loops, and a message when the count reaches 5.',
  backdrops: [{ name: 'Ice', paint: iceField }],
  variables: { jumps: 0 },
  monitors: [['jumps', 'large', 8, 8]],
  sprites: [
    { name: 'Penguin', emoji: '🐧', x: 0, y: -110, size: 90, sounds: ['jump', 'tada'] },
    { name: 'Snow', emoji: '❄️', x: 0, y: 200, size: 30, visible: false },
  ],
  scripts: {
    Penguin: `when flag clicked:
    set "jumps" to 0
    go to x: 0 y: -110
    set rotation style "left-right"
    point in direction 90
    forever:
        move 4 steps
        if on edge, bounce
when this sprite clicked:
    start sound "jump"
    change "jumps" by 1
    repeat 10:
        change y by 10
    repeat 10:
        change y by -10
    if ((jumps) = 5) then:
        start sound "tada"
        broadcast "party"
when I receive "party":
    say "Party time!" for 3 seconds`,
    Snow: `when flag clicked:
    hide
    forever:
        create clone of "myself"
        wait 0.4 seconds
when I start as a clone:
    go to x: (pick random -230 to 230) y: 180
    show
    repeat until ((y position) < -170):
        change y by -3
        turn right 5 degrees
    delete this clone`,
  },
  world3d: [
    { slot: 'left', model: 'emperor-penguin', name: 'penguin', job: 'moving', program: `forever
    repeat 12 times
        move forward 0.5 feet
    rotate 180 degrees` },
    { slot: 'right', model: 'polar-bear', name: 'bear', job: 'waits', program: `when an object says party
    go back to start
    repeat 4 times
        move up by 2 feet
        wait 0.15 seconds
        move up by -2 feet
        wait 0.15 seconds
    repeat 8 times
        rotate 45 degrees` },
    { slot: 'right2', model: 'glacier-block', name: 'glacier', job: 'talks', program: `when an object says party
    go back to start
    wait 1 seconds
    say Brrr! I am melting with excitement!` },
  ],
  picture: [[60]],
  check: [{ frames: 20 }, { click: 'Penguin' }, { frames: 40 }],
};

export default [MISSION, DINO, OCEAN, BAND, CITY, POLAR];

// The order the website and the cards show them in.
export const POPUP_THEMES = [MISSION, DINO, OCEAN, BAND, CITY, POLAR].map((s) => ({
  id: s.id, title: s.title, ...s.popup, blurb: s.blurb,
  models: s.world3d.map((m) => ({ model: m.model, job: m.job, name: m.name })),
}));
