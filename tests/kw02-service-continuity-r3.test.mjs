import assert from 'node:assert/strict';
import test from 'node:test';
import { createHampyeongMarketDay, nextMarketDate } from '../public/traffic-ext/hampyeong-market-day.js';

test('nextMarketDate advances to the next real Hampyeong market date', () => {
  assert.equal(nextMarketDate(new Date('2027-01-12T21:40:00+09:00')), '2027-01-17');
  assert.equal(nextMarketDate(new Date('2027-01-27T21:40:00+09:00')), '2027-02-02');
});

test('selected replacement has a resumable walking phase', () => {
  const service = createHampyeongMarketDay({
    day: 12,
    minute: 360,
    calendarDate: '2027-01-12',
    layout: { closure: { start: 300, end: 900 } }
  });
  assert.equal(service.beginWalk('hampyeong-market-east', { minute: 360 }).remainingMinutes, 3);
  service.tick({ day: 12, minute: 362, calendarDate: '2027-01-12' });
  assert.equal(service.state.walk.remainingMinutes, 1);
  const saved = service.save();
  const resumed = createHampyeongMarketDay({ day: 12, minute: 362, calendarDate: '2027-01-12' });
  assert.equal(resumed.restore(saved), true);
  assert.equal(resumed.state.walk.remainingMinutes, 1);
  resumed.tick({ day: 12, minute: 363, calendarDate: '2027-01-12' });
  assert.equal(resumed.state.walk.complete, true);
});

test('missed last bus exposes the next market date and closure still normalizes route', () => {
  const service = createHampyeongMarketDay({
    day: 12,
    minute: 1288,
    calendarDate: '2027-01-12',
    layout: { closure: { start: 300, end: 1290 } }
  });
  service.selectReplacement('hampyeong-market-east');
  const decision = service.boardingDecision({ arrivalMinute: 1288 });
  assert.equal(decision.connected, false);
  assert.equal(decision.nextMarketDate, '2027-01-17');
  service.tick({ day: 12, minute: 1290, calendarDate: '2027-01-12' });
  assert.equal(service.state.phase, 'normal');
  assert.equal(service.state.walk, null);
});
