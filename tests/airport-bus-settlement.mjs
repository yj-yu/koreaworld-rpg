import assert from 'node:assert/strict';
import test from 'node:test';
import { createAirportBusSettlement, TRANSFER_WINDOW_MIN, LATE_TRANSFER_WINDOW_MIN, transferWindowMinutes } from '../public/traffic-ext/airport-bus-settlement.js';

const route = { kind: 'airport', name: '공항리무진 1', from: '김해국제공항', to: '동대구', km: 120 };
const fare = n => ({ fare: () => n });

test('charges once, shows balance, and records the real alighting transfer', () => {
  const sv = {}; let now = Date.parse('2027-01-02T05:00:00+09:00');
  const s = createAirportBusSettlement(sv, null, () => now);
  assert.equal(s.board({ route, from: '김해국제공항', to: '동대구', air: fare(11600), at: now }).charged, 11600);
  assert.equal(s.snapshot().balance, 38400);
  assert.equal(s.board({ route, from: '김해국제공항', to: '동대구', at: now }).reason, 'duplicate');
  const exit = s.alight({ to: '동대구', at: now });
  assert.equal(exit.transferExpiresAt, now + TRANSFER_WINDOW_MIN * 60000);
  assert.equal(s.history()[0].transferTo, '동대구');
  assert.equal(s.history()[0].transferWindowMin, TRANSFER_WINDOW_MIN);
  assert.equal(s.history()[0].transferExpiresAt, exit.transferExpiresAt);
  assert.equal(s.snapshot().ledger[0].to, '동대구');
});

test('reboarding inside the window is free and after expiry is charged again', () => {
  const sv = {}; let now = 1000000; const s = createAirportBusSettlement(sv, null, () => now);
  s.board({ route, from: '김해국제공항', to: '동대구', air: fare(7000), at: now }); s.alight({ to: '동대구', at: now });
  now += (TRANSFER_WINDOW_MIN - 1) * 60000;
  const free = s.board({ route, from: '동대구', to: '구미', air: fare(8000), at: now });
  assert.equal(free.transfer, true); assert.equal(free.charged, 0); s.cancel({ at: now });
  now += 2 * 60000;
  const paid = s.board({ route, from: '구미', to: '대구', air: fare(8000), at: now });
  assert.equal(paid.transfer, false); assert.equal(paid.charged, 8000);
});

test('cancellation restores the charged balance and refundLast is time-limited', () => {
  const sv = {}; let now = 2000000; const s = createAirportBusSettlement(sv, null, () => now);
  const before = s.snapshot().balance;
  s.board({ route, from: '김해국제공항', to: '동대구', air: fare(9000), at: now });
  assert.equal(s.cancel({ at: now }).refunded, 9000); assert.equal(s.snapshot().balance, before);
  s.board({ route, from: '김해국제공항', to: '동대구', air: fare(9000), at: now }); s.alight({ to: '동대구', at: now });
  assert.equal(s.refundLast({ at: now + 9 * 60000 }).refunded, 9000); assert.equal(s.snapshot().balance, before);
  assert.equal(s.refundLast({ at: now + 11 * 60000 }).ok, false);
});

test('day and late-night transfer windows are time based and survive reload', () => {
  const day = Date.parse('2027-01-02T12:00:00+09:00');
  const late = Date.parse('2027-01-02T22:00:00+09:00');
  assert.equal(transferWindowMinutes(day), TRANSFER_WINDOW_MIN);
  assert.equal(transferWindowMinutes(late), LATE_TRANSFER_WINDOW_MIN);
  const sv = {}; let now = late; const s = createAirportBusSettlement(sv, null, () => now);
  s.board({ route, from: '김해국제공항', to: '동대구', air: fare(7000), at: now });
  const exit = s.alight({ to: '동대구', at: now });
  assert.equal(exit.transferWindowMin, LATE_TRANSFER_WINDOW_MIN);
  now += (LATE_TRANSFER_WINDOW_MIN - 1) * 60000;
  const restored = createAirportBusSettlement(sv, null, () => now);
  assert.equal(restored.snapshot().transferWindowMin, LATE_TRANSFER_WINDOW_MIN);
  assert.equal(restored.board({ route, from: '동대구', to: '구미', air: fare(8000), at: now }).charged, 0);
});

test('receipt summary exposes totals and refund eligibility without duplicate mutation', () => {
  const sv = {}; let now = Date.parse('2027-01-02T22:00:00+09:00');
  const s = createAirportBusSettlement(sv, null, () => now);
  s.board({ route, from: '김해국제공항', to: '동대구', air: fare(9000), at: now });
  assert.equal(s.snapshot().active.windowMin, 0);
  s.alight({ to: '동대구', at: now });
  let receipt = s.snapshot();
  assert.deepEqual(receipt.summary, { rides: 1, completed: 1, canceled: 0, transfers: 0, charged: 9000, refunded: 0 });
  assert.equal(receipt.canRefund, true);
  assert.equal(receipt.refundUntil, now + 10 * 60000);
  now += 11 * 60000;
  receipt = s.snapshot();
  assert.equal(receipt.canRefund, false);
  assert.equal(s.refundLast({ at: now }).ok, false);
  assert.equal(s.snapshot().summary.refunded, 0);
});

test('full history is a separate immutable view from the wallet preview', () => {
  const sv = {}; let now = 5000000; const s = createAirportBusSettlement(sv, null, () => now);
  s.board({ route, from: '김해국제공항', to: '동대구', air: fare(6000), at: now });
  s.alight({ to: '동대구', at: now });
  const records = s.history();
  records[0].to = '변조';
  assert.equal(s.history()[0].to, '동대구');
  assert.equal(s.snapshot().ledger[0].to, '동대구');
});

test('transfer metadata survives save and remains attached to the original alighting', () => {
  const now = Date.UTC(2027, 0, 2, 18, 0);
  const sv = {};
  const first = createAirportBusSettlement(sv, () => {}, () => now);
  first.board({ route, from: '김해국제공항', to: '동대구', air: fare(9000), at: now });
  first.alight({ to: '동대구', at: now });
  const restored = createAirportBusSettlement(sv, () => {}, () => now + 5 * 60000);
  assert.equal(restored.history()[0].transferTo, '동대구');
  assert.equal(restored.history()[0].transferWindowMin, LATE_TRANSFER_WINDOW_MIN);
  assert.equal(restored.history()[0].transferExpiresAt, now + LATE_TRANSFER_WINDOW_MIN * 60000);
});

test('expired transfer is removed from storage and snapshots cannot mutate history', () => {
  const sv = {}, saves = []; let now = 4000000;
  const s = createAirportBusSettlement(sv, () => saves.push(JSON.parse(JSON.stringify(sv.airportBusSettlement))), () => now);
  s.board({ route, from: '김해국제공항', to: '동대구', air: fare(10000), at: now }); s.alight({ to: '동대구', at: now });
  const view = s.snapshot(); view.ledger[0].to = '변조';
  assert.equal(s.snapshot().ledger[0].to, '동대구');
  now += (TRANSFER_WINDOW_MIN + 1) * 60000;
  assert.equal(s.snapshot().transfer, false); assert.equal(sv.airportBusSettlement.transfer, null); assert.ok(saves.length >= 3);
  const restored = createAirportBusSettlement(sv, null, () => now);
  assert.equal(restored.snapshot().transfer, false);
});

test('save and reload keep an active charge idempotent', () => {
  const sv = {}; const now = 3000000;
  const first = createAirportBusSettlement(sv, null, () => now);
  first.board({ route, from: '김해국제공항', to: '동대구', air: fare(6000), at: now });
  const restored = createAirportBusSettlement(sv, null, () => now);
  assert.equal(restored.snapshot().balance, 44000);
  assert.equal(restored.board({ route, from: '김해국제공항', to: '동대구', at: now }).reason, 'duplicate');
  restored.cancel({ at: now }); assert.equal(restored.snapshot().balance, 50000);
});

console.log('[PASS] airport bus settlement charge, transfer, cancellation, refund, persistence');
