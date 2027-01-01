import test from 'node:test';
import assert from 'node:assert/strict';
import { evenings, daylight } from '../public/journey/alley/blocks.js';
import { lit, smallStep, remaining } from '../public/journey/alley/escort.js';
import { morning, choice, possible, replay } from '../public/journey/alley/day.js';
import { trail } from '../public/journey/alley/trail.js';
import { combineBooks, outing } from '../public/journey/alley/notebook.js';
import { crossing } from '../public/journey/alley/scene.js';

// Reference search does not use the reverse distance table, energy
// dominance or the production solver's list of suggested actions.
function minimum(block, start) {
  let frontier = [start];
  const actions = [...block.byId.keys(), 'watch', 'rest', 'beckon'];
  while (frontier.length) {
    const next = new Map();
    for (const state of frontier) {
      for (const key of actions) {
        const step = choice(block, state, key).next;
        if (!step) continue;
        if (step.result === 'home') return step.turn - start.turn;
        if (!step.result) next.set([step.at, step.kitten, step.energy].join('/'), step);
      }
    }
    frontier = [...next.values()];
  }
  return null;
}

for (const b of evenings) {
  test(b.id + ' hints minimize turns, including lamp waits and rain', () => {
    const start = morning(b);
    const path = trail(b, start);
    assert.equal(minimum(b, start), path.length);
    assert.ok(remaining(b)(start) <= path.length);
    const result = replay(b, path);
    let last = start;
    for (const event of result.events) {
      assert.ok(remaining(b)(last) <= remaining(b)(event.next) + 1);
      if (event.key === 'beckon') {
        assert.ok(event.path.kitten);
        assert.equal(event.path.from.id, last.kitten);
        assert.equal(event.next.kitten, last.at);
        assert.ok(lit(b.byId.get(last.at), event.next.turn));
      } else assert.equal(event.next.kitten, last.kitten);
      last = event.next;
    }
    assert.equal(last.kitten, b.basket);
    assert.equal(last.at, b.basket);
    assert.equal(last.result, 'home');
    const late = { ...start, turn: b.turns - 2 };
    assert.equal(trail(b, late), minimum(b, late));
  });

  test(b.id + ' calls replay and undo independently of adult movement', () => {
    const game = outing(b);
    const path = trail(b, game.state);
    const index = path.indexOf('beckon');
    for (const step of path.slice(0, index)) game.play(step);
    const before = game.state;
    assert.ok(possible(b, before).find(o => o.key === 'beckon'));
    const after = game.play('beckon').next;
    assert.equal(after.at, before.at);
    assert.notEqual(after.kitten, before.kitten);
    assert.equal(game.play('beckon').error, 'together');
    assert.ok(game.back());
    assert.deepEqual(game.state, before);
    assert.deepEqual(game.forward().next, after);
    for (const key of ['call', 'eat', 'blink']) assert.equal(game.play(key).error, 'missing');
  });
}

test('lighting is evaluated on arrival, including phase wrap', () => {
  const b = evenings[0];
  const p = b.byId.get('paving');
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(t => lit(p, t)), [false, false, true, true, false, false, true]);
  const waiting = { ...morning(b), at: 'paving', kitten: 'drain', turn: 3 };
  assert.equal(choice(b, waiting, 'beckon').error, 'unlit');
  assert.ok(choice(b, { ...waiting, turn: 5 }, 'beckon').next);
});

test('a wet jump may be safe for the adult alone', () => {
  const b = evenings[0];
  assert.ok(smallStep(b, 'box', 'drain', false).path);
  assert.equal(smallStep(b, 'box', 'drain', true).error, 'tooSmall');
  assert.ok(b.edges[1].get('box').get('drain').path);
  assert.equal(choice(daylight[0], morning(daylight[0]), 'beckon').error, 'missing');
});

test('adult stays on the landing during a kitten animation', () => {
  const b = evenings[0];
  const state = { ...morning(b), at: 'drain' };
  const { path } = choice(b, state, 'beckon');
  let draw, finished = false;
  const frames = [];
  crossing(path, p => frames.push(p), () => { finished = true; }, {
    requestAnimationFrame(fn) { draw = fn; return 1; },
  });
  draw(10);
  draw(10 + path.duration * 500);
  draw(10 + path.duration * 1001);
  assert.ok(frames.every(f => f.kitten));
  assert.ok(Math.abs(frames[1].progress - .5) < .0001);
  assert.equal(frames[2].progress, 1);
  assert.ok(finished);
});

test('merging an old daylight book with a night walk cannot exchange cats', () => {
  const day = daylight[0], night = evenings[0];
  const local = { [day.id]: { trail: ['watch'], best: null } };
  const path = trail(night, morning(night));
  const newer = { [night.id]: { trail: path, best: path } };
  assert.deepEqual(combineBooks(local, newer), { ...local, ...newer });
  assert.equal(combineBooks(local, { [day.id]: newer[night.id] }), null);
});
