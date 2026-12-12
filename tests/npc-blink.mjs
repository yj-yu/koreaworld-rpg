// 시민 눈 깜빡임: 눈 데칼 정점에 눈 높이 표시가 붙고, 셰이더 패치가 본 변환 직전에 들어가는지 (브라우저 없이)
import * as THREE from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { create } from '../public/npc/npc-geo.js';
const GX = create(THREE);
// 머리(본 5)만 있는 공 모양 지오메트리
const s = new THREE.SphereGeometry(.11, 24, 16).translate(0, 1.55, 0), n = s.attributes.position.count;
s.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(.8), 3));
const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = 5 * 256 + 5; uv[i * 2 + 1] = 1; } s.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
const g = GX.eyes(s), u = g.attributes.uv.array, p = g.attributes.position.array, lid = [];
for (let i = n; i < g.attributes.position.count; i++) if (u[i * 2 + 1] > 5) lid.push(i);
assert.ok(lid.length >= 30, 'eye and shine vertices carry the lid mark: ' + lid.length);
for (const i of lid) { const ey = u[i * 2 + 1] - 10; assert.ok(Math.abs(p[i * 3 + 1] - ey) < .05, 'mark holds the eye height'); assert.ok(ey > 1.44 && ey < 1.66); }
for (let i = 0; i < n; i++) assert.equal(u[i * 2 + 1], 1, 'skin vertices keep their bone weight');
// 셰이더: 템플릿의 본 변환 줄 앞에 깜빡임이 들어가고 uT uniform이 선언된다
const T = JSON.parse(fs.readFileSync(new URL('../public/data/npc/templates.json', import.meta.url))).ui.gl;
const sh = { vertexShader: '#include <common>\nvoid main(){\n#include <begin_vertex>\n}' };
for (const [a, b] of T.slice(0, 4)) sh.vertexShader = sh.vertexShader.replace(a, b);
GX.blink(sh);
assert.match(sh.vertexShader, /uniform float uT;/);
assert.ok(sh.vertexShader.indexOf('if(uv.y>5.)') > 0 && sh.vertexShader.indexOf('if(uv.y>5.)') < sh.vertexShader.indexOf('vec4 _p4=vec4(transformed,1.);'), 'blink runs before skinning');
// 고개 돌리기: 머리 중심 축, 법선과 위치 모두 돌림, 피부 변환 직전
const hp = GX.pivot(g); assert.ok(Math.abs(hp[0]) < .02 && Math.abs(hp[1]) < .02, 'head pivot at the head center ' + hp);
const sh2 = { vertexShader: '#include <common>\nvoid main(){\n#include <color_vertex>\n#include <beginnormal_vertex>\n#include <begin_vertex>\n}' };
for (const [a, b] of T.slice(0, 4)) sh2.vertexShader = sh2.vertexShader.replace(a, b);
GX.blink(sh2); GX.look(sh2); const v = sh2.vertexShader;
assert.match(v, /uniform vec2 uHP\[16\];/);
assert.ok(v.indexOf('_ha=_hq') < v.indexOf('objectNormal=normalize(vec3(dot(_r0.xyz'), 'normal turns before skinning');
assert.ok(v.indexOf('if(_ha!=0.)') < v.indexOf('vec4 _p4=vec4(transformed,1.);') && v.indexOf('_b0=clamp') < v.indexOf('_ha=_hq'), 'position turns before skinning, after bone ids');
// 시간표: 인스턴스마다 2.6~6초에 한 번, 감긴 시간은 0.1초 안팎
const fr = x => x - Math.floor(x), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
for (let id = 0; id < 20; id++) {
  const sd = fr(Math.sin(id * 12.9898 + 3 * 7.13) * 43758.5453), pr = 2.6 + sd * 3.4; let closed = 0, blinks = 0, was = 0;
  for (let t = 0; t < 60; t += .01) { const tt = t / pr + sd, ph = fr(tt) * pr, dbl = fr(Math.floor(tt) * .618 + sd) >= .72 ? 1 : 0, c = Math.max(1 - ss(0, .075, Math.abs(ph - .08)), dbl * (1 - ss(0, .06, Math.abs(ph - .32)))); const on = c > .5; closed += on; if (on && !was) blinks++; was = on; }
  assert.ok(blinks >= 9 && blinks <= 30, `instance ${id}: ${blinks} blinks a minute`); assert.ok(closed / blinks * .01 < .13, 'each blink is short');
}
console.log('npc-blink ok');
