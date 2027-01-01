// Regional boulevard tree rule must not depend on the Seoul street tree grid loading (reviewer 1211 nit): when the grid failed to load,
// bvReal stayed null, the streamer passed realTrees = null and placeBoulevardTrees then planted estimated trees on every arterial, rural
// national roads included. Now bvReal starts as (and falls back to) an all-estimated grid, so realTrees is always the rule:
// Seoul chunks follow the grid, regional chunks get estimated trees only with more than 25 buildings.
// The streamer's own realTrees expression is evaluated here with stub chunk lookups, then fed to placeBoulevardTrees.
// Run: node tests/korea-tree-rule.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { placeBoulevardTrees } from '../src/props/sidewalk-props-placement.js';

const src = fs.readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
const m = src.match(/realTrees: (\{ at: \(x, z\) => \{[^\n]*?\} \}),\n/);
assert.ok(m, 'streamer passes realTrees as an object, not guarded by bvReal');
const est = src.match(/const (\w+) = \{ at: \(\) => -1 \};/)?.[1];
assert.ok(est && new RegExp(`bvReal = ${est};`).test(src), 'bvReal starts as the all-estimated grid');
assert.ok(new RegExp(`setTreeGrid: g => \\{ bvReal = g \\|\\| ${est};`).test(src), 'setTreeGrid keeps the estimated grid when the load gives nothing');
console.log('[PASS] 1. streamer wiring');

// evaluate the real expression: chunk (0, 0) is Seoul, chunk (1, 0) regional; nBld buildings in the regional chunk
const make = (bvReal, nBld) => new Function('chunkCoords', 'cKeys', 'cKey', 'chunkKey', 'collider', 'bvReal', `return ${m[1]};`)(
  (x, z) => [Math.floor(x / 500), Math.floor(z / 500)], new Set(['0,0']), (a, b) => a + ',' + b, (a, b) => a + ',' + b,
  { byChunk: new Map([['1,0', new Array(nBld).fill({})]]) }, bvReal);
const EST = { at: () => -1 }, grid = { at: () => 2 };
for (const [g, label] of [[EST, 'grid failed (estimated fallback)'], [grid, 'grid loaded']]) {
  assert.equal(make(g, 3).at(600, 10), 0, `${label}: rural regional chunk gets no trees`);
  assert.equal(make(g, 26).at(600, 10), -1, `${label}: town regional chunk (> 25 buildings) estimated`);
  assert.equal(make(g, 25).at(600, 10), 0, `${label}: exactly 25 buildings, none`);
}
assert.equal(make(EST, 3).at(100, 10), -1, 'Seoul chunk without the grid: estimated');
assert.equal(make(grid, 3).at(100, 10), 2, 'Seoul chunk with the grid: grid value');
console.log('[PASS] 2. rule table from the streamer expression');

// placement on a straight rural arterial (class 1) inside the regional chunk with the grid missing
const roads = [{ c: 1, w: 20, pts: [[550, 250], [950, 250]] }];
const place = nBld => placeBoulevardTrees({ roads, blds: [], cx: 750, cz: 250, R: 300, heightAt: () => 0, coverAt: () => 0, treeClear: [[1e6, 1e6, 1]], realTrees: make(EST, nBld) });
const rural = place(3).length, town = place(40).length;
console.log(`[info] grid missing: rural arterial trees ${rural}, town arterial trees ${town}`);
assert.equal(rural, 0, 'no estimated trees on a rural arterial when the Seoul grid failed');
assert.ok(town > 10, `town arterial still gets estimated trees (${town})`);
console.log('[PASS] 3. grid missing: rural arterial bare, town arterial planted');
console.log('=== KOREA TREE RULE TESTS PASSED ===');
