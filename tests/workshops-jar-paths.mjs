import assert from 'node:assert/strict';
import { yards } from '../public/workshops-kr/studio/paths.js';
import { puzzle, legal, bends, rewindTo, marker, recordWalk, journal, count } from '../public/workshops-kr/studio/yard-book.js';

// Count paths independently of the UI move filter. Only apply chapter
// constraints at the flag, so an accidental forced move cannot hide a tie.
function enumerate({ size, route, chapter, gates, limit }) {
  const left = new Set(route.slice(1));
  const path = [route[0]];
  const valid = [];
  let all = 0;
  function visit(cell) {
    if (cell === route.at(-1)) {
      if (left.size) return;
      all++;
      if (chapter === 1 && !(path.indexOf(gates[0]) < path.indexOf(gates[1]) &&
          path.indexOf(gates[1]) < path.indexOf(gates[2]))) return;
      if (chapter === 2 && gates.some(g => path.indexOf(g) !== route.indexOf(g))) return;
      if (chapter === 3) {
        let turns = 0;
        for (let i = 2; i < path.length; ++i) {
          if (path[i] % size !== path[i-2] % size &&
              Math.floor(path[i]/size) !== Math.floor(path[i-2]/size)) turns++;
        }
        if (turns !== limit) return;
      }
      valid.push(path.slice());
      return;
    }
    for (const step of [-size, size, -1, 1]) {
      const next = cell + step;
      if (Math.abs(cell % size - next % size) > 1 || !left.has(next)) continue;
      left.delete(next);
      path.push(next);
      visit(next);
      path.pop();
      left.add(next);
    }
  }
  visit(path[0]);
  assert.deepEqual(valid, [route]);
  if (chapter) assert.ok(all > 1, 'clues must affect the answer');
}

const kept = {};
const shapes = new Set();
for (const yard of yards) {
  kept[yard.name] = { day: 7, yard: 1 };
  for (let n = 0; n < count; n++) {
    const board = puzzle(yard, n);
    const { route, gates, size } = board;
    const key = [...route].sort((a,b)=>a-b).join(',');
    assert.ok(!shapes.has(key));
    shapes.add(key);
    assert.equal(new Set(route).size, route.length);
    assert.ok(route.every(i => i >= 0 && i < size * size));
    for (const g of gates) assert.ok(marker(board, g));
    enumerate(board);
    const path = [route[0]];
    for (const next of route.slice(1)) {
      assert.equal(rewindTo(board, path), path.length);
      assert.ok(legal(board, path, next));
      assert.ok(!legal(board, path, path[0]));
      if (path.length === 5) {
        assert.ok(recordWalk(kept, yard, n, path));
        assert.deepEqual(journal(JSON.parse(JSON.stringify(kept)), yard).resume, { number:n, path });
      }
      path.push(next);
    }
    assert.ok(recordWalk(kept, yard, n, path));
    assert.ok(!recordWalk(kept, yard, n, path));
    assert.equal(journal(kept, yard).resume, null);
    assert.equal(journal(kept, yard).total, n + 1);
  }
  assert.equal(kept[yard.name].day, 7);
  assert.equal(kept[yard.name].yard, 1);
}
assert.equal(shapes.size, 108);
assert.equal(bends([0,1,2,7,12,13]), 2);
const yard = yards[0], first = puzzle(yard, 0);
assert.equal(rewindTo(first, [first.route[0], -1]), 1);
const future = { [yard.name]: { jarPaths: { version: 2 } } };
assert.ok(!recordWalk(future, yard, 0, first.route));
assert.deepEqual(future[yard.name].jarPaths, { version: 2 });
for (const number of [-1, 36, '0', 0.5, null]) assert.equal(puzzle(yard, number), null);
for (const path of [[], [999], [first.route[0],first.route[0]], [...first.route,1]]) {
  assert.ok(!recordWalk(kept, yard, 0, path));
  const slot = { version: 1, solved: 'corrupt', pending: {number:0, path} };
  const current = journal({[yard.name]:{jarPaths:slot}},yard);
  assert.equal(current.total, 0);
  assert.equal(current.resume, null);
}
console.log('108 jar puzzles passed independent enumeration and save checks');
