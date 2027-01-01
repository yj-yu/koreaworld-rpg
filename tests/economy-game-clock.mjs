// 가게 손님 곡선(public/economy/economy.js busy)이 게임 시계(__game.clockH)와 쉬는 날(dayType, __game.weekday 고정 포함)을 따른다.
// 가게 문 여닫음(lib/shop-hours.js), 시민과 같은 시계라야 닫힌 가게에 손님이 몰리는 것처럼 보이지 않는다
// Run: node tests/economy-game-clock.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync('public/economy/economy.js', 'utf8');
assert.match(src, /gh = G\.clockH\?\.\(\), h = gh >= 0 \? gh % 24 : k\.h, dt = dayType\(\), rest = dt === 'rest', sat = dt === 'sat'/);
// 토요일은 일요일과 따로(SAT), 의원은 토요일 13시 뒤 거의 닫힘(SAT_PM)
assert.match(src, /sat \? \(SAT\[id\] \|\| 1\) \* \(h >= 13 \? SAT_PM\[id\] \?\? 1 : 1\)/); assert.match(src, /SAT_PM = \{ HEALTH: \.15 \}/);
assert.match(src, /import \{ dayType \} from '\.\.\/lib\/shop-hours\.js';/);
// 설날, 추석 당일 가게 붐빔 크게 줆
assert.match(src, /\* \(lunarPhase\(\) === 2 \? LUNAR_DAY\[id\] \?\? 1 : 1\)/); assert.match(src, /import \{ bokOf, isRestDay, lunarPhase \} from '\.\.\/lib\/kr-holidays\.js';/);
// 복날, 12월 송년회 철 저녁: 가게 안 손님 배율(city-interact.json crowd)과 같은 값
{ const J = JSON.parse(fs.readFileSync('public/data/city-interact.json', 'utf8')).crowd;
  assert.match(src, new RegExp('BOK_BUSY = \\{ FOOD: ' + J.bok.food + ' \\}')); assert.match(src, new RegExp('YEAR_END_BUSY = \\{ FOOD: ' + J.yearEnd.meat + ', ARTS: ' + J.yearEnd.kara + ' \\}'));
  assert.match(src, /\* seasonBusy\(id, h, rest\) \*/); }
assert.match(src, /const f = dayF\(day, g, id\) \* dm\(id\);/); /* 날마다 상권 소식도 토요일, 명절 배율 */
console.log('[PASS] economy-game-clock');
