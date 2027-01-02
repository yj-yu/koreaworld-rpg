import assert from 'node:assert/strict';
import { createAirportBusLedger, transferWindow } from '../public/traffic-ext/airport-bus-settlement.js';

const storage = (() => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; })();
let clock = 1000;
const ledger = () => createAirportBusLedger({ storage, now: () => clock });

// One boarding callback may arrive twice while the door animation is settling.
{
  const l = ledger();
  const first = l.board({ key: 'spawn-7:PUS>동대구', route: 'airport:pus-동대구', no: '공항버스', origin: '김해국제공항', destination: '동대구', fare: 11600 });
  const again = l.board({ key: 'spawn-7:PUS>동대구', destination: '동대구', fare: 11600 });
  assert.equal(first.ok, true); assert.equal(again.duplicate, true); assert.equal(l.history().length, 1);
  assert.equal(l.alight(first.row.key, { stop: '동대구복합환승센터', balance: 88400 }).row.balance, 88400);
  assert.equal(l.cancel(first.row.key).ok, false, 'a completed leg cannot be refunded twice');
}

// A failed/aborted airport leg is refund-eligible once, and remains visible.
{
  clock += 10; const l = ledger();
  const row = l.board({ key: 'spawn-8:CJJ>세종', origin: '청주공항', destination: '세종', fare: 5000 }).row;
  const refund = l.cancel(row.key, { reason: 'boarding-cancelled', balance: 95000 });
  assert.deepEqual([refund.ok, refund.refund, refund.row.status], [true, 5000, 'cancelled']);
  assert.equal(l.cancel(row.key).ok, false);
}

// Reloading the ledger preserves the receipt and its transfer metadata.
{
  const l = ledger();
  l.board({ key: 'spawn-9:TAE>구미', origin: '대구공항', destination: '구미', fare: 8000, transfer: { eligible: false, reason: 'airport-coach' } });
  const restored = ledger().find('spawn-9:TAE>구미');
  assert.equal(restored.transfer.reason, 'airport-coach');
  assert.equal(ledger().history(1)[0].destination, '구미');
}

// The alighting record carries the same day/night transfer clock used by
// the live interaction layer, and it survives a fresh ledger instance.
{
  clock = new Date('2027-01-02T13:00:00').getTime();
  const w = transferWindow({ at: clock, lastAlightedAt: clock, localMinutes: 30, nightMinutes: 60 });
  assert.deepEqual([w.eligible, w.night, w.minutes], [true, false, 30]);
  const l = ledger();
  const row = l.board({ key: 'spawn-10:KWJ>광주', origin: '광주공항', destination: '광주', fare: 6500 }).row;
  const done = l.alight(row.key, { stop: '광주종합버스터미널', balance: 93500, transfer: w });
  assert.equal(done.row.transfer.minutes, 30);
  assert.equal(ledger().summary().balance, 93500);
}

// A duplicate board callback after a completed ride never creates a second
// receipt, while a separate vehicle key is a legitimate re-boarding.
{
  const l = ledger();
  const first = l.board({ key: 'spawn-11:RSU>여수', origin: '여수공항', destination: '여수', fare: 5000 });
  assert.equal(l.board({ key: first.row.key, destination: '여수', fare: 5000 }).duplicate, true);
  const second = l.board({ key: 'spawn-12:RSU>여수', origin: '여수공항', destination: '여수', fare: 5000 });
  assert.equal(second.ok, true);
  assert.equal(l.history().filter(r => r.destination === '여수').length, 2);
}

console.log('[PASS] airport bus settlement: idempotent boarding, one-time refund, alighting receipt and restore');
