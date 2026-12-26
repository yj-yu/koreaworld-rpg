// 공공도서관 (city-interact.json shop lib): 평일 9~22시, 토, 일 9~18시, 월요일 정기 휴관, 공휴일 휴관(openDay.hol), 무료
// 수원시 공공도서관 안내: 대부분 매주 월요일(몇 곳 금요일) 휴관, 국가지정 공휴일 휴관, 종합자료실 평일 9~22시 무렵 (도서관마다 다름, 추정)
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { hoursFor, weeklyOff } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
assert.equal(kindOf('구로구립도서관'), 'lib'); assert.equal(kindOf('교보문고'), 'book');
// 음식점 간판 자료에도 실제 도서관이 있어 업종 번호만으로는 가를 수 없다.
assert.equal(kindOf('정독도서관'), 'lib');
assert.equal(kindOf('삼겹도서관'), 'meat');
for (const name of ['커피랑도서관', '커피랑 도서관', '커피랑도서관신정교점']) assert.equal(kindOf(name), 'study', name);
delete globalThis.__game;
const id = '구로구립도서관@1,2', day = d => Date.UTC(2026, 11, d, 3); // 12-14 월, 15 화, 19 토, 20 일, 25 성탄절(금)
assert.equal(hoursFor('lib', J, day(14), id), null, '월요일 휴관');
assert.ok(weeklyOff('lib', id, day(14)));
assert.deepEqual(hoursFor('lib', J, day(15), id), [9, 22]);
assert.deepEqual(hoursFor('lib', J, day(19), id), [9, 18]);
assert.deepEqual(hoursFor('lib', J, day(20), id), [9, 18], '일요일은 연다');
assert.equal(hoursFor('lib', J, day(25), id), null, '공휴일 휴관');
// 공휴일 표(hol)는 도서관만: 다른 업종의 공휴일 값은 그대로 rest
assert.deepEqual(Object.keys(J.openDay.hol), ['lib']);
assert.equal(hoursFor('bank', J, day(25), 'x'), null);
// 요일을 고정한 시험에서는 공휴일 표를 보지 않음
globalThis.__game = { weekday: 5 }; assert.deepEqual(hoursFor('lib', J, day(25), id), [9, 22]); delete globalThis.__game;
assert.ok(J.menu.lib.every(([, p]) => p === 0));
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
for (const [n] of J.menu.lib) assert.ok(en[n], n);
console.log('public-library OK');
