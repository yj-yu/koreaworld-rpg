import assert from 'node:assert/strict';
import { easeRoadGrades } from '../public/app-ext/road-grades.js';

const n = 105, size = n*n;
const road = { c: 3, flags: 0, w: 8, pts: [0,500,1000,500] };
const center = 52*n+52;
function run({ line = road, profile = x => x === 52 ? 8 : 0, skip, building, mouths, slots = [[line]] } = {}) {
  const heights = Float32Array.from({ length:size }, (_,q) => 50+profile(q%n));
  const masks = [new Uint8Array(size), new Uint8Array(size), new Uint8Array(size)];
  if (skip !== undefined) masks[skip][center] = skip === 0 ? 3 : 1;
  if (building) masks[2][building] = 1;
  const before = heights.slice();
  const count = easeRoadGrades(n,-20,-20,slots,heights,...masks,mouths);
  for (let q = 0; q < size; q++) {
    const i = q%n, j = Math.floor(q/n);
    if (Math.min(i,j,n-1-i,n-1-j) <= 4) assert.equal(heights[q],before[q]);
    assert.ok(Math.abs(heights[q]-before[q]) <= 3.001);
  }
  return { heights, count };
}
const result = run();
assert.ok(result.heights[center] < 56);
assert.equal(result.heights[center+n*4],58);
assert.deepEqual(run({ line:{ ...road, pts:[1000,500,0,500] } }),result);
assert.ok(run({ profile:x => x === 52 ? -8 : 0 }).heights[center] > 44);
assert.equal(run({ profile:x => (x-52)*2.2 }).count,0);
assert.equal(run({ profile:x => x === 52 ? 1 : 0 }).count,0);
for (const flags of [1,33,64,65,128]) assert.equal(run({line:{ ...road, flags }}).count,0);
for (const skip of [0,1,2]) assert.equal(run({ skip }).heights[center],58);
assert.equal(run({ mouths:[{ P:[[500,500],[600,600]], w:10 }] }).count,0);
assert.equal(run({ slots:[[],[],[],[],[road]] }).count,0);
assert.equal(run({ slots:[[road,{ ...road, flags:1, pts:[500,500,600,500] }]] }).count,0);
assert.equal(run({ line:{ ...road, flags:48 }}).count,result.count);
// The short driveway ends at a building and is level before cutting the ridge on the longer
// road. Dropping its first end alone would put it over one in five.
const driveway = { ...road, pts:[500,500,500,510] };
assert.equal(run({ building:center+n, slots:[[road,driveway]] }).heights[center],58);
assert.equal(run({ building:center+n, slots:[[driveway,road]] }).heights[center],58);
assert.equal(run({ profile:x => x === 6 ? 8 : 0 }).heights[52*n+4],50);
console.log('Regional ground profiles, structures, water, buildings, no data and seams passed');
