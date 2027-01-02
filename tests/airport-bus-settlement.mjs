import assert from 'node:assert/strict';
import { createAirportBusSettlement, quoteAirportBus, transferWindow } from '../public/traffic-ext/airport-bus-settlement.js';

const store = new Map();
const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
let clock = Date.UTC(2027, 0, 2, 12, 0), now = () => clock;
const s = createAirportBusSettlement({ store: storage, now });
const id = 'kw10-first';
let p = s.begin({ attemptId: id, fare: 12_000, routeId: 'CJJ>JEJ', vehicleNo: '600', at: clock });
assert.equal(p.net, 12_000); assert.equal(s.commit(p.id, p.net).charged, 12_000);
assert.equal(s.begin({ attemptId: id, fare: 12_000, routeId: 'CJJ>JEJ', vehicleNo: '600', at: clock }).reused, true, 'late tap cannot charge twice');
assert.equal(s.alight(p.id, '제주공항', clock + 40 * 60_000).status, 'alighted');

let q = s.quote({ fare: 15_000, routeId: 'JEJ>USN', vehicleNo: '500', at: clock + 40 * 60_000 });
assert.equal(q.transfer, true); assert.equal(q.net, 3_000); assert.equal(q.transfers, 1);
assert.equal(s.begin({ attemptId: 'kw10-second', fare: 15_000, routeId: 'JEJ>USN', vehicleNo: '500', at: clock + 40 * 60_000 }).net, 3_000);
assert.equal(s.history(4).some(e => e.type === 'alight'), true);

clock += 70 * 60_000;
q = s.quote({ fare: 15_000, routeId: 'USN>TAE', vehicleNo: '500', at: clock });
assert.equal(q.transfer, false, 'day transfer expires after 30 minutes');
const night = Date.UTC(2027, 0, 2, 22, 0);
assert.equal(transferWindow(night), 60 * 60_000, 'night window is 60 minutes');
assert.equal(quoteAirport({ fare: 10_000, routeId: 'A>B', previous: { status:'alighted', at: night - 50*60_000, routeId:'X>Y', paid: 4_000, transfers: 0 }, at: night }).net, 6_000);

const c = s.begin({ attemptId: 'kw10-cancel', fare: 9_000, routeId: 'A>B', vehicleNo: '1', at: clock });
assert.equal(s.cancel(c.id).refund, 0, 'unpaid attempt has no refund');
const r = s.begin({ attemptId: 'kw10-refund', fare: 9_000, routeId: 'A>B', vehicleNo: '1', at: clock });
s.commit(r.id, 9_000); assert.equal(s.cancel(r.id).refund, 9_000, 'immediate cancellation refunds one charge');
assert.equal(s.cancel(r.id).reused, true, 'refund is idempotent');
console.log('PASS airport-bus-settlement');
