import assert from 'node:assert/strict';
import { createAirportFareLedger, LEDGER_KEY } from '../public/traffic-ext/airport-fare-ledger.js';

const store = new Map();
const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
let clock = Date.parse('2027-01-02T06:30:00+09:00');
const now = () => clock;
const ledger = () => createAirportFareLedger({ storage, now });
const board = (serviceKey, fare, destination = '광주') => {
  const l = ledger(), p = l.begin({ serviceKey, fare, origin: '무안국제공항', destination, at: clock });
  assert.equal(p.ok, true); l.commit(p.id, clock); return p.id;
};

{
  const l = ledger(), p = l.begin({ serviceKey: 'airport:MWX>KWJ', fare: 11_600, destination: '광주', at: clock });
  assert.equal(p.amount, 11_600); l.commit(p.id, clock); l.alight(p.id, clock + 25 * 60_000);
  clock += 40 * 60_000;
  const q = l.begin({ serviceKey: 'airport:MWX>KWJ', fare: 11_600, destination: '광주', at: clock });
  assert.equal(q.amount, 11_600, 'same service reboarding is never a transfer');
  assert.equal(q.transfer, false, 'same service reboarding must not consume a transfer');
  l.abort(q.id);
}
{
  clock = Date.parse('2027-01-02T10:00:00+09:00');
  const first = board('airport:CJU>PUS', 8_000, '부산');
  ledger().alight(first, clock + 10 * 60_000);
  clock += 20 * 60_000;
  const q = ledger().begin({ serviceKey: 'airport:PUS>GMP', fare: 12_000, origin: '김해공항', destination: '김포공항', at: clock });
  assert.equal(q.transfer, true); assert.equal(q.amount, 4_000); assert.equal(q.transferMinutes, 20);
  ledger().commit(q.id, clock);
}
{
  clock = Date.parse('2027-01-02T22:00:00+09:00');
  const id = board('airport:TAE>GUM', 8_000, '구미');
  ledger().alight(id, clock + 1_000);
  clock += 59 * 60_000;
  assert.equal(ledger().transferStatus().valid, true);
  clock += 2 * 60_000;
  assert.equal(ledger().transferStatus().valid, false);
}
{
  const l = ledger(), p = l.begin({ serviceKey: 'airport:RSU>KWJ', fare: 5_000, destination: '광주', at: clock });
  l.commit(p.id, clock);
  const r = l.cancel(p.id, clock + 1_000);
  assert.equal(r.refund, 5_000); assert.equal(l.cancel(p.id).ok, false);
  assert.equal(l.history().at(-1).type, 'refund');
}
{
  const l = ledger(), p = l.begin({ serviceKey: 'airport:KPO>TAE', fare: 7_000, destination: '대구', at: clock });
  const d = l.begin({ serviceKey: 'airport:KPO>TAE', fare: 7_000, destination: '대구', at: clock });
  assert.equal(d.duplicate, true); assert.equal(d.amount, 0);
  assert.equal(d.id, p.id, 'duplicate tap must reuse the pending ledger id');
  l.abort(p.id);
}
// A committed ride survives a fresh ledger instance and keeps the refund amount exact.
{
  const before = ledger().history().length;
  const p = ledger().begin({ serviceKey: 'airport:KWJ>CJU', fare: 9_000, destination: '제주', at: clock });
  ledger().commit(p.id, clock);
  const restored = ledger();
  assert.equal(restored.snapshot().history.length, before + 1);
  const refund = restored.cancel(p.id, clock + 1_000);
  assert.equal(refund.refund, 9_000);
  assert.equal(restored.cancel(p.id).ok, false);
}
assert.equal(JSON.parse(storage.getItem(LEDGER_KEY)).version, 1);
console.log('airport-fare-ledger: ok');
