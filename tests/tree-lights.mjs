// Winter tree lights on shopping street trees (public/props-ext/tree-lights.js)
//  1. season 15 November to end of February, on from dusk (street light glow > 0.3) to 01:00
//  2. about half of the 150 m blocks light up, mostly warm white
//  3. a tree string has 220 lights, all inside the tree's crown and trunk space
// Run: node tests/tree-lights.mjs
import assert from 'node:assert/strict';
globalThis.location = { search: '' };
const { inSeason, lightsOn, blockLit, treeString } = await import('../public/props-ext/tree-lights.js');

for (const md of ['1115', '1218', '0105', '0229']) assert.ok(inSeason(md), md);
for (const md of ['1114', '0301', '0701']) assert.ok(!inSeason(md), md);
assert.ok(lightsOn(.8, 19) && lightsOn(.8, 23.5) && lightsOn(.5, 0.5));
assert.ok(!lightsOn(.1, 19) && !lightsOn(.8, 2));
let lit = 0, warm = 0;
for (let a = 0; a < 60; a++) for (let b = 0; b < 60; b++) { const c = blockLit(a * 150 + 5, b * 150 + 5); if (c >= 0) { lit++; if (!c) warm++; } }
assert.ok(lit / 3600 > .42 && lit / 3600 < .58, 'about half the blocks ' + lit);
assert.ok(warm / lit > .6 && warm / lit < .8, 'mostly warm white');
for (let seed = 0; seed < 50; seed++) {
  const h = 6 + seed % 5, S = treeString(h, seed, seed * 13);
  assert.equal(S.length, 220);
  for (const [x, y, z] of S) { assert.ok(y > 1 && y <= h * .82, 'height ' + y); assert.ok(Math.hypot(x, z) <= h * .34 + .3, 'reach'); }
}
console.log('tree-lights: PASS', { blocks: lit, warm });
