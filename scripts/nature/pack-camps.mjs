import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadAreas } from '../regional-services/areas.mjs';
import { romanizeKo } from '../../src/road-name-roman.js';
import { campPage, districtKey, districts, provinceKeys } from '../../public/app-ext/nature-query.js';

// Reuse the public campsite names and pins on the regional map (data.go.kr
// 15021139, scripts/atlas-poi/fetch.py). SGIS polygons give approximate
// districts, see docs/REGIONAL-AREAS.md. Never copy operator details.
const source = new URL('../../public/data/atlas-poi/', import.meta.url);
const output = new URL('../../public/korea/camp-search/', import.meta.url);
export function bake(check) {
  const areas = loadAreas();
  const pages = new Map(), seen = new Set();
  let outside = 0, largest = 0;
  for (const file of readdirSync(source).filter(name => name.endsWith('.json')).sort()) {
    const rows = JSON.parse(readFileSync(new URL(file, source), 'utf8'));
    for (const [name, kind, x, z] of rows) {
      if (kind !== 'camp') continue;
      if (typeof name !== 'string' || !name.trim() || name.length > 26 || /[<>\p{Cc}]|&(?:#|[a-z]+;)/iu.test(name) ||
          !Number.isSafeInteger(x) || !Number.isSafeInteger(z)) throw Error('Invalid camp in ' + file);
      const area = areas.names[areas.at(x, z)];
      if (!area) { outside++; continue; }
      const [province, district = province] = area.split(' ');
      const alias = province === '전남광주' ? '전남' : province === '세종시' ? '세종' : province;
      if (!provinceKeys[alias] || !districts.includes(district)) throw Error('Unknown district ' + area);
      const label = provinceKeys[alias] + ' ' + district;
      const key = districtKey(district, romanizeKo) + '/camp';
      const page = campPage(key) + '.json';
      if (!pages.has(page)) pages.set(page, [[], Object.create(null)]);
      const [labels, groups] = pages.get(page);
      if (!labels.includes(label)) labels.push(label);
      const id = JSON.stringify([name, x, z]);
      if (seen.has(id)) throw Error('Duplicate camp ' + id);
      seen.add(id);
      (groups[key] ??= []).push([name, '', labels.indexOf(label), kind, x, z]);
    }
  }
  if (!check) mkdirSync(output, { recursive: true });
  for (const [page, [labels, groups]] of pages) {
    // Parse only the requested district on a phone.
    for (const key of Object.keys(groups)) groups[key] = JSON.stringify(groups[key]);
    const text = JSON.stringify([labels, groups]) + '\n';
    largest = Math.max(largest, Buffer.byteLength(text));
    if (largest > 32768) throw Error('Campsite page exceeds 32 KiB: ' + page);
    const path = new URL(page, output);
    if (!check) writeFileSync(path, text);
    else if (readFileSync(path, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale ' + page);
  }
  if (readdirSync(output).some(file => !pages.has(file))) throw Error('Unexpected campsite file');
  return { sites: seen.size, outside, pages: pages.size, largest };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(bake(process.argv.includes('--check')));
}
