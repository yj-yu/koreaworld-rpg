import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { rng } from '../public/jobs/roles.js';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createPortBoats } from '../public/hanriver/port-boats.js';
import { card } from '../public/life/carried.js';
import { create, seaward, returnRoute } from '../public/jobs/fish.js';

const bytes = readFileSync('public/data/port-boats.bin');
const fishing = [];
for (let i = 0; i < bytes.readUInt32LE(8); i++) {
  const p = 12 + i * 10;
  if (bytes[p + 9]) continue;
  fishing.push({
    i, x: Math.fround(bytes.readInt32LE(p) / 10), z: Math.fround(bytes.readInt32LE(p + 4) / 10),
    yaw: Math.fround(bytes[p + 8] * Math.PI / 128)
  });
}
const original = globalThis.fetch;
globalThis.fetch = async () => new Response(bytes);
const ports = createPortBoats({ THREE, scene: new THREE.Scene(), assetUrl: path => path });
globalThis.fetch = original;
assert.deepEqual(ports.nearest(0, 0), []);
await new Promise(resolve => setImmediate(resolve));
assert.equal(ports.count, bytes.readUInt32LE(8));

const taken = new Set();
function reference(x, z, n, accept = () => true) {
  return fishing.filter(b => !taken.has(b.i) && accept(b.x, b.z))
    .map(b => ({ ...b, d: Math.hypot(b.x - x, b.z - z) }))
    .sort((a, b) => a.d - b.d).slice(0, n);
}
for (const b of fishing) assert.equal(ports.nearest(b.x, b.z)[0].d, 0);
for (let i = 0; i < fishing.length; i += 79) {
  const { x, z } = fishing[i];
  const accept = (u, v) => Math.hypot(x - u, z - v) >= 700;
  ports.take(fishing[i].i);
  taken.add(fishing[i].i);
  for (const n of [1, 14, 32, 33]) {
    assert.deepEqual(ports.nearest(x, z, n), reference(x, z, n));
    assert.deepEqual(ports.nearest(x, z, n, accept), reference(x, z, n, accept));
  }
}
const far = reference(0, 0, fishing.length).at(-1);
assert.ok(fishing.length - taken.size > 900);
assert.deepEqual(ports.nearest(0, 0, 1, (x, z) => x === far.x && z === far.z), [far]);
assert.deepEqual(ports.nearest(0, 0, 1, () => false), []);
ports.dispose();

// A blocked stretch of coast should not finish a move to a fishing berth.
const stops = Array.from({ length: 8 }, (_, i) => ({ x: 1000 * (i + 1), z: 0 }));
const moved = [];
let arrived = 0;
globalThis.__game = {
  portBoats: { nearest: (x, z, n, accept) => stops.filter(b => accept(b.x, b.z)).slice(0, n) },
  teleport: async x => moved.push(x),
  coverAt: () => 0
};
const duty = { me: () => ({ x: 0, z: 0 }), here: () => arrived++ };
const job = create({ st: { mode: 'walk' } }, duty);
await job.go();
assert.deepEqual(moved, [1000, 2000, 3000, 4000, 5000, 6000, 0]);
assert.equal(arrived, 0);
assert.equal(job.rest().x, 7000);
const loading = Promise.withResolvers();
globalThis.__game.streamer = { ensureInitial: () => loading.promise };
const crossing = job.go();
await Promise.resolve();
job.stop();
loading.resolve();
await crossing;
assert.equal(arrived, 0);
assert.equal(moved.length, 8);
console.log('[PASS] berth selection and interrupted fishing trips for', fishing.length, 'boats');

// A berth trip can survive stepping ashore. Its winch belongs to the
// current buoy only while the skipper is at the helm alongside it.
{
  const saved = { ...card }, game = globalThis.__game;
  const scene = new THREE.Scene(), pos = new THREE.Vector3(), car = { pos, speed: 0 };
  const st = { mode: 'drive', car };
  let prompt;
  card.show = o => { prompt = o; };
  card.hide = () => { prompt = null; };
  globalThis.__game = { fleet: { currentId: 'fishing_boat' }, coverAt: () => 3 };
  const shift = create({ THREE, scene, st, ground: () => 0 },
    { me: () => pos, here() {}, show() {}, count: 0 });
  try {
    for (let i = 0; i < 12; ++i) shift.step(1 / 60);
    const q = shift.trip.buoys[0];
    const approach = () => {
      pos.set(q.x, 0, q.z);
      car.speed = 0;
      shift.step(1 / 60);
      assert.ok(prompt?.onPress);
    };
    approach();
    const old = prompt;
    st.mode = 'walk';
    shift.step(1 / 60);
    assert.equal(prompt, null, 'no winch control ashore');
    st.mode = 'drive';
    pos.set(0, 0, 0);
    old.onPress();
    assert.equal(shift.haul, null, 'cannot wind at the departure port');
    approach();
    car.speed = 4;
    prompt.onPress();
    assert.equal(shift.haul, null, 'speed is checked when pressing');
    approach();
    prompt.onPress();
    assert.ok(shift.haul);
    pos.x += 100;
    shift.step(1 / 60);
    assert.equal(shift.haul, null, 'moving away breaks contact with the net');
    assert.equal(q.up, false);
    approach();
    prompt.onPress();
    assert.ok(shift.haul, 'the same buoy can be approached again');
  } finally {
    shift.stop();
    Object.assign(card, saved);
    globalThis.__game = game;
  }
  assert.equal(scene.children.length, 0);
}

// Same offline WorldCover raster as port-boats.mjs. Check the legs the
// player is actually directed along, including the trip back to auction.
const tiles = new Map();
function water(x, z) {
  const tx = Math.floor(x / 16000), tz = Math.floor(z / 16000);
  const key = tx + '_' + tz;
  if (!tiles.has(key)) {
    const file = 'public/korea/lc_' + key + '.bin';
    tiles.set(key, existsSync(file) ? inflateRawSync(readFileSync(file)) : null);
  }
  const col = Math.floor(x / 40) - tx * 400, row = Math.floor(z / 40) - tz * 400;
  return tiles.get(key)?.[8 + row * 400 + col] === 13;
}
function verifyCourse(home, route, sea) {
  assert.equal(route.buoys.length, 3);
  for (const q of route.buoys) {
    assert.ok(sea(q.x, q.z));
    for (let k = 0; k < 8; k++) {
      assert.ok(sea(q.x + 18 * Math.sin(k * Math.PI / 4), q.z + 18 * Math.cos(k * Math.PI / 4)));
    }
  }
  const back = returnRoute(home, route.buoys, sea);
  let p = home;
  for (const q of [...route.buoys, ...back, home]) {
    const dx = q.x - p.x, dz = q.z - p.z;
    const n = Math.ceil(Math.hypot(dx, dz) / 8);
    for (let j = 1; j < n; j++) assert.ok(sea(p.x + dx * j / n, p.z + dz * j / n));
    p = q;
  }
  return back;
}
let routes = 0, turns = 0;
for (const boat of fishing) {
  const { x, z } = boat;
  const roll = rng([Math.round(x), Math.round(z), 0].join());
  const route = seaward(x, z, water, undefined, roll);
  if (!route) continue;
  routes++;
  if (verifyCourse(boat, route, water).length) turns++;
}
assert.ok(routes > fishing.length * .95 && turns > 0);
let probes = 0;
const open = seaward(0, 0, () => { probes++; return true; });
assert.equal(open.a, 0);
assert.ok(probes < 400, 'stop after checking the first full-length open-water route');
probes = 0;
const enclosed = seaward(0, 0, (x, z) => { probes++; return Math.hypot(x, z) < 90; });
assert.equal(enclosed, null);
assert.equal(probes, 129, 'only the origin and 128 candidate exits are needed inside a blocked harbour');
const elbow = (x, z) => (Math.abs(x) < 35 && z >= 0 && z <= 170) ||
  (x >= 0 && x < 600 && Math.abs(z - 130) < 35);
let draws = 0;
const bend = seaward(0, 0, elbow, undefined, () => { draws++; return .5; });
assert.equal(draws, 3);
assert.ok(verifyCourse({ x: 0, z: 0 }, bend, elbow).length);
assert.equal(seaward(0, 0, (x, z) => Math.hypot(x, z) < 100 || Math.hypot(x, z) > 111), null);
console.log('[PASS] fishing routes', { routes, turns });

// The first boat has a valid route but a fenced shore. Continue to a
// second berth without another teleport and never select the fence.
{
  const boats = [{ x: 0, z: 0 }, { x: 75, z: 0 }];
  let landed, count = 0;
  globalThis.__game = {
    portBoats: { nearest: (x, z, n, accept) => boats.filter(b => accept(b.x, b.z)).slice(0, n) },
    teleport: async () => { count++; },
    coverAt: (x, z) => z > -4 ? 3 : 0,
  };
  const c = {
    st: { mode: 'walk', pos: { set(x, y, z) { landed = { x, z }; } } },
    coll: { hits: ({ x }) => x < 40 }, ground: () => 0, surf: () => 0,
  };
  const work = create(c, { me: () => boats[0], here() {} });
  await work.go();
  assert.equal(count, 1);
  assert.equal(work.rest().x, boats[1].x);
  assert.ok(landed.z <= -4 && Math.abs(landed.x - boats[1].x) < 12);
  work.stop();
}

// A blocked launch must not disqualify the working boats on the other
// side of the same breakwater. Use the actual 40 m coast for both checks.
taken.clear();
let recovered = 0;
for (const start of fishing) {
  if (seaward(start.x, start.z, water)) continue;
  const visits = [];
  let bank, ready = false;
  globalThis.__game = {
    portBoats: { nearest: reference },
    teleport: async (x, z) => visits.push([x, z]),
    coverAt: (x, z) => water(x, z) ? 3 : 0,
  };
  const c = {
    st: { mode: 'walk', pos: { set(x, y, z) { bank = { x, z }; } } },
    ground: () => 0, surf: () => 0,
  };
  const work = create(c, { me: () => start, here: () => { ready = true; }, keys: a => a });
  await work.go();
  if (ready) {
    const { x, z } = work.rest();
    assert.ok(!water(bank.x, bank.z) && Math.hypot(x - bank.x, z - bank.z) <= 12.001);
    verifyCourse({ x, z }, seaward(x, z, water), water);
    if (visits.length === 1 && Math.hypot(start.x - x, start.z - z) <= 400) recovered++;
  } else assert.deepEqual(visits.at(-1), [start.x, start.z]);
  work.stop();
}
assert.ok(recovered >= 20, 'nearby working berths should be kept');
console.log('[PASS] local alternatives at blocked launches', recovered);
