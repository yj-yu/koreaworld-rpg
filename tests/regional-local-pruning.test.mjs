import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canStillRide, planTiles } from '../public/app-ext/regional/access/local-cells.js';
import { findLocal } from '../public/app-ext/regional/access/local-search.js';
import { bestRides, collectTile } from '../public/app-ext/regional/access/local-rides.js';

const pin = (x, z) => ['마을', '', 'p', x, z];
const tile = (key, region = 'jeolla') => ({ key, region });

test('remaining files must reach both ends within one operator, including rounded tile edges', () => {
  const a = pin(-9200, 0), b = pin(17200, 0);
  const files = [tile('-2_-1'), tile('-1_-1'), tile('1_0')];
  assert.ok(canStillRide(files, 1, a, b));
  assert.ok(!canStillRide(files, 2, a, b));
  assert.ok(!canStillRide(files, 1, pin(-9202, 0), b));
  assert.ok(!canStillRide(files, 1, a, pin(17201, -100)));
  files[2].region = 'gangwon';
  assert.ok(!canStillRide(files, 1, a, b));
  assert.ok(canStillRide([tile('0_0')], 0, pin(-1200, 0), pin(9200, 8000)));
});

test('an empty first tile can leave a complete ride in later files', async t => {
  const files = [tile('0_0'), tile('1_0'), tile('2_0')];
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(String(url));
    return Response.json({ s: [], r: [] });
  });
  await findLocal(pin(7900, 0), pin(16400, 0), { signal: new AbortController().signal }, { files });
  assert.equal(requests.length, 2);
  assert.match(requests[1], /t_1_0\.json$/);
});

test('village searches match full tile reads across the regional network', async t => {
  const read = path => JSON.parse(readFileSync('public/' + path + '.json'));
  const grid = read('app-ext/regional/bus-cells');
  const index = read('app-ext/regional-index');
  const pins = kind => index.nearby[kind].flatMap(box =>
    read('korea/regional-pages/' + box.at(-1))).map(([name, x, z]) => [name, '', 'p', x, z]);
  const boards = pins('board');
  const context = { signal: new AbortController().signal };
  let reads = 0, planned = 0, matched = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    reads++;
    return new Response(readFileSync(url));
  });
  for (const a of pins('hamlet').filter((_, i) => i % 8 === 0)) {
    const distance = b => Math.hypot(a[3] - b[3], a[4] - b[4]);
    const b = boards.reduce((near, row) => distance(row) < distance(near) ? row : near);
    const plan = planTiles(grid, a, b);
    const routes = new Map();
    for (const { region, key } of plan.files) {
      planned++;
      collectTile(routes, region, read('bus/' + region + '/t_' + key), a, b, key);
    }
    const expected = bestRides(routes, a, b);
    if (expected.length) matched++;
    const result = await findLocal(a, b, context, plan);
    assert.deepEqual(result.rides, expected.slice(0, 12), a[0]);
    assert.equal(result.partial, plan.partial || expected.length > 12);
  }
  t.diagnostic(JSON.stringify({ planned, reads, matched }));
  assert.ok(matched > 0 && reads < planned);
});

test('a live neighbour cannot keep a stranded operator alive or consume an onward tile', async t => {
  const files = [tile('0_0'), tile('0_0', 'gangwon'), tile('2_0'), tile('2_0', 'gangwon')];
  const requests = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const name = String(url);
    requests.push(name);
    const start = name.endsWith('t_0_0.json');
    const s = [[start ? 30000 : 190000, 40000, 0, 0, start ? '첫 정류장' : '종점']];
    const r = name.includes('/jeolla/') ? [] :
      [['A', '21', 0, '', '', 0, 0, [300, 900, 4], 0, 0, [[start ? 0 : 2, 0, 0]]]];
    return Response.json({ s, r });
  });
  const a = pin(3000, 4000), b = pin(19000, 4000);
  const next = { files: [tile('2_0')], routes: new Map(), end: pin(22000, 4000) };
  const result = await findLocal(a, b, { signal: new AbortController().signal }, { files, next });
  assert.equal(requests.length, 3);
  assert.ok(requests.every(url => !url.endsWith('/jeolla/t_2_0.json')));
  assert.deepEqual(next.files, [tile('2_0')]);
  assert.equal(result.rides[0].no, '21');
  assert.equal(result.rides[0].hops, 2);
  assert.equal(result.rides[0].access, 0);
});
