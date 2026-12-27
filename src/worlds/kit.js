// What a world layout is written with: one helper per kind of thing a world can hold. WorldPresets.js
// turns what these return into records. Node-safe: tools/export-preset-world.mjs runs layouts in node.
import { compile as compileText } from '../textcode/compile.js';
import { WEB_BROWSER_DEFAULT_URL } from '../config.js';
import { createBlockInstance } from '../BlockDefs.js';
import { MODEL_BY_ID } from '../models/catalog.js';

// Interior floors sit on a stylobate, so anything placed INSIDE a building has to be
// lifted to the finished floor rather than to the terrain. These two numbers must
// track museumHall()/libraryHall(): steps + floor slab thickness.
export const MUSEUM_FLOOR = 1.7;
export const LIBRARY_FLOOR = 1.55;

export const ORB_WARM = '#f2a541';
export const ORB_WHITE = '#f5f5f5';
export const ORB_BLUE = '#3d8bf2';
export const ORB_ROSE = '#e0455f';

// ---------------------------------------------------------------------------
// Layout entry helpers -- each returns a plain object the materializer turns into a
// record. `y` is height ABOVE THE TERRAIN at that spot unless `absoluteY` is set.
// ---------------------------------------------------------------------------

export function prop(name, x, z, {
  y = 0, rotY = 0, rotX = 0, absoluteY = false, scale = 1, options = {}, program = null,
  programJs = null, homeFromRecord = false, programIdle = false, programQuiet = false,
  text = null, level = 1, objectName = null, motion = null, noShadow = false,
} = {}) {
  // `text` ships a TYPED program: compiled to blocks here, at build time, with the text kept
  // beside them so the Program panel opens on what was written. A line that does not compile
  // throws, so a typo in a layout fails the build instead of shipping a broken exhibit.
  let programText = null;
  if (text != null) {
    const result = compileText(text, level);
    if (!result.ok) {
      throw new Error(`prop ${name}: its text program has a problem: ${result.diagnostics.map((d) => `line ${d.line} ${d.title}`).join('; ')}`);
    }
    program = result.blocks;
    programText = text;
  }
  return {
    kind: 'preset-prop', prop: name, options, x, z, y, rotY, rotX, absoluteY, scale,
    program, programJs, homeFromRecord, programIdle, programQuiet,
    programText, programLevel: programText != null ? level : null, objectName, motion, noShadow,
  };
}

// A model from the Model Database, standing in a world as the same `catalog-model` record a student gets
// from the Models button: a hammer, an Info Sign and all. Use one wherever the database has the thing.
// Everything prop() takes works here too, programs and `motion` included. `rotY` is the way its BEST side
// faces (so facing(x, z, viewerX, viewerZ) is right for any of them), and `scale` multiplies the size the
// Models button places it at. `y` is feet above wherever its card already seats it.
// `square: true` leaves out the card's own three-quarter turn, for a thing that has to line up with a building.
export function model(id, x, z, options = {}) {
  const entry = MODEL_BY_ID.get(id);
  if (!entry) throw new Error(`No model called "${id}" in the Model Database`);
  const { scale = 1, rotY = 0, y = 0, square = false } = options;
  return {
    ...prop(id, x, z, options),
    kind: 'catalog-model', model: id,
    scale: (entry.scale ?? 1) * scale,
    rotY: rotY + (square ? 0 : entry.yaw || 0),
    y: y + (entry.hover || 0) * scale,
    ...(entry.seat ? { seat: 10 } : {}),
  };
}

// One block for a program shipped ON a prop (see `program` above).
//
// Built through createBlockInstance() rather than written as an object literal, and that
// matters for more than tidiness: it stamps a fresh uuid and fills in EVERY param from
// the block's own schema. A hand-written `{ type: 'rotate', params: { degrees: 2 } }`
// looks complete and is not -- the moment a student opens it in the editor, any param
// the literal forgot renders as an empty field, and re-saving writes that back.
export function block(type, params = {}, children) {
  const b = createBlockInstance(type);
  Object.assign(b.params, params);
  if (children) b.children = children;
  return b;
}

// A real building piece with a hammer over it, as the Build button places one: 2 feet across, `size` in twos.
export function shape(kind, x, z, { color = '#ffd23c', size = [1, 1, 1], rotY = 0, y = size[1] } = {}) {
  return { kind: 'primitive', shape: kind, color, size, x, z, y, rotY };
}

// Something already built out of those pieces, as one object: what Render Model makes of a cluster.
// `parts` are { shape, color, position, size, turn } with the origin on the ground under the middle.
export function built(parts, x, z, options = {}) {
  return {
    ...prop('built-model', x, z, options), kind: 'built-model',
    parts: parts.map(({ shape: s, color, position, size = [1, 1, 1], turn = [0, 0, 0] }) => ({ shape: s, color, fileIndex: null, position, rotation: turn, scale: size })),
  };
}

// An Edusim Stage that is a thing to play with rather than the world's introduction: `key` names a project in
// public/intros/, exactly as an intro stage's does.
export function stage(key, x, z, { title = 'A stage', rotY = 0, y = 0, autoplay = false, size = 'small' } = {}) {
  return { kind: 'stages-project', intro: key, title, autoplay, size, x, z, y, rotY };
}

export function orb(x, z, y, color = ORB_WHITE) {
  return { kind: 'light-orb', color, x, z, y };
}

// The yaw that turns a prop at (x, z) to FACE the point (tx, tz) -- normally the spawn.
//
// atan2(dx, dz), not atan2(dz, dx), and not the camera's formula either. A plain
// Object3D's forward is its own +Z, so this is the same arithmetic browserStation() has
// always used; a CAMERA looks down its own -Z and needs atan2(-dx, -dz) instead. Mixing
// the two is easy and silent -- it shipped five signs facing backwards in one world, each
// presenting its blank side to the arrival -- so every layout that turns something toward
// the player goes through this rather than through a hand-guessed constant.
export function facing(x, z, tx = 0, tz = 0) {
  return Math.atan2(tx - x, tz - z);
}

// One of the three assets fetched from public/ (`startup-library` / `startup-tree` /
// `startup-billboard`). These are the project's own downloaded .obj/.png files, reused
// here at park scale.
//
// Sized by `height` IN FEET, never by a scale factor: the transform's scale is applied
// wholesale on rehydration and would wipe out the loaders' own height normalization,
// so a scale factor here would silently mean "N times the model's raw authored size".
// WorldStore re-normalizes to this height and then seats the model's base on the
// ground. See ModelLoader.scaleToHeight()/seatBaseAt().
export function asset(kind, x, z, { height, y = 0, rotY = 0, options } = {}) {
  return { kind, x, z, y, rotY, height, options };
}

// ---------------------------------------------------------------------------
// Programming activities
// ---------------------------------------------------------------------------

// One block on an activity board, in the colour of its palette category.
export const ctrlStep = (text, depth = 0) => ({ cat: 'control', text, depth });
export const moveStep = (text, depth = 0) => ({ cat: 'motion', text, depth });
export const lookStep = (text, depth = 0) => ({ cat: 'look', text, depth });
export const mathStep = (text, depth = 0) => ({ cat: 'math', text, depth });

// A challenge board pointed at one particular object in the world.
//
// Every sequence written on these boards has been checked against what the blocks
// ACTUALLY do, which is a real constraint: `move X/Y/Z` shift an object along the
// WORLD axes, not along its own facing. Rotating something therefore does not change
// which way it will travel -- so "drive in a square" is not writable with these blocks,
// and every patrol here is instead an out-and-back along one axis, with a `rotate 180`
// in the middle so the thing is facing the way it is going. That is a more honest
// lesson anyway: it is exactly the difference between turning and moving.
export function activity(x, z, { number, title, target, steps, tip, rotY = 0, accent, y = 0 }) {
  return prop('activity-board', x, z, { rotY, y, options: { number, title, target, steps, tip, accent } });
}

// Feet from the ground to the CENTRE of a browser panel. WEB_BROWSER_HEIGHT is 2.6, so
// this puts the bottom edge at 2.7ft and the top at 5.3ft -- straddling a 5ft student's
// eye line, which is where a real information kiosk puts its screen.
export const BROWSER_CENTRE_Y = 4;

// A live web browser panel on a stand, placed so a student walks straight into it.
//
// TWO records, not one: the panel (a `web-browser`, rebuilt from nothing but its URL)
// and the kiosk under it (an ordinary `preset-prop`). They are deliberately separate
// objects -- a browser panel is one bezel mesh that the whole Size/Move/Program and
// persistence machinery already understands, and folding scenery into it would mean
// every one of those paths growing a special case for this one kind.
//
// `faceX`/`faceZ` is what the panel turns to face, normally the world's spawn point.
// Both the panel and the stand take that same yaw, since the stand's surround is built
// around the panel's own plane.
// `y` lifts the whole station onto a raised deck -- New York's sidewalk is a 6in slab of
// its own, and a kiosk seated on the terrain under it stands half-buried in concrete.
export function browserStation(x, z, { faceX = 0, faceZ = 0, url = WEB_BROWSER_DEFAULT_URL, y = 0 } = {}) {
  // atan2(dx, dz), not atan2(dz, dx): a plain Object3D's +Z is its facing direction,
  // and the bezel's PlaneGeometry is authored in the XY plane looking down +Z.
  const rotY = Math.atan2(faceX - x, faceZ - z);
  return [
    prop('browser-kiosk', x, z, { y, rotY, options: { centreY: BROWSER_CENTRE_Y } }),
    { kind: 'web-browser', x, z, y: BROWSER_CENTRE_Y + y, rotY, url },
  ];
}

// ---------------------------------------------------------------------------
// The trail: how a student finds their way round
// ---------------------------------------------------------------------------
//
// A layout returns `trail` beside its items, and expandTrail() makes the map board, the numbered posts and
// the path from it, and puts the arrival furniture where every world has it. One statement, three things
// that cannot disagree.
//
//   trail: {
//     surface: 'gravel',            the path (PATH_SURFACES in props/TrailProps.js), or false to lay none
//     width: 5.5, posts: 'timber',  posts: timber | metal | white
//     mapSide: -1,                  which side of the arrival the map stands on: -1 left, 1 right
//     ground: '#a9d68a',            the map's own ground colour, and `features` to draw on it:
//     features: [{ x, z, r }, { x, z, w, d, turn }], each with a color
//     floorAt: (x, z) => 0,         feet above the terrain, where there is a floor or a deck
//     loop: false,                  true brings the path back to the start
//     quiet: true,                  no board, no posts, no path: only the Map control on screen. For a
//                                   world that must hold nothing a real place would not (Turkle Street)
//     stops: [{
//       title: 'The Pond', icon: '🦆',
//       view: [x, z, lookX, lookZ, lookY],   where to stand, and what to look at (lookY: feet up, 4.5)
//       via: [[x, z]],              points the path goes through on the way here
//       post: [x, z] or side: -1,   where the numbered post stands (default: ahead, just to the right)
//       pin: [x, z],                where the number goes on the map (default: what you look at)
//     }],
//   }

/** Where the arrival furniture stands in every world, so a student learns it once. */
export function arrivalSpots(spawn, mapSide = -1) {
  const yaw = spawn.yaw || 0;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const at = (ahead, right) => [spawn.x + fx * ahead + rx * right, spawn.z + fz * ahead + rz * right];
  return {
    map: at(12.2, 8 * mapSide), // 33 degrees off the view
    intro: at(14.5, -9.6 * mapSide), // 33 degrees, on the other side
    kiosk: at(2.5, -13 * mapSide), // past the edge of the first view: turn and it is there
    home: at(-17, 0), // straight behind: the portal back to the Grand Pavilion
  };
}

// A smooth line through the points, with a sample every `step` feet.
function smoothPath(points, step = 2.6) {
  const p = points.filter((q, i) => !i || Math.hypot(q[0] - points[i - 1][0], q[1] - points[i - 1][1]) > 0.6);
  if (p.length < 2) return p;
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    const length = Math.hypot(c[0] - b[0], c[1] - b[1]);
    // Tangents held to the span's own length, or a short hop beside a long one loops back on itself.
    const tangent = (u, v, w) => {
      const l1 = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, l2 = Math.hypot(w[0] - v[0], w[1] - v[1]) || 1;
      const t = [(v[0] - u[0]) / l1 + (w[0] - v[0]) / l2, (v[1] - u[1]) / l1 + (w[1] - v[1]) / l2];
      const l = Math.hypot(t[0], t[1]) || 1;
      return [(t[0] / l) * length * 0.9, (t[1] / l) * length * 0.9];
    };
    const m0 = i ? tangent(a, b, c) : [c[0] - b[0], c[1] - b[1]];
    const m1 = i < p.length - 2 ? tangent(b, c, d) : [c[0] - b[0], c[1] - b[1]];
    const n = Math.max(2, Math.round(length / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((e) => (2 * t3 - 3 * t2 + 1) * b[e] + (t3 - 2 * t2 + t) * m0[e] + (-2 * t3 + 3 * t2) * c[e] + (t3 - t2) * m1[e]));
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

const round = (v) => Math.round(v * 100) / 100;

export function expandTrail(layout, { label, groundHeightAt }) {
  const trail = layout.trail;
  if (!trail?.stops?.length) return [];
  const { spawn } = layout;
  const yaw = spawn.yaw || 0;
  const floorAt = trail.floorAt || (() => 0);
  const spots = arrivalSpots(spawn, trail.mapSide || -1);
  const mapAt = trail.map || spots.map;
  const posts = trail.posts || 'timber';
  const out = [];

  const waypoints = [[spawn.x, spawn.z]];
  for (const stop of trail.stops) {
    if (stop.offPath) continue;
    waypoints.push(...(stop.via || []), [stop.view[0], stop.view[1]]);
  }
  if (trail.loop) waypoints.push(...(trail.via || []), [spawn.x, spawn.z]);
  const line = smoothPath(waypoints).map(([x, z]) => [round(x), round(z)]);

  if (trail.surface !== false && !trail.quiet) {
    const half = (trail.width || 5.5) / 2;
    const heights = line.map(([x, z], i) => {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
      return [-1, 1].map((s) => {
        const px = x - tz * s * half, pz = z + tx * s * half;
        return round(groundHeightAt(px, pz) + floorAt(px, pz));
      });
    });
    const { surface = 'gravel', width = 5.5, color, trim } = trail;
    out.push(prop('trail-path', 0, 0, {
      absoluteY: true,
      options: { points: line, heights, surface, width, ...(color != null ? { color } : {}), ...(trim != null ? { trim } : {}) },
    }));
  }

  const stops = trail.stops.map((stop, i) => {
    const [vx, vz, lx, lz] = stop.view;
    return { number: i + 1, title: stop.title, x: round(stop.pin?.[0] ?? lx), z: round(stop.pin?.[1] ?? lz), ...(stop.color ? { color: stop.color } : {}), vx, vz, lx, lz };
  });
  out.push(prop('trail-map', mapAt[0], mapAt[1], {
    y: floorAt(...mapAt),
    rotY: facing(mapAt[0], mapAt[1], spawn.x, spawn.z),
    options: {
      title: trail.title || label,
      you: [round(spawn.x), round(spawn.z)],
      yaw: round(yaw),
      // The map needs the shape of the path, not every stone of it.
      path: line.filter((_, i) => i % 3 === 0 || i === line.length - 1).map((p) => p.map((v) => Math.round(v * 10) / 10)),
      stops: stops.map(({ number, title, x, z, color }, i) => ({
        number, title, x, z, ...(color ? { color } : {}), ...(trail.quiet ? { view: trail.stops[i].view.map(round) } : {}),
      })),
      ...(trail.quiet ? { quiet: true } : {}),
      posts,
      ...(trail.ground ? { ground: trail.ground } : {}),
      ...(trail.features ? { features: trail.features } : {}),
    },
  }));

  if (!trail.quiet) stops.forEach((s, i) => {
    const stop = trail.stops[i];
    const l = Math.hypot(s.lx - s.vx, s.lz - s.vz) || 1;
    const dx = (s.lx - s.vx) / l, dz = (s.lz - s.vz) / l;
    const side = stop.side || 1;
    const [px, pz] = stop.post || [s.vx + dx * 9.4 - dz * side * 6.4, s.vz + dz * 9.4 + dx * side * 6.4];
    const next = trail.stops[(i + 1) % trail.stops.length];
    out.push(prop('trail-stop', px, pz, {
      y: floorAt(px, pz),
      rotY: facing(px, pz, s.vx, s.vz),
      options: {
        number: s.number, title: stop.title, posts,
        ...(stop.icon ? { icon: stop.icon } : {}),
        ...(stop.color ? { color: stop.color } : {}),
        next: next === stop ? '' : next.title,
        view: stop.view.map(round),
      },
    }));
  });

  // The web screen stands in the same place in every world.
  if (trail.kiosk !== false) {
    const kiosk = layout.items.find((item) => item.prop === 'browser-kiosk');
    const panel = layout.items.find((item) => item.kind === 'web-browser');
    const [kx, kz] = trail.kiosk || spots.kiosk;
    if (kiosk && panel) {
      const lift = panel.y - (kiosk.y || 0);
      for (const item of [kiosk, panel]) Object.assign(item, { x: kx, z: kz, rotY: facing(kx, kz, spawn.x, spawn.z), y: floorAt(kx, kz) + (item === panel ? lift : 0) });
    }
  }
  const introAt = trail.intro ?? spots.intro; // false: no stage
  layout.intro = introAt && [introAt[0], introAt[1], groundHeightAt(...introAt) + floorAt(...introAt)];
  return out;
}
