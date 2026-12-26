// 큰 병원 외래(public/lib/hospital-tier.js): 이름으로 아는 등급, 2027년 상급종합병원 재지정, 2026과 2027 진찰료, 6세 미만, 의료급여, 접수 시간
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TERTIARY, VISIT, bigHospital, hospitalWon, outpatientOpen, tierOf } from '../public/lib/hospital-tier.js';
import { isOpenAt, laundryService, subKind } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const y26 = Date.parse('2026-12-31T23:59:00+09:00'), y27 = Date.parse('2027-01-01T00:00:00+09:00');
const both = (names, a, b) => { for (const n of names) assert.deepEqual([tierOf(n, y26), tierOf(n, y27)], [a, b], n); };
// 6기(2027~2029) 47곳을 보도 명단 그대로. 새로 든 5곳과 빠진 5곳, 나머지 42곳은 그대로
const entered = ['의정부성모병원', '제주대학교병원', '순천향대학교 천안병원', '분당차병원', '인제대학교 해운대백병원'];
const left = ['강남세브란스병원', '이대목동병원', '강릉아산병원', '화순전남대학교병원', '고신대학교복음병원'];
const stay = '강북삼성병원 건국대병원 경희대병원 고려대구로병원 삼성서울병원 서울대병원 세브란스병원 서울아산병원 중앙대병원 고려대안암병원 서울성모병원 한양대병원 인천성모병원 순천향대부천병원 가천대길병원 인하대병원 성빈센트병원 고려대안산병원 분당서울대병원 아주대병원 한림대성심병원 원주세브란스기독병원 충북대병원 단국대병원 충남대병원 건양대병원 원광대병원 전북대병원 전남대병원 조선대병원 경북대병원 계명대동산병원 대구가톨릭대병원 영남대병원 칠곡경북대병원 동아대병원 부산대병원 양산부산대병원 인제대부산백병원 울산대병원 경상국립대병원 삼성창원병원'.split(' ');
assert.equal(stay.length + entered.length, 47); assert.equal(stay.length + left.length, 47);
both(stay, 'tertiary', 'tertiary'); both(entered, 'general', 'tertiary'); both(left, 'tertiary', 'general');
// 이름이 비슷한 다른 병원은 상급종합이 아니다
both(['강동경희대학교병원', '용인세브란스병원', '세종충남대학교병원', '창원경상국립대학교병원', '강원대학교병원', '서울의료원', '강남성심병원', '은평성모병원'], 'general', 'general');
// 간판 이름 그대로 큰 병원 카드를 연다. 동네 병원, 치과, 식당은 그대로
for (const n of ['삼성서울병원', '서울아산병원', '세브란스병원', '강북삼성병원', '강남세브란스병원', '고려대학교 안암병원', '인제대학교상계백병원', '경찰병원', '서울대학교병원']) assert.equal(subKind('hosp', J, n + '@1,2'), 'er', n);
for (const n of ['새길병원', '금강아산병원', '세브란스안과병원', '서울삼성요양병원', '구로성심병원', '연세내과의원']) { assert.equal(bigHospital(n), false, n); assert.equal(subKind('hosp', J, n + '@1,2'), 'hosp', n); }
assert.equal(subKind('hosp', J, '서울대학교치과병원'), 'dent');
assert.ok(isOpenAt('hosp', 3, J, y27, '서울아산병원@5,5'), '응급실은 밤에도');
// 값
const won = (n, t, o = {}) => hospitalWon(VISIT, n, { age: 40, t, ...o });
assert.deepEqual([won('은평성모병원', y26), won('은평성모병원', y27)], [9700, 10000]);
assert.deepEqual([won('서울대학교병원@3,4', y26), won('서울대학교병원@3,4', y27)], [21400, 22100]);
assert.deepEqual([won('강남세브란스병원', y26), won('강남세브란스병원', y27)], [21400, 10000]);
assert.equal(won('서울대학교병원', y26, { age: 70 }), 21400, '65세 정액제는 의원만');
assert.equal(won('서울대학교병원', y26, { age: NaN }), 21400);
assert.deepEqual([won('서울대학교병원', y26, { age: 5 }), won('은평성모병원', y26, { age: 5 }), won('은평성모병원', y26, { age: 6 })], [15000, 6800, 9700]);
assert.deepEqual([won('서울대학교병원', y26, { aid: true }), won('은평성모병원', y26, { aid: true })], [2000, 1500]);
assert.equal(hospitalWon('응급실 진료 (가벼운 증상, 본인부담 추정)', '서울대학교병원', { age: 40 }), null);
// 메뉴: 외래 이름과 기본값(종합병원)이 맞고, 외래 시간 밖에는 응급실만 남는다
assert.equal(J.menu.er.find(r => r[0] === VISIT)[1], won('은평성모병원', y26));
assert.deepEqual(J.menu.er.map(r => r[0]).filter(n => !J.erInfo.day.includes(n)), ['응급실 진료 (가벼운 증상, 본인부담 추정)']);
for (const n of J.erInfo.day) assert.ok(J.menu.er.some(r => r[0] === n), n);
assert.deepEqual([[9, 'wd'], [16.9, 'wd'], [17, 'wd'], [8.9, 'wd'], [11, 'sat'], [11, 'rest']].map(a => outpatientOpen(...a)), [true, true, false, false, false, false]);
assert.equal(TERTIARY.length, 2);
// 간판에 '종합병원'이 들어도 동물병원, 구두와 옷 수선집은 사람 병원이 아니다
const kindOf = n => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(n))?.[0];
for (const n of ['관악동물종합병원', '라라동물의료원', '24시 동물병원', '충현동물종합병원']) assert.equal(kindOf(n), 'vet', n);
for (const [n, k] of [['구두종합병원', 'cobbler'], ['옷수선종합병원', 'tailor']]) { assert.equal(kindOf(n), 'laundry', n); assert.equal(laundryService(n), k); }
assert.equal(kindOf('자동차병원'), 'car');
for (const n of ['서울아산병원', '국립중앙의료원', '튼튼내과의원', '밝은이비인후과']) assert.equal(kindOf(n), 'hosp', n);
// 병원 안 식당과 카페(음식점 간판)는 병원 카드를 열지 않는다
assert.ok(J.notFood.includes('hosp'));
console.log('hospital-tier OK');
