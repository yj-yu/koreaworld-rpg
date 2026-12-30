import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { publicVenues, venueType } from '../scripts/regional-services/venues.mjs';
import { categories } from '../public/app-ext/regional/access/nearby.js';
import { serviceAreas } from '../public/app-ext/regional/district/query.js';
import { toRow } from '../public/app-ext/regional/place.js';
import { romanizeKo } from '../src/road-name-roman.js';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const site = (name, x, z = 0) => ({ name, x, z, source: 'dataPortal' });
const dry = () => [0, 1, 2, 12];

test('only distinctive venue names reach the two public categories', () => {
  for (const name of ['실내 체육관', '평생학습관', '주민센터', '군민회관', '전천후게이트볼장',
    '금산도서관 체육관', '고향문화관 2층', '원주문화관 회의실', '행복체육공원 주차장',
    '화성도시공사 체육시설', '강원문화재단', '서산시청', '강당']) assert.equal(venueType(name), undefined, name);
  assert.equal(venueType('보성 다향체육관'), 'sport');
  assert.equal(venueType('신동읍 생활문화센터'), 'civic');
  assert.equal(venueType('신양면 행정복지센터'), 'civic');
  assert.equal(venueType('시민문화체육관'), undefined);
  assert.equal(venueType('속초시민문화체육관'), 'sport');
});

test('one point per local site without displacing old pins or merging namesakes across districts', () => {
  const prior = new Map([['park', [['한빛체육공원', -75, 0]]]]);
  const points = [site('한빛체육공원', 12), site('시청테니스장', -79), site('신동문화관', 400),
    site('신동 문화관', 511), site('신동문화관', 2001), site('누리체육관', 1400), site('누리체육관', 1901)];
  const areas = { at: x => x < 2000 ? 1 : 2 };
  const result = [...publicVenues(points, prior, areas, dry)];
  assert.deepEqual(result.map(p => [p.kind, p.x]), [['civic', 400], ['civic', 2001]]);
  assert.equal([...publicVenues(points, prior, { at: () => 0 }, dry)].length, 0);
  for (const cover of [13, 255]) {
    assert.equal([...publicVenues(points, prior, areas, () => [0, 0, cover, 0])].length, 0);
  }
});

test('district and nearby explorers expose the same verified public venues', () => {
  const index = read('public/app-ext/regional-index.json');
  const group = read('data/places/portal-venues.json').groups.venue;
  assert.equal(group.url, 'https://www.data.go.kr/data/15013117/standard.do');
  assert.equal(group.license, '이용허락범위 제한 없음');
  assert.ok(group.rows.every(r => r.length === 3));
  const seen = new Set();
  for (const [kind, label, minimum] of [['sport', '체육시설', 140], ['civic', '문화시설', 95]]) {
    assert.ok(categories.includes(kind));
    const ids = new Set();
    for (const box of index.nearby[kind]) {
      const rows = read('public/korea/regional-pages/' + box.at(-1) + '.json');
      for (const row of rows) {
        const [name, x, z, category, id] = row;
        assert.equal(category, kind);
        assert.equal(venueType(name), kind);
        assert.ok(id > 0 && index.areas[id] && !index.areas[id].includes('서울'));
        assert.ok(!seen.has(x + ':' + z));
        seen.add(x + ':' + z);
        ids.add(id);
        assert.ok(toRow(row, index.sources, index.areas)[1].includes(index.areas[id]));
      }
    }
    assert.ok(ids.size >= minimum);
    for (const id of ids) {
      const found = serviceAreas(index, index.areas[id] + ' ' + label, romanizeKo);
      assert.equal(found.length, 1);
      assert.equal(found[0].kind, kind);
      assert.deepEqual([...found[0].ids], [id]);
    }
  }
  assert.equal(serviceAreas(index, '고성 체육시설', romanizeKo).length, 2);
  assert.equal(serviceAreas(index, 'Jeju sports', romanizeKo)[0].kind, 'sport');
});

test('named community hubs and playing fields survive without generic or closed locations', () => {
  for (const name of ['인제그라운드골프장', '귀둔다목적구장', '김수녕양궁장', '강창학종합경기장']) {
    assert.equal(venueType(name), 'sport', name);
  }
  for (const name of ['강진아트홀', '지훈문학관', '전의면 행복누림터', '흥해복합커뮤니티센터']) {
    assert.equal(venueType(name), 'civic', name);
  }
  for (const name of ['월드컵경기장', '인조잔디구장', '복합커뮤니티센터', '산악자전거경기장',
    '다목적구장', '강진아트홀 주차장', '임시 청주아트홀', '하키경기장']) {
    assert.equal(venueType(name), undefined, name);
  }
  const before = site('진주종합체육관', 200);
  const alias = site('진주종합경기장', 210);
  const rows = [...publicVenues([alias, before], new Map(), { at: () => 1 }, dry)];
  assert.deepEqual(rows.map(row => row.name), [before.name]);
});
