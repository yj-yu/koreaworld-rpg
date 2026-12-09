import assert from 'node:assert/strict';
import { archStorefrontReasons } from '../scripts/lib/arch-storefronts.mjs';
import { conflictCellKey, indexConflictBounds } from '../scripts/lib/conflict-geometry.mjs';

const rect = (x, z) => [x, z, x + 8, z, x + 8, z + 8, x, z + 8];
const buildings = [
  { k: 3, h: 4, pts: rect(0, 0) },
  { k: 2, h: 8, pts: rect(30, 0) },
  { k: 2, h: 8, pts: rect(30, 40) },
  { k: 4, h: 10, pts: rect(80, 0) },
  { k: 4, h: 10, pts: rect(120, 0) },
  { k: 6, h: 10, pts: rect(30, 0) },
  { k: 7, h: 8, pts: rect(30, 0).reduceRight((p, _, i, a) => i % 2 === 0 ? [...p, a[i], a[i + 1]] : p, []) },
];
const signs = new Map();
indexConflictBounds(signs, { x: 91, z: 2, x0: 75, x1: 107, z0: -14, z1: 18 });
assert.deepEqual(archStorefrontReasons({ buildings, roads: [{ c: 3, w: 8, pts: [0, -6, 55, -6] }] }, signs),
  ['commercial', 'storefront', null, 'sign', null, null, 'storefront']);
assert.deepEqual(archStorefrontReasons({ buildings, roads: [{ c: 7, w: 8, pts: [0, -6, 55, -6] }] }, signs),
  ['commercial', null, null, 'sign', null, null, null]);
assert.ok(!signs.has(conflictCellKey(4, 0)));
console.log('[PASS] ARCH-QA4 preserves source use, storefronts and sign-bearing façades');
