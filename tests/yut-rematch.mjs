import assert from 'node:assert/strict';
import { createYut, NODES, stepPath } from '../public/journey/yut-core.js';
import { opponent } from '../public/journey/yut-rematch.js';

const noRoll = () => assert.fail('Planning cannot roll the sticks');
function setup(w, positions, queue, rivals = [null,null]) {
  const saved = { yut: { cities: { town: { p: w + 1, w, t: w ? 100 : 0 } } } };
  const api = createYut(saved);
  const game = api.newGame('town', noRoll);
  game.turn = 1;
  game.canThrow = false;
  game.queue = queue.slice();
  game.pieces = [rivals, positions].map(side => side.map(pos => ({ pos, prev: null })));
  return { api, game, saved };
}

function choose({ api, game, saved }) {
  const snapshot = JSON.stringify({ game, saved });
  const c = api.aiPick(game);
  assert.deepEqual(c, api.aiPick(game));
  assert.equal(JSON.stringify({ game, saved }), snapshot);
  assert.ok(api.choices(game).some(m => m.i === c.i && m.qi === c.qi));
  return c;
}

// On a first visit the elder takes the easy finish. On a rematch, use
// geol first to land on the centre, stack, and take both pieces home.
{
  const first = setup(0, ['O5','C'], [4,3]);
  assert.equal(choose(first).to, 'OUT');
  const fixture = setup(1, ['O5','C'], [4,3]);
  const { api, game, saved } = fixture;
  assert.equal(choose(fixture).to, 'C');
  const actions = api.aiTurn(game);
  assert.deepEqual(actions.map(e => e.n), [3,4]);
  assert.equal(actions[0].stacked, 1);
  assert.equal(actions[1].moved, 2);
  assert.equal(game.winner, 1);
  assert.deepEqual(saved.yut.cities.town, { p: 3, w: 1, t: 100 });
  assert.equal(api.aiPick(game), null);
  assert.equal(api.move(game, 0, 0), null);
  assert.equal(saved.yut.cities.town.p, 3);
}

// A longer turn needs both diagonal entrances and two copies of yut.
// Duplicate values are equivalent for lookahead, not for consumption.
for (const [a,b,queue] of [
  ['O6','B2',[4,5,1]],
  ['O9','B1',[4,4,1]],
  ['O10','D1',[4,4,1]],
  ['O11','O12',[4,4,1]],
]) {
  const f = setup(3, [a,b], queue);
  choose(f);
  const actions = f.api.aiTurn(f.game);
  assert.equal(f.game.winner, 1);
  assert.deepEqual(actions.map(e=>e.n).sort(), queue.slice().sort());
  assert.equal(f.saved.yut.cities.town.p, 5);
}

// Back-do from the centre uses the arrival branch. A preview must
// retain it and leave captures and the bonus roll for the live turn.
for (const entry of ['D2','A2']) {
  const f = setup(3, ['C','OUT'], [-1], [entry,entry]);
  f.game.pieces[1][0].prev = entry;
  const c = choose(f);
  assert.equal(c.to, entry);
  const event = f.api.move(f.game, c.qi, c.i);
  assert.equal(event.caught,2);
  assert.equal(f.game.canThrow,true);
  assert.equal(f.game.turn,1);
  assert.equal(f.game.winner,-1);
  assert.equal(f.saved.yut.cities.town.p,4);
}

// Score the first win once, persist it, then switch towns. Losing and
// forfeiting never unlock new behaviour on their own.
{
  const { api, game, saved } = setup(0, [null,null], [2], ['OUT','B2']);
  game.turn = 0;
  assert.equal(api.move(game,0,1).goal.first,true);
  const next = createYut(JSON.parse(JSON.stringify(saved)));
  for (const city of ['town','town','other']) {
    const g = next.newGame(city,noRoll);
    g.turn = 1;
    g.canThrow = false;
    g.queue = [4,3];
    g.pieces[1][0].pos = 'O5';
    g.pieces[1][1].pos = 'C';
    assert.equal(next.aiPick(g).to, city === 'town' ? 'C' : 'OUT');
    next.forfeit(g);
  }
  assert.equal(next.saved.cities.town.w,1);
  assert.equal(next.saved.cities.other.w,0);
}

assert.equal(opponent('town',0), null);
assert.equal(opponent('town',1).depth,2);
assert.equal(opponent('town',2).counter,true);
assert.equal(opponent('town',3).reply,true);
assert.deepEqual(opponent('town',3),opponent('town',Number.MAX_SAFE_INTEGER));
assert.equal(new Set(['a','b','c'].map(id => JSON.stringify(opponent(id,3)))).size,3);

// Vary the reply from every board position and include an unlikely
// streak of bonus throws. The search must remain legal and bounded.
for (const pos of NODES) {
  const rival = stepPath(pos,1).to;
  const f = setup(3, [pos,null], [4,5,2], [rival,null]);
  choose(f);
}
choose(setup(3,['O1','O7'],[...Array(40).fill(4),...Array(18).fill(5),-1],['C','O3']));

// Alternate the opening side on reproducible games. Neither side has
// access to the next outcome when choosing a move.
function match(seed,w,starter) {
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
  const city = 'city'+seed%5;
  const api = createYut({yut:{cities:{[city]:{w,p:w,t:w?100:0}}}});
  const game = api.newGame(city,random);
  game.turn = starter;
  for (let k = 0; game.winner < 0 && k < 300; k++) {
    if (game.canThrow) api.throwOnce(game);
    else {
      const { i, qi } = api.aiPick(game);
      assert.ok(api.move(game,qi,i));
    }
  }
  assert.notEqual(game.winner,-1);
  assert.equal(api.saved.cities[city].p,w+1);
  return game.winner;
}
const runs = process.argv.includes('--full') ? 1000 : 20;
for (const wins of [0,1,2,3]) {
  let won = 0;
  for (let seed = 0; seed < runs; seed++) {
    won += match(seed,wins,0) + match(seed,wins,1);
  }
  if (!wins) assert.equal(won,runs);
  console.log('Yut rematches', { wins, games: 2*runs, elderWins: won });
}
