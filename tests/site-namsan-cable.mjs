// Rules of the Namsan cable car (public/sites/namsan-cable-rules.js)
import assert from 'node:assert/strict';
import { RIDE, DWELL, HALF, FARE, VIEWS, progress, clock, parked, isOpen, rope, track, sway, left, bearing, visible } from '../public/sites/namsan-cable-rules.js';

assert.equal(progress(-1), 0); assert.equal(progress(0), 0); assert.equal(progress(RIDE), 1);
for (let t = .5, a = 0; t <= RIDE; t += .5) { const b = progress(t); assert.ok(b >= a && b - a < .5 * 3.5 / 538, 't ' + t); a = b; } // never back, never faster than 3.5 m/s
assert.ok(progress(2) * 538 < .5 && (1 - progress(RIDE - 2)) * 538 < .5, 'soft start and stop');
assert.ok(RIDE >= 180 && RIDE <= 210, 'a little over three minutes');

for (let s = 0; s < HALF * 4; s += 1.7) { // the clock has no jumps and the cabins are always opposite
  const a = clock(s * 1000), b = clock(s * 1000 + 100); assert.ok(Math.abs(a.up - b.up) < .001, 's ' + s); assert.ok(a.up >= 0 && a.up <= 1 && a.left > 0 && a.left <= RIDE);
}
const c = clock((DWELL + RIDE / 2) * 1000); assert.ok(Math.abs(c.up - .5) < .02 && c.moving && c.rising === 0);
assert.equal(clock((HALF + 5) * 1000).up, 1); assert.equal(clock((HALF + 5) * 1000).rising, 1); assert.equal(clock(HALF * 2000 + 5000).up, 0);

assert.ok(isOpen(10) && isOpen(22.9) && !isOpen(9.9) && !isOpen(23) && !isOpen(14, 'wind') && !isOpen(14, 'rain', 1) && isOpen(14, 'snow'));
assert.equal(parked({ moving: true }, false, false), false); assert.equal(parked({ moving: false }, false, false), true); assert.equal(parked({ moving: true }, false, true), true); assert.equal(parked({ moving: false }, true, true), false); assert.equal(parked({ moving: true }, true, true), true); assert.equal(parked({ moving: true }, true, false), false);

const sup = [[17, 96], [273.6, 223], [394, 240], [523, 258]];
for (const [s, y] of sup) assert.ok(Math.abs(rope(sup, s) - y) < 1e-9);
assert.ok(rope(sup, 145) < 159.4 && rope(sup, 145) > 150); // hangs below the straight line
for (let s = 17; s < 522; s++) assert.ok(Math.abs(track(sup, s + 1) - track(sup, s)) < .7);
for (let t = 0; t <= RIDE; t += .1) assert.ok(Math.abs(sway(t, [0, 90, 130, 180])) < .06);

assert.ok(FARE.both < FARE.one * 2); assert.equal(left({ n: 1, day: 5 }, 5), 1); assert.equal(left({ n: 1, day: 5 }, 6), 0); assert.equal(left(undefined, 1), 0);
assert.deepEqual(bearing(0, -1400), { dir: '북쪽', km: 1.4 }); assert.equal(bearing(-700, -700).dir, '북서쪽'); assert.equal(bearing(300, 300).dir, '남동쪽');
assert.equal(new Set(VIEWS.map(v => v.id)).size, VIEWS.length); assert.equal(visible(.7).length, VIEWS.length); assert.ok(visible(0).length < 2);
console.log('site-namsan-cable ok');
