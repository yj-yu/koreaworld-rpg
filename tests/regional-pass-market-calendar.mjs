import assert from 'node:assert/strict';
import { marketCalendar, serviceDate, deliveryWindow } from '../public/journey/regional-pass/market-calendar.js';
import { timetable } from '../public/journey/regional-pass/market-network.js';

const DAY = 86400000;
const midnight = text => Date.parse(text + 'T00:00:00+09:00');
// Every leg can start on a different day. Compare the whole planning
// horizon to the individual market cards, including the last usable day.
for (const boundary of ['2026-03-01','2028-03-01','2027-01-01','2027-05-01']) {
  const start = midnight(boundary) - 1;
  for (const days of [1,7,14,21,31]) {
    const slot = timetable(start,days);
    assert.equal(slot(days,1,1),null);
    for (let i=0;i<days;i++) {
      const calendar = marketCalendar(start + i*DAY);
      for (let a=1;a<=5;a++) for (let b=1;b<=5;b++) {
        const {pickup,delivery,wait,elapsed} = deliveryWindow(a,b,calendar);
        const first = i+wait, last = first+elapsed;
        assert.deepEqual(slot(i,a,b),last<days ? {pickup,delivery,first,last} : null);
      }
    }
  }
}
const examples = [
  [1, '2026-12-31', '2026-12-31'],
  [1, '2027-01-01', '2027-01-01'],
  [5, '2026-02-27', '2026-03-05'],
  [5, '2028-02-29', '2028-03-05'],
  [4, '2026-02-25', '2026-03-04'],
  [4, '2028-02-25', '2028-02-29'],
  [1, '2026-04-30', '2026-05-01'],
  [2, '2026-05-31', '2026-06-02'],
  [5, '2026-06-30', '2026-06-30'],
];
for (const [first, from, expected] of examples) {
  const start = midnight(from);
  assert.equal(serviceDate(first, start), expected);
  assert.equal(serviceDate(first, start + DAY - 1), expected);
}
const june = midnight('2026-06-01');
assert.equal(serviceDate(1, june - 1), '2026-05-31');
assert.equal(serviceDate(1, june), '2026-06-01');
for (const invalid of [0, 6, -1, 3.5, NaN, null, '4', {}, Infinity]) {
  assert.equal(serviceDate(invalid, june), null);
  assert.equal(deliveryWindow(1, invalid, marketCalendar(june)), null);
}
for (const invalid of ['2028-05-01', NaN, null, 1e20, -Infinity]) {
  assert.equal(serviceDate(4, invalid), null);
  assert.equal(marketCalendar(invalid), null);
}

// Independent reference using the actual last digit, including dates ending in zero.
const digits = [null, [1, 6], [2, 7], [3, 8], [4, 9], [5, 0]];
function next(start, first) {
  const d = new Date(start);
  for (let i = 0; i < 10; i++) {
    if (digits[first].includes(d.getUTCDate() % 10)) return d.getTime();
    d.setUTCDate(d.getUTCDate() + 1);
  }
  throw Error('No market day within ten calendar days');
}
let checked = 0;
for (const year of [2026, 2027, 2028, 2100]) {
  for (let day = Date.UTC(year, 0, 1); day < Date.UTC(year + 1, 0, 1); day += DAY) {
    const calendar = marketCalendar(day);
    for (let first = 1; first <= 5; first++) {
      const pickup = next(day, first);
      for (let second = 1; second <= 5; second++) {
        const delivery = next(pickup, second);
        const actual = deliveryWindow(first, second, calendar);
        assert.equal(Date.parse(actual.pickup), pickup);
        assert.equal(Date.parse(actual.delivery), delivery);
        assert.equal(actual.wait, (pickup - day) / DAY);
        assert.equal(actual.elapsed, (delivery - pickup) / DAY);
        checked++;
      }
    }
  }
}
console.log('Market dates across Korean midnights and month boundaries:', checked, 'pairs');
