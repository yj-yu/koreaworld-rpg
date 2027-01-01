// The villages of the country: the file format, the list against the map of the game, and that a village has an entrance beside a road and yards off it
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TILE, decodeVillages, encodeVillages } from '../public/countryside/village-format.js';
import { createVillages } from '../public/countryside/villages.js';
import { countryEnv, koreanTime, outside } from '../public/countryside/index.js';
import { createGrid, slopeAt, spot } from '../public/countryside/grid.js';
import { clusters, LINK } from '../scripts/lib/country/clusters.mjs';
import { clear, roadsRound } from '../scripts/lib/country/ground.mjs';
import { villagesOf } from '../scripts/bake-villages.mjs';
import { createTowns } from '../scripts/lib/country/towns.mjs';

const DIR = new URL('../public/data/country/', import.meta.url);
const index = JSON.parse(fs.readFileSync(new URL('index.json', DIR)));
const load = k => decodeVillages(...k.split('_').map(Number), new Uint8Array(fs.readFileSync(new URL(`v_${k}.bin`, DIR))));

// ---- format ----

{
  const village = { x: -31999.75, z: 16000.5, r: 84, houses: 31, town: 7, gate: { x: -31950, z: 16050.25, yaw: 1, half: 3 }, yards: [{ x: -31980, z: 16010, yaw: 5, half: 2.75 }] };
  const [v] = decodeVillages(-2, 1, encodeVillages(-2, 1, [village]));
  assert.equal(v.x, village.x);
  assert.equal(v.z, village.z);
  assert.deepEqual([v.r, v.houses, v.town, v.gate.half, v.yards.length], [84, 31, 7, 3, 1]);
  assert(Math.abs(v.gate.yaw - 1) < .02 && Math.abs(v.yards[0].yaw - 5) < .02);
  assert.equal(decodeVillages(0, 0, encodeVillages(0, 0, [])).length, 0);
}

// ---- groups ----

{
  const row = (n, x0, gap) => Array.from({ length: n }, (_, i) => ({ x: x0 + i * gap, z: 0 }));
  assert.equal(clusters(row(9, 0, 30)).length, 1);
  assert.equal(clusters(row(7, 0, 30)).length, 0, 'seven houses are no village');
  assert.equal(clusters([...row(9, 0, 20), ...row(9, 160 + LINK + 5, 20)]).length, 2);
  assert.equal(clusters(row(9, 0, 30).reverse())[0].houses.length, 9);
}

// ---- the list ----

assert.equal(index.tiles.length, fs.readdirSync(DIR).filter(f => f.startsWith('v_')).length);
assert(index.villages > 30000 && index.villages < 70000, `${index.villages}`);
let villages = 0;
let yards = 0;
let largest = 0;
const provinces = new Map();
for (const k of index.tiles) {
  const [gx, gz] = k.split('_').map(Number);
  largest = Math.max(largest, fs.statSync(new URL(`v_${k}.bin`, DIR)).size);
  for (const v of load(k)) {
    villages++;
    yards += v.yards.length;
    assert(Math.floor(v.x / TILE) === gx && Math.floor(v.z / TILE) === gz);
    assert(v.houses >= 8 && v.r > 10 && index.towns[v.town], v.key);
    const [sido] = index.towns[v.town].split('|');
    provinces.set(sido, (provinces.get(sido) || 0) + 1);
  }
}
assert.equal(villages, index.villages);
assert.equal(yards, index.yards);
assert(largest < 100e3, `largest tile ${largest} bytes`);
for (const p of ['경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주']) assert(provinces.get(p) > 300, `${p}: ${provinces.get(p)}`);

// ---- places, on one tile in Jeolla, read again from the map ----

const sample = index.tiles.find(k => k === '-1_12') || index.tiles[index.tiles.length >> 1];
{
  const [gx, gz] = sample.split('_').map(Number);
  const list = load(sample);
  // buildings of the game are corrected all the time: a few villages may differ until the next bake, a tenth means it is due
  const today = villagesOf(gx, gz, createTowns()).length;
  assert(Math.abs(today - list.length) <= list.length * .1, `${list.length} villages on file, ${today} on the map: node scripts/bake-villages.mjs`);
  let looked = 0;
  let good = 0;
  const count = fits => { looked++; if (fits) good++; };
  for (const v of list.filter((_, i) => i % 5 === 0)) {
    const road = Math.min(...[...roadsRound(v.gate.x, v.gate.z, 8)].map(r => r.d));
    count(clear(v.gate.x, v.gate.z, 2.8) && road > 2.5 && road < 5);
    for (const y of v.yards) count(clear(y.x, y.z, y.half - .4));
  }
  assert(looked > 100 && good > looked * .97, `${good} of ${looked} entrances and yards are free and beside their road`);
}

// ---- in the game ----

{
  let asked = 0;
  const store = createVillages(async f => {
    asked++;
    const b = fs.readFileSync(new URL(f, DIR));
    return f.endsWith('.json') ? JSON.parse(b) : new Uint8Array(b);
  });
  const [first] = load(sample);
  const wait = () => new Promise(r => setTimeout(r, 10));
  assert.deepEqual(store.near(first.x, first.z, 300), []);
  await wait();
  store.near(first.x, first.z, 300);
  await wait();
  assert(store.near(first.x, first.z, 300).some(v => v.key === first.key));
  assert(store.town(first).town);
  const before = asked;
  for (let i = 0; i < 20; i++) store.near(first.x + i, first.z, 300);
  assert.equal(asked, before, 'a tile is fetched once');
  for (const k of index.tiles.slice(0, 12)) { store.near(load(k)[0].x, load(k)[0].z, 100); await wait(); }
  assert(store.stats.tiles <= 9);
}
{
  const env = countryEnv({ H: (x, z) => z * .2, here: 1 }, async () => { throw new Error('offline'); }, Promise.reject(new Error('offline')));
  assert.deepEqual(env.villages.near(1e5, 1e5, 100), []);
  assert.equal(env.county(1e5, 1e5), null);
  assert.equal(env.here, 1);
  const s = slopeAt(env, 0, 0);
  assert(Math.abs(s.rise - .2) < 1e-9 && Math.abs(Math.cos(s.yaw) + 1) < 1e-9, 'the slope looks downhill, to the north');
  assert.equal(koreanTime(Date.UTC(2026, 11, 31, 16)).day, 0, 'New Year begins at midnight in Korea');
  assert(outside(20000, 0) && !outside(5000, 5000));
  let picks = 0;
  const grid = createGrid({ cell: 100, pick: (i, j) => { picks++; const [x, z] = spot(i, j, 100, 3); return i & 1 ? null : { k: i + ',' + j, x, z, r: 2 }; } });
  grid.near(0, 0, 250, env, 1000);
  const n = picks;
  assert(grid.near(0, 0, 250, env).length > 5 && picks === n, 'a cell is looked at once');
}
console.log(`[OK] ${villages} villages, ${yards} yards, largest tile ${(largest / 1024).toFixed(0)} KB`);
