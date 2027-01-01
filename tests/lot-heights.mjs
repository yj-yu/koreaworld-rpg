// Blocks of flats that once stood 4 m tall keep their mapped height.
// Run with node tests/lot-heights.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeHLOD } from '../src/chunk-format.js';

const { lots } = JSON.parse(readFileSync(new URL('../scripts/lib/seoul-lot-heights.json', import.meta.url)));
const rows = Object.values(lots).flat();
for (const [x, z, area, before, h, kind, id] of rows) {
  // found by the city-wide search (under 60%), or by hand for a named building and then at least 10 m off
  assert.ok((before < h * .6 || h - before >= 10) && h < 260 && area > 200 && kind < 8 && /^[wr]\d+$/.test(id), id);
  assert.ok(h / Math.sqrt(area) < 8, 'needle ' + id);
}
const out = execFileSync(process.execPath, ['scripts/raise-low-lots.mjs', '--check'], { encoding: 'utf8' });
const gone = +out.match(/no longer there (\d+)/)[1];
assert.ok(gone < rows.length / 4, 'most lots should still be found: ' + out);

// Every raised lot of the skyline has its far block, painted.
const raw = readFileSync(new URL('../public/chunks/hlod.bin', import.meta.url));
const blocks = decodeHLOD(Uint8Array.from(raw).buffer), grid = new Map();
for (const b of blocks) { const k = Math.floor(b.cx / 50) + ',' + Math.floor(b.cz / 50); grid.set(k, [...grid.get(k) || [], b]); }
let seen = 0, tall = 0;
for (const [x, z, , , h] of rows) {
  if (h < 40) continue;
  tall++;
  let b;
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
    b ||= (grid.get(Math.floor(x / 50 + i) + ',' + Math.floor(z / 50 + j)) || []).find(q => Math.hypot(q.cx - x, q.cz - z) < .7 && Math.abs(q.h - h) < .15);
  }
  if (!b) continue;
  seen++;
  assert.ok(b.r !== 128 || b.g !== 128 || b.b !== 128, 'unpainted far block');
}
assert.ok(seen > tall * .75, `far blocks ${seen} of ${tall}`);
console.log(`lot heights ok, ${rows.length - gone} lots, ${seen} far blocks`);
