// 오프라인(실황 체감 없음)일 때 체감온도: 기상청 겨울철 체감온도 식(JAG/TI). 기온 10도 이하, 바람 4.8 km/h 이상일 때만 기온보다 낮아짐.
// 한파 작업시간 조정(night-services coldShift, freight COLD_SHIFT -12), 거리 시민, 자전거가 feelsC를 봐서 실황이 막혀도 바람을 반영한다.
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, autoFetch: false });
const L = W.liveData; const realNow = Date.now; Date.now = () => Date.parse('2027-01-15T12:00:00+09:00'); /* 겨울(바람 체감) 날로 고정 */
assert.ok(!L.live);
const jag = (t, ms) => { const p = (ms * 3.6) ** .16; return 13.12 + .6215 * t - 11.37 * p + .3965 * p * t; };
L.tempC = -5; L.windSpeedMs = 5;
assert.ok(Math.abs(W.feelsC - jag(-5, 5)) < 1e-9, `feelsC ${W.feelsC}`);
assert.ok(W.feelsC < -11 && W.feelsC > -11.5, '영하 5도 초속 5 m면 약 -11.2도');
L.tempC = -9; assert.ok(W.feelsC <= -12, '영하 9도 바람 5 m/s면 한파 수준');
L.windSpeedMs = 1; assert.equal(W.feelsC, -9, '바람 약하면 기온 그대로');
L.windSpeedMs = 5; L.tempC = 15; assert.equal(W.feelsC, 15, '10도 넘으면 기온 그대로');
L.tempC = 30; assert.equal(W.feelsC, 30, '겨울 식은 10도 넘으면 그대로');
L.tempC = 10; L.windSpeedMs = 1.5; assert.ok(W.feelsC <= 10);
// 실황 체감이 있으면 그 값(바람식 안 씀)
L.live = true; L.tempLive = -5; L.feelsLive = -7; L.tempC = -4; L.windSpeedMs = 8;
assert.equal(W.feelsC, -6);
// 5~9월은 평년 습도로 기상청 여름 체감(습하면 기온보다 높음)
Date.now = () => Date.parse('2027-07-20T12:00:00+09:00'); L.live = false; L.tempC = 32; const hs = W.feelsC; assert.ok(hs !== 32 && W.rh > 30 && W.rh <= 100, 'summer ' + hs + ' rh ' + W.rh);
L.live = true; L.rhLive = 85; assert.equal(W.rh, 85, '실황 습도');
Date.now = () => Date.parse('2027-01-15T12:00:00+09:00');
console.log('wind-chill ok');
// 휴대폰 날씨 앱: 실황 없을 때(오프라인)도 바람 반영 체감을 '추정'으로 보여 줌, 사용자가 바꾼 날씨(실황 있음, liveOn 아님)엔 숨김
{
  const fs = (await import('node:fs')).default, rd = p => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
  assert.match(rd('../public/phone/phone.js'), /\(w\.liveOn \|\| !L\.live\) && w\.feelsC != null[^?]+\? m\('<br>' \+ f\(w\.liveOn \? 'feels' : 'feelsEst'/);
  assert.equal(JSON.parse(rd('../public/data/phone.json')).t.feelsEst, '체감 {t}° (추정)');
  assert.ok(JSON.parse(rd('../public/i18n/en.json'))['체감 {t}° (추정)']);
  assert.match(rd('../public/phone/phone.js'), /f\(L\.live && L\.rhLive != null \? 'rh' : 'rhEst', \{ v: R\(w\.rh\) \}\)/);
  console.log('wind-chill phone ok'); Date.now = realNow;
}
