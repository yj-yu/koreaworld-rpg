import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { noDirectReturn, coachOptions, visitLinks, pairs, insertRide, transfers } from '../public/app-ext/regional/access/link-pairs.js';
import { linkGuide } from '../public/app-ext/regional/access/link-guide.js';
import { changeDetails, transferPins, checkRoutes, directory } from '../public/app-ext/regional/access/coach-data.js';

const read = key => readFileSync('public/korea/coach-links/' + key + '.json', 'utf8').replaceAll('\r\n', '\n');
const data = directory(JSON.parse(read('index')));
const graph = JSON.parse(read(data.direct));
const boards = data.pages.flatMap(([, hash]) => JSON.parse(read(hash)));
const place = ([name, x, z]) => [name, '', 'p', x, z];

test('a late origin tied on walking can win on span at the exact radius', () => {
  const places = Array.from({ length: 8 }, (_, i) => ['West ' + i, -30000, 0, 1]);
  places.push(['East', 30000, 0, 1], ['Outside', 30001, 0, 1],
    ['Change', 50000, 0, 1], ['Arrival', 100000, 0, 0]);
  const links = Array(10).fill(btoa(String.fromCharCode(11)));
  links.push(btoa(String.fromCharCode(12)), '');
  const search = () => transfers({ places, pages: [] }, { v: 1, links, pages: [] },
    ['Start', '', 'p', 0, 0], place(places[11]));
  assert.deepEqual(search().map(p => p.from), [8, 0, 1, 2, 3, 4, 5, 6]);
  // Direct service excludes only that origin, even at a shared interchange.
  links[0] = btoa(String.fromCharCode(11, 1));
  assert.deepEqual(search().map(p => p.from), [8, 1, 2, 3, 4, 5, 6, 7]);
});

test('a transfer that is also a nearby origin is decoded once and keeps both roles', () => {
  const places = [['A', 0, 0, 1], ['B', 1000, 0, 1], ['C', 50000, 0, 0]];
  const graph = { v: 1, pages: [], links: ['', '', ''] };
  const reads = [];
  // A goes to B, B goes to C. C has no departures.
  for (const from of [0, 1]) Object.defineProperty(graph.links, from, {
    get() { reads.push(from); return btoa(String.fromCharCode(from + 2)); }
  });
  const search = () => coachOptions({ places, pages: [] }, graph, place(places[0]), place(places[2]));
  const { results, changes } = search();
  assert.deepEqual(reads, [0, 1]);
  assert.deepEqual(results, [{ from: 1, to: 2, start: 1000, end: 0, total: 1000 }]);
  assert.deepEqual(changes, [{ from: 0, via: 1, to: 2, start: 0, end: 0, total: 0, span: 50000 }]);
  search();
  assert.deepEqual(reads, [0, 1, 0, 1], 'no terminal cache survives the guide action');
});

test('one-change results match actual directed boards without loops or direct alternatives', t => {
  const edges = boards.map(rows => new Set(rows.flatMap(row => row[4].map(call => call[0]))));
  const distance = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]);
  // Independent reference based on the physical stop, not the generated pairs.
  const shared = data.places.map(([name, x, z], id) =>
    data.places.findIndex(([n, u, v], i) => i !== id && name === n && x === u && z === v));
  const kerbs = boards.map(() => new Set());
  for (const [id, rows] of boards.entries()) {
    for (const [, , x, z, calls] of rows) {
      kerbs[id].add([x, z].join());
      for (const [to, u, v] of calls) kerbs[to].add([u, v].join());
    }
  }
  for (const town of ['전주', '아산', '원주', '속초', '운천', '제천']) {
    const id = data.places.findIndex(p => p[0] === town);
    const label = town + (town === '운천' ? '시외' : '고속') + '버스터미널';
    const other = data.places.findIndex(p => p[0] === label);
    assert.ok(kerbs[id].size);
    assert.deepEqual(kerbs[id], kerbs[other], town);
    shared[id] = other;
    shared[other] = id;
  }
  for (const [id, other] of shared.entries()) assert.equal(data.twins[id] ?? -1, other);
  const hub = id => shared[id] < 0 ? id : Math.min(id, shared[id]);
  let recovered = 0;
  for (const [i, a] of data.places.entries()) {
    const b = data.places[(97 * i + 53) % data.places.length];
    const candidates = [];
    for (const [from, row] of edges.entries()) {
      const x = data.places[from], start = distance(a, x);
      if (start > 30000) continue;
      for (const via of row) {
        const other = shared[via];
        const calls = other < 0 || row.has(other) ? edges[via] : new Set([...edges[via], ...edges[other]]);
        for (const to of calls) {
          if (from === to || row.has(to)) continue;
          if (hub(via) === hub(to)) continue;
          const peer = shared[to];
          if (row.has(peer) && distance(data.places[peer], b) <= 30000) continue;
          const y = data.places[to], end = distance(y, b);
          if (end > 30000) continue;
          const mid = data.places[via];
          candidates.push([start + end, distance(x, mid) + distance(mid, y), start, from, to, via]);
        }
      }
    }
    candidates.sort((x, y) => {
      for (let j = 0; j < x.length; j++) if (x[j] !== y[j]) return x[j] - y[j];
      return 0;
    });
    const { results, changes: options } = coachOptions(data, graph, place(a), place(b));
    assert.deepEqual(results, pairs(data, graph, place(a), place(b)));
    const unique = new Map();
    for (const candidate of candidates) {
      const key = [candidate[3], hub(candidate[4]), data.places[candidate[4]][0], hub(candidate[5])].join();
      if (!unique.has(key)) unique.set(key, candidate);
    }
    assert.deepEqual(options.map(p => [p.total, p.span, p.start, p.from, p.to, p.via]), [...unique.values()].slice(0, 8));
    if (options.length && !results.length) recovered++;
  }
  t.diagnostic(recovered + ' searches with transfers but no nearby direct service');
  assert.ok(recovered > 0);
});

test('Taein, Sinbuk and Jeonju use the second timetable only for the onward ride', async t => {
  const signal = new AbortController().signal;
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    reads++;
    return new Response(readFileSync(url));
  });
  for (const [start, mid, end] of [
    ['동서울', '태인', '신태인'], ['신태인', '태인', '서울호남'], ['강진', '신북', '목포'],
    ['정안휴게소', '전주고속버스터미널', '금마'],
  ]) {
    const from = data.places.findIndex(p => p[0] === start), to = data.places.findIndex(p => p[0] === end);
    const { results, changes } = coachOptions(data, graph, place(data.places[from]), place(data.places[to]));
    const match = q => q.from === from && q.to === to;
    assert.ok(!results.some(match));
    const options = changes.filter(q => match(q) && data.places[q.via][0] === mid);
    assert.equal(options.length, 1);
    const [q] = options;
    assert.notEqual(q.boardAt, q.via);
    assert.equal(data.twins[q.via], q.boardAt);
    reads = 0;
    const { first, second } = await changeDetails(data, q, { signal });
    assert.ok(reads > 0 && reads <= 2);
    assert.equal(first.row[4][first.at][0], q.via);
    assert.equal(second.row[4][second.at][0], to);
    assert.ok(boards[q.boardAt].some(r => JSON.stringify(r) === JSON.stringify(second.row)));
  }
});

test('same names alone cannot join different terminals', () => {
  const ids = data.places.flatMap(([name], i) => name === '장평' ? [i] : []);
  assert.ok(ids.length >= 2);
  const [x, y] = ids;
  assert.throws(() => directory({ ...data, twins: { [x]: y, [y]: x } }), /shared terminal/);
});

test('Pyeongchang to Uljin retries without losing Gangneung, then inserts only the transfer pin', async t => {
  const controller = new AbortController();
  const context = { signal: controller.signal, enN: s => s };
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (++calls === 3) return new Response('', { status: 503 });
    return new Response(readFileSync(url));
  });
  const stops = ['평창', '울진'].map(label => place(data.places.find(p => p[0] === label)));
  const run = (command, state) => linkGuide(command, '0', state.access, context);
  const list = await run('linkleg', { access: { stops } });
  const menu = await run('linkchanges', list);
  assert.equal(calls, 2);
  assert.match(menu.head, /평창 → 강릉 → 울진/);
  const failure = await run('linkvia', menu);
  assert.match(failure.head, /role=alert/);
  const details = await run('linkvia', failure);
  assert.match(details.head, /강릉 \/ 환승 승강장 간 추정 직선거리 0 m/);
  const trip = await run('linkviaadd', details);
  assert.deepEqual(trip.access.stops.map(p => p[0]), ['평창', '강릉', '울진']);
  assert.deepEqual(trip.access.stops[0], stops[0]);
  assert.deepEqual(trip.access.stops[2], stops[1]);
  assert.equal((await run('linkchanges', details)).head, menu.head);
  assert.equal(calls, 6);
  const selector = await run('linktransfer', { access: { stops } });
  assert.match(selector.head, /linktransferleg:0/);
  const viaMenu = await run('linktransferleg', selector);
  assert.equal(viaMenu.head, menu.head);
  assert.equal(calls, 8);
  controller.abort();
  await assert.rejects(run('linkvia', menu), { name: 'AbortError' });
});

test('same-page transfers reuse one download, prefer shared kerbs and reject a missing second leg', async t => {
  const sample = { places: [['A', 0, 0, 2], ['B', 100, 0, 1], ['C', 200, 0, 0]],
    pages: [[0, '01234567890123456789']] };
  const page = [
    [[9, '1', 0, 0, [[1, 110, 0]], 0], [8, '2', 0, 0, [[1, 90, 0]], 0]],
    [[8, '3', 90, 0, [[2, 200, 0]], 0]], []
  ];
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return Response.json(page); });
  const run = () => changeDetails(sample, { from: 0, via: 1, to: 2 }, { signal: new AbortController().signal });
  const match = await run();
  assert.equal(calls, 1);
  assert.equal(match.first.row[1], '2');
  assert.equal(match.gap, 0);
  page[1][0][2] = 93;
  assert.equal((await run()).gap, 3);
  page[1][0][4] = [[0, 0, 0]];
  await assert.rejects(run(), /no longer served/);
});

test('the mobile lookup contains exactly the downstream calls in every board', t => {
  assert.ok(Buffer.byteLength(read(data.direct)) <= 32768);
  assert.equal(createHash('sha256').update(read(data.direct)).digest('hex').slice(0, 20), data.direct);
  assert.equal(graph.links.length, data.places.length);
  const edges = new Set();
  for (const [from, rows] of boards.entries()) {
    const expected = new Set(checkRoutes(data, from, rows).flatMap(row => row[4].map(call => call[0])));
    const actual = [];
    visitLinks(graph.links[from], from, boards.length, to => {
      actual.push(to);
      edges.add(from + ':' + to);
    });
    assert.deepEqual(actual, [...expected].sort((a, b) => a - b));
  }
  const oneWay = [...edges].filter(key => !edges.has(key.split(':').reverse().join(':')));
  t.diagnostic(edges.size + ' directed pairs, ' + oneWay.length + ' without reverse');
  assert.ok(oneWay.length);
});

test('nearby pairs agree with exhaustive endpoint distances including arrival-only stops', t => {
  const distance = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]);
  let found = 0;
  for (const [from, a] of data.places.entries()) {
    const b = data.places[boards[from][0]?.[4].at(-1)[0] ?? 0];
    const all = [];
    for (const [i, rows] of boards.entries()) {
      const start = distance(a, data.places[i]);
      if (start > 30000) continue;
      const targets = new Set(rows.flatMap(row => row[4].map(call => call[0])));
      for (const j of targets) {
        const end = distance(b, data.places[j]);
        if (end <= 30000) all.push([start + end, start, i, j]);
      }
    }
    all.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || x[3] - y[3]);
    const ranked = pairs(data, graph, place(a), place(b));
    if (ranked.length) found++;
    assert.deepEqual(ranked.map(p => [p.total, p.start, p.from, p.to]), all.slice(0, 8));
  }
  t.diagnostic(found + ' origins with candidates');
});

test('corrupt link pages cannot alias a different route or loop infinitely', () => {
  for (const bytes of [[0], [1], [128, 1], [129], [129, 128], [135, 1]]) {
    assert.throws(() => visitLinks(Buffer.from(bytes).toString('base64'), 0, 614, () => {}));
  }
  const a = place(data.places[0]);
  assert.throws(() => pairs(data, { ...graph, pages: [] }, a, a));
  const pages = graph.pages.slice();
  pages[0] = [pages[0][0], 'stale'];
  assert.throws(() => transfers(data, { ...graph, pages }, a, a), /Stale coach links/);
});

test('inserting a ride keeps endpoints, original order and the stop cap', () => {
  const [a, b, c, d, e, f] = data.places.slice(0, 6).map(place);
  assert.deepEqual(insertRide([a, b, e], 1, [c, d]), [a, b, c, d, e]);
  assert.deepEqual(insertRide([a, b, e], 1, [b, d]), [a, b, d, e]);
  assert.deepEqual(insertRide([a, b, e], 1, [b, e]), [a, b, e]);
  assert.throws(() => insertRide([a, b, e, f], 1, [c, d]));
  assert.throws(() => insertRide([a, b, e], 1, [a, d]));
});

test('selecting a leg loads two bounded files, details one, backtracking none', async t => {
  const controller = new AbortController();
  const context = { signal: controller.signal, enN: s => s };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const key = url.pathname.split('/').pop().split('.')[0];
    calls.push(key);
    return new Response(read(key));
  });
  const stops = ['평창', '강릉'].map(label => place(data.places.find(p => p[0] === label)));
  const run = (action, state) => linkGuide(action, '0', state, context);
  const list = await run('linkleg', { stops });
  assert.deepEqual(calls, ['index', data.direct]);
  assert.equal(list.access.graph, undefined);
  const details = await run('linkpair', list.access);
  assert.match(details.head, /평창 → 강릉/);
  assert.doesNotMatch(details.head, /반대로 잇는 직행버스/);
  assert.equal((await run('linklist', details.access)).head, list.head);
  assert.equal(calls.length, 3);
  controller.abort();
  await assert.rejects(run('linkleg', { stops }), { name: 'AbortError' });
});

test('Jumunjin to Pohang records the actual departure, shared transfer and final kerb without another read', async t => {
  const context = { signal: new AbortController().signal, enN: s => s };
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    reads++;
    return new Response(readFileSync(url));
  });
  const stops = ['주문진', '포항고속버스터미널'].map(label => place(data.places.find(p => p[0] === label)));
  const menu = await linkGuide('linktransferleg', '0', { stops }, context);
  const detail = await linkGuide('linkvia', '0', menu.access, context);
  assert.match(detail.head, /access:linkride"/);
  assert.match(detail.head, /access:linkviaadd"/);
  assert.doesNotMatch(detail.head, /access:linkbays"/);
  const before = reads;
  const trip = await linkGuide('linkride', '', detail.access, context);
  assert.deepEqual(trip.access.stops.map(([name, , , x, z]) => [name, x, z]), [
    ['주문진', 163001, -35350], ['주문진', 162988, -35351], ['강릉', 167746, -20907],
    ['포항', 209338, 172313], ['포항고속버스터미널', 210832, 170810]
  ]);
  assert.equal(stops.length, 2);
  const again = await linkGuide('linkride', '', detail.access, context);
  assert.deepEqual(again.access.stops, trip.access.stops);
  assert.equal(reads, before);
});

test('Goyang to Julpo keeps both Jeongeup kerbs or just the alighting point when space is short', async t => {
  const controller = new AbortController();
  const context = { signal: controller.signal, enN: s => s };
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const [a, b] = ['고양', '줄포'].map(label => place(data.places.find(p => p[0] === label)));
  async function open(stops, leg) {
    const menu = await linkGuide('linktransferleg', String(leg), { stops }, context);
    return linkGuide('linkvia', '0', menu.access, context);
  }
  const first = ['첫 장소', '', 'p', 1000, 3000], last = ['마지막', '', 'p', 1100, 3200];
  const detail = await open([first, a, b], 1);
  assert.match(detail.head, /access:linkbays"/);
  assert.doesNotMatch(detail.head, /access:linkride"/);
  const trip = await linkGuide('linkbays', '', detail.access, context);
  const [, , off, on] = trip.access.stops;
  assert.deepEqual(off.slice(3), [-11705, 221094]);
  assert.deepEqual(on.slice(3), [-11718, 221101]);
  assert.deepEqual(trip.access.stops, [first, a, off, on, b]);
  const short = await open([first, a, b, last], 1);
  assert.doesNotMatch(short.head, /access:link(bays|ride)"/);
  assert.match(short.head, /access:linkviaadd"/);
  await assert.rejects(linkGuide('linkbays', '', short.access, context), /Too many stops/);
  assert.deepEqual((await linkGuide('linkviaadd', '', short.access, context)).access.stops, [first, a, off, b, last]);
  const repeated = await open([off, a, b], 1);
  assert.doesNotMatch(repeated.head, /access:link(bays|ride|viaadd)"/);
  controller.abort();
  await assert.rejects(linkGuide('linkbays', '', detail.access, context), { name: 'AbortError' });
});

test('return guidance follows the reverse stop IDs on every actual coach board', () => {
  const destinations = boards.map(rows => new Set(rows.flatMap(row => row[4].map(([id]) => id))));
  let missing = 0;
  for (const [from, ends] of destinations.entries()) for (const to of ends) {
    const pair = { from, to, returnRow: graph.links[to] };
    const absent = !destinations[to].has(from);
    assert.equal(noDirectReturn(data.places, pair), absent, from + ' -> ' + to);
    if (absent) missing++;
  }
  assert.ok(missing > 0);
});

test('a different stop of the same name does not prove a return, nor does invalid data prove its absence', () => {
  const places = [['A', 1, 2, 1], ['B', 3, 4, 1], ['A', 5, 6, 1]];
  const missing = returnRow => noDirectReturn(places, { from: 0, to: 1, returnRow });
  assert.ok(missing(btoa(String.fromCharCode(3))));
  assert.equal(missing(btoa(String.fromCharCode(1))), false);
  for (const invalid of [undefined, '', '?', btoa(String.fromCharCode(2)), btoa(String.fromCharCode(250))]) {
    assert.equal(missing(invalid), false);
  }
});

test('Hamyang to Baengmudong shows a game-only return warning with no additional download', async t => {
  const context = { signal: new AbortController().signal, enN: s => s };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url.pathname);
    return new Response(readFileSync(url));
  });
  const stops = ['함양', '백무동'].map(label => place(data.places.find(p => p[0] === label)));
  const list = await linkGuide('linkleg', '0', { stops }, context);
  const details = await linkGuide('linkpair', '0', list.access, context);
  assert.match(details.head, /함양 → 백무동/);
  assert.match(details.head, /게임에서 이 두 정류장을 반대로 잇는 직행버스는 없습니다/);
  assert.equal((await linkGuide('linklist', '', details.access, context)).head, list.head);
  assert.equal(calls.length, 3);
});

test('Gaeyang to Cheongju Airport via Incheon keeps both pinned endpoints on a tie', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const context = { signal: new AbortController().signal };
  const id = name => data.places.findIndex(p => p[0] === name);
  const route = { from: id('개양'), via: id('인천'), to: id('청주국제공항') };
  const stops = [
    ['개양', '고속버스, 추정 위치', 'p', 99519, 266985],
    ['청주국제공항', '공항버스, 추정 위치', 'p', 45700, 93512]
  ];
  const normal = await changeDetails(data, route, context);
  const match = await changeDetails(data, route, context, stops, 0);
  assert.equal(match.gap, normal.gap);
  assert.equal(match.hops, normal.hops);
  assert.equal(match.estimates, normal.estimates);
  const pins = transferPins(data, route, match, stops, 0);
  assert.equal(pins.middle.length, 2);
  assert.deepEqual(pins.all, pins.middle);
  stops[0][3]++;
  assert.deepEqual(await changeDetails(data, route, context, stops, 0), normal);
});

test('Gongju keeps the pinned intercity service when express coaches share its kerb', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const context = { signal: new AbortController().signal };
  const id = name => data.places.findIndex(p => p[0] === name);
  const route = { from: id('공주'), via: id('논산'), to: id('인천공항1터미널') };
  const stops = [
    ['공주', '시외버스, 추정 위치', 'p', 13732, 121776],
    ['인천공항1터미널', '공항버스, 추정 위치', 'p', -46413, 13036]
  ];
  const normal = await changeDetails(data, route, context);
  const match = await changeDetails(data, route, context, stops, 0);
  assert.equal(match.gap, normal.gap);
  assert.equal(match.hops, normal.hops);
  assert.equal(match.estimates, normal.estimates);
  assert.equal(transferPins(data, route, match, stops, 0).all.length, 2);
});

test('Suwon to Gimpo Airport via Ansan does not lose a usable kerb on a partial match', async t => {
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  const context = { signal: new AbortController().signal };
  const id = name => data.places.findIndex(p => p[0] === name);
  const route = { from: id('수원'), via: id('안산'), to: id('김포공항') };
  const stops = [
    ['수원', '시외버스, 추정 위치', 'p', 3626, 34992],
    ['김포공항', '공항버스, 추정 위치', 'p', -15046, 734]
  ];
  const original = await changeDetails(data, route, context);
  const match = await changeDetails(data, route, context, stops, 0);
  assert.deepEqual(match, original);
  assert.equal(transferPins(data, route, match, stops, 0).all.length, 2);
});

test('a direct call on the other arrival board must be within walking range', () => {
  const places = [
    ['A', 0, 0, 1], ['B', 50000, 0, 1], ['C', 70000, 0, 0], ['C express', 69999, 0, 0],
  ];
  const data = { places, pages: [], twins: { 2: 3, 3: 2 } };
  const graph = { v: 1, pages: [], links: [btoa('\x02\x02'), btoa('\x03'), '', ''] };
  const find = z => coachOptions(data, graph, place(places[0]), ['c', '', 'p', z, 0]);
  assert.equal(find(100000).changes.length, 1);
  const both = find(99999);
  assert.deepEqual(both.changes, []);
  assert.deepEqual(both.results.map(q => [q.from, q.to]), [[0, 3]]);
});

test('shared interchanges leave room for eight different routes on the same departure board', () => {
  const places = [['A', 0, 0, 1], ['C', 100000, 0, 0]];
  for (let i = 0; i < 9; i++) places.push(['B' + i, 50000, i, 1]);
  const data = { places, pages: [], twins: { 2: 3, 3: 2 } };
  const depart = btoa(String.fromCharCode(3, ...Array(8).fill(1)));
  const onward = btoa(String.fromCharCode(2));
  const graph = { v: 1, pages: [], links: [depart, '', ...Array(9).fill(onward)] };
  const options = transfers(data, graph, place(places[0]), place(places[1]));
  assert.deepEqual(options.map(q => q.via), [2, 4, 5, 6, 7, 8, 9, 10]);
  assert.ok(options.every(q => q.from === 0 && q.to === 1));
});

test('Icheon, Jeomchon and Gamgok keep a same-kerb connection at Goesan to Daesari', async t => {
  const signal = new AbortController().signal;
  const id = name => data.places.findIndex(p => p[0] === name);
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    reads++;
    return new Response(readFileSync(url));
  });
  for (const start of ['이천', '점촌', '감곡']) {
    const from = id(start), via = id('괴산'), to = id('대사리');
    const stops = [place(data.places[from]), place(data.places[to])];
    const options = transfers(data, graph, ...stops).filter(q =>
      q.from === from && q.via === via && (q.to === to || q.to === data.twins[to]));
    assert.equal(options.length, 1);
    const [q] = options;
    reads = 0;
    const detail = await changeDetails(data, q, { signal }, stops, 0);
    assert.ok(reads > 0 && reads <= 2);
    assert.equal(detail.gap, 0);
    const { row, at } = detail.second;
    assert.equal(row[4][at][0], data.twins[q.to]);
    const pins = transferPins(data, q, detail, stops, 0);
    assert.equal(pins.middle.length, 1);
    assert.ok(pins.all.length + stops.length <= 5);
    assert.deepEqual(pins.all.at(-1).slice(3), row[4][at].slice(1));
  }
});

test('arrival alternatives respect the selected interchange, label and required service', async t => {
  const places = [['A', 0, 0, 1], ['B', 100, 0, 1], ['B', 100, 0, 2],
    ['C', 200, 0, 0], ['C', 200, 0, 0]];
  const sample = { places, pages: [[0, '01234567890123456789']], twins: { 1: 2, 2: 1, 3: 4, 4: 3 } };
  const page = [
    [[9, 'in', 0, 0, [[1, 100, 0]], 0]],
    [[9, 'different board', 100, 0, [[3, 200, 0]], 0]],
    [[9, 'original', 120, 0, [[3, 200, 0]], 0], [9, 'peer', 103, 0, [[4, 210, 0]], 0]],
    [], [],
  ];
  t.mock.method(globalThis, 'fetch', async () => Response.json(page));
  const run = () => changeDetails(sample, { from: 0, via: 1, boardAt: 2, to: 3 }, {});
  assert.equal((await run()).second.row[1], 'peer');
  places[4][0] = 'C express';
  assert.equal((await run()).second.row[1], 'original');
  places[4][0] = 'C';
  places[4][1]++;
  assert.equal((await run()).second.row[1], 'original');
  places[4][1]--;
  page[2][0][4] = [[4, 200, 0]];
  await assert.rejects(run(), /no longer served/);
});

test('Gangneung via Chuncheon keeps both named Uncheon arrivals selectable', async t => {
  const id = name => data.places.findIndex(p => p[0] === name);
  const from = id('강릉'), via = id('춘천'), to = id('운천');
  const stops = [place(data.places[from]), place(data.places[to])];
  const routes = transfers(data, graph, ...stops).filter(q => q.from === from && q.via === via);
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync(url)));
  for (const arrival of [to, id('운천시외버스터미널')]) {
    const option = routes.find(q => q.to === arrival);
    assert.ok(option);
    const { second } = await changeDetails(data, option, {}, stops, 0);
    assert.equal(second.row[4][second.at][0], arrival);
  }
});
