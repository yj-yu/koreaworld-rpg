// The kept sun shadow: what stands still is drawn once, what moves in every frame, and no caster is ever lost.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createStillShadow, holds } from '../public/app-ext/still-shadow.js';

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
const renderer = { getContext: () => gl, domElement: new EventTarget(), state: { buffers: { depth: { getReversed: () => false } } }, initRenderTarget(t) { ids.set(t, names.shift() || 'map-' + ids.size); },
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
boxes.visible = true; frame(200);
const extra = mesh('crossing-bollards'); f = frame(); assert.ok(f.at(-1)[1].includes(extra.name), 'a new caster draws itself at once');
tiles++; frame(200); f = frame(); assert.ok(!f.at(-1)[1].includes(extra.name), 'and is kept once it was found');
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
still.enabled = false; f = frame(); assert.equal(f.length, 1); assert.equal(f[0][1].length, all + 1);
// A phone asks for 16 bit depth: the map made before (24 bits) is made anew, since the copy needs the same kind on both sides.
still.bits = 16; frame(); assert.equal(sun.shadow.map.depthTexture.type, THREE.UnsignedShortType); assert.equal(sun.shadow.map.texture.format, THREE.RedFormat);
still.bits = 24; frame(); assert.equal(sun.shadow.map.depthTexture.type, THREE.UnsignedIntType);
still.enabled = true;
frame(); frame(); frame(200);
const prior = renderer.properties, oldCopies = copies;
renderer.properties = { get: () => ({ __webglFramebuffer:'same' }) };
renderer.domElement.dispatchEvent(new Event('webglcontextrestored'));
frame(); f = frame(200);
assert.equal(copies, oldCopies, 'do not blit a buffer into itself');
assert.equal(f.at(-1)[1].length, all + 1, 'unavailable buffers keep all casters');
renderer.properties = { get: () => ({}) };
frame(200);
assert.equal(copies, oldCopies, 'a missing buffer never hides the building');
renderer.properties = prior;
frame(200); assert.equal(copies, oldCopies + 1, 'resume using the new property store');
sun.castShadow = false; frame(); assert.equal(still.rest, 0);
assert.equal(createStillShadow({ THREE, scene, sun, renderer: { domElement: {} } }), null, 'other renderers keep their own way');
console.log('[PASS] still shadow: kept map, live movers, waiting box, changes, nothing lost');
