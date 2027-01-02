// 번개 (app-ext/weather.js flash: 실황 뇌우 코드 95~99, main.js가 hemi 세기를 잠깐 곱함)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';

globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 };
const NOW = { v: { rain: 8, precipitation: 8, snowfall: 0, weather_code: 95, temperature_2m: 26, wind_speed_10m: 4, wind_direction_10m: 0 } };
globalThis.fetch = async url => /air-quality/.test(url) ? { ok: true, json: async () => ({ current: { pm2_5: 10, pm10: 20 } }) } : { ok: true, json: async () => ({ current: NOW.v }) };
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: O, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
const run = (s, step = .02) => { let n = 0, on = 0, max = 0; for (let t = 0; t < s; t += step) { W.update(step, null, 'noon'); if (W.flash > 0) { on++; max = Math.max(max, W.flash); } n++; } return { on: on * step, max }; };
assert.equal(W.mode, 'rain');
// 1. 뇌우: 60초에 번쩍이 몇 번, 번쩍인 시간은 짧게
const a = run(60); assert.ok(a.max === 1, 'flashes'); assert.ok(a.on > .25 && a.on < 3, 'brief flashes ' + a.on);
// 2. 그냥 비(코드 61)나 놀이로 고른 비에는 없음
NOW.v = { ...NOW.v, weather_code: 61 }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]);
run(1); assert.equal(run(60).on, 0, 'plain rain');
NOW.v = { ...NOW.v, weather_code: 95 }; await W.syncLiveWeather(globalThis.fetch, [37.5, 127]); W.setWeather('snow', true);
run(1); assert.equal(run(60).on, 0, 'chosen weather');
W.setWeather('rain', true); assert.ok(run(60).on > 0, 'rain chosen equal to live storm counts as live');
// 3. 움직임 줄이기면 없음
globalThis.matchMedia = q => ({ matches: /reduce/.test(q) });
run(1); assert.equal(run(60).on, 0, 'reduced motion');
delete globalThis.matchMedia;
// 4. main.js: 환경이 정한 세기에 곱하고 되돌림
const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
assert.match(main, /const f = weather\.flash \|\| 0; if \(hemi\.intensity !== flashI\) flashB = hemi\.intensity;/);
assert.match(main, /const snowBounce = Math\.min\(1,weather\.lying \?\? weather\.snowCover \?\? 0\)\*nightUniform\.value;\s*flashI = hemi\.intensity = flashB \* \(1 \+ 3 \* f \+ \.135 \* snowBounce\);/);
const hemi = { intensity: 1.3 }; let flashB = 0, flashI = -1;
const step = (f, snowBounce = 0) => {
  if (hemi.intensity !== flashI) flashB = hemi.intensity;
  flashI = hemi.intensity = flashB * (1 + 3 * f + .135 * snowBounce);
};
step(0); step(1); assert.equal(hemi.intensity, 5.2); step(0); assert.equal(hemi.intensity, 1.3);
step(1); hemi.intensity = .4; step(0); assert.equal(hemi.intensity, .4, 'environment change during a flash wins');
step(1, .5); step(0, .5);
assert.equal(hemi.intensity, .4 * (1 + .135 * .5), 'reflected light from snow remains after the flash');
console.log('live-lightning OK');
// 5. 평년 날씨(climOn) 여름 큰비(6 mm/h 이상)도 번개, 겨울이나 약한 비는 없음
{ const { climThunder, THUNDER_MM } = await import('../public/app-ext/weather.js'); const jul = Date.UTC(2027, 6, 10, 3), jan = Date.UTC(2027, 0, 10, 3);
  assert.equal(climThunder(true, THUNDER_MM, jul), true); assert.equal(climThunder(true, 3, jul), false); assert.equal(climThunder(true, 9, jan), false); assert.equal(climThunder(false, 9, jul), false);
  assert.match(fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8'), /liveData\.weatherCode >= 95 \|\| climThunder\(climOn, liveData\.precipMm\)\) && !noFlash\(\)/); console.log('clim thunder OK'); }
