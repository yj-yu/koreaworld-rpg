// 휴게소 방문: 주말, 공휴일, 명절 연휴에 더 붐빈다 (public/traffic-ext/rest-stops.js restDayMul, 추정 비율)
import assert from 'node:assert/strict';
import { restDayMul, restShare, REST_DAY } from '../public/traffic-ext/rest-stops.js';

const at = d => Date.parse(d + 'T03:00:00Z');
globalThis.__game = { weekday: 3 }; assert.equal(restDayMul(at('2027-03-03')), 1);
globalThis.__game = { weekday: 6 }; assert.equal(restDayMul(at('2027-03-06') + 1e4), REST_DAY.we);
delete globalThis.__game;
assert.equal(restDayMul(at('2027-02-07') + 2e4), REST_DAY.lunarDay, 'Seollal');
assert.equal(restDayMul(at('2027-02-08') + 3e4), REST_DAY.lunar, 'the day after');
assert.ok(REST_DAY.wd < REST_DAY.we && REST_DAY.we < REST_DAY.lunar && REST_DAY.lunar < REST_DAY.lunarDay);
assert.ok(Math.abs(restShare(12) - restDayMul()) < 1e-9, 'share scaled by the day');
console.log('[PASS] rest stops busier at weekends and over the lunar holidays');
