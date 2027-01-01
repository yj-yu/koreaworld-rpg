// Greenhouse parks, farmyards and fish farms outside Seoul: the rules of curtains, quilts and lamps, the crops of the year, every kind built through seasons and hours on
// level and rough ground, the inside of the houses, the store, cattle and aerators
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeTile, tileName, TILE } from '../public/grounds/format.js';
import { createStore } from '../public/grounds/store.js';
import { climateOf, lampsOn } from '../public/grounds/farms/climate.js';
import { CROPS as GROWN, cropOn, stageOf } from '../public/grounds/farms/crops.js';
import { CROPS, KINDS, NAMES, TALL, pack, unpack } from '../public/grounds/farms/format.js';
import { running, wheelsOf } from '../public/grounds/farms/pond.js';
import { store as real } from '../public/grounds/farms/real.js';
import { COMMON, MULTI, SINGLE, arch } from '../public/grounds/farms/standards.js';
import { stations } from '../public/grounds/farms/skin.js';
import { balesOn } from '../public/grounds/farms/yard.js';
import { farmHerds } from '../public/countryside/animals/farmyards.js';
import { sunAt } from '../public/countryside/animals/calendar.js';
import { MODULES, farmRows, index, moduleOf } from './lib/grounds-farms.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const on = (month, day) => (Date.UTC(2026, month - 1, day) - Date.UTC(2026, 0, 1)) / 864e5;

// ---- the year ----

assert(cropOn('strawberry', on(1, 15)).ripe && cropOn('strawberry', on(4, 20)).ripe, 'strawberries are picked from December to May');
assert(!cropOn('strawberry', on(10, 10)).ripe && cropOn('strawberry', on(7, 15)) === null, 'planted in September, the houses rest in summer');
assert(cropOn('melon', on(5, 1)).ripe && cropOn('melon', on(12, 1)) === null);
assert.deepEqual(CROPS.slice(1).sort(), Object.keys(GROWN).sort(), 'every crop of the rows is one that grows');
for (const name of CROPS) {
  for (let day = 0; day < 365; day++) {
    const crop = cropOn(name, day, .3);
    assert(!crop || crop.grown >= 0 && crop.grown <= 1, `${name} on ${day}`);
    assert.equal(typeof stageOf(name, day, .3), 'string');
  }
}
assert.equal(climateOf('strawberry', on(1, 15), 3).covered, true, 'quilts on winter nights');
assert.equal(climateOf('strawberry', on(1, 15), 12).covered, false);
assert.equal(climateOf('strawberry', on(1, 15), 3).open, 0);
assert(climateOf('strawberry', on(1, 15), 12).open > 0, 'aired at noon in winter too');
assert(climateOf('tomato', on(5, 1), 12).open > climateOf('strawberry', on(1, 15), 12).open);
assert(climateOf('lettuce', on(7, 20), 23).open > .5 && climateOf('lettuce', on(7, 20), 12).shaded, 'open all night and shaded in summer');
assert(lampsOn('strawberry', on(12, 20), 19, .2) && !lampsOn('strawberry', on(12, 20), 23, .2) && !lampsOn('strawberry', on(7, 1), 19, .2));
assert(lampsOn('perilla', on(12, 20), 23, .2) && lampsOn('perilla', on(12, 20), 1, .2) && !lampsOn('perilla', on(12, 20), 19, .2));
assert(running(on(8, 1), 2) && !running(on(1, 10), 2));
assert(balesOn(12, on(11, 15)) === 12 && balesOn(12, on(9, 10)) === 0 && balesOn(12, on(5, 1)) < 8);
assert(Math.abs(COMMON.reduce((a, b) => a + b) - 1) < 1e-9 && COMMON.length === SINGLE.length);
for (const type of [...SINGLE, ...MULTI.map(m => ({ ...m, w: 7.5 }))]) {
  const L = arch(type);
  assert.equal(L[0][1], type.eaves);
  assert(Math.abs(Math.max(...L.map(p => p[1])) - type.eaves - type.rise) < 1e-9, `${type.name} is as high as its standard`);
}
const plane = { ground: u => 10 + .05 * u };
assert.equal(stations(plane, 98, 7).length, 2, 'one piece on an even slope');
assert(stations({ ground: u => 10 + (u / 35) ** 2 }, 98, 7).length > 2, 'more where the ground bends');
assert.equal(stations({ ground: u => .3 * u }, 60, 7), null, 'none on a steep slope');

// ---- every kind ----

const samples = new Map();
for (const s of farmRows()) {
  const k = `${s.kind} ${s.std ?? s.herd ?? s.look % 3}`;
  const list = samples.get(k) || samples.set(k, []).get(k);
  if (list.length < 2) list.push(s);
  else if (s.r > list[0].r) list[0] = s; // the largest is the hardest
}
for (const kind of NAMES) assert([...samples.keys()].some(k => k.startsWith(kind + ' ')), `${kind} stands somewhere`);

const GROUNDS = { level: () => 12, rough: (x, z) => 20 + .02 * x + .3 * Math.sin(x / 30) * Math.cos(z / 25) };
const LIMITS = { deep: 2.4, high: 8.5 };
const most = {};
const built = new Set();
const look = (m, s, env, name) => {
  const a = checkSite(m, s, env, LIMITS);
  const far = outward(a.shapes[0]);
  assert(far > .97, `${s.k}: ${far.toFixed(3)} looks outward`);
  const e = most[name] ||= [0, 0];
  a.tris.forEach((t, i) => { e[i] = Math.max(e[i], t); });
  return a;
};
for (const [ground, H] of Object.entries(GROUNDS)) {
  for (const [day, hour] of [[on(1, 15), 3], [on(1, 15), 12], [on(5, 1), 10], [on(8, 1), 23], [on(10, 20), 14], [on(12, 20), 19]]) {
    const env = await testEnv({ H, day, hour, year: 2026 });
    for (const [k, list] of samples) {
      for (const s of list) {
        const site = { ...s, x: 0, z: 0 }; // near the origin, where 32 bits are enough for thin posts
        const [a] = [look(moduleOf(site), site, env, s.kind)];
        if (a.tris[0]) built.add(k);
        assert(a.tris[0] || ground === 'rough' || s.kind === 'bales' || s.kind === 'crates', `${k} is empty on ${day}`);
        if (s.kind === 'tunnel') assert(a.tris[0] <= 62, `${a.tris[0]} triangles for a house`);
        if (s.kind === 'tunnel' || s.kind === 'multi') {
          real.near = () => [site];
          for (const b of MODULES.inside.sites(real, 0, 0, 30, env).slice(0, 2)) {
            const n = checkSite(MODULES.inside, b, env, LIMITS);
            assert.equal(n.tris[0], 0, 'the inside costs nothing from far');
            most.inside = [0, Math.max(most.inside?.[1] || 0, n.tris[1])];
          }
        }
      }
    }
  }
}
for (const k of samples.keys()) assert(built.has(k), `${k} is built`);
assert(most.tunnel[0] < 62 && most.inside[1] < 700, JSON.stringify(most));
console.log('triangles far and near at most:', JSON.stringify(most));

// ---- hours, solids ----

{
  const env = await testEnv({ H: () => 12, day: on(1, 15), hour: 3 });
  const house = { ...farmRows().find(s => s.kind === 'tunnel' && s.crop === 1 && s.long > 40), x: 0, z: 0 };
  real.near = () => [house];
  MODULES.skyline.sites(real, 0, 0, 10, env);
  const night = house.version;
  assert(night.includes('c'));
  const day = await testEnv({ H: () => 12, day: on(1, 15), hour: 12 });
  MODULES.skyline.sites(real, 0, 0, 10, day);
  assert.notEqual(house.version, night, 'the house is built anew when its quilts are rolled up');
  const out = buildSite(MODULES.skyline, house, day);
  assert(out.coll.length, 'nobody walks through a greenhouse');
  // houses in the distance are plain, and stay so until one is well inside
  const at = d => { MODULES.skyline.sites(real, house.r + d, 0, 500, day); return house.plain; };
  assert.deepEqual([90, 115, 140, 115, 90].map(at), [false, false, true, true, false]);
  assert.equal(buildSite(MODULES.skyline, { ...house, plain: true }, day).tris[0], 10);
  const pond = { ...[...samples.values()].flat().find(s => s.kind === 'pond' && s.wheels), x: 0, z: 0 };
  assert(wheelsOf(pond).length >= 1);
  assert(buildSite(MODULES.skyline, pond, day).solids.length > 5, 'nor into a pond');
  // cattle stand in the sheds that have some
  const shed = [...samples.values()].flat().find(s => s.kind === 'cowshed' && s.herd === 1 && s.long > 20);
  real.near = () => [shed];
  const [herd] = farmHerds(shed.x, shed.z, 100, day);
  assert.equal(herd.breed, 'hanwoo');
  assert.equal(farmHerds(shed.x, shed.z, 100, day)[0], herd, 'the same herd while the shed is listed');
  const cows = [];
  for (const _ of herd.place(herd.state(15, 12, sunAt(shed.x, shed.z, 15)), a => cows.push(a), day));
  assert(cows.length > 4, `${cows.length} in the shed`);
}

// ---- the store ----

const DATA = new URL('../public/data/grounds/', import.meta.url);
const [gx, gz] = index();
const bytes = new Uint8Array(readFileSync(new URL(tileName('farms', gx, gz), DATA)));
const store = createStore('farms', unpack, { get: async name => (name === 'index.json' ? { groups: { farms: [gx, gz] } } : bytes) });
const first = decodeTile(bytes)[0];
const [x, z] = [gx * TILE + first[0] / 10, gz * TILE + first[1] / 10];
const env = await testEnv({ day: 100, hour: 12 });
for (let i = 0; i < 2; i++) {
  store.near(x, z, 10);
  await new Promise(r => setTimeout(r, 5));
}
real.near = store.near.bind(store);
const list = () => Object.values(MODULES).flatMap(m => m.sites(store, x, z, m.R, env).map(s => m.id + s.k));
const objects = () => Object.values(MODULES).flatMap(m => m.sites(store, x, z, m.R, env));
assert(list().length && new Set(list()).size === list().length, 'every site has a key of its own');
const before = objects();
assert(objects().every((s, i) => s === before[i]), 'the same objects while they are listed');
assert.deepEqual(pack({ kind: 'tank', yaw: 0, look: 3 }), [Object.keys(KINDS).indexOf('tank'), 0, 3]);
assert(TALL.has('pond') && !TALL.has('tank'));
console.log(`[PASS] ${samples.size} sorts of things through seasons and hours`);
