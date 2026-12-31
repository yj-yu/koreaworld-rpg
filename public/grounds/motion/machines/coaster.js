// The train of a coaster on its real round: out of the station on tyres, up on the chain, down with the speed that height and losses give it (rides/coaster/physics.js, the same
// sums that found the heights of the track), over the brakes and back. The coaster for children is driven all the way.
//   MEASURED: the way over the ground. ESTIMATED: heights, losses, 45 s in the station, one train a track.
import { TYPES } from '../../rides/format.js';
import { CARS, giantDigger, launchSpeed } from '../../rides/coaster/giant-digger.js';
import { BRAKED, LIFT, after } from '../../rides/coaster/physics.js';
import { CAR, car } from '../../rides/coaster/station.js';
import { framesOfTrack } from '../../rides/coaster/track.js';
import { store } from '../../rides/real.js';
import { drive, mapped, placesAt, stepsOf } from '../clock.js';
import { planOf } from '../plan.js';
import { ofFrame } from '../poses.js';
import { rider, taken } from '../riders.js';
import { even, rowsOf, shifted } from '../way.js';
import { lead, seedOf, whenCalm } from './rides.js';

const { PI, hypot, max, min, round, sqrt } = Math;
const [CHAIN, BRAKE] = [1, 2]; // what a piece says of its drive
const STEP = 1.6;       // metres from pose to pose
const STANDS = 45;      // seconds in the station
const TYRES = .7;       // m/s2 out of it
const STOPS = 5.5;      // m/s2 on the brakes
const LEAST = 1.5;      // m/s, should a train ever be too slow for a hill
const PLATFORM = 13;    // metres from the brakes to the middle of the platform
const CHILDREN = 4;     // m/s
const GAIN = 25;        // m/s2: gravity is in the limit already
const COUNT = { coaster: 6, small: 5 };
const JOG = .8;         // metres
const RING = 900;       // metres round a piece in which the others of its track lie

const ends = s => [s.points[1], s.points.at(-2)];

/** The whole round of a track from one of its pieces, beginning after its brakes: pieces in order, or null while not all of them are there */
export function roundOf(site, near = store.near) {
  const all = near(site.x, site.z, RING).filter(s => s.kind === 'track' && s.type === site.type && s.look === site.look);
  const row = rowsOf(all, ends).find(r => r.pieces.includes(site));
  if (!row?.closed) return null;
  const from = row.pieces.findIndex((p, i) => p.drive !== BRAKE && row.pieces.at(i - 1).drive === BRAKE);
  return from > 0 ? [...row.pieces.slice(from), ...row.pieces.slice(0, from)] : row.pieces;
}

/** Frames of a round, each piece from where the one before it ends */
export function* framesOfRound(pieces, origin) {
  const frames = [];
  const drives = [];
  for (const p of pieces) {
    const F = shifted(framesOfTrack(p), p, origin);
    F.slice(frames.length ? 1 : 0).forEach(f => frames.push(f));
    while (drives.length < frames.length - 1) drives.push(p.drive);
    if (frames.length % 16 < 6) yield;
  }
  return { frames, drives };
}

/**
 * Without the jogs of half a metre to the side that the baked tracks have where a loop begins and ends: a train goes through the middle of them. A step shorter than JOG that is
 * turned by more than 45 degrees from the way before it becomes one point
 */
export function smoothed({ frames, drives }) {
  const out = [frames[0]];
  const kept = [];
  for (let i = 1; i < frames.length; i++) {
    const [a, b, o] = [out.at(-1), frames[i], out.at(-2)];
    const step = b.p.map((v, k) => v - a.p[k]);
    const l = hypot(...step);
    const before = o && a.p.map((v, k) => v - o.p[k]);
    if (o && l < JOG && i < frames.length - 1 && before.reduce((s, v, k) => s + v * step[k], 0) < .7 * l * hypot(...before)) {
      out[out.length - 1] = { ...a, p: a.p.map((v, k) => (v + b.p[k]) / 2) };
      continue;
    }
    out.push(b);
    kept.push(drives[i - 1]);
  }
  return { frames: out, drives: kept };
}

const turned = (list, n) => [...list.slice(n), ...list.slice(0, n)];

/** Fastest m/s at each metre of a round that begins where the train stands. y: heights of its middle, marks: drive of each metre */
export function limits(y, marks, step) {
  const n = y.length;
  const up = marks.indexOf(CHAIN);
  const top = marks.lastIndexOf(CHAIN);
  const brakes = marks.indexOf(BRAKE);
  const out = [];
  let v2 = LIFT.speed ** 2;
  for (let i = 0; i < n; i++) {
    if (up < 0) {
      out.push(CHILDREN);
      continue;
    }
    if (i <= top) {
      out.push(min(LIFT.speed, sqrt(2 * TYRES * i * step)));
      continue;
    }
    v2 = max(LEAST ** 2, after(v2, y[i] - y[i - 1], step));
    out.push(i < brakes || brakes < 0 ? sqrt(v2) : min(sqrt(v2), i > brakes + 24 ? LIFT.speed : BRAKED));
  }
  out[0] = 0;
  return out;
}

/** The ride of a train, in steps: { frames, long, step, clock (in steps), cycle, v } */
export function* rideOf(pieces, origin, count, platform) {
  const { frames, drives } = smoothed(yield* framesOfRound(pieces, origin));
  yield;
  const mark = j => drives[min(j, drives.length - 1)];
  const fine = yield* even(frames, 1, { closed: true, mark });
  const from = platform
    ? fine.frames.reduce((b, f, i) => (hypot(f.p[0] - platform.x + origin.x, f.p[2] - platform.z + origin.z) < hypot(fine.frames[b].p[0] - platform.x + origin.x, fine.frames[b].p[2] - platform.z + origin.z) ? i : b), 0)
    : round(PLATFORM / fine.step);
  const n = fine.frames.length;
  yield;
  // a long train feels the mean height of its cars
  const half = round(count * CAR / 2);
  yield;
  const high = i => { let s = 0; for (let k = -half; k <= half; k++) s += fine.frames[(i + k + n) % n].p[1]; return s / (2 * half + 1); };
  const y = turned(fine.frames.map((_, i) => high(i)), from);
  const marks = turned(fine.marks, from);
  const limit = [...limits(y, marks, fine.step), 0];
  yield;
  let brake = marks.includes(CHAIN) ? STOPS : 1;
  if (giantDigger(pieces[0])) {
    const start = marks.indexOf(CHAIN);
    const end = marks.lastIndexOf(CHAIN);
    if (start >= 0 && end > start) {
      for (let i = 0; i <= end; i++) {
        const speed = launchSpeed(i, start, end, LIFT.speed);
        limit[i] = i < start ? min(speed, sqrt(2 * TYRES * i * fine.step)) : speed;
      }
      // Allow the stronger deceleration on the launch only. Preserve the normal station approach.
      for (let i = n - 1; i > end; i--) limit[i] = min(limit[i], sqrt(limit[i + 1] ** 2 + 2 * STOPS * fine.step));
      brake = 9;
    }
  }
  const times = drive({ step: fine.step, limit, gain: marks.includes(CHAIN) ? GAIN : TYRES, brake, wait: () => STANDS / 2 });
  const cycle = times.all;
  yield;
  const coarse = yield* even(frames, STEP, { closed: true });
  const scale = coarse.frames.length / n;
  const clock = placesAt(times, cycle, stepsOf(cycle, .5)).map(p => (p + from) * scale);
  return { frames: coarse.frames, step: coarse.step, clock, cycle, long: fine.long, v: times.v, times, from };
}

const machines = new WeakMap(); // piece -> machine of its track

/** The coasters near a place, one machine for all pieces of a track */
export function coastersNear(sites) {
  const out = new Set();
  for (const s of sites) {
    if (s.kind !== 'track' || !(TYPES[s.type] in COUNT)) continue;
    if (!machines.has(s)) {
      const pieces = roundOf(s);
      if (!pieces) continue;
      const m = machine(pieces);
      for (const p of pieces) machines.set(p, m);
    }
    out.add(machines.get(s));
  }
  return [...out];
}

function machine(pieces) {
  const [xs, zs] = ['x', 'z'].map(k => pieces.map(p => p[k]));
  const [x, z] = [xs, zs].map(v => (min(...v) + max(...v)) / 2);
  const r = max(...pieces.map(p => hypot(p.x - x, p.z - z) + p.r));
  const [first] = pieces;
  const still = store.near(x, z, r).find(s => s.kind === 'cars') || null;
  const type = TYPES[first.type];
  const count = giantDigger(first) ? CARS : still?.count ?? COUNT[type];
  const seed = seedOf(first);
  return {
    key: `coaster ${first.k}`, x, z, r, reach: 420, fine: 60, sites: still ? [still] : [], idle: 'open',
    cost: { corners: 3 * count * 180, parts: count, texels: 1700 },
    /** One sees it where a piece of its track is to be seen, and never beside the train that waits */
    seen: drawn => pieces.some(p => drawn.has(`rides-skyline:${p.k}`)) && !(still && drawn.has(`rides:${still.k}`)),
    mode: clock => whenCalm(null, clock),
    * plan() {
      const origin = { x: Math.round(x), z: Math.round(z) };
      const ride = yield* rideOf(pieces, origin, count, still);
      const path = yield* mapped(ride.frames, 60, ofFrame);
      const small = type === 'small';
      const size = small ? .78 : 1;
      return planOf({
        ...origin, y: 0, yaw: 0, cycle: ride.cycle, reach: r + 60,
        tracks: [{ path, loop: true, clock: ride.clock }],
        parts: Array.from({ length: count }, (_, i) => ({
          ahead: (i - (count - 1) / 2) * CAR / ride.step, shift: lead(first),
          draw(far, near) {
            for (const S of [far, near]) S.at(0, 0, 0, -PI / 2); // cars are drawn along +x, a way runs along +z
            car(far, near, still || first, 0, i === count - 1);
            for (const S of [far, near]) S.at(0, 0, 0, 0);
            for (const [k, ahead] of [.55, -.45].entries()) for (const [j, aside] of [.27, -.27].entries()) {
              if (taken(seed, i * 4 + k * 2 + j, .75)) rider(far, near, aside, .68, ahead, seed + i * 4 + k * 2 + j, { back: .05, size: size * .95 });
            }
          },
        })),
      });
    },
  };
}
