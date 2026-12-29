// python scripts/camping/registry.py | node scripts/camping/build.mjs [--check]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { loadAreas } from '../regional-services/areas.mjs';
import { regions, validate } from '../../public/journey/trails/camps/catalog.js';

const geo = loadAreas();
const micro = n => Math.round(n * 1e6);
const points = new Map();
const stats = { outside: 0, water: 0, shared: 0, sites: 0, county: 0, towns: 0, bytes: 0, gzip: 0 };
for (const [region, district, name, lon, lat, ...flags] of JSON.parse(readFileSync(0, 'utf8'))) {
  const pos = xz(micro(lon) / 1e6, micro(lat) / 1e6).map(Math.round);
  const area = geo.names[geo.at(...pos)];
  const expected = region + ' ' + district;
  if (area !== expected && !area?.startsWith(expected + ' ')) {
    stats.outside++;
    continue;
  }
  if (groundAt(...pos).some(v => v === 13 || v === 255)) {
    stats.water++;
    continue;
  }
  const key = pos.join(',');
  if (points.has(key)) {
    // Ambiguous shared coordinates should not earn separate visits.
    stats.shared += points.get(key) ? 2 : 1;
    points.set(key, null);
  } else points.set(key, { region, district, name, lat: micro(lat), lon: micro(lon), flags });
}
const valid = [...points.values()].filter(Boolean);
const pages = regions.map(([region, , url]) => {
  const records = valid.filter(site => site.region === region);
  const towns = [...new Set(records.map(site => site.district))].sort();
  const rows = records.map(({ district, name, lat, lon, flags }) =>
    [name, towns.indexOf(district), lat, lon, ...flags]);
  rows.sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
  const text = JSON.stringify(validate({ v: 1, region, towns, rows }, region)) + '\n';
  stats.towns += towns.length;
  stats.sites += rows.length;
  stats.county += rows.filter(r => towns[r[1]].endsWith('군')).length;
  stats.bytes = Math.max(stats.bytes, Buffer.byteLength(text));
  stats.gzip = Math.max(stats.gzip, gzipSync(text).length);
  return { url, text };
});
assert.equal(stats.sites, valid.length);
assert.ok(stats.sites >= 1000 && stats.county >= 550 && stats.bytes <= 20000 && stats.gzip <= 8000);
for (const { url, text } of pages) {
  if (process.argv.includes('--check')) assert.equal(readFileSync(url, 'utf8'), text);
  else {
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, text);
  }
}
console.log(stats);
