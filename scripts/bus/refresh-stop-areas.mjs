// node scripts/bus/refresh-stop-areas.mjs [--check | --dry-run]
// Rebuild only the area field. No road fitting, routing or network needed.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { REGIONS } from '../../public/app-ext/regional/access/local-cells.js';
import { tagStopAreas } from './stop-areas.mjs';

const root = new URL('../../public/bus/', import.meta.url);
const args = process.argv.slice(2);
if (args.length > 1 || args.some(a => !['--check', '--dry-run'].includes(a))) throw Error('Unexpected option');
const stats = () => ({ raw: 0, gzip: 0, maxRaw: 0, maxGzip: 0 });
const plain = stats(), tagged = stats(), labels = new Set();
function record(s, text) {
  const raw = Buffer.byteLength(text), gzip = gzipSync(text).length;
  s.raw += raw;
  s.gzip += gzip;
  s.maxRaw = Math.max(s.maxRaw, raw);
  s.maxGzip = Math.max(s.maxGzip, gzip);
}
let files = 0, rows = 0, hits = 0, changed = 0, maxLabels = 0;
for (const region of REGIONS) {
  const dir = new URL(region + '/', root);
  for (const key of JSON.parse(readFileSync(new URL('index.json', dir)))) {
    if (!/^-?\d+_-?\d+$/.test(key)) throw Error('Invalid tile key');
    const url = new URL('t_' + key + '.json', dir);
    const old = readFileSync(url, 'utf8'), tile = tagStopAreas(region, JSON.parse(old));
    const text = JSON.stringify(tile);
    if (Buffer.byteLength(text) > 163840) throw Error('Regional planner byte limit exceeded: ' + url);
    files++;
    rows += tile.s.length;
    for (const row of tile.s) if (row.length === 6) hits++;
    for (const label of tile.a ?? []) labels.add(label);
    maxLabels = Math.max(maxLabels, tile.a?.length || 0);
    record(plain, JSON.stringify({ s: tile.s.map(s => s.slice(0, 5)), r: tile.r }));
    record(tagged, text);
    if (old !== text) {
      changed++;
      if (!args.length) writeFileSync(url, text);
    }
  }
}
console.log({ files, changed, rows, hits, unassigned: rows - hits, districts: labels.size, maxLabels, plain, tagged });
if (changed && args.includes('--check')) throw Error('Stale bus stop areas');
