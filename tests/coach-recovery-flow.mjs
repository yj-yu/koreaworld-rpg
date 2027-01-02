import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 100;
const saved = new Map();
const make = () => createCoachRecovery({
  now: () => clock,
  read: key => saved.get(key),
  write: (key, value) => saved.set(key, value),
  remove: key => saved.delete(key),
});

const recovery = make();
assert.equal(recovery.select({
  origin: '청주공항', target: '김해공항', point: { x: 12, z: 34 }, serviceKey: 'airport-cj-gimhae',
}), true, 'the airport destination is persisted before departure');

const failed = recovery.failAndRebook({
  bus: 'cj-10', stop: '청주공항', until: 190, reason: '결행',
  alternatives: [
    { bus: 'cj-10', target: '김해공항', min: 1, available: true },
    { bus: 'cj-12', target: '김해공항', min: 5, available: true },
  ],
});
assert.equal(failed.status, 'rebooked', 'a failed coach immediately chooses a valid replacement');
assert.equal(recovery.status().transfer.status, 'rebooked', 'the HUD-visible transfer event is materialised');
assert.equal(recovery.status().transfer.rebookedAs, 'cj-12', 'the failed departure is excluded from rebooking');
assert.equal(recovery.boardTransfer('cj-10'), false, 'the failed coach cannot be boarded twice');
assert.equal(recovery.boardTransfer('cj-12'), true, 'the replacement coach can be boarded');

const restored = make();
assert.equal(restored.status().transfer.status, 'boarded', 'selection and boarded replacement survive re-entry');
assert.equal(restored.complete('김해공항'), true, 'finishing the destination clears recovery state');
assert.equal(saved.size, 0, 'completed recovery does not leave a duplicate reward state');

clock = 300;
const waiting = make();
waiting.select({ origin: '김해공항', target: '청주공항' });
const noBus = waiting.failAndRebook({
  bus: 'gim-1', stop: '김해공항', until: 390,
  alternatives: [{ bus: 'gim-1', target: '청주공항', available: false }],
});
assert.equal(noBus.status, 'waiting', 'no available replacement keeps the recovery actionable');
assert.equal(waiting.status().transfer.status, 'missed', 'the missed event remains visible while waiting');
assert.equal(waiting.rebook([{ bus: 'gim-2', target: '청주공항', min: 7 }], { stop: '김해공항' }).status, 'rebooked');
assert.equal(waiting.status().transfer.rebookedAs, 'gim-2');
// Cancelling a missed replacement restores the original destination reservation
// instead of silently discarding the journey. The failed vehicle remains
// quarantined, so a later timetable refresh can offer a different departure.
clock = 500;
const cancelledStore = new Map();
const cancelled = () => createCoachRecovery({
  now: () => clock,
  read: key => cancelledStore.get(key),
  write: (key, value) => cancelledStore.set(key, value),
  remove: key => cancelledStore.delete(key),
});
const original = cancelled();
original.select({ origin: '청주공항', target: '김해공항', point: { x: 9, z: 8 }, serviceKey: 'cj-gim' });
const noReplacement = original.failAndRebook({
  bus: 'cj-20', stop: '청주공항', until: 620, reason: '결행', alternatives: [],
});
assert.equal(noReplacement.status, 'waiting');
assert.equal(original.status().state, 'missed');
assert.equal(original.cancel('사용자 취소'), true);
assert.equal(original.selection.target, '김해공항');
assert.equal(original.selection.point.x, 9);
assert.equal(original.status().transfer, null);
assert.equal(original.status().state, 'restored');
const afterCancelReload = cancelled();
assert.equal(afterCancelReload.selection.target, '김해공항');
assert.equal(afterCancelReload.selection.status, 'restored');
assert.equal(afterCancelReload.blocked('cj-20', '청주공항'), true);
afterCancelReload.cancel('completed');
assert.equal(cancelledStore.size, 0);

console.log('coach recovery flow ok');

const timetableStore = new Map();
let timetableClock = 1000;
const timetable = () => createCoachRecovery({
  now: () => timetableClock,
  read: key => timetableStore.get(key),
  write: (key, value) => timetableStore.set(key, value),
  remove: key => timetableStore.delete(key),
});
const journey = timetable();
journey.select({ origin: '청주공항', target: '김해공항', point: { x: 4, z: 6 }, serviceKey: 'cj-gim' });
const first = journey.failAndRebook({
  bus: 'cj-direct-1', stop: '청주공항', until: 1200, reason: '결행',
  alternatives: [
    { bus: 'cj-direct-2', target: '김해공항', min: 4, available: true },
    { bus: 'cj-via-1', target: '김해공항', min: 8, via: '대전 환승', stops: ['대전', '김해공항'], available: true },
  ],
});
assert.equal(first.choice.bus, 'cj-direct-2');
assert.equal(first.departureAt, 1240);
assert.equal(journey.status().transfer.departAt, 1240);
assert.equal(journey.boardTransfer('cj-direct-2'), true);
timetableClock = 1300;
const second = journey.markTransferFailed({
  clock: timetableClock, reason: '연쇄 결행',
  alternatives: [
    { bus: 'cj-direct-2', target: '김해공항', min: 1, available: true },
    { bus: 'cj-via-1', target: '김해공항', min: 8, via: '대전 환승', stops: ['대전', '김해공항'], available: true },
  ],
});
assert.equal(second.status, 'rebooked');
assert.equal(second.choice.bus, 'cj-via-1');
assert.equal(second.via, '대전 환승');
assert.equal(journey.status().transfer.departAt, 1780);
assert.equal(journey.status().transfer.replacementVia, '대전 환승');
assert.equal(journey.blocked('cj-direct-2', '청주공항'), true);
const afterTimetableReload = timetable();
assert.equal(afterTimetableReload.selection.replacement, 'cj-via-1');
assert.equal(afterTimetableReload.selection.replacementDepartureAt, 1780);
assert.deepEqual(afterTimetableReload.selection.replacementStops, ['대전', '김해공항']);
assert.equal(afterTimetableReload.status().transfer.replacementVia, '대전 환승');
console.log('coach timetable recovery ok');
