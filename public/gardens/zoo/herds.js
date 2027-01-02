// The animals of the zoos as plans of public/countryside/animals/index.js, one for every enclosure that is built.
import { momentOf } from '../../retreats/calendar.js';
import { lean } from '../../countryside/animals/ground.js';
import { animal } from '../../countryside/animals/member.js';
import { BREEDS } from '../../countryside/animals/species.js';
import { createPlaces } from '../places.js';
import { celsiusNow } from '../weather.js';
import { isOut } from './behaviour.js';
import { herdSpots, level, pointOf } from './plan.js';
import { ANIMALS } from './species.js';

const SEEN = 230;
const HUSH = 30; // metres: nobody goes in or comes out while somebody stands at the rail

const FENCED = 10e3; // ms that an enclosure counts as standing after it was last seen: it is gone for a moment when its pool freezes

/** Whether the enclosure of a piece is built: an animal never comes out before its fence is there. Outside the game nothing is asked */
export function createFence({ x, z }) {
  const key = `zoo:at:pen${x},${z}:`;
  let seen = -Infinity;
  return (built = globalThis.__game?.scene?.userData?.nature?.built, now = performance.now()) => {
    if (!built) return true;
    for (const [k, site] of built) if (k.startsWith(key) && site.far.n) { seen = now; break; }
    return now - seen < FENCED;
  };
}

function plan(piece, env) {
  const fenced = createFence(piece);
  const { place } = piece;
  const kind = ANIMALS[place.animals[piece.n]];
  return {
    key: `zoo:${piece.x},${piece.z}`, x: piece.x, z: piece.z, r: piece.r, seen: SEEN, hush: HUSH, breed: kind.herd[0][0],
    state(day, hour) {
      if (globalThis.__koopGardens === false || !fenced()) return '';
      const t = momentOf(env.dayMs, { hour });
      return isOut(place, t, kind, celsiusNow(globalThis.__game, t.month)) ? 'out' : '';
    },
    * place(_, put) {
      if (!level(env, piece)) return [];
      const at = pointOf(piece);
      for (const [i, { breed, u, v, roam }] of herdSpots(kind, piece.seed % 9973).entries()) {
        yield;
        const [x, z] = at(u, v);
        const plane = lean(env, x, z, roam + BREEDS[breed].reach * .5, { steep: .4, off: .5 }) || lean(env, x, z, .8, { steep: .6, off: .6 });
        if (plane) put(animal(breed, { x, z, ...plane }, piece.seed % 9973 * 11 + i, { place: 'zoo', free: false, roam, yaw: i * 2.1 + piece.seed % 6 }));
      }
      return []; // the walls of the enclosure stop walkers, see pen.js
    },
  };
}

/** Plans near the player; empty until the list of places is there */
export function createZoos(env, include = () => true) {
  let places = null;
  const plans = new Map();
  env.json('country/gardens.json').then(d => { places = createPlaces({ places: d.places.filter(p => p.kind === 'zoo' && include(p)) }); }, () => {});
  return (x, z) => {
    if (!places) return [];
    const near = places.near(x, z, SEEN).flatMap(p => p.pieces.filter(q => q.role === 'pen'));
    for (const q of near) if (!plans.has(q)) plans.set(q, plan(q, env));
    return near.map(q => plans.get(q));
  };
}
