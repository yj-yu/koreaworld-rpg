import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regionalGuide } from '../public/app-ext/regional/guide.js';
import { nearby } from '../public/app-ext/regional/access/nearby.js';
import { loadPage } from '../public/app-ext/regional/lookup.js';

const root = new URL('../public/', import.meta.url);
const prefix = 'https://assets.example.invalid/maps/';
const read = path => readFileSync(new URL(path, root));

test('split distribution uses the configured asset host for places and district directories', async t => {
  const requests = [];
  const controller = new AbortController();
  const options = {
    query: '', pos: { x: 346308, z: 8914 }, signal: controller.signal,
    assetUrl: file => prefix + file, enN: name => name
  };
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async (url, { signal }) => {
    assert.equal(signal, controller.signal);
    if (String(url).endsWith('regional-index.json')) {
      assert.ok(!String(url).startsWith(prefix));
      return new Response(read('app-ext/regional-index.json'));
    }
    assert.ok(String(url).startsWith(prefix));
    const path = String(url).slice(prefix.length);
    assert.match(path, /^korea\/regional-pages\/[0-9a-f]{20}\.json$/);
    requests.push(path);
    return new Response(read(path));
  };
  const schools = await regionalGuide('school', options);
  assert.ok(schools.rows[0][0].includes('울릉'));
  const { labels } = await import('../public/app-ext/regional/place.js');
  const buses = await nearby(schools.rows[0], 'bus', { ...options, labels });
  assert.ok(buses.rows.length);
  const provinceList = await regionalGuide('district:open', options);
  const index = provinceList.district.index;
  const province = index.districts.findIndex(([name]) => name === '경북');
  const id = index.areas.indexOf('경북 울릉군');
  assert.ok(province >= 0 && id > 0);
  const before = requests.length;
  const districts = await regionalGuide('district:' + province, { ...options, previous: provinceList });
  assert.equal(requests.length, before + 1);
  const district = await regionalGuide('district:' + province + ':' + id, { ...options, previous: districts });
  assert.equal(requests.length, before + 1);
  const museums = await regionalGuide('district:' + province + ':' + id + ':museum', { ...options, previous: district });
  assert.ok(museums.rows.some(row => row[0] === '독도박물관'));
  assert.ok(requests.length > before + 1 && requests.length <= before + 4);
});

test('malformed page names never reach the asset resolver', async () => {
  let calls = 0;
  for (const hash of ['..', 'a'.repeat(19), '0'.repeat(20) + '?', 'a'.repeat(19) + '/']) {
    await assert.rejects(loadPage(hash, undefined, () => { calls++; }), /Invalid regional page key/);
  }
  assert.equal(calls, 0);
});
