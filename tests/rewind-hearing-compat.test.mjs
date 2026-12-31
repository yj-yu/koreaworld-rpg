import assert from 'node:assert/strict';
import test from 'node:test';
import { hearing } from '../public/god/rewind/hearing.js';
import { exportCard, importCard } from '../public/god/rewind/transfer.js';
import { streets } from '../public/god/rewind/streets.js';
import { shortest, trace } from '../public/god/rewind/route.js';

// An RW1 report from before hearings. The player proved the incident but
// missed one interview. Two different full timelines still fit the record.
function archived(unheard = [0, 0, 7, 1, 0, 6, [0, 2, 3]]) {
  const board = [1, null, null, null, null, null, null, null];
  return 'RW1.' + btoa(JSON.stringify({
    id: 'bicycle', sites: [3, 0, 1, 4], slot: 3,
    facts: [unheard, [2, 2, 4, 4, 5], [3, 3, 5, 1, 7], [1, 2, 5, 0, 4],
      [1, 3, 4, 0, 1], [3, 1, 2, 6, 4], [1, 1, 2, 1, 2]],
    progress: {
      at: 2, seen: [5, 13, 7, 6, 15, 10], notes: [5], board, pinned: board,
      proof: false, hints: [], assisted: [], errors: 0, report: [0, 0], walk: null,
    },
  }));
}

function record(state) {
  const session = hearing(state);
  assert.ok(session);
  const snapshots = [];
  const { total } = session.read();
  for (let step = 0; step < total; step++) {
    assert.equal(session.toggle(0), false, 'the unread interview cannot be cited');
    assert.ok(session.hint());
    snapshots.push(session.read());
    for (const id of session.read().ids) assert.ok(session.toggle(id));
    assert.ok(session.verdict(true));
    snapshots.push(session.read());
    if (session.read().feedback.kind === 'reversed') assert.ok(session.verdict(false));
    assert.ok(session.advance());
  }
  const end = session.read();
  assert.ok(end.done);
  assert.equal(end.history.length, total);
  return [...snapshots, end];
}

test('different unheard statements cannot change questions, hints, examples or rulings', () => {
  const first = importCard(archived());
  const second = importCard(archived([2, 0, 7, 1, 0, 6, [1, 2, 3]]));
  assert.notDeepEqual(first.state.timeline, second.state.timeline);
  assert.equal(first.histories(), 2);
  assert.equal(second.histories(), 2);
  assert.deepEqual(first.state.found, second.state.found);
  const expected = record(first.state);
  assert.deepEqual(record(second.state), expected);
  // Even an unused read is a leak risk. The exerciser needs neither the
  // solution nor the names, marks or private schedules of a local case.
  const deny = () => assert.fail('read outside the collected testimony');
  for (const key of ['timeline', 'notes', 'people', 'scene']) {
    Object.defineProperty(second.state, key, { get: deny });
  }
  Object.defineProperty(second.state.clues, 0, { get: deny });
  assert.deepEqual(record(second.state), expected);
});

test('review leaves a legacy report, pinned reconstruction and unfinished walk intact', () => {
  const game = importCard(archived());
  const s = game.state;
  assert.equal(exportCard(game), archived());
  const path = s.trace = trace(streets[s.file.id], (s.file.start + s.slot) % 4, true);
  const { steps } = shortest(path.map, path.current(), path.options);
  path.hint();
  path.step(steps[0]);
  assert.equal(path.complete(), false);
  const saved = exportCard(game);
  const practice = record(s);
  assert.equal(exportCard(game), saved);
  const copy = importCard(saved);
  assert.deepEqual(record(copy.state), practice);
  assert.equal(exportCard(copy), saved);
  for (const dir of steps.slice(1)) copy.state.trace.step(dir);
  assert.ok(copy.state.trace.complete());
  assert.equal(copy.state.trace.assists(), 1);
  assert.equal(exportCard(game), saved);
  const fresh = importCard(exportCard(game, true));
  assert.equal(hearing(fresh.state), null);
  assert.equal(fresh.state.found.size, 0);
});
