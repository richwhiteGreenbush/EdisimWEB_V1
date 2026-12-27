import {
  prop, model, orb, facing, ctrlStep, moveStep, lookStep, activity, browserStation, ORB_WHITE,
} from './kit.js';

// ---------------------------------------------------------------------------
// The Great Barrier Reef Dive
// ---------------------------------------------------------------------------

// About 25ft down on the outer reef -- shallower and clearer than `sea`'s 30ft patch reef.
//
// This world deliberately REUSES most of SeaProps. The water ceiling, light shafts, marine
// snow, bubble columns, bommies, gardens, clams, anemones and fish schools are the same
// problems already solved once, and solving them again differently would only make them
// diverge. What is new is the megafauna the Barrier Reef is actually known for -- a green
// turtle, a manta ray, the staghorn thickets that build the reef -- and one thing `sea`
// does not carry: a bleached section, because a reef only ever shown healthy teaches that
// it is fine.
export default function barrierLayout() {
  const items = [];
  const SP = { x: 0, z: 76 };

  // --- The volume ---------------------------------------------------------
  // Ceiling, beams, snow, bubbles. An opaque surface is both more accurate and far cheaper
  // than a transparent one: from beneath, a wind-rippled surface is a MIRROR.
  items.push(prop('water-surface', 0, 0, { y: 25, absoluteY: true, options: { size: 340, seed: 5 } }));
  items.push(prop('light-shafts', -22, 20, { y: 24, absoluteY: true, options: { count: 7, height: 24, seed: 11 } }));
  items.push(prop('light-shafts', 34, -26, { y: 24, absoluteY: true, options: { count: 6, height: 24, seed: 13 } }));
  items.push(prop('marine-snow', 0, 10, { y: 12, absoluteY: true, options: { count: 900, radius: 90, height: 24, seed: 17 } }));
  items.push(prop('bubble-column', -26, 6, { options: { height: 22, seed: 19 } }));
  items.push(prop('bubble-column', 58, -4, { options: { height: 22, seed: 23 } }));

  // A mound of old coral with a living garden draped over it. The garden has to be told the mound's own
  // radius, height and seed, or its colonies float beside the rock.
  const bommie = (x, z, radius, height, count, seed) => {
    items.push(prop('coral-bommie', x, z, { options: { radius, height, seed } }));
    if (count) items.push(prop('coral-garden', x, z, { options: { radius, count, mound: height, seed: seed + 1 } }));
  };
  const staghorn = (x, z, size, seed, options = {}) => items.push(prop('staghorn-coral', x, z, {
    rotY: seed * 0.9, options: { size, seed: 200 + seed * 11, color: [0xc98a4e, 0x5a78d8, 0xd0a05e][seed % 3], ...options },
  }));

  // --- 1. The living reef: the first view ----------------------------------
  bommie(0, 12, 13, 10.5, 60, 101);
  bommie(-15, 2, 8, 6.5, 24, 108);
  bommie(14, -2, 9, 7, 26, 115);
  items.push(prop('plate-coral', -11, 23, { options: { radius: 4, seed: 300 } }));
  items.push(prop('brain-coral', 8.5, 25, { options: { radius: 3, seed: 41 } }));
  items.push(prop('sea-fan', -4.5, 26, { rotY: 0.25, options: { height: 6, seed: 45 } }));
  items.push(prop('tube-sponge', 15, 19, { options: { height: 4.4, seed: 49 } }));
  staghorn(17, 12, 5.5, 1);
  staghorn(-17, 14, 5, 2);
  items.push(prop('reef-fish-school', -7, 18, { y: 9.5, motion: { kind: 'float', speed: 0.7 }, options: { count: 30, radius: 7, seed: 73, heading: 1.3 } }));
  items.push(prop('sea-turtle', 9, 29, { y: 9.5, rotY: -1.1, motion: { kind: 'float', speed: 0.45 }, options: { length: 4.8, seed: 5 } }));
  items.push(
    prop('info-placard', -10, 38, {
      rotY: facing(-10, 38, 0, 48),
      options: {
        eyebrow: 'Coral is an animal', title: 'A city built by polyps', accent: '#e8a04e',
        body: 'Every coral here is a colony of tiny animals called polyps, each one like a very small sea anemone. A polyp builds a cup of limestone under itself. When it dies, the next one builds on top. All the rock you can see was made that way, and only the thin skin on the outside is alive.',
      },
    }),
  );

  // --- 2. Clownfish home ----------------------------------------------------
  bommie(-52, 34, 9, 7.5, 26, 122);
  items.push(prop('sea-anemone', -40, 29, { options: { radius: 3.1, seed: 57 } }));
  items.push(prop('clownfish-school', -40, 29, { y: 3.2, motion: { kind: 'bob', speed: 1.2 }, options: { count: 8, radius: 3.6, height: 2.4, seed: 59 } }));
  items.push(prop('plate-coral', -46, 22, { options: { radius: 3.6, seed: 309 } }));
  staghorn(-34, 20, 4.6, 3);
  items.push(prop('tube-sponge', -45, 41, { options: { height: 4, seed: 51 } }));
  items.push(
    prop('info-placard', -32.5, 24.5, {
      rotY: facing(-32.5, 24.5, -27, 37),
      options: {
        eyebrow: 'Clownfish and anemone', title: 'A house that stings', accent: '#e8734a',
        body: 'Those tentacles sting every other fish that touches them. The clownfish wears a coat of mucus that stops them firing, so it gets a house nothing can follow it into — and in return it chases off the fish that eat anemones. Neither one survives long alone.',
      },
    }),
  );

  // --- 3. Giant clams -------------------------------------------------------
  bommie(-68, -16, 11, 8.5, 34, 129);
  bommie(-60, 4, 7, 5.5, 20, 136);
  items.push(prop('giant-clam', -51, -13, { rotY: facing(-51, -13, -38, -6), options: { size: 3.6, seed: 53 } }));
  items.push(prop('giant-clam', -53, -22, { rotY: facing(-53, -22, -38, -6), options: { size: 2.8, seed: 55 } }));
  items.push(prop('sea-fan', -56, -6, { rotY: 1.1, options: { height: 5.4, seed: 47 } }));
  items.push(prop('brain-coral', -46, -24, { options: { radius: 2.6, seed: 43 } }));
  staghorn(-49, -1, 4.6, 5);
  items.push(prop('potato-cod', -45, -17, { y: 5.2, rotY: 0.9, motion: { kind: 'float', speed: 0.4 }, options: { length: 5.2, seed: 17 } }));
  // The database has this animal by itself; a day octopus on the rubble is a real thing to find here.
  items.push(model('octopus', -43, -9.5, { rotY: facing(-43, -9.5, -36, -4), scale: 0.5 }));

  // --- 4. Manta highway -------------------------------------------------------
  // It crosses in front of the stop, 40ft of open water each way, high enough to walk under.
  items.push(prop('manta-ray', -20, -58, { y: 10, rotY: Math.PI / 2, homeFromRecord: true, options: { span: 14, seed: 11 } }));
  bommie(-42, -58, 12, 9.5, 36, 143);
  bommie(4, -86, 13, 9, 34, 150);
  bommie(34, -72, 10, 7, 26, 157);
  staghorn(-30, -50, 5.4, 6);
  items.push(prop('reef-fish-school', 6, -74, { y: 9, motion: { kind: 'float', speed: 0.6 }, options: { count: 34, radius: 8, seed: 75, heading: -1.2 } }));
  items.push(
    activity(-27, -46, {
      number: 1, rotY: facing(-27, -46, -17, -34), accent: '#2b3442',
      title: 'Fly the manta past the reef',
      target: 'Click the manta ray → Program.',
      steps: [
        ctrlStep('forever'),
        moveStep('glide 40 feet over 6 seconds', 1),
        moveStep('rotate 180 degrees', 1),
        moveStep('glide 40 feet over 6 seconds', 1),
        moveStep('rotate 180 degrees', 1),
      ],
      tip: 'Mantas really do patrol the same cleaning stations day after day, hovering while little wrasse pick parasites off them. Put a move up by 2 feet after one glide and move up by -2 after the other, and it rises and falls as it goes — they do that too.',
    }),
  );
  items.push(
    prop('info-placard', 2, -44, {
      rotY: facing(2, -44, -11, -34),
      options: {
        eyebrow: 'Reef manta', title: 'Fifteen feet across', accent: '#2b3442',
        body: 'It swims by flapping its whole body like a wing, and feeds by cruising with its mouth wide open, filtering plankton. The two rolled fins on its head funnel water in. Every manta’s belly spots are unique, so researchers identify individuals the way we use fingerprints.',
      },
    }),
  );

  // --- 5. The bleached reef ----------------------------------------------
  // Right beside a living thicket, so the two are seen together. Half the Barrier Reef's
  // shallow coral died in the 2016 and 2017 bleaching events.
  items.push(prop('bleached-patch', 50, -40, { options: { size: 17, seed: 23 } }));
  staghorn(43, -50, 5.6, 8, { bleached: true, seed: 205 });
  staghorn(58, -30, 5, 9, { bleached: true, seed: 207 });
  items.push(prop('plate-coral', 41, -39, { options: { radius: 3.4, bleached: true, seed: 305 } }));
  staghorn(44.5, -28.5, 5, 0);
  bommie(66, -52, 10, 7.5, 0, 164);
  items.push(
    activity(50, -19, {
      number: 2, rotY: facing(50, -19, 32, -30), accent: '#e8a04e',
      title: 'Bleach a coral, then bring it back',
      target: 'Click the healthy staghorn thicket next to this board → Program.',
      steps: [
        ctrlStep('forever'),
        lookStep('change color to #ffffff', 1),
        lookStep('set opacity to 55 %', 1),
        ctrlStep('wait 3 seconds', 1),
        lookStep('change color to #c98a4e', 1),
        lookStep('set opacity to 100 %', 1),
        ctrlStep('wait 3 seconds', 1),
      ],
      tip: 'It goes pale AND thin, because a bleached coral has lost the algae living inside it — that is where both its colour and most of its food came from. The timing is the real lesson: warming turns it white in weeks, and recovery, if it comes at all, takes ten to fifteen years. Make the white wait twenty times longer and you have modelled it honestly.',
    }),
  );
  items.push(
    prop('info-placard', 34.5, -46, {
      rotY: facing(34.5, -46, 27, -34),
      options: {
        eyebrow: 'The white section is not a species', title: 'Bleaching', accent: '#e8e4d8',
        body: 'Coral is an animal that farms algae inside itself, and the algae give it both its colour and most of its food. When the water gets too warm the coral expels them and turns bone white. It is not dead yet at that point — it is starving, and it can recover if the water cools quickly enough. In 2016 and 2017 much of it did not.',
      },
    }),
  );

  // --- 6. The seagrass, and the turtle that eats it ------------------------------
  items.push(prop('seagrass-patch', 66, 10, { options: { radius: 13, count: 170, seed: 61 } }));
  items.push(prop('seagrass-patch', 82, -8, { options: { radius: 11, count: 110, seed: 63 } }));
  items.push(prop('sea-turtle', 54, 9, { y: 2.4, rotY: -0.9, motion: { kind: 'float', speed: 0.35 }, options: { length: 4.6, seed: 9 } }));
  items.push(prop('sea-urchin', 50, 3, { options: { seed: 65 } }));
  items.push(prop('sea-cucumber', 52, 19, { rotY: 0.7, options: { seed: 67 } }));
  items.push(prop('starfish', 47, 14, { rotY: 1.2, options: { seed: 69 } }));
  items.push(prop('starfish', 55, -3, { rotY: -0.6, options: { seed: 71 } }));
  items.push(
    prop('info-placard', 50.5, 24, {
      rotY: facing(50.5, 24, 40, 14),
      options: {
        eyebrow: 'Green sea turtle', title: 'Older than you would guess', accent: '#5c6b3f',
        body: 'They take 25 to 50 years to become adults and can live past 80. A female returns to lay eggs on the same beach she hatched on, navigating by the Earth’s magnetic field. Note the flat shell and the huge front flippers — a domed shell and small feet would make this a tortoise.',
      },
    }),
  );

  // --- 7. The whole reef, seen from above ------------------------------------------
  // What you have just swum through, as a model small enough to see all of.
  items.push(model('great-barrier-reef', 44, 48, { rotY: facing(44, 48, 27, 57) }));
  items.push(model('coral-atoll', 38, 33, { rotY: facing(38, 33, 26, 48), scale: 0.8 }));

  // --- The edge of the reef -------------------------------------------------------
  items.push(prop('reef-horizon', 0, -14, { options: { radius: 118, count: 15, seed: 71 } }));
  items.push(prop('reef-shark', 20, -44, { y: 16, rotY: -0.8, motion: { kind: 'float', speed: 0.4 }, options: { length: 6, seed: 21 } }));
  items.push(prop('reef-shark', 74, -34, { y: 17, rotY: -1.2, motion: { kind: 'float', speed: 0.3 }, options: { length: 4.6, seed: 25 } }));

  items.push(...browserStation(13, 73, { faceX: SP.x, faceZ: SP.z }));

  // --- Lighting -----------------------------------------------------------
  // ONE orb, buried behind the reef. Open water gives a light source nothing to be
  // attached to, so a visible orb reads as a glowing ball hanging in mid-water.
  items.push(orb(-62, -24, 3, ORB_WHITE));

  return {
    theme: 'reef', spawn: { ...SP, yaw: 0 }, items,
    trail: {
      surface: 'sand', color: 0xf3e6c4, trim: 0xd98f7a, posts: 'white', ground: '#e9dfc0',
      features: [
        { x: 0, z: 8, r: 17, color: '#e79a83' }, { x: -58, z: 34, r: 12, color: '#e79a83' }, { x: -66, z: -14, r: 15, color: '#e79a83' },
        { x: -42, z: -60, r: 14, color: '#e79a83' }, { x: 14, z: -82, r: 20, r2: 13, color: '#e79a83' },
        { x: 52, z: -40, r: 15, color: '#ffffff' }, { x: 72, z: 4, r: 17, color: '#8fbf6a' },
      ],
      stops: [
        { title: 'The Living Reef', icon: '🪸', view: [0, 50, 0, 14, 6] },
        { title: 'Clownfish Home', icon: '🐠', view: [-26, 38, -41, 29, 3.4], side: -1 },
        { title: 'Giant Clams', icon: '🐚', view: [-35, -4, -52, -16, 3], via: [[-26, 20]] },
        { title: 'Manta Highway', icon: '🌊', view: [-13, -33, -2, -62, 9] },
        { title: 'The Bleached Reef', icon: '🤍', view: [28, -32, 48, -36, 3], side: -1 },
        { title: 'Turtle Meadow', icon: '🐢', view: [39, 13, 60, 8, 3.4], via: [[30, -10]] },
        { title: 'The Whole Reef', icon: '🗺️', view: [26, 59, 42, 46, 3], via: [[25, 34]] },
      ],
    },
  };
}
