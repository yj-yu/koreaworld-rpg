import assert from 'node:assert/strict';
import { routeStops, terminalIndex } from '../scripts/bus/cities/gangwon-route-stops.mjs';

const a = { id: 1, name: '터미널' }, b = { id: 2, name: '시장' }, c = { id: 3, name: '마을회관' };
const loop = { stops: [a, b, c, b, a], turn: 2, to: c.name };
for (const turn of [3, 4]) {
  const stops = [a, { ...a }, b, c, { ...c }, b, a, a];
  assert.deepEqual(routeStops({ stops, turn }, a.name), loop);
}
// The second visit to the same platform can be the actual return point.
assert.deepEqual(routeStops({ stops: [a, b, b, c, b, a], turn: 4 }, a.name),
  { stops: loop.stops, turn: 3, to: b.name });
assert.deepEqual(routeStops({ stops: [a, a, b, c], turn: 0 }, '종점'),
  { stops: [a, b, c], to: '종점' });
assert.deepEqual(routeStops({ stops: [a, b, c, c], turn: 3 }, a.name),
  { stops: [a, b, c], to: c.name });

const key = s => s.trim();
const back = { ...c, id: 4 };
const mirrored = [a, b, c, b, back, b, a];
assert.equal(terminalIndex(mirrored, ' 시장 ', key), 3);
assert.equal(terminalIndex([a, b, c, b, a, b, a], b.name, key), 1);
assert.equal(terminalIndex([a, b, c, { ...b, id: 5 }, back, b, a], b.name, key), 1);
assert.equal(terminalIndex([a, b, c, b, c, a], b.name, key), 1);
assert.equal(terminalIndex(mirrored, '없는 정류장', key), -1);
