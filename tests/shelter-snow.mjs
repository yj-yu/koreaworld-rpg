// 소품 위 눈과 빗물 (public/app-ext/snow-cover.js): 쉘터, 의자, 화분, 어닝, 가로등... 재질에 몇 줄을 덧댄다. 새 메시, 텍스처, 그리기 호출 없음
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import start, { COVER_GLSL, coverMaterial, building, takesSnow } from '../public/app-ext/snow-cover.js';
const { SNOW_U } = await import('../src/tree-wind.js');
const { setWeatherPbr } = await import('../src/streamer.js');
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
setWeatherPbr(0, .7); assert.equal(SNOW_U.value, .7, 'one shared snow value');
setWeatherPbr(0, 0); assert.equal(SNOW_U.value, 0);
assert.match(read('src/streamer.js'), /uSnow: SNOW_U/);
// 1. 처음 젖거나 눈이 쌓일 때만 받는다. 그 전에는 2초마다 비교 한 번
assert.match(read('src/tree-wind.js'), /cover \|\| SNOW_U\.value > \.01 \|\| carWet\.value > \.05/);
// 2. 마르면 셰이더가 통째로 건너뛰고, 텍스처와 반복문이 없다. 지시문은 제 줄에
const [noise, cover] = COVER_GLSL;
assert.match(cover, /^if\(uSnCov\+uSnWet>0\.\)\{/); assert.ok(!/texture|sampler|discard|for\s*\(/.test(noise + cover));
for (const line of (noise + '\n' + cover).split('\n')) assert.ok(!/.#(if|endif)/.test(line));
// 3. 무엇이 받는가
const geo = new THREE.BoxGeometry(), at = (name, m = new THREE.MeshLambertMaterial(), inst = true) => Object.assign(inst ? new THREE.InstancedMesh(geo, m, 1) : new THREE.Mesh(geo, m), { name });
const takes = o => takesSnow(o, o.material);
for (const n of ['conv-tables', 'alley-pots', 'streetlights', 'street-boxes', 'stall-awnings', 'shop-fronts-3', 'npc-parked-scooter-levels', 'docked-bikes-far', 'traffic-light-poles-lo', 'traffic-road-signs', '']) assert.ok(takes(at(n)), n);
for (const n of ['traffic-sedan', 'ambient-crowd', 'seoul-cyclists-city', 'road-covers', 'fallen-leaves', 'seoul-skyline', 'exit-sign-legends', 'npc-breath']) assert.ok(!takes(at(n)), n);
assert.ok(takes(at('seoul-street-furniture', undefined, false))); assert.ok(!takes(at('some-building', undefined, false)));
assert.ok(!takes(at('anything', new THREE.MeshBasicMaterial()))); assert.ok(!takes(at('pane', new THREE.MeshLambertMaterial({ transparent: true })))); assert.ok(takes(at('bus-stops', new THREE.MeshStandardMaterial({ transparent: true }))));
const own = new THREE.MeshStandardMaterial(); own.onBeforeCompile = s => { s.uniforms.uSnow = SNOW_U; }; assert.ok(!takes(at('has-its-own', own)));
const street = new THREE.Group(); street.name = 'lm-near-gangnam-alley-street'; const part = at('mesh_0', undefined, false); street.add(part); assert.ok(takes(part));
// 광장 바닥은 하늘에 열린 땅이라 건물(4 m 위만)로 치지 않고, 이름이 비슷한 건물은 그대로 건물이다
for (const [n, open] of [['lm-near-seoul-plaza', 1], ['lm-near-cheonggye-plaza', 1], ['lm-near-gwanghwamun-square', 1], ['lm-near-seoul-city-hall', 0], ['lm-near-ddp', 0]]) {
  const g = new THREE.Group(), q = at('mesh_0', new THREE.MeshStandardMaterial(), false); g.name = n; g.add(q); assert.equal(building(q), open ? null : g, n); assert.ok(takes(q), n);
}
// 4. 재질: 원래 고친 글은 그대로 두고 뒤에 덧대며, 프로그램 열쇠는 재질마다 다르고 덧대기 전과도 다르다
const lit = () => ({ uniforms: {}, vertexShader: '', fragmentShader: THREE.ShaderLib.lambert.fragmentShader });
const a = new THREE.MeshLambertMaterial(), b = new THREE.MeshLambertMaterial(); b.onBeforeCompile = s => { s.fragmentShader += '// b'; };
const before = [a, b].map(m => m.customProgramCacheKey()); coverMaterial(a, { uSnCov: SNOW_U }); coverMaterial(b, { uSnCov: SNOW_U }, '*(1.-isKind(1.))');
const keys = [a, b].map(m => m.customProgramCacheKey()); assert.equal(new Set([...before, ...keys]).size, 4);
const sh = lit(); b.onBeforeCompile(sh); assert.ok(sh.fragmentShader.endsWith('// b')); assert.equal(sh.uniforms.uSnCov, SNOW_U); assert.ok(!sh.fragmentShader.includes('SNKEEP'));
assert.equal(sh.fragmentShader.split('uSnCov+uSnWet').length, 2); assert.match(sh.fragmentShader, /\*\(1\.-isKind\(1\.\)\);/);
// 4-1. 옆을 보는 잎 카드(숲 덤불)만 잎 끝을 읽는 글이 들어가고, 프로그램 열쇠도 따로다
const lf = new THREE.MeshLambertMaterial(), ls = lit(); coverMaterial(lf, { uSnCov: SNOW_U }, '', true); lf.onBeforeCompile(ls);
assert.match(ls.fragmentShader, /texture2D\(map,vMapUv\+snY/); assert.ok(!sh.fragmentShader.includes('snEnd')); assert.ok(!sh.fragmentShader.includes('SNLEAF')); assert.ok(!keys.includes(lf.customProgramCacheKey()));
// 4-2. 광장 포장에만 밟힌 길이 들어가고 프로그램 열쇠도 따로다. 자리표는 어느 쪽에도 남지 않는다
{
  const pv = new THREE.MeshStandardMaterial(), ps = { ...lit(), fragmentShader: THREE.ShaderLib.standard.fragmentShader }; coverMaterial(pv, { uSnCov: SNOW_U }, '', false, true); pv.onBeforeCompile(ps);
  assert.match(ps.fragmentShader, /snM\*=1\.-snT\*/); assert.ok(!sh.fragmentShader.includes('snT')); assert.ok(pv.customProgramCacheKey().endsWith('trod'));
  for (const f of [ps, sh, ls]) assert.ok(!/SN(TROD|GREY|LEAF|KEEP)/.test(f.fragmentShader));
}
// 5. 맑으면 장면을 훑지 않고, 눈이 오면 대신 그릴 재질로 프로그램을 먼저 만든 뒤 바꾼다
let walks = 0; const mesh = at('alley-pots', new THREE.MeshLambertMaterial()), compiled = [];
globalThis.__game = { THREE, camera: new THREE.PerspectiveCamera(), scene: { traverseVisible(f) { walks++; f(mesh); } }, renderer: { compile: o => compiled.push(o), properties: { get: () => ({ currentProgram: { isReady: () => true } }) } } };
const wet = { value: 0 }, sync = start(SNOW_U, wet); SNOW_U.value = 0; sync(); assert.equal(walks, 0);
SNOW_U.value = .5; sync(); sync(); await new Promise(r => setTimeout(r, 80));
assert.equal(compiled.length, 1); assert.notEqual(compiled[0].material, mesh.material); assert.match(mesh.material.customProgramCacheKey(), /cover1/);
assert.equal(compiled[0].material.customProgramCacheKey(), mesh.material.customProgramCacheKey());
SNOW_U.value = 0;
// 5-1. 소품 재질이 많이 밀려 있어도 광장 바닥부터 바꾼다
{
  const props = ['conv-tables', 'alley-pots', 'street-boxes'].map(n => at(n, new THREE.MeshLambertMaterial()));
  const plaza = new THREE.Group(), paving = at('mesh_0', new THREE.MeshStandardMaterial(), false); plaza.name = 'lm-near-seoul-plaza'; plaza.add(paving);
  const order = []; globalThis.__game.renderer.compile = o => order.push(o.geometry === paving.geometry && o.material.isMeshStandardMaterial ? 'plaza' : 'prop');
  globalThis.__game.scene.traverseVisible = f => [...props, paving].forEach(f);
  const run = start(SNOW_U, wet); SNOW_U.value = 1; run(); await new Promise(r => setTimeout(r, 250)); SNOW_U.value = 0;
  assert.deepEqual(order, ['plaza', 'prop', 'prop', 'prop']);
}
console.log('shelter-snow OK');
process.exit(0);
