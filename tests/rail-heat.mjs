// 폭염 레일 온도 서행(public/props-ext/trains.js railC, hsWx): 레일 55도 230 km/h, 60도 70 km/h, 64도 고속선 운행 중지.
//   레일 = 기온 + 20 x 해 몫(14시 1, 10시, 18시 0, 구름만큼 덜, 비 0). 실황이나 평년 날씨가 켜져 있을 때만.
// Run: node tests/rail-heat.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { railC, hsWx, HS_V, HS_SNOW, RAIL_SUN } from '../public/props-ext/trains.js';
const W = (t, o = {}) => ({ mode: 'clear', liveOn: true, cloudO: 0, liveData: { tempC: t, windSpeedMs: 2 }, ...o });
assert.equal(RAIL_SUN, 20);
assert.equal(railC(W(30), 14), 50); assert.equal(railC(W(30), 10), 30); assert.equal(railC(W(30), 12), 40); assert.equal(railC(W(30), 20), 30);
assert.equal(railC(W(30, { mode: 'rain' }), 14), 30); assert.equal(railC(W(30, { cloudO: .5 }), 14), 40);
assert.equal(railC(W(30, { liveOn: false }), 14), null, 'no weather model, no guess');
assert.equal(railC(W(30, { liveOn: false, climOn: true }), 14), 50, 'climate weather counts');
assert.equal(hsWx(W(30), 14), HS_V, '50 degrees: full speed');
assert.equal(Math.round(hsWx(W(36), 14) * 3.6), 230, '56 degrees');
assert.equal(Math.round(hsWx(W(41), 14) * 3.6), 70, '61 degrees');
assert.equal(hsWx(W(45), 14), 0, '65 degrees: stopped');
assert.equal(hsWx(W(45), 7), HS_V, 'morning rails are cool');
assert.equal(hsWx(W(-2, { mode: 'snow', snowCover: 0 }), 14), HS_SNOW, 'snow rule unchanged');
const src = fs.readFileSync(new URL('../public/props-ext/trains.js', import.meta.url), 'utf8');
assert.match(src, /const vm = r\.hs && kind === 'ktx' \? hsWx\(\) : order\?\.v \|\| sp\.v; if \(vm <= 0\) return null;/);
console.log('[PASS] rail heat: KTX 230 km/h at 55 degrees rail, 70 at 60, none at 64; rail = air + 20 in the afternoon sun');
