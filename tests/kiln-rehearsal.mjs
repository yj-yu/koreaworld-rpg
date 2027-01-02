import assert from 'node:assert/strict';
import {
  source, run, edit, intervals, rate, differences, variations, strategies, readPlan, writePlan,
} from '../public/journey/kiln/auction/revision.js';
import { options, explore, ordered } from '../public/journey/kiln/auction/probes.js';
import { decode, replay } from '../public/journey/kiln/auction/session.js';
import { submit } from '../public/journey/kiln/auction/curators.js';

function collect(generator) {
  let step;
  do step = generator.next(); while (!step.done);
  return step.value;
}

const record = 'KAC1/0/1/7.5.7-6.0.0-7.5.6-4.0.0-8.0.0-9.4.0/1.3.8.7.6';
const original = source(record);
const snapshot = JSON.stringify(original);
const initial = run(original, original.bids);
assert.deepEqual(initial.state, original.state);
assert.equal(source('KAC1/0/1/7.5.7/_'), null);
assert.equal(run(original, original.bids.slice(1)), null);
for (const price of [-1, 0.5, '8', undefined, 999]) {
  const bids = structuredClone(original.bids);
  bids[0][0] = price;
  assert.equal(run(original, bids), null);
}

const score = collect(rate(original, initial));
assert.equal(score.player.total, 53);
assert.deepEqual(score.preserved, original.result.player);
assert.equal(collect(rate(original, initial, new Map(), [99])), null);
assert.equal(differences(original, initial).changes, 0);
for (const state of initial.before) {
  intervals(state).forEach(({ lot, amount, price, affordable }, col) => {
    if (!affordable) return;
    const row = [0, 0, 0];
    row[col] = amount;
    const receipt = submit(state, row).history.at(-1).lots[col];
    assert.equal(receipt.winner, 0);
    assert.equal(receipt.price, price);
    row[col] = amount > lot.reserve ? amount - 1 : 0;
    assert.notEqual(submit(state, row).history.at(-1).lots[col].winner, 0);
  });
}

const raise = [8, 5, 7];
const blocked = edit(original, initial, 0, raise);
assert.equal(blocked.state.round, 4);
assert.equal(blocked.short, 3);
assert.equal(collect(rate(original, blocked)), null);
assert.equal(edit(original, blocked, 5, [0, 0, 0]), null);
assert.equal(edit(original, blocked, 4, original.bids[4]), null);
for (const tail of strategies.slice(1)) {
  const branch = edit(original, blocked, 4, [0, 0, 0], tail);
  assert.equal(branch.paused, false);
  assert.deepEqual(branch.state, replay(original.book, branch.bids));
  const final = collect(rate(original, branch));
  assert.deepEqual(decode(final.code).result.player, final.player);
  assert.ok(final.player.total >= final.preserved.total);
  assert.ok(differences(original, branch).edited >= 2);
}

const book = variations(original);
assert.ok(book.update(raise));
assert.equal(book.round, 4);
assert.ok(!book.select(5));
assert.ok(book.select(1));
assert.ok(book.save(0));
const code = writePlan(original, book.current, book.round);
assert.ok(book.reset());
assert.ok(book.save(1));
assert.ok(book.load(0));
assert.equal(book.round, 1);
assert.ok(book.current.paused);
assert.ok(book.load(1));
assert.ok(book.undo());
assert.ok(book.current.paused);
assert.ok(book.redo());
assert.ok(book.restore(code));
assert.equal(book.round, 1);
assert.ok(book.undo());
assert.ok(book.update([0, 0, 0], 'pass'));
assert.ok(!book.canRedo);
for (const bad of [code + ' ', code.replace('|1|', '|5|'), code.replace('KAC1/0', 'KAC1/1'),
  code.replace('|1|', '|01|'), code.replace('|8.', '|08.'), '', null]) {
  assert.equal(readPlan(original, bad), null);
  assert.ok(!book.restore(bad));
}

for (const mode of ['single', 'minimum']) {
  const candidates = options(initial, 0, mode);
  const { rows, paused } = collect(explore(original, initial, 0, mode, 'keep'));
  assert.equal(candidates.length, paused.length + rows.length);
  if (mode === 'single') {
    assert.equal(paused.length, 68);
    assert.deepEqual(paused[0], { row: raise, column: 0, round: 4, short: 3 });
  }
  const unique = new Set([...rows, ...paused].map(entry => entry.row.join()));
  assert.equal(unique.size, candidates.length);
  for (const entry of rows) {
    const trial = edit(original, initial, 0, entry.row);
    const restored = decode(collect(rate(original, trial)).code);
    assert.deepEqual(entry.player, restored.result.player);
    assert.deepEqual(entry.owners, restored.state.history[0].lots.map(item => item.winner));
  }
  const byScore = ordered(rows, 'score');
  assert.ok(byScore.every((item, i) => !i || byScore[i - 1].player.total >= item.player.total));
}
assert.equal(JSON.stringify(original), snapshot);
console.log('Auction study replay, price scan, repair and history passed');
