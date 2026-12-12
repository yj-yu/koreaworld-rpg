// 전국 공휴일 달력 (public/lib/kr-holidays.js): 2026 ~ 2030 공휴일과 대체공휴일이 인사혁신처 공고, 월력요항 목록과 같은지,
// 쉬는 날과 생활 요일(공휴일은 주말처럼, 쉬는 날 앞 평일은 금요일처럼), 그리고 시민, 거리, 등교, 뉴스가 이 달력을 쓰는지.
// Run: node tests/kr-holidays.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { yearHolidays, holidayOf, isRestDay, lifeWeekday, upcoming } from '../public/lib/kr-holidays.js';

// 평일, 주말 구분 없이 그해 쉬는 공휴일 전부 (MMDD), 대체공휴일은 *
const WANT = {
  2026: '0101 0216 0217 0218 0301 0302* 0501 0505 0524 0525* 0603 0606 0717 0815 0817* 0924 0925 0926 1003 1005* 1009 1225',
  2027: '0101 0206 0207 0208 0209* 0301 0501 0503* 0505 0513 0606 0717 0719* 0815 0816* 0914 0915 0916 1003 1004* 1009 1011* 1225 1227*',
  2028: '0101 0126 0127 0128 0301 0412 0501 0502 0505 0606 0717 0815 1002 1003 1004 1005* 1009 1225',
  2029: '0101 0212 0213 0214 0301 0501 0505 0507* 0520 0521* 0606 0717 0815 0921 0922 0923 0924* 1003 1009 1225',
  2030: '0101 0202 0203 0204 0205* 0301 0501 0505 0506* 0509 0606 0717 0815 0911 0912 0913 1003 1009 1225',
};
for (const y in WANT) {
  const got = [...yearHolidays(+y)].map(([k, v]) => k.slice(5).replace('-', '') + (v.sub ? '*' : '')).sort().join(' ');
  assert.equal(got, WANT[y], `${y} 공휴일`);
}
console.log('ok 1: 2026 ~ 2030 공휴일과 대체공휴일 목록');

const at = (s, h = 12) => Date.parse(s + `T${String(h).padStart(2, '0')}:00:00+09:00`);
assert.equal(holidayOf(at('2026-03-02')).name, '대체공휴일(삼일절)');
assert.equal(holidayOf(at('2028-10-03')).name, '개천절, 추석');
assert.equal(holidayOf(at('2028-10-05')).name, '대체공휴일(개천절)');
assert.equal(holidayOf(at('2026-12-14')), null);
// KST 날짜: 서울 자정 직후는 그날 (UTC로는 전날)
assert.equal(holidayOf(at('2026-12-25', 0) + 6e4).name, '성탄절');
assert.ok(isRestDay(at('2026-12-12')) && isRestDay(at('2026-12-25')) && !isRestDay(at('2026-12-24')));
console.log('ok 2: 이름, 겹친 날, KST 자정');

// 생활 요일: 평일 공휴일 단독은 일요일처럼, 연휴 첫날은 토요일처럼, 쉬는 날 앞 평일은 금요일처럼
assert.equal(lifeWeekday(at('2026-12-25')), 6); // 금요일 성탄절, 다음 날 토요일
assert.equal(lifeWeekday(at('2026-12-24')), 5); // 목요일, 다음 날 쉼
assert.equal(lifeWeekday(at('2026-06-03')), 0); // 수요일 지방선거일, 다음 날 평일
assert.equal(lifeWeekday(at('2026-06-02')), 5);
assert.equal(lifeWeekday(at('2026-09-24')), 6); // 추석 연휴 첫날
assert.equal(lifeWeekday(at('2026-12-16')), 3); // 보통 수요일
assert.equal(lifeWeekday(at('2026-12-13')), 0); // 일요일은 그대로
assert.deepEqual(upcoming(at('2026-12-20'), 14).map(u => u.key), ['2026-12-25', '2027-01-01']);
console.log('ok 3: 생활 요일, 다가오는 공휴일');

// 쓰는 곳: 시민 주말 곡선, 마음 모형, 시민 상황판, 거리 밤 생활과 등교, 뉴스
const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
for (const f of ['public/npc/citizen-density.js', 'public/npc/psyche.js', 'public/npc/npc-board.js', 'public/traffic-ext/nightlife.js', 'public/news/news.js'])
  assert.match(src(f), /lib\/kr-holidays\.js/, f + ' 이 공휴일 달력을 쓴다');
assert.match(src('src/traffic/index.js'), /srM\?\.weekday/);
const { isWeekend } = await import('../public/npc/citizen-density.js');
assert.ok(isWeekend(new Date(at('2026-10-05'))) && !isWeekend(new Date(at('2026-10-06'))));
const { weekday } = await import('../public/traffic-ext/nightlife.js');
assert.equal(typeof weekday(), 'number');
const { schoolTime } = await import('../public/traffic-ext/school-runs.js');
assert.equal(schoolTime(8.2, lifeWeekday(at('2026-06-03'))), 0, '선거일 아침 등교 없음');
console.log('ok 4: 시민, 거리, 등교, 뉴스가 같은 달력');
