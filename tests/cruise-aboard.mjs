// The large cruise ship in play (public/traffic-ext/cruise-ship.js), without a renderer:
// what is loaded, drawn and solid at each distance; doors closed where no room is drawn; passengers move along with a moving ship;
// lifts reach every deck; the observation capsule goes up over the side and comes back; nothing is left behind.
// Run: node tests/cruise-aboard.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as P from '../public/traffic-ext/cruise-plan.js';
import { createCruiseShip, roomsAt, armAt, capsuleAt, taken, RIDE, FLOORS, BERTH, SEE, NEAR } from '../public/traffic-ext/cruise-ship.js';
import { assemble } from '../public/traffic-ext/cruise-worker.js';
import { solidsOf } from '../public/traffic-ext/moving-solids.js';

import { wear } from '../public/traffic-ext/vehicle-wear.js';
const models = { far: assemble('far'), ship: assemble('ship'), fine: assemble('fine') }, asked = [], coll = {}, said = [];
const st = { mode: 'walk', pos: new THREE.Vector3(0, 0, 0), yaw: 0, camYaw: 0, vy: 0 }, guests = { guests: [] }; let cover = 3, ground = true;
globalThis.__game = { st, hour: 19, streamer: { collider: coll, hasTerrainAt: () => ground }, coverAt: () => cover, toast: s => said.push(s), keys: new Set(), npc: guests };
const scene = new THREE.Scene(), ship = createCruiseShip({ THREE, scene, fetchModel: async k => { asked.push(k); return models[k]; } });
const world = ([s, u, a]) => { const { x, z, yaw } = ship.at, fx = Math.sin(yaw), fz = Math.cos(yaw); return [x + a * fx + s * fz, u, z + a * fz - s * fx]; };
const step = async (n = 3, dt = 0.05) => { for (let i = 0; i < n; i++) { ship.update(dt, st.pos, 'day'); await null; await null; } }, names = () => { const o = []; ship.root.traverseVisible(m => m.isMesh && o.push(m.name)); return o; };

// from afar: only the outline, and only on water the game has loaded
st.pos.set(BERTH.x + SEE + 500, 2, BERTH.z); await step(); assert.deepEqual([ship.shown, asked], [false, []], 'out of sight: nothing loaded');
cover = 8; st.pos.set(BERTH.x + 3000, 2, BERTH.z); await step(40); assert.equal(ship.shown, false, 'not on land'); cover = 3; ground = false; await step(40); assert.equal(ship.shown, false, 'not before the terrain is there');
ground = true; await step(80); assert.ok(ship.shown); assert.deepEqual([asked, names().sort()], [['far'], ['cruise-arm', 'cruise-capsule', 'cruise-far']]);
st.pos.set(BERTH.x + NEAR, 2, BERTH.z); await step(); assert.deepEqual(asked, ['far', 'ship']); assert.equal(ship.body.cruise, 'closed');
// three models: far, normal, and close by a detailed one where the sun casts shadows, with the small things of the side you look at
const sun = new THREE.DirectionalLight(), at0 = async (s, u, a) => { st.pos.set(...world([s, u, a])); await step(4); return names(); }, has = (n, L) => L.every(k => n.includes('cruise-' + k)); scene.add(sun);
let look = await at0(300, 2, 0); assert.ok(has(look, ['hull']) && !has(look, ['fine']) && asked.length === 2, 'low graphics keep the normal model'); look = await at0(60, 2, 0); assert.ok(has(look, ['hull', 'gear', 'gear-glass']) && asked.length === 2);
sun.castShadow = true; look = await at0(300, 2, 0); assert.ok(has(look, ['hull']), 'normal beyond the detail'); look = await at0(200, 2, 0); assert.ok(has(look, ['fine']) && !has(look, ['hull']) && !look.some(n => /small/.test(n)), look.join()); assert.deepEqual(asked, ['far', 'ship', 'fine']);
look = await at0(60, 2, 0); assert.ok(has(look, ['fine', 'small-0']) && !has(look, ['small-1']), look.join()); look = await at0(-60, 2, 0); assert.ok(has(look, ['small-1']) && !has(look, ['small-0'])); look = await at0(0, 14, 230); assert.ok(has(look, ['small-0', 'small-1']) && look.length <= 13, look.join());
look = await at0(P.HB + 215, 2, 0); assert.ok(has(look, ['fine'])); look = await at0(P.HB + 235, 2, 0); assert.ok(has(look, ['fine']), 'no flicker at the edge'); look = await at0(P.HB + 245, 2, 0); assert.ok(has(look, ['hull'])); st.pos.set(BERTH.x + NEAR, 2, BERTH.z); await step();

// on board, deck by deck with the lift
const S = solidsOf(coll); let most = 0;
for (const [d, name] of FLOORS) for (const c of P.CORES) {
  assert.ok(name && ship.go(d, c)); await step(4); assert.ok(ship.aboard, 'aboard on deck ' + d); assert.ok(Math.abs(ship.local(st.pos)[1] - P.Y[d]) < 0.05); assert.equal(ship.body.cruise, 'open'); assert.ok(ship.body.parts.length < 1100, 'solids ' + ship.body.parts.length);
  assert.ok(ship.body.spots.some(q => q.name === '승강기'), 'lift button on deck ' + d); const n = names(); most = Math.max(most, n.length); assert.equal(new Set(ship.root.children).size, ship.root.children.length);
  assert.ok(Object.keys(roomsAt(3.3, P.Y[d], c)).every(k => n.includes('cruise-room-' + k)), 'rooms of deck ' + d);
}
assert.equal(FLOORS.length, 13); assert.ok(most <= 15, 'draw calls on board ' + most);
// doors: closed where the room is not drawn, open where it is
const plug = () => { const m = ship.root.children.find(o => o.name === 'cruise-plugs'), out = {}; for (const [a, b, k] of models.ship.plugs.group) out[k] = (out[k] ?? false) || Array.from(m.geometry.index.array.slice(a, b)).some(v => v); return out; };
ship.go(9); await step(3); let p = plug(); assert.ok(p.d3 && p.d45 && p.top && p[12] && !p[9], JSON.stringify(p)); ship.go(3); await step(3); p = plug(); assert.ok(!p.d3 && p.top && p[9], JSON.stringify(p));

// the ship sails and turns: whoever stands in the dining room keeps the place and turns along
const at = ship.at, a0 = { ...at }, home = ship.local(st.pos), y0 = st.yaw; for (let i = 1; i <= 200; i++) { ship.pose(a0.x + i * 0.5, a0.z + i * 0.2, a0.yaw + i * 0.002); await step(1); }
ship.local(st.pos).forEach((v, i) => assert.ok(Math.abs(v - home[i]) < 0.05, 'carried ' + ship.local(st.pos))); assert.ok(Math.abs(st.yaw - y0 - 0.4) < 1e-3, 'turned along');

// passengers and crew: on the same deck, few, seated where a seat is
await step(2); assert.ok(guests.guests.length > 4 && guests.guests.length <= 26); assert.ok(guests.guests.every(g => Math.abs(g.y - P.Y[3]) < 2 || g.y < -1e3)); assert.ok(guests.guests.some(g => g.mode === 'stand') && guests.guests.some(g => g.mode === 'sit'));
assert.ok(taken('theatre', 20) > taken('theatre', 10) && taken('d3', 12) > taken('d3', 15));

// observation capsule: smooth, never through the ship, high over the sea, back at the start
let last = armAt(0), top = 0, side = 0; for (let t = 0; t <= RIDE.T; t += 0.05) { const a = armAt(t), c = capsuleAt(a); assert.ok(Math.hypot(a[0] - last[0], a[1] - last[1]) * P.ARM.len < 0.6, 'speed at ' + t); last = a; top = Math.max(top, c[1]); side = Math.max(side, Math.abs(c[0])); if (Math.abs(c[0]) > 1) assert.ok(c[1] > 60, 'swings only when up'); }
assert.ok(top > 80 && top < 95 && side > 10, `top ${top} side ${side}`); assert.ok(Math.hypot(...capsuleAt(armAt(RIDE.T)).map((v, i) => v - capsuleAt(armAt(0))[i])) < 0.01);
ship.go(15); await step(3); st.pos.set(...world([0, P.Y[15], P.CORES[0] + 7.4])); await step(3); const ride = ship.body.spots.find(q => q.name === '전망 캡슐'); assert.ok(ride, 'capsule offered on deck 15'); ride.run(); let high = 0; assert.equal(said.length, 1);
for (let t = 0; t < RIDE.T - 1; t += 0.05) { await step(1); const q = ship.local(st.pos), c = capsuleAt(armAt(ship.ride.t)); high = Math.max(high, q[1]); assert.ok(Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < 0.2, `rider ${q} capsule ${c}`); }
await step(30); assert.equal(ship.ride, null); assert.ok(high > 80 && Math.abs(ship.local(st.pos)[1] - P.Y[15]) < 0.1 && ship.aboard, 'back on deck 15');

// condition: 80,000 t hardly feel a boat; a wrecked ship takes its decks down and stops following the timetable
{ const W = wear(), b = ship.body; assert.deepEqual([b.craft, b.id], ['cruiseShip', 'cruise']); assert.ok(W.collide(b, 50, 7) < 1); W.of('cruise').hp = 0; W.tick(0.05); for (let i = 0; i < 40; i++) { W.tick(0.05); await step(1); }
  assert.ok(Math.abs(ship.root.position.y + W.sunk('cruise')) < 0.05 && ship.body.y < -0.8, 'sinks'); assert.ok(Math.abs(ship.local(st.pos)[1] - P.Y[15]) < 0.1, 'whoever is on board goes down with it'); const x = ship.at.x; ship.pose(x + 50, ship.at.z, ship.at.yaw); assert.equal(ship.at.x, x); W.drop('cruise'); await step(2); assert.equal(ship.root.position.y, 0); }

// away again
ship.hide(); await step(2); assert.ok(!ship.shown && !S.list.length && !guests.guests.length && !ship.root.children.length, 'hidden: no solids, people or meshes'); ship.home(); await step(60); assert.ok(ship.shown);
ship.dispose(); scene.remove(sun); assert.ok(!scene.children.length && !S.list.length && !globalThis.__game.cruise);
console.log(`[PASS] cruise ship in play: ${most} draw calls at most on board, capsule up to ${high.toFixed(0)} m, 13 decks by lift, passengers carried along`);
