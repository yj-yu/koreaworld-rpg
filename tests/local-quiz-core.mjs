import assert from 'node:assert/strict';
import { makeRound, townName } from '../public/journey/local-quiz/core.js';

const gang = '강원 강릉시', chun = '강원 춘천시', sok = '강원 속초시';
const site = (city, kind, ko, en, ref) =>
  [city, kind, ko, en, '해설 ' + ref, 'Fact ' + ref, kind === 'heritage' ? 'khs' : '15000000', ref];
const rows = [
  site(gang, 'heritage', '경포대', 'Gyeongpodae', 'a'),
  site(gang, 'market', '강릉시장', 'Gangneung Market', 'b'),
  site(gang, 'library', '솔향도서관', 'Solhyang Library', 'c'),
  site(chun, 'museum', '인형극박물관', 'Puppet Theater Museum', 'd'),
  site(sok, 'attraction', '아바이마을', 'Abai Village', 'e'),
  site(sok, 'park', '솔숲공원', 'Pine Park', 'f'),
];
const random = () => 0.99;
const saved = JSON.stringify(rows);
const first = makeRound(rows, { random });
assert.equal(first.length, 5);
assert.deepEqual(first, makeRound(rows, { random }));
assert.equal(JSON.stringify(rows), saved);
assert.equal(townName(gang), '강릉시');
assert.equal(townName(gang, true), 'Gangneung');
assert.equal(townName('경기 화성시', true), 'Hwaseong');
assert.equal(townName('충남 예산군', true), 'Yesan');
assert.notEqual(townName('강원 고성군', true), townName('경남 고성군', true));
assert.equal(townName('제주 제주시', true), 'Jeju City');

function check(cards, input, en) {
  assert.equal(new Set(cards.map(c => c.key)).size, cards.length);
  assert.equal(new Set(cards.map(c => c.question)).size, cards.length);
  for (const card of cards) {
    const r = input.find(row => row[en ? 5 : 4] === card.fact);
    assert.ok(r);
    assert.equal(r[0], card.cityId);
    assert.equal(r[6], card.source);
    assert.equal(card.options.length, 3);
    assert.equal(new Set(card.options).size, 3);
    assert.ok(Number.isInteger(card.answer) && card.answer >= 0 && card.answer < 3);
    if (en) assert.doesNotMatch([card.question, ...card.options, card.fact].join(' '), /[가-힣]/);
  }
}

for (const en of [true, false]) {
  const local = makeRound(rows, { cityId: gang, en, random });
  check(local, rows, en);
  assert.equal(local.length, 3);
  assert.ok(local.every(c => c.cityId === gang));
  assert.equal(local[0].options[local[0].answer], en ? 'Gyeongpodae' : '경포대');
  const province = makeRound(rows, { en, random: () => 0.1, limit: 10 });
  check(province, rows, en);
  assert.equal(province.length, rows.length);
  const where = province.find(c => c.question.includes(en ? 'Gyeongpodae' : '경포대'));
  assert.equal(where.options[where.answer], townName(gang, en));
  const named = province.find(c => c.fact.endsWith(' b'));
  assert.equal(named.options[named.answer], en ? 'Traditional markets and shopping streets' : '전통시장과 상점가');
  assert.ok(local.every(c => province.some(other => other.key === c.key)));
}

const jeju = [
  site('제주 서귀포시', 'heritage', '쇠소깍', 'Soesokkak', 'g'),
  site('제주 제주시', 'tree', '보호수', 'Protected Tree', 'h'),
  site('제주 제주시', 'forest', '절물자연휴양림', 'Jeolmul Forest', 'i'),
];
const island = makeRound(jeju, { random: () => 0 });
assert.equal(island.length, 3);
check(island, jeju, false);
assert.ok(island.every(c => !c.question.includes('어느 시군')));
assert.equal(island.find(c => c.fact.endsWith(' h')).options.includes('보호수'), true);

// A namesake elsewhere in the pack must never be a false alternative.
const ambiguous = [...rows, site(sok, 'heritage', '경 포 대', 'Another place', 'j')];
const named = makeRound(ambiguous, { random, cityId: gang, en: true });
const card = named.find(c => c.fact === 'Fact a');
assert.equal(card.options[card.answer], 'National heritage');
const conflict = site(gang, 'museum', '다른 표기', 'GYEONGPODAE', 'k');
assert.deepEqual(makeRound([rows[0], conflict]), []);
assert.deepEqual(makeRound([null, [], [gang], site(gang, 'other', '집', 'House', 0)]), []);
assert.deepEqual(makeRound(rows, { cityId: '제주 제주시' }), []);
assert.deepEqual(makeRound(rows, { limit: 0 }), []);
assert.equal(makeRound([...rows, ...rows], { limit: 30 }).length, rows.length);
console.log('Local quiz core passed');
