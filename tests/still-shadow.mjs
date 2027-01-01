// The kept sun shadow: what stands still is drawn once, what moves in every frame, and no caster is ever lost.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStillShadow, holds } from '../public/app-ext/still-shadow.js';

import { placeSun, shadowSpan } from '../src/sun-shadow.js';
import { StillCasters } from '../src/webgpu/cull/still-casters.js';
import { SunCascades } from '../src/webgpu/light/sun-cascades.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
assert.ok(holds(V(10, 0, 0), V(0, 0, 0), 140)); assert.ok(!holds(V(13, 0, 0), V(0, 0, 0), 140));
assert.ok(!holds(V(3, 0, 0), V(0, 0, 0), 26), 'a small box moves on sooner');

const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(), far = new THREE.DirectionalLight();
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 10, far: 900 });
const mesh = (name, parent = scene) => { const m = new THREE.Mesh(new THREE.BufferGeometry()); m.name = name; m.castShadow = true; parent.add(m); return m; };
const marks = new THREE.Group(); marks.userData.farShadow = 1; scene.add(sun, sun.target, marks);
const tower = mesh('tower', marks), boxes = mesh('street-boxes'), tree = mesh('street-tree-zelk-close'), walker = mesh('npc-near-own'), cyclists = mesh('seoul-cyclists-levels'), unknown = mesh('something-new');

let drawn = [], copies = 0, reads = [];
const gl = { DEPTH_BUFFER_BIT: 256, NEAREST: 1, READ_FRAMEBUFFER: 2, bindFramebuffer: (t, f) => reads.push(f), blitFramebuffer() { assert.notEqual(reads.at(-1), 'sun'); copies++; } };
const ids = new Map(), names = ['sun', 'far', 'kept'];
// The order of three's own pass: clear, ask for the viewport, draw, lower the flag.
const pass = (light, kept) => {
  light.shadow.map && light.shadow.getViewport(0);
  const list = []; scene.traverseVisible(o => { if (o.isMesh && o.castShadow && o.layers.test(kept ? light.shadow.camera.layers : sun.layers)) list.push(o.name); });
  drawn.push([kept ? 'kept' : 'sun', list]); light.shadow.needsUpdate = false;
};
const renderer = { getContext: () => gl, domElement: {}, state: { buffers: { depth: { getReversed: () => false } } }, initRenderTarget(t) { ids.set(t, names.shift() || 'more'); },
  properties: { get: t => ({ __webglFramebuffer: ids.get(t) }) }, shadowMap: { enabled: true, render: ([l]) => pass(l, true) } };
const still = createStillShadow({ THREE, scene, sun, far: far.shadow, renderer });
let now = 1e5, x = 0, tiles = 0;
const dir = V(.5, .6, .4).normalize();
const frame = (dt = 16) => {
  now += dt; drawn = []; const t = performance.now; performance.now = () => now;
  sun.target.position.set(x, 20, 0); sun.position.copy(sun.target.position).addScaledVector(dir, 740);
  still.update(tiles, now); pass(sun); performance.now = t;
  assert.ok([tower, boxes, tree, walker, cyclists, unknown].every(o => o.castShadow), 'every caster has its flag back after the pass');
  return drawn;
};
const all = 6, moving = [tree, walker, cyclists, unknown].map(o => o.name), standing = [tower, boxes].map(o => o.name);
assert.equal(frame()[0][1].length, all, 'the first frames draw everything');
assert.equal(sun.shadow.map.texture.format, THREE.RedFormat); assert.equal(sun.shadow.map.depthTexture.format, THREE.DepthFormat); assert.equal(sun.shadow.map.depthTexture.type, THREE.UnsignedIntType);
assert.equal(sun.shadow.map.depthTexture.compareFunction, THREE.LessEqualCompare);
assert.equal(frame()[0][1].length, all);
let f = frame();
assert.deepEqual(f, [['kept', standing], ['sun', moving]], 'then the still ones are kept');
f = frame(); assert.deepEqual(f, [['sun', moving]], 'and only the rest is drawn'); assert.equal(copies, 2);
x = 8; frame(); assert.equal(sun.target.position.x, 0, 'the box waits for the view'); assert.ok(Math.abs(sun.position.distanceTo(sun.target.position) - 740) < 1e-6);
x = 14; f = frame(); assert.equal(sun.target.position.x, 14); assert.deepEqual(f.map(d => d[1].length), [all], 'a moving box draws all directly');
for (let i = 0; i < 5; i++) { x += 14; assert.equal(frame().length, 1, 'no kept map while it moves in every frame'); }
frame(); frame(); assert.equal(frame().length, 1);
// A change of a still thing brings a new kept map, but not in every frame.
boxes.visible = false; assert.deepEqual(frame(200), [['kept', ['tower']], ['sun', moving]]);
boxes.visible = true;
f = frame(16);
assert.deepEqual(f, [['sun', [boxes.name, ...moving]]], 'visible again before the refresh');
frame(200);
const extra = mesh('crossing-bollards'); f = frame(); assert.ok(f.at(-1)[1].includes(extra.name), 'a new caster draws itself at once');
// The next tile arrives before the 150 ms redraw. Joining the list is not
// proof this object is already in the depth buffer. Keep it live until then.
tiles++;
for (let i = 0; i < 8; i++) {
  f = frame(16);
  assert.equal(f.length, 1, 'adding a prop does not force the map to refill');
  assert.ok(f[0][1].includes(extra.name), 'no missing shadow during handoff');
}
frame(16); f = frame(); assert.ok(!f.at(-1)[1].includes(extra.name), 'and is kept once it was found');
// Keep the same casters without allocating another list at every poll.
const unchanged = still.list;
frame(600);
assert.equal(still.list, unchanged);
// Reuse the ship and the fixed street silhouettes on both renderers.
// Leaving the beach drops it from both lists, including its reserved layer.
for (const name of ['coast-jangsa','bus-stops-shadow','speed-signs-shadow']) {
  const light = mesh(name), casters = new StillCasters();
  casters.update(scene);
  const stamp = casters.stamp;
  assert.ok(casters.has(light, stamp));
  tiles++;
  assert.deepEqual(frame(200)[0], ['kept', [...standing, extra.name, name]]);
  for (let i = 0; i < 24; i++) {
    assert.deepEqual(frame(), [['sun', moving]]);
    casters.update(scene);
    assert.equal(casters.stamp, stamp);
    assert.ok(casters.has(light, stamp) && light.castShadow);
  }
  light.removeFromParent();
  tiles++;
  casters.update(scene);
  assert.ok(casters.stamp > stamp && !casters.has(light, stamp));
  assert.deepEqual(frame(200)[0], ['kept', [...standing, extra.name]]);
  assert.equal(light.layers.mask, 1);
}
// Turning or growing in place counts too.
tower.rotation.y = 1; tower.updateMatrixWorld(); assert.deepEqual(frame(200)[0], ['kept', [...standing, extra.name]], 'a thing that turned where it stands is drawn again');
tower.scale.y = 2; tower.updateMatrixWorld(); assert.equal(frame(200).length, 2); assert.equal(frame(200).length, 1, 'once');
// What keeps changing goes back to being drawn live.
for (let i = 0; i < 12; i++) { boxes.position.x++; boxes.updateMatrixWorld(); frame(600); }
f = frame(); assert.ok(f.at(-1)[1].includes(boxes.name)); assert.ok(!f.at(-1)[1].includes(tower.name));
for (let i = 0; i < 12; i++) { tower.rotation.y += .02; tower.updateMatrixWorld(); frame(600); }
assert.ok(frame().at(-1)[1].includes(tower.name), 'a carousel is drawn live');
for (let i = 0; i < 25; i++) frame(500);
assert.ok(!frame().at(-1)[1].includes(tower.name) && !frame().at(-1)[1].includes(boxes.name), 'what came to rest is kept again (the shared boxes change often while a street loads)');
// The middle and low presets both use a 1024 map. Turning the sun's shadow
// off and on in the same place must restart the copy, even if no tile moved.
{
  const old = still.count;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.map = null;
  frame(200); frame(); frame();
  assert.equal(still.count, old + 1);
  for (const pause of [16, 700]) {
    const before = still.count;
    sun.castShadow = false;
    still.update(tiles, now += pause);
    assert.equal(still.list.length, 0);
    assert.equal(tower.layers.mask, 1);
    sun.castShadow = true;
    frame(); frame(); frame();
    assert.equal(still.count, before + 1, 'resume with the same size without redrawing buildings forever');
    assert.deepEqual(frame(), [['sun', moving]]);
  }
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.map = null;
  frame(200); frame(); frame();
}
still.enabled = false; f = frame(); assert.equal(f.length, 1); assert.equal(f[0][1].length, all + 1);
// A phone asks for 16 bit depth: the map made before (24 bits) is made anew, since the copy needs the same kind on both sides.
still.bits = 16; frame(); assert.equal(sun.shadow.map.depthTexture.type, THREE.UnsignedShortType); assert.equal(sun.shadow.map.texture.format, THREE.RedFormat);
still.bits = 24; frame(); assert.equal(sun.shadow.map.depthTexture.type, THREE.UnsignedIntType);
still.enabled = true; sun.castShadow = false; frame(); assert.equal(still.rest, 0);
assert.equal(createStillShadow({ THREE, scene, sun, renderer: { domElement: {} } }), null, 'other renderers keep their own way');
// Two staggered cascades can contain different revisions of the same street.
{
  const road = new THREE.Scene(), statics = new StillCasters();
  const sign = mesh('street-boxes', road);
  statics.update(road);
  const first = statics.stamp, post = mesh('crossing-bollards', road);
  statics.update(road);
  assert.ok(statics.has(sign, first) && !statics.has(post, first));
  const next = statics.stamp;
  assert.ok(statics.has(post, next));
  sign.visible = false; statics.update(road);
  sign.visible = true; statics.update(road);
  assert.ok(!statics.has(sign, next) && statics.has(post, next));
  const cluster = mesh('clusters houses', road);
  let revision = 1;
  road.onShadowView = { revision: () => revision };
  statics.update(road);
  const city = statics.stamp;
  assert.ok(statics.has(cluster, city) && statics.cityStamp <= city);
  revision++; statics.update(road);
  assert.ok(!statics.has(cluster, city) && statics.cityStamp > city);
  const last = statics.stamp; statics.update(road);
  assert.equal(statics.stamp, last, 'unchanged depth can be reused');
}

// A turn above the railway must not move the shadow grid. Include an orbit,
// both sides of a vertical view and crossing 25 m in the same height tier.
{
  let half = shadowSpan(12);
  for (const h of [15, 13, 16, 14]) assert.equal(half = shadowSpan(h, half), 140);
  for (const h of [19, 15, 13, 17]) assert.equal(half = shadowSpan(h, half), 180);
  assert.equal(shadowSpan(10, half), 140);
  assert.equal(shadowSpan(34, 26), 180);
  assert.equal(shadowSpan(0, 69), 140);
  for (let h = 0; h < 900; h++) half = shadowSpan(h, half);
  assert.equal(half, 760);
  assert.equal(shadowSpan(0, half), 140);

  const light = new THREE.DirectionalLight(), from = V(.013, .487, .873).normalize();
  light.shadow.mapSize.set(1024, 1024);
  const view = new THREE.PerspectiveCamera(), c = new SunCascades(light);
  c.view = view;
  const low = c.scaleAt(26);
  for (const h of [29, 28, 30, 27]) assert.equal(c.scaleAt(h), low);
  const high = c.scaleAt(35);
  assert.ok(high > low);
  for (const h of [28, 30, 27, 32]) assert.equal(c.scaleAt(h), high);
  assert.equal(c.scaleAt(24), low);
  const ground = V(-671, 13.87, 3623);
  const place = h => placeSun(light, from, ground.x, ground.y + h, ground.z, ground.y, h, shadowSpan(h, 180), true);
  place(34);
  const first = light.target.position.clone();
  for (const b of c.boxes) c.aim(b, [18, 80, 330, 1100][b.index]);
  for (let i = 0; i <= 360; i += 2) {
    const h = 25 + 10 * Math.cos(i), yaw = i * Math.PI / 180;
    view.position.copy(ground).add(V(7 * Math.sin(yaw), h, 7 * Math.cos(yaw)));
    view.rotation.set(Math.PI / 2 + .001 * Math.sin(i), yaw, 0);
    view.updateMatrixWorld();
    place(h);
    assert.ok(first.equals(light.target.position));
    assert.equal(light.userData.shadowAltitude, h);
    for (const b of c.boxes) assert.ok(c.stays(b, b.half), 'the orbit did not invalidate a cascade');
  }
  ground.x += 35; place(34);
  assert.ok(!c.stays(c.boxes[0], 18), 'travel moves the close cascade');
  assert.ok(c.stays(c.boxes[3], 1100), 'the outer one can wait');
  for (const [y, expected] of [[-4, -4], [5, 5], [25, 25], [25.1, 24.9], [60, 0]]) {
    placeSun(light, from, 10, y, 90, 0, Math.max(0, y), 180, false);
    assert.equal(light.userData.shadowAnchor.y, expected, 'indoor floors and high terraces');
  }
  // Both axes in the actual light camera, including a diagonal afternoon.
  for (const direction of [from, V(-.4, .4, -.7).normalize()]) {
    for (const x of [101.01, 101.1, -184299.22]) {
      placeSun(light, direction, x, 44.47, 2345.38, 15.47, 29, 180, true);
      light.updateMatrixWorld(); light.target.updateMatrixWorld();
      light.shadow.updateMatrices(light);
      const origin = V().applyMatrix4(light.shadow.camera.matrixWorldInverse);
      for (const d of [origin.x, origin.y]) {
        const t = d * 1024 / 360;
        assert.ok(Math.abs(t - Math.round(t)) < 1e-6, 'whole texels in the light plane');
      }
    }
  }
}
console.log('[PASS] still shadow: kept map, live movers, waiting box, changes, nothing lost');
