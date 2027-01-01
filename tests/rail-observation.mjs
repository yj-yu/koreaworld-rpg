import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRailObservations } from '../public/journey/rail-observation-core.js';

const data = {
  stations: ['서울', '대전', '동대구', '부산', '강릉'].map((name, i) => ({ name, lat: 37 + i / 10, lon: 127 + i / 10 })),
  lines: [
    ['a', '동해선 기록길', [0, 1, 2, 3], [0, 1, 2, 3]],
    ['b', '산과 바다 코스', [0, 4, 3], [0, 1, 2]],
  ],
};

test('역 방문은 첫 방문과 재방문을 구분하고 단서를 자동 수집하지 않는다', () => {
  const o = createRailObservations(data);
  const first = o.visit('서울', 10);
  assert.equal(first.first, true);
  assert.equal(first.pending.length, 6);
  assert.equal(o.progress().clues, 0);
  const again = o.visit('서울', 20);
  assert.equal(again.revisit, true);
  assert.equal(again.pending.length, 6);
});

test('관찰 단서는 방문 후 1회만 보상하고 저장 복원된다', () => {
  const o = createRailObservations(data);
  const first = o.visit('대전', 10).pending[0];
  assert.equal(o.observe(first.id, 11).newlyCollected, true);
  assert.equal(o.observe(first.id, 12).duplicate, true);
  assert.equal(o.progress().clues, 1);
  const restored = createRailObservations(data, o.saved);
  assert.equal(restored.missed('대전').clues.length, 2);
  assert.equal(restored.observe(first.id, 13).duplicate, true);
});

test('다음 목적지 선택은 실제 인접 역으로 제한된다', () => {
  const o = createRailObservations(data);
  o.visit('서울');
  const next = o.chooseDestination('서울', o.visit('서울').destinations[0].id);
  assert.ok(['대전', '강릉'].includes(next.station));
  assert.equal(o.saved.choices.서울.station, next.station);
  assert.throws(() => o.chooseDestination('서울', 'bad'), /다음 목적지/);
});

test('코스 전체 방문은 배지를 주고 중복 방문으로 배지를 중복 생성하지 않는다', () => {
  const o = createRailObservations(data);
  for (const name of ['서울', '대전', '동대구', '부산']) o.visit(name);
  assert.equal(o.progress().badges, 1);
  o.visit('부산');
  assert.equal(o.progress().badges, 1);
});

test('생성된 RAIL_DATA의 역 튜플도 그대로 정규화한다', () => {
  const o = createRailObservations({ stations: [['서울역', 37.55, 126.97], ['대전역', 36.33, 127.43]], lines: [['x', '간선 기록길', [0, 1], [0, 1]]] });
  const v = o.visit('서울역');
  assert.equal(v.station.lat, 37.55);
  assert.equal(v.destinations[0].station, '대전역');
  assert.equal(v.pending[0].id, 'x:0:platform');
});

console.log('[PASS] rail observation: visit → clue → revisit → destination → badge/save');


test('재탐색 진행과 선택 목적지는 저장 후 복원되고 중복 보상은 늘지 않는다', () => {
  const o = createRailObservations(data);
  const first = o.visit('서울', 10);
  const choice = first.destinations[0];
  o.chooseDestination('서울', choice.id);
  o.observe(first.pending[0].id, 11);
  o.visit(choice.station, 12);
  o.visit('서울', 13);
  o.visit('서울', 14);
  o.visit('서울', 15);
  assert.equal(o.progress().revisits, 3);
  assert.ok(o.saved.badges.revisit);
  const restored = createRailObservations(data, o.saved);
  assert.equal(restored.nextDestination('서울').station, choice.station);
  assert.equal(restored.missed('서울').clues.length, 5);
  assert.equal(restored.progress().badges, o.progress().badges);
});

test('관찰 유형 도감은 세 역을 관찰해야 열리고 재방문과 독립적으로 유지된다', () => {
  const o = createRailObservations(data);
  for (const name of ['서울', '대전', '동대구']) {
    const visit = o.visit(name);
    o.observe(visit.pending.find(clue => clue.kind === 'platform').id);
  }
  assert.ok(o.saved.badges['kind-platform']);
  assert.equal(o.progress().clues, 3);
});
