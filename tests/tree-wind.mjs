// 나무 흔들림(src/tree-wind.js): 실황 바람의 풍속, 풍향으로 잎 덩어리 휨 벡터, 셰이더 연결
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { swayWindMs, treeWind, SWAY_K, SWAY_GLSL, SWAY_GLSL_M, SWAY_U, waveK, waveLake, waveHan, windSync, SNOW_V, SNOW_F, SNOW_BARK } from '../src/tree-wind.js';

// 1. 풍속: 실황이면 실황 값, 아니면 고른 날씨(바람 12 m/s), 기본 3.6
assert.equal(swayWindMs({ liveOn: true, mode: 'wind', liveData: { windSpeedMs: 2 } }), 2, '실황이 고른 날씨보다 먼저');
assert.equal(swayWindMs({ liveOn: false, mode: 'wind', liveData: { windSpeedMs: 3.6 } }), 12);
assert.equal(swayWindMs({ liveOn: false, mode: 'clear', liveData: { windSpeedMs: 3.6 } }), 3.6);
assert.equal(swayWindMs(undefined), 3.6);
// 2. 방향: 북풍(0도)은 남쪽(+z)으로, 서풍(270도)은 동쪽(+x)으로 휜다 (weather.js getWindVector와 같은 약속)
const live = (v, d) => ({ liveOn: true, liveData: { windSpeedMs: v, windDirDeg: d } });
let w = treeWind(live(10, 0)); assert.ok(Math.abs(w[0]) < 1e-9 && w[1] > 0, `북풍 ${w}`);
w = treeWind(live(10, 270)); assert.ok(w[0] > 0 && Math.abs(w[1]) < 1e-9, `서풍 ${w}`);
// 3. 크기: 풍속 제곱, 10 m/s에서 꼭대기(모형 y 1)가 높이의 약 2% (10 m 나무 약 20 cm), 20 m/s 넘으면 그대로
const top = v => Math.hypot(...treeWind(live(v, 90))) * 0.7 * 0.7;
assert.ok(Math.abs(top(10) - 0.0196) < 1e-3, `10 m/s ${top(10)}`);
assert.ok(Math.abs(top(5) * 4 - top(10)) < 1e-9, '제곱 비례');
assert.equal(top(35), top(20), '20 m/s 위로는 같음');
assert.equal(Math.hypot(...treeWind(live(0, 90))), 0, '바람 없으면 그대로');
assert.equal(SWAY_K, 4e-4);
// 4. 셰이더: 인스턴스 나무만, 0.3 위부터, 가로수(tree0, tree1)와 Mid 숲(far) 재질에 붙고 uWind는 날씨로 갱신
assert.match(SWAY_GLSL, /#ifdef USE_INSTANCING/); assert.match(SWAY_GLSL, /transformed\.y-\.3/);
const src = fs.readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8');
assert.match(src, /\[mats\.tree0, mats\.tree1\]\.forEach\(\(m, i\) => hookM\(m, UI\.hk2\[0\] \+ \(i \? '-sway-bl' : '-sway'\)[^\n]*swayV\(s, i === 1\)/);
assert.match(src, /mats\.far = hookM\([^\n]*'far-tree-sway', s => \{\s*swayV\(s\); sprayVertices\(s\);/);
assert.match(src, /windSync\(globalThis\.__game\?\.weather\);/);
assert.match(src, /SWAY_U\.uSwayT\.value = now \* \.001/);
// 5. 인도 가로수(sidewalk-props 공용 재질)도 잎(aKind 4)만, 미터 단위 8 m 모형 기준
const sp = fs.readFileSync(new URL('../src/props/sidewalk-props.js', import.meta.url), 'utf8');
assert.match(sp, /Object\.assign\(shader\.uniforms, SWAY_U\)/); assert.match(sp, /\$\{SWAY_GLSL_M\}`\);/);
assert.match(SWAY_GLSL_M, /abs\(aKind-4\.\)<\.5/); assert.match(SWAY_GLSL_M, /transformed\.y\/8\./);
assert.match(sp, /const K = \{[^}]*leaf: 4 \}/); assert.match(sp, /const TREE_BASE_H = 8;/);
// 6. 물결: 평년 기본 3.6 m/s에서 1(예전 모습), 잔잔하면 거울에 가깝게, 10 m/s 넘으면 2에서 멈춤
assert.ok(Math.abs(waveK({ liveOn: true, liveData: { windSpeedMs: 3.6 } }) - 1) < .01);
assert.equal(waveK({ liveOn: true, liveData: { windSpeedMs: 0 } }), .45);
assert.equal(waveK({ liveOn: true, liveData: { windSpeedMs: 15 } }), 2);
windSync({ liveOn: true, liveData: { windSpeedMs: 10, windDirDeg: 270 } }); assert.ok(SWAY_U.uWave.value > 1.9 && SWAY_U.uWind.value[0] > 0);
// 7. 물 셰이더(streamer-shaders.json)의 찾는 줄이 그대로 있어 배율이 실제로 들어간다 (강, 호수, 바다는 lake, 한강은 hanWater)
const SH = JSON.parse(fs.readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8'));
const lk = waveLake(SH.lake[1]), hn = waveHan(SH.hanWater.f);
assert.match(lk, /uniform float uWave,uIce;/); assert.match(lk, /g\.x\*\.44\*uWave/);
assert.match(hn, /^uniform float uWave;/); assert.match(hn, /g\.x\*\.16\*uWave/);
assert.match(src, /uWave: SWAY_U\.uWave/); assert.match(src, /waveLake\(SH\.lake\[1\]\)/);
const hr = fs.readFileSync(new URL('../public/app-ext/han-river.js', import.meta.url), 'utf8');
assert.match(hr, /uWave: SWAY_U\.uWave/); assert.match(hr, /waveHan\(H\._hanWater\.f\)/);
// 8. 나무 위 눈: 바닥과 같은 uSnow. 눈이 없으면 셰이더가 통째로 건너뛰고(마른 날 그림 표본도 안 읽음), 가지 바로 위 화소에만 흰 줄, 잎은 윗면에 덩어리
assert.match(src, /uSnow: _px\.uSnow/); assert.match(src, /\['color_fragment', SNOW_F \+ \(bl \? BLOOM_F : ''\)\]/); assert.match(src, /SWAY_GLSL \+ '\\n' \+ SNOW_V/);
assert.match(SNOW_V, /instanceMatrix\)\*objectNormal/);
assert.match(SNOW_F, /^if\(uSnow\+uSnowL\.y>0\.\)\{/); assert.match(SNOW_F, /texture2D\(map,vMapUv-snY\*/); assert.match(SNOW_F, /vec2 snY=dFdy\(vMapUv\)/); assert.ok(SNOW_F.endsWith('}'));
for (const line of SNOW_F.split('\n')) assert.ok(!/.#(if|endif)/.test(line), 'directive on its own line');
// 줄기에도 같은 값, 위를 보는 쪽만
assert.match(src, /s\.uniforms\.uSnow = _px\.uSnow; s\.fragmentShader = pFrag\(pFrag\(s\.fragmentShader, \[\['common', 'uniform float uSnow;'\], \['normal_fragment_maps', SNOW_BARK\]\]\), SH\.misc\.bark\)/);
assert.match(SNOW_BARK, /dot\(normal,viewMatrix\[1\]\.xyz\)/);
console.log('tree-wind OK', top(10).toFixed(4));
