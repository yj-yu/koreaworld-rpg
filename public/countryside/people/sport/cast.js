// Rows for the table of the people (../tasks.js) for those who play, run laps, and for the balls. play.js tells how they move.
import { TASK_NAMES } from '../poses.js';
import { FIGURES } from '../figures.js';
import { outfitOf } from '../dress.js';
import { person } from '../tasks.js';
import { BALL, BEATS, LAP, LAP_HEIGHTS, PLAY, actOf, lapAt } from './play.js';
import { SPORT_THINGS } from './roles.js';

const { PI, hypot, max } = Math;
const mean = (places, k) => places.reduce((sum, p) => sum + p[k], 0) / places.length;

/** The number of an act of poses.js */
export function taskOf(name) {
  const n = TASK_NAMES.indexOf(name);
  if (n < 0) throw new Error('no such act: ' + name);
  return n;
}

function placed(a, places, last) {
  const [x, y, z] = [0, 1, 2].map(k => mean(places, k));
  const keys = new Float32Array(BEATS * 4);
  places.forEach((p, i) => keys.set([p[0] - x, p[1] - y, p[2] - z, last(p)], i * 4));
  const reach = max(...places.map(p => hypot(p[0] - x, p[1] - y, p[2] - z)));
  return Object.assign(a, { x, y, z, keys, reach });
}

/**
 * One who plays. places: BEATS times [x, y, z, yaw, act]. beat: seconds, delay: seconds by which the beats of this one come later, cycle: seconds an act takes,
 * glide: goes along without a step
 */
export function player(role, places, seed, { beat, delay = 0, cycle = 1.4, glide = false }) {
  const a = placed(person(role, { x: 0, y: 0, z: 0 }, 0, seed), places, p => actOf(taskOf(p[4]), p[3]));
  return Object.assign(a, { way: PLAY, speed: beat, sx: 0, sz: +glide, stride: delay, cycle: Math.min(cycle, beat) });
}

/** A thing without a person: a ball at rest, a cart */
export function thing(name, { x, y, z }, yaw = 0) {
  const [figure, wardrobe, size] = SPORT_THINGS[name];
  return { role: name, x, y, z, sx: 0, sz: 0, yaw, way: 0, speed: .4, figure, task: 0, seed: .5, size, dress: outfitOf(wardrobe, .5), cycle: 9, stride: 1, fine: false, small: figure === 'ball', bare: FIGURES[figure].bare };
}

/** A ball. places: BEATS times [x, y, z, path], slope: rise of the ground [along x, along z] with y0 its height in the middle of all */
export function ball(name, places, { beat, delay = 0, ground, slope = [0, 0] }) {
  const a = placed(thing(name, { x: 0, y: 0, z: 0 }), places, p => p[3]);
  // the path is counted from the ground under the middle, so that the ball touches it
  const y = ground(a.x, a.z);
  for (let i = 0; i < BEATS; i++) a.keys[i * 4 + 1] += a.y - y;
  return Object.assign(a, { y, way: BALL, speed: beat, stride: delay, sx: slope[0], sz: slope[1], reach: a.reach + 30 });
}

/**
 * One who goes round a track against the clock. track: { x, z, yaw, straight }, r: distance from the middle of a bend, heights: LAP_HEIGHTS of the ground from
 * the start of the straight at +v. seed also says where on the track. nx, nz are kept up to date by follow()
 */
export function runner(role, { x, z, yaw, straight }, r, heights, seed, speed, stride) {
  const a = person(role, { x, y: mean(heights.map(h => [h]), 0), z }, yaw, seed);
  if (heights.length !== LAP_HEIGHTS) throw new Error('heights of a lap');
  Object.assign(a, { way: LAP, speed, stride, sx: straight, sz: r, reach: straight / 2 + r, keys: Float32Array.from(heights, h => h - a.y), nx: x, nz: z });
  a.follow = now => { [a.nx, a.nz] = lapAt(a, now); };
  a.follow(0);
  return a;
}

/** Places of the ground round a track in the order runner() wants: LAP_HEIGHTS times [u, v] in its frame */
export function roundTrack(straight, r) {
  const flat = { x: 0, z: 0, yaw: 0, sx: straight, sz: r, speed: 1 };
  const lap = 2 * straight + 2 * PI * r;
  return Array.from({ length: LAP_HEIGHTS }, (_, i) => lapAt({ ...flat, seed: 0 }, i / LAP_HEIGHTS * lap));
}
