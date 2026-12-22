// 높은 산 겨울 눈(weather.snowLine, streamer SG_U.uSnowL): 평년 기온이 높이 따라 -4~-2도 아래가 되는 해발부터 지형을 하얗게
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { SNOW_V, SNOW_F, snowLineTrees } from '../src/tree-wind.js';
import { readFileSync } from 'node:fs';
import { installTerrainHooks, SG_U, snowLineSync, SNOW_LINE_K } from '../src/streamer.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const W = createWeatherSystem({ scene: new THREE.Scene() });
const at = (d, la, lo) => W.snowLine(Date.parse(d + 'T03:00Z'), la, lo);
// 한라산(1,950 m): 1월, 12월 중순 꼭대기 흼, 4월 중순 녹음, 여름 없음
assert.ok(at('2027-01-15', 33.36, 126.53) < 1500 && at('2026-12-15', 33.36, 126.53) < 1950, 'hallasan winter');
assert.ok(at('2027-04-15', 33.36, 126.53) > 1950, 'hallasan april');
assert.equal(at('2027-07-15', 33.36, 126.53), 9999);
// 서울: 1월 북한산(836 m) 흼, 평지(해발 30 m)는 아님(평지 눈은 날씨가 따로)
const se = at('2027-01-15', 37.66, 126.98); assert.ok(se > 150 && se < 600, 'seoul jan ' + se);
// 설악산(1,708 m): 3월 중순 꼭대기 아직 흼, 11월 중순 꼭대기 흼(첫눈 뒤 쌓임 추정)
assert.ok(at('2027-03-15', 38.12, 128.46) < 1708 && at('2026-11-15', 38.12, 128.46) < 1708);
// 남쪽이 북쪽보다, 바닷가 부산이 내륙보다 높음
assert.ok(at('2027-01-15', 35.1, 129.03) > se);
// 셰이더: 쌓인 눈 식 바로 뒤에 높이 눈을 max로 더하고, 유니폼은 weather에서
const mat = new THREE.MeshStandardMaterial(); installTerrainHooks(mat);
const sh = { vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: ['common', 'color_fragment', 'roughnessmap_fragment', 'normal_fragment_begin', 'normal_fragment_maps', 'emissivemap_fragment'].map(c => '#include <' + c + '>').join('\n') + '\nvoid main() {' };
mat.onBeforeCompile(sh);
const f = sh.fragmentShader;
assert.match(f, /uniform vec2 uSnowL;void main\(\){/); assert.match(f, /trSn=uSnow[^;]*;trSn=max\(trSn,uSnowL\.y\*S\(uSnowL\.x,uSnowL\.x\+150\.,vTrW\.y/);
assert.equal(sh.uniforms.uSnowL, SG_U.uSnowL);
globalThis.__game = { weather: { snowLine: () => 1400 } }; snowLineSync();
assert.equal(SG_U.uSnowL.value.x, 1400); assert.equal(SG_U.uSnowL.value.y, SNOW_LINE_K);
globalThis.__game = { weather: { snowLine: () => 9999 } }; snowLineSync(); assert.equal(SG_U.uSnowL.value.y, 0);
globalThis.__game = {}; snowLineSync(); assert.equal(SG_U.uSnowL.value.y, 0);
// 나무 꼭대기도 같은 높이부터 눈(tree-wind snowLineTrees, streamer swayV가 uSnowL을 붙임)
const ts = snowLineTrees({ vertexShader: 'varying float vSnUp;' + SNOW_V, fragmentShader: 'uniform float uSnow;varying float vSnUp;' + SNOW_F });
assert.match(ts.vertexShader, /varying float vSnY;/); assert.match(ts.vertexShader, /vSnY=\(modelMatrix\*instanceMatrix/);
assert.match(ts.fragmentShader, /uniform vec2 uSnowL;/); assert.match(ts.fragmentShader, /float snA=max\(uSnow,uSnowL\.y\*smoothstep\(uSnowL\.x,uSnowL\.x\+150\.,vSnY\)\);/);
assert.match(readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8'), /s\.uniforms\.uSnowL = SG_U\.uSnowL;\s*snowLineTrees\(s\);/);
console.log('snow-line OK', { hallasanJan: at('2027-01-15', 33.36, 126.53), seoulJan: se });
