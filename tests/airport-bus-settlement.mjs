import assert from 'node:assert/strict';
import { createAirportBusLedger } from './airport-bus-settlement.js';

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

console.log('[PASS] airport bus settlement: idempotent boarding, one-time refund, alighting receipt and restore');
