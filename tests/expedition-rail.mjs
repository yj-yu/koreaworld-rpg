import assert from 'node:assert/strict';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { connections, cities, build } from '../public/journey/local-quiz/expedition/rail.js';

const graph = RAIL_DATA.lines.map(([, , ids, times]) => ({
  names: ids.map(i => RAIL_DATA.stations[i][0]), times,
}));
function legs(a, b, expected) {
  const candidates = [];
  for (const { names, times } of graph) {
    const x = names.indexOf(a), y = names.indexOf(b);
    if (x < 0 || y < 0) continue;
    if (expected && (Math.abs(x - y) !== expected.stops || Math.abs(times[x] - times[y]) !== expected.seconds)) continue;
    candidates.push(names.slice(Math.min(x, y), Math.max(x, y) + 1));
  }
  return candidates;
}

let seen = 0;
for (const cityId of cities) {
  const routes = connections(cityId);
  assert.ok(routes.length, cityId);
  for (const route of routes) {
    const { origin, via, end, first, second } = route;
    assert.equal(origin[0], cityId);
    assert.equal(legs(origin[1], end[1]).length, 0, 'a direct trip should not be sold as a transfer');
    const before = legs(origin[1], via[1], first), after = legs(via[1], end[1], second);
    assert.ok(before.some(left => after.some(right => right.every(s => s === via[1] || !left.includes(s)))));
    seen++;
  }
  for (const draw of [0, .5, .999]) {
    const r = routes[Math.floor(routes.length * draw)];
    const total = Math.round((r.first.seconds + r.second.seconds + RAIL_DATA.access + RAIL_DATA.transfer) / 60);
    for (const en of [true, false]) {
      const steps = build({ cityId, en, random: () => draw });
      assert.equal(steps.length, 4);
      assert.ok(steps[0].question.includes(r.via[en ? 2 : 1]));
      if (en) assert.doesNotMatch(JSON.stringify(steps), /[가-힣]|NaN|undefined/);
      for (const q of steps) assert.equal(new Set([q.correct, ...q.wrong]).size, 3);
      assert.equal(Number(steps[0].correct), r.first.stops + r.second.stops + 1);
      assert.equal(Number(steps[2].correct), total);
      assert.equal(Number(steps[3].correct), [5, 10, 15][Math.floor(3 * draw)]);
    }
  }
}
assert.deepEqual(build({ cityId: '제주 제주시', random: () => 0 }), []);
console.log('Rail connections verified against the game graph', { cities: cities.length, seen });
