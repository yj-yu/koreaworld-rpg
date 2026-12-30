// 시민 외형(아키타입)이 프로필의 성별, 나이와 맞는지 검사 (2026-12-11: 군중 외형과 프로필이 따로 놀던 문제)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setNpcTemplates, pickCitizenArchetype, arFits, fitLook, freeProfile, hashString, isKid } from '../public/npc/core.js';

const J = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const T = J('public/data/npc/templates.json'), C = J('public/data/npc/seoul-citizens.json').citizens;
setNpcTemplates(T);
const all = () => true, F = T.ch.sx[1];

// 1. 프로필로 고른 외형은 언제나 그 프로필과 맞는다 (여자는 남자 작업복을 입지 않는다)
for (const n of C) assert.ok(arFits(pickCitizenArchetype(n), n), `${n.sex} ${n.age} ${n.occupation} -> ${pickCitizenArchetype(n)}`);
assert.notEqual(pickCitizenArchetype({ sex: F, age: 40, occupation: '음식 판매원' }), 'kr-worker');
for (const occupation of ['건설 현장 작업원', '전기 설치원', '거리 청소원']) assert.equal(pickCitizenArchetype({ sex: T.ch.sx[0], age: 40, occupation }), 'kr-worker', occupation);
// 가게, 식당, 병원, 경비, 운전 일을 하는 남자는 현장 작업복을 입지 않는다
for (const occupation of ['음식 판매원', '택시 운전원', '간호사', '건물 경비원', '미용사']) assert.equal(pickCitizenArchetype({ sex: T.ch.sx[0], age: 40, occupation }), 'kr-office-m', occupation);

// 2. 장소 규칙이 외형을 정해도, 그 자리에 서는 시민은 외형과 맞는다
let swapped = 0;
for (const a of T.ar) for (let s = 0; s < 400; s++) {
  const n = C[(s * 7) % C.length], [fa, fn] = fitLook(a, n, C, hashString(a + s), all);
  assert.ok(arFits(fa, fn), `${a} with ${n.sex} ${n.age} -> ${fa} ${fn.sex} ${fn.age}`);
  if (fn !== n) swapped++;
  if (/child/.test(a) && !isKid(n)) assert.ok(isKid(fn) && fn.guardianUuid === n.uuid, 'child look makes a child with the citizen as guardian');
}
assert.ok(swapped > 0);

// 3. 맞는 시민이 없고 그 외형 모델도 없으면 외형을 프로필에 맞춘다
const old = { uuid: 'x', sex: F, age: 80, occupation: '은퇴' }, [a3, n3] = fitLook('kr-youth-m', old, [], 1, all);
assert.equal(n3, old); assert.equal(a3, 'kr-senior-f');
console.log('npc-look ok', { swapped });

// A citizen next to a bus must not also appear in the boarding queue.
const double = { ...old, uuid:'second' };
const used = new Set([old.uuid]);
assert.equal(freeProfile(a3, old, [old,double], 0, used), double);
assert.equal(freeProfile(a3, old, [old], 0, used), null);
assert.equal(freeProfile(a3, {...old,npc_id:42}, [double], 0, used), null);
const kid = fitLook(T.ar[5], old, [], 1, all)[1];
const sibling = freeProfile(T.ar[5], kid, [old,double], 0, new Set([kid.uuid]));
assert.ok(isKid(sibling) && sibling.guardianUuid === double.uuid && sibling.uuid !== kid.uuid);
