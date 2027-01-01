import test from 'node:test';
import assert from 'node:assert/strict';
import { blocks } from '../public/journey/alley/blocks.js';
import { morning } from '../public/journey/alley/day.js';
import { outing } from '../public/journey/alley/notebook.js';
import { trail } from '../public/journey/alley/trail.js';
import { firstDifference, footprints, lastChance, playback, sequence } from '../public/journey/alley/footprints.js';

for (const block of blocks) {
  test(block.id + ' scrub, compare and rehearse leave the active outing untouched', () => {
    const best = trail(block, morning(block));
    const writes = [];
    const game = outing(block, { trail: ['watch'], best }, (id, row) => writes.push(row));
    const preview = footprints(game);
    assert.equal(preview.cursor, 1);
    preview.select('recordWalk', best.length);
    assert.equal(preview.state.result, 'home');
    assert.equal(preview.diagnose().finish, best.length);
    const end = preview.steps.at(-1);
    assert.equal(end.gained - end.spent, end.state.energy - morning(block).energy);
    assert.equal(end.calls, best.filter(action => action === 'beckon').length);
    assert.ok(end.travelled > 0);
    preview.select('recordWalk', 1);
    const first = preview.state;
    assert.ok(preview.tryMove('watch').next);
    assert.equal(preview.selection, 'practiceWalk');
    assert.equal(preview.length, 2);
    assert.equal(preview.compare().fork, 1);
    assert.equal(preview.compare().reference, 'recordWalk');
    assert.equal(preview.tryMove('invalid').error, 'missing');
    assert.equal(preview.length, 2);
    assert.equal(preview.state.at, first.at);
    assert.equal(writes.length, 0);
    assert.deepEqual(game.history, ['watch']);
    assert.ok(preview.adopt());
    assert.equal(writes.length, 1);
    assert.deepEqual(writes[0], { best, trail: [best[0], 'watch'] });
    assert.deepEqual(game.record, best);
    assert.equal(game.canForward, false);
  });

  test(block.id + ' finds the exact last recoverable turn of a failed route', () => {
    const game = outing(block, { trail: Array(block.turns).fill('watch'), best: null });
    const preview = footprints(game);
    const result = preview.diagnose();
    assert.equal(result.possible, false);
    assert.ok(result.fork >= 0);
    assert.ok(trail(block, preview.steps[result.fork].state));
    assert.equal(trail(block, preview.steps[result.fork + 1].state), null);
    assert.ok(preview.select('currentWalk', result.fork));
    const best = preview.diagnose();
    assert.ok(best.possible && best.finish <= block.turns);
    assert.ok(preview.tryMove(best.next).next);
    assert.equal(preview.diagnose().finish, best.finish);
  });
}

test('rewinding a prefix restores the complete redo chain including prior undos', () => {
  const game = outing(blocks[0]);
  const path = trail(game.block, game.state);
  for (const step of path) game.play(step);
  game.back();
  game.back();
  const original = game.history;
  const log = footprints(game);
  assert.equal(log.select('invalid', 0), false);
  assert.equal(log.select('recordWalk', NaN), false);
  assert.equal(log.cursor, original.length);
  assert.ok(log.select('currentWalk', 2));
  assert.ok(log.adopt());
  for (const step of path.slice(2)) {
    assert.ok(game.forward());
    assert.equal(game.last.key, step);
  }
  assert.equal(game.forward(), null);
  assert.equal(game.state.result, 'home');
  assert.ok(!log.adopt());
});

test('bad or stale routes cannot overwrite a live save', () => {
  const game = outing(blocks[0]);
  const saved = footprints(game);
  game.play('watch');
  assert.equal(saved.adopt(), false);
  assert.equal(game.resume(['eat']), false);
  assert.equal(sequence(game.block, ['eat']), null);
  const history = game.history;
  history.pop();
  assert.deepEqual(game.history, ['watch']);
});

test('empty records and common prefixes have well-defined comparison positions', () => {
  assert.equal(firstDifference([], []), null);
  assert.equal(firstDifference(['rest'], ['rest', 'watch']), 1);
  assert.equal(firstDifference(['rest', 'watch'], ['rest']), 1);
  assert.equal(firstDifference(['rest'], ['watch']), 0);
  assert.equal(lastChance([{ state: {} }], () => null), -1);
  assert.equal(lastChance([{ state: {} }], () => []), 0);
});

test('playback rejects late timers, stops on the last frame and publishes nothing', () => {
  const queue = [];
  const clock = {
    setTimeout(fn, delay) { queue.push({ fn, delay }); return queue.length; },
    clearTimeout() {},
  };
  const record = trail(blocks[0], morning(blocks[0]));
  const game = outing(blocks[0], { trail: record.slice(0, 3), best: record });
  const frames = [];
  const log = footprints(game);
  const timer = playback(log, motion => frames.push([log.cursor, motion]), clock);
  timer.play();
  assert.equal(log.cursor, 0);
  timer.stop();
  queue.shift().fn();
  assert.equal(log.cursor, 0);
  timer.play();
  queue.shift().fn();
  assert.equal(log.cursor, 1);
  assert.ok(timer.running);
  assert.ok(queue[0].delay > 800);
  while (queue.length) queue.shift().fn();
  assert.equal(log.cursor, 3);
  assert.equal(timer.running, false);
  assert.equal(frames.at(-1)[0], 3);
  assert.deepEqual(game.history, record.slice(0, 3));
});
