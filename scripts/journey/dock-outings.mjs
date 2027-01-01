// Offline only. Link existing search pins to a departure dock and a real
// return dock. A same-district match says nothing about cycle path access.
import { readFileSync } from 'node:fs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';

const root = new URL('../../public/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, root)));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const kinds = ['park', 'heritage', 'museum', 'traditional', 'attraction', 'tree', 'village', 'lighthouse', 'monument'];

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
            /폐관|폐업|휴관|출입제한|공사중|출입금지|군부대|사유지/.test(name)) continue;
        if (geo.names[geo.at(x, z)] !== area || !groundAt(x, z).every(c => c !== 13 && c !== 255)) continue;
        if (!byArea.has(area)) byArea.set(area, []);
        byArea.get(area).push({ name, x, z, type });
      }
    }
  }
  return byArea;
}

export function outings(dock, candidates, returns) {
  const near = [];
  for (const p of candidates) {
    const gap = distance(dock, p);
    if (gap < 250 || gap > 5000) continue;
    near.push({ p, gap });
  }
  near.sort((a, b) => a.gap - b.gap);
  const chosen = [];
  for (const unique of [true, false]) {
    for (const { p, gap } of near) {
      if (chosen.some(({ place }) => place.name === p.name || distance(place, p) < 200 ||
          (unique && place.type === p.type))) continue;
      let best = dock, remaining = gap;
      for (const station of returns) {
        const d = distance(p, station);
        if (d < remaining) {
          best = station;
          remaining = d;
        }
      }
      chosen.push({ place: p, gap: Math.round(gap), end: best.id, remaining: Math.round(remaining) });
      if (chosen.length === 2) return chosen;
    }
  }
  return chosen;
}

export function connectOutings(docks) {
  const districts = Map.groupBy(docks, v => v.area);
  const candidates = destinations(read('app-ext/regional-index.json'), districts);
  for (const dock of docks) {
    dock.outings = outings(dock, candidates.get(dock.area) || [], districts.get(dock.area));
  }
}
