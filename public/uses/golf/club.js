// The club in the hands: a stick that swings from the hands across the body, its head at the ball when it hangs. A part of a mesh of kit.js, its origin at the hands.
//   Right-handed: the player looks across the way of the ball, which goes to their left. ESTIMATED: the lengths of the clubs.
import { toLeft, wayOf } from '../kit.js';

export const HANDS = { ahead: .26, up: .92, aside: .045 }; // as tests/uses-moves.mjs measures them
const LEAN = .3;      // radians the club leans away from the body
export const REACH = HANDS.ahead + HANDS.up * Math.tan(LEAN); // metres from the feet to the ball

/** kind: 'putter', 'driver' or 'iron' */
export function club(T, THREE, b, kind) {
  const long = HANDS.up / Math.cos(LEAN);
  T.geo(b, new THREE.CylinderGeometry(.014, .012, .26, 7), 0x25282b, 0, .03, 0);
  T.geo(b, new THREE.CylinderGeometry(.006, .006, long - .1, 6), 0xb9bfc3, 0, -long / 2 + .02, 0);
  if (kind === 'driver') T.geo(b, new THREE.SphereGeometry(.055, 10, 7), 0x23272c, 0, -long + .045, .03);
  else T.box(b, kind === 'putter' ? 0x4a5055 : 0xaab0b4, 0, -long + .025, .035, kind === 'putter' ? .025 : .018, .04, kind === 'putter' ? .11 : .08);
}

/** Where one stands for a ball at (x, z) that is to go along yaw: { x, z, yaw } */
export function stance(x, z, yaw) {
  const facing = yaw - Math.PI / 2;
  const [fx, fz] = wayOf(facing);
  const [lx, lz] = toLeft(facing);
  return { x: x - fx * REACH - lx * HANDS.aside, z: z - fz * REACH - lz * HANDS.aside, yaw: facing };
}

/** a: how far it has swung, towards the ball's way above 0 */
export function hold(rig, b, at, ground, a) {
  const [fx, fz] = wayOf(at.yaw);
  const [lx, lz] = toLeft(at.yaw);
  const back = 1 - Math.cos(a);
  const [aside, lift, ahead] = [HANDS.aside + .33 * Math.sin(a), .35 * back, HANDS.ahead - .07 * back];
  rig.put(b, at.x + fx * ahead + lx * aside, ground + HANDS.up + lift, at.z + fz * ahead + lz * aside, at.yaw, -LEAN, a);
}
