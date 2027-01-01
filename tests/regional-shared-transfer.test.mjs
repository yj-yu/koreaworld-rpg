import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

function example(time, next = [2, 3], offsets = [0, 10]) {
  const stops = [0, 1000, 1070, 2000, 3000].map(x => ({ name: '시장', x, z: 0 }));
  const routes = [
    { stops: [0, 1, 2], offsets: [0, 5, 9], departures: [600] },
    { stops: next, offsets, departures: [time] }
  ];
  return createPlanner({ stops, routes }).plan(0, 3, 600);
}

test('stay aboard to the same bay only when the full change buffer fits', () => {
  const same = example(611);
  assert.deepEqual(same.legs.map(l => [l.from, l.to, l.depart, l.arrive]), [
    [0, 2, 600, 609], [2, 3, 611, 621]
  ]);
  assert.equal(same.estimated, false);
  const tight = example(610);
  assert.deepEqual(tight.legs.map(l => l.type), ['bus', 'walk', 'bus']);
  assert.equal(tight.legs[1].meters, 70);
  assert.equal(tight.estimated, true);
});

test('a loop keeps the selected run and uses the return visit at a shared stop', () => {
  const trip = example(603, [2, 4, 2, 3], [0, 3, 8, 12]);
  assert.deepEqual(trip.legs.map(l => [l.start, l.end, l.depart, l.arrive]), [
    [0, 2, 600, 609], [2, 3, 611, 615]
  ]);
});

test('Boryeong and Samcheok trips connect at one actual platform', () => {
  for (const [area, from, shared, to, query, depart, arrive] of [
    ['chungcheong-boryeong', 'CNB287001110', 'CNB287003011', 'CNB287016053', 1075, 1077, 1158],
    ['gangwon-samcheok', 'K256000084', 'GGB256500010', 'K256000318', 623, 644, 785]
  ]) {
    const url = new URL('../public/data/regional-transit/kr-' + area + '.json', import.meta.url);
    const pack = JSON.parse(readFileSync(url));
    const index = code => pack.stops.findIndex(s => s.id === area.split('-').at(-1) + '-' + code);
    const trip = createPlanner(pack).plan(index(from), index(to), query);
    assert.deepEqual(trip.legs.map(l => l.type), ['bus', 'bus']);
    const [first, last] = trip.legs;
    assert.equal(first.depart, depart);
    assert.equal(first.to, index(shared));
    assert.equal(last.from, first.to);
    assert.ok(last.depart >= first.arrive + 2);
    assert.equal(last.arrive, arrive);
  }
});
