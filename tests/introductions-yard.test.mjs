import test from 'node:test';
import assert from 'node:assert/strict';
import {
  layout, docks, newCart, moves, roll, route, reach, interact, receipt, cartReplay, finished, maxActions,
} from '../public/god/introductions/south-docks.js';
import { startTrip, travel, retrace, encounters, choices } from '../public/god/introductions/south-road.js';
import { yard } from '../public/god/introductions/south-yard.js';

// Independent move-by-move BFS checks the shorter interaction search.
function minimum(board) {
  const pending = [{ s: newCart(board), n: 0 }];
  const seen = new Set();
  for (const { s, n } of pending) {
    if (finished(board, s)) return n;
    const key = s.pos + '/' + s.stack + '/' + [...s.delivered].sort().join('');
    if (seen.has(key)) continue;
    seen.add(key);
    for (const k of [...moves, 'X']) {
      const next = roll(board, s, k);
      if (next) pending.push({ s: next, n: n + 1 });
    }
  }
  return null;
}

test('all nine workplaces have outbound and return jobs with attainable par scores', () => {
  assert.deepEqual(Object.keys(docks).sort(), Object.keys(encounters).sort());
  const maps = new Set();
  for (const id in docks) {
    const rows = docks[id][4];
    assert.ok(rows.every(row => row.length === 6));
    for (const second of [false, true]) {
      const { board, par } = yard(id, second);
      const code = route(board, newCart(board));
      assert.ok(!maps.has(board.tiles));
      maps.add(board.tiles);
      assert.equal(board.tiles.split('@').length, 2);
      for (const c of board.goods) {
        assert.equal(board.tiles.split(c).length, 2);
        assert.equal(board.tiles.split(c.toLowerCase()).length, 2);
      }
      assert.equal(minimum(board), par, id);
      assert.equal(code.length, par);
      assert.ok(code.length < maxActions);
      assert.equal(receipt(board, code).bonus, 1200);
      assert.equal(receipt(board, code + 'X'), null);
      assert.equal(receipt(board, code.slice(0, -1)), null);
      assert.equal(route(board, cartReplay(board, code)), '');
      for (let i = 0; i < code.length; i++) {
        const turn = cartReplay(board, code.slice(0, i));
        assert.equal(route(board, turn).length, code.length - i);
      }
    }
  }
  assert.equal(maps.size, 18);
});

test('tapping never picks up in passing, and the cart unloads in reverse order', () => {
  const b = layout('seoul');
  const s = newCart(b);
  assert.equal(roll(b, s, 'L'), null);
  assert.equal(roll(b, s, 'U'), null);
  const batch = cartReplay(b, 'DDXUURRX');
  assert.equal(batch.stack, 'BA');
  const here = cartReplay(b, 'DDXUURRX' + reach(b, batch).get(17));
  assert.equal(interact(b, here), 'buried');
  assert.equal(roll(b, here, 'X'), null);
  const noLoad = cartReplay(b, 'RRRRR');
  assert.equal(noLoad.stack, '');
  assert.equal(interact(b, noLoad), 'missing');
  assert.equal(roll(b, noLoad, 'R'), null);
  assert.equal(roll(b, noLoad, 'X'), null);
});

test('the orchard crossing is unreachable with two loads, undoing one pickup restores the way', () => {
  const b = layout('sejong');
  const s = cartReplay(b, 'UUXDDDD');
  assert.equal(interact(b, s), 'load');
  assert.ok(reach(b, s).has(15));
  const stuck = roll(b, s, 'X');
  assert.equal(reach(b, stuck).has(15), false);
  assert.equal(route(b, stuck), null);
  assert.ok(route(b, s));
});

test('only a completed replay for the current job earns a bonus, with ordinary costs and work limits', () => {
  const b = layout('seoul'), back = layout('seoul', true);
  const moves = route(b, newCart(b)), returns = route(back, newCart(back));
  const start = startTrip();
  const simple = travel(start, 'work');
  assert.equal(travel(start, 'dock-' + returns), null);
  const id = 'dock-' + moves;
  const first = travel(start, id);
  assert.equal(first.money, simple.money + 1200);
  assert.equal(first.time, simple.time);
  assert.equal(first.stamina, simple.stamina);
  assert.equal(first.shifts, 1);
  assert.deepEqual(first.met, ['seoul']);
  assert.equal(travel(first, id), null);
  const second = travel(first, 'dock-' + returns);
  assert.deepEqual(second, retrace([id, 'dock-' + returns]));
  assert.equal(second.money, 21220);
  assert.equal(second.log[1].handling.second, true);
  assert.equal(choices(second).find(a => a.id === 'work').reason, 'quota');
  assert.equal(travel(second, id), null);
  assert.equal(travel(second, 'dock-' + returns), null);
  const next = travel(second, 'room');
  assert.equal(travel(next, id).log.at(-1).handling.second, false);
  assert.equal(travel({ ...start, stamina: 2 }, id), null);
  assert.equal(travel({ ...start, time: 1140 }, id), null);
  assert.deepEqual(startTrip(), start);
});

test('bonus tiers follow actual moves, not caller-supplied amounts', () => {
  const b = layout('seoul'), moves = route(b, newCart(b));
  assert.equal(receipt(b, 'RL' + moves).bonus, 900);
  assert.equal(receipt(b, 'RLRLRL' + moves).bonus, 600);
  for (const bad of [moves + 'R', moves + 'X', 'U' + moves, moves.toLowerCase(),
    'RL'.repeat(100) + moves, 'constructor', '1200', '']) {
    assert.equal(travel(startTrip(), 'dock-' + bad), null);
  }
  for (const invalid of [null, [], { code: moves, bonus: 99000 }]) assert.equal(receipt(b, invalid), null);
});
