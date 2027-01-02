import assert from 'node:assert/strict';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { REGIONAL_RAIL_COURSES, REGIONAL_RAIL_STATION_COUNT } from '../public/journey/rail-observation-catalog.js';
import { createRailObservations } from '../public/journey/rail-observation-core.js';

assert.equal(REGIONAL_RAIL_COURSES.length, 9);
assert.equal(REGIONAL_RAIL_STATION_COUNT, 51);

const obs = createRailObservations(RAIL_DATA);
assert.equal(obs.routes.length, 9);
assert.equal(obs.observationStations.length, 51);
assert.equal(new Set(obs.routes.flatMap(route => route.stops.map(station => station.name))).size, 51);
assert.equal(obs.progress().totalClues, 153);

const first = obs.routes[0].stops[0].name;
const preview = obs.peek(first);
assert.equal(preview.first, true);
assert.throws(() => obs.observe(obs.allClues[0].id), /먼저 역/);

const visit = obs.visit(first, 100);
assert.equal(visit.revisit, false);
const clue = obs.clueFor(first, 'platform');
assert.ok(clue);
assert.equal(obs.observe(clue.id, 101).newlyCollected, true);
assert.equal(obs.observe(clue.id, 102).duplicate, true);

const destination = visit.destinations[0];
assert.ok(destination);
obs.chooseDestination(first, destination.id);
assert.equal(obs.saved.choices[first].station, destination.station);
const restored = createRailObservations(RAIL_DATA, obs.saved);
assert.equal(restored.progress().stations, 1);
assert.equal(restored.progress().clues, 1);
assert.equal(restored.missed(first).pending.length, 2);
console.log('rail observation regional: 9 courses, 51 stations, revisit, choice, duplicate and restore checks passed');
