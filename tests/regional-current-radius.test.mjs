import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { regionalGuide } from '../public/app-ext/regional/guide.js';
import { MAX_PAGES } from '../public/app-ext/regional/indexing.js';

const origin = () => ({ x: 30, z: -10 });
const act = (action, previous, pos = origin(), overrides = {}) => regionalGuide(action, {
  previous, pos, signal: new AbortController().signal, query: '', enN: s => s, ...overrides
});
const visit = (action, ...args) => act('access:' + action, ...args);

function serve(t, get) {
  const requests = [];
  const saved = globalThis.fetch;
  t.after(() => { globalThis.fetch = saved; });
  globalThis.fetch = async (url, options) => {
    requests.push(String(url));
    return Response.json(get(url, options));
  };
  return requests;
}

const fixture = pages => url => {
  if (url.pathname.endsWith('regional-index.json')) return {
    version: 1, sources: { pharmacy: 'semas' },
    nearby: { pharmacy: pages.map((_, i) => [-50000, -50000, 50000, 50000, String(i).padStart(20, '0')]) }
  };
  return pages[Number(url.pathname.split('/').at(-1).slice(0, 20))];
};
const point = (distance, name = String(distance)) => [name, 30 + distance, -10, 'pharmacy'];

test('an optional search freezes a game position, keeps unrestricted search and never creates a stop', async t => {
  const calls = serve(t, fixture([[0, 2000, 2001, 10000, 10001, 30000, 30001].map(d => point(d))]));
  const pos = origin();
  const menu = await act('menu');
  assert.match(menu.head, /access:current"/);
  assert.match(menu.head, /data-region="pharmacy"/);
  const picker = await visit('current', menu, pos);
  assert.deepEqual(picker.rows, []);
  assert.match(picker.head, /access:currentfind:pharmacy/);
  assert.equal(calls.length, 0);
  pos.x += 50000;
  const close = await visit('currentfind:pharmacy', picker, pos);
  assert.equal(calls.length, 2);
  assert.deepEqual(close.rows.map(r => r[0]), ['0', '2000']);
  assert.equal(close.rows[1][5], 'E');
  const wider = await visit('currentradius:10000', close, pos);
  assert.equal(wider.rows.length, 4);
  const widest = await visit('currentradius:30000', wider, pos);
  assert.equal(widest.rows.length, 6);
  assert.equal(calls.length, 2);
  const choose = await visit('choose', widest);
  const trip = await visit('start:1', choose);
  assert.deepEqual(trip.rows, [close.rows[1].slice(0, 5)]);
  assert.deepEqual((await visit('tripkeep', trip)).tripUpdate, trip.rows);
  const back = await visit('results', trip);
  assert.deepEqual(back.rows, widest.rows);
  assert.equal((await visit('currentradius:2000', back)).rows.length, 2);
  assert.equal((await visit('currenttypes', back)).pager.current.origin.x, 30);
  assert.equal(calls.length, 2);
  const unrestricted = await act('pharmacy', menu);
  assert.equal(unrestricted.rows.at(-1)[0], '30001');
});

test('ties and additional leaves are reachable, and paging keeps the original scope', async t => {
  const calls = serve(t, fixture([
    Array.from({ length: 16 }, (_, i) => point(2000, '약국' + i)), [], [], [point(300, '세번째')]
  ]));
  const first = await visit('currentfind:pharmacy', await visit('current'));
  assert.equal(calls.length, MAX_PAGES + 1);
  assert.match(first.head, /일부 지역/);
  assert.equal(first.rows.length, 14);
  const second = await visit('currentpage:next', first);
  assert.deepEqual(second.rows.map(r => r[0]), ['약국14', '약국15']);
  assert.equal(calls.length, 1 + MAX_PAGES, 'Reuse the same three leaves on the next screen');
  const third = await visit('currentpage:next', second);
  assert.deepEqual(third.rows.map(r => r[0]), ['세번째']);
  assert.doesNotMatch(third.head, /currentpage:next/);
  const previous = await visit('currentpage:prev', third);
  assert.deepEqual(previous.rows, second.rows);
  assert.deepEqual((await visit('currentpage:prev', previous)).rows, first.rows);
  assert.equal(calls.filter(url => url.endsWith('regional-index.json')).length, 1);
});

test('invalid controls, malformed positions and cancelled requests never leak into actions', async t => {
  const controller = new AbortController();
  const calls = serve(t, url => {
    controller.abort();
    return fixture([])(url);
  });
  const picker = await visit('current');
  for (const command of ['currentfind:__proto__', 'currentfind:../clinic', 'currentradius:NaN',
    'current:extra', 'currentpage:prev', 'currenttypes:foo', 'currentfind:pharmacy:next']) {
    await assert.rejects(visit(command, picker));
  }
  await assert.rejects(visit('current', undefined, { x: NaN, z: 0 }));
  await assert.rejects(visit('currentfind:pharmacy', { rows: [] }));
  assert.equal(calls.length, 0);
  await assert.rejects(visit('currentfind:pharmacy', picker, origin(), { signal: controller.signal }), { name: 'AbortError' });
  assert.equal(calls.length, 1);
});

test('a Goseong village gate with no search pin reaches Cheongho Pharmacy only after widening', async t => {
  const calls = serve(t, url => JSON.parse(readFileSync(url)));
  const picker = await visit('current', undefined, { x: 125808, z: -107788 });
  const near = await visit('currentfind:pharmacy', picker);
  assert.deepEqual(near.rows, []);
  assert.doesNotMatch(near.head, /access:choose/);
  assert.match(near.head, /이 반경/);
  const n = calls.length;
  assert.ok(n <= MAX_PAGES + 1);
  const wide = await visit('currentradius:10000', near);
  assert.equal(calls.length, n);
  assert.equal(wide.rows[0][0], '청호약국');
  assert.match(wide.rows[0][1], /강원 고성군/);
  assert.deepEqual(wide.rows[0].slice(3, 5), [127588, -103532]);
  assert.equal(wide.rows[0][5], 'SE');
});

test('changing services at a village reuses only local boxes and releases them on departure', async t => {
  const calls = serve(t, url => JSON.parse(readFileSync(url)));
  const indexes = () => calls.filter(p => p.endsWith('regional-index.json')).length;
  const origin = { x: 169530, z: -21957 };
  const picker = await visit('current', undefined, origin);
  const initial = await visit('currentfind:bus', picker);
  const second = await visit('currentpage:next', initial);
  const wide = await visit('currentradius:30000', second);
  const moved = { x: 343822, z: 2808 };
  const types = await visit('currenttypes', wide, moved);
  assert.equal(types.pager.current.result, undefined);
  assert.ok(types.directory.count <= 128);
  assert.equal(types.directory.ko, undefined);
  assert.equal(types.directory.en, undefined);
  const other = await visit('currentfind:pharmacy', types, moved);
  assert.equal(indexes(), 1);
  assert.deepEqual(other.pager.current.origin, origin);
  assert.equal((await visit('choose', initial)).access.base.directory, undefined);
  const restart = await visit('current', other, moved);
  assert.equal(restart.directory, undefined);
  assert.deepEqual(restart.pager.current.origin, moved);
  const fresh = await visit('currentfind:pharmacy', await visit('current', undefined, origin));
  assert.deepEqual(other.rows, fresh.rows);
  assert.equal(indexes(), 2);
});

test('an oversized local directory falls back to a fresh read without losing matches', async t => {
  const pages = Array.from({ length: 129 }, (_, i) => [point(i)]);
  const calls = serve(t, fixture(pages));
  const first = await visit('currentfind:pharmacy', await visit('current'));
  assert.equal(first.directory, undefined);
  const again = await visit('currentfind:pharmacy', await visit('currenttypes', first));
  assert.deepEqual(again.rows, first.rows);
  assert.equal(calls.filter(p => p.endsWith('regional-index.json')).length, 2);
});
