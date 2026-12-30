// node scripts/regional-bus-guide/build.mjs [--check]
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { roads } from './roads.mjs';
import { collect } from './collect.mjs';
import { bucket, COUNT, decodeBoard } from '../../public/app-ext/regional/access/bus-page.js';

const check = process.argv.includes('--check');
const folder = new URL('../../public/korea/bus-links/', import.meta.url);
if (!check) mkdirSync(folder, { recursive: true });
const pending = new Set(readdirSync(folder).filter(name => name.endsWith('.json')));
function emit(rows, prefix) {
  const pages = Array.from({ length: COUNT }, () => []);
  let links = 0, largest = 0, total = 0;
  for (const row of rows) {
    const [, x, z, next] = row;
    pages[bucket(x, z)].push(row);
    if (prefix || !row[4]) links += next.length;
    else links += decodeBoard([row], [row[0], '', 'p', x, z]).length;
  }
  for (const [i, page] of pages.entries()) {
    const name = prefix + i + '.json', url = new URL(name, folder);
    const text = JSON.stringify(page) + '\n', bytes = Buffer.byteLength(text);
    if (bytes > 32768 || page.length > 256) throw Error('Bus page exceeds mobile budget ' + name);
    if (check) {
      if (readFileSync(url, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale bus page ' + name);
    } else writeFileSync(url, text);
    largest = Math.max(largest, bytes);
    total += bytes;
    pending.delete(name);
  }
  console.log({ boards: rows.length, prefix, links, count: COUNT, largest, total });
}
const rows = collect();
emit(rows, '');
// A search-only extension must not suppress the original road board.
emit([...roads(rows.filter(row => row[3].length))], 'road_');
if (pending.size) throw Error('Unexpected bus pages: ' + [...pending].join(', '));
