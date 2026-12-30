// The ski house of the resorts: a door at every resort, the room with its desks, who works and who comes, and what the desks do.
// Without a browser: three with a canvas that draws nothing, a list of made-up citizens.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : t[k] ?? (() => {})), set: (t, k, v) => { t[k] = v; return true; } });
const el = () => ({ getContext: () => ctx, style: {}, remove() {}, width: 0, height: 0 });
globalThis.document = { createElement: el, body: { appendChild() {} }, baseURI: new URL('../public/', import.meta.url).href }; globalThis.innerWidth = 960; globalThis.innerHeight = 600;
THREE.CanvasTexture.prototype.dispose = () => {};
const at = p => new URL('../' + p, import.meta.url), json = p => JSON.parse(fs.readFileSync(at(p))), J = json('public/data/city-interact.json');
const { buildInterior } = await import('../public/interact/interiors.js'), { shopPeople } = await import('../public/interact/shop-people.js'), { shopEntry } = await import('../public/interact/city-interact.js');
const { standsOf, tillOf, blocked } = await import('../public/interact/shop-floor.js'), { doorsOf, isOpen, desks, facts } = await import('../public/visit/east/ski/house.js'), R = await import('../public/visit/east/ski/plan.js');
const { GOODS } = await import('../public/people/goods.js'), { dressFor } = await import('../public/people/street.js');

// ---- a door at every resort, near its lifts, open from before the first lift until after the last
const xz = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
for (const f of fs.readdirSync(at('public/data/ski/'))) {
  const id = f.slice(0, -5), d = json('public/data/ski/' + f), doors = doorsOf(id, xz), [bx, bz] = xz(...(d.base || [R.LAT, R.LON])); assert.ok(doors.length, id + ' has no door');
  for (const o of doors) { assert.ok(Math.abs(Math.hypot(o.nx, o.nz) - 1) < 1e-9 && Math.hypot(o.x - bx, o.z - bz) < 1800, id); assert.ok(R.layout(d).lifts.some(l => { const a = l.line.at(0, {}); return Math.hypot(a.x - o.x, a.z - o.z) < 260; }), id + ': no lift near the door'); }
  const h = R.hours(id); assert.ok(isOpen(h.day[0] - .5, h) && isOpen(h.night[1], h) && !isOpen(4, h));
}
assert.deepEqual(Object.keys(R.DOORS).filter(id => !fs.existsSync(at(`public/data/ski/${id}.json`))), []);

// ---- the room: cost, a free way from the door to every desk
const L = R.layout(json('public/data/ski/yongpyong.json')), day = { ...{ n: 20827, y: 2027 }, h: 12.5 }, info = facts(R.price(R.HOME, day), R.hoursSaid(R.HOME), R, L.runs, L.lifts); assert.ok(info.pass > 0 && info.runs.length === 6 && info.hours.a);
function make(name, low) { const room = buildInterior(THREE, 'ski', name, J.menu.skihouse, 'skihouse', { shop: { ski: info }, hour: 12, low, real: true }); new THREE.Scene().add(room.group); return room; }
const cost = room => { let tri = 0, draws = 0; room.group.traverse(o => { if (!o.isMesh) return; draws++; tri += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }); return { tri, draws }; };
for (const [name, low] of [['용평리조트 스키하우스', false], ['비발디파크 스키하우스', true], ['지산 포레스트리조트 스키하우스', true]]) {
  const room = make(name, low), c = cost(room), D = room.desks; assert.ok(c.tri < (low ? 65000 : 90000) && c.draws <= 12, `${name}: ${JSON.stringify(c)}`);
  const cell = .2, seen = new Set(), [sx, sz] = shopEntry(room), key = (i, j) => i + ',' + j, todo = [[Math.round(sx / cell), Math.round(sz / cell)]]; seen.add(key(...todo[0]));
  while (todo.length) { const [i, j] = todo.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (!seen.has(k) && !blocked(room, (i + a) * cell, (j + b) * cell, .3)) { seen.add(k); todo.push([i + a, j + b]); } } }
  const reach = ([x, z]) => [...seen].some(k => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * cell - x, j * cell - z) < .5; });
  for (const [k, list] of Object.entries(D)) for (const p of list) assert.ok(reach(p), `${name}: ${k} cannot be reached`); assert.ok(reach(room.counter), 'food'); for (const s of room.seats) assert.ok([...seen].some(k => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * cell - s[0], j * cell - s[1]) < 1; }), 'a seat out of reach');
  assert.equal(tillOf(room).clerk.role, 'staff'); const kinds = new Set(standsOf(room).map(s => s.what)); for (const k of ['ticket', 'form', 'gear', 'back', 'locker']) assert.ok(kinds.has(k), k); room.dispose();
}

// ---- the people: staff at each desk, guests on their rounds, skis over the counter, meals only at tables
const citizens = Array.from({ length: 160 }, (_, i) => ({ uuid: 'c' + i, displayName: '시민' + i, age: 8 + (i * 7) % 60, sex: i % 2 ? '남자' : '여자' })), N = { pool: () => citizens, citizens, guests: [], openDrawer() {}, ready: true };
const room = make('용평리조트 스키하우스', false), said = [], P = shopPeople({ G: {}, N, room, O: new THREE.Vector3(100, 20, 200), name: '용평리조트 스키하우스', kind: 'ski', sk: 'skihouse', J, hourNow: () => 12.5, T: J.t, fmt: (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? ''), THREE, LAYER: 5, low: false });
const count = { gear: 0, cup: 0, boots: 0, meal: 0 }, bench = [...room.bench].map(i => room.seats[i]);
for (let t = 0; t < 240; t += .1) {
  P.update(.1, 0, 6.4); await new Promise(setImmediate); const list = P.info().list;
  for (const [, , role, st, mode, x, z] of list) { if (mode !== 'sit' && st !== 'in' && st !== 'out') assert.ok(!blocked(room, x, z, .02) || role !== 'cust', `${role} ${st} inside the furniture at ${x}, ${z}`); if (mode === 'sit' && role === 'cust') bench.some(s => Math.hypot(s[0] - x, s[1] - z) < .1) ? count.boots++ : count.meal++; }
  for (const q of N.guests.concat(P.out || [])) if (q.goods) count[/ski|snow/.test(q.goods.id) ? 'gear' : 'cup']++;
  if (Math.abs(t - 10) < .05) assert.ok(list.filter(p => p[2] !== 'cust').length >= 8, 'staff');
}
assert.ok(count.boots && count.meal, JSON.stringify(count)); if (process.env.SHOW) { const c = {}; for (const p of P.info().list) { const k = p[2] + ' ' + p[3] + ' ' + p[4]; c[k] = (c[k] || 0) + 1; } console.log(count, c, P.info().target, P.info().seats, N.guests.length); }
P.crew.assist(...room.desks.ski[0]); P.update(.1, ...room.desks.ski[0]); assert.ok(P.info().list.length > 8); P.dispose(); room.dispose();

// ---- the desks: a pass, gear of either kind at its own window, and the way back
const act = { gear: '', has: false, price: () => ({ pass: 1, rent: 2 }), about() {}, mine: () => act.gear, paid: () => act.has, pass: async () => (act.has = true), rent: async k => { act.gear = k; return true; }, back: () => { act.gear = ''; } }, D = make('용평리조트 스키하우스', true);
let held = null;
const game = { st: {}, interact: { floor: D } };
const near = ([x, z]) => {
  game.st.pos = { x: D.group.position.x + x, z: D.group.position.z + z };
  const out = []; desks({ kept: {}, G: () => game, L: (s, o = {}) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]) }, String, act)(D, x, z, out, { carry: g => { held = g; } }); return out.sort((a, b) => a.d - b.d);
};
assert.match(near(D.desks.ticket[0])[0].label, /리프트권 사기/); await near(D.desks.ticket[0])[0].run(); assert.match(near(D.desks.ticket[0])[0].label, /안내/);
for (const [k, re] of [['ski', /스키 빌리기/], ['board', /스노보드 빌리기/]]) for (const p of D.desks[k]) { assert.match(near(p)[0].label, re); await near(p)[0].run(); assert.equal(act.gear, k); assert.ok(GOODS[held[0].id]); assert.match(near(D.desks.back[0])[0].label, /반납/); near(D.desks.back[0])[0].run(); assert.equal(act.gear, ''); assert.deepEqual(held, []); }
assert.equal(near([0, 5]).length, 0);
for (const duty of ['ski-desk', 'ski-rent', 'ski-guide']) assert.ok(dressFor({ duty, avatar: { colors: { top: '#b3322a' } } }).gear.outfit.wear.length === 3, duty); assert.match(dressFor({ sport: 'snow', npc: { uuid: 'a' } }).gear.outfit.wear.join(), /puffer/);
console.log('ski-house ok:', Object.keys(R.DOORS).length, 'resorts,', JSON.stringify(count));
