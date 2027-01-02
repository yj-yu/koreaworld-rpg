// 실황 날씨가 플레이어가 있는 곳을 따라가는지 (src/weather.js): 전에는 어디에 있든 서울 시청 한 점의 실황이었다.
//  1. 처음 받은 뒤 부산으로 옮기면(25 km 넘게) 부산 격자(0.1도)로 다시 받는다, 가까이서 15분 안에는 다시 받지 않는다;
//  2. 부산이 비면 비, 맑으면 맑음 (서울 날씨가 아님), 기온과 바람도 그곳 값;
//  3. 다른 모듈이나 플레이어가 날씨를 바꿔 두었으면 실황이 덮지 않는다;
//  4. WMO 코드 -> 모드, 문구에 서울 이름이 남지 않음.
// Run: node tests/weather-live-local.mjs
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem, liveMode, dustBad, WEATHER_LABELS } from '../src/weather.js';

globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 };
const at = (la, lo) => new THREE.Vector3((lo - O.lon) * O.kx, 0, (O.lat - la) * O.kz);
// The wind still moves rain, trees and flags. No camera-relative streaks,
// including after a change of weather or a jump to a different altitude.
{
  const scene = new THREE.Scene(), W = createWeatherSystem({ scene, origin: O, autoFetch: false });
  const sky = at(37.5418, 126.9735);
  const clearSky = () => W.root.traverse(o => assert.ok(!o.isLine, 'wind must have no line buffer, even hidden'));
  clearSky();
  for (const mode of ['wind', 'clear', 'wind']) {
    assert.equal(W.setWeather(mode, true), mode);
    for (const h of [4, 36, 500]) {
      sky.y = h; W.update(1 / 60, sky, 'noon');
      const v = W.getWindVector(sky.x, sky.y, sky.z);
      assert.ok(Number.isFinite(v.y) && Math.hypot(v.x, v.z) > 0);
      clearSky();
    }
  }
  W.dispose();
  assert.equal(scene.children.length, 0);
}
const calls = [], NOW = { v: { rain: 0, snowfall: 0, weather_code: 0, temperature_2m: 3, wind_speed_10m: 2, wind_direction_10m: 0 } };
const AIR = { v: { pm2_5: 12, pm10: 30 } };
globalThis.fetch = async url => { if (/marine-api/.test(url)) return { ok: true, json: async () => ({ current: { sea_surface_temperature: 14.2, wave_height: .6 } }) }; if (/air-quality/.test(url)) return { ok: true, json: async () => ({ current: AIR.v }) }; calls.push(String(url)); return { ok: true, json: async () => ({ current: NOW.v }) }; };
const flush = () => new Promise(r => setTimeout(r, 0));

const scene = new THREE.Scene();
const W = createWeatherSystem({ scene, origin: O, autoFetch: true });
await flush();
assert.equal(calls.length, 1); assert.match(calls[0], /latitude=37\.6&longitude=127/);
// 부산 서면, 비
NOW.v = { rain: 1.2, snowfall: 0, weather_code: 61, temperature_2m: 9.4, wind_speed_10m: 4, wind_direction_10m: 200 };
const busan = at(35.1577, 129.0596);
W.update(0.016, busan, 'noon'); await flush();
assert.equal(calls.length, 2); assert.match(calls[1], /latitude=35\.2&longitude=129\.1/);
assert.equal(W.mode, 'rain'); assert.equal(W.liveData.tempC, 9.4); assert.ok(W.liveData.live);
// 같은 곳, 바로 뒤: 다시 받지 않음
for (let i = 0; i < 30; i++) W.update(0.016, busan, 'noon');
await flush(); assert.equal(calls.length, 2);
// 2 km 옮겨도 그대로
W.update(0.016, at(35.17, 129.07), 'noon'); await flush(); assert.equal(calls.length, 2);
console.log('ok 1, 2: 부산으로 옮기면 부산 실황, 가까이서는 다시 받지 않음');

// 플레이어가 눈으로 바꿔 둠 -> 제주로 가서 맑음을 받아도 눈 그대로, 기온은 제주 값
W.setWeather('snow', true);
NOW.v = { rain: 0, snowfall: 0, weather_code: 1, temperature_2m: 12, wind_speed_10m: 3, wind_direction_10m: 90 };
W.update(0.016, at(33.4996, 126.5312), 'noon'); await flush();
assert.equal(calls.length, 3); assert.match(calls[2], /latitude=33\.5&longitude=126\.5/);
assert.equal(W.mode, 'snow'); assert.equal(W.liveData.tempC, 12);
// 플레이어가 실황 모드로 돌려놓으면 다시 따라간다
W.setWeather('rain', true); W.liveTick(at(33.4996, 126.5312), true); await flush(); assert.equal(W.mode, 'clear');
console.log('ok 3: 바꿔 둔 날씨는 덮지 않음');

assert.equal(liveMode({ weather_code: 73 }), 'snow');
assert.equal(liveMode({ weather_code: 81 }), 'rain');
assert.equal(liveMode({ weather_code: 45 }), 'haze');
assert.equal(liveMode({ weather_code: 0, wind_speed_10m: 10 }), 'wind');
{
  const current = NOW.v;
  NOW.v = { ...current, rain: 0, snowfall: 0, weather_code: 0, wind_speed_10m: 13, wind_direction_10m: 90 };
  const strong = createWeatherSystem({ scene: new THREE.Scene(), origin: O, autoFetch: true });
  await flush();
  assert.equal(strong.mode, 'wind');
  assert.equal(strong.liveData.windSpeedMs, 13);
  strong.update(1 / 60, busan, 'noon');
  await flush(); // Assert the destination wind after the Busan request settles.
  assert.ok(strong.getWindVector(busan.x, 0, busan.z).x < -12);
  strong.root.traverse(o => assert.ok(!o.isLine));
  strong.dispose();
  NOW.v = current;
}
assert.equal(liveMode({ weather_code: 2 }), 'clear');
for (const k in WEATHER_LABELS) assert.ok(!/서울/.test(WEATHER_LABELS[k]), k);
// 미세먼지 나쁨 이상이면 맑은 날도 haze, 값은 liveData에
assert.equal(W.liveData.pm25, 12);
AIR.v = { pm2_5: 48, pm10: 70 }; W.liveTick(at(35.87, 128.6), true); await flush(); await flush();
assert.equal(W.mode, 'haze'); assert.equal(W.liveData.pm25, 48);
assert.ok(dustBad({ pm25: 36 }) && dustBad({ pm10: 81 }) && !dustBad({ pm25: 35, pm10: 80 }) && !dustBad(null));
assert.equal(liveMode({ weather_code: 61, rain: 1 }, 61, 0, { pm25: 90 }), 'rain', 'rain wins over dust');
console.log('ok 5: 미세먼지 나쁨 -> haze');
// 놀이용 날씨(지역 특보, 계절 연출)는 실황이 있으면 하늘을 덮지 않는다
const { readFileSync } = await import('node:fs');
assert.match(readFileSync(new URL('../public/news/news.js', import.meta.url), 'utf8'), /if \(W\.livePending \|\| W\.liveData\?\.live\) \{ if \(wxApplied\)/);
assert.match(readFileSync(new URL('../public/journey/city-discovery.js', import.meta.url), 'utf8'), /if \(G\?\.weather\?\.livePending \|\| G\?\.weather\?\.liveData\?\.live\) \{ if \(season\.active\) season\.release/);
// main.upFog resets these distances every frame. THREE.Fog mixes with smoothstep in view depth.
const { todPresets } = JSON.parse(readFileSync(new URL('../public/data/world-static.json', import.meta.url)));
const noon = todPresets.find(p => p.id === 'noon');
const frame = (p = noon, altitude = 0) => {
  scene.fog = new THREE.Fog(p.fogColor, p.fogNear + altitude * 2.5, p.fogFar + altitude * 6);
  W.update(1 / 60, null, p.id);
  return scene.fog;
};
// Bad air fades from the eye outwards: fog.near is minus the length over which contrast falls to 1/e.
const { airLength, KOSCH, groundStep } = await import('../public/app-ext/weather.js');
const contrast = (fog, depth) => fog.near < 0 ? Math.exp(depth / fog.near) : 1 - THREE.MathUtils.smoothstep(depth, fog.near, fog.far);
const settle = () => { for (let i = 0; i < 900; i++) { scene.fog = new THREE.Fog(noon.fogColor, noon.fogNear, noon.fogFar); W.update(1 / 15, null, 'noon'); } };
const near = (a, b, why) => assert.ok(Math.abs(a - b) < .02 * b, why + ' ' + a + ' ' + b);
settle();
for (const p of todPresets) {
  const dust = frame(p);
  assert.equal(dust.color.getHex(), p.fogColor);
  near(-dust.near, airLength('haze', { pm25: 48 }), 'PM2.5 sets the length');
  assert.ok(dust.far <= p.fogFar);
}
const dusty = frame(), dustNear = dusty.near;
assert.ok(contrast(dusty, 6000) > .1 && contrast(dusty, 300) > .9, '6 km ridge remains faintly visible in midday dust');
let last = 0;
for (const [code, mode] of [[45, 'haze'], [73, 'snow'], [61, 'rain']]) {
  NOW.v.weather_code = code; NOW.v.snowfall = mode === 'snow' ? 1.5 : 0;
  await W.liveTick(at(35.87, 128.6), true);
  assert.equal(W.mode, mode); assert.equal(W.liveData.pm25, 48);
  const before = frame().near; settle();
  const fog = frame();
  assert.notEqual(before, fog.near, 'the air changes over seconds, not in one frame');
  assert.ok(-fog.near > last, mode + ' hides less than the one before'); last = -fog.near;
}
NOW.v.weather_code = 0;
AIR.v = { pm2_5: 12, pm10: 151 };
await W.liveTick(at(35.87, 128.6), true);
assert.equal(W.liveData.pm10, 151); settle();
assert.ok(frame().near < -1000, 'coarse dust');
const { createSeasonFx } = await import('../public/journey/season-core.js');
const season = createSeasonFx();
W.setWeather('clear', true);
season.step('부산', 7, 'morning', W); settle();
near(-frame().near, airLength('haze', { foggy: true }), 'sea fog');
season.step('대구', 7, 'noon', W); settle();
assert.ok(frame().near < 5 * -airLength('haze', { foggy: true }), 'summer haze is thinner than sea fog');
season.release(W); settle();
assert.equal(frame().far, noon.fogFar); assert.equal(frame().near, noon.fogNear);
console.log('ok 6: dust, rain, snow and fog keep distinct ranges and clear air returns exactly');
// Ground: wets quickly, dries slowly, snow lies slowly, melts into water and goes back to exactly dry.
{ const g = { wet: 0, lying: 0 }, run = (s, o) => { for (let i = 0; i < s * 10; i++) groundStep(g, .1, o); return { ...g }; };
  const w = run(20, { rain: 1 }); assert.ok(w.wet > .5 && w.wet < .7);
  assert.ok(run(60, {}).wet > .3); run(1500, {}); assert.deepEqual(g, { wet: 0, lying: 0 });
  const s = run(40, { snow: 1, tempC: -3 }); assert.ok(s.lying > .3 && s.lying < .5); run(600, { snow: 1, tempC: -3 }); assert.equal(g.lying, 1);
  const cold = run(60, { tempC: -5 }).lying; g.lying = 1; assert.ok(run(60, { tempC: 7 }).lying < cold); assert.ok(g.wet > .2, 'melt water');
  g.lying = 0; run(600, { snow: 1, tempC: 7 }); assert.ok(g.lying < .35, 'warm ground keeps little snow'); run(3000, {}); assert.deepEqual(g, { wet: 0, lying: 0 });
  assert.equal(airLength('clear'), Infinity); assert.equal(airLength('wind'), Infinity);
  assert.ok(airLength('rain', { mm: 30 }) < airLength('rain', { mm: 1 }) && airLength('snow', { cm: 4 }) < airLength('snow', { cm: .5 }));
  console.log('ok 7: ground wets, dries, whitens and melts over time'); }
W.dispose();
console.log('ok 4: 코드 -> 모드, 문구');
// 바다 수온, 파고(Open-Meteo Marine): liveData.sst, waveM, 헤엄 수온(swim.js estimateWaterTempC sst)
{ assert.equal(W.liveData.sst, 14.2); assert.equal(W.liveData.waveM, .6);
  const { estimateWaterTempC } = await import('../public/swim/swim.js');
  assert.deepEqual(estimateWaterTempC({ lat: 35.158, lon: 129.16, month: 8, sst: 14.2 }), { body: 'south_sea', month: 8, tempC: 14.2, estimated: false });
  assert.equal(estimateWaterTempC({ lat: 37.53, lon: 126.97, isHanRiver: true, sst: 14.2, month: 8 }).estimated, true, '강은 바다 수온 안 씀');
  const fs = await import('node:fs'); assert.match(fs.readFileSync('public/phone/phone.js', 'utf8'), /w\.liveOn && typeof L\.sst === 'number' && T\.sst/);
  console.log('sea temp OK'); }
// 평년과의 차(weather.anomC): 실황 기온 - 이 시각 평년(실황 격자 자리)
{ const a = W.anomC; assert.equal(typeof a, 'number'); const { normalTempC } = await import('../src/weather.js'); const L = W.liveData;
  assert.ok(Math.abs(a - (L.tempLive - normalTempC(Date.now(), null, +L.lat, 1, +L.lon, L.elevM ?? NaN))) < .11, 'anom ' + a);
  const fs = await import('node:fs'); assert.match(fs.readFileSync('public/phone/phone.js', 'utf8'), /Math\.abs\(w\.anomC\) >= 2 && T\.anomUp \? note\(f\(w\.anomC > 0 \? 'anomUp' : 'anomDn'/); console.log('anom OK', a); }
