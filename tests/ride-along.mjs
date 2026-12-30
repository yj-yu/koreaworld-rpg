// Players of one channel, friends or not: getting into anybody's car, and what the body does in the street, in the water and on a bicycle.
import assert from 'node:assert/strict';
import * as P from '../public/online/place.js';
import { nearest, beside, gap, SLOW } from '../public/online/ride-along.js';
import { createActor, GESTURES } from '../public/people/gestures.js';
import { GOODS } from '../public/people/goods.js';
import '../public/people/player-moves.js';
import '../public/people/contact-moves.js';
import '../public/people/fight-moves.js';

// every movement and thing gets through as one number the server lets pass, apart from those of a seat
for (const d of P.BODY.slice(2)) assert.ok(GESTURES[d], d); for (const d of P.STILL) assert.ok(P.BODY.includes(d), d); assert.equal(new Set(P.BODY).size, P.BODY.length); assert.ok(P.NEEDS.length <= 64);
for (const n of P.NEEDS.slice(1)) assert.ok(GOODS[n] || n === 'grocery-bag', n);
const got = new Set();
for (const d of P.BODY.slice(1)) for (const side of ['L', 'R']) for (const need of [undefined, P.NEEDS.at(-1)]) {
  const v = P.packBody({ do: d, side, need, turn: 31 }), b = P.unpack(JSON.parse(JSON.stringify(v))); assert.ok(v < 0 && v > -100); got.add(v);
  assert.deepEqual([b.over, b.do, b.side, b.need, b.turn, b.sit, b.lie], [true, d, side, need, 31, 0, null]);
}
assert.equal(got.size, (P.BODY.length - 1) * 4); assert.equal(P.packBody({ do: 'nothing' }), 0); assert.equal(P.packBody(null), 0); assert.ok(!P.unpack(P.pack({ lie: 1.99, do: P.DOES.at(-1), dish: 63 })).over); assert.equal(P.unpack(-99), null);

// cars: only one that stands, with a free seat, next to the player
const spec = { width: 2, length: 4 }, car = (o = {}) => ({ mode: 'd', has: true, car: {}, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ...o }), ask = (list, x, z, room = () => 1) => nearest(list, { x, y: 0, z }, { specOf: () => spec, room });
assert.equal(gap(car(), spec, .5, 1), 0); assert.ok(Math.abs(gap(car(), spec, 2, 0) - 1) < 1e-9); assert.ok(Math.abs(gap(car({ yaw: Math.PI / 2 }), spec, 3, 0) - 1) < 1e-9, 'the length turns with the car');
assert.ok(ask([car()], 2, 0)); assert.ok(ask([car({ mode: 'a' })], 2, 0), 'a helicopter too'); assert.ok(!ask([car()], 4.2, 0)); assert.ok(!ask([car({ vx: SLOW + .1 })], 2, 0)); assert.ok(!ask([car({ mode: 'w' })], 2, 0)); assert.ok(!ask([car({ flight: 'jet1' })], 2, 0)); assert.ok(!ask([car({ y: 9 })], 2, 0)); assert.ok(!ask([car()], 2, 0, () => 0), 'full');
assert.equal(ask([car({ id: 1, x: -1 }), car({ id: 2, x: 4 })], 2, 0).e.id, 2); { const p = beside(car(), spec); assert.ok(p.x > 1.5 && Math.abs(p.z) < 1e-9, 'out on the right'); }

// ---- the client ----
const element = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, children: [], append() {}, querySelector: element, appendChild() {}, remove() {}, addEventListener() {}, setAttribute() {}, getContext: () => ({ measureText: () => ({ width: 9 }), beginPath() {}, rect() {}, fill() {}, fillText() {} }) });
globalThis.addEventListener = () => {}; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.document = { getElementById: () => null, body: element(), head: element(), createElement: element, addEventListener() {} };
const THREE = await import('three'), { createOnline } = await import('../public/online/univ-online.js'), model = id => { const m = new THREE.Group(); m.userData.fleetId = id; return m; };
const said = [], keys = new Set(), body = [], started = [], stopped = [], heights = { y: 0 }, acts = { start(n, o) { const a = { n, g: {}, ...o }; started.push(a); return a; }, stop: n => stopped.push(n), playing: () => false }, paces = [];
globalThis.__game = { fleet: { specs: { sedan: { width: 1.9, length: 4.6, seats: 3 }, heli: { width: 2, length: 9, seats: 4 } } }, heightAt: () => heights.y, avatar: { acting: () => body, makeDouble: async () => ({ obj: new THREE.Group(), acts, step(dt, v) { paces.push(v); }, dispose() {} }), ensureReady: async () => true, untok: t => ({ t }) } };
const st = { mode: 'walk', pos: new THREE.Vector3(2, 0, 0), yaw: 0 }, scene = new THREE.Scene(), online = createOnline({ THREE, st, scene, toast: t => said.push(t), keys, vehicleModel: async id => model(id), COLORS: ['#778899'], makePerson: () => new THREE.Group(), makeSuit: () => new THREE.Group(), getPerson: () => null });
const tell = (...list) => online._onState(list.map(o => ({ name: o.id, x: 0, y: 0, z: 0, speed: 0, yaw: 0, ...o, look: ['c100x100y0', o.m || 'mw', 'v7aaaat7eesvzz10'] }))), run = (n = 5) => { for (let i = 0; i < n; i++) online.update(.05); }, pause = () => new Promise(ok => setTimeout(ok, 10)), who = id => online.peers().find(e => e.id === id);
const mode = () => online._encode().look[1];
tell({ id: 'dana', m: 'mdsedan' }); await pause(); run(); assert.ok(who('dana').car);
assert.equal(await online.rideWith('dana'), true); const tag = mode(); assert.match(tag, /^mp[a-z0-9]{1,7}$/, 'says whose car it is'); run(1); assert.equal(st.seat(.05), true); assert.ok(Math.hypot(st.pos.x, st.pos.z) < .1);
keys.add('KeyW'); assert.equal(st.seat(.05), false); assert.ok(!st.seat); assert.ok(st.pos.x > 1.5, 'gets out beside it'); keys.clear();
// a third player is in the same car: one seat of three left; another one and it is full
tell({ id: 'dana', m: 'mdsedan' }, { id: 'mina', m: tag, x: 30 }); run(); assert.equal(await online.rideWith('dana'), true, 'the last free seat'); online.stopRide();
tell({ id: 'dana', m: 'mdsedan' }, { id: 'mina', m: tag, x: 30 }, { id: 'theo', m: tag }); run(); assert.equal(await online.rideWith('dana'), false); assert.equal(said.at(-1), '빈자리가 없어요');
// a helicopter: in on the ground, not out in the air
tell({ id: 'dana', m: 'maheli' }); await pause(); run(); assert.equal(await online.rideWith('dana'), true); heights.y = -40; keys.add('KeyW'); assert.equal(st.seat(.05), true, 'nobody gets out up there'); assert.match(said.at(-1), /하늘에서는/); heights.y = 0; assert.equal(st.seat(.05), false); keys.clear();
heights.y = -40; assert.equal(await online.rideWith('dana'), false, 'nor in'); heights.y = 0;
// what others do is shown on their body: walking on with a cup, a blow twice, a stroke in the water
const at = (o, z = 0) => { tell({ id: 'mina', speed: P.packBody(o), z }); };
tell({ id: 'mina', x: 1 }); await pause(); tell({ id: 'mina', x: 1 }); run(); await pause(); started.length = 0; paces.length = 0;
at({ do: 'cup', need: 'can', side: 'L' }); run(1); assert.deepEqual([started.at(-1).n, started.at(-1).need, started.at(-1).side], ['cup', 'can', 'L']); for (let i = 1; i < 12; i++) { at({ do: 'cup', need: 'can', side: 'L' }, i * .2); await pause(); run(1); } assert.equal(started.length, 1, 'held, not taken up again'); assert.ok(paces.some(v => v > .2), 'the legs walk');
at({ do: 'jab', turn: 1 }); run(1); at({ do: 'jab', turn: 2 }); run(1); assert.equal(started.filter(a => a.n === 'jab').length, 2); assert.ok(stopped.includes('cup'));
paces.length = 0; for (let i = 0; i < 8; i++) { at({ do: 'crawl_swim' }, 5 + i * .3); run(1); } assert.ok(paces.every(v => v === 0), 'a swimmer does not walk'); tell({ id: 'mina' }); run(1); assert.ok(stopped.includes('crawl_swim'));
// on skis the legs stand still and the turn of the news reaches the body; off them the gear is gone
started.length = paces.length = 0; for (let i = 0; i < 8; i++) { tell({ id: 'mina', z: 9 + i * .5, speed: P.packGear({ do: 'ski', gear: { is: 'ski', lean: .5 } }) }); run(1); }
assert.equal(started.filter(a => a.n === 'ski').length, 1); assert.ok(started.find(a => a.n === 'ski').arg.lean > .1); assert.ok(paces.every(v => v === 0), 'a skier does not walk');
tell({ id: 'mina', z: 13, speed: P.packGear({ do: 'hands_lap', gear: { is: 'chair', seat: 2 } }) }); run(2); assert.ok(stopped.includes('ski')); assert.ok(started.some(a => a.n === 'hands_lap')); tell({ id: 'mina', z: 13 }); run(1);
// The paddle stays on this board. The same gesture name on a different board needs the new bindings.
const ride = (move, is = 'surfboard', z = 14) => { tell({ id: 'mina', z, speed: P.packGear({ do: move, gear: { is, lean: .5, down: .2 } }) }); run(1); };
const ready = async () => {
  for (let i = 0; i < 120 && !started.at(-1)?.arg?.poseRide; i++) { await pause(); run(1); }
  const a = started.at(-1).arg;
  assert.equal(typeof a.poseRide, 'function'); return a;
};
started.length = paces.length = 0;
for (let i = 0; i < 5; i++) ride('crawl', 'surfboard', 14 + i * .2);
const paddle = await ready();
assert.equal(paddle.push, 1); assert.equal(started.length, 1); assert.ok(paces.every(v => v === 0), 'paddles without walking');
ride('fly'); const glide = await ready();
assert.equal(glide.push, 0); assert.equal(glide.pitch, 0); assert.equal(paddle.push, 1);
assert.doesNotThrow(() => paddle.poseRide({ arg: paddle }, 0), 'the outgoing stroke leaves the new posture alone');
ride('snowboard'); const surf = await ready(); assert.notEqual(surf.poseRide, paddle.poseRide);
ride('snowboard', 'snowboard'); const snow = await ready(); assert.notEqual(snow.poseRide, surf.poseRide);
ride('tread'); assert.ok(!started.at(-1).arg.poseRide); tell({ id: 'mina' }); run(1); assert.ok(stopped.includes('tread'));
ride('fly', 'fall'); const tandem = await ready();
ride('fly', 'surfboard'); const prone = await ready();
assert.notEqual(tandem.poseRide, prone.poseRide);
assert.doesNotThrow(() => tandem.poseRide({ arg: tandem }, 0), 'the old tandem harness releases the rider on the board');
ride('hands_lap', 'moonboat'); const moon = await ready();
ride('hands_lap', 'surfboard'); const waiting = await ready();
assert.notEqual(moon.poseRide, waiting.poseRide);
assert.doesNotThrow(() => moon.poseRide({ arg: moon }), 'a change of seat releases both legs even with the same gesture');
// A missed dismount packet can put two different rides with the same gesture name side by side.
const rider = createActor(); acts.start = rider.start; acts.stop = rider.stop;
ride('parachute', 'pulley'); at({ do: 'parachute' }); run(1);
assert.ok(rider.playing('parachute'), 'the old seat does not cancel the next gesture');
ride('fly', 'fall'); ride('fly', 'surfboard');
assert.ok(rider.playing('fly'), 'the glide continues after the change of gear');
console.log('ride along ok');
