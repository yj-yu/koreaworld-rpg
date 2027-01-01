// 흐린 날(app-ext/weather.js cloudO): 비, 눈 없이 실황 전운량이 많으면 하늘이 흐려진다 (main.js setOvercast)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';

globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, calls = [];
const NOW = { v: { rain: 0, snowfall: 0, weather_code: 3, temperature_2m: 5, wind_speed_10m: 2, wind_direction_10m: 0, cloud_cover: 100 } };
globalThis.fetch = async url => { if (/marine-api/.test(url)) return { ok: true, json: async () => ({ current: { sea_surface_temperature: 14.2, wave_height: .6 } }) }; if (/air-quality/.test(url)) return { ok: true, json: async () => ({ current: { pm2_5: 10, pm10: 20 } }) }; calls.push(String(url)); return { ok: true, json: async () => ({ current: NOW.v }) }; };
const flush = () => new Promise(r => setTimeout(r, 0));
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: O, autoFetch: true });
await flush();
assert.match(calls[0], /cloud_cover/, '전운량을 받는다');
const run = s => { for (let i = 0; i < s * 10; i++) W.update(0.1, null, 'noon'); };
// 1. 온 하늘 구름(100%), 맑음 모드: 천천히 0.75까지
assert.equal(W.mode, 'clear'); assert.equal(W.liveData.cloudPct, 100);
run(1); assert.ok(W.cloudO > 0 && W.cloudO < .75, `천천히 ${W.cloudO}`);
run(30); assert.ok(Math.abs(W.cloudO - .75) < 1e-3, `다 흐림 ${W.cloudO}`);
// 2. 구름 65%면 그 반쯤, 30% 이하면 맑게
const at = async pct => { NOW.v = { ...NOW.v, cloud_cover: pct }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]); run(30); return W.cloudO; };
assert.ok(Math.abs(await at(65) - .375) < 1e-3); assert.equal(await at(20), 0);
// 2b. 하늘 말(skyLabel, 기상청 하늘상태): 20% 맑음, 70% 구름많음, 100% 흐림; 비 같은 다른 모드는 그 모드 말
assert.equal(W.skyLabel, W.labels.clear); await at(70); assert.equal(W.skyLabel, '⛅ 구름많음'); await at(95); assert.equal(W.skyLabel, '☁️ 흐림');
// 3. 플레이어가 날씨를 다른 것으로 바꿔 두면 실황 구름은 쓰지 않는다 (실황과 같은 모드를 고르면 실황 그대로로 봄, snowCover와 같은 약속)
await at(100); W.setWeather('rain', true); run(30); assert.equal(W.cloudO, 0, '고른 비');
W.setWeather('haze', true); run(30); assert.equal(W.cloudO, 0, '고른 뿌연 날');
assert.notEqual(W.skyLabel, '🌫️ 안개'); W.setWeather('haze', true, false, true); assert.equal(W.skyLabel, '🌫️ 안개', '짙은 안개는 안개'); W.setWeather('haze', true);
// 4. main.js가 비, 눈과 같은 흐림에 더한다
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.match(main, /env\.setOvercast\(Mx\(weather\.wet \|\| 0, \(weather\.snow \|\| 0\) \* \.95, weather\.cloudO \|\| 0\)[,)]/);
console.log('weather-clouds OK');
