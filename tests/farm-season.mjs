// 농기계 농사철(public/traffic-ext/farm-vehicles.js farmWork, farmPick): 봄, 가을에 많고 한겨울 드묾, 비와 눈에는 쉼. 추정 비율.
// Run: node tests/farm-season.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { farmWork, farmPick, FARM_MONTH } from '../public/traffic-ext/farm-vehicles.js';

assert.equal(FARM_MONTH.length, 12);
assert.equal(farmWork(5, 'clear'), 1); assert.equal(farmWork(10, undefined), 1);
assert.ok(farmWork(1, 'clear') < 0.3 && farmWork(12, 'clear') < 0.5, 'winter');
assert.ok(farmWork(5) > farmWork(7) && farmWork(10) > farmWork(8), 'busy seasons');
assert.equal(farmWork(5, 'rain'), 0); assert.equal(farmWork(10, 'snow'), 0);
assert.equal(farmWork(13), farmWork(1));
// 폭염 12~17시 농작업 자제(농식품부)
assert.equal(farmWork(7, 'clear', 14, 34), 0); assert.equal(farmWork(7, 'clear', 11, 34), FARM_MONTH[6]); assert.equal(farmWork(7, 'clear', 17, 34), FARM_MONTH[6]);
assert.equal(farmWork(7, 'clear', 14, 32), FARM_MONTH[6]); assert.equal(farmWork(7, 'clear', 14), FARM_MONTH[6], 'no live temperature');
// 경로 몫이 고르게 퍼져서 비율 f면 경로 약 f만큼
const ph = Array.from({ length: 97 }, (_, i) => i);
for (const f of [0.15, 0.5, 0.8]) { const k = ph.filter(p => farmPick(p) < f).length / 97; assert.ok(Math.abs(k - f) < 0.06, `${f}: ${k}`); }
const src = fs.readFileSync(new URL('../public/traffic-ext/farm-vehicles.js', import.meta.url), 'utf8');
assert.match(src, /fw = farmWork\(g\?\.month \?\? kstMonth\(\), g\?\.weather\?\.mode, g\?\.clockH\?\.\(\) \?\? g\?\.hour, g\?\.weather\?\.liveOn \|\| g\?\.weather\?\.climOn \? g\.weather\.feelsC \?\? g\.weather\.liveData\?\.tempC : NaN, normMean\(g\)\)/);
{ const { farmWork } = await import('../public/traffic-ext/farm-vehicles.js');
  assert.ok(Math.abs(farmWork(1, 'clear', 10, NaN, 6.1) - .4575) < 1e-9, '제주 1월'); assert.equal(farmWork(1, 'clear', 10, NaN, -2), .15, '서울 1월'); assert.equal(farmWork(5, 'clear', 10, NaN, 20), 1, '5월은 표 그대로'); assert.equal(farmWork(1, 'snow', 10, NaN, 6), 0); }
assert.match(src, /normMean\(g\)\) \* farmHol\(\)/);
{ const { farmHol } = await import('../public/traffic-ext/farm-vehicles.js'), R = Date.now, at = d => { Date.now = () => Date.parse(d + 'T10:00:00+09:00'); globalThis.__game = {}; return farmHol(); };
  assert.equal(at('2027-09-15'), 0, 'Chuseok day'); assert.equal(at('2027-09-14'), .6, 'Chuseok eve'); assert.equal(at('2027-09-20'), 1);
  globalThis.__game = { weekday: 3 }; Date.now = () => Date.parse('2027-09-15T10:00:00+09:00'); assert.equal(farmHol(), 1, 'fixed weekday'); Date.now = R; delete globalThis.__game; }
assert.match(src, /if \(farmPick\(r\.ph\) >= fw\) continue;/);
console.log('[PASS] farm season: tractors by month and weather');
