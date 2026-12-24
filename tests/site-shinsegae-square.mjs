// The rules of the square and the cathedral: hours of the screen, seasons, the picture at the right second, bells, candles, the crib.
import assert from 'node:assert/strict';
import { along, audience, LINE, LONG, LOOP, PEAKS, SHOW, SHOWS, screenAt, seasonOf, shutter } from '../public/sites/shinsegae-square-show.js';
import { albumCount, score } from '../public/sites/shinsegae-square.js';
import { angelus, bellBetween, burning, CUPS, feast, mine, toBell } from '../public/sites/shinsegae-square-cathedral.js';
import { gatherPeople } from '../public/sites/shinsegae-square-people.js';

// winter show 6 November to 31 January, 17:00 to 24:00
assert.equal(seasonOf(11, 5), 'autumn'); assert.equal(seasonOf(11, 6), 'winter'); assert.equal(seasonOf(1, 31), 'winter'); assert.equal(seasonOf(2, 1), 'spring');
for (let m = 1; m <= 12; m++) assert.equal(SHOWS[seasonOf(m, 15)].peaks.length, 3);
assert.equal(screenAt(16.9, 10).mode, 'day'); assert.equal(screenAt(17, 10).mode, 'show'); assert.equal(screenAt(23.9, SHOW + 5).mode, 'rest'); assert.equal(screenAt(3, 10).mode, 'off');
assert.equal(screenAt(.2, 10, true).mode, 'show'); assert.equal(screenAt(20, SHOW + 5).next, LOOP - SHOW - 5);
// the picture
for (const [i, p] of PEAKS.entries()) { assert.deepEqual([shutter(p).grade, shutter(p).which], [3, i]); assert.equal(shutter(p + 1).grade, 2); assert.equal(shutter(p - 2).grade, 1); assert.ok(shutter(p - 2).early > 0); assert.ok(p < SHOW); }
assert.equal(shutter(10).grade, 0); assert.equal(albumCount({ winter: [3, 2, 1], spring: [0, 0, 3] }), 3); assert.equal(albumCount(), 0);
// the screen is as long as the real one and has no step
assert.ok(Math.abs(LINE.at(-1)[0] - LONG) < .01); for (let s = 0; s < LONG - .5; s += .5) { const a = along(s), b = along(s + .5); assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - .5) < .02); }
assert.ok(along(0)[0] > along(LONG)[0]); // left of the viewer is east
// crowd and music
assert.ok(audience(19, 'winter', false, 12, 24, false) > audience(19, 'winter', false, 12, 10, false)); assert.ok(audience(19, 'winter', true, 12, 10, true) < audience(19, 'winter', true, 12, 10, false)); assert.equal(audience(3, 'winter', true, 12, 24, false), 0);
for (const s of ['winter', 'summer']) { const n = score(s); assert.ok(n.every((q, i) => !i || q[0] > n[i - 1][0]) && n.at(-1)[0] < SHOW); }
// cathedral
assert.equal(bellBetween(11.99, 12.001), 12); assert.equal(bellBetween(11, 13), null); assert.equal(bellBetween(12.01, 12.02), null); assert.equal(bellBetween(17.99, 18), 18); assert.equal(toBell(19), 11); assert.equal(toBell(11.5), .5); assert.equal(angelus().length, 23);
assert.deepEqual(feast(12, 9), { crib: false, child: false, roses: true }); assert.equal(feast(12, 24, 20).child, false); assert.equal(feast(12, 24, 22).child, true); assert.equal(feast(12, 25, 1).child, true); assert.deepEqual(feast(1, 6), { crib: true, child: true, roses: false }); assert.deepEqual(feast(7, 1), { crib: false, child: false, roses: false });
for (let h = 0; h < 24; h++) assert.ok(burning(h, 12, 24) > 0 && burning(h, 12, 24) <= CUPS - 8);
assert.equal(mine([{ day: 'a' }, { day: 'b' }], 'b').length, 1); assert.equal(mine(undefined, 'b').length, 0);
// people are added to those of the news and taken away again
const own = () => [{ i: 'n' }]; globalThis.__game = { news: { gather: own } };
const p = gatherPeople(() => [{ i: 'me' }]); p.hook(); p.hook(); assert.equal(__game.news.gather(0, 0).length, 2); p.dispose(); assert.equal(__game.news.gather, own);
console.log('site shinsegae-square ok');
