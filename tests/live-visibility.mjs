// 실황 가시거리로 안개 끝 (app-ext/weather.js update: liveData.visM, 실황 모드일 때만)
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { airLength, KOSCH } from '../public/app-ext/weather.js';

globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 };
const NOW = { v: { rain: 0, snowfall: 0, weather_code: 0, temperature_2m: 12, wind_speed_10m: 2, wind_direction_10m: 0, cloud_cover: 0, visibility: 2000 } };
globalThis.fetch = async url => /air-quality/.test(url) ? { ok: true, json: async () => ({ current: { pm2_5: 10, pm10: 20 } }) } : { ok: true, json: async () => ({ current: NOW.v }) };
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 260, 5800);
const W = createWeatherSystem({ scene, origin: O, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
const frame = (near = 260, far = 5800) => { scene.fog.near = near; scene.fog.far = far; W.update(0.1, null, 'noon'); return scene.fog.far; }; // main.upFog가 매 프레임 되돌린 뒤
assert.equal(W.liveData.visM, 2000); assert.equal(W.mode, 'clear');
// 1. 가시거리 2 km면 안개 끝이 near + 2 km
assert.equal(frame(), 2260);
assert.equal(frame(), 2260, 'same every frame (no drift)');
// 2. 높이 오르면 near가 커진 만큼 더 멀리
assert.equal(frame(510, 6400), 2510);
// 3. 맑아서 가시거리가 멀면 그대로
NOW.v = { ...NOW.v, visibility: 24140 }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]);
assert.equal(frame(), 5800);
// 4. 플레이어가 다른 날씨를 고르면 실황 가시거리는 안 씀
NOW.v = { ...NOW.v, visibility: 1500 }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]);
assert.ok(frame() < 2000);
W.setWeather('snow', true, true); frame();
const snowAir = airLength('snow');
assert.ok(Math.abs(scene.fog.near + snowAir) < 1e-6 && Math.abs(scene.fog.far - KOSCH * snowAir) < 1e-6, 'snow preset range only');
// 5. 아주 짧아도 near보다 150 m는 멀리
W.setWeather('clear', true, true); NOW.v = { ...NOW.v, visibility: 20 }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]);
assert.equal(W.mode, 'clear'); assert.equal(frame(), 410);
console.log('live-visibility OK');
