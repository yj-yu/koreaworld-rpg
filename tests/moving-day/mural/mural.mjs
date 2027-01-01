import { test } from 'node:test';
import assert from 'node:assert/strict';
import { all, bit, width, height, area, mirror, count, rect, oval, polygon } from '../../../public/journey/moving-day/mural/shapes.js';
import { design, palette } from '../../../public/journey/moving-day/mural/designs.js';
import { plan } from '../../../public/journey/moving-day/mural/solver.js';
import { blank, apply, effects, progress, result, validMove, cellColor, maxCoats } from '../../../public/journey/moving-day/mural/paint.js';
import { load, fresh, replay, seek, stroke } from '../../../public/journey/moving-day/mural/record.js';

function checkPartition(wall) {
  let used = 0n;
  assert.equal(wall.length, palette.length);
  for (const mask of wall) {
    assert.equal(mask & used, 0n);
    used |= mask;
  }
  assert.equal(used, all);
}

function repair(scene, start) {
  const route = plan(scene, start);
  assert.ok(route);
  let wall = start;
  for (const coat of route) {
    assert.ok(validMove(scene, coat));
    const diff = effects(scene, wall, coat);
    assert.ok(diff.changed);
    assert.equal(progress(scene, wall).matched + diff.gained - diff.lost, progress(scene, diff.preview).matched);
    wall = diff.preview;
    checkPartition(wall);
  }
  assert.deepEqual(wall, scene.target);
  return route;
}

test('geometry clips to the wall and reflections preserve cell counts', () => {
  assert.equal(count(all), area);
  assert.equal(rect(-10, -2, width + 20, height + 10), all);
  assert.equal(rect(0, 0, 1, 1), 1n);
  assert.equal(rect(width - 1, height - 1, 1, 1), bit(area - 1));
  assert.equal(mirror(bit(width)), bit(width * 2 - 1));
  const shape = oval(3, 2, 8, 5) | polygon([0, 4], [6, 10], [10, 4]);
  assert.equal(mirror(mirror(shape)), shape);
  assert.equal(count(mirror(shape)), count(shape));
});

test('paired paint places both colours independently and leaves the plaster outside intact', () => {
  const paired = { mask: bit(0), partner: bit(width - 1) };
  const source = blank();
  const first = apply(source, paired, 2, 4);
  assert.equal(cellColor(first, 0, 0), 2);
  assert.equal(cellColor(first, width - 1, 0), 4);
  assert.equal(cellColor(first, 1, 0), 0);
  const second = apply(first, paired, 3, 3);
  assert.equal(second[3], paired.mask | paired.partner);
  assert.equal(second[2] | second[4], 0n);
  assert.deepEqual(source, blank());
  checkPartition(second);
});

test('recover a base error even when doing so temporarily spoils a correct detail', () => {
  const base = { mask: bit(0) | bit(1), partner: 0n };
  const detail = { mask: bit(1), partner: 0n };
  const target = apply(apply(blank(), base, 3, 0), detail, 5, 0);
  const scene = { tools: [base, detail], target };
  const current = apply(blank(), detail, 5, 0);
  const route = repair(scene, current);
  assert.deepEqual(route.map(step => step.id), [0, 1]);
  const diff = effects(scene, current, route[0]);
  assert.deepEqual([diff.gained, diff.lost], [1, 1]);
  assert.equal(plan({ ...scene, tools: [base] }, current), null);
});

test('a later stroke may entirely hide one of the paired halves', () => {
  const paired = { mask: bit(0), partner: bit(1) };
  const top = { mask: bit(0) | bit(2), partner: 0n };
  const target = apply(apply(blank(), paired, 4, 2), top, 5, 0);
  const scene = { tools: [paired, top], target };
  const route = repair(scene, blank());
  assert.equal(route.length, 2);
});

for (let level = 0; level < 8; level++) {
  const scene = design(level);
  test(scene.name[1] + ' can be painted, saved, resumed and repaired', () => {
    checkPartition(scene.target);
    assert.ok(scene.tools.some(tool => tool.partner));
    for (const tool of scene.tools) {
      assert.ok(tool.mask);
      assert.equal(tool.mask & tool.partner, 0n);
      if (tool.partner) assert.equal(mirror(tool.mask), tool.partner);
      for (const label of tool.name) assert.ok(label);
    }
    let log = fresh(scene);
    const solution = repair(scene, blank());
    assert.equal(solution.length, scene.par);
    for (const move of solution) {
      const next = stroke(scene, log, move);
      assert.equal(next.cursor, log.cursor + 1);
      log = load(scene, JSON.parse(JSON.stringify(next)));
      const wall = replay(scene, log);
      assert.equal(plan(scene, wall).length, scene.par - log.cursor);
    }
    assert.deepEqual(result(scene, replay(scene, log), log.cursor), { score: 100, moves: scene.par });
    assert.equal(load(scene, { ...log, coats: [...log.coats, solution[0]] }), null);
    assert.ok(JSON.stringify(log).length < 32768);
    // An overpaint on any one stencil can be repaired without erasing.
    for (let id = 0; id < scene.tools.length; id++) {
      const tool = scene.tools[id];
      const error = apply(scene.target, tool, 1, tool.partner ? 2 : 0);
      assert.ok(repair(scene, error).length <= scene.par);
    }
  });
}

test('reject malformed or duplicate coats, including errors beyond the save cursor', () => {
  const scene = design(0);
  const log = fresh(scene);
  const first = { id: 0, primary: 2, partner: 0 };
  for (const edit of [
    { v: 20 }, { level: -1 }, { cursor: 1 }, { cursor: -.1 },
    { coats: Array(maxCoats + 1).fill(first) }, { coats: [first, first] },
    { coats: [first, { ...first, id: 99 }] }, { coats: [null] },
    { coats: [{ ...first, primary: 7 }] }, { coats: [{ ...first, primary: 0 }] },
    { coats: [{ ...first, partner: 1 }] }, { coats: [{ ...first, id: 2 }] }
  ]) assert.equal(load(scene, { ...log, ...edit }), null);
  assert.deepEqual(load(scene, { ...log, score: 100, wall: scene.target }), log);
});

test('new paint after undo branches from the restored wall and removes the old redo', () => {
  const scene = design(0);
  const route = plan(scene, blank());
  const log = stroke(scene, stroke(scene, fresh(scene), route[0]), route[1]);
  const undone = load(scene, seek(log, -1));
  assert.deepEqual(seek(undone, 1), log);
  const branch = stroke(scene, undone, { ...route[1], primary: 5 });
  assert.equal(branch.coats.length, 2);
  assert.equal(branch.coats[1].primary, 5);
  assert.notDeepEqual(replay(scene, branch), replay(scene, log));
  assert.deepEqual(seek(branch, 99), branch);
});

test('move cap and scoring enforce a bounded run while keeping undo available', () => {
  const scene = design(2);
  let log = fresh(scene);
  for (let i = 0; i < maxCoats; i++) {
    log = stroke(scene, log, { id: 0, primary: i % 2 + 1, partner: 0 });
  }
  assert.equal(log.cursor, maxCoats);
  assert.equal(stroke(scene, log, { id: 0, primary: 4, partner: 0 }), log);
  assert.equal(seek(log, -1).cursor, maxCoats - 1);
  assert.equal(result(scene, replay(scene, log), maxCoats), null);
  assert.equal(result(scene, scene.target, maxCoats).score, 40);
  assert.equal(result(scene, scene.target, scene.par + 1).score, 96);
});
