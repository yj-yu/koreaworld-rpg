// 원본 터미널을 게임의 터미널과 맞추는 규칙: 가까운 겹침, 옮긴 터미널, 이름이 같은 다른 군, 원본 안의 겹침, 새로 받는 조건.
// The matching rule of scripts/bus-terminals/reconcile.mjs on hand-made cases.
import assert from 'node:assert/strict';
import { RULE, accept, metres, reconcile, same } from '../scripts/bus-terminals/reconcile.mjs';

const M = 1 / 110950, at = (name, north = 0, east = 0, more = {}) => ({ name, lat: 36 + north * M, lon: 128 + east / 88240, type: 'intercity', exp: '', sub: '', ...more });
assert.ok(Math.abs(metres(at('가'), at('나', 300, 400)) - 500) < 1);

// 1. 아주 가까우면 이름이 달라도 같은 곳
assert.equal(same(at('가고속버스터미널'), at('나시외버스터미널', RULE.ANY - 5)), 'near');
assert.equal(same(at('가고속버스터미널'), at('나시외버스터미널', RULE.ANY + 5)), '');
// 2. 곳 이름이 한쪽에 들어 있으면 조금 더 멀어도
assert.equal(same(at('연무대고속터미널'), at('연무시외버스터미널', 170)), 'part');
assert.equal(same(at('신태인공용버스터미널'), at('태인터미널', 620)), '', '신태인과 태인은 다른 읍면이다');
// 3. 곳 이름이 같으면 옮긴 거리까지
assert.equal(same(at('영동시외버스터미널'), at('영동시외버스공용터미널', 1090)), 'name');
assert.equal(same(at('남원고속버스터미널'), at('남원공용버스터미널', 1450)), '', '한 도시의 두 터미널');
// 4. 글자까지 같은 이름
assert.equal(same(at('속초고속버스터미널'), at('속초 고속버스 터미널', 2380)), 'moved');
// 이름이 같아도 다른 군이면 다른 곳
assert.equal(same(at('강진버스터미널'), at('강진버스터미널', 0, 80000)), '');
assert.equal(same(at('고성시외버스터미널'), at('고성시외버스터미널', 380000, 10000)), '');

// 새로 받는 조건
{ const none = () => [], poles = () => ['마을회관', '농협앞'], station = () => ['농협앞', '가은터미널'];
  assert.equal(accept(at('양동', 0, 0, { type: 'local', sub: 'NAI1' }), none), '', 'TAGO 번호가 있으면 받는다');
  assert.equal(accept(at('가시외버스터미널'), none), '', '이름이 시외버스터미널');
  assert.equal(accept(at('가마을회관', 0, 0, { type: 'local' }), station), 'not named as a station');
  assert.equal(accept(at('가은버스정류장', 0, 0, { type: 'local' }), poles), 'no official stop named as a station nearby');
  assert.equal(accept(at('가은버스정류장', 0, 0, { type: 'local' }), station), '');
  let asked; accept(at('가은버스정류장', 0, 0, { type: 'local' }), (row, m) => { asked = m; return []; }); assert.equal(asked, RULE.CORROB); }

// 전체: 게임의 터미널 셋, 원본 열한 줄
{ const game = [{ id: 'A', name: '가시외버스터미널', lat: 36, lon: 128 }, { id: 'B', name: '강진버스여객터미널', lat: 36.5, lon: 128 }, { id: 'C', name: '다터미널', lat: 37, lon: 128 }];
  const g = (i, n, e) => ({ lat: game[i].lat + n * M, lon: game[i].lon + e / 88240 });
  const up = [
    { ...at('가고속버스터미널'), ...g(0, 120, 0) },                       // 가까운 겹침
    { ...at('가시외버스터미널'), ...g(0, 40, 0) },                        // 더 가까운 줄이 그 터미널의 짝이 된다
    { ...at('강진공용버스터미널'), ...g(1, 0, 70000) },                   // 이름이 같은 다른 군: 새 터미널
    { ...at('강진시외버스터미널'), ...g(1, 900, 0) },                     // 같은 읍 안: 짝
    { ...at('라시외버스터미널'), lat: 35, lon: 127 },                     // 새 터미널
    { ...at('라시외버스터미날', 0, 0, { sub: 'NAI9' }), lat: 35 + 30 * M, lon: 127 }, // 원본 안의 겹침: TAGO 번호가 있는 줄이 남는다
    { ...at('라 시외버스터미널'), lat: 35 + 60 * M, lon: 127 },           // 같은 곳의 세 번째 줄
    { ...at('마정류장', 0, 0, { type: 'local' }), lat: 35.5, lon: 127 },  // 둘레에 역 이름이 없다
    { ...at('바정류장', 0, 0, { type: 'local' }), lat: 35.7, lon: 127 },  // 둘레에 바터미널 정류장이 있다
    { ...at('사슈퍼앞', 0, 0, { type: 'local' }), lat: 35.9, lon: 127 },
    { ...at('강진시외버스터머널'), ...g(1, 905, 0) },                     // 짝이 된 줄 옆의 잘못 적은 이름: 새 터미널이 아니다
  ];
  const near = row => (row.name === '바정류장' ? ['바터미널'] : ['사거리']);
  const R = reconcile(game, up, near);
  assert.deepEqual(R.matched.map(m => [m.at, m.row.name, m.rule]), [[0, '가시외버스터미널', 'near'], [1, '강진시외버스터미널', 'name']]);
  assert.deepEqual(R.added.map(a => [a.name, a.also]), [['강진공용버스터미널', []], ['라시외버스터미날', ['라 시외버스터미널', '라시외버스터미널']], ['바정류장', []]]);
  assert.deepEqual(R.rejected.map(r => [r.row.name, r.why]), [['마정류장', 'no official stop named as a station nearby'], ['사슈퍼앞', 'not named as a station']]);
  assert.deepEqual(R.absorbed.map(r => r.name), ['강진시외버스터머널']);
  assert.equal(R.matched.length + R.added.length + R.added.reduce((n, a) => n + a.also.length, 0) + R.rejected.length + R.absorbed.length, up.length - 1, '한 터미널에 붙은 두 번째 줄만 빠진다');
  // 차례를 바꿔도 결과가 같다
  const again = reconcile(game, [...up].reverse(), near);
  assert.deepEqual(again.matched, R.matched); assert.deepEqual(again.added.map(a => a.name), R.added.map(a => a.name)); assert.deepEqual(again.added.map(a => [...a.also].sort()), R.added.map(a => [...a.also].sort()));
  // 게임에 터미널이 없으면 모두 새 터미널이거나 버려진다
  assert.equal(reconcile([], up, near).matched.length, 0); }

console.log('[PASS] bus terminal reconciliation: near, part, name, moved, same name in another county, upstream duplicates, acceptance');
