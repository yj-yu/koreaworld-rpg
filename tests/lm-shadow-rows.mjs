// node tests/lm-shadow-rows.mjs
// The landmark shadow batch keeps its parts in place on the graphics card (public/app-ext/lm-shadow-rows.js). Whatever comes and goes, the
// triangles it draws have to be those of the parts that stand there, and only what is new may be written.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPlaces, createRow } from '../public/app-ext/lm-shadow-rows.js';
import { createBake, createClock, straight } from '../public/app-ext/lm-shadow-bake.js';
import { createLmShadow } from '../public/app-ext/lm-shadow.js';

const pass = what => console.log('[PASS] ' + what);
let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, upto = n => Math.floor(rnd() * n);

// Places: no two runs ever share one, gaps join again, and an empty row is one gap.
{
  const places = createPlaces(), held = [];
  places.grow(5000);
  for (let step = 0; step < 6000; step++) {
    if (held.length && (rnd() < .48 || held.length > 60)) { const [h] = held.splice(upto(held.length), 1); places.give(h.at, h.n); continue; }
    const n = 1 + upto(300);
    let at = places.take(n);
    if (at < 0) {
      assert.ok(!places.free.some(f => f.n >= n), 'a gap that fits was passed over');
      const need = places.need(n);
      places.grow(need); at = places.take(n);
      assert.ok(at >= 0, 'need() names a length that is enough');
      assert.equal(places.size, need);
    }
    assert.ok(at + n <= places.size);
    for (const h of held) assert.ok(at + n <= h.at || h.at + h.n <= at, 'two parts in one place');
    held.push({ at, n });
    assert.equal(places.used, held.reduce((s, h) => s + h.n, 0));
    for (let i = 1; i < places.free.length; i++) assert.ok(places.free[i - 1].at + places.free[i - 1].n < places.free[i].at, 'gaps side by side must join');
  }
  for (const h of held) places.give(h.at, h.n);
  assert.deepEqual(places.free, [{ at: 0, n: places.size }]);
  assert.equal(places.used, 0);
}
pass('places on the card are never shared and join again when they are left');

// A graphics card that holds bytes, and is as strict as WebGL about what a buffer is for
function card() {
  const names = { ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, COPY_WRITE_BUFFER: 3, COPY_READ_BUFFER: 4 }, bound = [null, null, null, null, null];
  const gl = {
    ...names, ARRAY_BUFFER_BINDING: 1, ELEMENT_ARRAY_BUFFER_BINDING: 2, COPY_WRITE_BUFFER_BINDING: 3, COPY_READ_BUFFER_BINDING: 4, FLOAT: 5126, UNSIGNED_INT: 5125, STATIC_DRAW: 35044,
    live: new Set(), sent: 0, most: 0, copied: 0, gone: false, none: false, bound,
    canvas: Object.assign(new EventTarget(), { width: 1 }),
    isContextLost: () => gl.gone,
    getParameter: k => bound[k],
    createBuffer() { if (gl.none) return null; const b = { bytes: new Uint8Array(0), index: null }; gl.live.add(b); return b; },
    deleteBuffer(b) { if (!gl.gone) assert.ok(gl.live.delete(b), 'a buffer deleted twice'); },
    bindBuffer(k, b) {
      if (b) { assert.ok(gl.live.has(b), 'a deleted buffer is bound'); if (k < 3) { b.index ??= k === 2; assert.equal(b.index, k === 2, 'a buffer of indices stays one'); } }
      bound[k] = b;
    },
    bufferData(k, size) { assert.equal(typeof size, 'number'); bound[k].bytes = new Uint8Array(size); },
    bufferSubData(k, off, data, from, count) {
      const part = new Uint8Array(data.buffer, data.byteOffset + from * 4, count * 4);
      assert.ok(part.length <= 1048576 && off + part.length <= bound[k].bytes.length, 'a write past the end, or too much in one go');
      bound[k].bytes.set(part, off); gl.sent += part.length;
    },
    copyBufferSubData(a, b, from, to, n) { assert.equal(bound[a].index, bound[b].index); bound[b].bytes.set(bound[a].bytes.subarray(from, from + n), to); gl.copied += n; },
  };
  return gl;
}

{
  const gl = card(), row = createRow(gl, gl.ARRAY_BUFFER, 3, gl.FLOAT), mine = {};
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); mine.a = gl.bound[1];
  const one = Float32Array.from({ length: 3 * 100000 }, (_, i) => i), two = one.map(x => -x);
  const run = (at, data) => { let n = 0; for (const b of row.write(at, data)) { assert.ok(b <= 1048576); n++; assert.equal(gl.bound[1], mine.a, 'the bindings of the renderer are given back'); } return n; };
  const a = row.take(100000); assert.equal(run(a, one), 2);
  const first = row.attribute, b = row.take(100000); run(b, two);
  assert.notEqual(row.attribute, first, 'a longer buffer is another attribute, or old vertex arrays would go on with the deleted one');
  assert.equal(gl.live.size, 2, 'the shorter buffer is freed');
  const all = new Float32Array(row.attribute.buffer.bytes.buffer);
  assert.deepEqual(all.slice(3 * a, 3 * a + one.length), one); assert.deepEqual(all.slice(3 * b, 3 * b + two.length), two);
  gl.none = true; assert.equal(row.take(10 ** 7), -1, 'no room is an answer, not an error'); gl.none = false;
  const cut = row.write(a, two); cut.next(); row.dispose(); assert.ok(cut.next().done, 'a write stops when its buffer goes');
  assert.equal(gl.live.size, 1);
}
pass('a row grows with a copy on the card, a megabyte a slice, and leaves the renderer as it was');

// A part made ready straight from its array has the numbers three gives for it.
{
  const bake = createBake(THREE), late = { start() {}, late: () => true }, turn = new THREE.Matrix4().makeRotationY(.4).setPosition(9, -2, 5), v = new THREE.Vector3();
  const row = new THREE.SphereGeometry(3, 90, 60), wide = new THREE.PlaneGeometry(700, 500, 40, 40).rotateX(-Math.PI / 2);
  const packed = row.clone(); packed.setAttribute('position', new THREE.BufferAttribute(Int16Array.from(row.attributes.position.array, x => x * 9000), 3, true));
  const loose = row.toNonIndexed(), woven = row.clone(), data = new Float32Array(row.attributes.position.count * 5);
  for (let i = 0; i < data.length; i++) data[i] = i % 5 < 3 ? row.attributes.position.array[Math.floor(i / 5) * 3 + i % 5] : 99;
  woven.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(data, 5), 3, 0));
  const tight = woven.clone(), ints = new THREE.InterleavedBuffer(Int16Array.from(data, x => x === 99 ? 7 : x * 9000), 5), half = row.clone(), long = row.clone();
  tight.setAttribute('position', new THREE.InterleavedBufferAttribute(ints, 3, 0, true));
  half.setAttribute('position', new THREE.Float16BufferAttribute(Uint16Array.from(row.attributes.position.array, x => THREE.DataUtils.toHalfFloat(x)), 3));
  long.setAttribute('position', new THREE.BufferAttribute(Int32Array.from(row.attributes.position.array, x => x * 9), 3));
  assert.deepEqual([row, packed, woven, tight, half, long].map(g => !!straight(g.attributes.position)), [true, true, true, true, false, false], 'which forms are read straight from the array');
  for (const [name, geo] of Object.entries({ row, wide, packed, loose, woven, tight, half, long })) {
    const o = new THREE.Mesh(geo), p = geo.attributes.position, pos = new Float32Array(p.count * 3), idx = new Uint32Array(geo.index ? geo.index.count : p.count);
    const it = bake(o, turn, pos, idx, late); let r, slices = 0; while (!(r = it.next()).done) slices++;
    assert.ok(slices > 0, name + ' works in slices');
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(turn); assert.deepEqual([pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]], [v.x, v.y, v.z].map(Math.fround), name); }
    const tri = a => Array.from({ length: a.length / 3 }, (_, i) => a.slice(3 * i, 3 * i + 3).join()).sort();
    assert.deepEqual(tri(Array.from(idx)), tri(geo.index ? Array.from(geo.index.array) : Array.from(idx.keys())), name + ' keeps every triangle');
    const { wide: big, pieces } = r.value; assert.equal(big, name === 'wide'); assert.equal(pieces.length > 1, big);
    let at = 0;
    for (const q of pieces) {
      assert.equal(q.from, at); at = q.to;
      for (let i = q.from; i < q.to; i++) for (let k = 0; k < 3; k++) assert.ok(Math.abs(pos[3 * idx[i] + k] - q.box[k]) <= q.box[k + 3] + 1e-3, name + ': a corner outside its box');
    }
    assert.equal(at, idx.length);
  }
  let t = 0; const clock = createClock(3, () => t); assert.equal(clock.late(), false); t = 4; assert.equal(clock.late(), true); clock.start(); assert.equal(clock.late(), false);
}
pass('parts of every kind of buffer are written as three would place them');

// The whole batch in a city where landmarks come and go
const gl = card(), scene = new THREE.Scene(), root = new THREE.Group(), sun = new THREE.DirectionalLight();
root.name = 'seoul-hero-landmarks'; root.position.set(4, 1, -7); sun.castShadow = true; scene.add(root, sun);
const renderer = { isWebGLRenderer: true, shadowMap: { enabled: true }, extensions: { has: n => n === 'WEBGL_multi_draw' }, getContext: () => gl };
const lms = createLmShadow({ THREE, scene, renderer });
const batches = () => root.children.filter(o => o.name === 'lm-shadow-batch');
const run = (n = 400) => { for (let i = 0; i < n; i++) { const was = gl.sent; lms.update(); gl.most = Math.max(gl.most, gl.sent - was); } };
const sides = [THREE.FrontSide, THREE.DoubleSide].map(side => new THREE.MeshStandardMaterial({ side }));
let named = 0;
function landmark(count = 3) {
  const g = new THREE.Group(); g.name = 'lm-near-' + named++;
  g.position.set(upto(3000) - 1500, upto(20), upto(3000) - 1500); g.rotation.y = rnd() * 6;
  for (let i = 0; i < count; i++) {
    const n = 15 + upto(30), m = new THREE.Mesh(rnd() < .15 ? new THREE.PlaneGeometry(420, 380, n, n).rotateX(-1.5) : new THREE.CylinderGeometry(2 + upto(9), 3, 5 + upto(60), n, 30), sides[upto(2)]);
    m.position.set(upto(40), upto(9), upto(40)); m.castShadow = true; g.add(m);
  }
  root.add(g); return g;
}
// Corners in the space of the batch, to the last bit
const key = (x, y, z) => [x, y, z].map(c => Math.fround(c) + 0).join();
// Triangles a batch draws for a light (all of them without one), read back from the card
function drawn(b, light) {
  const { position: p } = b.geometry.attributes, ix = b.geometry.index;
  assert.ok(gl.live.has(p.buffer) && gl.live.has(ix.buffer), 'a batch on screen points at a deleted buffer');
  const pos = new Float32Array(p.buffer.bytes.buffer), idx = new Uint32Array(ix.buffer.bytes.buffer), out = [], runs = [];
  if (light) { b.onBeforeShadow(renderer, b, null, light); for (let i = 0; i < b._multiDrawCount; i++) runs.push([b._multiDrawStarts[i] / 4, b._multiDrawCounts[i]]); } else for (const s of b.userData.spans) runs.push([s.from, s.end - s.from]);
  for (const [from, n] of runs) for (let i = from; i < from + n; i += 3) out.push([0, 1, 2].map(k => { const q = 3 * idx[i + k]; return key(pos[q], pos[q + 1], pos[q + 2]); }).join(' '));
  return { out, runs };
}
function wanted(side) {
  const out = [];
  for (const g of root.children) if (g.name.startsWith('lm-near-')) for (const o of g.children) if (o.material.side === side) {
    const p = o.geometry.attributes.position, idx = o.geometry.index.array, turn = root.matrixWorld.clone().invert().multiply(o.matrixWorld), v = new THREE.Vector3();
    for (let i = 0; i < idx.length; i += 3) out.push([0, 1, 2].map(k => key(...v.fromBufferAttribute(p, idx[i + k]).applyMatrix4(turn))).join(' '));
  }
  return out.sort();
}
function check(what) {
  scene.updateMatrixWorld(true);
  let n = 0;
  for (const side of [THREE.FrontSide, THREE.DoubleSide]) {
    const want = wanted(side), b = batches().find(b => b.material.side === side);
    assert.equal(!!b, !!want.length, what);
    if (b) { assert.deepEqual(drawn(b).out.sort(), want, what + ': other triangles than the parts have'); n++; }
  }
  assert.equal(lms.draws, n);
}
const g0 = []; for (let i = 0; i < 12; i++) g0.push(landmark());
scene.updateMatrixWorld(true); run(); check('first build');
assert.ok(gl.most <= 2 * 1048576, 'at most two megabytes go to the card in a frame');
assert.ok(g0.every(g => g.children.every(o => !o.castShadow)));

{ // One more landmark: only its own numbers travel.
  const was = gl.sent, g = landmark(); scene.updateMatrixWorld(true); run(); check('one arrives');
  const own = g.children.reduce((s, o) => s + o.geometry.attributes.position.count * 12 + o.geometry.index.count * 4, 0);
  assert.equal(gl.sent - was, own, 'the others were written again');
  const left = gl.sent; g0[3].removeFromParent(); run(); check('one leaves');
  assert.equal(gl.sent, left, 'a landmark that leaves writes nothing');
  root.add(g0[3]); for (const o of g0[3].children) o.castShadow = true;
  run(); check('and comes back');
  const again = gl.sent; run(3000); assert.equal(gl.sent, again, 'a city at rest writes nothing');
  sun.target.position.set(900, 0, 900); sun.target.updateMatrixWorld(true); run(3000); assert.equal(gl.sent, again, 'nor does walking through it');
}
pass('only the parts of a landmark that arrives are written, none when one leaves');

{ // What a map's box meets is drawn, and never anything beyond the pieces that meet it.
  const light = new THREE.OrthographicCamera(-90, 90, 90, -90, 1, 600), all = batches().map(b => drawn(b).out.length);
  for (let i = 0; i < 8; i++) {
    const at = g0[upto(12)].position; light.position.set(at.x + upto(60), 300, at.z + upto(60)); light.lookAt(light.position.x + 20, 0, light.position.z + 10); light.updateMatrixWorld(true);
    const clip = new THREE.Matrix4().multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse).multiply(root.matrixWorld), v = new THREE.Vector3();
    batches().forEach((b, j) => {
      const { out, runs } = drawn(b, light), have = new Set(out);
      assert.ok(out.length < all[j]);
      for (let k = 1; k < runs.length; k++) assert.ok(runs[k][0] > runs[k - 1][0] + runs[k - 1][1], 'neighbours go out as one draw');
      for (const t of drawn(b).out) if (t.split(' ').some(c => { v.fromArray(c.split(',').map(Number)).applyMatrix4(clip); return Math.abs(v.x) < .99 && Math.abs(v.y) < .99; })) assert.ok(have.has(t), 'a triangle in the box is missing');
    });
  }
}
pass('each map draws the pieces that meet its box, neighbours in one run');

{ // Points rewritten in place, a part that moves, and a new shape on the same mesh
  const o = g0[5].children[0], p = o.geometry.attributes.position, was = gl.sent;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 3);
  p.needsUpdate = true; run(); check('points rewritten');
  assert.equal(gl.sent - was, p.count * 12 + o.geometry.index.count * 4);
  // Plaza flowers in winter: points woven into one buffer with their colours, which counts the changes instead of the points
  const q = g0[7].children[0].geometry, m = q.attributes.position.count, row = new Float32Array(m * 6); for (let i = 0; i < m; i++) row.set(q.attributes.position.array.subarray(i * 3, i * 3 + 3), i * 6);
  q.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(row, 6), 3, 0)); for (let i = 0; i < m; i++) q.attributes.position.setY(i, q.attributes.position.getY(i) * .5);
  q.attributes.position.data.needsUpdate = true; run(); check('woven points rewritten');
  for (let i = 0; i < m; i++) q.attributes.position.setX(i, q.attributes.position.getX(i) + 1); q.attributes.position.data.needsUpdate = true; run(); check('woven points rewritten again');
  g0[6].position.x += 5; scene.updateMatrixWorld(true); run(); check('a landmark set down elsewhere');
  o.geometry = new THREE.CylinderGeometry(4, 4, 9, 40, 9); run(); landmark(); scene.updateMatrixWorld(true); run(); check('another shape');
  // A village fitted to the ground gets a new list of points: it is seen with the next landmark that comes or goes
  q.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from({ length: m * 3 }, (_, i) => row[(i / 3 | 0) * 6 + i % 3] + 2), 3)); landmark(); scene.updateMatrixWorld(true); run(); check('another list of points');
}
pass('parts that change are written again, alone');

{ // Long random trips: nothing leaks and nothing is mixed up
  for (let i = 0; i < 40; i++) {
    const here = root.children.filter(g => g.name.startsWith('lm-near-'));
    if (rnd() < .5 && here.length > 4) here[upto(here.length)].removeFromParent(); else landmark(1 + upto(5));
    scene.updateMatrixWorld(true); run(20 + upto(200)); // sometimes the next change comes before this one is done
    if (i % 10 === 9) { run(); check('trip ' + i); }
    assert.ok(gl.live.size <= 4, 'buffers pile up');
  }
  run(); check('after the trips');
  const parts = root.children.filter(g => g.name.startsWith('lm-near-')).flatMap(g => g.children);
  assert.equal(lms.used, parts.reduce((s, o) => s + o.geometry.attributes.position.count * 12 + o.geometry.index.count * 4, 0), 'places that nobody uses are free');
}
pass('forty arrivals and departures, some cut short, leave the right triangles and no stray buffer');

{ // A row that is mostly empty is made anew, shorter
  const big = [0, 1, 2].map(() => { const g = landmark(1); g.children[0].geometry = new THREE.PlaneGeometry(90, 90, 340, 340); return g; });
  scene.updateMatrixWorld(true); run(3000); check('three large ones'); const full = lms.bytes; assert.ok(full > 12e6);
  for (const g of big) g.removeFromParent();
  run(3000); check('they leave'); landmark(); scene.updateMatrixWorld(true); run(3000); check('and one small one comes');
  assert.ok(lms.bytes < full / 2, `${lms.bytes} of ${full} bytes still held`); assert.equal(gl.live.size, 2);
}
pass('memory that a trip needed is given back');

{ // The graphics context goes and comes back
  gl.gone = true; gl.live.clear(); gl.bound.fill(null); gl.canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(lms.draws, 0); assert.ok(root.children.every(g => g.children.every(o => o.castShadow)), 'the parts cast by themselves meanwhile');
  run(); assert.equal(lms.draws, 0);
  gl.gone = false; run(3000); check('after the context came back');
}
{ // No room on the card: the batch is made the way it was before
  gl.canvas.dispatchEvent(new Event('webglcontextlost')); gl.live.clear(); gl.none = true; run(60); gl.none = false; run(3000);
  assert.ok(batches().length && batches().every(b => b.geometry.index.array), 'a batch with arrays of its own'); assert.equal(lms.bytes, 0);
}
globalThis.__koopLmShadow = 0; lms.update(); assert.equal(lms.draws, 0); delete globalThis.__koopLmShadow;
lms.dispose(); assert.equal(lms.bytes, 0);
pass('a lost context and a full card both end with every landmark casting');
