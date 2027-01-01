import { readFileSync } from 'node:fs';
import { xz } from './korea-cells.mjs';
import { jurisdiction } from '../../research/seoulsim/service-districts.mjs';

const source = new URL('../../data/places/portal-regions.json', import.meta.url);
const directories = { traditional: 15012894, library: 15013109, village: 15013113, forest: 15013111 };

// The 4 x 4 zone is the sampling unit of nearbyRetail and nearbyLeisure in
// public/npc/citizen-sim.js. Signed shifts agree with floor at negative x/z.
export const visitZone = (x, z, district) => [x >> 2, z >> 2, district].join(',');
export const visitSlot = (x, z) => (x & 3) + 4 * (z & 3);

export function visitSites(areas, data = JSON.parse(readFileSync(source))) {
  if (data?.version !== 1 || data.fields?.join(',') !== 'name,lat,lon') {
    throw Error('Unexpected regional destination table');
  }
  const zones = new Map(), counts = {};
  for (const [kind, id] of Object.entries(directories)) {
    const group = data.groups?.[kind];
    if (group?.url !== 'https://www.data.go.kr/data/' + id + '/standard.do' ||
        !Array.isArray(group.rows) || !group.rows.length) throw Error('Missing directory: ' + kind);
    const stats = counts[kind] = { records: group.rows.length, unknown: 0, conflict: 0, cells: 0 };
    for (const [name, lat, lon] of group.rows) {
      if (!name || !Number.isFinite(lat) || !Number.isFinite(lon) ||
          lat < 32 || lat > 39 || lon < 124 || lon > 132) throw Error('Invalid destination in ' + kind);
      const [px, pz] = xz(lon, lat);
      const x = Math.floor(px / 500), z = Math.floor(pz / 500);
      const point = areas.names[areas.at(px, pz)];
      const centre = areas.names[areas.at((x + .5) * 500, (z + .5) * 500)];
      if (!point || !centre) { stats.unknown++; continue; }
      const district = jurisdiction(point);
      if (district !== jurisdiction(centre)) { stats.conflict++; continue; }
      const key = visitZone(x, z, district), slot = visitSlot(x, z);
      if (!zones.has(key)) zones.set(key, new Map());
      const zone = zones.get(key);
      if (!zone.has(slot)) zone.set(slot, new Set());
      const kinds = zone.get(slot);
      if (!kinds.has(kind)) stats.cells++;
      kinds.add(kind);
    }
  }
  return { zones, counts };
}
