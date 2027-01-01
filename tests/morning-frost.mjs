// 서리 (app-ext/weather.js frost): 실황 맑은 아침, 기온 0도 이하면 땅이 옅게 하얗다
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';

globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 };
const NOW = { v: { rain: 0, snowfall: 0, weather_code: 0, temperature_2m: -5, wind_speed_10m: 1, wind_direction_10m: 0, cloud_cover: 10 } };
globalThis.fetch = async url => /air-quality/.test(url) ? { ok: true, json: async () => ({ current: { pm2_5: 10, pm10: 20 } }) } : { ok: true, json: async () => ({ current: NOW.v }) };
let H = 6; globalThis.__game = { clockH: () => H };
const pbr = []; const streamer = { setWeatherPbr: (w, s) => pbr.push(s) };
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: O, autoFetch: true, streamer });
await new Promise(r => setTimeout(r, 0));
const at = (h, t = -5) => { H = h; W.liveData.tempC = t; W.update(.05, null, 'morning'); return W.frost; };
assert.equal(W.mode, 'clear');
assert.ok(at(6) > .15 && at(6) <= .22, 'frosty dawn ' + W.frost);
assert.ok(at(8.5) > 0 && at(8.5) < at(6), 'melting after sunrise');
assert.equal(at(10), 0); assert.equal(at(2), 0); assert.equal(at(6, 3), 0, 'above freezing');
assert.ok(at(6, -.5) < at(6, -5), 'light frost near zero');
// 구름 많은 아침, 고른 날씨에는 없음
NOW.v = { ...NOW.v, cloud_cover: 90 }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]); assert.equal(at(6), 0, 'cloudy');
NOW.v = { ...NOW.v, cloud_cover: 10 }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]); assert.ok(at(6) > 0);
W.setWeather('wind', true); assert.equal(at(6), 0, 'chosen weather');
W.setWeather('clear', true); at(6);
// 땅 눈 덮임(setWeatherPbr 두 번째 값)에 들어가지만 결빙(icy)은 아님
W.update(1, null, 'morning'); assert.ok(pbr.at(-1) >= W.frost - 1e-6 && W.frost > 0); assert.equal(W.icy, false);
console.log('morning-frost OK');
