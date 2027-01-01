// 지방 여객 열차 운행 시간(public/props-ext/trains.js passengerOpen): 5:00 ~ 0:50 여객(KTX, 무궁화), 그 밖에는 화물만. 추정 시각.
// Run: node tests/train-hours.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { passengerOpen, emuLate } from '../public/props-ext/trains.js';
for (const h of [1, 2, 3, 4, 4.9]) assert.equal(passengerOpen(h), false, `${h}`);
for (const h of [5, 8, 12, 23.5, 0.5]) assert.equal(passengerOpen(h), true, `${h}`);
assert.equal(passengerOpen(0.9), false); assert.equal(passengerOpen(NaN), true); assert.equal(passengerOpen(undefined), true);
const src = fs.readFileSync(new URL('../public/props-ext/trains.js', import.meta.url), 'utf8');
assert.match(src, /if \(kind !== 'freight' && !passengerOpen\(h\) && !\(kind === 'emu' && emuLate\(h\)\)\) return null;/, 'night: freight only (EMUs late on the lunar holiday nights)');
// 설날 당일, 다음날 밤 0:50~2:00은 광역 전동차만 더 (lunarLate는 날짜를 KST 6시에 넘김; 요일 고정이면 거짓)
const kst = (m, d, h) => Date.UTC(2026, m - 1, d, h - 9);
globalThis.__game = {};
assert.equal(emuLate(1.5, kst(2, 18, 1.5)), true); assert.equal(emuLate(1.5, kst(2, 19, 1.5)), true); assert.equal(emuLate(1.5, kst(2, 20, 1.5)), false);
assert.equal(emuLate(2.5, kst(2, 18, 2.5)), false); assert.equal(emuLate(23, kst(2, 17, 23)), false, 'still normal hours');
globalThis.__game = { weekday: 3 }; assert.equal(emuLate(1.5, kst(2, 18, 1.5)), false);
assert.match(src, /nextT = now \+ \(spawn\(\) !== false \? \(0\.5 \+ H\(nSp, 3\)\) \/ R/, 'a skipped passenger slot keeps the gap');
console.log('[PASS] train hours: passenger trains 05:00 to 00:50, freight at night');
