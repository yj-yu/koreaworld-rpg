import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 100;
const notices = [];
const R = createCoachRecovery({ now: () => clock, toast: message => notices.push(message) });
const stop = { id: 'cheongju-airport-bay' };
const failed = { id: 'bus-1', krt: 'airport-1' };
const spare = { id: 'bus-2', krt: 'airport-2', showName: '공항버스 대체편' };

R.rememberTrip({ origin: '청주공항', destination: '김해공항', serviceId: 'airport-1', stopId: stop.id });
R.setItinerary({
  origin: '청주공항', destination: '부산',
  legs: [
    { from: '청주공항', to: '김해공항', serviceId: 'airport-1', departAt: 100, arriveAt: 200 },
    { from: '김해공항', to: '부산', serviceId: 'coach-2', departAt: 205, arriveAt: 260 }
  ]
});
assert.equal(R.currentLeg().to, '김해공항');
const result = R.markDepartureFailed({
  bus: failed, stop, destination: '김해공항',
  alternatives: [failed, spare]
});
assert.equal(result.next, spare);
assert.equal(R.isQuarantined(100, stop, failed), true);
assert.equal(R.isQuarantined(100, stop, spare), false);
assert.equal(R.rankAlternatives([{ id: 'late', departAt: 500 }, spare], { stop, destination: '김해공항' })[0], spare);
assert.match(notices.at(-1), /대체편/);

clock = 190;
assert.equal(R.isQuarantined(clock, stop, failed), false, 'quarantine expires without blocking future departures');
R.beginTransfer({ connectionId: 'cj-gim-transfer', fromStop: '청주공항', toStop: '김해공항 환승장', departAt: 200, destination: '부산' });
clock = 201;
const missed = R.checkTransfer();
assert.equal(missed.transfer.status, 'missed');
const rebooked = R.markTransferFailed({ alternatives: [{ id: 'late', departAt: 300 }, { id: 'next', krt: 'next-coach', departAt: 210 }] });
assert.equal(rebooked.transfer.status, 'rebooked');
assert.equal(rebooked.next.krt, 'next-coach');
const saved = R.snapshot();
const restored = createCoachRecovery({ now: () => 201 });
assert.equal(restored.restore(saved), true);
assert.equal(restored.state.transfer.status, 'rebooked');
assert.equal(restored.state.active.destination, '김해공항');
assert.equal(restored.restore('{bad json'), false);

R.completeLeg({ serviceId: 'airport-1', at: 202 });
assert.equal(R.currentLeg().serviceId, 'coach-2');
assert.equal(R.state.transfer, null);
console.log('coach departure, transfer and restore recovery ok');
