// 실황 기온은 Open-Meteo가 맞춘 격자 높이(elevation) 값: 플레이어가 그보다 높으면(산 위) 1 km에 6.5도 낮게, 낮으면 높게 (public/app-ext/weather.js liveLapse)
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem, liveTempAt } from '../src/weather.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const NOW = { temperature_2m: 10, rain: 0, snowfall: 0, weather_code: 0, wind_speed_10m: 2, wind_direction_10m: 0, relative_humidity_2m: 60 };
let elev = 100;
globalThis.fetch = async url => ({ ok: true, json: async () => /air-quality/.test(url) ? { current: { pm2_5: 10, pm10: 20 } } : { elevation: elev, current: NOW } });
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: { lat: 35.3, lon: 127.7, kx: 90800, kz: 111000 }, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
assert.equal(W.liveData.elevM, 100); assert.equal(W.liveData.tempLive, 10);
const gh = ((Date.now() / 36e5 + 9) % 24 + 24) % 24; globalThis.__game = { clockH: () => gh };
const at = y => { W.update(11, new THREE.Vector3(0, y, 0), 'noon'); return W.liveData.tempC; };
const base = liveTempAt(10, gh);
assert.ok(Math.abs(at(100) - base) < .11, 'same height');
assert.ok(Math.abs(at(1100) - (base - 6.5)) < .11, 'one km up is 6.5 colder ' + W.liveData.tempC);
assert.ok(Math.abs(at(0) - (base + .65)) < .11, 'below the grid is warmer');
assert.ok(Math.abs(at(9000) - (base - .0065 * 2900)) < .11, 'capped at 3 km');
assert.equal(W.liveData.tempLive, 10, 'raw live value kept for news');
// 높이를 모르면(응답에 elevation 없음) 그대로
elev = undefined; await W.syncLiveWeather(globalThis.fetch, [35.3, 127.7]); assert.ok(Math.abs(at(1100) - base) < .11);
W.dispose?.();
console.log('live-elevation OK');
process.exit(0);
