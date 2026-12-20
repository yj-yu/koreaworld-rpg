// 지역 난방비, 냉방비(lib/kr-life-economy.js seasonalUtility): 가까운 관측소 평년 기온의 난방도일, 냉방도일 비
import assert from 'node:assert/strict';
import { seasonalUtility, ST_MEAN, REG_ST, REGIONS, gasK, GAS_516 } from '../public/lib/kr-life-economy.js';
import { TEMP_ST } from '../public/app-ext/weather.js';
for (const [k, , , mean] of TEMP_ST) if (ST_MEAN[k]) assert.deepEqual(ST_MEAN[k], mean, 'TEMP_ST와 같은 평년 ' + k);
for (const [r, st] of Object.entries(REG_ST)) assert.ok(REGIONS[r] && ST_MEAN[st], r);
const u = (m, r) => seasonalUtility(m, r, 2.3).extraWon;
assert.ok(Math.abs(u(1, 'seoul') - 78000) <= 2000, 'seoul 1월 ' + u(1, 'seoul'));
assert.ok(u(1, 'gangwon') > u(1, 'seoul') * 1.1 && u(1, 'jeju') < u(1, 'seoul') * .75 /* 따뜻하지만 도시가스가 21 % 비쌈(gasK) */, [u(1, 'gangwon'), u(1, 'jeju')].join());
assert.ok(u(1, 'busan') < u(1, 'daejeon'), '부산이 대전보다 덜 든다');
assert.ok(u(8, 'daegu') > u(8, 'seoul') && u(8, 'gangwon') < u(8, 'seoul'), [u(8, 'daegu'), u(8, 'gangwon')].join());
// 도시가스 소매비 시도 차이(참가격 2026-07): 서울 1, 제주 1.21, 광주 0.98, 강남권은 서울
assert.equal(gasK('seoul'), 1); assert.equal(gasK('gangnam'), 1); assert.equal(gasK('national'), 1); assert.ok(gasK('jeju') > 1.2 && gasK('gwangju') < 1);
for (const id of Object.keys(REGIONS)) if (!['gangnam', 'national'].includes(id)) assert.ok(GAS_516[id] > 11000, id);
const yr = r => [1, 2, 3, 4, 5, 6, 9, 10, 11, 12].reduce((a, m) => a + u(m, r), 0);
assert.ok(Math.abs(yr('seoul') - 330000) < 5000, 'seoul 한 해 ' + yr('seoul'));
console.log('utility-climate OK', { seoulJan: u(1, 'seoul'), gangwonJan: u(1, 'gangwon'), jejuJan: u(1, 'jeju'), daeguAug: u(8, 'daegu'), yr: ['gangwon', 'daegu', 'busan', 'jeju'].map(r => r + ' ' + yr(r)).join(', ') });
