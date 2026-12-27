// Fast path for an unchanged village layout. The full bake uses the same
// postprocess on the same packed positions and remains authoritative.
import { readFileSync, writeFileSync } from 'node:fs';
import { joinTownships } from './lib/country/village-membership.mjs';

const root = new URL('../public/data/country/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', root)));
const old = new Map();
for (const tile of index.tiles) {
  if (!/^-?\d+_-?\d+$/.test(tile)) throw Error('Invalid village tile key');
  const name = 'v_' + tile + '.bin';
  old.set(name, readFileSync(new URL(name, root)));
}
const files = new Map(old);
const stats = joinTownships(index, files);
console.log(stats);
if (process.argv.includes('--check')) {
  if (stats.corrected) throw Error('Stale village memberships');
} else if (process.argv.includes('--write')) {
  for (const [name, bytes] of files) {
    if (bytes !== old.get(name)) writeFileSync(new URL(name, root), bytes);
  }
}
