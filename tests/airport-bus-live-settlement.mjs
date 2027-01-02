import assert from 'node:assert/strict';
import test from 'node:test';
import { createAirportBusSettlement, transferWindowMinutes } from '../public/traffic-ext/airport-bus-settlement.js';

const airport = { kind: 'airport', no: '공항리무진 1', from: '김해국제공항', to: '동대구', km: 120 };
const fare = value => ({ fare: () => value });

test('live airport coach journey settles one tap, alights into a receipt, and restores', () => {
  const storage = {};
  let now = Date.parse('2027-01-02T12:00:00+09:00');
  const save = () => storage.saved = JSON.parse(JSON.stringify(storage.airportBusSettlement));
  const first = createAirportBusSettlement(storage, save, () => now);
  const paid = first.board({ route: airport, from: airport.from, to: airport.to, air: fare(11_600), at: now });
  assert.deepEqual({ charged: paid.charged, balance: first.snapshot().balance }, { charged: 11_600, balance: 38_400 });
  assert.equal(first.board({ route: airport, from: airport.from, to: airport.to, air: fare(11_600), at: now }).reason, 'duplicate');
  const exit = first.alight({ to: airport.to, at: now });
  assert.equal(exit.charged, 11_600);
  assert.equal(first.snapshot().ledger[0].to, airport.to);
  assert.deepEqual({
    transferTo: first.snapshot().ledger[0].transferTo,
    transferWindowMin: first.snapshot().ledger[0].transferWindowMin,
    transferExpiresAt: first.snapshot().ledger[0].transferExpiresAt,
  }, { transferTo: airport.to, transferWindowMin: 90, transferExpiresAt: now + 90 * 60_000 });

  const restored = createAirportBusSettlement(storage, save, () => now);
  const transfer = restored.board({ route: { ...airport, from: airport.to, to: '구미', km: 45 }, from: airport.to, to: '구미', air: fare(7_000), at: now + 1 });
  assert.equal(transfer.charged, 0);
  assert.equal(transfer.transfer, true);
  assert.equal(restored.snapshot().balance, 38_400);
  assert.equal(restored.snapshot().ledger.length, 1);
});

test('late-night transfer window is fixed on the transfer record', () => {
  const storage = {};
  const late = Date.parse('2027-01-02T22:00:00+09:00');
  const s = createAirportBusSettlement(storage, null, () => late);
  s.board({ route: airport, from: airport.from, to: airport.to, air: fare(8_000), at: late });
  const out = s.alight({ to: airport.to, at: late });
  assert.equal(out.transferExpiresAt, late + transferWindowMinutes(late) * 60_000);
  assert.equal(s.snapshot().transferRemainingMin, transferWindowMinutes(late));
});

console.log('[PASS] live airport bus settlement journey, reload and late transfer');
