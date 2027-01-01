import assert from 'node:assert/strict';
import test from 'node:test';
import { createHampyeongMarketDay, isHampyeongMarketDay, nextHampyeongMarketDay } from '../public/traffic-ext/hampyeong-market-day.js';

const d = value => new Date(value + 'T09:00:00+09:00');

test('Hampyeong five-day market dates are calendar-driven', () => {
  assert.equal(isHampyeongMarketDay(d('2027-01-02')), true);
  assert.equal(isHampyeongMarketDay(d('2027-01-03')), false);
  assert.equal(nextHampyeongMarketDay(d('2027-01-03')).toISOString().slice(0, 10), '2027-01-07');
});

test('temporary-stop choice persists and normal service can be restored', () => {
  const bag = new Map();
  const storage = { getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v), removeItem: k => bag.delete(k) };
  const market = createHampyeongMarketDay({ storage, date: d('2027-01-02') });
  assert.equal(market.notice('문암').active, true);
  assert.equal(market.replacement('문암'), null);
  const selected = market.chooseAlternate();
  assert.equal(selected.alternate, true);
  assert.equal(selected.walkMeters, 320);
  assert.equal(market.replacement('문암').alternateStop, '문암(장날 임시)');
  const restored = createHampyeongMarketDay({ storage, date: d('2027-01-02') });
  assert.equal(restored.state.alternate, true);
  restored.chooseNormal();
  assert.equal(restored.replacement('문암'), null);
  assert.equal(restored.shouldResume(20), true);
});

test('market-day state is inactive off-route and on non-market days', () => {
  const market = createHampyeongMarketDay({ date: d('2027-01-03'), routeId: 'other:1' });
  assert.equal(market.state.active, false);
  assert.equal(market.notice('문암'), null);
  market.setDate(d('2027-01-07'));
  assert.equal(market.state.active, false);
});
