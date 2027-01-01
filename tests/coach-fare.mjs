// 고속버스, 시외버스 요금: 알려진 실제 요금(2026-10-01 9 % 오른 뒤)과 견주고, 나이 할인과 심야 할증, 문 안 단말기에서 내는 값을 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { coachFare, coachQuote } from '../public/traffic-ext/bus-net.js';

const ix = JSON.parse(fs.readFileSync('public/bus/coach/index.json', 'utf8')), S = ix.s.map(s => s[0]);
const kmOf = (a, b, kind) => ix.r.filter(r => r[1] === kind && [[a, b], [b, a]].some(([p, q]) => S[r[2][0]].startsWith(p) && S[r[2].at(-1)].startsWith(q))).map(r => r[5])[0];
// [출발, 도착, 종류 번호, 실제 요금]
//   시외: 삼천포 https://www.ajunews.com/view/20261001081445081, 해운대 포항 https://www.kbmaeil.com/article/20261006500151
//   우등: 광주 같은 경북매일 기사. 부산, 대전, 강릉은 9월 요금에 9 %를 얹은 기사 어림값 https://www.ajunews.com/view/20260901165145819
const REAL = [
  ['삼천포', '서울남부', 9, 32100], ['삼천포', '부산서부', 9, 13000], ['삼천포', '창원', 9, 10400], ['삼천포', '진주', 9, 5300], ['해운대', '포항', 9, 15200],
  ['서울호남', '광주', 8, 33500], ['서울경부', '부산', 8, 43300], ['서울경부', '대전', 8, 18100], ['서울경부', '강릉', 8, 26800],
];
const off = REAL.map(([a, b, k, won]) => {
  const km = kmOf(a, b, k); assert.ok(km > 20, `${a} ${b} 노선이 있다`);
  const n = coachFare(k === 8 ? 'highway' : 'intercity', km), e = n / won - 1;
  // 해운대 포항은 같은 거리의 다른 시외 구간보다 비싸다. 거리식 하나로는 맞출 수 없다
  assert.ok(Math.abs(e) < (a === '해운대' ? .22 : .06), `${a} ${b} ${km} km: ${n}원, 실제 ${won}원`);
  return Math.abs(e);
});

const Q = (kind, km, age, min) => coachQuote(kind, km, { age, min }), day = 12 * 60;
// 심야: 22시부터 04시 전까지, 광주 서울 심야 우등은 낮 요금의 1.2배(40,200 / 33,500)
assert.equal(40200 / 33500, 1.2);
for (const [min, night] of [[1319, false], [1320, true], [1439, true], [1440 * 3 + 60, true], [239, true], [240, false], [day, false]]) assert.equal(Q('highway', 290, null, min).night, night, min + '분');
assert.equal(Q('highway', 290, 40, 1380).n, 39600); assert.equal(Q('intercity', 343, 40, 60).n, 38800);
assert.deepEqual(Q('airport', 330, 40, 60), { n: coachFare('airport', 330), night: false });
// 나이
const adult = coachFare('intercity', 124); assert.equal(adult, 13000);
for (const [age, won] of [[5, 0], [6, 6500], [12, 6500], [13, 10400], [18, 10400], [19, 13000], [80, 13000], [null, 13000], [undefined, 13000]]) assert.equal(Q('intercity', 124, age, day).n, won, '나이 ' + age);
assert.equal(Q('highway', 290, 15, day).n, coachFare('highway', 290), '우등 고속은 중고생 할인이 없다');
assert.equal(Q('highway', 290, 8, day).n, coachFare('highway', 290) / 2);
assert.equal(coachQuote('highway', 290).n, 33000, '시각을 모르면 낮 요금');

for (const kind of ['highway', 'intercity', 'airport']) for (let km = 1, last = 0; km < 480; km++) { const n = coachFare(kind, km); assert.ok(n >= last && n % 100 === 0, `${kind} ${km}`); last = n; }

const src = f => fs.readFileSync(f, 'utf8');
assert.ok(!/coachFare/.test(src('public/traffic-ext/bus-boarding.js')), '목록과 단말기는 같은 셈(coachQuote)을 쓴다');
console.log(`coach fare ok: 실제 요금과 ${REAL.length}구간 차이 평균 ${(off.reduce((a, b) => a + b) / off.length * 100).toFixed(1)} %`);
