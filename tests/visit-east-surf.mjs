// Surfing at Jukdo beach in Yangyang: the day, the waves over the sand bed, the board on them, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { visit } from './helpers/east-world.mjs';
import { startRide } from '../public/visit/east/ride.js';
import { createSwim } from '../public/swim/swim.js';
import { personDouble } from './helpers/person-double.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import { THINGS } from '../public/ui/things-to-do.js';
import * as R from '../public/visit/east/surf/plan.js';

assert.equal(PLACES.filter(p => p.id === 'surf').length, 1); assert.equal(R.RENT, 30000, 'rental as listed');
{ const e = EAST.find(e => e[0] === 'surf'); assert.ok(Math.abs(e[1] - R.SITE.at[0]) < 1e-6 && Math.abs(e[2] - R.SITE.at[1]) < 1e-6); }
// ---- the day: open by day, shut in a storm, flat or too big by the height of the swell; summer is lower than winter
assert.equal(R.state(8.5, 1, false), 'closed'); assert.equal(R.state(18, 1, false), 'closed'); assert.equal(R.state(12, 1, true), 'closed'); assert.equal(R.state(12, .2, false), 'flat'); assert.equal(R.state(12, 2.5, false), 'big'); assert.equal(R.state(12, 1, false), 'on');
for (let d = 0; d < 30; d++) { const s = R.swell(6, d), w = R.swell(12, d); assert.ok(s > .3 && s < .8 && w > .9 && w < 1.6 && w > s, `${s} ${w}`); } assert.equal(R.swell(6, 3, 1.7), 1.7, 'the live height wins');
// ---- a wave: slower and higher as the water shoals, breaks where it is as high as 0.78 of the depth, bigger waves break further out
assert.ok(Math.abs(R.speed(160) - Math.sqrt(9.81 * 4)) < .01 && R.speed(40) < R.speed(160)); assert.ok(R.shoal(1, 60) > R.shoal(1, 160) && R.shoal(1, 160) <= 1.03);
{ const a = R.breakAt(.6), b = R.breakAt(1), c = R.breakAt(1.6); assert.ok(a < b && b < c && a > 15 && c < R.FAR - 30, `${a} ${b} ${c}`); assert.ok(Math.abs(R.shoal(1, b) / R.depth(b) - R.BREAK) < .05); }
// ---- the sea: a crest every period, each breaks once, peels from its peak, and is gone at the shore
{ const sea = R.createSea(1, 3), seen = new Map(); let most = 0;
  for (let i = 0; i < 20 * 300; i++) { sea.step(.05); most = Math.max(most, sea.waves.length); for (const w of sea.waves) { assert.ok(w.u <= w.was && w.u > 0 && Number.isFinite(w.u)); const r = seen.get(w.id) || { broke: 0 }; if (w.tb >= 0 && !r.broke) { r.broke = w.u; assert.ok(!sea.broken(w, w.peak + 60) || w.all, 'the break starts at the peak'); assert.ok(sea.broken(w, w.peak)); } seen.set(w.id, r); assert.ok(sea.high(w, 0) >= 0 && sea.high(w, 0) < 2.2); } assert.ok(sea.lift(40, 0) >= 0 && sea.lift(40, 0) < 3); }
  assert.ok(Math.abs(sea.count - 300 / R.PERIOD) <= 2, `${sea.count} crests`); assert.ok(most <= 7, `${most} at once`); const broke = [...seen.values()].filter(r => r.broke).map(r => r.broke); assert.ok(broke.length > 30 && Math.min(...broke) > 20 && Math.max(...broke) < 110, `${Math.min(...broke)} to ${Math.max(...broke)}`); }
// ---- the board: a rider who paddles out past the break, turns, paddles for a steep wave and stands up rides it to the beach
function bot(sea, s, o = {}) {
  const line = R.breakAt(sea.H * 1.3) + 4; let steer = 0, go = 0, up = false;
  if (s.mode === 'paddle') {
    if (!o.turned && s.u < line) { go = 1; steer = Math.cos(s.a) < 0 ? 1 : Math.sin(s.a) > .05 ? -1 : Math.sin(s.a) < -.05 ? 1 : 0; }
    else { o.turned = true; if (Math.cos(s.a) > -.98) steer = 1; else { const w = sea.next(s.u); go = o.lazy ? 0 : w && w.u - s.u < 9 && R.shoal(w.h, s.u) >= .62 * R.BREAK * R.depth(s.u) ? 1 : 0; } if (s.u < line - 25) o.turned = false; }
  } else if (s.mode === 'ride') { up = !o.prone; steer = s.stand >= 1 && s.ride.t < (o.hold ?? 5) ? (o.dir ?? 1) : 0; o.turned = false; }
  return [steer, go, up];
}
const session = (H, o = {}, secs = 600) => { const sea = R.createSea(H, 1), s = R.createSurfer(sea, 7, 0), notes = []; for (let i = 0; i < 20 * secs && s.mode !== 'out'; i++) { sea.step(.05); s.step(.05, ...bot(sea, s, o)); if (s.note) notes.push(s.note); assert.ok(Number.isFinite(s.u + s.v + s.a + s.sp) && s.u > 0 && s.u < R.FAR && Math.abs(s.v) <= R.WIDE); } return { s, notes }; };
for (const H of [.6, 1, 1.6]) {
  const { s, notes } = session(H); assert.equal(s.mode, 'out', `H ${H}: back on the beach`); assert.ok(notes.includes('caught') && notes.at(-1) === 'beach', notes.join(' ')); const r = s.last;
  assert.ok(r.stood > 8 && r.far > 40 && r.far < 260 && r.t > 10 && r.t < 60, JSON.stringify(r)); assert.ok(r.clean > 2, 'some of it on the open face'); assert.ok(r.far / r.t > 2.5 && r.far / r.t < 9, `${(r.far / r.t).toFixed(1)} m/s`);
}
// Steering against either end of the beach cannot make a shorter wave beat the day's best.
for (const dir of [-1, 1]) {
  const sea = R.createSea(1, 1), s = R.createSurfer(sea, 7, dir * (R.WIDE - 1)), input = { dir };
  let path = 0, reached = false;
  for (let i = 0; i < 20 * 240 && !s.last; i++) {
    const { u, v, mode } = s;
    sea.step(.05); s.step(.05, ...bot(sea, s, input));
    if (mode !== 'ride') continue;
    reached ||= Math.abs(s.v) === R.WIDE;
    path += Math.hypot(s.u - u, s.v - v);
  }
  assert.ok(reached && s.last, 'an actual wave reaches the edge');
  assert.ok(Math.abs(path - s.last.far) < 1e-6, 'score only the path travelled');
  assert.ok(Math.abs(s.v) <= R.WIDE, 'stay in bounds through dismount');
}
// lying down the wave still carries one in, straight and slower along the shore; without paddling nothing is caught and the foam pushes one back
{ const a = session(1, { prone: true }).s.last, b = session(1).s.last; assert.equal(a.stood, 0); assert.ok(a.far < b.far, `${a.far} ${b.far}`); const { s, notes } = session(1, { lazy: true }, 240); assert.equal(s.rides, 0); assert.ok(!notes.includes('caught')); }
{ const sea = R.createSea(1.2, 2), s = R.createSurfer(sea, 30, 0); let pushed = 0; for (let i = 0; i < 20 * 60; i++) { sea.step(.05); const u = s.u; s.step(.05, 0, 0, false); if (s.note === 'washed') pushed++; assert.ok(s.u <= u + 1e-9, 'never carried out to sea'); } assert.ok(pushed >= 2, 'broken waves wash over one who sits inside the break'); }
// The same set catches a rider side-on, but lets one who straightened up beforehand ride through the foam.
// A rider who fell recovers, catches another wave and rides it to shore.
{ const across = session(.6, { hold: 5, dir: -1 }, 220), straight = session(.6, { hold: 1, dir: -1 }, 220);
  const rides = x => x.notes.filter(n => n === 'caught' || n === 'foam' || n === 'beach');
  assert.deepEqual(rides(across), ['caught', 'foam', 'caught', 'beach']); assert.equal(across.s.mode, 'out');
  assert.deepEqual(rides(straight), ['caught', 'beach']);
}
// A turns left of the way one looks: out to sea first, then round toward the shore
{ const sea = R.createSea(.5, 1), s = R.createSurfer(sea, 60, 0); for (let i = 0; i < 20; i++) s.step(.05, 1, 1); assert.ok(s.a > 0 && s.v < 0 && s.u > 60); }

// ---- the module: built, light, rented at the rack, paddled out, a wave ridden, and put away
const [, lat, lon, , load] = EAST.find(e => e[0] === 'surf'), w = await visit('surf', load, lat, lon, {}), [bx, bz] = w.K.xz(lat, lon); w.go(bx, bz).set(2026, 10, 10, 13).run(10);
assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
assert.equal(w.shown.size, 1, 'one mesh'); assert.ok(tri <= 9000, `${tri} triangles`); assert.ok(mb <= 1, `${mb} MB`);
// A trough must reveal the actual coastal shader at both ends of a crest.
// Keep all the hard surfaces in the shadow pass, never the wave rectangles.
{
  const mesh = w.mesh(), { material, geometry } = mesh;
  const { color, aWave, position } = geometry.attributes;
  assert.equal(color.itemSize, 4);
  assert.ok(material.transparent && material.forceSinglePass && material.depthTest && material.depthWrite);
  assert.ok(material.alphaTest > 0);
  const { count } = geometry.drawRange;
  mesh.onBeforeShadow();
  const solid = geometry.drawRange.count;
  assert.ok(solid > 0 && solid < color.count && solid % 3 === 0);
  mesh.onAfterShadow();
  assert.equal(geometry.drawRange.count, count);
  let front = 0, back = 0, foam = 0, crest = 0;
  for (let i = 0; i < color.count; i++) {
    const a = color.getW(i), t = aWave.getX(i);
    if (i < solid) { assert.equal(a, 1); assert.ok(t <= 0); }
    else if (t > .6) { if (t < .9 && a > .7) foam++; }
    else if (position.getY(i) < .1) {
      assert.ok(a < material.alphaTest);
      if (position.getZ(i) < 0) back++; else front++;
    } else if (t > .4 && a > .3 && a < .9) crest++;
  }
  assert.ok(front && back && foam && crest);
}
const F = w.P.F, sea = w.P.sea; assert.ok(sea && sea.H > .3 && sea.H < 2.2); assert.equal(w.G.coverAt(...w.P.world(30, 0)), 3, 'the sea is where the waves run'); assert.notEqual(w.G.coverAt(...w.P.world(-8, 0)), 3, 'and the beach behind the waterline');
{ const [u, v] = w.P.uv(...w.P.world(37, -12)); assert.ok(Math.abs(u - 37) < 1e-6 && Math.abs(v + 12) < 1e-6); assert.notEqual(w.G.coverAt(w.P.spot.x, w.P.spot.z), 3, 'the rack stands on land'); }
// E and a tap both run the first candidate. A second, tied rental behind the info action is unreachable.
const first = () => w.offers().sort((a, b) => (a.low || 0) - (b.low || 0) || a.d - b.d).find(o => o.d <= o.r);
const at = p => w.go(p.x, p.z), [, jumpLat, jumpLon] = THINGS.flatMap(g => g[1]).find(r => r[0] === '서핑')[2][0];
const jump = w.K.xz(jumpLat, jumpLon); assert.ok(jump.every(Number.isFinite));
w.K.onFoot = () => w.G.st.mode === 'walk' && !w.G.st.seat && !w.G.st.metro;
at(w.P.spot); const ticket = first(); assert.equal(ticket?.icon, '🎫', 'the first button rents the board');
w.P.enter(); assert.equal(w.P.me, null, 'no board, no surfing'); assert.match(w.said.at(-1), /빌리세요/);
w.go(...jump); const rack = w.P.destination();
assert.equal(rack.label, ticket.label); assert.equal(rack.x, w.P.spot.x); assert.equal(rack.z, w.P.spot.z);
w.go(...w.P.world(-50, 0)); await ticket.run(); assert.equal(w.won, 1e6, 'a stale tap cannot rent from afar');
at(rack); w.G.st.metro = true; await ticket.run(); assert.equal(w.won, 1e6); w.G.st.metro = false;
w.hour = 18; await ticket.run(); assert.equal(w.won, 1e6); assert.match(w.said.at(-1), /빌려주지 않습니다/);
w.hour = 13;
const pay = w.K.pay;
w.K.pay = async (won, valid) => { await Promise.resolve(); return valid() && pay(won); };
const pending = first().run(); w.G.weather.mode = 'storm'; await pending;
assert.equal(w.won, 1e6, 'no charge if the beach closes before debit'); w.G.weather.mode = 'clear';
await Promise.all([first().run(), ticket.run()]); assert.equal(w.won, 1e6 - R.RENT, 'one charge on a double tap');
const shore = w.P.destination(); assert.notEqual(shore.label, rack.label); assert.notEqual(w.G.coverAt(shore.x, shore.z), 3);
w.go(...jump); assert.deepEqual(w.P.destination(), shore, 'a returning renter goes to the water, not the counter');
at(rack); await ticket.run(); assert.equal(w.won, 1e6 - R.RENT); assert.ok(!w.offers().some(o => o.icon === '🎫'));
w.go(w.P.spot.x + 1, w.P.spot.z); assert.equal(first()?.icon, '🌊', 'boarding wins where the two areas overlap');
at(shore); const boardHere = first(); assert.equal(boardHere?.icon, '🌊'); assert.equal(boardHere.label, shore.label);
w.go(...w.P.world(-50, 0)); boardHere.run(); assert.equal(w.P.me, null, 'no boarding from a stale tap inland');
at(shore); w.G.st.metro = true; boardHere.run(); assert.equal(w.P.me, null); w.G.st.metro = false;
w.hour = 18; boardHere.run(); assert.equal(w.P.me, null);
assert.equal(first()?.icon, '🏄'); assert.equal(w.P.destination().label, first().label); w.hour = 13;
w.G.weather.mode = 'storm'; boardHere.run(); assert.equal(w.P.me, null); w.G.weather.mode = 'clear';
first().run(); const m = w.P.me; assert.ok(m && w.G.st.seat, 'on the board'); assert.ok(!w.offers().length);
assert.equal(w.P.destination(), null, 'stop guiding while riding');
assert.equal(w.G.st.costume?.id, 'surf'); w.G.st.seat(.05); w.run(.05);
assert.equal(w.G.st.seat.doing.sit, .3, 'seated while waiting for a set');
function play(m, secs = 400) {
  const o = {};
  for (let t = 0; t < secs && w.G.st.seat && m.mode !== 'ride'; t += .05) {
    const [steer, go] = bot(w.P.sea, m, o);
    w.G.keys = new Set([...(steer > 0 ? ['KeyA'] : steer < 0 ? ['KeyD'] : []), ...(go ? ['KeyW'] : [])]);
    w.G.st.seat(.05); w.run(.05);
  }
}
play(m); assert.equal(m.mode, 'ride', 'caught a wave'); assert.ok(/잡았습니다/.test(w.said.join(' '))); assert.equal(w.G.coverAt(w.pos.x, w.pos.z), 3, 'out on the sea');
const act = w.G.st.seat.doing; assert.equal(act.sit, 0, 'no seated legs while lying down'); assert.equal(act.do, 'fly');
w.G.keys = new Set(['KeyW']);
for (let i = 0; i < 18; i++) {
  const u = m.u, v = m.v; w.G.st.seat(.05); w.run(.05);
  assert.ok(Math.hypot(m.u - u, m.v - v) < .6, 'no jump from the crest to the face');
}
assert.ok(m.standing); assert.equal(act.sit, 0); assert.equal(act.do, 'snowboard');
// Compare the rider's ankle joints to the actual deck frame, including the wave slope, on the first pose frame.
const mesh = w.mesh(), board = new Matrix4().fromArray(mesh.skeleton.boneMatrices, 16).invert();
for (const body of ['m', 'f']) {
  const rider = personDouble({ body }, { scale: 1 });
  rider.obj.position.copy(w.pos).sub(mesh.position); rider.obj.rotation.y = w.G.st.yaw;
  rider.acts.start(act.do, { arg: act.arg }); rider.step(.05);
  const at = n => rider.joints[n].getWorldPosition(new Vector3()).applyMatrix4(board);
  const l = at('Foot.L'), r = at('Foot.R');
  assert.ok(l.z > .15 && r.z < -.25 && at('Hips').y > .5, 'standing with the front foot toward the nose');
  for (const p of [l, r]) assert.ok(Math.abs(p.x) < .15 && p.y > .14 && p.y < .21, 'both ankles over the deck');
  rider.dispose();
}
w.G.keys = new Set(['KeyW']); for (let t = 0; t < 90 && w.G.st.seat; t += .05) { w.G.st.seat(.05); w.run(.05); } w.G.keys = new Set();
assert.equal(w.G.st.seat, null, 'the ride ends on the beach'); assert.equal(w.P.me, null); assert.ok(m.last.stood > 3, 'stood up'); assert.ok(/서서 탔습니다|일어서서 파도를 탔습니다/.test(w.said.join(' ')), w.said.slice(-3).join(' | ')); assert.ok(/물가로 나왔습니다/.test(w.said.at(-1)));
assert.ok(w.said.at(-1).includes(Math.round(m.last.stood * 10) / 10 + '초 서서'), w.said.at(-1));
assert.ok(w.P.uv(w.pos.x, w.pos.z)[0] < 6, 'set down at the waterline'); assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones');
assert.notEqual(w.G.coverAt(w.pos.x, w.pos.z), 3, 'dismount on dry sand');
assert.equal(first()?.icon, '🌊', 'immediately in range to paddle back out');
assert.equal(w.G.st.costume, null, 'returns the suit with the board');
// A late pop-up does not earn the first stand award, but still counts as a stand.
{
  first().run();
  const short = w.P.me;
  play(short);
  for (let i = 0; i < 1500 && w.G.st.seat && short.mode === 'ride'; i++) {
    w.G.keys = new Set(short.u <= 15.2 ? ['KeyW'] : []);
    w.G.st.seat(.05); w.run(.05);
  }
  w.G.keys.clear();
  assert.ok(short.last?.stood > 0 && short.last.stood <= 2 && !w.G.st.seat, JSON.stringify(short.last));
  assert.match(w.said.at(-1), /잠깐.*2초/, w.said.at(-1));
  assert.doesNotMatch(w.said.at(-1), /엎드린 채|첫 성공/);
}
// Part of the launch strip is already deep enough to swim on the return trip.
{
  const { st } = w.G, swim = createSwim({ G: w.G, THREE: w.K.THREE });
  w.go(...w.P.world(4, 0));
  assert.ok(st.swim(.05, 0, 0, false) && swim.on && st.swimP.on && Number.isFinite(st.camFloor));
  const taken = () => true, floor = st.camFloor;
  st.seat = taken;
  assert.equal(startRide({ G: () => w.G }, { place() {} }), null);
  assert.ok(swim.on && st.swimP.on && st.camFloor === floor && st.seat === taken, 'refusing a ride leaves the swimmer in control');
  st.seat = null;
  w.offers().find(o => o.icon === '🌊').run();
  assert.ok(w.P.me && st.seat(.05));
  assert.equal(swim.on, false, 'the board takes over from swimming');
  assert.equal(st.swimP, null); assert.equal(st.camFloor, undefined);
  w.P.ride.stop();
  w.go(...w.P.world(4, 0));
  assert.ok(st.swim(.05, 0, 0, false) && swim.on, 'can swim again after leaving the board');
  swim.dispose();
}
// a jump on the map lets go of the board; nothing is rented in the evening
const uniform = w.G.st.costume = { id: 'job' };
w.go(...w.P.world(-3, 0)); first().run(); assert.ok(w.P.me); const far = w.pos.x + 900; w.G.st.pos.x = far; w.G.st.seat?.(.05); assert.equal(w.P.me, null); assert.equal(w.G.st.pos.x, far);
assert.equal(w.G.st.costume, uniform, 'never changes an existing outfit on another visit');
w.G.st.costume = null; w.go(...w.P.world(-3, 0)).run(1);
first().run(); w.G.st.seat(.05);
const destination = w.pos.x + 3000; w.go(destination, w.pos.z).run(1); // unload before a seat tick
assert.equal(w.pos.x, destination); assert.equal(w.G.st.seat, null); assert.equal(w.G.st.costume, null);
assert.equal(w.shown.size, 0, 'put away');
w.K.kept.rent = null; w.go(bx, bz).set(2026, 10, 10, 20).run(3); assert.equal(w.shown.size, 1, 'one fresh mesh on return');
const closed = w.P.destination(); at(closed); assert.equal(first()?.icon, '🏄'); assert.equal(closed.label, first().label);
first().run(); assert.match(w.said.at(-1), /빌려주지 않습니다/); assert.equal(w.won, 1e6 - R.RENT);
// From the activity app one explicit purchase includes launching the board.
{
  const { goThing } = await import('../public/ui/things-to-do.js');
  const [name, , [pin]] = THINGS.flatMap(g => g[1]).find(r => r[0] === '서핑');
  w.G.ensureSearch = async () => ({ visit(row) { w.go(row[3], row[4]); return { ok: true }; } });
  await goThing(w.G, name, pin);
  assert(first().quick);
  first().run();
  assert(!w.P.me && w.won === 1e6 - R.RENT, 'night arrival does not rent');
  w.set(2026, 10, 11, 13).run(3);
  const weather = w.G.weather;
  const savedWaves = weather.liveData;
  weather.liveData = { live: true, waveM: R.FLAT / 2 };
  const practice = first(), cash = w.won;
  assert.match(practice.label, /패들 연습.*30,000/, 'warn of flat water before paying');
  weather.liveData = savedWaves;
  await practice.run();
  assert(!w.P.me && w.won === cash, 'do not switch a stale practice offer to surf');
  const offer = first();
  const charge = offer.run();
  weather.liveData = { live: true, waveM: R.FLAT / 2 };
  await charge;
  assert(!w.P.me && w.won === cash, 'do not charge a surfer for paddling if the waves go flat before debit');
  weather.liveData = savedWaves;
  assert(offer.quick && offer.label.includes(R.RENT.toLocaleString('en-US')));
  w.G.st.parkBike = () => false;
  await offer.run();
  assert(!w.P.me && !w.G.st.seat && w.won === cash, 'no charge if the bike must stay on the road');
  delete w.G.st.parkBike;
  await Promise.all([offer.run(), offer.run()]);
  assert(w.P.me && w.G.st.seat && w.won === cash - R.RENT, 'one tap starts surf, one charge');
  w.G.st.seat(.05); w.run(.1);
  assert.equal(w.G.st.costume?.id, 'surf');
  assert.match(w.said.at(-1), /W.*서퍼/);
  w.P.ride.stop();
  // A passenger can take over the seat without calling the board's
  // controller again. The new seat and arrival must survive cleanup.
  await goThing(w.G, name, pin);
  w.G.st.parkBike = () => false;
  await first().run();
  assert(!w.P.me && !w.G.st.seat && w.K.kept.rent === w.P.day.n, 'keep the paid board when parking fails');
  delete w.G.st.parkBike;
  await first().run();
  assert.equal(w.won, cash - R.RENT, 'use the same board without paying again');
  const board = w.G.st.seat;
  board(.05); w.run(.1);
  const passenger = w.G.st.seat = () => true;
  const car = w.pos.clone(); car.x += 12;
  w.pos.copy(car);
  w.run(.05);
  assert.equal(w.G.st.seat, passenger);
  assert.deepEqual(w.pos, car);
  assert.ok(!w.P.ride && !w.P.me && !w.G.st.costume, 'release the old suit and board during the transfer');
  assert.equal(board(.05), false, 'a delayed board tick leaves the new seat alone');
  assert.equal(w.G.st.seat, passenger);
  w.G.st.seat = null;
  const { classList } = document.body, saved = classList.contains;
  classList.contains = k => k === 'mb-touch';
  await goThing(w.G, name, pin);
  await first().run();
  assert(w.P.me && w.won === cash - R.RENT, 'same day borrowed board');
  assert.match(w.said.at(-1), /스틱.*서퍼/);
  const from = w.said.length;
  function hold(key, frames) {
    w.G.keys = new Set([key]);
    for (let n = 0; n < frames && w.G.st.seat; n++) { w.G.st.seat(.1); w.run(.1); }
  }
  // Approach with the camera looking inland. Dragging or just waiting must leave the view alone.
  const { st } = w.G, away = w.P.F.yaw;
  st.camYaw = away; st.camPitch = 1.25;
  hold('', 2); assert.equal(st.camYaw, away);
  st.lastMouse = performance.now();
  hold('KeyW', 1); assert.equal(st.camYaw, away); assert.equal(st.camPitch, 1.25);
  st.lastMouse = 0;
  hold('KeyW', 20);
  assert.ok(Math.cos(st.camYaw - st.yaw) < -.98 && st.camPitch < .45, 'face the lineup while paddling');
  hold('KeyW', 1579);
  assert.equal(w.said.slice(from).filter(t => t.includes('이제 스틱')).length, 1, 'one cue at the lineup');
  assert.match(w.said.at(-1), /여기까지.*스틱/, 'continuing forward should still lead back to shore');
  hold('KeyA', 24);
  assert.ok(Math.cos(st.camYaw - st.yaw) < -.8, 'follow the turn toward shore');
  assert.match(w.said.at(-1), /해변을 향했어요.*스틱/);
  // A slow touch frame left the stick sideways for 3.14 s at Jukdo.
  // That turned past the beach to 4.08 radians, just outside the catch
  // cone. Forward then took the rider 82 m sideways without a wave.
  hold('KeyA', 8);
  assert.ok(Math.cos(w.P.me.a) < -.99, 'the same held turn should finish facing the beach');
  const shore = w.P.me.a;
  hold('KeyA', 9);
  assert.equal(w.P.me.a, shore, 'do not spin while waiting for the stick to move forward');
  hold('KeyD', 2);
  assert.ok(w.P.me.a < shore - .2, 'a countersteer takes effect immediately');
  hold('KeyD', 50);
  assert.ok(Math.cos(w.P.me.a) < -.99, 'the same help works in both directions');
  const other = w.P.me.a;
  hold('', 1); hold('KeyD', 3);
  assert.ok(w.P.me.a < other - .3, 'release and turn again to aim along the beach');
  // Getting back onto the same board after a fall starts a new approach.
  // Keep the day's rental and the touch controls from the app visit above.
  {
    w.P.ride.stop();
    weather.liveData = { live: true, waveM: .6 };
    // Test what the message gate actually admits. A held direction does
    // not extend the 800 ms reply window from the tap at the kiosk.
    const { createMessages } = await import('../public/ui/messages.js');
    const { makeKit } = await import('../public/visit/kit.js');
    const say = w.K.say, toast = w.G.toast, visible = [];
    let ms = 0;
    const messages = createMessages({ store: null, now: () => ms });
    w.K.say = makeKit(w.K).say;
    w.G.toast = (line, priority) => { if (messages.gate(line, priority, ms < 800)) visible.push(line); };
    await goThing(w.G, name, pin);
    await first().run();
    const rider = w.P.me, lineup = R.breakAt(w.P.sea.H * 1.3) + 4;
    assert.ok(rider && st.seat, 'relaunch at Jukdo from the touch app');
    const cues = re => visible.filter(t => re.test(t)).length;
    function until(done, ...keys) {
      w.G.keys = new Set(keys);
      for (let i = 0; i < 1600 && st.seat && !done(); i++) {
        ms += 50;
        st.seat(.05);
        w.run(.05);
      }
      assert.ok(done(), 'reach the next surfing phase with the same rented board');
    }
    function approach(n) {
      until(() => rider.u >= lineup, 'KeyW');
      assert.equal(cues(/이제 스틱.*해변/), n, 'one turn cue per approach');
      until(() => Math.cos(rider.a) < -.995, 'KeyA');
      until(() => rider.standing, 'KeyW');
      assert.equal(cues(/해변을 향했어요.*스틱/), n, 'one forward cue per turn');
    }
    approach(1);
    until(() => rider.mode === 'swim', 'KeyW', 'KeyA');
    assert.equal(rider.last.why, 'foam');
    until(() => rider.mode === 'paddle', 'KeyW');
    assert.equal(cues(/이제 스틱.*해변/), 1, 'do not ask a swimmer to steer');
    approach(2);
    until(() => rider.mode === 'out', 'KeyW');
    assert.equal(rider.last.why, 'beach');
    assert.equal(st.seat, null);
    assert.equal(cues(/이제 스틱.*해변/), 2);
    assert.equal(cues(/해변을 향했어요.*스틱/), 2);
    assert.equal(cues(/위로 밀어 일어서고.*좌우/), 2);
    // Touch toasts page one sentence at a time. Show this wave's distance
    // immediately, beside the replay action which names the day's best.
    const { pieces, plain } = await import('../public/ui/messages.js');
    const [firstLine] = pieces(plain(visible.at(-1)), s => s.length <= 22);
    assert.ok(firstLine.includes(Math.round(rider.last.far) + 'm'), firstLine);
    assert.equal(w.won, cash - R.RENT, 'the second wave uses the same board');
    w.K.say = say; w.G.toast = toast;
    w.G.keys.clear();
    weather.liveData = savedWaves;
  }
  classList.contains = saved;
}
w.P.dispose(); assert.equal(w.shown.size, 0);
// The streamed beach samples cover on a 10 m grid. A held stick can
// take two more steps after a wave ends at the last strip of dry sand.
{
  const { goThing } = await import('../public/ui/things-to-do.js');
  const [name, , [pin]] = THINGS.flatMap(g => g[1]).find(r => r[0] === '서핑');
  const walk = await visit('surf', load, lat, lon, {}), { P, G } = walk, { st } = G;
  const cover = G.coverAt, snap = x => Math.round(x / 10) * 10;
  G.coverAt = (x, z) => cover(snap(x), snap(z));
  walk.go(bx, bz).set(2026, 7, 3, 13).run(3);
  G.visit = { get: id => id === 'surf' ? P : null };
  G.ensureSearch = async () => ({ visit(row) { walk.go(row[3], row[4]); return { ok: true }; } });
  const pick = () => st.activityTrip?.select(walk.offers().map(o => ({ ...o, placeId: 'surf' })));
  await goThing(G, name, pin);
  await pick().run();
  const cash = walk.won;
  assert.ok(P.me && st.seat);
  const { nearbyActions } = await import('../public/ui/nearby.js');
  const target = current => nearbyActions({ st, interact: { current } }, {
    querySelector: () => ({ style: { display: 'block' }, childNodes: [{ textContent: current.label }] }),
    getElementById: () => null,
  })[0].target;
  let previous;
  function finishWave() {
    P.me.v = 11.2972;
    P.me.mode = 'out';
    st.seat(.05); walk.run(.1);
    assert.ok(!st.seat && !P.me && P.free(st.pos.x, st.pos.z));
    const [u, v] = P.uv(st.pos.x, st.pos.z);
    assert.ok(Math.abs(u + 13) < .01, 'last dry strip on the recorded approach');
    const prompt = () => walk.offers().find(o => o.icon === '🌊');
    const pressed = target(prompt());
    assert.notEqual(pressed, previous, 'a new landing on the same sand is a new prompt');
    walk.go(...P.world(u - .02, v));
    assert.equal(target(prompt()), pressed, 'a tap crosses two scans as the surfer comes to a stop');
    previous = pressed;
    walk.go(...P.world(u - 2.4, v + 1.55));
    assert.ok(P.free(st.pos.x, st.pos.z));
  }
  finishWave();
  const again = pick();
  assert.equal(again?.icon, '🌊', 'offer a second ride at the dismount instead of a distant pin');
  assert.equal(st.activityTrip.waypoint, null);
  again.run();
  assert.ok(st.seat && P.me);
  assert.equal(walk.won, cash, 'a second wave on the same board costs nothing');
  finishWave();
  again.run();
  assert.ok(!st.seat, 'a late key from the last landing cannot start another ride');
  const old = pick();
  assert.equal(old?.icon, '🌊');
  st.tpFrom = {};
  assert.ok(!walk.offers().some(o => o.icon === '🌊'), 'a new arrival cannot use the old beach point');
  old.run(); assert.ok(!st.seat);
  walk.go(...P.world(-3, 0));
  const onSand = walk.offers().find(o => o.icon === '🌊');
  walk.go(...P.world(-3.1, 0));
  assert.equal(target(walk.offers().find(o => o.icon === '🌊')), target(onSand), 'carry a rented board on foot');
  onSand.run();
  finishWave();
  const onFoot = walk.offers().find(o => o.icon === '🌊');
  assert.ok(onFoot);
  walk.go(...P.world(-21, 11.2972));
  assert.ok(!walk.offers().some(o => o.icon === '🌊'), 'no extra launch area inland');
  onFoot.run(); assert.ok(!st.seat);
  assert.equal(walk.won, cash);
  P.dispose();
}
// Pass the instructions through the same filter as the game. Neither a
// held stick nor WASD extends the ordinary 800 ms button reply window.
{
  const { makeKit } = await import('../public/visit/kit.js');
  const { createMessages } = await import('../public/ui/messages.js');
  const { goThing } = await import('../public/ui/things-to-do.js');
  const [name, , [pin]] = THINGS.flatMap(g => g[1]).find(r => r[0] === '서핑');
  const classes = document.body.classList, original = classes.contains;
  for (const touch of [false, true]) {
    classes.contains = key => touch && key === 'mb-touch';
    const trip = await visit('surf', load, lat, lon, {}), { P, G } = trip, { st } = G;
    const cover = G.coverAt, snap = x => Math.round(x / 10) * 10;
    G.coverAt = (x,z) => cover(snap(x),snap(z));
    trip.go(bx,bz).set(2026,7,3,13);
    // Count from when the beach is built. Its mesh can take a different
    // number of frames to finish on the CI worker and a phone.
    for (let i = 0; !P.on && i < 100; i++) trip.run(.05);
    assert.ok(P.on);
    trip.run(3);
    G.visit = { get: id => id === 'surf' ? P : null };
    G.ensureSearch = async () => ({ visit(row) { trip.go(row[3],row[4]); return { ok: true }; } });
    let time = 40000, start;
    const visible = [], messages = createMessages({ store: null, now: () => time });
    const kit = makeKit(trip.K);
    trip.K.say = kit.say;
    G.toast = (line, priority) => { if (messages.gate(line, priority, time - start < 800)) visible.push(line); };
    function hold(key, seconds, until) {
      G.keys = new Set([key]);
      if (touch) {
        // Even a nearly upright thumb can cross both key thresholds.
        // Keep the same input when the rider catches the wave.
        const straight = key === 'KeyW';
        const side = straight ? .30 : -.95, fwd = straight ? .95 : .30;
        G.mobile = { moveVector: { side, fwd } };
        G.keys.add(straight ? 'KeyD' : 'KeyW');
      }
      for (let i = 0; i < seconds * 20 && st.seat && !until?.(); i++) {
        time += 50; st.seat(.05); trip.run(.05);
      }
      G.keys.clear();
      if (touch) delete G.mobile;
    }
    const cash = trip.won;
    let best = 0;
    await goThing(G, name, pin);
    for (let n = 1; n <= 2; n++) {
      visible.length = 0;
      start = time;
      const offer = st.activityTrip?.select(trip.offers().map(o => ({ ...o, placeId: 'surf' }))) || trip.offers()[0];
      await offer.run();
      const board = P.me, turn = () => visible.some(line => line.includes(touch ? '이제 스틱' : '이제 A'));
      hold('KeyW', 145, turn);
      assert.ok(turn(), 'show the turn prompt on ride ' + n);
      hold('KeyA', 3.15);
      hold('KeyW', 150);
      assert.equal(board.mode, 'out');
      assert.ok(board.best?.stood > 2);
      assert.equal(trip.won, cash - R.RENT);
      for (const step of [/해변을 향했어요/, touch ? /위로 밀어 일어서고 좌우로/ : /파도를 잡았습니다! W로 일어서고/, /서서.*탔습니다/, /물가로 나왔습니다/])
        assert.match(visible.join(' '), step, 'visible on ride ' + n + ': ' + step);
      assert.equal(visible.filter(line => line.includes('물가로 나왔습니다')).length, 1);
      const distance = Math.round(board.best.far);
      if (n === 2) assert.ok(touch ? distance < best : distance > best, [distance, best]);
      best = Math.max(best, distance);
      // A shorter pause catches a different wave on the same swell.
      const pause = touch ? 1 : 7;
      time += pause * 1000; trip.run(pause);
      const again = trip.offers().find(o => o.icon === '🌊');
      assert.equal(again?.label, '다시 타기 (오늘 최고 ' + best + 'm)');
      assert.equal(trip.won, cash - R.RENT);
    }
    // Come back from the phone with the saved receipt. Another renter
    // should not see our record, even with a paid board of their own.
    trip.K.kept = JSON.parse(JSON.stringify(trip.K.kept));
    const revisit = async () => {
      await goThing(G, name, pin);
      trip.run(1);
      return trip.offers().find(o => o.quick)?.label;
    };
    const record = '다시 타기 (오늘 최고 ' + best + 'm)';
    assert.equal(await revisit(), record);
    const npc = G.npc;
    G.npc = { life: { n: { uuid: 'neighbour' } } };
    assert.match(await revisit(), /30,000/);
    const { issuePass } = await import('../public/visit/day-sale.js');
    issuePass(trip.K, 'rent', trip.K.kept.rent)();
    assert.equal(await revisit(), '서핑 시작');
    G.npc = npc;
    assert.equal(await revisit(), record);
    trip.set(2026, 7, 4, 13).run(3);
    assert.match(await revisit(), /30,000/);
    P.dispose();
    kit.clear();
  }
  classes.contains = original;
}
console.log('visit-east-surf ok:', tri, 'triangles');
