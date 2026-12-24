// Cars that wait for each other in a ring must not stand for good: one of them goes, and only one (Yeongdeungpo rotary).
import assert from 'node:assert/strict';
import { joinTurn, ringSqueeze, waitRing } from '../src/traffic/index.js';

const car = (v = 0) => ({ active: true, motion: [0, v], _who: 0, _wr: null, blockT: 5, goT: -9, goQ: undefined });
const go = (a, o, now) => { const r = waitRing(a, o, now); if (r) { a.goQ = o; a.goT = now; } return r; }; // aheadLimit takes the turn when nothing else holds the car
const ring = n => { const c = Array.from({ length: n }, () => car()); c.forEach((a, i) => { a._wr = c[(i + 1) % n]; }); return c; };

for (const n of [2, 3, 4, 8]) {
  const c = ring(n);
  assert.deepEqual(c.map(a => go(a, a._wr, 100)), c.map((_, i) => i === 0), `ring of ${n}: exactly one goes`);
}
// The one that goes keeps its turn once it rolls, and the others still wait for it.
let c = ring(3); go(c[0], c[1], 100); c[0].motion[1] = 4; c[0].blockT = 0;
assert.equal(go(c[0], c[1], 100.5), true);
assert.equal(waitRing(c[1], c[2], 100.5), false);
// A car that something else holds takes no turn, so the next one in the ring can go.
{ const r = ring(3); assert.equal(waitRing(r[0], r[1], 100), true); assert.equal(go(r[1], r[2], 100), true); }
// It loses the turn when a second goes by without using it.
assert.equal(waitRing(c[0], c[1], 103), false);
// No ring: the queue ends at a red light, at a moving car or at nobody.
c = ring(4); c[2]._who = 3; assert.equal(waitRing(c[0], c[1], 100), false, 'red light');
c = ring(4); c[2].motion[1] = 2; assert.equal(waitRing(c[0], c[1], 100), false, 'moving car');
c = ring(4); c[2]._wr = null; assert.equal(waitRing(c[0], c[1], 100), false, 'nobody');
// A car kept out of its next road by the tail of another one (gw) is a link of the ring too.
c = ring(4); Object.assign(c[2], { _who: -1, _wr: null, gw: c[3] }); assert.equal(waitRing(c[0], c[1], 100), true, 'full exit');
// A ring further on that this car is not part of, and a wait that has only begun.
c = ring(3); const late = car(); late._wr = c[0]; assert.equal(waitRing(late, c[0], 100), false, 'not in the ring');
c = ring(3); c[0].blockT = 1; assert.equal(waitRing(c[0], c[1], 100), false, 'just stopped');
// A ring in a full junction needs less and less room, and the car that goes keeps that allowance while it rolls.
c = ring(3); c[0].blockT = 10; assert.equal(ringSqueeze(c[0], c[1], 100), 0);
c[0].blockT = 35; assert.ok(Math.abs(ringSqueeze(c[0], c[1], 100) - .6) < 1e-9);
c[0].blockT = 900; assert.equal(ringSqueeze(c[0], c[1], 100), 1.5);
Object.assign(c[0], { blockT: 0, goT: 100, goQ: c[1], goS: .6 }); assert.equal(ringSqueeze(c[0], c[1], 100.2), .6);
// Two roads that join: one car goes and the other lets it in, never both and never neither once a body is in the way.
{
  const out = {}, A = { el: -1, v: 7 }, B = { el: -1, v: 7 };
  const at = (edge, x, z, tx, tz, order, len = 4.6) => ({ edge, nx: out, order, len, wid: 1.9, motion: [0, 0, 0, 0, x, 0, z, tx, tz] });
  // A runs along x, B comes up along z and meets it at the origin.
  const both = (a, b) => [joinTurn(a, b), joinTurn(b, a)];
  assert.deepEqual(both(at(A, -20, 0, 1, 0, 1), at(B, 0, -20, 0, 1, 2)), [0, 0], 'both far away');
  assert.deepEqual(both(at(A, -12, 0, 1, 0, 1), at(B, 0, -2, 0, 1, 2)), [-1, 1], 'B has its nose in');
  assert.deepEqual(both(at(A, -1, 0, 1, 0, 1), at(B, 0, -9, 0, 1, 2)), [1, -1], 'A is in');
  for (let i = 0; i < 40; i++) {
    const r = both(at(A, -i * .2, 0, 1, 0, 1), at(B, 0, -4 + i * .1, 0, 1, 2, 11));
    assert.equal(r[0] + r[1], 0, 'one goes, one waits'); assert.notEqual(r[0], 0);
  }
  assert.deepEqual(both(at({ el: 3, v: 7 }, -12, 0, 1, 0, 1), at({ el: 3, v: 7 }, 0, -2, 0, 1, 2)), [0, 0], 'lights decide');
}
console.log('traffic-wait-ring ok');
