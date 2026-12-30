// node --test tests/countryside-plan-cache.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeVillages } from '../public/countryside/village-format.js';
import * as village from '../public/countryside/village/index.js';
import * as yard from '../public/countryside/yard/index.js';
import { layYard, seedOf } from '../public/countryside/yard/layout.js';
import { spread, washing } from '../public/countryside/yard/seasons.js';

const read = file => readFileSync(new URL('../public/data/country/' + file, import.meta.url));
const index = JSON.parse(read('index.json'));
const towns = index.towns.map(value => {
  const [sido, county, town] = value.split('|');
  return { sido, county, town };
});
const tile = key => decodeVillages(...key.split('_').map(Number), read('v_' + key + '.bin'));
const envFor = v => ({ day: 257, hour: 12, villages: { near: () => [v], town: w => towns[w.town] } });

test('retain site identity only while its decoded village is current', () => {
  const v = tile(index.tiles[0]).find(v => v.yards.length &&
    village.sites(null, v.x, v.z, 1000, envFor(v)).length);
  assert.ok(v);
  const again = structuredClone(v);
  for (const theme of [village, yard]) {
    const lookup = data => theme.sites(null, v.x, v.z, 1000, envFor(data));
    const first = lookup(v);
    assert.ok(first.length);
    assert.equal(lookup(v)[0], first[0]);
    const second = lookup(again);
    assert.notEqual(second[0], first[0], 'a tile at the same coordinates was decoded again');
    assert.deepEqual(second, first);
    if (theme === village) assert.equal(second[0].v, again);
    theme.away();
    theme.away();
    const third = lookup(again);
    assert.notEqual(third[0], second[0]);
    assert.deepEqual(third, second);
  }
});

test('only visible yards need layouts, including a tree exactly at the visibility limit', () => {
  const v = { gate: { x: -100, z: 0 }, town: 0, yards: [
    { x: -100, z: 0, half: 4 }, { x: 0, z: 0, half: 4 }, { x: 400, z: 0, half: 4 },
  ] };
  const env = envFor(v);
  env.hour = 22;
  let lookups = 0;
  env.villages.town = () => { lookups++; return towns[0]; };
  const radius = yard.R + 40;
  const see = x => yard.sites(null, x, 0, radius, env);
  const edge = radius + 4 * 1.42 + .4;
  assert.equal(see(-edge - .01).length, 0);
  assert.equal(lookups, 0);
  const [first] = see(-edge);
  assert.equal(first.yard, v.yards[1]);
  assert.equal(see(0)[0], first);
  assert.equal(lookups, 1);
  assert.equal(see(400)[0].yard, v.yards[2]);
  assert.equal(see(0)[0], first);
});

// Compare one approach per village to the original eager visibility rules.
// Use one village at a time so neighbouring villages cannot mask omissions.
test('all baked villages preserve eligible yard order and daytime drying on approach', () => {
  const radius = yard.R + 40;
  let count = 0, total = 0, eligible = 0, visible = 0, drying = 0;
  for (const key of index.tiles) for (const v of tile(key)) {
    count++;
    const env = envFor(v);
    const x = v.x - v.r - 100, z = v.z;
    const sites = yard.sites(null, x, z, radius, env);
    let at = 0;
    for (const y of v.yards) {
      total++;
      if (Math.hypot(y.x - v.gate.x, y.z - v.gate.z) <= y.half + 6) continue;
      eligible++;
      if (Math.hypot(y.x - x, y.z - z) > radius + (y.half * 1.42 + .4)) continue;
      const site = sites[at++];
      assert.equal(site.yard, y);
      assert.equal(site.k, Math.round(y.x) + ',' + Math.round(y.z));
      const things = layYard(y, towns[v.town]);
      if (visible++ % 100 === 0) assert.deepEqual(site.things, things);
      if (things.some(t => t.kind === 'line' && washing(env.day, seedOf(y)) ||
          t.kind === 'mat' && spread(env.day, t.draw))) {
        drying++;
        const sun = sites[at++];
        assert.equal(sun.k, yard.follows + site.k);
        assert.equal(sun.things, site.things);
      }
    }
    assert.equal(at, sites.length);
  }
  assert.equal(count, index.villages);
  assert.equal(total, index.yards);
  assert.ok(visible > 0 && drying > 0 && visible < eligible);
  console.log({ count, total, eligible, visible, drying });
});
