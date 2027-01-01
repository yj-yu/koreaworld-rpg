import test from 'node:test';
import assert from 'node:assert/strict';
import { journal, decode } from '../../public/journey/first-train/journal.js';
import { openNight } from '../../public/journey/first-train/index.js';

function memory() {
  const map = new Map();
  return {
    getItem: k => map.get(k) ?? null,
    setItem: (k, value) => map.set(k, value)
  };
}

test('replay restores an in-flight errand, the best finish survives undo', () => {
  const store = memory();
  const first = journal('clear', store);
  first.act('take/bread');
  first.act('walk/hapjeong');
  const second = journal('clear', store);
  assert.deepEqual(second.state, first.state);
  second.act('give');
  second.act('taxi');
  const finish = second.state;
  assert.equal(finish.at, 'home');
  assert.equal(second.rewind(1), true);
  const last = journal('clear', store);
  assert.equal(last.state.carry, 'bread');
  assert.deepEqual(last.best, finish);
  assert.equal(last.rewind(-1), false);
  assert.equal(last.rewind(2), false);
  assert.equal(journal('rain', store).moves.length, 0);
});

test('a stale writer never erases a newer choice', () => {
  const store = memory();
  const left = journal('relay', store);
  const right = journal('relay', store);
  left.act('take/bread');
  right.act('walk/sangsu');
  assert.equal(right.warning, 'changed');
  right.act('rest');
  assert.deepEqual(journal('relay', store).moves, ['take/bread']);
});

test('corrupt, newer and oversize records stay untouched', () => {
  const raw = JSON.stringify({ v: 2, id: 'clear', moves: [] });
  const store = { getItem: () => raw, setItem: assert.fail };
  const book = journal('clear', store);
  book.act('wait');
  assert.equal(book.warning, 'unreadable');
  for (const data of [
    { moves: ['walk/home'] },
    { moves: ['press/home', 'rest'] },
    { moves: [null] },
    { moves: [], best: ['rest'] },
    { moves: ['rest'], id: 'rain' },
    { moves: Array(206).fill('rest') }
  ]) {
    assert.throws(() => decode('clear', JSON.stringify({ v: 1, id: 'clear', ...data })));
  }
  assert.throws(() => decode('clear', ' '.repeat(8193)));
  const temporary = journal('clear', undefined);
  temporary.act('press/home');
  assert.equal(temporary.warning, 'temporary');
  assert.equal(temporary.state.at, 'home');
});

for (const english of [false, true]) {
  test('card flow, stale double click, rewind and resume in ' + (english ? 'English' : 'Korean'), () => {
    let rows = [];
    const storage = memory();
    const open = () => openNight({
      storage, english, back() {},
      reset() { rows = []; },
      addCard(done, title, text, buttons) {
        const all = [title, text, ...buttons.map(([label]) => label)].join(' ');
        assert.doesNotMatch(all, /undefined|NaN/);
        if (english) assert.doesNotMatch(all, /[가-힣]/);
        rows.push({ done, title, text, buttons });
      }
    });
    open();
    rows[1].buttons[0][1]();
    const ride = rows.find(r => r.title === (english ? 'Printworks bus → Home in Mullae' : '인쇄소 버스 → 문래동 집'));
    const click = ride.buttons[0][1];
    click();
    click();
    assert.equal(rows[0].done, true);
    assert.equal(journal('clear', storage).moves.length, 1);
    rows[0].buttons[2][1]();
    rows[1].buttons[0][1]();
    rows[0].buttons[1][1]();
    assert.equal(rows[0].done, false);
    open();
    assert.equal(rows[1].done, true);
    assert.equal(journal('clear', storage).moves.length, 0);
  });
}
