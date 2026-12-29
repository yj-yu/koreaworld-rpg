import assert from 'node:assert/strict';
import { SkyProbe } from '../src/sky-probe.js';

import { readFileSync } from 'node:fs';
import { Scene, Fog, Vector3, PerspectiveCamera, HemisphereLight, DirectionalLight } from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { minifyGLSL, minifyGLSLInCode } from '../scripts/vite-glsl-minify.mjs';
import { createEnvironment, setTodPresets, setSkyFrag } from '../src/environment.js';
import { pathToFileURL } from 'node:url';
import { threeLeanPlugin } from '../scripts/vite-three-lean.mjs';
import { createRequire } from 'node:module';
import { threeShaderAssetsPlugin } from '../scripts/vite-three-shader-assets.mjs';
import { cloudSky } from '../src/sky-clouds.js';
import { sunsetSource, blueHour, cityGlow, twilight } from '../scripts/patches/blue-hour.mjs';

// Test the shipped assembly, including ordering and both bytes of every
// half float. Load the local Three.js module with its relative imports
// resolved as files, just as the bundler would.
{
  const require = createRequire(import.meta.url);
  const load = (code,file) => {
    const absolute = code.replace(/from '(\.\.\/[^']+)'/g, (_, path) =>
      'from "'+new URL(path,pathToFileURL(file)).href+'"');
    return import('data:text/javascript;base64,'+Buffer.from(absolute).toString('base64'));
  };
  const colorFile = require.resolve('three/src/math/Color.js');
  const palette = [];
  const materialCode = threeShaderAssetsPlugin().transform.call({
    emitFile({source}) { palette.push(...JSON.parse(source)); return 'palette'; },
  }, readFileSync(colorFile,'utf8'), colorFile);
  const colorIndex = +materialCode.match(/_colorKeywords = threeShaderData\[(\d+)\]/)[1];
  const { Color } = await import('three/src/math/Color.js');
  assert.deepEqual(palette[colorIndex], Color.NAMES);
  const file = require.resolve('three/src/renderers/shaders/DFGLUTData.js');
  const assets = [];
  const packed = threeShaderAssetsPlugin().transform.call({
    emitFile({source}) { assets.push(JSON.parse(source)); return 'pack'; },
  }, readFileSync(file,'utf8'), file);
  assert.equal(assets.length,1);
  const slot = +packed.match(/atob\(threeShaderData\[(\d+)\]\)/)[1];
  const module = await load(packed.replace("import threeShaderData from 'virtual:seoul-three-shaders';",
    'const threeShaderData='+JSON.stringify({[slot]:assets[0][slot]})+';'),file);
  const actual = module.getDFGLUT();
  const original = (await import('three/src/renderers/shaders/DFGLUTData.js')).getDFGLUT();
  assert.deepEqual(actual.image.data,original.image.data);
  assert.equal(actual.type,original.type);
  assert.equal(actual.format,original.format);
  assert.equal(module.getDFGLUT(),actual);

  const math = require.resolve('three/src/math/MathUtils.js');
  const source = readFileSync(math,'utf8');
  const lean = threeLeanPlugin().transform(source,math).code;
  const table = src => load(src+'\nexport { _lut };',math);
  assert.deepEqual((await table(lean))._lut,(await table(source))._lut);
}

// Check what Vite actually substitutes into the two addon slots. This catches
// missing preloads and differences between direct source tests and release.
const patch = JSON.parse(readFileSync('public/data/streamer-shaders.json')).skyFrag;
assert.equal(sunsetSource(patch), patch);
assert.equal(patch.split(blueHour).length, 2);
assert.equal(patch.split(twilight).length, 2);
assert.doesNotMatch(twilight, /\b(?:texture|texture2D|uniform|for|discard|sampler2D)\b/);
// Use the coefficients in the shipped shader. Measure only scattered city
// light, independent of the astronomical sky and the tone mapper.
assert.equal(patch.split(cityGlow).length, 2);
assert.ok(patch.includes('float hg=exp(-4.8*max(direction.y,0.));'));
assert.doesNotMatch(cityGlow, /\b(?:texture|texture2D|uniform|for|discard|sampler2D)\b/);
{
  const [clear,cloud,horizon] = [...cityGlow.matchAll(/vec3\(([^)]+)\)/g)].map(m => m[1].split(',').map(Number));
  assert.ok(cityGlow.includes('mix(hg*hg,hg,uOvc)'));
  const at = (y,o) => {
    const hg = Math.exp(-4.8*y);
    const k = hg*(hg*(1-o)+o);
    return clear.map((v,i) => (v*(1-o)+cloud[i]*o)*(1-k)+horizon[i]*k);
  };
  for (const o of [0,.33,.66,1]) assert.deepEqual(at(0,o),horizon,'one waterline in any weather');
  assert.ok(horizon[0]>horizon[2] && horizon[0]<.3,'a dim, slightly warm glow over the roofs');
  assert.ok(Math.max(...cloud)/Math.min(...cloud)<1.2,'grey clouds over the city');
  for (const y of [.12,.28,.46,.68,1]) {
    const a = at(y,0), b = at(y,.5), c = at(y,1);
    for (let i=0;i<3;i++) {
      assert.ok(0<a[i] && a[i]<b[i] && b[i]<c[i]);
      if (y>=.28) assert.ok(a[i]<c[i]*.5,'clear sky gets darker above the street');
    }
  }
}
assert.ok(patch.indexOf(blueHour) < patch.indexOf('#include <tonemapping_fragment>'));
assert.doesNotMatch(blueHour, /\b(?:texture|texture2D|uniform|for|discard|sampler2D)\b/);
assert.match(blueHour, /uHa>\.15&&vSunDirection.y<\.12&&uOvc<1\./);
assert.match(blueHour, /smoothstep\(\.035,\.12,vSunDirection.y\)\)\*\(1\.-uOvc\)/);
{
  const file = createRequire(import.meta.url).resolve('three/addons/objects/Sky.js');
  const addon = readFileSync(file, 'utf8');
  const assets = [], plugin = threeShaderAssetsPlugin();
  const packed = plugin.transform.call({
    emitFile({source}) { assets.push(JSON.parse(source)); return 'pack'; },
  }, addon, file);
  // The BRDF convolution, cubemap conversion and tone mapper share the
  // same fetch. Compare the exact GLSL the inline production build used.
  for (const [path, n] of [
    ['extras/PMREMGenerator.js', 5],
    ['renderers/webgl/WebGLOutput.js', 2],
    ['renderers/WebGLCubeRenderTarget.js', 2],
  ]) {
    const id = createRequire(import.meta.url).resolve('three/src/'+path);
    const raw = readFileSync(id,'utf8').replaceAll('\r\n','\n');
    const constants = Object.fromEntries(Array.from(raw.matchAll(/^const (\w+_SAMPLES) = (\d+);/gm),
      ([, k, v]) => [k,v]));
    const code = plugin.transform.call({ emitFile(){assert.fail('additional shader fetch');} },raw,id);
    const inline = minifyGLSLInCode(raw) || raw;
    const programs = Array.from(inline.matchAll(/\/\* glsl \*\/\s*\x60([^\x60]*)\x60/g),
      ([, text])=>text.replace(/\$\{\s*(\w+)\s*\}/g, (_,k)=>constants[k]));
    assert.equal(programs.length,n);
    assert.deepEqual(Array.from(code.matchAll(/threeShaderData\[(\d+)\]/g), m=>assets[0][+m[1]]),programs);
  }
  const expected = [], fragments = [];
  for (const file of ['../src/street-surfaces.js', '../src/surface-highlights.js']) {
    const facade = createRequire(import.meta.url).resolve(file);
    const raw = readFileSync(facade,'utf8').replaceAll('\r\n','\n');
    const skin = plugin.transform.call({emitFile(){assert.fail('extra facade fetch');}},raw,facade);
    fragments.push(...Array.from(skin.matchAll(/threeShaderData\[(\d+)\]/g), m=>assets[0][+m[1]]));
    expected.push(...Array.from(raw.matchAll(/\/\* glsl \*\/\s*\x60([^\x60]*)\x60/g),
      ([, text])=>'\n'+minifyGLSL(text,false)+'\n'));
  }
  assert.equal(expected.length,39);
  assert.equal(fragments.filter(s=>s.includes('textureLod(map,vMapUv,1.8')).length,1,'one baked skyline filter');
  assert.equal(fragments.filter(s=>s.includes('textureLod(uStreetLight')).length,1);
  assert.deepEqual(fragments,expected);
  assert.ok(fragments.some(s=>s.startsWith('\n#if NUM_HEMI_LIGHTS')));
  const slot = name => assets[0][Number(packed.match(new RegExp(name + String.raw`: threeShaderData\[(\d+)\]`))[1])];
  assert.equal(assets.length, 1);
  assert.equal(slot('vertexShader'), minifyGLSL(Sky.SkyShader.vertexShader));
  const fragment = slot('fragmentShader');
  assert.equal(fragment, minifyGLSL(cloudSky(Sky.SkyShader.fragmentShader)));
  assert.equal(fragment.split('uniform float uCitySkyglow').length, 2);
  assert.doesNotMatch(fragment, /\b(?:fbm|cloudNoise)\b/);
  assert.equal(fragment.split('#include <tonemapping_fragment>').length, 2);
  assert.throws(() => cloudSky('void main(){}'), /cloud layer changed/);
}

// Exercise Three's actual cube allocation, including changes in quality.
const probe = new SkyProbe({});
for (const size of [128, 256, 128]) {
  probe._setSize(size);
  const target = probe._allocateTarget(), source = probe._getSourceTarget(true);
  assert.equal(target.width, size);
  assert.equal(source.width, size);
  assert.equal(source.height, size);
  const mips = target.texture.mipmaps;
  assert.deepEqual(mips.map(m => m.width), size === 128 ? [128, 64, 32, 16, 8] : [256, 128, 64, 32, 16, 8]);
  const last = mips.length - 1;
  for (let i = 0; i <= last; i++) {
    const roughness = SkyProbe.lodToRoughness(i, last);
    assert.ok(Math.abs(last * roughness * (2 - roughness) - i) < 1e-6);
  }
  target.dispose();
}
probe.dispose();
console.log('[PASS] Sky reflection mip chain, roughness coverage, quality changes');

// Observe the probe's inputs without a GPU. A wet preset change used to render
// twice, then leave dense rain clouds in both skies after the weather cleared.
const presets = JSON.parse(readFileSync('public/data/world-static.json')).todPresets;
setTodPresets(presets);
setSkyFrag(patch);
const sky = new Sky(), scene = new Scene(), samples = [];
scene.fog = new Fog();
const state = u => [u.cloudDensity.value, u.cloudCoverage.value, u.uHa.value, u.uOvc.value, u.time.value];
const clearDensity = sky.material.uniforms.cloudDensity.value;
const doc = globalThis.document, win = globalThis.window;
globalThis.document = { getElementById: () => null };
SkyProbe.prototype.fromScene = function (envScene) {
  const reflected = envScene.children.find(o => o.isSky).material;
  assert.equal(reflected.fragmentShader, sky.material.fragmentShader, 'same clouds in the sky and wet reflections');
  samples.push(state(reflected.uniforms));
  return { texture: {}, dispose() {} };
};
try {
  const env = createEnvironment({ scene, sky, camera: new PerspectiveCamera(), renderer: {}, sunDir: new Vector3(), hemi: new HemisphereLight(), sun: new DirectionalLight() });
  const shader = minifyGLSL(sky.material.fragmentShader);
  const raw = new Sky().material.fragmentShader;
  const layer = shader.split('float evolve=')[1].split('gl_FragColor')[0];
  for (const input of ['vSunDirection.y', 'cosTheta', 'Fex', 'vSunE', 'forwardLobe', 'veil', 'uOvc', 'cloudDensity', 'cloudCoverage']) {
    assert.ok(layer.includes(input), 'cloud lighting lost ' + input);
  }
  assert.match(layer, /for\(int i=0;i<4;i\+\+\)/);
  assert.equal(layer.split('noise(').length, 2, 'one sample per octave');
  assert.doesNotMatch(layer, /fbm\(|texture|sampler/, 'no duplicate stock cloud path or added texture');
  for (const wet of [1, .15, .65]) {
    env.setOvercast(wet);
    const count = samples.length;
    env.applyTod(presets.findIndex(p => p.id === 'sunset'));
    assert.equal(samples.length, count + 1, 'one bake for the wet sunset');
    const sunset = samples.at(-1);
    assert.deepEqual(sunset, state(sky.material.uniforms), 'wet sky and reflection agree');
    assert.ok(sunset[2] > 0, 'sunset haze');
    env.setOvercast(wet);
    assert.equal(samples.length, count + 1, 'steady weather does not rebake the sky');
    env.setOvercast(0);
    const clear = state(sky.material.uniforms);
    assert.equal(samples.length - count, 2, 'one bake for sunset, one for clearing');
    assert.equal(clear[0], clearDensity, 'rain density cannot leak into clear weather');
    assert.deepEqual(samples.at(-1), clear, 'reflections match the visible sky after clearing');
    assert.equal(sunset[2], clear[2], 'sunset haze also colors the reflection');
    assert.equal(sunset[3], wet);
  }
  const wind = sky.material.uniforms.time, start = wind.value, baked = samples.length;
  for (let i = 0; i < 30; i++) env.recordFrame(1 / 30);
  const oneSecond = wind.value - start;
  assert.ok(oneSecond > 0 && oneSecond < 1, 'slow cloud drift');
  for (let i = 0; i < 60; i++) env.recordFrame(1 / 60);
  assert.ok(Math.abs(wind.value - start - 2 * oneSecond) < 1e-6, 'wind does not depend on FPS');
  assert.equal(samples.length, baked, 'ordinary frames never rebake the reflection');
  env.setOvercast(.7);
  assert.deepEqual(samples.at(-1), state(sky.material.uniforms), 'new probe samples the current cloud phase');
  env.dispose();

  // Production also minifies Three's source before the sky patch is applied at runtime.
  sky.material.fragmentShader = minifyGLSL(raw);
  globalThis.window = { devicePixelRatio:2 };
  const renderer = { shadowMap: {}, setPixelRatio(r) { this.ratio=r; } };
  const built = createEnvironment({ scene, sky, renderer, sunDir: new Vector3(), hemi: new HemisphereLight(), sun: new DirectionalLight() });
  assert.equal(minifyGLSL(sky.material.fragmentShader), shader, 'source and minified Three both get the daylight path');
  for (const [level,cap] of [['med',1.15],['high',1.5],['low',.85]]) {
    assert.equal(built.setQuality(level),level);
    assert.equal(built.quality,level);
    assert.equal(renderer.ratio,cap);
    assert.equal(renderer.shadowMap.enabled,level!=='low');
  }
  built.dispose();

  // A phone can revoke WebGL before the first reflection exists, or partway
  // through rendering the cube. An incomplete target cannot light a new frame.
  for (const mode of ['before', 'throw', 'return', 'after', 'dispose']) {
    const canvas = new EventTarget(), world = new Scene(), placeholder = world.environment = {};
    world.fog = new Fog();
    let lost = mode === 'before', failed = false, attempts = 0;
    const gl = { isContextLost: () => lost };
    const gpu = {
      domElement: canvas, isWebGLRenderer: true, getContext: () => gl,
      xr: { enabled: true }, autoClear: false, resetState() { this.target = null; },
      setPixelRatio() {}, shadowMap: { enabled: true },
    };
    const writes = [], generators = new Set();
    const lose = () => { lost = true; canvas.dispatchEvent(new Event('webglcontextlost')); };
    const restore = () => { lost = false; canvas.dispatchEvent(new Event('webglcontextrestored')); };
    SkyProbe.prototype.fromScene = function (dome) {
      assert(!lost, 'no shader allocation on a lost context');
      generators.add(this);
      if (attempts++ === 0 && (mode === 'throw' || mode === 'return')) {
        lost = true; // The event can be delivered later than the exception.
        if (mode === 'throw') {
          gpu.xr.enabled = false;
          gpu.autoClear = true;
          gpu.target = {};
          dome.background = {};
          throw new TypeError('shaderSource requires a WebGLShader');
        }
      } else {
        assert.equal(dome.background, null);
        assert.equal(gpu.xr.enabled, true);
        assert.equal(gpu.autoClear, false);
        assert(!gpu.target);
      }
      if (failed) throw new Error('unrelated sky error');
      const target = { texture: {}, freed: 0, dispose() { assert.equal(++this.freed, 1); } };
      writes.push(target);
      return target;
    };
    const cycle = createEnvironment({ scene: world, sky: new Sky(), renderer: gpu, sunDir: new Vector3(), hemi: new HemisphereLight(), sun: new DirectionalLight() });
    if (mode === 'before') assert.equal(attempts, 0);
    if (lost) assert.equal(world.environment, placeholder);
    lose();
    cycle.setQuality('low', false, true);
    gpu.shadowMap = { enabled: false }; // Three replaces this object during restoration.
    const wait = cycle.waitForSky();
    assert(wait instanceof Promise);
    const before = attempts;
    cycle.setOvercast(.8);
    assert.equal(attempts, before);
    if (mode === 'dispose') cycle.dispose();
    restore();
    await wait;
    assert.equal(attempts, before + (mode === 'dispose' ? 0 : 1));
    if (mode !== 'dispose') {
      assert.equal(gpu.shadowMap.never, true);
      assert.equal(world.environment, writes.at(-1).texture);
      assert.equal(generators.size, before + 1);
      lose(); restore();
      assert.equal(attempts, before + 2);
      assert.equal(world.environment, writes.at(-1).texture);
      if (mode === 'before' || mode === 'after') {
        // Restore can come while the tile workers still own the boot promise.
        // A failed sky rebuild must reach both early and late subscribers.
        lose();
        const first = mode === 'before' ? cycle.waitForSky() : null;
        failed = true;
        const warn = console.warn, messages = [];
        try {
          console.warn = (what, e) => messages.push([what, e?.message]);
          restore();
        } finally { console.warn = warn; }
        assert.deepEqual(messages, [['Sky reflection recovery failed', 'unrelated sky error']]);
        if (first) await assert.rejects(first, /unrelated sky error/);
        await assert.rejects(async () => cycle.waitForSky(), /unrelated sky error/);
        failed = false;
        cycle.setOvercast(0);
        await cycle.waitForSky();
        assert.equal(world.environment, writes.at(-1).texture);
      } else {
        failed = true;
        assert.throws(() => cycle.setOvercast(0), /unrelated sky error/);
      }
      cycle.dispose();
    }
    assert(writes.every(t => t.freed === 1));
    const n = attempts;
    lose(); restore();
    assert.equal(attempts, n, 'a closed sky never rebuilds');
  }
} finally {
  delete SkyProbe.prototype.fromScene;
  if (win) globalThis.window=win; else delete globalThis.window;
  if (doc) globalThis.document = doc; else delete globalThis.document;
}
console.log('[PASS] Sky reflection at startup, context recovery and weather changes');
