// Reconcile existing KHS packs after a city stamp move, without fetching
// another register snapshot or changing the selected monuments and row IDs.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { CITY_DATA } from '../../public/journey/city-data.js';

const root = new URL('../../public/data/heritage-local/', import.meta.url);
const stamps = new Set(CITY_DATA.cities.flatMap(city =>
  city.spots.map(([, , lat, lon]) => lat + '/' + lon)));
let changed = 0, marked = 0;
for (const file of readdirSync(root).filter(name => name.endsWith('.json'))) {
  const url = new URL(file, root);
  const pack = JSON.parse(readFileSync(url));
  if (pack.v !== 1) throw Error('Unknown heritage schema ' + file);
  let dirty = false;
  for (const row of pack.rows) {
    if (row.length !== 6 && !(row.length === 7 && row[6] === 1))
      throw Error('Unexpected stamp format ' + row[0]);
    const active = stamps.has(row[4] + '/' + row[5]);
    if (active) marked++;
    if (active === (row.length === 7)) continue;
    if (active) row.push(1);
    else row.pop();
    dirty = true;
    changed++;
  }
  if (dirty && !process.argv.includes('--check')) writeFileSync(url, JSON.stringify(pack) + '\n');
}
console.log({ marked, changed });
if (changed && process.argv.includes('--check')) process.exitCode = 1;
