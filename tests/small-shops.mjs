// 화장품 가게(beauty), 문구점과 생활용품점(stat): 안내 창만 뜨던 흔한 간판(서울 간판 기준 약 650, 470곳)에서 물건 사기. 값과 시간은 추정
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { checkShopAge } from './helpers/shop-age-panel.mjs';
import { hoursFor, subKind } from '../public/lib/shop-hours.js';
import { VISIT_ER, erWon } from '../public/lib/er-copay.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
assert.equal(kindOf('올리브영 신촌점'), 'beauty'); assert.equal(kindOf('미소화장품'), 'beauty');
assert.equal(kindOf('다이소 신촌점'), 'stat'); assert.equal(kindOf('알파문구'), 'stat');
delete globalThis.__game;
assert.deepEqual(hoursFor('beauty', J, Date.UTC(2026, 11, 15, 3)), [10, 22]);
assert.deepEqual(hoursFor('stat', J, Date.UTC(2026, 11, 15, 3)), [9, 21]);
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
for (const k of ['beauty', 'stat']) for (const [n, p] of J.menu[k]) assert.ok(en[n] && p > 0, n);
console.log('small-shops OK');
// 휴대폰 매장(mobile): 서울 간판 약 690곳
{
  assert.equal(kindOf('신촌휴대폰'), 'mobile'); assert.equal(kindOf('SK텔레콤 신촌점'), 'mobile'); assert.equal(kindOf('폰마트 홍대점'), 'mobile');
  assert.deepEqual(hoursFor('mobile', J, Date.UTC(2026, 11, 15, 3)), [10, 21]);
  for (const [n, p] of J.menu.mobile) assert.ok(en[n] && p > 0, n);
  console.log('small-shops mobile OK');
}
// 이름 규칙 넓히기: OO스테이(숙박), 휘트니스(헬스장), 수선(세탁소), 아이스크림 가게
{
  assert.equal(kindOf('한옥스테이'), 'stay'); assert.equal(kindOf('바디휘트니스'), 'gym'); assert.equal(kindOf('명품옷수선'), 'laundry');
  assert.equal(kindOf('배스킨라빈스 신촌점'), 'icecream'); assert.equal(kindOf('젤라또 가게'), 'icecream');
  assert.ok(J.menu.laundry.some(([n]) => n === '바지 기장 줄이기'));
  assert.deepEqual(hoursFor('icecream', J, Date.UTC(2026, 11, 15, 3)), [11, 23]);
  for (const [n] of J.menu.icecream) assert.ok(en[n], n);
  console.log('small-shops names OK');
}
// 스터디카페, 독서실: 커피 메뉴(cafe) 대신 이용권, 24시간 (서울 간판 약 990곳, 값 추정)
{
  assert.equal(kindOf('열공스터디카페'), 'study'); assert.equal(kindOf('명문독서실'), 'study'); assert.equal(kindOf('동네카페'), 'cafe');
  assert.equal(hoursFor('study', J, Date.UTC(2026, 11, 15, 3)), undefined);
  for (const [n] of J.menu.study) assert.ok(en[n], n);
  console.log('small-shops study OK');
}
// 정육점, 축산(butcher): 고깃집(meat) 메뉴 대신 고기 사기 (서울 간판 약 1,300곳, 값 추정), 정육식당은 그대로 고깃집
{
  assert.equal(kindOf('대박정육점'), 'butcher'); assert.equal(kindOf('한우축산'), 'butcher'); assert.equal(kindOf('마장정육식당'), 'meat');
  assert.deepEqual(hoursFor('butcher', J, Date.UTC(2026, 11, 15, 3)), [9, 21]);
  for (const [n] of J.menu.butcher) assert.ok(en[n], n);
  console.log('small-shops butcher OK');
}
// 과일, 채소 가게(grocer)와 반찬 가게(byName side): 서울 간판 약 1,000곳, 값 추정. 야채곱창 같은 음식점은 그대로
{
  assert.equal(kindOf('싱싱과일'), 'grocer'); assert.equal(kindOf('경동청과'), 'grocer'); assert.equal(kindOf('엄마손반찬'), 'grocer');
  assert.notEqual(kindOf('신림야채곱창'), 'grocer');
  const { subKind } = await import('../public/lib/shop-hours.js');
  assert.equal(subKind('grocer', J, '엄마손반찬@1,2'), 'side'); assert.equal(subKind('grocer', J, '싱싱과일@1,2'), 'grocer');
  for (const k of ['grocer', 'side']) for (const [n] of J.menu[k]) assert.ok(en[n], n);
  console.log('small-shops grocer OK');
}
// 이름 겹침 고치기: 은행나무집(식당)은 은행 아님, 가게 지점 이름 '강서점'과 '명문고시원'은 서점 아님
{
  for (const n of ['은행나무집', '은행골 신촌점', '은행나무한의원']) assert.notEqual(kindOf(n), 'bank', n);
  assert.equal(kindOf('하나은행 신촌지점'), 'bank'); assert.equal(kindOf('새마을금고'), 'bank');
  for (const n of ['명문고시원', '피자 강서점', '용문고시원']) assert.notEqual(kindOf(n), 'book', n);
  assert.equal(kindOf('교보문고 광화문점'), 'book'); assert.equal(kindOf('한길서점'), 'book'); assert.equal(kindOf('동네책방'), 'book');
  console.log('small-shops names2 OK');
}
// 이름 겹침: 세탁편의점은 세탁소, 스파게티 가게와 옷 가게 스파오는 목욕탕 아님, 호텔런드리는 세탁소
{
  assert.equal(kindOf('크린세탁편의점'), 'laundry'); assert.equal(kindOf('GS25 신촌점'), 'conv'); assert.equal(kindOf('행복편의점'), 'conv');
  for (const n of ['스파게티스토리', '스파오 명동점']) assert.notEqual(kindOf(n), 'bath', n);
  assert.equal(kindOf('해수사우나'), 'bath'); assert.equal(kindOf('도심스파'), 'bath');
  assert.equal(kindOf('호텔런드리'), 'laundry');
  console.log('small-shops names3 OK');
}
// 이름 겹침: 축산정육식당은 고깃집, 법무사합동사무소는 주민센터 아님
{
  assert.equal(kindOf('한우축산정육식당'), 'meat'); assert.equal(kindOf('정육점식당'), 'meat'); assert.equal(kindOf('현대정육점'), 'butcher');
  assert.notEqual(kindOf('법무사합동사무소'), 'civic'); assert.equal(kindOf('신촌동사무소'), 'civic');
  console.log('small-shops names4 OK');
}
// 실내 체육(sport): 탁구장, 스크린골프(golf), 볼링장(bowl), 클라이밍(climb). 값과 시간은 추정
{
  const { subKind } = await import('../public/lib/shop-hours.js');
  for (const n of ['OO탁구장', '골프존파크 신촌점', '스타볼링장', '더클라이밍 연남']) assert.equal(kindOf(n), 'sport', n);
  assert.equal(subKind('sport', J, '골프존파크 신촌점@1,2'), 'golf'); assert.equal(subKind('sport', J, '스타볼링장@1,2'), 'bowl');
  assert.equal(subKind('sport', J, 'OO탁구장@1,2'), 'sport');
  assert.deepEqual(hoursFor('sport', J, Date.UTC(2026, 11, 15, 3), '골프존파크 신촌점@1,2'), [8, 26]);
  for (const k of ['sport', 'golf', 'bowl', 'climb']) for (const [n] of J.menu[k]) assert.ok(en[n], n);
  console.log('small-shops sport OK');
}
// 세차장(carwash, 차를 탄 채로도), 자전거 가게(cycle). 값과 시간은 추정
{
  assert.equal(kindOf('셀프세차장'), 'carwash'); assert.equal(kindOf('삼천리자전거 신촌점'), 'cycle'); assert.equal(kindOf('제일카센타'), 'car');
  assert.ok(J.drive.includes('carwash'));
  for (const k of ['carwash', 'cycle']) for (const [n] of J.menu[k]) assert.ok(en[n], n);
  console.log('small-shops carwash OK');
}
// 부동산(realty): 원룸 월세 시세 묻기 (다방 2026-06 서울 평균 64만 원 x 지역 rentIdx, 강남 3구 1.45)
{
  const src = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
  assert.equal(kindOf('행복공인중개사사무소'), 'realty'); assert.equal(kindOf('신촌부동산'), 'realty');
  assert.equal(J.rentRef.seoulMan, 64);
  assert.match(src, /if \(k === 'realty'\) \{ const sd = regionSido\(st\.pos\)/);
  assert.match(src, /const RENT_BY = Object\.fromEntries\(Object\.values\(REGIONS\)/);
  const { REGIONS } = await import('../public/lib/kr-life-economy.js');
  assert.equal(Math.round(J.rentRef.seoulMan * REGIONS.gangnam.rentIdx), 93);
  assert.equal(Math.round(J.rentRef.seoulMan * REGIONS.busan.rentIdx), 45);
  assert.ok(en[J.t.realtyRent] && en[J.t.realtyAsk]);
  console.log('small-shops realty OK');
}
// 설날, 추석 당일: 동네 가게(안경원, 과일 가게, 정육점, 휴대폰 매장, 부동산, 자전거, 세차장, 동물병원, 한의원, 치과)는 쉼 (추정)
{
  delete globalThis.__game;
  const chuseok = Date.UTC(2027, 8, 15, 3); // 2027 추석 9/15(수)
  for (const k of ['optic', 'grocer', 'butcher', 'mobile', 'realty', 'cycle', 'carwash', 'vet']) assert.equal(hoursFor(k, J, chuseok), null, k);
  assert.equal(hoursFor('hosp', J, chuseok, '서울치과의원@1,2'), null);
  assert.deepEqual(hoursFor('optic', J, Date.UTC(2027, 8, 8, 3)), [10, 21], '평일');
  console.log('small-shops lunar OK');
}
// 학원, 교습소(acad): 수강 상담에서 2025 사교육비 조사 값, 평일 13~22시, 토 10~18시, 일 휴무(추정)
{
  const src = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
  for (const n of ['OO수학학원', '피아노교습소', '영어어학원']) assert.equal(kindOf(n), 'acad', n);
  for (const n of ['OO공부방', '라라피아노', '보라미술', '쇼팽피아노교습']) assert.equal(kindOf(n), 'acad', n); // 학원 간판에서 '학원'을 뺀 이름들
  for (const n of ['중고피아노매입', '피아노바', '수피아노래바']) assert.notEqual(kindOf(n), 'acad', n);
  assert.notEqual(kindOf('제빵학원'), 'acad'); assert.notEqual(kindOf('OO운전학원'), 'acad');
  assert.match(src, /if \(k === 'acad' \|\| k === 'dojo' \|\| k === 'travel' \|\| k === 'pcfix' \|\| k === 'interior' \|\| k === 'furn' \|\| k === 'elec' \|\| k === 'counsel' \|\| k === 'aid' \|\| k === 'rentcar'\) return show\(c\.icon \+ ' ' \+ c\.name, '', \[\[T\[k \+ 'Ask'\], null/);
  assert.match(J.t.acadCost, /51만.*63만.*79만/);
  assert.deepEqual(hoursFor('acad', J, Date.UTC(2026, 11, 15, 3)), [13, 22]); assert.equal(hoursFor('acad', J, Date.UTC(2026, 11, 20, 3)), null);
  assert.ok(en[J.t.acadCost] && en[J.t.acadAsk]);
  console.log('small-shops acad OK');
}
// 이름에 24시, 무인이 든 가게는 날마다 24시간 (관공서, 도서관, 대형마트 제외)
{
  delete globalThis.__game;
  const sun = Date.UTC(2026, 11, 20, 3);
  assert.deepEqual(hoursFor('vet', J, sun, '24시 더파크동물의료센터@1,2'), [0, 24], '24시 동물병원은 일요일에도');
  assert.equal(hoursFor('vet', J, sun, '행복동물병원@1,2'), null);
  assert.deepEqual(hoursFor('icecream', J, Date.UTC(2026, 11, 15, 18), '무인 아이스크림 할인점@1,2'), [0, 24]);
  assert.deepEqual(hoursFor('laundry', J, sun, '24시 셀프빨래방@1,2'), [0, 24]);
  assert.equal(hoursFor('mart', J, Date.UTC(2026, 11, 13, 3), '이마트 24시 신촌점@1,2'), null, '대형마트 의무휴업은 그대로');
  console.log('small-shops 24h OK');
}
// 네일숍, 피부관리실(nail, byName skin), 반려동물 용품점(pet): 평일 10~21시(추정)
{
  delete globalThis.__game;
  for (const n of ['OO네일', '라라 네일아트', '피부관리실 OO', '바디 왁싱']) assert.equal(kindOf(n), 'nail', n);
  for (const n of ['OO애견샵', '반려동물 용품 할인점', 'OO펫마트']) assert.equal(kindOf(n), 'pet', n);
  assert.equal(subKind('nail', J, '피부관리실 OO@1,2'), 'skin');
  assert.ok(J.menu.nail.length && J.menu.skin.length && J.menu.pet.length);
  assert.deepEqual(hoursFor('nail', J, Date.UTC(2026, 11, 15, 3)), [10, 21]);
  for (const r of [...J.menu.nail, ...J.menu.skin, ...J.menu.pet]) assert.ok(en[r[0]], r[0]);
  console.log('small-shops nail/pet OK');
}
// 태권도장 같은 도장(dojo): 평일 14~21시, 주말과 공휴일 쉼(추정), 수강 상담은 학원과 같은 길
{
  delete globalThis.__game;
  for (const n of ['OO태권도', '합기도 체육관', 'OO주짓수', 'OO복싱클럽', 'OO검도관']) assert.equal(kindOf(n), 'dojo', n);
  assert.notEqual(kindOf('OO헬스'), 'dojo');
  assert.equal(kindOf('황룡체육관'), 'dojo'); assert.notEqual(kindOf('OO구민체육관'), 'dojo'); assert.notEqual(kindOf('종합체육관구내식당'), 'dojo'); // 동네 'OO체육관'은 흔히 태권도장
  assert.deepEqual(hoursFor('dojo', J, Date.UTC(2026, 11, 15, 3)), [14, 21]);
  assert.equal(hoursFor('dojo', J, Date.UTC(2026, 11, 19, 3)), null, '토요일');
  assert.equal(hoursFor('dojo', J, Date.UTC(2026, 11, 25, 3)), null, '성탄절');
  assert.match(J.t.dojoCost, /추정/); assert.ok(en[J.t.dojoCost] && en[J.t.dojoAsk] && en[J.shop.find(r => r[0] === 'dojo')[3]]);
  console.log('small-shops dojo OK');
}
// 여행사(travel): 평일 9~18시, 주말 공휴일 쉼(추정), 상담은 학원과 같은 길
{
  delete globalThis.__game;
  for (const n of ['OO여행사', '하나투어 OO점', 'OO여행센터']) assert.equal(kindOf(n), 'travel', n);
  assert.notEqual(kindOf('투어 카페'), 'travel');
  assert.deepEqual(hoursFor('travel', J, Date.UTC(2026, 11, 15, 3)), [9, 18]);
  assert.equal(hoursFor('travel', J, Date.UTC(2026, 11, 19, 3)), null, '토요일');
  assert.match(readFileSync('public/interact/city-interact.js', 'utf8'), /k === 'travel' \|\| k === 'pcfix' \|\| k === 'interior' \|\| k === 'furn' \|\| k === 'elec' \|\| k === 'counsel' \|\| k === 'aid' \|\| k === 'rentcar'\) return show/);
  assert.ok(en[J.t.travelCost] && en[J.t.travelAsk] && en[J.shop.find(r => r[0] === 'travel')[3]]);
  console.log('small-shops travel OK');
}
// 컴퓨터 수리점(pcfix): 평일 10~20시, 토 10~18시, 일 공휴일 쉼(추정). 'OO컴퓨터크리닝'은 세탁소
{
  delete globalThis.__game;
  for (const n of ['우리동네컴퓨터수리', '노트북수리', '컴닥터']) assert.equal(kindOf(n), 'pcfix', n);
  assert.equal(kindOf('은혜컴퓨터크리닝'), 'laundry'); assert.equal(kindOf('OO컴퓨터학원'), 'acad');
  assert.deepEqual(hoursFor('pcfix', J, Date.UTC(2026, 11, 19, 3)), [10, 18], '토요일');
  assert.equal(hoursFor('pcfix', J, Date.UTC(2026, 11, 20, 3)), null, '일요일');
  assert.match(J.t.pcfixCost, /추정/); assert.ok(en[J.t.pcfixCost] && en[J.t.pcfixAsk] && en[J.shop.find(r => r[0] === 'pcfix')[3]]);
  console.log('small-shops pcfix OK');
}

// 인테리어 업체(interior): 평일 9~18시, 토 9~15시, 일 공휴일 쉼(추정). 1,500만 원 이상은 등록 업체만(건설산업기본법 시행령 8조)
{
  for (const n of ['한빛인테리어', '대성지물포', '우리도배장판']) assert.equal(kindOf(n), 'interior', n);
  for (const n of ['인테리어카페 숲', '모던인테리어소품']) assert.notEqual(kindOf(n), 'interior', n);
  assert.deepEqual(hoursFor('interior', J, Date.UTC(2026, 11, 16, 3)), [9, 18], '수요일');
  assert.deepEqual(hoursFor('interior', J, Date.UTC(2026, 11, 19, 3)), [9, 15], '토요일');
  assert.equal(hoursFor('interior', J, Date.UTC(2026, 11, 20, 3)), null, '일요일');
  assert.match(J.t.interiorCost, /1,500만 원.*건설산업기본법 시행령 8조/); assert.ok(en[J.t.interiorCost] && en[J.t.interiorAsk] && en[J.shop.find(r => r[0] === 'interior')[3]] && en[J.near.interior]);
  assert.ok(J.notFood.includes('interior'));
  console.log('small-shops interior OK');
}

// 오토바이 가게: 간판 분류는 자전거 가게(cycle), 시간과 메뉴는 moto (매일 9~19시, 명절 당일 쉼, 추정)
{
  for (const n of ['에이스오토바이', '두바퀴모터사이클', '푸조스쿠터강북']) { assert.equal(kindOf(n), 'cycle', n); assert.equal(subKind('cycle', J, n), 'moto', n); }
  assert.equal(subKind('cycle', J, '삼천리자전거'), 'cycle');
  assert.deepEqual(hoursFor('cycle', J, Date.UTC(2026, 11, 16, 3), '대성오토바이'), [9, 19], '수요일');
  assert.deepEqual(hoursFor('cycle', J, Date.UTC(2026, 11, 20, 3), '대성오토바이'), [9, 19], '일요일'); assert.equal(J.openDay.lunar.moto, null);
  assert.ok(J.menu.moto.length >= 2 && J.menu.moto.every(([n]) => en[n]));
  console.log('small-shops moto OK');
}

// 동네 슈퍼('OO슈퍼', 'OO미니슈퍼')는 마트, 건어물과 젓갈 가게는 반찬,청과 가게(grocer)
{
  for (const n of ['동아슈퍼', '천호미니슈퍼', '한양슈퍼 본점']) assert.equal(kindOf(n), 'mart', n);
  for (const n of ['펫슈퍼', '슈퍼맨치킨']) assert.notEqual(kindOf(n), 'mart', n);
  for (const n of ['중부건어물', '강경젓갈']) assert.equal(kindOf(n), 'grocer', n);
  console.log('small-shops super OK');
}

// 열쇠 가게(key): 매일 9~21시, 이름에 24시가 있으면 24시간, 명절 당일 쉼 (추정)
{
  for (const n of ['현대열쇠', '천호동열쇠도어락인터폰', '사당동24시출장열쇠']) assert.equal(kindOf(n), 'key', n);
  assert.deepEqual(hoursFor('key', J, Date.UTC(2026, 11, 20, 3), '현대열쇠'), [9, 21], '일요일');
  assert.deepEqual(hoursFor('key', J, Date.UTC(2026, 11, 16, 3), '사당동24시출장열쇠'), [0, 24]);
  assert.equal(J.openDay.lunar.key, null);
  assert.ok(J.menu.key.every(([n]) => en[n]) && en[J.near.key] && en[J.shop.find(r => r[0] === 'key')[3]] && J.notFood.includes('key'));
  console.log('small-shops key OK');
}

// 가구점(furn): 매일 10~20시, 명절 당일 쉼(추정), 상담형(배송, 대형폐기물 신고)
{
  for (const n of ['동서가구', '편백나무침대가구', '행복씽크대']) assert.equal(kindOf(n), 'furn', n);
  for (const n of ['나무가구공방', '가구카페 오후']) assert.notEqual(kindOf(n), 'furn', n);
  assert.deepEqual(hoursFor('furn', J, Date.UTC(2026, 11, 20, 3)), [10, 20], '일요일');
  assert.equal(J.openDay.lunar.furn, null);
  assert.match(J.t.furnCost, /대형폐기물/); assert.ok(en[J.t.furnCost] && en[J.t.furnAsk] && en[J.near.furn] && en[J.shop.find(r => r[0] === 'furn')[3]] && J.notFood.includes('furn'));
  console.log('small-shops furn OK');
}

// 가전 가게(elec): 가전 매장, 전파사, 에어컨 설치,청소. 매일 10~20시, 명절 당일 쉼(추정), 상담형(품질보증, 폐가전 무상 방문수거)
{
  for (const n of ['늘푸른종합가전', '우주전파사', '관악구에어컨청소', '신흥전자']) assert.equal(kindOf(n), 'elec', n);
  for (const n of ['한국안전자동화', '한영전자부품', '베이프전자담배']) assert.notEqual(kindOf(n), 'elec', n);
  assert.deepEqual(hoursFor('elec', J, Date.UTC(2026, 11, 20, 3)), [10, 20], '일요일');
  assert.equal(J.openDay.lunar.elec, null);
  assert.match(J.t.elecCost, /소비자분쟁해결기준/); assert.ok(en[J.t.elecCost] && en[J.t.elecAsk] && en[J.near.elec] && en[J.shop.find(r => r[0] === 'elec')[3]] && J.notFood.includes('elec'));
  console.log('small-shops elec OK');
}

// 전자담배 가게(vape): 매일 11~22시, 명절 당일 쉼(추정), 만 19세 미만에게는 안 팜(청소년보호법)
{
  for (const n of ['베이프전자담배', 'OO전자담배 신촌점']) assert.equal(kindOf(n), 'vape', n);
  assert.deepEqual(hoursFor('vape', J, Date.UTC(2026, 11, 20, 3)), [11, 22]);
  assert.equal(J.openDay.lunar.vape, null);
  await checkShopAge(J, 'vape', '베이프전자담배', J.t.minorVape);
  assert.ok(J.menu.vape.every(([n]) => en[n]) && en[J.t.minorVape] && en[J.near.vape] && J.notFood.includes('vape'));
  console.log('small-shops vape OK');
}

// 안마원(anma, 의료법 82조 시각장애인 안마사): 매일 10~22시(추정). 정신건강의학과, 마취통증의학과, 의료원은 병원
{
  for (const n of ['튼튼안마원', '해동힐링안마원', 'OO안마시술소']) assert.equal(kindOf(n), 'anma', n);
  for (const n of ['세종신경정신과', '발산마곡올바른마취통증', '서울특별시서울의료원']) assert.equal(kindOf(n), 'hosp', n);
  assert.deepEqual(hoursFor('anma', J, Date.UTC(2026, 11, 20, 3)), [10, 22]);
  assert.match(J.anmaShop.note, /의료법 82조/);
  assert.ok(J.menu.anma.every(([n]) => en[n]) && en[J.near.anma] && en[J.shop.find(r => r[0] === 'anma')[3]] && J.notFood.includes('anma'));
  console.log('small-shops anma OK');
}

// 상담센터(counsel): 심리상담, 아동 발달, 언어치료. 평일 10~20, 토 10~17시, 일 공휴일 쉼(추정). 바우처와 109 안내
{
  for (const n of ['화인심리상담센터', '하늘발달상담센터', 'OO언어치료실']) assert.equal(kindOf(n), 'counsel', n);
  for (const n of ['부동산분쟁상담센터', '깊은생각상담센터학원', '인정영양상담센터']) assert.notEqual(kindOf(n), 'counsel', n);
  assert.deepEqual(hoursFor('counsel', J, Date.UTC(2026, 11, 19, 3)), [10, 17], '토요일');
  assert.equal(hoursFor('counsel', J, Date.UTC(2026, 11, 20, 3)), null, '일요일');
  assert.match(J.t.counselCost, /109/); assert.ok(en[J.t.counselCost] && en[J.t.counselAsk] && en[J.near.counsel] && en[J.shop.find(r => r[0] === 'counsel')[3]] && J.notFood.includes('counsel'));
  console.log('small-shops counsel OK');
}

// 의료기, 보청기 가게(aid): 평일 9~18, 토 9~13시, 일 공휴일 쉼(추정). 보청기 건강보험 기준액 131만 원, 90 %, 5년
{
  for (const n of ['남일의료기', '닥터오의료기기보청기', 'OO보청기 센터']) assert.equal(kindOf(n), 'aid', n);
  assert.deepEqual(hoursFor('aid', J, Date.UTC(2026, 11, 19, 3)), [9, 13], '토요일');
  assert.equal(hoursFor('aid', J, Date.UTC(2026, 11, 20, 3)), null, '일요일');
  assert.match(J.t.aidCost, /131만 원/); assert.ok(en[J.t.aidCost] && en[J.t.aidAsk] && en[J.near.aid] && en[J.shop.find(r => r[0] === 'aid')[3]] && J.notFood.includes('aid'));
  console.log('small-shops aid OK');
}

// 인쇄소, 복사집(print): 평일 9~19, 토 10~15시, 일 공휴일 쉼(추정). 'OO복사'로 끝나는 절 이름은 뺌
{
  for (const n of ['정문인쇄', '송파복사집', '실사출력센터']) assert.equal(kindOf(n), 'print', n);
  for (const n of ['경복사', '한국실사출력인쇄공업협']) assert.notEqual(kindOf(n), 'print', n);
  assert.deepEqual(hoursFor('print', J, Date.UTC(2026, 11, 19, 3)), [10, 15], '토요일');
  assert.equal(hoursFor('print', J, Date.UTC(2026, 11, 20, 3)), null, '일요일');
  assert.ok(J.menu.print.every(([n]) => en[n]) && en[J.near.print] && en[J.shop.find(r => r[0] === 'print')[3]] && J.notFood.includes('print'));
  console.log('small-shops print OK');
}

// 렌터카 업체(rentcar): 매일 8~20시(추정), 상담형(등록 업체, 약관 보험, 소비자원)
{
  for (const n of ['포세이돈렌트카', '한강렌터카', '초이스렌트카천호영업소']) assert.equal(kindOf(n), 'rentcar', n);
  assert.notEqual(kindOf('청호나이스렌탈'), 'rentcar');
  assert.deepEqual(hoursFor('rentcar', J, Date.UTC(2026, 11, 20, 3)), [8, 20]);
  assert.match(J.t.rentcarCost, /28조/); assert.ok(en[J.t.rentcarCost] && en[J.t.rentcarAsk] && en[J.near.rentcar] && en[J.shop.find(r => r[0] === 'rentcar')[3]] && J.notFood.includes('rentcar'));
  console.log('small-shops rentcar OK');
}

// 철물점 겨울 물건: 염화칼슘 11~3월, 수도 계량기 보온재 11~2월 (season)
{
  assert.deepEqual(J.season['제설용 염화칼슘 (25 kg)'], [11, 3]); assert.deepEqual(J.season['수도 계량기 보온재'], [11, 2]);
  for (const n of ['제설용 염화칼슘 (25 kg)', '수도 계량기 보온재']) assert.ok(J.menu.hard.some(([m]) => m === n) && en[n], n);
  console.log('small-shops hard winter OK');
}

// 여름 철 메뉴: 국숫집 콩국수 6~8월(식당 메뉴판도 inSeason), 카페 팥빙수 5~9월
{
  assert.deepEqual(J.season['콩국수'], [6, 8]); assert.deepEqual(J.season['팥빙수'], [5, 9]);
  assert.ok(J.board.noodle.some(([n]) => n === '콩국수') && J.menu.cafe.some(([n]) => n === '팥빙수') && en['콩국수'] && en['팥빙수']);
  assert.match(readFileSync('public/interact/city-interact.js', 'utf8'), /board\.filter\(\(\[n\]\) => noDrink\(n\) && inSeason\(n\)\)/);
  assert.deepEqual(J.season['얼음컵'], [5, 9]); assert.ok(J.menu.conv.some(([n]) => n === '얼음컵') && en['얼음컵']);
  console.log('small-shops summer menu OK');
}

// 약국과 편의점 보건용 마스크(미세먼지, 독감 철): 늘 판다
// 과일, 김장 철: 수박 6~8월, 딸기 12~5월, 절임배추 11~12월 (청과 가게)
{ const sold = m => J.menu.grocer.map(r => r[0]).filter(n => { const r = J.season[n]; return !Array.isArray(r) || (r[0] <= r[1] ? m >= r[0] && m <= r[1] : m >= r[0] || m <= r[1]); });
  assert.ok(sold(7).includes('수박 한 통') && !sold(7).includes('딸기 한 팩 (500 g)') && !sold(7).includes('절임배추 (20 kg)'));
  assert.ok(sold(12).includes('딸기 한 팩 (500 g)') && sold(12).includes('절임배추 (20 kg)') && !sold(12).includes('수박 한 통'));
  for (const n of ['수박 한 통', '딸기 한 팩 (500 g)', '절임배추 (20 kg)']) assert.ok(en[n], n); console.log('small-shops fruit season OK'); }
{ for (const k of ['pharm', 'conv']) assert.ok(J.menu[k].some(([n]) => n === '마스크 5매'), k); assert.ok(en['마스크 5매']); console.log('small-shops mask OK'); }
// 인력사무소(jobs): 새벽 4시 반~18시, 토요일도, 일 공휴일 쉼(추정)
{
  delete globalThis.__game;
  for (const n of ['OO직업소개소', '대명인력', 'OO인력사무소']) assert.equal(kindOf(n), 'jobs', n);
  assert.deepEqual(hoursFor('jobs', J, Date.UTC(2026, 11, 19, 3)), [4.5, 18], '토요일');
  assert.equal(hoursFor('jobs', J, Date.UTC(2026, 11, 20, 3)), null, '일요일');
  assert.ok(en[J.t.jobsDone] && en[J.t.jobsGo] && en[J.shop.find(r => r[0] === 'jobs')[3]]);
  console.log('small-shops jobs OK');
}
// 화랑, 박물관(gallery): 10~18시, 주말도, 85 %는 정기 휴관(대개 월요일). 음식점 간판(cat 0)은 식당(J.notFood)
{
  delete globalThis.__game;
  const { weeklyDay } = await import('../public/lib/shop-hours.js');
  for (const n of ['갤러리나우', 'OO미술관', '옛생활박물관']) assert.equal(kindOf(n), 'gallery', n);
  for (const n of ['갤러리카페', '미술관옆돈가스', '쭈꾸미술관', '규수방웨딩갤러리', '갤러리아백화점']) assert.notEqual(kindOf(n), 'gallery', n);
  assert.ok(J.notFood.includes('gallery'));
  assert.deepEqual(hoursFor('gallery', J, Date.UTC(2026, 11, 20, 3), 'x'), [10, 18], '일요일 엶');
  const ds = [...Array(2000)].map((_, i) => weeklyDay('gallery', 'g' + i)), mon = ds.filter(d => d === 1).length / ds.length;
  assert.ok(mon > 0.6 && mon < 0.76 && ds.every(d => d === -1 || d === 0 || d === 1), 'mon ' + mon);
  assert.ok(readFileSync('public/interact/city-interact.js', 'utf8').includes("J.notFood?.includes(kind)) [kind, re, icon, verb] = shopRe.at(-1)"));
  console.log('small-shops gallery OK');
}
// 세무, 법무, 노무, 변호사 사무소(pro): 평일 9~18시, 이름에 맞는 안내(J.proAdvice)
{
  delete globalThis.__game;
  for (const n of ['OO세무회계', 'OO법무사사무소', 'OO노무법인', '법무법인OO', 'C&S세무법인', '마포세무서']) assert.equal(kindOf(n), 'pro', n);
  assert.equal(hoursFor('pro', J, Date.UTC(2026, 11, 19, 3)), null, '토요일');
  const pick = n => J.proAdvice.rows.find(([w]) => new RegExp(w).test(n))?.[1];
  assert.equal(pick('OO세무회계'), 'proTax'); assert.equal(pick('OO법무사사무소'), 'proReg'); assert.equal(pick('OO노무법인'), 'proLabor'); assert.equal(pick('법무법인OO'), 'proLaw');
  for (const n of ['OO건축사사무소', 'OO행정사사무소', 'OO특허법률사무소']) assert.equal(kindOf(n), 'pro', n);
  assert.equal(pick('OO건축사사무소'), 'proArch'); assert.equal(pick('OO행정사사무소'), 'proAdmin'); assert.equal(pick('OO특허법률사무소'), 'proPatent');
  for (const k of ['proTax', 'proReg', 'proLabor', 'proLaw', 'proArch', 'proAdmin', 'proPatent']) assert.ok(en[J.t[k]], k);
  console.log('small-shops pro OK');
}
// 사진관(photo 안의 studio): 이름의 사진관, 스튜디오. 생활 서비스(cat 4) 'OO스튜디오'는 J.byCat으로 사진관. 증명, 여권 사진, 평일 10~20 토 10~18 일 쉼
{
  delete globalThis.__game;
  assert.equal(subKind('photo', J, 'OO사진관'), 'studio'); assert.equal(subKind('photo', J, '인생네컷 OO점'), 'photo');
  assert.deepEqual(J.byCat[0], ['스튜디오', 4, 'photo']);
  const cat3 = n => J.byCat.find(([w, c]) => c === 3 && new RegExp(w).test(n))?.[2];
  assert.equal(cat3('김쌤고등수학'), 'acad'); assert.equal(cat3('우일유치원'), undefined); assert.equal(cat3('시립화곡청소년센터'), undefined); // 교육 분류 이름 모를 간판은 학원
  assert.deepEqual(hoursFor('photo', J, Date.UTC(2026, 11, 19, 3), '명성스튜디오'), [10, 18], '토요일');
  assert.equal(hoursFor('photo', J, Date.UTC(2026, 11, 20, 3), '명성스튜디오'), null, '일요일');
  assert.ok(J.menu.studio.every(([n]) => en[n]));
  assert.ok(readFileSync('public/interact/city-interact.js', 'utf8').includes('catRe.find(([w, c]) => c === s[4] && w.test(s[3]))'));
  console.log('small-shops studio OK');
}
// 병원 간판 더: 소아청소년과(잘린 이름 포함), 정신건강의학, 마취통증의학, 신경과, 보건소, 메디컬 센터, 의료재단
{
  for (const n of ['튼튼사랑소아청소년과의', '서울마음숲정신건강의학', '연세메트로마취통증의학', '이상구신경과', '중랑구 보건소', '가야 메디컬 센터', '미래의료재단']) assert.equal(kindOf(n), 'hosp', n);
  assert.equal(kindOf('24시데이원동물의료센터'), 'vet');
  console.log('small-shops hosp2 OK');
}
// 생활 서비스(cat 4) 이름 모를 간판: 'OO살롱'은 미용실, 'OO뷰티', 'OO스킨케어'는 피부, 네일 관리(J.byCat). 'OO미용', 'OO머리방'은 미용실
{
  for (const n of ['초원미용', '수경머리방']) assert.equal(kindOf(n), 'hair', n);
  assert.notEqual(kindOf('OO미용재료'), 'hair');
  const c4 = n => J.byCat.find(([w, c]) => c === 4 && new RegExp(w).test(n))?.[2];
  assert.equal(c4('라온살롱'), 'hair'); assert.equal(c4('천일광택'), 'carwash'); assert.equal(c4('대명모터스'), 'car'); assert.equal(c4('아베크포토'), 'photo'); assert.equal(subKind('photo', J, '아베크포토'), 'studio'); assert.equal(subKind('photo', J, 'OO포토부스'), 'photo'); assert.equal(c4('구삼뷰티'), 'nail'); assert.equal(subKind('nail', J, '엘림스킨케어'), 'skin');
  console.log('small-shops cat4 OK');
}
// 교회, 성당, 사찰(worship): 6~21시 날마다, 이름에 맞는 안내(J.worshipAdvice), 음식점 간판은 식당(J.notFood)
{
  delete globalThis.__game;
  for (const n of ['OO교회', 'OO동성당', 'OO사찰']) assert.equal(kindOf(n), 'worship', n);
  assert.ok(J.notFood.includes('worship'));
  assert.deepEqual(hoursFor('worship', J, Date.UTC(2026, 11, 20, 3), 'x'), [6, 21], '일요일');
  const pick = n => J.worshipAdvice.rows.find(([w]) => new RegExp(w).test(n))?.[1];
  assert.equal(pick('OO동성당'), 'worCath'); assert.equal(pick('OO교회'), 'worChurch');
  for (const k of ['worChurch', 'worCath', 'worTemple']) assert.ok(en[J.t[k]], k);
  console.log('small-shops worship OK');
}
// 'OO수산', 'OO농산'은 장보기, 'OO화원', 'OO꽃'은 꽃집. 음식점 간판(cat 0)이면 식당(J.notFood): 횟집 'OO수산', 꽃게집은 식당
{
  for (const n of ['대성수산', '하나농산', '행복화원', '들꽃이야기']) assert.ok(['grocer', 'flower'].includes(kindOf(n)), n);
  assert.notEqual(kindOf('꽃게탕집'), 'flower'); assert.notEqual(kindOf('꽃등심'), 'flower');
  for (const k of ['grocer', 'flower']) assert.ok(J.notFood.includes(k), k);
  console.log('small-shops market2 OK');
}
// 큰 병원(byName er): 따로 메뉴, 응급실 값은 lib/er-copay.js, 검진과 독감 접종은 그대로
{
  assert.equal(subKind('hosp', J, 'OO대학교병원'), 'er');
  const m = Object.fromEntries(J.menu.er.map(([n, v]) => [n, v]));
  assert.equal(m[VISIT_ER], erWon(3, { mild: true })); assert.deepEqual([erWon(1, { mild: true }), erWon(2, { mild: true })], [220000, 100000], '권역, 지역센터의 경증 90 %');
  assert.ok(m[J.checkup.name] === 0 && J.menu.er.every(([n]) => en[n]));
  assert.match(J.erInfo.note, /2024-09-13/);
  console.log('small-shops er OK');
}
// 드라이 크리닝 가게는 세탁소(laundry). 'OO컴퓨터크리닝'도 옛 세탁소 이름. 실내, 에어컨 크리닝(청소 업체)은 아님
{
  for (const n of ['현대크리닝', '노블레스명품크리닝', '월드크리닝흑석']) assert.equal(kindOf(n), 'laundry', n);
  for (const n of ['상상실내크리닝', '한마음에어컨클리닝']) assert.notEqual(kindOf(n), 'laundry', n);
  console.log('small-shops cleaning OK');
}
// 철물점(hard): 평일 8~20, 토 8~18, 일요일, 공휴일 쉼 (추정). 철물마트는 대형마트 아님
{
  delete globalThis.__game;
  for (const n of ['OO철물', '대성철물점', '한양공구마트', 'OO철물마트']) assert.equal(kindOf(n), 'hard', n);
  assert.deepEqual(hoursFor('hard', J, Date.UTC(2026, 11, 15, 3)), [8, 20]);
  assert.deepEqual(hoursFor('hard', J, Date.UTC(2026, 11, 19, 3)), [8, 18]);
  assert.equal(hoursFor('hard', J, Date.UTC(2026, 11, 20, 3)), null);
  for (const r of J.menu.hard) assert.ok(en[r[0]], r[0]);
  console.log('small-shops hardware OK');
}
// 건강원(tonic): 즙 30포 묶음(값 추정), 평일과 토 9~19, 일요일 쉼(추정). 흑염소 간판은 대개 식당이라 뺌
{
  delete globalThis.__game;
  for (const n of ['OO건강원', '참배즙', '장수건강원']) assert.equal(kindOf(n), 'tonic', n);
  assert.deepEqual(hoursFor('tonic', J, Date.UTC(2026, 11, 15, 3)), [9, 19]);
  assert.equal(hoursFor('tonic', J, Date.UTC(2026, 11, 20, 3)), null);
  for (const r of J.menu.tonic) assert.ok(en[r[0]], r[0]);
  console.log('small-shops tonic OK');
}
// 설날, 추석 당일 닫는 동네 가게(R218~R230 새 종류와 학원, 세탁소)
{
  delete globalThis.__game;
  const chu = Date.UTC(2027, 8, 15, 3); // 2027 추석 9/15(수)
  for (const k of ['nail', 'pet', 'lotto', 'hard', 'tonic', 'dojo', 'acad', 'laundry']) assert.equal(hoursFor(k, J, chu), null, k);
  assert.equal(hoursFor('nail', J, chu, 'OO피부관리@1,2'), null, 'skin');
  console.log('small-shops lunar2 OK');
}
// 공공심야약국(NIGHT_PHARM): 약국 0.8 %는 날마다 새벽 1시(25)까지, 쉬는 날에도
{
  delete globalThis.__game;
  const { NIGHT_PHARM, isOpenAt } = await import('../public/lib/shop-hours.js');
  const ids = [...Array(5000)].map((_, i) => `약국${i}@${i},${i * 7}`), wd = Date.UTC(2026, 11, 16, 3), sun = Date.UTC(2026, 11, 20, 3);
  const late = ids.filter(id => hoursFor('pharm', J, wd, id)?.[1] === 25);
  assert.ok(late.length > 20 && late.length < 70, 'share ' + late.length);
  assert.ok(late.every(id => hoursFor('pharm', J, sun, id)?.[1] === 25), '일요일에도');
  assert.ok(isOpenAt('pharm', 0.5, J, wd, late[0]), '0시 반 열림');
  assert.ok(!isOpenAt('pharm', 0.5, J, wd, ids.find(id => !late.includes(id))), '보통 약국 0시 반 닫힘');
  assert.equal(NIGHT_PHARM.end, 25);
  console.log('small-shops night pharm OK', late.length);
}
