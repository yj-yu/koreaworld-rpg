// 실황이 없을 때 평년 날씨(climOn)도 실황처럼 쓰임: 젖은 길, 언 길(교통 wetSpeed), 폭염 날 지하철과 택시, 옷 철
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wetSpeed, taxiWx, TAXI_WX, HARD_SPEED, WET_SPEED } from '../public/traffic-ext/regional.js';
import { metroWx, METRO_WX } from '../public/npc/regional-crowd.js';
// 1) 평년 길 상태 객체(climRoad 모양)로 wetSpeed: 비 그친 30분 젖은 길 20/100, 두 시간 뒤 영하면 얼어 50/100, 쌓인 눈 3 cm 눈 오는 중 50/100
assert.equal(wetSpeed('clear', { dryH: .5, snowDepthM: 0, tempLive: 4 }), WET_SPEED.rain);
assert.equal(wetSpeed('clear', { dryH: 2, snowDepthM: 0, tempLive: -1.5 }), HARD_SPEED.k);
assert.equal(wetSpeed('clear', { dryH: 2, snowDepthM: 0, tempLive: 3 }), 1);
assert.equal(wetSpeed('snow', { dryH: null, snowDepthM: .03, tempLive: -3 }), HARD_SPEED.k);
assert.equal(wetSpeed('clear', { dryH: null, snowDepthM: 0, tempLive: -5 }), 1);
// 2) 폭염 효과: 평년 날씨(climOn)에서도 기온으로, 고른 날씨(둘 다 아님)는 그대로 1
const hot = { mode: 'clear', liveOn: false, climOn: true, liveData: { tempC: 34 } }, picked = { ...hot, climOn: false };
assert.equal(metroWx(false, 15, hot, 8), METRO_WX.heat[0]); assert.equal(metroWx(false, 15, picked, 8), 1);
assert.equal(taxiWx(3, hot, 15, 8).d, TAXI_WX.heat.d[0]); assert.equal(taxiWx(3, picked, 15, 8).d, 1);
// 3) 날씨 객체: climRoad 게터, 교통은 실황 liveData보다 먼저 읽음, 옷과 농기계도 평년 체감온도
const W = readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8');
assert.match(W, /get climRoad\(\) \{ return climOn \? climRd : null; \}/);
assert.match(W, /if \(cg\) \{ climRd\.dryH = cg\.dryH; climRd\.snowDepthM = cg\.cm \/ 100; climRd\.tempLive = liveData\.tempC; \}/);
assert.match(readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8'), /const L = W\?\.climRoad \|\| \(W\?\.liveOn \? W\.liveData : null\); wetK = RX\?\.wetSpeed \? RX\.wetSpeed\(W\?\.mode, L, !!W\?\.foggy\)/);
assert.match(readFileSync(new URL('../public/avatar/look.js', import.meta.url), 'utf8'), /W\?\.liveOn \|\| W\?\.climOn \? W\.feelsC : null/);
assert.match(readFileSync(new URL('../public/traffic-ext/farm-vehicles.js', import.meta.url), 'utf8'), /g\?\.weather\?\.liveOn \|\| g\?\.weather\?\.climOn \? g\.weather\.feelsC/);
console.log('[PASS] clim-natural: climate weather drives wet and icy roads, heat effects and clothing');
// 4) 평년 날씨에서도 평년과의 차(anomC: 그날 치우침, 맑은 날 일교차), 시민 글도
assert.match(W, /get anomC\(\) \{ const L = liveData; if \(climOn && Number\.isFinite\(L\.tempC\)\)/);
console.log('[PASS] clim-natural anomC');
