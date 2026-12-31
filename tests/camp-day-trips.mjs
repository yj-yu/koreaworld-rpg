import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { regions } from '../public/journey/trails/camps/catalog.js';
import { site } from '../public/journey/trails/camps/passport.js';
import { compare, nearby } from '../public/journey/trails/camps/day-trips.js';
import { provinces } from '../public/journey/rural/villages/catalog.js';
import { distance } from '../public/journey/trails/line.js';

test('Every camp offers only the closest distinct in-district villages', async () => {
  let linked = 0, counties = 0, choices = 0;
  const towns = new Set();
  for (const [region,, url] of regions) {
    const camps = JSON.parse(readFileSync(url));
    const villageUrl = provinces.find(([, , u]) => u.pathname.split('/').pop() === url.pathname.split('/').pop())[2];
    const villages = JSON.parse(readFileSync(villageUrl));
    for (const row of camps.rows) {
      const p = site(camps, row, 0);
      const actual = await compare(p, new AbortController().signal, async file => {
        assert.equal(file, villageUrl);
        return { ok: true, json: () => villages };
      });
      const expected = villages.rows.filter(r => villages.towns[r[1]] === p.district)
        .map(([name,, a, b, mask]) => {
          const pin = { name, lat: a / 1e6, lon: b / 1e6, mask };
          return { ...pin, range: distance(p, pin) };
        }).filter(v => v.range > 300 && v.range <= 10000)
        .sort((a, b) => a.range - b.range)
        .filter((v, i, all) => i === all.findIndex(x => x.lat === v.lat && x.lon === v.lon));
      assert.deepEqual(actual, expected.slice(0, 3));
      if (actual.length) {
        linked++;
        choices += actual.length;
        if (p.district.endsWith('군')) counties++;
        towns.add(region + p.district);
      }
    }
  }
  console.log({ linked, counties, choices, districts: towns.size });
  assert.ok(linked > 850 && counties > 530 && towns.size > 100);
});

test('A duplicate, a coincident pin and a namesake in another province cannot fill a card', () => {
  const p = { region: '강원', district: '고성군', lat: 38, lon: 128 };
  const rows = [0, 1, 50, 50, 200].map(n => ['마을', 0, 38000000 + n * 1000, 128000000, 1]);
  const page = { towns: ['고성군'], rows, province: '경남' };
  assert.deepEqual(nearby(p, page), []);
  assert.equal(nearby(p, { ...page, province: '강원' }).length, 1);
});

test('Leaving the trip panel cancels downloads and ignores stale JSON', async () => {
  const controller = new AbortController();
  await assert.rejects(compare({ region: '제주' }, controller.signal, async (_, { signal }) => ({
    ok: true,
    json() {
      controller.abort();
      assert.ok(signal.aborted);
      return {};
    },
  })), { name: 'AbortError' });
});

test('Older WebViews can compare camps and cancel before or during a village request', async () => {
  const origin = { region: '강원', district: '홍천군', lat: 37.7, lon: 127.9 };
  const file = provinces.find(([name]) => name === origin.region)[2];
  const data = JSON.parse(readFileSync(file));
  const signal = new EventTarget();
  signal.aborted = false;
  const result = await compare(origin, signal, async () => ({ ok: true, json: () => data }));
  assert.deepEqual(result, nearby(origin, data));

  await assert.rejects(compare(origin, signal, async (_, request) => {
    signal.aborted = true;
    signal.dispatchEvent(new Event('abort'));
    assert.ok(request.signal.aborted);
    return { ok: true, json: () => assert.fail('Cancelled body was read') };
  }), { name: 'AbortError' });
  await assert.rejects(compare(origin, signal, () => assert.fail('Request after abort')), { name: 'AbortError' });
});
