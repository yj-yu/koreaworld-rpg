import assert from 'node:assert/strict';
import { createRailCore } from '../public/journey/rail-core.js';
import { createRailObservations } from '../public/journey/rail-observation-core.js';

const stationNames = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'];
const data = {
  stations: stationNames.map((name, i) => [name, i, i]),
  exits: [],
  fronts: '',
  lines: Array.from({ length: 9 }, (_, i) => [
    `course-${i + 1}`,
    `철도 코스 ${i + 1}`,
    [i % 3, (i + 1) % 3],
    [0, 60],
  ]),
};
const toXZ = (lat, lon) => [lat * 1000, lon * 1000];

const saved = {};
const rail = createRailCore(data, toXZ, saved);
const alpha = rail.stations[0];

const first = rail.stamp(alpha.x, alpha.z, 100);
assert.deepEqual(first.stamped.map(s => s.name), ['Alpha']);
assert.equal(first.visited.length, 1);
assert.equal(first.visited[0].first, true);
assert.equal(saved.railObservation.visits.Alpha, 100);
assert.equal(first.visited[0].destinations[0].station, 'Bravo');

const repeat = rail.stamp(alpha.x, alpha.z, 200);
assert.deepEqual(repeat.stamped, []);
assert.equal(repeat.visited.length, 1);
assert.equal(repeat.visited[0].revisit, true);
assert.equal(saved.railObservation.visits.Alpha, 100);
assert.ok(repeat.visited[0].pending > 0, 'revisit keeps missed clues available');

const observation = createRailObservations({
  stations: stationNames.map((name, i) => [name, i, i]),
  lines: data.lines.slice(0, 9),
}, saved.railObservation);
const firstClue = observation.visit('Alpha', 300).pending[0];
const collected = observation.observe(firstClue.id, 301);
assert.equal(collected.newlyCollected, true);
assert.equal(observation.observe(firstClue.id, 302).duplicate, true);
const choice = observation.chooseDestination('Alpha', observation.visit('Alpha').destinations[0].id);
assert.equal(choice.station, 'Bravo');
assert.equal(observation.saved.choices.Alpha.station, 'Bravo');

const restored = createRailObservations({
  stations: stationNames.map((name, i) => [name, i, i]),
  lines: data.lines.slice(0, 9),
}, observation.saved);
assert.equal(restored.visit('Alpha', 400).revisit, true);
assert.equal(restored.missed('Alpha').clues.length, observation.missed('Alpha').clues.length);
console.log('[PASS] rail observation play: arrival -> revisit -> clue duplicate guard -> destination choice -> saved restore');
