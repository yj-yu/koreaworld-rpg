// The herds of the park as plans of ../index.js. Their places are fixed, because roads, water and rocks of the models lie between them: herd-spots.js is
// written by scripts/regional-landmarks/everland/spread-herds.mjs, which keeps every animal off them.
import { lean } from '../ground.js';
import { animal } from '../member.js';
import { BREEDS } from '../species.js';
import { isOut } from './hours.js';
import { FIELDS, FRAME } from './places.js';
import { SPOTS } from './herd-spots.js';

const METRES = [110950, 88237.38];
const HOME = [37.5665, 126.978]; // the origin of the map
const [X, Z] = [(FRAME[1] - HOME[1]) * METRES[1], (HOME[0] - FRAME[0]) * METRES[0]];
const SEEN = 340;

let plans = null;

function plan({ breed, at: [x, z], r }, k) {
  const spots = SPOTS[k];
  return {
    key: `everland:${breed}`, x: X + x, z: Z + z, r, seen: SEEN, breed,
    hush: 0, // people sit in a vehicle; the gates close behind the last one
    state: (day, hour) => (isOut(hour) ? 'out' : ''),
    * place(_, put, env) {
      for (const [i, [sx, sz, yaw]] of spots.entries()) {
        yield;
        const [wx, wz] = [X + sx, Z + sz];
        const { roam, reach } = BREEDS[breed];
        const plane = lean(env, wx, wz, roam + reach * .5, { steep: .45, off: .6 }) || lean(env, wx, wz, 1.2, { steep: .6, off: .6 });
        if (plane) put(animal(breed, { x: wx, z: wz, ...plane }, 977 * (k + 1) + i, { place: 'safari', free: false, yaw }));
      }
      return [];
    },
  };
}

/** One plan for every field */
export const safariHerds = () => plans ||= FIELDS.map(plan);
