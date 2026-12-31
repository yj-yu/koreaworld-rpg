// 31차 비평: 시계를 세 밤 넘겨도 날짜가 '2026-12-25'에 멈춰 같은 하루, 같은 요약이 되풀이되고 일하는 날이 오지 않았다.
//   public/lib/game-day.js의 게임 날짜 하나를 날짜 열쇠(달력, 요일, 일과, 연속 기록, 일기)가 함께 쓰는지 본다.
//   실제 시각은 2026-12-25 12:00 KST(금, 성탄절)로 고정한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const T0 = Date.UTC(2026, 11, 25, 3);
Date.now = () => T0;
globalThis.__game = {};
const GD = await import('../public/lib/game-day.js');
const { kstDate, isRestDay, lifeWeekday } = await import('../public/lib/kr-holidays.js');
const { kday } = await import('../public/lib/streak.js');
const { dayKey, planForDay } = await import('../public/npc/work-day.js');
const { today } = await import('../public/npc/npc-sim.js');

// 게임 시계가 없거나 예전 저장(gd 없음)이면 실제 날짜
assert.equal(GD.setGameDay(undefined), '2026-12-25', 'old save without a game day loads as the real date');
assert.equal(GD.gameDay(), '2026-12-25');
const { saveLifeDay } = await import('../public/life/life.js');
const body = { gd: '2026-12-20' };
saveLifeDay(body, GD.savedKey());
assert.deepEqual(body, {}, 'returning to the real day restores the old save shape');
assert.equal(GD.savedKey(), null, 'nothing extra is saved while the game day is the real day');
assert.equal(kday(), '2026-12-25'); assert.equal(dayKey(), '2026-12-25');
assert.equal(GD.setGameDay('garbage'), '2026-12-25', 'a broken value falls back to the real date');
assert.equal(GD.setGameDay('2026-12-20'), '2026-12-25', 'the game date never lags the real calendar');

// 밤을 넘길 때마다 하루씩 (금 > 토 > 일 > 월)
const seen = [];
globalThis.dispatchEvent = e => seen.push(e.detail?.day);
globalThis.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o?.detail; } };
const days = [GD.gameDay()];
for (let i = 0; i < 3; i++) days.push(GD.nextGameDay());
assert.deepEqual(days, ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28']);
assert.deepEqual(seen, ['2026-12-26', '2026-12-27', '2026-12-28'], 'each new day is announced (life.js saves it in the body slot)');
assert.equal(GD.savedKey(), '2026-12-28');
saveLifeDay(body, GD.savedKey());
assert.deepEqual(body, { gd: '2026-12-28' }, 'the active body remembers its advanced day');
assert.equal(GD.gameWeekday(), 1, 'Monday');
assert.equal(GD.dayLabel('2026-12-26', true), 'Sat, Dec 26');
assert.equal(GD.dayLabel('2026-12-26', false), '12월 26일 (토)');
// 날짜를 읽는 자리가 모두 같은 날을 본다 (달력, 연속 기록, 일과 날짜, 인구 모형의 날)
assert.equal(kstDate().key, '2026-12-28'); assert.equal(kday(), '2026-12-28'); assert.equal(dayKey(), '2026-12-28');
assert.equal(today(), today(Date.UTC(2026, 11, 28, 3)), 'census day number follows the game day');
assert.equal(kday(T0), '2026-12-25', 'an explicit real instant keeps its own date (welcome back after a real absence)');
assert.equal(new Date(GD.gameNow() + 9 * 36e5).toISOString().slice(11, 16), '12:00', 'gameNow keeps the time of day');
// 요일 규칙: 성탄절(금), 토, 일은 쉬는 날, 월요일은 일하는 날
const restBy = {};
for (const k of days) { GD.setGameDay(k, 1); restBy[k] = isRestDay(); }
assert.deepEqual(restBy, { '2026-12-25': true, '2026-12-26': true, '2026-12-27': true, '2026-12-28': false });
assert.equal(lifeWeekday(), 1);
// 일하는 시민의 일과: 쉬는 날에는 근무가 없고 월요일에는 있다 (깃든 몸의 newDay가 같은 식으로 고른다)
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const R = J('public/data/npc/routines.json'), C = J('public/data/npc/seoul-citizens.json').citizens;
let checked = 0;
for (const c0 of C) {
  const W = R.plans[c0.uuid], Rr = R.plansRest?.[c0.uuid];
  if (!W?.some(r => r[2] === 'work_focus') || !Rr || Rr.some(r => r[2] === 'work_focus') || c0.occupation === '어르신 일자리') continue;
  const c = { ...c0, planW: W, planR: Rr };
  GD.setGameDay('2026-12-27', 1);
  assert.ok(!planForDay(c, isRestDay(), dayKey()).some(r => r[2] === 'work_focus'), c.uuid + ': no work on Sunday');
  GD.setGameDay('2026-12-28', 1);
  const mon = planForDay(c, isRestDay(), dayKey());
  if (mon === W) assert.ok(mon.some(r => r[2] === 'work_focus'), c.uuid + ': work on Monday');
  if (++checked >= 20) break;
}
assert.ok(checked >= 10, 'working citizens checked ' + checked);
// 함께하기(실제 시각)에서는 실제 날짜
GD.setGameDay('2026-12-28', 1); globalThis.__game.online = { hour: 12 };
assert.equal(GD.gameDay(), '2026-12-25'); assert.equal(kday(), '2026-12-25');
delete globalThis.__game.online;
// 실제 날짜가 게임 날짜를 따라잡으면 실제 날짜
Date.now = () => T0 + 5 * 864e5;
assert.equal(GD.gameDay(), '2026-12-30');
Date.now = () => T0;

// 날짜 열쇠를 쓰던 자리가 이제 실제 날짜를 직접 읽지 않는다
const src = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const REAL = /Date\.now\(\) \+ 9 \* 36e5\)\.toISOString\(\)\.slice\(0, 10\)/;
for (const f of ['public/life/life.js', 'public/god/night.js', 'public/god/visit.js', 'public/god/heart.js', 'public/god/ripple.js', 'public/god/sighting.js']) assert.doesNotMatch(src(f), REAL, f + ' still keys days by the real date');
assert.match(src('public/life/life.js'), /setGameDay\(sv\.gd\)/, 'life.js loads the body game day');
assert.match(src('public/life/life.js'), /saveLifeDay\(sv, savedKey\(\)\);\s*localStorage\.setItem\(KEY, JSON\.stringify\(sv\)\)/, 'save the current day on the active body before writing its slot');
const ui = src('public/npc/npc-ui.js');
assert.match(ui, /dayTurn\(life\)\) \{ newDay\(life\); dayEnd\(life\); \}/, 'the possessed clock passing midnight advances the game day');
assert.match(ui, /n\.plan = planForDay\(n, isRestDay\(\), k\)/, 'the body plan is chosen again for the new day');
assert.match(ui, /restoreCensus\(n\.uuid, \{ u: n\.uuid, cell: l\.cell/, 'census bodies read their plan for the new day');
assert.match(ui, /setGameDay\(ldJ\(LIFE_KEY, \{\}\)\?\.gd\)/, 'switching bodies loads that body game day');
assert.match(ui, /onToast\?\.\(distinct\(pre \+ \(m\.won/, 'the skip summary never repeats word for word');
assert.match(src('public/phone/phone.js'), /new Date\(GD\?\.gameNow\?\.\(\) \?\? Date\.now\(\)\)\.toLocaleDateString/, 'phone home date shows the game date');
assert.match(src('public/god/day.js'), /kday\(seen\) < kday\(Date\.now\(\)\)/, 'welcome back still uses the real date');

// 33차 비평: 몸을 바꾸면 새 몸의 저장 날짜(없으면 실제 날짜)로 돌아가 일요일을 두 번 살았다. 바꾸기 전 날짜가 더 늦으면 이어 쓰고, 새 몸의 첫 밤은 그 다음 날
GD.setGameDay('2026-12-27', 1); // A로 토 > 일을 넘겼다
const before = GD.gameDay();
GD.setGameDay(undefined); // B의 저장에는 날짜가 없다 (실제 날짜 금요일)
assert.equal(GD.carryDay(before), '2026-12-27', 'the world date carries over to the new body');
assert.equal(GD.nextGameDay(), '2026-12-28', "the new body's first night gives the possess day + 1");
GD.setGameDay('2026-12-30', 1); assert.equal(GD.carryDay('2026-12-27'), '2026-12-30', 'a later body date is kept');
assert.match(ui, /const day0 = gameDay\(\);[\s\S]*?setGameDay\(ldJ\(LIFE_KEY, \{\}\)\?\.gd\);[^\n]*\n\s*carryDay\(day0\);/, 'liveAs carries the date across the body switch');

// 시계 한 번은 집을 나서거나 일을 시작하는 칸 30분 앞에서 멈추고(이름을 알린다), 근무를 통째로 넘기려면 한 번 더 확인한다
const { skipStop, departures } = await import('../public/npc/skip-stop.js');
const S0 = 22.5, E0 = 6.5;
const night = [[0, E0, 'work_focus', 'work', 1.2, 1, 'work'], [E0, E0 + .75, 'commute_transit', 'home', 1.3, 0, 'commute'], [E0 + .75, E0 + 1.25, 'breakfast_local', 'home', 1, 1, 'meal_home'],
  [E0 + 1.25, 15, 'home_rest', 'home', 1, 1, 'sleep'], [15, 20, 'home_rest', 'home', 1, 1, 'home_rest'], [20, 21, 'exercise_run', 'leisure', 1, 0, 'exercise_run'],
  [21, 21.75, 'dinner_local', 'home', 1, 1, 'meal_home'], [21.75, S0, 'commute_transit', 'work', 1.3, 0, 'commute'], [S0, 24, 'work_focus', 'work', 1.2, 1, 'work']];
assert.deepEqual(departures(night).slice(0, 3).map(d => [d.at, d.work]), [[20, false], [21.75, false], [22.5, true]], 'leaving home: exercise, commute; starting work: 22:30 (the shift past midnight is one)');
let h = 18 + 11 / 60; const BAND = 51; // 18:11에서 다음 아침(07:00)까지의 칸
const taps = [];
for (let i = 0; i < 6; i++) {
  let r = skipStop(night, h, BAND);
  if (r.confirm) { taps.push('confirm ' + r.confirm.row[0] + '-' + r.confirm.end); assert.equal(r.n, 0, 'asking first does not move the clock'); r = skipStop(night, h, BAND, true); }
  const to = (h + r.n * .25) % 24;
  if (r.stop) { assert.ok((r.stop.at - to + 24) % 24 >= .5 - 1e-6 && (r.stop.at - to + 24) % 24 < .75, 'stops at most 30 min before ' + r.stop.row[2]); taps.push(r.stop.row[2]); }
  else if (r.work) taps.push('shift done ' + to.toFixed(2));
  h = to; if (taps.length >= 5) break;
}
assert.deepEqual(taps.slice(0, 5), ['exercise_run', 'commute_transit', 'work_focus', 'confirm 22.5-6.5', 'shift done 6.68'], 'one tap stops before exercise, then the commute, then the shift; skipping the shift needs a second tap');
assert.ok(skipStop(night, 23, BAND).confirm, 'inside the shift the skip asks first');
assert.deepEqual(skipStop([[0, 24, 'home_rest', 'home', 1, 1, 'home_rest']], 14, 12), { n: 12 }, 'with nothing to leave for, the band skip is unchanged');
assert.match(ui, /skipStop\(life\.n\.plan, h0, n, [^\n]*nextPlan\(\)\)/, 'skipBand uses the stop rule with tomorrow');
// 쉬는 일요일 저녁에서 넘기면 월요일 0시부터의 근무(전날 밤 근무의 끝)를 확인 없이 지나지 않는다
const sunday = [[0, 24, 'home_rest', 'home', 1, 1, 'home_rest']];
const monday = [[0, 6.5, 'work_focus', 'work', 1.2, 1, 'work'], [6.5, 24, 'home_rest', 'home', 1, 1, 'home_rest']];
assert.ok(skipStop(sunday, 22, 30, false, monday).stop?.work, 'Sunday 22:00 stops before Monday 0:00 work');
assert.deepEqual(skipStop(sunday, 23.6, 30, false, monday).confirm?.end, 6.5, 'inside the last 30 minutes it asks first');

// 주말 가사 담당 성인의 하루는 집에서 쉬기 한 칸이 아니다 (장보기, 가족 나들이나 볼일), 사람과 날마다 다르게
const { restHome, censusCitizen } = await import('../public/npc/npc-sim.js');
const allHome = [[0, 24, 'home_rest', 'home', 1, 1, 'home_rest']];
for (const [id, day] of [[11, 360], [12, 360], [11, 361]]) {
  const p = restHome(allHome, id, day);
  assert.ok(p.some(r => r[2] !== 'home_rest'), 'weekend homemaker day has slots other than home_rest');
  assert.equal(p[0][0], 0); assert.equal(p.at(-1)[1], 24);
  for (let i = 1; i < p.length; i++) assert.equal(p[i][0], p[i - 1][1], 'rows are contiguous');
  assert.ok(p.some(r => r[2] === 'errand_shop' && r[0] >= 9 && r[0] < 12), 'a morning market trip');
}
assert.notDeepEqual(restHome(allHome, 11, 360), restHome(allHome, 11, 361), 'two weekend days differ');
const busy = [[0, 10, 'home_rest', 'home', 1, 1, 'home_rest'], [10, 12, 'errand_shop', 'home', 1, 0, 'errand_shop'], [12, 24, 'home_rest', 'home', 1, 1, 'home_rest']];
assert.equal(restHome(busy, 11, 360), busy, 'a day that already goes out is kept');
const cc = r => censusCitizen({ id: 7, name: '김나앙', age: 38, female: true, job: '가사', members: 3, anchors: { home: { lat: 37.5, lon: 127.1, label: '서울 강동구 성내3동' }, work: { lat: 37.5, lon: 127.1, label: '' } }, plan: allHome, ...r });
assert.ok(cc({ rest: true, day: 360 }).plan.some(r => r[2] !== 'home_rest'), 'census homemaker on a rest day gets real slots');
assert.equal(cc({ rest: false, day: 361 }).plan, allHome, 'weekday plans come from the census clock unchanged');

// 근무 중 쉬는 시간(w .5)은 '즐거운 수다' 기록을 남기지 않는다
assert.match(ui, /fx: 'talk', w: \.5, slot: 1, work: 1/, 'off-screen work breaks are marked as work');
assert.match(src('public/life/life.js'), /J\.moodlets\[ml\] && !\(d\.w < 1\) && !d\.work\) log\(/, 'no chat log while working or without the moodlet');
console.log('game-day ok', { checked });
