// 전국 공휴일 달력 (public/lib/kr-holidays.js): 2026 ~ 2030 공휴일과 대체공휴일이 인사혁신처 공고, 월력요항 목록과 같은지,
// 쉬는 날과 생활 요일(공휴일은 주말처럼, 쉬는 날 앞 평일은 금요일처럼), 그리고 시민, 거리, 등교, 뉴스가 이 달력을 쓰는지.
// Run: node tests/kr-holidays.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { yearHolidays, holidayOf, isRestDay, lifeWeekday, upcoming } from '../public/lib/kr-holidays.js';

// Civil dates and the last trains' 06:00 service boundary are distinct.
{
  const { LUNAR, lunarPhase, lunarEve, lunarLate } = await import('../public/lib/kr-holidays.js');
  const day = 86400000, six = 6 * 3600000;
  for (const [year, dates] of Object.entries(LUNAR)) for (const md of dates.slice(0, 2)) {
    const start = Date.UTC(+year, +md.slice(0, 2) - 1, +md.slice(2), -9);
    const before = [-3 * day - 1, -3 * day, -2 * day, -day, -1, 0];
    assert.deepEqual(before.map(dt => lunarEve(start + dt)), [false, true, true, true, true, false], year + md);
    assert.deepEqual([-1, 0, day - 1, day].map(dt => lunarPhase(start + dt)), [1, 2, 2, 1], year + md);
    assert.deepEqual([-1, 0, 2 * day - 1, 2 * day].map(dt => lunarLate(start + six + dt)),
      [false, true, true, false], year + md);
  }
}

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

// 학교 방학 (추정 달력): 초중고와 대학 방학, 시민 일과(setTerm), 등하교 차, 대학가 인파
const { isSchoolBreak, isSchoolDay, breakNow, dayOfYearMs } = await import('../public/lib/kr-holidays.js');
assert.ok(isSchoolBreak(at('2026-08-03')) && !isSchoolBreak(at('2026-09-02')) && isSchoolBreak(at('2027-01-20')) && !isSchoolBreak(at('2027-03-03')));
assert.ok(isSchoolBreak(at('2026-07-01'), true) && !isSchoolBreak(at('2026-07-01')), '7월 초: 대학만 방학');
assert.ok(isSchoolBreak(at('2026-12-24'), true) && !isSchoolBreak(at('2026-12-24')), '12월 말: 대학만 방학');
assert.ok(isSchoolDay(at('2026-12-16')) && !isSchoolDay(at('2026-12-25')) && !isSchoolDay(at('2026-08-05')));
assert.equal(new Date(dayOfYearMs(0, 2026) + 9 * 36e5).toISOString().slice(0, 10), '2026-01-01');
globalThis.__game = { weekday: 3 }; assert.equal(breakNow(), false, '요일을 정해 둔 점검은 학기 중');
globalThis.__game = { schoolBreak: true }; assert.equal(breakNow(), true);
delete globalThis.__game;

const { decodeCapacity, createPopulation, cityStats, setTerm, ACT } = await import('../public/npc/citizen-sim.js');
const raw = fs.readFileSync(new URL('../public/data/citizens/capacity.bin', import.meta.url));
const P = createPopulation(decodeCapacity(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), { count: 20000, seed: 2026 });
const sch = (day, h) => cityStats(P, day, false, h, 8192).byAct[ACT.SCHOOL];
const term = sch(100, 10.5);
setTerm((d, uni) => d === 200 || (d === 201 && uni));
const vac = sch(200, 10.5), half = sch(201, 10.5), after = sch(100, 10.5);
setTerm(null);
assert.ok(vac < term * 0.45, `방학인 날 학교, 학원에 있는 학생 ${vac} (학기 중 ${term})`);
assert.ok(half > vac && half < term, `대학만 방학 ${half}`);
assert.equal(after, term, '방학 달력이 학기 중 날짜는 바꾸지 않음');
assert.ok(/breakNow\(\) \? 0/.test(src('public/traffic-ext/school-runs.js')) && schoolTime(8.2, 3) > 0);
const RC = await import('../public/npc/regional-crowd.js');
assert.ok(RC.UNI_WE[11] < RC.UNI_WD[11] && /uniBreak \? \(byHour/.test(src('public/npc/regional-crowd.js')));
console.log('ok 5: 학교 방학 (시민 일과, 등하교, 대학가)');
// 6. 월급날: 25일, 토, 일, 공휴일이면 그 전 평일 (2026-01-25 일 -> 23 금, 05-25 대체공휴일 -> 22 금, 12-25 성탄절 -> 24)
{
  const KH = await import('../public/lib/kr-holidays.js'), at = (y, m, d) => Date.UTC(y, m - 1, d, 3);
  assert.deepEqual([1, 2, 5, 10, 12].map(m => KH.payDay(2026, m)), [23, 25, 22, 23, 24]);
  assert.equal(KH.payDay(2027, 9), 24, '2027-09-25 Saturday');
  assert.ok(KH.isPayDay(at(2026, 12, 24)) && !KH.isPayDay(at(2026, 12, 25)));
  assert.equal(KH.daysToPay(at(2026, 12, 13)), 11); assert.equal(KH.daysToPay(at(2026, 12, 24)), 32, 'payday itself counts to next month (2027-01-25)');
  assert.equal(KH.daysSincePay(at(2026, 12, 24)), 0); assert.equal(KH.daysSincePay(at(2026, 1, 1)), 8, 'since 2025-12-24');
  const { settleWallet } = await import('../public/god/body.js');
  const C = { uuid: 'pay', age: 40, occupation: '사무원', family_type: '혼자 거주' };
  assert.equal(settleWallet(C, 1e5, 30, at(2026, 1, 23) + 6 * 36e5).pay, 1, 'salary on Friday 01-23');
  assert.equal(settleWallet(C, 1e5, 40, at(2026, 1, 26)).pay, 0, 'no salary on Sunday 01-25');
  assert.match(src('public/npc/will.js'), /import \{ daysToPay \} from '\.\.\/lib\/kr-holidays\.js'/);
  console.log('ok 6: 월급날 (쉬는 날이면 앞당김), 지갑과 자동 생활');
}
// 여름 휴가철 특별교통대책 기간 (summerPeak) 과 고속버스 증회 (intercity SUMMER_EXTRA)
{
  const H = await import('../public/lib/kr-holidays.js'), I = await import('../public/traffic-ext/intercity.js');
  const at = s => Date.parse(s + 'T12:00:00+09:00');
  assert.equal(H.summerPeak(at('2026-07-24')), false); assert.equal(H.summerPeak(at('2026-07-25')), true);
  assert.equal(H.summerPeak(at('2026-08-10')), true); assert.equal(H.summerPeak(at('2026-08-11')), false);
  assert.equal(I.SUMMER_EXTRA, 1.11);
  console.log('[PASS] summer peak');
}
{ const { schoolCeremony } = await import('../public/lib/kr-holidays.js'), at = s => Date.parse(s + 'T12:00:00+09:00');
  assert.equal(schoolCeremony(at('2027-01-04'), {}), 'grad'); assert.equal(schoolCeremony(at('2027-03-02'), {}), 'entr'); assert.equal(schoolCeremony(at('2026-03-03'), {}), 'entr', '3/2 substitute holiday in 2026');
  assert.equal(schoolCeremony(at('2026-03-02'), {}), null); assert.equal(schoolCeremony(at('2027-03-02'), { weekday: 2 }), null); assert.equal(schoolCeremony(at('2027-05-02'), { ceremony: 'grad' }), 'grad'); console.log('school ceremony ok'); }
{ const { monsoonOf, monsoonZone } = await import('../public/lib/kr-holidays.js'), at = s => Date.parse(s + 'T12:00:00+09:00');
  assert.equal(monsoonZone('제주'), 'jeju'); assert.equal(monsoonZone('경북'), 'south'); assert.equal(monsoonZone('대전'), 'central'); assert.equal(monsoonZone(37.5), 'central'); assert.equal(monsoonZone(35.1), 'south'); assert.equal(monsoonZone(NaN), null);
  assert.equal(monsoonOf(at('2027-06-25'), '서울'), 'start'); assert.equal(monsoonOf(at('2027-07-10'), '서울'), 'on'); assert.equal(monsoonOf(at('2027-07-26'), '서울'), 'end'); assert.equal(monsoonOf(at('2027-07-27'), '서울'), null); assert.equal(monsoonOf(at('2027-07-22'), '제주'), null); console.log('monsoon ok'); }
{ const { lunarDay, sonEomneun, LUNAR } = await import('../public/lib/kr-holidays.js'), at = s => Date.parse(s + 'T12:00:00+09:00');
  for (const [y, a] of Object.entries(LUNAR)) assert.deepEqual(a.map(md => lunarDay(at(`${y}-${md.slice(0, 2)}-${md.slice(2)}`))), [1, 15, 8], 'seollal, chuseok, buddha day ' + y);
  const son = []; for (let d = 1; d <= 31; d++) if (sonEomneun(at('2026-12-' + String(d).padStart(2, '0')))) son.push(d);
  assert.deepEqual(son, [7, 8, 17, 18, 27, 28], 'December 2026 son-eomneun days (almanac)'); console.log('lunar day ok'); }
{ const { lunarDate, LUNAR } = await import('../public/lib/kr-holidays.js'), at = s => Date.parse(s + 'T12:00:00+09:00'), md = (y, s) => at(`${y}-${s.slice(0, 2)}-${s.slice(2)}`);
  for (const [y, a] of Object.entries(LUNAR)) { assert.deepEqual(lunarDate(md(y, a[0])), { m: 1, d: 1, leap: false }); assert.deepEqual(lunarDate(md(y, a[1])), { m: 8, d: 15, leap: false }, 'chuseok ' + y); assert.deepEqual(lunarDate(md(y, a[2])), { m: 4, d: 8, leap: false }, 'buddha ' + y); }
  assert.deepEqual(lunarDate(at('2025-07-25')), { m: 6, d: 1, leap: true }, '2025 leap 6th month'); assert.deepEqual(lunarDate(at('2026-12-17')), { m: 11, d: 9, leap: false }); assert.deepEqual(lunarDate(at('2026-12-08')), { m: 10, d: 30, leap: false });
  assert.deepEqual(lunarDate(at('2027-02-06')), { m: 12, d: 30, leap: false }, 'eve of seollal 2027'); console.log('lunar date ok'); }
// First days of each leap month in the replay window, from KASI's
// 음양력변환계산 > 특정 음력일 찾기 (윤달, day 1). A leap month repeats its number.
{
  const { lunarDate } = await import('../public/lib/kr-holidays.js');
  for (const [day, m] of [
    ['2025-07-25', 6], ['2028-06-23', 5], ['2031-04-22', 3], ['2033-12-22', 11],
    ['2036-07-23', 6], ['2039-06-22', 5], ['2042-03-22', 2], ['2044-08-23', 7],
  ]) {
    const midnight = Date.parse(day + 'T00:00:00+09:00');
    const prev = lunarDate(midnight - 1);
    assert.equal(prev.m, m, day);
    assert.ok(!prev.leap && (prev.d === 29 || prev.d === 30), day);
    assert.deepEqual(lunarDate(midnight), { m, d: 1, leap: true }, day);
  }
  assert.deepEqual(lunarDate(at('2025-01-01')), { m: 12, d: 2, leap: false });
  assert.deepEqual(lunarDate(at('2033-08-25')), { m: 8, d: 1, leap: false });
  assert.deepEqual(lunarDate(at('2034-01-01')), { m: 11, d: 11, leap: true });
  assert.deepEqual(lunarDate(at('2034-01-20')), { m: 12, d: 1, leap: false });
  assert.equal(holidayOf(at('2033-09-08')).name, '추석');
  assert.equal(holidayOf(at('2044-05-05')).name, '어린이날, 부처님오신날');
  assert.ok(isRestDay(at('2046-02-06')));
  assert.deepEqual(lunarDate(at('2047-01-25')), { m: 12, d: 30, leap: false });
  assert.equal(lunarDate(at('2047-01-26')).m, null);
  assert.equal(lunarDate(at('2024-12-30')).m, null);
}
// 물때: 서해 7물때식, 동해 남해 8물때식(음력 날짜). 음력 8, 23일 조금, 서해는 그다음 날 무시; 휴대폰 날씨 카드 물때 줄
{ const { mulTtae, tideWest, lunarDay } = await import('../public/lib/kr-holidays.js'), at = s => Date.parse(s + 'T12:00:00+09:00');
  const byLd = ld => { let t = at('2026-12-09'); while (lunarDay(t) !== ld) t += 864e5; return t; };
  assert.equal(lunarDay(at('2026-12-09')), 1); assert.equal(mulTtae(at('2026-12-09'), true), 7); assert.equal(mulTtae(at('2026-12-09'), false), 8);
  assert.equal(mulTtae(byLd(8), true), 'J'); assert.equal(mulTtae(byLd(8)), 'J'); assert.equal(mulTtae(byLd(9), true), 'M'); assert.equal(mulTtae(byLd(9)), 1);
  assert.equal(mulTtae(byLd(15), true), 6); assert.equal(mulTtae(byLd(15)), 7); assert.equal(mulTtae(byLd(16), true), 7); assert.equal(mulTtae(byLd(23)), 'J');
  assert.ok(tideWest(37.45, 126.6) && tideWest(36.3, 126.5) && tideWest(34.8, 126.38)); assert.ok(!tideWest(35.1, 129.03) && !tideWest(37.75, 128.9) && !tideWest(33.5, 126.5) && !tideWest(NaN, 1));
  assert.match(fs.readFileSync('public/phone/phone.js', 'utf8'), /HD\?\.mulTtae\?\.\(Date\.now\(\), HD\.tideWest\?\.\(la, lo\)\)/);
  const P = JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8')).t; assert.ok(P.tideN && P.tideJ && P.tideM); console.log('tide day ok'); }

// 버스와 지하철 승객, 아이 책가방: 평일 공휴일(2026-12-25 금요일)에는 출퇴근 만원도, 등교 책가방도 없다
{
  const { ridersAt } = await import('../public/metro/metro-passengers.js');
  const { lookFor, packShare } = await import('../public/npc/citizen-avatar.js');
  const { pickCitizenArchetype, hashString } = await import('../public/npc/core.js');
  assert.deepEqual([8, 18, 14, 23].map(h => [ridersAt(h, false), ridersAt(h, true)]), [[5, 3], [5, 3], [3, 3], [1, 1]]);
  assert.deepEqual([7, 8, 14, 18, 21].map(h => packShare(h, false, false)), [.15, .9, .9, .5, .15]);
  assert.deepEqual([8, 14, 18, 21].map(h => packShare(h, false, true)), [.15, .5, .5, .15], '방학인 평일은 학원 가는 아이만');
  assert.ok([8, 14, 18].every(h => packShare(h, true, false) === .15));
  const clock = Date.now, game = globalThis.__game, kids = Array.from({ length: 400 }, (_, i) => ({ uuid: 'kid-' + i, age: 9, sex: i % 2 ? '여자' : '남자' }));
  const packs = t => { Date.now = () => t; return kids.filter(n => lookFor(n, pickCitizenArchetype(n), hashString(n.uuid), 1.3).avatar.acc.back).length / kids.length; };
  try {
    globalThis.__game = { hour: 8 };
    const school = packs(Date.UTC(2026, 11, 17, -1)), xmas = packs(Date.UTC(2026, 11, 25, -1)), winter = packs(Date.UTC(2027, 0, 13, -1));
    assert.ok(school > .8 && xmas < .25 && winter < .25, [school, xmas, winter].join());
    globalThis.__game.weekday = 3; assert.equal(packs(Date.UTC(2026, 11, 25, -1)), school, '요일을 정한 점검은 그 요일');
  } finally { Date.now = clock; globalThis.__game = game; }
  // 요일만 보고 쉬는 날을 정하면 평일 공휴일을 놓친다
  for (const f of ['traffic-ext/bus-cabin.js', 'places/forest-park.js', 'metro/metro-passengers.js', 'npc/citizen-avatar.js']) {
    const s = fs.readFileSync('public/' + f, 'utf8'); assert.ok(/isRestDay\(\)/.test(s) && !/getUTCDay/.test(s), f);
  }
  console.log('riders and school packs on days off ok');
}
