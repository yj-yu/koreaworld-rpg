// Modelled entrances (bake-villages), not surveyed names or addresses.
// SGIS via vuski/admdongkor, CC BY 4.0. See docs/REGIONAL-AREAS.md.
import { villages } from '../regional-services/hamlets.mjs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { romanizeKo } from '../../src/road-name-roman.js';
import { D_MIN,D_MAX,OFFER_R,PACE,SLACK_S } from '../../public/journey/errand-core.js';
import { marketRoads } from './fair-roads.mjs';

const distance = (p,q) => Math.hypot(p.x-q.x,p.z-q.z);
function villageGates() {
  const locate = boundaryTowns(), groups = new Map();
  for (const v of villages()) {
    if (!v.gate || v.houses < 10 || v.yards.length < 3 || !/[읍면]$/.test(v.area)) continue;
    const x = Math.round(v.gate.x), z = Math.round(v.gate.z);
    if (locate(x,z) !== v.area || locate(v.x,v.z) !== v.area) continue;
    if (!groups.has(v.area)) groups.set(v.area,[]);
    groups.get(v.area).push({x,z});
  }
  return groups;
}

export function villageLookup() {
  let groups;
  return function findGate(area, centre, pitches) {
    if (!/[읍면]$/.test(area)) return;
    groups ??= villageGates();
    const candidates = (groups.get(area) || []).filter(gate =>
      distance(centre,gate) <= 1600 &&
      pitches.every(p => {
        const d = distance(p,gate);
        return d >= D_MIN + OFFER_R && d <= D_MAX - OFFER_R;
      }) && groundAt(gate.x,gate.z).every(c => c !== 13 && c !== 255));
    if (!candidates.length) return;
    candidates.sort((a,b) => distance(a,centre) - distance(b,centre));
    const walkTo = marketRoads(centre.x,centre.z);
    for (const gate of candidates) {
      const walk = walkTo(gate);
      // Require a connected local street from every possible trader.
      // Bound the detour by the same 90 s allowance as a walking errand.
      if (!walk || !pitches.every(p => walk(p) <= distance(p,gate) + PACE * SLACK_S)) continue;
      const town = area.split('|')[2], stem = romanizeKo(town.slice(0,-1));
      const en = stem[0].toUpperCase() + stem.slice(1) + (town.endsWith('읍') ? '-eup' : '-myeon');
      return { ...gate, name:town+' 마을 입구', en:en+' village entrance' };
    }
  };
}
