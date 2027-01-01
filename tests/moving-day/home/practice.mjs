import test from 'node:test';
import assert from 'node:assert/strict';
import { practice, sample } from '../../../public/journey/moving-day/home/practice.js';
import { survey, trace } from '../../../public/journey/moving-day/home/floor.js';
import { rooms } from '../../../public/journey/moving-day/home/rooms.js';
import { session } from '../../../public/journey/moving-day/home/session.js';

test('a correct first corner previews the table but cannot place with the wrong direction', () => {
  const game = practice();
  assert.equal(game.submit(), false);
  game.choose(-1);
  assert.equal(game.anchor, null);
  game.choose(4);
  assert.equal(game.ready, false);
  game.choose(0);
  assert.equal(game.ready, true);
  assert.deepEqual(game.preview().view.parts[0].tiles, [0, 1]);
  assert.equal(game.board[0], null);
  game.rotate();
  assert.equal(game.ready, false);
  assert.equal(game.submit(), false);
  game.restart();
  assert.equal(game.index, 0);
  assert.equal(game.anchor, null);
});

test('the doorway warning is an intentional failure with no illegal placement', () => {
  const game = practice();
  game.choose(0);
  assert.ok(game.submit());
  game.choose(3);
  assert.equal(game.preview().error, 'front');
  assert.equal(game.submit(), false);
  game.rotate();
  assert.ok(game.submit());
  assert.equal(game.warning, true);
  const before = game.board;
  game.choose(5);
  assert.equal(game.preview().error, 'blocked');
  assert.equal(game.preview().door, 6);
  assert.ok(game.submit());
  assert.deepEqual(game.board, before);
  assert.equal(game.warning, false);
  game.choose(8);
  assert.ok(game.submit());
  assert.ok(game.complete);
  const result = survey(sample, game.board);
  assert.ok(result.complete);
  assert.deepEqual(trace(result.previous, 6), [12, 13, 9, 5, 6]);
  assert.equal(game.submit(), false);
});

test('lesson backtracking, replay and separate practice instances never mutate a campaign draft', () => {
  let writes = 0;
  const campaign = session(rooms[0], 0, null, () => writes++);
  campaign.place(0, 0, 0);
  const draft = structuredClone(campaign.board);
  const independent = practice();
  const game = practice();
  for (const tile of [0, 3, 5, 8]) {
    game.choose(tile);
    if (tile === 3) game.rotate();
    assert.equal(game.submit(), true);
  }
  game.back();
  assert.equal(game.complete, false);
  assert.equal(game.board[2], null);
  game.back();
  assert.equal(game.warning, true);
  game.restart();
  assert.equal(game.index, 0);
  assert.deepEqual(game.board, independent.board);
  assert.equal(writes, 1);
  assert.deepEqual(campaign.board, draft);
});
