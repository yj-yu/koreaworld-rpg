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

test('재방문은 놓친 단서를 다시 보여주고 코스 선택을 복원한다', () => {
  const o = createRailObservations(data);
  const first = o.visit('서울', 10);
  const routeB = first.routes.find(row => row.id === 'b');
  o.selectRoute('서울', routeB.id);
  const clueA = first.pending.find(row => row.routeId === 'a');
  const wrong = o.observe(clueA.id, 11, routeB.id);
  assert.equal(wrong.wrong, true);
  assert.equal(wrong.newlyCollected, false);
  assert.equal(o.progress().wrongAttempts, 1);
  const clueB = first.pending.find(row => row.routeId === 'b');
  assert.equal(o.observe(clueB.id, 12, routeB.id).newlyCollected, true);
  const restored = createRailObservations(data, o.saved);
  const revisit = restored.visit('서울', 20);
  assert.equal(revisit.revisit, true);
  assert.equal(revisit.selectedRoute, 'b');
  assert.equal(revisit.pending.some(row => row.routeId === 'a'), true);
  assert.equal(revisit.pending.some(row => row.routeId === 'b'), true);
  assert.equal(restored.saved.choices.서울.routeId, 'b');
});

test('저장된 경유역과 관찰 코스는 서로 덮어쓰지 않는다', () => {
  const o = createRailObservations(data);
  o.visit('서울', 1);
  const destination = o.chooseDestination('서울', 'a:대전');
  o.selectRoute('서울', 'b');
  assert.equal(destination.station, '대전');
  assert.equal(o.saved.choices.서울.station, '대전');
  assert.equal(o.saved.choices.서울.routeId, 'b');
  const restored = createRailObservations(data, o.saved);
  assert.equal(restored.saved.choices.서울.station, '대전');
  assert.equal(restored.visit('서울').selectedRoute, 'b');
});

console.log('[PASS] rail observation revisit, wrong clue recovery, route and destination persistence');
