import test from 'node:test';
import assert from 'node:assert/strict';
import { itinerary } from '../public/journey/alley/itinerary.js';
import { circuits, traceCircuit, readCircuits, firstLeg, arrival, bestTime } from '../public/journey/alley/circuits.js';
import { combineBooks, readNotebook } from '../public/journey/alley/notebook.js';
import { destinations } from '../public/journey/alley/relays.js';
import { trail } from '../public/journey/alley/trail.js';

const quickRoutes = {
  manifest: [[0, false], [0, false]],
  radio: [[1, false], [0, true]],
  timetable: [[0, false], [0, false], [0, true]],
  linen: [[0, false], [0, false]],
  awning: [[0, false], [0, false], [0, false]],
  paper: [[0, false], [1, false], [0, true]],
};

function finish(game) {
  const path = trail(game.block, game.state);
  assert.ok(path);
  for (const step of path) assert.ok(game.play(step).next);
  assert.equal(game.state.result, 'home');
}

function complete(route, decisions = quickRoutes[route.id]) {
  const run = itinerary(route);
  finish(run.game);
  for (const args of decisions) {
    assert.ok(run.advance(...args));
    finish(run.game);
  }
  assert.equal(run.progress.complete, true);
  return run;
}

for (const route of circuits) {
  test(route.id + ' has a reachable special ending, replayable record and distinct new run', () => {
    const run = complete(route);
    const saved = run.snapshot();
    const time = run.progress.current.elapsed;
    assert.ok(time <= route.target);
    assert.equal(run.best, time);
    assert.equal(bestTime(saved.legs), time);
    assert.equal(run.progress.left, route.turns - time);
    assert.deepEqual(saved.legs, saved.record);
    assert.equal(run.choices().length, 0);
    assert.equal(run.advance(0, false), false);
    run.reset();
    assert.equal(run.best, time);
    assert.deepEqual(run.snapshot().legs, firstLeg());
    assert.equal(run.progress.current.elapsed, 0);
    const recovered = itinerary(route, run.snapshot());
    assert.equal(recovered.best, time);
    assert.deepEqual(recovered.snapshot(), run.snapshot());
  });

  test(route.id + ' resuming a partial walk restores energy, timing, lamps and visitors', () => {
    const run = itinerary(route);
    finish(run.game);
    const from = run.progress.current;
    const rest = arrival(route, from, 0, true);
    const direct = arrival(route, from, 0, false);
    assert.equal(rest.leg.elapsed, direct.leg.elapsed + 2);
    assert.equal(direct.initialEnergy, Math.min(5, from.state.energy + 1));
    assert.equal(rest.initialEnergy, Math.min(5, from.state.energy + 4));
    const source = destinations.find(b => b.id === direct.sourceId);
    for (const [i, visitor] of direct.visitors.entries()) {
      assert.equal((visitor.phase + direct.leg.elapsed) % visitor.period, source.visitors[i].phase);
    }
    assert.ok(run.advance(0, true));
    run.game.play('watch');
    const reload = itinerary(route, run.snapshot());
    assert.deepEqual(reload.progress.current.state, run.game.state);
    assert.deepEqual(reload.game.block.visitors, rest.visitors);
    assert.deepEqual(reload.game.block.rain, rest.rain);
    assert.equal(reload.progress.current.elapsed, rest.leg.elapsed + 1);
    assert.equal(reload.advance(0, false), false);
    assert.ok(reload.rewind(0));
    assert.deepEqual(reload.progress.current.state, from.state);
  });

  test(route.id + ' rejects skipping a stage and false best times without trusting counters', () => {
    const saved = complete(route).snapshot();
    for (const mutate of [
      r => { r.legs[0][0] = -1; },
      r => { r.legs[0][1] = true; },
      r => { r.legs[0][2].pop(); },
      r => { r.legs[1][0] = 100; },
      r => { r.legs[1][1] = 0; },
      r => { r.legs[1].push(5); },
      r => { r.legs[1][2].push('watch'); },
      r => { r.record.pop(); },
      r => { r.record = null; },
      r => { r.energy = 5; },
      r => { r.legs.push(r.legs[0]); },
    ]) {
      const row = structuredClone(saved);
      mutate(row);
      assert.equal(readCircuits({ [route.id]: row }), null);
    }
  });
}

test('an old stage cannot publish after switching streets', () => {
  const snapshots = [];
  const run = itinerary(circuits[0], undefined, (id, row) => snapshots.push(row));
  const stale = run.game;
  finish(stale);
  run.advance(1, false);
  const n = snapshots.length;
  stale.restart();
  assert.equal(snapshots.length, n);
  assert.equal(run.progress.current.stage, 1);
  assert.ok(traceCircuit(circuits[0], run.snapshot().legs));
  const copy = run.snapshot();
  copy.legs[0][2].pop();
  assert.deepEqual(run.snapshot(), snapshots.at(-1));
});

test('merging independently earned records preserves one entire local route and ordinary walks', () => {
  const best = complete(circuits[0]);
  const active = itinerary(circuits[0]);
  finish(active.game);
  active.advance(1, true);
  active.game.play('rest');
  const local = { circuits: { linen: active.snapshot() }, laundry: { trail: ['watch'], best: null } };
  const remote = { circuits: { linen: best.snapshot() } };
  const combined = combineBooks(local, remote);
  assert.deepEqual(combined.laundry, local.laundry);
  assert.deepEqual(combined.circuits.linen.legs, active.snapshot().legs);
  assert.deepEqual(combined.circuits.linen.record, best.snapshot().record);
  assert.deepEqual(readNotebook(combined), combined);
  assert.deepEqual(combineBooks(combined, remote), combined);
  assert.deepEqual(combineBooks(remote, local), combined);
  assert.equal(combineBooks(local, { circuits: { other: {} } }), null);
});

test('a temporarily unavailable store retries with a complete replayable path', () => {
  let saved;
  const run = itinerary(circuits[0], undefined, (_, row) => {
    if (row.legs[0][2].length === 1) throw Error('quota');
    saved = row;
  });
  run.game.play('watch');
  assert.equal(run.stored, false);
  run.game.play('rest');
  assert.equal(run.stored, true);
  assert.deepEqual(itinerary(circuits[0], saved).game.state, run.game.state);
});
