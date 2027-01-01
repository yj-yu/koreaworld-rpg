// Where an orchard or a meadow gives way: what the game draws there already (../pits/taken.mjs), the ground of all groups that were baked before, masts, standing things,
// benches and boards (../points/place.mjs).
import { decodeThing } from '../../../../public/grounds/points/format.js';
import { rows } from '../barriers/drawn.mjs';
import { createTaken as createDrawn } from '../pits/taken.mjs';
import { createPlaces } from '../points/place.mjs';
import { createSquares } from '../standing/squares.mjs';

const ROOM = .8; // metres between a thing and a tree

/** whole(x, z): why the game has the whole place itself, or null. at(x, z): the same for one spot of it */
export function createTaken() {
  const [drawn, places, points] = [createDrawn(), createPlaces(), createSquares()];
  for (const s of rows('points', decodeThing)) {
    const r = Math.hypot(s.wide, s.deep) / 2;
    points.put([s.x, s.z, r], s.x - r, s.z - r, s.x + r, s.z + r);
  }
  const small = (x, z) => places.clash(x, z, ROOM) || [...points.near(x, z, ROOM)].some(([a, b, r]) => Math.hypot(a - x, b - z) < r + ROOM);
  const whole = (x, z) => places.taken(x, z) || drawn(x, z);
  return { whole, at: (x, z) => whole(x, z) || (small(x, z) ? 'something stands there' : null) };
}
