// Real parking lots, the rules of play (public/traffic-ext/parking-lots-core.js): kind of day, open now, fee of a stay, estimated
// fill, footprint, the lot the player stands in, the fee board. Rows below are shaped like decoded tile lots.
import assert from 'node:assert/strict';
import { dayType, hoursOn, openNow, feeFor, fillShare, footprint, lotNear, boardOf } from '../public/traffic-ext/parking-lots-core.js';

const lot = (o = {}) => ({ x: 0, z: 0, name: '시험주차장', div: 'public', type: 'offstreet', fee: 'paid', spots: 40, n: 32, s0: 0, hours: null, rate: null, ...o });

// kind of day: Sunday and public holidays read the holiday column, Saturday its own
assert.deepEqual([1, 2, 3, 4, 5].map(d => dayType(d, false)), [0, 0, 0, 0, 0]);
assert.equal(dayType(6, false), 1); assert.equal(dayType(0, false), 2); assert.equal(dayType(3, true), 2); assert.equal(dayType(6, true), 2);

// hours: all day, a plain day, a day type the lot does not run, past midnight, close at midnight
const day = lot({ hours: [540, 1080, 600, 900, -1, -1] });
assert.deepEqual(hoursOn(lot(), 0), [0, 1440]); assert.equal(openNow(lot(), 0, 2), true); assert.equal(openNow(lot(), 1439, 0), true);
assert.deepEqual(hoursOn(day, 0), [540, 1080]); assert.equal(hoursOn(day, 2), null);
assert.equal(openNow(day, 539, 0), false); assert.equal(openNow(day, 540, 0), true); assert.equal(openNow(day, 1079, 0), true); assert.equal(openNow(day, 1080, 0), false);
assert.equal(openNow(day, 700, 1), true); assert.equal(openNow(day, 950, 1), false); assert.equal(openNow(day, 700, 2), false);
const late = lot({ hours: [540, 60, 540, 60, 540, 60] }); // 09:00 to 01:00
assert.equal(openNow(late, 30, 0), true); assert.equal(openNow(late, 60, 0), false); assert.equal(openNow(late, 300, 0), false); assert.equal(openNow(late, 1400, 0), true);
const midnight = lot({ hours: [480, 0, 480, 0, 480, 0] }); // 08:00 to 00:00
assert.equal(openNow(midnight, 1439, 0), true); assert.equal(openNow(midnight, 100, 0), false);
assert.deepEqual(hoursOn(lot({ hours: [1, 1439, 0, 1439, 720, 720] }), 0), [0, 1440]); assert.deepEqual(hoursOn(lot({ hours: [1, 1439, 0, 1439, 720, 720] }), 2), [0, 1440]);
assert.deepEqual(hoursOn(lot({ hours: [540, 1439, -1, -1, -1, -1] }), 0), [540, 1440]);

// fee: free, base then added units, day ticket cap over several days
assert.deepEqual(feeFor(lot({ fee: 'free' }), 500), { won: 0, est: false });
const jinju = lot({ rate: [30, 500, 10, 200, -1, 100000] }); // 진주 본성2주차장의 요금표
assert.deepEqual([0, 1, 30, 31, 40, 41, 60, 120].map(m => feeFor(jinju, m).won), [0, 500, 500, 700, 700, 900, 1100, 2300]);
assert.equal(feeFor(jinju, 60).est, false);
const capped = lot({ rate: [60, 500, 30, 500, 8000, 80000] }); // 순천 금당 제1공영주차장
assert.equal(feeFor(capped, 60).won, 500); assert.equal(feeFor(capped, 90).won, 1000); assert.equal(feeFor(capped, 600).won, 8000);
assert.equal(feeFor(capped, 1440).won, 8000); assert.equal(feeFor(capped, 1440 + 61).won, 9000); assert.equal(feeFor(capped, 3 * 1440).won, 24000);
// what the source leaves open is marked est: no base fee with an added fee (free first period), base fee with no added fee (repeats)
assert.deepEqual(feeFor(lot({ rate: [30, -1, 10, 300, -1, -1] }), 30), { won: 0, est: true });
assert.deepEqual(feeFor(lot({ rate: [30, -1, 10, 300, -1, -1] }), 50), { won: 600, est: true });
assert.deepEqual(feeFor(lot({ rate: [30, 1500, -1, -1, -1, -1] }), 61), { won: 4500, est: true });
// nothing to go on: no tariff, a monthly pass only, a base fee without its minutes
assert.equal(feeFor(lot(), 60), null); assert.equal(feeFor(lot({ rate: [10, -1, -1, -1, -1, 50000] }), 60), null); assert.equal(feeFor(lot({ rate: [-1, 1000, -1, -1, -1, -1] }), 60), null);
assert.deepEqual(feeFor(lot({ rate: [-1, -1, -1, -1, 5000, -1] }), 1500), { won: 10000, est: true });
assert.equal(feeFor(jinju, -5), null); assert.equal(feeFor(jinju, NaN), null);
// a longer stay never costs less
for (const L of [jinju, capped, lot({ rate: [10, 100, 10, 100, 2400, 30000] })]) for (let m = 1, p = 0; m < 4000; m += 7) { const w = feeFor(L, m).won; assert.ok(w >= p, `fee falls at ${m} min`); p = w; }

// fill (an estimate): a share between 0 and 1, lower when closed off street, free above paid, sane with a broken hour
for (const L of [lot(), day, late, lot({ fee: 'free' }), lot({ type: 'onstreet', hours: [540, 1080, -1, -1, -1, -1] })]) for (let h = 0; h < 24; h++) for (const t of [0, 1, 2]) { const s = fillShare(L, h, t); assert.ok(s > 0 && s <= 0.95, `fill ${s}`); }
assert.ok(fillShare(day, 3, 0) < fillShare(day, 12, 0)); assert.equal(fillShare(day, 12, 2), 0.1);
assert.ok(fillShare(lot({ fee: 'free' }), 12, 0) > fillShare(lot(), 12, 0));
assert.equal(fillShare(lot({ type: 'onstreet', hours: [540, 1080, -1, -1, -1, -1] }), 22, 0), 0.6);
assert.equal(fillShare(lot(), NaN, 0), fillShare(lot(), 12, 0)); assert.equal(fillShare(lot(), 36.5, 0), fillShare(lot(), 12, 0));

// footprint (an estimate) grows with the bay count inside 8 to 90 m; the nearest lot inside its radius wins
assert.equal(footprint(lot({ spots: 1 })), 8); assert.equal(footprint(lot({ spots: 4261 })), 90); assert.ok(Math.abs(footprint(lot({ spots: 100 })) - 29.3) < 0.1);
const A = lot({ x: 0, z: 0, name: 'A' }), B = lot({ x: 30, z: 0, name: 'B', spots: 4 });
assert.equal(lotNear([A, B], 5, 0).lot, A); assert.equal(lotNear([A, B], 26, 0).lot, B); assert.equal(lotNear([A, B], 60, 0), null);
assert.equal(lotNear([A, B], 20, 0, 12).lot, B); assert.equal(lotNear([], 0, 0), null); assert.equal(lotNear(null, 0, 0), null);
assert.equal(lotNear([lot({ spots: 4261 })], 30, 0), null, 'the default radius stops at 25 m');

// the fee board
const b = boardOf(lot({ hours: [480, 1320, 480, 1320, 480, 1320], rate: [30, 500, 10, 200, -1, 100000], spots: 19 }), 600, 0);
assert.deepEqual(b, { spots: 19, hours: [480, 1320], allDay: false, open: true, fee: 'paid', base: [30, 500], add: [10, 200], day: null, month: 100000, hour: { won: 1100, est: false } });
assert.equal(boardOf(day, 600, 2).hours, null); assert.equal(boardOf(day, 600, 2).open, false); assert.equal(boardOf(lot(), 0, 0).allDay, true); assert.equal(boardOf(lot(), 0, 0).hour, null);
console.log('[PASS] parking lots core: kind of day, hours past midnight, fees with day cap and marked readings, estimated fill, footprint, fee board');
