import assert from 'node:assert/strict';
import { createCoachRecovery } from '../public/traffic-ext/coach-recovery.js';

let clock = 1000;
const storage = new Map();
const read = key => storage.get(key) ?? null;
const write = (key, value) => storage.set(key, value);
const remove = key => storage.delete(key);

const recovery = createCoachRecovery({
  now: () => clock,
  read,
  write,
  remove,
});

assert.equal(recovery.select({
  origin: '청주국제공항',
  target: '대전복합터미널',
  point: { x: 12, z: 8 },
}), true);

recovery.beginTransfer({
  connectionId: 'cj-dj-01',
  fromStop: '청주국제공항',
  toStop: '대전복합터미널',
  departAt: 1010,
  arriveAt: 1070,
  target: '대전복합터미널',
});
assert.equal(recovery.status().transfer.status, 'planned');

const missed = recovery.markTransferFailed({
  clock: 1011,
  reason: '결행',
  missedBus: 'missed-coach',
  alternatives: [
    { bus: 'missed-coach', target: '대전복합터미널', departure: 1009 },
    { bus: 'replacement-coach', target: '대전복합터미널', departure: 1017 },
  ],
});
assert.equal(missed.status, 'rebooked');
assert.equal(missed.choice.bus, 'replacement-coach');
assert.equal(recovery.status().transfer.status, 'rebooked');

assert.equal(recovery.boardTransfer('wrong-coach'), false);
assert.equal(recovery.boardTransfer('replacement-coach'), true);
assert.equal(recovery.status().transfer.status, 'boarded');
assert.equal(recovery.status().transfer.rebookedAs, 'replacement-coach');

// A completed journey must clear the HUD recovery state and storage.
assert.equal(recovery.completeTransfer(), true);
assert.equal(recovery.status().selected, false);
assert.equal(storage.size, 0);

// Exercise the user-facing fallback: if the stale departure board has no
// alternatives, selecting a new destination from the recovery picker moves
// missed -> rebooked and permits the next live coach to board.
const fallback = createCoachRecovery({ now: () => clock, read, write, remove });
fallback.select({ origin: '김해국제공항', target: '동대구' });
fallback.beginTransfer({
  connectionId: 'gimhae-daegu-02',
  fromStop: '김해국제공항',
  toStop: '동대구',
  departAt: 1010,
  target: '동대구',
});
const waiting = fallback.markTransferFailed({
  clock: 1011,
  alternatives: [],
});
assert.equal(waiting.status, 'waiting');
assert.equal(fallback.status().transfer.status, 'missed');
assert.equal(fallback.select({ origin: '김해국제공항', target: '부산서부버스터미널' }), true);
assert.equal(fallback.status().transfer.status, 'rebooked');
assert.equal(fallback.boardTransfer('next-live-coach'), true);

// Save/restore must keep the replacement state after a browser re-entry.
const restored = createCoachRecovery({ now: () => clock + 1, read, write, remove });
assert.equal(restored.status().transfer.status, 'boarded');
assert.equal(restored.status().transfer.rebookedAs, 'next-live-coach');

// A live stalled coach must create the transfer link that the HUD reads,
 // even when no separate connection planner supplied one.
const stalled = createCoachRecovery({ now: () => clock, read, write, remove });
stalled.select({ origin: '청주국제공항', target: '청주고속버스터미널' });
const stalledResult = stalled.failAndRebook({
  bus: 'stalled-cj-coach',
  stop: '청주국제공항',
  until: 1090,
  reason: '결행',
  alternatives: [
    { bus: 'next-cj-coach', target: '청주고속버스터미널', departure: 1020 },
  ],
});
assert.equal(stalledResult.status, 'rebooked');
assert.equal(stalled.status().transfer.status, 'rebooked');
assert.equal(stalled.status().transfer.rebookedAs, 'next-cj-coach');
assert.equal(stalled.boardTransfer('next-cj-coach'), true);

console.log('airport coach transfer recovery flow ok');
