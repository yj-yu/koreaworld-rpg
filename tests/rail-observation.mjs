import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { createRailObservations, seedRailVisits } from '../public/journey/rail-observation-core.js';

const data = {
  stations: ['서울', '대전', '동대구', '부산', '강릉'].map((name, i) => ({ name, lat: 37 + i / 10, lon: 127 + i / 10 })),
  lines: [['a', '동해선 기록길', [0, 1, 2, 3], [0, 1, 2, 3]], ['b', '산과 바다 코스', [0, 4, 3], [0, 1, 2]]],
};

test('역 방문은 첫 방문·재방문·도착 이력을 구분한다', () => {
  const o = createRailObservations(data);
  const first = o.visit('서울', 10);
  assert.equal(first.first, true);
  assert.equal(first.pending.length, 6);
  assert.equal(o.progress().clues, 0);
  const again = o.visit('서울', 20);
  assert.equal(again.revisit, true);
  assert.equal(o.progress().revisits, 1);
  assert.equal(o.saved.arrivals.length, 2);
});

test('단서는 방문 후 1회만 보상하고 놓친 단서를 복원한다', () => {
  const o = createRailObservations(data);
  const first = o.visit('대전', 10).pending[0];
  assert.equal(o.observe(first.id, 11).newlyCollected, true);
  assert.equal(o.observe(first.id, 12).duplicate, true);
  assert.equal(o.missed('대전').clues.length, 2);
  assert.deepEqual(o.missedStations(), [{ name: '대전', clues: 2, revisits: 0 }]);
  const restored = createRailObservations(data, o.saved);
  assert.equal(restored.missed('대전').clues.length, 2);
  assert.equal(restored.observe(first.id, 13).duplicate, true);
});

test('다음 행동은 놓친 단서를 먼저 안내하고 코스 요약을 저장 복원한다', () => {
  const o = createRailObservations(data);
  assert.equal(o.nextAction().kind, 'visit');
  o.visit('서울');
  assert.equal(o.nextAction().kind, 'revisit');
  const clue = o.missed('서울').clues[0];
  o.observe(clue.id, 11);
  assert.equal(o.nextAction().kind, 'revisit');
  assert.equal(o.journeySummary().completion > 0, true);
  const restored = createRailObservations(data, o.saved);
  assert.equal(restored.journeySummary().clues, 1);
  assert.equal(restored.journeySummary().courses.length, 2);
});

test('다음 목적지 선택은 인접 역으로 제한되고 이력이 저장된다', () => {
  const o = createRailObservations(data);
  assert.throws(() => o.chooseDestination('서울', 'a:대전'), /먼저 역에 방문/);
  const first = o.visit('서울');
  const next = o.chooseDestination('서울', first.destinations[0].id);
  assert.ok(['대전', '강릉'].includes(next.station));
  assert.equal(o.saved.choices.서울.station, next.station);
  assert.equal(o.saved.choiceHistory.length, 1);
  assert.throws(() => o.chooseDestination('서울', 'bad'), /다음 목적지/);
});

test('코스 완료·재방문·탐색·길잡이 배지는 중복 생성되지 않는다', () => {
  const o = createRailObservations(data);
  for (const name of ['서울', '대전', '동대구', '부산']) o.visit(name);
  o.visit('부산');
  for (const name of ['서울', '대전', '동대구']) {
    const option = o.visit(name).destinations[0];
    o.chooseDestination(name, option.id);
  }
  assert.ok(o.saved.badges.a);
  assert.ok(o.saved.badges.revisit);
  assert.ok(o.saved.badges.navigator);
  const size = o.progress().badges;
  o.visit('부산');
  assert.equal(o.progress().badges, size);
});

test('실제 9코스 철도 자료와 51개 이상 역을 관찰 자료로 연결한다', () => {
  const o = createRailObservations(RAIL_DATA);
  assert.equal(o.routes.length, 9);
  assert.ok(o.stations.length >= 51);
  const origin = o.routes[0].stops[0].name;
  const first = o.visit(origin, 100);
  const originClues = o.allClues.filter(clue => clue.station.name === origin).length;
  assert.equal(first.pending.length, originClues);
  assert.equal(o.observe(first.pending[0].id, 101).newlyCollected, true);
  assert.equal(o.observe(first.pending[0].id, 102).duplicate, true);
  assert.equal(o.missed(origin).clues.length, originClues - 1);
  const route = o.routeProgress(o.routes[0].id);
  assert.equal(route.visited, 1);
  assert.equal(route.clues, 1);
  assert.equal(o.catalogue().length, 9);
  assert.equal(o.stationReport(origin).clues.filter(clue => clue.collected).length, 1);
  const restored = createRailObservations(RAIL_DATA, o.saved);
  assert.equal(restored.progress().stations, 1);
  assert.equal(restored.progress().clues, 1);
});

test('실제 역 도장 저장을 관찰 재진입 상태로 가져온다', () => {
  const seeded = seedRailVisits({}, { 서울: 77, 대전: 88 });
  const o = createRailObservations(data, seeded);
  assert.equal(o.progress().stations, 2);
  assert.equal(o.visit('서울').first, false);
  assert.equal(o.visit('대전').first, false);
  assert.equal(o.progress().revisits, 2);
  assert.deepEqual(seedRailVisits(seeded, { 서울: 99 }).visits, { 서울: 77, 대전: 88 });
});

console.log('[PASS] rail observation: visit → clue → revisit → destination → badge/save');

