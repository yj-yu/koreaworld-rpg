// node tests/site-namsan-tower.mjs   Rules of the visit to N Seoul Tower (public/sites/namsan-tower-rules.js)
import assert from 'node:assert/strict';
import * as R from '../public/sites/namsan-tower-rules.js';

assert.deepEqual([9.9, 10, 21.9, 22, 22.4, 22.5].map(h => R.gate(h, false)), ['early', 'open', 'open', 'last', 'last', 'closed']);
assert.deepEqual([22.4, 22.5, 23].map(h => R.gate(h, true)), ['open', 'last', 'closed']);
assert.deepEqual([0, 15, 16, 35, 36, 75, 76].map(R.airGrade), [0, 0, 1, 1, 2, 2, 3]);
assert.ok(!R.litAt(16, 17.3) && R.litAt(18, 17.3) && R.litAt(23.9, 17.3) && !R.litAt(1, 17.3));

const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, a + ' is not ' + b);
near(R.way(35.6895, 139.6917).km, 1155, 8); near(R.way(40.7128, -74.006).km, 11060, 40); near(R.way(-90, 0).az, 180, .01);
near(R.turn(350, 10), 20, 1e-9); near(R.turn(10, 350), -20, 1e-9);
assert.equal(R.wind(359), '북쪽'); assert.equal(R.wind(-90), '서쪽');

// every city stands on the glass near its true direction, two to a pane at most
const P = R.panes(), seat = new Set(P.map(p => p.pane + '/' + p.row));
assert.equal(P.length, R.CITIES.length); assert.equal(seat.size, P.length);
for (const p of P) assert.ok(Math.abs(R.turn(p.az, p.pane * 11.25)) < 18, R.CITIES[p.i][1]);

// every sight can be found from some telescope, all telescopes have something by day and by night, bad air takes the far ones
const clear = { night: false, km: R.seeKm('clear', 10) }, dark = { ...clear, night: true }, dusty = { night: false, km: R.seeKm('haze', 80) };
for (const s of R.SIGHTS) { assert.ok(R.SCOPES.some(a => R.inSwing(s, a)), s.id); assert.ok(R.canSee(s, clear) || R.canSee(s, dark), s.id); const z = R.zoomFor(s); assert.ok(z >= 1.8 && z <= 9); }
for (const a of R.SCOPES) for (const sky of [clear, dark, dusty]) assert.ok(R.nextSight(a, sky), a + ' has nothing');
const lotte = R.SIGHTS.find(s => s.id === 'lotte');
assert.ok(R.canSee(lotte, clear) && !R.canSee(lotte, dusty) && !R.canSee(lotte, { night: false, km: R.seeKm('snow', 5) }));
{ const seen = {}; let got = 0; for (;;) { const s = R.nextSight(180, clear, seen); if (seen[s.id]) break; seen[s.id] = 1; got++; } assert.ok(got >= 3); assert.ok(!(seen[R.nextSight(180, dark, seen).id] & 2)); }

const t = Date.UTC(2026, 11, 24, 14); // 23:00 in Seoul
assert.equal(R.arrived([{ t }], t + 30 * 6e4).length, 0); assert.equal(R.arrived([{ t }], t + 61 * 6e4).length, 1);
assert.equal(R.climb(0), 0); assert.equal(R.climb(99), 1); assert.ok(R.climb(R.RIDE / 2) > .49 && R.climb(R.RIDE / 2) < .51);
console.log('[PASS] N Seoul Tower visit');
