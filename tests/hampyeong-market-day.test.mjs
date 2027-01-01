import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HAMPYEONG_MARKET_DAYS,
  createHampyeongMarketService,
  isHampyeongMarketDay
} from '../public/traffic-ext/hampyeong-market-day.js';

function route() {
  return {
    id: 'hampyeong:49',
    stops: [
      { name: '함평터미널', x: 0, z: 0, tx: 1, tz: 0 },
      { name: '함평시장', x: 120, z: 0, tx: 1, tz: 0 },
      { name: '문암', x: 300, z: 0, tx: 1, tz: 0 }
    ]
  };
}

test('Hampyeong market calendar identifies every five-day market date', () => {
  assert.deepEqual(HAMPYEONG_MARKET_DAYS, [2, 7, 12, 17, 22, 27]);
  assert.equal(isHampyeongMarketDay('2027-01-02T00:00:00+09:00'), true);
  assert.equal(isHampyeongMarketDay('2027-01-03T00:00:00+09:00'), false);
});

test('market day replaces the market stop with a walkable temporary bay', () => {
  const service = createHampyeongMarketService({ lastBusMinute: 1330 });
  const r = route();
  service.sync({ date: '2027-01-02T09:00:00+09:00', minute: 540 });
  service.decorate(r, { date: '2027-01-02T09:00:00+09:00', minute: 540 });
  assert.equal(r.stops[1].marketTemporary, true);
  assert.equal(r.stops[1].marketOriginalName, '함평시장');
  const plan = r.marketDay;
  assert.equal(plan.closed[0].stop.name, '함평시장');
  assert.equal(plan.alternates[0].temporary.name, '함평시장 임시정류장');
  assert.ok(plan.walk[0].distance > 0);
  assert.ok(plan.walk[0].minutes >= 1);
  assert.equal(plan.lastBus.connects, true);
});

test('normal route is restored after the market window without changing stop identity', () => {
  const service = createHampyeongMarketService();
  const r = route();
  const original = r.stops.map(s => ({ ...s }));
  service.decorate(r, { date: '2027-01-02T09:00:00+09:00' });
  service.restore(r);
  assert.deepEqual(r.stops, original);
  assert.equal(r.marketDay, undefined);
  service.decorate(r, { date: '2027-01-03T09:00:00+09:00' });
  assert.equal(r.stops[1].marketTemporary, undefined);
});

test('last-bus transfer leaves a clear failure result after the walk time', () => {
  const service = createHampyeongMarketService({ lastBusMinute: 1330, transferMinutes: 8 });
  assert.deepEqual(service.connectLastBus(1320), {
    arrivalMinute: 1320,
    lastBusMinute: 1330,
    transferMinutes: 8,
    walkMinutes: 8,
    waitMinutes: 10,
    connects: true,
    reason: 'temporary-stop-before-last-bus'
  });
  assert.equal(service.connectLastBus(1325).connects, false);
});

test('save and restore keeps the market state and repeated decoration is idempotent', () => {
  const first = createHampyeongMarketService();
  const r = route();
  first.sync({ date: '2027-01-02T09:00:00+09:00', minute: 540 });
  first.decorate(r, { date: first.state.date, minute: first.state.minute });
  const saved = first.save();

  const second = createHampyeongMarketService();
  const restored = second.load(saved);
  assert.equal(restored.active, true);
  second.decorate(r, { date: restored.date, minute: restored.minute });
  const once = r.stops.map(s => s.name);
  second.decorate(r, { date: restored.date, minute: restored.minute });
  assert.deepEqual(r.stops.map(s => s.name), once);
});
