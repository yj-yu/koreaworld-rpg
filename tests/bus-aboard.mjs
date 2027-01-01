// Riding the Han river bus (public/hanriver/bus-aboard.js, bus-platforms.js, traffic-ext/river-bus-cabin.js), on the timetable and the walker's rules,
// with the real module of the river and no renderer: from the link bridge past the bar up the ramp over the plank to a seat, and off at the next stop;
// the doors closed under way; the way through boats that lie side by side in the morning; nothing left behind.
// Run: node tests/bus-aboard.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { solidsOf, SHAPES } from '../public/traffic-ext/moving-solids.js';
import { busAboard, busParts, busRange, BUS_SEATS, BUS_STAND, BUS_DOOR } from '../public/traffic-ext/river-bus-cabin.js';
import { riverBus } from '../public/traffic-ext/boat-details.js';
import { links } from '../public/hanriver/boat-routes.js';
import { houseSolids } from '../public/hanriver/pier-houses.js';
import { platformSolids } from '../public/hanriver/bus-platforms.js';
import { pierSolids, bridgeSolids, busFare } from '../public/harbours/river.js';

const { hypot, sin, cos, PI, round, abs, min, max } = Math, R = new URL('../public/data/', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, R), 'utf8'));
// 1. the cabin: sound geometry, ranges of the doors, every seat within reach of a place to stand, nobody falls off
for (const make of [undefined, o => riverBus(o)]) {
  const A = busAboard(make, SHAPES.riverBus[0]), g = A.G, n = g.p.length / 3; assert.ok(g.p.every(Number.isFinite) && g.n.length === n * 3 && g.s.length === n * 2 && g.i.every(i => i < n) && g.c.every(v => v >= 0 && v <= 1)); assert.ok(g.i.length / 3 < 32000, 'triangles ' + g.i.length / 3);
  const box = [0, 2].map(k => g.p.filter((_, i) => i % 3 === k)).map(v => [v.reduce((a, b) => min(a, b), 9e9), v.reduce((a, b) => max(a, b), -9e9)]); assert.ok(box[0][1] < 5 && box[1][1] < 18.35, 'fits the hull');
  for (const o of [{ 1: true, [-1]: false }, { 1: false, [-1]: true }]) { const [a, c] = busRange(A, g.i.length, 'index', o), s = o[1] ? 1 : -1; for (const i of g.i.slice(a, a + c).concat()) { const x = g.p[3 * i], z = g.p[3 * i + 2], y = g.p[3 * i + 1]; assert.ok(!(x * s > 4.1 && x * s < 4.2 && abs(z - BUS_DOOR.z) < 1 && y > 1.8 && y < 3.6), 'an open door is not drawn'); } }
}
const A = busAboard(undefined, SHAPES.riverBus[0]), coll = new ChunkCollider(); globalThis.__game = { streamer: { collider: coll }, st: null }; const S = solidsOf(), hull = S.add(SHAPES.riverBus); S.move(hull, 0, 0, 0, 0, 1);
function flood(parts, from) {
  hull.parts = parts; const seen = new Map(), key = p => round(p.x / .25) + ',' + round(p.z / .25), todo = [{ x: from[0], y: from[1], z: from[2] }]; seen.set(key(todo[0]), todo[0]);
  while (todo.length) { const o = todo.pop(); for (let k = 0; k < 8; k++) { const p = { ...o }, a = k * PI / 4; for (let i = 0; i < 3; i++) { p.x += sin(a) * .1; p.z += cos(a) * .1; coll.push(p, .35, p.y + .5); p.y = S.top(p.x, p.z, p.y + 1.2); if (!(p.y > 0)) break; } if (!(p.y > 0)) { seen.set('out', p); continue; } const q = key(p); if (!seen.has(q)) { seen.set(q, p); todo.push(p); } } }
  return seen;
}
const shut = flood(busParts(A, {}), [0, 1.6, BUS_DOOR.z]), at = [...shut.values()]; assert.ok(!shut.has('out'), 'under way nobody falls off ' + JSON.stringify(shut.get('out')));
for (const s of BUS_SEATS) assert.ok(at.some(p => hypot(p.x - s.at[0], p.z - s.at[2]) < 1.7), 'seat ' + s.at); for (const s of BUS_STAND) assert.ok(at.some(p => hypot(p.x - s.at[0], p.z - s.at[2]) < 1.2), 'place ' + s.at);
assert.ok(at.some(p => p.z < -14.5) && at.some(p => p.z > 8), 'stern deck and front windows'); for (const s of [1, -1]) { const o = flood(busParts(A, { [s]: true }), [0, 1.6, BUS_DOOR.z]); assert.ok(o.has('out') && o.get('out').x * s > 4, 'open door ' + s); } S.remove(hull);

// 2. the trip. Clock and data are set, the module of the river runs as in the game
const water = J('hangang-water.json'), nav = J('hangang-lanes.json'), warn = console.warn; console.warn = () => {}; globalThis.fetch = async u => ({ ok: true, json: async () => (String(u).includes('lanes') ? nav : String(u).includes('hangang-water') ? water : {}), arrayBuffer: async () => new ArrayBuffer(0) });
const day = Date.UTC(2026, 11, 28) - 9 * 36e5; let clock = 0; const real = Date.now; Date.now = () => day + clock * 1000;
const { createHanWater } = await import('../public/hanriver/han-water.js'), scene = new THREE.Scene(), said = [], game = globalThis.__game; Object.assign(game, { toast: m => said.push(m), keys: new Set() });
const wait = ms => new Promise(r => setTimeout(r, ms));
async function trip(hour, from, to, slots) {
  clock = hour * 3600; const st = game.st = { mode: 'walk', pos: new THREE.Vector3(), yaw: 0 }, H = createHanWater({ THREE, scene, assetUrl: x => x }); for (let k = 0; k < 100 && !H.piers.length; k++) await wait(20);
  const i = H.piers.findIndex(p => p.name.includes(from)), p = H.piers[i], q = water.piers[i], P = st.pos, bodies = [], L = links(q, p.hl, p.hw, p.top), l = L[0], bus = () => H.boats.routes && Array.from({ length: 8 }, (_, k) => H.boats.state(k));
  const put = (o, ...m) => { const b = S.add(o); S.move(b, ...m); bodies.push(b); }; for (const v of H.piers) if (v.decks) { const w = water.piers[H.piers.indexOf(v)], LL = links(w, v.hl, v.hw, v.top); put(pierSolids({ a: v.hl, b: v.hw, side: v.side, l: LL, g: null, cuts: v.gaps }).main, v.x, v.top, v.z, v.ux, v.uz); put([...houseSolids(v.house), ...platformSolids(v.platforms)], v.x, v.top, v.z, v.ux * v.side, v.uz * v.side); }
  put(bridgeSolids({ ...l, q: l.q.map(([d, y]) => [d, y - p.top]) }), l.x, p.top, l.z, l.fx, l.fz);
  const step = dt => { clock += dt; H.update(dt, P, 'noon'); }, out = {}; P.set(p.x, p.top, p.z); step(.1); for (let k = 0; k < 200 && !H.boarding; k++) { await wait(20); step(.1); } for (let k = 0; k < 40; k++) { step(.1); await wait(5); }
  const world = (v, x, z) => [v.x + (v.ux * x - v.uz * z) * v.side, v.z + (v.uz * x + v.ux * z) * v.side];
  // walk with the clock running, along places given as functions; false when stopped
  const walk = (goal, time = 60) => { let t = 0; for (; t < time; t += .05) { const [x, z] = goal(), d = hypot(x - P.x, z - P.z); if (d < .12) return true; const f = min(1, .1 / d); P.x += (x - P.x) * f; P.z += (z - P.z) * f; coll.push(P, .35, P.y + .5); const y = S.top(P.x, P.z, P.y + .6); if (!(y > p.top - .8)) return 'fell'; P.y = y; step(.05); } return false; };
  const o = p.platforms.find(o => o.doors.some(x => { const [wx, wz] = world(p, x, p.hw); return H.boats.state(slots.boat(bus())) && hypot(wx - H.boats.state(slots.boat(bus())).x, wz - H.boats.state(slots.boat(bus())).z) < 9 + slots.n * 11.2; })) || p.platforms[0], k = slots.boat(bus()), B = () => H.boats.state(k), body = S.list.find(b => b.id === 'han-' + k);
  assert.equal(B().slot, slots.n, 'slot'); const mid = (o.z0 + o.z1) / 2, doorway = () => { const s = B(); return [s.x + BUS_DOOR.z * cos(s.h), s.z + BUS_DOOR.z * sin(s.h)]; }, X = o.doors.map(x => [x, hypot(world(p, x, p.hw)[0] - doorway()[0], world(p, x, p.hw)[1] - doorway()[1])]).sort((a, b) => a[1] - b[1])[0][0];
  // from the bridge, round the house on the land side
  const e = [l.es * p.side, l.et * p.side], h = p.house, land = (h.z - h.w - p.hw) / 2, end = o.d * (h.a + 1.4), foot = [o.foot + o.d * 1.2, mid]; P.set(l.x, p.top, l.z); P.set(...[world(p, e[0], e[1] + .8)].flatMap(([x, z]) => [x, p.top, z]));
  for (const g of [[e[0], land], [end, land], [end, mid - 2.2], [foot[0], mid - 2.2], foot]) assert.equal(walk(() => world(p, ...g)), true, `${from}: to the ramp, at ${JSON.stringify(g)} ${P.x},${P.z}`);
  assert.equal(H.boarding.paid, false); assert.equal(walk(() => world(p, o.foot - o.d * 2, mid), 3), false, from + ': the bar is shut without a fare'); H.boarding.paid = true;
  assert.equal(walk(() => world(p, o.foot - o.d * 2, mid), 6), true, from + ': the bar opens'); assert.equal(walk(() => world(p, X, mid)), true, 'platform'); assert.ok(abs(P.y - p.top - .89) < .05, 'height of the platform ' + P.y);
  const inside = (x, z) => { const s = B(), fx = cos(s.h), fz = sin(s.h); return [s.x + z * fx + x * fz, s.z + z * fz - x * fx]; }; assert.equal(walk(() => inside(0, BUS_DOOR.z), 40), true, `${from}: aboard, at ${JSON.stringify([P.x - B().x, P.y, P.z - B().z, B().slot, B().doors])}`); step(.1); step(.1);
  assert.equal(S.under(P, 2.5), body); assert.equal(H.boats.bus.on, k); assert.equal(H.boats.bus.shown, k);
  assert.equal(walk(() => inside(1.6, BUS_DOOR.z), 9), true); assert.equal(walk(() => inside(1.6, 6), 20), true, 'down the aisle');
  // sail: the boat carries who stands on it, the doors stay shut, no way out
  const keep = () => { const s = B(), fx = cos(s.h), fz = sin(s.h), dx = P.x - s.x, dz = P.z - s.z; return [dx * fz - dz * fx, dx * fx + dz * fz]; }; let [cx, cz] = keep(), sailed = 0; const next = B().next; assert.equal(H.piers[next].name.includes(to), true, `next stop ${H.piers[next].name}`);
  for (let t = 0; t < 4200 && !(sailed && B().pier >= 0); t += .5) { step(.5); [P.x, P.z] = inside(cx, cz); P.y = B().y + 1.6; if (B().pier < 0) { sailed += .5; assert.ok(!B().doors[1] && !B().doors[-1], 'doors under way'); } if (sailed === 60) { assert.equal(H.boarding.paid, false, 'the fare is used'); const p0 = [P.x, P.z]; for (let q = 0; q < 60; q++) { [P.x, P.z] = [P.x + sin(B().h) * .1, P.z - cos(B().h) * .1]; coll.push(P, .35, P.y + .5); } assert.ok(abs(keep()[0]) < 4.2, 'held in the cabin'); [P.x, P.z] = p0; } }
  assert.equal(B().pier, next); for (let q = 0; q < 60; q++) { step(.1); [P.x, P.z] = inside(cx, cz); } P.y = S.top(P.x, P.z, P.y + .6);
  const v = H.piers[next], s1 = B().land, dx = v.platforms.flatMap(o => o.doors.map(x => ({ o, x }))).sort((a, b) => hypot(world(v, a.x, v.hw)[0] - doorway()[0], world(v, a.x, v.hw)[1] - doorway()[1]) - hypot(world(v, b.x, v.hw)[0] - doorway()[0], world(v, b.x, v.hw)[1] - doorway()[1]))[0];
  assert.equal(walk(() => inside(1.6, BUS_DOOR.z), 20), true); assert.equal(walk(() => inside(s1 * 3.4, BUS_DOOR.z), 20), true); const z1 = (dx.o.z0 + dx.o.z1) / 2;
  for (const g of [[dx.x, z1], [dx.o.top, z1], [dx.o.foot + dx.o.d * 1.6, z1]]) assert.equal(walk(() => world(v, ...g), 30), true, `${to}: off the boat, to ${g}, at ${P.x - v.x},${P.z - v.z}`); assert.ok(abs(P.y - v.top) < .1);
  for (const b of bodies) S.remove(b); H.dispose(); assert.equal(S.list.filter(b => String(b.id).startsWith('han-')).length, 0); assert.equal(scene.children.filter(m => /bus/.test(m.name)).length, 0, 'nothing left'); console.log(`[PASS] ${from} to ${to}, ${round(sailed / 60)} min under way, ${slots.n} boats crossed`);
}
const alongside = (pier, n) => s => s.findIndex(b => b.pier >= 0 && water.piers[b.pier].name.includes(pier) && b.slot === n && b.next >= 0);
await trip(13 + 56 / 60, '잠실', '뚝섬', { n: 0, boat: alongside('잠실', 0) }); await trip(12 + 52 / 60, '여의도', '망원', { n: 0, boat: s => s.findIndex(b => b.pier >= 0 && water.piers[b.pier].name.includes('여의도') && b.next >= 0 && water.piers[b.next].name.includes('망원')) });
await trip(10 + 55 / 60, '잠실', '뚝섬', { n: 3, boat: alongside('잠실', 3) });
// every other pier: on at one, off at the next
const going = (a, b) => s => s.findIndex(q => q.pier >= 0 && water.piers[q.pier].name.includes(a) && q.next >= 0 && water.piers[q.next].name.includes(b));
for (const [h, a, b] of [[12.87, '압구정', '옥수'], [13.43, '서울숲', '뚝섬'], [14.3, '마곡', '망원'], [14.3, '여의도', '압구정'], [13.12, '옥수', '서울숲']]) await trip(h, a, b, { n: 0, boat: going(a, b) });
Date.now = real; console.warn = warn;
assert.deepEqual([null, 4, 9, 15, 40, 70].map(busFare), [3000, 0, 1100, 1800, 3000, 3000]);
assert.ok(said.some(m => /다음은 뚝섬선착장/.test(m)) && said.some(m => /뚝섬선착장에 도착/.test(m)), said.join(' | '));
