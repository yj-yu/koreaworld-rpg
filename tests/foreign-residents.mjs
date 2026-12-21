// 외국인 주민(public/npc/regional-citizen.js foreignOf, foreignName): 2025 인구주택총조사(등록센서스) 표 16 시도별 외국인 비율, 표 15 국적
// Run: node tests/foreign-residents.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FOREIGN_SIDO, FOREIGN_AGE, FOREIGN_K, FOREIGN_NAT, FN, foreignOf, foreignName } from '../public/npc/regional-citizen.js';

assert.equal(Object.keys(FOREIGN_SIDO).length, 17);
const share = (sido, age) => { let k = 0; const c = {}; for (let i = 0; i < 40000; i++) { const r = foreignOf(sido, age, ((i * 7919) % 40000) / 40000, ((i * 104729) % 9973) / 9973); if (r) { k++; c[r] = (c[r] || 0) + 1; } } return [k / 40000, c]; };
// 1. 20~59세 몫 = 시도 비율 x FOREIGN_K, 그 밖 나이는 없음, 모르는 시도도 없음
for (const s of ['충남', '부산', '서울']) assert.ok(Math.abs(share(s, 35)[0] - FOREIGN_SIDO[s] * FOREIGN_K / 100) < .004, s + ' ' + share(s, 35)[0]);
assert.ok(share('충남', 35)[0] > share('경기', 35)[0] && share('경기', 35)[0] > share('부산', 35)[0], 'order');
assert.equal(share('충남', 70)[0], 0); assert.equal(share('충남', 15)[0], 0); assert.equal(share('없는곳', 35)[0], 0);
assert.equal(share('충남', FOREIGN_AGE[0])[0] > 0, true); assert.equal(share('충남', FOREIGN_AGE[1])[0] > 0, true);
// 2. 국적 비: 표 15 상위 아홉의 비 (한국계 중국 535, 베트남 318, ... 필리핀 60)
{ const [, c] = share('경기', 30), tot = FOREIGN_NAT.reduce((a, q) => a + q[1], 0), n = Object.values(c).reduce((a, b) => a + b, 0);
  for (const [k, v] of FOREIGN_NAT) assert.ok(Math.abs(c[k] / n - v / tot) < .03, k + ' ' + c[k] / n); assert.equal(FOREIGN_NAT.length, 9); }
// 3. 이름: 국적마다 성과 성별 이름, 영어 화면 이름은 en.json에 전체로 있음(한글 소리대로 읽지 않음)
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
for (const nat of Object.keys(FN)) for (const sx of ['f', 'm']) for (let h = 0; h < 200; h++) {
  const nm = foreignName(nat, sx, h * 2654435761 >>> 0);
  assert.ok(FN[nat][sx].some(g => nm.includes(g)) && FN[nat].sur.some(s => nm.includes(sx === 'f' && nat === '우즈베키스탄' ? s.replace(/프$/, '바') : s)), nm);
  assert.ok(/^[A-Z][a-z]+( [A-Z][a-z]+)+$/.test(en[nm] || ''), nm + ' > ' + en[nm]);
}
assert.equal(en['{0} 씨는 {1}에서 와 {2} {3}에 사는 주민입니다.'], '{0} came from {1} and lives in {3}, {2}.');
for (const [k] of FOREIGN_NAT) assert.ok(en[k], k);
console.log('[PASS] foreign-residents');
// 4. 일하는 외국인 주민의 일(외국인 취업자 산업 몫): 공장 44.9 %, 음식 서비스 20.4 %, 청소 13.4 %, 나머지는 원래 일
{ const { foreignJob, FOREIGN_JOBS } = await import('../public/npc/regional-citizen.js'); const c = {}; for (let i = 0; i < 10000; i++) { const j = foreignJob(i / 10000); c[j] = (c[j] || 0) + 1; }
  for (const [k, p] of FOREIGN_JOBS) assert.ok(Math.abs(c[k] / 100 - p) < .2, k + ' ' + c[k]); assert.ok(Math.abs(c.null / 100 - 21.3) < .2);
  for (const [k] of FOREIGN_JOBS) assert.ok(en[k], k); }
console.log('[PASS] foreign-residents jobs');
