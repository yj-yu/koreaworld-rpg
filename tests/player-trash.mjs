// Real home bag, hands/load, night registry and collection route. Only the
// avatar animation and elapsed wall clock are replaced for this test.
import { create as createSanitation } from '../public/jobs/sanitation.js';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createNightTrash } from '../public/props-ext/night-trash.js';
import { createPlayerTrash, dropSpot } from '../public/interact/player-trash.js';
import { createLoose } from '../public/interact/loose.js';
import { approach, createCollection } from '../public/traffic-ext/collection.js';

let tick, pose, exits = 0;
const orig = globalThis.setInterval;
globalThis.setInterval = cb => { tick = cb; };
globalThis.document = { createElement: () => ({ getContext: () => null }) };
const scene = new THREE.Scene(), pos = new THREE.Vector3(5, .1, 30);
const edge = { id: 0, c: 3, L: 80, mx: 9, mz: 40, w: 7, pts: [9, 0, 9, 80], cumLen: [0, 80] };
const graph = { edges: [edge], edgeBuckets: new Map([[0, [0]]]) };
const collider = { sidewalkAt: () => .1, kindAt: () => 2 }, st = { pos, mode: 'walk', yaw: 0 };
const g = globalThis.__game = { THREE, scene, st, hour: 12, traffic: { graph }, streamer: { collider } };
const hands = { carry(v) { pose = v; }, async do(name, at, o) { o.touch({ arg: {} }); } };
const loose = g.loose = createLoose({ st, g, coll: collider, hands, find: () => null });
const night = createNightTrash({ THREE }, scene);
globalThis.setInterval = orig;
const curb = scene.userData.curbBags;
const trash = curb.personal = createPlayerTrash(g, curb);
const action = () => { const out = []; trash.near(pos.x, pos.z, out); return out[0]; };
trash.takeOut(() => exits++);
const mesh = loose.load;
assert.ok(mesh && trash.carrying);
assert.equal(pose, 'carry_bag');
trash.takeOut(() => exits++);
assert.equal(exits, 1);
collider.kindAt = () => 1;
await action().run();
assert.equal(loose.load, mesh, 'roadway refused');
collider.kindAt = () => 2;
edge.bridge = true;
assert.equal(dropSpot(g, curb), undefined, 'bridge refused');
edge.bridge = false;
scene.userData.shopLandings = [pos];
assert.equal(dropSpot(g, curb), undefined, 'doorway kept clear');
scene.userData.shopLandings = [];
await action().run();
assert.equal(loose.load, null);
assert.equal(curb.available.get('player'), trash.waiting);
tick();
assert.ok(curb.available.has('player'), 'daytime cleanup preserves the player bag');
await action().run();
assert.equal(loose.load, mesh);
assert.ok(!curb.available.has('player'));
pos.z += 3;
await action().run();
const b = trash.waiting, stale = action();
g.hour = 22; tick();
assert.equal(curb.available.get('player'), b);
assert.ok(b.z > 33);
assert.equal(approach(graph, pos, curb, () => true, []).bag, b);
const m = [36, 2, 0, 0, 8, .05, b.z + 2, 0, 1];
const ag = { kind: 'garbage', slot: 1, active: true, edge, motion: m, spawnN: 1 };
let worker;
const hire = async () => {
  const obj = worker = new THREE.Group();
  return { obj, acts: { start() {}, end() {} }, step() {}, dispose() { obj.removeFromParent(); } };
};
const route = curb.route = createCollection(THREE, scene, curb, hire);
const step = () => route.update({ agents: [ag] }, pos, .05);
// Stay right where a normal pickup would put the worker.
pos.set(b.x + .4, b.y, b.z + .31);
step(); await Promise.resolve();
for (let i = 0; i < 200 && !b.taken; i++) step();
assert.ok(b.taken && !mesh.visible);
assert.ok(worker.position.distanceTo(pos) > .8, 'worker reaches from the unoccupied side');
await stale.run();
assert.equal(loose.load, null);
ag.active = false; step();
assert.ok(mesh.visible && !b.taken, 'interrupted lift restores the original mesh');
ag.active = true;
for (let i = 0; i < 500 && !route.loaded; i++) { step(); await Promise.resolve(); }
assert.equal(route.loaded, 1);
assert.equal(mesh.parent, null);
assert.equal(trash.waiting, null);
g.hour = 23; tick();
assert.ok(!curb.available.has('player'));
// A sanitation shift competes with the NPC crew for the same physical bags.
g.fleet = { currentId: 'truck_1t', isSanitationTruck: true, root: new THREE.Group() };
st.car = { pos: new THREE.Vector3(8, 0, 31), yaw: 0, speed: 0 };
let mission, paid = 0;
const duty = createSanitation({ THREE, scene, st, agents: [] }, {
  me: () => st.mode === 'drive' ? st.car.pos : pos,
  show(m) { mission = m; }, move() {}, say() {},
  done({ base }) { assert.ok(base > 0); paid++; }
});
const advance = () => { duty.step(.5); duty.frame(.05); return mission.acts[0]?.[2]; };
curb.available.set('player', b);
assert.equal(advance(), undefined, 'cannot earn money from own bag');
curb.available.delete('player');
curb.setHomes([[0, 0, 5, .1, 32, 0, 1], [0, 1, 5, .1, 33, 0, 1]]);
tick();
pos.set(5, .1, 32);
st.mode = 'drive';
assert.equal(advance(), undefined);
st.mode = 'walk';
const grab = advance(), first = [...curb.available.values()].find(x => x.z === 32);
assert.ok(curb.take(first));
await grab();
assert.equal(loose.load, null, 'NPC already took this one');
curb.release(first, false); tick();
await advance()();
assert.ok(loose.load && pose === 'carry_bag');
assert.equal(advance(), undefined, 'not at rear');
pos.set(8, 0, 34.6);
const load = advance();
st.car.speed = 2;
await load();
assert.equal(paid, 0);
st.car.speed = 0;
await Promise.all([load(), load()]);
assert.equal(paid, 1);
assert.equal(loose.load, null);
assert.ok(curb.collected.has(first.id));
tick();
assert.ok(!curb.available.has(first.id));
// A disconnected depot candidate and a bridge are closer to the ideal
// distance, but neither can be used as a transfer station.
const road = (x, u, v) => ({ ...edge, u, v, pts: [x, 0, x, 80] });
g.heightAt = () => 0;
collider.extra = [];
collider.kindAt = x => x < 350 ? 1 : 0;
edge.u = 0; edge.v = 1;
graph.edges.push(road(350, 1, 2), road(409, 4, 5), { ...road(408, 1, 3), bridge: true });
graph.nodes = [null, [0, 0, 0, [1, 3]]];
curb.setHomes([32, 33, 34, 35, 36].map(z => [0, 1, 5, .1, z, 0, 1]));
tick();
for (const z of [33, 34]) {
  pos.set(5, .1, z);
  await advance()();
  pos.set(8, 0, 34.6);
  await advance()();
}
assert.equal(paid, 3);
pos.set(5, .1, 35);
assert.equal(advance(), undefined, 'cannot take a fourth bag');
await grab();
assert.equal(loose.load, null);
st.mode = 'drive';
assert.equal(advance(), undefined);
assert.equal(mission.x, 361.5, 'clear lot across the road from the blocked site');
const bay = new THREE.Vector3(mission.x, 0, mission.z);
st.car.pos.copy(bay);
st.car.speed = 3;
assert.equal(advance(), undefined, 'must park');
st.car.speed = 0;
const empty = advance();
assert.ok(scene.getObjectByName('district-waste-intake'));
assert.equal(collider.extra.length, 2);
st.mode = 'walk';
empty(); advance();
st.mode = 'drive';
empty(); advance();
assert.equal(advance(), undefined, 'no second unload while busy');
st.car.speed = 2; advance(); st.car.speed = 0;
assert.equal(advance(), empty, 'moving cancels the unload without losing the cargo');
empty();
for (let i = 0; i < 5; i++) advance();
assert.equal(paid, 3, 'emptying does not pay twice');
assert.ok(mission.name.endsWith('0/3'));
st.car.pos.set(8, 0, 31);
st.mode = 'walk';
await advance()();
assert.ok(!scene.getObjectByName('district-waste-intake'));
assert.equal(collider.extra.length, 0);
pos.set(8, 0, 34.6);
await advance()();
assert.equal(paid, 4, 'can collect and load again on the same shift');
pos.set(5, .1, 36);
await advance()();
assert.ok(loose.load);
duty.stop(); tick();
assert.equal(paid, 4);
assert.equal(curb.held.size, 0);
assert.equal(loose.load, null);
assert.equal(g.fleet.root.children.length, 0);
assert.ok([...curb.available.values()].some(x => x.z === 36), 'shift ended before loading');
// Both passenger seats share the shift's cargo and the same curb registry.
// Seat poses are stubbed. Movement, door, bag ownership and pay are real.
const model = new THREE.Group(), door = new THREE.Group();
model.userData = { sanitation: true, seats: [[.5, .67, 1.3], [-.5, .67, 1.3], [0, .67, 1.3]] };
door.name = 'door-1'; model.add(door); g.fleet.root.add(model);
let disposed = 0;
const recruit = async () => ({
  obj: new THREE.Group(), acts: { start() {}, end() {} },
  step(dt, speed, move, c) { this.obj.userData.sitting = !!c?.sit; },
  dispose() { disposed++; this.obj.removeFromParent(); }
});
const passengerJob = () => createSanitation({ THREE, scene, st, hireCrew: recruit }, {
  me: () => st.car.pos, show(m) { mission = m; }, move() {}, say() {},
  done({ base }) { assert.ok(base > 0); paid++; }
});
const team = passengerJob();
const frame = () => { team.frame(.05); team.step(.05); };
curb.setHomes([[5, 30.1], [12, 31], [12, 33], [11, 35]].map(([x, z]) => [0, 1, x, .1, z, 0, 1]));
tick();
st.mode = 'drive'; st.car.speed = 3;
frame(); await Promise.resolve();
const mates = [1, 2].map(i => model.parent.getObjectByName('sanitation-mate-' + i));
for (let i = 0; i < 35; ++i) frame();
assert.ok(mates.every(a => !a.userData.sitting && a.position.y === .425 && a.position.z < -2.9));
assert.notEqual(mates[0].position.x, mates[1].position.x);
assert.ok(!team.crewOutside);
st.car.speed = 0;
let together = false, opened = false, peak = 0;
for (let i = 0; i < 2100; ++i) {
  frame();
  opened ||= door.rotation.y > 1;
  together ||= mates.every(a => a.position.y < .2 && a.position.z < -3);
  peak = Math.max(peak, curb.held.size);
  if (paid >= 7 && !team.crewOutside) break;
}
assert.ok(together && opened);
assert.equal(peak, 2);
assert.ok(mates.every(a => a.userData.sitting));
assert.equal(door.rotation.y, 0);
assert.equal(curb.held.size, 0);
assert.equal(paid, 7);
assert.ok(mission.name.endsWith('3/3'));
assert.equal(mission.x, bay.x);
team.stop();
assert.equal(disposed, 2);
assert.equal(g.fleet.root.children.length, 1);

curb.setHomes([[0, 1, 11, .1, 31.5, 0, 1]]); tick();
const repeat = passengerJob();
repeat.frame(.05); await Promise.resolve();
let descended = false;
const rearMate = model.parent.getObjectByName('sanitation-mate-1');
for (let i = 0; i < 500; i++) {
  repeat.frame(.05);
  descended ||= repeat.crewOutside && rearMate.position.y < .1;
  if (descended && !repeat.crewOutside) break;
}
assert.ok(descended && !repeat.crewOutside);
assert.equal(rearMate.position.y, .425);
assert.equal(paid, 8);
repeat.stop();
curb.setHomes([[0, 1, 11, .1, 32.5, 0, 1]]); tick();
const cancel = passengerJob();
cancel.frame(.05); await Promise.resolve();
for (let i = 0; i < 220 && !curb.held.size; ++i) cancel.frame(.05);
assert.ok(curb.held.size > 0);
cancel.stop(); tick();
assert.equal(curb.held.size, 0);
assert.equal(disposed, 6);
assert.equal(paid, 8);
assert.equal(door.rotation.y, 0);
assert.equal(g.fleet.root.children.length, 1);
console.log('[PASS] two sanitation passengers, concurrent pickup, shared capacity, boarding and cancellation');
// A real route, the ordinary shift HUD, walking seat and loose-bag handoff.
route.dispose();
g.setMode = mode => { st.mode = mode; };
const partner = passengerJob();
const actionFor = id => {
  partner.step(.5);
  const run = mission.acts.find(a => a[0] === id)?.[2];
  assert.ok(run, id + ' missing on ' + mission.line);
  return run;
};
const climb = () => { for (let i = 0; i < 20; i++) st.seat?.(.05); };
pos.set(8, .05, 27);
m.splice(0, 9, 25, 2, 0, 0, 8, 2.85, 28, 0, 1);
actionFor('join')(); step(); await Promise.resolve(); step();
assert.equal(st.mode, 'walk');
assert.equal(m[5], 0, 'boarding starts at the local ground level');
assert.equal(m[1], 0);
pos.set(8.94, .05, 24.54);
actionFor('board')(); climb();
assert.equal(m[2], 0);
assert.equal(st.seat.doing.do, 'refuse_rail');
m[7] = 1; m[8] = 0; st.seat.late();
assert.ok(Math.abs(pos.x - 5.03) < .001 && Math.abs(pos.z - 27.06) < .001);
m[7] = 0; m[8] = 1; m[1] = 2;
for (let i = 0; i < 65 && m[1]; ++i) { m[6] += .1; step(); st.seat.late(); }
assert.ok(m[2] && !m[1], 'driver stops at the next bag');
actionFor('down')(); climb();
assert.equal(st.seat, null);
pos.set(11, .1, 32.5);
hands.do = async (name, at, options) => {
  st.seat = () => true;
  partner.step(.05);
  options.touch({ arg: {} });
  st.seat = null;
};
await actionFor('pick')();
for (let i = 0; i < 300; i++) step();
assert.ok(loose.load && m[2] && !route.loaded, 'driver waits while player carries');
pos.set(8.94, .05, m[6] - 3.46);
const deliver = actionFor('load');
await Promise.all([deliver(), deliver()]);
assert.equal(route.loaded, 1);
assert.equal(paid, 9);
assert.ok(m[2], 'wait for remount');
actionFor('board')(); climb();
assert.equal(m[2], 0);
actionFor('halt')();
actionFor('down')(); climb();
curb.setHomes([[0, 1, 10, .1, 32.8, 0, 1]]); tick();
pos.set(10, .1, 32.8);
await actionFor('pick')();
ag.spawnN++; step(); partner.step(.5); tick();
assert.equal(curb.held.size, 0);
assert.equal(loose.load, null);
assert.equal(paid, 9);
partner.stop();
console.log('[PASS] player rides and remounts an NPC truck, manual handoff, pay and driver loss');
night.dispose();
assert.equal(scene.children.length, 0);
console.log('[PASS] player bag from front door to curb, retrieval, crew interruption, unloading a full truck and resuming the shift');
