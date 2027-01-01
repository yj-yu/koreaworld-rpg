import assert from 'node:assert/strict';
import { installations } from '../public/journey/troupe/installations.js';
import { assemble, validRig, rehang, measure } from '../public/journey/troupe/balance.js';
import { balanceBoard, rigging, restoreRig, solveBar } from '../public/journey/troupe/counterweight.js';

for (const invalid of [
  [], null, [[]], [[[1, 0], [1, 1]]], [[[1, 1], [2, 1]]], [[[10, 2], [2, 1]]],
  [[[-1, 1], [3, 3]]], [[[1, 2], [4, -1]], [[1, 1], [3, -2]]],
  [[[-1, -1], [-1, 2]], [[2, 1], [3, -2]]], [[[1, -1, [1]], [2, 2]]],
  [[[1, 1, [1, 1]], [2, 2]]], [[[1, 1, [1, 5]], [3, -2]]],
]) assert.equal(assemble(invalid), null);
assert.equal(balanceBoard([[[1, 1], [1, -1]]]), null);
assert.equal(balanceBoard([[[9, 1], [1, -1]]]), null);
const first = assemble(installations[0].rows);
assert.equal(rehang(first, first.initial, 0, 2), null);
assert.equal(rehang(first, first.initial, 1, 3), null);
assert.equal(rehang(first, first.initial, 0, -1), null);
assert.equal(validRig(first, [1]), false);
assert.equal(solveBar(first, first.initial, 2), null);
const swap = assemble(installations[3].rows);
assert.deepEqual(rehang(swap, swap.initial, 0, -1), [-1, -3, 3]);
const example = assemble(installations[5].rows);
const initial = measure(example, example.initial);
assert.equal(initial.bars[0].left, 12);
assert.equal(initial.bars[0].right, 6);
assert.equal(initial.bars[1].left, 6);
const after = measure(example, rehang(example, example.initial, 2, -1));
assert.deepEqual(after.bars[0], initial.bars[0]);
assert.equal(after.bars[1].torque, 0);

let steps = 0;
for (const puzzle of installations) {
  const board = balanceBoard(puzzle.rows);
  assert.ok(board, puzzle.title[1]);
  const game = rigging(board);
  assert.equal(game.report.complete, false);
  const { rig, par } = board;
  const total = rig.slots.reduce((sum, slot) => sum + (slot.child === null ? slot.mass : 0), 0);
  assert.equal(rig.masses[0], total);
  for (let i = 0; i < par; i++) {
    const { id, to } = game.hint();
    const oldState = game.state;
    assert.ok(game.change(id, to));
    assert.equal(game.report.cursor, i + 1);
    assert.ok(validRig(rig, game.state));
    const live = restoreRig(board, game.moves);
    assert.deepEqual(live.state, game.state);
    assert.deepEqual(live.report, game.report);
    assert.ok(game.seek(i));
    assert.deepEqual(game.state, oldState);
    assert.ok(game.seek(i + 1));
    steps++;
  }
  assert.equal(game.report.stars, 3);
  assert.equal(game.report.count, rig.bars.length);
  assert.equal(game.hint(), null);
  assert.equal(restoreRig(board, game.moves + '00'), null);
  assert.equal(game.seek(par + 1), false);
  assert.ok(game.seek(0));
  const move = game.hint();
  assert.ok(game.change(move.id, move.to));
  assert.equal(game.history.length, 1);
  assert.equal(restoreRig(board, 'z9'), null);
  assert.equal(restoreRig(board, '04'), null);
}
console.log(installations.length, 'balance installations,', steps, 'deterministic moves');


const { suspension, rests, geometry, bounds } = await import('../public/journey/troupe/swing.js');
const { loft, boardAt, knot, untie, ornamentOf } = await import('../public/journey/troupe/fly-loft.js');
const { director } = await import('../public/journey/troupe/edit.js');
const { decode, track } = await import('../public/journey/troupe/score.js');
let text = null;
const storage = { getItem: () => text, setItem: (key, next) => { text = next; } };
const store = loft(storage);
const stale = loft(storage);
const editor = director();
const original = editor.code;
for (const i of installations.keys()) {
  const game = store.open(i);
  const start = knot(i, game);
  const rig = boardAt(i).rig;
  assert.equal(ornamentOf(start), null);
  assert.equal(editor.suspend(start), false);
  const spring = suspension(rig, game.state);
  let now = 0;
  while (!game.report.complete) {
    const { id, to } = game.hint();
    game.change(id, to);
    store.store(i);
    const current = spring.sample(now);
    assert.ok(spring.update(game.state, now));
    spring.sample(now).forEach(({ angle }, j) => assert.ok(Math.abs(angle - current[j].angle) < 1e-8));
    now += 180;
    const layout = geometry(rig, game.state, spring.sample(now));
    assert.equal(layout.slots.length, rig.slots.length);
    assert.equal(layout.rods.length, rig.bars.length);
    assert.ok(bounds(layout).width > 0);
    for (const row of layout.slots) {
      const child = rig.slots[row.id].child;
      if (child === null) continue;
      const rod = layout.rods.find(bar => bar.index === child);
      assert.equal(row.end.x, rod.cx);
      assert.equal(row.end.y, rod.cy);
    }
  }
  assert.ok(rests(rig, game.state).every(slot => slot.angle === 0));
  assert.ok(spring.sample(spring.until).every(s => s.angle === 0 && s.speed === 0));
  const code = knot(i, game);
  assert.equal(untie(code).index, i);
  assert.deepEqual(ornamentOf(code).state, game.state);
  assert.equal(store.best(i), code);
  assert.ok(editor.suspend(code));
  const saved = editor.code;
  const imported = decode(saved);
  assert.equal(imported.hanging, code);
  assert.equal(track(imported).sample(1).hanging.index, i);
  assert.equal(decode(saved.replace(code, start)), null);
  assert.ok(editor.undo());
  assert.equal(editor.code, original);
  assert.ok(game.seek(0));
  store.store(i);
  const read = loft(storage);
  assert.equal(read.best(i), code);
  assert.equal(read.open(i).report.cursor, 0);
}
assert.equal(store.collection.length, installations.length);
assert.equal(store.load('STB1.1.00oops'), null);
assert.equal(store.load('STB1.1..'), null);
const backup = text;
stale.open(0);
stale.store(0);
assert.equal(stale.locked, true);
assert.equal(text, backup);
text += '|ASTB1.2.';
assert.equal(loft(storage).locked, true);
console.log('Rigging dynamics, persistence and director imports passed');
