import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegionalRoadControls } from '../public/nav/road-controls.js';
import { createRegionalDrivingSession } from '../public/traffic-ext/regional-driving-session.js';

const edge = id => ({ id });
const controlsFor = (storage = new Map()) => {
  const controls = createRegionalRoadControls({ storage });
  controls.publish({
    id: 'night-work',
    kind: 'turn',
    label: '야간 교차로 공사',
    active: true,
    blockedExitIds: ['straight'],
  });
  return controls;
};

test('vehicle choice exposes only legal exits and rejects a blocked choice', async () => {
  const controls = controlsFor();
  const session = createRegionalDrivingSession({ controls });
  session.start({ journeyId: 'hampyeong-night', destinationId: 'market', vehicleClass: 'van', direction: 'north' });
  const preview = await session.previewTurn({
    arriving: edge('incoming'),
    exits: [edge('straight'), edge('right'), edge('left')],
  });
  assert.equal(preview.state.phase, 'turn-choice');
  assert.deepEqual(preview.preview.legalExitIds, ['right', 'left']);
  const rejected = session.chooseExit('straight');
  assert.equal(rejected.state.phase, 'turn-choice');
  assert.equal(rejected.state.failedAttempts, 1);
  const accepted = session.chooseExit('right');
  assert.equal(accepted.state.phase, 'guiding');
  assert.equal(accepted.state.selectedExitId, 'right');
});

test('all exits blocked enters a safe-turnaround state instead of driving into control', async () => {
  const controls = createRegionalRoadControls();
  controls.publish({ id: 'bridge', kind: 'turn', active: true, blockedExitIds: ['right', 'left'] });
  const session = createRegionalDrivingSession({ controls });
  session.start({ journeyId: 'bridge-run', destinationId: 'pier', vehicleClass: 'truck' });
  const result = await session.recover({
    routeId: 'main-route',
    deviationKey: 'vehicle-frame-2',
    arriving: edge('incoming'),
    exits: [edge('right'), edge('left')],
  });
  assert.equal(result.state.phase, 'safe-turnaround');
  assert.equal(result.state.cancelledReason, 'no-legal-route');
  assert.equal(result.safeTurnaround.action, 'u-turn-or-stop');
});

test('cancel, reload and resume keep the same journey without duplicating the visit reward', () => {
  const storage = new Map();
  const first = createRegionalDrivingSession({ controls: controlsFor(storage), storage });
  first.start({ journeyId: 'island-loop', destinationId: 'harbor', routeId: 'route-a' });
  first.cancel('player-stopped-for-weather');
  const second = createRegionalDrivingSession({ controls: controlsFor(storage), storage });
  assert.equal(second.resume(), true);
  assert.equal(second.state.phase, 'cancelled');
  const resumed = second.start({ journeyId: 'island-loop', destinationId: 'harbor', routeId: 'route-b' });
  assert.equal(resumed.state.resumed, false);
  const arrived = second.complete({ destinationId: 'harbor', rewardKey: 'harbor-day-1' });
  assert.equal(arrived.state.visitCount, 1);
  const duplicate = second.complete({ destinationId: 'harbor', rewardKey: 'harbor-day-1' });
  assert.equal(duplicate.duplicateReward, true);
  assert.equal(second.state.visitCount, 1);
});

console.log('[PASS] KW04 driving interaction: legal choice, safe turnaround, cancel/re-entry and idempotent reward');
