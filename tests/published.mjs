import assert from 'node:assert/strict';
import { published } from '../public/harbours/published.js';
import { LINES } from '../public/harbours/ports.js';

const entry = (id, end, day = '2026-12-30', index = 0) => published(id, end, new Date(day), index);
for (const { id } of LINES) {
  for (const end of [0, 1]) {
    const row = entry(id, end);
    if (['ulleung', 'ulleung2', 'cruise', 'cruise2'].includes(id)) {
      assert.equal(row, null, 'No verified service to this exact berth pair');
      continue;
    }
    assert.ok(row.times.length);
    assert.deepEqual(row.times, [...new Set(row.times)].sort());
    for (const [index, time] of row.times.entries()) {
      const item = entry(id, end, undefined, index);
      assert.match(time, /^([01]\d|2[0-3]):[0-5]\d$/);
      assert.ok(item.ship && item.shipEn && item.fare > 0);
      assert.equal(new URL(item.source).protocol, 'https:');
      assert.equal(new URL(item.fareSource).protocol, 'https:');
    }
    assert.equal(entry(id, end, undefined, row.times.length), null);
  }
}
assert.equal(entry('jawol', 1).fare, 19300);
assert.equal(entry('jawol', 0).restFare, 22700);
assert.equal(entry('jawol', 0, '2027-02-01').sample, true);
assert.equal(entry('baengnyeong', 0, '2026-12-02', 1).shipEn, 'Korea Prince');
assert.equal(entry('baengnyeong', 1, '2026-12-02').shipEn, 'Korea Princess');
assert.equal(entry('baengnyeong', 0, '2027-01-20').fare, 66500);
assert.equal(entry('baengnyeong', 0, '2027-01-21').fare, 71700);
assert.equal(entry('baengnyeong', 1, '2027-01-21').shipEn, 'Korea Prince');
assert.equal(entry('baengnyeong', 1, '2027-01-22').shipEn, 'Korea Princess');
assert.equal(entry('yeondo', 0, '2026-04-14').times[1], '14:00');
assert.equal(entry('yeondo', 0, '2026-04-15').times[1], '14:30');
assert.equal(entry('yeondo', 1, '2026-09-14').times[1], '16:50');
assert.equal(entry('yeondo', 1, '2026-09-15').times[1], '16:25');
assert.equal(entry('jangbong', 0).times.at(-1), '20:10');
assert.equal(entry('jangbong', 1).times.at(-1), '19:00');
assert.deepEqual(entry('jeju', 0).times, ['01:00', '08:30', '14:00']);
assert.deepEqual(entry('jeju', 1).times, ['07:20', '13:40', '16:45']);
assert.deepEqual(entry('jeju', 0, '2026-12-05').times, ['01:00', '08:30']);
assert.deepEqual(entry('jeju', 1, '2026-12-06').times, ['13:40', '16:45']);
assert.equal(entry('jeju', 0, '2026-12-07').shipEn, 'Queen Jenuvia');
assert.equal(entry('jeju', 0, '2026-12-14').shipEn, 'Queen Jenuvia II');
assert.equal(entry('jeju', 0, '2026-11-30').shipEn, 'Queen Jenuvia');
assert.equal(entry('jeju', 0, 'invalid'), null);
assert.equal(entry('jeju', 2), null);
assert.equal(entry('jeju', 0, undefined, -1), null);
console.log('Published ferry schedules, directional tariffs and maintenance changes OK');
