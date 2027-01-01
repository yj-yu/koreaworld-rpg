// Work in the farmyards of ../../yard: weeding, picking peppers and cutting cabbages in the kitchen garden, turning what dries on the mat, and the family that
// makes kimchi for the winter round the heap of cabbages at the tap.
// What grows, dries and is heaped up on a day is asked from ../../yard/seasons.js, so nobody picks peppers that are not there.
// ESTIMATED: all shares. A yard has at most one crew a day.
import { hash } from '../../../nature/kit.js';
import { clearOf } from '../../animals/yards.js';
import { settle } from '../../yard/ground.js';
import { layYard, seedOf } from '../../yard/layout.js';
import { on, regionOf } from '../../yard/regions.js';
import { crop, kimjang, spread, sunny } from '../../yard/seasons.js';
import { within, working } from '../calendar.js';
import { footing } from '../ground.js';
import { person } from '../tasks.js';

const { floor, PI } = Math;
const SHARES = { kimjang: .6, mat: .22, patch: .1 };
const REDS = 205; // the first pods are red, see ../../yard/garden.js
const ROWS = 3;

/** What there is to do in a kitchen garden on a day: a role or null */
export function gardenWork(day, region, draw) {
  const rows = Array.from({ length: ROWS }, (_, j) => crop(day, region, hash(floor(draw * 9999), j, 132)));
  if (rows.includes('pepper') && within(day, REDS, on(10, 5))) return 'picker';
  if (rows.includes('cabbage') && day >= region.kimjang - 12) return 'puller';
  return rows.some(Boolean) && within(day, on(4, 15), on(10, 15)) ? 'weeder' : null;
}

/** The crew of a yard on a day: { kind, thing, role } or null */
export function yardWork(things, region, seed, day) {
  const q = n => hash(seed, day, 140 + n);
  const thing = kind => things.find(t => t.kind === kind);
  const [tap, mat, patch] = [thing('tap'), thing('mat'), thing('patch')];
  if (tap && kimjang(day, region, tap.draw) && q(1) < SHARES.kimjang) return { kind: 'kimjang', thing: tap, role: 'cook' };
  if (mat && spread(day, mat.draw) && q(2) < SHARES.mat) return { kind: 'mat', thing: mat, role: 'stirrer' };
  const role = patch && q(3) < SHARES.patch && gardenWork(day, region, patch.draw);
  return role ? { kind: 'patch', thing: patch, role } : null;
}

/** Whether a place in the world is clear of the other things of a yard */
function open(yard, things, own, [x, z]) {
  const [c, s] = [Math.cos(yard.yaw), Math.sin(yard.yaw)];
  const [dx, dz] = [x - yard.x, z - yard.z];
  return clearOf(things.filter(t => t !== own), c * dx - s * dz, s * dx + c * dz, .5, .5);
}

function plan(yard, things, work, seed) {
  const { kind, thing, role } = work;
  return {
    key: `${kind}:${Math.round(yard.x)},${Math.round(yard.z)}`, x: yard.x, z: yard.z, r: yard.half,
    state: (clock, sun) => working(clock, sun, hash(seed, 1, 141)) && (kind !== 'mat' || sunny(clock.day, clock.hour)),
    * place(put, env, { day }) {
      const at = settle(env, yard, thing);
      if (!at) return;
      const front = thing.d / 2;
      // [along the thing, before it]; all look at it
      const places = {
        kimjang: [[.5, 1.5], [-.45, 1.6], [1.4, 1.35], [2.1, .5]],
        mat: [[(hash(seed, day, 142) - .5) * (thing.l - 1), front + .42]],
        patch: [[(hash(seed, day, 143) - .5) * (thing.l - .6), front + .34]],
      }[kind];
      for (const [k, [u, v]] of places.entries()) {
        const spot = at.world(u, v);
        const stand = open(yard, things, thing, spot) && footing(env, spot);
        yield;
        const yaw = at.yaw + (kind === 'kimjang' ? Math.atan2(.5 - u, -v) : PI);
        if (stand) put(person(role, stand, yaw, seed + k));
      }
    },
  };
}

export function inYards(env) {
  const known = new WeakMap(); // yard -> { day, plan }
  const things = new WeakMap(); // yard -> its things
  return (x, z, r, { day }) => {
    const out = [];
    for (const v of env.villages.near(x, z, r)) {
      const town = env.villages.town(v);
      if (!town) continue;
      for (const y of v.yards) {
        // the theme of the yards leaves the ones at the entrance empty as well
        if (Math.hypot(y.x - v.gate.x, y.z - v.gate.z) <= y.half + 6) continue;
        let k = known.get(y);
        if (k?.day !== day) {
          if (!things.has(y)) things.set(y, layYard(y, town));
          const seed = seedOf(y);
          const work = yardWork(things.get(y), regionOf(town), seed, day);
          known.set(y, k = { day, plan: work && plan(y, things.get(y), work, seed) });
        }
        if (k.plan) out.push(k.plan);
      }
    }
    return out;
  };
}
