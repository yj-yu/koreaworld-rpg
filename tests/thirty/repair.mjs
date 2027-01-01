import assert from 'node:assert/strict';
import test from 'node:test';
import { incident } from '../../public/journey/thirty/repair/incidents.js';
import { dispatch, exercise, schedule, turnaround } from '../../public/journey/thirty/repair/fleet.js';
import { audit, solve } from '../../public/journey/thirty/repair/planning.js';
import { controlRoom } from '../../public/journey/thirty/repair/journal.js';
import { titles } from '../../public/journey/thirty/repair/titles.js';

function build(day, ...keys) {
  let runs = [];
  for (const key of keys) {
    const proposal = dispatch(day, runs, key);
    assert.ok(proposal.runs, key + ' ' + proposal.error);
    runs = proposal.runs;
  }
  return runs;
}

test('cancelled links are removed and each replacement has its own service identity', () => {
  assert.equal(titles.length, 8);
  assert.throws(() => incident(8), RangeError);
  for (let level = 0; level < titles.length; level++) {
    const day = exercise(level, false);
    assert.equal(day.cancelled.length, day.cancellations.length);
    assert.equal(day.base.links.length, day.cancelled.length + day.retained.length);
    assert.equal(day.edges.length, new Set(day.edges.map(e => e.run)).size);
    assert.equal(day.edges.length, new Set(day.edges.map(e => e.index)).size);
    assert.ok(day.edges.every(e => e.index >= day.base.links.length && e.from < e.to && e.seat));
    assert.equal(audit(day, []).served, 0);
    for (const paths of day.paths) {
      assert.ok(paths.length > 0);
      for (const option of paths) {
        assert.ok(option.legs.every(leg => !day.cancellations.includes(leg.edge.index)));
      }
    }
  }
});

test('the same early shuttle connects one clock and misses the other', () => {
  const now = exercise(0, false);
  const held = exercise(0, true);
  const first = build(now, '0.0.0');
  assert.equal(audit(now, first).served, 1);
  assert.equal(audit(held, first).served, 0);
  assert.equal(audit(held, build(held, '0.1.0')).served, 1);
  assert.equal(solve(held, first), null);
});

test('empty moves and turnaround protect both neighbours of a late insertion', () => {
  const day = exercise(1, false);
  const second = build(day, '0.1.0');
  const late = dispatch(day, second, '1.1.0');
  assert.equal(late.error, 'overlap');
  assert.equal(late.conflict.run.key, '0.1.0');
  assert.equal(late.conflict.earliest, 98 + 129 + turnaround + day.reposition);
  assert.equal(late.conflict.margin, -13);
  const plan = dispatch(day, second, '1.0.0');
  assert.equal(plan.timeline[0].relocation, 0);
  assert.equal(plan.timeline[1].relocation, 120);
  assert.equal(plan.timeline[1].margin, 25);
  assert.deepEqual(schedule(day, plan.runs, 0).map(item => item.run.key), ['1.0.0', '0.1.0']);
  assert.equal(second.length, 1);
  assert.ok(audit(day, plan.runs).done);
});

test('the same seat cannot be sold twice and step-free seats require low-floor service', () => {
  const day = exercise(2, false);
  const standard = build(day, '1.1.0');
  assert.equal(audit(day, standard).reasons[0], 'steps');
  assert.equal(dispatch(day, standard, '1.1.1').error, 'duplicate');
  const accessible = build(day, '1.1.1');
  assert.equal(audit(day, accessible).chosen[0].end, 531);
  const theatre = exercise(5, true);
  const one = audit(theatre, build(theatre, '0.1.1'));
  assert.equal(one.served, 1);
  assert.ok(one.reasons.includes('seat'));
  assert.equal(audit(theatre, build(theatre, '0.1.1', '0.2.0')).served, 2);
});

test('a valid dispatch may still strand a passenger, and undo restores the earlier plan', () => {
  const saves = [];
  const game = controlRoom(0, true, null, value => saves.push(value));
  const trial = game.propose('0.0.0');
  assert.equal(trial.audit.served, 0);
  assert.equal(game.runs.length, 0);
  assert.equal(saves.length, 0);
  game.commit('0.0.0');
  assert.equal(game.hint(), 'undo');
  assert.equal(game.commit('0.0.0').error, 'duplicate');
  assert.equal(game.commit('1.1.9').error, 'unknown');
  assert.equal(saves.length, 1);
  assert.ok(game.undo());
  assert.equal(game.hint(), '0.1.0');
  assert.deepEqual(saves[0].keys, ['0.0.0']);
  assert.deepEqual(saves[1].keys, []);
});

test('all sixteen fleets have complete schedules with no traffic, seat or clock violations', () => {
  const expected = [[456,456], [476,476], [531,531], [701,701], [620,620], [513,513], [577,583], [749,749]];
  for (let level = 0; level < titles.length; level++) {
    for (const hold of [false, true]) {
      const day = exercise(level, hold);
      const proposed = solve(day, []);
      const runs = build(day, ...proposed.map(r => r.key));
      const report = audit(day, runs);
      assert.equal(report.end, expected[level][Number(hold)]);
      assert.ok(report.done);
      assert.equal(report.served, day.riders.length);
      assert.ok(runs.length <= day.limit);
      const seats = new Set();
      report.chosen.forEach((path, i) => {
        const profile = day.riders[i];
        assert.ok(path.end <= profile.deadline);
        assert.equal(path.legs.at(-1).edge.to, profile.goal);
        if (profile.stepFree) {
          for (const code of path.runs) assert.ok(day.fleet[runs.find(r => r.code === code).bus].low);
        }
        for (const seat of path.seats) {
          assert.ok(!seats.has(seat));
          seats.add(seat);
        }
      });
      day.fleet.forEach((_, i) => assert.ok(schedule(day, runs, i).every(row => row.margin >= 0)));
    }
  }
});

test('hint, test, commit and resume agree for every move, including shared bridge departures', () => {
  for (let level = 0; level < 8; level++) {
    for (const hold of [false, true]) {
      let data = null;
      const open = () => controlRoom(level, hold, data, next => { data = next; });
      let game = open();
      for (let i = 0; i < game.day.limit && !game.result; i++) {
        const key = game.hint();
        assert.notEqual(key, 'undo');
        const trial = game.propose(key);
        assert.deepEqual(trial.audit, game.commit(key).audit);
        assert.ok(JSON.stringify(data).length < 16384);
        const resumed = open();
        assert.deepEqual(resumed.status, game.status);
        assert.deepEqual(resumed.runs, game.runs);
        game = resumed;
      }
      assert.equal(game.result.moves, game.runs.length);
      assert.equal(game.result.seconds, game.status.end);
      assert.equal(game.hint(), null);
      assert.equal(game.commit('0.0.0').error, 'done');
      game.undo();
      assert.equal(game.result, null);
      game.commit(game.hint());
      assert.equal(game.result.moves, game.runs.length + 1);
    }
  }
});

test('future formats and impossible schedules never overwrite a draft', () => {
  const valid = { v: 1, level: 0, hold: false, keys: [], undos: 0 };
  for (const patch of [
    { v: 3 }, { hold: true }, { level: 2 }, { undos: -1 }, { future: [] },
    { keys: ['0.0.0', '0.0.0'] }, { keys: [null] }, { keys: ['1.0.0', '0.2.0'] },
    { keys: Array(20).fill('1.0.0') }, { keys: ['9.0.0'] }, { keys: ['1.0.2'] }
  ]) {
    const game = controlRoom(0, false, { ...valid, ...patch }, () => assert.fail('Unexpected write'));
    assert.ok(game.practice);
    game.commit(game.hint());
    game.undo();
  }
});
