// Cable cars outside Seoul (public/cableways): the lines against the map and against what is published, the hours, the cycle of the cabins, the
// planned towers, and a ride in a world without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { visit, wet, inBuilding, onRoad } from './helpers/east-world.mjs';
import { near } from '../scripts/lib/korea-cells.mjs';
import { xz } from '../public/visit/places.js';
import { CABLEWAYS } from '../public/cableways/list.js';
import { createTickets } from '../public/cableways/ticket.js';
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
  let o = W.offers(); assert.match(o[0].label, /표 사기/); const buy = o.filter(e => e.label.includes('표 사기')); assert.equal(buy.length, 4); const won = W.won;
  const charge = W.K.pay;
  W.K.pay = async (price, valid) => { await Promise.resolve(); return valid() && charge(price); };
  const pending = buy[0].run();
  W.G.weather.mode = 'wind'; await pending;
  assert.equal(W.won, won); assert.equal(W.P.tickets.now, null);
  W.G.weather.mode = 'clear'; W.K.pay = charge;
  const glass = buy.find(e => e.label.includes('왕복') && e.label.includes('유리'));
  await Promise.all([glass.run(), buy[0].run()]); await buy[1].run(); assert.equal(won - W.won, 24000);
  o = W.offers(); const go = o.find(e => e.label.includes('방면 타기')); assert.equal(o[0], go); assert.ok(go && go.label.includes('자산정류장') && go.label.includes('2')); go.run(); ride(W, 40); assert.ok(W.P.me, 'in a cabin'); assert.ok(isGlass(Y, W.P.me.i), 'with a glass floor'); assert.equal(W.P.tickets.now.left, 1);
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

  // Identify the buyer before the charge and keep the same passenger
  // until the boarding prompt has been made.
  W.G.npc = { life: { n: { uuid: 'one' } } };
  await glass().run();
  const C = W.P.cycle();
  // Choose a gap between glass cabins, independent of the test machine's clock.
  let next;
  for (let t = 1; t < C.round; t++) {
    next = C.next(t, 0, 1, i => isGlass(Y, i));
    if (next.wait > 2) { W.P.T = t; break; }
  }
  assert.ok(next.wait > 2);
  const rideOffer = () => W.offers().find(o => o.label.includes('방면 타기'));
  const previousRider = rideOffer();
  assert.ok(previousRider, 'the buyer can board');
  W.G.npc.life.n.uuid = 'two';
  assert.equal(rideOffer(), undefined, 'no boarding offer on a different wallet');
  previousRider.run();
  assert.ok(!W.P.waiting && !W.P.me, 'a saved offer cannot board a new citizen');
  W.G.npc.life.n.uuid = 'one';
  let menu;
  W.G.interact = { show: (_title, _text, options) => { menu = options; } };
  W.offers()[0].run();
  const oldChoice = menu.find(([text]) => text.includes('방면 타기'))[2];
  W.K.kept.ticket = { ...W.P.tickets.now };
  oldChoice();
  assert.ok(!W.P.waiting && !W.P.me, 'an identical fare in a menu is not the same ticket');
  W.offers()[0].run();
  menu.find(([text]) => text.includes('방면 타기'))[2]();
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
// An activity jump is north of the station, not at the physical booth.
// A single fare selection includes the direction at Sacheon's middle stop.
{
  const W = await visit('cable-sacheon', load1('sacheon'), 34.93425, 128.0532);
  W.set(2026, 12, 27, 12).run(2);
  const g = W.P.gate(1), won = W.won, st = W.G.st, { x, z } = st.pos;
  assert.deepEqual(W.P.destination(), { ...g, r: 5, label: '케이블카 승차권 선택' });
  const trip = st.activityTrip = { id: 'cable-sacheon', close: () => Math.hypot(st.pos.x - x, st.pos.z - z) < 24 };
  const fares = W.offers();
  assert.ok(fares.every(o => o.quick && o.low === -4));
  assert.equal(fares.length, W.P.tickets.kinds.length * 2);
  assert.ok(fares.some(o => o.label.includes('각산정류장')));
  const rideToIsland = fares.find(o => o.label.includes('초양정류장') && o.label.includes('12,000원'));
  const charge = W.K.pay;
  W.K.pay = async (price, valid) => { await Promise.resolve(); return valid() && charge(price); };
  const pending = rideToIsland.run(); st.activityTrip = { ...trip }; await pending;
  assert.equal(W.won, won); assert.ok(!W.P.tickets.now && !W.P.waiting && !st.seat);
  W.G.weather.mode = 'wind'; await rideToIsland.run(); W.offers()[0].run();
  assert.match(W.said.at(-1), /바람/); assert.equal(W.won, won);
  W.G.weather.mode = 'clear';
  let list;
  W.G.interact = { show: (_title, _text, options) => { list = options; } };
  assert.equal(W.offers().length, 1); W.offers()[0].run();
  const choose = list.find(([label]) => label.includes(rideToIsland.label))[2];
  W.P.T = W.P.cycle().phases.find(f => f.at === 1 && f.dir === -1).t0;
  // Joining the boarding queue must not cost a day ticket when parking fails.
  st.parkBike = () => false;
  await choose();
  assert.equal(W.won, won); assert.ok(!W.P.tickets.now && !W.P.waiting && !st.seat);
  delete st.parkBike;
  await Promise.all([choose(), choose()]);
  assert.equal(won - W.won, 12000); assert.equal(W.P.me.start, 1); assert.equal(W.P.me.goal, 0);
  assert.ok(st.seat && !W.P.destination() && !W.P.tickets.now);
  W.P.dispose();
}
// The counter may still be open after today's last usable cabin.
{
  const W = await visit('cable-daedunsan', load1('daedunsan'), 36.11704, 127.32978);
  const { P, G: { st } } = W, won = W.won;
  W.set(2026, 12, 27, 18 - 1 / 60).run(2);
  st.activityTrip = { id: 'cable-daedunsan', close: () => true };
  P.T = P.cycle().stand + 1;
  const one = () => W.offers().find(o => o.label.includes('편도 표 사기'));
  assert.equal(P.cycle().next(P.T,0,1).wait,299);
  await one().run();
  W.run(2,1 / 90);
  assert.equal(W.won, won, 'the last cabin has left, do not charge a fare that expires in this queue');
  assert.ok(!P.tickets.now && !P.waiting && !st.seat);
  assert.match(W.said.at(-1),/마지막 캐빈/);

  // The player can still catch a cabin on the platform a minute
  // before closing. Losing it as the wallet loads must not charge.
  W.set(2026, 12, 27, 18 - 1 / 60).run(.7);
  P.T = 1;
  const debit = W.K.pay;
  W.K.pay = async (price, valid) => {
    P.T = P.cycle().stand + 1;
    return valid() && debit(price);
  };
  const before = W.said.length;
  await one().run();
  assert.equal(W.won, won);
  assert.equal(W.said.length, before + 1, 'one reason for the cancelled debit');
  assert.match(W.said.at(-1),/마지막 캐빈/);
  W.K.pay = debit;
  P.T = 1;
  await one().run();
  assert.ok(st.seat && !P.waiting);
  assert.equal(won - W.won,13000);
  P.dispose();
}

// Same local time, different clocks. A cabin 30 seconds away still
// fits in an online minute or with the single player clock pinned.
for (const clock of ['online','pinned','solo']) {
  const w = await visit('cable-daedunsan', load1('daedunsan'), 36.11704, 127.32978);
  const { P, G, won } = w, h = 18 - 1 / 60;
  if (clock === 'online') G.online = {hour:h};
  if (clock === 'pinned') G.hour = h;
  w.set(2026, 12, 27, h).run(2);
  const gate = P.gate(0);
  w.go(gate.x,gate.z).run(.6);
  P.T = P.cycle().gap - 30;
  assert.equal(P.cycle().next(P.T,0,1).wait,30);
  await w.offers().find(o => o.label.includes('편도 표 사기')).run();
  if (clock === 'solo') {
    assert.equal(w.won,won);
    assert.match(w.said.at(-1),/마지막 캐빈/);
  } else {
    assert.equal(won - w.won,13000);
    w.offers().find(o => o.label.includes('방면 타기')).run();
    w.run(7,clock === 'online' ? 1 / 3600 : 0);
    if (clock === 'online') {
      assert.ok(P.waiting && !G.st.seat, 'no solo queue acceleration in a shared world');
      w.run(24,1 / 3600);
    }
    assert.ok(G.st.seat && !P.waiting);
  }
  P.dispose();
}

// A real cabin can be minutes away. Losing the shortcut cannot drag the
// next body into that cabin or consume the previous visitor's ticket.
{
  const W = await visit('cable-daedunsan', load1('daedunsan'), 36.11704, 127.32978);
  W.set(2026, 12, 27, 12).run(2);
  const st = W.G.st, won = W.won;
  const startX = st.pos.x;
  st.activityTrip = { id: 'cable-daedunsan', close: () => Math.abs(st.pos.x - startX) < 24 };
  W.G.npc = { life: { n: { uuid: 'a' } } };
  W.P.T = W.P.cycle().stand + 1;
  await W.offers()[0].run();
  assert.ok(W.P.waiting && !st.seat); assert.equal(W.P.tickets.now.left, 2);
  const cancel = W.offers()[0];
  cancel.run(); assert.ok(!W.P.waiting);
  W.offers()[0].run(); assert.ok(W.P.waiting);
  cancel.run(); assert.ok(W.P.waiting, 'a stale cancel cannot leave the next queue');
  st.pos.x += 25; W.run(.7);
  assert.ok(!W.P.waiting && !st.seat && W.P.tickets.now.left === 2, 'walking away keeps both rides');
  st.pos.x = startX;
  W.offers()[0].run(); assert.ok(W.P.waiting);
  // A more detailed terrain height arrives while we wait for the cabin.
  const old = W.P.O.sum, top = W.P.O.at[1], height = W.G.heightAt;
  W.G.heightAt = (x, z) => height(x, z) + (Math.hypot(x - top.x, z - top.z) < 10 ? 4 : 0);
  W.run(5);
  assert.ok(W.P.O.sum > old && W.P.waiting, 'rebuilding the towers keeps this queue place');
  const original = W.P.tickets.now;
  W.G.npc.life.n.uuid = 'b'; W.P.T = 0; W.run(.6);
  assert.ok(!W.P.waiting && !st.seat); assert.equal(original.left, 2);
  assert.equal(W.P.tickets.now, null, 'the next visitor cannot board on this ticket');
  W.G.npc.life.n.uuid = 'a';
  assert.ok(W.P.tickets.now === original);
  W.offers()[0].run();
  assert.ok(st.seat); assert.equal(W.P.tickets.now.left, 1); assert.equal(won - W.won, 16000);
  W.P.dispose();
}
// A receipt belongs to the payer even if the body changes between
// authorizing a charge and issuing the ticket. An older save has no rider.
{
  let n = 10;
  const body = { uuid: 'me' }, book = { ticket: { n, left: 2, glass: false } };
  const K = { kept: book, save() {}, G: () => ({ npc: () => ({ life: { n: body } }) }) };
  const tickets = createTickets(K, line('yeosu'), () => ({ n })), fare = tickets.kinds[0];
  const legacy = tickets.use();
  assert.equal(legacy.left, 1);
  body.uuid = 'payer';
  assert.equal(tickets.now, null);
  const sale = tickets.sale();
  body.uuid = 'next';
  tickets.issue(fare, sale);
  assert.equal(tickets.now, null);
  body.uuid = 'payer';
  assert.equal(tickets.now.left, fare.rides);
  for (let i = 0; i < 30; i++) { body.uuid = 'resident-' + i; tickets.issue(fare); }
  assert.equal(book.returns.length, 12, 'bound the number of stored passengers');
  body.uuid = 'me';
  assert.ok(tickets.now === legacy);
  n++;
  assert.equal(tickets.now, null);
  tickets.issue(fare);
  assert.equal(book.returns, undefined, 'discard expired returns on the next sale');
}
// Both visitors can buy, ride and cancel independently at the same station.
{
  const w = await visit('cable-daedunsan', load1('daedunsan'), 36.11704, 127.32978);
  w.set(2026, 12, 27, 12).run(2);
  const { P, G } = w, gate = P.gate(0), body = { uuid: 'a' };
  G.npc = { life: { n: body } };
  w.go(gate.x, gate.z);
  const round = w.offers().find(o => o.label.includes('왕복 표 사기'));
  await round.run();
  const first = P.tickets.now, receipt = w.won;
  assert.equal(first.left, 2);
  const ride = w.offers().find(o => o.label.includes('방면 타기'));
  body.uuid = 'b';
  w.run(.7);
  ride.run();
  assert.ok(!P.waiting && !P.me);
  const choices = w.offers();
  assert.ok(choices.some(o => o.label.includes('왕복 표 사기')), 'new passenger can choose a fare');
  assert.equal(P.tickets.now, null, 'unused returns are personal');
  await choices.find(o => o.label.includes('편도 표 사기')).run();
  assert.equal(receipt - w.won, line('daedunsan').fare[1]);
  const second = P.tickets.now;
  assert.equal(second.left, 1);
  body.uuid = 'a';
  assert.ok(P.tickets.now === first && P.tickets.now.left === 2);
  assert.ok(P.tickets.use() === first);
  body.uuid = 'b';
  assert.ok(P.tickets.now === second && P.tickets.now.left === 1);
  P.tickets.giveBack(first);
  assert.equal(second.left, 1);
  body.uuid = 'a';
  assert.equal(P.tickets.now.left, 2);
  P.dispose();
}
// On the smallest streaming radius some stations straddle four chunks.
// A walk from outside the district gets no forced near tiles from a jump.
{
  const low = read('streamer-shaders.json').ui.lods.low, was = globalThis.__koopLean;
  try {
    for (const [id, i] of [['samaksan', 0], ['imjingak', 0], ['yeosu', 1], ['jebudo', 0]]) {
      const w = await visit('cable-' + id, load1(id), ...line(id).ends[i].at);
      const { G, P, pos } = w, { streamer } = G, { x, z } = pos;
      const dist = (a, b) => Math.hypot(a * 500 + 250 - pos.x, b * 500 + 250 - pos.z);
      let present = false, ground = false, local = false, foot = false;
      // The Samaksan road reaches out of its own tile and retains near detail.
      const near = (a, b) => dist(a, b) <= low.nearR * .62 || id === 'samaksan' && a === 126 && b === -67;
      streamer.roadsOfChunk = (a, b) => local && near(a, b) ? [] : null;
      streamer.isChunkLoaded = (a, b) => present && dist(a, b) <= low.midR * .62;
      streamer.groundReady = () => ground;
      w.K.onFoot = () => foot;
      globalThis.__koopLean = 2;
      w.set(2027, 6, 1, 12).run(1);
      assert.ok(!P.on);
      foot = true; local = true; ground = true;
      w.run(.7); assert.ok(!P.on, 'missing adjacent tile');
      present = true; ground = false;
      w.run(.7); assert.ok(!P.on, 'missing ground');
      ground = true; local = false;
      w.run(.7); assert.ok(!P.on, 'no local roads');
      local = true; foot = false;
      w.run(.7); assert.ok(!P.on, 'not on foot');
      foot = true; globalThis.__koopLean = 0;
      w.run(.7); assert.ok(!P.on, 'ordinary detail still waits');
      globalThis.__koopLean = 2;
      w.go(x + 100, z).run(.7); assert.ok(!P.on, 'no early build from afar');
      w.go(x, z).run(3);
      assert.ok(P.on, id + ' opens to a walker');
      assert.ok(!w.offers().length, 'no remote sale');
      const gate = P.gate(i);
      assert.ok(!wet(gate.x, gate.z) && !inBuilding(gate.x, gate.z, .3) && !onRoad(gate.x, gate.z), id + ' dry gate');
      w.go(gate.x, gate.z).run(.8);
      const first = w.offers()[0], balance = w.won;
      assert.ok(first && !first.quick && first.label.includes('왕복 표 사기'), id);
      await first.run();
      assert.ok(P.tickets.now && !P.waiting && !P.me, 'ordinary fare, no automatic boarding');
      assert.equal(balance - w.won, line(id).fare[0]);
      P.dispose();
      assert.equal(w.shown.size, 0);
    }
  } finally {
    if (was === undefined) delete globalThis.__koopLean;
    else globalThis.__koopLean = was;
  }
}
// A visit can wake on one side of the bay and still be waiting for its
// first near road tile when we pick the app pin on the opposite shore.
{
  const near = read('streamer-shaders.json').ui.lods.low.nearR;
  const local = w => (i, j) => Math.hypot(i * 500 + 250 - w.pos.x, j * 500 + 250 - w.pos.z) <= near ? [] : null;
  const W = await visit('cable-yeosu', load1('yeosu'), ...line('yeosu').ends[1].at);
  W.G.streamer.roadsOfChunk = local(W);
  W.set(2026, 12, 27, 12).go(...xz(34.731, 127.7415)).run(1);
  assert.ok(!W.P.on && W.P.needsRefresh?.(), 're-anchor at the selected station');
  W.P.dispose();
  const next = await visit('cable-yeosu', load1('yeosu'), 34.731, 127.7415);
  next.G.streamer.roadsOfChunk = local(next);
  next.G.st.activityTrip = { id: 'cable-yeosu', close: () => true };
  next.set(2026, 12, 27, 12).run(2);
  assert.ok(next.P.on && !next.P.needsRefresh() && next.offers()[0]?.quick);
  next.P.dispose();
}
console.log(`cableways ok: ${D.lines.length} lines`);
