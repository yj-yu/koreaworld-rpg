// node tests/trail-data.mjs
// Exercise shipped JSON through the same decoders as the on-demand panel.
// No PBF, Python environment, game boot or upstream network access required.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { searchable } from '../public/trails/catalog.js';
import { romanizeKo } from '../src/road-name-roman.js';
import { readIndex, readSection } from '../public/trails/data.js';
import { createReader } from '../public/trails/reader.js';
import { decodeLine, meters } from '../public/trails/line.js';
import { createProgress } from '../public/trails/progress.js';

const root = new URL('../public/data/trails/', import.meta.url);
const bytes = name => readFileSync(new URL(name, root));
const keyOf = raw => createHash('sha256').update(raw).digest('hex').slice(0, 16);
const index = bytes('index.json');
const { routes, regions } = readIndex(JSON.parse(index));
const first = routes[0];
const other = routes.find(r => r.pages[0] !== first.pages[0]);
const getPage = (route, leg = 0) => JSON.parse(bytes(route.pages[route.legs[leg][5]] + '.json'));

test('every shipped detail page has one owner, a matching digest and bounded bytes', t => {
  assert.ok(index.length <= 320000);
  const pages = routes.flatMap(r => r.pages);
  assert.equal(new Set(pages).size, pages.length, 'duplicate page key');
  const names = readdirSync(root).filter(x => x.endsWith('.json')).sort();
  // A separately indexed walking journal can share the directory. It owns
  // only packs referenced by its catalog, never an arbitrary JSON file.
  const expected = ['index.json', ...pages.map(k => k + '.json')];
  if (names.includes('catalog.json')) {
    const { rows } = JSON.parse(bytes('catalog.json'));
    assert.ok(Array.isArray(rows) && rows.length);
    const packs = new Set(rows.map(({ pack }) => {
      assert.ok(Number.isSafeInteger(pack) && pack >= 0);
      return `pack-${pack}.json`;
    }));
    expected.push('catalog.json', ...packs);
  }
  assert.deepEqual(names, expected.sort());
  const indexGzip = gzipSync(index).length;
  let rawMax = 0, gzipMax = 0, sum = 0;
  for (const key of pages) {
    const raw = bytes(key + '.json');
    assert.equal(keyOf(raw), key);
    assert.ok(raw.length <= 48000, key);
    const size = gzipSync(raw).length;
    rawMax = Math.max(rawMax, raw.length);
    gzipMax = Math.max(gzipMax, size);
    sum += size;
  }
  t.diagnostic(JSON.stringify({ pages: pages.length, indexBytes: index.length, indexGzip,
    rawMax, gzipMax, pageGzipTotal: sum }));
});

function verifySection(route, i, page) {
  const section = readSection(route, i, page);
  const { points, marks, stops, lengthM, profile, gainM, lossM, tolerance } = section;
  const leg = route.legs[i];
  assert.equal(leg.length, 8);
  assert.equal(points.length, marks.length);
  assert.ok(Number.isInteger(tolerance) && tolerance >= 2);
  assert.ok(Math.abs(marks.at(-1) - lengthM) < 1e-6);
  assert.ok(meters(section.at(0), points[0]) < .01);
  assert.ok(meters(section.at(lengthM), points.at(-1)) < .01);
  for (let j = 1; j < marks.length; j++) assert.ok(marks[j] > marks[j - 1]);

  // The label point is sampled on the unsimplified way. Check the closest
  // projected point, not its vertex or the centre of the bounding box.
  const x = leg[1] / 1e5, y = leg[2] / 1e5;
  const kx = 111195.08 * Math.cos(y * Math.PI / 180);
  const local = points.map(([lon, lat]) => [(lon - x) * kx, (y - lat) * 111195.08]);
  const tracker = createProgress(local, { cycling: route.kind === 'bicycle' });
  const match = tracker.update(0, 0, 0);
  assert.ok(match.offsetM <= tolerance + 2, route.id + '/' + i + ' midpoint');
  assert.equal(match.arrived, false);
  assert.equal(match.traveledM, 0);
  assert.ok(match.next.every(Number.isFinite));
  assert.ok(match.index >= 0 && match.index < points.length - 1);

  assert.equal(new Set(leg[3]).size, leg[3].length);
  assert.ok(section.pavedM + section.unpavedM <= lengthM + 1);
  assert.ok(section.stepsM <= lengthM + 1);
  assert.equal(Boolean(profile), gainM !== null && lossM !== null);
  assert.equal(new Set(stops.map(p => p.id)).size, stops.length);
  for (const [j, stop] of stops.entries()) {
    assert.match(stop.id, /^[nwr][1-9]\d*$/);
    assert.ok(stop.distanceM <= 40);
    assert.ok(stop.alongM >= (stops[j - 1]?.alongM ?? 0));
    assert.ok(stop.alongM <= lengthM);
  }
  return section;
}

test('all indexed sections decode, project and retain source coverage', t => {
  const areaIds = new Set(), pins = new Set(), byKind = new Map();
  let count = 0, profiles = 0, maxVertices = 0;
  for (const route of routes) {
    const { id, kind, network, pages, legs } = route;
    assert.match(id, /^r[1-9]\d*$/);
    assert.equal(typeof route.partial, 'boolean');
    assert.match(network, kind === 'bicycle' ? /^([ilrn]cn)?$/ : /^([ilrn]wn)?$/);
    assert.ok([route.from, route.to].every(s => typeof s === 'string'));
    byKind.set(kind, (byKind.get(kind) ?? 0) + legs.length);
    for (const [n, key] of pages.entries()) {
      const page = JSON.parse(bytes(key + '.json'));
      const want = legs.flatMap((leg, i) => leg[5] === n ? [String(i)] : []);
      assert.ok(want.length, key + ' has no sections');
      assert.deepEqual(Object.keys(page), want, id + '/' + key);
      for (const i of want) {
        const section = verifySection(route, Number(i), page);
        for (const area of section.areas) areaIds.add(area);
        for (const pin of section.stops) pins.add(pin.id);
        count++;
        if (section.profile) profiles++;
        maxVertices = Math.max(maxVertices, section.points.length);
      }
    }
  }
  assert.equal(areaIds.size, regions.length);
  assert.ok(regions.every(([province]) => province && !province.startsWith('서울')));
  // Floors for the checked-in snapshot. A rebake that removes coverage
  // requires a review of the affected source and sections.
  assert.ok(routes.length >= 304 && regions.length >= 168);
  assert.ok(byKind.get('hiking') >= 785 && byKind.get('foot') >= 58 && byKind.get('bicycle') >= 1054);
  assert.ok(profiles >= 1510 && pins.size >= 2512);
  t.diagnostic(JSON.stringify({ routes: routes.length, sections: count, profiles,
    regions: regions.length, uniqueStops: pins.size, maxVertices }));
});

test('version skew, missing references and damaged geometry fail closed', () => {
  const catalog = () => JSON.parse(index);
  assert.throws(() => readIndex({ version: 0 }));
  for (const change of [
    r => { r.pages[0] = '../outside'; },
    r => { r.legs[0][5] = r.pages.length; },
    r => { r.legs[0][3] = [regions.length]; },
    r => { r.legs[0][2] = 0; },
    r => { r.id = other.id; },
    r => { r.legs[0][6] = -1; },
  ]) {
    const data = catalog();
    change(data.routes[0]);
    assert.throws(() => readIndex(data));
  }
  const page = getPage(first);
  const line = page[0].line;
  for (const invalid of ['', '?', line.slice(0, -1), line + '~', line + '!', 'x'.repeat(32001)]) {
    assert.throws(() => decodeLine(invalid));
  }
  for (const patch of [{ surface: [-1, 10, 0] }, { pins: [['unknown']] }, { profile: [1, NaN] }]) {
    assert.throws(() => readSection(first, 0, { 0: { ...page[0], ...patch } }));
  }
  const shifted = structuredClone(first);
  shifted.legs[0][0] *= 3;
  assert.throws(() => readSection(shifted, 0, page));
});

test('reader reuses consecutive sections, evicts and disposes the last page', async () => {
  const calls = [];
  const reader = createReader(async (url, init) => {
    assert.equal(init.priority, 'low');
    calls.push(url.href);
    return new Response(readFileSync(url));
  });
  const { routes: loaded } = await reader.catalog();
  const multi = loaded.find(r => r.legs[1]?.[5] === 0);
  assert.ok(multi);
  assert.equal(calls.length, 1);
  const original = await reader.section(multi, 0);
  const request = new URL(calls[1]);
  assert.ok(request.pathname.endsWith('/' + multi.pages[0] + '.json'));
  assert.equal(request.search, '?v=' + multi.pages[0].slice(0, 10));
  const next = await reader.section(multi, 1);
  assert.equal(next.lengthM, multi.legs[1][0]);
  assert.equal(calls.length, 2);
  await reader.section(loaded.find(r => r.id !== multi.id), 0);
  const back = await reader.section(multi, 0);
  assert.deepEqual(back.points, original.points);
  assert.equal(calls.length, 4);
  reader.dispose();
  await reader.section(multi, 0);
  assert.equal(calls.length, 5);
  reader.dispose();
});

test('late responses cannot overwrite the newest page, even if abort is ignored', async () => {
  let release, signal, requests = 0;
  const reader = createReader(async (url, init) => {
    requests++;
    if (requests === 1) {
      signal = init.signal;
      await new Promise(resolve => { release = resolve; });
    }
    return new Response(readFileSync(url));
  });
  const stale = reader.section(first, 0);
  const current = await reader.section(other, 0);
  assert.equal(signal.aborted, true);
  release();
  await assert.rejects(stale, /Cancelled/);
  assert.deepEqual((await reader.section(other, 0)).points, current.points);
  assert.equal(requests, 2);
  reader.dispose();
});

test('dispose during body read and explicit cancel invalidate pending work', async () => {
  for (const action of ['dispose', 'cancel']) {
    let resolveBody, started;
    const reading = new Promise(resolve => { started = resolve; });
    const reader = createReader(async () => ({
      ok: true,
      text() {
        started();
        return new Promise(resolve => { resolveBody = resolve; });
      },
    }));
    const pending = reader.catalog();
    await reading;
    reader[action]();
    resolveBody(index.toString());
    await assert.rejects(pending, /Cancelled/);
  }
});

test('reader rejects oversized and missing pages without poisoning retries', async () => {
  const attempts = [
    new Response('', { status: 404 }),
    new Response('{}', { headers: { 'Content-Length': '48001' } }),
    new Response(' '.repeat(48001)),
    new Response('{'),
    new Response(JSON.stringify(getPage(first))),
  ];
  const reader = createReader(async () => attempts.shift());
  for (let i = 0; i < 4; i++) await assert.rejects(reader.section(first, 0));
  assert.equal((await reader.section(first, 0)).lengthM, first.legs[0][0]);
  assert.equal(attempts.length, 0);
  reader.dispose();
});

test('every Korean county trail is discoverable with a joined district prefix', () => {
  const initials = s => s.replace(/[가-힣]/g, c => 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[(c.charCodeAt(0)-44032)/588|0]);
  const catalog = searchable({routes, regions}, romanizeKo, initials);
  const counties = new Set();
  for (const route of routes) {
    if (!/[가-힣]/.test(route.name)) continue;
    for (const area of new Set(route.legs.flatMap(leg => leg[3]))) {
      const [province, district] = regions[area];
      if (!district.endsWith('군')) continue;
      const query = (district + route.name).replace(/\s+/g, '');
      if (query.length > 100) continue;
      counties.add(area);
      const expected = route.legs.flatMap((leg, i) => leg[3].includes(area) ? [i] : []);
      // The dropdown disambiguates counties sharing the same initials.
      const examples = [{query, province}, {query:initials(query), province, district}];
      if (province.length + query.length <= 100) examples.push({query:province + query});
      for (const filter of examples) {
        const text = filter.query;
        const hit = catalog.results(filter, [127,36])
          .find(r => r.route.id === route.id);
        assert.ok(hit, text);
        assert.deepEqual(hit.choices.map(c => c.index).sort((a,b) => a-b), expected, text);
        assert.ok(hit.choices.every(c => c.area === area), text);
      }
    }
  }
  assert.ok(counties.size > 0);
});
