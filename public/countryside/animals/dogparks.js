// Dogs in the dog parks of public/grounds/training: they run round near their owners, who stand together (../people/crews/visitors/dogparks.js), some lie by them. Two sizes.
// ESTIMATED: one dog for an owner; a small one is some .27 m high at the shoulder, a large one .5 m.
import { hash } from '../../nature/kit.js';
import { clearWay, meetingAt, open } from '../../grounds/training/meeting.js';
import { store } from '../../grounds/training/real.js';
import { clockOf } from '../people/calendar.js';
import { MET, ownersOn } from '../people/crews/visitors/dogparks.js';
import { drawsOf } from '../people/ground.js';
import { dogTime } from '../people/visitors/hours.js';
import { lean } from './ground.js';
import { animal } from './member.js';
import { BREEDS } from './species.js';

const SEEN = 130;
const TRIES = 24;
const plans = new WeakMap(); // lock -> its herd

function herd(lock) {
  return {
    key: `dogpark:${lock.k}`, x: lock.x, z: lock.z, r: 25, seen: SEEN, hush: 45,
    state(day, _, sun) {
      const clock = clockOf(globalThis.__game);
      return drawsOf(lock.x, lock.z, clock.day).daily(1) < MET * dogTime(clock, sun) ? `${day}` : '';
    },
    * place(state, put, env) {
      const place = meetingAt(lock);
      yield;
      if (!place) return [];
      const { seed, daily } = drawsOf(lock.x, lock.z, +state);
      const n = ownersOn(daily);
      const here = [];
      for (let k = 0; k < TRIES && here.length < n; k++) {
        const breed = here.length % 2 ? 'lapDog' : 'parkDog';
        const { roam } = BREEDS[breed];
        const [a, d] = [6.28 * hash(seed, k, 261), 2.6 + roam + 4 * hash(seed, k, 262)];
        const [x, z] = [place.x + d * Math.sin(a), place.z + d * Math.cos(a)];
        yield;
        if (here.some(p => Math.hypot(p.x - x, p.z - z) < p.roam + roam)) continue;
        if (!open(place.things, x, z, roam + .5) || !clearWay(place.things, [place.x, place.z], [x, z]) || !env.free(x, z, .4)) continue;
        const under = lean(env, x, z, roam);
        if (!under) continue;
        here.push({ x, z, roam });
        put(animal(breed, { x, z, ...under }, seed + k, { place: 'park', yaw: a + Math.PI, free: false }));
      }
      return [];
    },
  };
}

/** The herds of the dog parks near a place */
export function parkHerds(x, z, r) {
  return store.near(x, z, r).filter(s => s.kind === 'lock').map(lock => {
    if (!plans.has(lock)) plans.set(lock, herd(lock));
    return plans.get(lock);
  });
}
