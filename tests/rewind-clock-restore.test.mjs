import assert from 'node:assert/strict';
import test from 'node:test';
import { clocks } from '../public/god/rewind/clocks.js';
import { exportCard, importCard } from '../public/god/rewind/transfer.js';

// The incident is proved at hour zero. The unheard sixth interview is
// the only fact distinguishing the two schedules for hours one and two.
function archive(order) {
  return 'RW1.' + btoa(JSON.stringify({
    id: 'ticket', sites: [0, 1, 2], slot: 0,
    facts: [
      [0, 0, 5, 0, 3], [0, 1, 5, 1, 4], [0, 2, 5, 2, 5],
      [1, 0, 0, 0, 1], [1, 1, 0, 0, 2], [1, 2, 1, ...order],
    ],
    progress: {
      at: 1, seen: [0, 3, 4, 1, 2], notes: [1],
      board: [0, null, null, 0, null, null], pinned: [0, null, null, null, null, null],
      proof: false, hints: [3], assisted: [], errors: 1, report: [0, 0], walk: null,
    },
  }));
}

function play(session) {
  const log = [session.read()];
  session.hint();
  log.push(session.read());
  // Compare both the successful reconstruction and every rejected guess
  // leading up to it. Neither can depend on an unseen witness.
  for (let i = 0; i < 125; i++) {
    for (let k = 0; k < 3; k++) session.set(k, Math.floor(i / 5 ** k) % 5 - 2);
    session.check();
    const result = session.read();
    log.push(result);
    if (result.done) return log;
  }
  assert.fail('a legacy report must have a playable clock reconstruction');
}

test('a clock puzzle may reconstruct a possible day but cannot disclose an unheard interview', () => {
  const first = importCard(archive([1, 2]));
  const second = importCard(archive([2, 1]));
  assert.equal(first.histories(), 2);
  assert.equal(second.histories(), 2);
  assert.notDeepEqual(first.state.timeline, second.state.timeline);
  const deny = () => assert.fail('private or undiscovered data was accessed');
  for (const key of ['scene', 'people', 'timeline', 'notes']) {
    Object.defineProperty(second.state, key, { get: deny });
  }
  Object.defineProperty(second.state.clues, 5, { get: deny });
  for (const round of [0, 1]) {
    assert.deepEqual(play(clocks(second.state, round)), play(clocks(first.state, round)));
  }
});

test('RW1 clock trials are isolated across guests and leave the original backup unchanged', () => {
  const saved = archive([1, 2]);
  const original = importCard(saved);
  const guest = importCard(exportCard(original));
  const fresh = importCard(exportCard(original, true));
  const local = clocks(original.state);
  const other = clocks(guest.state);
  const before = structuredClone(original.state);
  const initial = structuredClone(other.read());
  assert.ok(local.set(0, -2));
  assert.deepEqual(other.read(), initial);
  assert.ok(local.reset());
  const results = play(local);
  assert.deepEqual(other.read(), initial);
  assert.deepEqual(original.state, before);
  assert.equal(exportCard(original), saved);
  assert.deepEqual(play(other), results);
  assert.equal(exportCard(original), saved);
  assert.equal(exportCard(guest), saved);
  assert.equal(clocks(fresh.state), null);
  assert.equal(fresh.state.found.size, 0);
  assert.deepEqual(clocks(importCard(saved).state).read(), initial);
});
