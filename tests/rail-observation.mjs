// KW19 철도 현장 관찰: 9코스의 방문 이벤트, 재탐색, 선택 결과, 배지와 도감 저장 회귀.
import assert from 'node:assert/strict';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { createRailObservations, BADGE_NAMES } from '../public/journey/rail-observation-core.js';

const obs = createRailObservations(RAIL_DATA);
assert.equal(obs.routes.length, 9, 'first nine rail courses are playable');
assert.ok(new Set(obs.routes.flatMap(r => r.stops.map(s => s.name))).size >= 51, 'regional rail course station set is substantial');

const start = obs.routes[0].stops[0].name;
let visit = obs.visit(start, 100);
assert.equal(visit.first, true);
assert.equal(visit.revisit, false);
assert.equal(visit.pending.length, 9);
assert.ok(visit.destinations.length >= 2);

const clue = visit.pending[0];
let collected = obs.observe(clue.id, 101);
assert.equal(collected.newlyCollected, true);
assert.equal(obs.observe(clue.id, 102).duplicate, true);
assert.equal(obs.missed(start).clues.length, 8);

const second = obs.visit(start, 103);
assert.equal(second.revisit, true);
assert.equal(obs.saved.revisits[start], 1);
assert.ok(Object.values(obs.saved.badges).some(b => b.name === BADGE_NAMES[10]), 'revisit badge');

const longHop = visit.destinations.find(x => x.hops === 2);
assert.ok(longHop, 'two-stop destination exists');
const chosen = obs.chooseDestination(start, longHop.id, 104);
assert.equal(chosen.station, longHop.station);
assert.equal(obs.saved.choices[start].hops, 2);
assert.equal(obs.saved.choices[start].outcome, '두 정거장 건너 현장 단서를 이어갑니다.');
assert.ok(Object.values(obs.saved.badges).some(b => b.name === BADGE_NAMES[11]), 'detour badge');

const book = obs.compendium();
const row = book.find(x => x.name === start);
assert.equal(row.visited, true);
assert.equal(row.clues, 1);
assert.equal(row.revisits, 1);
assert.equal(obs.progress().stations, 1);

const restored = createRailObservations(RAIL_DATA, obs.saved);
assert.equal(restored.missed(start).clues.length, 8, 'uncollected clues survive reload');
assert.equal(restored.saved.choices[start].station, longHop.station);
assert.equal(restored.compendium().find(x => x.name === start).revisits, 1);
console.log('[PASS] KW19 rail observation: 9 courses, 51+ stations, visit/revisit, clue re-exploration, branching destination, badges and reload compendium');
