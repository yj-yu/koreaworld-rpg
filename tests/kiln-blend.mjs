import assert from 'node:assert/strict';
import { prepare, routes, campaign } from '../public/journey/kiln/auction/circuit.js';
import { workshop, read, project, repairs } from '../public/journey/kiln/auction/blend.js';

function collect(gen) {
  let step;
  do step = gen.next(); while (!step.done);
  return step.value;
}

for (const index of routes.keys()) {
  const series = collect(prepare(index));
  const entries = campaign(series, 2).goal.entries;
  const first = entries.map((entry, i) => i === 1 ? null : entry);
  const second = entries.map((entry, i) => i === 1 ? entry : null);
  const game = campaign(series, 2);
  const origin = project(series, 2, first).code;
  const offered = project(series, 0, second).code;
  assert.ok(game.load(origin));
  assert.equal(workshop(game, offered.replace('0.', '0.99') + '.'), null);
  assert.equal(workshop(game, offered.replace('/' + index + '/', '/' + ((index + 1) % 4) + '/')), null);
  const lab = workshop(game, offered);
  assert.equal(lab.rows.length, 8);
  assert.equal(new Set(lab.rows.map(row => row.code)).size, 8);
  assert.equal(lab.rows[0].status.stars, 3);
  assert.equal(lab.rows[0].level, 2);
  assert.equal(lab.second.level, 0);
  assert.equal(lab.first.status.chosen, 2);
  assert.ok(lab.toggle(1));
  assert.equal(lab.current.status.stars, 3);
  assert.equal(game.code(), origin);
  assert.equal(lab.fixes()[0].dropped.length, 0);
  assert.equal(lab.budgets().length, 3);
  assert.ok(lab.undo());
  assert.equal(lab.current.code, origin);
  assert.ok(lab.redo());
  assert.ok(lab.apply());
  assert.equal(game.status().stars, 3);
  assert.ok(lab.stale);
  assert.ok(!lab.apply());
  assert.ok(game.undo());
  assert.equal(game.code(), origin);
  assert.ok(!lab.stale);
  const same = workshop(game, origin);
  assert.equal(same.rows.length, 1);
  assert.ok(!same.toggle(1));
  assert.ok(!same.apply());
  const losers = series.solutions.map((solution, i) => solution.losses[0] ?? solution.stops[0] ?? entries[i]);
  const losing = project(series, 2, losers);
  const fixes = repairs(series, losing);
  const misses = losers.filter(entry => !entry.win).length;
  assert.ok(fixes.length);
  assert.ok(fixes.every(fix => fix.status.complete && fix.dropped.length === misses));
  assert.ok(read(series, losing.code));
  const diff = workshop(game, losing.code);
  for (const record of diff.differences) {
    assert.equal(record.delta, (record.right?.move.amount ?? 0) - (record.left?.move.amount ?? 0));
    for (const reaction of record.reactions) {
      assert.ok(reaction.bidders.length || reaction.lots.length);
      assert.ok(reaction.bidders.every(bid => bid.seat !== 0));
    }
  }
  for (const row of diff.rows) {
    const replay = campaign(series, 2);
    assert.ok(replay.load(row.code));
    assert.deepEqual(replay.status(), row.status);
  }
}
console.log('All sponsorship comparisons, exchanges, repair sets and restores passed');
