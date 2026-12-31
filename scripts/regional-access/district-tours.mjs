import { readFileSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';
import { CITY_DATA } from '../../public/journey/city-data.js';
import { districtRows } from '../../public/journey/district-tour-data.js';
import { projectCircuit } from '../../public/journey/district-tour-core.js';
import { walkRows } from '../../public/journey/district-walk-data.js';
import { loadWalks } from '../../public/journey/district-walk-core.js';

const toXZ = (lat, lon) => xz(lon, lat);
const read = async url => {
  if (url.protocol !== 'file:') throw Error('Expected checked-in walk data');
  return { ok:true, json:async () => JSON.parse(readFileSync(url, 'utf8')) };
};

// The directory still owns tour IDs, stop order and unlocking. Never create
// a passport itinerary or a second source for a previously published route.
export async function directoryTours() {
  const cities = CITY_DATA.cities;
  const tours = districtRows().map(row => {
    const city = cities.find(c => c.id === row[0]);
    const route = projectCircuit(row, city, toXZ);
    return { route, host:city.id, mode:'circuits', positions:row.slice(1).map(r => r.slice(2,4)) };
  });
  const walks = walkRows();
  for (const province of new Set(walks.map(row => row[0].split(' ')[0]))) {
    const rows = walks.filter(row => row[0].startsWith(province + ' '));
    for (const route of await loadWalks(rows, cities, toXZ, {fetchData:read})) {
      tours.push({ route, host:route.district, mode:'walks', positions:route.stops.map(s => [s.lat,s.lon]) });
    }
  }
  return tours;
}
