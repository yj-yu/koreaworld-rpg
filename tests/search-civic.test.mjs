import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { civicKinds, civicSearch } from '../public/app-ext/search-civic.js';
import { setSource } from '../public/lib/civic-kr.js';

const manifest = { chunkSize: 500, chunks: {} };
const jeongseon = { x: 148542, z: 20732 };
const pin = (name, x, z) => [name, '지도상 추정 위치', 'p', x, z];

test('only complete service queries outside the city chunks can start a read', async t => {
  const network = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
  for (const text of [null, 17, {}, '', '보건', '경찰서 앞', '소방서역', 'city hall park', 'a'.repeat(65), ' '.repeat(64) + '경찰']) {
    assert.deepEqual(civicKinds(text), []);
    assert.deepEqual(await civicSearch(text, jeongseon, manifest), []);
  }
  for (const pos of [null, {}, { x: NaN, z: 0 }, { x: 1, z: Infinity }, { x: 450001, z: 1 }, { x: 0, z: -510001 }]) {
    assert.deepEqual(await civicSearch('경찰서', pos, manifest), []);
  }
  const masked = { ...manifest, chunks: { '-1,-1': {} } };
  assert.deepEqual(await civicSearch('주민센터', { x: -1, z: -1 }, masked), []);
  assert.deepEqual(await civicSearch('시청', jeongseon, manifest, AbortSignal.abort()), []);
  assert.equal(network.mock.callCount(), 0);
});

test('Jeongseon town uses one binary coverage and at most four real tiles across translated requests', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const file = new URL(url).pathname.split('/').at(-1);
    calls.push(file);
    return new Response(readFileSync(new URL('../public/data/civic-kr/' + file, import.meta.url)));
  });
  const requests = ['소방서', 'fire station', '보건소', 'health center', '주민센터', 'community center'];
  const results = await Promise.all(requests.map(q => civicSearch(q, jeongseon, manifest)));
  const expected = [pin('소방기관', 149466, 20732), pin('보건기관', 149437, 20677), pin('행정복지센터', 148563, 20719)];
  for (const [i, row] of expected.entries()) {
    assert.deepEqual(results[2 * i][0], row);
    assert.deepEqual(results[2 * i + 1], results[2 * i]);
  }
  assert.equal(calls[0], 'coverage.bin');
  assert.ok(calls.length <= 5);
  assert.ok(calls.slice(1).every(f => /^t_[89]_[01]\.json$/.test(f)));
  assert.equal(new Set(calls).size, calls.length);
  const count = calls.length;
  await civicSearch('fire station', jeongseon, manifest);
  assert.equal(calls.length, count, 'warm aliases must reuse the civic tile cache');
});

function fixture(tiles, read = key => tiles[key]) {
  const calls = [];
  setSource(async file => {
    calls.push(file);
    if (file === 'index.json') return { tiles };
    return read(file.slice(2, -5));
  });
  return calls;
}

test('the 5 km circle includes its edge but excludes corners and masked destinations', async () => {
  fixture({ '0_0': { gu_office: [11000, 12000, 11000, 12001, 12000, 12000, 8600, 8100] } });
  const masked = { ...manifest, chunks: { '17,16': {} } };
  const pos = { x: 8000, z: 8000 };
  for (const q of ['시청', 'city hall']) {
    assert.deepEqual(await civicSearch(q, pos, masked), [pin('시군구청', 11000, 12000)]);
  }
});

test('all four quadrants compete for fourteen places before truncation', async () => {
  const far = Array.from({ length: 80 }, (_, i) => [15000 + i, 15999]).flat();
  const calls = fixture({
    '-1_-1': { fire: far }, '-1_0': { fire: [15999, 0] },
    '0_-1': { fire: [0, 15998] }, '0_0': { fire: [3, 0] }
  });
  const rows = await civicSearch('소방서', { x: 0, z: 0 }, manifest);
  assert.deepEqual(calls.slice().sort(), ['index.json', 't_-1_-1.json', 't_-1_0.json', 't_0_-1.json', 't_0_0.json']);
  assert.equal(rows.length, 14);
  assert.deepEqual(rows.slice(0, 3), [pin('소방기관', -1, 0), pin('소방기관', 0, -2), pin('소방기관', 3, 0)]);
  assert.deepEqual(rows.at(-1), pin('소방기관', -931, -1));
});

test('police subtypes keep their own labels and tie priority across queries', async () => {
  fixture({ '0_0': { police: [7900, 8000], police_hq: [8100, 8000] } });
  const pos = { x: 8000, z: 8000 };
  const police = pin('경찰관서', 7900, 8000), station = pin('경찰서', 8100, 8000);
  for (const q of ['경찰', 'police']) assert.deepEqual(await civicSearch(q, pos, manifest), [police, station]);
  for (const q of ['경찰서', 'police station']) assert.deepEqual(await civicSearch(q, pos, manifest), [station, police]);
  for (const q of ['파출소', 'police box']) assert.deepEqual(await civicSearch(q, pos, manifest), [police]);
});

test('cancelling a query during a shared tile read suppresses only its own rows', async () => {
  const started = Promise.withResolvers(), data = Promise.withResolvers();
  const calls = fixture({ '0_0': {} }, () => { started.resolve(); return data.promise; });
  const controller = new AbortController(), pos = { x: 8000, z: 8000 };
  const old = civicSearch('보건소', pos, manifest, controller.signal);
  const current = civicSearch('health center', pos, manifest);
  await started.promise;
  controller.abort();
  data.resolve({ health_center: [8200, 8000] });
  assert.deepEqual(await old, []);
  assert.deepEqual(await current, [pin('보건기관', 8200, 8000)]);
  assert.deepEqual(calls, ['index.json', 't_0_0.json']);
});

test('a failed file can recover without reading the coverage a second time', async () => {
  let retry = false;
  const calls = fixture({ '1_1': {} }, () => {
    if (retry) return { health_center: [8200, 8000] };
    retry = true;
    throw Error('offline');
  });
  const pos = { x: 24000, z: 24000 };
  assert.deepEqual(await civicSearch('가까운 보건지소', pos, manifest), []);
  assert.deepEqual(await civicSearch('PUBLIC HEALTH CENTRE near me', pos, manifest), [pin('보건기관', 24200, 24000)]);
  assert.deepEqual(calls, ['index.json', 't_1_1.json', 't_1_1.json']);
});

test('shared office coordinates keep one pin without dropping a different equally close office', async () => {
  fixture({ '0_0': { dong_office: [7900, 8000, 7900, 8000], gu_office: [7900, 8000, 8100, 8000] } });
  const expected = [pin('행정복지센터', 7900, 8000), pin('시군구청', 8100, 8000)];
  for (const query of ['근처 관공서', 'nearest local government office']) {
    assert.deepEqual(await civicSearch(query, { x: 8000, z: 8000 }, manifest), expected);
  }
});

test('a diagonal tile is read only when the search circle reaches its corner', async () => {
  const calls = [];
  const data = {
    '-1_-1': {}, '-1_0': {}, '0_-1': {},
    '0_0': { police: [0, 0] }
  };
  fixture(data, key => { calls.push(key); return data[key]; });
  assert.deepEqual(await civicSearch('경찰서', { x: -3001, z: -4000 }, manifest), []);
  assert.deepEqual(calls, ['-1_-1', '-1_0', '0_-1']);
  assert.deepEqual(await civicSearch('경찰서', { x: -3000, z: -4000 }, manifest),
    [pin('경찰관서', 0, 0)]);
  assert.equal(calls.at(-1), '0_0');
});

test('cancel during coverage lookup avoids tile reads but preserves the shared index', async () => {
  const controller = new AbortController();
  let release, indexes = 0, reads = 0;
  const pending = new Promise(resolve => { release = resolve; });
  setSource(async file => {
    if (file === 'index.json') { indexes++; return pending; }
    reads++;
    return { police: [8000, 8000] };
  });
  const pos = { x: 8000, z: 8000 };
  const result = civicSearch('경찰서', pos, manifest, controller.signal);
  controller.abort();
  release({ tiles: { '0_0': true } });
  assert.deepEqual(await result, []);
  assert.equal(reads, 0);
  assert.deepEqual(await civicSearch('경찰서', pos, manifest), [pin('경찰관서', 8000, 8000)]);
  assert.equal(reads, 1);
  assert.equal(indexes, 1);
});
