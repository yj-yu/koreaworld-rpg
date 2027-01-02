import assert from 'node:assert/strict';
import { createYut, odds, stepPath } from '../public/journey/yut-core.js';
import { forecast } from '../public/journey/yut-forecast.js';

const noThrow = () => assert.fail('planning consumed a real roll');
function match(wins = 5) {
  const saved = {yut: {cities: {test: {w: wins, p: wins, t: 5}}}};
  const api = createYut(saved);
  const game = api.newGame('test', noThrow);
  game.turn = 1;
  game.canThrow = false;
  return {saved, api, game};
}

function play(f, token, roll) {
  const {game, api} = f;
  game.turn = 1;
  game.canThrow = false;
  game.queue = [roll];
  return api.move(game, 0, token);
}

// Meet at the same square through different arms of the board. A
// back-do follows the arrival route for either assignment of token IDs.
for (const rider of [0, 1]) {
  for (const [start, joining, landing, back] of [
    ['O5', 'O10', 'C', ['D2', 'D1', 'O10']],
    ['O10', 'O5', 'C', ['A2', 'A1', 'O5']],
    ['O12', 'A2', 'E2', ['E1', 'C', 'A2']],
  ]) {
    const f = match();
    const team = f.game.pieces[1];
    team[1 - rider].pos = start;
    team[rider].pos = joining;
    if (landing === 'E2') team[1 - rider].pos = 'E2';
    else play(f, 1 - rider, 3);
    const event = play(f, rider, 3);
    assert.equal(event.stacked, 1);
    assert.equal(event.to, landing);
    for (const square of back) {
      const ev = play(f, 1 - rider, -1);
      assert.equal(ev.moved, 2);
      assert.deepEqual(team.map(p => p.pos), [square, square]);
    }
  }
}

// Traverse the E2/O15 merge, then back up past the fork. A captured
// stack must forget that route before it leaves home again.
{
  const f = match();
  const team = f.game.pieces[1];
  team[0].pos = 'A1';
  team[1].pos = 'O15';
  assert.equal(play(f, 0, 5).stacked, 1);
  play(f, 1, 2);
  for (const to of ['O16', 'O15', 'E2', 'E1', 'C', 'A2']) {
    assert.equal(play(f, 0, -1).to, to);
  }
  f.game.turn = 0;
  f.game.canThrow = false;
  f.game.queue = [2];
  f.game.pieces[0][0].pos = 'O5';
  assert.equal(f.api.move(f.game, 0, 0).caught, 2);
  for (const p of team) assert.deepEqual([p.pos, p.prev, p.trail], [null, null, []]);
  assert.equal(play(f, 1, 1).to, 'O1');
  assert.equal(play(f, 1, -1).to, 'O0');
  assert.equal(play(f, 1, 2).to, 'OUT');
}

// Independent tiny game: a plain move banks 4, a bonus turn returns
// 0 or 10, and handing over control lets the other player choose 0.
// The bonus can be worth taking or declining as the odds change.
function example(high, limit, horizon = 1) {
  const state = {turn: 1, winner: -1, queue: [], canThrow: true};
  const bank = {...state, winner: 1, points: 4};
  return forecast({
    starts: [bank, state, {...state, turn: 0}], side: 1,
    rolls: [[1, 1 - high], [2, high]], horizon, limit,
    moves: g => [0, g.queue[0] === 2 ? 10 : 0],
    simulate: (g, points) => ({...g, queue: [], canThrow: false, points}),
    score: g => g.points,
  });
}
assert.equal(example(.3, 100).index, 0);
assert.equal(example(.7, 100).index, 1);
assert.deepEqual(example(.7, 100).values, [4, 7, 0]);
assert.equal(example(.7, 1), null);
const first = example(.7, 100);
assert.deepEqual(example(.7, first.work + 1, 2), first);

// Use actual game odds for a last piece, including the lost turn when
// a back-do cannot put a waiting piece onto the board.
for (const pos of [null, 'O0', 'O16', 'O17', 'O18', 'O19', 'B1', 'B2', 'D2', 'C']) {
  const f = match();
  const {game, api} = f;
  game.canThrow = true;
  game.pieces[1][0].pos = pos;
  game.pieces[1][1].pos = 'OUT';
  const rolls = Object.entries(odds()).map(([n,p]) => [+n,p]);
  const expected = rolls.reduce((total, [n, p]) =>
    total + (stepPath(pos, n)?.to === 'OUT' ? p : 0), 0);
  const outcome = forecast({
    starts: [game], side: 1, rolls, horizon: 1, limit: 100,
    moves: api.choices,
    simulate: (g, move) => {
      const copy = {...g, queue: g.queue.slice(), pieces: structuredClone(g.pieces)};
      createYut({}).move(copy, move.qi, move.i);
      return copy;
    },
    score: g => Number(g.winner === 1),
  });
  assert.ok(Math.abs(outcome.values[0] - expected) < 1e-12);
}

// A full match cannot consult future sticks, mutate a shared trail,
// or touch a stamp while planning a move.
for (const wins of [4, 5, 100]) {
  for (const queue of [[4, 3], [4, 4, 1], [5, -1], [5, 5, 4, 2]]) {
    const f = match(wins);
    const {api, game, saved} = f;
    game.pieces[1][0].pos = 'O5';
    game.pieces[1][1].pos = 'C';
    game.pieces[0][0].pos = 'A1';
    game.queue = queue.slice();
    const snapshot = JSON.stringify({game,saved});
    const move = api.aiPick(game);
    assert.deepEqual(api.aiPick(game), move);
    assert.equal(JSON.stringify({game,saved}), snapshot);
    assert.ok(api.choices(game).some(c => c.i === move.i && c.qi === move.qi));
    if (queue[1] === 3) {
      api.aiTurn(game);
      assert.equal(game.winner, 1);
      assert.equal(saved.yut.cities.test.p, wins + 1);
    }
  }
}
console.log('Yut branches, captures, reply odds and bounded lookahead verified');
