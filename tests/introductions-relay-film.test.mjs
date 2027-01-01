import test from 'node:test';
import assert from 'node:assert/strict';
import { relays } from '../public/god/introductions/relay-stages.js';
import { replayRelay, searchRelay } from '../public/god/introductions/relay.js';
import { recordRelay, readRelay, reviewRelay, idleReason } from '../public/god/introductions/relay-film.js';

const returnByBike = [[4, 0], [0, 3], [0, 0], [2, 1], [6, 0], [0, 6]];
const returnOnFoot = [[4, 0], [1, 3], [0, 0], [5, 1], [0, 0], [0, 6]];

for (const [index, stage] of relays.entries()) {
  test(stage.title[1] + ' validates the full handoff code and reconciles every parcel clock', () => {
    const search = searchRelay(stage);
    let step = search.next();
    while (!step.done) step = search.next();
    const rows = step.value;
    const code = recordRelay(index, rows);
    assert.deepEqual(readRelay('  ' + code.toLowerCase() + '\n'), { code, rows, index });
    for (let i = 5; i < code.length; i++) {
      if (code[i] === '-') continue;
      const replacement = String((Number(code[i]) + 1) % 10);
      assert.equal(readRelay(code.slice(0, i) + replacement + code.slice(i + 1)), null);
    }
    const film = reviewRelay(index, rows, readRelay(code).rows);
    assert.deepEqual(film.changes, []);
    for (let t = 0; t <= rows.length; t++) {
      const { own, rival } = film.at(t);
      assert.deepEqual(own, rival);
      assert.deepEqual(own.state, replayRelay(stage, rows.slice(0, t)).state);
      if (t < rows.length) assert.deepEqual(own.preview.next, film.at(t + 1).own.state);
    }
    film.parcels.forEach(({ track, checkpoints, delay }, i) => {
      const parcel = stage.cargo[i];
      assert.equal(delay, 0);
      assert.ok(checkpoints.every(c => c.delta === 0));
      assert.equal(track.visits.length, Math.abs(parcel.from - parcel.to));
      assert.equal(track.visits[0].from, parcel.from);
      assert.equal(track.visits.at(-1).to, parcel.to);
      const travel = track.visits.reduce((sum, v) => sum + (v.ride ? 1 : 2), 0);
      assert.equal((parcel.ready ?? 0) + travel + track.idle, track.delivered);
      for (const wait of track.waits) {
        for (let t = wait.start; t < wait.end; t++) assert.ok(idleReason(film.own.frame(t), wait));
      }
    });
  });
}

test('replay separates dispatch delay from delivery delay and identifies differing commands', () => {
  assert.equal(recordRelay(3, returnByBike), 'RUN1-03400300216006-12');
  const review = reviewRelay(3, returnByBike, returnOnFoot);
  assert.deepEqual(review.changes, [{ t: 1, blocks: [0] }, { t: 3, blocks: [0] }, { t: 4, blocks: [0] }]);
  const poster = review.parcels[1];
  assert.equal(poster.track.idle, 2);
  assert.equal(poster.ahead.idle, 1);
  assert.equal(poster.delay, 0);
  assert.equal(poster.later, undefined);
  assert.equal(idleReason(review.at(2).own, poster.track.waits[0]), 'away');
  assert.equal(idleReason(review.at(2).rival, poster.ahead.waits[0]), 'walking');
});

test('a shorter unfinished local run stays frozen and does not inherit a guest delivery', () => {
  const review = reviewRelay(3, returnOnFoot.slice(0, 2), returnByBike);
  assert.equal(review.parcels[0].track.walkingSince, 1);
  assert.equal(review.parcels[0].track.delivered, null);
  assert.equal(review.parcels[0].delay, null);
  assert.equal(review.at(2).own.held, false);
  assert.equal(review.at(3).own.held, true);
  assert.equal(review.at(6).own.state.round, 2);
  assert.equal(review.at(6).rival.status, 'done');
  assert.equal(review.at(6).own.status, 'open');
  for (const t of [-1, 0.5, Infinity, '1', 7]) assert.equal(review.at(t), null);
});

test('the first delayed transfer is found even when the local team misses the deadline', () => {
  const review = reviewRelay(0, [[0, 0], [4, 0]], [[4, 0], [0, 4]]);
  assert.equal(review.own.status, 'late');
  assert.equal(review.parcels[0].later.delta, 1);
  assert.equal(review.parcels[0].later.visit.block, 0);
  assert.equal(idleReason(review.at(0).own, review.parcels[0].track.waits[0]), 'waiting');
  assert.equal(review.parcels[0].delay, null);
});

test('invalid, truncated and failed runs cannot become comparison records', () => {
  for (const bad of [null, {}, [], 'RUN1-002000-00', 'RUN1-03400300216006-12x',
    'RUN1-9900-00', 'RUN1-' + '0'.repeat(80), 'RUN1-004004-1']) assert.equal(readRelay(bad), null);
  for (const bad of [[], [[0, 0]], [[0, 0], [0, 0]], [[4, 2], [0, 4]], [[4], [4]]]) {
    assert.equal(recordRelay(0, bad), null);
    assert.equal(reviewRelay(0, [], bad), null);
  }
  assert.equal(reviewRelay(-1, []), null);
  assert.equal(reviewRelay(0, [[8, 8]]), null);
});
