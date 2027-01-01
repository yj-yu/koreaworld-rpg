import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 10_000;
const store = new Map();
const make = () => createCoachRecovery({
  now: () => clock,
  read: key => store.get(key),
  write: (key, value) => store.set(key, value),
  remove: key => store.delete(key),
  ttl: 900,
});

const recovery = make();
assert.equal(recovery.select({
  origin: '청주공항',
  target: '김해공항',
  point: { x: 1, z: 2 },
  serviceKey: 'airport:CJJ',
}), true);

recovery.rebook([{ bus: 'CJJ-MISSED', target: '김해공항', min: 1 }], { stop: '청주공항', clock });
assert.equal(recovery.selection.replacement, 'CJJ-MISSED');
recovery.beginTransfer({
  connectionId: 'CJJ-KHE-01',
  fromStop: '청주공항',
  toStop: '청주공항',
  departAt: 9_900,
  target: '김해공항',
});

clock = 10_001;
const failed = recovery.checkTransfer(clock, [
  { bus: 'CJJ-MISSED', target: '김해공항', min: 1 },
  { bus: 'CJJ-NEXT', target: '김해공항', min: 4 },
  { bus: 'CJJ-WRONG', target: '대전', min: 0 },
]);
assert.equal(failed.transfer.status, 'rebooked');
assert.equal(failed.choice.bus, 'CJJ-NEXT');
assert.equal(recovery.blocked('CJJ-MISSED', '청주공항'), true);
assert.deepEqual(recovery.transferOptions([
  { bus: 'CJJ-MISSED', target: '김해공항', min: 0 },
  { bus: 'CJJ-NEXT', target: '김해공항', min: 4 },
  { bus: 'CJJ-WRONG', target: '대전', min: 0 },
], { stop: '청주공항', target: '김해공항', clock }).map(x => [x.key, x.wait]), [['CJJ-NEXT', 4]]);
assert.deepEqual(recovery.alternatives([
  { bus: 'CJJ-MISSED', target: '김해공항', min: 0 },
  { bus: 'CJJ-NEXT', target: '김해공항', min: 4 },
  { bus: 'CJJ-WRONG', target: '대전', min: 0 },
], { stop: '청주공항', target: '김해공항', clock }).map(x => x.bus), ['CJJ-NEXT']);

recovery.select({ origin: '청주공항', target: '김해공항', point: { x: 3, z: 4 } });
assert.equal(recovery.boardTransfer('CJJ-NEXT'), true);
const reloaded = make();
assert.equal(reloaded.status().transfer.status, 'boarded');
assert.equal(reloaded.status().target, '김해공항');
assert.equal(reloaded.completeTransfer(), true);
assert.equal(reloaded.status().transfer, null);

reloaded.select({ origin: '청주공항', target: '김해공항', point: { x: 5, z: 6 } });
reloaded.beginTransfer({
  connectionId: 'CJJ-KHE-02',
  fromStop: '청주공항',
  toStop: '청주공항',
  target: '김해공항',
});
assert.equal(reloaded.cancelTransfer('사용자 취소'), true);
assert.equal(reloaded.selection.target, '김해공항');
assert.equal(reloaded.status().transfer, null);
assert.equal(make().selection.target, '김해공항');
console.log('airport coach transfer failure, filtered rebooking, boarding restore and cancel ok');
