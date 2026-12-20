// 시도별 농림어업 일자리 (public/npc/ko-personas.js agriWeights, AGRI_SIDO; public/god/body.js IND_AGRI):
//   취업자 가운데 농림어업 직업 몫이 2025 상반기 지역별고용조사 농업 구성비(전남 17.0 %, 경북 18.4 %, 대도시 약 1 % 추정)를 따르고,
//   농림어업 직업은 늘 기반산업 업종이며, 임금은 농림어업 평균 244만 원 비를 쓴다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sampleKoPersona, AGRI_SIDO, AGRI_ALL } from '../public/npc/ko-personas.js';
import { indPayK, IND_AGRI, IND_ALL } from '../public/god/body.js';
const T = JSON.parse(fs.readFileSync('public/data/npc/ko-personas-tables.json', 'utf8'));
const share = sido => { let n = 0, f = 0, bad = 0;
  for (let i = 0; i < 40000; i++) { const p = sampleKoPersona(T, { sido, sex: i & 1, age: 25 + i % 40, seed: i * 7919 + 13, employed: true });
    n++; if (p.ksco === '농림어업') { f++; if (p.ksic !== '기반산업') bad++; } }
  return { s: f / n, bad }; };
for (const [sd, lo, hi] of [['서울', .005, .02], ['경기', .005, .02], ['전남', .15, .21], ['경북', .16, .23], ['강원', .09, .14]]) {
  const r = share(sd); console.log('[info]', sd, (r.s * 100).toFixed(1) + ' %', '(목표', (AGRI_SIDO[sd] * AGRI_ALL).toFixed(1) + ' %)');
  assert.ok(r.s > lo && r.s < hi, sd + ' 농림어업 몫 ' + r.s); assert.equal(r.bad, 0, '농림어업 직업은 기반산업 업종');
}
// 농촌 도가 대도시보다 훨씬 많음
assert.ok(share('전남').s > share('서울').s * 8);
assert.equal(indPayK({ occupation: '기반산업 농림어업' }), IND_AGRI / IND_ALL);
assert.equal(indPayK({ occupation: '기반산업 기능원' }), 411 / IND_ALL, '다른 기반산업 직업은 묶음 값');
console.log('[PASS] farm-jobs');
