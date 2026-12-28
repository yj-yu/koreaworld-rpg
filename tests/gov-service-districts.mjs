// Offline. Run with node --test tests/gov-service-districts.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  assignServices, boundaries, jurisdiction, kinds,
} from '../research/seoulsim/service-districts.mjs';

import { directoryCounts, serviceFloor } from '../research/seoulsim/service-floors.mjs';

const read = file => JSON.parse(readFileSync(new URL('../' + file, import.meta.url)));

test('ward names preserve autonomous jurisdictions and merge city subdivisions', () => {
  assert.equal(jurisdiction('경기 수원시 장안구'), '경기 수원시');
  assert.equal(jurisdiction('세종시'), '세종 세종특별자치시');
  assert.notEqual(jurisdiction('서울 중구'), jurisdiction('부산 중구'));
  assert.throws(() => jurisdiction('중구'), /Unrecognised/);
  assert.throws(() => jurisdiction('경북 봉화군 봉화읍'), /Unrecognised/);
});

function fixture() {
  const units = [{ short: '경기', name: '김포시' }, { short: '인천', name: '서구' }];
  const anchors = [[37.6, 126.7, units[0]], [37.5, 126.7, units[1]]];
  return { units, anchors, noPop: ['인천 검단구'], rows: [['health_center', 37.6, 126.7]] };
}

test('district wins over proximity, including facilities beyond the old 40 km cutoff', () => {
  const input = fixture();
  input.rows.push(['school', 37.5, 125.5]);
  const stats = assignServices({ ...input, locate: () => '인천 서구' });
  assert.equal(stats.movedMedical, 1);
  assert.equal(stats.restored, 1);
  assert.equal(input.units[0].fac.health_center, 0);
  assert.equal(input.units[1].fac.health_center, 1);
  assert.equal(input.units[1].fac.school, 1);
});

test('missing population restricts proxy to same province and still enforces distance', () => {
  const input = fixture();
  input.rows.push(['school', 37.9, 126.7]);
  const stats = assignServices({ ...input, locate: () => '인천 검단구' });
  assert.equal(stats.missingPopulation, 2);
  assert.equal(stats.dropped, 1);
  assert.equal(input.units[1].fac.health_center, 1);
  assert.equal(input.units[0].fac.school, 0);
});

test('unresolved boundaries are flagged, with no remote fallback', () => {
  const input = fixture();
  input.rows.push(['gu_office', 34.08906, 131.57227]);
  const stats = assignServices({ ...input, locate: () => '' });
  assert.equal(stats.uncertain, 2);
  assert.equal(stats.dropped, 1);
  assert.equal(input.units[0].fac.health_center, 1);
});

test('unknown labels, bogus anchors and bad rows fail before replacing counts', () => {
  const input = { ...fixture(), locate: () => '경기 김포시' };
  assert.throws(() => assignServices({ ...input, locate: () => '경기 오타시' }), /Unmapped/);
  assert.throws(() => assignServices({ ...input, units: [...input.units, input.units[0]] }), /Duplicate/);
  const detached = [37.6, 126.7, { ...input.units[0] }];
  assert.throws(() => assignServices({ ...input, anchors: [detached] }), /anchor/);
  for (const row of [['school', NaN, 127], ['school', 127, 35], ['unknown', 35, 127]]) {
    assert.throws(() => assignServices({ ...input, rows: [...input.rows, row] }), /Invalid/);
  }
  assert.ok(input.units.every(unit => !unit.fac));
});

test('map assignment conserves each category before the separate directory correction', () => {
  const { rows } = read('data/gov/overture-korea-services.json');
  const { units, noPop } = read('public/data/gov/korea-gov.json');
  const locate = boundaries();
  assert.equal(locate(35.3267, 127.05183), '전북 순창군');
  assert.equal(locate(37.25492, 126.30875), '인천 옹진군');
  assert.equal(locate(37.5663, 126.9779), '서울 중구');
  const counted = new Map(units.map(u => [u.short + ' ' + u.name, Object.fromEntries(kinds.map(k => [k, 0]))]));
  const unresolved = [];
  let proxies = 0;
  for (const row of rows) {
    const [kind, lat, lon] = row;
    const label = locate(lat, lon);
    if (!label) unresolved.push(row);
    else if (noPop.includes(label)) proxies++;
    else counted.get(label)[kind]++;
  }
  assert.equal(proxies, 53);
  assert.deepEqual(unresolved, [
    ['gu_office', 34.08906, 131.57227],
    ['health_center', 37.08355, 125.95574],
    ['school', 35.1028, 129.04],
  ]);
  const raw = structuredClone(units);
  const anchors = raw.map(u => [u.lat, u.lon, u]);
  for (const [short, city, lat, lon] of read('public/data/korea-atlas.json').regions) {
    const province = short === '전남' || short === '광주' ? '전남광주' : short;
    const u = raw.find(r => r.short === province && r.name === city.split(' ')[0]);
    if (u) anchors.push([lat, lon, u]);
  }
  assignServices({ units: raw, rows, anchors, noPop, locate });
  const { counts } = directoryCounts(units, locate);
  for (const [i, u] of units.entries()) {
    assert.deepEqual(u.fac, serviceFloor(raw[i].fac, counts.get(u.short + ' ' + u.name)));
  }
  for (const kind of kinds) {
    const source = rows.filter(row => row[0] === kind).length;
    const published = raw.reduce((sum, u) => sum + u.fac[kind], 0);
    assert.equal(published, source - (kind === 'gu_office' ? 1 : 0), kind);
    for (const unit of raw) {
      const label = unit.short + ' ' + unit.name;
      const direct = counted.get(label)[kind];
      assert.ok(unit.fac[kind] >= direct, label + ' ' + kind);
    }
  }
  const sunchang = units.find(u => u.name === '순창군');
  assert.equal(sunchang.fac.health_center, 4);
  assert.equal(sunchang.cap[2], 9.5);
  assert.equal(raw.find(u => u.name === '옹진군').fac.school, 5);
  assert.equal(raw.find(u => u.name === '신안군').fac.school, 32);
});
