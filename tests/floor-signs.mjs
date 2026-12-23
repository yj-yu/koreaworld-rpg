// Upper floor tenant signs (public/props-ext/floor-signs.js): who gets one, on which wall, and that none overlap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clearOf, inside, isTenant, layout, lines, streetWall } from '../public/props-ext/floor-signs.js';

const shop = (cat, name) => [0, 0, 0, cat, name];
assert.ok(isTenant(shop(2, '가나성형외과의원')) && isTenant(shop(3, '다라영어학원')));
for (const no of [shop(2, '마바온누리약국'), shop(0, '사아김밥'), shop(6, '자차빌딩의원'), shop(2, '카타동물병원')]) assert.ok(!isTenant(no), no[4]);
assert.deepEqual(lines('가나성형외과의원'), ['가나', '성형외과의원']);
assert.deepEqual(lines('의원'), ['의원'], 'nothing left over stays on one line');

// The wall that carries the street signs wins, for both windings of the outline.
const box = [0, 0, 20, 0, 20, 10, 0, 10], front = [[5, 10.1, 4, 'a', 2, 0, 1, 1], [9, 10.1, 4, 'b', 2, 0, 1, 1]];
for (const pts of [box, [0, 0, 0, 10, 20, 10, 20, 0]]) {
  const w = streetWall({ pts }, front);
  assert.ok(w.nz > .999 && Math.abs(w.len - 20) < 1e-9);
  // Seen from the street the wall runs from left to right.
  assert.ok(Math.abs(w.rx - w.nz) < 1e-9 && Math.abs(w.rz + w.nx) < 1e-9);
  assert.ok(!inside(w.ax + w.rx * 10 + w.nx * .3, w.az + w.rz * 10 + w.nz * .3, pts), 'outward is outside');
}
assert.equal(streetWall({ pts: box }, []), null, 'no street signs, no guess');

const wall = { len: 20 }, names = ['가의원', '나다치과', '라마피부과의원', '바사안과', '아자학원', '차카한의원', '타파내과', '하거네일'];
const taken = [[2, 9, 3.2, 4], [.2, 1, 4.7, 8]], start = taken.length, out = layout(wall, 40, names, taken);
assert.ok(out.length >= names.length, 'every tenant fits on a tall wall');
assert.equal(new Set(out.map(s => s.name)).size, names.length);
taken.forEach((a, i) => taken.forEach((b, j) => {
  if (i < j && j >= start) assert.ok(a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2], `${a} over ${b}`);
}));
for (const s of out) assert.ok(s.y >= 4.2 && s.y + s.h <= 39.2, 'above the shops, below the roof');
assert.deepEqual(layout(wall, 40, names, []), layout(wall, 40, names, []), 'same signs on every visit');
assert.equal(layout(wall, 6, names, []).length, 0, 'no upper floor');
assert.ok(layout(wall, 40, names, [], t => t > 10).every(s => s.t > 10), 'nothing behind a neighbour');

// A board behind a ledge moves up until it is clear. No ledge, or one well below: it stays. It never rises past the roof.
assert.ok(Math.abs(clearOf(10.2, 10, 10.95, 40) - .55) < 1e-9);
assert.equal(clearOf(-Infinity, 10, 10.95, 40), 0);
assert.equal(clearOf(9.5, 10, 10.95, 40), 0);
assert.equal(clearOf(39.9, 38, 38.95, 40), 0);

// The planner hands over its own blade signs so that these keep clear of them.
assert.match(readFileSync(new URL('../src/signs.js', import.meta.url), 'utf8'), /signInfo, rects, spots, blades \}/);
console.log(`[PASS] floor signs: ${out.length} for ${names.length} tenants, none overlapping`);
