// 비, 눈 오는 날 차가 20/100 줄인 속도로 달린다 (도로교통법 시행규칙 제19조; traffic-ext/regional.js wetSpeed, src/traffic 배선)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wetSpeed } from '../public/traffic-ext/regional.js';

assert.equal(wetSpeed('rain'), 0.8); assert.equal(wetSpeed('snow'), 0.8);
for (const m of ['clear', 'haze', 'wind', undefined]) assert.equal(wetSpeed(m), 1, String(m));
const src = fs.readFileSync('src/traffic/index.js', 'utf8');
assert.match(src, /const L = W\?\.climRoad \|\| \(W\?\.liveOn \? W\.liveData : null\); wetK = RX\?\.wetSpeed \? RX\.wetSpeed\(W\?\.mode, L, !!W\?\.foggy\) : 1; brK = RX\?\.bridgeSpeed \? RX\.bridgeSpeed\(W\?\.mode, L, !!W\?\.foggy\) : wetK;/);
// 50/100: 실황 가시거리 100 m 이내(안개, 폭우, 폭설) 또는 눈 20 mm 이상 쌓임. 실황 아닌 날씨(권능으로 바꾼 하늘)에는 안 씀
assert.equal(wetSpeed('haze', { visM: 80 }), 0.5); assert.equal(wetSpeed('rain', { visM: 60, snowDepthM: null }), 0.5);
assert.equal(wetSpeed('haze', { visM: 900 }), 0.96); /* 1 km 아래 안개는 4% (fogSpeed) */ assert.equal(wetSpeed('rain', { visM: 3000 }), 0.8);
assert.equal(wetSpeed('snow', { visM: 2000, snowDepthM: 0.03 }), 0.5); assert.equal(wetSpeed('snow', { visM: 2000, snowDepthM: 0.01 }), 0.8);
assert.equal(wetSpeed('clear', { visM: null, snowDepthM: 0.05 }), 1, 'old snow on a clear day: not the snowfall rule');
assert.equal(wetSpeed('snow', null), 0.8);
const wx = fs.readFileSync('public/app-ext/weather.js', 'utf8');
assert.match(wx, /current=[^&]*visibility,snow_depth[,&]/); assert.match(wx, /get liveOn\(\) \{ return autoMode !== null && mode === autoMode; \}/);
assert.match(src, /if \(brK < 1 && !ag\.pursuit && !ag\.sr && !ag\.emg && !ag\.police\) sp \*= e\.bridge \? brK : e\.tun \? 1 : wetK;/);
// 다리 위는 먼저 언다(bridgeSpeed, BRIDGE_ICE_C 2도, 추정): 비 뒤 3시간 안 영상 1도면 다리만 50/100
{ const { bridgeSpeed, BRIDGE_ICE_C } = await import('../public/traffic-ext/regional.js');
  assert.equal(BRIDGE_ICE_C, 2); assert.equal(bridgeSpeed('clear', { dryH: 2, tempLive: 1 }), 0.5); assert.equal(wetSpeed('clear', { dryH: 2, tempLive: 1 }), 1, '땅 위 길은 그대로');
  assert.equal(bridgeSpeed('rain', { dryH: 0, tempLive: 1.5 }), 0.5); assert.equal(bridgeSpeed('rain', { dryH: 0, tempLive: 4 }), 0.8, '4도 비는 젖은 길');
  assert.equal(bridgeSpeed('clear', { dryH: 4, tempLive: 0 }), 1, '오래전 비'); assert.equal(bridgeSpeed('clear', { dryH: null, tempLive: -3 }), 1, '마른 추위');
  assert.equal(bridgeSpeed('haze', { visM: 80 }), 0.5); assert.equal(bridgeSpeed('clear', null), 1); }
// 비 그친 뒤 1시간은 젖은 길(20/100), 그 뒤는 그대로. 3시간 안 비에 지금 0도 이하면 언 길(50/100)
assert.equal(wetSpeed('clear', { dryH: 0.5, tempLive: 8 }), 0.8, '비 그친 지 30분');
assert.equal(wetSpeed('clear', { dryH: 1.5, tempLive: 8 }), 1, '1시간 반 지나면 마름');
assert.equal(wetSpeed('clear', { dryH: 2, tempLive: -1 }), 0.5, '비 뒤 영하: 결빙');
assert.equal(wetSpeed('rain', { dryH: 0, tempLive: 0 }), 0.5, '0도 비: 결빙');
assert.equal(wetSpeed('clear', { dryH: 4, tempLive: -5 }), 1, '오래전 비는 결빙 아님');
assert.equal(wetSpeed('clear', { dryH: null, tempLive: -10 }), 1, '마른 추위');
assert.equal(wetSpeed('clear', { dryH: 0.5 }), 0.8, '기온 모르면 젖은 길만');
console.log('[PASS] wet and snowy roads: 20/100 slower, fog under 100 m and deep snow 50/100');
// 안개(fogSpeed, 김솔람 임성한 2017): 가시거리 100 m 아래 법정 50/100, 100~200 m 0.9, 200~1,000 m 0.96, 1 km 넘으면 그대로, 가시거리 모르는 짙은 안개 0.9
{ const R = await import('../public/traffic-ext/regional.js');
  assert.equal(R.wetSpeed('haze', { visM: 80 }), .5); assert.equal(R.wetSpeed('haze', { visM: 150 }), .9); assert.equal(R.wetSpeed('haze', { visM: 600 }), .96); assert.equal(R.wetSpeed('haze', { visM: 5000 }), 1);
  assert.equal(R.wetSpeed('haze', null, true), .9); assert.equal(R.wetSpeed('haze', null, false), 1); assert.equal(R.wetSpeed('rain', { visM: 600 }), .8); assert.equal(R.wetSpeed('clear', {}, true), .9);
  console.log('fog speed OK'); }
