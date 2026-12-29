// Drive with the actual fleet, collision posts, interaction scan and payment.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createCityInteract } from '../public/interact/city-interact.js';
import { siteJob, beginSite } from '../public/nature/index.js';
import * as points from '../public/grounds/points/theme.js';
import { evDirection, evNearest, groundEv, groundStations } from '../public/lib/ev-charge.js';

const dir = new URL('../public/', import.meta.url);
const read = path => readFileSync(new URL(path, dir));
const storage = new Map(), messages = [];
const ctx = new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] ?? (() => {}) });
function element() {
  return {
    style: {}, dataset: {}, children: [], getContext: () => ctx,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener() {}, setAttribute() {}, appendChild(e) { e.parentNode = this; this.children.push(e); },
    append(...items) { for (const item of items) this.appendChild(item); }, remove() {}, querySelector: element,
  };
}
Object.assign(globalThis, {
  document: { baseURI: dir.href, head: element(), body: element(), createElement: element, getElementById: () => null, addEventListener() {} },
  fetch: async path => new Response(read(String(path).replace('fleet-core', 'fleet-pack'))),
  window: globalThis, location: { search: '' }, addEventListener() {}, dispatchEvent() {}, innerWidth: 360, innerHeight: 740,
  localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) },
});
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
const { setPlateFinish } = await import('../src/fleet/exterior.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
setPlateFinish(JSON.parse(read('data/streamer-shaders.json')).plate);

const scene = new THREE.Scene(), built = new Map(), drawn = new Map();
scene.userData.nature = { built };
const coll = new ChunkCollider(), visit = new AbortController();
const env = { H: () => 0, signal: visit.signal, shown: new Set(), free: () => true };
const refresh = () => { for (const show of env.shown) show(built, drawn); };
const site = { k: 'test', kind: 'charger', x: 0, z: 0, deep: 6.4, wide: 10.4, high: 1.8, yaw: 0, look: 2 };
const id = 'points:' + site.k;
const st = { mode: 'drive', pos: new THREE.Vector3(), yaw: 0, car: { pos: new THREE.Vector3(), yaw: 0 } };
const G = globalThis.__game = { scene, hour: 14, weekday: 3, st };
const near = (x = 1.3, z = .8, y = 0) => groundEv(G, x, z, 12, y);
function finish(job) {
  beginSite(job, env);
  for (const _ of job.gen) {}
  const { coll: posts, far } = job.out;
  built.set(id, { coll: posts, far: far.done() });
  return posts;
}

env.free = () => false;
assert.equal(finish(siteJob(points, site, id)).length, 0);
assert.equal(env.shown.size, 0);
env.free = () => true;
const pending = siteJob(points, site, id);
beginSite(pending, env);
pending.gen.next();
assert.equal(near(), null);
const posts = finish(pending);
coll.extra.push(...posts);
refresh();
assert.equal(near(), null, 'no room in rendered mesh');
drawn.set(id, built.get(id).far); refresh();
assert.equal(posts.length, 4);
for (const x of [-3.9, -1.3, 1.3, 3.9]) {
  assert.ok(coll.hits({ x, z: -2.85 }, .3));
  assert.ok(!coll.hits({ x, z: .8 }, .95));
  assert.ok(near(x).d < 1e-6);
}
assert.equal(near(1.3, .8, 8), null, 'above on a bridge');
assert.equal(groundEv(G, 1.3, .8, -1), null);
assert.equal(near(1.3, 12.8), null);
assert.ok(near(1.3, 12.79));
assert.equal(evNearest(G, 1.3, .8, 12).estimated, true);
G.fuelStationsOsm = { direction: () => ({ d: 42, x: 20, z: 20 }) };
assert.ok(evDirection(G, 1.3, .8).pad);
scene.userData.restLots = new Map([[0, { survey: true, evAt: [1.3, 2, 4] }]]);
assert.ok(evDirection(G, 1.3, 2).rest);

const fleet = createFleetManager({ scene, st, coll, heightAt: env.H, clampWorld() {} });
fleet.selectVehicle('suv_ev', true);
const velVec = new THREE.Vector3(), car = st.car;
const tick = (keys = new Set()) => fleet.update(1 / 60, keys, velVec);
tick();
car.pos.set(1.3, 0, 18);
car.yaw = 0; car.batt = 25;
let won = 100000;
const wallet = { stats: () => ({ won }), addWon: n => { won += n; } };
const person = new THREE.Group();
const g = {
  st, scene, coll, THREE, velVec, streamer: {}, keys: new Set(), camera: new THREE.PerspectiveCamera(), getPerson: () => person,
  heightAt: env.H, npc: () => null, traffic: () => null, toXZ: () => [1e5, 1e5], toLL: () => [36, 128],
  avatar: () => null, toast: m => messages.push(m), quests: async () => wallet,
};
const city = await createCityInteract(g);
const scan = () => { city.update(.2); return city.current; };
assert.notEqual(scan()?.kind, 'ev');
const drive = new Set(['KeyW']), brake = new Set(['Space']);
for (let i = 0; i < 240 && car.pos.z > 8; i++) tick(drive);
for (let i = 0; i < 120 && car.speed; i++) tick(brake);
assert.ok(car.pos.z < 10 && car.pos.z > -1 && car.batt < 25, JSON.stringify([car.pos, car.batt]));
assert.equal(car.speed, 0);
assert.equal(scan().kind, 'ev');
assert.match(city.current.label, /100/, 'existing rest area wins');
G.fuelStationsOsm.evNear = () => ({ x: 2, z: 0, d: 2, bays: 2 });
assert.equal(scan().x, 2, 'existing roadside source still comes first');
delete G.fuelStationsOsm.evNear;
scene.userData.restLots.clear();
assert.match(scan().label, /50/);
const before = car.batt, price = Math.round((car.cap * .8 - before) * 324.4 / 10) * 10;
const first = city.run(city.current), double = city.run(city.current);
assert.equal(await first, true);
assert.equal(await double, false);
assert.equal(car.batt, car.cap * .8);
assert.equal(won, 100000 - price);
assert.equal(JSON.parse(storage.get('seoulworld-rpg.batt-by.v1')).suv_ev, +car.batt.toFixed(2));
assert.equal(await city.run(scan()), false, 'already charged');

car.batt = 10;
const fee = won;
car.ev = false;
assert.notEqual(scan()?.kind, 'ev');
car.ev = true;
const moved = scan();
const oldZ = car.pos.z;
car.pos.z = 30;
assert.equal(await city.run(moved), false);
car.pos.z = oldZ;
assert.equal(won, fee);
const stale = scan();
const paying = city.run(stale);
drawn.clear(); refresh();
assert.equal(await paying, false);
assert.equal(won, fee);
assert.equal(car.batt, 10);
assert.notEqual(scan()?.kind, 'ev');
drawn.set(id, built.get(id).far); refresh();
assert.equal(scan().kind, 'ev');
finish(siteJob(points, site, id)); refresh();
assert.equal(near(), null, 'new shape has not been shown');
drawn.set(id, built.get(id).far); refresh();
assert.ok(near());
assert.equal(await city.run(stale), false);
built.clear(); refresh();
assert.equal(env.shown.size, 0);
assert.equal(groundStations.has(built), false);
finish(siteJob(points, site, id));
drawn.set(id, built.get(id).far); refresh();
const leaving = city.run(scan());
visit.abort();
assert.equal(await leaving, false);
assert.equal(won, fee);
assert.equal(car.batt, 10);
assert.equal(near(), null);
assert.equal(env.shown.size, 0);
console.log('Driven SUV, EV payment and cleanup passed', { z: car.pos.z, before, price, cap: car.cap });
