import assert from 'node:assert/strict';
import { collectCity } from '../tools/tago/collect.mjs';
import { createClient } from '../tools/tago/client.mjs';
import { normalizeCity, validateArrivals } from '../tools/tago/normalize.mjs';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const stop = (id, lon) => ({ nodeid: id, nodenm: 'Station', gpslati: 36.1, gpslong: lon });
const a = stop('A', 127), b = stop('B', 127.005), c = stop('C', 127.0051);
const at = (node, nodeord, updowncd) => ({ ...node, nodeord, updowncd });
const rows = [at(b, '2', 0), at(c, 1, 1), at(a, 1, 0), at(a, 2, 1)];
const routes = [{ routeid: 'r', routeno: 0, routetp: '농어촌버스' }];
const fixtures = {
  getCtyCodeList: [{ citycode: 25, cityname: 'City' }],
  getRouteNoList: routes,
  getSttnNoList: [a, b, c],
  getRouteAcctoThrghSttnList: rows,
  getSttnAcctoArvlPrearngeInfoList: [{ routeid: 'r', nodeid: 'C', arrtime: 12, arrprevstationcnt: 1 }]
};
const wait = async () => {};
const response = body => Response.json({ response: { header: { resultCode: '00' }, body } });
const calls = [];
const key = 'test+fixture=';
const transport = async (url, options) => {
  const op = url.pathname.split('/').at(-1);
  const params = url.searchParams;
  calls.push(op);
  assert.equal(options.redirect, 'error');
  assert.equal(params.get('serviceKey'), key);
  assert.equal(params.get('_type'), 'json');
  const items = fixtures[op];
  if (op === 'getCtyCodeList') return response({ items: { item: items[0] } });
  assert.equal(params.get('cityCode'), '25');
  if (op === 'getRouteAcctoThrghSttnList') assert.equal(params.get('routeId'), 'r');
  if (op === 'getSttnAcctoArvlPrearngeInfoList') assert.equal(params.get('nodeId'), 'C');
  const pageNo = Number(params.get('pageNo'));
  const data = items.slice((pageNo - 1) * 2, pageNo * 2);
  return response({ totalCount: String(items.length), pageNo, items: { item: data.length === 1 ? data[0] : data } });
};

{
  const client = createClient({ key: encodeURIComponent(key), wait, transport });
  const { pack, report } = await collectCity(client, '25', 1);
  assert.equal(pack.id, 'tago-25');
  assert.equal(pack.routes.length, 2);
  assert.equal(pack.stops.length, 3);
  assert.deepEqual(pack.routes.map(r => [r.direction, r.stops.map(i => pack.stops[i].id)]),
    [['down', ['C', 'A']], ['up', ['A', 'B']]]);
  assert.equal(pack.routes[0].kind, 'rural');
  assert.equal(pack.routes[0].name, '0');
  assert.equal(report.crossChecked, 4);
  assert.equal(report.arrivals.matched, 1);
  assert.equal(report.requests, 7);
  assert.ok(!JSON.stringify({ pack, report }).includes(key));
  assert.ok(pack.routes.every(r => !r.departures));
  assert.equal(createPlanner(pack).board(0, 400)[0].estimated, true);
  assert.deepEqual(validateArrivals(pack, [{ nodeId: 'A', rows: [
    { nodeid: 'A', routeid: 'unknown', arrtime: 12, arrprevstationcnt: 1 },
    { nodeid: 'A', routeid: 'r', arrtime: -1, arrprevstationcnt: 1 }
  ] }]), { sampled: 1, matched: 0, unexpected: 1, invalid: 1, empty: 0 });
}

{
  const normalize = sequence => normalizeCity({ cityCode: '25', name: 'City',
    stations: [a, b], routes: [{ ...routes[0], rows: sequence }] });
  const { pack, report } = normalize([at(a, 1), at({ nodeid: 'B' }, 2), at(a, 3), at(a, 3)]);
  assert.equal(pack.routes[0].direction, 'loop');
  assert.equal(report.recoveredFromCatalog, 1);
  assert.deepEqual(pack.routes[0].stops, [0, 1, 0]);
  for (const sequence of [
    [at(a, 1), at(b, 3)],
    [at(a, 1), at(b, 1)],
    [at(a, 1), at(stop('B', 128), 2)],
    [at(a, 1, 0), at(b, 2)],
    [at(a, 1), at({ nodeid: 'X' }, 2), at(c, 3)]
  ]) {
    const rejected = normalize(sequence);
    assert.equal(rejected.pack.routes.length, 0);
    assert.equal(rejected.pack.stops.length, 0);
    assert.equal(rejected.report.rejected.length, 1);
  }
}

{
  const read = transport => createClient({ key, wait, transport }).read('routes');
  let attempt = 0;
  assert.deepEqual(await read(async () => ++attempt === 1
    ? new Response('', { status: 503 }) : response({ totalCount: 0, items: '' })), []);
  assert.equal(attempt, 2);
  await assert.rejects(read(async () => response({ totalCount: 4, items: '' })), /incomplete/);
  await assert.rejects(read(async () => response({ totalCount: 1, pageNo: 2 })), /pagination/);
  await assert.rejects(read(async () => { throw new Error(key); }), /failed after retries: routes$/);
  await assert.rejects(read(async () => Response.json({ response: { header: { resultCode: 30, resultMsg: key } } })), /API error: routes$/);
  await assert.rejects(read(async () => new Response(key)), /invalid JSON for routes$/);
  assert.throws(() => createClient({ key: '' }), /TAGO_SERVICE_KEY/);
  await assert.rejects(collectCity({}, '../'), /city code/);
}
console.log('[PASS] TAGO pagination, direction, station checks, arrival audit, credential-safe errors');
