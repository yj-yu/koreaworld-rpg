import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { bindLots, loadLots } from '../public/journey/daily-markets/parking-data.js';

const region = '강원';
const toXZ = (lat, lon) => [lon, lat];
const target = { name: '중앙시장', x: 128, z: 37 };
const rows = [
  { ...target, x: 129 }, { ...target, z: 38 }, { ...target, name: '동부시장' }, target,
];
const paid = ['공영주차장', 1280, 370, 1, 12, 0];
const free = ['하천주차장', 1300, 370, 0, 24, 2];
const link = [target.name, 37000000, 128000000, paid, free];
const page = { v: 1, region, rows: [link] };
const bind = markets => bindLots(page, region, markets, toXZ);

// Distance sorting can move the matching row. Do not attach parking to a
// namesake or a different market at the same position.
for (const markets of [rows, rows.toReversed()]) {
  const lots = bind(markets);
  assert.deepEqual([...lots.keys()], [target]);
  assert.equal(lots.get(target).nearest.name, paid[0]);
  assert.equal(lots.get(target).free.name, free[0]);
}
assert.throws(() => bind(rows.slice(0, -1)), /Stale market link/);
assert.throws(() => bind([...rows, { ...target }]), /Ambiguous market link/);
assert.throws(() => bindLots({ ...page, rows: [link, link] }, region, rows, toXZ), /Stale/);
assert.throws(() => bind(Array(201).fill(target)), /Invalid parking page/);

const saved = { fetch, setTimeout, clearTimeout };
const owner = new AbortController();
const load = () => loadLots(region, rows, toXZ, owner.signal);
try {
  let deadline, request, finish;
  globalThis.setTimeout = (fn, ms) => {
    assert.equal(ms, 15000);
    deadline = fn;
    return fn;
  };
  globalThis.clearTimeout = id => {
    assert.equal(id, deadline);
    deadline = undefined;
  };
  globalThis.fetch = async (url, { signal }) => {
    assert.match(url.pathname, /market-parking\/gw\.json$/);
    request = signal;
    return { ok: true, json: () => new Promise(resolve => { finish = resolve; }) };
  };
  const pending = load();
  await Promise.resolve();
  deadline();
  await assert.rejects(pending, /timeout/);
  assert.equal(request.aborted, true);
  assert.equal(owner.signal.aborted, false);
  assert.equal(deadline, undefined);
  assert.equal(getEventListeners(owner.signal, 'abort').length, 0);

  globalThis.fetch = async () => ({ ok: true, json: async () => page });
  const recovered = await load();
  finish({ ...page, rows: [] });
  await Promise.resolve();
  assert.deepEqual(recovered, bind(rows));
  assert.equal(deadline, undefined);
  assert.equal(getEventListeners(owner.signal, 'abort').length, 0);
  owner.abort();
  globalThis.fetch = assert.fail;
  await assert.rejects(load(), { name: 'AbortError' });
} finally {
  Object.assign(globalThis, saved);
}
