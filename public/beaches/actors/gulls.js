// Gulls: they stand on the wet sand and lift off when somebody comes, and a flock hangs over a stroller who has snacks and moves on with them.
// Pure rules in the frame of the caller; three bones each. ESTIMATED: numbers, heights and speeds.
import { hash } from '../../nature/kit.js';

const { sin, cos, atan2, hypot, max, min } = Math;
const FEAR = 9; // metres
const LEG = .16;

/** Fixed places of a flock that rests: n birds round (0, 0), long the row along the shore */
export function resting(n, seed, long = 16) {
  return Array.from({ length: n }, (_, i) => ({ a: (hash(seed, i, 1) - .5) * long, c: (hash(seed, i, 2) - .5) * 3, k: hash(seed, i, 3), up: 0, yaw: hash(seed, i, 4) * .8 - .4 }));
}

/**
 * Moves one gull. q: its state (x, y, z are written), rest: { x, y, z } of its place on the sand, walker: { x, y, z } with snacks or null,
 * danger: metres to the nearest person
 */
export function fly(q, dt, t, rest, walker, danger) {
  const wants = walker || danger < FEAR ? 1 : 0;
  q.up += max(-dt * .35, min(dt * .9, wants - q.up));
  const [x0, y0, z0] = [q.x ?? rest.x, q.y ?? rest.y, q.z ?? rest.z];
  const lift = q.up * q.up * (3 - 2 * q.up);
  const c = walker || rest;
  const turn = t * (.5 + .35 * q.k) * (q.k > .5 ? 1 : -1) + q.k * 40;
  const r = 2.2 + 4.5 * q.k + (walker ? 0 : 7);
  // over a walker they hang on the wind and drop now and then for a crumb
  const dive = walker ? max(0, sin(t * .9 + q.k * 50)) ** 6 * 1.6 : 0;
  const goal = [c.x + cos(turn) * r, c.y + 3.1 + 2.2 * q.k + .4 * sin(t * 1.3 + q.k * 9) - dive, c.z + sin(turn) * r];
  const at = [rest.x + (goal[0] - rest.x) * lift, rest.y + LEG + (goal[1] - rest.y - LEG) * lift, rest.z + (goal[2] - rest.z) * lift];
  const ease = min(1, dt * 3.5);
  q.x = x0 + (at[0] - x0) * ease;
  q.y = y0 + (at[1] - y0) * ease;
  q.z = z0 + (at[2] - z0) * ease;
  const v = hypot(q.x - x0, q.z - z0) / max(dt, 1e-3);
  if (v > .4) {
    const to = atan2(q.x - x0, q.z - z0);
    q.yaw += atan2(sin(to - q.yaw), cos(to - q.yaw)) * min(1, dt * 5);
  }
  q.air = lift;
  return q;
}

export function poseGull(R, b, q, t) {
  const beat = q.air > .05 ? sin(t * (9 + 3 * q.k) + q.k * 30) * (.25 + .45 * max(0, sin(t * .7 + q.k * 20))) + .12 : 0;
  R.body(b, q.x, q.y, q.z, q.yaw, q.air > .05 ? -.05 : -.12, .22 * q.air * sin(t * .8 + q.k * 11));
  // folded wings lie along the back
  const shut = 1 - min(1, q.air * 6);
  R.limb(b + 1, .03, .04, -.02 * shut, 0, beat - 1.45 * shut, 1.2 * shut);
  R.limb(b + 2, -.03, .04, -.02 * shut, 0, -beat + 1.45 * shut, -1.2 * shut);
}
