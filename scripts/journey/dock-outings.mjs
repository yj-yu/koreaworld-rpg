// Offline only. Link existing search pins to a departure dock and a real
// return dock. A same-district match says nothing about cycle path access.
import { readFileSync } from 'node:fs';
import { groundAt, lcAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';

const root = new URL('../../public/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, root)));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const kinds = ['park', 'heritage', 'museum', 'traditional', 'attraction', 'tree', 'village', 'lighthouse', 'monument',
  'temple', 'library', 'touristinfo', 'forest'];

function destinations(index, districts) {
  const geo = loadAreas();
  const byArea = new Map();
  for (const kind of kinds) {
    for (const box of index.nearby[kind]) {
      const hash = box.at(-1);
      if (!/^[a-f0-9]{20}$/.test(hash)) throw Error('Invalid destination page');
      for (const [name, x, z, type, id] of read('korea/regional-pages/' + hash + '.json')) {
        const area = index.areas[id];
        if (type !== kind || !districts.has(area) || !name || name.length > 48 ||
            /폐관|폐업|휴관|출입제한|공사중|출입금지|군부대|사유지|사립|교도소|병영|아파트|학교도서관|임시휴/.test(name)) continue;
        if (geo.names[geo.at(x, z)] !== area || !groundAt(x, z).every(c => c !== 13 && c !== 255)) continue;
        if (!byArea.has(area)) byArea.set(area, []);
        byArea.get(area).push({ name, x, z, type });
      }
    }
  }
  return byArea;
}

// Check both legs against the 40 m land-cover grid. A short stream may
// have a crossing. Six successive wet or missing samples warrant avoiding
// the suggestion, even when the destination itself is on dry ground.
export function acrossWater(a, b, sample = lcAt) {
  const n = Math.ceil(distance(a, b) / 40);
  let run = 0;
  for (let i = 1; i < n; i++) {
    const c = sample(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n);
    run = c === 13 || c === 255 ? run + 1 : 0;
    if (run >= 6) return true;
  }
  return false;
}

// A return must still be the nearest dock within the same district.
// Prefer the origin on a tie, so a round trip stays a round trip.
function candidate(dock, place, returns, gap) {
  let best = dock, remaining = gap;
  for (const station of returns) {
    const d = distance(place, station);
    if (d < remaining) {
      best = station;
      remaining = d;
    }
  }
  return { place, gap, end: best.id, remaining };
}

export function outings(dock, candidates, returns, used = new Set()) {
  const near = [];
  for (const place of candidates) {
    const gap = distance(dock, place);
    if (gap < 250 || gap > 5000) continue;
    near.push(candidate(dock, place, returns, gap));
  }
  // Keep one short trip. For the second, favour a different kind of
  // outing and avoid repeating the same place at neighbouring docks.
  // A new place must be within 600 m of the best comparable round trip.
  const cost = v => v.gap + v.remaining;
  near.sort((a, b) => cost(a) - cost(b));
  const checked = new Map();
  function clear(v) {
    if (!checked.has(v)) {
      const end = returns.find(p => p.id === v.end);
      checked.set(v, !acrossWater(dock, v.place) && (end === dock || !acrossWater(v.place, end)));
    }
    return checked.get(v);
  }
  // A long return can cost more than the visit. Within the detour
  // budget prefer a return within one km, then a new destination.
  function choose(options, best, extra) {
    let pick = best;
    for (const v of options) {
      if (cost(v) > cost(best) + extra) break;
      if (v.remaining > 1000 && pick.remaining <= 1000) continue;
      if (!clear(v)) continue;
      if (v.remaining <= 1000 && pick.remaining > 1000) pick = v;
      if (!used.has(v.place) && used.has(pick.place)) pick = v;
      if (pick.remaining <= 1000 && !used.has(pick.place)) break;
    }
    return pick;
  }
  // A causeway can sit off the straight line. Where no dry alternative
  // exists retain the shortest option and the game's distance disclaimer.
  const shortest = near.find(clear);
  const first = shortest ? choose(near, shortest, 200) : near[0];
  if (!first) return [];
  const alternatives = near.filter(v => v.place.name !== first.place.name &&
    distance(v.place, first.place) >= 200);
  const different = v => v.place.type !== first.place.type;
  const other = alternatives.find(v => different(v) && clear(v)) ||
    alternatives.find(clear) || alternatives.find(different) || alternatives[0];
  if (!other) return [first];
  const pool = different(other) ? alternatives.filter(different) : alternatives;
  return [first, choose(pool, other, 600)];
}

export function connectOutings(docks) {
  const districts = Map.groupBy(docks, v => v.area);
  const candidates = destinations(read('app-ext/regional-index.json'), districts);
  for (const [area, stations] of districts) {
    const used = new Set();
    for (const dock of stations) {
      dock.outings = outings(dock, candidates.get(area) || [], stations, used);
      for (const trip of dock.outings) used.add(trip.place);
    }
  }
}
