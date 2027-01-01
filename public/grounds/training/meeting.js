// Where people and dogs meet in a dog park: an open place inside its lock, off the obstacles and with no fence between. The same for the owners (countryside/people)
// and their dogs (countryside/animals). ESTIMATED: that they stand together some way in from the lock.
import { hash } from '../../nature/kit.js';
import { store } from './real.js';
import { boxOf } from './format.js';

export const AROUND = 45; // metres from a lock within which its things lie
const FREE = 2.6;         // metres round the place without anything
const STEPS = [6, 8.5, 11, 14, 18, 5];
const TURNS = [0, .4, -.4, .8, -.8, 1.15, -1.15];
const { abs, cos, hypot, sin } = Math;

/** Metres from a place to the ground a thing covers */
function gapTo(thing, x, z) {
  const [w, d] = boxOf(thing);
  const [c, s, dx, dz] = [cos(thing.yaw), sin(thing.yaw), x - thing.x, z - thing.z];
  return hypot(Math.max(0, abs(c * dx - s * dz) - w / 2), Math.max(0, abs(s * dx + c * dz) - d / 2));
}

/** Whether the way from a to b is clear of all fences */
export function clearWay(things, a, b) {
  const n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / .4);
  const fences = things.filter(t => t.kind === 'fence');
  for (let i = 0; i <= n; i++) {
    const [x, z] = [0, 1].map(k => a[k] + (b[k] - a[k]) * i / n);
    if (fences.some(t => gapTo(t, x, z) < .35)) return false;
  }
  return true;
}

/** Whether [x, z] is free of things by a margin */
export const open = (things, x, z, margin) => things.every(t => gapTo(t, x, z) > margin);

/** { x, z, things } inside the lock, or null */
export function meetingAt(lock) {
  const things = store.near(lock.x, lock.z, AROUND);
  const start = [lock.x - 1.9 * sin(lock.yaw), lock.z - 1.9 * cos(lock.yaw)]; // v of the lock looks outwards
  const flip = hash(lock.seed, 1, 231) < .5 ? -1 : 1;
  for (const long of STEPS) {
    for (const turn of TURNS) {
      const way = lock.yaw + Math.PI + flip * turn;
      const [x, z] = [start[0] + long * sin(way), start[1] + long * cos(way)];
      if (open(things, x, z, FREE) && clearWay(things, start, [x, z])) return { x, z, things };
    }
  }
  return null;
}
