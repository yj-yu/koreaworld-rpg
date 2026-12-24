// The traffic asks for the day type and the calendar rules every frame, so they are kept for one Korean day (nightlife.js perDay).
// Two years in steps of about three hours, and the milliseconds around the turn of a day: the kept answer is the freshly computed one.
import assert from 'node:assert/strict';
import { perDay, weekday } from '../public/traffic-ext/nightlife.js';
import { busYearEnd, planDay, summerRoads, SUMMER_ROADS } from '../public/traffic-ext/regional.js';
import { lifeWeekday, summerPeak } from '../public/lib/kr-holidays.js';

const H = 36e5, realNow = Date.now;
let now = 0, calls = 0;
Date.now = () => now;
globalThis.__game = { weather: { liveData: { planDay: '2026-12-31' } } };
const check = () => {
  assert.equal(weekday(), lifeWeekday(now));
  assert.equal(summerRoads(), summerPeak(now) ? SUMMER_ROADS : 1);
  assert.equal(planDay(), new Date(now + 9 * H).toISOString().slice(0, 10) === '2026-12-31');
  assert.equal(busYearEnd(), busYearEnd(now), 'asked twice');
};
for (now = Date.UTC(2026, 0, 1); now < Date.UTC(2028, 0, 1); now += 3.17 * H) check();
for (const day of [Date.UTC(2026, 11, 30, 15), Date.UTC(2026, 11, 31, 15), Date.UTC(2026, 6, 24, 15)]) for (const d of [-1, 0, 1]) { now = day + d; check(); }
// The year-end late buses belong to the evening before until 02:00: 31 December 2026 is a Thursday, 1 January a holiday.
now = Date.UTC(2026, 11, 31, 16, 59); assert.equal(busYearEnd(), true, '1 January 01:59');
now = Date.UTC(2026, 11, 31, 17); assert.equal(busYearEnd(), false, '1 January 02:00');
const once = perDay(() => ++calls);
for (now = Date.UTC(2026, 5, 1, 15); now < Date.UTC(2026, 5, 3, 15); now += 6e5) once();
assert.equal(calls, 2, 'one answer a day');
globalThis.__game.weekday = 6; assert.equal(weekday(), 6, 'a pinned weekday is asked every time');
Date.now = realNow;
console.log('[PASS] traffic-calendar: kept answers equal fresh ones over two years');
