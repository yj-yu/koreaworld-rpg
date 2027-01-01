// The wide building shadow: shader pairing, cached redraws and devices without shadows.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { deckFaces } from '../public/app-ext/deck-shade.js';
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

// Nothing changed after the last turn. Only the actual inputs of the
// wide map should wake it, including late uploads and reused slots.
const poll = () => { now += 14000; return step(5000); };
for (let i = 0; i < 4; i++) assert.equal(poll(), false, 'a minute without a recurring shadow spike');
wall.userData.farVersion = 1;
assert.equal(poll(), true, 'late wall in an existing page');
assert.equal(poll(), false);
tower.position.z += 3; tower.updateMatrixWorld();
assert.equal(poll(), true, 'landmark put on its ground');
const nextTower = mesh(marks, false, true);
tower.removeFromParent();
assert.equal(poll(), true, 'a replacement with the same part count');
marks.visible = false; assert.equal(poll(), true);
assert.equal(poll(), false, 'invisible parts stay out');
marks.visible = true; assert.equal(poll(), true);
nextTower.geometry = new THREE.BoxGeometry();
assert.equal(poll(), true);
nextTower.geometry.attributes.position.needsUpdate = true;
assert.equal(poll(), true, 'vertices rewritten in place');
nextTower.geometry.setDrawRange(0, 12);
assert.equal(poll(), true);
nextTower.removeFromParent();
assert.equal(poll(), true, 'last landmark removed');
assert.equal(poll(), false);
shadow.map = {}; step(5000);
shadow.map = {};
assert.equal(step(5000), true, 'same size but no old depth');
step(5000);
const crowd = new THREE.Group(); crowd.userData.farShadow = 1;
for (let i = 0; i < 210; i++) mesh(crowd, false, true);
scene.add(crowd); assert.equal(poll(), true);
assert.equal(poll(), true, 'keep periodic refreshes on dense, unbatched models');
scene.remove(crowd); assert.equal(poll(), true);
assert.equal(poll(), false, 'a normal street goes quiet again');

// On WebGL, a busy close pass can reclaim the first few frames. This
// renderer asks for a new close map forever, as in very fast flight.
{
  const road = new THREE.Scene(), gl = { blitFramebuffer() {} };
  const web = {
    shadowMap: { enabled: true, render() {} }, domElement: {}, getContext: () => gl,
    state: { buffers: { depth: { getReversed: () => false } } },
    properties: { get() {} }, initRenderTarget() {},
  };
  const day = new THREE.DirectionalLight();
  day.castShadow = true; road.add(day, day.target);
  const sky = createFarShadow({ THREE, scene: road, sun: day, renderer: web, version: () => version });
  function move(x, dt = 16) {
    now += dt;
    sky.light.shadow.needsUpdate = false;
    day.target.position.x = x; day.position.copy(day.target.position).addScaledVector(dir, 500);
    return sky.update(x, 0, 0, 0, dir, now);
  }
  assert.equal(move(0), true, 'initial load cannot wait');
  assert.equal(move(81, 450), false);
  assert.equal(move(82), false);
  assert.equal(move(83), false);
  assert.equal(move(84), true, 'never more than three frames behind');
  assert.equal(move(981, 450), true, 'faraway jump cannot wait');
  const held = globalThis.__koopStill;
  held.bits = 16;
  assert.equal(move(981), true, 'the old copy was replaced');
  held.enabled = false;
  assert.equal(move(1060, 450), true, 'no wait without the copy');
}


// Only spans with measured heights cast. A straight ramp collapses,
// while a crest or a bend in either edge needs its intermediate pair.
const ramp = { pts: [[0, 0], [8, 0], [16, 0]], w: 8, ys: [4, 5, 6], bridge: true };
assert.equal(deckFaces([{ ...ramp, bridge: false }, { ...ramp, ys: [3] }]), null);
const flat = deckFaces([ramp]);
assert.equal(flat.pos.length, 12);
assert.equal(flat.idx.length, 6);
assert.ok(Math.abs(flat.pos[1] - 3.72) < .001 && flat.pos[2] === 4 && flat.pos[5] === -4);
for (const road of [{ ys: [4, 6, 6] }, { pts: [[0, 0], [8, 1], [16, 0]] }])
  assert.equal(deckFaces([{ ...ramp, ...road }]).idx.length, 12);
const pair = deckFaces([ramp, ramp]);
assert.ok(pair.idx.slice(0, 6).every(i => i < 4) && pair.idx.slice(6).every(i => i >= 4));

// Exercise the far shadow itself. Looking away, tile arrivals in
// another neighbourhood and eviction without a commit all differ.
let rows = [ramp], calls = 0;
const game = globalThis.__game;
globalThis.__game = { streamer: { roadsOfChunk(i, j) { calls++; return i === 0 && j === 0 ? rows : null; } } };
try {
  const find = () => scene.getObjectByName('viaduct-shade');
  step(5000); assert.ok(!find(), 'unvisited bridge');
  step(5);
  const proxy = find(), g = proxy.geometry;
  assert.ok(has(proxy) && proxy.layers.test(sun.shadow.camera.layers));
  assert.ok(!proxy.layers.test(new THREE.Layers()) && proxy.castShadow);
  assert.equal(g.drawRange.count, 6);
  const reads = calls, revision = proxy.userData.still.version;
  for (let i = 0; i < 24; i++) far.update(5, 20, 0, 0, dir, now += 16);
  assert.equal(calls, reads, 'no road reads between polls');
  version++; step(5);
  assert.equal(proxy.userData.still.version, revision);
  rows = [{ ...ramp, ys: [5, 6, 7] }]; version++; step(5);
  assert.equal(find().geometry, g);
  assert.equal(proxy.userData.still.version, revision + 1);
  assert.ok(g.boundingBox.min.y > 4.7);
  let disposed = 0;
  for (const o of [g, proxy.material]) o.addEventListener('dispose', () => { disposed++; });
  const previous = rows;
  rows = null; step(5);
  assert.equal(disposed, 2); assert.ok(!find(), 'evicted without a new tile');
  rows = previous; version++; step(5);
  assert.ok(find() && find() !== proxy);
  sun.castShadow = false; step(5); assert.ok(!find(), 'disabled');
  sun.castShadow = true; step(5); assert.ok(find(), 'back on');
  step(5000); assert.ok(!find(), 'left the district');
} finally { globalThis.__game = game; }
console.log('[PASS] far shadow: paired sampling, static casters only, cached redraws, off without shadows');
