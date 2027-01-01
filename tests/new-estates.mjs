// Estates and towers built after the survey stand, and the cleared houses do not.
// Run with node tests/new-estates.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeChunk } from '../src/chunk-format.js';

const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
const { hide, add } = read('scripts/lib/seoul-new-estates.json'), manifest = read('public/chunks/manifest.json');
const out = execFileSync(process.execPath, ['scripts/clear-old-estates.mjs', '--check'], { encoding: 'utf8' });
assert.match(out, /\] 0 of \d+/);

const inside = (x, z, P) => {
  let odd = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    if ((P[i + 1] > z) !== (P[j + 1] > z) && x < P[i] + (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1])) odd = !odd;
  }
  return odd;
};
const chunk = new Map(), at = ck => {
  if (!chunk.has(ck)) chunk.set(ck, decodeChunk(Uint8Array.from(readFileSync(new URL('../public/' + 'chunks/' + manifest.chunks[ck].file, import.meta.url))).buffer).buildings);
  return chunk.get(ck);
};
let stand = 0, all = 0;
for (const [ck, rows] of Object.entries(add)) for (const [h, kind, id, P] of rows) {
  all++;
  assert.ok(h >= 4 && h < 260 && kind < 8 && P.length >= 6, id);
  if (at(ck).some(b => Math.abs(b.h - h) < .1 && Math.abs(b.pts[0] - P[0]) + Math.abs(b.pts[1] - P[1]) < 1)) stand++;
}
assert.ok(stand > all * .85, `${stand} of ${all} towers stand`);

// Outside Seoul: the houses left the building tiles and the towers stand.
assert.match(execFileSync(process.execPath, ['scripts/regional-new-estates.mjs', '--check'], { encoding: 'utf8' }), /\] 0 old houses still stand, 0 buildings missing/);

// Nothing baked is left where a tower stands.
const bake = read('public/chunks/bake.json'), grid = new Map();
for (const r of bake) { const k = Math.floor(r[1] / 500) + ',' + Math.floor(r[3] / 500); (grid.get(k) || grid.set(k, []).get(k)).push(r); }
let buried = 0;
for (const [ck, rows] of Object.entries(add)) for (const [, , , P] of rows) for (const r of grid.get(ck) || []) if (r[2] < 400 && inside(r[1], r[3], P)) buried++;
assert.equal(buried, 0, 'fittings inside the new towers');
console.log(`new estates ok, ${stand} of ${all} towers, ${Object.values(hide).flat().length} old houses gone`);
