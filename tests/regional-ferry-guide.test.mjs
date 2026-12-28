import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { labels } from '../public/app-ext/regional/place.js';
import { accessGuide } from '../public/app-ext/regional/access/guide.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file, import.meta.url)));
const pin = (name, x, z) => [name, '', 'p', x, z];
const context = stops => ({
  signal: new AbortController().signal, enN: s => s.replaceAll('<', '&lt;'),
  previous: { access: { base: { rows: [] }, stops } }
});
const ports = () => import('../public/harbours/ports.js');

test('only a ferry request loads the two pure modules, never harbour geometry', async () => {
  const loaded = [];
  const hooks = registerHooks({
    load(url, context, next) {
      loaded.push(url.split('/public/').at(-1));
      return next(url, context);
    }
  });
  try {
    const state = context([pin('A', 0, 0)]);
    assert.doesNotMatch((await accessGuide('access:back', state)).head, /access:ferry/);
    state.previous.access.stops.push(pin('B', 1, 0));
    assert.match((await accessGuide('access:back', state)).head, /access:ferry/);
    assert.deepEqual(loaded, []);
    state.previous = await accessGuide('access:ferry', state);
    assert.deepEqual(loaded.sort(), ['app-ext/regional/access/ferry.js', 'harbours/ports.js']);
    loaded.length = 0;
    const empty = await accessGuide('access:ferryleg:0', state);
    assert.match(empty.head, /맞는 항로가 없습니다/);
    assert.deepEqual(empty.rows, []);
    assert.deepEqual(loaded, []);
  } finally {
    hooks.deregister();
  }
});

function realBerths(PORTS) {
  const catalog = read('app-ext/regional-index.json');
  const nearest = new Map();
  const served = new Set();
  for (const boxes of Object.values(catalog.nearby)) for (const box of boxes) {
    const candidates = Object.entries(PORTS).filter(([, { at: [x, z] }]) =>
      x >= box[0] - 2000 && z >= box[1] - 2000 && x <= box[2] + 2000 && z <= box[3] + 2000);
    if (!candidates.length) continue;
    for (const row of read('korea/regional-pages/' + box.at(-1) + '.json')) {
      for (const [id, { at }] of candidates) {
        const gap = Math.hypot(row[1] - at[0], row[2] - at[1]);
        if (gap > 2000) continue;
        served.add(row);
        if (!nearest.has(id) || gap < nearest.get(id).gap) nearest.set(id, { gap, row });
      }
    }
  }
  return { nearest, served };
}

test('both directions of every playable sailing match real nearby regional pins', async t => {
  const { PORTS, LINES } = await ports();
  const { lines } = await import('../public/harbours/service.js');
  assert.deepEqual(lines.map(l => l.id), LINES.map(l => l.id));
  const { nearest, served } = realBerths(PORTS);
  assert.equal(nearest.size, Object.keys(PORTS).length);
  for (const line of lines) for (const reverse of [false, true]) {
    const ids = reverse ? [line.b, line.a] : [line.a, line.b];
    const stops = ids.map(id => Object.freeze(pin(...nearest.get(id).row.slice(0, 3))));
    const args = context(Object.freeze(stops));
    args.previous = await accessGuide('access:ferry', args);
    const result = await accessGuide('access:ferryleg:0', args);
    assert.ok(result.head.includes(ids.map(id => PORTS[id].name).join(' → ')), line.id);
    const fare = reverse ? line.back ?? line.fare : line.fare;
    assert.ok(result.head.includes(line.min + ' min / ' + fare.toLocaleString('en-US') + ' KRW'));
    assert.match(result.head, /직선거리/);
    assert.match(result.head, /결항/);
    assert.match(result.head, /평일 성인 편도/);
    assert.ok(result.head.includes(line.ship ? '크루즈선' : '여객선'));
    assert.deepEqual(result.rows, []);
    assert.equal(result.access.stops, stops);
    assert.deepEqual(Object.keys(result.access).sort(), ['base', 'stops']);
    const back = await accessGuide('access:back', { ...args, previous: result });
    assert.deepEqual(back.rows, stops);
  }
  t.diagnostic(JSON.stringify({ sailings: lines.length, berths: nearest.size, nearby: served.size }));
});

test('the two kilometre boundary is inclusive and approach distance must save travel', async () => {
  const { ferryLinks } = await import('../public/app-ext/regional/access/ferry.js');
  const network = {
    PORTS: { a: { name: 'A', at: [0, 0] }, b: { name: 'B', at: [8000, 0] },
      c: { name: 'A', at: [1000, 0] } },
    LINES: [{ a: 'a', b: 'b', min: 80, fare: 100 }, { a: 'c', b: 'b', min: 60, fare: 90 }]
  };
  const start = pin('Origin', 2000, 0);
  const ordered = ferryLinks(start, pin('End', 10000, 0), network);
  assert.deepEqual(ordered.map(r => [r.start, r.end, r.minutes]), [[1000, 2000, 60], [2000, 2000, 80]]);
  assert.deepEqual(ferryLinks(start, pin('Too far', 10001, 0), network), []);
  assert.deepEqual(ferryLinks(start, pin('Same distance', 6000, 0),
    { ...network, LINES: network.LINES.slice(0, 1) }), []);
});

test('reject invalid selections and cancelled requests and escape itinerary labels', async () => {
  const args = context([pin('<label>', 1, 0), pin('B', 2, 0), pin('C', 3, 0)]);
  const menu = await accessGuide('access:ferry', args);
  assert.match(menu.head, /access:ferryleg:1/);
  assert.doesNotMatch(menu.head, /<label>/);
  assert.match((await accessGuide('access:ferryleg:1', args)).head, /B → C/);
  for (const command of ['ferry:1', 'ferryleg', 'ferryleg:-1', 'ferryleg:01', 'ferryleg:2', 'ferryleg:0:1']) {
    await assert.rejects(accessGuide('access:' + command, args));
  }
  await assert.rejects(accessGuide('access:ferry', context([pin('A', 0, 0)])));
  const controller = new AbortController();
  const pending = accessGuide('access:ferryleg:0', { ...args, signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('port names and guide notices have English translations', async () => {
  const en = read('i18n/en.json');
  const { PORTS } = await ports();
  for (const p of Object.values(PORTS)) assert.equal(en[p.name], p.en);
  const args = context([pin('A', ...PORTS.incheon2.at), pin('B', ...PORTS.jawol.at), pin('C', 0, 0)]);
  for (const action of ['ferry', 'ferryleg:0', 'ferryleg:1']) {
    const { head } = await accessGuide('access:' + action, args);
    for (const [, label] of head.matchAll(/>([^<>]*[가-힣][^<>]*)</g)) {
      for (const part of label.trim().split(' → ')) assert.ok(en[part], part);
    }
  }
});

function sailContext(stops) {
  const args = { ...context(stops), labels, assetUrl: path => 'https://assets.example/' + path };
  return async action => (args.previous = await accessGuide('access:' + action, args));
}

test('all 18 directions can add a real destination near the far berth and preview the leg', async t => {
  const { PORTS, LINES } = await ports();
  const { nearest } = realBerths(PORTS);
  let reads = 0, directions = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).endsWith('/regional-index.json')) return Response.json(read('app-ext/regional-index.json'));
    const file = /^https:\/\/assets\.example\/(korea\/regional-pages\/[0-9a-f]{20}\.json)$/.exec(url);
    assert.ok(file, String(url));
    reads++;
    return Response.json(read(file[1]));
  });
  for (const line of LINES) for (const reverse of [false, true]) {
    const [from, to] = reverse ? [line.b, line.a] : [line.a, line.b];
    const origin = pin(...nearest.get(from).row.slice(0, 3));
    const destination = nearest.get(to).row;
    const next = sailContext(Object.freeze([origin]));
    assert.match((await next('back')).head, /access:sail"/);
    const menu = await next('sail');
    const label = PORTS[from].name + ' → ' + PORTS[to].name;
    const choice = [...menu.head.matchAll(/data-region="access:(sailto:\d+)">([^<]+)/g)]
      .find(([, , title]) => title === label);
    assert.ok(choice, label);
    assert.deepEqual(menu.rows, []);
    const types = await next(choice[1]);
    const landing = types.access.landing;
    assert.deepEqual(landing.slice(3), PORTS[to].at);
    assert.deepEqual(types.access.stops, [origin]);
    assert.ok(types.head.includes('access:find:' + destination[3]));
    const alt = destination[3] === 'bus' ? 'school' : 'bus';
    await next('find:' + alt);
    const switched = await next('types');
    assert.deepEqual(switched.access.landing, landing);
    reads = 0;
    const found = await next('find:' + destination[3]);
    assert.ok(reads > 0 && reads <= 3);
    assert.doesNotMatch(found.head, /access:radius:/);
    assert.equal(found.access.radius, 2000);
    assert.deepEqual(found.access.stops, [origin]);
    for (const { row, distance } of found.access.options) {
      assert.equal(distance, Math.hypot(row[3] - landing[3], row[4] - landing[4]));
      assert.ok(distance > 0 && distance <= 2000);
    }
    const pick = found.access.options.findIndex(({ row }) =>
      row[0] === destination[0] && row[3] === destination[1] && row[4] === destination[2]);
    assert.ok(pick >= 0, label);
    await assert.rejects(next('radius:30000'));
    await assert.rejects(next('add:999'));
    const added = await next('add:' + pick);
    assert.deepEqual(added.access.stops, [origin, found.access.options[pick].row]);
    assert.equal(added.access.landing, undefined);
    assert.ok(!JSON.stringify(added.access).includes(JSON.stringify(landing)));
    assert.match(added.head, /access:ferry"/);
    const legs = await next('ferry');
    assert.match(legs.head, /access:ferryleg:0/);
    assert.match(legs.head, /access:sail"/);
    const leg = await next('ferryleg:0');
    assert.ok(leg.head.includes(label));
    const fare = reverse ? line.back ?? line.fare : line.fare;
    assert.ok(leg.head.includes(fare.toLocaleString('en-US') + ' KRW'));
    directions++;
  }
  assert.equal(directions, 18);
});

test('sail rejects invalid choices, full itineraries and departures beyond 2 km', async () => {
  const { PORTS } = await ports();
  const [x, z] = PORTS.mokpo.at;
  const next = sailContext([pin('A', x + 2000, z)]);
  assert.match((await next('sail')).head, /access:sailto:0/);
  for (const action of ['sail:0', 'sailto', 'sailto:01', 'sailto:-1', 'sailto:999', 'sailto:0:1']) {
    await assert.rejects(next(action));
  }
  const far = sailContext([pin('B', x + 2001, z)]);
  assert.doesNotMatch((await far('sail')).head, /access:sailto:/);
  await assert.rejects(far('sailto:0'));
  const full = sailContext(Array.from({ length: 5 }, (_, i) => pin(String(i), x + i, z)));
  assert.doesNotMatch((await full('ferry')).head, /access:sail"/);
  await assert.rejects(full('sail'));
  await assert.rejects(full('sailto:0'));
});

test('cancelled landing lookup cannot add the berth or continue reading pages', async t => {
  const { PORTS } = await ports();
  const controller = new AbortController();
  const args = { ...context([pin('A', ...PORTS.mokpo.at)]), labels, signal: controller.signal };
  args.previous = await accessGuide('access:sail', args);
  args.previous = await accessGuide('access:sailto:0', args);
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    assert.equal(signal, args.signal);
    reads++;
    controller.abort();
    return Response.json(read('app-ext/regional-index.json'));
  });
  await assert.rejects(accessGuide('access:find:bus', args), { name: 'AbortError' });
  assert.equal(reads, 1);
  assert.equal(args.previous.access.stops.length, 1);
  assert.deepEqual(args.previous.access.landing.slice(3), PORTS.jeju.at);
});

test('English sailing labels cover the outbound search and landing notice', async () => {
  const en = read('i18n/en.json');
  const { PORTS } = await ports();
  const next = sailContext([pin('A', ...PORTS.mokpo.at)]);
  const menu = await next('sail');
  for (const [, label] of menu.head.matchAll(/>([^<>]*[가-힣][^<>]*)</g)) {
    for (const part of label.trim().split(' → ')) assert.ok(en[part], part);
  }
  assert.ok(en['주변 여객선으로 다음 장소 찾기']);
  assert.ok(en['도착 선착장 반경 2 km']);
  const types = await next('sailto:0');
  assert.ok(types.head.includes(PORTS.jeju.name));
  assert.equal(en[PORTS.jeju.name], PORTS.jeju.en);
});
