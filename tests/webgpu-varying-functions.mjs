// A function of a shader that writes a varying (the rice and the crops of public/countryside/paddy/plants.js). On WebGPU a shared function gets
// what it uses as parameters, and WGSL lets none be written: the shader was refused and every rice plant was missing.
// node tests/webgpu-varying-functions.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { plantMaterial } from '../public/countryside/paddy/plants.js';
import { Program } from '../src/webgpu/ports/facade-glsl.js';
import { parse, preprocess } from '../src/webgpu/ports/facade-glsl-parse.js';

const program = text => new Program(parse(preprocess(text, {})), name => /^(?:position|cameraPosition|\w+Matrix)$/.test(name) ? { t: 'vec4', n: null } : null);
const small = program('varying vec3 vTint;varying vec4 vAt;float pick(float a){return a*vAt.x;}vec3 paint(float a){vTint=vec3(a);return vTint;}vec3 part(float a){vAt.x=a;return vec3(a);}vec3 over(float a){return paint(a)*2.;}float own(float a){float vTint=a;vTint+=1.;return vTint;}');
assert.equal(small.inlined('paint'), true, 'it writes a varying');
assert.equal(small.inlined('part'), true, 'it writes one number of a varying');
assert.equal(small.inlined('over'), true, 'it calls one that does');
assert.equal(small.inlined('pick'), false, 'reading one is fine, so the function stays shared');
assert.equal(small.inlined('own'), false, 'a name of its own is no varying');

const m = plantMaterial(THREE, { uPadTime: { value: 0 }, uPadFill: { value: new THREE.Color(0) } }), shader = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
m.onBeforeCompile(shader);
const head = shader.vertexShader.slice(shader.vertexShader.indexOf('attribute vec4 aTint')).split('#include')[0].replace('uniform float uPadTime;', 'float uPadTime;');
assert.equal(program(head).inlined('padPlant'), true, 'rice and crops');
console.log('[PASS] webgpu-varying-functions');
