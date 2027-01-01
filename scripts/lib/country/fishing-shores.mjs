// Supplement uncovered shores after the regular bake. The survey identifies
// harbour waters, not the positions or the present use of individual quays.
import { readFileSync } from 'node:fs';
import { korea, xz } from '../korea-cells.mjs';
import { boundaryTowns } from './town-boundaries.mjs';
import { kindOf } from '../../../public/countryside/harbour/plan.js';
import { PORT, OPEN, MOLE } from '../../../public/countryside/harbour/spots.js';

const snapshot = new URL('../../../data/sea/fishing-shores.json', import.meta.url);
const GAPS = 190; // existing harbour theme's drawing distance
const REACH = 150; // same shore search as a village with no radius

export function* fishingWaters(sources = JSON.parse(readFileSync(snapshot))) {
  // Prefer a surveyed local port over a small port in the same waters.
  for (const source of ['15147449', '15148635']) {
    for (const [lon, lat, county] of sources[source]) {
      if (!(Number.isFinite(lon) && lon > 124 && lon < 132 &&
            Number.isFinite(lat) && lat > 33 && lat < 39 && typeof county === 'string')) {
        throw Error('Invalid fishing shore coordinate or district');
      }
      if (!korea(lon, lat)) continue;
      const [x, z] = xz(lon, lat);
      yield { x, z, county, source, r: 0, houses: 0 };
    }
  }
}

function seasonal({ x, z, flags, county }) {
  const spot = { x, z, county, open: !!(flags & OPEN), mole: !!(flags & MOLE), port: !!(flags & PORT) };
  // The regular planner leaves quiet shores empty. Keep a position only if
  // the existing plan assigns work or gear there during the year.
  for (let day = 0; day < 365; day += 7) if (kindOf(spot, day)) return true;
  return false;
}

const countyOf = label => label?.split('|').slice(0, 2).join(' ');

export function* fishingShores({ waters = fishingWaters(), occupied, fleet, chosen, candidates, free, towns, locate = boundaryTowns() }) {
  for (const anchor of waters) {
    const { x, z } = anchor;
    if (occupied.near(x, z, GAPS) || fleet.near(x, z, 250) || chosen.near(x, z, 2 * REACH)) continue;
    // One working area per new harbour. Test the exact position used by the
    // client, since rounding can move a point onto water or across a boundary.
    for (const p of candidates(anchor)) {
      const px = Math.round(p.x), pz = Math.round(p.z);
      if (Math.hypot(px - x, pz - z) > REACH || occupied.near(px, pz, 70) || !free(px, pz)) continue;
      const county = countyOf(locate(px, pz));
      if (!county || countyOf(towns.at(px, pz)) !== county) continue;
      if (anchor.county && county !== anchor.county && !county.startsWith(anchor.county + ' ')) continue;
      const spot = { x: px, z: pz, yaw: p.yaw, flags: p.flags, county };
      if (!seasonal(spot)) continue;
      chosen.add(anchor);
      occupied.add(spot);
      yield { spot, anchor };
      break;
    }
  }
}
