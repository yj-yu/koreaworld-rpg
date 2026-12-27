// Friends indoors (public/online/place.js): the same room by its id, places in room metres, seats, homes, and what happens when a room closes.
import assert from 'node:assert/strict';
import * as P from '../public/online/place.js';
import { GESTURES } from '../public/people/gestures.js';
import '../public/people/player-moves.js';

// what somebody does fits into one number, and no two things share one
for (const a of [{ sit: .45, do: 'eat', dish: 7 }, { sit: .46 }, { sit: .72, do: 'sip' }, { lie: .68, do: 'on_stretcher' }, { lie: 0 }, { do: 'sing' }, { sit: 1.99, do: P.DOES.at(-1), dish: 63 }]) {
  const v = P.pack(a), b = P.unpack(JSON.parse(JSON.stringify(v))); assert.ok(v < 0 && v > -100, 'within what the server passes on');
  assert.equal(b.sit, a.sit || 0); assert.equal(b.lie, a.lie ?? null); assert.equal(b.do, a.do || ''); assert.equal(b.dish, a.dish || 0);
}
assert.equal(P.pack(null), 0); assert.equal(P.pack({ do: 'open_door' }), 0, 'a movement others do not know is left out'); assert.equal(P.unpack(1.4), null); assert.equal(P.unpack(0), null); assert.equal(P.unpack(-99), null);
assert.equal(P.unpack(P.pack({ sit: true, do: ['x', 'sip'] })).do, 'sip'); assert.ok(P.DOES.length < 64); for (const d of P.DOES.slice(1)) assert.ok(GESTURES[d], d);
// ids: letters the server lets through, never taken for a station, a train, a flight, a duty or a collapse
const ids = new Set(); for (let i = 0; i < 4000; i++) { const id = P.roomId('shop', '가게' + i, i * 7, -i); assert.match(id, /^i[a-z0-9]{1,13}$/); ids.add(id); } assert.equal(ids.size, 4000);
const known = Array.from({ length: 22 }, (_, i) => 'item' + i);
for (const t of ['studio', 'villa', 'apt59', 'apt84']) for (const items of [[], ['item0', 'item21'], known]) {
  const id = P.homeId({ type: t, wall: 3, floor: 2, storey: 37, items, name: '래미안 101동' }, known); assert.match(id, /^h[a-z0-9]{13}$/); assert.ok(P.isHome(id));
  assert.deepEqual(P.homeOf(id, known), { type: t, wall: 3, floor: 2, storey: 37, items });
}
assert.ok(!P.isHome('ih3k2') && !P.homeOf('s1a', known));
for (let i = 0; i < 500; i++) { const x = Math.random() * 9000 - 4500, z = Math.random() * 9000 - 4500, a = P.homeSpot(x, z), in0 = (Math.random() - .5) * 15.9; assert.deepEqual(P.homeSpot(a.x + in0, a.z), a, 'anywhere in the flat leads to the same spot'); }

// a small page, enough for the client to receive people
const element = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, children: [], append() {}, querySelector: element, appendChild() {}, remove() {}, addEventListener() {}, setAttribute() {}, getContext: () => new Proxy({ measureText: () => ({ width: 40 }) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true }) });
globalThis.addEventListener = () => {}; globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.document = { getElementById: () => null, body: element(), head: element(), createElement: element, addEventListener() {} };
const THREE = await import('three'), { createOnline } = await import('../public/online/univ-online.js');
const scene = new THREE.Scene(), st = { mode: 'walk', pos: new THREE.Vector3(500, 10, 500), yaw: 0 }, online = createOnline({ THREE, st, scene, camera: { getWorldPosition: v => v.copy(st.pos) }, COLORS: ['#778899'], makePerson: () => new THREE.Group(), makeSuit: () => new THREE.Group() });
const street = scene.getObjectByName('mp-peers'), shop = P.roomId('shop', '삼겹살집', 1000, 2000), at = { x: 1000, z: 2000 };
const tell = (...list) => online._onState(list.map(([id, room, x, y, z, speed = 0]) => ({ id, name: id, x, y, z, speed, yaw: 1, look: ['c100x100y0', 'mw' + room] }))), run = (n = 40) => { for (let i = 0; i < n; i++) online.update(.05); }, who = id => online.peers().find(p => p.id === id);

tell(['dana', shop, 1001.5, 0, 1998, P.pack({ sit: .45, do: 'eat', dish: 3 })], ['mina', '', 505, 10, 500], ['theo', P.roomId('shop', '국밥집', 1000, 2000), 1000, 0, 2000], ['far', shop, 4000, 0, 2000]); run();
assert.ok(who('mina').shown && !who('dana').shown, 'from the street nobody indoors is seen'); assert.deepEqual(P.friends(), []);
// each device has the room somewhere else: here its zero stands at 480, 9, 470
const room = new THREE.Scene(), o = { x: 480, y: 9, z: 470 }; let close = P.open({ id: shop, scene: room, layer: 5, o, at }); st.pos.set(481, 9, 471); run();
{ const d = who('dana'); assert.ok(d.shown); assert.ok(Math.hypot(d.at[0] - 481.5, d.at[1] - 9, d.at[2] - 468) < .02, 'stands where the friend stands in the room, not on the map: ' + d.at); assert.equal(d.act.sit, .45); }
assert.ok(!who('mina').shown && !who('theo').shown && !who('far').shown, 'street, other shop, same id elsewhere'); assert.equal(room.children.length, 1); let layered = true; room.traverse(q => { if (q !== room && !(q.layers.mask & 32)) layered = false; }); assert.ok(layered, 'on the layer of the room');
assert.deepEqual(P.friends().map(f => [f.id, f.x, f.z, f.sit, f.dish]), [['dana', 1.5, -2, .45, 3]]); assert.ok(P.seatedAt(1.5, -2)); assert.ok(!P.seatedAt(0, 0));
// what this device sends from its own room is the same spot of the map
{ st.pos.set(o.x + 1.5, o.y, o.z - 2); const e = online._encode(); assert.equal(e.look[1], 'mw' + shop); st.pos.set(481, 9, 471); }
// through the window of a shop the friend in the street is still there
st.window = () => {}; run(2); assert.ok(who('mina').shown); st.window = null;
tell(['dana', shop, 1001.5, 0, 1998, 0], ['mina', '', 505, 10, 500]); run(); assert.equal(who('dana').act, null); assert.ok(!P.seatedAt(1.5, -2), 'the seat is free again');
close(); assert.equal(room.children.length, 0, 'taken out at once, before the room is thrown away'); assert.equal(street.children.length, 2); assert.equal(P.here(), null); st.pos.set(500, 10, 500); run(); assert.ok(!who('dana').shown && who('mina').shown);
const first = P.open({ id: 'i1', scene: room, o, at }), second = P.open({ id: 'i2', scene: room, o, at }); first(); assert.equal(P.here().id, 'i2', 'a late goodbye of the old room leaves the new one alone'); second();

// a seat of a friend is taken in the shop, guests make way for them, and their dish is on the table
const { shopPeople } = await import('../public/interact/shop-people.js'), { createFriendsTable } = await import('../public/interact/friends-table.js'), { buildInterior, LAYER } = await import('../public/interact/interiors.js'), { readFileSync } = await import('node:fs');
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url))), board = J.board.food.map(r => [r[0], r[1]]), hall = buildInterior(THREE, 'rest', '삼겹살집', J.menu.rest, 'food', { real: true, board }); new THREE.Scene().add(hall.group);
const citizens = Array.from({ length: 200 }, (_, i) => ({ uuid: 'c' + i, displayName: '시민' + i, age: 20 + i % 50, sex: i % 2 ? '남자' : '여자', plan: [[12, 13, 'lunch_local', 'work']] })), N = { pool: () => citizens, citizens, guests: [] };
const sp = shopPeople({ G: {}, N, room: hall, O: new THREE.Vector3(), name: '삼겹살집', kind: 'rest', sk: 'food', J, hourNow: () => 12.5, T: J.t, fmt: s => s, THREE, LAYER }); close = P.open({ id: shop, scene: room, o: { x: 0, y: 0, z: 0 }, at });
const sitting = () => sp.info().list.filter(p => p[4] === 'sit'), busy = hall.seats.find(([x, z]) => sitting().some(p => Math.hypot(p[5] - x, p[6] - z) < .05)), [sx, sz] = busy, before = sitting().length; assert.ok(busy, 'the shop has guests');
tell(['dana', shop, 1000 + sx, 0, 2000 + sz, P.pack({ sit: .45, do: 'eat', dish: 1 })]); run(); for (let i = 0; i < 24; i++) sp.update(.25, 0, 0);
assert.ok(!sitting().some(p => Math.hypot(p[5] - sx, p[6] - sz) < .05), 'the guest went to another table'); assert.ok(sitting().length >= before - 8); assert.ok(sp.taken(sx, sz)); assert.equal(sp.sit(sx, sz), false, 'nobody sits on a friend');
const table = hall.seatTables[hall.seats.indexOf(busy)], beside = hall.seats.find((s, i) => s !== busy && hall.seatTables[i] === table); assert.ok(!sp.taken(beside[0], beside[1])); assert.equal(sp.sit(beside[0], beside[1]), true, 'the same table');
for (let i = 0; i < 400; i++) sp.update(.25, 0, 0); const at4 = hall.seats.filter((s, i) => hall.seatTables[i] === table); assert.ok(!sitting().some(p => at4.some(s => Math.hypot(p[5] - s[0], p[6] - s[1]) < .05)), 'no stranger joins the two');
let mine = { x: 9, z: 9 }, gave = 0; const F = createFriendsTable({ room: hall, dishes: () => board.map(r => r[0]), seat: () => mine, giveUp: () => { gave++; mine = null; } }), n0 = hall.group.children.length;
F.update(1); assert.equal(F.count, 1); assert.equal(hall.group.children.length, n0 + 1, 'one dish, one mesh'); assert.equal(gave, 0); tell(['dana', shop, 1000, 0, 2000]); run(); F.update(1); assert.equal(F.count, 0); assert.equal(hall.group.children.length, n0, 'cleared away');
sp.dispose(); close();
console.log('indoor friends ok');
process.exit(0);
