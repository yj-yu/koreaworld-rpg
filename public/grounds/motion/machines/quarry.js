// A quarry at work: stone on the belts, a wheel loader that lifts and carries, water against the dust.
//   ESTIMATED: belts of 1.6 m/s, a loader at walking pace, that a cannon runs in the hours of work outside the months of frost.
import { hash, tint } from '../../../nature/kit.js';
import { frame } from '../../../countryside/hill/frame.js';
import { LOADER, arms, scoop, truck } from '../../pits/machines.js';
import { store } from '../../pits/real.js';
import { keyed, sample } from '../clock.js';
import { onWheels } from '../ground.js';
import { quarrying } from '../hours.js';
import { frameOf, planOf } from '../plan.js';
import { about, aroundX, gone, on, pose } from '../poses.js';

const { PI, abs, cos, hypot, max, round, sin } = Math;
const working = (_, clock) => (quarrying(clock) ? 'work' : null);
const shown = (site, drawn) => drawn.has(`pits:${site.k}`);

const SPEED = 1.6;
const APART = .95;  // metres from stone to stone
const STONE = [.6, .57, .52];

/** Three shapes of a lump: a pyramid with a broken top. Four triangles: there are many, and they are small */
const lumps = [0, 1, 2].map(k => S => {
  const h = q => .1 + .11 * hash(k, q, 891);
  const P = [0, 1, 2].map(i => { const t = k + i * 2 * PI / 3; return [cos(t) * h(i), 0, sin(t) * h(i)]; });
  const top = [0, .14 + h(5), 0];
  for (let i = 0; i < 3; i++) S.tri(P[(i + 1) % 3], P[i], top, tint(STONE, .85 + .1 * i));
});

export const belt = {
  reach: 170, fine: 40, idle: 'work', cost: { corners: 240, parts: 24, texels: 60 },
  mode: working, seen: shown,
  plan(site, mode, place, env) {
    const f = frame(site, env);
    const [a, b] = [-site.long / 2 + .7, site.long / 2 - .3];
    const [ya, yb] = [f.ground(-site.long / 2 + .3, 0) + site.low, f.ground(b, 0) + site.high];
    const y = u => ya + (yb - ya) * (u + site.long / 2 - .3) / (site.long - .6) + .12;
    const long = b - a;
    const n = max(2, round(long / APART));
    const tilt = Math.atan2(yb - ya, site.long);
    const [first, last] = [a, b].map(u => pose([u, y(u), 0], [0, 0, sin(tilt / 2), cos(tilt / 2)]));
    return planOf({
      x: site.x, y: 0, z: site.z, yaw: site.yaw, cycle: long / SPEED, reach: site.r + 2,
      // it falls out of the chute onto the belt and off its end: nothing is there at rest
      tracks: [{ path: [gone(first), first, last, gone(last)], clock: [0, ...sample(1, 40, t => 1 + t), 3] }],
      parts: Array.from({ length: n }, (_, i) => ({
        draw: lumps[i % 3], shift: i / n, at: [0, 0, .22 * sin(i * 2.4)], // stones do not lie in a row
      })),
    });
  },
};

// seconds, metres back, arms (up is positive), bucket (tipped back is positive)
const ROUND = [
  [0, 0, 0, 0], [3, 0, .05, .55], [7, 0, .45, .6], [14, 1, .4, .6], [17, 1, .4, .6], [23, 0, .95, .5], [27, 0, 1, -.7], [30, 0, 1, -.7], [37, 1, .3, 0], [39, 1, .1, 0], [46, 0, 0, 0], [48, 0, 0, 0],
];
const BACK = 9;     // metres that it drives back where there is room

/** Metres behind a loader that are free, up to BACK */
export function roomBehind(site, env) {
  const [s, c] = [sin(site.yaw), cos(site.yaw)];
  const others = store.near(site.x, site.z, 20).filter(o => o !== site && o.kind !== 'weeds');
  let far = 0;
  for (let d = 1; d <= BACK; d++) {
    const [x, z] = [site.x - s * (d + 4.2), site.z - c * (d + 4.2)];
    const high = abs(env.H(x, z) - env.H(site.x, site.z));
    if (!env.free(x, z, 1.7) || high > .14 * (d + 4.2) || others.some(o => hypot(o.x - x, o.z - z) < o.r + 1.8)) break;
    far = d;
  }
  return far < 3 ? 0 : far;
}

export const loader = {
  reach: 180, fine: 40, idle: 'work', cost: { corners: 760, parts: 3, texels: 600 },
  mode: working,
  plan(site, mode, place, env) {
    const room = place.room ??= roomBehind(site, env);
    const [s, c] = [sin(site.yaw), cos(site.yaw)];
    const cycle = ROUND.at(-1)[0];
    const all = sample(cycle, 96, t => {
      const [back, lift, tip] = keyed(ROUND, t);
      // in the frame of the site, whose +z is the way it drives
      const H = (u, v) => env.H(site.x + c * u + s * v, site.z - s * u + c * v);
      const body = onWheels(H, 0, -back * room, 0, 2.3, 3.5);
      const up = on(body, about(LOADER.arms, aroundX(-lift)));
      return [body, up, on(up, about(LOADER.bucket, aroundX(-tip)))];
    });
    const draws = place.draws ||= [(far, near) => truck(far, near), (far, near) => arms(far, near), (far, near) => scoop(far, near)];
    return planOf({
      ...frameOf(place), cycle, reach: 16,
      tracks: draws.map((_, k) => ({ path: all.map(p => p[k]) })),
      parts: draws.map((draw, track) => ({ draw, track, shift: hash(round(site.x), round(site.z), 892) })),
    });
  },
};

const MUZZLE = [.1, 3.2, .95];
const JET = { v: 13, up: .72, drops: 18, time: 2.1 };
const drop = S => S.bar([0, 0, -.45], [0, 0, .35], .05, .09, 3, [.8, .86, .88]);

export const cannon = {
  reach: 150, fine: 40, idle: 'work', cost: { corners: 340, parts: 18, texels: 30 },
  mode: (site, clock) => (quarrying(clock) && clock.day > 70 && clock.day < 330 && !(site.look & 1) ? 'work' : null),
  seen: shown,
  plan(site, mode, place, env) {
    const y = env.H(site.x, site.z);
    const n = 12;
    const path = Array.from({ length: n + 1 }, (_, i) => {
      const t = JET.time * i / n;
      const [h, w] = [JET.v * sin(JET.up) * t - 4.9 * t * t, JET.v * cos(JET.up) * t * (1 - .12 * t)];
      const p = pose([MUZZLE[0], MUZZLE[1] + h, MUZZLE[2] + w], aroundX(-Math.atan2(JET.v * sin(JET.up) - 9.8 * t, JET.v * cos(JET.up))));
      return MUZZLE[1] + h < 0 ? gone(p) : p;
    });
    return planOf({
      x: site.x, y, z: site.z, yaw: site.yaw, cycle: JET.time, reach: 26,
      tracks: [{ path }],
      parts: Array.from({ length: JET.drops }, (_, i) => ({ draw: drop, shift: i / JET.drops, turn: .05 * sin(i * 7.3) })),
    });
  },
};
