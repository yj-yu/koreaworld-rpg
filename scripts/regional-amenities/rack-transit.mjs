// Use the same bus stop and rail station names seen in regional exploration.
import { readFileSync } from 'node:fs';
import { pointLookup } from '../journey/connection-matches.mjs';

const root = new URL('../../public/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));

export function* transitPoints() {
  const catalog = read('app-ext/regional-index.json');
  for (const kind of ['rail', 'bus']) {
    for (const box of catalog.nearby[kind]) {
      const digest = box.at(-1);
      if (!/^[a-f0-9]{20}$/.test(digest)) throw Error('Unexpected transit page');
      for (const [name, x, z, type, district] of read('korea/regional-pages/' + digest + '.json')) {
        if (district === 0) continue;
        if (type !== kind || !catalog.areas[district]) throw Error('Unexpected transit point');
        if (!name || name.length > 48 || /[<>\p{Cc}\p{Cf}]|폐역|폐쇄|미운행/u.test(name)) continue;
        yield { name, x, z, kind, area: catalog.areas[district] };
      }
    }
  }
}

// Each storage record gets at most one stop and one station. These are
// geographic references only. They do not imply a walkable connection.
export function pairRacks(racks, points = transitPoints()) {
  const nearby = pointLookup(racks.map(rack => ({ ...rack, type: 'rack', rack })), { rack: 400 });
  for (const p of points) {
    for (const { point } of nearby(p)) {
      const { rack } = point;
      if (rack.area !== p.area) continue;
      const d = Math.hypot(p.x - rack.x, p.z - rack.z);
      const prev = rack[p.kind];
      if (prev && (prev.d < d || prev.d === d && prev.name <= p.name)) continue;
      rack[p.kind] = { name: p.name, d };
    }
  }
  return racks;
}
