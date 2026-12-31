// Refresh reviewed stops without loading the national road graph.
// Then regenerate the boarding pages with scripts/coach-guide/build.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { corrections, placeKerbs, tileKey } from './kerbs.mjs';

const base = new URL('../../../public/bus/coach/', import.meta.url);
const read = key => JSON.parse(readFileSync(new URL(key + '.json', base)));
const keys = new Set(corrections.map(([, x, z]) => tileKey(x, z)));
const tiles = new Map([...keys].map(key => [key, read('t_' + key)]));
const changed = placeKerbs(read('index').s, tiles);
if (process.argv.includes('--check')) {
  if (changed.size) throw Error('Stale coach kerbs in ' + [...changed].join(', '));
} else {
  for (const key of changed)
    writeFileSync(new URL('t_' + key + '.json', base), JSON.stringify(tiles.get(key)));
}
console.log(corrections.length, 'reviewed stops,', changed.size, 'changed tiles');
