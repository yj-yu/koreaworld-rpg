// Public workers outside Seoul walk to a real public building (rules and estimates: civic-work-core.js).
// Loaded by npc.js the first time a provincial citizen pool is made or a directory citizen is picked, never at boot. One lookup per
// citizen with such a job (a handful per town), all through the tile cache of public/lib/civic-kr.js; until the answer comes, and
// when it fails or finds nothing, the citizen keeps the hashed workplace.
import { plan, settle } from './civic-work-core.js';

const tiles = (kinds, x, z, max) => import('../lib/civic-kr.js').then(m => m.nearestOfAny(kinds, x, z, max));

// O: manifest.origin { lat, lon, kx, kz }. Resolves to the number of workplaces moved.
export async function upgrade(pool, O, find = tiles) {
  if (!O) return 0;
  const xz = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz], ll = (x, z) => ({ lat: O.lat - z / O.kz, lon: O.lon + x / O.kx });
  const moved = await Promise.all(plan(pool, xz).map(j => find(j.kinds, j.x, j.z, j.max).then(hit => settle(j.n, hit, ll), () => false)));
  return moved.filter(Boolean).length;
}
