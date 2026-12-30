// Cable cars outside Seoul (public/cableways): the lines against the map and against what is published, the hours, the cycle of the cabins, the
// planned towers, and a ride in a world without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { visit, wet, inBuilding } from './helpers/east-world.mjs';
import { near } from '../scripts/lib/korea-cells.mjs';
import { xz } from '../public/visit/places.js';
import { CABLEWAYS } from '../public/cableways/list.js';
import { createCycle, isGlass, rideTime } from '../public/cableways/cycle.js';
import { createLine } from '../public/cableways/line.js';
import { planTowers, RULE } from '../public/cableways/towers.js';
import { span, rests, stopped, clockText } from '../public/cableways/hours.js';
import { sights, clearness } from '../public/cableways/sights.js';
import { rope } from '../public/sites/namsan-cable-rules.js';
import { dateOf, dayNumber } from '../public/visit/east/when.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../public/data/' + f, import.meta.url), 'utf8')), D = read('cableways/ropeways.json'), line = id => D.lines.find(l => l.id === id);
const day = (y, m, d, h = 12) => ({ ...dateOf(dayNumber(y, m, d)), h }), heroes = new Map(read('world-static.json').heroLandmarks.map(l => [l.id, l]));
globalThis.document.baseURI = 'https://x.test/'; globalThis.fetch = async () => ({ ok: true, json: async () => D });

// ---- the lines: every station is a landmark, a building of the map, or says how its place was found; the map agrees with the published length
assert.ok(D.lines.length >= 20); assert.equal(new Set(D.lines.map(l => l.id)).size, D.lines.length);
for (const l of D.lines) {
  assert.ok(l.src.length && l.note && l.fare[0] > 0 && l.hours.length, l.id); assert.ok(l.kind === 'jig' ? l.cabins === 2 : l.cabins > 20, l.id);
  let long = 0; l.ends.forEach((e, i) => {
    const [x, z] = xz(...e.at); if (i) { const [a, b] = xz(...l.ends[i - 1].at); long += Math.hypot(x - a, z - b); }
    if (e.hero) { const h = heroes.get(e.hero); assert.ok(h, e.hero); assert.ok(Math.hypot((h.lat - e.at[0]) * 110950, (h.lon - e.at[1]) * 88237) < 2, `${l.id} ${e.name} stands at its landmark`); }
    else if (!e.own) { let d = 99; near(x, z, c => { for (const P of c.b) for (let k = 0; k < P.length; k += 2) d = Math.min(d, Math.hypot(P[k] - x, P[k + 1] - z)); }); assert.ok(inBuilding(x, z, 6) || d < 25, `${l.id} ${e.name}: a mapped building, ${d.toFixed(0)} m`); }
    else assert.ok(e.est || !wet(x, z), `${l.id} ${e.name}: says how its place was found`);
  });
  assert.ok(long > l.length * .9 && long < l.length * 1.07, `${l.id}: ${long.toFixed(0)} m on the map, ${l.length} m published`);
  const p = CABLEWAYS.find(c => c[0] === 'cable-' + l.id); assert.ok(p, l.id + ' is in the list'); const [mx, mz] = xz(p[1], p[2]); for (const e of l.ends) { const [x, z] = xz(...e.at); assert.ok(Math.hypot(x - mx, z - mz) < p[3] - 500, l.id + ' wakes before a station is reached'); }
}
assert.equal(CABLEWAYS.filter(c => c[0].startsWith('cable-')).length, D.lines.length);
{ const [ax, az] = xz(...line('yeosu').ends[0].at), [bx, bz] = xz(...line('yeosu').ends[1].at); let sea = 0; for (let k = 0; k <= 50; k++) sea += wet(ax + (bx - ax) * k / 50, az + (bz - az) * k / 50); assert.ok(sea > 15, 'Yeosu crosses the harbour'); }

// ---- hours: seasons over the turn of the year, days of the week, days of rest, wind
const mokpo = line('mokpo'); assert.deepEqual(span(mokpo, day(2026, 7, 4)), [9, 21]); assert.deepEqual(span(mokpo, day(2026, 1, 6)), [9, 19]); assert.deepEqual(span(mokpo, day(2026, 12, 27)), [9, 20]);
for (const l of D.lines) for (let n = dayNumber(2026, 1, 1); n < dayNumber(2027, 1, 1); n++) { const s = span(l, dateOf(n)); assert.ok(s && s[1] - s[0] >= 6, l.id + ' has hours on every day'); }
assert.ok(rests(line('tongyeong'), day(2026, 12, 9)) && rests(line('tongyeong'), day(2026, 12, 23)) && !rests(line('tongyeong'), day(2026, 12, 16)), 'second and fourth Wednesday');
assert.ok(rests(line('gariwangsan'), day(2026, 12, 28)) && !rests(line('yeosu'), day(2026, 12, 28)));
{ const y = line('yeosu'), d = day(2026, 12, 27, 12); assert.equal(stopped(y, d, 'clear'), ''); assert.equal(stopped(y, d, 'snow'), ''); assert.equal(stopped(y, d, 'wind'), 'wind'); assert.equal(stopped(y, d, 'rain', 1), 'bolt'); assert.equal(stopped(y, { ...d, h: 9 }, 'clear'), 'early'); assert.equal(stopped(y, { ...d, h: 21.6 }, 'clear'), 'late'); assert.equal(clockText(9.5), '09:30'); }

// ---- the cycle: nobody jumps, two cabins are always opposite, and the loop carries what the makers say
const ground = (x, z) => (wet(x, z) ? 0 : 12 + 60 * (1 + Math.sin(x / 310) * Math.cos(z / 270))), a = {}, b = {}, p = {}, q = {};
for (const l of D.lines) {
  const O = createLine(l, xz, ground, wet).plan(), C = createCycle(l, O.legs.map(g => g.length)); assert.equal(isNaN(C.round), false);
  for (let t = 0; t < C.round; t += .7) { O.place(C.at(t, 0, a), p); O.place(C.at(t + .1, 0, b), q); const v = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) / .1; assert.ok(v < 8.5, `${l.id} at ${t.toFixed(0)} s: ${v.toFixed(1)} m/s`); }
  if (l.kind === 'jig') for (let t = 0; t < C.round; t += 9) { C.at(t, 0, a); C.at(t, 1, b); assert.ok(Math.abs(a.k + b.k - 1) < 1e-6 && a.dir === -b.dir, l.id + ' opposite cabins'); }
  // towers: in order, on both sides of every span the rope is over ground and water, and never steeper than a cabin can go
  for (const g of O.legs) for (let s = 0; s <= g.length; s += 5) {
    const y = rope(g.sup, s) - O.hang, x = g.x + g.u * s, z = g.z + g.v * s, far = Math.min(s, g.length - s); assert.ok(y - ground(x, z) > (far > 130 ? 5 : -1), `${l.id}: ${(y - ground(x, z)).toFixed(1)} m of air at ${s} of ${g.length.toFixed(0)} m`);
    if (s) assert.ok(Math.abs(rope(g.sup, s) - rope(g.sup, s - 5)) / 5 < 1.1, l.id + ' slope');
  }
}
const load = id => { const l = line(id), C = createCycle(l, [1]); return 3600 / C.gap * l.seats; };
assert.ok(Math.abs(load('yeosu') / 2000 - 1) < .1, `Yeosu: ${load('yeosu').toFixed(0)} people an hour, 2,000 published`); assert.ok(Math.abs(createCycle(line('palgongsan'), [1]).gap - 40) < 4, 'Palgongsan: a cabin every 40 seconds');
assert.ok(Math.abs(rideTime(line('duryunsan')) - 480) < 1); assert.equal(Array.from({ length: 50 }, (_, i) => isGlass(line('yeosu'), i)).filter(Boolean).length, 15);
{ const C = createCycle(line('yeosu'), [1462]), n = C.next(1000, 0, 1); assert.ok(n && n.wait < C.gap + 1); const c = C.at(1000 + n.wait + .01, n.i); assert.equal(c.at, 0); assert.ok(!c.ride); }
// a hill in the way gets a tower on its top, flat water none, and the one tower of Tongyeong stays one
{ const hill = s => 90 * Math.exp(-(((s - 500) / 120) ** 2)), sup = planTowers(1000, 20, 60, hill, () => false, 5); assert.ok(sup.some(t => Math.abs(t[0] - 500) < 90)); assert.ok(sup.length <= 7); assert.equal(planTowers(700, 45, 45, () => 0, () => true, 5).length, 2); assert.equal(planTowers(1800, 20, 400, s => s * .2 + 40 * Math.sin(s / 300), () => false, 5, { towers: 1 }).length, 3); assert.ok(RULE.apart > 60); }

/** the game moves a seated player itself */
const ride = (W, s) => { for (let t = 0; t < s; t += .05) { W.run(.05); W.G.st.seat?.(.05); } };
// ---- what one sees: high mountains far off, landmarks close by, nothing twice, little in the rain
{ const P = (await import('../public/mountains/peaks.js')).PEAKS, [x, z] = xz(38.168, 128.488), v = sights(P, [{ name: '신흥사', x: x + 900, z: z - 300 }], x, z, 60); assert.ok(v.some(o => o.name === '설악산' && o.high > 1700) && v.some(o => o.name === '신흥사' && !o.high), JSON.stringify(v)); assert.equal(new Set(v.map(o => o.name)).size, v.length); assert.ok(sights(P, [], x, z, 60, clearness('fog')).length < v.length); }

// ---- a day at Yeosu: ticket, wait, ride, arrival
const load1 = id => () => CABLEWAYS.find(c => c[0] === 'cable-' + id)[4]();
{
  const Y = line('yeosu'), [x, z] = xz(...Y.ends[0].at), W = await visit('cable-yeosu', load1('yeosu'), ...Y.ends[0].at); W.set(2026, 12, 27, 12).run(2);
  assert.ok(W.mesh(), 'the line is built'); assert.ok(W.triangles() < 20000, W.triangles() + ' triangles'); assert.equal(W.shown.size, 1, 'one draw'); assert.equal(W.mesh().castShadow, false);
  const g = W.P.gate(0); assert.ok(Math.hypot(g.x - x, g.z - z) < 95 && !inBuilding(g.x, g.z)); W.go(g.x, g.z).run(.6);
  let o = W.offers(); const buy = o.filter(e => e.label.includes('표 사기')); assert.equal(buy.length, 4); const won = W.won;
  const charge = W.K.pay;
  W.K.pay = async (price, valid) => { await Promise.resolve(); return valid() && charge(price); };
  const pending = buy[0].run();
  W.G.weather.mode = 'wind'; await pending;
  assert.equal(W.won, won); assert.equal(W.P.tickets.now, null);
  W.G.weather.mode = 'clear'; W.K.pay = charge;
  const glass = buy.find(e => e.label.includes('왕복') && e.label.includes('유리'));
  await Promise.all([glass.run(), buy[0].run()]); await buy[1].run(); assert.equal(won - W.won, 24000);
  o = W.offers(); const go = o.find(e => e.label.includes('방면 타기')); assert.ok(go && go.label.includes('자산정류장') && go.label.includes('2')); go.run(); ride(W, 40); assert.ok(W.P.me, 'in a cabin'); assert.ok(isGlass(Y, W.P.me.i), 'with a glass floor'); assert.equal(W.P.tickets.now.left, 1);
  assert.equal(W.G.st.airView != null, true, 'eyes in the cabin'); let high = 0; for (let i = 0; i < 24; i++) { ride(W, 10); high = Math.max(high, W.pos.y); } assert.ok(high > 24, `${high.toFixed(0)} m over the harbour`); assert.ok(W.said.some(s => s.includes('여수항')));
  ride(W, 120); assert.equal(W.P.me, null); const [ux, uz] = xz(...Y.ends[1].at); assert.ok(Math.hypot(W.pos.x - ux, W.pos.z - uz) < 95, 'at the other station'); assert.equal(W.G.st.airView, null); assert.ok(W.said.at(-1).includes('자산정류장'));
  // a gale: nobody boards, the cabins stand still, the ticket stays
  W.G.weather.mode = 'wind'; go.run(); assert.ok(!W.P.waiting && !W.P.me); W.run(1); assert.ok(W.P.held); const T = W.P.T; W.run(3); assert.equal(W.P.T, T); assert.ok(!W.offers().some(e => e.label.includes('방면'))); W.G.weather.mode = 'clear'; W.run(1); assert.ok(W.P.T > T); assert.equal(W.P.tickets.now.left, 1);
  const old = W.P.tickets.use();
  W.K.kept.ticket = { ...old, left: 1 };
  W.P.tickets.giveBack(old);
  assert.equal(W.P.tickets.now.left, 1, 'cancelled cabin cannot credit a replacement ticket');
  W.P.dispose(); assert.equal(W.shown.size, 0); assert.equal(W.G.streamer.collider.extra.length, 0);
}
// ---- Mokpo: off at the station on the way; Daedunsan: two cabins, the wait is that of the timetable
{
  const M = line('mokpo'), W = await visit('cable-mokpo', load1('mokpo'), ...M.ends[0].at); W.set(2026, 12, 28, 12).run(2); const g = W.P.gate(0); W.go(g.x, g.z).run(.6); await W.offers().find(e => e.label.includes('왕복')).run(); W.offers().find(e => e.label.includes('방면')).run(); ride(W, 70); assert.ok(W.P.me);
  let off = null; for (let i = 0; i < 400 && !off; i++) { ride(W, 1); off = W.offers().find(e => e.label.includes('내리기')); } assert.ok(off && off.label.includes('유달산'), 'a stop on the way'); off.run(); ride(W, 6); assert.equal(W.P.me, null); const [x, z] = xz(...M.ends[1].at); assert.ok(Math.hypot(W.pos.x - x, W.pos.z - z) < 95); assert.equal(W.P.tickets.now.left, 2); W.P.dispose();
}
// Offers may outlive the visitor or ticket that was at the gate.
{
  const Y = line('yeosu'), W = await visit('cable-yeosu', load1('yeosu'), ...Y.ends[0].at);
  W.set(2026, 12, 27, 12).run(2);
  const g = W.P.gate(0);
  W.go(g.x, g.z).run(.6);
  const glass = () => W.offers().find(o => o.label.includes('왕복') && o.label.includes('유리'));
  const previous = glass(), won = W.won;
  W.G.st.tpFrom = {};
  await previous.run();
  assert.equal(W.won, won, 'the previous visitor cannot buy a ticket for the new arrival');
  assert.equal(W.P.tickets.now, null);

  await glass().run();
  const C = W.P.cycle();
  // Choose a gap between glass cabins, independent of the test machine's clock.
  let next;
  for (let t = 1; t < C.round; t++) {
    next = C.next(t, 0, 1, i => isGlass(Y, i));
    if (next.wait > 2) { W.P.T = t; break; }
  }
  assert.ok(next.wait > 2);
  W.offers().find(o => o.label.includes('방면 타기')).run();
  assert.ok(W.P.waiting);
  const replacement = { ...W.P.tickets.now };
  W.K.kept.ticket = replacement;
  ride(W, next.wait + 2);
  assert.ok(!W.P.waiting && !W.P.me, 'replacing a ticket cancels its boarding queue');
  assert.equal(replacement.left, 2, 'the new ticket keeps both rides');
  W.P.dispose();
}

// A saved stop action must not redirect a cabin after leaving Yudalsan.
{
  const M = line('mokpo'), W = await visit('cable-mokpo', load1('mokpo'), ...M.ends[0].at);
  W.set(2026, 12, 28, 12).run(2);
  const g = W.P.gate(0);
  W.go(g.x, g.z).run(.6);
  await W.offers().find(o => o.label.includes('왕복')).run();
  W.offers().find(o => o.label.includes('방면')).run();
  let stop;
  for (let i = 0; i < 470 && !stop; i++) {
    ride(W, 1);
    stop = W.offers().find(o => o.label.includes('내리기'));
  }
  assert.ok(stop && stop.label.includes('유달산'));
  ride(W, W.P.now.left + 1);
  assert.ok(W.P.now.ride);
  stop.run();
  assert.equal(W.P.me.goal, M.ends.length - 1, 'a stop left behind cannot change the destination');
  W.P.dispose();
}
for (const l of D.lines) { const W = await visit('cable-' + l.id, load1(l.id), ...l.ends.at(-1).at); W.set(2026, 10, 14, 12).run(3); assert.ok(W.mesh(), l.id); assert.ok(W.triangles() < 20000, `${l.id}: ${W.triangles()} triangles`); W.P.dispose(); }
console.log(`cableways ok: ${D.lines.length} lines`);
