// The animals of the zoos as plans of public/countryside/animals. Their places come with the data; none leaves its pen, because every walk is as short as the
// distance to the fence allows.
import { lean } from '../countryside/animals/ground.js';
import { animal } from '../countryside/animals/member.js';
import { BREEDS } from '../countryside/animals/species.js';
import { hash } from '../nature/kit.js';
import { circle, decodeZoo } from './format.js';
import { isOut } from './hours.js';

const SEEN = 210;

function plan(zoo, pen, { breed, spots }) {
  const c = circle(spots.map(s => [s.x, s.z]));
  const seed = Math.floor(hash(c.x, c.z, 53) * 1e5);
  return {
    key: `${pen.key}:${breed}`, ...c, r: c.r + 4, seen: SEEN, breed,
    hush: 6, // they go in when nobody stands right at the fence
    state: (day, hour) => (isOut(zoo, breed, day, hour) ? 'out' : ''),
    * place(_, put, env) {
      for (const [i, { x, z, yaw, roam }] of spots.entries()) {
        yield;
        if (!env.free(x, z, .4)) continue;
        const { reach } = BREEDS[breed];
        const wide = lean(env, x, z, roam + reach * .5, { steep: .5, off: .35 });
        const plane = wide || lean(env, x, z, .8, { steep: .7, off: .6 });
        if (plane) put(animal(breed, { x, z, ...plane }, seed + i * 7, { place: 'zoo', free: false, yaw, roam: wide ? roam : 0 }));
      }
      return [];
    },
  };
}

/** One plan for every breed of every pen. data: public/data/country/zoos.json */
export const zooHerds = data => data.zoos.map(decodeZoo).flatMap(zoo => zoo.pens.flatMap(pen => pen.herds.filter(h => h.spots.length).map(h => plan(zoo, pen, h))));
