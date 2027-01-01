import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { exactOrigin } from '../scripts/bus/cities/three-calls.mjs';
import { packedDays } from '../scripts/bus/packed-days.mjs';
import { departures } from '../public/traffic-ext/bus-net.js';
import { withCalendar, calendar } from '../public/phone/transit/calendar.js';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));
const evidence = read('tests/fixtures/three-calls.json');
const days = [['2026-12-18', 0], ['2026-12-19', 1], ['2026-12-20', 2], ['2026-12-25', 2]];
const keys = ['wd', 'sat', 'sun'];
const minute = t => +t.slice(0, 2) * 60 + +t.slice(3);

for (const [city, count] of Object.entries({ gumi: 25, gimcheon: 27, changnyeong: 13, yeongyang: 2 })) {
  test(city + ' matches published origins, service days and departure times', () => {
    const region = city === 'changnyeong' ? 'gyeongnam' : 'gyeongbuk';
    const raw = read('data/bus/routes/' + region + '/' + city + '.json');
    const pack = read('public/data/regional-transit/kr-' + region + '-' + city + '.json');
    const { rows, source, date } = evidence[city];
    assert.equal(rows.length, count);
    assert.equal(new Set(rows.map(r => r[0])).size, count);
    for (const dataset of [raw, pack]) {
      const origin = dataset.sources.find(s => s.url === 'https://www.data.go.kr/data/' + source + '/fileData.do');
      assert.equal(origin.date, date);
      assert.equal(origin.license, '이용허락범위 제한 없음');
    }
    for (const [date, day] of days) {
      const service = calendar(date);
      assert.equal(service.today, [5, 6, 0][day]);
      const planner = createPlanner(withCalendar(pack, service));
      for (const [id, origin, code, station, times, counts] of rows) {
        const original = raw.routes.find(r => r.id === id);
        const i = pack.routes.findIndex(r => r.id === city + '-' + id);
        const r = pack.routes[i], start = r.stops[0];
        const t = times.split(' '), [first, middle, last] = t.map(minute);
        assert.ok(exactOrigin(city, origin, { id: code, name: station }), id);
        assert.deepEqual(raw.stops[original.stops[0]].slice(0, 2), [code, station]);
        assert.equal(pack.stops[start].id, city + '-' + code);
        assert.equal(pack.stops[start].name, station);
        const key = counts.length === 1 ? 'wd' : keys[day];
        assert.deepEqual(original[key], r.service[key]);
        const [wd, sat, sun] = packedDays(original, region);
        const restored = departures([wd, sat || wd, sun || sat || wd][day]);
        const board = m => planner.board(start, m).find(e => e.route === i && e.index === 0);
        const expectedCount = counts[day] ?? counts[0];
        assert.equal(restored.length, expectedCount);
        if (!expectedCount) {
          assert.equal(board(0).ended, true, id);
          continue;
        }
        if (expectedCount === 2) {
          assert.deepEqual(restored, [first, last]);
          assert.equal(board(first + 1).depart, last);
          continue;
        }
        assert.deepEqual(original[key], t);
        assert.deepEqual(restored, [first, middle, last]);
        assert.equal(board(first + 1).depart, middle);
        assert.equal(board(middle).estimated, false);
        assert.equal(board(middle + 1).depart, last);
        assert.equal(board(last + 1).ended, true);
      }
    }
  });
}

test('Do not attach exact departure times to another direction or a skipped origin', () => {
  for (const [city, source, code, name] of [
    ['gumi', '북삼농협앞', 'CGB2640', '북삼농협건너'],
    ['gumi', '구미역(선산노선정류장)', 'GMB81', '구미역(김천행)'],
    ['gimcheon', '갈계', 'GCB4711991', '부항'],
    ['gimcheon', '터미널', 'unknown', '시외버스터미널'],
    ['changnyeong', '이방농협', 'other', '척실'],
    ['yeongyang', '진보', 'GGB364500020', '영양터미널']
  ]) assert.equal(exactOrigin(city, source, { id: code, name }), false);
  const data = read('data/bus/routes/gyeongbuk/gumi.json');
  for (const id of ['16021', '26010']) assert.equal(data.routes.find(r => r.id === id).wd[2], 3);
  const other = read('data/bus/routes/gyeongbuk/gimcheon.json');
  for (const id of ['갈계885-1', '김천38']) assert.equal(other.routes.find(r => r.id === id).wd[2], 3);
});
