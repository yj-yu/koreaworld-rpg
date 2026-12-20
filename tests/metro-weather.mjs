// 날씨에 따른 지방 도시철도 승객(metroWx): 서울교통공사 2025년 승차 분석(비 오는 날 평일 -3.5%, 주말 -5.6%; 폭염 평일 -3.5%, 주말 -5.4%).
//  1. 맑은 날, 날씨 없음은 1;
//  2. 비 모드는 평일 0.965, 주말 0.944;
//  3. 실황 6~9월 그날 최고 33도 이상이면 폭염 배율, 10월이나 실황 아님, 최고 32도는 그대로;
//  4. createMetroFlow가 쓴다(소스 확인).
// Run: node tests/metro-weather.mjs
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const W = fileURLToPath(new URL('..', import.meta.url));
const { metroWx, METRO_WX, metroOpen } = await import('../public/npc/regional-crowd.js');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ~ ${b}`);

near(metroWx(false, 12, null, 7), 1);
near(metroWx(true, 12, { mode: 'clear' }, 7), 1);
near(metroWx(false, 8, { mode: 'rain' }, 3), METRO_WX.rain[0]);
near(metroWx(false, 8, { mode: 'snow' }, 1), 1.099); near(metroWx(true, 14, { mode: 'snow' }, 1), 1.099); // 폭설 날 대중교통 +9.9%
near(metroWx(true, 8, { mode: 'rain' }, 3), METRO_WX.rain[1]);
assert.ok(METRO_WX.rain[0] < 1 && METRO_WX.rain[1] < METRO_WX.rain[0], 'weekends react more');

const hot = (t, on = true) => ({ mode: 'clear', liveOn: on, liveData: { tempC: t } });
// 15시 34도: 최고 34
near(metroWx(false, 15, hot(34), 8), METRO_WX.heat[0]);
near(metroWx(true, 15, hot(34), 8), METRO_WX.heat[1]);
// 아침 8시 28도: 그날 최고 어림 28 + 4.2 + 4.2*cos(7/24*2pi) > 33
near(metroWx(false, 8, hot(28), 8), METRO_WX.heat[0]);
// 15시 32도면 폭염 아님, 10월, 실황 아님도 그대로
near(metroWx(false, 15, hot(32), 8), 1);
near(metroWx(false, 15, hot(34), 10), 1);
near(metroWx(false, 15, hot(34, false), 8), 1);
// 비와 폭염이 같이면 곱
near(metroWx(false, 15, { mode: 'rain', liveOn: true, liveData: { tempC: 34 } }, 7), METRO_WX.rain[0] * METRO_WX.heat[0]);

const src = fs.readFileSync(W + 'public/npc/regional-crowd.js', 'utf8');
assert.match(src, /wx = metroWx\(ctx\.wkEnd, ctx\.h\)/, 'createMetroFlow uses metroWx');
assert.match(src, /lt = w => Math\.max\(nyeMetro\(\), /); assert.match(src, /metroOpen\(ctx\.h, 'down', lt\('down'\)\)/); assert.match(src, /metroOpen\(ctx\.h, 'up', lt\('up'\)\)/);
/* 12월 31일 밤 연장 운행 */
assert.equal(metroOpen(1.5, 'down', 26.1), 1); assert.equal(metroOpen(2.2, 'down', 26.1), 0); assert.equal(metroOpen(1.5, 'down', 0), 0);
{ const { nyeMetro } = await import('../public/traffic-ext/nightlife.js'), T = Date.parse('2026-12-31T16:30:00Z'); assert.equal(nyeMetro(T), 26.1, '1/1 01:30 KST'); assert.equal(nyeMetro(Date.parse('2026-12-30T16:30:00Z')), 0); assert.equal(nyeMetro(Date.parse('2026-12-31T05:00:00Z')), 26.1); }
assert.match(src, /서울교통공사/, 'source cited');
// 운행 시간: 새벽에는 닫힘, 막차 뒤 올라오는 사람만 0:45까지
for (const h of [1, 2, 3, 4, 5]) { assert.equal(metroOpen(h, 'down'), 0, `down ${h}`); assert.equal(metroOpen(h, 'up'), 0, `up ${h}`); }
assert.equal(metroOpen(5.3, 'down'), 1); assert.equal(metroOpen(5.3, 'up'), 0); assert.equal(metroOpen(6, 'up'), 1);
assert.equal(metroOpen(23.9, 'down'), 1); assert.equal(metroOpen(0.2, 'down'), 0); assert.equal(metroOpen(0.5, 'up'), 1); assert.equal(metroOpen(0.8, 'up'), 0);
assert.equal(metroOpen(12, 'up'), 1); assert.equal(metroOpen(NaN, 'up'), 1);
console.log('metro-weather ok');

{ const fs = (await import('node:fs')).default, ci = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8'), CJ = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
  assert.equal(CJ.subwayNye.h1, 26); assert.match(ci, /h1 = Math\.max\(h1x, nye \? J\.subwayNye\.h1 : 0,/); console.log('metro-weather nye ok'); }
