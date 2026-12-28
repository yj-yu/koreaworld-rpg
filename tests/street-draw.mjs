import assert from 'node:assert/strict';
import * as T from 'three';
import { groupStreet } from '../public/app-ext/street-draw.js';
import { createProps } from '../public/traffic-ext/tow-kit.js';

const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 16/9, .1, 500);
const web = { isWebGLRenderer: true };
let depth = 0;
scene.onBeforeRender = () => { depth++; };
scene.onAfterRender = () => { depth--; };
const before = scene.onBeforeRender, after = scene.onAfterRender;
function draw(r, inspect) {
  scene.updateMatrixWorld();
  scene.onBeforeRender(r, scene, camera);
  assert.equal(depth, 1);
  try { inspect(); } finally { scene.onAfterRender(r, scene, camera); }
  assert.equal(depth, 0);
}

// Stop, gantry, roof and tower labels are rebuilt independently as a tile
// streams in. The public mesh must still be there for the PC reader.
const material = new T.MeshBasicMaterial({ vertexColors: true });
function sign(id) {
  const parent = new T.Group(), geom = new T.PlaneGeometry(.4, .25);
  geom.translate(id*.5, 0, -12);
  for (const [key, n] of [['color', 3], ['aSgEm', 1]]) {
    geom.setAttribute(key, new T.BufferAttribute(new Float32Array(4*n).fill(.1*id), n));
  }
  const mesh = new T.Mesh(geom, material);
  mesh.name = id ? 'label' + id : 'bus-boards';
  parent.add(mesh); scene.add(parent);
  groupStreet(T, scene, mesh);
  return mesh;
}
const labels = [0,1,2,3].map(sign), all = labels.map(m => m.geometry);
const original = () => labels.forEach((m,i) => { assert.equal(m.geometry, all[i]); assert.equal(m.visible, true); });
let together;
draw(web, () => {
  together = labels[0].geometry;
  assert.deepEqual(labels.map(o => o.visible), [true, false, false, false]);
  assert.equal(together.drawRange.count, 24);
  for (const [key, a] of Object.entries(together.attributes)) {
    const flat = all.flatMap(g => Array.from(g.attributes[key].array));
    assert.deepEqual(Array.from(a.array.subarray(0, flat.length)), flat);
  }
  assert.deepEqual(Array.from(together.index.array.subarray(0,24)), all.flatMap((g,i) => Array.from(g.index.array, v => v + 4*i)));
});
original();
assert.equal(scene.getObjectByName('bus-boards').geometry, all[0]);
const version = together.attributes.position.version;
draw(web, () => assert.equal(labels[0].geometry, together));
assert.equal(together.attributes.position.version, version, 'unchanged signs uploaded again');
draw({ isWebGPURenderer:true }, original);
scene.overrideMaterial = material;
draw(web, original);
scene.overrideMaterial = null;
// A WebGL context loss can skip the end of a frame.
scene.onBeforeRender(web, scene, camera);
assert.equal(labels[0].geometry, together);
scene.onBeforeRender({ isWebGPURenderer:true }, scene, camera);
original();
assert.equal(depth, 2);
scene.onAfterRender({ isWebGPURenderer:true }, scene, camera);
scene.onAfterRender(web, scene, camera);
assert.equal(depth, 0);
labels[1].parent.visible = false;
draw(web, original);
labels[1].parent.visible = true;
labels[2].layers.set(3);
draw(web, original);
labels[2].layers.set(0);
labels[2].parent.rotation.y = .5;
draw(web, original);
labels[2].parent.rotation.y = 0;
camera.rotation.y = Math.PI;
camera.updateMatrixWorld();
draw(web, original);
camera.rotation.y = 0;
camera.updateMatrixWorld();
let freed = 0;
together.addEventListener('dispose', () => freed++);
function leave(o) {
  const parent = o.parent;
  o.removeFromParent(); o.geometry.dispose(); parent.removeFromParent();
}
leave(labels.pop());
const replacement = sign(6);
labels.push(replacement);
draw(web, () => {
  const a = labels[0].geometry.attributes.position;
  assert.equal(a.getX(12), replacement.geometry.attributes.position.getX(0));
});
for (const m of labels) leave(m);
assert.equal(freed, 1);
assert.equal(scene.onBeforeRender, before);
assert.equal(scene.onAfterRender, after);
material.dispose();

// Use real tow-kit cones, with two different origins and independent
// flashing bands, one of them hit by a passing car.
const pair = [-1,1].map(side => {
  const mat = new T.MeshStandardMaterial({ vertexColors:true, roughness:.7 });
  const q = createProps(T, scene, mat, 2), x = 120000 + side*16, z = 80000 + side*12;
  q.at(x, 2, z);
  q.put(0, x, 2, z); q.put(1, x+2, 2, z+1);
  q.step(.04, null);
  return q;
});
const originals = pair.map(q => ({ geometry:q.o.geometry, material:q.o.material }));
function verify() {
  draw(web, () => {
    const a = pair[0].o, g = a.geometry;
    assert.ok(a.visible && a.castShadow && a.receiveShadow && !pair[1].o.visible);
    assert.deepEqual(a.material.color.toArray(), [1,1,1]);
    let count = 0, v = 0;
    for (const [ix,q] of pair.entries()) {
      const src = originals[ix].geometry, coat = originals[ix].material.color.toArray();
      const t = q.o.position.clone().sub(a.position).toArray();
      for (const i of src.index.array) assert.equal(g.index.array[count++], i+v);
      for (let i = 0; i < src.attributes.position.array.length; i++) {
        const j = 3*v+i;
        assert.equal(g.attributes.position.array[j], Math.fround(src.attributes.position.array[i]+t[i%3]));
        assert.equal(g.attributes.normal.array[j], src.attributes.normal.array[i]);
        assert.equal(g.attributes.color.array[j], Math.fround(src.attributes.color.array[i]*coat[i%3]));
      }
      v += src.attributes.position.count;
    }
    assert.equal(count, g.drawRange.count);
  });
  pair.forEach(({o},i) => {
    assert.equal(o.geometry, originals[i].geometry);
    assert.equal(o.material, originals[i].material);
    assert.ok(o.visible);
  });
}
verify();
pair[0].o.material.color.setRGB(2.01,1,1);
pair[1].o.material.color.setRGB(1,1,1.63);
verify();
const hit = pair[1], pin = hit.cones[0];
hit.step(.04, {x:pin.x,z:pin.z,v:2,fx:1,fz:0,wide:.8,half:1.6});
hit.o.geometry.attributes.color.setX(36,.57);
hit.o.geometry.attributes.color.needsUpdate = true;
verify();
assert.ok(pin.tip > 0 && !pair[0].cones[0].tip);
hit.take(0); hit.take(1);
draw(web, () => {
  assert.equal(pair[0].o.geometry, originals[0].geometry);
  assert.equal(hit.o.visible,false);
});
for (const q of pair) { q.dispose(); q.o.material.dispose(); }
assert.equal(scene.children.length,0);
assert.equal(scene.onBeforeRender, before);
assert.equal(scene.onAfterRender, after);
console.log('Street lettering and patrols: uploads, transforms, two lights, impact, culling and release passed');
