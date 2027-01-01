// Machines on the ground of a building site: an excavator that digs before itself, swings round and empties its bucket; a lorry that tips; a hammer that drives a pile.
//   ESTIMATED: how long a pass takes (some 25 s for this class), how deep it goes, how often a lorry tips, 36 blows a minute.
import { body, boom, bucket, HINGES, hammer, load, loaded, skip, stick, TIPS } from '../../construction/machines.js';
import { store } from '../../construction/real.js';
import { hash } from '../../../nature/kit.js';
import { ease, keyed, sample } from '../clock.js';
import { building } from '../hours.js';
import { frameOf, planOf } from '../plan.js';
import { about, aroundX, aroundY, gone, on, pose } from '../poses.js';

const { cos, sin } = Math;
const working = (_, clock) => (building(clock) ? 'work' : null);
/** Draws a part with the numbers of its site, always the same function for the same place */
export const drawn = (place, site, list) => (place.draws ||= list.map(draw => (far, near) => draw(far, near, site)));

// seconds, swing, boom (down is positive), stick (in is positive), bucket (in is positive), in radians from the pose of the still machine, whose bucket lies on the ground
const PASS = [
  [0, 0, 0, 0, 0],
  [2.5, 0, -.12, -.3, -.5],
  [5, 0, .06, -.12, -.2],
  [9, 0, .1, .55, .5],
  [12, 0, -.34, .5, 1.1],
  [16, 1, -.42, .35, 1.1],
  [18.5, 1, -.42, -.1, -.4],
  [20, 1, -.42, -.05, -.4],
  [24, 0, -.3, 0, 0],
  [27, 0, 0, 0, 0],
  [28, 0, 0, 0, 0],
];
const TURN = 1.75;  // radians to where it empties the bucket
const LITTLE = .5;  // where something stands on both sides
const REACH = 6;    // metres to the bucket

/** The side to which there is room to swing, and how far */
export function swingOf(site, place) {
  const others = store.near(site.x, site.z, 14).filter(s => s !== site && !s.points && s.kind !== 'raft' && s.kind !== 'pit' && s.kind !== 'heads');
  const open = e => [.6, 1.2, TURN].every(a => {
    const yaw = site.yaw + e * a;
    const [x, z] = [place.x + sin(yaw) * REACH, place.z + cos(yaw) * REACH];
    return others.every(s => Math.hypot(s.x - x, s.z - z) > Math.min(s.r, 5) + 1.3);
  });
  const side = hash(Math.round(site.x), Math.round(site.z), 881) < .5 ? 1 : -1;
  return open(side) ? side * TURN : open(-side) ? -side * TURN : side * LITTLE;
}

/** Poses of body, boom, stick and bucket at a moment of a pass */
export function digging(t, swing) {
  const [turn, a, b, c] = keyed(PASS, t);
  const top = pose([0, 0, 0], aroundY(turn * swing));
  const up = on(top, about(HINGES.boom, aroundX(a)));
  const fore = on(up, about(HINGES.stick, aroundX(b)));
  return [top, up, fore, on(fore, about(HINGES.bucket, aroundX(c)))];
}

export const excavator = {
  reach: 200, fine: 28, cost: { corners: 340, parts: 4, texels: 800 }, idle: 'work',
  mode: working,
  plan(site, mode, place) {
    const swing = place.swing ??= swingOf(site, place);
    const cycle = PASS.at(-1)[0];
    const all = sample(cycle, 70, t => digging(t, swing));
    return planOf({
      ...frameOf(place), cycle, reach: 9,
      tracks: all[0].map((_, k) => ({ path: all.map(p => p[k]) })),
      parts: drawn(place, site, [body, boom, stick, bucket]).map((draw, track) => ({ draw, track, shift: hash(site.look, Math.round(site.x), 882) })),
    });
  },
};

const TIP = { at: 200, up: 14, hold: 8, down: 11, cycle: 240, angle: .8 };
export const tipped = t => ease((t - TIP.at) / TIP.up) - ease((t - TIP.at - TIP.up - TIP.hold) / TIP.down);

export const dump = {
  reach: 200, fine: 28, cost: { corners: 140, parts: 2, texels: 500 }, idle: 'work',
  mode: (site, clock) => (loaded(site) ? working(site, clock) : null),
  plan(site, mode, place) {
    const path = sample(TIP.cycle, 120, t => about(TIPS, aroundX(-TIP.angle * tipped(t))));
    // the load slides out while the body goes up, and lies in it again when the next round begins
    const slid = path.map((p, i) => {
      const t = TIP.cycle * i / 120;
      const out = ease((t - TIP.at - 6) / 7);
      return out > .8 && t < TIP.cycle - 1 ? gone(p) : on(p, pose([0, -.9 * out, 0]));
    });
    return planOf({
      ...frameOf(place), cycle: TIP.cycle, reach: 8,
      tracks: [{ path }, { path: slid }],
      parts: drawn(place, site, [skip, load]).map((draw, track) => ({ draw, track, shift: hash(site.look, Math.round(site.x), 883) })),
    });
  },
};

const BLOW = { every: 5 / 3, lift: 1.3, blows: 27, cycle: 64 };
/** Metres of the hammer over the pile */
export function lifted(t) {
  const k = t / BLOW.every;
  if (k >= BLOW.blows) return 0;
  const f = k % 1;
  return BLOW.lift * (f < .62 ? ease(f / .62) : Math.max(0, 1 - ((f - .62) / .3) ** 2));
}

export const rig = {
  reach: 480, fine: 45, cost: { corners: 40, parts: 1, texels: 400 }, idle: 'work',
  mode: working,
  plan(site, mode, place) {
    return planOf({
      ...frameOf(place), cycle: BLOW.cycle, reach: site.high + 3,
      tracks: [{ path: [pose(), pose([0, BLOW.lift, 0])], clock: sample(BLOW.cycle, 384, t => lifted(t) / BLOW.lift) }],
      parts: drawn(place, site, [hammer]).map(draw => ({ draw })),
    });
  },
};
