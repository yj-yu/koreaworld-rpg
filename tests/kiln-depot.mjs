import { certify, designer, diagram, pack, parse, issue } from "../public/journey/kiln/depot/blueprint.js";
import assert from 'node:assert/strict';
import {
  alphabet, floor, delivered, step, walks, choices, limit, replay, shift,
} from '../public/journey/kiln/depot/floor.js';
import { navigator } from '../public/journey/kiln/depot/routes.js';
import { boards, pars, manifest, review, decode, result, encode } from '../public/journey/kiln/depot/manifest.js';

function finish(worker) {
  let value;
  do value = worker.next(); while (!value.done);
  return value.value;
}

// Independent search by individual steps. Walking adds to the current
// layer, pushing advances to the next. No reverse table or region collapse.
function minimum(board) {
  const seen = new Set();
  let layer = [[board.start.porter, ...board.start.boxes]];
  for (let count = 0; layer.length; count++) {
    const next = [];
    for (const state of layer) {
      const key = state.reduce((id, pos) => id * 100 + pos, 0);
      if (seen.has(key)) continue;
      seen.add(key);
      if (board.docks.every((dock, i) => state[i + 1] === dock)) return count;
      for (const offset of [-1, 1, -board.width, board.width]) {
        const valid = i => i >= 0 && i < board.map.length && board.map[i] !== '#' &&
          (Math.abs(offset) > 1 || Math.floor(i / board.width) === Math.floor((i - offset) / board.width));
        const dest = state[0] + offset;
        if (!valid(dest)) continue;
        const copy = state.slice();
        copy[0] = dest;
        const crate = state.indexOf(dest);
        if (crate < 0) layer.push(copy);
        else if (valid(dest + offset) && !state.includes(dest + offset)) {
          copy[crate] = dest + offset;
          next.push(copy);
        }
      }
    }
    layer = next;
  }
  return Infinity;
}

assert.equal(boards.length, 12);
assert.equal(pars.length, boards.length);
for (const rows of [[], ['..'], ['@@Aa'], ['@.Bb'], ['@Aa!'], ['@AAa'], ['@Aaa'],
  ['@A.', 'a.'], ['@....A...a'], ['@A'], ['@a']]) assert.equal(floor(rows), null);
const basic = boards[0];
const start = basic.start;
assert.equal(step(basic, start, 3), null);
assert.equal(step(basic, start, 0), null);
assert.equal(step(basic, start, 0.1), null);
assert.equal(step(basic, start, 4), null);
assert.equal(step(floor(['@ABab']), floor(['@ABab']).start, 1), null);
assert.equal(replay(basic, 'R?'), null);
assert.equal(replay(basic, 'R'.repeat(limit + 1)), null);
assert.equal(replay(basic, 'RRL'), null);
assert.equal(replay(basic, 'RR').pushes, 2);
assert.equal(replay(basic, 'RR').moves, 2);
assert.equal(walks(basic, start).size, 1);
assert.deepEqual(choices(basic, replay(basic, 'RR')), []);
assert.equal(finish(navigator(basic).plan(start, 0)).exhausted, true);
const corner = floor(['A..', '.@.', '..a']);
assert.equal(navigator(corner).trapped(corner.start), 0);
assert.equal(finish(navigator(corner).plan(corner.start)).blocked, true);
const sealed = floor(['@....', '##.##', '#.A.#', '#.a.#']);
assert.equal(finish(navigator(sealed).plan(sealed.start)).pushes, 1);
const isolated = floor(['@####', '#####', '#.A.a', '#####']);
assert.equal(navigator(isolated).trapped(isolated.start), -1);
assert.equal(finish(navigator(isolated).plan(isolated.start)).blocked, true);

let saved = '';
const storage = { getItem: () => saved, setItem: (_, text) => { saved = text; } };
const game = manifest(storage);
for (const [i, board] of boards.entries()) {
  const nav = navigator(board);
  const best = finish(nav.plan(board.start));
  assert.equal(best.pushes, pars[i]);
  assert.equal(minimum(board), pars[i]);
  assert.ok(best.path.startsWith(best.first.path));
  assert.equal(result(i, best.path).perfect, true);
  assert.deepEqual(decode(encode(i, best.path)), { index: i, path: best.path });
  assert.ok(game.open(i));
  assert.ok(game.play('apply', best.first.path));
  assert.deepEqual(game.state, best.first.state);
  assert.ok(game.play('undo'));
  assert.ok(game.play('redo'));
  assert.ok(game.play('apply', best.path.slice(best.first.path.length)));
  assert.ok(game.complete);
  assert.equal(game.best.path, best.path);
  assert.deepEqual(manifest(storage).state, game.state);
  const film = review(i, best.path);
  let state = board.start;
  for (const letter of best.path) {
    const available = choices(board, state);
    for (const candidate of available) {
      assert.deepEqual(replay(board, candidate.path, state), candidate.state);
    }
    const after = step(board, state, alphabet.indexOf(letter));
    if (after.pushes > state.pushes) {
      assert.ok(film.forward());
      assert.deepEqual(film.state, after);
    }
    state = after;
  }
  assert.ok(delivered(board, state));
  assert.equal(film.forward(), false);
  assert.equal(film.seek(1.2), false);
  assert.ok(film.back());
  assert.ok(film.seek(0));
  assert.equal(film.prefix, '');
  assert.ok(game.open(i, ''));
  assert.equal(game.best.path, best.path);
  assert.equal(game.complete, false);
  console.log(i + 1, best.pushes, best.visited);
}
assert.equal(game.next(), 0);
assert.equal(game.records.filter(record => record.perfect).length, 12);
assert.equal(game.open(100), false);
assert.equal(game.open(2, 'Z'), false);
assert.equal(game.play('constructor'), false);
assert.equal(game.play('apply', ''), false);
assert.equal(game.index, 11);
const attempt = shift(basic);
assert.ok(attempt.apply('RR'));
assert.ok(attempt.undo());
assert.ok(attempt.apply('R'));
assert.equal(attempt.redo(), false);
assert.equal(attempt.walk(0), false);
assert.equal(attempt.path, 'R');
assert.equal(review(0, 'LL'), null);
for (const bad of [null, 4, '', 'DEP1/0/R/U', 'DEP1/01/', 'DEP1/99/', 'DEP1/0/ZZ',
  'DEP1/0/RRL', 'DEP1/0/RR\n', 'DEP2/0/RR', 'DEP1/0/' + 'L'.repeat(2000)]) {
  assert.equal(decode(bad), null);
}
saved = '{"index":91,"records":[{"path":"U","best":"R"}]}';
assert.equal(manifest(storage).best, null);
assert.equal(manifest(storage).index, 0);
saved = '{';
assert.equal(manifest(storage).path, '');
const denied = manifest({ getItem() { throw Error(); }, setItem() { throw Error(); } });
assert.ok(denied.play('apply', 'RR'));
assert.equal(denied.stored, false);
assert.ok(denied.complete);

assert.equal(diagram(null), null);
assert.equal(diagram(['..']), null);
assert.equal(issue(['@..a', '.A..', '...a', '....']), 'duplicate');
assert.equal(issue(['....', '.A.a', '....', '....']), 'porter');
assert.equal(issue(['@...', '.A.a', '.C.c', '....']), 'B');
assert.equal(issue(['@...', '.A.a', '.B.b', 'C...']), 'C');
assert.equal(pack(['@...', '.A..', '....', '....']), null);
assert.equal(parse('KDP1/@.../.A.a/..../....\n'), null);
const design = designer(basic.rows);
assert.equal(design.mark(-1, '#'), false);
assert.equal(design.mark(0, 'x'), false);
assert.equal(design.resize(10, 4), false);
assert.equal(design.canUndo, false);
assert.ok(design.mark(10, '#'));
assert.equal(issue(design.rows), 'porter');
assert.ok(design.undo());
assert.ok(design.redo());
assert.ok(design.undo());
assert.ok(design.mark(5, '@'));
assert.equal(design.rows[2][0], '.');
assert.equal(design.canRedo, false);
assert.ok(design.undo());
assert.ok(design.resize(9, 9));
assert.equal(design.rows[0].length, 9);
assert.ok(design.undo());
assert.deepEqual(design.rows, basic.rows);
const jam = ['A...', '.@..', '..a.', '....'];
assert.equal(finish(certify(jam)).problem, 'blocked');
assert.equal(finish(certify(basic.rows, 0)).problem, 'limit');
assert.equal(finish(certify(['...'])).problem, 'size');
for (const [i, board] of boards.entries()) {
  const editor = designer(board.rows);
  assert.deepEqual(parse(pack(editor.rows)), board.rows);
  for (let turn = 0; turn < 4; turn++) editor.rotate();
  assert.deepEqual(editor.rows, board.rows);
  editor.flip();
  editor.rotate();
  const plan = finish(certify(editor.rows));
  assert.equal(plan.par, pars[i]);
  assert.ok(delivered(plan.board, replay(plan.board, plan.path)));
  assert.deepEqual(parse(plan.code), editor.rows);
}
