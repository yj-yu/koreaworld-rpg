import assert from 'node:assert/strict';
import { agrees, analysis, challenge, desk, invite, loan, openCase, sets } from '../public/journey/kiln/excavation/cases.js';

let total = 0;
for (const index of sets.keys()) {
  const items = loan(index);
  assert.equal(items.length, index + 3);
  for (const seed of [1, 2, 3, 11, 27, 59, 131, 525, 874, 3210, 8181, 9999]) {
    const puzzle = challenge(items, seed);
    const { orders, clues } = puzzle;
    assert.equal(orders.length, [6, 24, 120, 720][index]);
    const solves = (row, ignored) => clues.every((clue, i) => i === ignored || agrees(row, clue));
    const answers = orders.filter(row => solves(row));
    assert.equal(answers.length, 1);
    const [answer] = answers;
    for (const i of clues.keys()) {
      assert.ok(orders.some(row => row !== answer && solves(row, i)));
    }
    const code = invite(items.slice().reverse(), seed);
    const visitor = openCase(code);
    assert.deepEqual(visitor.clues, clues);
    assert.deepEqual(visitor.cards.map(c => c.id), puzzle.cards.map(c => c.id));
    assert.equal(openCase(code + 'x'), null);
    const game = desk(puzzle);
    assert.equal(game.place(0, -1), false);
    assert.equal(game.place(-1, answer[0]), false);
    assert.equal(game.help(answer.length), false);
    for (let i = 0; i < answer.length; i++) {
      assert.ok(game.place(i, answer[i]));
      assert.ok(!game.help(i));
    }
    assert.equal(game.stars, 3);
    assert.ok(game.undo());
    assert.equal(game.stars, 0);
    assert.ok(game.redo());
    assert.ok(game.place(1, answer[0]));
    assert.equal(game.row[0], answer[1]);
    assert.equal(game.row[1], answer[0]);
    assert.ok(game.review().conflict.length);
    assert.ok(game.undo());
    assert.equal(game.stars, 2);
    assert.ok(game.place(0, null));
    assert.equal(game.canRedo, false);
    assert.ok(game.help(0));
    assert.equal(game.stars, 1);
    assert.ok(game.undo() && game.redo());
    assert.equal(game.stars, 1);
    // Independently verify that each conflict explains impossibility,
    // and that deleting any one statement makes the subset consistent.
    for (let i = 0; i < answer.length; i++) {
      const row = answer.map(() => null);
      row[i] = answer[(i + 1) % answer.length];
      const { conflict } = analysis(puzzle, row);
      const possible = orders.filter(order => order[i] === row[i]);
      assert.ok(conflict.length);
      const compatible = ignored => possible.some(order =>
        conflict.every(k => k === ignored || agrees(order, clues[k])));
      assert.ok(!compatible());
      for (const k of conflict) assert.ok(compatible(k));
      row[i] = answer[i];
      assert.deepEqual(analysis(puzzle, row).conflict, []);
    }
    total++;
  }
}
const demo = loan(0);
for (const seed of [0, -1, 10000, .5, NaN, '1']) assert.equal(challenge(demo, seed), null);
assert.equal(invite(demo.slice(1), 2), null);
assert.equal(challenge(demo.concat(demo), 1), null);
for (const text of [null, '', 'KEL1:1:', 'x'.repeat(2000), invite(demo, 1).replace('KEG1|0', 'KEG1|1')]) {
  assert.equal(openCase(text), null);
}
const first = challenge(demo, 1);
assert.deepEqual(first.orders.filter(row => first.clues.every(clue => agrees(row, clue))), [[4, 0, 3]]);
console.log('Label cases with unique answers and minimal conflicts:', total);
