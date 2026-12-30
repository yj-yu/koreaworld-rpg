// node --test tests/countryside-field-coverage.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { createPlan } from '../public/countryside/field/plan.js';
import { R } from '../public/countryside/field/index.js';
import { createGrid } from '../public/countryside/grid.js';
import { countryEnv } from '../public/countryside/index.js';
import { decodeVillages } from '../public/countryside/village-format.js';
import { CELL } from '../public/nature/farmland-plan.js';
import { testEnv } from './lib/countryside.mjs';

const pitch = CELL / 2;
const reach = R + 40; // public/nature/index.js

test('corners use the current six checks and do not starve other cells while terrain is pending', () => {
  const pending = new Set(['-1,0', '-1,1', '0,0', '0,1']);
  let calls = [];
  function pick(i, j) {
    const k = i + ',' + j;
    calls.push(k);
    return pending.has(k) ? undefined : { k, x: i * pitch, z: j * pitch };
  }
  const plain = createGrid({ cell: pitch, pick });
  const focused = createGrid({ cell: pitch, pick, cornersFirst: true });
  const query = grid => grid.near(-1, 0, reach + 40);
  for (let step = 0; step < 3; step++) {
    calls = [];
    query(focused);
    assert.equal(calls.length, 6);
    assert.equal(new Set(calls).size, 6);
    assert.deepEqual(new Set(calls.slice(0, 4)), pending);
    assert.equal(focused.known.size, 2 * (step + 1));
  }
  pending.clear();
  calls = [];
  const ready = query(focused);
  assert.equal(calls.length, 6);
  assert.ok(ready.some(p => p.k === '0,0'));
  for (let i = 0; i < 10; i++) {
    query(plain);
    query(focused);
  }
  calls = [];
  assert.deepEqual(query(focused), query(plain), 'settled sites and tie order are unchanged');
  assert.deepEqual(calls, [], 'steady state never repeats a terrain probe');
  for (let x = -300000; x < 300000; x += 1000) {
    focused.near(x, -x, reach + 40);
    assert.ok(focused.known.size <= 900);
  }
});

test('a late county table cannot permanently suppress the arrival fields', async () => {
  const farm = JSON.parse(readFileSync(new URL('../public/data/nature/farmland.json', import.meta.url)));
  let resolve, probes = 0;
  const env = countryEnv({
    xz: (lat, lon) => [(lon - 126.978) * 88237.38064104556, (37.5665 - lat) * 110950],
    H: () => 10,
    cover: () => { probes++; return 11; },
  }, () => assert.fail('unexpected request'), new Promise(done => { resolve = done; }));
  env.villages.near = () => [];
  const plan = createPlan();
  const look = p => p.near(1200, 195000, reach, env);
  for (let k = 0; k < 10; k++) assert.deepEqual(look(plan), []);
  assert.equal(probes, 0);
  resolve(farm);
  await Promise.resolve();
  const resumed = look(plan);
  assert.ok(probes > 0);
  assert.deepEqual(resumed, look(createPlan()));
});

test('nearby field coverage across the national village tiles', async () => {
  const read = name => readFileSync(new URL('../public/data/country/' + name, import.meta.url));
  const index = JSON.parse(read('index.json'));
  const towns = index.towns.map(value => {
    const [sido, county, town] = value.split('|');
    return { sido, county, town };
  });
  let current;
  // As in countryside-field.mjs: real land cover, synthetic gentle slopes.
  // Isolate the village being visited. These are plans, before geometry and
  // collision checks. Count grid features only, not the optional village mill.
  const env = await testEnv({
    day: 148,
    H: (x, z) => 60 + 3 * Math.sin(x / 210) + 2.4 * Math.cos(z / 170),
    cover(x, z) {
      const c = landAt(x, z)?.cover ?? 0;
      return c === 13 ? 3 : c;
    },
    villages: { near: () => [current], town: v => towns[v.town] },
  });
  const provinces = new Set();
  let visited = 0, sampled = 0, first = 0, settled = 0;
  for (const key of index.tiles) {
    const villages = decodeVillages(...key.split('_').map(Number), read('v_' + key + '.bin'));
    for (const v of villages) {
      if (visited++ % 12) continue;
      sampled++;
      current = v;
      const plan = createPlan();
      const look = () => plan.near(v.x, v.z, reach, env)
        .filter(s => !s.k.includes('@') && Math.hypot(s.x - v.x, s.z - v.z) <= pitch);
      const initial = look();
      for (let k = 0; k < 7; k++) look();
      const final = look();
      if (final.length) provinces.add(towns[v.town].sido);
      first += initial.length;
      settled += final.length;
    }
  }
  assert.equal(visited, index.villages);
  assert.ok(provinces.size >= 12 && settled > 600, 'expected national coverage');
  assert.ok(first > .9 * settled, 'the first survey should find nearby features');
  console.log({ sampled, provinces: provinces.size, first, settled });
});

test('a pending edge cannot monopolize the ordinary scan after corner checks', () => {
  for (const cornersFirst of [true, false]) {
    let loaded = false;
    const calls = [];
    const grid = createGrid({ cell: 100, cornersFirst, pick(i, j) {
      const k = i + ',' + j;
      calls.push(k);
      if (!loaded && (i < 0 || i <= 1 && j >= 0 && j <= 1)) return undefined;
      return { k, x: 100 * i + 50, z: 100 * j + 50 };
    } });
    const look = () => {
      calls.length = 0;
      const keys = grid.near(0, 0, 290).map(s => s.k);
      assert.ok(calls.length <= 6);
      assert.equal(new Set(calls).size, calls.length);
      assert.deepEqual(keys, keys.toSorted((a, b) => {
        const [i, j] = a.split(',').map(Number);
        const [m, n] = b.split(',').map(Number);
        return i - m || j - n;
      }));
      return keys;
    };
    for (let n = 0; n < 18; n++) look();
    assert.ok(look().includes('2,0'));
    loaded = true;
    for (let n = 0; n < 18; n++) look();
    assert.equal(look().length, 24);
    assert.equal(calls.length, 0);
  }
});

test('two waiting villages leave a turn for a third, even when an earlier tile arrives', async () => {
  const villages = [0, 1, 2].map(key => ({ key, x: key === 2 ? 20400 : 19600, z: 20000, r: 20, houses: 1 }));
  const visited = [];
  let loaded = false;
  const env = await testEnv({
    H: x => loaded || x >= 20000 ? 20 : NaN,
    cover: () => 0,
    county: () => null,
    villages: { near: () => villages, town: v => { visited.push(v.key); } },
  });
  const plan = createPlan();
  const look = () => plan.near(20000, 20000, 500, env);
  look();
  assert.deepEqual(visited, []);
  villages.unshift({ ...villages[0], key: 3 });
  look();
  assert.deepEqual(visited, [2]);
  loaded = true;
  look();
  look();
  look();
  assert.deepEqual(visited, [2, 3, 0, 1]);
});
