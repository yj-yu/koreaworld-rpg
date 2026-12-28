// node scripts/regional-access/coverage.mjs [--json]
// Gaps mean no record was found in this district within 2 km. This
// cannot establish whether a service exists, is open or is accessible.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { REGIONS } from '../../public/journey/regional-pass/relay/directory.js';
import { nearby, routeFacilities } from '../../public/journey/regional-pass/access/near.js';
import { districtRows, kinds } from '../../public/journey/regional-pass/access/packs.js';

const read = path => readFileSync(new URL('../../public/journey/regional-pass/' + path, import.meta.url));
function totals() {
  return {
    routes: 0, routesWithResults: 0, stops: 0, served: 0,
    ...Object.fromEntries(kinds.map(kind => [kind, 0])),
    facilities: 0, bytes: 0, gzip: 0
  };
}

function accumulate(total, part) {
  for (const key of Object.keys(total)) total[key] += part[key];
}

// Independently pick route winners from each stop's own display list.
// A tie belongs to the first stop. nearby already resolves row order.
function fromStops(rows, route) {
  const byKind = new Map();
  const stops = route.stops.map(([, , lat, lon], index) => {
    const results = nearby(rows, route.district, lat, lon);
    for (const point of results) {
      const current = byKind.get(point.kind);
      if (!current || point.metres < current.metres) byKind.set(point.kind, { ...point, index });
    }
    return new Set(results.map(entry => entry.kind));
  });
  return { stops, winners: kinds.map(kind => byKind.get(kind)).filter(Boolean) };
}

const total = totals(), districts = [], provinces = [], gaps = [];
for (const region of REGIONS) {
  const routes = JSON.parse(read('relay/packs/' + region.id + '.json'));
  const province = totals();
  for (const area of region.districts) {
    const counts = totals();
    const bytes = read('access/packs/' + area.id + '.json');
    const pack = JSON.parse(bytes);
    const load = async () => pack;
    const rows = await districtRows(region, area.id, { load });
    counts.facilities = rows.length;
    counts.bytes = bytes.length;
    counts.gzip = gzipSync(bytes).length;
    for (const route of routes) {
      if (route.district !== area.id) continue;
      counts.routes++;
      const { stops, winners } = fromStops(rows, route);
      const subset = await districtRows(region, area.id, { load, stops: route.stops });
      for (const [, , lat, lon] of route.stops) {
        const all = nearby(rows, route.district, lat, lon);
        const shown = nearby(subset, route.district, lat, lon);
        if (JSON.stringify(all) !== JSON.stringify(shown)) throw Error('Invalid stop filter: ' + route.id);
      }
      const found = routeFacilities(subset, route);
      if (JSON.stringify(found) !== JSON.stringify(winners)) {
        throw Error('Mismatch between route and stop: ' + route.id);
      }
      if (found.length) counts.routesWithResults++;
      for (const [index, matches] of stops.entries()) {
        counts.stops++;
        if (matches.size) counts.served++;
        else gaps.push({
          province: region.id, district: area.id, route: route.id,
          stop: index, name: route.stops[index][0]
        });
        for (const kind of matches) counts[kind]++;
      }
    }
    if (counts.routes !== area.count) throw Error('Route count mismatch: ' + area.id);
    accumulate(province, counts);
    districts.push({ id: area.id, name: region.name + ' ' + area.name, ...counts });
  }
  if (province.routes !== routes.length) throw Error('Unmapped route in ' + region.id);
  provinces.push({ id: region.id, name: region.name, ...province });
  accumulate(total, province);
}

if (process.argv.includes('--json')) console.log(JSON.stringify({ total, provinces, districts, gaps }, null, 2));
else {
  console.table([...provinces, { name: 'Total', ...total }]);
  console.log('Districts with the most unmatched stops');
  const missing = a => a.stops - a.served;
  console.table(districts.filter(missing).sort((a,b) => missing(b) - missing(a)).slice(0, 15)
    .map(a => ({ name: a.name, stops: a.stops, gaps: missing(a), routesWithoutResults: a.routes - a.routesWithResults })));
}
