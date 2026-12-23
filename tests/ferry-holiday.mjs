// 명절 특별수송(public/traffic-ext/ferries.js holRush, carsPerTrip hol): 설, 추석 연휴와 앞 사흘은 연안여객선 갑판이 시각, 섬 쪽 없이 가득(플레이어 차 두 자리는 비움).
// 보통 날과 요일을 고정한 점검은 그대로. Run: node tests/ferry-holiday.mjs
import assert from 'node:assert/strict';
import { carsPerTrip, holRush, LOAD as DECK } from '../public/traffic-ext/ferries.js';

assert.equal(carsPerTrip(12, true, true), DECK); assert.equal(carsPerTrip(21.5, false, true), DECK);
assert.ok(carsPerTrip(12, true) < DECK && carsPerTrip(21.5) < DECK, 'ordinary day');
const R = Date.now, at = (d, w) => { Date.now = () => Date.parse(d + 'T10:00:00+09:00'); globalThis.__game = w == null ? {} : { weekday: w }; return holRush(); };
assert.equal(at('2027-02-03'), false, 'ordinary Wednesday');
assert.equal(at('2027-02-04'), true, 'three days before Seollal');
assert.equal(at('2027-02-07'), true, 'Seollal');
assert.equal(at('2027-02-09'), true, 'last holiday (substitute)');
assert.equal(at('2027-02-11'), false);
assert.equal(at('2027-09-14', 3), false, 'fixed weekday ignores holidays');
assert.equal(at('2027-08-01'), true, 'summer peak'); assert.equal(at('2027-08-12'), false); assert.equal(at('2027-08-01', 0), false, 'fixed weekday');
Date.now = R;
console.log('ferry holiday OK');
