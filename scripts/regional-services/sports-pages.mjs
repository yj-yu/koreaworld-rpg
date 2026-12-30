import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { parkConflicts } from './park-conflicts.mjs';
import { loadAreas } from './areas.mjs';
import { regions, sports, validate } from '../../public/journey/trails/sports/catalog.js';

const read = file => JSON.parse(readFileSync(new URL('../../data/places/' + file + '.json', import.meta.url)));
const tables = [['park', 'leisure', 15012890], ['venue', 'venues', 15013117]];

export function compile(data = read('regional-sports'), areas = loadAreas(), terrain = groundAt) {
  if (data.version !== 1 || JSON.stringify(data.tags) !== JSON.stringify(sports)) throw Error('Changed sports');
  const pages = new Map(regions.map(([province]) => [province, { version: 1, province, towns: [], rows: [] }]));
  const positions = new Map();
  for (const [type, file, pk] of tables) {
    const group = read('portal-' + file).groups[type], info = data[type];
    if (group.url !== 'https://www.data.go.kr/data/' + pk + '/standard.do' ||
        group.license !== '이용허락범위 제한 없음' || group.url !== info.url ||
        info.dates[0] < '2025-01-01' || info.dates[0] > info.dates[1] || info.dates[1] > group.dates[1] ||
        createHash('sha256').update(JSON.stringify(group.rows)).digest('hex') !== info.sha256) {
      throw Error('Recheck portal origin, terms, dates or order');
    }
    const rejected = type === 'park' ? parkConflicts(group, areas) : null;
    let last = -1;
    for (const [i, mask, free] of info.rows) {
      if (!Number.isInteger(i) || i <= last || !group.rows[i]) throw Error('Unexpected source row');
      last = i;
      const [name, lat, lon] = group.rows[i];
      const key = lat + '/' + lon;
      // A shared administrative pin cannot distinguish two venues.
      if (positions.has(key)) positions.set(key, null);
      else positions.set(key, { name, lat, lon, mask, free, park: Number(type === 'park'), rejected: rejected?.has(i) });
    }
  }
  let shared = 0, outside = 0, wet = 0;
  for (const point of positions.values()) {
    if (!point) { shared++; continue; }
    if (point.rejected) continue;
    const { name, lat, lon, mask, free, park } = point;
    const pos = xz(lon, lat).map(Math.round);
    const district = areas.names[areas.at(...pos)];
    if (!district) { outside++; continue; }
    if (terrain(...pos).some(c => c === 13 || c === 255)) { wet++; continue; }
    let province = district.split(' ')[0];
    const town = district.slice(province.length + 1) || district;
    if (province === '전남광주') province = town.endsWith('구') ? '광주' : '전남';
    const page = pages.get(province);
    let id = page.towns.indexOf(town);
    if (id < 0) id = page.towns.push(town) - 1;
    page.rows.push([name, id, Math.round(lat * 1e6), Math.round(lon * 1e6), mask, free, park]);
  }
  return { pages, shared, outside, wet };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pages, shared, outside, wet } = compile();
  const check = process.argv.includes('--check');
  if (!check) mkdirSync(new URL('../../public/data/regional-sports/', import.meta.url), { recursive: true });
  for (const [province,, file] of regions) {
    const text = JSON.stringify(validate(pages.get(province), province)) + '\n';
    if (!check) writeFileSync(file, text);
    else if (readFileSync(file, 'utf8') !== text) throw Error('Stale page ' + province);
  }
  console.log({ total: [...pages.values()].reduce((n, p) => n + p.rows.length, 0), shared, outside, wet });
}
