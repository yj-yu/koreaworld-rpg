// src/frame-block.js: camera, fog and lights in one buffer for all lit shaders. No browser. node tests/frame-block.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Color, Fog, Matrix4, PerspectiveCamera, ShaderChunk, ShaderLib, Vector2, Vector3 } from 'three';
import { minifyGLSL } from '../scripts/vite-glsl-minify.mjs';
import { askShelf, listOwn, shareFrame, shareFrameText } from '../scripts/vite-three-lean.mjs';
import { createFrameBlock, layoutOf } from '../src/frame-block.js';

const P = { numDirLights: 2, numDirLightShadows: 2, numPointLights: 1, numSpotLights: 1, numSpotLightMaps: 1, numHemiLights: 1 };
// Offsets by hand, as std140 sets them (in numbers of 4 bytes).
{
  const { at, size, glsl } = layoutOf(P), where = (list, i, field) => at.find(a => a[3] === list && a[4] === i && a[5] === field)[0], once = key => at.find(a => a[2] === key)[0];
  assert.deepEqual(['projectionMatrix', 'viewMatrix', 'cameraPosition', 'isOrthographic', 'fogColor', 'fogNear', 'fogFar', 'toneMappingExposure', 'ambientLightColor'].map(once), [0, 16, 32, 35, 36, 39, 40, 41, 44]);
  assert.deepEqual([where('directional', 0, 'direction'), where('directional', 0, 'color'), where('directional', 1, 'direction')], [48, 52, 56]);
  assert.deepEqual(['shadowIntensity', 'shadowRadius', 'shadowMapSize'].map(f => where('directionalShadow', 0, f)), [64, 67, 68]);
  assert.equal(where('directionalShadow', 1, 'shadowIntensity'), 72); assert.deepEqual([where('directionalShadowMatrix', 0, null), where('directionalShadowMatrix', 1, null)], [80, 96]);
  assert.deepEqual(['position', 'color', 'distance', 'decay'].map(f => where('point', 0, f)), [112, 116, 119, 120]);
  assert.deepEqual(['position', 'direction', 'color', 'distance', 'decay', 'coneCos', 'penumbraCos'].map(f => where('spot', 0, f)), [124, 128, 132, 135, 136, 137, 138]);
  assert.equal(where('spotLightMatrix', 0, null), 140); assert.deepEqual(['direction', 'skyColor', 'groundColor'].map(f => where('hemi', 0, f)), [156, 160, 164]); assert.equal(size, 168);
  assert.ok(!/(?<!highp )\b(?:float|vec[23]|mat4) \w+(?:\[| ?;)/.test(glsl), 'both shaders of a program have to name the same precision');
}
// The text of a program, put together as three does it.
const nums = s => s.replace(/NUM_SPOT_LIGHT_COORDS|NUM_SPOT_LIGHT_MAPS|NUM_SPOT_LIGHTS\b|NUM_POINT_LIGHTS\b|NUM_HEMI_LIGHTS/g, 1).replace(/NUM_DIR_LIGHTS|NUM_DIR_LIGHT_SHADOWS/g, 2).replace(/NUM_\w+/g, 0);
const whole = s => { for (let n = 0; /#include <(\w+)>/.test(s) && n < 9; n++) s = s.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_, k) => ShaderChunk[k]); return nums(s); };
const headV = '#version 300 es\n#define varying out\nprecision highp float;\nuniform mat4 modelMatrix;\nuniform mat4 projectionMatrix;\nuniform mat4 viewMatrix;\nuniform vec3 cameraPosition;\nuniform bool isOrthographic;\n';
const headF = '#version 300 es\n#define varying in\nprecision highp float;\nuniform mat4 viewMatrix;\nuniform vec3 cameraPosition;\nuniform bool isOrthographic;\n' + ShaderChunk.tonemapping_pars_fragment;
const calls = [], gl = { UNIFORM_BUFFER: 1, DYNAMIC_DRAW: 2, createBuffer: () => ({}), bindBuffer() {}, bufferData() {}, bufferSubData: (t, o, f) => calls.push(Float32Array.from(f)), bindBufferBase: (t, i, b) => calls.push(b) };
const block = createFrameBlock(gl), shared = /\buniform\s+\w+\s+(?:projectionMatrix|viewMatrix|cameraPosition|isOrthographic|fogColor|fogNear|fogFar|toneMappingExposure|ambientLightColor|directionalLights|directionalLightShadows|directionalShadowMatrix|pointLights|spotLights|spotLightMatrix|hemisphereLights)\b/;
let last;
for (const kind of ['physical', 'lambert']) for (const pack of [s => s, minifyGLSL]) {
  const v = headV + pack(whole(ShaderLib[kind].vertexShader)), f = headF + pack(whole(ShaderLib[kind].fragmentShader)), r = last = block.share(v, f, P);
  assert.ok(r, kind + ' takes part'); assert.match(v, shared); assert.match(f, shared);
  for (const s of [r.vertex, r.fragment]) {
    assert.doesNotMatch(s, shared, kind + ': a shared value is still sent on its own'); assert.equal(s.split('uniform KoopFrame').length, 2);
    for (const name of ['DirectionalLight', 'DirectionalLightShadow', 'PointLight', 'SpotLight', 'HemisphereLight']) assert.equal(s.match(new RegExp(`struct\\s+${name}\\b`, 'g')).length, 1, name + ' once');
    assert.ok(s.startsWith('#version') && s.indexOf('precision highp') < s.indexOf('KoopFrame'));
  }
  assert.match(r.vertex, /uniform mat4 modelMatrix;/); assert.match(r.fragment, /uniform\s+vec3\s+diffuse;/); assert.match(r.fragment, /uniform\s+bool\s+receiveShadow;/); assert.match(r.fragment, /directionalShadowMap\s*\[/);
  assert.equal(r.vertex.slice(r.vertex.indexOf('struct'), r.vertex.indexOf('\n};\n')), r.fragment.slice(r.fragment.indexOf('struct'), r.fragment.indexOf('\n};\n')), 'the same block in both');
  assert.equal(block.share(v, f.replace('void main', 'uniform mediump vec3 fogColor;\nvoid main'), P), null, 'its own declaration of a shared name: three as it is');
  assert.equal(block.share(v, f, { ...P, numPointLightShadows: 1 }), null); assert.equal(block.share(v, f, P).layout, r.layout, 'one layout for the same lights');
}
assert.equal(block.share(headV, headF, P), null, 'a shader without light');
// Filled once for many draws, again when something moved, and each camera keeps its own.
{
  const lights = { ambient: [.1, .2, .3], directional: [0, 1].map(i => ({ direction: new Vector3(i, 1, 0), color: new Color(1, .5, i) })), directionalShadow: [0, 1].map(() => ({ shadowIntensity: 1, shadowBias: .5, shadowNormalBias: 0, shadowRadius: 2, shadowMapSize: new Vector2(2048, 1024) })),
    directionalShadowMatrix: [new Matrix4(), new Matrix4().makeTranslation(1, 2, 3)], point: [{ position: new Vector3(1, 2, 3), color: new Color(1, 1, 1), distance: 9, decay: 2 }], spot: [{ position: new Vector3(), direction: new Vector3(0, 0, 1), color: new Color(), distance: 5, decay: 2, coneCos: .5, penumbraCos: .25 }],
    spotLightMatrix: [new Matrix4()], hemi: [{ direction: new Vector3(0, 1, 0), skyColor: new Color(1, 0, 0), groundColor: new Color(0, 0, 1) }] };
  const a = new PerspectiveCamera(60, 2, .1, 1000), b = new PerspectiveCamera(40, 1, .1, 100), fog = new Fog(0xffffff, 10, 500), { layout } = last;
  const materials = { refreshFogUniforms(u, g) { g.color.getRGB(u.fogColor.value); u.fogNear.value = g.near; u.fogFar.value = g.far; } };
  const use = (camera = a, shine = .5) => { calls.length = 0; block.use(layout, camera, lights, shine, fog, materials); return calls.filter(c => c instanceof Float32Array); };
  const place = (c, x) => { c.position.x = x; c.updateMatrixWorld(); };
  place(a, 5.123); place(b, 7); block.next(); let [sent] = use();
  assert.equal(sent.length, 168); assert.deepEqual([...sent.subarray(0, 16)], [...new Float32Array(a.projectionMatrix.elements)]); assert.equal(sent[28], Math.fround(-5.123)); assert.equal(sent[32], Math.fround(5.123)); assert.deepEqual([...sent.subarray(36, 42)], [1, 1, 1, 10, 500, .5]);
  assert.deepEqual([...sent.subarray(56, 59)], [1, 1, 0]); assert.deepEqual([...sent.subarray(68, 70)], [2048, 1024]); assert.deepEqual([...sent.subarray(108, 111)], [1, 2, 3]); assert.deepEqual([...sent.subarray(160, 163)], [1, 0, 0]);
  const once = block.filled; for (let i = 0; i < 50; i++) assert.equal(use().length, 0); assert.equal(calls.length, 0, 'nothing to do for the next draws'); assert.equal(block.filled, once, 'and the numbers are not even gathered again');
  block.next(); assert.equal(use().length, 0, 'a new picture with the same numbers');
  assert.equal(use(b)[0][32], 7); assert.equal(use().length, 0, 'back to the first camera'); assert.equal(calls.length, 1, 'only its buffer is chosen again');
  place(a, 6); assert.equal(use()[0][32], 6); assert.equal(use(a, .75)[0][41], .75); fog.far = 900; assert.equal(use(a, .75)[0][40], 900);
  lights.directional[1].color.r = .25; block.next(); assert.equal(use(a, .75)[0][60], .25);
  block.reset(); assert.equal(use(a, .75).length, 1, 'a lost card gets everything again');
}
// The build step finds its places in the three.js that is installed.
const src = f => readFileSync('node_modules/three/src/renderers/' + f, 'utf8'), main = shareFrame(src('WebGLRenderer.js')), program = askShelf(shareFrameText(src('webgl/WebGLProgram.js')));
assert.equal(main.split('_this.frameBlock?.next()').length, 3); assert.ok(main.indexOf('refreshProgram || _currentCamera !== camera') < main.indexOf('_this.frameBlock.use(') && main.indexOf('_this.frameBlock.use(') < main.indexOf('WebGLUniforms.upload('));
assert.ok(program.indexOf('frameBlock?.share(') < program.indexOf('__koopShelf?.take(')); assert.match(listOwn(src('webgl/WebGLUniforms.js')), /if \( addr !== null \) parseUniform/);
assert.match(readFileSync('src/main.js', 'utf8'), /renderer\.frameBlock = createFrameBlock\(/);
console.log('[PASS] camera, fog and lights in one buffer');
