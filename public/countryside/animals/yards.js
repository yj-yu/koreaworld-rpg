// Animals of the farmyards: the dog on its chain by the kennel of public/countryside/yard, hens with a coop where the yard has room, a cat on the doorstep.
// The yards and what stands in them come from the same plan as the yard theme, so nothing is put into a jar terrace or a tiller.
// Jindo dogs are common everywhere; Jindo county, their home, where they are protected as a natural monument, has one in nearly every yard.
// ESTIMATED: all shares: hens in one yard of six, a cat in one of six.
import { hash } from '../../nature/kit.js';
import { layYard, seedOf, WAY } from '../yard/layout.js';
import { settle } from '../yard/ground.js';
import { catTime, henTime } from './calendar.js';
import { lean } from './ground.js';
import { animal, thing } from './member.js';

const { abs, cos, hypot, PI, sin } = Math;
const HENS = 1 / 6;
const CATS = 1 / 6;
const COOP = [1.4, 1.5]; // metres it takes, with its ramp

const local = y => (u, v) => [y.x + cos(y.yaw) * u + sin(y.yaw) * v, y.z - sin(y.yaw) * u + cos(y.yaw) * v];

/** Whether a rectangle round (x, z) keeps clear of the things of a yard. All in local metres of the yard */
export function clearOf(things, x, z, w, d) {
  // a thing has its length along the edge, which is local z, and its depth across
  return things.every(t => abs(t.x - x) > (t.d + w) / 2 || abs(t.z - z) > (t.l + d) / 2);
}

/** Where a coop can stand: along an edge, its front to the way through the yard. { x, z, yaw } or null */
export function coopPlace(yard, things) {
  const [l, d] = COOP;
  if (yard.half - WAY < d) return null;
  for (let z = yard.half - l / 2; z >= -yard.half + l / 2; z -= .25) {
    for (const side of [-1, 1]) {
      const x = side * (yard.half - d / 2);
      if (clearOf(things, x, z, d, l)) return { x, z, yaw: -side * PI / 2 };
    }
  }
  return null;
}

/** Places for hens in the open part of a yard */
export function henPlaces(yard, things, coop, seed, n) {
  const all = [...things, { x: coop.x, z: coop.z, d: COOP[1], l: COOP[0] }];
  const out = [];
  for (let i = 0; i < 60 && out.length < n; i++) {
    const x = (hash(seed, i, 81) - .5) * 2 * (yard.half - .8);
    const z = (hash(seed, i, 82) - .5) * 2 * (yard.half - .8);
    if (clearOf(all, x, z, 1.3, 1.3) && out.every(([a, b]) => hypot(a - x, b - z) > .8)) out.push([x, z]);
  }
  return out;
}

/** The animals of one yard: [] when it has none */
export function yardHerds(yard, town) {
  const seed = seedOf(yard);
  const things = layYard(yard, town);
  const herds = [];
  const at = local(yard);
  const base = { x: yard.x, z: yard.z, r: yard.half * 1.5, hush: 25 };
  const key = `${Math.round(yard.x * 4)},${Math.round(yard.z * 4)}`;

  const kennel = things.find(t => t.kind === 'dog');
  const jindo = town?.county === '진도군';
  if (kennel ? hash(seed, 1, 83) < .85 : jindo && hash(seed, 1, 83) < .75) {
    herds.push({
      ...base, key: 'dog:' + key, seen: 130, state: () => 'here',
      * place(_, put, env) {
        const stand = kennel && settle(env, yard, kennel);
        if (kennel && !stand) return [];
        // in front of its house, or without one at the side of the lane
        const [x, z] = stand ? stand.world(-.3, 1.25) : at(WAY + .5, -yard.half + .7);
        const plane = env.free(x, z, .3) && lean(env, x, z, .6);
        const yaw = stand ? stand.yaw : yard.yaw + PI;
        if (plane) put(animal('dog', { x, z, ...plane }, seed + 5, { yaw: yaw + (hash(seed, 2, 83) - .5), place: 'chain', free: false }));
        return [];
      },
    });
  }

  const coop = hash(seed, 3, 83) < HENS && coopPlace(yard, things);
  if (coop) {
    herds.push({
      ...base, key: 'hens:' + key, seen: 110, state: (_, hour, sun) => (henTime(hour, sun) ? 'day' : 'night'),
      * place(state, put, env) {
        const [x, z] = at(coop.x, coop.z);
        const plane = env.free(x, z, .6) && lean(env, x, z, .8, { steep: .15 });
        if (!plane) return [];
        const yaw = yard.yaw + coop.yaw;
        put(thing('coop', 'coop', { x, z, y: plane.y, sx: 0, sz: 0 }, yaw));
        yield;
        if (state === 'day') {
          const n = 4 + Math.floor(5 * hash(seed, 4, 83));
          for (const [i, [u, v]] of henPlaces(yard, things, coop, seed, n).entries()) {
            const [hx, hz] = at(u, v);
            const under = env.free(hx, hz, .3) && lean(env, hx, hz, .8);
            if (under) put(animal(i ? 'hen' : 'rooster', { x: hx, z: hz, ...under }, seed + 11 + i, { place: 'yard' }));
            yield;
          }
        }
        return [{ x, z, yaw, l: 1.16, w: .84, h: 1.1 }];
      },
    });
  }

  if (hash(seed, 5, 83) < CATS) {
    herds.push({
      ...base, key: 'cat:' + key, seen: 70, state: (_, hour, sun) => (catTime(hour, sun) ? 'day' : ''),
      * place(_, put, env) {
        // beside the way, right at the house, looking down the yard
        for (const u of [WAY + .3, -WAY - .3, 0]) {
          const v = yard.half - .3;
          if (!clearOf(things, u, v, .4, .4)) continue;
          const [x, z] = at(u, v);
          const plane = env.free(x, z, .15) && lean(env, x, z, .4);
          yield;
          if (!plane) continue;
          put(animal('cat', { x, z, ...plane }, seed + 7, { yaw: yard.yaw + PI + (hash(seed, 6, 83) - .5) * 1.2, place: 'step', free: false }));
          break;
        }
        return [];
      },
    });
  }
  return herds;
}
