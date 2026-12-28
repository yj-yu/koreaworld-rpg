// What each mapped theme park, water park and sledge slope is: data/grounds/rides-places.json, decided one by one. Many a "theme park" of the map is a folk village,
// a film set, a farm or a museum. The names there are only the reason for a decision: none goes into the game.
import { readFileSync } from 'node:fs';
import { readGrounds } from '../source.mjs';

const { places } = JSON.parse(readFileSync(new URL('../../../../data/grounds/rides-places.json', import.meta.url)));

/** [{ id, what, why, size, mat, wheel, points, line }] in the order of the table. line: the map has a line there and no outline */
export function readPlaces() {
  const mapped = new Map(readGrounds('parks').items.map(p => [p.id, p]));
  const out = places.map(p => {
    const item = mapped.get(p.id);
    if (!item) throw new Error('rides-places.json names a place that is not in parks.json.gz: ' + p.id);
    mapped.delete(p.id);
    return { ...p, points: item.points };
  });
  if (mapped.size) throw new Error('not decided in rides-places.json: ' + [...mapped.keys()].join(', '));
  return out;
}

/** The places of some kinds */
export const placesOf = (...kinds) => readPlaces().filter(p => kinds.includes(p.what));
