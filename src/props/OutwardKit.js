// LoftKit's `tube`, `chain` and `sweepProfile` were wound inward until 2026-12-26 and this file turned them. They
// are right at the source now, and tools/check-winding.mjs says so, so this only passes them on.
export { tube, chain, sweepProfile } from './LoftKit.js';

// Turns a geometry inside out, for anything built the other way round.
export function turned(geometry) {
  const { index } = geometry, n = geometry.attributes.normal;
  for (let i = 0; i < index.count; i += 3) { const b = index.getX(i + 1); index.setX(i + 1, index.getX(i + 2)); index.setX(i + 2, b); }
  for (let i = 0; i < n.array.length; i++) n.array[i] = -n.array[i];
  return geometry;
}
