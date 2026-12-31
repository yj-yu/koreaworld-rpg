// A registered four-storey building whose shop fills nearly two nominal floors.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planChunkSigns, setSignBrands, setSignFaces, shopFrontInfo, signMount } from '../src/signs.js';
import { pointInPoly } from '../src/streamer.js';

const { brands, look } = JSON.parse(readFileSync(new URL('../public/data/sign-brands.json', import.meta.url)));
setSignBrands(brands, look);
setSignFaces(true);
const shops = [[2.5, 9, 0, 0, '명동칼국수'], [2.5, 9.2, 0, 2, '명동온누리약국']];
const register = (fl = 4, x = 2.5) => [x, 5, 1, ...Array(10).fill(0), fl << 4 | 3];
function plan(bldgColors, { st = 4.25, top = 10.41, flags = {}, others = [], ...ctx } = {}) {
  const b = { pts: [0, 0, 5, 0, 5, 10, 0, 10], x0: 0, z0: 0, x1: 5, z1: 10, top, k: 3, fl: 4, ...flags };
  const shop = {
    pos: new Float32Array([0, 0, 10, 5, 0, 10, 5, st, 10, 0, st, 10]),
    norm: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
  };
  return planChunkSigns(shops, { shop, blds: [b, ...others], heightAt: () => 0, pip: pointInPoly, bldgColors, ...ctx });
}
const before = plan(), after = plan([register()]);
assert.deepEqual(after.map(it => it[6]), [1, 2]);
const upper = after[1], band = 4.25 + (10.41 - .9 - 4.25) / 3;
assert.ok(Math.abs((upper[4] + upper[5]) / 2 - band) < 1e-8);
assert.ok(before[1][4] - upper[4] > .95);
const noHeight = rows => rows.map(it => [it[0].slice(0, 11), ...it.slice(1, 4), ...it.slice(6), it.tenant]);
assert.deepEqual(noHeight(after), noHeight(before));
assert.deepEqual(after[0], before[0]);

// The slab follows the structure, independent of the height of the letters.
const floor = row => shopFrontInfo(row, 2.5, 10).floorY;
assert.equal(floor(after[0]), undefined);
assert.equal(floor(upper), undefined, 'too little headroom above the shop');
const tall = plan([register()], { top: 14.41 });
assert.equal(floor(tall[1]), 4.25);
assert.equal(floor(plan(null, { top: 14.41, flags: { shopHead: 4.75 } })[1]), 4.75);
const signFaces = [[2.5, 5, shops[1][4], 2, 0, 1, .6, .72, 4, ['#123456', '#ffffff']]];
const measured = plan(null, { top: 14.9, signFaces }).find(it => it[6] === 2);
assert.equal(floor(measured), 3.5, 'four registered storeys below the coping');

// The raised metalwork crosses the final band but not the old one.
// The lower shop and the apartment floor above it stay in place.
const y = band - 2, profile = [[.5, .09, y - .1, 5, .2, .18], [.5, .195, y, 5, .025, 0]];
const trim = { shopTrim: { 0: [2, 288, 4] }, fronts: { 288: { 4: profile } } };
const mounted = plan([register()], trim);
assert.ok(Math.abs(signMount(mounted[1]) + .07 - .215) < 1e-8, 'letter backs clear the projecting trim');
assert.equal(signMount(mounted[0]), 0);
assert.deepEqual(shopFrontInfo(mounted[1], 2.5, 10), shopFrontInfo(upper, 2.5, 10));
for (const shopTrim of [{ 4: [2, 288, 4] }, { 0: [2, 288, 1] }, { 0: [3, 288, 4] }]) {
  assert.equal(signMount(plan([register()], { ...trim, shopTrim })[1]), 0);
}
assert.equal(signMount(plan([register()], { ...trim, fronts: { 288: { 4: [[.01, .3, y, .02, .1, 0]] } } })[1]), 0);

// An earlier registration wins even when a later one has the right count.
for (const colors of [[], [register(4, 3.5)], [register(3)], [register(3), register()]]) {
  assert.deepEqual(plan(colors), before);
}
const block = { pts: [0, 10.15, 5, 10.15, 5, 10.4, 0, 10.4], x0: 0, z0: 10.15, x1: 5, z1: 10.4, top: 6.2, k: 3 };
for (const options of [
  { st: 3.4 }, // normal shop with only one nominal floor below
  { top: 8.7, st: 4.21 }, // less than 1.2 m per remaining row
  { flags: { fittedRoof: true } },
  { outsideModel: x => x > 1 }, // only the left end would touch the landmark
  { signMountCm: { '0,100': [4, 4] } },
  { signFaces: [[2.5, 5, shops[1][4], 2, 0, 1, .6, .72, 4, ['#123456', '#ffffff']]] },
  { others: [block] }, // the old position clears this roof, the new one would intersect
]) {
  const old = plan(undefined, options);
  assert.ok(old.some(it => it[6] === 2));
  assert.deepEqual(plan([register()], options), old);
}
console.log('fitted-shop-signs OK');
