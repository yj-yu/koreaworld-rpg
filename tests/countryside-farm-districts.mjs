import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import * as THREE from 'three';
import { createFarmland } from '../public/nature/farmland.js';
import { readFarmDistricts } from '../public/nature/farm-districts.js';
import { regionAt } from '../public/nature/farmland-plan.js';
import { countryEnv } from '../public/countryside/index.js';
import { decodeVillages } from '../public/countryside/village-format.js';
import { toXZ } from '../scripts/bake-farm-regions.mjs';

const read = name => readFileSync('public/data/' + name);
const data = JSON.parse(read('nature/farmland.json'));
const pans = JSON.parse(read('nature/salt-pans.json'));
const raw = inflateSync(read('nature/farm-districts.bin'));
const bytes = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
const find = readFarmDistricts(bytes, data);
const settle = () => new Promise(resolve => setImmediate(resolve));
globalThis.__game = {};

for (const offline of [false, true]) {
  let count = 0, indexes = 0;
  const index = Promise.withResolvers();
  const scene = new THREE.Scene();
  const signal = new AbortController().signal;
  const env = {
    THREE, signal, xz: toXZ,
    async json(file, owner) {
      if (file.endsWith('salt-pans.json')) return pans;
      assert.equal(owner, signal);
      count++;
      if (offline && count === 1) throw Error('offline');
      return data;
    },
    unzip() { indexes++; return index.promise; },
  };
  const layer = createFarmland(env, scene);
  const visit = () => layer.tick(50000, 100000, () => false);
  if (!offline) visit();
  const country = countryEnv(env, null, layer.registry(), layer);
  await settle();
  assert.equal(country.countyReady, !offline);
  if (offline) {
    assert.equal(country.county(50000, 100000), null);
    visit();
    await settle();
  }
  assert(country.countyReady);
  assert.equal(count, offline ? 2 : 1);
  assert.equal(indexes, 1);
  const [x, z] = data.at;
  assert.deepEqual(country.county(x, z), regionAt(data, x, z));
  index.resolve(bytes);
  await settle();
  assert.equal(typeof layer.district, 'function');
  if (!offline) {
    const { tiles } = JSON.parse(read('country/index.json'));
    let total = 0, changed = 0, gaps = 0;
    for (const key of tiles) {
      const [i, j] = key.split('_').map(Number);
      for (const { x, z } of decodeVillages(i, j, read('country/v_' + key + '.bin'))) {
        const actual = country.county(x, z);
        const nearest = regionAt(data, x, z);
        assert.deepEqual(actual, regionAt(data, x, z, find));
        total++;
        if (find(x, z) < 0) {
          assert.deepEqual(actual, nearest);
          gaps++;
        } else if (actual?.name !== nearest?.name) changed++;
      }
    }
    assert(changed && gaps);
    console.log({ total, changed, gaps });
  }
  layer.dispose();
  assert.equal(layer.regions, null);
  assert.equal(layer.district, null);
}
