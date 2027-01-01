// Where a thing can stand in the game: free of buildings, roads, rails, parked cars, shelters and yards of villages (scripts/lib/country/town-ground.mjs), of walls, pitches
// and playgrounds, of the places that other parts of the game furnish themselves, and of what this group and the masts have put down already.
import { readFileSync } from 'node:fs';
import { createPlaces as createTowns } from '../../../../public/countryside/town/places.js';
import { decodeWorks } from '../../../../public/countryside/workshops/places.js';
import { decodeMast } from '../../../../public/grounds/masts/format.js';
import { isFree, isWet } from '../../country/town-ground.mjs';
import { cellOf } from '../../korea-cells.mjs';
import { createDrawn, rows } from '../barriers/drawn.mjs';
import { createElsewhere } from '../barriers/elsewhere.mjs';
import { gridOver, onBuilding } from '../clear.mjs';
import { placer, postFree } from './across.mjs';
import { createSquares } from './squares.mjs';
import { readWalls } from './walls.mjs';

const json = name => JSON.parse(readFileSync(new URL('../../../../public/data/country/' + name, import.meta.url)));
const APART = .5; // metres between two things
const RINGS = 5;  // circles round a place on which a free one is looked for
const TURNS = 12;

export function createRoom() {
  const [elsewhere, drawn, walls, own] = [createElsewhere(), createDrawn(), readWalls(), createSquares()];
  const put = (x, z, r) => own.put([x, z, r], x - r, z - r, x + r, z + r);
  for (const m of rows('masts', decodeMast)) put(m.x, m.z, Math.min(m.r, m.half + 2));
  const towns = createTowns(json('towns.json').towns);
  for (const p of decodeWorks(json('workshops.json').works)) put(p.x, p.z, p.r);
  for (const p of json('works.json').works) put(p.x, p.z, Math.hypot(p.w, p.d) / 2);
  const clash = (x, z, r) => [...own.near(x, z, r + APART)].some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r + APART) || towns.near(x, z, r).length > 0;

  /** Why the game has the place itself, or null */
  function taken(x, z) {
    if (cellOf(Math.floor(x / 500), Math.floor(z / 500)).seoul) return 'tiles of Seoul';
    return elsewhere(x, z) ? 'landmark' : null;
  }

  /** A circle in which nothing stands */
  function free(x, z, r) {
    if (taken(x, z) || clash(x, z, r) || isWet(x, z) || drawn(x, z) || walls.near(x, z, r + .2).length) return false;
    for (let i = 0; i < 6; i++) if (drawn(x + r * Math.cos(i * Math.PI / 3), z + r * Math.sin(i * Math.PI / 3))) return false;
    return isFree(x, z, r) && !onBuilding(x, z, r); // the first one does not see the largest halls
  }
  /** The same for a rectangle that is longer than wide: a circle within it, and every metre of the rest on its own */
  function freeRect(x, z, yaw, wide, deep) {
    if (!free(x, z, Math.min(wide, deep) / 2)) return false;
    const place = placer(x, z, yaw);
    for (const [u, v] of gridOver({ long: wide, wide: deep }, 1)) {
      const [a, b] = place(u, v);
      if (!postFree(a, b) || drawn(a, b) || walls.near(a, b, .2).length || clash(a, b, 0)) return false;
    }
    return true;
  }
  return {
    walls, taken, free, freeRect, put, clash,
    /** The place nearest to one at which something fits, at most `reach` metres away: [x, z] or null. what: the radius of a free circle, or (x, z) => whether it fits */
    settle(x, z, what, reach) {
      const fits = typeof what === 'function' ? what : (a, b) => free(a, b, what);
      if (fits(x, z)) return [x, z];
      for (let i = 1; i <= RINGS; i++) {
        for (let k = 0; k < TURNS; k++) {
          const t = (k + i / 2) / TURNS * 2 * Math.PI;
          const [a, b] = [x + Math.cos(t) * reach * i / RINGS, z + Math.sin(t) * reach * i / RINGS];
          if (fits(a, b)) return [a, b];
        }
      }
      return null;
    },
  };
}
