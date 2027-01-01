// 응급실 본인부담금(public/lib/er-copay.js): 등급, 가벼운 증상 90 %, 6세 미만, 의료급여와 응급의료관리료, 병원 등급 찾기
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VISIT_ER, careFee, erWon, gradeAt } from '../public/lib/er-copay.js';
const read = p => JSON.parse(readFileSync(new URL('../public/data/' + p, import.meta.url), 'utf8')), J = read('city-interact.json');
const y26 = Date.parse('2026-12-31T23:59:00+09:00'), y27 = Date.parse('2027-01-01T00:00:00+09:00'), G = [1, 2, 3, 4];
assert.deepEqual(G.map(g => erWon(g, { mild: true, t: y26 })), [220000, 100000, 40000, 40000]);
assert.deepEqual(G.map(g => erWon(g, { t: y26 })), [130000, 60000, 40000, 40000]);
// 90 %는 6세 미만도 같고, 무거운 증상만 외래처럼 깎는다. 나이를 모르면 어른
assert.deepEqual([erWon(1, { mild: true, age: 3 }), erWon(1, { age: 3 }), erWon(1, { age: 6 }), erWon(1, { age: NaN })], [220000, 91000, 130000, 130000]);
// 관리료: 점수 x 단가. 2024년 단가에 1등급 가산 10 %면 권역센터인 안동병원이 안내하는 77,840원이 된다
assert.equal(Math.round(871.43 * 81.2 * 1.1 / 10) * 10, 77840);
assert.deepEqual([y26, y27].map(t => G.map(g => careFee(g, t))), [[73030, 63950, 25810, 0], [73810, 64640, 26090, 0]]);
assert.deepEqual([erWon(1, { aid: true, name: '서울대학교병원', t: y26 }), erWon(1, { aid: true, mild: true, name: '서울대학교병원', t: y26 }), erWon(3, { aid: true, mild: true, name: '병원', t: y26 })], [2000, 75030, 27310]);
// 거점 자료에서 등급 찾기: 이름이 먼저, 다음은 바로 곁, 자료에 없으면 상급종합만 지역센터
const seoul = read('seoul-bases.json').hospital.map(([name, x, z, grade]) => ({ name, x, z, grade }));
for (const b of seoul) assert.equal(gradeAt(b.name + '@1,2', b.x + 90, b.z, seoul), b.grade, b.name);
assert.equal(gradeAt('서울대병원', 1886, -1373, seoul), 1); assert.equal(gradeAt('모르는종합병원', 1886, -1373 + 1100, seoul), 3);
assert.deepEqual([gradeAt('부산대학교병원', 0, 0), gradeAt('모르는종합병원', 0, 0)], [2, 3]);
assert.equal(J.menu.er.find(r => r[0] === VISIT_ER)?.[1], erWon(3, { mild: true })); assert.ok(!J.svcRegion.kinds.includes('er'), '지역 물가를 곱하지 않음');
console.log('er-copay OK');
