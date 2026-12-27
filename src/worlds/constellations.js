import {
  prop, model, block, orb, facing, ORB_WARM, ctrlStep, moveStep, activity, browserStation,
} from './kit.js';

// ---------------------------------------------------------------------------
// The Constellations
// ---------------------------------------------------------------------------

// A dark observing field with a lit trail round it: an armillary sphere turning at the head of it,
// eight constellation boards in two groups, and the winter sky itself hanging overhead.
//
// THE WHOLE WORLD IS BUILT ON ONE COMPASS DECISION: north is +Z, which is BEHIND a student who
// spawns facing -Z. That is not arbitrary and it is not reversible without redoing every
// number in here.
//
//  * Facing away from the pole means facing SOUTH, and the south is where the bright winter
//    constellations are. So the arrival view is Orion, dead ahead and high -- the single most
//    recognisable thing in the sky, given away for free before a student has read anything.
//  * Polaris, Ursa Major and Cassiopeia are therefore behind, over the entrance, which turns
//    "turn round" into an actual instruction with an actual payoff. The Polaris sight stands
//    16ft BEHIND the spawn aimed north, at the last stop of the trail, so it is the thing a student finds the moment they
//    look back, with the pole star directly above it.
//
// THE SKY IS ONE SEASON, and that is a correctness decision rather than a stylistic one.
// Orion and Scorpius are never up together -- one is a winter sky and the other a summer one --
// so hanging all eight figures overhead at once would put a plainly false sky over a world
// whose whole job is teaching what is really up there. Only the winter and circumpolar figures
// are in the sky; the other four are on their boards, and a placard says exactly why. That
// gap is what the planisphere is for.
export default function constellationsLayout() {
  const items = [];
  const SP = { x: 0, z: 76 };
  // Everything on the ground faces the stop it is read from.
  const at = (name, x, z, [vx, vz], options, extra = {}) => items.push(prop(name, x, z, { rotY: facing(x, z, vx, vz), options, ...extra }));
  const board = (figure, x, z, view, accent, seed) => at('constellation-board', x, z, view, { figure, accent, seed });

  const SPHERE = [0, 57], WINTER = [-20, 24], SEASONS = [-8, -16], WHEEL = [22, -24], COLOURS = [38, -8], SCOPES = [36, 27], NORTH = [0, 82];

  // --- 1. The hero: an armillary sphere, turning ---------------------------
  // 42ft ahead of the spawn and dead centre. At radius 5.2 the sphere is 12ft across on a 5ft
  // pedestal, so it stands about 17 degrees wide and 15 tall from the spawn -- a monument rather
  // than an ornament.
  //
  // 0.14 degrees written is 0.07 a FRAME, because `forever` yields once per pass on top of
  // the yield from `rotate` itself. That is about 4 degrees a second: a full turn in a minute
  // and a half. Slow enough to notice rather than watch, which is what the real sky does.
  items.push(prop('armillary-sphere', 0, 34, {
    rotY: Math.PI, // its polar axis is authored toward +Z, and north here is +Z
    options: { radius: 5.2, latitude: 39, seed: 33 },
    program: [block('forever', {}, [block('rotate', { degrees: 0.14 })])],
  }));
  at('info-placard', -11.4, 45.6, SPHERE, {
    title: 'Why the whole sky turns',
    body: 'Nothing up there is moving the way it looks like it is. The Earth spins once a day, and because you are standing on it, everything else appears to swing the opposite way — 15 degrees every hour. Point at a star, wait an hour, and you are pointing 15 degrees off. The only exception is Polaris: it sits almost exactly above the North Pole, on the axis the Earth spins about, so it stays put while the entire rest of the sky wheels around it. Every trail in a long night-time photograph is a circle centred on that one star.',
  });
  items.push(activity(15, 38, {
    number: 1,
    title: 'Speed up the whole sky',
    target: 'the brass armillary sphere',
    rotY: facing(15, 38, ...SPHERE),
    accent: '#d9b45f',
    steps: [
      ctrlStep('forever'),
      moveStep('rotate 0.14 degrees', 1),
    ],
    tip: 'This one is ALREADY running — click the sphere and choose Program to read it. The real sky takes 24 hours to come back round. Change 0.14 to 6 and watch a day go by in seconds, or make it negative and run time backwards.',
  }));

  // --- 2. The two that are up tonight, under the real ones -----------------
  board('orion', -26.9, 3.1, WINTER, '#6f9bd1', 11);
  board('taurus', -15.1, 2.5, WINTER, '#d19b6f', 18);
  at('info-placard', -12.6, 13.4, WINTER, {
    title: 'Now look up',
    accent: '#6f9bd1',
    body: 'The same stars are overhead. Orion hangs over the far end of this field, with red Betelgeuse at one shoulder, and Taurus is higher up and to the right of him. Match each star on the board to the real one. Ursa Major, Cassiopeia and Polaris are up as well, on the other side of the sky: you will find them at the end of the trail.',
  });
  items.push(prop('bench', -31, 21, { rotY: facing(-31, 21, -28, 0), options: { length: 5, woodColor: 0x5f4a33 } }));

  // --- 3. The four that are not --------------------------------------------
  board('cygnus', -25, -45.4, SEASONS, '#79c2b0', 39);
  board('leo', -13.9, -49.5, SEASONS, '#d9b45f', 46);
  board('scorpius', -2.1, -49.5, SEASONS, '#d1786f', 53);
  board('crux', 9, -45.4, SEASONS, '#8fa5d9', 60);
  at('info-placard', -18, -25.5, SEASONS, {
    title: 'Tonight is a WINTER sky',
    body: 'Four of the eight boards show constellations you cannot see this evening, and that is not a mistake. As the Earth goes round the Sun, the night side of the planet faces a different part of space each season — so Scorpius and Cygnus are up there right now in the daytime, lost in sunlight, and they will be back on summer nights when Orion is the one that has gone. Crux never appears at all from this latitude. The star wheel at the next stop is the tool that answers "what is up tonight": line the date against the hour and read off the sky.',
  });

  // --- 4. The planisphere, as its two props: a fixed stand carrying the date scale and an index
  // that never moves, and the printed sky disc that turns inside it. The disc's rate is
  // deliberately faster than the armillary's -- this one is a demonstration of a whole year
  // going past, not of one night.
  at('sky-wheel-stand', 25, -41, WHEEL, { radius: 4.2, height: 3.3, seed: 51 });
  at('sky-wheel-disc', 25, -41, WHEEL, { radius: 4.2, seed: 52 }, { y: 3.45, program: [block('forever', {}, [block('rotate', { degrees: 0.5 })])] });
  items.push(model('brass-astrolabe', 36.5, -35, { rotY: facing(36.5, -35, ...WHEEL) }));
  at('info-placard', 32.4, -36.6, WHEEL, {
    title: 'The star wheel’s ancestor',
    accent: '#d9b45f',
    body: 'This is an astrolabe. Astrolabes began with the ancient Greeks and were greatly developed in the medieval Islamic world. The pierced top plate is a map of bright stars, which turns over a plate engraved for one latitude. Sighting a star along the back told its height, and from that its user could work out the time.',
  });
  at('chart-table', 17.4, -43.5, WHEEL, { width: 4.6, seed: 111 });
  items.push(prop('red-lamp', 12, -47, { options: { height: 9, seed: 121 } }));

  // --- 5. What the colours mean --------------------------------------------
  at('spectral-row', 59.8, -22.2, COLOURS, { length: 14, seed: 61 });
  items.push(model('star-life-cycle', 65.4, -2.4, { rotY: facing(65.4, -2.4, ...COLOURS) }));
  at('info-placard', 52.7, -10.9, COLOURS, {
    title: 'You are looking into the past',
    body: 'Light is fast but the sky is enormous, so everything you can see up there is out of date. The Moon is a second and a half old. The Sun is eight minutes. Sirius is nine years — light that left it when you were small. Betelgeuse in Orion is about 550 years, so you are seeing it as it was before anybody had sailed to America, and Deneb in Cygnus is around 1,500. The stars in one constellation are nowhere near each other: they are at wildly different distances and only look like a group because we are all looking from one spot.',
  });

  // --- 6. Telescopes, and the meteor ---------------------------------------
  items.push(model('galileo-telescope', 45.1, 9.2, { rotY: facing(45.1, 9.2, ...SCOPES) }));
  items.push(model('newtons-reflector', 51.8, 14.7, { rotY: facing(51.8, 14.7, ...SCOPES) }));
  at('info-placard', 49.1, 22, SCOPES, {
    title: 'Two telescopes that changed the sky',
    accent: '#d9b45f',
    body: 'Galileo began building telescopes in 1609, and in 1610 he reported four moons orbiting Jupiter: evidence that not everything circles the Earth. Isaac Newton built the short one in 1668. It gathers light with a curved mirror, which avoids the colour fringes that lenses make, and most large research telescopes today use mirrors too.',
  });
  at('info-placard', 9.8, 93.3, NORTH, {
    title: 'Why every lamp here is red',
    body: 'Your eyes take twenty to thirty minutes in the dark to reach full sensitivity, as a chemical called rhodopsin builds up in them — and one glance at a white light destroys it in a second. Red light barely touches rhodopsin, so observers use red torches and red lamps for everything, and the lamps on this field are hooded to throw their light down rather than sideways. It is worth trying for yourself on a clear night: wait half an hour without looking at a phone and the number of stars you can see roughly triples.',
  });
  items.push(prop('red-lamp', 14.6, 95.6, { options: { height: 9, seed: 122 } }));
  items.push(activity(37, 2, {
    number: 2,
    title: 'Throw a shooting star',
    target: 'the meteor waiting high above the telescopes',
    rotY: facing(37, 2, ...SCOPES),
    accent: '#79c2b0',
    steps: [
      ctrlStep('forever'),
      moveStep('glide 170 feet over 1.3 seconds', 1),
      moveStep('go back to start', 1),
      ctrlStep('wait 4 seconds', 1),
    ],
    tip: '`go back to start` is what makes it repeat instead of leaving the world — the meteor is put back where it began. Shorten the wait and you have a meteor shower. Real ones are grains of dust the size of this full stop, burning up sixty miles above you.',
  }));

  // --- 7. North ------------------------------------------------------------
  // The Polaris sight, 16ft BEHIND the spawn and aimed north up the +Z axis at the star hung
  // above it. Its own reading plate is on the +Z face, which is the side a student stands on
  // to look through the tube -- you get behind a sight, not in front of it.
  items.push(prop('polaris-sight', 0, 93, { rotY: 0, options: { altitude: 39, height: 4.4, seed: 71 } }));
  board('ursaMajor', 9.6, 105, NORTH, '#7fb8d9', 25);
  board('cassiopeia', -9.6, 105, NORTH, '#a98fd0', 32);

  // --- The sky ------------------------------------------------------------
  // Every one of these floats, so they take an absoluteY and their own `tilt` -- a pattern
  // hung 100ft up and seen from 200ft out is met at a steep angle, and a record carries only
  // rotX (applied about the WORLD x-axis, after the yaw), which would roll a figure rather
  // than tip it. See the note on skyConstellation().
  //
  // Orion sits at 26 degrees of altitude and spans 20, so it runs from 16 to 36 degrees: in
  // frame on arrival without the student touching the mouse, which is the whole point of
  // putting it there.
  // 11 degrees left of the centre line rather than on it. Its name plate hangs 41ft below the
  // pattern, which on the axis put the label at exactly the altitude of the armillary's top
  // ring: the label and the hero of the world were fighting over one patch of sky.
  const figure = (name, x, y, z, options) => items.push(prop('sky-constellation', x, z, { y, absoluteY: true, rotY: facing(x, z, SP.x, SP.z), options: { figure: name, ...options } }));
  figure('orion', -40, 102, -124, { span: 82, tilt: 0.44, roll: -0.15, seed: 21 });
  figure('taurus', 68, 150, -112, { span: 68, tilt: 0.628, roll: 0.35, seed: 22 });
  // Ursa Major and Cassiopeia flank the pole, BEHIND the spawn. Ursa Major's roll is set so
  // its two pointer stars really do lead the eye to where Polaris has been hung -- the board
  // beside it promises they do.
  figure('ursaMajor', 68, 118, 176, { span: 88, tilt: 0.75, roll: Math.PI / 2, seed: 23 });
  figure('cassiopeia', -66, 112, 172, { span: 72, tilt: 0.74, roll: -1.0, seed: 24 });
  // Polaris: due north, 37 degrees up from the spawn and 39 from the sight below it.
  items.push(prop('sky-star', 0, 190, {
    y: 90, absoluteY: true, rotY: facing(0, 190, SP.x, SP.z),
    options: { magnitude: 1.98, spectral: 'F', size: 5.2, label: 'POLARIS', sub: 'the pole star', tilt: 0.64 },
  }));

  // Turned to run NORTH-SOUTH (rotY = 90 degrees puts its length along Z) and centred nearly
  // overhead, which is both where the winter Milky Way actually is -- it passes through Orion's
  // half of the sky and on over the zenith -- and the only orientation that reads as a band.
  // Running east-west it crossed one corner of the frame as a tapering wedge, which the eye
  // insists on reading as a comet.
  items.push(prop('milky-way', 0, 20, {
    y: 168, absoluteY: true, rotY: Math.PI / 2,
    options: { length: 460, width: 115, tilt: 0.85, opacity: 0.5, seed: 81 },
  }));

  // The Moon, hung where the world's own light comes FROM: low, and well to the left. This is the
  // one world in the app where the light has a visible source in the sky, and the lit limb of
  // the Moon and the lit sides of everything on the ground agree.
  items.push(prop('moon-in-sky', -212, -16, {
    y: 128, absoluteY: true, options: { radius: 15, seed: 91 },
  }));

  // A meteor, flying. It waits up to the right of the arrival view and crosses to the middle of it,
  // 26 degrees up and then 16. rotX tips its facing DOWN: `glide` follows the object's own +Z, and
  // a record's rotX is applied about the world x-axis after the yaw, so with this yaw a negative
  // rotX is what makes it descend rather than climb.
  items.push(prop('meteor', 150, -60, {
    y: 95, absoluteY: true, rotY: -1.9, rotX: -0.22,
    options: { length: 30, seed: 101 },
    program: [block('forever', {}, [
      block('glide', { feet: 170, seconds: 1.3 }),
      block('goHome'),
      block('wait', { seconds: 4 }),
    ])],
  }));

  items.push(...browserStation(13, 73, { faceX: SP.x, faceZ: SP.z }));

  // One lamp, sunk inside the armillary's own pedestal so the ball of it is never seen: it lights the
  // underside of the brass rings and nothing else.
  items.push(orb(0, 34, 2.6, ORB_WARM));

  // NO OTHER ORBS. This world's darkness IS the exhibit, and every board, post and map in it lights
  // itself for exactly that reason. The path's edge glows the dull red of the lamps, for the reason
  // the placard beside them gives.
  return {
    theme: 'constellations', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'glow', color: 0x2c2a30, trim: 0xb23a26, posts: 'metal', ground: '#1f2c3c', title: 'The Constellations', loop: true,
      features: [
        { x: 0, z: 34, r: 7, color: '#b8923f' }, { x: 25, z: -41, r: 5, color: '#4d6fa0' },
        { x: -23, z: 3, w: 25, d: 4, turn: 0.1, color: '#6f9bd1' }, { x: -8, z: -48, w: 46, d: 4, color: '#79a0b8' }, { x: 0, z: 105, w: 32, d: 4, color: '#a98fd0' },
      ],
      stops: [
        { title: 'The Turning Sky', icon: '🌐', view: [...SPHERE, 0, 34, 8.5], pin: [0, 34], post: [-7.7, 41.9] },
        { title: 'Winter Stars', icon: '❄️', view: [...WINTER, -22.6, 0, 8], pin: [-23, 10], side: -1, via: [[-12, 54], [-20, 40]] },
        { title: 'Other Seasons', icon: '🍂', view: [...SEASONS, -8, -48, 6], pin: [-8, -40], post: [3.4, -27.2], via: [[-6, 15], [-4, 2]] },
        { title: 'The Star Wheel', icon: '🎡', view: [...WHEEL, 26.5, -41, 4.5], pin: [27, -36], post: [14.2, -36.8], via: [[8, -17]] },
        { title: 'Colours of Stars', icon: '🌈', view: [...COLOURS, 57, -8, 5], pin: [54, -10], post: [46.8, -0.6] },
        { title: 'Telescopes', icon: '🔭', view: [...SCOPES, 48, 10, 9], pin: [48, 10], post: [52.8, 24.4], via: [[28, -1], [27, 14]] },
        { title: 'The North Star', icon: '⭐', view: [...NORTH, 0, 110, 14], pin: [0, 96], post: [-10, 92], via: [[37, 48], [33, 74], [18, 84]] },
      ],
    },
  };
}
