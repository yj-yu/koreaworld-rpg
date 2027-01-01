import test from 'node:test';
import assert from 'node:assert/strict';
import { blocks } from '../public/journey/alley/blocks.js';
import { choice, morning, replay, allWarm, raining, passing } from '../public/journey/alley/day.js';
import { readNotebook, combineBooks, outing } from '../public/journey/alley/notebook.js';
import { trail } from '../public/journey/alley/trail.js';

const [laundry, garden] = blocks;
const route = block => trail(block, morning(block));

for (const block of blocks) {
  test(block.id + ' can be completed one hint at a time', () => {
    const steps = route(block);
    assert.ok(steps.length <= block.turns);
    assert.ok(block.guest.end < block.turns);
    const game = outing(block);
    for (let left = steps.length; left; left--) {
      const hint = trail(block, game.state);
      assert.equal(hint.length, left);
      assert.ok(game.play(hint[0]).next);
    }
    assert.equal(game.state.result, 'home');
    assert.equal(game.state.found, allWarm(block));
    assert.deepEqual(trail(block, game.state), []);
    assert.equal(game.play('watch').error, 'over');
    assert.equal(game.record.length, steps.length);
  });

  test(block.id + ' can be recovered after nightfall', () => {
    const game = outing(block);
    for (let i = 0; i < block.turns; i++) game.play('watch');
    assert.equal(game.state.result, 'night');
    assert.equal(trail(block, game.state), null);
    assert.equal(game.record, null);
    assert.ok(game.back());
    assert.equal(game.state.result, null);
    assert.equal(game.forward().next.result, 'night');
    game.restart();
    assert.deepEqual(game.state, morning(block));
    assert.equal(game.canForward, false);
  });

  test(block.id + ' rejects malformed and impossible notebook entries', () => {
    const path = route(block);
    for (const [current, best] of [[path, null], [path, path.slice(1)], [[], ['watch']],
      [[block.start], null], [[null], null], [[{}], null], [[...path, 'rest'], path],
      [Array(block.turns + 1).fill('watch'), null]]) {
      assert.equal(readNotebook({ [block.id]: { trail: current, best } }), null);
    }
    const saved = { [block.id]: { trail: path, best: path } };
    const copy = readNotebook(saved);
    assert.deepEqual(copy, saved);
    path.pop();
    assert.equal(copy[block.id].best.at(-1), block.kitten ? 'beckon' : 'eat');
  });
}

test('rain is half open and only exposed naps are refused', () => {
  const [a, b] = garden.rain[0];
  const wet = { ...morning(garden), turn: a };
  assert.equal(raining(garden, a - 1), false);
  assert.equal(raining(garden, b), false);
  assert.equal(choice(garden, wet, 'rest').error, 'wet');
  const roof = garden.pads.find(p => p.shelter);
  assert.equal(choice(garden, { ...wet, at: roof.id }, 'rest').next.turn, a + 1);
});

test('a passer-by blocks a landing on arrival, leaving the clock unchanged', () => {
  const state = Object.freeze({ ...morning(laundry), turn: 1 });
  assert.ok(passing(laundry, 'paving', 2));
  assert.equal(choice(laundry, state, 'paving').error, 'busy');
  assert.ok(choice(laundry, choice(laundry, state, 'watch').next, 'paving').path);
});

test('the neighbour waits for all three scents and loses trust on departure', () => {
  const state = { ...morning(laundry), turn: 7, at: 'bowl' };
  assert.equal(choice(laundry, state, 'blink').error, 'callFirst');
  const call = choice(laundry, state, 'call').next;
  assert.equal(choice(laundry, call, 'eat').error, 'blinkFirst');
  const blink = choice(laundry, call, 'blink').next;
  assert.equal(choice(laundry, blink, 'eat').error, 'more');
  assert.equal(choice(laundry, blink, 'step').next.trust, 0);
  const last = { ...blink, turn: laundry.turns - 1, found: allWarm(laundry) };
  assert.equal(choice(laundry, last, 'eat').next.result, 'home');
});

test('undo retains the record, failed actions retain redo and branching clears it', () => {
  const steps = route(laundry);
  const game = outing(laundry, { trail: steps, best: steps });
  game.back();
  assert.equal(game.play('missing').error, 'missing');
  assert.equal(game.forward().event, 'meal');
  game.back();
  game.play('watch');
  assert.equal(game.forward(), null);
  game.restart();
  assert.deepEqual(game.record, steps);
});

test('merging keeps the local outing and imports shorter complete walks', () => {
  const best = route(laundry);
  const slower = [...best.slice(0, -1), 'watch', 'eat'];
  const local = { laundry: { trail: ['watch'], best: slower } };
  const incoming = { laundry: { trail: best, best }, greenhouse: { trail: ['watch'], best: null } };
  const combined = combineBooks(local, incoming);
  assert.deepEqual(combined.laundry, { trail: ['watch'], best });
  assert.deepEqual(combined.greenhouse, incoming.greenhouse);
  assert.deepEqual(combineBooks(combined, incoming), combined);
  assert.equal(combineBooks(local, { unknown: {} }), null);
  assert.equal(replay(laundry, slower).state.result, 'home');
});

test('an unavailable store never prevents play, retries publish the entire outing', () => {
  let stored;
  const game = outing(laundry, undefined, (id, row) => {
    if (row.trail.length === 1) throw Error('quota');
    stored = row;
  });
  game.play('watch');
  assert.equal(game.stored, false);
  game.play('rest');
  assert.equal(game.stored, true);
  assert.deepEqual(stored.trail, ['watch', 'rest']);
  assert.deepEqual(outing(laundry, stored).state, game.state);
});
