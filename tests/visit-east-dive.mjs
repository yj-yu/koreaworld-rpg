// Tandem skydiving at the drop zone in Chungju: the day, the climb of the aircraft, the fall, the parachute and the landing, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';
import { personDouble, rigs } from './helpers/person-double.mjs';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { flightTicket, addFlightTicket, useFlightTicket } from '../public/visit/east/para/plan.js';
import { PLACES } from '../public/visit/places.js';
import * as R from '../public/visit/east/dive/plan.js';

assert.equal(PLACES.filter(p => p.id === 'dive').length, 1);
assert.ok(R.jumping(9, false, false) && R.jumping(17.9, false, false) && !R.jumping(8.5, false, false) && !R.jumping(18, false, false) && !R.jumping(12, true, false) && !R.jumping(12, false, true));
assert.deepEqual(R.JUMPS.map(j => [j.alt, j.won]), [[2300, 440000], [3300, 550000]], 'heights and prices as listed'); assert.equal(R.PULL, 1000);
{ const e = EAST.find(e => e[0] === 'dive'); assert.ok(Math.abs(e[1] - R.SITE.at[0]) < 1e-6 && Math.abs(e[2] - R.SITE.at[1]) < 1e-6 && e[3] >= 5000); }
// ---- a whole jump over flat ground at 100 m, for both heights
const flat = () => 100;
for (const { alt } of R.JUMPS) {
  const j = R.createJump(0, 0, flat, alt), seen = {}; let maxFall = 0, far = 0, tOpen = 0, vsOpen = 0, low = Infinity;
  for (let i = 0; i < 4e5 && j.phase !== 'landed'; i++) {
    const was = j.phase; j.step(.05, 0, j.phase === 'canopy' && j.agl < 5 ? -1 : 0); seen[j.phase] = (seen[j.phase] || 0) + .05; assert.ok(Number.isFinite(j.x + j.y + j.z + j.yaw)); assert.ok(j.y >= 100 - 1e-6, 'never under the ground');
    if (j.phase === 'climb') { far = Math.max(far, Math.hypot(j.x, j.z)); assert.ok(j.speed <= R.PLANE.v + 1e-9 && j.vs <= R.PLANE.climb + 1e-9); }
    if (j.phase === 'fall') maxFall = Math.max(maxFall, -j.vs); if (was === 'fall' && j.phase === 'canopy') { tOpen = j.fallT; vsOpen = j.agl; } if (j.phase === 'canopy') low = Math.min(low, -j.vs);
  }
  assert.equal(j.phase, 'landed'); assert.ok(!j.rough, 'a flared landing is soft');
  // the climb takes as long as the rate says, and stays within a few kilometres of the field
  assert.ok(Math.abs(seen.climb - (R.PLANE.roll + alt / R.PLANE.climb)) < 60, `climb ${seen.climb.toFixed(0)} s`); assert.ok(far < 3500, `${far.toFixed(0)} m from the field`);
  // the fall: to about 190 km/h, never faster, and as long as the height says (about 28 s from 2,300 m, about 47 s from 3,300 m)
  assert.ok(maxFall > 50 && maxFall <= R.TERMINAL + 1e-6, `${(maxFall * 3.6).toFixed(0)} km/h`); const expect = (alt - R.PULL) / R.TERMINAL + 3; assert.ok(Math.abs(tOpen - expect) < 5, `fell ${tOpen.toFixed(0)} s`); assert.ok(Math.abs(j.fell - (alt - R.PULL)) < 40);
  assert.ok(vsOpen <= R.PULL && vsOpen > R.PULL - 5, 'opens at one kilometre over the ground');
  // under the parachute: three to four minutes down from one kilometre, at the sink of a tandem parachute
  assert.ok(seen.canopy > 150 && seen.canopy < 300, `${seen.canopy.toFixed(0)} s under the parachute`); assert.ok(low > 0);
}
// the first second of the fall is close to free fall without air; the throw of the aircraft dies away; W tracks across the sky; A turns left
{ const up = () => { const j = R.createJump(0, 0, flat, 2300); while (j.phase === 'climb') j.step(.05, 0, 0, true); return j; }, j = up(), y = j.y; assert.ok(j.speed === R.PLANE.v || Math.abs(Math.hypot(j.vx, j.vz) - R.PLANE.v) < 1e-6); for (let i = 0; i < 20; i++) j.step(.05); assert.ok(Math.abs(y - j.y - 4.9) < .7, `fell ${(y - j.y).toFixed(1)} m in the first second`);
  for (let i = 0; i < 200; i++) j.step(.05); assert.ok(j.speed < 2, 'the throw is gone'); const k = up(); for (let i = 0; i < 240; i++) k.step(.05, 0, 1); assert.ok(Math.abs(k.speed - R.TRACK) < 1.5, `tracking at ${k.speed.toFixed(1)} m/s`); const yaw = k.yaw; k.step(.05, 1, 0); assert.ok(k.yaw > yaw);
  // hurrying the climb changes the time, not the way
  const a = R.createJump(0, 0, flat, 2300), b = R.createJump(0, 0, flat, 2300); let ta = 0, tb = 0; while (a.phase === 'climb') { a.step(.05); ta += .05; } while (b.phase === 'climb') { b.step(.05, 0, 0, true); tb += .05; } assert.ok(tb < ta / (R.HURRY - 1)); assert.ok(Math.abs(a.y - b.y) < 1 && Math.hypot(a.x - b.x, a.z - b.z) < 30); }
// a landing without a flare is rough
{ const j = R.createJump(0, 0, flat, 2300); while (j.phase !== 'landed') j.step(.05, 0, 0, true); assert.ok(j.rough); const y = j.y; j.step(.05, 1, 1); assert.equal(j.y, y); }

// ---- the module: built, light, sold at the board, flown up, jumped, landed, and put away
const [, lat, lon, , load] = EAST.find(e => e[0] === 'dive'), w = await visit('dive', load, lat, lon, {}), [bx, bz] = w.K.xz(lat, lon); w.go(bx + 20, bz + 20).set(2026, 12, 27, 13).run(8);
assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
assert.equal(w.shown.size, 1, 'one mesh'); assert.ok(tri <= 2500, `${tri} triangles`); assert.ok(mb <= .3, `${mb} MB`);
// A tap and E share the first action. Secondary choices must still use their own price.
const prompt = () => w.offers()[0];
w.K.onFoot = () => w.G.st.mode === 'walk' && !w.G.st.seat && !w.G.st.metro;
w.go(w.P.spot.board.x + 1, w.P.spot.board.z);
const buy = prompt(); assert.equal(buy.icon, '🎫'); assert.match(buy.label, /2,300/);
assert.match(w.offers()[1].label, /3,300/);
w.go(bx, bz); const counter = w.P.destination();
assert.equal(counter.x, w.P.spot.board.x); assert.equal(counter.z, w.P.spot.board.z); assert.equal(counter.label, buy.label);
w.go(counter.x, counter.z); assert.equal(w.offers().filter(o => o.icon === '🎫').length, 2, 'two heights on sale'); w.go(w.P.spot.plane.x, w.P.spot.plane.z); assert.ok(!w.offers().some(o => o.icon === '🛩️'));
w.P.boardPlane(); assert.ok(!w.G.st.costume); assert.equal(w.P.jump, null, 'no seat without a jump paid'); assert.ok(/신청하세요/.test(w.said.at(-1)));
const real = document.createElement, made = []; document.createElement = () => { const e = { style: {}, textContent: '', remove() { e.gone = true; } }; made.push(e); return e; };
const desk = () => w.go(w.P.spot.board.x, w.P.spot.board.z).offers().filter(o => o.icon === '🎫');
{
  const charge = w.K.pay, before = w.won;
  w.K.pay = async (won, valid) => { await Promise.resolve(); return (!valid || valid()) && charge(won); };
  const left = desk()[0].run();
  w.go(w.P.spot.board.x + 4, w.P.spot.board.z);
  await left;
  assert.equal(w.won, before, 'walking away cancels a pending jump before debit');
  assert.ok(!w.K.kept.paid);
  const storm = desk()[1].run(); w.G.weather.mode = 'storm'; await storm;
  assert.equal(w.won, before); assert.equal(prompt().icon, '🪂'); w.G.weather.mode = 'clear';
  const [first, second] = desk();
  await Promise.all([first.run(), second.run(), first.run()]);
  assert.equal(w.K.kept.paid.alt, R.JUMPS[0].alt);
  await second.run();
  assert.equal(before - w.won, R.JUMPS[0].won, 'one ticket, including a stale alternate altitude');
  w.K.pay = charge;
}
w.go(bx, bz); const plane = w.P.destination(); assert.equal(plane.x, w.P.spot.plane.x); assert.equal(plane.z, w.P.spot.plane.z);
w.go(plane.x, plane.z); const board = prompt(); assert.equal(board.icon, '🛩️'); assert.equal(plane.label, board.label);
w.go(counter.x, counter.z); await buy.run(); board.run(); assert.ok(!w.P.jump && w.K.kept.paid, 'a stale tap neither charges nor boards');
w.go(plane.x, plane.z); w.G.st.metro = true; board.run(); assert.equal(w.P.jump, null); w.G.st.metro = false;
w.hour = 18; board.run(); assert.equal(w.P.jump, null); assert.equal(prompt().icon, '🪂'); w.hour = 13;
assert.equal(w.won, 1e6 - 440000); prompt().run(); assert.equal(w.P.destination(), null);
const j = w.P.jump; assert.ok(j && w.G.st.seat, 'aboard');
const sit = (s, keys = []) => { w.G.keys = new Set(keys); for (let t = 0; t < s && w.G.st.seat; t += .05) { w.G.st.seat(.05); w.run(.05); } w.G.keys = new Set(); };
sit(30); assert.equal(j.phase, 'climb'); assert.ok(j.agl > 60 && Math.abs(w.pos.y + 1.15 - j.y) < 1e-6, `climbing: ${j.agl.toFixed(0)} m up`); assert.ok(!w.offers().length); assert.ok(/\d/.test(made[0].textContent), 'the gauge shows numbers');
const a = w.G.st.seat.doing, suit = w.G.st.costume;
assert.deepEqual([a.do, a.sit, a.off, suit.id], ['hands_lap', .4, true, 'tandem']);
const profile = { body: 'f', heightM: 1.59, face: 2, trim: 'coat', acc: { hat: 1 } };
assert.ok(suit.dress(profile).gear.over[0].startsWith('helmet-ski'));
assert.deepEqual(profile, { body: 'f', heightM: 1.59, face: 2, acc: {} });
for (let t = 0; t < 80 && j.phase === 'climb'; t += .05) sit(.05, ['KeyW']);
assert.equal(j.phase, 'fall', 'W hurries the climb'); assert.ok(/뛰었습니다/.test(w.said.join(' ')));
assert.deepEqual([a.do, a.sit, a.gear.is], ['fly', 0, 'fall']); assert.deepEqual(structuredClone(a.gear), a.gear);
// Begin in the aircraft seat. On exit, even during the first frame of seat blend, the knees
// trail the hips, heels lift and wrists spread. Check the same pose after the blend ends.
const arg = a.arg, host = new Group(), avatar = new Group();
avatar.name = 'seoul-quaternius-avatar'; host.add(avatar); w.G.getPerson = () => host;
for (const rig of Object.keys(rigs)) {
  const scale = rig === 'woman' ? .95 : rig === 'heavy man in a puffer' ? 1.12 : 1;
  const p = personDouble({ body: rig === 'woman' ? 'f' : 'm' }, { rig, scale });
  const c = { sit: true, st: { seatHeight: .4 }, gaitMode: 0, hdY: 0, chat: false, chatGaze: { head: 0 } };
  const step = n => { for (let i = 0; i < n; i++) p.step(1 / 30, 0, null, c); };
  const joint = name => p.joints[name].localToWorld(new Vector3());
  p.acts.start('hands_lap', { out: .15 }); step(15); p.acts.stop('hands_lap');
  avatar.scale.setScalar(scale); sit(.05); assert.equal(arg.scale, scale);
  c.sit = !!a.sit; p.acts.start(a.do, { arg, out: .15 });
  for (const n of [1, 20]) {
    step(n); const hip = joint('Hips');
    assert.ok(Math.hypot(hip.y - .1, hip.z + .43) < .01, rig + ' under the instructor');
    for (const side of ['L', 'R']) {
      const k = side === 'L' ? 1 : -1, knee = joint('LowerLeg.' + side), foot = joint('Foot.' + side);
      assert.ok(knee.z < hip.z - .2 && foot.y > knee.y + .1 && foot.z < knee.z, rig + ' trailing legs');
      assert.ok(k * foot.x > .04 && k * foot.x < .16 && k * joint('Wrist.' + side).x > .22, rig + ' clear limbs');
    }
  }
  p.dispose();
}
delete w.G.getPerson;
for (let t = 0; t < 60 && j.phase === 'fall'; t += .05) sit(.05);
assert.deepEqual([a.do, a.sit, a.arg, a.gear.is], ['parachute', .4, null, 'chute']);
arg.poseRide({ arg }, 0); // a fading gesture must no longer move the body
assert.equal(w.G.st.costume, suit);
sit(400); assert.equal(w.G.st.costume, null); assert.equal(j.phase, 'landed'); assert.equal(w.P.jump, null); assert.equal(w.G.st.seat, null); assert.ok(/자유낙하했습니다/.test(w.said.at(-1)), w.said.at(-1)); assert.ok(made[0].gone);
assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones');
// a jump on the map during the climb lets go; nothing flies in the evening
for (const loan of [null, { id: 'other' }]) {
  w.G.st.costume = loan; w.won = 1e6;
  assert.deepEqual(w.P.destination(), counter);
  // On a second visit the app honours a valid ticket, or sells the other height and starts in one action.
  if (loan) await desk()[1].run();
  w.go(bx, bz); w.G.st.activityTrip = { id: w.P.K.place.id, name: '스카이다이빙', close: () => true };
  if (!loan) {
    // Leave the choice open, unload the airfield and re-enter on the
    // same day without changing the visitor, pin, quoted fee or altitude.
    let menu;
    const interact = w.G.interact, old = w.offers()[1];
    w.G.interact = { show(_title, _info, choices) { menu = choices; } };
    const chooser = prompt(); chooser.run();
    assert.ok(menu?.[1][0].includes('3,300'));
    const payAgain = menu[1][2];
    w.go(bx + 9000, bz).run(1); assert.equal(w.shown.size, 0);
    w.go(bx, bz).run(8); assert.ok(prompt()?.quick);
    menu = null;
    chooser.run(); assert.equal(menu, null, 'an old menu cannot reopen on a new stand');
    await payAgain(); await old.run();
    assert.equal(w.won, 1e6); assert.ok(!w.P.jump && !w.K.kept.paid);
    w.G.interact = interact;
  }
  const start = w.offers()[loan ? 0 : 1]; assert.ok(start.quick); assert.equal(start.icon, loan ? '🛩️' : '🎫');
  if (!loan) assert.match(start.label, /3,300.*550,000/);
  // Refusing to park must preserve the cash for a new jump or the existing ticket.
  const pay = w.K.pay, before = w.won, pass = w.K.kept.paid;
  w.K.pay = async (won, valid) => valid() && pay(won);
  w.G.st.parkBike = () => false;
  await start.run();
  assert.equal(w.won, before); assert.equal(w.K.kept.paid, pass); assert.ok(!w.P.jump && !w.G.st.seat);
  delete w.G.st.parkBike; w.K.pay = pay;
  await Promise.all([start.run(), start.run()]); assert.ok(w.P.jump && w.G.st.seat); assert.equal(w.won, 1e6 - R.JUMPS[1].won);
  assert.equal(w.K.kept.paid, null); delete w.G.st.activityTrip;
  sit(5); assert.equal(w.G.st.costume.id, loan?.id || 'tandem');
  const far = w.pos.x + 900; w.G.st.pos.x = far; w.G.st.seat?.(.05);
  assert.equal(w.P.jump, null); assert.equal(w.G.st.pos.x, far); assert.equal(w.G.st.costume, loan);
}
w.go(counter.x, counter.z).set(2026, 12, 27, 20).run(1); assert.equal(prompt().icon, '🪂'); prompt().run(); assert.ok(/지금은 강하하지 않습니다/.test(w.said.at(-1)));
w.go(w.pos.x + 9000, w.pos.z).run(1); assert.equal(w.shown.size, 0, 'put away'); w.P.dispose(); document.createElement = real;

// Returning often to the oldest buyer can keep that body in memory
// through many switches. Purchase order is not the save's eviction order.
{
  let tickets;
  for (let i = 0; i < 15; ++i) tickets = addFlightTicket(tickets, { n: 701, rider: 'p' + i, alt: 3300 });
  tickets = JSON.parse(JSON.stringify(tickets));
  const first = flightTicket(tickets, 701, 'p0');
  assert.equal(first?.alt, 3300);
  tickets = useFlightTicket(tickets, first);
  assert.ok(!flightTicket(tickets, 701, 'p0') && flightTicket(tickets, 701, 'p1'));
  assert.ok(!flightTicket(tickets, 702, 'p1'));
  const future = { n: 702, rider: 'p0', alt: 2300 };
  assert.equal(addFlightTicket(tickets, future), future, 'retire expired orders on the next day');
}

// Walk-up tandem tickets can still be waiting when the app brings a
// different citizen to the same spot. Keep the selected height too.
for (const id of ['dive', 'para-okmasan']) {
  const [, la, lo, , open] = EAST.find(e => e[0] === id), dive = id === 'dive';
  const [title, , pins] = THINGS.flatMap(g => g[1]).find(t => Array.isArray(t[2]) && t[2].some(p => p.at(-1) === id));
  const wallet = { me: 1e6, b: 1e6 };
  let body = 'me', save = '{"visits":4,"future":{"extra":1}}', site;
  async function restore() {
    site?.P.dispose();
    site = await visit(id, open, la, lo);
    const { G, K } = site;
    G.npc = () => body === 'me' ? null : { life: { n: { uuid: body } } };
    G.ensureSearch = async () => ({ visit(row) { site.go(row[3], row[4]); return { ok: true }; } });
    K.kept = JSON.parse(save); K.save = () => { save = JSON.stringify(K.kept); };
    K.pay = async (won, valid, _, issue) => {
      await Promise.resolve();
      if (!valid()) return false;
      wallet[body] -= won; issue(); return true;
    };
    site.set(2026, 12, 27, 13).run(3);
  }
  const desk = () => {
    site.G.st.activityTrip = null;
    const p = site.P.spot.board;
    return site.go(p.x, p.z).offers();
  };
  async function arrival() {
    assert.ok(await goThing(site.G, title, pins.find(p => p.at(-1) === id)));
    return site.G.st.activityTrip.select(site.offers().map(o => ({ ...o, placeId: id })));
  }
  await restore();
  const late = desk().at(-1).run(); body = 'b'; await late;
  assert.deepEqual(wallet, { me: 1e6, b: 1e6 }); assert.ok(!site.K.kept.paid);
  body = 'me'; const buy = desk().at(-1); await Promise.all([buy.run(), buy.run()]);
  const stale = await arrival(); body = 'b'; await stale.run();
  assert.ok(!site.G.st.seat);
  assert.equal((await arrival()).icon, '🎫', 'the next citizen needs a separate ticket');
  await desk()[0].run();
  const balances = dive ? { me: 450000, b: 560000 } : { me: 920000, b: 920000 };
  assert.deepEqual(wallet, balances);
  body = 'me'; await restore();
  const saved = save;
  site.G.st.parkBike = () => false; await (await arrival()).run();
  assert.ok(!site.G.st.seat); assert.equal(save, saved);
  delete site.G.st.parkBike;
  for (const who of ['me', 'b']) {
    body = who;
    await (await arrival()).run();
    assert.ok(site.G.st.seat); assert.deepEqual(wallet, balances);
    if (dive) {
      const j = site.P.jump, start = j.y;
      for (let i = 0; i < 2500 && j.phase === 'climb'; i++) j.step(.05, 0, 0, true);
      assert.equal(Math.round(j.top - start), body === 'me' ? 3300 : 2300);
    }
    site.P.ride.stop();
    assert.equal((await arrival()).icon, '🎫', 'one launch each');
  }
  assert.deepEqual(JSON.parse(save).future, { extra: 1 });
  assert.ok(!JSON.parse(save).paid);
  const n = site.P.day.n;
  site.K.kept.paid = dive ? { n, alt: 2300 } : n;
  await (await arrival()).run(); assert.ok(site.G.st.seat); site.P.ride.stop();
  body = 'me'; assert.equal((await arrival()).icon, '🎫', 'legacy unowned receipt used exactly once');
  assert.deepEqual(wallet, balances); site.P.dispose();
}
console.log('visit-east-dive ok:', tri, 'triangles');
