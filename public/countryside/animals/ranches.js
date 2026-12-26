// Herds of real ranches: public/data/country/ranches.json, made by scripts/bake-country-ranches.mjs from data/country-animals/ranches.json, which has the
// sources and says what is ESTIMATED. Far fewer animals are shown than live there.
import { outside } from './calendar.js';
import { lean, open, roomFor, scatter } from './ground.js';
import { animal } from './member.js';
import { fits, pen, sizeOf } from './pen.js';
import { BREEDS } from './species.js';

const { cos, min, PI, round, sin, sqrt } = Math;
const IN_PEN = 10; // of a herd in its yard

/** Animals drawn for a real number: all of a few, 45 of 270 */
export const drawnOf = count => min(count, round(9 + 2.2 * sqrt(count)));

/** Metres between two animals of a grazing herd: a flock keeps together, cattle and horses spread out */
export const apartOf = breed => (breed === 'sheep' || breed === 'goat' ? 1.6 : 2.3) * (BREEDS[breed].roam + BREEDS[breed].reach);

/** One entry for every kind of animal of a ranch, each on its own part of the pasture */
export function ranchHerds(ranch) {
  return ranch.herds.map(({ breed, count }, k) => {
    const n = drawnOf(count);
    const many = ranch.herds.length;
    const room = min(roomFor(n, apartOf(breed)), ranch.r / (many > 1 ? 2 : 1));
    // several herds stand round the middle of the pasture
    const a = k / many * 2 * PI + 1;
    const off = many > 1 ? ranch.r - room : 0;
    const [x, z] = [ranch.x + off * cos(a), ranch.z + off * sin(a)];
    const seed = round(ranch.x) * 7 + round(ranch.z) + k * 1000;
    return {
      key: `ranch:${ranch.ko}:${breed}`, x: ranch.x, z: ranch.z, r: ranch.r + (ranch.home ? 90 : 0), seen: 260, breed,
      state: (day, hour, sun) => (outside(breed, day, hour, sun) ? 'out' : ranch.home ? 'home' : ''),
      * place(state, put, env) {
        if (state === 'home') return k ? [] : yield* yard(ranch, breed, n, env, seed, put);
        for (const [i, [px, pz]] of [...scatter(x, z, room, n, apartOf(breed), seed)].entries()) {
          yield;
          const plane = open(env, px, pz, 1) && lean(env, px, pz, BREEDS[breed].roam + BREEDS[breed].reach, { steep: .34, off: .22 });
          if (plane) put(animal(breed, { x: px, z: pz, ...plane }, seed + i));
        }
        return [];
      },
    };
  });
}

/** The yard by the barn, for the night and the winter */
function* yard(ranch, breed, n, env, seed, put) {
  const breeds = Array(min(n, IN_PEN)).fill(breed);
  const [x, z] = ranch.home;
  const size = sizeOf(breeds);
  for (let k = 0; k < 13; k++) {
    // the place of the bake first, then round it
    const at = { x: x + (k ? 24 * cos(k * PI / 3) * (k > 6 ? 2 : 1) : 0), z: z + (k ? 24 * sin(k * PI / 3) * (k > 6 ? 2 : 1) : 0), yaw: seed % 6 };
    yield;
    if (fits(env, at, size, [0, 2, 5, 11, 12])) return yield* pen(env, at, breeds, 'boards', seed, put);
  }
  return [];
}
