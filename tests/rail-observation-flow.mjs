import assert from 'node:assert/strict';
import { createRailObservations } from '../public/journey/rail-observation-core.js';

const stations = Array.from({ length: 51 }, (_, i) => [`역${i + 1}`, 36 + i / 100, 127 + i / 100]);
const lines = Array.from({ length: 9 }, (_, line) => [
  `course-${line + 1}`,
  `지방 철도 코스 ${line + 1}`,
  Array.from({ length: line === 8 ? 11 : 7 }, (_, stop) => line * 5 + stop),
]);
const data = { stations, lines };
const journal = createRailObservations(data);

assert.equal(journal.routes.length, 9);
assert.equal(new Set(journal.routes.flatMap(r => r.stops.map(s => s.name))).size, 51);
const first = journal.visit('역1', 100);
assert.equal(first.type, 'station-visited');
assert.equal(first.pending.length, 3);
assert(first.destinations.length > 0);
assert.equal(journal.progress().revisits, 0);

const clue = first.pending[0];
const collected = journal.observe(clue.id, 101);
assert.equal(collected.type, 'clue-collected');
assert.equal(collected.newlyCollected, true);
assert.equal(journal.observe(clue.id, 102).type, 'clue-duplicate');
assert.equal(journal.progress().clues, 1);

const next = first.destinations[0];
const selected = journal.chooseDestination('역1', next.id, 103);
assert.equal(selected.type, 'destination-selected');
assert.equal(selected.station, next.station);
const second = journal.visit(next.station, 104);
assert.equal(second.type, 'station-visited');

const revisit = journal.visit('역1', 105);
assert.equal(revisit.type, 'station-revisited');
assert.equal(revisit.recovered, true);
assert.equal(revisit.missed, 2);
assert.equal(journal.progress().revisits, 1);

const saved = journal.saved;
const restored = createRailObservations(data, saved);
assert.equal(restored.progress().revisits, 1);
assert.equal(restored.missed('역1').clues.length, 2);
assert.equal(restored.saved.choices['역1'].station, next.station);
assert.throws(() => restored.observe('course-1:99:platform'));
assert.throws(() => restored.chooseDestination('역1', 'missing'));
assert.equal(restored.progress().revisits, 1);

console.log('KW19 rail observation visit/revisit/save flow passed', JSON.stringify(restored.progress()));
