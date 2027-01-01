// Run after the municipal import, before refresh-daily, bake-bus and
// regional-transit. Reuses the checked-in road estimates and stop table.
import { readFileSync } from 'node:fs';
import { nationalStops, officialRoutes, writeCity } from './lib.mjs';
import { dailyLookup } from './apply-daily.mjs';
import { dangjinPlatforms } from './cities/dangjin-platforms.mjs';

const path = new URL('../../data/bus/routes/chungcheong/dangjin.json', import.meta.url);
const input = JSON.parse(readFileSync(path));
const { city, sources } = input;
if (city !== '충청남도 당진시') throw Error('Review Dangjin city');
for (const code of ['15129754', '15067528', '15105964']) {
  if (!sources.some(s => s.url === 'https://www.data.go.kr/data/' + code + '/fileData.do')) {
    throw Error('Review Dangjin source ' + code);
  }
}
const stops = nationalStops(), official = officialRoutes();
const points = input.stops.map(([id, name, lat, lon]) => ({ id, name, lat, lon }));
const original = input.routes.map(r => ({ ...r, stops: r.stops.map(i => points[i]) }));
const routes = dangjinPlatforms(original, official, stops);
const changed = routes.filter((r, i) => r !== original[i]);
console.log('Dangjin routes requiring platform updates', changed.length);
if (changed.length) {
  if (process.argv.includes('--check')) throw Error('Stale Dangjin platform');
  // Use the same family and timetable safeguards as refresh-daily.
  // An ambiguous match must never result in a partially changed file.
  const indexed = [];
  const mapped = routes.map(route => ({ ...route, stops: route.stops.map(p =>
    indexed.push([p.id, p.name, p.lat, p.lon]) - 1) }));
  const eligible = dailyLookup(official, stops)({ city, stops: indexed, routes: mapped });
  for (const line of changed) {
    if (!eligible.has(line.id)) throw Error('Review Dangjin timetable ' + line.id);
  }
  writeCity('chungcheong', 'dangjin', { city, sources, routes });
}
