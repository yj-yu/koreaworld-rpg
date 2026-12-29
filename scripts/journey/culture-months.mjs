// The map boundaries and calendar records stay offline. Only aggregate
// monthly counts for each municipality are needed by the player.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { xz } from '../lib/korea-cells.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { CITY_DATA } from '../../public/journey/city-data.js';

const source = new URL('../../data/places/culture-dates.json', import.meta.url);
const target = new URL('../../public/journey/culture-months.json', import.meta.url);
const tables = [15013104, 15013106];

function summarize(days) {
  const buckets = new Uint8Array(107);
  for (const day of days) {
    const date = new Date(Date.UTC(Math.trunc(day / 10000), Math.trunc(day / 100) % 100 - 1, day % 100));
    if (!Number.isSafeInteger(day) || day < 20180101 || day > 20261130 ||
        Number(date.toISOString().slice(0, 10).replaceAll('-', '')) !== day) throw Error('Invalid calendar date');
    const month = (date.getUTCFullYear() - 2018) * 12 + date.getUTCMonth();
    buckets[month]++;
  }
  const series = [];
  buckets.forEach((count, month) => { if (count) series.push(month, count); });
  return series;
}

export function cultureMonths(snapshot, geo, cities = CITY_DATA.cities) {
  if (snapshot.version !== 1 || snapshot.tables.length !== 2) throw Error('Unexpected calendar sources');
  const records = new Map();
  snapshot.tables.forEach(({ url, rows }, i) => {
    if (url !== 'https://www.data.go.kr/data/' + tables[i] + '/standard.do') throw Error('Check calendar attribution');
    for (const [address, lat, lon, days] of rows) {
      if (!Number.isSafeInteger(lat) || !Number.isSafeInteger(lon) || !days.length) throw Error('Missing calendar location');
      const code = geo.at(...xz(lon / 1e6, lat / 1e6));
      if (!code) continue;
      const district = geo.names[code];
      if (district !== address && !district.startsWith(address + ' ') &&
          !(address === '세종' && district === '세종시')) continue;
      // Combine city wards with the same parent. A metropolitan district
      // without a parent city remains a separate row.
      const name = district.split(' ').slice(0, 2).join(' ');
      const categories = records.get(name) ?? [new Set(), new Set()];
      for (const day of days) categories[i].add(day);
      records.set(name, categories);
    }
  });
  // A city can be represented by a summit on a border. Do not offer a
  // travel action unless its reference point is inside this district.
  const verified = new Set();
  for (const { id, regions } of cities) {
    const [lat, lon] = regions[0];
    const area = geo.names[geo.at(...xz(lon, lat))];
    if (!area) continue;
    const name = area.split(' ').slice(0, 2).join(' ');
    if (name.replace(/^전남광주 /, '전남 ') === id) verified.add(name);
  }
  const rows = [...records.keys()].sort().map(name =>
    [name, ...records.get(name).map(summarize), Number(verified.has(name))]);
  return { version: 1, rows };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const data = cultureMonths(JSON.parse(readFileSync(source)), loadAreas());
  const text = JSON.stringify(data) + '\n';
  const bytes = Buffer.byteLength(text), zipped = gzipSync(text).length;
  const counties = data.rows.filter(([name]) => name.endsWith('군')).length;
  if (bytes > 24576 || zipped > 8192 || counties < 70) throw Error('Review culture calendar coverage and size');
  if (process.argv.includes('--check')) {
    if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Refresh the monthly calendar');
  } else writeFileSync(target, text);
  console.log({ districts: data.rows.length, counties, bytes, zipped });
}
