import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { romanizeKo } from '../../src/road-name-roman.js';
import { kinds, districtKey, pageFor, prefix, normalize } from '../../public/app-ext/nature-query.js';
import { beachRows } from './beach-rows.mjs';

const rows = JSON.parse(readFileSync(process.argv[2], 'utf8'));
rows.push(...beachRows(rows));
const folder = 'public/data/nature-search';
mkdirSync(folder, { recursive: true });
const pages = new Map();
const regions = [];
const ids = new Set();
for (const [name, en, province, district, kind, lat, lon, id] of rows) {
  if (!Object.hasOwn(kinds, kind) || !prefix(name) || ids.has(id)) throw Error(id + ' ' + name);
  ids.add(id);
  const region = province + ' ' + district;
  if (!regions.includes(region)) regions.push(region);
  const keys = [prefix(name), prefix(romanizeKo(name)), prefix(en), districtKey(district, romanizeKo) + '/' + kind];
  for (const key of new Set(keys.filter(Boolean))) {
    const page = pageFor(key);
    if (!pages.has(page)) pages.set(page, []);
    pages.get(page).push([key, name, normalize(en), regions.indexOf(region), kind, lat, lon, id]);
  }
}
const sizes = [], compressed = [];
for (const [page, items] of pages) {
  const local = [...new Set(items.map(i => i[3]))];
  const groups = Object.create(null);
  for (const [key, name, en, region, kind, lat, lon, id] of items) {
    const group = groups[key] ??= [];
    group.push([name, en, local.indexOf(region), kind, lat, lon, id]);
  }
  // Parse only the requested group on the phone, including on prefix misses.
  for (const key of Object.keys(groups)) groups[key] = JSON.stringify(groups[key]);
  const json = JSON.stringify([local.map(i => regions[i]), groups]) + '\n';
  sizes.push(Buffer.byteLength(json));
  compressed.push(gzipSync(json).length);
  writeFileSync(folder + '/' + page + '.json', json);
}
console.log({ places: ids.size, districts: regions.length, pages: sizes.length,
  total: sizes.reduce((a,b) => a+b), max: Math.max(...sizes), maxGzip: Math.max(...compressed) });
