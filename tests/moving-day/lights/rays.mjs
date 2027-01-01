import test from 'node:test';
import assert from 'node:assert/strict';
import { advice, designs, outgoing, panel, rotate, trace, variants }
  from '../../../public/journey/moving-day/lights/rays.js';
import { scenes } from '../../../public/journey/moving-day/lights/designs.js';
import { lanternSession } from '../../../public/journey/moving-day/lights/session.js';

const noop = () => {};

test('panels require directional lamps, a colored goal, a control and rectangular rows', () => {
  for (const [rows, lamps] of [
    [[], []], [['R.r'], [1]], [['R/z'], [1]], [['R/r'], [42]], [['R/r'], []],
    [['R/r', '..'], [1]], [['R?r'], [1]], [['R/r'], [1, 3]], [['./r'], []]
  ]) assert.throws(() => panel(rows, lamps));
});

test('mirrors have complementary quarter turns and half mirrors transmit a copy', () => {
  for (let dir = 0; dir < 4; dir++) {
    const slash = outgoing('/', dir, 1);
    const back = outgoing('\\', dir, 1);
    assert.deepEqual(slash, [[1, 0, 3, 2][dir]]);
    assert.deepEqual(back, [[3, 2, 1, 0][dir]]);
    assert.deepEqual(outgoing('p', dir, 1), [dir, ...slash]);
    assert.deepEqual(outgoing('q', dir, 1), [dir, ...back]);
  }
});

test('prism sides are relative to the incoming ray and swap without changing green', () => {
  for (let dir = 0; dir < 4; dir++) {
    assert.deepEqual(outgoing('L', dir, 1), [(dir + 3) % 4]);
    assert.deepEqual(outgoing('J', dir, 4), [(dir + 3) % 4]);
    assert.deepEqual(outgoing('L', dir, 4), [(dir + 1) % 4]);
    assert.deepEqual(outgoing('J', dir, 1), [(dir + 1) % 4]);
    for (const prism of ['L', 'J']) assert.deepEqual(outgoing(prism, dir, 2), [dir]);
  }
});

test('rotating filters pass exactly one color and block all others', () => {
  const plan = panel(['W1b'], [1]);
  let layout = plan.cells;
  for (const bit of [1, 2, 4]) {
    const result = trace(plan, layout);
    assert.equal(result.light[2], bit);
    assert.equal(result.complete, bit === 4);
    layout = rotate(layout, 1);
  }
  assert.equal(layout, plan.cells);
  assert.equal(rotate(layout, 0), layout);
  assert.equal(rotate(layout, -1), layout);
});

test('empty crossings preserve direction and mixing occurs at the receiver', () => {
  const cross = panel(['.G.', 'R.r', '/g.'], [2, 1]);
  const view = trace(cross, cross.cells);
  assert.equal(view.light[4], 3);
  assert.equal(view.light[5], 1);
  assert.equal(view.light[7], 2);
  assert.equal(view.complete, true);
  const mix = panel(['R.y.G', '..../'], [1, 3]);
  assert.equal(trace(mix, mix.cells).complete, true);
  const excess = panel(['W.r', '...','../'], [1]);
  assert.equal(trace(excess, excess.cells).complete, false);
});

test('walls, lanterns and lamps stop rays, and light never wraps across a row boundary', () => {
  for (const layout of ['R#z', 'Rrz', 'RHz']) {
    const lamp = layout.includes('H');
    const plan = panel([layout.replace('H', 'B'), '/..', '..r'], lamp ? [1, 0] : [1]);
    assert.equal(trace(plan, plan.cells).light[2], 0);
  }
  const plan = panel(['..R', 'r./'], [1]);
  assert.equal(trace(plan, plan.cells).light[3], 0);
  assert.equal(advice(plan, plan.cells), null);
});

test('a closed loop through a half mirror terminates and illuminates its exit', () => {
  const plan = panel(['.r..', 'Rp.\\', '....', '.\\./'], [1]);
  const view = trace(plan, plan.cells);
  assert.equal(view.complete, true);
  assert.equal(view.edges.length, 10);
  assert.equal(new Set(view.edges.map(edge => edge.from + '/' + edge.to)).size, view.edges.length);
});

test('opposite rays share one painted segment without losing either color', () => {
  const plan = panel(['R..B', 'r../'], [1, 3]);
  const result = trace(plan, plan.cells);
  assert.equal(result.edges.length, 3);
  assert.ok(result.edges.every(edge => edge.mask === 5));
  assert.deepEqual(trace(plan, plan.cells, false).light, result.light);
});

test('minimum turns equal a breadth first search through small authored panels', () => {
  for (const { plan } of scenes.slice(0, 5)) {
    const queue = [{ layout: plan.cells, distance: 0 }];
    const visited = new Set([plan.cells]);
    let minimum;
    for (let head = 0; head < queue.length; head++) {
      const { layout, distance } = queue[head];
      if (trace(plan, layout, false).complete) {
        minimum = distance;
        break;
      }
      for (const tile of plan.controls) {
        const next = rotate(layout, tile);
        if (visited.has(next)) continue;
        visited.add(next);
        queue.push({ layout: next, distance: distance + 1 });
      }
    }
    assert.equal(advice(plan, plan.cells).length, minimum);
  }
});

for (const [level, scene] of scenes.entries()) {
  test('full light design / ' + scene.title[1], () => {
    const { plan } = scene;
    let saved;
    const game = lanternSession(plan, level, null, raw => { saved = JSON.stringify(raw); });
    assert.equal(game.result, null);
    assert.ok(designs(plan).length > 0);
    const minimum = advice(plan, plan.cells).length;
    for (let n = minimum; n > 0; n--) {
      const hint = game.hint();
      assert.equal(hint.turns, n);
      assert.ok(variants[game.board[hint.tile]].includes(hint.next));
      assert.equal(game.turn(hint.tile), true);
      assert.equal(game.board[hint.tile], hint.next);
      assert.ok(saved.length < 32768);
      const resumed = lanternSession(plan, level, JSON.parse(saved), noop);
      assert.equal(resumed.board, game.board);
      assert.deepEqual(resumed.view, game.view);
    }
    assert.deepEqual(game.result, { score: 100, moves: minimum });
    assert.equal(game.hint(), null);
    assert.equal(game.turn(plan.controls[0]), false);
    assert.ok(game.undo());
    assert.equal(game.result, null);
    assert.ok(game.redo());
    assert.equal(game.view.complete, true);
    assert.ok(game.reset());
    assert.equal(game.board, plan.cells);
  });
}

test('nonessential turns lower scores, alternate branches clear redo', () => {
  const plan = scenes[1].plan;
  const game = lanternSession(plan, 1, null, noop);
  game.turn(plan.controls[0]);
  game.turn(plan.controls[0]);
  game.undo();
  assert.equal(game.canRedo, true);
  game.turn(plan.controls[0]);
  assert.equal(game.canRedo, false);
  for (const tile of advice(plan, game.board)) game.turn(tile);
  assert.equal(game.result.score, 94);
});

test('corrupted, unsupported and post-completion commands are discarded', () => {
  const plan = scenes[0].plan;
  const tile = plan.controls[0];
  const valid = { v: 1, level: 0, index: 1, moves: [tile] };
  for (const patch of [
    { v: 7 }, { level: 2 }, { index: -1 }, { index: 2 }, { moves: [tile, tile] },
    { moves: ['13'] }, { moves: [-1] }, { moves: null }, { moves: Array(401).fill(tile) }
  ]) {
    const game = lanternSession(plan, 0, { ...valid, ...patch }, noop);
    assert.equal(game.moves, 0);
    assert.equal(game.result, null);
  }
});

test('bounded histories still permit restart', () => {
  const plan = scenes[7].plan;
  const game = lanternSession(plan, 7, null, noop);
  for (let n = 0; n < 400; n++) assert.ok(game.turn(plan.controls[0]));
  assert.equal(game.full, true);
  assert.equal(game.turn(plan.controls[0]), false);
  assert.equal(game.hint(), null);
  game.reset();
  assert.equal(game.full, false);
});
