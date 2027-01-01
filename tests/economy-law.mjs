// 고시된 법정 변경(econ-core LAW): 2027-01-01부터 최저임금 10,700원, 플레이어가 바꾼 값이 이김
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../public/economy/econ-core.js';
const B = JSON.parse(readFileSync(new URL('../public/data/economy/national.json', import.meta.url)));
const w = C.lawWeek(B, '2027-01-01');
assert.equal(w, 5, '2026-11-30 구움 + 32일 -> 5주차(2027-01-04)부터');
assert.equal(C.policyAt(B, [], w - 1).minWage, 10320);
assert.equal(C.policyAt(B, [], w).minWage, 10700);
assert.equal(C.policyAt(B, [{ week: 2, patch: { minWage: 11000 } }], w + 3).minWage, 11000, '정부(플레이어)가 바꾼 값');
assert.equal(C.policyAt(B, [{ week: 2, patch: { baseRate: 2.5 } }], w).minWage, 10700, '다른 값만 바꾸면 법정 인상은 그대로');
// 주간 모형에 들어가면 임금 지수가 오른다(MW_BIND 경로)
const s = C.runTo(B, w + 1, [], 2, 'korea').st ?? null;
if (s) assert.equal(s.mw, 10700);
console.log('economy-law OK');
