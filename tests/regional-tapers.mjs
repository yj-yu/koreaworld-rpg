import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { locateTaper, planTapers, taperShapes } from '../scripts/lib/regional-tapers.mjs';
import { auditTapers } from '../scripts/lib/regional-taper-audit.mjs';

const root = new URL('../', import.meta.url);
const folder = fileURLToPath(new URL('public/korea/', root));
const records = JSON.parse(readFileSync(new URL('data/roads/regional-tapers.json', root)));
const row = ['0,0', 2, [120, 132], [0, 0, 4, 0, 9, 0]];

test('a taper preserves vertices and uses the length-weighted road width', () => {
  const { source, joined } = taperShapes(row);
  assert.deepEqual(joined, { c: 2, fl: 0, w10: 127, pts: row[3] });
  assert.equal(locateTaper(source, row).baked, false);
  assert.equal(locateTaper([joined], row).baked, true);
  for (const changed of [[source[0]], [...source].reverse(), [...source, joined],
    [{ ...source[0], fl: 1 }, source[1]], [{ ...joined, w10: 120 }]]) {
    assert.throws(() => locateTaper(changed, row), /changed taper/);
  }
});

test('reject sharp bends, nonmonotone widths, large jumps and already usable pieces', () => {
  for (const [widths, pts] of [
    [[120, 132], [0, 0, 5, 0, 9, 2]],
    [[120, 132, 124], [0, 0, 4, 0, 9, 0, 14, 0]],
    [[80, 100], row[3]],
    [[120, 132], [0, 0, 6, 0, 9, 0]],
  ]) assert.throws(() => taperShapes(['0,0', 2, widths, pts]), /Unsafe/);
});

test('shipped tapers keep every old edge and reconnect both directions', () => {
  const { groups, pending, count } = planTapers(root, records);
  assert.equal(pending, 0);
  assert.ok(count >= 499);
  // Replay a spread of neighbourhoods on CI. The generator checks all
  // overlapping windows before writing, and --audit repeats that offline.
  const centres = [...groups.keys()].filter((key, i) => i % 47 === 0);
  const result = auditTapers(folder, groups, centres);
  assert.equal(result.windows, 2 * centres.length);
  assert.ok(result.maxExtra <= 12);
});
