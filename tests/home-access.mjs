import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { interruptVisitors, visitor } from '../public/lib/visitor.js';
import { homeView, homeApproach, homeLanding, familyAhead, homeArrival, homeControls, homeFamilySeats, homeGeometry, homeHit, homeKitchen, homeEffects } from '../public/home/home.js';
import { unpack } from '../public/lib/groceries.js';
import { setPot, setTable } from '../public/home/meal.js';


// Same contract and same walk-in radius as the life action. Never land on
// top of a building after a distant phone jump or follow a car into a lane.
{
  const house = { x: 10, z: 20 }, pl = { cx: 10, cz: 20, out: { x: 10, z: 5 } };
  const p = { x: 26, y: 5.14, z: 20 };
  const st = { mode: 'walk', onGround: true, pos: { ...p }, camYaw: 0, camPitch: .27 };
  const coll = {
    hits: q => q.x > 0 && q.x < 25 && q.z > 10 && q.z < 30,
    inTrafficLane: (x,z) => z > 21,
  };
  const g = { streamer: { collider: coll }, heightAt: () => 5 };
  const foot = homeApproach(st, house);
  st.pos.x = 11;
  const a = homeLanding(g, pl, foot);
  assert.deepEqual([a.x, a.z, a.y], [p.x, p.z, p.y]);
  assert.ok(Math.abs(a.yaw - Math.PI / 2) < .001, 'forward should walk away from the building');
  // Walking back out, the original outward shot puts the camera
  // through the wall. Look down the pavement instead.
  const zoomed = homeApproach({ ...st, pos:p, camDist:7 }, house);
  const alley = homeLanding(g, pl, zoomed);
  assert.ok(Math.cos(alley.yaw) < -.99, 'leave room for the street camera behind the player');
  assert.equal(homeApproach(st, null), null);
  for (const change of [{ mode: 'drive' }, { bike: true }, { onGround: false }, { seat: {} }, { pos: { ...p, x: 41 } }])
    assert.equal(homeApproach({ ...st, ...change }, house), null);
  for (const bad of [null, { ...foot, y: 15 }, { ...foot, z: 23 }, { ...foot, x: 24 }]) {
    const b = homeLanding(g, pl, bad);
    assert.deepEqual([b.x, b.z], [pl.out.x, pl.out.z]);
  }
  const bank = homeLanding({ ...g, heightAt: (x,z) => x > 26.6 ? 2 : 5 }, pl, foot);
  assert.ok(Math.cos(bank.yaw) < -.9, 'a drop on the right is not a first step');
  assert.equal(homeLanding({}, pl, foot), pl.out);
  const old = coll.hits;
  coll.hits = q => old(q) || q.x > 26.6;
  const side = homeLanding(g, pl, foot);
  assert.equal(side.x, p.x);
  assert.ok(Math.cos(side.yaw) < -.9, 'walk up the open alley, neither into new scaffolding nor traffic');
  coll.hits = q => old(q) || q.x > 25;
  assert.equal(homeLanding(g, pl, foot).z, pl.out.z);
  coll.inTrafficLane = (x,z) => z <= 6 && Math.abs(x - pl.out.x) < 1.5;
  const beside = homeLanding(g, pl, foot);
  assert(!coll.inTrafficLane(beside.x, beside.z) && !coll.hits(beside));
}

const catalog = JSON.parse(readFileSync(new URL('../public/data/life-ui.json', import.meta.url)));
const ITEMS = Object.fromEntries(catalog.items.map(row => [row[0], row]));
const { build, fabrics } = homeGeometry(THREE, ITEMS, () => new THREE.MeshBasicMaterial());

// A street prompt can still be cached between opening the home and its first indoor scan.
{
  let room = {}, uses = 0;
  const interact = { current: null, use() { uses++; return true; } };
  const input = homeControls({ interact }, () => room);
  assert(!input.useHere());
  interact.current = { kind: 'taxi' };
  assert(!input.useHere());
  interact.current = { kind: 'home' }; // outside my home or a friend's
  assert(!input.useHere());
  interact.current = { kind: 'home', inRoom: true };
  interact.open = true;
  assert(!input.useHere());
  interact.open = false;
  assert(input.useHere());
  room = null;
  assert(!input.useHere());
  assert.equal(uses, 1);
}

// Use the amount paid, including repeated purchases and a won that
// cannot be divided evenly. A different body or host keeps their food.
{
  const npc = {life:{n:{uuid:'shopper'}}};
  const state = {}, world = 'a', bills = [];
  const G = {manifest:{worldId:world}, life:{state}, npc:()=>npc};
  const home = {x:15,z:-70,type:'studio'};
  const buy = items => unpack(state, world, 'shopper', items);
  const price = catalog.cookCost;
  const kitchen = () => homeKitchen(G, home);
  assert.equal(buy([['다른 물건', 8000]]), false);
  assert.equal(state.groceries, undefined);
  const milk = ['우유 1L', 3001];
  buy([milk, ['두부 한 모', 1500]]);
  const stored = JSON.stringify(state);
  assert.equal(homeKitchen(G, null).quote(price).cost, price);
  npc.life.n.uuid = 'other';
  assert.equal(kitchen().quote(price).cost, price);
  npc.life.n.uuid = 'shopper';
  G.manifest.worldId = 'b';
  assert.equal(kitchen().quote(price).cost, price);
  G.manifest.worldId = world;
  const k = kitchen(), cook = (offer = k.quote(price)) => k.cook(() => true, {}, offer, () => {});
  assert.equal(k.quote(price).cost, price - 600);
  G.ensureQuests = async () => ({addWon:() => false});
  assert.equal(await cook(), 'funds');
  assert.equal(JSON.stringify(state), stored);
  G.ensureQuests = async () => ({addWon:n => bills.push(n)});
  const pending = cook();
  buy([milk]);
  assert.equal(await pending, undefined, 'do not consume a replacement basket');
  assert.deepEqual(bills, []);
  assert.deepEqual(state.groceries.food, [['milk',10,6002],['tofu',1,1500]]);
  for (let i = 0; i < 11; i++) {
    assert.equal((await cook()).paid, true);
    const back = homeKitchen({...G,life:{state:JSON.parse(JSON.stringify(state))}}, home);
    assert.equal(back.ingredient, i === 1 ? 'tofu' : 'milk');
    assert.equal(back.quote(price).cost, 0);
    const ready = k.quote(price);
    assert.equal((await cook(ready)).paid, false);
    k.eat();
    assert.equal(await cook(ready), undefined);
    assert.equal(bills.length, i + 1);
  }
  assert.equal(state.groceries, undefined);
  assert.equal(bills.reduce((a, b) => a - b, 0), 11 * price - 6002 - 1500);
  assert.equal(k.quote(price).cost, price);
  // From an empty pantry, a delivery while at the stove also changes the quote.
  const empty = k.quote(price);
  const before = bills.length;
  const waiting = cook(empty);
  buy([['두부 한 모', 1500]]);
  assert.equal(await waiting, undefined, 'do not charge the full price after a delivery');
  assert.equal(bills.length, before);
  assert.deepEqual(state.groceries.food, [['tofu', 1, 1500]]);
  assert.equal((await cook()).paid, true);
  assert.equal(bills.at(-1), -1500);
  k.eat();
  assert.equal(state.groceries, undefined);
  state.groceries = {world, actor:'shopper', food:[[], null, ['rice',-5,5000], ['rice',100,NaN]]};
  assert.equal(k.quote(price).cost, price);
  buy([['계란 한 판(30구)',8000], ['라면 5개 묶음',4500], ['사과 한 봉지',10000], ['쌀 10kg',35000]]);
  assert.deepEqual(state.groceries.food, [['eggs',15,8000],['noodles',5,4500],['apple',5,10000],['rice',100,35000]]);
}

{
  const use = homeEffects(catalog);
  assert.equal(use.cook[1].hun, undefined);
  assert.equal(use.cook[2], '');
  assert.deepEqual(use.cook.slice(3), catalog.uses.cook.slice(3));
  assert.equal(use.eat[1].hun, catalog.uses.cook[1].hun + catalog.uses.eat[1].hun);
  assert.equal(use.eat[2], 'meal');
  assert.deepEqual(use.eat.slice(3), catalog.uses.eat.slice(3));
  assert.ok(catalog.uses.cook[1].hun > 0 && catalog.uses.cook[2] === 'meal');
}

// The kitchen waits for the owner of this visit. After approval the
// table, not the room object, owns that meal until it has been eaten.
{
  const who = { uuid: 'cook-1' }, npc = { life: { n: who } };
  const G = { st: {}, manifest: { worldId: 'seoul' }, npc: () => npc, life: { state: {} } };
  const home = { x: 32, z: 49, type: 'studio' }, kitchen = homeKitchen(G, home);
  const plates = {}, cost = catalog.cookCost, bills = [], entries = [];
  const serve = (k = kitchen, meal = plates) => k.cook(visitor({ G: () => G }), meal, k.quote(cost), () => entries.push(k.ready()));
  let release;
  G.ensureQuests = () => new Promise(resolve => { release = () => resolve({ addWon: n => bills.push(n) }); });
  const original = G.life.state;
  for (const stop of [
    () => kitchen.cancel(), () => interruptVisitors(G.st),
    () => { npc.life.n = { uuid: 'next' }; },
    () => { G.manifest.worldId = 'other'; },
    () => { G.life.state = {}; }
  ]) {
    const wait = serve();
    assert(kitchen.waiting);
    assert.equal(await serve(), undefined, 'one stove, one outstanding order');
    stop();
    release();
    assert.equal(await wait, undefined);
    assert(!kitchen.ready() && !kitchen.waiting);
    npc.life.n = who;
    G.manifest.worldId = 'seoul';
    G.life.state = original;
  }
  G.ensureQuests = async () => ({ addWon: () => false });
  assert.equal(await serve(), 'funds');
  G.ensureQuests = async () => null;
  assert.equal(await serve(), 'wallet');
  G.ensureQuests = async () => ({ addWon: n => bills.push(n) });
  assert.equal(await serve(kitchen, null), 'plates');
  assert.deepEqual(bills, []);
  assert.deepEqual(entries, []);
  assert(!kitchen.ready());
  assert.deepEqual(await serve(), { dishes: plates, paid: true });
  assert.deepEqual(entries, [true], 'the meal is present when the activity is saved');
  G.life.state = JSON.parse(JSON.stringify(G.life.state));
  const back = homeKitchen(G, { ...home });
  assert(back.ready());
  assert.deepEqual(await serve(back), { dishes: plates, paid: false });
  assert.deepEqual(bills, [-cost]);
  assert.deepEqual(entries, [true]);
  npc.life.n = { uuid: 'next' };
  assert(!back.ready() && !homeKitchen(G, home).ready());
  npc.life.n = who;
  G.manifest.worldId = 'other';
  assert(!back.ready() && !homeKitchen(G, home).ready());
  G.manifest.worldId = 'seoul';
  for (const spot of [null, { ...home, x: 31 }, { ...home, type: 'villa' }]) {
    const elsewhere = homeKitchen(G, spot);
    assert(!elsewhere.ready());
    elsewhere.eat();
    assert(back.ready());
  }
  const day = G.life.state.homeMeal.day;
  G.life.state.homeMeal.day = '2000-01-02';
  assert(!back.ready() && back.stale());
  G.life.state.homeMeal.day = day;
  assert(!back.stale());
  back.eat();
  assert(!homeKitchen(G, home).ready());
}

// Only relatives at the table when the meal finishes share it. Their
// citizen objects and the room may both be rebuilt between visits.
{
  const player = { uuid: 'player' }, home = { x: 6, z: 11, type: 'apt' };
  const kin = uuid => ({ uuid, fam: { of: player.uuid } });
  let writes = 0;
  const G = { manifest: { worldId: 'seoul' }, npc: { life: { n: player } },
    life: { state: {}, save: () => writes++ }, ensureQuests: async () => ({ addWon: () => true }) };
  const kitchen = () => homeKitchen(G, home);
  const dine = async (k, guests, h) => {
    await k.cook(() => true, {}, 3000, () => {});
    k.eat(guests, h);
    assert(!k.ready());
  };
  const solo = kitchen();
  G.npc.life.mealDue = 1;
  await solo.cook(() => true, {}, 3000, () => {});
  assert.equal(G.npc.life.mealDue, 1, 'cooking leaves the missed meal outstanding');
  assert.equal(G.npc.life.ate, undefined);
  solo.eat([], 8.5);
  assert.equal(G.npc.life.ate, 8.5, 'an actual meal counts on the next time skip');
  assert.equal(G.npc.life.mealDue, 0);
  const first = kitchen();
  const parent = kin('parent'), child = kin('child'), other = { uuid: 'else', fam: { of: 'elsewhere' } };
  await dine(first, [parent, other], 12);
  assert.equal(first.ateAt(parent), 12);
  assert.equal(first.ateAt(child), undefined);
  assert.equal(first.ateAt(kin('else')), undefined);
  first.eat([child], 13);
  assert.equal(G.npc.life.ate, 12, 'an empty table cannot postpone the next meal');
  assert.equal(first.ateAt(child), undefined, 'there was no second meal');
  G.life.state = JSON.parse(JSON.stringify(G.life.state));
  assert.equal(first.ateAt(parent), undefined);
  const back = kitchen();
  assert.equal(back.ateAt(kin('parent')), 12);
  assert(!back.thank(parent, 11.95));
  assert(!back.thank(child, 12.2));
  assert(back.thank(kin('parent'), 12.2));
  G.life.state = JSON.parse(JSON.stringify(G.life.state));
  assert(!kitchen().thank(parent, 12.3), 'the reaction is not replayed on load');
  assert.equal(writes, 1);
  await dine(kitchen(), [child], 18);
  assert.equal(kitchen().ateAt(kin('parent')), 12, 'the earlier meal is still remembered');
  assert(!kitchen().thank(child, 18.75));
  assert.equal(homeKitchen(G, { ...home, x: 7 }).ateAt(child), undefined);
  G.npc.life.n = { uuid: 'other' };
  assert.equal(kitchen().ateAt(child), undefined);
  G.npc.life.n = player;
  G.manifest.worldId = 'other';
  assert.equal(kitchen().ateAt(child), undefined);
  G.manifest.worldId = 'seoul';
  await dine(kitchen(), [parent, child], 19);
  assert(kitchen().thank(parent, 19.1));
  assert(kitchen().thank(child, 19.1));
  assert.equal(writes, 3);
  G.life.state.homeTable.day = '2000-01-02';
  assert.equal(kitchen().ateAt(parent), undefined);
  assert(!kitchen().thank(child, 19.2));
}

// Movement pressed before picking a nap is not a new request to get up.
// Releasing, walking again, or cancelling the activity must still work immediately.
for (const stick of [false, true]) {
  const c = { act: null };
  let room = c, axis = [0, 0];
  const keys = new Set(), input = homeControls({ keys, mobile: { axes: () => axis } }, () => room);
  const hold = on => { if (stick) axis = [0, on ? -1 : 0]; else if (on) keys.add('KeyW'); else keys.delete('KeyW'); };
  const step = () => input.interrupts(c.act, input.moving(axis));
  assert(input.valid(c));
  hold(true);
  const nap = c.act = { k: 'nap' };
  input.picked(nap);
  assert(!step() && !step(), 'held movement cancels the nap');
  assert(!input.valid(c) && input.valid(c, nap));
  hold(false);
  assert(!step());
  hold(true);
  assert(step(), 'fresh movement should end the nap');
  input.picked(nap);
  c.act = null;
  assert(input.moving(axis) && input.valid(c), 'manual cancellation swallowed walking');
  c.act = { k: 'sleep', lock: 1 };
  assert(!step() && !input.valid(c, nap), 'old stop prompt interrupts a different action');
  room = null;
  assert(!input.valid(c, c.act), 'stop after leaving the room');
  c.act = null;
  assert(!input.valid(c), 'bed prompt after leaving the room');
  room = { act: null };
  assert(!input.valid(c) && input.valid(room), 'old bed prompt after entering again');
}

function cookDinner(built) {
  const room = { built, scene:new THREE.Scene(), O:new THREE.Vector3(21,2,-14) };
  const at = built.spots.find(s => s.id === 'stove').at;
  const pot = setPot(THREE, room, at);
  const mesh = room.scene.getObjectByName('home-stew');
  assert.ok(mesh?.isInstancedMesh && room.scene.children.length === 1);
  const ring = built.burners.find(r => r.x === pot.steam[0] && r.z === pot.steam[2]);
  assert.ok(ring && Math.abs(mesh.position.y - room.O.y - ring.y - .002) < .0001);
  const { hand, handle } = pot.pose.at;
  const grip = handle.clone();
  const centre = mesh.position.clone();
  const start = hand.clone(), m = new THREE.Matrix4();
  for (const t of [.1, .5, 1, 3, 5.9]) {
    pot.step(t);
    assert.ok(grip.equals(handle));
    assert.ok(hand.distanceTo(start) > .001);
    const a = hand.clone().sub(centre), b = grip.clone().sub(centre);
    assert.ok(a.y > .19 && a.y < .23 && b.y > .06 && b.y < .09);
    mesh.getMatrixAt(mesh.count - 1, m);
    const shaft = new THREE.Vector3(0,1,0).transformDirection(m);
    const from = new THREE.Vector3().setFromMatrixPosition(m);
    const line = hand.clone().sub(centre).applyAxisAngle(new THREE.Vector3(0,1,0),-at.yaw).sub(from);
    assert.ok(line.cross(shaft).length() < .0001, 'the spoon must pass through the hand');
  }
  pot.clear();
  assert.equal(room.scene.children.length, 0);
}

function sharedDinner(built) {
  const { x, z } = built.entry;
  const room = { built, lx:x, lz:z, fam:[], scene:new THREE.Scene(), O:new THREE.Vector3() };
  const first = homeArrival(room);
  assert.ok(!homeHit(built, first.x, first.z, .2));
  assert.ok(Math.hypot(x - first.x, z - first.z) > .6, 'give the player at the front door space');
  room.fam.push({ ...first, mode:'walk', q:{}, goal:{pts:[[x,z]]} });
  const second = homeArrival(room);
  assert.ok(Math.hypot(second.x - first.x, second.z - first.z) > .6, 'arrivals keep a step apart');
  const chairs = built.spots.filter(sp => /^chair/.test(sp.id));
  for (const {seat} of chairs) {
    assert.ok(Math.abs(seat.bodyZ + .07 * Math.cos(seat.yaw) - seat.z) < 1e-6);
    assert.ok(Math.abs(seat.bodyZ - built.table.z) >= .53, 'leave room for facing diners');
  }
  const relative = room.fam[0];
  relative.x = x; relative.z = z + .5;
  assert.ok(familyAhead(room, 0, 1), 'yield in a shared passage');
  assert.ok(!familyAhead(room, 0, -1), 'can walk away');
  relative.mode = 'sit';
  assert.ok(!familyAhead(room, 0, 1), 'a seated diner cannot block the walk');
  room.fam = [];
  const table = setTable(THREE, room), m = table.mesh;
  assert.equal(m, room.scene.getObjectByName('home-meal'), 'the food is actually in the room');
  assert.equal(room.scene.children.length, 1);
  assert.ok(m.isInstancedMesh && !m.material.map && !m.castShadow);
  const single = m.count;
  for (const seat of chairs.slice(1)) {
    const count = m.count;
    room.fam.push({goal:{sp:seat}});
    table.arrange();
    assert.ok(m.count > count, 'lay a place for someone coming to the table');
    const walking = m.count;
    room.fam[room.fam.length - 1] = {seat};
    table.arrange();
    assert.equal(m.count, walking, 'sitting down does not duplicate a setting');
  }
  assert.equal(m.count, m.instanceMatrix.count);
  assert.ok(m.geometry.index.count / 3 * m.count <= 5000);
  const box = new THREE.Box3().setFromObject(m);
  assert.ok(Math.abs(box.min.y - built.table.h) < 1e-5);
  assert.ok(box.max.y < built.table.h + .1 && box.max.y > built.table.h + .06);
  const width = chairs.length === 4 ? 1.3 : .7;
  assert.ok(box.min.x >= built.table.x - width/2 && box.max.x <= built.table.x + width/2);
  assert.ok(box.min.z >= built.table.z - .35 && box.max.z <= built.table.z + .35);
  // One mesh throughout. Both people lift their own spoon, including a
  // smaller player facing the other way. The two handles return on cancel.
  const rest = m.instanceMatrix.array.slice();
  assert.equal(table.pose, null);
  for (const f of room.fam) f.q = {};
  room.act = { fx:'eat' };
  table.arrange(chairs[0]);
  const pose = table.pose, spoon = room.fam[0].q.spoon;
  assert.equal(pose.do, 'spoon');
  assert.ok(pose.arg.home && spoon.home);
  assert.equal(spoon.tableY, room.O.y + room.built.table.h);
  assert.equal(pose.tableYaw, chairs[0].seat.yaw);
  assert.equal(pose.sit, chairs[0].seat.h);
  assert.ok(pose.arg.index !== spoon.index);
  table.bite(1);
  assert.ok(pose.arg.lift > spoon.lift && spoon.lift > 0);
  table.bite(2.25);
  assert.ok(pose.arg.lift === 1 && spoon.lift === 1);
  const tip = s => {
    const matrix = new THREE.Matrix4();
    m.getMatrixAt(s.index + 1, matrix);
    return new THREE.Vector3().setFromMatrixPosition(matrix).add(m.position);
  };
  const hand = new THREE.Vector3(1,1.2,2);
  spoon.place(hand, new THREE.Vector3(-1,0,0));
  assert.ok(tip(spoon).distanceTo(new THREE.Vector3(.865,1.2,2)) < 1e-6);
  const host = new THREE.Group(), body = new THREE.Group();
  host.position.set(-1,0,.4);
  host.rotation.y = Math.PI;
  body.scale.setScalar(.8);
  pose.arg.grip = [.1,1.3,.2];
  pose.arg.axis = [0,0,1];
  pose.placeSpoon(host,body);
  assert.ok(tip(pose.arg).distanceTo(new THREE.Vector3(-1.08,1.04,.105)) < 1e-6);
  assert.equal(m.count, m.instanceMatrix.count);
  assert.equal(room.scene.children.length, 1);
  table.bite(4.5);
  assert.ok(pose.arg.lift === 0 && spoon.lift === 0);
  room.act = null;
  table.arrange();
  assert.deepEqual(m.instanceMatrix.array, rest);
  assert.equal(table.pose, null);
  assert.ok(room.fam.every(f => f.q.spoon === null));
  for (const f of room.fam) f.leaving = true;
  table.arrange(chairs[1]);
  assert.equal(m.count, single);
  let freed = 0;
  for (const resource of [m, m.geometry, m.material]) resource.addEventListener('dispose', () => freed++);
  table.clear();
  const meals = new Set();
  for (const ingredient of ['milk', 'apple', 'eggs', 'tofu', 'rice', 'noodles', undefined]) {
    const dish = setTable(THREE, { ...room, kitchen: {ingredient} });
    assert.equal(dish.mesh.count, single);
    meals.add(dish.mesh.instanceColor.array.slice(0, 63).join());
    dish.clear();
  }
  assert.equal(meals.size, 7, 'the shared side dish should show the ingredient used');
  assert.equal(table.pose, null);
  assert.equal(freed, 3);
  assert.equal(room.scene.children.length, 0);
}

// Traverse the same collision boxes as keyboard and touch controls, starting at the actual spawn.
// One stride along each bed, then stand still for five more proximity scans.
function checkBedside(home, type) {
  const [lx, lz, dx, dz] = type === 'studio' ? [.6, 2.1, 0, -1] :
    type === 'apt84' ? [4.6, 3.08, -1, 0] : [-1.55, .7, -1, 0];
  const c = { built: home, act: null, lx, lz }, input = homeControls({}, () => c);
  const bed = home.spots.find(s => s.id === 'bed');
  for (let i = 0; i < 9; i++) {
    if (i > 0 && i <= 3) {
      for (let j = 0; j < 9; j++) {
        const x = c.lx + dx * 1.9 / 60, z = c.lz + dz * 1.9 / 60;
        if (!homeHit(home, x, z)) { c.lx = x; c.lz = z; }
      }
    }
    assert.equal(input.nearby(c)?.sp, bed, type + ' lost sleep on scan ' + i);
  }
  assert(Math.hypot(c.lx - bed.x, c.lz - bed.z) > bed.r, type + ' left the old radius');
  assert(input.canUse(c, bed), type);
  const guest = { x: c.lx + .15, z: c.lz };
  c.fam = [guest];
  assert.equal(input.nearby(c)?.sp.fam, guest, 'keep a conversation at the bedside');
  assert(!input.canUse(c, bed), 'old tap must not override the conversation');
  c.fam = [];
  for (const sp of home.spots.filter(s => s.lie)) {
    assert(home.solid.includes(sp.mattress));
    const [x0, z0, x1, z1] = sp.mattress;
    assert(x0 <= sp.lie.x && sp.lie.x <= x1 && z0 <= sp.lie.z && sp.lie.z <= z1);
  }
  const here = (x, z) => { c.lx = x; c.lz = z; return input.nearby(c)?.sp; };
  if (type === 'apt59' || type === 'villa') {
    assert.equal(here(-1.82, .56), bed);
    const partition = [-2.2, .3, -2.08, .9];
    c.built = { ...home, walls: [...home.walls, partition] };
    assert(!homeHit(c.built, c.lx, c.lz));
    assert(!input.canUse(c, bed), 'reach through a wall');
    c.built = home;
    assert.equal(here(-3.2, .05)?.id, 'wardrobe');
  }
  if (type === 'apt84') {
    assert.notEqual(here(5.57, 3.6), bed, 'reach through the nightstand');
    const wardrobe = here(3.6, 1.26);
    assert.equal(wardrobe?.id, 'wardrobe');
    assert(input.canUse(c, wardrobe));
    // Six frames of walking at 60 Hz, before the next 150 ms scan.
    for (let i = 0; i < 6; i++) {
      c.lz -= 1.9 / 60;
      assert(!homeHit(home, c.lx, c.lz));
    }
    assert.equal(input.nearby(c)?.sp, bed);
    assert(!input.canUse(c, wardrobe), 'do not open the old wardrobe at the bedside');
    assert(input.canUse(c, bed));
  }
  here(home.entry.x, home.entry.z);
  assert(!input.canUse(c, bed), 'old bed action fired at the front door');
}

function reachable(home) {
  const { x, z } = home.entry;
  assert(!homeHit(home, x, z));
  const seen = new Set([0]), queue = [[0, 0]], remaining = new Set(home.spots);
  const c = { built: home, act: null }, input = homeControls({}, () => c);
  for (const [i, j] of queue) {
    c.lx = x + i / 20;
    c.lz = z + j / 20;
    remaining.delete(input.nearby(c)?.sp);
    if (!remaining.size) break;
    for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      const key = u * 1024 + v;
      if (seen.has(key)) continue;
      seen.add(key);
      if (!homeHit(home, x + u / 20, z + v / 20)) queue.push([u, v]);
    }
  }
  return [...remaining].map(s => s.id);
}

function checkView(built, type) {
  const { x, z } = built.entry;
  for (const aspect of [390 / 664, 16 / 9]) {
    const c = { built, O:new THREE.Vector3(-2804, 51, 98) };
    const back = new THREE.Vector3(0, Math.sin(.3), -Math.cos(.3));
    const at = (x, z) => new THREE.Vector3(x, 1.45, z).add(c.O);
    const see = () => homeView(c, at(x, z), back, 2.2, aspect, 1/60, true);
    const d = see();
    assert(d >= 0 && d < 1, type + ' front door');
    assert(c.atEye, type + ' player blocks the room at ' + aspect + ', ' + d);
    back.z *= -1;
    const open = see();
    assert(open >= d && open < d + .4, 'no jump on turning away from wall');
    for (let i = 0; i < 50; i++) see();
    assert(!c.atEye, type + ' still hidden after facing the wall');
    back.z *= -1;
    assert.equal(see(), d, 'retract before hitting the wall');
    assert(c.atEye);
    const toDoor = at(x, z).addScaledVector(back, d);
    assert(toDoor.y <= c.O.y + 2, 'under the door frame');
    assert.equal(homeView(c, at(x, z), back, 2.8, aspect, 1/60, false), d);
    assert(!c.atEye, 'the close-up does not carry over to an activity');
    // Leaning right up to the wall cannot put the camera beyond it.
    const pivot = at(x, built.ext[2] + .25);
    const squeezed = homeView(c, pivot, back, 2.2, aspect, 1/60, true);
    const eye = pivot.addScaledVector(back, squeezed).sub(c.O);
    assert(eye.z > built.ext[2] + .14 && eye.y < 2.01);
  }
}

{
  // Walking along a wall with alternating footfalls should not flash
  // the body on and off at the edge of the close-up.
  const c = { built:{ext:[-2, 2, -2, 2], walls:[[.5, 0, .65, 2]]}, O:new THREE.Vector3() };
  const view = x => homeView(c, new THREE.Vector3(x, 1.55, 1), new THREE.Vector3(1, 0, 0), 2, 1, .05, true);
  view(0);
  for (let i = 0; i < 30; i++) { view(i%2 ? -.48 : -.52); assert(c.atEye); }
  for (let i = 0; i < 20; i++) view(-1);
  assert(!c.atEye);
  for (let i = 0; i < 30; i++) { view(i%2 ? -.53 : -.57); assert(!c.atEye); }
  assert(Math.abs(view(0) - .34) < 1e-6);
  assert(c.atEye);
}

function checkOpening(home, x, z, dx, dz, length = 0.6) {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 1, z), new THREE.Vector3(dx, 0, dz), 0, length);
  const hits = ray.intersectObject(home.group);
  assert.deepEqual(hits.map(h => h.object.name), [], 'Geometry obstructs doorway');
}

// Same viewpoints, materials and buffers as the home renderer. A working
// interaction alone cannot detect a bookshelf sealed behind a solid front.
function checkFurniture(home, type, full) {
  const ray = new THREE.Raycaster();
  function first(x, y, z, dx, dy, dz) {
    ray.ray.origin.set(x, y, z); ray.ray.direction.set(dx, dy, dz); ray.far = 1;
    return ray.intersectObject(home.group)[0];
  }

  const large = type === 'apt84', single = type === 'studio';
  const shelf = home.spots.find(s => s.id === 'shelf');
  if (single) assert(home.group.getObjectByName('home-wall'), 'Studio must use the wallpaper selection');
  for (let row = 0; row < (single ? 1 : large ? 5 : 4); row++) {
    let visible = 0;
    for (let j = -6; j <= 6; j++) {
      const u = j * 0.047, y = 0.15 + row * (large ? 0.388 : 0.435);
      const hit = single ? first(-1.2, 1.84, 2.4 + u, -1, 0, 0)
        : large ? first(shelf.x + u, y, shelf.z, 0, 0, -1) : first(shelf.x, y, shelf.z + u, 1, 0, 0);
      if (hit?.object.name === 'home-paint') visible++;
    }
    assert(visible >= 6, `${type} book spines are hidden on shelf ${row + 1}`);
  }
  const chair = home.spots.find(s => s.id === 'desk').seat;
  const stand = first(chair.x, 0.84, chair.z, Math.sin(chair.yaw), 0, Math.cos(chair.yaw));
  assert.equal(stand?.object.name, 'home-black', `${type} monitor is floating`);
  const [x, z] = single ? [-1.62, -1.25] : large ? [1, -4.19] : [1.5, -2.8];
  const sink = first(x + 0.095, 0.98, z, 0, -1, 0);
  assert(sink?.object.name === 'home-steel' && sink.point.y < 0.78 && sink.point.y > 0.64, `${type} counter closes the sink`);

  checkBuffers(home, type, full);
}

function checkBuffers(home, type, full) {
  let triangles = 0, bytes = 0;
  for (const { geometry: g } of home.group.children) {
    assert(g.index?.array.every(i => i < g.attributes.position.count), 'Invalid shared furniture vertex');
    triangles += g.index.count / 3; bytes += g.index.array.byteLength;
    for (const a of Object.values(g.attributes)) {
      assert(a.array.every(Number.isFinite));
      bytes += a.array.byteLength;
    }
  }
  // Previous triangle, draw and unindexed attribute counts for these fixtures.
  const [empty, stocked, defaultCalls, fullCalls] = { studio: [30520, 33480, 34, 37], villa: [72026, 75574, 42, 44], apt59: [83942, 87490, 44, 45], apt84: [123670, 138644, 44, 45] }[type];
  const budget = full ? stocked : empty;
  assert(triangles <= budget && bytes <= budget * 3 * 44 / 2, `${type} geometry exceeds its budget`);
  assert(home.group.children.length <= (full ? fullCalls : defaultCalls));
}

// Use the production GLB decoder, including the two differently tinted beds
// which share an atlas and a single draw. No fetch, timers or DOM needed.
const packs = {}, requests = [];
const library = {
  assetUrl: path => new URL('../public/' + path, import.meta.url),
  async loadGlbGeometries(url) {
    const bytes = readFileSync(url);
    const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    const dining = url.pathname.endsWith('-dining.glb');
    if (dining) assert.deepEqual(doc.meshes.map(m => m.name).sort(), ['chair', 'couple', 'family']);
    else assert.equal(doc.meshes.length, 1);
    for (const m of doc.meshes) {
      assert.equal(m.primitives.length, 1);
      const { attributes: a, indices } = m.primitives[0], acc = doc.accessors;
      assert.equal(acc[indices].componentType, 5123);
      assert.equal(acc[a.COLOR_0].componentType, 5121);
      assert(acc[a.COLOR_0].normalized && acc[a.COLOR_0].type === 'VEC4');
    }
    const kit = parseGlbGeometries(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
    Object.assign(packs, kit);
    requests.push(bytes.length);
    return kit;
  },
  mergeGeometries,
};

// A late table must replace (not overlay) the provisional set. Both sets
// need the same support under every seat and beneath serveMeal's dishes.
function checkDining(home, type, loaded) {
  const models = home.group.children.filter(o => o.name === 'home-dining');
  assert.equal(models.length, 1);
  const seats = home.spots.filter(s => s.id.startsWith('chair')).map(s => s.seat);
  const small = type === 'studio' || type === 'villa';
  assert.equal(seats.length, small ? 2 : 4);
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  function support(x, z, y) {
    ray.ray.origin.set(x, 1.05, z);
    const top = ray.intersectObject(models[0])[0]?.point.y;
    assert(Math.abs(top - y) < .002, type + ' dining height ' + top + ' at ' + x + ', ' + z);
  }
  for (const { x, z, yaw, h } of seats) {
    support(x, z, h);
    support(x, z - Math.cos(yaw) * .19, .865);
  }
  for (const u of [-.15, 0, .16, .18]) support(home.table.x + u, home.table.z - .22, home.table.h);
  const geo = models[0].geometry;
  if (loaded) {
    const table = small ? packs.couple : packs.family;
    assert.equal(geo.index.count, table.index.count + packs.chair.index.count * seats.length);
  }
  return geo;
}

async function checkFurnishings(home, type, full) {
  const provisional = checkDining(home, type, false);
  const duvet = home.group.getObjectByName('home-duvet'), fallback = duvet.geometry;
  if (type === 'studio' && !full) {
    assert.equal(fabrics(type, {}), undefined);
    await fabrics(type, { ...library, async loadGlbGeometries() { throw new Error('offline'); } })(() => home);
    await fabrics(type, { ...library, loadGlbGeometries: async () => ({ chair: {} }) })(() => home);
    await fabrics(type, library)(() => null); // player already outside
    assert.equal(home.group.getObjectByName('home-dining').geometry, provisional);
    assert.equal(duvet.geometry, fallback);
  }
  const count = home.group.children.length;
  await fabrics(type, library)(() => home);
  assert.equal(home.group.children.length, count);
  assert.notEqual(duvet.geometry, fallback);
  assert.notEqual(checkDining(home, type, true), provisional);
  assert.equal(requests.length, type === 'studio' ? 2 : 3);
  const n = packs.duvet.attributes.position.count, single = type === 'studio';
  assert.equal(duvet.geometry.attributes.position.count, n * (single ? 1 : 2));
  const color = duvet.geometry.attributes.color.array;
  assert(full ? color[0] > color[2] : color[0] < color[2], 'Double bed purchase tint lost');
  if (!single && full) assert(color[n * 3] < color[n * 3 + 2], 'Second bed should stay blue');

  const ray = new THREE.Raycaster();
  for (const spot of home.spots) {
    const sofa = spot.id.startsWith('sofa');
    if (!sofa && !spot.lie) continue;
    const { x, z, h } = sofa ? spot.seat : spot.lie;
    ray.ray.origin.set(x, 1, z); ray.ray.direction.set(0, -1, 0);
    const hit = ray.intersectObject(sofa ? home.group.getObjectByName('home-cushion') : duvet)[0];
    assert(hit && Math.abs(hit.point.y - h) <= 0.012, type + '/' + spot.id);
  }
  checkBuffers(home, type, full);
}


for (const type of ['studio', 'villa', 'apt59', 'apt84']) {
  for (const items of [[], Object.keys(ITEMS)]) {
    const home = build({ type, items });
    checkView(home, type);
    // family.js places at most three guests. Keep all three real seats even in a
    // studio and never offer the mattress to a guest looking for a seat later.
    const seats = homeFamilySeats(home), bed = home.spots.find(s => s.id === 'bed');
    assert.equal(new Set(seats.slice(0, 3).map(s => s.seat.x + ',' + s.seat.z)).size, 3, type + ' missing family seats');
    assert(seats.every(s => !s.lie && Math.hypot(s.seat.x - bed.x, s.seat.z - bed.z) > bed.r), type + ' family blocks bed');
    checkBedside(home, type);
    cookDinner(home);
    sharedDinner(home);
    checkFurniture(home, type, !!items.length);
    await checkFurnishings(home, type, !!items.length);
    assert.deepEqual(reachable(home), [], `${type} with ${items.length} items has unreachable interactions`);
    if (type === 'apt84' || type === 'apt59') checkOpening(home, 1.85, 2.8, 0, 1, 0.58);
    if (type === 'studio') checkOpening(home, -0.8, -2.1, 1, 0);
    else if (type === 'apt84') {
      checkOpening(home, -3.4, -1.7, 0, -1);
      checkOpening(home, -2.6, -1.2, 0, 1);
      checkOpening(home, 2.3, -1.24, 1, 0);
      checkOpening(home, 2.3, 0, 1, 0);
    } else {
      // Keep the prompt through the last step into the bedside, even off-centre.
      const bed = home.spots.find(s => s.id === 'bed');
      for (const z of [0.95, 1.25, 1.55]) {
        let x = -1.44;
        assert(!homeHit(home, x, z));
        while (x > -2.6 && !homeHit(home, x - 0.01, z)) {
          x -= 0.01;
          assert(Math.hypot(x - bed.x, z - bed.z) < bed.r, type + ' lost bed prompt at ' + x + ', ' + z);
        }
      }
      checkOpening(home, -1.9, -1.6, -1, 0);
      checkOpening(home, -1.55, -1.2, 0, 1);
      const wall = type === 'villa' ? 1.8 : 2.6;
      checkOpening(home, wall - 0.4, 0, 1, 0, 1.45);
      for (let i = -8; i <= 16; i++) assert(!homeHit(home, wall + i / 20, 0, 0.4));
      for (let i = 0; i <= 48; i++) assert(!homeHit(home, wall + 0.7, i / 20, 0.4));
    }
  }
}
assert(requests.reduce((sum, n) => sum + n, 0) < 400000);
console.log('[PASS] Home access, 4 floor plans with default and full furnishings');
