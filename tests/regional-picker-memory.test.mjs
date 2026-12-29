import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { districtGuide } from '../public/app-ext/regional/district/guide.js';
import { lookup } from '../public/app-ext/regional/lookup.js';
import { labels } from '../public/app-ext/regional/place.js';

const json = path => JSON.parse(readFileSync(path, 'utf8'));

test('district browsing releases both name tables and shares the spatial pages across provinces', async () => {
  const catalog = Object.freeze(json('public/app-ext/regional-index.json'));
  const signal = new AbortController().signal;
  const calls = [];
  const io = {
    async loadIndex() { calls.push('catalog'); return catalog; },
    async loadPage(hash) {
      calls.push(hash);
      return json('public/korea/regional-pages/' + hash + '.json');
    },
    lookup
  };
  let previous;
  const browse = async action => {
    previous = await districtGuide('district:' + action,
      { previous, labels, pos: { x: 0, z: 0 }, signal }, io);
    return previous.district;
  };
  const { index } = await browse('open');
  for (const field of ['ko', 'en', 'joined', 'landings']) {
    assert.ok(catalog[field]);
    assert.ok(!Object.hasOwn(index, field));
  }
  for (const field of ['areas', 'districts', 'nearby', 'sources']) {
    assert.equal(index[field], catalog[field]);
  }
  assert.deepEqual(calls, ['catalog']);
  for (const [p, [, , hash]] of catalog.districts.entries()) {
    const province = await browse(p);
    assert.equal(province.index, index);
    assert.equal(calls.at(-1), hash);
    for (const [id] of province.rows) {
      const district = await browse(p + ':' + id);
      assert.equal(district.rows, province.rows);
      assert.equal(district.index, index);
    }
    const home = await browse('open');
    assert.equal(home.index, index);
    assert.equal(home.rows, undefined);
  }
  assert.deepEqual(calls, ['catalog', ...catalog.districts.map(row => row[2])]);
});
