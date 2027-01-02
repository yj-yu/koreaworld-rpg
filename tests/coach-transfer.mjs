import assert from 'node:assert/strict';
import {
  activeTransferLeg,
  coachTransferPlan,
  nextTransferLeg,
  normalizeTransfer,
  replacementCandidates,
  transferDue,
  transferLabel,
} from '../public/traffic-ext/coach-transfer.js';

const raw = {
  connectionId: 'CJU-GIM-01',
  target: '김해공항',
  legs: [{
    from: '청주공항',
    to: '대전복합터미널',
    departAt: 100,
    arriveAt: 130,
    target: '김해공항',
  }, {
    from: '대전복합터미널',
    to: '김해공항',
    departAt: 140,
    arriveAt: 210,
    target: '김해공항',
  }],
};
const plan = normalizeTransfer(raw);
assert.equal(plan.connectionId, 'CJU-GIM-01');
assert.equal(activeTransferLeg(plan).toStop, '대전복합터미널');
assert.equal(transferDue(plan, 101), true);
assert.equal(transferDue(plan, 100), false);
assert.equal(nextTransferLeg(plan).fromStop, '대전복합터미널');

const service = { transferFor: () => raw };
const selected = { target: '김해공항', serviceKey: 'airport:cheongju' };
assert.equal(coachTransferPlan(service, { id: 'CJU-1' }, selected).connectionId, 'CJU-GIM-01');
assert.equal(coachTransferPlan({}, { id: 'CJU-1' }, selected), null);

const choices = replacementCandidates([
  { bus: 'CJU-1', target: '김해공항', min: 1 },
  { bus: 'CJU-2', target: '김해공항', min: 4, available: true },
  { bus: 'CJU-3', target: '부산', min: 0 },
], plan, 'CJU-1');
assert.deepEqual(choices.map(row => row.bus), ['CJU-2']);
assert.match(transferLabel(choices[0], value => value), /CJU-2/);
console.log('coach transfer plan, due detection, replacement filtering and labels ok');
