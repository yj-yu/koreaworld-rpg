import test from 'node:test';
import assert from 'node:assert/strict';
import { arrival, readCircuits, traceCircuit } from '../public/journey/alley/circuits.js';
import { destinations, relayBonus, relaySummary, relays } from '../public/journey/alley/relays.js';
import { itinerary } from '../public/journey/alley/itinerary.js';
import { bonusTrail, trail } from '../public/journey/alley/trail.js';
import { morning, replay } from '../public/journey/alley/day.js';
import { lightAt } from '../public/journey/alley/lamplight.js';
import { words } from '../public/journey/alley/words.js';

const routes = {
  manifest: [[0, false], [0, false]],
  radio: [[1, false], [0, true]],
  timetable: [[0, false], [0, false], [0, false]],
};

function completeStage(game, bonus) {
  const { block, state } = game;
  const path = bonus ? bonusTrail(block, state, final => !!relayBonus({ block, state: final })) :
    trail(block, state);
  assert.ok(path);
  for (const key of path) assert.ok(game.play(key).next);
  assert.equal(game.state.result, 'home');
}

for (const route of relays) {
  test(route.id + ' allows every optional goal in one playthrough including save and resume', () => {
    let run = itinerary(route);
    for (const [index, rest] of routes[route.id]) {
      completeStage(run.game, true);
      const earned = relayBonus(run.progress.current);
      assert.ok(earned);
      assert.ok(run.advance(index, rest));
      const saved = run.snapshot();
      const before = run.game.block;
      assert.equal(before.leg.bonus, earned);
      assert.ok(!JSON.stringify(saved).includes(earned));
      run = itinerary(route, JSON.parse(JSON.stringify(saved)));
      const after = run.game.block;
      assert.deepEqual(after.leg, before.leg);
      assert.deepEqual(after.rain, before.rain);
      assert.deepEqual(after.flood, before.flood);
      assert.deepEqual(after.post, before.post);
      assert.deepEqual(after.search, before.search);
    }
    completeStage(run.game, false);
    const { log, complete, current } = run.progress;
    assert.ok(complete);
    assert.ok(current.elapsed <= route.target);
    const report = relaySummary(log);
    assert.equal(report.earned, log.length - 1);
    assert.ok(report.clues >= 3 && report.rescued >= 1 && report.letters >= 2);
    assert.equal(report.links + log.reduce((n, l) => n + l.state.turn, 0), current.elapsed);
    const snapshot = run.snapshot();
    assert.ok(readCircuits({ [route.id]: snapshot }));
    snapshot.legs[1].push({ bonus: 'relayMap' });
    assert.equal(readCircuits({ [route.id]: snapshot }), null);
    assert.ok(run.rewind(0));
    assert.equal(relaySummary(run.progress.log).earned, 0);
    assert.equal(run.best, current.elapsed);
    assert.ok(run.advance(1, true));
    assert.equal(run.progress.log.length, 2);
  });

  test(route.id + ' contains a chapter for every branch and a passage per transfer', () => {
    assert.equal(route.streets.length - 1, route.passages.length);
    for (const id of route.streets.flat()) {
      assert.ok(destinations.some(b => b.id === id));
      assert.ok(words[route.chapters[id]]);
    }
    for (const key of [route.title, route.blurb, route.quick, route.ending, ...route.passages]) {
      assert.ok(words[key]);
    }
  });
}

test('a full relay changes only the following leg and leaves all base streets intact', () => {
  const route = relays.find(r => r.id === 'timetable');
  const run = itinerary(route);
  const original = destinations.map(b => structuredClone([b.flood, b.rain, b.post, b.search]));
  completeStage(run.game, true);
  assert.equal(run.advance(1, false), false);
  assert.ok(run.advance(1, true));
  assert.ok(run.game.block.flood.animals.every(a => !a.shy));
  completeStage(run.game, true);
  assert.ok(run.advance(0, false));
  const board = run.game.block;
  const source = destinations.find(b => b.id === board.sourceId);
  assert.deepEqual(board.rain, []);
  assert.ok(source.rain.length);
  for (const [i, s] of source.search.stations.entries()) {
    if (s.window) assert.equal(board.search.stations[i].window[1], s.window[1] + 2);
  }
  completeStage(run.game, true);
  const prev = run.progress.current;
  const plain = destinations.find(b => b.id === 'pierpost');
  for (const rest of [false, true]) {
    const arrivalBoard = arrival(route, prev, 0, rest);
    const elapsed = prev.elapsed + (rest ? 3 : 1);
    for (const [i, lamp] of arrivalBoard.post.lamps.entries()) {
      const base = plain.post.lamps[i];
      assert.equal(lamp.half, base.half - 6);
      assert.equal(lamp.angles[0], base.angles[elapsed % base.angles.length]);
    }
  }
  assert.deepEqual(destinations.map(b => [b.flood, b.rain, b.post, b.search]), original);
});

test('a sighting rules out a quiet finish but does not invalidate a normal delivery', () => {
  const route = relays.find(r => r.id === 'timetable');
  const block = arrival(route, null, 0, false);
  const keys = trail(block, morning(block));
  const seen = replay(block, keys).events.find(e => e.next.exposure);
  assert.ok(seen);
  assert.equal(lightAt(block, seen.next.at, seen.next.turn), 'lit');
  assert.equal(bonusTrail(block, seen.next, () => true), null);
  const legs = [[0, false, keys], [1, false, []]];
  const trace = traceCircuit(route, legs);
  assert.equal(trace.current.block.leg.bonus, null);
  assert.ok(trace.current.block.flood.animals.some(a => a.shy));
});
