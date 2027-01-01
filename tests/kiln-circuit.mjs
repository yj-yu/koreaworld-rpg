import assert from 'node:assert/strict';
import { routes, prepare, frontier, campaign, parseTour } from '../public/journey/kiln/auction/circuit.js';

function collect(generator) {
  let step;
  do step = generator.next(); while (!step.done);
  return step.value;
}

assert.equal(collect(prepare(-1)), null);
for (const input of ['KAT1/0/2/0.00-_-_', 'KAT1/0/1/_-_', 'KAT1/4/1/_-_-_', null, 'KAT1/0/1/_-_-_\n']) {
  assert.equal(parseTour(input), null);
}
for (const index of routes.keys()) {
  const series = collect(prepare(index));
  const rows = frontier(series);
  assert.equal(rows[0].cost, series.floor);
  for (const [i, row] of rows.entries()) {
    if (!i) continue;
    assert.ok(row.cost > rows[i - 1].cost && row.lead > rows[i - 1].lead);
  }
  console.log(index, rows.map(row => [row.cost, row.lead, row.entries.map(x => x.move.column + '.' + x.move.amount).join('-')]));
  const [a, b, c] = series.solutions;
  for (const level of [0, 1, 2]) {
    const game = campaign(series, level);
    let lead = -1, cost = Infinity;
    for (const first of a.wins) for (const second of b.wins) for (const third of c.wins) {
      const price = first.move.amount + second.move.amount + third.move.amount;
      const score = first.result.margin + second.result.margin + third.result.margin;
      if (price > game.limit || score < lead || (score === lead && price >= cost)) continue;
      cost = price;
      lead = score;
    }
    assert.equal(game.goal.lead, lead);
    assert.equal(game.goal.cost, cost);
    const empty = game.code();
    assert.equal(game.status().stars, 0);
    assert.ok(!game.pick(1, 3, 0));
    for (const [i, entry] of game.goal.entries.entries()) {
      assert.ok(game.pick(i, entry.move.column, entry.move.amount));
      assert.equal(game.outlook().possible.lead, lead);
    }
    assert.equal(game.status().stars, 3);
    const record = game.code();
    assert.ok(game.undo());
    assert.equal(game.status().wins, 2);
    assert.ok(game.redo());
    assert.equal(game.code(), record);
    assert.ok(game.reset());
    assert.equal(game.code(), empty);
    assert.ok(game.load(record));
    assert.equal(game.status().stars, 3);
    assert.ok(!game.load(record.replace(/-\d\.\d+$/, '-2.99')));
    assert.equal(game.code(), record);
    assert.ok(game.clear(0));
    assert.equal(game.status().chosen, 2);
    const bad = a.stops[0] ?? a.losses[0];
    if (bad) {
      game.pick(0, bad.move.column, bad.move.amount);
      assert.equal(game.status().stars, 0);
      assert.equal(game.outlook().possible, null);
      assert.equal(game.outlook().fixes[0].lead, lead);
    }
  }
}
