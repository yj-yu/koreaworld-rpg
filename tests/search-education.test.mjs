import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { civicKinds, civicSearch } from '../public/app-ext/search-civic.js';

const json = name => JSON.parse(readFileSync(new URL('../public/' + name, import.meta.url)));
const manifest = json('chunks/manifest.json');
const index = json('app-ext/regional/education.json');
const pos = { x: 0, z: 100000 };
const table = (x, z, i = 0) => [x, z, x, z, String(i).padStart(20, '0')];

test('education subset is precisely the two named tables and their shared district labels', () => {
  const { nearby: { school, library }, areas } = json('app-ext/regional-index.json');
  assert.deepEqual(index, { school, library, areas });
  assert.ok(Buffer.byteLength(JSON.stringify(index) + '\n') <= 8192);
});

test('only explicit education categories request pages, no named place, broader meaning or Seoul', async t => {
  const reads = t.mock.method(globalThis, 'fetch', () => { throw Error('unexpected'); });
  for (const text of ['함평군 학교면', '학교면', '강진군도서관', '학교 앞', '학교역', '초등학교입구',
    '대학교', 'university', 'high school stadium', 'library cafe', '도서관 가는 버스', 'library card', 'sch']) {
    assert.deepEqual(civicKinds(text), []);
    assert.deepEqual(await civicSearch(text, pos, manifest), []);
  }
  for (const text of ['학교', 'nearest library', '고교']) {
    assert.deepEqual(await civicSearch(text, pos, { chunks: { '0,200': 1 } }), []);
    assert.deepEqual(await civicSearch(text, pos, manifest, AbortSignal.abort()), []);
  }
  assert.equal(reads.mock.callCount(), 0);
});

test('negative page seams, school levels, aliases, mixed campuses and source priority on ties', async t => {
  const a = table(-5000, pos.z), b = table(0, pos.z, 1), c = table(5001, pos.z, 2);
  const index = { school: [a, b, c], library: [b], areas: ['강원 평창군'] };
  const rows = [
    [['가초등학교', -5000, pos.z, 'school', 0], ['나중학교', -10, pos.z, 'school', 0]],
    [['다중학교', 10, pos.z, 'school', 0], ['다고등학교', 10, pos.z, 'school', 0],
     ['나중학교', 20, pos.z, 'school'], ['초등학교', 5001, pos.z, 'school'],
     ['<x>초등학교', 5, pos.z, 'school'], ['유령초등학교', null, pos.z, 'school'],
     ['작은도서관', 9, pos.z, 'library'], ['운영준비중 도서관', 8, pos.z, 'library']]
  ];
  const seen = [];
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.endsWith('education.json')) return Response.json(index);
    seen.push(url.href);
    return Response.json(rows[Number(url.pathname.split('/').at(-1).split('.')[0])]);
  });
  const find = async q => (await civicSearch(q, pos, manifest, undefined, p => new URL(p, 'https://assets.invalid/'))).map(r => r[0]);
  assert.deepEqual(await find('학교'), ['나중학교', '다중학교', '다고등학교', '가초등학교']);
  assert.equal(seen.length, 2);
  assert.ok(seen.every(url => url.startsWith('https://assets.invalid/korea/regional-pages/')));
  for (const q of ['학교 주변', 'Schools near me']) assert.equal((await find(q)).length, 4);
  for (const q of ['초교', '근처 초등학교', 'PRIMARY SCHOOL', 'closest elementary schools']) {
    assert.deepEqual(await find(q), ['가초등학교']);
  }
  assert.deepEqual(await find('가까운 중학교'), ['나중학교', '다중학교']);
  assert.deepEqual(await find('nearest high school'), ['다고등학교']);
  for (const q of ['library', 'libraries', '주변 도서관']) assert.deepEqual(await find(q), ['작은도서관']);
});

test('failure isolates one leaf, cancellation releases the shortlist before reading another', async t => {
  const boxes = [0, 1, 2].map(i => table(i, pos.z, i));
  let page = 0, active = 0, controller;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.endsWith('education.json')) return Response.json({ library: boxes, areas: [] });
    const i = page++;
    assert.equal(++active, 1);
    await Promise.resolve();
    active--;
    if (i === 1) return new Response(null, { status: 503 });
    controller?.abort();
    return Response.json([['책마을도서관' + i, i, pos.z, 'library']]);
  });
  const result = await civicSearch('library', pos, manifest);
  assert.equal(page, 3);
  assert.deepEqual(result.map(r => r[0]), ['책마을도서관0', '책마을도서관2']);
  page = 0;
  controller = new AbortController();
  assert.deepEqual(await civicSearch('library', pos, manifest, controller.signal), []);
  assert.equal(page, 1);
});

test('real suggestion and offline GPS select the same campus without a competing university or stop', async t => {
  registerHooks({ load(url, ctx, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    return next(url, ctx);
  } });
  const { createSearchManager } = await import('../src/search/index.js');
  const el = () => ({ dataset: { f: '' }, addEventListener() {}, querySelectorAll: () => [] });
  globalThis.document = { getElementById: el, body: el(), documentElement: { lang: 'ko' } };
  t.after(() => delete globalThis.document);
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const path = String(url).match(/(?:app-ext\/regional\/education|korea\/regional-pages\/[\da-f]+)\.json/)?.[0];
    if (!path) { requests.push(String(url)); return Response.json([]); }
    requests.push(path);
    return Response.json(json(path));
  });
  const [, x, z] = json('data/country/towns.json').towns.find(t => t[0] === '충남|홍성군|은하면');
  const visits = [];
  const pool = [{ n:'시립대학교', c:'u', x,z }, { n:'학교입구', c:'s', x,z }];
  const current = { x, z };
  let shops = 0, destinations = 0, world = 0;
  const streamer = { async enableKorea() {
    world++;
    return { async searchShops() { shops++; return []; } };
  } };
  const manager = createSearchManager({ manifest, st:{pos:current}, bridges:[], streamer,
    map:{pool, destinations() { destinations++; }},
    onToast() {}, teleport(...args) { visits.push(args); return true; } });
  const result = await manager.suggest('학교');
  assert.ok(requests.length >= 2 && requests.length <= 5);
  assert.ok(result.length > 0 && result.every(r => r[2] === 'p' && r[1].startsWith('학교')));
  assert.ok(result[0][1].includes('홍성군'));
  assert.deepEqual((await manager.suggest('nearby school')).map(r => r[0]), result.map(r => r[0]));
  await manager.teleportByInput('학교');
  assert.deepEqual(visits[0].slice(0, 3), [result[0][3], result[0][4], result[0][0]]);
  const library = await manager.suggest('library near me');
  assert.equal(library[0][0], '광천공공도서관');
  assert.deepEqual([shops, destinations, world], [0, 0, 0]);
  assert.ok(requests.every(p => p.includes('education.json') || p.includes('regional-pages/')));

  // A move during the async lookup must not navigate to the former town.
  const trip = manager.teleportByInput('도서관');
  current.x += 20000;
  assert.equal((await trip).ok, false);
  assert.equal(visits.length, 1);
  current.x = x;
  const stale = manager.suggest('학교');
  Object.assign(current, { x:0, z:0 });
  assert.deepEqual(await stale, []);
  Object.assign(current, { x, z });
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
  assert.deepEqual(await manager.suggest('학교'), []);
  assert.equal((await manager.teleportByInput('학교')).ok, false);
  assert.equal(visits.length, 1);
  // A specific name still uses the ordinary place index.
  assert.equal((await manager.suggest('시립대학교'))[0][0], '시립대학교');
  assert.ok(world > 0);
  // Seoul keeps the regular local search even for this exact category.
  Object.assign(current, { x:0, z:0 });
  assert.ok(manifest.chunks['0,0']);
  assert.ok((await manager.suggest('학교')).some(r => r[0] === '시립대학교'));
});
