import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { xz } from '../lib/korea-cells.mjs';
import { loadAreas } from './areas.mjs';
import { provinces, programs } from '../../public/journey/rural/villages/catalog.js';

const raw = name => JSON.parse(readFileSync(new URL('../../data/places/' + name, import.meta.url)));
const portal = 'https://www.data.go.kr/data/15013113/standard.do';
const checksum = rows => createHash('sha256').update(JSON.stringify(rows)).digest('hex');

export function pages(group, masks, areas) {
  if (group.url !== portal || group.license !== '이용허락범위 제한 없음' ||
      masks.version !== 1 || masks.source !== group.url ||
      JSON.stringify(group.dates) !== JSON.stringify(masks.dates) ||
      masks.rowsSha256 !== checksum(group.rows) || masks.values.length !== group.rows.length ||
      JSON.stringify(masks.tags) !== JSON.stringify(programs.map(p => p[0]))) {
    throw Error('Review village source, dates, column order and terms');
  }
  const result = new Map(provinces.map(([name]) => [name, { version: 1, province: name, towns: [], rows: [] }]));
  let unclassified = 0, outside = 0;
  group.rows.forEach(([name, lat, lon], i) => {
    const mask = masks.values[i];
    if (!Number.isSafeInteger(mask) || mask < 0 || mask >= 2 ** programs.length) throw Error('Invalid category');
    if (!mask) { unclassified++; return; }
    // The polygon join uses rounded game metres. Navigation keeps the
    // portal coordinates, including distinct points with the same name.
    const id = areas.at(...xz(lon, lat).map(Math.round));
    if (!id) { outside++; return; }
    const district = areas.names[id];
    let province = district.split(' ')[0];
    const town = district.slice(province.length + 1) || district;
    if (province === '전남광주') province = town.endsWith('구') ? '광주' : '전남';
    const page = result.get(province);
    if (!page) throw Error('Unknown province ' + province);
    let index = page.towns.indexOf(town);
    if (index < 0) index = page.towns.push(town) - 1;
    page.rows.push([name, index, Math.round(lat * 1e6), Math.round(lon * 1e6), mask]);
  });
  return { result, outside, unclassified };
}

export function compile() {
  return pages(raw('portal-regions.json').groups.village, raw('village-programs.json'), loadAreas());
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { result, outside, unclassified } = compile();
  const check = process.argv.includes('--check');
  if (!check) mkdirSync(new URL('../../public/data/village-programs/', import.meta.url), { recursive: true });
  let total = 0;
  for (const [name,, file] of provinces) {
    const data = result.get(name);
    if (!data.rows.length || data.rows.length > 256) throw Error('Check province page budget');
    total += data.rows.length;
    const payload = JSON.stringify(data) + '\n';
    if (check) {
      if (readFileSync(file, 'utf8') !== payload) throw Error('Rebuild village page ' + name);
    } else writeFileSync(file, payload);
  }
  console.log({ total, outside, unclassified });
}
