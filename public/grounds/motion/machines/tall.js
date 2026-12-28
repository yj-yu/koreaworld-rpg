// A drop tower, the ship, and the little train round its oval.
//   Drop tower: up at 2.5 m/s, a stop at the top, free fall, brakes over the last third. Ship: swings with the time of a pendulum as long as it is, higher from swing to swing
//   and lower again. ESTIMATED: speeds, how high they go, how long a run lasts.
import { COACHES, RIDES, coach, oval, waits } from '../../rides/park/small.js';
import { HUB, gondola, hull } from '../../rides/park/tall.js';
import { frame } from '../../../countryside/hill/frame.js';
import { ease, run, sample } from '../clock.js';
import { about, aroundY, aroundZ, on, pose } from '../poses.js';
import { rider, taken } from '../riders.js';
import { ridePlan, seedOf, whenCalm, whenOpen } from './rides.js';

const { PI, atan2, max, sin, sqrt } = Math;
const G = 9.81;

const TOP = 5.2;    // metres from the top of the tower down to the ring of seats at its highest
export const FALL = { stand: 40, lift: 2.5, wait: 4, brakes: .36 };

/** Metres of the ring over its place at rest: f(seconds), and how long a round takes */
export function falling(high) {
  const way = high - TOP;
  const up = way / FALL.lift + 2;
  const free = way * (1 - FALL.brakes);
  const t1 = sqrt(2 * free / G);
  const v = G * t1;
  const t2 = 2 * way * FALL.brakes / v; // brakes to nothing just over the ground
  const from = FALL.stand / 2;
  const cycle = Math.ceil(from + up + FALL.wait + t1 + t2 + FALL.stand / 2);
  return {
    cycle, way, fastest: v,
    at(t) {
      let s = t - from;
      if (s <= 0) return 0;
      if (s < up) return way * ease(s / up);
      s -= up + FALL.wait;
      if (s < 0) return way;
      if (s < t1) return way - G * s * s / 2;
      s -= t1;
      return s < t2 ? max(0, way - free - v * s + v * s * s / (2 * t2)) : 0;
    },
  };
}

export const drop = {
  reach: 480, fine: 28, cost: { corners: 600, parts: 1, texels: 420 }, idle: 'open',
  mode: whenCalm,
  plan(site, mode, place) {
    const { cycle, way, at } = falling(site.high);
    const seed = seedOf(site);
    return ridePlan(site, place, {
      cycle, reach: site.high + 3,
      tracks: [{ path: [pose(), pose([0, way, 0])], clock: sample(cycle, cycle * 5, t => at(t) / way) }],
      parts: [{
        draw(far, near) {
          gondola(far, near, site);
          for (let i = 0; i < 12; i += 2) {
            if (!taken(seed, i, .8)) continue;
            // seats look outwards: a rider for every second one
            const a = .26 + i / 12 * 2 * PI;
            around(far, near, a, (f, n) => rider(f, n, 0, 1.65, 2.5, seed + i, { back: .02 }));
          }
        },
      }],
    });
  },
};

/** Draws with both sculptures turned about the axis, so that +z looks along the angle a (from +x to +z) */
function around(far, near, a, draw) {
  const yaw = PI / 2 - a;
  for (const S of [far, near]) S.at(0, 0, 0, yaw);
  draw(far, near);
  for (const S of [far, near]) S.at(0, 0, 0, 0);
}

export const SWINGS = { cycle: 170, stand: 40, up: 42, down: 40, most: 1.12 };
const LONG = 8.2;   // metres from the axle to the middle of its weight
/** Angle of the ship from hanging straight down */
export function swinging(t) {
  const go = SWINGS.cycle - SWINGS.stand;
  if (t <= 0 || t >= go) return 0;
  const period = 2 * PI * sqrt(LONG / G) * 1.08; // a little slower than a small swing
  const whole = Math.round(go / period);
  const high = SWINGS.most * Math.min(ease(t / SWINGS.up), ease((go - t) / SWINGS.down));
  return high * sin(2 * PI * whole * t / go);
}

export const ship = {
  reach: 480, fine: 28, cost: { corners: 1100, parts: 1, texels: 460 }, idle: 'open',
  mode: whenCalm,
  plan(site, mode, place) {
    const seed = seedOf(site);
    const n = 24;
    const most = SWINGS.most + .05;
    return ridePlan(site, place, {
      cycle: SWINGS.cycle, reach: 14,
      tracks: [{
        path: Array.from({ length: n + 1 }, (_, i) => about([0, HUB, 0], aroundZ((i / n * 2 - 1) * most))),
        clock: sample(SWINGS.cycle, 400, t => (swinging(t) / most + 1) / 2 * n),
      }],
      parts: [{
        draw(far, near) {
          hull(far, near, site);
          // rows of seats that look to the middle
          for (const i of [-4, -3, -2, -1, 1, 2, 3, 4]) for (const v of [-.45, .45]) {
            if (!taken(seed, i * 7 + v * 10, .55)) continue;
            const x = i * 1.05 + (i < 0 ? .3 : -.3);
            for (const S of [far, near]) S.at(x, 0, v, i < 0 ? PI / 2 : -PI / 2);
            rider(far, near, 0, 2.5 + (i * 1.05 / 5.2) ** 2 * 1.15, 0, seed + i * 3 + Math.round(v * 4));
          }
          for (const S of [far, near]) S.at(0, 0, 0, 0);
        },
      }],
    });
  },
};

const LAPS = { cycle: 150, up: 6, down: 7, stand: 45 };
const PACE = 2.2; // m/s

export const parktrain = {
  reach: 190, fine: 24, cost: { corners: 420, parts: 4, texels: 400 }, idle: 'open',
  mode: whenOpen,
  plan(site, mode, place, env) {
    const way = oval(site);
    const f = frame(site, env);
    const n = Math.max(40, Math.round(way.all / 1.2));
    const seed = seedOf(site);
    const laps = Math.max(1, Math.round((LAPS.cycle - LAPS.stand - 6) * PACE / way.all));
    const go = run(LAPS);
    const height = t => { const p = way.at(t); return f.ground(p.u, p.v); };
    const path = Array.from({ length: n }, (_, i) => {
      const p = way.at(i / n);
      const [a, b] = [height((i - .7) / n), height((i + .7) / n)];
      const pitch = atan2(b - a, 1.4 * way.all / n);
      return pose([p.u, (a + b) / 2 + RIDES, p.v], on(pose([0, 0, 0], aroundY(-p.a)), pose([0, 0, 0], aroundZ(pitch))).q);
    });
    return ridePlan(site, place, {
      cycle: LAPS.cycle, reach: site.long,
      tracks: [{ path, loop: true, clock: sample(LAPS.cycle, 100, t => go(t) * laps * n) }],
      parts: Array.from({ length: COACHES }, (_, i) => ({
        ahead: waits(way, i) * n,
        draw(far, near) {
          coach(far, near, site, i);
          if (!i || !taken(seed, i, .8)) return;
          for (const S of [far, near]) S.at(.1, 0, 0, PI / 2);
          rider(far, near, 0, .55, 0, seed + i, { size: .85 });
        },
      })),
    });
  },
};
