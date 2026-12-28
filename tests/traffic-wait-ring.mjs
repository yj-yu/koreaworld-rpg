// Cars that wait for each other in a ring must not stand for good: one of them goes, and only one (Yeongdeungpo rotary).
import assert from 'node:assert/strict';
import { bodiesTouch } from '../public/traffic-ext/autopilot.js';
import { crossSpans, sideLine } from '../public/traffic-ext/junctions.js';
import { sampleEdgeAt } from '../src/traffic/road-graph.js';
import { joinTurn, ringSqueeze, turnCrawlSpeed, waitRing } from '../src/traffic/index.js';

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
// A side road car stops with its front clear of the main road's lanes, and a road that is crossed knows where.
{
  const road = (u, v, w, ...pts) => {
    const cumLen = [0]; for (let i = 2; i < pts.length; i += 2) cumLen.push(cumLen.at(-1) + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
    const L = cumLen.at(-1), n = pts.length, l = L - cumLen.at(-2);
    return { u, v, w, c: 1, pts, cumLen, L, mx: (pts[0] + pts[n - 2]) / 2, mz: (pts[1] + pts[n - 1]) / 2, dx1: (pts[n - 2] - pts[n - 4]) / l, dz1: (pts[n - 1] - pts[n - 3]) / l };
  };
  const main = road(1, 9, 14, -60, 0, 0, 0), right = road(2, 9, 7, 0, 60, 0, 0), left = road(3, 9, 7, 0, -60, 0, 0);
  const lane = r => r ? 5 : 1.6;
  const R = sideLine(right, main, sampleEdgeAt, lane), L = sideLine(left, main, sampleEdgeAt, lane);
  assert.ok(R[2] === 1 && Math.abs(60 - R[0] - 6.65) < .6, 'stops 1.65 m outside the outer lane centre');
  assert.ok(L[2] === -1 && L[0] > 59, 'from the left our lanes begin at the centre line');
  assert.equal(sideLine(road(4, 9, 7, -60, 6, 0, 0), main, sampleEdgeAt, lane), null, 'flat merge');
  const up = road(5, 6, 10, -30, -50, -30, 50);
  assert.deepEqual(crossSpans(main, [main, up, right]), [[24.5, 35.5]]);
  assert.deepEqual(crossSpans(main, [{ ...up, ys: [1] }]), [], 'a deck above does not count');
  assert.equal(crossSpans(main, [up, road(7, 8, 10, -20, 50, -20, -50)]).length, 1, 'two halves of one road');
}
// Autopilot sees a car that stands across its nose (Gwanghwamun: it pressed against a waiting taxi until the taxi broke down).
{
  const over = (dx, dz, bx, bz) => bodiesTouch(dx, dz, 0, -1, 2.3, .95, bx, bz, 2.45, .95);
  assert.ok(over(-1.5, -3, 1, 0), 'taxi across the nose');
  assert.ok(!over(-1.5, -4, 1, 0), 'a metre of room');
  assert.ok(!over(-1.5, 3, 1, 0), 'behind us');
  assert.ok(!over(-3.6, -3, 1, 0), 'past our corner');
  assert.ok(!over(2.2, -1, 0, -1), 'next lane');
}
// Gwanghwamun after Gangnam, Sinchon and Jongno. The long sedan is turning
// west while the autopilot is stopped at the entrance to the same bend.
{
  const sedan = { len: 5.035, wid: 1.88, cv: { 7: 1 } };
  const car = { length: 4.71, width: 1.825 };
  const ap = { on: true, lsR: sedan, lsT: 15.3, why: [2.072, 0, 2.2, { ref: sedan }] };
  const crawl = (state = ap, speed = 0, vehicle = car, dot = -.895) => turnCrawlSpeed(sedan, state, speed, vehicle, -4.111, 5.703, dot);
  assert.equal(crawl(), .25);
  for (const change of [{ on: false }, { rv: {} }, { kt: {} }, { lsT: 4 }, { lsR: {} },
    { why: [0, 0, .6] }, { why: [1, 0, 2.2, { ref: {} }] }]) assert.equal(crawl({ ...ap, ...change }), 0);
  assert.equal(crawl(ap, 0, car, .95), 0, 'following in the same lane');
  assert.equal(crawl(ap, 0, car, -.5), 0, 'crossing traffic');
  assert.equal(crawl(ap, .2), 0);
  assert.equal(crawl(ap, -.2), 0);
  assert.equal(crawl(ap, 0, { length: 11, width: 2.5 }), 0, 'bus occupies the gap');
  assert.equal(crawl(ap, 0, null), 0);
  const limit = .45 + (Math.hypot(sedan.len, sedan.wid) + Math.hypot(car.length, car.width)) / 2;
  assert.equal(turnCrawlSpeed(sedan, ap, 0, car, limit - .01, 0, -.9), 0);
  assert.ok(Math.abs(turnCrawlSpeed(sedan, ap, 0, car, 0, limit + .08, -.9) - .08) < 1e-8);
  sedan.cv = null;
  assert.equal(crawl(), 0, 'a straight queue keeps its standstill gap');
}
console.log('traffic-wait-ring ok');
