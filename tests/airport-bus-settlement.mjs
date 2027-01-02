import assert from 'node:assert/strict';
import test from 'node:test';
import { createAirportBusSettlement, TRANSFER_WINDOW_MIN, NIGHT_TRANSFER_WINDOW_MIN } from '../public/traffic-ext/airport-bus-settlement.js';

const route = { kind: 'airport', name: '공항리무진 1', from: '김해국제공항', to: '동대구', km: 120 };

test('airport boarding charges once and alighting publishes a transfer window', () => {
  const sv = {}, saved = [];
  let now = Date.parse('2027-01-02T05:00:00+09:00');
  const s = createAirportBusSettlement(sv, () => saved.push(sv.airportBusSettlement), () => now);
  const first = s.board({ route, from: '김해국제공항', to: '동대구', air: { fare: () => 11600 } });
  assert.equal(first.charged, 11600);
  assert.equal(s.snapshot().balance, 38400);
  assert.equal(s.board({ route, from: '김해국제공항', to: '동대구' }).reason, 'duplicate');
  const exit = s.alight({ to: '동대구', at: now, hour: 12 });
  assert.equal(exit.transferExpiresAt, now + TRANSFER_WINDOW_MIN * 60000);
  assert.equal(s.snapshot().ledger[0].status, 'completed');
  assert.ok(saved.length >= 2);
});

test('reboarding inside the window is free and outside it is charged', () => {
  const sv = {};
  let now = 1000000;
  const s = createAirportBusSettlement(sv, null, () => now);
  s.board({ route, from: '김해국제공항', to: '동대구', air: { fare: () => 7000 }, at: now });
  s.alight({ to: '동대구', at: now });
  now += (TRANSFER_WINDOW_MIN - 1) * 60000;
  const free = s.board({ route, from: '동대구', to: '구미', air: { fare: () => 8000 }, at: now });
  assert.equal(free.transfer, true);
  assert.equal(free.charged, 0);
  s.cancel({ at: now });
  now += 2 * 60000;
  const paid = s.board({ route, from: '구미', to: '대구', air: { fare: () => 8000 }, at: now });
  assert.equal(paid.transfer, false);
  assert.equal(paid.charged, 8000);
});

test('cancel returns an uncompleted fare and refundLast returns a recent completed ride', () => {
  const sv = {};
  let now = 2000000;
  const s = createAirportBusSettlement(sv, null, () => now);
  const before = s.snapshot().balance;
  s.board({ route, from: '김해국제공항', to: '동대구', air: { fare: () => 9000 }, at: now });
  assert.equal(s.cancel({ at: now }).refunded, 9000);
  assert.equal(s.snapshot().balance, before);
  s.board({ route, from: '김해국제공항', to: '동대구', air: { fare: () => 9000 }, at: now });
  s.alight({ to: '동대구', at: now });
  assert.equal(s.refundLast({ at: now + 9 * 60000 }).refunded, 9000);
  assert.equal(s.snapshot().balance, before);
  assert.equal(s.refundLast({ at: now + 11 * 60000 }).ok, false);
});

test('snapshot exposes transfer expiry and immutable fare history for the records screen', () => {
  const sv = {};
  let now = 4000000;
  const s = createAirportBusSettlement(sv, null, () => now);
  s.board({ route, from: '김해국제공항', to: '동대구', air: { fare: () => 10000 }, at: now });
  const active = s.snapshot();
  assert.equal(active.active.route, '공항리무진 1');
  assert.equal(active.active.from, '김해국제공항');
  assert.equal(active.active.to, '동대구');
  assert.equal(active.ledger.length, 0);
  s.alight({ to: '동대구', at: now });
  const completed = s.snapshot();
  assert.equal(completed.transfer, true);
  assert.equal(completed.transferTo, '동대구');
  assert.equal(completed.transferExpiresAt, now + TRANSFER_WINDOW_MIN * 60000);
  assert.equal(completed.ledger[0].status, 'completed');
  completed.ledger[0].to = '변조';
  assert.equal(s.snapshot().ledger[0].to, '동대구');
  now += (TRANSFER_WINDOW_MIN + 1) * 60000;
  assert.equal(s.snapshot().transfer, false);
  assert.equal(s.snapshot().transferExpiresAt, null);
});

test('saved settlement restores active ride, ledger, and balance without a second charge', () => {
  const sv = {}, now = 3000000;
  const first = createAirportBusSettlement(sv, null, () => now);
  first.board({ route, from: '김해국제공항', to: '동대구', air: { fare: () => 6000 }, at: now });
  const restored = createAirportBusSettlement(sv, null, () => now);
  assert.equal(restored.snapshot().balance, 44000);
  assert.equal(restored.board({ route, from: '김해국제공항', to: '동대구' }).reason, 'duplicate');
  restored.cancel({ at: now });
  assert.equal(restored.snapshot().balance, 50000);
});


test('airport transfer window follows the game hour and persists its expiry', () => {
  const sv = {};
  let now = 12000000;
  const s = createAirportBusSettlement(sv, null, () => now);
  s.board({ route, from: route.from, to: route.to, air: { fare: () => 9000 }, at: now });
  const day = s.alight({ to: route.to, at: now, hour: 12 });
  assert.equal(day.transferExpiresAt, now + TRANSFER_WINDOW_MIN * 60000);
  now += (TRANSFER_WINDOW_MIN + 1) * 60000;
  assert.equal(s.board({ route, from: route.to, to: '구미', air: { fare: () => 8000 }, at: now }).charged, 8000);
  s.cancel({ at: now });
  now += 1000;
  s.board({ route, from: route.to, to: '구미', air: { fare: () => 8000 }, at: now });
  const night = s.alight({ to: '대구', at: now, hour: 22 });
  assert.equal(night.transferExpiresAt, now + NIGHT_TRANSFER_WINDOW_MIN * 60000);
  assert.equal(s.snapshot().ledger[0].transferMinutes, NIGHT_TRANSFER_WINDOW_MIN);
});

console.log('[PASS] airport bus settlement charge, transfer, cancellation, refund, persistence');


test('wallet adapter uses the real quest balance and never double-charges a restored ride', async () => {
  const sv = {}, now = 5000000;
  let won = 20000, charges = 0;
  const wallet = {
    async balance() { return won; },
    async charge(n) { charges++; if (won < n) return false; won -= n; },
    async refund(n) { won += n; },
  };
  const s = createAirportBusSettlement(sv, null, () => now).bindWallet(wallet);
  const first = await s.boardWallet({ route, from: route.from, to: route.to, air: { fare: () => 11600 }, at: now });
  assert.equal(first.charged, 11600);
  assert.equal(won, 8400);
  assert.equal(charges, 1);
  const restored = createAirportBusSettlement(sv, null, () => now).bindWallet(wallet);
  assert.equal((await restored.boardWallet({ route, from: route.from, to: route.to, air: { fare: () => 11600 }, at: now })).reason, 'duplicate');
  assert.equal(charges, 1);
  await restored.cancelWallet({ at: now });
  assert.equal(won, 20000);
});

test('wallet adapter refuses an airport fare without mutating the wallet', async () => {
  const sv = {}, now = 6000000;
  let won = 1000, charges = 0;
  const s = createAirportBusSettlement(sv, null, () => now).bindWallet({
    async balance() { return won; },
    async charge(n) { charges++; won -= n; },
    async refund(n) { won += n; },
  });
  const result = await s.boardWallet({ route, from: route.from, to: route.to, air: { fare: () => 11600 }, at: now });
  assert.equal(result.reason, 'insufficient');
  assert.equal(charges, 0);
  assert.equal(won, 1000);
});


test('completed receipt keeps alighting and transfer-expiry metadata after reload', () => {
  const sv = {};
  const boardAt = Date.parse('2027-01-02T12:00:00+09:00');
  const alightAt = boardAt + 18 * 60000;
  const first = createAirportBusSettlement(sv, null, () => alightAt);
  first.board({ route, from: route.from, to: route.to, air: { fare: () => 11600 }, at: boardAt });
  first.alight({ to: '동대구역', at: alightAt, hour: 12 });
  const row = first.snapshot().ledger[0];
  assert.equal(row.alightAt, alightAt);
  assert.equal(row.transferTo, '동대구역');
  assert.equal(row.transferExpiresAt, alightAt + TRANSFER_WINDOW_MIN * 60000);
  const restored = createAirportBusSettlement(sv, null, () => alightAt);
  assert.deepEqual(restored.snapshot().ledger[0], row);
});

test('cancel receipt records a terminal event without leaving a transfer window', () => {
  const sv = {}, at = 7000000;
  const s = createAirportBusSettlement(sv, null, () => at);
  s.board({ route, from: route.from, to: route.to, air: { fare: () => 8000 }, at });
  s.cancel({ at: at + 1000 });
  const row = s.snapshot().ledger[0];
  assert.equal(row.status, 'canceled');
  assert.equal(row.canceledAt, at + 1000);
  assert.equal(row.transferExpiresAt, null);
  assert.equal(s.snapshot().transfer, false);
});

test('refreshWallet replaces a stale local balance before the phone home screen renders', async () => {
  const sv = { airportBusSettlement: { version: 1, balance: 50000, ledger: [], transfer: null, active: null } };
  let won = 32100;
  const s = createAirportBusSettlement(sv, null, () => 8000000).bindWallet({
    async balance() { return won; },
    async charge(n) { won -= n; },
    async refund(n) { won += n; },
  });
  assert.equal(await s.refreshWallet(), 32100);
  assert.equal(s.snapshot().balance, 32100);
});

test('snapshot exposes a bounded transfer countdown and clears it after expiry', () => {
  const sv = {};
  let now = 9000000;
  const s = createAirportBusSettlement(sv, null, () => now);
  s.board({ route, from: route.from, to: route.to, air: { fare: () => 9000 }, at: now });
  s.alight({ to: route.to, at: now, hour: 22 });
  now += 31 * 60000;
  assert.equal(s.snapshot().transferRemainingMin, 29);
  now += 30 * 60000;
  assert.equal(s.snapshot().transferRemainingMin, 0);
  assert.equal(s.snapshot().transfer, false);
});

test('zero-fare transfer cancellation leaves the real wallet untouched', async () => {
  const sv = {}, now = 10000000;
  let won = 22000, refunds = 0;
  const wallet = {
    async balance() { return won; },
    async charge(n) { won -= n; },
    async refund(n) { refunds++; won += n; },
  };
  const s = createAirportBusSettlement(sv, null, () => now).bindWallet(wallet);
  await s.boardWallet({ route, from: route.from, to: route.to, air: { fare: () => 9000 }, at: now });
  s.alight({ to: route.to, at: now });
  const free = await s.boardWallet({ route, from: route.to, to: '구미', air: { fare: () => 8000 }, at: now + 1000 });
  assert.equal(free.charged, 0);
  await s.cancelWallet({ at: now + 2000 });
  assert.equal(won, 13000);
  assert.equal(refunds, 0);
});

test('wallet refund failure keeps the active ride retryable and prevents a phantom receipt', async () => {
  const sv = {}, now = 11000000;
  let won = 20000, failRefund = true;
  const wallet = {
    async balance() { return won; },
    async charge(n) { won -= n; },
    async refund(n) { if (failRefund) return false; won += n; },
  };
  const s = createAirportBusSettlement(sv, null, () => now).bindWallet(wallet);
  await s.boardWallet({ route, from: route.from, to: route.to, air: { fare: () => 7000 }, at: now });
  const failed = await s.cancelWallet({ at: now + 1000 });
  assert.equal(failed.reason, 'refund-failed');
  assert.equal(s.snapshot().active.charged, 7000);
  assert.equal(s.snapshot().ledger.length, 0);
  failRefund = false;
  const retried = await s.cancelWallet({ at: now + 2000 });
  assert.equal(retried.refunded, 7000);
  assert.equal(won, 20000);
  assert.equal(s.snapshot().active, null);
  assert.equal(s.snapshot().ledger[0].status, 'canceled');
});

test('receipt dispute refunds only the charged-minus-expected difference and is idempotent', () => {
  const sv = {}, at = 12000000;
  const s = createAirportBusSettlement(sv, null, () => at);
  s.board({ route, from: route.from, to: route.to, air: { fare: () => 11600 }, at });
  s.alight({ to: route.to, at, hour: 12 });
  const first = s.disputeLast({ expectedFare: 10000, reason: 'wrong segment' });
  assert.equal(first.refunded, 1600);
  assert.equal(s.snapshot().balance, 50000 - 11600 + 1600);
  assert.equal(s.snapshot().ledger[0].status, 'adjusted');
  assert.equal(s.snapshot().ledger[0].disputeExpectedFare, 10000);
  assert.equal(s.disputeLast({ expectedFare: 10000, at }).ok, false);
});

test('receipt dispute keeps the transfer window while settling the wallet difference', async () => {
  const sv = {}, at = 13000000;
  let won = 20000;
  const s = createAirportBusSettlement(sv, null, () => at).bindWallet({
    async balance() { return won; },
    async charge(n) { won -= n; },
    async refund(n) { won += n; },
  });
  await s.boardWallet({ route, from: route.from, to: route.to, air: { fare: () => 9000 }, at });
  s.alight({ to: route.to, at, hour: 12 });
  const r = await s.disputeLastWallet({ expectedFare: 7000, at: at + 1000 });
  assert.equal(r.refunded, 2000);
  assert.equal(won, 13000);
  assert.equal(s.snapshot().transfer, true);
  assert.equal(s.snapshot().ledger[0].status, 'adjusted');
});

test('failed receipt dispute is retryable without changing the receipt', async () => {
  const sv = {}, at = 14000000;
  let won = 20000, fail = true;
  const s = createAirportBusSettlement(sv, null, () => at).bindWallet({
    async balance() { return won; },
    async charge(n) { won -= n; },
    async refund() { return !fail; },
  });
  await s.boardWallet({ route, from: route.from, to: route.to, air: { fare: () => 9000 }, at });
  s.alight({ to: route.to, at });
  const bad = await s.disputeLastWallet({ expectedFare: 7000, at: at + 1000 });
  assert.equal(bad.reason, 'refund-failed');
  assert.equal(s.snapshot().ledger[0].status, 'completed');
  fail = false;
  const good = await s.disputeLastWallet({ expectedFare: 7000, at: at + 2000 });
  assert.equal(good.refunded, 2000);
  assert.equal(s.snapshot().ledger[0].status, 'adjusted');
});

test('receipt dispute expires and does not mutate the balance', () => {
  const sv = {}, at = 15000000;
  const s = createAirportBusSettlement(sv, null, () => at);
  s.board({ route, from: route.from, to: route.to, air: { fare: () => 9000 }, at });
  s.alight({ to: route.to, at });
  const before = s.snapshot().balance;
  const r = s.disputeLast({ expectedFare: 7000, at: at + 31 * 60000 });
  assert.equal(r.reason, 'dispute-expired');
  assert.equal(s.snapshot().balance, before);
});
