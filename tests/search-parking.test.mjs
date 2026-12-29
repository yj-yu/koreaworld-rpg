import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import make from '../public/app-ext/search.js';
import { parkingKind } from '../public/app-ext/search-civic-query.js';
import { parkingSearch } from '../public/app-ext/search-parking.js';
import { encodeTile } from '../public/traffic-ext/parking-lots-tile.js';

const origin = { x: 0, z: 0 };
const lot = (x, z, name, flags = 0) => [x, z, name, flags, 21, 0, 0, 0];
function tile(...rows) {
  const data = encodeTile([], rows);
  return new DataView(data.buffer, data.byteOffset, data.byteLength);
}
const search = (q, traffic, pos = origin, signal, manifest = {}) =>
  parkingSearch(q, pos, manifest, signal, p => 'assets/' + p, traffic);

test('only explicit parking requests off Seoul start a read', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(''));
  const parkingTile = t.mock.fn(() => true);
  for (const q of [null, {}, 1, '주차', '주차장 입구', 'parking garage', '민영주차장', ' '.repeat(65) + '주차장']) {
    assert.deepEqual(await search(q, { parkingTile }), []);
  }
  for (const q of ['주차장', '공영 주차장', '근처 공영주차장', 'public parking lot near me', 'nearest car park']) {
    assert.equal(parkingKind(q), 'public');
  }
  for (const q of ['무료 주차장', '무료 공영 주차장', 'closest FREE  public parking', 'free car park']) {
    assert.equal(parkingKind(q), 'free');
  }
  for (const pos of [{}, { x: NaN, z: 0 }, { x: 0, z: Infinity }, { x: 999999, z: 0 }]) {
    assert.deepEqual(await search('parking', { parkingTile }, pos), []);
  }
  assert.deepEqual(await search('parking', { parkingTile }, origin, undefined, { chunks: { '0,0': {} } }), []);
  assert.deepEqual(await search('parking', { parkingTile }, origin, AbortSignal.abort()), []);
  assert.equal(parkingTile.mock.callCount(), 0);
  assert.equal(fetch.mock.callCount(), 0);
});

test('3 km includes exact edge across a tile boundary, with stable order and no duplicates', async () => {
  const views = new Map([
    ['-1,0', tile(lot(30000, 0, '서쪽'), lot(29999, 0, '반경 밖'))],
    ['0,-1', tile(lot(0, 30000, '북쪽'))],
    ['0,0', tile(lot(30000, 0, '동쪽'), lot(30001, 0, '다음'), lot(0, 30000, '남쪽'),
      lot(2, 2, '종점->기점', 8), lot(2, 2, '종점→기점', 8), lot(5, 0, '혼합', 16),
      lot(2, 0, '민영', 1), lot(3, 0, '공유', 32), lot(1, 0, '<img>'), lot(-1, 1, '잘못된 좌표'))]
  ]);
  const traffic = { parkingTile: (x, z) => views.get(x + ',' + z) || false };
  const rows = await search('parking', traffic);
  assert.deepEqual(rows.map(r => r[0]), ['종점→기점', '혼합', '서쪽', '북쪽', '동쪽', '남쪽']);
  assert.deepEqual(rows[0], ['종점→기점', '공영주차장, 유료 주차, 등록 주차면 21면, 지도상 위치', 'p', .2, .2]);
  assert.deepEqual(await search('무료 공영주차장', traffic), rows.slice(2));
  const masked = await search('무료 주차장', traffic, origin, undefined, { chunks: { '-6,0': {} } });
  assert.deepEqual(masked, rows.slice(3));
});

test('warm traffic views are borrowed, results detach and unloading cannot leave stale hits', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
  const row = tile(...Array.from({ length: 33 }, (_, i) => lot(330 - 10 * i, 0, '공영' + i)));
  let loaded = true;
  const traffic = { parkingTile: (i, j) => loaded && !i && !j && row };
  const rows = await search('parking', traffic);
  assert.equal(rows.length, 14);
  assert.deepEqual(rows.map(r => r[3]), Array.from({ length: 14 }, (_, i) => i + 1));
  loaded = false;
  structuredClone(row.buffer, { transfer: [row.buffer] });
  assert.equal(rows[0][0], '공영32');
  assert.deepEqual(await search('parking', traffic), []);
  assert.equal(fetch.mock.callCount(), 0);
});

test('index fallback filters absent cells, tolerates broken traffic, reads sequentially and cancels', async t => {
  const traffic = { parkingTile() { throw Error('traffic detached'); } };
  const calls = [];
  let active = 0, max = 0, abort;
  t.mock.method(globalThis, 'fetch', async (path, { signal }) => {
    calls.push(path);
    active++;
    max = Math.max(active, max);
    await Promise.resolve();
    active--;
    if (path.endsWith('.json')) return Response.json({ 'parking-std': '-1_-1,-1_0,0_-1,0_0' });
    if (abort) {
      assert.equal(signal, abort.signal);
      abort.abort();
    }
    if (path.endsWith('-1_-1.bin')) return new Response(new Uint8Array(65537));
    if (path.endsWith('-1_0.bin')) return new Response(new Uint8Array(24));
    if (path.endsWith('0_-1.bin')) return new Response(null, { status: 404 });
    return new Response(tile(lot(10, 0, '정상')));
  });
  assert.deepEqual((await search('주차장', traffic)).map(r => r[0]), ['정상']);
  assert.equal(max, 1);
  assert.equal(calls.length, 5);
  assert.equal(calls[0], 'assets/data/parked-tiles.json');
  assert.equal(calls[4], 'assets/data/parking-std/p_0_0.bin');
  calls.length = 0;
  assert.deepEqual(await search('주차장', {}, { x: -90000, z: -90000 }), []);
  assert.equal(calls.length, 1);
  calls.length = 0;
  abort = new AbortController();
  assert.deepEqual(await search('주차장', { parkingTile: () => true }, origin, abort.signal), []);
  assert.equal(calls.length, 1);
});

test('phone suggestions and direct GPS travel use the same real Yanggu pin without other tile reads', async t => {
  const path = new URL('../public/data/parking-std/p_14_-10.bin', import.meta.url);
  const data = readFileSync(path), view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const saved = [], visits = [];
  const ids = 'srch,inp,list,cur,nv,kk,t0';
  const elements = new Map(ids.split(',').map(id => ['sw-' + id, { dataset: { f: '' } }]));
  const doc = { getElementById: id => elements.get(id) };
  const traffic = { parkingTile: (i, j) => i === 14 && j === -10 && view };
  const prev = { game: globalThis.__game, doc: globalThis.document };
  globalThis.document = doc;
  globalThis.__game = { traffic };
  t.after(() => { globalThis.document = prev.doc; globalThis.__game = prev.game; });
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
  const { createSearchManager } = make({
    getSh: () => ({ ui: { srch: { ids } } }), ldJ: () => [], svJ: (_, rows) => saved.push(...rows),
  });
  const mgr = createSearchManager({
    manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 110950 }, chunks: {} },
    st: { pos: { x: 88734, z: -58922 }, mode: 'walk' }, map: {},
    teleport: (...args) => visits.push(args),
  });
  const rows = await mgr.suggest('free parking');
  assert.deepEqual(rows[0], ['전원예식장', '공영주차장, 무료 주차, 등록 주차면 13면, 지도상 위치', 'p', 88734.2, -58922.2]);
  assert.equal(visits.length, 0);
  assert.ok((await mgr.teleportByInput('무료 공영 주차장')).ok);
  assert.deepEqual(visits[0].slice(0, 3), [88734.2, -58922.2, rows[0][0]]);
  assert.equal(visits[0][5].approach, true);
  assert.deepEqual(saved[0].slice(0, 5), rows[0]);
  assert.equal(fetch.mock.callCount(), 0);
});

test('numbered public parking and a separate location hint stay legible in English', async () => {
  const { parkingTitle } = await import('../public/app-ext/search-civic-query.js');
  const translate = text => ({ 읍내리: 'Eumnaeri (읍내리)', 충청OA앞: 'In front of Chungcheong OA' })[text] ?? text;
  assert.equal(parkingTitle('읍내리 제7공영주차장(충청OA앞)', translate),
    'Eumnaeri Public Parking No. 7 (In front of Chungcheong OA)');
  assert.equal(parkingTitle('제2공영주차장', translate), 'Public Parking No. 2');
  assert.equal(parkingTitle('시청공영주차장', translate), '시청 공영주차장');
});
