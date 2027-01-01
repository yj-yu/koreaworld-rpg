import assert from 'node:assert/strict';
import { forms } from '../public/journey/kiln/commissions.js';
import { patterns } from '../public/journey/kiln/ornament.js';
import { stock, recipe, commission } from '../public/journey/kiln/blueprint.js';
import { at, lines, puzzle, souvenir, blank, compatible } from '../public/journey/kiln/light/grid.js';
import { ticket, readTicket, compare, pack, expand } from '../public/journey/kiln/light/exchange.js';
import { notebook } from '../public/journey/kiln/light/log.js';

function put(marks, i, value) {
  return marks.slice(0, i) + value + marks.slice(i + 1);
}

// Recreate every legal placement directly from a run list, independently
// of the pattern catalogue. A zero is the only allowed empty run.
function place(length, numbers) {
  if (!numbers.length || numbers[0] === 0) return ['0'.repeat(length)];
  const [n, ...rest] = numbers;
  const outputs = [];
  for (let start = 0; start + n <= length; start++) {
    const prefix = '0'.repeat(start) + '1'.repeat(n) + (rest.length ? '0' : '');
    if (prefix.length > length) continue;
    for (const suffix of place(length - prefix.length, rest)) outputs.push(prefix + suffix);
  }
  return outputs;
}

function solve(game, marks) {
  const choices = game.clues.map(line => place(line.ids.length, line.label.split(' ').map(Number)));
  let changed;
  do {
    changed = false;
    for (const { ids, n } of game.clues) {
      choices[n] = choices[n].filter(bits => ids.every((i, j) => marks[i] === '?' || bits[j] === marks[i]));
      assert.ok(choices[n].length);
      ids.forEach((i, j) => {
        if (marks[i] === '?' && choices[n].every(bits => bits[j] === choices[n][0][j])) {
          marks = put(marks, i, choices[n][0][j]);
          changed = true;
        }
      });
    }
  } while (changed);
  return marks;
}

let tested = 0, pins = 0;
for (const { shape } of forms) {
  for (const { bands } of [...patterns, { bands: Array(3).fill('00000000') }]) {
    for (let turn = 0; turn < 8; turn++) {
      const id = recipe({ ...stock(), shape, bands, shift: turn % 3, paint: turn % 5 });
      const game = puzzle(id, turn);
      assert.equal(solve(game, game.initial), game.solution);
      for (const [i, value] of [...game.initial].entries()) {
        if (value === '?') continue;
        assert.notEqual(solve(game, put(game.initial, i, '?')), game.solution);
        pins++;
      }
      let marks = game.initial;
      while (marks !== game.solution) {
        const { line, valid, i, value } = game.hint(marks);
        assert.equal(marks[i], '?');
        assert.ok(valid.length && valid.every(bits => bits[line.ids.indexOf(i)] === value));
        assert.equal(value, game.solution[i]);
        marks = put(marks, i, value);
      }
      assert.equal(game.hint(marks), null);
      assert.ok(commission(souvenir(game, marks, turn)));
      assert.equal(souvenir(game, game.initial, turn), null);
      assert.equal(readTicket(ticket(game, marks)).marks, marks);
      tested++;
    }
  }
}
assert.ok(pins);
assert.equal(at(47), 'H6');
assert.equal(lines.length, 14);
const game = puzzle(recipe(stock()), 0);
const i = game.initial.indexOf('?');
const j = game.initial.lastIndexOf('?');
assert.equal(puzzle(game.id, 8), null);
assert.equal(puzzle('bad', 1), null);
assert.equal(compatible(game, blank), false);
const wrong = put(game.initial, i, String(1 - Number(game.solution[i])));
assert.deepEqual(game.hint(wrong), { i, value: '?' });
const other = put(put(game.initial, i, game.solution[i]), j, '0');
const text = ticket(game, other);
const packet = readTicket(text.toLowerCase());
assert.equal(packet.marks, other);
for (let k = 0; k < text.length; k++) {
  assert.equal(readTicket(put(text, k, text[k] === 'A' ? 'B' : 'A')), null);
}
for (const bad of [null, {}, 'a'.repeat(101), text + '-', '', game.id]) assert.equal(readTicket(bad), null);
assert.equal(expand(pack(other)), other);
assert.equal(expand('9'.repeat(16)), null);
assert.equal(compare(puzzle(game.id, 1), wrong, packet), null);
const diff = compare(game, wrong, packet);
assert.deepEqual(diff.additions, [j]);
assert.deepEqual(diff.conflicts, [i]);
assert.equal(diff.resolve(new Map()), null);
for (const [take, cell] of [['mine', wrong[i]], ['theirs', other[i]], ['clear', '?']]) {
  assert.equal(diff.resolve(new Map([[i, take]])), put(other, i, cell));
}

const book = { row: { x: 2, z: 6 }, orders: [{ key: 'glass' }] };
let raw = null;
const storage = { getItem: () => raw, setItem: (_, value) => { raw = value; } };
const a = notebook(book, storage).visit(game);
assert.equal(a.mark(game.initial.indexOf('1'), '?'), false);
assert.ok(a.mark(i, wrong[i]));
const before = a.preview(packet);
assert.ok(a.mark(j, '1'));
assert.equal(before.accept(new Map([[i, 'theirs']])), false);
assert.ok(a.undo());
assert.ok(a.preview(packet).accept(new Map([[i, 'theirs']])));
assert.equal(a.marks, other);
assert.ok(a.undo());
assert.equal(a.marks, wrong);
const b = notebook(book, storage).visit(game);
assert.ok(b.redo());
assert.equal(b.marks, other);
a.reset();
assert.equal(a.mode, 'stale');
const log = notebook(book, storage);
for (let n = 0; n < 9; n++) {
  const round = log.visit(puzzle(recipe({ ...stock(), size: n % 5 }), n % 8));
  const cell = round.marks.indexOf('?');
  for (let k = 0; k < 103; k++) round.mark(cell, String(k % 2));
}
assert.ok(raw.length < 24000);
assert.equal(notebook(book, storage).list.length, 8);
assert.equal(log.list[0].pages.length, 97);
const damaged = JSON.parse(raw);
damaged.data[0].pages[0] = 'bad';
raw = JSON.stringify(damaged);
const copy = raw;
const protectedRound = notebook(book, storage).visit(game);
protectedRound.mark(i, '1');
assert.equal(protectedRound.mode, 'protected');
assert.equal(raw, copy);
console.log('Light windows', tested, 'independently solved;', pins, 'essential lead panes;', text.length, 'typo tests');
