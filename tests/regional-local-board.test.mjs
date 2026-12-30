import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { busGuide } from '../public/app-ext/regional/access/bus.js';
import { bucket, COUNT } from '../public/app-ext/regional/access/bus-page.js';
import { localGuide } from '../public/app-ext/regional/access/local-guide.js';
import { REGIONS } from '../public/app-ext/regional/access/local-cells.js';
import { roadBoard, decodeRoad } from '../public/app-ext/regional/access/local-board.js';
import { roadRows } from '../scripts/regional-bus-guide/roads.mjs';
import { snapshot } from '../public/app-ext/regional/access/trip.js';

const file = key => JSON.parse(readFileSync('public/' + key + '.json'));
const pin = (name, x, z) => [name, '버스 정류장, 추정 위치', 'p', x, z];
const key = (name, x, z) => JSON.stringify([name, x, z]);

test('a Seongsan ride still identifies its boarding point after editing and resuming', async t => {
  const reads = [];
  const context = {
    assetUrl: f => 'https://assets.test/' + f, enN: n => n,
    signal: new AbortController().signal
  };
  t.mock.method(globalThis, 'fetch', async url => {
    const { pathname, protocol } = new URL(url);
    if (protocol === 'file:') return new Response(readFileSync(url));
    reads.push(pathname);
    return new Response(readFileSync('public' + pathname));
  });
  const stops = [['출발', '', 'p', -5400, 454683], ['도착', '', 'p', -36900, 478572]];
  const list = await localGuide('localleg', '0', { stops }, context);
  const i = list.access.rides.findIndex(r => r.no === '500-2');
  const detail = await localGuide('localride', String(i), list.access, context);
  const trip = await localGuide('localadd', '', detail.access, context);
  const [start, at, arrival] = snapshot(trip.access.stops);
  assert.equal(at[0], '성산고등학교');
  assert.deepEqual(at[6], { bus: 'jeju/-1_56' });
  const board = anchor => busGuide('bus', '', { stops: [start, anchor] }, context);
  reads.length = 0;
  assert.equal((await board(at.slice(0, 5))).access.links.length, 0, 'never guess a shelter match');
  assert.equal(reads.length, 1);
  reads.length = 0;
  const next = await board(at);
  const page = bucket(at[3], at[4]);
  assert.deepEqual(reads, ['/korea/bus-links/' + page + '.json', '/korea/bus-links/road_' + page + '.json']);
  const index = next.access.links.findIndex(o => o.row[0] === '성산항입구');
  const choice = await busGuide('busnext', String(index), next.access, context);
  assert.match(choice.head, /500-2/);
  const added = await busGuide('busadd', '', choice.access, context);
  assert.deepEqual(added.access.stops.at(-1)[6], { ...at[6], roadOnly: true });
  assert.equal(reads.length, 2);
  reads.length = 0;
  assert.ok((await board(arrival)).access.links.length);
  assert.equal(reads.length, 1, 'existing shelter page wins even for a road pin');
});

test('Yuseong Spa Station exit 6 crosses a tile on line 655 and reopens exit 5', async t => {
  const paths = [];
  t.mock.method(globalThis, 'fetch', async url => {
    paths.push(url.pathname);
    return new Response(readFileSync(url));
  });
  const context = { signal: new AbortController().signal, enN: n => n };
  const source = [...pin('유성온천역6번출구', 32097, 134435), '', { bus: 'chungcheong/4_16' }];
  const open = state => busGuide('bus', '', state, context);
  const start = await open({ base: {}, stops: [source] });
  assert.deepEqual(start.access.links[0].lines, ['655']);
  const detail = await busGuide('busnext', '0', start.access, context);
  const trip = await busGuide('busadd', '', detail.access, context);
  const [, next] = snapshot(trip.access.stops);
  assert.deepEqual(next, [...pin('유성온천역5번출구', 31937, 134496), '', { bus: 'chungcheong/3_16', roadOnly: true }]);
  const onward = await open(trip.access);
  assert.ok(onward.access.links.some(o => o.row[0] === '유성자이아파트' && o.lines.includes('655')));
  assert.equal(paths.length, 3);
  assert.ok(paths[2].endsWith('/road_' + bucket(next[3], next[4]) + '.json'));
  const legacy = next.slice();
  legacy[6] = { bus: next[6].bus };
  const fallback = await open({ base: {}, stops: [legacy] });
  assert.equal(paths.length, 5);
  assert.deepEqual(onward.access.links, fallback.access.links);
  assert.ok(paths.every(p => p.includes('/korea/bus-links/')));
});

test('untrusted locators never select another asset and an abort prevents the fallback read', async t => {
  const controller = new AbortController();
  const context = { signal: controller.signal };
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async () => { reads++; throw Error('unexpected read'); });
  const at = bus => [...pin('A', 10, 20), '', { bus }];
  for (const source of ['../other/0_0', 'seoul/0_0', 'jeju/1_0', 'jeju/0_0?x', 'jeju/0_0/extra']) {
    assert.deepEqual(await roadBoard(at(source), context), []);
  }
  controller.abort();
  await assert.rejects(roadBoard(at('jeju/0_0'), context), { name: 'AbortError' });
  assert.equal(reads, 0);
});

test('only adjoining indices on the same service connect, confirmed beats estimated', () => {
  const row = (estimate, parts, id = 'a') => [id, '23', 0, 0, 0, 0, estimate, 0, 0, 0, parts];
  const s = [[0, 0, 0, 0, 'A'], [500, 0, 0, 0, 'B'], [10, 0, 0, 0, 'A']];
  const r = [row(1, [[0, 0, 0], [2, 0, 1], [4, 0, 2, 1]])];
  const links = routes => [...roadRows('jeju', [['0_0', { s, r: routes }]])].find(([, x]) => x === 0)?.[3] ?? [];
  r.push(row(0, [[1, 0, 1]], 'b'));
  assert.deepEqual(links(r), []);
  r.push(row(1, [[0, 0, 0, 1]], 'c'), row(0, [[0, 0, 0, 1]], 'd'));
  assert.deepEqual(links(r), [['B', 50, 0, ['23'], [], 0]]);
  assert.throws(() => links([row(1, [[0, 0, 0, 3]])]));
  assert.throws(() => links(Array(641).fill(r[0])));
});

test('rounded tile edges preserve source identity and reject malformed targets', () => {
  const a = [...pin('A', 8000, 10), '', { bus: 'jeju/0_0' }];
  const link = ['B', 1, 0, ['23'], [], '1_0'];
  const row = ['A', 8000, 10, [link]];
  const pages = [[...row, 'jeju/1_0'], [...row, 'jeju/0_0']];
  assert.deepEqual(decodeRoad(pages.slice(0, 1), a), []);
  assert.equal(decodeRoad(pages, a)[0].row[6].bus, 'jeju/1_0');
  link[1] = 0;
  link[2] = 1;
  link[5] = 1;
  assert.throws(() => decodeRoad(pages, a), /Ambiguous road tile/);
  link[1] = 1;
  link[2] = 0;
  for (const bad of [0, 2, '0_0', '1_0/extra', '../1_0', '1_0?x', null]) {
    link[5] = bad;
    assert.throws(() => decodeRoad(pages, a));
  }
});

test('nationwide road-only boards resolve to actual consecutive stops', t => {
  const known = new Set(), projected = new Map();
  for (let i = 0; i < COUNT; i++) {
    for (const row of file('korea/bus-links/road_' + i)) projected.set(row[4] + key(...row), row);
    for (const [name, x, z, exits] of file('korea/bus-links/' + i)) if (exits.length) known.add(key(name, x, z));
  }
  let boards = 0, directions = 0;
  for (const region of REGIONS) {
    const base = 'bus/' + region + '/';
    let added = 0;
    for (const cell of file(base + 'index')) {
      const tile = file(base + 't_' + cell);
      const expected = new Map();
      const location = offset => {
        const [x, z, , , name] = tile.s[offset];
        return [name, Math.round(x / 10), Math.round(z / 10)];
      };
      for (const service of tile.r) for (const part of service[10]) {
        for (let i = 2; i + 1 < part.length; i++) {
          const [name, x, z] = location(part[i]);
          const id = key(name, x, z);
          if (known.has(id) || /[<>\p{Cc}\p{Cf}]/u.test(name)) continue;
          const [label, u, v] = location(part[i + 1]);
          if (x === u && z === v) continue;
          if (!expected.has(id)) expected.set(id, new Set());
          expected.get(id).add(key(label, u, v));
        }
      }
      for (const [id, targets] of expected) {
        const point = JSON.parse(id);
        const source = region + '/' + cell;
        const at = [...pin(...point), '', { bus: source }];
        const links = decodeRoad([projected.get(source + id)], at);
        const actual = new Set(links.map(({ row: q }) => key(q[0], q[3], q[4])));
        // No previous destination can disappear. The full boundary corpus
        // additionally checks exact equality including all new calls.
        for (const target of targets) assert.ok(actual.has(target), source + ' lost ' + target);
        added++;
        directions += links.length;
      }
    }
    assert.ok(added > 0, region);
    boards += added;
  }
  t.diagnostic(boards + ' additional regional road pins, ' + directions + ' directed next stops');
  assert.ok(boards > 45000 && directions > 60000);
});

test('Jinbu search continues on 228 via Songjeong without a redundant shelter lookup', async t => {
  const files = [];
  t.mock.method(globalThis, 'fetch', async url => {
    files.push(url.pathname.split('/').at(-1));
    return new Response(readFileSync(url));
  });
  const context = { signal: new AbortController().signal, enN: name => name };
  const start = pin('진부역', 140690, -8683);
  const open = state => busGuide('bus', '', state, context);
  const first = await open({ base: {}, stops: [start] });
  const direction = first.access.links.findIndex(e => e.row[0] === '송정리' && e.lines.includes('228'));
  assert.ok(direction >= 0);
  const choice = await busGuide('busnext', String(direction), first.access, context);
  const trip = await busGuide('busadd', '', choice.access, context);
  const stops = snapshot(trip.access.stops);
  const at = stops.at(-1);
  assert.deepEqual(at[6], { bus: 'gangwon/17_-2', roadOnly: true });
  const next = await open({ base: {}, stops });
  assert.ok(next.access.links.some(e => e.row[0] === '호명리마을회관' && e.lines.includes('228')));
  assert.deepEqual(files, [bucket(start[3], start[4]) + '.json', 'road_' + bucket(at[3], at[4]) + '.json']);
});
