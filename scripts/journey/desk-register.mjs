// Match the published points against unambiguous administrative polygons.
// Never snap a desk onto an unrelated street or across a municipal border.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { loadAreas } from '../regional-services/areas.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { packServices, sourceAreas } from './desk-services.mjs';
import { O } from '../lib/korea-cells.mjs';

const source = JSON.parse(readFileSync(new URL('../../data/places/tourism-desks.json', import.meta.url)));
if (source.version !== 1 || source.source !== 'https://www.data.go.kr/data/15013112/standard.do' ||
    source.license !== '이용허락범위 제한 없음') throw Error('Check desk register terms');
const map = loadAreas();
const districts = [], hours = [null], rows = [];
const offset = (values, item) => {
  const key = JSON.stringify(item);
  const id = values.findIndex(v => JSON.stringify(v) === key);
  return id < 0 ? values.push(item) - 1 : id;
};
// A shared coordinate can identify several different counters. A tie
// between names on the latest survey date is ambiguous, so omit it.
const grouped = Map.groupBy(source.rows, row => row[1] + '/' + row[2]);
function latest(group) {
  const newest = group.reduce((day, row) => row[3] > day ? row[3] : day, '');
  const matches = group.filter(row => row[3] === newest);
  return matches.length === 1 ? matches : [];
}
let county = 0;
for (const [name, lat, lon, day, languages, summer, winter, daily] of [...grouped.values()].flatMap(latest)) {
  const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
  const area = map.at(x, z);
  if (!area || area !== map.at(Math.round(x), Math.round(z))) continue;
  if (groundAt(x, z).some(t => t === 13 || t === 255)) continue;
  const district = map.names[area];
  if (district.startsWith('서울')) continue;
  if (district.endsWith('군')) county++;
  rows.push([offset(districts, district), name, Math.round(lat * 1e6), Math.round(lon * 1e6),
    day, languages, offset(hours, summer), offset(hours, winter), Number(daily)]);
}
if (process.argv.includes('--source-areas')) {
  process.stdout.write(JSON.stringify({ districts, rows, towns: sourceAreas(rows) }));
} else {
  publish();
}

function publish() {
  const register = { version: 1, districts, hours, rows };
  const serviceSource = new URL('../../data/places/desk-services.json', import.meta.url);
  const services = packServices(register, JSON.parse(readFileSync(serviceSource)));
  const sidecar = new URL('../../public/data/desk-services.json', import.meta.url);
  const file = new URL('../../public/data/regional-desks.json', import.meta.url);
  const body = JSON.stringify({ ...register, services: services.revision }) + '\n';
  const bytes = Buffer.byteLength(body), compressed = gzipSync(body).length;
  console.log({ districts: districts.length, rows: rows.length, county, hours: hours.length, bytes, compressed });
  if (bytes > 58000 || compressed > 20000 || rows.length < 430) throw Error('Review desk register');
  for (const [target, text] of [[file, body], [sidecar, services.body]]) {
    if (process.argv.includes('--check')) {
      if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Rebuild ' + target);
    } else writeFileSync(target, text);
  }
}
