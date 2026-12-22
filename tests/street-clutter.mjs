// Shop-front clutter (public/props-ext/street-clutter.js) and power cabinet wear (public/props-ext/cabinet-wear.js): which shops put out
// boards, parcels, crates and scooters, at what hours, which board design a shop gets, and that the cabinet decal plans stay on the door.
// Run: node tests/street-clutter.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clutterOf, designOf, PART, DESIGNS } from '../public/props-ext/street-clutter.js';
import { cellPlan, CELLS, FACE_L, FACE_H } from '../public/props-ext/cabinet-wear.js';

// board designs follow the shop name first, then the category
assert.equal(designOf(0, '골목 커피'), 0);
assert.equal(designOf(0, '바삭 치킨'), 2);
assert.equal(designOf(2, '라온 헤어'), 4);
assert.equal(designOf(2, '행복 공인중개사'), 6);
assert.equal(designOf(1, '스마트 모바일'), 5);
for (let c = 0; c < 6; c++) for (let r = 0; r < 1; r += .1) { const d = designOf(c, '', r); assert.ok(d >= 0 && d < DESIGNS); }

// rates over many shops (estimates, kept within sane bounds) and opening hours
const count = (cat, h) => { const n = [0, 0, 0, 0]; for (let s = 0; s < 4000; s++) for (const it of clutterOf(cat, '', s * 7919 + 13, h)) n[it[0]]++; return n.map(v => v / 4000); };
const food = count(0, 13), shop = count(1, 13), night = count(0, 4), early = count(1, 8);
assert.ok(food[PART.board] > .45 && food[PART.board] < .65, 'food boards ' + food[PART.board]);
assert.ok(shop[PART.board] > .27 && shop[PART.board] < .43, 'shop boards ' + shop[PART.board]);
assert.equal(night[PART.board], 0, 'no boards at 04:00');
assert.equal(early[PART.board], 0, 'shops have no board out before 10:00');
assert.equal(food[PART.parcels], 0, 'restaurants get crates, not parcels');
assert.ok(shop[PART.parcels] > .14 && shop[PART.parcels] < .26);
assert.ok(food[PART.crates] > .16 && food[PART.crates] < .28);
assert.ok(food[PART.scooter] > .08 && food[PART.scooter] < .2, 'scooters ' + food[PART.scooter]);
// deterministic per shop
assert.deepEqual(clutterOf(0, '', 123457, 13), clutterOf(0, '', 123457, 13));

// cabinet decals: every cell has the warning sticker, everything stays on the door face
for (let k = 0; k < CELLS; k++) {
  const p = cellPlan(k);
  assert.ok(p.some(d => d.t === 'warn'), 'warning sticker on cell ' + k);
  for (const d of p) assert.ok(d.x >= 0 && d.y >= 0 && d.x + (d.w || 0) <= FACE_L + .05 && d.y + (d.h || d.w || 0) <= FACE_H + .05, `cell ${k} ${d.t} off the face`);
}
// generic text only: no phone numbers or web addresses in the atlas sources
for (const f of ['street-clutter.js', 'cabinet-wear.js']) {
  const src = readFileSync(new URL('../public/props-ext/' + f, import.meta.url), 'utf8');
  assert.ok(!/\b0\d{1,2}-\d{3,4}-\d{4}\b|www\.|https?:\/\//.test(src.replace(/^\s*\/\/.*$/gm, '')), f + ' has a phone number or address');
}
console.log('PASS street-clutter', { food: food.map(v => +v.toFixed(2)), shop: shop.map(v => +v.toFixed(2)) });
