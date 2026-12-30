// node scripts/regional-amenities/bake-docks.mjs [--check]
// Storage racks alone never imply rentals. The game simulates inventory.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { O, xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { parseTransitPoints, TRANSIT_KIND } from '../../src/transit-points.js';
import { dockDirectory } from '../../public/phone/regional-docks.js';
import { bicycles } from './cycle-access.mjs';

const root = new URL('../../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));

const [left,top,right,bottom] = read('public/data/phone.json').seoulBikeBounds;
export const inSeoulRange = ({x,z}, margin = 0) =>
  x >= left - margin && x <= right + margin && z >= top - margin && z <= bottom + margin;

export function rentalPoints(source, areas, rentals, terrain = groundAt) {
  if (source?.version !== 1 || source.id !== 15017319 ||
      source.url !== 'https://www.data.go.kr/data/15017319/standard.do' ||
      source.license !== '이용허락범위 제한 없음' ||
      source.fields?.join(',') !== 'latE6,lonE6,name,province,district' ||
      !Array.isArray(source.rows) || !source.rows.length) throw Error('Unknown rental source');
  const eligible = new Set();
  for (const {x,z,rental} of rentals) {
    if (rental) eligible.add(Math.round(x) + ':' + Math.round(z));
  }
  const seen = new Set(), stations = [];
  for (const row of source.rows) {
    if (!Array.isArray(row) || row.length !== 5) throw Error('Unexpected rental fields');
    const [lat,lon,name,province,county] = row;
    if (!Number.isInteger(lat) || !Number.isInteger(lon) ||
        typeof name !== 'string' || !name.trim() || /(?:\d[ -]*){7}/.test(name)) {
      throw Error('Check rental station');
    }
    const [x,z] = xz(lon / 1e6,lat / 1e6).map(Math.round);
    const key = x + ':' + z;
    if (!eligible.has(key)) throw Error('Not in the rental register: ' + name);
    if (seen.has(key) || inSeoulRange({x,z}, 2000)) continue;
    const area = areas.names[areas.at(x,z)];
    if (!area) continue;
    const [region,district] = area.split(' ');
    // Sejong street addresses list the neighbourhood after the city.
    if (region !== province || (region !== '세종시' && district !== county)) continue;
    if (terrain(x,z).some(v => v === 13 || v === 255)) continue;
    seen.add(key);
    stations.push([x,z,name]);
  }
  stations.sort((a,b) => a[1] - b[1] || a[0] - b[0]);
  const pack = { version:1, points:stations.flat() };
  dockDirectory(pack);
  return pack;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const legacy = parseTransitPoints(readFileSync(new URL('public/data/seoul-transit-points.bin',root)));
  if (!legacy) throw Error('Check Seoul transit format');
  for (let i = 0; i < legacy.count; i++) {
    if (legacy.kinds[i] !== TRANSIT_KIND.BIKE) continue;
    const x = legacy.xs[i], z = legacy.zs[i];
    if (!inSeoulRange({x,z}, -2000)) throw Error('Review Seoul station envelope');
  }
  const data = rentalPoints(read('data/amenities/regional-dock-names.json'), loadAreas(), bicycles(O));
  const text = JSON.stringify(data) + '\n';
  const path = new URL('public/data/regional-docks.json', root);
  if (Buffer.byteLength(text) > 64 * 1024) throw Error('Review regional bike page budget');
  if (process.argv.includes('--check')) {
    if (readFileSync(path,'utf8').replaceAll('\r\n','\n') !== text) throw Error('Rebuild regional docks');
  } else writeFileSync(path,text);
  console.log(data.points.length / 3, 'regional rental points,', Buffer.byteLength(text), 'bytes');
}
