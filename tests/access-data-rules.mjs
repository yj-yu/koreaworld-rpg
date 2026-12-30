import assert from 'node:assert/strict';
import { encodeTile, flagsOf, TILE } from '../public/traffic-ext/parking-lots-tile.js';
import { O } from '../scripts/lib/korea-cells.mjs';
import { parkingPoints } from '../scripts/regional-access/sources.mjs';
import { collect, normalize, shortlist, usableName } from '../scripts/regional-access/points.mjs';
import { serialize } from '../scripts/regional-access/build.mjs';
import { includeDesignated } from '../scripts/regional-access/designated.mjs';

// Historical open toilets require both an address and a polygon match.
// Even if the name changes, a nearby municipal listing gets priority.
{
  const original = {
    title: '전국공중화장실표준데이터', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15012892/standard.do',
    dates: ['2017-01-01', '2020-06-02'], rows: [['군청 화장실', 37, 128]],
  };
  const snapshot = records => ({
    title: original.title, license: original.license, url: original.url, type: '개방화장실',
    fields: ['district', 'name', 'lat', 'lon', 'date'], window: original.dates, groups: { gw: records },
  });
  const within = p => p.lat >= 37 ? { region: 'gw', name: '고성군' } : undefined;
  const add = data => includeDesignated(original, data, within);
  const data = snapshot([
    ['고성군', '별관', 37.0001, 128, '2018-09-22'],
    ['고성군', '군청', 37.0006, 128, '2019-02-05'],
    ['고성군', '보건소', 37.01, 128, '2019-02-05'],
    ['고성군', '시장개방화장실', 37.02, 128, '2019-02-05'],
    ['고성군', '분류 밖', 36.98, 128, '2019-02-05'],
    ['양양군', '주소 불일치', 37.04, 128, '2019-02-05'],
  ]);
  assert.deepEqual(add(data).rows, [
    ...original.rows, ['보건소 (개방화장실)', 37.01, 128], ['시장개방화장실', 37.02, 128],
  ]);
  assert.equal(original.rows.length, 1);
  assert.equal(add({ ...data, groups: { gn: data.groups.gw } }).rows.length, 1);
  assert.throws(() => add({ ...data, license: '' }), /Unexpected/);
  assert.throws(() => add({ ...data, type: '이동화장실' }), /Unexpected/);
  assert.throws(() => add(snapshot([['고성군', '센터', 37, 128, '2020-06-03']])), /Invalid/);
  assert.throws(() => add(snapshot([['고성군', '센터', 37, 128, '2018-06-03', 'extra']])), /columns/);
}

// Public lot coordinates live in the KLOT trailer even when no rendered
// stall fits. Test a negative grid coordinate and a non-zero DataView offset.
function lot(name, div = 'public', shared = false) {
  const flag = flagsOf({ div, type: 'offstreet', fee: 'free', shared });
  return [500, 250, name, flag, 12, 0, 0, 0];
}
const encoded = encodeTile([], [lot('공영'), lot('민영', 'private'), lot('중복 위치', 'public', true)]);
const wrapped = new Uint8Array(encoded.length + 11);
wrapped.set(encoded, 7);
const view = new DataView(wrapped.buffer, 7, encoded.length);
const { count, rows } = parkingPoints(view, -1, 3);
assert.equal(count, 3);
assert.equal(rows.length, 1);
assert.equal(rows[0][0], '공영');
assert.ok(Math.abs((rows[0][2] - O.lon) * O.kx - (-TILE + 50)) < 0.05);
assert.ok(Math.abs((O.lat - rows[0][1]) * O.kz - (3 * TILE + 25)) < 0.06);
assert.throws(() => parkingPoints(new DataView(wrapped.buffer, 7, 14), -1, 3), /Invalid parking tile/);
assert.throws(() => parkingPoints(new DataView(encoded.buffer, 0, encoded.length - 1), 0, 0), /Invalid parking tile/);

for (const text of [null, '', '   ', '미상', 'A<test>', '단지 화장실(폐쇄)', '도서관 02-123-4567', '학교\n도서관']) {
  assert.equal(usableName(text), false);
}
assert.equal(usableName('정암공원(동쪽) 화장실'), true);
const home = { lat: 37, lon: 127, district: 'q1' };
const point = (m, kind = 'info', district = 'q1') => ({
  lat: 37 + m / 111195, lon: 127, kind, district, name: '센터' + m,
});
const candidates = [
  point(2001), point(1999), point(1900), point(30), point(60), point(40, 'library'),
  point(25, 'parking'), point(1, 'toilet', 'q2'),
];
const pick = input => shortlist(home, input).map(p => p.name);
assert.deepEqual(pick(candidates), ['센터25', '센터30', '센터40', '센터60', '센터1900']);
assert.deepEqual(pick(candidates.toReversed()), pick(candidates));
assert.deepEqual(pick([point(1999), point(2001)]), ['센터1999']);
assert.deepEqual(pick([point(1900), point(-1900)]), pick([point(-1900), point(1900)]));
assert.deepEqual(pick([point(1, 'toilet', 'q2')]), []);

// Duplicate coordinates within a category are suppressed. Shared buildings
// offering genuinely different services are allowed in multiple categories.
const fixture = [
  { credit: { kind: 'library' }, rows: [
    ['별 도서관', 37, 127], ['별도서관', 37.0001, 127], ['별도서관', 37.004, 127],
    ['이중 등록', 37, 127], ['누락', 38, 127], ['좌표 오류', 127, 37],
  ] },
  { credit: { kind: 'toilet' }, rows: [['화장실(별 도서관)', 37, 127]] },
];
const lookup = p => p.lat < 38 ? { id: 'q1' } : undefined;
const grouped = normalize(fixture, lookup).byDistrict;
assert.equal(grouped.get('q1').length, 3);
const stops = [home, home, { ...home, district: 'q2' }];
const result = collect(stops, grouped);
assert.equal(result.points.length, 3);
assert.equal(result.served, 2);
assert.deepEqual(result.coverage, { parking: 0, toilet: 2, library: 2, info: 0 });
const reversed = normalize(fixture.map(f => ({ ...f, rows: f.rows.toReversed() })), lookup);
assert.equal(serialize(result.points), serialize(collect(stops, reversed.byDistrict).points));
assert.deepEqual(JSON.parse(serialize([])), { version: 1, rows: [] });
assert.throws(() => normalize([{ credit: { kind: 'hotel' }, rows: [] }], lookup), /Unsupported/);
console.log('[PASS] Public parking trailers, labels, district exclusions, radius, deterministic top three and deduplication');
