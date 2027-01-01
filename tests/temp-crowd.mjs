// 기온과 눈에 따른 바깥 인구 배율 (public/npc/citizen-density.js tempCrowd, npc.js outF: 눈 0.75, 미세먼지 0.9, 추정)과 군중 배선
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tempCrowd } from '../public/npc/citizen-density.js';

assert.equal(tempCrowd(18), 1); assert.equal(tempCrowd(5), 1); assert.equal(tempCrowd(28, 14), 1); assert.equal(tempCrowd(NaN), 1);
assert.ok(Math.abs(tempCrowd(-10) - .7) < .01, 'cold wave about 0.7');
assert.ok(Math.abs(tempCrowd(35, 14) - .7) < .01, 'heat wave midday about 0.7');
assert.ok(tempCrowd(35, 21) > tempCrowd(35, 14), 'summer evenings fuller than midday');
assert.ok(tempCrowd(-30) >= .6 && tempCrowd(45, 14) >= .6, 'floor 0.6');
for (let t = -20; t < 40; t++) assert.ok(tempCrowd(t) >= tempCrowd(t - 1) || t > 26, 'monotone in the cold');
const src = fs.readFileSync('public/npc/npc.js', 'utf8');
assert.match(src, /const WXF = \{ snow: \.75, haze: \.9 \};/); assert.match(src, /tempCrowd\(weather\?\.feelsC \?\? weather\?\.liveData\?\.tempC, h\) \* \(WXF\[weather\?\.mode\] \?\? 1\)/);
assert.match(src, /\* \(rc \? rc\.f : 1\) \* tF;/);
assert.match(src, /crowdKey = \(wKey, h\) => `[^`]*Math\.round\(outF\(h\) \* 20\)/);
console.log('[PASS] temperature crowd factor');
// 설날, 추석: 도시 거리가 빈다 (서울이 지방보다 더)
assert.match(src, /lunarF = kr => [^\n]*\(kr \? \[1, 1, \.85\] : \[1, \.9, \.65\]\)\[lpV\]/);
assert.match(src, /const tF = outF\(h, !!krR\)/);
console.log('[PASS] Seollal and Chuseok street crowds');
