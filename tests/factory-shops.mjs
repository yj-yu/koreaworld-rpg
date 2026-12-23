// Industrial buildings with a real restaurant or shop open onto the street (scripts/bake-factory-shops.mjs).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), table = read('data/factory-shops.json');
// The table follows the current chunks and shop lists, and the worker gets the same one.
console.log(execFileSync(process.execPath, ['scripts/bake-factory-shops.mjs', '--check'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim());
assert.deepEqual(read('public/data/worker-tables.json')[21], table);
const { chunks } = read('public/chunks/manifest.json');
for (const [key, [count, ...rows]] of Object.entries(table)) {
  assert.equal(count, chunks[key].b, key);
  assert.ok(rows.length && rows.every((v, i) => v < count && (!i || v > rows[i - 1])), key);
}
// The old factory in Seongsu whose shops stand on the street face, half a metre outside the outline.
assert.ok(table['13,5'].indexOf(251, 1) > 0);
console.log('[PASS] factory shops');
