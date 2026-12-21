// 지역 난방비, 냉방비(lib/kr-life-economy.js seasonalUtility): 가까운 관측소 평년 기온의 난방도일, 냉방도일 비
import assert from 'node:assert/strict';
import { seasonalUtility, ST_MEAN, REG_ST, REGIONS, gasK, GAS_516, heatK, HEAT_FUEL, FUEL_REL } from '../public/lib/kr-life-economy.js';
import { TEMP_ST } from '../public/app-ext/weather.js';
for (const [k, , , mean] of TEMP_ST) if (ST_MEAN[k]) assert.deepEqual(ST_MEAN[k], mean, 'TEMP_ST와 같은 평년 ' + k);
for (const [r, st] of Object.entries(REG_ST)) assert.ok(REGIONS[r] && [st].flat().every(k => ST_MEAN[k]), r);
for (const k of Object.keys(ST_MEAN)) assert.ok(TEMP_ST.some(s => s[0] === k), 'TEMP_ST에 있는 관측소 ' + k);
const u = (m, r) => seasonalUtility(m, r, 2.3).extraWon;
assert.ok(Math.abs(u(1, 'seoul') - 78000) <= 2000, 'seoul 1월 ' + u(1, 'seoul'));
assert.ok(u(1, 'gangwon') > u(1, 'seoul') * 1.1 && u(1, 'jeju') < u(1, 'gangwon') * .8 /* 따뜻하지만 LPG, 기름 난방이 많아(heatK) 서울보다 조금 더 */, [u(1, 'gangwon'), u(1, 'jeju')].join());
assert.ok(u(1, 'busan') < u(1, 'daejeon'), '부산이 대전보다 덜 든다');
assert.ok(u(8, 'daegu') > u(8, 'seoul') && u(8, 'gangwon') < u(8, 'seoul'), [u(8, 'daegu'), u(8, 'gangwon')].join());
// 도시가스 소매비 시도 차이(참가격 2026-07): 서울 1, 제주 1.21, 광주 0.98, 강남권은 서울
assert.equal(gasK('seoul'), 1); assert.equal(gasK('gangnam'), 1); assert.equal(gasK('national'), 1); assert.ok(gasK('jeju') > 1.2 && gasK('gwangju') < 1);
for (const id of Object.keys(REGIONS)) if (!['gangnam', 'national'].includes(id)) assert.ok(GAS_516[id] > 11000, id);
// 난방 연료(2025 센서스 표 39): 서울은 거의 도시가스라 1 언저리, 기름 많은 전남, LPG 많은 제주는 크게
assert.ok(Math.abs(heatK('seoul') - 1) < .01 && heatK('gangnam') === heatK('seoul'));
assert.ok(heatK('jeonnam') > 1.4 && heatK('jeju') > 1.9 && heatK('gwangju') < 1.1, ['jeonnam', 'jeju', 'gwangju'].map(heatK).join());
assert.ok(FUEL_REL[1] > 1.8 && FUEL_REL[1] < FUEL_REL[2] && FUEL_REL[2] < FUEL_REL[3]);
for (const id of Object.keys(REGIONS)) if (!['gangnam', 'national'].includes(id)) assert.ok(HEAT_FUEL[id], id);
assert.equal(heatK('national'), 1);
assert.ok(u(1, 'jeonnam') > u(1, 'gwangju') * 1.3, '같은 관측소여도 전남은 기름 난방으로 더 듦');
const yr = r => [1, 2, 3, 4, 5, 6, 9, 10, 11, 12].reduce((a, m) => a + u(m, r), 0);
assert.ok(Math.abs(yr('seoul') - 330000) < 5000, 'seoul 한 해 ' + yr('seoul'));
console.log('utility-climate OK', { seoulJan: u(1, 'seoul'), gangwonJan: u(1, 'gangwon'), jejuJan: u(1, 'jeju'), daeguAug: u(8, 'daegu'), yr: ['gangwon', 'daegu', 'busan', 'jeju'].map(r => r + ' ' + yr(r)).join(', ') });
