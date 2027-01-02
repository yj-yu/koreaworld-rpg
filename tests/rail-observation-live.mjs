import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { createRailObservations } from '../public/journey/rail-observation-core.js';

test('실제 철도 자료는 9개 코스와 51개 이상 역을 관찰 도감으로 노출한다', () => {
  const o = createRailObservations(RAIL_DATA);
  assert.equal(o.routes.length, 9);
  assert.ok(new Set(o.routes.flatMap(route => route.stops.map(station => station.name))).size >= 51);
  assert.equal(o.progress().totalCourses, 9);
  assert.equal(o.progress().totalClues, o.allClues.length);
  assert.ok(o.progress().totalClues >= 300);
});

test('실제 첫 코스는 역 방문 뒤 세 종류 단서와 인접 목적지를 제공한다', () => {
  const o = createRailObservations(RAIL_DATA);
  const first = o.routes[0].stops[0].name;
  const visit = o.visit(first, 100);
  assert.equal(visit.first, true);
  assert.equal(visit.pending.length, 3 * o.routes.filter(route => route.stops.some(station => station.name === first)).length);
  assert.ok(visit.destinations.length >= 2);
  assert.deepEqual(o.nextDestinations(first), visit.destinations);
});

test('실제 여행은 단서 누락·재탐색·목적지 선택을 저장 가능한 여정으로 만든다', () => {
  const o = createRailObservations(RAIL_DATA);
  const first = o.routes[0].stops[0].name;
  const visit = o.visit(first, 100);
  o.observe(visit.pending[0].id, 101);
  const missed = o.missed(first);
  assert.equal(missed.clues.length, visit.pending.length - 1);
  const next = o.chooseDestination(first, visit.destinations[0].id);
  const journey = o.journey();
  assert.equal(journey.current, first);
  assert.equal(journey.choices[0].station, next.station);
  assert.equal(journey.courses.length, 9);
  assert.equal(journey.visitedStations.length, 1);
  const restored = createRailObservations(RAIL_DATA, o.saved);
  assert.equal(restored.missed(first).clues.length, missed.clues.length);
  assert.equal(restored.journey().choices[0].station, next.station);
});

test('같은 역을 반복 방문해도 보상과 배지는 중복되지 않는다', () => {
  const o = createRailObservations(RAIL_DATA);
  const first = o.routes[0].stops[0].name;
  o.visit(first, 100);
  o.visit(first, 200);
  assert.equal(o.progress().stations, 1);
  assert.equal(o.progress().badges, 0);
  const clue = o.missed(first).clues[0];
  o.observe(clue.id, 300);
  o.observe(clue.id, 400);
  assert.equal(o.progress().clues, 1);
});
