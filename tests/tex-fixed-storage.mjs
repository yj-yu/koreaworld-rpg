// The texture packing patch never sends a picture with texImage2D once it has fixed storage.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { threeLeanPlugin } from '../scripts/vite-three-lean.mjs';
const id = 'node_modules/three/src/renderers/webgl/WebGLTextures.js', tmp = id.replace('WebGLTextures.js', `_lean-textures-${process.pid}.js`);
writeFileSync(tmp, threeLeanPlugin().transform(readFileSync(id, 'utf8'), id).code);
let WebGLTextures, WebGLProperties, WebGLUtils, THREE;
try {
  ({ WebGLTextures } = await import('../' + tmp)); ({ WebGLProperties } = await import('../node_modules/three/src/renderers/webgl/WebGLProperties.js'));
  ({ WebGLUtils } = await import('../node_modules/three/src/renderers/webgl/WebGLUtils.js')); THREE = await import('three');
} finally { rmSync(tmp, { force: true }); }
const calls = [], fixed = new Set(); let bound = null, n = 0;
const gl = new Proxy({}, { get: (o, k) => typeof k !== 'string' ? undefined : k in o ? o[k] : /^[A-Z0-9_]+$/.test(k) ? (o[k] = 0x9000 + n++) : (o[k] = (...a) => k === 'createTexture' ? { id: n++ } : k === 'getParameter' ? 0 : k === 'getExtension' ? null : undefined) });
const rec = name => (...a) => { calls.push([name, bound]); if (name === 'texStorage2D') fixed.add(bound); if (name === 'texImage2D') assert.ok(!fixed.has(bound), 'texImage2D on a texture with fixed storage'); };
const state = new Proxy({ bindTexture: (t, x) => { bound = x; }, activeTexture() {}, texStorage2D: rec('texStorage2D'), texImage2D: rec('texImage2D'), texSubImage2D: rec('texSubImage2D') }, { get: (o, k) => o[k] || (() => {}) });
const extensions = { has: () => false, get: () => null }, properties = new WebGLProperties(), info = { memory: { textures: 0 } };
const capabilities = { maxTextureSize: 4096, maxSamples: 4, logarithmicDepthBuffer: false, isWebGL2: true, textureFormatReadable: () => true, textureTypeReadable: () => true, getMaxAnisotropy: () => 1 };
const textures = new WebGLTextures(gl, extensions, state, properties, capabilities, new WebGLUtils(gl, extensions), info);
const picture = () => { const t = new THREE.DataTexture(new Uint8Array(256 * 256 * 4), 256, 256, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
globalThis.__koopTexUp = [];
{ // sent empty first (strips follow), then whole again: storage is fixed, so texSubImage2D, and the packer is not told
  const t = picture(); t.source.dataReady = false; t.needsUpdate = true; textures.setTexture2D(t, 0);
  t.source.dataReady = true; t.needsUpdate = true; textures.setTexture2D(t, 0);
  assert.deepEqual(calls.map(c => c[0]), ['texStorage2D', 'texSubImage2D']);
  assert.equal(globalThis.__koopTexUp.length, 0);
}
calls.length = 0;
{ // a whole picture from the start stays packable: texImage2D, noted for the packer, and again on a redraw
  const t = picture(); t.needsUpdate = true; textures.setTexture2D(t, 0); t.needsUpdate = true; textures.setTexture2D(t, 0);
  assert.deepEqual(calls.map(c => c[0]), ['texImage2D', 'texImage2D']);
  assert.equal(globalThis.__koopTexUp.length, 2);
}
calls.length = 0; globalThis.__koopTexUp = undefined;
{ // made before the packer list exists, sent again after it does
  const t = picture(); t.needsUpdate = true; textures.setTexture2D(t, 0);
  globalThis.__koopTexUp = []; t.needsUpdate = true; textures.setTexture2D(t, 0);
  assert.deepEqual(calls.map(c => c[0]), ['texStorage2D', 'texSubImage2D', 'texSubImage2D']);
}
// A replacement sheet can reuse the upload's exact wrapping and filtering.
{
  const sampler = [];
  gl.texParameteri = (...args) => sampler.push(args);
  gl.texParameterf = (...args) => sampler.push(args);
  extensions.has = name => name === 'EXT_texture_filter_anisotropic';
  extensions.get = name => extensions.has(name) ? { TEXTURE_MAX_ANISOTROPY_EXT: 0x84fe } : null;
  capabilities.getMaxAnisotropy = () => 4;
  const t = picture();
  t.source.dataReady = false;
  t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  textures.setTexture2D(t, 0);
  const sent = sampler.splice(0);
  assert.ok(sent.some(([, k, v]) => k === 0x84fe && v === 4));
  assert.equal(properties.__koopSampler(gl.TEXTURE_2D, t), true);
  assert.deepEqual(sampler.splice(0), sent);
  t.wrapS = THREE.ClampToEdgeWrapping; // not uploaded yet
  assert.equal(properties.__koopSampler(gl.TEXTURE_2D, t), false);
  assert.deepEqual(sampler, []);
}
console.log('[PASS] texture packing keeps fixed storage: strips then whole, plain pictures, late packer list');
