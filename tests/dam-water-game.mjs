import assert from 'node:assert/strict';
import { simulate, ROUNDS, MIN_LEVEL, MAX_LEVEL } from '../public/grounds/dams/water-game.js';
import { WATER_SITES } from '../public/grounds/dams/water-sites.js';

// Follow each branch, including losses before the final turn. The amount
// offered on the previous turn must match the new observation after reload.
function play(site, choices = []) {
  const game = simulate(site, Object.freeze(choices));
  assert.equal(game.round, choices.length);
  assert.equal(game.history.length, game.round);
  const safe = game.level >= MIN_LEVEL && game.level <= MAX_LEVEL;
  if (!safe || game.round === ROUNDS) {
    const won = safe && game.village >= game.goal && game.garden >= game.goal;
    assert.equal(game.status, won ? 'won' : 'lost');
    assert.deepEqual(game.options, []);
    assert.equal(game.forecast, 0);
    assert.equal(simulate(site, [...choices, 0]), null);
    return won ? [choices.join('')] : [];
  }
  assert.equal(game.status, 'playing');
  assert.equal(game.options.length, 2);
  return game.options.flatMap(({ village, garden }, choice) => {
    const saved = JSON.parse(JSON.stringify([...choices, choice]));
    const next = simulate(site, saved);
    const level = game.level + game.forecast - village - garden;
    assert.equal(next.level, level);
    assert.equal(next.village, game.village + village);
    assert.equal(next.garden, game.garden + garden);
    assert.deepEqual(next.history, [...game.history, { level, forecast: game.forecast, village, garden }]);
    return play(site, saved);
  });
}

const wins = WATER_SITES.map((site, index) => {
  const routes = play(index);
  assert.ok(routes.length, site.name);
  assert.ok(!routes.includes('0000') && !routes.includes('1111'), site.name);
  return routes;
});
assert.ok(!wins[0].some(route => wins.every(routes => routes.includes(route))));

// Keep every winning history from the four published boards, including
// players who have already earned the stamp and replay after an update.
assert.deepEqual(wins.slice(0, 4), [
  ['0010', '0011', '0110', '1100', '1110'], ['1001', '1010'], ['0110'], ['1010'],
]);
assert.equal(new Set(wins.map(paths => paths.join(','))).size, WATER_SITES.length);
for (const [i, paths] of wins.entries()) {
  const choices = [...paths[0]].map(Number);
  const old = simulate(i, []);
  old.options[0].village = 100;
  for (let n = 0; n < ROUNDS; n++) {
    const [a, b] = simulate(i, choices.slice(0, n)).options;
    assert(a.village > b.village && a.garden < b.garden && a.village <= 4);
  }
}

// A failed attempt can be retried from the same initial observation.
assert.equal(simulate(0, [1, 0]).level, 0);
assert.equal(simulate(1, [0]).level, 10);
assert.equal(simulate(0, [0, 0, 1, 1]).status, 'won');
assert.deepEqual(simulate(0), simulate(0, []));

for (const bad of [null, {}, '0011', [false], [null], [2], ['0'], Array(1), Array(5).fill(1)]) {
  assert.equal(simulate(0, bad), null);
}
for (const bad of [-1, '0', 0.1, NaN, WATER_SITES.length]) assert.equal(simulate(bad), null);
console.log('Dam water game, winning paths per site:', wins.map(routes => routes.length));
