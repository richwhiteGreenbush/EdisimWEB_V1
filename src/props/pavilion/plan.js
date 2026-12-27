// The Grand Pavilion's plan, in one place: the hall, its floor, its murals and the layout all read it.
// Pure arithmetic, so tools can too.
//
// Everything is a BEARING round the middle of the hall: 0 is the way in (toward +Z), 90 is to the left of a
// student walking in, and so on round. Twelve bays, 30 degrees each: the way in, the ten worlds, and the
// portal to all the others.
export const HALL = {
  bays: 12, radius: 88, // to the piers
  half: 18.6, spring: 11, wallTop: 36, // each bay's great arch
  domeBase: 42, domeRise: 64, eye: 13, // the dome, and the open eye its lantern stands on
  walk: 50, gate: 73, // feet from the middle to the path, and to the portals
};
export const CHORD = HALL.radius * Math.cos(Math.PI / HALL.bays); // from the middle to a bay's own wall
export const BAY_WIDTH = 2 * HALL.radius * Math.sin(Math.PI / HALL.bays);
export const ARCH_TOP = HALL.spring + HALL.half;
const rad = (deg) => (deg * Math.PI) / 180;

/** A place `r` feet out on a bearing, and `right` feet to the right of a student looking outward along it. */
export function around(bearing, r, right = 0) {
  const a = rad(bearing);
  return [-Math.sin(a) * r - Math.cos(a) * right, Math.cos(a) * r - Math.sin(a) * right];
}
/** The yaw that turns something on a bearing to face the middle. */
export const inward = (bearing) => Math.PI - rad(bearing);
