import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { groundAt } from '../scripts/lib/korea-landcover.mjs';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { load, regions, validate } from '../public/journey/trails/camps/catalog.js';
import { matches, passport, navigate, stamp, eligible, site } from '../public/journey/trails/camps/passport.js';

test('Each camping stamp belongs to a distinct dry location in the selected district', () => {
  const geo = loadAreas();
  const cells = new Set(), towns = new Set(), names = new Set();
  let county = 0;
  for (const [region, , url] of regions) {
    assert.notEqual(region, '서울');
    const data = readFileSync(url);
    assert.ok(data.length <= 20000 && gzipSync(data).length <= 8000);
    const page = validate(JSON.parse(data), region);
    for (const row of page.rows) {
      const p = site(page, row, 0);
      const pos = xz(p.lon, p.lat).map(Math.round);
      const address = region + ' ' + p.district;
      const area = geo.names[geo.at(...pos)];
      assert.ok(area === address || area.startsWith(address + ' '));
      assert.ok(groundAt(...pos).every(v => v !== 13 && v !== 255));
      assert.ok(!cells.has(pos.join()) && !names.has(p.name));
      cells.add(pos.join());
      names.add(p.name);
      towns.add(address);
      if (p.district.endsWith('군')) county++;
    }
  }
  assert.deepEqual([cells.size, towns.size, county], [1079, 138, 658]);
});

const sample = { v: 1, region: '강원', towns: ['A', 'B'],
  rows: [['a', 0, 38000000, 128000000, 15, 3, 1], ['b', 1, 37000000, 128000000, 2, 2, 3]] };

test('Season, district, type, amenities and distance can narrow a single page', () => {
  const filter = { season: 1, town: -1, type: 2, extra: 1 };
  const hits = () => matches(sample, filter, { lat: 37, lon: 128 }).map(hit => hit.row[0]);
  assert.deepEqual(hits(), ['b', 'a']);
  filter.extra = 2;
  assert.deepEqual(hits(), ['b']);
  filter.season = 0;
  assert.deepEqual(hits(), []);
  filter.extra = 0;
  filter.town = 0;
  assert.deepEqual(hits(), ['a']);
  filter.type = 4;
  assert.deepEqual(hits(), []);
  assert.throws(() => validate(sample, '경기'));
  for (const patch of [[1, -1], [2, NaN], [3, 0], [4, 0], [5, 16], [6, 32]]) {
    const copy = structuredClone(sample);
    copy.rows[0][patch[0]] = patch[1];
    assert.throws(() => validate(copy, '강원'));
  }
});

test('A seasonal visit needs a live owner on foot, a fresh district and a separate destination', () => {
  let owner = 1, pos, mode = 'foot';
  const ctx = { game: { st: {} }, current: () => true, active: () => owner,
    position: () => pos, mode: () => mode, navigate: () => false };
  const book = passport(ctx);
  const point = site(sample, sample.rows[0], 0);
  assert.equal(navigate(ctx, book, point), false);
  assert.equal(book.target, null);
  ctx.navigate = () => true;
  assert.ok(navigate(ctx, book, point));
  assert.equal(passport(ctx).target, point);
  assert.ok(!stamp(ctx, book, point));
  pos = { ...point, lat: point.lat + 0.002 };
  assert.ok(!stamp(ctx, book, point));
  pos = point;
  mode = 'car';
  assert.ok(!stamp(ctx, book, point));
  mode = 'foot';
  ctx.game.st.onGround = false;
  assert.ok(!stamp(ctx, book, point));
  ctx.game.st.onGround = true;
  assert.ok(stamp(ctx, book, point));
  assert.equal(book.target, null);
  assert.ok(!eligible(book, { ...point, season: 1, lat: 37 }));
  assert.ok(!eligible(book, { ...point, season: 1, district: 'B' }));
  assert.ok(!eligible(book, { ...point, district: 'B', lat: 37 }));
  for (const season of [1, 2, 3]) {
    pos = { ...point, season, district: String(season), lat: point.lat - season * 0.1 };
    assert.ok(stamp(ctx, book, pos));
  }
  assert.equal(book.stamps.length, 4);
  owner++;
  assert.ok(!navigate(ctx, book, point));
  assert.equal(passport(ctx).stamps.length, 0);
});

test('A superseded response cannot reopen the previous province, even if JSON resolves', async t => {
  const controller = new AbortController();
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.signal, controller.signal);
    assert.equal(url, regions[0][2]);
    return {
      ok: true,
      async json() {
        controller.abort();
        return sample;
      },
    };
  });
  await assert.rejects(load(regions[0], controller.signal), { name: 'AbortError' });
});

test('Changing the active game session discards the pending pin and the stamp book', () => {
  let valid = true;
  const ctx = { game: {}, active: () => 1, current: () => valid, navigate: () => true };
  const old = passport(ctx);
  const point = site(sample, sample.rows[0], 0);
  assert.ok(navigate(ctx, old, point));
  valid = false;
  const next = { ...ctx, current: () => true };
  assert.equal(passport(next).target, null);
  assert.ok(!navigate(next, old, point));
  assert.ok(!stamp(next, old, point));
});
