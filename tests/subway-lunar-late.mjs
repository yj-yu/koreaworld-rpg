// 설날, 추석 당일과 다음날 밤 서울 도시철도 막차 연장(public/interact/city-interact.js lunarLate, city-interact.json subwayLunar).
//   2026 설 2월 17일(당일), 18일 밤은 연장(다음날 새벽 1시 무렵까지 참), 16일(연휴 첫날)과 19일은 아님. 요일을 고정하면 늘 거짓.
// Run: node tests/subway-lunar-late.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.window = globalThis;
const { lunarLate } = await import('../public/interact/city-interact.js');
const kst = (m, d, h) => Date.UTC(2026, m - 1, d, h - 9);
globalThis.__game = {};
assert.equal(lunarLate(kst(2, 17, 23)), true, 'Seollal night');
assert.equal(lunarLate(kst(2, 18, 0.5)), true, 'after midnight on Seollal');
assert.equal(lunarLate(kst(2, 18, 23.5)), true, 'day after');
assert.equal(lunarLate(kst(2, 19, 0.8)), true, 'after midnight of the day after');
assert.equal(lunarLate(kst(2, 16, 23.5)), false, 'eve');
assert.equal(lunarLate(kst(2, 19, 23)), false, 'later');
assert.equal(lunarLate(kst(9, 25, 23.5)), true, 'Chuseok 2026');
assert.equal(lunarLate(kst(9, 26, 23.5)), true, 'Chuseok day after');
const { metroService } = await import('../public/lib/kr-holidays.js');
assert.ok(metroService(.5, kst(2, 19, 22)).lunar, 'the game clock is still on the second late night');
assert.ok(!metroService(4, kst(2, 19, 22)).lunar, '04:00 starts a new service day');
globalThis.__game = { weekday: 3 };
assert.equal(lunarLate(kst(2, 17, 23)), false, 'fixed weekday checks keep the plain schedule');
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
assert.equal(J.subwayLunar.h1, 25); assert.ok(J.subwayLunar.h1 > J.subwayHWe[1], 'later than the holiday last train');
const src = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.match(src, /!regionSido\(st\.pos\) && service\.lunar \? J\.subwayLunar\?\.h1/, 'Seoul subway gate uses it');
assert.match(src, /J\.subwayNye && new Date\(service\.noon\)/, 'New Year uses the same service date');
console.log('[PASS] subway lunar late: Seoul last trains run to 01:00 on Seollal and Chuseok and the day after');
