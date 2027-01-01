import { REACH_M } from '../../public/journey/tour-core.js';
import { xz } from '../lib/korea-cells.mjs';
import { lcAt } from '../lib/korea-landcover.mjs';
import { approaches, nearbyRoads } from './roads.mjs';

// A conservative in-game proximity screen. ESA WorldCover as baked into
// the regional terrain is coarse (40 m). This cannot certify entrances,
// real pedestrian routes, hours, ownership or public admission.
const dry = cover => cover !== 13 && cover !== 10 && cover !== 255;

export function assessApproach(x, z, roads, terrain) {
  const cover = terrain(x, z);
  if (!dry(cover)) return { ok: false, reason: 'terrain', cover };
  let best = null, reason = 'no-road';
  for (const p of approaches(x, z, REACH_M, roads)) {
    if (best && best.distanceM <= p.distanceM) continue;
    // Include both ends. Check the gap at the game's 10 m terrain spacing
    // so that a road across a mapped river does not prove access.
    const steps = Math.max(1, Math.ceil(p.distanceM / 10));
    let clear = true;
    for (let i = 1; i <= steps; i++) {
      if (!dry(terrain(x + (p.px - x) * i / steps, z + (p.pz - z) * i / steps))) {
        clear = false;
        break;
      }
    }
    if (clear) best = p;
    else reason = 'wet-or-unknown-gap';
  }
  return best ? { ok: true, cover, ...best } : { ok: false, reason, cover };
}

export function checkAccess(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
      lat < 33 || lat > 39 || lon < 124 || lon > 132)
    return { ok: false, reason: 'coordinates' };
  const [x, z] = xz(lon, lat);
  return assessApproach(x, z, nearbyRoads(x, z, REACH_M), lcAt);
}
