import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadBoard } from '../public/god/introductions/dispatch-board.js';
import { begin, perform, replay, used, complete } from '../public/god/introductions/dispatch-batch.js';
import { manifests } from '../public/god/introductions/dispatch-manifests.js';
import { newShelf, courier } from '../public/god/introductions/dispatch-shelf.js';
import { search } from '../public/god/introductions/dispatch-search.js';
import {
  timeline, inspect, instructions, repair, handoffs, departureDiff,
} from '../public/god/introductions/dispatch-timeline.js';

const db = await loadBoard(new AbortController().signal, async slug =>
  JSON.parse(await readFile(new URL('../public/data/coach-real/' + slug + '.json', import.meta.url), 'utf8')));
const solve = (job, s) => {
  const iterator = search(db, job, s);
  let next;
  do { next = iterator.next(); } while (!next.done);
  return next.value;
};
const first = manifests[0];

test('all shifts partition exactly into waiting, collecting, riding and delivering intervals', () => {
  for (const job of manifests) {
    const [route] = solve(job);
    const chart = timeline(db, job, instructions(route));
    const count = k => chart.sections.filter(e => e.kind === k).length;
    assert.equal(count('pick'), job.parcels.length);
    assert.equal(count('deliver'), job.parcels.length);
    assert.equal(count('ride'), route.rides);
    assert.equal(chart.final.kind, 'finish');
    assert.equal(chart.final.spent, route.spent);
    assert.equal(chart.final.turn, route.track.length);
    assert.deepEqual(chart.final.carried, []);
    assert.equal(inspect(chart, chart.open - 1), null);
    assert.equal(inspect(chart, chart.end + 1), null);
    assert.equal(inspect(chart, NaN), null);
    for (const [i, section] of chart.sections.entries()) {
      assert.equal(section.start, chart.markers[i]);
      assert.equal(section.end, chart.markers[i + 1]);
      assert.ok(section.end > section.start);
      assert.equal(inspect(chart, section.end - 1).kind, section.kind);
      assert.equal(inspect(chart, section.start).fraction, 0);
      const prefix = chart.states[section.turn];
      assert.ok(prefix.time <= section.start);
      assert.equal(section.spent, prefix.spent + (section.kind === 'ride' ? section.fare :
        section.kind === 'deliver' ? db.byId.get(route.track[section.turn].id).fare : 0));
      if (section.kind !== 'deliver') {
        assert.equal(section.carried.reduce((v, k) => v + job.parcels[k].size, 0), used(job, prefix));
      }
    }
    for (let minute = chart.open; minute <= chart.end; minute++) {
      const step = inspect(chart, minute);
      assert.ok(step.fraction >= 0 && step.fraction <= 1);
      for (const [i, phase] of step.phases.entries()) {
        assert.equal(step.carried.includes(i), phase === 'aboard');
      }
    }
  }
});

test('simultaneous deliveries leave the bag in deadline order and stepping back never mutates a proof', () => {
  const [route] = solve(first);
  const chart = timeline(db, first, instructions(route));
  const receipt = chart.deadlines[2];
  const marks = handoffs(chart, 2);
  assert.equal(inspect(chart, marks.pickup).kind, 'pick');
  assert.equal(inspect(chart, receipt.received).phases[2], 'aboard');
  assert.equal(inspect(chart, marks.drop).item, 2);
  const middle = inspect(chart, receipt.arrival);
  assert.equal(middle.item, 1);
  assert.equal(middle.phases[2], 'done');
  assert.deepEqual(middle.carried, [1]);
  assert.equal(handoffs(chart, 9), null);
  assert.deepEqual(chart.states.at(-1), route);
  const partial = timeline(db, first, [0]);
  assert.equal(partial.final.kind, 'stop');
  assert.deepEqual(handoffs(partial, 1), { pickup: null, drop: null });
  assert.equal(timeline(db, first, [0, 0]), null);
});

test('repair picks the most recent feasible point without paying any fare or changing redo', async () => {
  const shelf = newShelf(), game = courier(db, shelf);
  const coach = db.outgoing.get('central').find(l => l.to === 'jeonju' && l.depart >= 360);
  for (const id of [0, 1, coach.id]) assert.ok(game.take(id));
  const broken = game.snapshot().state;
  assert.equal(solve(first, broken).length, 0);
  const result = await repair(db, first, broken, new AbortController().signal);
  assert.equal(result.back, 1);
  assert.equal(result.index, 2);
  assert.deepEqual(game.snapshot().state, broken);
  const choice = result.routes[0].plan;
  const diff = departureDiff(broken, choice, result.index);
  assert.equal(diff.oldId, coach.id);
  assert.notEqual(diff.oldId, diff.newId);
  assert.equal(diff.newTime - diff.oldTime, diff.difference);
  assert.ok(game.pin(instructions(choice), result.index));
  assert.deepEqual(game.snapshot().state, result.prefix);
  assert.equal(game.snapshot().canRedo, true);
  assert.ok(game.seek(3));
  assert.equal(game.snapshot().plan, null);
  assert.ok(game.seek(2));
  const resumed = courier(db, shelf);
  assert.deepEqual(resumed.snapshot().plan, choice);
  for (const id of instructions(choice).slice(result.index)) assert.ok(resumed.take(id));
  assert.equal(resumed.snapshot().plan, null);
  assert.deepEqual(resumed.snapshot().state, choice);
  assert.ok(resumed.winners().has(0));
  assert.equal(await repair(db, first, choice, new AbortController().signal), null);
});

test('cancelled repairs and incomplete or unrelated plans cannot modify the active delivery', async () => {
  const job = manifests.at(-1), signal = new AbortController();
  const game = courier(db, newShelf());
  game.open(manifests.length - 1);
  const s = game.snapshot();
  assert.equal(await repair(db, job, s.state, signal.signal, () => signal.abort()), null);
  assert.equal(game.pin([0], 0), false);
  assert.equal(game.pin(instructions(solve(first)[0]), 0), false);
  assert.deepEqual(game.snapshot(), s);
  game.open(0);
  const solution = solve(first)[0];
  const ids = instructions(solution);
  const swapped = [ids[1], ids[0], ...ids.slice(2)];
  assert.ok(complete(first, replay(db, first, swapped).at(-1)));
  assert.ok(game.take(ids[0]));
  assert.equal(game.pin(swapped, 1), false);
  assert.equal(game.pin(ids, 2), false);
  assert.ok(game.pin(ids, 1));
  game.unpin();
  assert.equal(game.snapshot().plan, null);
});

test('recovery agrees with a linear scan on legal detours of different lengths', async () => {
  let tried = 0;
  for (const job of manifests.slice(0, 5)) {
    let state = begin(job);
    for (let n = 0; n < 3; n++) {
      const next = db.outgoing.get(state.at).map(l => perform(db, job, state, l.id)).find(s => typeof s !== 'string');
      if (!next) break;
      state = next;
      const book = replay(db, job, instructions(state));
      const expected = book.findLastIndex(s => solve(job, s).length > 0);
      const found = await repair(db, job, state, new AbortController().signal, async () => {});
      assert.equal(found.index, expected);
      assert.ok(found.routes.every(option => complete(job, option.plan)));
      tried++;
    }
  }
  assert.ok(tried > 5);
});
