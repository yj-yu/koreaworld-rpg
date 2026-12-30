// Refresh only timetable fields. Keep the existing transfer graph, shelters,
// and index rather than requiring a full OSM rebuild for a clock correction.
import { hasWeekend } from './county-clocks.mjs';
import { deepStrictEqual } from 'node:assert';
import { readFileSync,writeFileSync } from 'node:fs';
import { cities,makeCity } from '../../tools/regional-transit/cities.mjs';

const check = process.argv.includes('--check');
const updates = [];
for (const [region,city,name] of cities) {
  const input = JSON.parse(readFileSync('data/bus/routes/'+region+'/'+city+'.json'));
  const changed = new Set(input.routes.filter(r=>r.dailyId || hasWeekend(r)).map(r=>city+'-'+r.id));
  if (!changed.size) continue;
  const fresh = makeCity(region,city,name,input);
  const file = 'public/data/regional-transit/'+fresh.id+'.json';
  const raw = readFileSync(file,'utf8');
  const pack = JSON.parse(raw);
  for (const [i,route] of pack.routes.entries()) {
    if (!changed.has(route.id)) continue;
    if (route.id!==fresh.routes[i]?.id) throw Error('Rebuild route order in '+file);
    route.service = fresh.routes[i].service;
    changed.delete(route.id);
  }
  if (changed.size) throw Error('Missing routes in '+file);
  pack.sources = fresh.sources;
  // Keep the checkout's newline convention, including on Windows.
  const saved = JSON.stringify(pack)+(raw.endsWith('\r\n')?'\r\n':'\n');
  // Validate the same canonical data as cities.mjs --check before writing
  // any files. Shelter annotations are produced by a separate stage.
  for (const stop of pack.stops) delete stop.shelter;
  deepStrictEqual(pack,JSON.parse(JSON.stringify(fresh)),file);
  if (saved!==raw) updates.push([file,saved]);
}
if (check && updates.length) throw Error('Stale timetable in '+updates[0][0]);
for (const [file,text] of updates) writeFileSync(file,text);
console.log('Updated municipal timetable packs',updates.length);
