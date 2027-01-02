// The far cars of every kind in one multi-draw (public/app-ext/car-draw.js): values per car, numbers per kind, shader text, and the
// way back. Run: node tests/car-draw.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCarDraw, kindNumbers, outline, pullCars } from '../public/app-ext/car-draw.js';

// Numbers of a kind stop being uniforms, in lists as well, and other uniforms of the same line stay.
{
  const sh = { uniforms: {}, vertexShader: 'uniform float uCab[6],uVSnow;uniform float uZ;attribute float aSig;uniform float uA[5];uniform vec3 uW;attribute vec4 aStreet;\nvoid main(){x=uA[2]+aSig;}',
    fragmentShader: 'uniform vec4 uLens[2];uniform vec2 uBusRows;\nvoid main() {\ny=uLens[1].x;}' };
  pullCars(sh);
  assert.ok(!/uniform float uA|uniform vec3 uW|uniform float uZ|attribute/.test(sh.vertexShader));
  assert.match(sh.vertexShader, /uniform float uVSnow;/); assert.match(sh.vertexShader, /float uCab\[6\];/);
  assert.match(sh.vertexShader, /uA\[4\]=carKind\[1\]\.x;/); assert.match(sh.vertexShader, /uW=carKind\[1\]\.yzw;/); assert.match(sh.vertexShader, /uZ=carKind\[2\]\.x;/);
  assert.match(sh.vertexShader, /uCab\[5\]=carKind\[6\]\.y;/); assert.match(sh.vertexShader, /aSig=texelFetch\(tCars.*\.w;/);
  assert.ok(sh.vertexShader.includes('vCarKind=instanceMatrix[3].w;\ninstanceMatrix[3].w=1.;'));
  assert.match(sh.fragmentShader, /uniform vec2 uBusRows;/); assert.match(sh.fragmentShader, /uLens\[1\]=carKind\[4\];/);
  const n = kindNumbers({ uA: { value: [1, 2, 3, 4, 5] }, uW: { value: [6, 7, 8] }, uZ: { value: 9 }, uLens: { value: [10, 11, 12, 13, 14, 15, 16, 17] }, uCab: { value: [18, 19, 20, 21, 22, 23] } });
  assert.deepEqual([...n], [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 0, 0, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 0]);
}

// The outline of a far car: corners close together become one, lamps stay whole, wheels and body stay apart.
{
  const g = new THREE.BoxGeometry(1.8, 1.5, 4.6, 12, 10, 30), n = g.attributes.position.count, col = new THREE.BufferAttribute(new Float32Array(n * 3).fill(.5), 3), coat = new THREE.BufferAttribute(new Int8Array(n * 4).fill(1), 4);
  const full = g.index.count / 3, few = outline(g.attributes.position, col, coat, g.index.array);
  assert.ok(few.length / 3 < full / 4 && few.length / 3 > 60, `${few.length / 3} of ${full} triangles`);
  const box = new THREE.Box3(); for (const i of few) box.expandByPoint(new THREE.Vector3().fromBufferAttribute(g.attributes.position, i));
  assert.ok(box.max.x - box.min.x > 1.5 && box.max.y - box.min.y > 1.2 && box.max.z - box.min.z > 4.2, 'as large as the car');
  for (let i = 0; i < n; i++) coat.setX(i, 3);
  assert.equal(outline(g.attributes.position, col, coat, g.index.array).length, g.index.count, 'lamps keep every triangle');
}

const frames = []; globalThis.requestAnimationFrame = f => frames.push(f);
const scene = new THREE.Scene(), root = new THREE.Group(), camera = new THREE.PerspectiveCamera(); root.name = 'seoul-ai-traffic'; scene.add(root);
const base = new THREE.MeshStandardMaterial({ vertexColors: true });
const car = (kind, corners, cap, key = 'car') => {
  const g = new THREE.BufferGeometry(), mat = base.clone();
  for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from({ length: corners * 3 }, (_, i) => k === 'normal' ? +(i % 3 === 1) : i), 3));
  g.setAttribute('aCoat', new THREE.BufferAttribute(new Int8Array(corners * 4).fill(corners), 4));
  g.setAttribute('aSig', new THREE.InstancedBufferAttribute(Float32Array.from({ length: cap }, (_, i) => 32 * i + .5), 1));
  g.setAttribute('aPool', new THREE.InstancedBufferAttribute(new Int16Array(cap * 4).fill(7), 4));
  g.setIndex([...Array(corners).keys()]);
  mat.onBeforeCompile = s => { s.uniforms.uZ = { value: corners }; }; mat.customProgramCacheKey = () => key;
  const m = new THREE.InstancedMesh(g, mat, cap); m.name = `traffic-${kind}-far`; m.count = 0; root.add(m);
  for (let i = 0; i < cap; i++) { m.setMatrixAt(i, new THREE.Matrix4().setPosition(corners, i, 0)); m.setColorAt(i, new THREE.Color(.5, i, 0)); }
  return m;
};
const a = car('sedan', 3, 128), b = car('suv', 6, 3), mixer = car('mixer', 12, 1), bus = car('blueBus', 9, 2, 'bus');
let linked = true;
const program = { program: {}, isReady: () => true }, has = { on: true };
const renderer = { properties: { get: () => ({ currentProgram: program }) }, extensions: { has: () => has.on }, compile() {}, domElement: {}, getContext: () => ({ getProgramParameter: () => linked, isContextLost: () => false }) };
const pump = () => { for (let i = 0; i < 50 && frames.length; i++) frames.shift()(); };
const start = () => { const c = createCarDraw({ THREE, scene, renderer }); c.tick(); pump(); return c; };

has.on = false; assert.equal(createCarDraw({ THREE, scene, renderer }), null, 'nothing without a multi-draw'); has.on = true;
{ const c = start(); assert.equal(c.page, null, 'not before the first car is on the road'); c.dispose(); }
a.count = 1; b.count = 2; bus.count = 1;
// A visible car can have only its GPU copy ready to draw. Its
// source can rest again between making the outlines and copying vertices.
{
  const before = globalThis.__koopRest, index = a.geometry.index, data = index.array;
  let asleep = true, reads = 0, used = 0, stalls = 0, release;
  Object.defineProperty(index, 'array', { configurable: true, get() {
    used++; if (asleep) stalls++;
    return data;
  } });
  globalThis.__koopRest = {
    type: attr => attr.array.constructor,
    whole(g, pending) {
      if (pending && g === b.geometry && reads === 2) asleep = true;
      if (!pending || g !== a.geometry || !asleep) return true;
      reads++;
      pending.push(new Promise(ok => { release = () => { asleep = false; ok(); }; }));
      return false;
    },
  };
  const c = start();
  try {
    assert.equal(stalls, 0, 'do not read the index from the card');
    assert.ok(c.busy && !c.page && a.layers.test(camera.layers));
    assert.equal(reads, 1);
    // Two files can finish far enough apart for the earlier array to rest again.
    release(); asleep = true; await new Promise(setImmediate);
    assert.equal(stalls, 0, 'recheck the copies when the last file arrives');
    assert.ok(c.busy && !c.page);
    release(); await new Promise(setImmediate);
    // If the next frame has been held up, an unused copy can already
    // be back on disk by the time the animation callback gets a turn.
    if (!used) asleep = true;
    pump();
    assert.equal(stalls, 0, 'a late frame must not make a GPU read necessary');
    assert.ok(c.busy && !c.page && b.layers.test(camera.layers));
    assert.equal(reads, 3, 'the first shape rested again while building the second');
    assert.equal(stalls, 0);
    release(); await new Promise(setImmediate);
    pump();
    assert.ok(c.page && !a.layers.test(camera.layers));
    assert.equal(stalls, 0);
    assert.deepEqual(Array.from(c.page.mesh.geometry.index.array.slice(0, data.length)), [...data]);
    c.dispose();
    asleep = true;
    const gone = start();
    assert.ok(gone.busy && !gone.page);
    const at = used;
    gone.dispose();
    release(); await new Promise(setImmediate);
    pump();
    assert.ok(!gone.busy && !gone.page && a.layers.test(camera.layers));
    assert.equal(used, at, 'a reply to a retired draw does nothing');
    asleep = true;
    const warn = console.warn;
    let count = 0, failed = false;
    globalThis.__koopRest.whole = (g, pending) => {
      if (!pending) return true;
      if (++count > 4) throw new Error('unbounded retry');
      pending.push(Promise.resolve());
      return false;
    };
    console.warn = (name, e) => { failed = name === 'far cars' && e?.message === 'car shape unavailable'; };
    const stale = start();
    try {
      await new Promise(setImmediate); pump();
      assert.ok(failed && !stale.busy && !stale.page && a.layers.test(camera.layers));
      assert.equal(used, at);
    } finally { console.warn = warn; stale.dispose(); }
  } finally {
    c.dispose();
    Object.defineProperty(index, 'array', { configurable: true, writable: true, value: data });
    globalThis.__koopRest = before;
  }
}

// A failed handoff leaves the separate draws usable.
{
  const fail = () => { throw new Error('vehicle upload'); }, warn = console.warn;
  let failed = false;
  root.addEventListener('childadded', fail);
  console.warn = (name, e) => { failed = name === 'far cars' && e?.message === 'vehicle upload'; };
  const c = start();
  try {
    assert.ok(failed && !c.busy && !c.page, 'discard a batch that cannot be attached');
    assert.ok(a.layers.test(camera.layers) && b.layers.test(camera.layers));
  } finally { console.warn = warn; root.removeEventListener('childadded', fail); c.dispose(); }
}

// While the frame queue is busy, keep the original vehicles on screen.
{
  const before = globalThis.__game, original = program.isReady;
  let release = false, checks = 0;
  globalThis.__game = { renderer, zeroHitch: { programReady(p) { assert.equal(p, program); checks++; return release; } } };
  program.isReady = () => assert.fail('bypassed the frame budget');
  globalThis.__game.zeroHitch.linkStatus = key => { assert.equal(key, program.program); return true; };
  linked = false; // a second GL query would reject the batch
  try {
    const c = start();
    assert.ok(checks && !c.page && a.layers.test(camera.layers));
    release = true; pump();
    assert.ok(c.page && !a.layers.test(camera.layers));
    c.dispose();
  } finally { linked = true; globalThis.__game = before; program.isReady = original; }
}
const cars = start(), { mesh, meshes, data } = cars.page;
assert.deepEqual(meshes, [a, b], 'the buses have a shader of their own and stay');
assert.equal(a.layers.test(camera.layers), false); assert.equal(bus.layers.test(camera.layers), true);
mesh.onBeforeRender();
assert.equal(mesh._multiDrawCount, 3);
assert.deepEqual([...mesh._multiDrawStarts].slice(0, 3), [0, 24, 24], 'byte offsets, each shape followed by its three outlines'); assert.deepEqual([...mesh._multiDrawCounts].slice(0, 3), [3, 6, 6]);
const row = i => [...data.subarray(i * 28, i * 28 + 28)];
assert.equal(cars.page.rows.image.width, 64 * 7);
assert.equal(row(0)[15], 0);
assert.equal(a.instanceMatrix.array[15], 1, 'source matrix stays affine');
assert.deepEqual(row(2).slice(12), [6, 1, 0, 1, .5, 1, 0, 32.5, 7, 7, 7, 7, 0, 0, 0, 1], 'place, kind, colour, signal, lamp light, no street sides');
assert.equal(cars.page.table.image.data[28 + 8], 6, 'the number of the second kind');
assert.deepEqual([...mesh.geometry.index.array], [...Array(4).fill([0, 1, 2]).flat(), ...Array(4).fill([3, 4, 5, 6, 7, 8]).flat()]);
assert.deepEqual([...mesh.geometry.attributes.normal.array.slice(0, 4)], [0, 32767, 0, 0]);
// The smaller a car stands in the picture, the simpler its outline; back at the full shape when the camera comes near.
{
  const eye = new THREE.PerspectiveCamera(60, 1.6, .1, 3000), view = { domElement: { height: 720 } }; mesh.geometry.computeBoundingBox?.();
  globalThis.__koopViewCull ??= { enabled: false };
  eye.position.z = 5000; eye.updateMatrixWorld(); mesh.onBeforeRender(view, scene, eye); assert.deepEqual([...mesh._multiDrawStarts].slice(0, 3), [6, 36, 36]);
  const high = cars.page.pieces[0][2], at = px => { eye.position.set(data[12], 0, data[14] + 720 / 2 / Math.tan(Math.PI / 6) * (high[4] - high[1]) / px); eye.updateMatrixWorld(); mesh.onBeforeRender(view, scene, eye); return mesh._multiDrawStarts[0]; };
  assert.deepEqual([5.5, 6.5, 11.5, 12.5, 17.5, 18.5].map(at), [6, 12, 12, 18, 18, 0], 'three outlines under 6, 12 and 18 pixels');
  eye.position.set(0, 0, 5000); eye.updateMatrixWorld();
  cars.tiny = false; mesh.onBeforeRender(view, scene, eye); assert.deepEqual([...mesh._multiDrawStarts].slice(0, 3), [0, 24, 24]); cars.tiny = true;
  eye.position.z = 20; eye.updateMatrixWorld(); mesh.onBeforeRender(view, scene, eye); assert.deepEqual([...mesh._multiDrawStarts].slice(0, 3), [0, 24, 24]);
}
// Repack across row boundaries without consuming any pending ranges.
for (const n of [63, 64, 65, 128, 130, 3]) {
  a.count = n - 2;
  mesh.onBeforeRender();
  const expected = [];
  for (let i = 0; i < n; i += 64) expected.push({ start: i * 28, count: Math.min(n - i, 64) * 28 });
  assert.deepEqual(cars.page.rows.updateRanges, expected);
  assert.equal(row(n - 3)[15], 0);
  assert.equal(row(n - 1)[15], 1);
  assert.equal(row(n - 1)[19], 32.5, 'the last SUV is included');
}
// Copied once for each change, however many cameras look.
const v = cars.page.rows.version; mesh.onBeforeRender(); assert.equal(cars.page.rows.version, v);
a.setMatrixAt(0, new THREE.Matrix4().setPosition(9, 0, 0)); a.instanceMatrix.needsUpdate = true; mesh.onBeforeRender();
assert.equal(cars.page.rows.version, v + 1); assert.equal(row(0)[12], 9);
// car-cabin.js adds the street sides later and may replace them.
b.geometry.setAttribute('aStreet', new THREE.InstancedBufferAttribute(new Uint8Array(12).fill(4), 4)); mesh.onBeforeRender();
assert.deepEqual(row(1).slice(24, 28), [4, 4, 4, 4]);
b.visible = false; mesh.onBeforeRender(); assert.equal(mesh._multiDrawCount, 1); b.visible = true;
cars.enabled = false; mesh.onBeforeRender(); assert.equal(mesh._multiDrawCount, 0); assert.ok(a.layers.test(camera.layers), 'switched off, each kind draws itself');
cars.enabled = true; assert.equal(a.layers.test(camera.layers), false);
// A kind that turns up later draws itself until the next page, which takes over without a gap.
assert.equal(mixer.layers.test(camera.layers), true); mixer.count = 1;
const real = performance.now; cars.tick(); pump(); assert.equal(cars.page.mesh, mesh, 'not at once'); performance.now = () => real.call(performance) + 21000;
cars.tick(); assert.equal(cars.page.mesh, mesh); pump(); performance.now = real;
assert.deepEqual(cars.page.meshes, [a, b, mixer]); assert.equal(mesh.parent, null); assert.equal(mixer.layers.test(camera.layers), false);
cars.page.mesh.onBeforeRender(); assert.equal(cars.page.mesh._multiDrawCount, 4);
cars.dispose(); assert.ok(a.layers.test(camera.layers)); assert.equal(mesh.parent, null);
linked = false; const warn = console.warn; let said = 0; console.warn = () => { said++; };
const bad = start(); console.warn = warn;
assert.ok(!bad.page && said === 1 && a.layers.test(camera.layers), 'a refused shader leaves the cars as they were'); bad.dispose();
console.log('[PASS] Far cars of all kinds in one draw');
