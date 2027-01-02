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
  assert.equal(o.progress().badges, 2);
});

test('생성된 RAIL_DATA의 역 튜플도 그대로 정규화한다', () => {
  const o = createRailObservations({ stations: [['서울역', 37.55, 126.97], ['대전역', 36.33, 127.43]], lines: [['x', '간선 기록길', [0, 1], [0, 1]]] });
  const v = o.visit('서울역');
  assert.equal(v.station.lat, 37.55);
  assert.equal(v.destinations[0].station, '대전역');
  assert.equal(v.pending[0].id, 'x:0:platform');
});

console.log('[PASS] rail observation: visit → clue → revisit → destination → badge/save');


test('미방문 역에서 목적지를 선택할 수 없고 방문 후 여행 로그가 저장된다', () => {
  const o = createRailObservations(data);
  assert.throws(() => o.chooseDestination('서울', 'a:대전'), /먼저 출발역/);
  const first = o.visit('서울');
  const chosen = o.chooseDestination('서울', first.destinations[0].id);
  assert.equal(chosen.from, '서울');
  assert.equal(o.journal().length, 1);
  const restored = createRailObservations(data, o.saved);
  assert.equal(restored.journal()[0].to, chosen.station);
});

test('재방문과 세 갈림길 선택은 서로 다른 배지를 기록한다', () => {
  const o = createRailObservations(data);
  const first = o.visit('서울');
  o.visit('서울');
  for (let i = 0; i < 3; i += 1) o.chooseDestination('서울', first.destinations[i % first.destinations.length].id);
  assert.equal(o.saved.badges.revisit.name, '다시 걷는 여행자');
  assert.equal(o.saved.badges.pathfinder.name, '갈림길의 안내자');
  assert.equal(o.progress().fieldBadges, 2);
});

test('배지 도감은 미획득 항목도 잠금 상태로 노출한다', () => {
  const o = createRailObservations(data);
  const catalog = o.badgeCatalog();
  assert.ok(catalog.some(b => b.earned === false));
  o.visit('서울');
  assert.ok(catalog.every(b => Object.hasOwn(b, 'earned')));
});
