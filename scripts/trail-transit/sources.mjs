// Read the installed trail surveys and the same terminal points as the
// local transit guide. Use the actual section ends, never its bounding box.
import { readFileSync } from 'node:fs';
import { areas } from '../../public/journey/connection-index.js';
import { decode } from '../../public/journey/trails/line.js';
import { xz } from '../lib/korea-cells.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';

const root = new URL('../../public/', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, root)));
export const land = p => groundAt(p.x,p.z).every(c => c !== 13 && c !== 255);

export function hubs() {
  const result = [];
  for (const [area,,url] of areas) {
    const pack = read(url);
    if (pack.v !== 2 || pack.area !== area) throw Error('Review terminal register: ' + area);
    for (const [name,x,z,county,type] of pack.terms) {
      if (type !== 0 && type !== 1) continue;
      result.push({ name, x, z, county, type:type ? 'station' : 'terminal', id:result.length });
    }
  }
  return result;
}

export function stages(geo) {
  const catalog = read('data/trails/catalog.json');
  if (catalog.version !== 1) throw Error('Review trail inventory');
  const endpoints = [];
  const seen = new Set();
  let pack, number;
  for (const row of catalog.rows) {
    if (seen.has(row.key) || !Number.isSafeInteger(row.pack)) throw Error('Invalid stage');
    seen.add(row.key);
    if (number !== row.pack) {
      number = row.pack;
      pack = read('data/trails/pack-' + number + '.json');
    }
    const raw = pack.paths[row.key];
    if (pack.version !== 1 || raw?.revision !== row.revision) throw Error('Stale trail ' + row.key);
    const { points } = decode(row, raw);
    for (const [side,p] of [points[0],points.at(-1)].entries()) {
      const [x,z] = xz(p.lon,p.lat);
      const district = geo.at(x,z);
      if (!district || !land({x,z}) || geo.names[district].startsWith('서울')) continue;
      endpoints.push({ x, z, district, row, side, type:'trail', id:endpoints.length });
    }
  }
  return { rows:catalog.rows, endpoints };
}
