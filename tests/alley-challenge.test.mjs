import test from 'node:test';
import assert from 'node:assert/strict';
import { blocks } from '../public/journey/alley/blocks.js';
import { floods } from '../public/journey/alley/flood-streets.js';
import { searches } from '../public/journey/alley/search-streets.js';
import { morning, replay } from '../public/journey/alley/day.js';
import { trail } from '../public/journey/alley/trail.js';
import { template } from '../public/journey/alley/blueprint.js';
import { share } from '../public/journey/alley/plan-code.js';
import { outing } from '../public/journey/alley/notebook.js';
import { footprints } from '../public/journey/alley/footprints.js';
import { objectives, postcard, openPostcard, comparisonFrames, compareWalks } from '../public/journey/alley/challenge.js';

for (const block of [...blocks, ...floods, ...searches]) {
  test(block.id + ' carries a complete walk without local stats and rebuilds the result from its actions', () => {
    const moves = trail(block, morning(block));
    for (const goal of objectives) {
      const code = postcard(block, moves, goal);
      const incoming = openPostcard(' ' + code.toLowerCase() + '\n');
      assert.equal(incoming.goal, goal);
      assert.deepEqual(incoming.keys, moves);
      assert.equal(incoming.layout, null);
      const result = compareWalks(incoming, moves);
      assert.equal(result.outcome, 'raceTie');
      assert.equal(result.fork, null);
      assert.equal(result.me.raceTurns, moves.length);
      const events = replay(block, moves).events;
      assert.equal(result.me.raceJumps, events.filter(e => e.path?.flight).length);
      // The kitten moves on a call without drawing on the adult’s reserves.
      const cost = events.reduce((n, e) => n + (e.path && !e.path.kitten ? e.path.cost : 0), 0);
      assert.equal(result.me.raceEffort, cost);
      const short = moves.slice(0, -1);
      assert.equal(postcard(block, short, goal), null);
      assert.equal(compareWalks(incoming, short).outcome, null);
    }
  });
}

for (const kind of [false, true, 'search', 'flood']) {
  test('a workshop challenge is self-contained and independent of the original layout, mode ' + kind, () => {
    const plan = template(kind);
    const { block, steps, code } = share(plan);
    const text = postcard(block, steps, 'raceTurns', code);
    assert.ok(text.length < 110);
    plan.cells.fill([0, 0]);
    const guest = openPostcard(text);
    assert.equal(guest.layout, code);
    assert.notEqual(guest.block, block);
    assert.deepEqual(guest.keys, steps);
    assert.equal(guest.steps.at(-1).state.result, 'home');
    assert.equal(postcard(block, steps, 'raceTurns'), null);
    assert.equal(postcard(block, steps, 'raceTurns', 'not a plan'), null);
    assert.equal(postcard(guest.block, guest.keys, guest.goal, guest.layout), text);
  });
}

test('a challenge stays blind until the local finish and cannot be imported as a personal best', () => {
  const block = blocks[0];
  const moves = trail(block, morning(block));
  const guest = openPostcard(postcard(block, moves, 'raceTurns'));
  const local = outing(guest.block);
  local.play('watch');
  const early = footprints(local, guest.keys);
  assert.equal(early.select('raceOther'), false);
  assert.equal(early.sources.includes('raceOther'), false);
  for (const key of trail(block, local.state)) local.play(key);
  const own = local.history;
  const review = footprints(local, guest.keys);
  assert.equal(review.compare().reference, 'raceOther');
  assert.ok(review.select('raceOther', 2));
  assert.equal(review.compare().reference, 'currentWalk');
  assert.equal(review.adopt(), false);
  assert.deepEqual(review.tryMove('watch'), { error: 'racePeek' });
  assert.deepEqual(local.history, own);
  assert.deepEqual(local.record, own);
  assert.throws(() => footprints(local, ['watch']));
});

test('compare different finishing times without inventing moves for the shorter route', () => {
  const block = blocks[0];
  const fast = trail(block, morning(block));
  const slow = [...fast.slice(0, -1), 'watch', fast.at(-1)];
  const offer = goal => openPostcard(postcard(block, fast, goal));
  assert.equal(compareWalks(offer('raceTurns'), slow).outcome, 'raceBehind');
  assert.equal(compareWalks(offer('raceEffort'), slow).outcome, 'raceTie');
  assert.equal(compareWalks(offer('raceJumps'), slow).outcome, 'raceTie');
  const later = openPostcard(postcard(block, slow, 'raceTurns'));
  assert.equal(compareWalks(later, fast).outcome, 'raceWin');
  const { frames, groups, fork } = comparisonFrames(block, slow, fast);
  assert.equal(fork, fast.length - 1);
  assert.equal(frames.length, slow.length + 1);
  assert.equal(frames.at(-1).right.state.turn, fast.length);
  assert.equal(frames.at(-1).rightDone, true);
  assert.equal(frames.at(-1).leftDone, false);
  assert.equal(frames.at(-1).kind, 'raceFinished');
  assert.equal(groups[0].kind, 'raceTogether');
  assert.equal(groups.at(-1).end, slow.length);
  for (const [i, g] of groups.entries()) {
    assert.equal(g.start, i ? groups[i - 1].end + 1 : 0);
    assert.ok(frames.slice(g.start, g.end + 1).every(f => f.kind === g.kind));
  }
});

test('reject unknown modes, oversized fields, broken actions and a walk in an unsupported circuit', () => {
  const block = blocks[0];
  const moves = trail(block, morning(block));
  const code = postcard(block, moves, 'raceTurns');
  for (const invalid of ['', undefined, [], null, 'PAW1', code.repeat(4), code + '.EXTRA', '<button>', 'Ａ' + code]) {
    assert.equal(openPostcard(invalid), null);
  }
  for (let i = 0; i < code.length; i++) {
    const altered = code.slice(0, i) + (code[i] === '1' ? '0' : '1') + code.slice(i + 1);
    assert.equal(openPostcard(altered), null);
  }
  assert.equal(postcard(block, moves, 'other'), null);
  assert.equal(postcard(block, [...moves, 'watch'], 'raceEffort'), null);
  assert.equal(postcard({ ...block, leg: 1 }, moves, 'raceJumps'), null);
  assert.equal(comparisonFrames(block, ['missing'], moves), null);
});
