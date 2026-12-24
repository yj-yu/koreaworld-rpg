// Rules of the Myeongdong food crawl (public/sites/myeongdong-stalls-rules.js)
import assert from 'node:assert/strict';
import { FOODS, CARTS, BATCH, COOK, batch, favourite, ahead, taste, heat, greeting, extra, berries, starText } from '../public/sites/myeongdong-stalls-rules.js';

assert.equal(new Set(CARTS.map(c => c[0])).size, CARTS.length); for (const f of FOODS.keys()) assert.ok(CARTS.filter(c => c[1] === f).length >= 2, FOODS[f].id);
for (const f of FOODS) assert.ok(f.won >= 1500 && f.won <= 20000 && f.won % 500 === 0 && f.ko && f.en && f.ja && f.zh);
// a batch cooks, comes out fresh, cools, and never jumps up without cooking
for (const s of [0, 7, 23]) { let was = null, cooked = 0; for (let t = 0; t < BATCH * 2; t += .25) { const b = batch(s, t); assert.ok(b.fresh >= 0 && b.fresh <= 1 && b.next > 0 && b.next <= BATCH); if (b.left) cooked += .25; if (was && b.fresh > was.fresh + .01) assert.ok(was.left > 0 && b.fresh === 1); was = b; const after = batch(s, t + b.next + .5); assert.equal(after.fresh, 1); } assert.ok(Math.abs(cooked - COOK * 2) <= .5); }
// the line moves to another cart, is longest at that cart in the evening, shorter in rain
const days = [...Array(30).keys()].map(favourite); assert.ok(new Set(days).size > 8);
for (let d = 0; d < 30; d++) { const f = favourite(d), n = ahead(f, 19.5, d); assert.equal(n, 6); assert.ok(ahead(f, 19.5, d, true) < n && ahead(f, 16, d) < n); for (let s = 0; s < CARTS.length; s++) if (s !== f) assert.ok(ahead(s, 19.5, d) < n); }
// taste: fresh beats stale, hotteok belongs to the cold, juice to the heat, rain spoils potatoes; every food can reach five stars
const T = (id, o) => taste(id, { fresh: 1, temp: 15, wet: false, burnt: false, late: false, ...o });
for (const { id } of FOODS) { assert.ok(T(id).stars > T(id, { fresh: .15 }).stars); assert.ok(T(id, { burnt: true }).stars < T(id).stars); assert.ok([-3, 15, 30].some(temp => [true, false].some(wet => T(id, { temp, wet }).stars === 5)), id); }
assert.ok(T('hotteok', { temp: -3 }).stars > T('hotteok', { temp: 30 }).stars); assert.ok(T('juice', { temp: 30 }).stars > T('juice', { temp: -3 }).stars); assert.ok(T('potato', { wet: true }).stars < T('potato').stars);
assert.equal(T('hotteok', { temp: -3 }).why, 'weather'); assert.equal(T('potato', { wet: true }).why, 'wrong'); assert.equal(T('egg', { fresh: .2 }).why, 'stale');
assert.equal(heat(2, 1, 3), 'hot'); assert.equal(heat(2, 1, 8), 'now'); assert.equal(heat(0, 1, 0), 'now'); assert.equal(heat(1, 1, 60), 'late');
assert.deepEqual([greeting(0, 0), greeting(1, 0), greeting(1, 2), greeting(3, 0)], ['first', 'again', 'back', 'regular']); assert.deepEqual([1, 2, 3, 6].map(extra), [false, false, true, true]);
assert.ok(berries(12) && berries(5) && !berries(8)); assert.equal(starText(4.5), '★★★★☆');
console.log('site-myeongdong-stalls ok');
