// The zip wire at Byeongbangchi, Jeongseon: the day, the hanging cable, the ride down it, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeDemPatches, patchHeight } from '../src/dem-patches.js';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { GAP } from '../public/visit/east/zip/build.js';
import { visit, onRoad } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import * as R from '../public/visit/east/zip/plan.js';

assert.equal(PLACES.filter(p => p.id === 'zip').length, 1); assert.equal(R.PRICE, 35000, 'price as listed');
{ const e = EAST.find(e => e[0] === 'zip'); assert.ok(Math.abs(e[1] - R.SITE.top[0]) < 1e-6 && Math.abs(e[2] - R.SITE.top[1]) < 1e-6 && e[3] >= 1500, 'wakes from the low end too'); }
// the two ends on the map are about as far apart as the listed length says
{ const d = Math.hypot((R.SITE.top[0] - R.SITE.low[0]) * 110950, (R.SITE.top[1] - R.SITE.low[1]) * 88300); assert.ok(d > 900 && d < R.LISTED.long, `${d.toFixed(0)} m on the map`); }
assert.ok(R.running(9, 7, false, false) && R.running(17.5, 7, false, false) && !R.running(17.5, 1, false, false) && !R.running(8.9, 7, false, false) && !R.running(12, 7, true, false) && !R.running(12, 7, false, true));
// ---- the cable: fast at both ends, lowest under the straight line in the middle, longer than the span, never climbing
const l = R.createLine(0, 606, 0, 985, 298, 0, 27.6);
assert.deepEqual(l.at(0), [0, 606, 0]); assert.deepEqual(l.at(1), [985, 298, 0]); assert.ok(Math.abs(l.y(.5) - (452 - 27.6)) < 1e-9); assert.ok(l.L > Math.hypot(985, 308) && l.L < 1060, `${l.L.toFixed(0)} m of cable`);
for (let i = 0; i <= 20; i++) assert.ok(l.dy(i / 20) < 0, 'downhill all the way'); assert.ok(Math.abs(l.left(0) - l.L) < 1 && l.left(1) === 0 && l.left(.5) < l.L * .52);
// the sag gives way where the ground is in the way
{ const hill = (x) => (x > 700 && x < 800 ? 345 : 0), a = R.fit(0, 606, 0, 985, 298, 0, () => 0, 27.6), b = R.fit(0, 606, 0, 985, 298, 0, hill, 27.6); assert.equal(a.sag, 27.6); assert.ok(b.sag < a.sag); for (let i = 2; i < 39; i++) { const [x, y] = b.at(i / 40); assert.ok(y - hill(x) >= R.LINE.clear - 1e-9); } }
// A narrow ridge between the old 1/40 samples blocks only one strand.
// A tight but viable span can still open. Its final metre must clear too.
{
  const fit = ground => R.fit(0, 300, 0, 1000, 40, 0, ground, 28, R.LINE.clear, GAP / 2);
  for (const side of [-1, 1]) {
    const ridge = (x, z) => side * z > 1 ? Math.max(0, 205 - Math.abs(x - 410) * 8) : 0;
    assert.equal(fit(ridge), null);
  }
  for (const peak of [403.1, 406.9]) {
    const diagonal = x => Math.max(0, 192 - Math.abs(x - peak) * 8);
    assert.equal(R.fit(0, 300, 3.1, 1000, 40, 3.1, diagonal, 28), null, 'both ground triangle diagonals');
  }
  assert.equal(fit(x => x < 1 ? 295 : 0), null);
  assert.equal(fit(x => x > 999 ? 35 : 0), null);
  assert.equal(fit(() => NaN), null);
  assert.equal(R.fit(0, 100, 0, 1000, 110, 0, () => 0, 28), null);
  const ridge = x => Math.max(0, 178 - Math.abs(x - 410) * 4);
  const tight = fit(ridge);
  assert.ok(tight.sag > 2 && tight.sag < 15);
  for (let i = 0; i <= 4000; i++) assert.ok(tight.y(i / 4000) - ridge(i / 4) >= R.LINE.clear);
}
// ---- the ride: waits at the gate, runs up to about 100 km/h, is braked into the deck, takes about fifty seconds
{ const r = R.createRide(() => l); for (let i = 0; i < 20 * R.LINE.wait - 1; i++) r.step(.05); assert.equal(r.t, 0); let was = 0, end = 0, mid = 0;
  for (let i = 0; i < 20 * 200 && !r.done; i++) { r.step(.05); assert.ok(r.t >= was && Number.isFinite(r.v)); was = r.t; if (r.t > .5 && !mid) mid = r.v; if (!r.done) end = r.v; }
  assert.ok(r.done && r.t === 1); const secs = r.time - R.LINE.wait; assert.ok(secs > 35 && secs < 75, `${secs.toFixed(0)} s`); assert.ok(r.top * 3.6 > 80 && r.top * 3.6 <= R.LISTED.fast, `${(r.top * 3.6).toFixed(0)} km/h at most`);
  assert.ok(mid > 20 && end < 3, `arrives at ${end.toFixed(1)} m/s`); assert.ok(Math.abs(r.gone - l.L) < 15); const t = r.t; r.step(1); assert.equal(r.t, t);
  // a heavier rider is a little faster (less air for the weight)
  const h = R.createRide(() => l, { ...R.LINE, mass: 110 }); while (!h.done) h.step(.05); assert.ok(h.top > r.top); }

// ---- the module: built, light, paid at the board, ridden to the low end, and put away
const [, lat, lon, , load] = EAST.find(e => e[0] === 'zip'), w = await visit('zip', load, lat, lon, {});
// the test world is flat: give it the cliff, 300 m over the park, falling away in the first third of the way
{ const [ax, az] = w.P.A, [bx, bz] = w.P.B, D = Math.hypot(bx - ax, bz - az); w.G.heightAt = (x, z) => { const t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / D / D; return 3 + 300 * Math.max(0, Math.min(1, 1 - (t - .02) * 3)); }; }
w.K.ground = (x, z) => w.G.heightAt(x, z);
w.K.onFoot = () => w.G.st.mode === 'walk' && !w.G.st.seat && !w.G.st.metro;
w.set(2026, 10, 10, 13).run(10);
assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
assert.equal(w.shown.size, 1, 'one mesh'); assert.ok(tri <= 2000, `${tri} triangles`); assert.ok(mb <= .25, `${mb} MB`); assert.ok(w.P.line && w.P.line.D > 900);
w.go(w.P.spot.low.x + 1, w.P.spot.low.z); assert.ok(!w.offers().some(o => o.icon === '🎫'), 'no ride from the low end'); w.go(w.P.spot.top.x + 1, w.P.spot.top.z); assert.ok(w.offers().some(o => o.icon === '🎫'));
// The tap and E key both select only the first candidate, even when info and tickets tie.
const first = () => w.offers().sort((a, b) => (a.low || 0) - (b.low || 0) || a.d - b.d).find(o => o.d <= o.r);
const ticket = first(); assert.equal(ticket.icon, '🎫', 'first button actually buys a ride');
w.go(...w.P.A); const topGuide = w.P.destination();
assert.equal(topGuide.label, ticket.label); assert.equal(topGuide.x, w.P.spot.top.x); assert.equal(topGuide.z, w.P.spot.top.z);
assert.equal(onRoad(topGuide.x, topGuide.z), false, 'walk to a clear launch board');
await ticket.run(); assert.equal(w.won, 1e6, 'the tower pin is outside the counter radius');
w.go(w.P.spot.low.x, w.P.spot.low.z); assert.equal(first()?.icon, '🧗'); assert.deepEqual(w.P.destination(), topGuide);
w.go(topGuide.x, topGuide.z); w.G.st.mode = 'drive'; await ticket.run(); assert.equal(w.won, 1e6); w.G.st.mode = 'walk';
w.G.weather.mode = 'rain'; await ticket.run(); assert.equal(w.won, 1e6); assert.equal(first().icon, '🧗');
assert.equal(w.P.destination().label, first().label); w.G.weather.mode = 'clear';
const real = document.createElement, made = []; document.createElement = () => { const e = { style: {}, textContent: '', remove() { e.gone = true; } }; made.push(e); return e; };
{
  const charge = w.K.pay;
  w.K.pay = async (won, valid) => { await Promise.resolve(); return valid() && charge(won); };
  for (const [day, hour] of [[10, 20], [11, 13]]) {
    const pending = first().run();
    w.set(2026, 10, day, hour).run(1);
    await pending;
    assert.equal(w.won, 1e6, 'closing time and a new day both cancel a pending ride');
    assert.ok(!w.P.rider && !w.G.st.seat);
    w.set(2026, 10, 10, 13).run(1);
  }
  let parks = 0;
  w.G.st.parkBike = () => { parks++; return false; };
  await w.P.go();
  assert.equal(parks, 1, 'try to dismount only at a valid departure');
  assert.equal(w.won, 1e6, 'no zip line charge if parking the bicycle failed');
  assert.ok(!w.P.rider && !w.G.st.seat);
  delete w.G.st.parkBike;
  const { x, z } = w.P.spot.top;
  const walked = first().run();
  w.go(x + 2.7, z);
  await walked;
  assert.equal(w.won, 1e6, 'walking away before the debit cancels the ticket');
  assert.ok(!w.P.rider && !w.G.st.seat);
  w.go(x + 1, z);
  const switched = first().run();
  w.G.npc = { life: { n: { uuid: 'other' } } };
  await switched;
  assert.equal(w.won, 1e6, 'a different visitor cannot pay for the pending ride');
  assert.ok(!w.P.rider && !w.G.st.seat);
  w.G.npc = null;
  w.K.pay = charge;
}
await Promise.all([first().run(), ticket.run()]); assert.equal(w.won, 1e6 - 35000); const r = w.P.rider; assert.ok(r && w.G.st.seat, 'on the line'); assert.ok(!w.offers().length); assert.equal(w.P.destination(), null);
const sit = s => { for (let t = 0; t < s && w.G.st.seat; t += .05) { w.G.st.seat(.05); w.run(.05); } };
sit(2); assert.equal(r.t, 0, 'at the gate'); assert.ok(w.pos.y > 303 + R.LINE.tower - 1, 'up on the tower'); sit(20); assert.ok(r.t > .2 && r.v > 15); assert.ok(/\d/.test(made[0].textContent)); const mid = w.pos.y; sit(120);
assert.ok(r.done); assert.equal(w.P.rider, null); assert.equal(w.G.st.seat, null); assert.ok(mid > w.pos.y); assert.ok(Math.hypot(w.pos.x - w.P.B[0], w.pos.z - w.P.B[1]) < 12, 'set down by the deck'); assert.ok(/최고 시속/.test(w.said.at(-1)), w.said.at(-1)); assert.ok(made[0].gone);
assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones');
// Reproduce the obstructed overview, then deliver the local DEM and check the real board, geometry and passenger.
{
  const data = name => Uint8Array.from(readFileSync(new URL('../public/data/' + name, import.meta.url))).buffer;
  const grid = decodeTerrainOverview(data('korea-overview.bin'));
  const overview = (x, z) => sampleTri(grid.heights, grid.nx, grid.nz, grid.x0, grid.z0, grid.cell, x, z, grid.cover);
  const heights = decodeDemPatches(data('arihills.bin')), valley = (x, z) => patchHeight(heights, x, z)[0];
  const top = w.P.spot.top, before = w.won, points = w.xp, pay = w.K.pay;
  const restored = () => { w.G.heightAt = valley; w.go(top.x, top.z).run(2.1); };
  w.G.heightAt = overview; w.go(top.x, top.z).run(2.1);
  assert.equal(w.P.line, null); assert.equal(w.offers().some(o => o.icon === '🎫'), false);
  assert.ok(w.mesh().skeleton.boneMatrices.slice(5 * 16, 25 * 16).every(x => x === 0), 'no buried steel');
  first().run(); assert.match(w.said.at(-1), /안전거리/); assert.equal(w.won, before);
  w.G.heightAt = () => NaN; w.run(2.1);
  assert.equal(w.P.line, null); assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite));
  restored();
  const line = w.P.line, mesh = w.mesh(), bones = mesh.skeleton.boneMatrices;
  assert.ok(line && w.offers().some(o => o.icon === '🎫'));
  assert.ok(line.y(0) - line.y(1) > 260 && line.y(0) - line.y(1) < 270);
  const half = Math.hypot(w.P.A[0] - w.P.B[0], w.P.A[1] - w.P.B[1]) / 40;
  for (let i = 0; i < 20; i++) for (const end of [-1, 1]) {
    const k = (5 + i) * 16, p = line.at((i + (end > 0 ? 1 : 0)) / 20);
    for (const [a, offset] of mesh.position.toArray().entries()) {
      const actual = offset + bones[k + a + 12] + end * half * bones[k + a + 8];
      assert.ok(Math.abs(actual - p[a]) < .001, 'steel reaches the next segment without overrunning the beam');
    }
  }
  const side = Math.cos(line.yaw) * GAP / 2, back = Math.sin(line.yaw) * GAP / 2;
  for (let i = 0; i <= 2000; i++) {
    const [x, y, z] = line.at(i / 2000);
    for (const s of [-1, 1]) assert.ok(y - valley(x + side * s, z - back * s) >= R.LINE.clear);
  }
  w.K.pay = async (price, valid) => { w.G.heightAt = overview; return valid() && pay(price); };
  await first().run(); assert.equal(w.P.rider, null); assert.equal(w.won, before, 'geometry rechecked before charging');
  restored();
  w.K.pay = async (price, valid) => valid() && pay(price);
  w.G.ensureQuests = async () => ({ addWon(n) { w.won += n; } });
  await Promise.all([first().run(), ticket.run()]);
  assert.equal(w.won, before - R.PRICE, 'only one ticket');
  sit(15); assert.ok(w.P.rider.t > 0 && w.pos.y - valley(w.pos.x, w.pos.z) >= R.LINE.clear - R.LINE.hang);
  w.G.heightAt = overview; sit(.6); await Promise.resolve();
  assert.equal(w.G.st.seat, null); assert.equal(w.P.rider, null); assert.ok(made.at(-1).gone);
  assert.equal(w.won, before); assert.equal(w.xp, points); assert.equal(w.pos.x, top.x); assert.equal(w.pos.z, top.z);
  // Local terrain and a blocked side of the deck: actually finish the trip and keep an existing outfit.
  restored(); const free = w.P.free, [bx, bz] = w.P.B;
  const byDeck = (x, z) => Math.hypot(x - bx, z - bz) < 12;
  w.P.free = (x, z) => !byDeck(x, z) && free(x, z);
  await first().run(); assert.equal(w.won, before); assert.equal(w.P.rider, null);
  assert.equal(first().icon, '🧗'); first().run(); assert.match(w.said.at(-1), /내릴 곳/);
  // If the deck instead becomes blocked mid-ride, return to the board and refund exactly this ride.
  w.P.free = free; restored(); await first().run(); sit(8);
  assert.ok(w.P.rider); w.P.free = (x, z) => !byDeck(x, z) && free(x, z);
  sit(120); await Promise.resolve();
  assert.equal(w.G.st.seat, null); assert.equal(w.won, before); assert.equal(w.xp, points);
  assert.equal(w.pos.x, top.x); assert.equal(w.pos.z, top.z); assert.match(w.said.at(-1), /내릴 곳/);
  w.P.free = free; restored();
  // Take the actual ride from the app pin with no walk to the desk.
  const { THINGS, goThing } = await import('../public/ui/things-to-do.js');
  const [what, , [pin]] = THINGS.flatMap(g => g[1]).find(row => row[0] === '집라인');
  w.G.ensureSearch = async () => ({ visit(row) { w.go(row[3], row[4]); return { ok: true }; } });
  await goThing(w.G, what, pin);
  const staleTrip = first();
  assert(staleTrip.quick && staleTrip.label.includes(R.PRICE.toLocaleString('en-US')));
  w.pos.z += 28;
  await staleTrip.run();
  assert.equal(w.won, before);
  assert(!w.P.rider);
  await goThing(w.G, what, pin);
  await staleTrip.run();
  assert.equal(w.won, before, 'an action from a prior selection is not a purchase');
  // Opening the phone on a new save can leave 30,000 won against the
  // 35,000 won fare. The player needs to know what would let them ride.
  {
    const { makeKit } = await import('../public/visit/kit.js');
    const { pay } = makeKit(w.K), saved = w.K.pay, wallet = w.G.ensureQuests;
    w.K.pay = pay;
    w.G.ensureQuests = async () => ({ stats: () => ({ won: 30000 }), addWon() { assert.fail('overdraft'); } });
    for (const quote of [NaN, -1]) assert.equal(await pay(quote), false);
    await first().run();
    assert.match(w.said.at(-1), /5,000원.*생활/);
    assert.equal(w.P.rider, null);
    let paidWith;
    w.G.ensureQuests = async () => ({ stats: () => ({ won: 100000 }), addWon(n, opts) { paidWith = opts; return false; } });
    await first().run();
    assert.ok(paidWith?.requireSave, 'do not issue a ticket for an unsaved fare');
    assert.equal(w.P.rider, null);
    w.G.ensureQuests = async () => { throw Error('wallet unavailable'); };
    await first().run();
    assert.match(w.said.at(-1), /결제.*다시/);
    assert.equal(w.P.rider, null);
    assert.equal(w.won, before);
    w.K.pay = saved; w.G.ensureQuests = wallet;
  }
  let returns = 0;
  w.G.teleport = async (x, z) => { if (++returns === 1) return false; if (returns === 2) throw Error('travel failed'); w.go(x, z); };
  const suit = w.G.st.costume = { id: 'job' };
  await Promise.all([first().run(), first().run()]); const run = w.P.rider; assert.ok(run);
  sit(15);
  const px = bx + 6 * Math.cos(line.yaw), pz = bz - 6 * Math.sin(line.yaw);
  w.P.free = (x, z) => Math.hypot(x - px, z - pz) > 1 && free(x, z);
  sit(120); assert.ok(run.done); assert.equal(w.G.st.seat, null); assert.equal(w.P.rider, null);
  w.G.st.activityTrip = null;
  assert.ok(byDeck(w.pos.x, w.pos.z) && w.P.free(w.pos.x, w.pos.z), 'a clear landing beside the deck');
  assert.equal(w.pos.y, valley(w.pos.x, w.pos.z)); assert.equal(w.G.st.costume, suit);
  assert.equal(w.won, before - R.PRICE); assert.equal(w.xp, points); assert.match(w.said.at(-1), /도착했습니다/);
  w.P.free = free; w.G.st.costume = null;
  const returnOffer = first();
  assert.match(returnOffer.label, /출발장.*무료/);
  w.G.npc = { life: { n: { uuid: 'other' } } };
  await returnOffer.run(); assert.equal(returns, 0, 'the return belongs to the visitor who landed');
  w.G.npc = null;
  await returnOffer.run(); assert.equal(returns, 1); assert.equal(first().label, returnOffer.label, 'retry if the jump fails');
  await first().run();
  assert.equal(first()?.label, returnOffer.label, 'retry if the jump rejects');
  await Promise.all([first().run(), returnOffer.run()]); assert.equal(returns, 3, 'a double tap only jumps once');
  assert.ok(Math.hypot(w.pos.x - top.x, w.pos.z - top.z) < 2.6);
  assert.equal(first()?.icon, '🎫'); assert.equal(w.P.rider, null, 'back at the tower without reboarding');
  assert.equal(w.won, before - R.PRICE); assert.equal(w.xp, points);
  w.go(px, pz); await returnOffer.run(); assert.equal(returns, 3, 'the return is not reusable');
  delete w.G.teleport;
  // A failed ride has already earned a refund. A different trip must
  // neither cancel that credit nor carry an old seat or XP with it.
  for (const change of ['travel', 'subway', 'loaded']) {
    let resolve, reads = 0, credits = 0;
    let receipt;
    const wallet = { addWon(n, opts) { receipt = opts; w.won += n; credits++; return true; } };
    restored(); await first().run(); sit(7);
    w.G.ensureQuests = () => { reads++; return new Promise(done => { resolve = done; }); };
    if (change === 'loaded') {
      w.G.made = k => k === 'quests';
      w.G.quests = wallet;
    }
    w.G.heightAt = overview; sit(.6);
    assert.equal(w.G.st.seat, null);
    if (change === 'loaded') {
      assert.equal(reads, 0, 'use the open wallet before another body can take over');
      delete w.G.made; delete w.G.quests;
    } else {
      assert.equal(w.won, before - 2 * R.PRICE);
      if (change === 'travel') w.G.st.tpFrom = [];
      else interruptVisitors(w.G.st);
      resolve(wallet); await Promise.resolve();
    }
    assert.equal(credits, 1, 'return the fare to the same visitor after ' + change);
    assert.ok(receipt?.requireSave && receipt.refundTo === 'me', 'recheck the payer against shared storage');
    assert.equal(w.won, before - R.PRICE);
    assert.equal(w.xp, points);
  }
  // A different body cannot collect a delayed refund.
  restored(); await first().run(); sit(7);
  let finish;
  w.G.ensureQuests = () => new Promise(resolve => { finish = resolve; });
  w.G.heightAt = overview; sit(.6);
  w.G.npc = { life: { n: { uuid: 'other' } } };
  finish({ addWon(n) { w.won += n; } }); await Promise.resolve();
  assert.equal(w.won, before - 2 * R.PRICE); assert.equal(w.xp, points);
  w.G.npc = null; w.K.pay = pay; restored();
  // The other vehicle can also drop us off before the next site tick.
  await goThing(w.G, what, pin);
  const remaining = w.won;
  await first().run(); sit(.15);
  assert.ok(w.P.rider && w.P.ride);
  w.G.st.seat = null;
  w.pos.x += 6;
  const stop = w.pos.clone();
  w.run(.05);
  assert.ok(!w.P.rider && !w.P.ride && made.at(-1).gone, 'no orphaned zipline or speed display');
  assert.deepEqual(w.pos, stop);
  await goThing(w.G, what, pin);
  assert.ok(first()?.quick && first().label.includes(R.PRICE.toLocaleString('en-US')), 'show the next fare without charging');
  assert.equal(w.won, remaining - R.PRICE);
  assert.equal(w.xp, points);
  // A free return waits for the destination's ground before moving, then
  // streams the scenery after it has handed the controls back at the top.
  const balance = w.won;
  let release, moved, waitingForGround = false;
  const pause = () => new Promise(resolve => { release = resolve; });
  w.G.teleport = async (x, z, prepared, hooks) => {
    if (waitingForGround) await pause();
    if (hooks?.beforeMove?.() === false) return false;
    w.G.st.tpFrom = [];
    w.go(x, z);
    moved = hooks?.onMove;
    moved?.();
    if (!waitingForGround) await pause();
  };
  await first().run(); sit(120);
  const returning = first().run();
  assert.equal(first()?.icon, '🎫');
  const retry = first(), wallet = Promise.withResolvers();
  let attempts = 0;
  w.K.pay = async (price, valid) => { attempts++; await wallet.promise; return valid() && pay(price); };
  const buying = retry.run();
  assert.equal(attempts, 1, 'landing releases the old return even though tpFrom changed');
  moved(); // a late notification cannot release the new ticket
  const second = retry.run();
  assert.equal(attempts, 1, 'the pending purchase still owns the counter');
  wallet.resolve();
  await Promise.all([buying, second]);
  w.K.pay = pay;
  assert.ok(w.P.rider, 'the ticket works while the scenery is still loading');
  release(); await returning;
  assert.equal(w.won, balance - 2 * R.PRICE, 'one fare per ride');
  sit(120);
  const atDeck = w.pos.clone();
  waitingForGround = true;
  const late = first().run();
  w.G.npc = { life: { n: { uuid: 'other' } } };
  release(); await late;
  assert.deepEqual(w.pos, atDeck, 'a delayed return must not move the next visitor');
  assert.equal(w.won, balance - 2 * R.PRICE);
  w.G.npc = null;
  w.go(top.x+1, top.z);
  await first().run(); sit(120);
  const delayed = first().run();
  w.pos.x += 4;
  const leftDeck = w.pos.clone();
  release(); await delayed;
  assert.deepEqual(w.pos, leftDeck, 'walking away cancels a delayed return');
  assert.equal(w.won, balance - 3 * R.PRICE);
  assert.equal(w.xp, points);
  delete w.G.teleport;
}
// a jump on the map during the ride lets go; nothing runs in the evening
w.go(w.P.spot.top.x + 1, w.P.spot.top.z); await first().run(); assert.ok(w.P.rider); sit(8); const far = w.pos.x + 900; w.G.st.pos.x = far; w.G.st.seat?.(.05); assert.equal(w.P.rider, null); assert.equal(w.G.st.pos.x, far);
const won = w.won; w.go(topGuide.x, topGuide.z).set(2026, 10, 10, 20).run(1);
assert.equal(first()?.icon, '🧗'); assert.equal(w.P.destination().label, first().label); first().run(); assert.ok(/운행하지 않습니다/.test(w.said.at(-1))); assert.equal(w.won, won);
w.go(w.pos.x + 9000, w.pos.z).run(1); assert.equal(w.shown.size, 0, 'put away'); w.P.dispose(); document.createElement = real;
console.log('visit-east-zip ok:', tri, 'triangles');
