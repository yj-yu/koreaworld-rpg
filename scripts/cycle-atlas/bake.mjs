import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

export function compact({ v, roads, sites }) {
  if (v !== 1 || !sites.length) throw Error('Invalid cycle register');
  const areas = [...new Set(sites.map(row => row[7]))].sort();
  const points = new Map();
  for (const [lat, lon, kind, name, road, , gap, area] of sites) {
    if (!Object.hasOwn(roads, road) || gap > 250 || kind < 0 || kind > 3) throw Error('Unmatched site');
    const key = [lat, lon, road].join('/');
    const row = points.get(key) ?? [lat - 33000000, lon - 124000000, road, areas.indexOf(area), 0, gap];
    if (row[4] & (1 << kind) || row[5] !== gap || areas[row[3]] !== area) throw Error('Inconsistent site');
    row[4] |= 1 << kind;
    if (kind === 0) row[6] = name;
    points.set(key, row);
  }
  return { v, roads: Object.values(roads), areas, points: [...points.values()] };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const input = new URL('../../data/places/cycle-atlas.json', import.meta.url);
  const output = fileURLToPath(new URL('../../public/data/cycle-atlas/sites.json', import.meta.url));
  const data = compact(JSON.parse(readFileSync(input, 'utf8')));
  const body = JSON.stringify(data) + '\n';
  if (Buffer.byteLength(body) > 32000 || gzipSync(body).length > 12000) throw Error('Review phone transfer');
  if (process.argv.includes('--check')) {
    if (readFileSync(output, 'utf8') !== body) throw Error('Rebuild cycle atlas');
  } else writeFileSync(output, body);
  console.log(data.points.length, 'points', Buffer.byteLength(body), 'bytes', gzipSync(body).length, 'gzipped');
}
