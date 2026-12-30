// Routes of the Han boats (public/hanriver/boat-routes.js on public/data/hangang-lanes.json): they keep clear of bridge piers, banks and
// pontoons, lie parallel to their pontoon, never jump or spin, keep the published timetable, and never meet. Run: node tests/boat-routes.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { obstacles } from '../scripts/lib/han-obstacles.mjs';
import { routes, boatAt, busAt, roster, createFleet, departures, berth, KIND, GAP } from '../public/hanriver/boat-routes.js';

const data = JSON.parse(fs.readFileSync('public/data/hangang-water.json')), nav = JSON.parse(fs.readFileSync('public/data/hangang-lanes.json'));
const R = routes(data, nav), low = obstacles(data), high = obstacles(data, { air: 11.4 }), out = [], { cos, sin, hypot, abs, max, min, floor } = Math;
const hm = t => { const [h, m] = t.split(':').map(Number); return (h * 60 + m) * 60; }, no = n => data.piers.findIndex(p => p.name === `한강버스 ${n}선착장`), N = R.bus.boats.length;

// 1. movement: every leg of the river buses once, and the sightseeing trip
function sailing(name, k, at, from, to, S) {
  const O = name === 'cruise' ? high : low, len = name === 'cruise' ? 33 : 17; let p = null;
  for (let t = from; t <= to; t += .5) {
    const o = at(t);
    if (p) { S.jump = max(S.jump, hypot(o.x - p.x, o.z - p.z)); S.turn = max(S.turn, abs(Math.atan2(sin(o.h - p.h), cos(o.h - p.h)))); }
    p = o;
    // the hull as a line of points, away from the berths (there the pontoon itself is close)
    if (o.pier < 0 && o.v > .8) for (let u = -len; u <= len; u += 5.5) { const x = o.x + cos(o.h) * u, z = o.z + sin(o.h) * u, c = O.clear(x, z); if (c < S.least) { S.least = c; S.where = [x, z, t].map(Math.round); } }
  }
}
const done = new Set(), bus = { least: 1e9, turn: 0, jump: 0 }, cruise = { least: 1e9, turn: 0, jump: 0 }; let slow = 1e9, fast = 0;
R.bus.boats.forEach((B, i) => B.forEach((s, q) => { if (!s.trip) return; slow = min(slow, s.k.v); fast = max(fast, s.k.v); if (done.has(s.trip)) return; done.add(s.trip); sailing('bus', s.k, t => busAt(R.bus, i, t, {}), s.to - 1, B[q + 1].from + 1, bus); }));
sailing('cruise', KIND.cruise, t => boatAt(R.cruise, t, {}), 0, R.cruise.T, cruise);
for (const [name, S, k] of [['bus', bus, KIND.bus], ['cruise', cruise, KIND.cruise]]) {
  out.push(`${name} clearance ${S.least.toFixed(1)} m at ${S.where}, turn ${(S.turn * 114.6).toFixed(1)} deg/s, step ${S.jump.toFixed(2)}`);
  assert.ok(S.jump <= k.v * .5 + .1, `${name} jumps ${S.jump} m`); assert.ok(S.turn < .5 * k.v / 32 * 1.4, `${name} turns ${S.turn}`); assert.ok(S.least > k.half - .1, `${name} touches something: ${out.at(-1)}`);
}
assert.ok(slow > 2 && fast < 15.6 * .5144, `speeds ${slow} to ${fast} m/s stay under the 15.6 knots of the first boats`);
console.log(`[PASS] 1. ${done.size} legs: ${out.join('; ')}; ${(slow * 3.6).toFixed(0)} to ${(fast * 3.6).toFixed(0)} km/h`);

// 2. berths: parallel to the pontoon, at the gap, and a boat leaves as it lay
for (const [i, B] of R.bus.boats.entries()) for (const [q, s] of B.entries()) {
  const o = busAt(R.bus, i, s.from, {}), p = data.piers[s.pier], b = berth(p, KIND.bus.half), out = (o.x - p.c[0]) * b.n[0] + (o.z - p.c[1]) * b.n[1] - p.hw - 2.5 - KIND.bus.half - GAP, slot = Math.round(out / (2 * KIND.bus.half + GAP));
  assert.equal(o.pier, s.pier); assert.ok(abs(o.left - (s.to - s.from)) < .1); assert.ok(abs(cos(o.h) * p.u[1] - sin(o.h) * p.u[0]) < 1e-3, 'parallel to the pontoon'); assert.ok(slot >= 0 && slot < 4 && abs(out - slot * (2 * KIND.bus.half + GAP)) < .02, 'gap');
  if (q) { const e = busAt(R.bus, i, s.from - .01, {}); assert.ok(hypot(e.x - o.x, e.z - o.z) < .1 && cos(e.h - o.h) > .9999, 'arrives as it lies'); }
}
{ const o = boatAt(R.cruise, 1, {}), e = boatAt(R.cruise, -.01, {}); assert.ok(o.left > 600 && hypot(e.x - o.x, e.z - o.z) < .1); assert.equal(R.cruise.T, 3600); }

// 3. the published table: every departure of the day has one boat there until that minute, and gone after it
const TT = JSON.parse(fs.readFileSync('data/hangang/bus-timetable.json')), at = (p, t) => R.bus.boats.filter((_, i) => { const o = busAt(R.bus, i, t, {}); return o.pier === p && o.left < 1.5; }).length; let gone = 0;
for (const l of TT.lines) for (const W of [l.in, l.out]) W.forEach(([n, t], i) => { for (let k = 0; k < l.runs; k++) { const T = hm(t) + k * l.every * 60;
  if (i < W.length - 1) { assert.equal(at(no(n), T - 1), 1, `${l.name} ${n} ${T / 60}`); assert.equal(at(no(n), T + 1), 0); gone++; } else assert.ok(R.bus.boats.some((B, b) => { const e = busAt(R.bus, b, T - 5, {}), o = busAt(R.bus, b, T + 1, {}); return e.pier < 0 && o.pier === no(n); }), `${l.name} arrives ${n}`); } });
assert.equal(gone, 8 * (2 + 2 + 5 + 5)); assert.equal(data.lines.reduce((s, l) => s + 2 * l.runs, 0), 32, '32 sailings a day');
const jam = no('잠실'), yeo = no('여의도'), D = t => departures(R.bus, yeo, hm(t)); assert.deepEqual(D('12:42').map(d => [data.piers[d.to].name.slice(5, 7), d.t]), [['마곡', hm('13:00')], ['잠실', hm('13:22')]]); assert.equal(departures(R.bus, jam, hm('18:01'))[0].t, null);
console.log(`[PASS] 3. ${gone} departures of the winter table, ${N} boats: ${data.lines.map(l => `${l.name} ${roster(l).length}`).join(', ')}`);

// 4. all day long no two boats touch, and in the evening they lie where the next morning begins
const over = (a, la, wa, b, lb, wb) => { const dx = b.x - a.x, dz = b.z - a.z, c = abs(cos(a.h - b.h)), s = abs(sin(a.h - b.h)), along = (o, p, q) => abs(dx * cos(o.h) + dz * sin(o.h)) < p + q, across = (o, p, q) => abs(-dx * sin(o.h) + dz * cos(o.h)) < p + q; return along(a, la, lb * c + wb * s) && across(a, wa, lb * s + wb * c) && along(b, lb, la * c + wa * s) && across(b, wb, la * s + wa * c); };
for (let t = 0; t < 86400; t += 5) {
  const B = Array.from({ length: N }, (_, i) => busAt(R.bus, i, t, {})), C = [0, 1].map(c => boatAt(R.cruise, t + 1800 * c, {}));
  for (let i = 0; i < N; i++) { for (let j = i + 1; j < N; j++) assert.ok(!over(B[i], 17.5, 4.8, B[j], 17.5, 4.8), `buses ${i} and ${j} touch at ${t}`); for (const c of C) assert.ok(!over(B[i], 25, 12, c, 40, 14), `bus ${i} comes close to the sightseeing boat at ${t}`); }
}
{ const spots = t => Array.from({ length: N }, (_, i) => { const o = busAt(R.bus, i, t, {}); return [o.x, o.z].map(Math.round).join(); }).sort(); assert.deepEqual(spots(0), spots(86399)); }
console.log('[PASS] 4. no two boats meet in a day');

// 5. the clock: real minutes always, the hour of the game, no boat comes or goes in sight, midnight passes unseen
{
  const T0 = 1.8e9 - (1.8e9 % 86400) - 32400, none = new Float64Array(N), pos = (F, t) => Array.from({ length: N }, (_, i) => F.at(i, t, 0, {})), step = (F, t, h, P) => F.step(t, h, 1, none, P);
  // over midnight a boat is compared with the frame before
  const F = createFleet(R.bus); let last = null; for (let t = 0; t < 86400 * 2; t += 7) { const T = T0 + 3600 * 20 + t, a = last && (T + 32400) % 86400 < 7 ? last : pos(F, T - .001); step(F, T, (T + 32400) % 86400 / 3600, data.piers[jam] && { x: data.piers[jam].c[0], z: data.piers[jam].c[1] }); const b = pos(F, T); if (t) b.forEach((o, i) => assert.ok(hypot(o.x - a[i].x, o.z - a[i].z) < 1, `boat ${i} jumps at ${t}`)); last = b; assert.ok(abs(F.time(T) - (T + 32400) % 86400) < 1e-3, 'playing together: the real time'); }
  const G = createFleet(R.bus), P = { x: data.piers[yeo].c[0], z: data.piers[yeo].c[1] }; let moved = 0; // alone: an hour of the game in 90 s
  for (let t = 0; t < 3 * 3600; t++) { const T = T0 + 3600 * 3 + t, h = (12 + t / 90) % 24, a = pos(G, T - .001); step(G, T, h, P); const b = pos(G, T); if (t) b.forEach((o, i) => { if (hypot(o.x - a[i].x, o.z - a[i].z) > 4) { moved++; assert.ok(min(hypot(o.x - P.x, o.z - P.z), hypot(a[i].x - P.x, a[i].z - P.z)) >= 2500, `boat ${i} jumps in sight`); } }); assert.ok(abs(G.time(T) % 3600 - T % 3600) < 1e-3, 'minutes of the real clock'); }
  assert.ok(moved > 0, 'boats far off follow the hour'); const Z = createFleet(R.bus); step(Z, T0, 14, null); assert.equal(floor(Z.time(T0) / 3600), 14); step(Z, T0 + 1, 23.4, P); assert.equal(floor(Z.time(T0 + 1) / 3600), 23, 'a clock that is set takes the boats along');
  console.log('[PASS] 5. the clock of the game');
}
