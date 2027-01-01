import assert from 'node:assert/strict';
import { departure, preview, advance, ticket, resumeTour, distinctions, maxWear } from '../public/journey/troupe/circuit.js';
import { routes, follow } from '../public/journey/troupe/connections.js';
import { houses, lines, lookup, connections, days, nearestHouse, opens } from '../public/journey/troupe/venues.js';
import { performance } from '../public/journey/troupe/season.js';

assert.equal(lookup.size, houses.length);
assert.equal(lines.length, new Set(lines.map(({ a, b }) => [a, b].sort().join(':'))).size);
assert.equal(nearestHouse('강원 평창군').id, 'ridge');
assert.equal(nearestHouse('전남광주 동구').id, 'sun');
const productions = [0, 1, 2, 3].map(index => {
  const run = performance(index);
  while (!run.report.complete) {
    if (!run.game) assert.ok(run.choose(0));
    for (const dir of run.game.hint()) assert.ok(run.game.move(dir));
    assert.ok(run.submit());
  }
  return 'play:' + run.code;
});
let checked = 0;
const weather = new Set();
for (const house of houses) {
  for (const edge of connections(house.id)) {
    assert.ok(connections(edge.to).some(other => other.to === house.id && other.mode === edge.mode));
  }
  for (let month = 1; month <= 12; month++) {
    const initial = departure(house.id, month);
    const funded = { ...initial, coins: 200 };
    const options = routes(funded);
    assert.equal(options.size, houses.length);
    for (const [id, plans] of options) {
      const { fast, cheap, show } = plans;
      assert.ok(fast.day <= cheap.day && cheap.cost <= fast.cost);
      assert.ok(show.night <= fast.night && show.night <= cheap.night);
      for (const plan of [fast, cheap, show]) {
        const arrival = follow(funded, plan, false);
        assert.equal(arrival.at, id);
        assert.equal(arrival.coins, funded.coins - plan.cost);
        assert.equal(arrival.day, plan.day);
        assert.equal(arrival.wear, plan.wear);
        checked++;
      }
      const ready = follow(funded, show, true);
      assert.equal(ready.day, show.night);
      assert.ok(opens(lookup.get(id), ready.day));
      assert.ok(ready.wear + 3 <= maxWear);
    }
    for (const edge of connections(house.id)) {
      const step = preview(initial, 'go:' + edge.to);
      weather.add(step.delay);
      const packed = preview(advance(initial, 'kit:case'), 'go:' + edge.to);
      assert.equal(packed.wear, Math.max(0, step.wear - 1));
    }
    const local = follow(initial, options.get(house.id).show, true);
    const play = productions[house.favourite];
    const stats = preview(local, play);
    assert.equal(stats.factors.favourite, 11);
    assert.ok(stats.guests <= house.seats);
    const sold = advance(local, play);
    assert.equal(sold.coins, initial.coins + stats.guests - 6);
    assert.equal(sold.shows.length, 1);
    assert.equal(distinctions(sold)[2].value, 1);
    assert.deepEqual(resumeTour(ticket(sold)), sold);
    const back = follow(sold, routes(sold).get(house.id).show, true);
    assert.equal(preview(back, play).factors.repeat, -8);
    assert.equal(preview(back, productions[(house.favourite + 1) % 4]).factors.regulars, 3);
  }
}
assert.deepEqual(weather, new Set([0, 1]));
const start = departure('bridge', 1);
assert.equal(advance(start, 'go:island'), null);
assert.equal(advance(start, 'play:STC1/ferry/-/'), null);
assert.equal(advance(advance(start, 'kit:lamp'), 'go:mill'), null);
assert.equal(advance(advance(start, 'kit:case'), 'kit:case'), null);
const dark = advance(start, 'street');
assert.equal(preview(dark, productions[0]).error, 'dark');
const exhausted = Array(4).fill('street').reduce(advance, start);
assert.equal(preview(exhausted, 'street').error, 'wear');
assert.equal(advance(exhausted, 'mend').wear, 3);
const last = Array(days - 1).fill('mend').reduce(advance, start);
assert.equal(routes(last).size, 1);
assert.equal(advance(last, 'go:mill'), null);
const final = advance(last, productions[0]);
assert.equal(routes(final).size, 0);
assert.equal(advance(final, 'street'), null);
assert.deepEqual(resumeTour(ticket(final)), final);
for (const input of ['STT1|bridge|01', 'STT1|arch|13', 'STT1|bridge|1|street:', 'STT1|fake|2',
  'STT1|bridge|1|kit:case:1', 'STT1|bridge|1|go:arch', ticket(final) + '|mend', {}, null]) {
  assert.equal(resumeTour(input), null);
}
console.log('Tour planner', checked, 'itineraries checked, every venue and month');
