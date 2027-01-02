import assert from 'node:assert/strict';
import { halls, rounds, seats, capacity } from '../public/journey/kiln/auction/catalogue.js';
import { plan } from '../public/journey/kiln/auction/curators.js';
import { setup, table, program, seatOrder, overall, opponents } from '../public/journey/kiln/auction/table.js';
import { encodeTable, decodeTable, checkpoint } from '../public/journey/kiln/auction/table-code.js';
import { accountReport, rivalry, awards } from '../public/journey/kiln/auction/audit.js';
import { judge } from '../public/journey/kiln/auction/session.js';

for (const config of [[6, 1], [0, 10000], [0, -1], [1, 0, 1], [1, 0, 4], [1, 0, 3, 2],
  [1, 0, 3, 3, 'partial'], [1, 0, 3, 3, 'guided', 'anything']]) {
  assert.equal(setup(...config), null);
}
assert.equal(table(null), null);
assert.equal(decodeTable('KAT1/0.1.3.1.1.2//'), null);
assert.equal(decodeTable('KAT1/0.1.3.1.1.2/0.0.0,0.0.0,0.0.0:0,1,2'), null);
assert.equal(decodeTable('KAT1/0.1.3.1.1.2/00.0.0,0.0.0,0.0.0'), null);
assert.equal(decodeTable('KAT1/0.1.3.1.1.2/42.42.0,0.0.0,0.0.0'), null);
assert.equal(decodeTable('KAT1/0.1.3.1.1.2/0.0.0,0.0.0,0.0.0-'), null);
assert.equal(decodeTable('KAT1/0.1.3.1.1.2/0.0.0,0.0.0'), null);
assert.equal(decodeTable('/'.repeat(800)), null);
assert.equal(decodeTable(null), null);
assert.equal(decodeTable({}), null);

function send(room, values) {
  const before = encodeTable(room);
  const visible = JSON.stringify(room.state);
  const current = room.seat;
  assert.equal(room.seal(current, values), false);
  assert.ok(room.unlock());
  assert.equal(room.unlock(), false);
  assert.ok(room.hide());
  assert.equal(room.hide(), false);
  assert.ok(room.unlock());
  assert.equal(room.seal((current + 1) % seats, values), false);
  assert.equal(room.seal(current, [9999]), false);
  assert.equal(room.seal(current, Array(3)), false);
  assert.ok(room.seal(current, values));
  assert.equal(room.seal(current, values), false);
  assert.equal(JSON.stringify(room.state), visible);
  assert.equal(encodeTable(room), before);
  assert.equal(room.hide(), false);
  if (room.phase === 'cover') assert.equal(room.reveal(), false);
}

function checkResult(room) {
  const game = room.games.at(-1);
  const { state, results } = game;
  assert.equal(results.length, seats);
  const prizes = awards(game);
  assert.equal(prizes.cards.length, seats);
  const ids = results.map(row => row.person);
  assert.deepEqual(ids.sort(), [0, 1, 2]);
  for (const row of results) {
    assert.equal(game.match.players[row.seat], row.person);
    assert.ok(row.rank >= 1 && row.rank <= 3);
    const report = accountReport(state, row.seat);
    assert.equal(report.balance, row.balance);
    assert.equal(report.spent + report.balance, state.book.rules.budget);
    assert.equal(report.bought, state.accounts[row.seat].stock.length);
    assert.equal(report.entries.length, rounds);
    const card = prizes.cards.find(item => item.seat === row.seat);
    assert.equal(card.used + card.stored.length, report.bought);
    assert.ok(card.cost <= card.spent);
    assert.equal(card.score, card.value + card.coordination + card.theme);
    for (const entry of report.entries) {
      for (const lot of entry.lots) {
        if (lot.won) assert.ok(lot.bid >= lot.required && lot.canWin);
        if (lot.tieLost) assert.equal(lot.loss, 1);
      }
    }
  }
  assert.equal(accountReport(state, -1), null);
  assert.equal(rivalry(state, 0, 0), null);
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
    const battle = rivalry(state, a, b);
    const reverse = rivalry(state, b, a);
    assert.deepEqual(battle.wins, reverse.wins.reverse());
    assert.equal(battle.wins[0] + battle.wins[1] + battle.outside, battle.together.length);
  }
}

let revealed = 0;
for (const people of [2, 3]) {
  for (const [hall] of halls.entries()) {
    const config = setup(hall, 9999 - hall, people, 3, hall % 2 ? 'manual' : 'guided', opponents[hall % 4]);
    const room = table(config);
    assert.equal(program(config, 3), null);
    const positions = [new Set(), new Set(), new Set()];
    for (let game = 0; game < 3; game++) {
      assert.equal(room.match.game, game);
      assert.equal(room.match.book.hall, (hall + game) % halls.length);
      const { match } = room;
      match.players.forEach((person, seat) => positions[person].add(seat));
      for (let round = 0; round <= rounds; round++) {
        assert.equal(room.state.round, round);
        assert.equal(room.phase, 'cover');
        assert.equal(room.count, 0);
        assert.equal(room.advance(), false);
        assert.equal(room.reveal(), false);
        const before = encodeTable(room);
        const expected = seatOrder(match, round);
        assert.equal(expected.length, people);
        const sealed = [];
        for (const seat of expected) {
          assert.equal(room.seat, seat);
          assert.notEqual(seat, match.bot);
          const values = round < rounds ? plan(room.state, seat, opponents[(seat + round) % 4]) :
            room.state.accounts[seat].stock.slice(0, capacity).reverse();
          sealed[seat] = values.slice();
          send(room, values);
          values.fill(-1);
        }
        assert.equal(room.phase, 'sealed');
        assert.equal(room.seat, null);
        assert.equal(room.unlock(), false);
        const restored = decodeTable(before);
        assert.ok(restored);
        assert.equal(restored.phase, 'cover');
        assert.equal(restored.count, 0);
        assert.deepEqual(restored.state, room.state);
        assert.ok(room.reveal());
        assert.equal(room.reveal(), false);
        revealed++;
        const after = encodeTable(room);
        const reload = decodeTable(after);
        assert.equal(encodeTable(reload), after);
        if (round < rounds) {
          assert.equal(room.phase, 'receipt');
          const frame = room.state.history.at(-1);
          sealed.forEach((values, seat) => assert.deepEqual(frame.bids[seat], values));
          assert.deepEqual(reload.state, room.state);
          assert.ok(room.advance());
        } else {
          checkResult(room);
          assert.deepEqual(reload.standings, room.standings);
          sealed.forEach((values, seat) => {
            const result = room.games.at(-1).results.find(row => row.seat === seat);
            assert.deepEqual(result.ids, values);
          });
          if (game < 2) {
            assert.equal(room.phase, 'intermission');
            assert.ok(room.advance());
            assert.deepEqual(reload.state, room.state);
          }
        }
      }
    }
    positions.forEach(set => assert.equal(set.size, 3));
    assert.equal(room.phase, 'finished');
    assert.equal(room.advance(), false);
    assert.equal(room.unlock(), false);
    assert.equal(room.seat, null);
    assert.equal(room.standings.length, seats);
    for (const row of room.standings) assert.equal(row.ranks.length, 3);
    assert.equal(decodeTable(encodeTable(room) + '9'), null);
  }
}

const tie = table(setup(0, 0, 3, 1));
for (let i = 0; i <= rounds; i++) {
  for (let j = 0; j < seats; j++) send(tie, i < rounds ? [0, 0, 0] : []);
  tie.reveal();
  if (i < rounds) tie.advance();
}
assert.ok(tie.standings.every(row => row.rank === 1 && row.points === 2));
assert.deepEqual(overall(tie.games), tie.standings);
assert.deepEqual(decodeTable(encodeTable(tie)).standings, tie.standings);
assert.equal(judge(tie.state, [[0], [], []]), null);
assert.equal(judge(tie.state, Array(3)), null);
assert.equal(judge(tie.state, [[], []]), null);
assert.equal(judge(tie.state, null), null);

let stored = '';
const storage = { getItem: () => stored, setItem: (_, entry) => { stored = entry; } };
const saved = checkpoint(storage);
assert.equal(saved.game, null);
assert.equal(saved.reveal(), false);
assert.ok(saved.start(setup(0, 1, 2)));
const prior = stored;
send(saved.game, [11, 0, 0]);
assert.equal(stored, prior);
send(saved.game, [10, 12, 0]);
assert.equal(stored, prior);
assert.ok(saved.reveal());
assert.notEqual(stored, prior);
assert.deepEqual(checkpoint(storage).game.state, saved.game.state);
const forged = stored.split('/');
const bids = forged[2].split(',');
bids[2] = bids[2] === '0.0.0' ? '10.0.0' : '0.0.0';
forged[2] = bids.join(',');
assert.equal(saved.load(forged.join('/')), false);
assert.equal(saved.code, stored);
assert.equal(saved.load('bad'), false);
assert.equal(saved.code, stored);
stored = 'oops';
assert.equal(checkpoint(storage).game, null);
const denied = checkpoint({ getItem() { throw Error(); }, setItem() { throw Error(); } });
assert.ok(denied.start(setup(5, 0)));
assert.equal(denied.saved, false);
assert.ok(denied.code.startsWith('KAT1/'));
console.log({ revealed, exhibitions: revealed / 7 });
