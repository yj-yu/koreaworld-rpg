import test from 'node:test';
import assert from 'node:assert/strict';
import { desk, permutations, fits } from '../../public/journey/first-train/lost-property.js';
import { check, hint, investigation } from '../../public/journey/first-train/claims.js';
import { nights } from '../../public/journey/first-train/nights.js';
import { nextServices } from '../../public/journey/first-train/network.js';
import { openDesk } from '../../public/journey/first-train/claim-cards.js';

function solutions(game) {
  const rows = permutations(game.tickets.map((_, i) => i));
  return [...rows].filter(row => check(game, row).solved);
}

test('every announcement set has exactly one solution and no redundant clues', () => {
  for (const [id, night] of Object.entries(nights)) {
    const fingerprints = new Set();
    for (let round = 0; round < 3; round++) {
      const game = desk(id, round);
      assert.deepEqual(game, desk(id, round));
      const correct = solutions(game);
      assert.equal(correct.length, 1, id);
      const [row] = correct;
      const pairs = row.map((n, i) => [game.tray[i], game.tickets[n].leave, game.tickets[n].from]);
      fingerprints.add(JSON.stringify(pairs.sort()));
      for (let skip = 0; skip < game.clues.length; skip++) {
        const fewer = game.clues.filter((_, i) => i !== skip);
        const possible = [...permutations(row)].filter(p => fewer.every(c => fits(game.tickets, p, c)));
        assert.ok(possible.length > 1);
      }
      for (const t of game.tickets) {
        const services = nextServices(t.from, t.leave, night.delay);
        const service = services.find(r => r.line.id === t.service && r.to === t.to);
        assert.equal(service.wait, 0);
        assert.equal(service.ride, t.duration);
        assert.equal(service.departure + service.ride, t.arrive);
        assert.ok(t.leave >= night.start && t.arrive <= night.deadline);
        assert.ok(!Object.hasOwn(t, 'item'));
      }
    }
    assert.equal(fingerprints.size, 3);
  }
});

test('each hint follows from the indicated subset without revealing a wrong ticket', () => {
  for (const id of Object.keys(nights)) {
    const game = desk(id);
    const [solution] = solutions(game);
    const marks = solution.map(() => -1);
    for (let i = 0; i < solution.length; i++) {
      const tip = hint(game, marks);
      assert.equal(tip.type, 'forced');
      assert.equal(solution[tip.item], tip.ticket);
      const possible = [...permutations(solution)].filter(row =>
        marks.every((n, j) => n === -1 || row[j] === n) &&
        tip.evidence.every(j => fits(game.tickets, row, game.clues[j])));
      assert.ok(possible.length);
      assert.ok(possible.every(row => row[tip.item] === tip.ticket));
      marks[tip.item] = tip.ticket;
    }
    assert.equal(hint(game, marks), null);
  }
});

test('conflicting partial and full matches point to a fix', () => {
  const game = desk('clear');
  const [row] = solutions(game);
  const partial = row.map(() => -1);
  partial[0] = row[1];
  const tip = hint(game, partial);
  assert.deepEqual(tip, { type: 'move', items: [0] });
  [row[0], row[1]] = [row[1], row[0]];
  const wrong = hint(game, row);
  assert.equal(wrong.type, 'clue');
  assert.ok(check(game, row).conflicts.includes(wrong.index));
});

test('swapping two occupied slots and undoing them preserves a one-to-one assignment', () => {
  const book = investigation(desk('clear'), undefined);
  book.place(0, 0);
  book.place(1, 1);
  book.place(0, 1);
  assert.deepEqual(book.marks, [1, 0, -1, -1]);
  assert.ok(book.undo());
  assert.deepEqual(book.marks, [0, 1, -1, -1]);
  book.place(3, 1);
  assert.deepEqual(book.marks, [0, -1, -1, 1]);
  book.place(3, -1);
  assert.deepEqual(book.marks, [0, -1, -1, -1]);
  assert.equal(book.place(1, 4), false);
  assert.equal(book.place(-1, 1), false);
  assert.equal(book.warning, 'temporary');
});

test('desk saves are scoped by night and round and cannot override a future version', () => {
  const db = new Map();
  const store = { getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, v) };
  const game = desk('wake', 2);
  const first = investigation(game, store);
  const competing = investigation(game, store);
  const [row] = solutions(game);
  first.ask();
  row.forEach((n, i) => first.place(i, n));
  competing.place(0, 1);
  assert.equal(competing.warning, 'changed');
  assert.equal(first.undo(), false);
  const second = investigation(game, store);
  assert.ok(second.cleared);
  assert.equal(second.hints, 1);
  assert.equal(second.ask(), null);
  assert.equal(investigation(desk('wake'), store).cleared, false);
  assert.equal(investigation(desk('clear', 2), store).cleared, false);
  const key = [...db.keys()][0];
  db.set(key, '{"v":2}');
  const legacy = investigation(game, store);
  legacy.place(0, 1);
  assert.equal(legacy.warning, 'unreadable');
  assert.equal(db.get(key), '{"v":2}');
});

test('desk buttons can complete a case in either language and reopen the record', () => {
  for (const english of [false, true]) {
    const cases = new Map();
    let rows, back = 0;
    const draw = render => {
      rows = [];
      render((done, head, text, actions = []) => {
        const all = [head, text, ...actions.map(a => a[0])].join(' ');
        if (english) assert.doesNotMatch(all, /[가-힣]/);
        assert.doesNotMatch(all, /undefined|NaN|\{[ab]\}/);
        rows.push({ done, head, actions });
      });
    };
    openDesk({ id: 'rain', english, cases, draw, back: () => back++ });
    rows[1].actions[0][1]();
    const game = desk('rain');
    const [row] = solutions(game);
    rows[0].actions.at(-1)[1]();
    rows[0].actions[0][1]();
    row.forEach((n, i) => {
      rows[game.clues.length + 1 + i].actions[0][1]();
      rows[n + 1].actions[0][1]();
    });
    assert.ok(rows[0].done);
    rows[0].actions[0][1]();
    assert.ok(rows[1].done);
    rows[0].actions[0][1]();
    assert.equal(back, 1);
  }
});
