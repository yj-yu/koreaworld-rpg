// What the farms keep off besides buildings, roads, paths and rails: water, what ../pits/taken.mjs knows (pitches, playgrounds, landmarks, ranches, works, solar parks),
// the ground of every group baked before (../points/place.mjs), single things of the map, walls and fences, parked cars, and the yards of the villages.
import { decodeThing as decodePoint } from '../../../../public/grounds/points/format.js';
import { isWet, standing } from '../../country/town-ground.mjs';
import { rows } from '../barriers/drawn.mjs';
import { createTaken } from '../pits/taken.mjs';
import { createPlaces } from '../points/place.mjs';

const WALL = .8; // metres to a wall or fence of the map
const SQUARE = 200;
const LARGEST = 14; // metres round a village yard, a shelter or a car that they take

export function createFarmTaken() {
  const [drawn, places] = [createTaken(), createPlaces()];
  for (const p of rows('points', decodePoint)) places.put(p.x, p.z, Math.hypot(p.wide || .3, p.deep || .3) / 2);
  const known = new Map(); // what stands in a square: standing() goes through whole tiles
  const standsIn = (i, j) => {
    const k = i + ',' + j;
    if (!known.has(k)) {
      const [x, z] = [(i + .5) * SQUARE, (j + .5) * SQUARE];
      const reach = SQUARE / 2 + LARGEST;
      known.set(k, [...standing(x, z, reach)].filter(([a, b]) => Math.abs(a - x) < reach && Math.abs(b - z) < reach));
    }
    return known.get(k);
  };
  /** what has the place, or null. wet: ponds are dug where the land is wet */
  return (x, z, wet = false) => {
    const why = drawn(x, z) || places.taken(x, z) || (!wet && isWet(x, z) ? 'water' : null) || (places.clash(x, z, .4) ? 'a thing' : null);
    if (why) return why;
    if (places.walls.near(x, z, WALL).length) return 'wall';
    for (const [a, b, r] of standsIn(Math.floor(x / SQUARE), Math.floor(z / SQUARE))) if (Math.hypot(a - x, b - z) < r + .8) return 'village';
    return null;
  };
}
