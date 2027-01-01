// 언 땅(app-ext/weather.js icy): 실황 영하에 젖은 땅이나 쌓인 눈이면 시민은 뛰지 않고(npc streetPace slippery) 자전거는 눈 오는 날처럼 덜 탄다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { rideWx, RIDE_WX } from '../public/traffic-ext/cyclists.js';

globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 };
const now = Date.now(), iso = t => new Date(t).toISOString().slice(0, 16);
const NOW = { v: { rain: 0, snowfall: 0, weather_code: 0, temperature_2m: -3, wind_speed_10m: 2, wind_direction_10m: 0, snow_depth: 0 }, rain: [0, 0, 0, 0] };
globalThis.fetch = async url => /air-quality/.test(url) ? { ok: true, json: async () => ({ current: { pm2_5: 10, pm10: 20 } }) }
  : { ok: true, json: async () => ({ current: NOW.v, hourly: { time: [3, 2, 1, 0].map(h => iso(now - h * 36e5)), rain: NOW.rain } }) };
const flush = () => new Promise(r => setTimeout(r, 0));
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: O, autoFetch: true });
await flush();
const sync = async () => { await W.syncLiveWeather(globalThis.fetch, [37.5, 127]); W.update(0.1, null, 'noon'); };
// 1. 마른 영하: 얼지 않음
await sync(); assert.equal(W.mode, 'clear'); assert.equal(W.icy, false, '마른 추위');
// 2. 1시간 전 비 + 지금 영하: 언 땅
NOW.rain = [0, 0, 1.5, 0]; await sync(); assert.ok(W.wetCover > 0); assert.equal(W.icy, true, '비 뒤 영하');
// 3. 같은 비라도 영상이면 아님
NOW.v = { ...NOW.v, temperature_2m: 4 }; await sync(); assert.equal(W.icy, false, '영상');
// 4. 쌓인 눈 1 cm + 영하
NOW.rain = [0, 0, 0, 0]; NOW.v = { ...NOW.v, temperature_2m: -2, snow_depth: 0.01 }; await sync(); assert.ok(W.snowCover > 0); assert.equal(W.icy, true, '쌓인 눈');
// 5. 날씨를 바꿔 두면 실황 아님
W.setWeather('wind', true); W.update(0.1, null, 'noon'); assert.equal(W.icy, false);
// 6. 자전거: 언 길이면 눈 오는 날 비율, 비, 눈 모드는 원래 값
assert.equal(rideWx('clear', true), RIDE_WX.snow); assert.equal(rideWx('clear', false), 1); assert.equal(rideWx('rain', true), RIDE_WX.rain);
globalThis.__game = { weather: { mode: 'clear', icy: true } }; assert.equal(rideWx(), RIDE_WX.snow); delete globalThis.__game;
// 7. 시민: 언 땅에서는 미끄러운 길처럼 뛰지 않음
const npc = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(npc, /icy = !!weather\?\.icy/); assert.match(npc, /streetPace\(a, dt, wxm === 'snow' \|\| isR \|\| icy \|\| snowL,/);
// 3 cm 넘게 쌓인 눈길(실황 snowCover 1): 영상이라도 시민은 조심해 걷고 자전거는 눈 오는 날처럼
assert.match(npc, /snowL = \(weather\?\.snowCover \?\? 0\) >= 1/);
assert.equal(rideWx('clear', false, 1), RIDE_WX.snow); assert.equal(rideWx('clear', false, .6), 1);
globalThis.__game = { weather: { mode: 'clear', icy: false, snowCover: 1 } }; assert.equal(rideWx(), RIDE_WX.snow); delete globalThis.__game;
console.log('icy-ground OK');
