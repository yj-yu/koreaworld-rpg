// 겨울 호수 얼음(weather.lakeIce, tree-wind.js waveLake uIce): 평년 하루 평균 0도에서 -3도까지 얼음 조각이 넓어짐
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { waveLake, iceSync, SWAY_U } from '../src/tree-wind.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const W = createWeatherSystem({ scene: new THREE.Scene() });
const real = Date.now, at = (iso, la, lo) => { Date.now = () => Date.parse(iso); W.setOrigin({ lat: la, lon: lo, kx: 88000, kz: 110950 }); try { return W.lakeIce; } finally { Date.now = real; } };
const se1 = at('2027-01-15T03:00Z', 37.5665, 126.978), ch1 = at('2027-01-15T03:00Z', 37.9, 127.74), bs1 = at('2027-01-15T03:00Z', 35.18, 129.07), se7 = at('2026-07-15T03:00Z', 37.5665, 126.978), se11 = at('2026-11-20T03:00Z', 37.5665, 126.978);
assert.ok(se1 > .5 && se1 < 1, 'seoul 1월 ' + se1); assert.equal(ch1, 1, '춘천 1월'); assert.equal(bs1, 0, '부산'); assert.equal(se7, 0); assert.equal(se11, 0, '11월은 아직');
assert.equal(iceSync({ lakeIce: .4 }), .4); assert.equal(iceSync(undefined), 0);
const SH = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8')), f = waveLake(SH.lake[1]);
for (const k of ['uniform float uWave,uIce;', 'float ic=uIce>0.', 'uWave*(1.-ic)', 'col=mix(col,iC,ic);float fg=']) assert.ok(f.includes(k), '셰이더 치환 ' + k);
assert.match(readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8'), /uIce: SWAY_U\.uIce/);
console.log('lake-ice OK', { se1, ch1, bs1 });
// 휴대폰 날씨: 얼음 0.3 넘으면 얼음 위 올라가지 말라는 줄
{ const ph = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
  assert.match(ph, /w\.lakeIce >= \.3 && T\.lakeIce \? note\(T\.lakeIce\)/); assert.ok(J.t.lakeIce); }
// 민물 수온(swim.js estimateWaterTempC airMean, iced): 평년 기온을 늦게 따라감, 언 호수 밑 0.5도
{ const { estimateWaterTempC, RIVER_LAG_D } = await import('../public/swim/swim.js');
  const mean = (iso, la, lo) => { const d = W.normalDays(Date.parse(iso) - RIVER_LAG_D * 864e5, 1, la, lo)[0]; return (d.lo + d.hi) / 2; };
  const aug = estimateWaterTempC({ lat: 37.53, lon: 126.97, isHanRiver: true, airMean: mean('2026-08-15T03:00Z', 37.53, 126.97) }).tempC;
  const jan = estimateWaterTempC({ lat: 37.53, lon: 126.97, isHanRiver: true, airMean: mean('2027-01-20T03:00Z', 37.53, 126.97) }).tempC;
  assert.ok(aug >= 23 && aug <= 27, 'han 8월 ' + aug); assert.ok(jan >= 1 && jan <= 3, 'han 1월 ' + jan);
  assert.equal(estimateWaterTempC({ lat: 37.9, lon: 127.74, iced: true }).tempC, .5);
  assert.equal(estimateWaterTempC({ lat: 35.158, lon: 129.16, month: 8, iced: true, airMean: 0 }).body, 'south_sea', '바다는 그대로');
  console.log('river temp OK', { aug, jan }); }
// 평년 날씨(climOn)면 지난 닷새 치우침 평균만큼 얼음이 더하거나 덜함
{ const { climAnomAvg, climAnom } = await import('../public/app-ext/weather.js'); const t = Date.UTC(2027, 0, 15, 3); let s = 0; for (let i = 0; i < 5; i++) s += climAnom(t - i * 864e5);
  assert.equal(climAnomAvg(t), Math.round(s / 5 * 10) / 10); assert.match(readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8'), /\+ \(climOn \? climAnomAvg\(\) : 0\);/); console.log('lake ice anom OK'); }
// 민물 수온도 평년 날씨면 지난 보름 치우침 평균(weather.anomAvg)을 더함
assert.match(readFileSync(new URL('../public/swim/swim.js', import.meta.url), 'utf8'), /airMean: nd \? \(nd\.lo \+ nd\.hi\) \/ 2 \+ \(W\.anomAvg\?\.\(RIVER_LAG_D\) \|\| 0\) : NaN/);
assert.equal(W.anomAvg(15), 0, '평년 날씨 아니면 0');
