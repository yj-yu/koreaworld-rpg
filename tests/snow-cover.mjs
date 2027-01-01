// 쌓인 눈(실황 snow_depth)은 눈이 그친 맑은 날에도 땅을 덮는다: setWeatherPbr 눈 값, 하늘(weather.snow)은 그대로
// 비가 그친 뒤 땅은 3시간에 걸쳐 마른다(hourly rain 지난 3시간): setWeatherPbr 물기, 교통과 하늘의 비(weather.wet)는 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
// 시계는 늘 그 시의 20분에서 시작한다. 정시 직전 몇 분에는 물기가 거의 다 말라, 앞에서 뿌린 비의 남은 물기(ground.wet)가 더 커서 어긋났다
const now = Date.now.bind(Date), shift = 20 * 6e4 - now() % 36e5; Date.now = () => now() + shift;
const NOW = { v: { temperature_2m: -2, rain: 0, snowfall: 0, weather_code: 0, wind_speed_10m: 1, wind_direction_10m: 0, visibility: 20000, snow_depth: 0.04 } };
const HR = { v: null }, URLS = [];
globalThis.fetch = async url => (URLS.push(String(url)), { ok: true, json: async () => (/air-quality/.test(url) ? { current: { pm2_5: 10, pm10: 20 } } : { current: NOW.v, hourly: HR.v }) });
const pbr = [], pw = []; const streamer = { setWeatherPbr: (w, s) => { pbr.push(s); pw.push(w); } };
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, streamer, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
const P = new THREE.Vector3();
for (let i = 0; i < 5; i++) W.update(0.5, P, 'noon');
assert.equal(W.mode, 'clear'); assert.equal(W.snowCover, 1, '4 cm 쌓임 -> 다 덮음');
assert.equal(pbr.at(-1), 1, '땅은 하얗게'); assert.equal(W.snow, 0, '하늘은 맑은 날 그대로');
// 1.5 cm는 절반
NOW.v = { ...NOW.v, snow_depth: 0.015 }; await W.syncLiveWeather(globalThis.fetch, P); W.update(0.5, P, 'noon');
assert.ok(Math.abs(W.snowCover - 0.5) < 1e-9, String(W.snowCover));
// 날씨를 직접 바꿔 두면(비) 쌓인 눈을 쓰지 않음
W.setWeather('rain', true); W.update(0.5, P, 'noon'); assert.equal(W.snowCover, 0);
// 눈이 다 녹으면 0
W.setWeather('clear', true); NOW.v = { ...NOW.v, snow_depth: 0 }; await W.syncLiveWeather(globalThis.fetch, P); W.update(0.5, P, 'noon');
assert.equal(W.snowCover, 0);
// 비: 1시간 전 끝난 비 -> 0.8 x (1 - 1/3), 하늘의 비는 0
const iso = t => new Date(t).toISOString().slice(0, 13) + ':00';
const H0 = Math.floor(Date.now() / 36e5) * 36e5;
HR.v = { time: [iso(H0 - 3 * 36e5), iso(H0 - 2 * 36e5), iso(H0 - 36e5), iso(H0), iso(H0 + 36e5)], rain: [0, 1.4, 0, 0, 3] };
NOW.v = { ...NOW.v, temperature_2m: 8, snow_depth: 0 }; await W.syncLiveWeather(globalThis.fetch, P); for (let i = 0; i < 40; i++) W.update(0.5, P, 'noon');
assert.match(URLS.find(u => /v1\/forecast/.test(u)), /hourly=rain,snowfall&past_hours=3&forecast_hours=1/);
const dh = (Date.now() - (H0 - 2 * 36e5)) / 36e5;
assert.ok(Math.abs(W.wetCover - .8 * (1 - dh / 3)) < 0.01, `wetCover ${W.wetCover} after ${dh} h`);
assert.equal(W.wet, 0, '교통, 하늘의 비는 없음'); assert.ok(Math.abs(pw.at(-1) - W.wetCover) < 1e-9, '땅은 젖음');
HR.v = { time: HR.v.time, rain: [0, 0, 0, 0, 0] }; await W.syncLiveWeather(globalThis.fetch, P); W.update(0.5, P, 'noon');
assert.equal(W.wetCover, 0, '지난 3시간 비 없음');
// 묵은 눈: 지난 3시간 눈이 없었으면 차도는 치워진 것으로(1), 2시간 전까지 왔으면 덜, 내리는 중이면 갓 내린 눈(0)
HR.v = { ...HR.v, snowfall: [0, 0, 0, 0, 0] }; NOW.v = { ...NOW.v, temperature_2m: -4, snow_depth: .05 }; await W.syncLiveWeather(globalThis.fetch, P); W.update(.5, P, 'noon');
assert.equal(W.snowCover, 1); assert.equal(W.snowAge, 1, '묵은 눈');
HR.v = { ...HR.v, snowfall: [0, 1, 0, 0, 0] }; await W.syncLiveWeather(globalThis.fetch, P); W.update(.5, P, 'noon'); assert.ok(W.snowAge > .3 && W.snowAge < .6, `snowAge ${W.snowAge}`);
W.setWeather('snow', true, true); W.update(.5, P, 'noon'); assert.equal(W.snowAge, 0, '갓 내린 눈');
// 고른 눈이 그치면 천천히 묵는다
W.setWeather('clear', true); NOW.v = { ...NOW.v, snow_depth: 0 }; W.liveData.snowDepthM = 0; W.update(9, P, 'noon'); assert.ok(W.snowAge > 0 && W.snowAge < .5 || W.lying === 0, `snowAge ${W.snowAge}`);
HR.v = { ...HR.v, snowfall: [0, 0, 0, 0, 0] };
// 안개(실황 코드 45): foggy, 차 전조등(traffic todN)이 낮에도 켜짐. 미세먼지 haze는 안개 아님
NOW.v = { ...NOW.v, weather_code: 45 }; await W.syncLiveWeather(globalThis.fetch, P);
assert.equal(W.mode, 'haze'); assert.equal(W.foggy, true, '안개');
W.setWeather('haze', true); assert.equal(W.foggy, false, '고른 미세먼지 haze는 안개 아님');
W.setWeather('clear', true, false, true); assert.equal(W.foggy, false, 'haze 아니면 안개 아님');
assert.match(fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8'), /rain\|snow\/\.test\(g\?\.weather\?\.mode\) \|\| g\?\.weather\?\.foggy \? 0\.3/, '전조등: 비, 눈, 안개');
console.log('snow-cover OK');
process.exit(0);
