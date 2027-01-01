// 기차 운임: 2026년 12월에 팔린 어른 일반실 운임과 견주고, 나이, 쉬는 날, 갈아타기, 기관사 근무와 정차 순서를 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MIN, POS, railGate, railTotal, railWon } from '../public/lib/rail-fare.js';
import { railLines, railNetwork } from '../public/metro/intercity.js';

const names = railNetwork(JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')).origin).stations.map(s => s.name);
const at = (line, name) => { const i = railLines[line].indices.findIndex(k => names[k] === name); assert.ok(i >= 0, `${line}에 ${name}이 선다`); return i; };
assert.deepEqual(Object.keys(POS), Object.keys(railLines));
for (const [line, p] of Object.entries(POS)) {
  assert.equal(p.length, railLines[line].indices.length, line + ' 역 수');
  assert.ok(p.every((n, i) => n % 100 === 0 && (!i || n > p[i - 1])), line + ' 뒤로 갈수록 비싸다');
}
// [노선, 출발, 도착, 실제 운임]: https://train.asamaru.net 의 구간별 시간표(2026-12-21 ~ 26 갱신)
//   서울 부산 54,400과 용산 광주송정 42,000은 통합 기사에도 있다 https://www.khan.co.kr/article/202608061131001
const REAL = [
  ['K1', '서울', '대전', 21600], ['K1', '서울', '동대구', 39000], ['K1', '서울', '부산', 54400], ['K1', '대전', '부산', 33100], ['K1', '울산', '부산', 7500],
  ['K2', '용산', '익산', 29300], ['K2', '용산', '광주송정', 42000], ['K2', '용산', '목포', 48000], ['K3', '용산', '전주', 31600], ['K3', '용산', '여수엑스포', 45400], ['K3', '익산', '여수엑스포', 17800],
  ['K4', '동대구', '진주', 15500], ['K4', '마산', '진주', 7500], ['S1', '수서', '오송', 15400], ['S1', '수서', '울산', 47000], ['S1', '수서', '부산', 52900],
  ['K5', '청량리', '강릉', 26000], ['K6', '청량리', '안동', 27700],
  ['M1', '서울', '수원', 2700], ['M1', '서울', '대전', 10800], ['M1', '서울', '동대구', 21100], ['M1', '서울', '부산', 28600], ['M1', '대전', '부산', 17800],
];
const off = REAL.map(([line, a, b, won]) => {
  const n = railWon(line, at(line, a), at(line, b)), e = Math.abs(n / won - 1);
  assert.equal(n, railWon(line, at(line, b), at(line, a)), '돌아오는 값도 같다');
  assert.ok(e < (a === '익산' ? .1 : .015), `${a} ${b}: ${n}원, 실제 ${won}원`);
  return e;
});

// 나이: 같은 표의 어린이, 경로 운임 (서울 대전 10,800 / 15,100, 수원 서울 무궁화 1,300 / 1,900, 울산 부산 3,700 / 5,200)
const dj = o => railWon('K1', 0, 4, o), sw = o => railWon('M1', 0, 2, o), us = o => railWon('K1', 8, 9, o);
assert.deepEqual([dj({ age: 8 }), dj({ age: 70 }), sw({ age: 8 }), sw({ age: 70 }), us({ age: 12 }), us({ age: 65 })], [10800, 15100, 1300, 1900, 3700, 5200]);
for (const [age, won] of [[5, 0], [6, 10800], [13, 21600], [64, 21600], [null, 21600], [undefined, 21600]]) assert.equal(dj({ age }), won, '나이 ' + age);
// 쉬는 날 경로 할인은 무궁화호만
assert.equal(dj({ age: 70, rest: true }), 21600); assert.equal(sw({ age: 70, rest: true }), 1900); assert.equal(dj({ age: 8, rest: true }), 10800);
assert.deepEqual([null, 5, 8, 70].map(railGate), [MIN.slow, 0, 1300, 1800]);
// 갈아타기: 열차마다 따로 내고, 고속열차에서 갈아탄 일반열차는 30 % 싸다
const m = at('M1', '대전'), g = at('M1', '구미');
assert.equal(railTotal([['K1', 0, 4], ['M1', m, g]]), 21600 + 4800); assert.equal(railWon('M1', m, g), 6900);
assert.equal(railTotal([['M1', 0, m], ['M1', m, g]]), 10800 + 6900, '일반열차끼리는 할인이 없다');
assert.equal(railTotal([['K1', 0, 4], ['M1', m, g]], { age: 70 }), 15100 + 4800, '나이 할인과 겹치지 않는다');
assert.equal(railTotal([['K1', 0, 4], ['S1', 0, 4]], { crew: true }), railWon('S1', 0, 4), 'KTX 기관사는 자기 열차만');
assert.equal(railTotal([]), 0); assert.equal(railWon('K1', 3, 3), 0);
console.log(`rail fare ok: 실제 운임과 ${REAL.length}구간 차이 평균 ${(off.reduce((a, b) => a + b) / off.length * 100).toFixed(1)} %`);
