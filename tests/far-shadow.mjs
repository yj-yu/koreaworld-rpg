// The wide building shadow: shader pairing, cached redraws and devices without shadows.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFarShadow, patchChunks, reach } from '../public/app-ext/far-shadow.js';

const squeeze = s => s.replace(/[ \t]+/g, ' ').replace(/ ?([=+*?:,;(){}<>&-]) ?/g, '$1');
const { lights_fragment_begin, shadowmap_pars_fragment } = THREE.ShaderChunk;
// The build minifies three's shader text before the module sees it.
for (const pack of [s => s, squeeze]) {
  const chunk = { lights_fragment_begin: pack(lights_fragment_begin), shadowmap_pars_fragment: pack(shadowmap_pars_fragment) };
  assert.ok(patchChunks(chunk), 'the directional loop was found');
  const once = { ...chunk };
  assert.ok(patchChunks(chunk));
  assert.deepEqual(chunk, once, 'patching twice changes nothing');
  assert.equal(chunk.lights_fragment_begin.match(/sunShade\(/g).length, 1);
  const count = (s, re) => (s.match(re) || []).length;
  for (const re of [/RE_Direct\s*\(/g, /getShadow\s*\(/g, /unroll_loop_start/g, /unroll_loop_end/g]) {
    assert.equal(count(chunk.lights_fragment_begin, re), count(lights_fragment_begin, re), String(re));
  }
  // Materials read the sun from directLight after the loop (the car lacquer), so the black light may not fill it in.
  assert.match(chunk.lights_fragment_begin, /UNROLLED_LOOP_INDEX > 0\nif \(any\(greaterThan\(directionalLight\.color[^\n]*\n#else\n\{\n#endif\s*getDirectionalLightInfo/, 'the test comes before the light is read');
  const balance = s => count(s, /\{/g) - count(s, /\}/g);
  // The two #if branches each open the brace that the loop body closes once.
  assert.equal(balance(chunk.lights_fragment_begin), 1);
}
assert.equal(patchChunks({ lights_fragment_begin: 'void', shadowmap_pars_fragment: '' }), false, 'unknown text is left alone');

const scene = new THREE.Scene(), sun = new THREE.DirectionalLight();
sun.castShadow = true;
sun.shadow.intensity = .7;
const city = new THREE.Group(), marks = new THREE.Group();
const mesh = (parent, batched, cast) => { const m = new THREE.Mesh(); m.isBatchedMesh = batched; m.castShadow = cast; parent.add(m); return m; };
const wall = mesh(city, true, true), bus = mesh(city, false, true);
marks.userData.farShadow = true;
const tower = mesh(marks, false, true), glow = mesh(marks, false, false);
scene.add(sun, city, marks);
const renderer = { shadowMap: { enabled: true }, domElement: {} };
let version = 0;
const far = createFarShadow({ THREE, scene, sun, renderer, version: () => version });
const dir = new THREE.Vector3(.5, .6, .4).normalize(), { shadow } = far.light;
// The shade of the clouds is new in every picture. On WebGPU a light with such a map had every object written again.
assert.ok(far.clouds, 'clouds shade the ground on WebGL');
const gpuScene = new THREE.Scene(), onGpu = createFarShadow({ THREE, scene: gpuScene, sun, renderer: { ...renderer, isWebGPURenderer: true }, version: () => 0 });
assert.ok(onGpu.clouds && gpuScene.userData.cloudShade === onGpu.clouds && !onGpu.clouds.light.isLight, 'clouds shade the ground on WebGPU, and no light carries their map');
assert.equal(scene.userData.cloudShade, undefined);
assert.equal(onGpu.update(0, 20, 0, 0, dir, 1e5), true, 'and the wide shadow goes on without it');
assert.equal(scene.children.find(o => o.isDirectionalLight), sun, 'other modules still find the real sun first');
assert.equal(far.light.intensity * far.light.color.r, 0, 'the second light adds no light');
let now = 1e5;
const step = (x, d = dir) => { now += 1000; shadow.needsUpdate = false; return far.update(x, 20, 0, 0, d, now); };
assert.equal(step(0), true);
assert.equal(shadow.intensity, .7);
const has = o => o.layers.test(shadow.camera.layers);
assert.deepEqual([wall, bus, tower, glow].map(has), [true, false, true, false], 'only standing structures are cached');
assert.equal(step(20), false, 'a short walk keeps the map');
assert.equal(step(120), true, 'a longer one moves it');
version++;
assert.equal(step(120), false); assert.equal(step(120), true, 'new tiles redraw it');
assert.equal(step(120, new THREE.Vector3(.52, .6, .4).normalize()), true, 'the sun moved');
// The centre stays on the texel grid of the light, so edges do not crawl.
const texel = 2 * reach(0) / shadow.mapSize.x, right = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
step(500); const a = far.light.target.position.dot(right); step(813.3); const b = far.light.target.position.dot(right);
assert.ok(Math.abs((b - a) / texel - Math.round((b - a) / texel)) < 1e-6);
// From the air the avenue is seen for more than a kilometre. A line where all shade stops crossed it at 800 m.
assert.ok(reach(230) * .72 >= 1000, 'full shade reaches a kilometre from the air');
let span = reach(97);
for (const h of [99, 101, 98, 102, 103]) assert.equal(span = reach(h, span), 768, 'climbing over a bump');
for (const h of [106, 100, 99, 101, 97]) assert.equal(span = reach(h, span), 1400, 'hovering at the far boundary');
assert.equal(reach(95, span), 768);
sun.castShadow = false;
assert.equal(far.light.visible, false, 'no second light where shadows are off');
assert.equal(step(5000), false);
sun.castShadow = true;
assert.equal(step(5000), true, 'redrawn when shadows return');
console.log('[PASS] far shadow: paired sampling, static casters only, cached redraws, off without shadows');
