// 실황 비, 눈 세기로 빗줄기, 눈송이 수 (app-ext/weather.js rainK, snowK: precipitation mm/h, snowfall cm/h, 실황 모드일 때만)
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { COUNT } from '../public/app-ext/precip.js';

const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, urls = [];
const NOW = { v: { rain: 0.2, precipitation: 0.2, snowfall: 0, weather_code: 61, temperature_2m: 8, wind_speed_10m: 2, wind_direction_10m: 0 } };
globalThis.fetch = async url => { urls.push(String(url)); return /air-quality/.test(url) ? { ok: true, json: async () => ({ current: { pm2_5: 10, pm10: 20 } }) } : { ok: true, json: async () => ({ current: NOW.v }) }; };
const scene = new THREE.Scene();
const W = createWeatherSystem({ scene, origin: O, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
assert.ok(urls.some(u => /current=[^&]*precipitation/.test(u)), 'asks for precipitation');
const N = { rain: COUNT.rain, snow: COUNT.snow };
W.update(0.1, null, 'noon'); await new Promise(r => setTimeout(r, 200)); // precip.js arrives on the first wet update
const drawn = key => { for (let i = 0; i < 40; i++) W.update(0.1, null, 'noon'); const m = scene.getObjectByName('precip-' + key); assert.ok(m?.visible, key + ' visible'); return m.geometry.drawRange.count / 6 / N[key]; };
const set = async v => { NOW.v = { ...NOW.v, ...v }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]); };
assert.equal(W.mode, 'rain');
const drizzle = drawn('rain'); assert.ok(drizzle > .25 && drizzle < .4, 'drizzle ' + drizzle);
await set({ rain: 3, precipitation: 3 }); const mid = drawn('rain'); assert.ok(mid > .6 && mid < .7, '3 mm/h ' + mid);
await set({ rain: 20, precipitation: 20 }); assert.equal(drawn('rain'), 1, 'heavy rain');
// 플레이어가 고른 비는 다
await set({ rain: .1, precipitation: .1 }); W.setWeather('wind', true); W.setWeather('rain', true);
assert.ok(drawn('rain') < .4, 'same mode as live counts as live');
// 눈: 시간당 1 cm면 70%쯤, 3 cm 넘으면 다
await set({ rain: 0, precipitation: 1, snowfall: 1, weather_code: 73, temperature_2m: -2 });
assert.equal(W.mode, 'snow'); const s1 = drawn('snow'); assert.ok(s1 > .65 && s1 < .75, 'snow 1 cm/h ' + s1);
await set({ snowfall: 4 }); assert.equal(drawn('snow'), 1);
assert.equal(scene.getObjectByName('precip-rain').visible, false, 'rain is gone while it snows');
W.setWeather('rain', true); assert.equal(drawn('rain'), 1, 'rain chosen on a live snow day is full');
console.log('live-rain-amount OK');
