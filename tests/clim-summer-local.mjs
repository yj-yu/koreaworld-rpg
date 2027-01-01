// 여름 치우침 지역 폭(public/app-ext/weather.js SUMMER_ANOM_K, summerK, wetShift): 강릉(푄)과 대구 분지는 여름 날마다 기온 폭이 커서
// 평년 모형의 폭염일, 열대야가 신평년(기상청 2021-03-25: 강릉 12.7/13.3, 대구 27/17.4일)에 가까워지고, 다른 곳은 그대로.
// Run: node tests/clim-summer-local.mjs
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { summerK, wetShift, climAnom } from '../public/app-ext/weather.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
assert.equal(summerK(37.57, 126.97), 1); assert.equal(summerK(35.10, 129.03), 1); assert.equal(summerK(33.51, 126.53), 1);
assert.ok(summerK(37.75, 128.89) > 1.5 && summerK(35.88, 128.62) > 1.1);
const t = Date.UTC(2027, 6, 20, 3); assert.ok(Math.abs(wetShift(t, 37.75, 128.89, true) - wetShift(t, 37.57, 126.97, true) - (summerK(37.75, 128.89) - 1) * climAnom(t)) < 1e-9);
assert.equal(wetShift(Date.UTC(2027, 0, 20, 3), 37.75, 128.89), 0, 'summer only');
const W = createWeatherSystem({ scene: new THREE.Scene() });
const count = (la, lo, Y = 6) => { let h = 0, n = 0; for (let y = 2025; y < 2025 + Y; y++) { const a = W.climWeek(Date.parse(y + '-05-01T03:00Z'), 153, la, lo, NaN); h += a.filter(d => d.hi >= 33).length; n += a.filter(d => d.lo >= 25).length; } return [h / Y, n / Y]; };
const [gh, gn] = count(37.75, 128.89);
assert.ok(gh > 8 && gh < 16, 'Gangneung heat days ' + gh); assert.ok(gn > 10 && gn < 18, 'Gangneung tropical nights ' + gn);
console.log(`clim summer local OK (Gangneung heat ${gh.toFixed(1)}, tropical nights ${gn.toFixed(1)})`);
