import * as THREE from 'three';
import { standard, canvasTexture, mesh } from '../../PropKit.js';
import { mergeParts, extrudeOutline, roundedOutline } from '../LoftKit.js';
import { lathe, tube } from '../../models/ModelKit.js';

// The maker space's own palette: moulded plastic in full colour over white and ink.
export const TOY = {
  white: 0xf3f6f8, ink: 0x22303f, steel: 0x9aa7b3, dark: 0x3b4856, brass: 0xe0a63a,
  cyan: 0x22b3cc, coral: 0xe8503f, lime: 0x74c043, amber: 0xf59f22, violet: 0x8352d9, yellow: 0xffcf3a, sky: 0x4d9bff, pink: 0xf0679e, rubber: 0x2a2f36,
};

/** A box whose every edge and corner is really round, so that a moulded part catches the light along it. */
export function rbox(w, h, d, r = 0.2, s = 3) {
  const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
  const R = Math.min(w / 2, h / 2, d / 2, r), half = 0.5 / n;
  const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  const B = [w / 2 - R, h / 2 - R, d / 2 - R];
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i);
    q.set(p.x - Math.sign(p.x) * half, p.y - Math.sign(p.y) * half, p.z - Math.sign(p.z) * half);
    // The middle strip of every face stays flat; only what is past it rolls over the edge.
    q.set(Math.abs(p.x) > 0.4999 ? q.x : 0, Math.abs(p.y) > 0.4999 ? q.y : 0, Math.abs(p.z) > 0.4999 ? q.z : 0);
    const t = [p.x, p.y, p.z].map((v) => Math.sign(v) * Math.max(0, (Math.abs(v) - half) / (0.5 - half)));
    // t is -1..1 round each edge: raise the two that are not this face's own axis by how far over they are.
    q.set(t[0], t[1], t[2]).normalize();
    P.setXYZ(i, Math.sign(p.x) * B[0] + q.x * R, Math.sign(p.y) * B[1] + q.y * R, Math.sign(p.z) * B[2] + q.z * R);
    N.setXYZ(i, q.x, q.y, q.z);
    UV.setXY(i, P.getX(i) * 0.25 + P.getZ(i) * 0.25, P.getY(i) * 0.25);
  }
  return g;
}

export const plate = (w, h, d, r = 0.2) => extrudeOutline(roundedOutline(w / 2, h / 2, r, 5), d);
/** A lathe turned to lie along Z, its profile's `up` running toward +Z. */
export const turned = (profile, segments = 32) => lathe(profile, segments).rotateX(Math.PI / 2);
export const rod = (a, b, r, sides = 12) => tube([a, b], r, { sides, steps: 1, straight: true, round: 2 });

/** Collects parts by finish, and makes one mesh of each. */
export class Kit {
  constructor() { this.sets = {}; }
  add(finish, geometry, color, position, rotation, extra) {
    (this.sets[finish] ||= []).push({ geometry, color, position, rotation, ...extra });
    return this;
  }
  meshes({ shadows = true } = {}) {
    const FINISH = {
      plastic: { roughness: 0.3, metalness: 0.03 },
      metal: { roughness: 0.36, metalness: 0.42 },
      matte: { roughness: 0.8, metalness: 0 },
    };
    return Object.entries(this.sets).map(([finish, parts]) => {
      if (finish === 'glow') {
        // Unlit, so that every lamp keeps its own colour: an emissive is one colour for a whole material.
        const m = new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ vertexColors: true }));
        return m;
      }
      const m = mesh(mergeParts(parts), standard({ vertexColors: true, ...FINISH[finish] }));
      m.castShadow = shadows;
      return m;
    });
  }
  into(group, opts) { group.add(...this.meshes(opts)); return group; }
}

export const FONT = '"Fredoka", "Trebuchet MS", "Helvetica Neue", sans-serif';

/** A lit screen or sign: it has to read in shade and in full sun, so it carries most of its own light. */
export function screen(w, h, px, paint, { glow = 0.55, geometry = null } = {}) {
  const texture = canvasTexture(px, Math.round((px * h) / w), paint);
  const m = new THREE.Mesh(geometry || new THREE.PlaneGeometry(w, h), standard({ map: texture, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.5 }));
  return m;
}

export function fitText(ctx, text, max, size, weight = 700) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${FONT}`; s -= 2; } while (s > 10 && ctx.measureText(text).width > max);
  return s;
}

/**
 * A gear that can run against another of the same module (feet of pitch diameter per tooth). LoftKit's
 * `gearWheel` has teeth wider than the gaps between them, which is right for a gear on its own and passes
 * straight through its neighbour in a pair.
 */
export function cutGear(teeth, module, thickness) {
  const r = (teeth * module) / 2, pitch = (Math.PI * 2) / teeth, pts = [];
  for (let i = 0; i < teeth; i++) {
    const c = i * pitch;
    for (const [w, d] of [[-0.3, -1.1], [-0.225, 0], [-0.125, 0.9], [0.125, 0.9], [0.225, 0], [0.3, -1.1], [0.5, -1.15]]) {
      pts.push([Math.cos(c + w * pitch) * (r + d * module), Math.sin(c + w * pitch) * (r + d * module)]);
    }
  }
  return extrudeOutline(pts, thickness);
}
