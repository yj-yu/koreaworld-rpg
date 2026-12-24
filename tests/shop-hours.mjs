// 가게 영업시간의 요일 차이 (public/lib/shop-hours.js, city-interact.json openDay): 은행은 토, 일, 공휴일 휴무, 의원은 토요일 오전,
// 약국은 일요일과 공휴일 휴무(단순화), 나머지는 평일 시간 그대로. 가게 카드(city-interact.js)와 자동 생활(will.js)이 같은 규칙.
// Run: node tests/shop-hours.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { crowdDayMul, dayType, hoursFor, isOpenAt, streetStallHours, streetStallOpen } from '../public/lib/shop-hours.js';
import { lunarEve } from '../public/lib/kr-holidays.js';

const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const at = s => Date.parse(s + 'T12:00:00+09:00');
const WED = at('2026-12-16'), SAT = at('2026-12-19'), SUN = at('2026-12-20'), XMAS = at('2026-12-25'), SAT_HOL = at('2026-08-15');
assert.deepEqual([WED, SAT, SUN, XMAS, SAT_HOL].map(t => dayType(t)), ['wd', 'sat', 'rest', 'rest', 'rest']);
assert.ok(isOpenAt('bank', 11, J, WED) && !isOpenAt('bank', 11, J, SAT) && !isOpenAt('bank', 11, J, XMAS));
assert.ok(isOpenAt('hosp', 11, J, SAT) && !isOpenAt('hosp', 14, J, SAT) && !isOpenAt('hosp', 11, J, SUN) && isOpenAt('hosp', 14, J, WED));
assert.ok(!isOpenAt('pharm', 11, J, SUN) && isOpenAt('pharm', 11, J, SAT));
assert.ok(isOpenAt('cafe', 11, J, SUN) && isOpenAt('pub', 0.5, J, SUN) && !isOpenAt('cafe', 23, J, WED));
assert.equal(hoursFor('bank', J, SUN), null); assert.deepEqual(hoursFor('bank', J, WED), J.open.bank);
assert.ok(isOpenAt('nothing-listed', 3, J, SUN));
globalThis.__game = { weekday: 0 }; assert.equal(dayType(WED), 'rest'); delete globalThis.__game;
for (const day of Object.values(J.openDay)) for (const k in day) assert.ok(k in J.open, k + ' 평일 시간이 있는 업종');
assert.ok(J.t.closedDay);
// 설날, 추석 당일: 동네 식당, 미용실은 쉬고, 편의점(시간 없음)과 PC방은 그대로, 연휴 앞뒤 날은 보통 휴일
const { lunarDay } = await import('../public/lib/shop-hours.js');
const SEOL = at('2027-02-07'), SEOL_EVE = at('2027-02-06'), CHU_GAE = at('2028-10-03');
assert.ok(lunarDay(SEOL) && !lunarDay(SEOL_EVE) && lunarDay(CHU_GAE) && !lunarDay(XMAS));
assert.ok(!isOpenAt('food', 13, J, SEOL) && !isOpenAt('hair', 13, J, SEOL) && isOpenAt('pc', 13, J, SEOL) && isOpenAt('conv', 13, J, SEOL));
assert.ok(isOpenAt('food', 13, J, SEOL_EVE) && isOpenAt('hair', 13, J, SEOL_EVE) && !isOpenAt('chicken', 13, J, SEOL) && isOpenAt('chicken', 19, J, SEOL));
globalThis.__game = { weekday: 0 }; assert.equal(lunarDay(SEOL), false, 'checks with a set weekday: no lunar holiday'); delete globalThis.__game;
const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
assert.match(src('public/interact/city-interact.js'), /isOpenAt\(k, hourNow\(\), (J|acadJ\(k\))[,)]/);
assert.match(src('public/npc/will.js'), /isOpenAt\(k, h, ci[,)]/);
assert.match(src('public/npc/npc-life.js'), /openDay: cj\.openDay/);
console.log('ok: 은행, 의원, 약국의 요일별 영업, 가게 카드와 자동 생활이 같은 규칙');
// 당번 약국: 일요일, 공휴일에 약국 몇 곳(DUTY.share 안팎)은 가게 열쇠와 날짜로 돌아가며 연다. 평일, 토요일은 원래 시간
{
  const { dutyPharm, DUTY } = await import('../public/lib/shop-hours.js');
  const sun = Date.parse('2027-03-07T03:00:00Z'), sun2 = Date.parse('2027-03-14T03:00:00Z'), ids = Array.from({ length: 2000 }, (_, i) => '약국' + i + '@' + i * 7 + ',3');
  const open = ids.filter(id => isOpenAt('pharm', 12, J, sun, id)).length;
  assert.ok(Math.abs(open / ids.length - DUTY.share) < 0.03, `duty share ${open}`);
  assert.ok(!isOpenAt('pharm', 12, J, sun), 'without a shop id the pharmacy is closed on Sunday');
  assert.ok(ids.some(id => dutyPharm(id, sun) !== dutyPharm(id, sun2)), 'the duty rotates by date');
  const d = ids.find(id => dutyPharm(id, sun)); assert.ok(isOpenAt('pharm', 10, J, sun, d) && !isOpenAt('pharm', 22, J, sun, d));
  assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /isOpen = \(k, c\) => isOpenAt\(k, hourNow\(\), acadJ\(k\), Date\.now\(\), c \? c\.name/);
  assert.match(fs.readFileSync('public/npc/will.js', 'utf8'), /isOpenAt\(k, h, ci, Date\.now\(\), name \+ '@'/);
  console.log('[PASS] duty pharmacies on Sundays and holidays');
}
// 의원 점심시간: 평일 13~14시 진료 쉼 (토요일 오전 진료, 다른 업종은 그대로), 가게 카드 문구
{
  const { LUNCH } = await import('../public/lib/shop-hours.js');
  const wed = Date.parse('2027-03-03T03:00:00Z'), sat = Date.parse('2027-03-06T03:00:00Z');
  assert.deepEqual(LUNCH.hosp, [13, 14]);
  assert.ok(isOpenAt('hosp', 11, J, wed) && !isOpenAt('hosp', 13.5, J, wed) && isOpenAt('hosp', 14.2, J, wed));
  assert.ok(isOpenAt('pharm', 13.5, J, wed) && isOpenAt('hosp', 12.5, J, sat));
  assert.ok(J.t.closedLunch.includes('{a}'));
  assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /fmt\(LUNCH\[k\] \? T\.closedLunch : T\.closedBreak, \{ a: lb\[0\], b: lb\[1\] \}\)/);
  console.log('[PASS] clinic lunch break');
}
// 식당 브레이크 타임: 밥집, 고깃집, 면집 약 30%가 15~17시 쉼 (가게 열쇠로), 카페와 열쇠 없는 가게는 그대로
{
  const { BREAK } = await import('../public/lib/shop-hours.js');
  const wed = Date.parse('2027-03-03T03:00:00Z'), ids = Array.from({ length: 2000 }, (_, i) => '식당' + i + '@' + i * 5 + ',9');
  const shut = ids.filter(id => !isOpenAt('food', 16, J, wed, id)).length;
  assert.ok(Math.abs(shut / ids.length - BREAK.share) < 0.03, `break share ${shut}`);
  assert.ok(ids.every(id => isOpenAt('food', 18, J, wed, id)) && ids.every(id => isOpenAt('cafe', 16, J, wed, id)) && isOpenAt('food', 16, J, wed));
  assert.ok(J.t.closedBreak.includes('{b}'));
  console.log('[PASS] restaurant break time');
}
// 정기 휴무: 동네 가게 일부(업종별 몫)는 한 주에 하루(식당 일, 월, 화, 미용실 월, 화, 목욕탕 월, 화) 쉰다. 수요일부터 토요일, 편의점 같은 업종, 열쇠 없는 가게는 그대로
{
  const { WEEKLY, weeklyDay, weeklyOff } = await import('../public/lib/shop-hours.js');
  const ids = Array.from({ length: 3000 }, (_, i) => '가게' + i + '@' + i * 3 + ',7');
  const day = d => Date.parse('2027-03-0' + (7 + d) + 'T03:00:00Z'); // 2027-03-07 일요일 .. 03-13 토요일
  for (const k of ['food', 'hair', 'bath']) {
    let tot = 0;
    for (let d = 0; d < 7; d++) {
      const off = ids.filter(id => !isOpenAt(k, 12, J, day(d), id)).length / ids.length;
      const dist = WEEKLY.days[k] || WEEKLY.def, want = WEEKLY.share[k] * (dist.find(x => x[0] === d)?.[1] || 0);
      // 일요일 미용실은 원래 짧게 열고(openDay.rest), 정오에는 열려 있음
      assert.ok(Math.abs(off - want) < 0.03, `${k} weekday ${d}: off ${off} vs ${want}`);
      tot += off;
    }
    assert.ok(Math.abs(tot - WEEKLY.share[k]) < 0.03, `${k} weekly share ${tot}`);
  }
  assert.ok(ids.every(id => weeklyDay('pc', id) < 0 && weeklyDay('pharm', id) < 0 && weeklyDay('bank', id) < 0), 'no weekly day off for PC rooms, pharmacies, banks');
  assert.ok(isOpenAt('food', 12, J, day(1)), 'a shop without a key keeps the usual hours');
  const m = ids.find(id => weeklyDay('food', id) === 1);
  assert.ok(weeklyOff('food', m, day(1)) && !weeklyOff('food', m, day(3)) && !isOpenAt('food', 12, J, day(1), m) && isOpenAt('food', 12, J, day(3), m));
  globalThis.__game = { weekday: 1 }; assert.ok(weeklyOff('food', m, day(3)), '__game.weekday wins'); delete globalThis.__game;
  assert.ok(J.t.closedWeekly.includes('{a}'));
  assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /weeklyOff\(k, c\.name[^\n]*fmt\(T\.closedWeekly/);
  console.log('[PASS] weekly day off');
}
// 17~26시는 다음 날 02시까지 이어지는 한 번의 영업이다.
{
  const { weeklyDay } = await import('../public/lib/shop-hours.js');
  const id = '펍22', mon = at('2027-03-08'), tue = at('2027-03-09');
  assert.equal(weeklyDay('pub', id), 1);
  assert.ok(isOpenAt('pub', 1.99, J, mon, id), 'Sunday service continues into Monday');
  assert.ok(!isOpenAt('pub', 2, J, mon, id) && !isOpenAt('pub', 17, J, mon, id));
  assert.ok(!isOpenAt('pub', 1, J, tue, id) && isOpenAt('pub', 17, J, tue, id));
  assert.ok(isOpenAt('chicken', 1, J, SEOL) && !isOpenAt('chicken', 1, J, SEOL + 864e5));
  globalThis.__game = { weekday: 2 };
  assert.equal(isOpenAt('pub', 1, J, mon, id), false);
  delete globalThis.__game;
  console.log('[PASS] overnight service across days off and holiday closing times');
}
// 명동8길과 다른 시장이 서로 다른 시각에 문을 연다. 설날, 추석에만 기존 상인 휴무를 적용한다.
{
  const summer = at('2026-07-15'), winter = at('2026-12-31');
  const check = (t, a, b) => {
    assert.deepEqual(streetStallHours(592, 426, t), [a,b]);
    for (const h of [a - 1/60, a, b - 1/60, b]) assert.equal(streetStallOpen(592,426,h,t), h >= a && h < b);
  };
  check(summer, 16, 23); check(at('2026-07-18'), 14, 23);
  check(winter, 15, 22); check(SAT, 14, 22); check(SUN, 14, 22); check(XMAS, 14, 22);
  check(at('2027-01-01'), 14, 22);
  const fallback = JSON.parse(fs.readFileSync('public/data/npc/places.json')).k.vend;
  for (const [x,z] of [[509,426],[631,426],[592,278],[592,651],[-120,500]]) {
    assert.deepEqual(streetStallHours(x,z,summer), fallback);
    assert.ok(streetStallOpen(x,z,9.5,winter) && !streetStallOpen(x,z,21.5,winter));
  }
  for (const t of [at('2026-02-17'), at('2026-09-25'), CHU_GAE]) {
    assert.equal(streetStallHours(592,426,t), null);
    assert.ok(!streetStallOpen(592,426,18,t) && !streetStallOpen(-120,500,18,t));
  }
  globalThis.__game = { month: 7, weekday: 6 };
  try { check(winter, 14, 23); __game.weekday = 2; check(XMAS, 16, 23); }
  finally { delete globalThis.__game; }
}
// 노점 철 음식: 붕어빵, 호떡, 군고구마, 군밤은 겨울, 찐 옥수수는 여름 (J.season, 가게 카드 buy가 거름)
{
  const inS = (r, m) => r[0] <= r[1] ? m >= r[0] && m <= r[1] : m >= r[0] || m <= r[1];
  const names = J.menu.street.map(r => r[0]);
  const allN = [...Object.values(J.menu), ...Object.entries(J.board).filter(([k]) => Array.isArray(J.board[k])).map(([, v]) => v)].flat().map(r => r[0]); /* 철 메뉴는 노점 말고 병원(독감 예방접종), 식당 메뉴판(콩국수)에도 */
  for (const [n, r] of Object.entries(J.season)) { if (n === 'note') continue; assert.ok(allN.includes(n), n); assert.ok(r[0] === 'T' ? r.length === 4 && typeof r[1] === 'string' && r[2] <= r[3] : r[0] === 'L' ? (r.length === 3 || (r.length === 4 && [0, 1, 2].includes(r[3]))) && r[1] <= r[2] : r.length === 2 && (r.every(v => v >= 1 && v <= 12) || r.every(v => /^(0[1-9]|1[0-2])[0-3]\d$/.test(v)))); }
  const sold = m => names.filter(n => !Array.isArray(J.season[n]) || J.season[n][0] === 'L' || J.season[n][0] === 'T' || inS(J.season[n], m));
  assert.ok(sold(1).includes('붕어빵 3개') && sold(1).includes('군고구마') && !sold(1).includes('찐 옥수수'));
  assert.ok(sold(8).includes('찐 옥수수') && !sold(8).includes('붕어빵 3개') && sold(8).includes('떡볶이'));
  assert.ok(Array.from({ length: 12 }, (_, i) => sold(i + 1).length).every(n => n >= 2), 'something to eat every month');
  assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /const buy = \(k, icon, id = '', kind = k, shopName, active\) => \(J\.menu\[k\] \|\| \[\]\)\.filter\(\(\[name\]\) => inSeason\(name\)/);
  // 날짜 철(['MMDD', 'MMDD']): 크리스마스 케이크는 12/15~25, 막대 과자 선물은 11/1~11. city-interact inSeason이 문자열이면 날짜로 본다
  assert.deepEqual(J.season['크리스마스 케이크'], ['1215', '1225']); assert.ok(J.board.food.some(r => r[0] === '동지 팥죽') && J.season['동지 팥죽'][1] === '동지'); assert.deepEqual(J.season['카네이션 바구니'], ['0501', '0515']); assert.ok(J.menu.flower.some(r => r[0] === '졸업식 꽃다발')); assert.ok(J.menu.bakery.some(r => r[0] === '크리스마스 케이크') && J.menu.conv.some(r => r[0] === '막대 초코 과자 선물'));
  assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /typeof r\[0\] === 'string' \? String\(d\.getUTCMonth\(\) \+ 1\)\.padStart\(2, '0'\) \+ String\(d\.getUTCDate\(\)\)/);
  console.log('[PASS] seasonal street food');
}
// 영화 관람권: 평일 14,000원, 주말과 공휴일 15,000원 (J.dayPrice, 가게 카드 buy)
{
  const tk = J.menu.cinema.find(r => r[0] === '영화 관람권');
  assert.equal(tk[1], 15000); assert.equal(J.dayPrice['영화 관람권'].wd, 14000);
  const price = t => J.dayPrice['영화 관람권'][dayType(t)] ?? tk[1];
  assert.equal(price(Date.parse('2027-03-03T03:00:00Z')), 14000); assert.equal(price(Date.parse('2027-03-06T03:00:00Z')), 15000); assert.equal(price(Date.parse('2027-03-01T03:00:00Z')), 15000, '3/1 holiday');
  assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /const dayPrice = \(name, n\) => \{ const h = hourNow\(\), tp = J\.timePrice\?\.\[name\]\?\.find\(\(\[a, b\]\) => h >= a && h < b\), v = Math\.min\(J\.dayPrice\?\.\[name\]\?\.\[dayType\(\)\] \?\? n, tp \? tp\[2\] : Infinity\),/);
  // 조조(10시 전): 요일 값보다 싸다
  const mt = J.timePrice['영화 관람권']; assert.ok(mt[0][1] === 10 && mt[0][2] < J.dayPrice['영화 관람권'].wd);
  console.log('[PASS] cinema weekday price');
}
// 나이별 교통카드 요금: 어린이 550원, 청소년 900원, 만 65세 이상 도시철도 무임, 만 6세 미만 무료 (J.fare.age, 깃든 시민의 나이)
{
  const A = J.fare.age, ci = fs.readFileSync('public/interact/city-interact.js', 'utf8');
  assert.deepEqual([A.subway.child, A.subway.youth, A.subway.elder, A.bus.child, A.bus.youth, A.bus.elder], [550, 900, 0, 550, 900, undefined]);
  for (const k of ['fare_free', 'fare_child', 'fare_youth']) assert.ok(J.t[k], k);
  assert.match(ci, /const r = ageFareOf\(J\.fare\.age, kind, g\.npc\?\.\(\)\?\.life\?\.n\?\.age, regionSido\(st\.pos\), Date\.now\(\), regionSgg\(st\.pos\)\)/);
  { const lib = fs.readFileSync('public/lib/age-fare.js', 'utf8'); assert.match(lib, /A\[kind\]\?\.elder === 0 \? 65 : Infinity;\n  const free = a < 6 \|\| a >= eAge/); }
  assert.match(ci, /af = ageFare\('subway'\), ez = !af && rf == null && h < J\.earlyH, xs = xferOf\(af \? af\.n/);
  assert.match(ci, /af = ageFare\(nt \? 'busNight' : 'bus'\)/);
  // Both readers use the quoted amount, including zero. transit-transfer.mjs
  // also checks what each reader actually takes from the wallet.
  assert.match(ci, /return \{ [^\n]*xs, fare: xs\.n \};/, 'a zero fare stays zero in the quote');
  assert.match(ci, /const \{ fare: f, xs \} = busQuote\(nb\.showNo \?\? nb\.lineNo\);/, 'waiting uses the arriving bus fare');
  assert.match(ci, /const \{ fare, xs \} = busQuote\(no\);/, 'the front door uses the same fare');
  console.log('[PASS] fares by age');
}
// 나이별 값: 의원 본인부담(65세 이상 1,700원, 6세 미만 3,500원), 예방주사(12세 이하, 65세 이상 무료) (J.agePrice, 가게 카드 buy)
{
  const P = J.agePrice, names = J.menu.hosp.map(r => r[0]);
  for (const n of Object.keys(P)) if (n !== 'note') assert.ok(names.includes(n), n);
  assert.deepEqual(P['진료 받기 (본인부담금)'], { baby: 3500, elder: 1700 }); assert.equal(P['예방주사'].child, 0);
  assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /\[name, svcWon\(k, agePrice\(name, dayPrice\(name, bagWon\(name, n0\)\)\), name\), fx\]/);
  console.log('[PASS] prices by age');
}
// 청소년보호법: 만 19세 미만은 술을 사지 못하고, PC방, 노래방은 22시~9시 출입 금지, 술집은 못 들어감 (J.minor, 깃든 시민의 나이)
{
  const M = J.minor, ci = fs.readFileSync('public/interact/city-interact.js', 'utf8');
  const drinks = new Set([...Object.values(J.menu), ...Object.values(J.board)].filter(Array.isArray).flat().map(r => r[0]).filter(n => /맥주|소주|막걸리|와인|하이볼/.test(n)));
  assert.deepEqual([...drinks].sort(), [...M.drinks].sort(), 'every drink on the menus is listed');
  assert.deepEqual(M.night, [22, 9]); assert.deepEqual(M.nightKinds, ['pc', 'kara']);
  assert.ok(J.t.minorNight.includes('{a}') && J.t.minorPub);
  assert.match(ci, /const minor = \(\) => \{ const a = \+g\.npc\?\.\(\)\?\.life\?\.n\?\.age; return a >= 0 && a < 19; \};/);
  assert.match(ci, /filter\(\(\[name\]\) => inSeason\(name\) && wxOk\(name\) && noDrink\(name\) && checkOk\(name\) && otcOk\(name, id\)\)/); assert.match(ci, /board\.filter\(\(\[n\]\) => noDrink\(n\) && inSeason\(n\)\)/);
  assert.ok(ci.indexOf("if (minor() && k === 'pub')") < ci.indexOf('if (!c.inRoom && J.rooms[k] && isOpen(k, c)) return enter(c);'), 'checked before entering');
  console.log('[PASS] youth protection');
}
// 우체국: 은행 간판 분류지만 우편 창구 평일 9~18시, 토, 일 휴무 (J.byName)
{
  const wed = Date.parse('2027-03-03T03:00:00Z'), sat = Date.parse('2027-03-06T03:00:00Z');
  assert.ok(isOpenAt('bank', 17, J, wed, '서울중앙우체국@10,20') && !isOpenAt('bank', 17, J, wed, '하나은행@10,20'), 'post office open at 17:00, bank closed');
  assert.ok(!isOpenAt('bank', 18.5, J, wed, '서울중앙우체국@10,20') && !isOpenAt('bank', 11, J, sat, '서울중앙우체국@10,20'));
  assert.ok(isOpenAt('bank', 11, J, wed, '하나은행@10,20') && !isOpenAt('bank', 17, J, wed, 'ATM@1,2'));
  assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /const ok = J\.open\[subKind\(k, J, c\.name\)\] \|\| J\.open\[k\]/);
  console.log('[PASS] post office hours');
}
// 찜질방, 셀프 빨래방: 24시간, 일요일에도, 정기 휴무 없음 (목욕탕, 세탁소와 다름)
{
  const sun = Date.parse('2027-03-07T03:00:00Z'), ids = Array.from({ length: 300 }, (_, i) => '찜질방' + i + '@' + i + ',1');
  assert.ok(ids.every(id => isOpenAt('bath', 3, J, sun, id) && isOpenAt('bath', 3, J, Date.parse('2027-03-08T03:00:00Z'), id)), '24 h every day, no weekly day off');
  assert.ok(!isOpenAt('bath', 3, J, sun, '행복목욕탕@1,1') && isOpenAt('laundry', 2, J, sun, '24시 코인빨래방@3,3') && !isOpenAt('laundry', 12, J, sun, '세탁소@3,3'));
  console.log('[PASS] 24 h bathhouses and coin laundries');
}
// 대학병원, 종합병원, 의료원: 응급실 24시간 (점심시간, 휴일 없음), 동네 의원은 그대로
{
  const sun = Date.parse('2027-03-07T03:00:00Z'), wed = Date.parse('2027-03-03T03:00:00Z');
  for (const n of ['한국대학교병원', '시립의료원', '바른종합병원']) assert.ok(isOpenAt('hosp', 3, J, sun, n + '@5,5') && isOpenAt('hosp', 13.5, J, wed, n + '@5,5'), n);
  assert.ok(!isOpenAt('hosp', 3, J, wed, '튼튼내과의원@5,5') && !isOpenAt('hosp', 13.5, J, wed, '튼튼내과의원@5,5'));
  console.log('[PASS] 24 h emergency rooms');
}
// 편의점: 약 20 %는 0~7시 문 닫음 (NIGHT_OFF), 나머지는 24시간
{
  const { NIGHT_OFF } = await import('../public/lib/shop-hours.js');
  const wed = Date.parse('2027-03-03T03:00:00Z'), ids = Array.from({ length: 2000 }, (_, i) => '편의점' + i + '@' + i * 3 + ',5');
  const shut = ids.filter(id => !isOpenAt('conv', 3, J, wed, id)).length / ids.length;
  assert.ok(Math.abs(shut - NIGHT_OFF.conv.share) < 0.03, `night-closed share ${shut}`);
  assert.ok(ids.every(id => isOpenAt('conv', 12, J, wed, id) && isOpenAt('conv', 23.5, J, wed, id)) && isOpenAt('conv', 3, J, wed), 'open by day; no key = 24 h');
  console.log('[PASS] convenience stores closed at night');
}
// 서울 지하철 막차: 평일 01시(2022-06 연장 운행), 토, 일, 공휴일 자정 (J.subwayHWe, 개찰구)
{
  assert.deepEqual(J.subwayH, [5.5, 25]); assert.deepEqual(J.subwayHWe, [5.5, 24]);
  assert.match(fs.readFileSync('public/interact/city-interact.js', 'utf8'), /\[h0, h1x\] = regionSido\(st\.pos\) && J\.subwayHKr \? J\.subwayHKr\.h : dayType\(\) === 'wd' \? J\.subwayH : J\.subwayHWe \|\| J\.subwayH/);
  console.log('[PASS] weekend last subway at midnight');
}
// 가게 손님 요일 배율(crowd.dayMul): 술집은 금요일 > 평일 > 일요일, 표 없는 업종은 1, 손님 곡선 쪽 연결
{
  const C = J.crowd, wed = Date.parse('2026-12-16T12:00:00+09:00');
  const m = (k, g) => crowdDayMul(k, C, wed, g);
  assert.ok(m('pub', 5) > m('pub', 3) && m('pub', 3) > m('pub', 0), 'pub fri > wed > sun');
  assert.ok(m('cafe', 6) > m('cafe', 3) && m('hosp', 6) > m('hosp', 3), 'weekend cafe, saturday clinic');
  assert.equal(m('conv', 3), 1, 'no table');
  assert.equal(crowdDayMul('pub', C, Date.parse('2026-12-25T20:00:00+09:00')), C.dayMul.pub[3], 'christmas is a rest day');
  for (const [k, v] of Object.entries(C.dayMul)) if (k !== 'note') { assert.ok(C[k], 'curve for ' + k); assert.equal(v.length, 4); }
  const sp = fs.readFileSync('public/interact/shop-people.js', 'utf8'), ci = fs.readFileSync('public/interact/city-interact.js', 'utf8');
  assert.match(sp, /v \* dayMul/); assert.match(ci, /dayMul: crowdDayMul\(/);
  const nov = Date.parse('2026-11-18T20:00:00+09:00');
  assert.ok(Math.abs(m('pub', 3) - crowdDayMul('pub', C, nov, 3) * C.yearEnd.pub) < 1e-9, 'december year-end parties');
  assert.equal(crowdDayMul('cafe', C, wed, 3), crowdDayMul('cafe', C, nov, 3), 'cafes unchanged in december');
  console.log('[PASS] shop crowd by day of week');
  // 설날, 추석 앞 사흘 장보기: 2027 설날 2월 7일 -> 2월 4~6일, 당일과 그 전 주는 아님. 빵집(방에 들어갈 수 있는 가게)은 배율, 시장 흥정 장면은 두 쌍 더
  const D = s => Date.parse(s + 'T11:00:00+09:00');
  assert.ok(lunarEve(D('2027-02-04')) && lunarEve(D('2027-02-06')) && !lunarEve(D('2027-02-03')) && !lunarEve(D('2027-02-07')), 'seollal eve');
  assert.ok(lunarEve(D('2026-09-24')) && !lunarEve(D('2026-09-25')), 'chuseok 2026-09-25');
  assert.equal(crowdDayMul('bakery', C, D('2028-09-30')), C.lunarEve.bakery, 'three days before the shared holiday');
  assert.equal(crowdDayMul('bakery', C, D('2028-10-03')), 1, 'no advance shopping on Chuseok itself');
  assert.ok(!lunarEve(D('2027-02-05'), 3), 'fixed weekday tests off');
  assert.equal(crowdDayMul('bakery', C, D('2027-02-05')), C.lunarEve.bakery, 'bakery before seollal');
  assert.equal(crowdDayMul('bakery', C, D('2027-02-12')), 1);
  assert.match(fs.readFileSync('public/npc/npc-places.js', 'utf8'), /mkEve = lunarEve\(/);
  // 은행 연말연시(BANK_DAY): 12/31 휴무, 새해 첫 영업일 10시 개점
  { const { hoursFor: hf, bankDay } = await import('../public/lib/shop-hours.js'), CJ = JSON.parse(fs.readFileSync('public/data/city-interact.json', 'utf8')), at = s => Date.parse(s + 'T12:00:00+09:00');
    assert.equal(hf('bank', CJ, at('2026-12-31'), '', null), null); assert.deepEqual(hf('bank', CJ, at('2027-01-04'), '', null), [10, CJ.open.bank[1]]); assert.deepEqual(hf('bank', CJ, at('2027-01-05'), '', null), CJ.open.bank);
    assert.equal(bankDay(at('2026-12-31'), 3), null, 'fixed weekday'); assert.deepEqual(hf('bank', CJ, at('2026-11-19'), '', null), [10, CJ.open.bank[1]], 'suneung day'); }
  // 복날 배율(crowd.bok): 2026-07-15 초복 치킨집 1.4, 다음 날은 1
  { const { crowdDayMul: cdm } = await import('../public/lib/shop-hours.js'), CJ = JSON.parse(fs.readFileSync('public/data/city-interact.json', 'utf8')).crowd, C0 = { bok: CJ.bok };
    assert.equal(cdm('chicken', C0, Date.parse('2026-07-15T03:00:00Z'), null), 1.4); assert.equal(cdm('chicken', C0, Date.parse('2026-07-16T03:00:00Z'), null), 1); assert.equal(cdm('chicken', C0, Date.parse('2026-07-15T03:00:00Z'), 3), 1, 'fixed weekday');
    assert.equal(cdm('flower', { ceremony: CJ.ceremony }, Date.parse('2027-03-02T03:00:00Z'), null), 1.5, 'entrance ceremony flowers'); assert.equal(cdm('flower', { ceremony: CJ.ceremony }, Date.parse('2027-03-04T03:00:00Z'), null), 1); }
  // 기념일 배율(crowd.dateMul): 어버이날 꽃집, 크리스마스 이브 빵집
  assert.equal(crowdDayMul('flower', C, D('2027-05-07')), 1.8); assert.equal(crowdDayMul('flower', C, D('2027-05-20')), 1);
  assert.equal(crowdDayMul('bakery', C, D('2026-12-24')), 1.7);
  assert.equal(crowdDayMul('chicken', { dateMul: C.dateMul }, D('2026-12-24')), 1.3); assert.equal(crowdDayMul('pub', { dateMul: C.dateMul }, D('2026-12-31')), 1.3); assert.equal(crowdDayMul('pub', { dateMul: C.dateMul }, D('2026-12-25')), 1);
}
