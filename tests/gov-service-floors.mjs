import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libraryName, localNames } from '../research/seoulsim/service-directories.mjs';
import { applyServiceFloors, directoryCounts, serviceFloor } from '../research/seoulsim/service-floors.mjs';
import { boundaries } from '../research/seoulsim/service-districts.mjs';

const town = '인천 옹진군';
const labels = localNames({ v: 1, sido: ['인천', '강원', '전남'],
  names: ['0|옹진군|백령면', '0|옹진군|연평면', '1|고성군|거진읍', '2|영광군|홍농읍'] });
const unit = (short, name) => ({ short, name, type: '군', fac: { library: 0, school: 1, hospital: 0 } });
const fixture = () => [unit('인천', '옹진군'), unit('서울', '강서구')];

test('only comparable library names can raise a count', () => {
  for (const name of ['옹진군립도서관', '연평도서관', '옹진어린이도서관', '지역교육청백령도서관']) {
    assert.equal(libraryName(name, town, labels), true, name);
  }
  for (const name of ['구립스마트도서관', '시립공원작은도서관', '군립문고도서관', '교육청작은도서관',
    '대학교도서관', '백령초등학교도서관', '군립장난감도서관', '옹진교육문화회관',
    '옹진아파트도서관', '영광교회도서관', '거진도서관', '도서관']) {
    assert.equal(libraryName(name, town, labels), false, name);
  }
  assert.ok(libraryName('거진도서관', '강원 고성군', labels));
  assert.ok(!libraryName('거진도서관', '경남 고성군', labels));
  assert.ok(libraryName('홍농도서관', '전남광주 영광군', labels));
  assert.throws(() => localNames({ v: 1, sido: [], names: ['2|영광군|홍농읍'] }), /place name/);
});

test('name variants, repeated coordinates and a joint campus count only once per sector', () => {
  const data = { labels,
    school: [['가 초등학교', 37.25, 126], ['가초등학교', 37.35, 126],
      ['나중학교', 37.2502, 126], ['다고등학교', 37.27, 126], ['라초등학교분교장', 37.31, 126],
      ['마대학교', 37.34, 126], ['폐교바중학교', 37.37, 126]],
    library: [['옹진군립도서관', 37.25, 126], ['옹진군립 도서관', 37.45, 126],
      ['옹진공공도서관', 37.2501, 126], ['시립작은도서관', 37.37, 126]] };
  const a = directoryCounts(fixture(), () => town, data);
  assert.deepEqual(a.counts.get(town), { school: 2, library: 1 });
  assert.equal(a.stats.school.excluded, 3);
  assert.equal(a.stats.school.merged, 2);
  data.library.reverse();
  data.school.reverse();
  assert.deepEqual(directoryCounts(fixture(), () => town, data), a);
});

test('no synthetic capacity in Seoul, at uncertain points or across omitted districts', () => {
  const data = { labels, school: [['가중학교', 37.3, 126]], library: [['연평도서관', 37.3, 126]] };
  for (const place of ['', '인천 검단구', '서울 강서구', '인천 서구']) {
    const units = fixture();
    const summary = applyServiceFloors(units, () => place, data);
    assert.equal(summary.library.outside, 1);
    assert.deepEqual(units, fixture());
  }
  const units = fixture();
  data.library.push(['유효하지않은도서관', 126, 37]);
  assert.throws(() => applyServiceFloors(units, () => town, data), /Invalid library/);
  assert.deepEqual(units, fixture(), 'failed input cannot partially update facilities');
});

test('a second inventory sets a lower bound without adding locations or lowering map counts', () => {
  const map = { school: 7, library: 1, health_center: 0, police: 5 };
  const next = serviceFloor(map, { school: 3, library: 4 });
  assert.deepEqual(next, { school: 7, library: 4, health_center: 0, police: 5 });
  assert.deepEqual(serviceFloor(next, { school: 3, library: 4 }), next);
  assert.equal(map.library, 1);
  assert.equal(serviceFloor(map, undefined), map);
});

test('published district inputs include verified rural sites with the existing capacity formula', () => {
  const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
  const model = read('public/data/gov/korea-gov.json');
  const { counts, stats } = directoryCounts(model.units, boundaries());
  for (const kind of ['school', 'library']) {
    const { rows, outside, excluded, merged, sites } = stats[kind];
    assert.equal(outside + excluded + merged + sites, rows);
  }
  assert.equal(counts.size, 203);
  assert.deepEqual(counts.get(town), { school: 9, library: 5 });
  assert.equal(counts.get('충북 영동군').library, 1, 'school reading rooms do not become public libraries');
  assert.equal(counts.get('대구 군위군').library, 1, 'two directory aliases share a campus');
  for (const u of model.units) {
    const key = u.short + ' ' + u.name, floor = counts.get(key);
    if (u.short === '서울') { assert.equal(floor, undefined); continue; }
    assert.ok(u.fac.school >= floor.school && u.fac.library >= floor.library, key);
    assert.equal(u.cap[3], u.fac.school + .5);
    assert.equal(u.cap[5], u.fac.library + .5);
  }
});
