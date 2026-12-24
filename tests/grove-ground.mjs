// Trees that stand with a landmark (src/landmarks/groves.js) follow the ground when the real terrain replaces the overview:
// the avenue behind Haeundae beach was planted at the 2 km overview height and stayed 90 m in the sky (2026-12-24).
// Run: node tests/grove-ground.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { plantGroves } from '../src/landmarks/groves.js';
const live = new Set(), trees = { addTrees(kind, m, bs) { const g = { m, bs }; live.add(g); const free = () => live.delete(g); free.group = { visible: true }; return free; } };
const e = { x: 1000, z: 2000, treePts: Array.from({ length: 60 }, (_, i) => [i * 8, i % 2 * 14, 9]).concat([[5, 5, 8, 'pine', 3]]) };
let ground = () => 95;
const feet = () => [...live].flatMap(g => Array.from({ length: g.m.length / 16 }, (_, i) => g.m[i * 16 + 13]));
let groves = plantGroves(e, trees, (x, z) => ground(x, z));
assert.equal(feet().length, 61);
assert.equal(groves.reseat(), undefined, 'the same ground plants nothing again');
ground = x => 6 + (x - 1000) * .004;
groves = groves.reseat();
assert.ok(groves?.length && live.size === groves.length, 'the old trees are gone');
const y = feet(); assert.equal(y.length, 61); assert.ok(y.every(v => v >= 3 && v < 9), 'every foot on the new ground: ' + Math.max(...y));
assert.ok(y.includes(3), 'a tree with its own foot height keeps it');
assert.equal(groves.reseat(), undefined);
assert.match(fs.readFileSync(new URL('../src/landmarks/index.js', import.meta.url), 'utf8'), /e\.groves\?\.reseat && isNear && \(fitTick \+ i\) % 30 === 0/);
console.log('[PASS] landmark trees are planted again when the terrain under them arrives');
