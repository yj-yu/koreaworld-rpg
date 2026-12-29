// The plan of an enclosure, shared by what is built (pen.js) and by the animals in it (herds.js), so that nobody walks through a pool or a wall.
// Metres in the frame of the piece: u to the right, v towards the visitors. ESTIMATED: the whole plan.
import { hash } from '../../nature/kit.js';
import { BREEDS } from '../../countryside/animals/species.js';
import { PEN } from '../places.js';

const { cos, hypot, max, min, sin } = Math;
const [HU, HV] = PEN;
export const FALL = 3; // most metres between the highest and the lowest ground of an enclosure
export const DITCH = 2.2; // depth of the ditch in front, which the ones with ditches cannot reach

export const SHELTER = { u: -5.9, v: -4.9, w: 5.2, d: 3.2 };
export const POOL = { u: 5.3, v: -1.2, r: 2 };
export const LOGS = { u: -5.6, v: 2.2, r: 1.7 };
export const RACK = { u: 4.6, v: -5.4, r: 1.2 };

/** What stands in the enclosure of a species, as circles */
export function obstacles(animal) {
  const out = [{ u: SHELTER.u - 1.3, v: SHELTER.v, r: 2 }, { u: SHELTER.u + 1.3, v: SHELTER.v, r: 2 }];
  if (animal.pool) out.push(POOL);
  if (animal.logs) out.push(LOGS);
  if (animal.wall !== 'mesh') out.push(RACK);
  return out;
}

export const pointOf = ({ x, z, yaw }) => (u, v) => [x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v];

/** Whether the ground carries an enclosure; the same nine points as stand() of public/retreats looks at */
export function level(env, piece) {
  const at = pointOf(piece);
  const under = [];
  for (const u of [-HU, 0, HU]) for (const v of [-HV, 0, HV]) under.push(env.H(...at(u, v)));
  return max(...under) - min(...under) <= FALL;
}

/**
 * Places for the herd: [{ breed, u, v, roam }]. Each keeps clear of walls, obstacles and the walks of the others. Where the first tries find no room, the walks get
 * shorter. Always the same for the same seed
 */
export function herdSpots(animal, seed) {
  const breeds = animal.herd.flatMap(([breed, n]) => Array(n).fill(breed));
  const front = HV - (animal.wall === 'ditch' ? DITCH : 0);
  const blocks = obstacles(animal);
  for (const k of [1, .7, .45, .25, .1]) {
    const out = [];
    for (const [j, breed] of breeds.entries()) {
      const { roam: full, reach } = BREEDS[breed];
      const roam = full * k;
      const room = roam + reach * .75;
      for (let i = 0; i < 160 && out.length === j; i++) {
        const u = (hash(seed, i + j * 160, 95) * 2 - 1) * (HU - room);
        const v = -HV + room + hash(seed, i + j * 160, 96) * (front + HV - 2 * room);
        if (front + HV < 2 * room || blocks.some(b => hypot(b.u - u, b.v - v) < b.r + room)) continue;
        if (out.every(o => hypot(o.u - u, o.v - v) > o.room + room * .8)) out.push({ breed, u, v, roam, room });
      }
      if (out.length === j) break;
    }
    if (out.length === breeds.length) return out;
  }
  return [];
}
