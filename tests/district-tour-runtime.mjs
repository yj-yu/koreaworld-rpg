import { requestSites, siteFile } from '../public/journey/district-sites-data.js';
import { readFileSync } from 'node:fs';
import { getEventListeners } from 'node:events';
import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createTourCore } from '../public/journey/tour-core.js';
import { circuitIndex, projectCircuit, resolveDistrict, filterCircuits } from '../public/journey/district-tour-core.js';
import { encode, decode } from '../public/journey/save-code.js';

const toXZ = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const cities = CITY_DATA.cities;
const position = { x: 0, z: 0 };
const index = circuitIndex(cities, position, toXZ, {});
const resolve = async id => resolveDistrict(id, cities, toXZ);
assert.ok(index.length >= 120);
assert.equal(new Set(index.map(x => x.province)).size, 9);
assert.equal(await resolve('district:없는 도시'), null);
assert.equal(await resolve('부산'), null);

// Formal and historical names use the same routes and completion state.
const provinceNames = {
  강원: ['강원특별자치도', '강원도'], 경기: ['경기도'],
  경남: ['경상남도'], 경북: ['경상북도'], 제주: ['제주특별자치도', '제주도'],
  전남: ['전라남도'], 전북: ['전북특별자치도', '전라북도'],
  충남: ['충청남도'], 충북: ['충청북도'],
};
for (const entry of index) {
  const county = entry.city.id.split(' ')[1];
  for (const prefix of provinceNames[entry.province]) {
    const query = prefix + ' ' + county + ' ' + entry.row[1][0];
    assert.deepEqual(filterCircuits(index, { query }), [entry], query);
  }
}
for (const [query, id] of [
  ['강원도 ㅇㅇㄱ ㅈㄹ', '강원 영월군'],
  ['전라남도 담양군 남희정', '전남 담양군'],
  ['경상남도함안말이산', '경남 함안군'],
]) {
  assert.deepEqual(filterCircuits(index, { query }).map(item => item.city.id), [id]);
}
assert.equal(filterCircuits(index, { query: '전라북도 담양군 남희정' }).length, 0);
assert.equal(filterCircuits(index, { province: '충남', query: '전라남도 담양군' }).length, 0);

const completed = {};
for (const [i, item] of index.entries()) {
  if (i) assert.ok(item.distance >= index[i - 1].distance);
  const route = projectCircuit(item.row, item.city, toXZ);
  const first = route.stops[0];
  assert.ok(filterCircuits(index, { query: first.name, province: item.province }, x => x).includes(item));
  assert.equal(item.distance, Math.hypot(first.x, first.z));
  const save = {};
  const core = createTourCore([], save);
  assert.equal(core.start(route.id, route), route);
  assert.equal(core.step(first.x + 130, first.z, 1), null);
  assert.equal(core.step(first.x, first.z, 2).done, false);
  assert.equal(core.step(first.x, first.z, 3), null);
  const draft = structuredClone(save);
  createTourCore([], draft);
  assert.deepEqual(draft, save, 'preparing an import must not discard the route');
  const restored = createTourCore([], draft, resolve);
  await restored.restore();
  assert.deepEqual(restored.got, [0]);
  assert.deepEqual(restored.next().stop, route.stops[1]);
  for (const stop of route.stops.slice(1).reverse()) {
    const event = restored.step(stop.x, stop.z, 4);
    assert.equal(event.done, stop === route.stops[1]);
  }
  assert.equal(restored.active, null);
  assert.equal(restored.next(), null);
  assert.equal(restored.saved.done[route.id], 4);
  assert.equal(restored.step(first.x, first.z, 5), null);
  if (i % 2 === 0) completed[route.id] = 4;
}
const sorted = circuitIndex(cities, position, toXZ, completed);
const done = filterCircuits(sorted, { query: '', status: 'done' }, x => x);
assert.equal(done.length, Object.keys(completed).length);
assert.ok(filterCircuits(sorted, { query: 'district name' }, x => x === sorted[0].city.id ? 'District-Name' : x).includes(sorted[0]));

// A municipality and one of its stops can be typed together, including
// the province for the two counties named Goseong.
const translations = new Map([['강원 고성군', 'Gangwon Goseong-gun'], ['간성전통시장', 'Ganseong Traditional Market']]);
let calls = 0;
const en = text => { calls++; return translations.get(text) || text; };
const search = (query, province) => filterCircuits(index, { query, province }, en).map(item => item.city.id);
assert.deepEqual(search('강원 고성군 간성전통시장'.normalize('NFD')), ['강원 고성군']);
assert.deepEqual(search('고성군간성전통시장'), ['강원 고성군']);
assert.deepEqual(search('경남고성군간성전통시장'), []);
assert.deepEqual(search('강원고성군간성전통시장', '경남'), []);
assert.deepEqual(search('간성전통시장왕곡마을'), []);
assert.deepEqual(search('ㄱㅇ ㄱㅅㄱ ㄱㅅㅈㅌㅅㅈ'), ['강원 고성군']);
assert.deepEqual(search('강원 고성군 간ㅅ전ㅌ시장'), ['강원 고성군']);
assert.deepEqual(search('ㄱㄴ 고성군 ㄱㅅㅈㅌㅅㅈ'), []);
assert.deepEqual(search('강원 고성군 ㄱㅅㅈㅌㅅㅈㅇㄱㅁㅇ'), []);
assert.deepEqual(search('강원 고성군 ㄱ.*시장'), []);
assert.equal(calls, 0);
assert.deepEqual(search('Gangwon Goseong-gun Ganseong Traditional Market'), ['강원 고성군']);
assert.deepEqual(search('Gangwon Goseong-gun ㄱㅅㅈㅌㅅㅈ'), ['강원 고성군']);
const once = calls;
assert.deepEqual(search('강원 고성군 Ganseong'), ['강원 고성군']);
assert.deepEqual(search('gangwon goseonggun 간성전통시장'), ['강원 고성군']);
assert.ok(once > 0);
assert.equal(calls, once);
for (const { city, row } of index) {
  for (const [name] of row.slice(1)) assert.ok(search(city.id + name).includes(city.id));
}

assert.deepEqual(filterCircuits(index, { query: 'Ganseong' }, x => x), []);

const route = projectCircuit(index[0].row, index[0].city, toXZ);
const save = { tour: { active: { id: route.id, got: [1], order: route.stops.map(s => s.name) }, done: completed } };
const decoded = await decode(await encode(save));
assert.ok(JSON.stringify(decoded).includes(route.id));
const legacy = { id: '기존', stops: route.stops };
for (const action of ['stop', 'replace']) {
  let finish;
  const deferred = new Promise(resolve => { finish = resolve; });
  const core = createTourCore([legacy], structuredClone(save), () => deferred);
  const pending = core.restore();
  assert.ok(core.pending);
  assert.equal(core.startIfIdle(legacy.id), null);
  assert.equal(core.startIfIdle(route.id, route), null);
  assert.deepEqual(core.saved.active, save.tour.active);
  if (action === 'stop') core.stop();
  else core.start(legacy.id);
  finish(route);
  await pending;
  assert.equal(core.active, action === 'stop' ? null : legacy);
  assert.deepEqual(core.got, []);
}
const offline = createTourCore([legacy], structuredClone(save), async () => { throw Error('offline'); });
await offline.restore();
assert.equal(offline.active, null);
assert.deepEqual(offline.saved.active, save.tour.active);
assert.equal(offline.startIfIdle(legacy.id), null);
offline.stop();
assert.equal(offline.startIfIdle(legacy.id), legacy);
let retry = false;
const recover = createTourCore([legacy], structuredClone(save), async () => {
  if (!retry) throw Error('offline');
  return route;
});
await recover.restore();
retry = true;
await recover.restore();
assert.equal(recover.pending, null);
assert.equal(recover.active, route);
assert.deepEqual(recover.got, [1]);
assert.equal(recover.startIfIdle(legacy.id), null);
assert.deepEqual(recover.got, [1]);
// A failed facilities lookup must not close the route or poison its next attempt.
{
  const entry = index.find(it => it.city.id === '전남 담양군');
  const tour = projectCircuit(entry.row, entry.city, toXZ);
  const file = new URL('../public/journey/district-sites/' + siteFile(entry.city.id), import.meta.url);
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const parent = new AbortController();
  const { signal } = parent;
  // Older mobile WebViews expose abort events without throwIfAborted or reason.
  Object.defineProperties(signal, {
    throwIfAborted: { value: undefined }, reason: { value: undefined },
  });
  const timers = new Set();
  const original = { setTimeout, clearTimeout };
  try {
    globalThis.setTimeout = (callback, ms) => {
      assert.equal(ms, 15000);
      timers.add(callback);
      return callback;
    };
    globalThis.clearTimeout = callback => timers.delete(callback);
    for (const stage of ['headers', 'body']) {
      let release, child, started = false;
      const slow = new Promise(resolve => { release = resolve; });
      const pending = requestSites(tour, toXZ, signal, (url, options) => {
        child = options.signal;
        assert.equal(url.href, file.href);
        if (stage === 'headers') return slow;
        return { ok: true, json() { started = true; return slow; } };
      });
      await Promise.resolve();
      assert.equal(started, stage === 'body');
      assert.equal(timers.size, 1);
      [...timers][0]();
      await assert.rejects(pending, /timeout/);
      assert.ok(child.aborted && !signal.aborted);
      release(stage === 'headers' ? { ok: true, json: () => data } : data);
      const retry = await requestSites(tour, toXZ, signal, () => ({ ok: true, json: () => data }));
      assert.deepEqual(retry, data.circuits);
      assert.equal(timers.size, 0);
      assert.equal(getEventListeners(signal, 'abort').length, 0);
    }
    const pending = requestSites(tour, toXZ, signal, () => new Promise(() => {}));
    parent.abort();
    await assert.rejects(pending, { name: 'AbortError' });
    await assert.rejects(requestSites(tour, toXZ, signal, assert.fail), { name: 'AbortError' });
    assert.equal(timers.size, 0);
  } finally {
    Object.assign(globalThis, original);
  }
}
// Restoration owns the provincial pack request until it is replaced.
{
  const id = 'district:walk:경기 가평군';
  const saved = { tour: { active: { id, got: [] }, done: { '경기 가평군': 1 } } };
  const original = globalThis.fetch;
  const reads = [];
  let startRead;
  const requested = () => new Promise(resolve => { startRead = resolve; });
  globalThis.fetch = (url, { signal }) => {
    assert.ok(url.pathname.endsWith('/walk-local/gg.json'));
    reads.push(signal);
    startRead();
    return new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(Error('closed')), { once: true });
    });
  };
  try {
    const first = requested();
    const core = createTourCore([legacy], saved, (key, signal) =>
      resolveDistrict(key, cities, toXZ, signal));
    await first;
    for (let i = 0; i < 20; i++) assert.equal(core.pending.id, id);
    assert.equal(reads.length, 1);
    const firstLoad = core.restore();
    assert.equal(core.restore(), firstLoad);
    assert.equal(reads.length, 1);
    assert.equal(reads[0].aborted, false);
    // A save import replaces the active record, even for the same ID.
    saved.tour.active = { id, got: [] };
    const second = requested();
    const retrying = core.restore();
    assert.ok(reads[0].aborted);
    await second;
    assert.equal(reads[1].aborted, false);
    assert.equal(core.start(legacy.id), legacy);
    assert.ok(reads[1].aborted);
    await Promise.all([firstLoad, retrying]);
    assert.equal(core.active, legacy);
    assert.equal(core.saved.active.id, legacy.id);
  } finally {
    globalThis.fetch = original;
  }
}

// A stop just beyond the square, on the circle or diagonally outside
// must never count. In overlapping circles take one stop per visit.
{
  const stops = [{ name: '가', x: 0, z: 0 }, { name: '나', x: 0, z: 0 }, { name: '다', x: 500, z: 0 }];
  const core = createTourCore([{ id: '행선지', stops }], {});
  core.start('행선지');
  for (const [x,z] of [[120,0],[0,-120],[72,96],[90,90],[-121,0],[NaN,0]]) {
    assert.equal(core.step(x, z), null);
  }
  assert.equal(core.step(72,95.999).i, 0);
  assert.equal(core.step(0,0).i, 1);
  assert.equal(core.step(0,0), null);
  assert.equal(core.step(500,0).done, true);
}
console.log('[PASS] district circuits, navigation, completion, save restore and interrupted loading', index.length);
