import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faces, compass, roll, opposite, orient } from '../../../public/journey/moving-day/post/stamps/cube.js';
import { board, side, cells } from '../../../public/journey/moving-day/post/stamps/boards.js';
import { capacity, start, complete, preview, replay, stamped } from '../../../public/journey/moving-day/post/stamps/game.js';
import { shortest } from '../../../public/journey/moving-day/post/stamps/solver.js';
import { album, restore, update, current, score, bestResult } from '../../../public/journey/moving-day/post/stamps/album.js';

test('all 24 orientations roll onto the indicated side and preserve opposite faces', () => {
  assert.equal(faces.length, 24);
  assert.equal(new Set(faces.map(f => f.join())).size, 24);
  const oppositeMark = [2, 3, 0, 1, 5, 4];
  for (const [pose, row] of faces.entries()) {
    assert.deepEqual([...row].sort(), [0, 1, 2, 3, 4, 5]);
    assert.equal(row[4], oppositeMark[row[5]]);
    for (let d = 0; d < 4; d++) {
      const forward = roll(pose, d);
      assert.equal(faces[forward][5], row[d]);
      assert.equal(faces[forward][d], row[4]);
      assert.equal(roll(forward, opposite(d)), pose);
      assert.equal(roll(roll(roll(forward, d), d), d), pose);
    }
  }
  assert.notEqual(orient('NE'), orient('EN'));
  assert.throws(() => orient('!'), RangeError);
});

test('bakery walk-through prints Sun, Moon, then reaches the envelope', () => {
  const sheet = board(0, 0);
  const first = preview(sheet, start(sheet), 'N');
  assert.equal(first.mark, 0);
  assert.equal(first.event, 'print');
  const second = preview(sheet, first.next, 'E');
  assert.equal(second.mark, 1);
  assert.equal(second.event, 'return');
  const end = replay(sheet, 'NENNNEEE');
  assert.ok(complete(sheet, end));
  assert.equal(preview(sheet, end, 'W').blocked, 'done');
  assert.equal(replay(sheet, 'NENNNEEEW'), null);
});

test('returning via a loop can change the bottom face at the same square', () => {
  const sheet = board(0, 0);
  const state = replay(sheet, 'ENWS');
  assert.equal(state.cell, sheet.start);
  assert.notEqual(state.pose, sheet.pose);
  assert.equal(preview(sheet, replay(sheet, 'E'), 'N').event, 'wrong');
  assert.equal(preview(sheet, replay(sheet, 'EEEENNN'), 'N').event, 'early');
  assert.equal(replay(sheet, 'NEW').ink, 3);
});

test('expert sheets require ordered prints even when the bottom face matches', () => {
  const sheet = board(0, 0);
  const state = { cell: 20, pose: sheet.pose, ink: 0 };
  // Isolate the order rule with the correct orientation for entering B.
  const before = preview(sheet, state, 'N').next;
  const pending = { ...before, ink: 0 };
  assert.equal(preview(sheet, pending, 'E').event, 'print');
  assert.equal(preview({ ...sheet, ordered: true }, pending, 'E').event, 'order');
});

test('missing paper and board edges block movement without consuming a roll', () => {
  const sheet = board(0, 1);
  assert.equal(preview(sheet, start(sheet), 'S').blocked, 'edge');
  assert.equal(preview(sheet, start(sheet), 'W').blocked, 'edge');
  assert.equal(preview(sheet, replay(sheet, 'EE'), 'N').blocked, 'edge');
  for (const invalid of ['', 'NE', 'n', -1, {}, null]) {
    assert.equal(preview(sheet, start(sheet), invalid).blocked, 'invalid');
  }
  const book = album(0, 1);
  assert.equal(update(sheet, book, 'W'), book);
});

const distances = [
  [8, 20, 58], [12, 20, 48], [8, 30, 52], [10, 22, 38],
  [10, 26, 54], [10, 24, 50], [14, 26, 42], [8, 30, 38]
];

function topology(sheet) {
  assert.equal(sheet.grid.length, cells);
  assert.equal(sheet.targets.length, (sheet.mode + 1) * 2);
  assert.equal(sheet.grid.split('@').length, 2);
  assert.equal(sheet.grid.split('!').length, 2);
  assert.equal(new Set(sheet.targets.map(t => t.cell)).size, sheet.targets.length);
  assert.ok((sheet.all + 1) * cells * faces.length <= 65536);
  for (let cell = 0; cell < cells; cell++) {
    if (sheet.grid[cell] === '#') continue;
    for (let d = 0; d < compass.length; d++) {
      const next = sheet.neighbors[cell][d];
      if (next === -1) continue;
      assert.notEqual(sheet.grid[next], '#');
      assert.equal(sheet.neighbors[next][opposite(d)], cell);
      const dx = Math.abs(next % side - cell % side);
      const dy = Math.abs(Math.floor(next / side) - Math.floor(cell / side));
      assert.equal(dx + dy, 1);
    }
  }
}

for (const [level, row] of distances.entries()) {
  for (const [mode, distance] of row.entries()) {
    const sheet = board(level, mode);
    test(sheet.title[1] + ' / sheet ' + (mode + 1) + ' can be printed and resumed', () => {
      topology(sheet);
      let book = album(level, mode);
      const path = shortest(sheet, start(sheet));
      assert.equal(path.length, distance);
      let state = start(sheet);
      let impressions = 0;
      for (const cmd of path) {
        const move = preview(sheet, state, cmd);
        if (move.next.ink !== state.ink) {
          const index = sheet.at[move.next.cell];
          assert.equal(move.mark, sheet.targets[index].mark);
          assert.ok(!stamped(state, index));
          assert.ok(stamped(move.next, index));
          if (sheet.ordered) assert.equal(index, impressions);
          impressions++;
        }
        book = update(sheet, book, cmd);
        state = move.next;
        const copy = restore(level, JSON.parse(JSON.stringify(book)));
        assert.deepEqual(current(sheet, copy), state);
      }
      assert.equal(impressions, sheet.targets.length);
      assert.ok(complete(sheet, state));
      assert.equal(shortest(sheet, state), '');
      assert.equal(book.books[mode].best, path);
      assert.deepEqual(bestResult(book), { score: 100, moves: distance });
      const earlier = replay(sheet, path.slice(0, -3));
      assert.equal(shortest(sheet, earlier).length, 3);
    });
  }
}

test('hints from an unexpected route find a valid continuation deterministically', () => {
  const sheet = board(3, 1);
  const state = replay(sheet, 'SSSNN');
  const path = shortest(sheet, state);
  assert.equal(shortest(sheet, state), path);
  assert.ok(complete(sheet, replay(sheet, 'SSSNN' + path)));
  const disconnected = { ...sheet, neighbors: sheet.neighbors.map(() => [-1, -1, -1, -1]) };
  assert.equal(shortest(disconnected, state), null);
});

test('album validates redo and previous best instead of trusting supplied scores', () => {
  const seed = album(0);
  assert.deepEqual(restore(0, { ...seed, score: 100 }), seed);
  assert.equal(restore(1, seed), null);
  for (const patch of [{ mode: -1 }, { mode: 3 }, { v: 2 }, { books: [null] }]) {
    assert.equal(restore(0, { ...seed, ...patch }), null);
  }
  for (const patch of [
    { cursor: 1 }, { cursor: -.5 }, { path: 'NNX' }, { path: 'W' },
    { path: 'NS'.repeat(capacity) }, { path: [] }, { best: 'NN' },
    { path: 'NENNNEEE' }, { best: 'NENNNEEEW' }, { path: 'NENNNEEE', best: 'NSNENNNEEE' }
  ]) {
    const pages = seed.books.slice();
    pages[0] = { ...pages[0], ...patch };
    assert.equal(restore(0, { ...seed, books: pages }), null);
  }
});

test('branching after undo removes future moves and restarting keeps souvenirs', () => {
  const sheet = board(0, 0);
  let book = album(0);
  const walk = path => {
    for (const command of path) book = update(sheet, book, command);
  };
  walk('NSNENNNEEE');
  assert.deepEqual(bestResult(book), { score: 98, moves: 10 });
  book = update(sheet, book, 'undo');
  assert.equal(book.books[0].cursor, 9);
  book = update(sheet, restore(0, book), 'redo');
  assert.equal(book.books[0].cursor, 10);
  book = update(sheet, update(sheet, book, 'undo'), 'S');
  assert.ok(book.books[0].path.endsWith('S'));
  assert.ok(!complete(sheet, current(sheet, book)));
  book = update(sheet, book, 'restart');
  assert.equal(book.books[0].best, 'NSNENNNEEE');
  walk('NENNNEEE');
  assert.equal(book.books[0].best, 'NENNNEEE');
  assert.equal(score(8, 120).score, 40);
});

test('difficulty pages remain independent and the strongest completed result is submitted', () => {
  let book = album(1);
  assert.equal(bestResult(book), null);
  for (const mode of [2, 0, 1]) {
    const sheet = board(1, mode);
    book = { ...book, mode };
    const path = shortest(sheet, start(sheet));
    for (const cmd of path) book = update(sheet, book, cmd);
    book = restore(1, JSON.parse(JSON.stringify(book)));
    assert.equal(book.books[mode].best, path);
  }
  assert.deepEqual(bestResult(book), { score: 100, moves: 12 });
  assert.ok(book.books.every(page => page.best));
  assert.ok(JSON.stringify(book).length < 32768);
});
