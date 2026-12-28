import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as yard from '../public/countryside/yard/index.js';
import { decodeVillages } from '../public/countryside/village-format.js';
import { buildSite, testEnv } from './lib/countryside.mjs';

const read = name => readFileSync(new URL('../public/data/country/' + name, import.meta.url));
const index = JSON.parse(read('index.json'));
const towns = index.towns.map(name => {
  const [sido, county, town] = name.split('|');
  return { sido, county, town };
});

function* inventory() {
  for (const tile of index.tiles) yield* decodeVillages(...tile.split('_').map(Number), read('v_' + tile + '.bin'));
}

function view(v, day, hour = 12, flags) {
  const env = { day, hour, ...flags, villages: { near: () => [v], town: w => towns[w.town] } };
  return yard.sites(null, v.x, v.z, 2000, env);
}

test('one village lookup covers the newly visible yards, including corners of the visibility circle', () => {
  yard.away();
  let lookups = 0;
  const v = { gate: { x: -50, z: -50 }, yards: [
    { x: 70, z: 70, half: 4 }, { x: 0, z: 0, half: 4 }, { x: 80, z: 80, half: 4 },
  ] };
  const env = { day: 175, hour: 23, villages: { near: () => [v], town: () => {
    lookups++;
    return towns[0];
  } } };
  const scan = x => yard.sites(null, x, 0, 100, env);
  const [inner, centre, outside] = scan(0);
  assert.equal(inner.k, '70,70');
  assert.equal(centre.k, '0,0');
  assert.equal(outside, undefined);
  assert.equal(lookups, 1);
  const [again, , entering] = scan(20);
  assert.equal(again, inner);
  assert.equal(entering.time, inner.time);
  assert.equal(lookups, 2);
  env.day++;
  scan(20);
  assert.equal(lookups, 2);
  assert.equal(inner.time.day, 175);
});

test('a stationary Goseong yard changes crops without mutating work already in the queue', async () => {
  const v = [...decodeVillages(7, -7, read('v_7_-7.bin'))].find(v =>
    v.yards.some(y => Math.round(y.x) === 125393 && Math.round(y.z) === -107940));
  const target = day => view(v, day, 12, { winter: day === 0 }).find(s => s.k === '125393,-107940');
  const winter = target(0);
  const env = await testEnv({ H: () => 0, day: 0, hour: 12, winter: true });
  const expected = buildSite(yard, winter, env);
  env.day = 175;
  env.winter = false;
  const summer = target(175);
  assert.equal(winter.k, summer.k);
  assert.notEqual(winter.version, summer.version);
  assert.equal(winter.things, summer.things);
  assert.equal(target(175), summer);
  assert.deepEqual(buildSite(yard, winter, env).shapes, expected.shapes);
  assert.notDeepEqual(buildSite(yard, summer, env).tris, expected.tris);
  yard.away();
  assert.equal(target(0).version, winter.version);
  assert.equal(target(175).version, summer.version);
});

test('on controlled flat ground a retained version always reproduces fresh seasonal geometry', async () => {
  const env = await testEnv({ H: () => 0, day: 0, hour: 12, winter: true });
  const provinces = new Set();
  let unchanged = 0, changes = 0, laundry = 0;
  for (const v of inventory()) {
    const province = towns[v.town].sido;
    if (provinces.has(province) || v.yards.length < 4) continue;
    provinces.add(province);
    const previous = new Map();
    for (const day of [0, 1, 29, 91, 140, 151, 175, 205, 206, 222, 224, 251, 280, 296, 308, 339, 357, 358]) {
      env.day = day;
      env.winter = day < 59 || day >= 334;
      for (const site of view(v, day, 12, { winter: env.winter })) {
        const fresh = buildSite(yard, { ...site, time: undefined }, env);
        const actual = buildSite(yard, site, env);
        assert.deepEqual(actual.shapes, fresh.shapes);
        assert.deepEqual(actual.solids, fresh.solids);
        if (actual.requires) {
          assert.equal(actual.requires, 'yard:' + site.k.slice(yard.follows.length));
          laundry++;
        }
        const old = previous.get(site.k);
        if (old?.version === site.version) {
          assert.deepEqual(old.shapes, fresh.shapes);
          unchanged++;
        } else if (old) changes++;
        previous.set(site.k, { version: site.version, shapes: fresh.shapes });
      }
    }
  }
  assert.ok(unchanged && changes && laundry && provinces.size > 8);
});

test('temperature and bare-tree changes refresh only yards with the matching prop', () => {
  let taps = 0, trees = 0;
  for (const v of inventory()) {
    const summer = view(v, 175, 23);
    const frost = view(v, 175, 23, { winter: true });
    const bare = view(v, 175, 23, { bare: true });
    for (let i = 0; i < summer.length; i++) {
      const site = summer[i];
      const tap = site.things.some(t => t.kind === 'tap');
      const tree = site.things.some(t => t.kind === 'tree');
      assert.equal(site.version !== frost[i].version, tap);
      assert.equal(site.version !== bare[i].version, tree);
      if (tap) taps++;
      if (tree) trees++;
    }
    if (taps && trees) break;
  }
  assert.ok(taps && trees);
});

test('national yard layouts keep stable IDs and avoid rebuilding static shapes on date changes', t => {
  let count = 0, changed = 0, adjacent = 0, villages = 0;
  const districts = new Set();
  for (const v of inventory()) {
    const a = view(v, 0, 23), b = view(v, 175, 23), c = view(v, 176, 23);
    assert.equal(a.length, b.length);
    assert.equal(b.length, c.length);
    let different = false;
    for (let i = 0; i < a.length; i++) {
      assert.equal(a[i].k, b[i].k);
      assert.equal(a[i].things, c[i].things);
      if (a[i].version !== b[i].version) { changed++; different = true; }
      if (b[i].version !== c[i].version) adjacent++;
      else assert.equal(b[i], c[i]);
      count++;
    }
    if (different) {
      const { sido, county } = towns[v.town];
      districts.add(sido + '|' + county);
      villages++;
    }
  }
  t.diagnostic(JSON.stringify({ count, changed, adjacent, villages, districts: districts.size }));
  assert.ok(changed > 145000 && districts.size > 200);
  assert.ok(adjacent > 0 && adjacent < count / 2);
  yard.away();
});
