// 시도별 다니는 택시 몫(public/traffic-ext/regional.js TAXI_SIDO, taxiSido): 면허 대수 / 주민등록 인구를 서울에 견준 값이
// korea-gov.json 인구로 다시 셈한 값과 맞는지, 위치의 시도를 1 km 칸으로 캐시하는지, src/traffic dnT에 곱하는지 본다.
// Run: node tests/taxi-sido.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TAXI_SIDO, taxiSido } from '../public/traffic-ext/regional.js';

const gov = JSON.parse(fs.readFileSync('public/data/gov/korea-gov.json', 'utf8')), pop = {};
for (const u of gov.units) pop[u.short] = (pop[u.short] || 0) + (u.pop || 0);
// 택시감차보상재원관리기관 2025-12-31 시군 총계(세종은 충남 아래 세종시 행), 울산시 2025, 서울시 2026-01, 대구 2025 총량 산정
const LIC = { 서울: 71615, 경기: 37921, 강원: 7297, 충북: 6496, 충남: 6628, 전북: 8014, 경북: 9334, 경남: 11809, 울산: 5671, 제주: 5314, 대구: 15703, 세종: 506 };
const ref = LIC.서울 / pop.서울;
for (const k in LIC) if (k !== '서울') {
  const want = Math.min(1, LIC[k] / pop[k] / ref);
  assert.ok(Math.abs(TAXI_SIDO[k] - want) < 0.01, `${k}: ${TAXI_SIDO[k]} vs ${want.toFixed(3)}`);
}
// 전남은 korea-gov에서 광주와 합쳐져 있어(전남광주) 광주 인구 약 140만을 뺀 추정
assert.ok(TAXI_SIDO.전남 > 0.4 && TAXI_SIDO.전남 < 0.55, '전남');
for (const k of ['부산', '인천', '광주', '대전']) assert.equal(TAXI_SIDO[k], undefined, k + ' stays 1');
console.log('[PASS] 1. shares from licences per head, Seoul = 1');

const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 };
let asked = 0, sido = '충남';
globalThis.__game = { streamer: { korea: { detectRegion: () => (asked++, sido ? { sido } : null) } } };
assert.equal(taxiSido(5e5, 1e5, O), TAXI_SIDO.충남);
sido = '부산';
assert.equal(taxiSido(5e5 + 300, 1e5, O), TAXI_SIDO.충남, 'same 1 km cell keeps its province');
assert.equal(asked, 1);
assert.equal(taxiSido(5e5 + 3000, 1e5, O), 1, 'a metro city without a table row runs as Seoul');
sido = null;
assert.equal(taxiSido(9e5, 1e5, O), 1, 'unknown place: 1');
assert.equal(taxiSido(9e5, 1e5, O), 1); assert.equal(asked, 4, 'an unknown place is asked again');
console.log('[PASS] 2. province looked up once per 1 km cell');

const ix = fs.readFileSync('src/traffic/index.js', 'utf8');
assert.match(ix, /const dnT = [^\n]*\* \(krN && RX\?\.taxiSido \? RX\.taxiSido\(px, pz, manifest\.origin\) : 1\);/, 'dnT takes the province share on regional roads');
console.log('[PASS] 3. regional taxi level times the province share');
