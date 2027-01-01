// 마음 보기 (public/god/heart.js): 빛 규칙과 피드와 같은 '힘든 사람' 정의, 영어 문구
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tone, NEED, R, MAX, cityNeed, nearDot, nextOut, hhmm } from '../public/god/heart.js';

assert.equal(tone('lonely', false, false), 1);
assert.equal(tone('lonely', true, false), 2, 'relieved today is gold');
assert.equal(tone('good', false, true), 2, 'helped or reached by you is gold');
assert.equal(tone('fine', false, false), 0, 'people who are fine get no light');
// 피드(public/phone/feed.js)의 힘든 사람과 같은 상태여야 피드에서 본 사람을 거리에서도 같은 색으로 찾는다
const feed = fs.readFileSync('public/phone/feed.js', 'utf8'), m = /const NEED = new Set\((\[[^\]]+\])\)/.exec(feed);
assert.deepEqual([...NEED].sort(), JSON.parse(m[1].replace(/'/g, '"')).sort());
assert.ok(R >= 100 && R <= 200 && MAX <= 60);
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
for (const k of ['마음 보기', '마음 보기 끔', '둘레 {0}m에 힘든 사람 {1}명, 마음이 풀린 사람 {2}명', '가장 가까운 사람', 'E로 말을 걸어 보세요']) assert.ok(en[k], k);
const src = fs.readFileSync('public/god/heart.js', 'utf8');
for (const w of src.match(/WHY = \{[^}]+\}/)[0].match(/'[가-힣 ]+'/g)) assert.ok(en[w.slice(1, -1)], w);
// 서울 전체 지도: 힘든 사람은 파랑(1), 오늘 도운 사람은 금빛(2), 괜찮은 사람, 아이, 식구, 지금 몸은 없음
const C = [['a', 'lonely', 40], ['b', 'fine', 40], ['c', 'st_money', 9], ['d:fam:sp0', 'lonely', 40], ['e', 'fine', 30], ['me', 'lonely', 30]].map(([u, sit, age]) => ({ uuid: u, age, plan: [[0, 24, 'x']], sit }));
const cn = cityNeed(C, n => ({ t: { sit: n.sit }, r: {} }), () => ({ lat: 37.5, lon: 127 }), u => u === 'e', 'me');
assert.deepEqual(cn.map(p => [p.n.uuid, p.k]), [['a', 1], ['e', 2]]);
for (const k of ['힘든 사람', '마음이 풀린 사람', '일과로 추정한 자리', '서울 전체', '큰 지도(M)에서 어디 있는지 볼 수 있어요']) assert.ok(en[k], k);
// 점 누르기: 화면 16 px 안 가장 가까운 점
const dots = [{ lat: 0, lon: 0, id: 1 }, { lat: 0, lon: 10, id: 2 }], toXZ = (la, lo) => [lo, la];
assert.equal(nearDot(dots, 9, 0, 1, toXZ)[0].id, 2); assert.equal(nearDot(dots, 5, 30, 1, toXZ), null); assert.equal(nearDot(dots, 5, 30, 3, toXZ)[0].id, 1);
// 집에 있는 사람이 나오는 시각
const pn = { plan: [[0, 7.5, 'sleep', 'home'], [7.5, 8.25, 'commute_transit', 'work'], [8.25, 18, 'work_focus', 'work'], [18, 24, 'home_rest', 'home']] };
assert.equal(nextOut(pn, 3), 7.5); assert.equal(nextOut(pn, 20), 7.5); assert.equal(nextOut(pn, 7.6), 8.25); assert.equal(hhmm(7.5), '07:30'); assert.equal(hhmm(8.25), '08:15');
for (const k of ['집에 있음', '집에 있어요, {0}에 나와요']) assert.ok(en[k], k);
console.log('heart ok');
