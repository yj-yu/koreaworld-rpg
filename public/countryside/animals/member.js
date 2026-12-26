// One animal or thing of a herd, ready for the table of the shader, and how it changes from grazing to lying and back.
import { hash } from '../../nature/kit.js';
import { coatIndex, coatOf } from './coats.js';
import { CHANGE, STANDS } from './motion.js';
import { BREEDS, KINDS } from './species.js';

const { max, min } = Math;

/** An animal at a place { x, z, y, sx, sz }. free: may step aside for people (not in a pen), roam: overrides the radius of its walks */
export function animal(breed, at, seed, { yaw = 0, place = 'pasture', free = true, roam = BREEDS[breed].roam } = {}) {
  const B = BREEDS[breed];
  const draw = hash(seed, 1, 21);
  return {
    kind: B.kind, breed, place, ...at, yaw, roam, free, draw,
    seed: .02 + .96 * hash(seed, 2, 21),
    size: B.size[0] + (B.size[1] - B.size[0]) * hash(seed, 3, 21),
    coat: coatIndex(coatOf(breed, hash(seed, 4, 21))),
    pose: null, tau: 0, since: 0,
  };
}

const still = { lie: 0, down: 0, run: 0 };

/** A fence, a coop or a heap of feed */
export function thing(kind, coat, at, yaw) {
  return { kind, breed: '', place: '', ...at, yaw, roam: 0, free: false, draw: 0, seed: .5, size: 1, coat: coatIndex(coat), pose: still, was: still, tau: 0, since: -1e3 };
}

/** Time on the way of an animal at a moment */
export const wayTime = (a, now) => a.tau + a.pose.run * (now - a.since);

/** Whether it stands between two walks */
function stands(a, now) {
  if (!a.roam || !a.pose.run) return true;
  const { cycle } = KINDS[a.kind];
  return wayTime(a, now) / cycle % 1 > STANDS;
}

/** What is left of the last change: lie and down as they are drawn now */
function shown(a, now) {
  const t = max(0, min(1, (now - a.since) / CHANGE));
  const k = t * t * (3 - 2 * t);
  return { lie: a.was.lie + (a.pose.lie - a.was.lie) * k, down: a.was.down + (a.pose.down - a.was.down) * k };
}

/** Lets an animal do something else from now on. at once: when nobody saw it before. true when its line of the table has changed */
export function change(a, pose, now, atOnce) {
  const p = a.pose;
  if (p && p.lie === pose.lie && p.down === pose.down && p.run === pose.run) return false;
  if (!p || atOnce) {
    const { cycle } = KINDS[a.kind];
    a.tau = cycle * (Math.floor(a.seed * 50) + STANDS + (1 - STANDS) * a.draw * .98);
    a.was = pose;
  } else {
    if (!stands(a, now)) return false; // first to the end of its steps
    const last = shown(a, now);
    a.tau = wayTime(a, now);
    a.was = last;
  }
  a.pose = pose;
  a.since = now;
  return true;
}

/** Writes an animal into line i of the table, places counted from [ox, oz]. shape: its row in shapes.js */
export function writeLine(table, i, a, shape, ox, oz) {
  table.set([
    a.x - ox, a.y, a.z - oz, a.seed,
    a.sx, a.sz, a.roam, a.free ? 1 : 0,
    a.tau, a.since, a.pose.run, a.size,
    a.was.lie, a.pose.lie, a.was.down, a.pose.down,
    a.yaw, shape, a.coat, 0,
  ], i * 20);
}
