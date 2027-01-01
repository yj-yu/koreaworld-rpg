// 대형마트 의무휴업 (lib/shop-hours.js martOff, lib/mart-days.js 시군구 표): 둘째, 넷째 일요일(대구, 서초구 등은 평일), 기업형 슈퍼 포함, 동네 마트는 해당 없음, 영업 10~24시
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { hoursFor, martOff, martRuleOf, subKind } from '../public/lib/shop-hours.js';
import { closesOn, martRule, MART_DAYS, SUNDAY } from '../public/lib/mart-days.js';
import { createDongs } from '../public/app-ext/kr-dongs.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const src = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
delete globalThis.__game;
// 1. 가게 분류: 이마트 성수점 -> mart, 이마트24 -> 편의점, 동네 마트 -> mart(시간 분류 mart)
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
assert.equal(kindOf('이마트 성수점'), 'mart'); assert.equal(kindOf('이마트24 성수역점'), 'conv');
assert.equal(kindOf('홈플러스 익스프레스 상도점'), 'mart'); assert.equal(kindOf('행복마트'), 'mart');
assert.equal(subKind('mart', J, '이마트 성수점@1,2'), 'martBig');
assert.equal(subKind('mart', J, '행복마트@1,2'), 'mart');
// 2. 2026-12: 13일(둘째 일요일), 27일(넷째 일요일) 휴무, 6일(첫째)과 20일(셋째)은 영업
const day = d => Date.UTC(2026, 11, d, 3);
assert.equal(martOff('martBig', day(13)), true); assert.equal(martOff('martBig', day(27)), true);
assert.equal(martOff('martBig', day(6)), false); assert.equal(martOff('martBig', day(20)), false);
assert.equal(martOff('martBig', day(14)), false, '월요일');
assert.equal(martOff('mart', day(13)), false, '동네 마트');
assert.equal(hoursFor('mart', J, day(13), '이마트 성수점@1,2'), null);
assert.deepEqual(hoursFor('mart', J, day(20), '이마트 성수점@1,2'), [10, 24]);
assert.deepEqual(hoursFor('mart', J, day(13), '행복마트@1,2'), [9, 23]);
// 요일을 고정한 시험(__game.weekday)에서는 쉬지 않음
globalThis.__game = { weekday: 0 }; assert.equal(martOff('martBig', day(13)), false); delete globalThis.__game;
// 3. 명절 당일 휴무, 닫힌 이유 문구, 메뉴
assert.equal(J.openDay.lunar.martBig, null);
assert.ok(J.menu.mart.length >= 5 && J.menu.mart.every(([n, p]) => n && p > 0));
assert.match(src, /s === null && martOff\(subKind\(k, J, c\.name\), .*?\) \? fmt\(T\.closedMart, \{ d: martRuleOf\(/);
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
assert.ok(en[J.t.closedMart]);
// 4. 시군구마다 다른 휴업일 (lib/mart-days.js). 자리는 게임과 같은 동 대표점(kr-dong-points.json)으로 찾는다
const json = f => JSON.parse(readFileSync(new URL('../public/data/' + f, import.meta.url)));
const dongs = createDongs(json('kr-dong-points.json')), units = json('gov/korea-gov.json').units;
const KZ = 110950, KX = 88237.38, id = (name, la, lo) => `${name}@${Math.round((lo - 126.978) * KX)},${Math.round((37.5665 - la) * KZ)}`;
globalThis.__game = { areaAt: (x, z) => dongs.at(37.5665 - z / KZ, 126.978 + x / KX) };
const open = (shop, d) => hoursFor('mart', J, day(d), shop) !== null;
const [daegu, cheongju, jeju, suwon] = [id('이마트 만촌점', 35.8690, 128.6400), id('롯데마트 상당점', 36.6424, 127.4890), id('이마트 신제주점', 33.4890, 126.4900), id('홈플러스', 37.2636, 127.0286)];
assert.deepEqual([13, 14, 28].map(d => open(daegu, d)), [true, false, false], '대구: 월요일');
assert.deepEqual([9, 13, 23, 27].map(d => open(cheongju, d)), [false, true, false, true], '청주: 수요일');
assert.deepEqual([11, 13, 25, 26].map(d => open(jeju, d)), [false, true, true, false], '제주: 둘째 금요일, 넷째 토요일');
assert.deepEqual([9, 13, 14, 27].map(d => open(suwon, d)), [true, false, true, false], '표에 없는 곳: 일요일');
assert.equal(open(id('행복마트', 35.8690, 128.6400), 14), true, '동네 마트는 어디서나 해당 없음');
globalThis.__game = { areaAt: () => null }; assert.equal(martRuleOf(daegu), SUNDAY, '자리를 모르면 일요일');
delete globalThis.__game;
assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').split('\nconst G = {')[1].split('\n};')[0], /areaAt: \(x, z\)/, 'window.__game.areaAt');
assert.equal(martRule('경기', '고양시 일산동구').say, '둘째, 넷째 수요일');
assert.equal(martRule('서울', '중구').w[0][1], 3); assert.equal(martRule('서울', '중구', 'GS더프레시'), SUNDAY); assert.equal(martRule('서울', '성동구'), SUNDAY);
assert.deepEqual([[9, 3], [27, 0], [13, 0], [23, 3]].map(q => closesOn(martRule('울산', '남구'), ...q)), [true, true, false, false]);
assert.deepEqual([10, 25, 13].map(d => closesOn(martRule('충북', '충주시'), d, 0)), [true, true, false]);
// 표의 이름은 모두 실제 시군구이고, 규칙마다 영어 문구가 있다
const rules = [SUNDAY];
for (const [sido, R] of Object.entries(MART_DAYS)) for (const [rule, list] of Array.isArray(R) ? R : [[R, '']]) {
  rules.push(rule); assert.ok(units.some(u => u.short === sido), sido);
  for (const n of list.split(' ').filter(Boolean)) assert.ok(units.some(u => u.short === sido && u.name === n), sido + ' ' + n);
}
for (const r of rules) assert.ok(en[r.say], r.say);
console.log('mart-closing OK');
