// 지방 시민 1인 가구 (public/npc/regional-citizen.js ALONE_SIDO, regionAlone): 2025 등록센서스 표 51 시도별 1인 가구 비율의 서울 대비만큼 혼자 사는 사람을 남긴다
import assert from 'node:assert/strict';
import { regionalize, ALONE_SIDO, regionAlone, OLD_ALONE_SIDO, oldAloneT, OLD_ALONE0, OLD_SP0, youngAloneK, UNWED_SIDO, unwedYoung, regionMarital } from '../public/npc/regional-citizen.js';
const N = 4000, share = (sido, age = 40) => { let k = 0; for (let i = 0; i < N; i++) if (/^혼자/.test(regionAlone('혼자 거주', sido, age, (i + .5) / N))) k++; return k / N; };
assert.equal(share('서울'), 1, '서울은 그대로');
assert.equal(share('없는 곳'), 1, '모르는 시도는 그대로');
for (const sd of Object.keys(ALONE_SIDO)) assert.ok(Math.abs(share(sd) - youngAloneK(sd)) < .002, sd);
assert.ok(share('경기') < share('강원') && share('강원') < 1, '경기는 강원보다 혼자 사는 사람이 적다');
assert.ok(share('전남') < .85 && share('전남') < share('대전'), '전남 1인 가구는 대부분 어르신이라 젊은 1인 가구는 적다');
assert.equal(regionAlone('혼자 거주', '경기', 28, .99), '부모와 동거');
assert.equal(regionAlone('혼자 거주 (배우자 별거)', '울산', 50, .99), '배우자와 거주');
assert.equal(regionAlone('배우자와 거주', '경기', 50, .99), '배우자와 거주', '혼자가 아니면 그대로');
// 65세 이상: 표 56 고령자 1인가구 비율로 혼자 사는 몫 T. 서울 묶음(혼자 4, 배우자와 16, 나머지 21 / 41)을 옮기면 T에 맞음
assert.equal(Object.keys(OLD_ALONE_SIDO).length, 17);
assert.ok(oldAloneT('전남') > oldAloneT('부산') && oldAloneT('부산') > oldAloneT('서울') && oldAloneT('서울') > .18 && oldAloneT('전남') < .3, 'old alone order');
assert.ok(oldAloneT('서울') > .19 && oldAloneT('서울') < .21 && oldAloneT('전남') > .26, 'old alone by households and adults');
for (const sd of ['전남', '경기', '세종']) { let a = 0; const N = 4100; for (let i = 0; i < N; i++) { const u = ((i * 7919) % 997) / 997, k = i % 41; const ft = k < 4 ? '혼자 거주' : k < 20 ? '배우자와 거주' : '기타2세대'; if (/^혼자/.test(regionAlone(ft, sd, 70, u))) a++; }
  assert.ok(Math.abs(a / N - oldAloneT(sd)) < .02, sd + ' ' + a / N + ' ' + oldAloneT(sd)); }
assert.equal(regionAlone('기타2세대', '전남', 70, 0), '기타2세대'); assert.equal(regionAlone('혼자 거주', '서울', 70, .99), '혼자 거주');
// 혼인 상태 (regionMarital): 표 13 시도 미혼율에서 65세 이상 몫을 뺀 18~64세 미혼율의 서울 비만큼 30~64세 미혼을 남김
assert.equal(Object.keys(UNWED_SIDO).length, 17);
assert.ok(unwedYoung('서울') > 45 && unwedYoung('서울') < 50 && unwedYoung('전남') < unwedYoung('경기') && unwedYoung('경기') < unwedYoung('서울'), 'unwed order');
const wed = (sido, age, ms = '미혼', ft = '부모와 동거') => { let k = 0; for (let i = 0; i < N; i++) { const n = { age, marital_status: ms, family_type: ft }; if (regionMarital(n, { ...n }, sido, (i + .5) / N).marital_status === '미혼') k++; } return k / N; };
assert.equal(wed('서울', 40), 1); assert.equal(wed('전남', 25), 1, '20대는 그대로'); assert.equal(wed('전남', 70), 1, '65세 이상은 그대로');
assert.ok(Math.abs(wed('전남', 40) - unwedYoung('전남') / unwedYoung('서울')) < .002 && wed('전남', 40) < wed('대전', 40), 'jeonnam');
{ const n = { age: 38, marital_status: '미혼', family_type: '혼자 거주' }, o = regionMarital(n, { ...n }, '경남', 0); assert.equal(o.marital_status, '미혼');
  const o2 = regionMarital(n, { ...n }, '경남', .999); assert.equal(o2.marital_status, '배우자있음'); assert.equal(o2.family_type, '배우자,자녀와 거주');
  const o3 = regionMarital({ ...n, age: 50 }, { ...n, age: 50, family_type: '배우자와 거주' }, '울산', .5); assert.equal(o3.marital_status, '배우자있음', '가족 형태와 맞춤');
  const m = { age: 72, marital_status: '배우자있음', family_type: '배우자와 거주' }; assert.equal(regionMarital(m, { ...m, family_type: '혼자 거주' }, '전남', .5).marital_status, '사별'); }
// 지역 시민을 만드는 경로에서도 0~1 전체를 사용한다. 상위 9비트를 997로 나누면 .513 이상을 뽑지 못한다.
const local = (sido, age, family_type, marital_status, u) => regionalize(
  { uuid: 'sample', age, occupation: '무직', family_type, marital_status },
  { sido, sigungu: '가상군', lat: 35, lon: 127 }, [], {}, () => u * 2 ** 32, []);
for (const [sido, age, ft, ms, prob] of [
  ['경기', 28, '혼자 거주', '미혼', youngAloneK('경기')],
  ['전남', 73, '배우자와 거주', '배우자있음', (oldAloneT('전남') - OLD_ALONE0) / OLD_SP0]
]) {
  assert.equal(local(sido, age, ft, ms, prob - .001).family_type, '혼자 거주');
  assert.notEqual(local(sido, age, ft, ms, prob + .001).family_type, '혼자 거주');
}
for (const ms of ['사별', '이혼']) {
  const n = local('경기', 62, '혼자 거주', ms, .99);
  assert.equal(n.marital_status, ms);
  assert.equal(n.family_type, '혼자 거주');
}
console.log('[PASS] region-alone');
