// The officers round another player (public/online/officers.js): what is sent, who is chosen, and what the other device draws of it.
import assert from 'node:assert/strict';
import * as O from '../public/online/officers.js';
import { WEAR } from '../public/npc/place-police.js';
import { GESTURES } from '../public/people/gestures.js';
import '../public/people/player-moves.js';
import '../public/people/fight-moves.js';

// 1. four people in 16 letters
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a} ${b}`);
assert.ok(O.ACTS.length <= 16); for (const a of O.ACTS.slice(2)) assert.ok(GESTURES[a], a); for (const w of O.GUARDS.slice(1)) assert.ok(WEAR[w], w); assert.ok(WEAR.rail);
assert.equal(O.write([null, null, null, null]), ''); let seed = 7; const rnd = n => (seed = seed * 48271 % 2147483647) % n;
for (let k = 0; k < 3000; k++) {
  const cop = O.COPS[rnd(3)], guard = O.GUARDS[1 + rnd(4)], list = Array.from({ length: 4 }, () => rnd(3) ? { x: rnd(240) / 10 - 12, z: rnd(240) / 10 - 12, act: O.ACTS[1 + rnd(O.ACTS.length - 1)], wear: rnd(2) ? cop : guard } : null); if (!list.some(Boolean)) continue;
  const t = O.write(list); assert.match(t, /^[a-z0-9]{2,16}$/, 'what the server lets through'); assert.match(t, O.TOKEN);
  O.read(t).forEach((o, i) => { const a = list[i]; assert.equal(!!o, !!a); if (!o) return; near(o.x, a.x, .13, 'x'); near(o.z, a.z, .13, 'z'); assert.equal(o.act, a.act); assert.equal(o.wear, a.wear); });
}
{ const full = { x: 99, z: 99, act: O.ACTS.at(-1), wear: 'swat' }, t = O.write([full, full, { ...full, wear: 'hospital' }, full]); assert.equal(t.length, 16); assert.equal(O.read(t)[2].wear, 'hospital'); }
for (const t of ['', 'n1', 'v00000000000000z', 'nzzzzzzzzzzzzzzz']) assert.ok(O.read(t) === null || Array.isArray(O.read(t)));
{ const n = { v: 0, x: 0, n: 0 }; for (let t = 0; t < 16000; t += 100) n[O.turn(t)]++; assert.ok(n.v >= 5 && n.x >= 5 && n.n > 140, 'the clothes still get through'); }

// 2. who is told about: the four nearest, each in their own place of the list, turned into the axes of the place
{ const all = [], watch = O.createWatch(add => all.forEach(add)), P = { x: 100, y: 2, z: 50 }, a = { key: 'a', x: 101, y: 2, z: 50, act: 'restrain', wear: 'rail' }, b = { key: 'b', x: 100, y: 2, z: 53, act: 'strange', wear: 'rail' };
  assert.equal(watch(P), ''); all.push(a, b); let L = O.read(watch(P)); assert.deepEqual(L.map(o => o && o.act), ['restrain', '', null, null]); near(L[0].x, 1, .01, 'east'); near(L[1].z, 3, .01, 'south');
  a.x = 105; L = O.read(watch(P)); near(L[0].x, 5, .01, 'still the first although farther'); all.splice(0, 1); L = O.read(watch(P)); assert.equal(L[0], null); near(L[1].z, 3, .01, 'the second stays the second');
  b.y = 9; assert.equal(watch(P), '', 'another floor'); b.y = 2; b.x = 101; b.z = 50; L = O.read(watch(P, Math.PI / 2)); near(L.find(Boolean).z, -1, .01, 'turned by a quarter'); near(L.find(Boolean).x, 0, .01, 'turned'); }

// 3. indoors the crew of room-help.js, outside those on foot and those of the arrest
{ const list = [], body = { d: {}, o: { visible: true } }; globalThis.__koopRoomHelp = { officers(add) { add({ key: 1 }); return true; } }; const G = { traffic: { dispatch: { custody: { pursuit: { officers: [{ n: { ...body, doing: { g: { name: 'aim' } } }, x: 1, y: 0, z: 2, car: { kind: 'swat' } }] }, job: { crew: [{ ready: true, n: body, o: body.o, x: 3, y: 0, z: 4 }] } } } } };
  O.gather(o => list.push(o), G); assert.equal(list.length, 1, 'nobody from the street inside'); globalThis.__koopRoomHelp = undefined; list.length = 0; O.gather(o => list.push(o), G); assert.deepEqual(list.map(o => [o.x, o.wear, o.act]), [[1, 'swat', 'aim'], [3, 'officer', '']]); }

// 4. on the other device
const element = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, children: [], append() {}, querySelector: element, appendChild() {}, remove() {}, addEventListener() {}, setAttribute() {}, getContext: () => new Proxy({ measureText: () => ({ width: 80 }) }, { get: (t, k) => t[k] || (() => {}) }) });
globalThis.addEventListener = () => {}; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.document = { getElementById: () => null, body: element(), head: element(), createElement: element, addEventListener() {} };
const THREE = await import('three'), { createOnline } = await import('../public/online/univ-online.js'), place = await import('../public/online/place.js');
const made = []; globalThis.__game = { avatar: { makeDouble: async (p, o) => { const d = { obj: new THREE.Group(), id: o?.id, act: '', body: {}, steps: 0, step(dt, v) { d.steps++; d.v = v; }, dispose() { d.disposed = true; }, acts: { start(name, a) { d.act = name; d.arg = a?.arg; return { g: { name } }; }, stop() {} } }; made.push(d); return d; } } };
const scene = new THREE.Scene(), st = { mode: 'walk', pos: new THREE.Vector3(500, 10, 500), yaw: 0 }, online = createOnline({ THREE, st, scene, camera: { getWorldPosition: v => v.copy(st.pos) }, COLORS: ['#778899'], makePerson: () => new THREE.Group(), makeSuit: () => new THREE.Group() });
const tell = (x, z, third, room = '') => online._onState([{ id: 'dana', name: 'dana', x, y: 10, z, speed: 0, yaw: 0, look: ['c100x100y0', 'mw' + room, ...(third ? [third] : [])] }]), run = async (n = 40) => { for (let i = 0; i < n; i++) { online.update(.05); if (!(i % 8)) await new Promise(ok => setImmediate(ok)); } };
const officers = (root = scene) => { const L = []; root.traverse(o => { if (o.name === 'mp-officer') L.push(o); }); return L; };
const tok = (...l) => O.write([0, 1, 2, 3].map(i => l[i] || null)), held = tok({ x: .75, z: 0, act: 'restrain', wear: 'rail' }, { x: -2, z: 1, act: '', wear: 'marshal' });
tell(510, 500, held); await run(); let L = officers(); assert.equal(L.length, 2); near(L[0].position.x, 510.75, .02, 'beside the one they hold'); near(L[1].position.z, 501, .02, 'the other'); assert.ok(L.every(o => o.visible));
{ const d = made.find(d => d.act === 'restrain'); assert.ok(d, 'takes hold'); assert.ok(d.arg.p[2] > .6 && Math.abs(d.arg.p[0]) < .1, 'the hands go to the player: ' + d.arg.p); assert.equal(d.body.least, 2, 'cheap for those who watch'); }
// news in between about the clothes changes nothing, then they walk along
tell(510, 500, 'x000000000000000'); await run(4); assert.equal(officers().length, 2);
{ const now = performance.now; performance.now = () => now.call(performance) + 800; tell(513, 500, held); performance.now = now; } await run(3); const mid = officers()[0].position.x; assert.ok(mid > 510.76 && mid < 513, 'on the way ' + mid); await run(60); near(officers()[0].position.x, 513.75, .15, 'come along');
// somebody else in another uniform takes the place, and at the end all are gone
tell(513, 500, tok({ x: 1, z: 0, act: '', wear: 'swat' })); await run(); assert.equal(officers().length, 1); assert.equal(made.filter(d => d.disposed).length, 2);
// this device stood still for seconds: they are still there
{ const now = performance.now; performance.now = () => now.call(performance) + 5000; await run(2); assert.equal(officers().length, 1, 'a slow frame loses nobody'); performance.now = now; }
{ const now = performance.now; performance.now = () => now.call(performance) + 3000; tell(513, 500, ''); await run(2); assert.equal(officers().length, 0, 'nobody left behind'); performance.now = now; }
// inside a room: in its scene, and out of it before it is thrown away
{ const shop = place.roomId('shop', '빵집', 1000, 2000), room = new THREE.Scene(), close = place.open({ id: shop, scene: room, layer: 5, o: { x: 480, y: 9, z: 470 }, at: { x: 1000, z: 2000 } }); st.pos.set(481, 9, 471);
  online._onState([{ id: 'dana', name: 'dana', x: 1002, y: 0, z: 2001, speed: 0, yaw: 0, look: ['c100x100y0', 'mw' + shop, held] }]); await run(); L = officers(room); assert.equal(L.length, 2); near(L[0].position.x, 482.75, .02, 'in the room'); near(L[0].position.y, 9, .01, 'on its floor');
  let layered = true; L[0].traverse(q => { if (!(q.layers.mask & 32)) layered = false; }); assert.ok(layered); close(); assert.equal(officers(room).length, 0); }
online._onState([]); assert.equal(officers().length, 0);
// in a station other players stand in its scene or in the coach, not below the group of the commuters: their bodies are drawn all the same
{ const { within } = await import('../public/people/stage.js'), hall = new THREE.Scene(), coach = new THREE.Group(), commuters = new THREE.Group(), peers = new THREE.Group(), body = new THREE.Group(); hall.add(coach, commuters); coach.add(peers); peers.add(body);
  assert.ok(!within(body, commuters)); assert.ok(within(body, commuters, hall)); assert.ok(!within(body, commuters, null, undefined)); peers.visible = false; assert.ok(!within(body, commuters, hall), 'hidden'); }
console.log('online officers ok'); process.exit(0);
