import { createTilePresentation, attachTrees, detachTrees, isTilePresented } from '../src/tile-presentation.js';
import * as THREE from 'three';
import { createStillShadow } from '../public/app-ext/still-shadow.js';
import { createZeroHitch } from '../src/zero-hitch.js';
import assert from 'node:assert/strict';
import { Group, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, Scene } from 'three';
import { treeInstances, treePacker } from '../src/tree-shadows.js';
import { refineMeter } from '../src/meter-mesh.js';
import { createShellPool } from '../src/shell-pool.js';
import { groundRuns } from '../src/clusters.js';
import { wasRead } from '../src/spent.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { threeLeanPlugin } from '../scripts/vite-three-lean.mjs';

const scene = new Scene(), root = new Group(), material = new MeshBasicMaterial();
const pool = createShellPool(root, scene);
const camera = new PerspectiveCamera();
camera.position.z = 5;
camera.updateMatrixWorld();
const values = new Map(), uploaded = new Set();
let bound;
const gl = {
  canvas: new EventTarget(), COPY_READ_BUFFER: 36662, COPY_WRITE_BUFFER: 36663, ELEMENT_ARRAY_BUFFER: 34963, getParameter: () => ({}), bufferData() {},
  createBuffer: () => ({}), deleteBuffer() {}, copyBufferSubData() {},
  bindBuffer(target, buffer) { if (target !== 34963) bound = buffer; },
  bufferSubData(_, offset, array) {
    if (!(array instanceof Float32Array)) values.set(offset, array.slice());
  },
};
const renderer = { getContext: () => gl };
const pack = length => ({
  pos: new Float32Array(9), idx: Uint32Array.from({ length }, (_, i) => i % 3), bs: [0, 0, 0, 2],
});
const terrainPack16 = () => ({
  pos: new Float32Array(9), idx: new Uint16Array([0, 1, 2]), bs: [0, 0, 0, 500],
});
const drawPass = () => {
  scene.onBeforeRender(renderer, scene, camera);
  for (const mesh of root.children) {
    for (const attr of [mesh.geometry.attributes.position, mesh.geometry.index]) {
      if (!uploaded.has(attr)) { uploaded.add(attr); attr.onUploadCallback(); }
    }
    mesh.onBeforeRender(renderer, scene, camera);
  }
  assert.ok(bound == null);
};
// Newly created GL pages are not available until the next scene pass.
const drain = () => { drawPass(); drawPass(); };
const first = pool.prepare('wall', material, true, true, pack(3), new Object3D(), false).next().value;
// The production renderer can discard an empty batch before it binds an
// index. A cold page cannot publish a range until that binding happens.
{
  const file = fileURLToPath(import.meta.resolve('three/src/renderers/WebGLRenderer.js'));
  const code = threeLeanPlugin().transform(readFileSync(file, 'utf8'), file).code;
  const start = code.indexOf('this.renderBufferDirect = function');
  const end = code.indexOf('const frontFaceCW', start);
  assert.ok(start > 0 && end > start);
  const attrs = new Map(), api = {};
  new Function('attributes', code.slice(start, end) + 'return true; };').call(api, attrs);
  const page = root.children[0], g = page.geometry;
  const needsBinding = () => api.renderBufferDirect(camera, scene, g, material, page, null) === true;
  assert.equal(page._multiDrawCount, 0);
  assert.ok(needsBinding(), 'first pass must create the index even with no published ranges');
  attrs.set(g.index, {});
  assert.ok(!needsBinding(), 'skip a cached page with no ranges in view');
  attrs.clear();
  assert.ok(needsBinding(), 'restore the binding after a context reset');
  g.index.isGLBufferAttribute = true;
  assert.ok(!needsBinding(), 'a pre-uploaded empty page needs no setup');
  delete g.index.isGLBufferAttribute;
}
const large = pack(32769), proxy = new Object3D();
proxy.visible = false;
const cancelled = pool.prepare('wall', material, true, true, large, proxy, true);
assert.equal(cancelled.next().done, false);
cancelled.return();
drain();
assert.equal(values.size, 1, 'a cancelled preparation must not upload');

const next = pool.prepare('wall', material, true, true, large, proxy, true);
// Cutting the tile into runs takes short slices of 1024, then come eleven of 3072 indices each.
let final, slices = 0;
while (!(final = next.next()).done) {
  slices++;
  drain();
  assert.equal(values.size, 1, 'no partial index uploads while preparation is suspended');
}
assert.ok(slices >= 8 && slices <= 24, 'at most 3072 indices per preparation slice: ' + slices);
assert.equal(final.done, true);
assert.equal(final.value.vs, 3, 'cancelled vertex space is available again');
drain();
assert.deepEqual(values.get(12), Uint32Array.from(large.idx, n => n + 3));
assert.deepEqual(large.idx.subarray(0, 3), new Uint32Array([0, 1, 2]));
assert.equal(root.children[0]._multiDrawCount, 1, 'hidden prepared range does not draw');
proxy.visible = true;
root.children[0].onBeforeRender(renderer, scene, camera);
assert.equal(root.children[0]._multiDrawCount, 2);

// The runs fit as a group until one corner moves outside. A later cut
// can replace the run array while both the camera and the page stay put.
{
  const r = final.value, { runs, firsts } = r, page = r.page.m;
  function cut(last) {
    r.runs = new Float32Array(8 * 8);
    r.firsts = new Uint32Array(r.runs.buffer);
    for (let i = 0; i < 8; i++) {
      const x = i === 7 ? last : 0;
      r.runs.set([x, 0, 0, 0, x + .1, .1, .1, 0], i * 8);
      r.firsts[i * 8 + 3] = i * 600;
      r.firsts[i * 8 + 7] = 600;
    }
  }
  function count(cam) {
    page.onBeforeRender(renderer, scene, cam);
    return page._multiDrawCounts[1];
  }
  cut(1);
  assert.equal(count(camera), 4800);
  const zoom = camera.clone();
  zoom.fov = 10; zoom.updateProjectionMatrix();
  assert.equal(count(zoom), 4200);
  assert.equal(count(camera), 4800);
  cut(-4);
  assert.equal(count(camera), 4200);
  page.onBeforeShadow(renderer, page, camera, zoom);
  assert.equal(page._multiDrawCounts[1], 4200);
  Object.assign(r, { runs, firsts });
}

// Both spheres intersect the light frustum. Only one actual static box
// intersects it. Check both a camera change and a visibility-only change.
{
  const page=root.children[0], light=camera.clone();
  const count=()=>{
    light.updateMatrixWorld();
    page.onBeforeShadow(renderer,page,camera,light);
    return page._multiDrawCount;
  };
  final.value.box=[-1,-1,-1,1,1,1];
  first.box=[-1,3,-1,1,4,1];
  first.rad=5;
  assert.equal(count(),1);
  proxy.visible=false;
  assert.equal(count(),0);
  proxy.visible=true;
  assert.equal(count(),1);
  light.position.y=2;
  assert.equal(count(),2);
}

pool.free(first);
pool.free(final.value);
const queued = pool.prepare('wall', material, true, true, pack(3), new Object3D(), false).next().value;
pool.free(queued);
values.clear();
drain();
assert.equal(values.size, 0, 'freed queued upload must not write to a reused page');
assert.equal(root.children[0]._multiDrawCount, 0);

// Regression: 16-bit terrain index packs (buildTerrainTileMesh) at vs === 0 (boot & post-eviction reuse)
// must be widened to Uint32Array before bufferSubData into the 32-bit ELEMENT_ARRAY_BUFFER.
values.clear();
const terr0 = pool.prepare('terrain', material, true, false, terrainPack16(), new Object3D(), false).next().value;
const terr1 = pool.prepare('terrain', material, true, false, terrainPack16(), new Object3D(), false).next().value;
assert.equal(terr0.vs, 0);
assert.equal(terr1.vs, 3);
drain();
assert.ok(values.get(0) instanceof Uint32Array, 'vs === 0 terrain Uint16Array indices must upload as Uint32Array');
assert.deepEqual(values.get(0), new Uint32Array([0, 1, 2]));
assert.ok(values.get(12) instanceof Uint32Array, 'vs > 0 terrain Uint16Array indices must upload as Uint32Array');
assert.deepEqual(values.get(12), new Uint32Array([3, 4, 5]));
pool.free(terr0);
values.clear();
const terrReused = pool.prepare('terrain', material, true, false, terrainPack16(), new Object3D(), true);
let terrStep;
do terrStep = terrReused.next(); while (!terrStep.done);
assert.equal(terrStep.value.vs, 0, 'evicted vs === 0 slot is reused by next terrain tile');
drain();
assert.ok(values.get(0) instanceof Uint32Array, 'reused vs === 0 terrain slot must also upload as Uint32Array');
assert.deepEqual(values.get(0), new Uint32Array([0, 1, 2]));
pool.free(terr1);
pool.free(terrStep.value);

// Mix tightly sampled patches with a sparse outer grid. A long row used
// to cross the view edge. Keep every face and its winding, even where
// the last row takes the tile past 65,535 vertices.
{
  const n = 256, w = n + 1, pos = new Float32Array(w*w*3), idx = new Uint32Array(n*n*6);
  for (let z = 0, k = 0; z <= n; z++) for (let x = 0; x <= n; x++) {
    const p = z*w+x;
    pos[p*3] = (x-n/2) * (x < n/2 ? .25 : 1.75);
    pos[p*3+1] = (x+z)%5;
    pos[p*3+2] = z <= n/2 ? z/8 : 16 + (z-n/2)*1.875;
    if (x === n || z === n) continue;
    idx[k++] = p; idx[k++] = p+w; idx[k++] = p+1;
    idx[k++] = p+1; idx[k++] = p+w; idx[k++] = p+w+1;
  }
  const task = pool.prepare('terrain', material, true, false, { pos, idx, bs: [96,2,128,200] }, new Object3D(), true);
  let step, slices = 0;
  while (!(step = task.next()).done) slices++;
  const tile = step.value, { runs: F, firsts: U, vs } = tile, order = tile.q.at(-1)[2];
  assert.ok(slices > 100);
  const seen = new Uint8Array(n*n*2);
  let end = 0, drawn = 0;
  for (let o = 0; o < F.length; o += 8) {
    assert.equal(U[o+3], end);
    if (F[o] < 0) drawn += U[o+7];
    end += U[o+7];
    for (let i = U[o+3]; i < end; i += 3) {
      const half = +(order[i+1]-order[i] === n), p = order[i]-vs-half;
      const face = (p-Math.floor(p/w))*2 + half;
      assert.equal(seen[face]++, 0);
      for (let j = 0; j < 3; j++) {
        const v = order[i+j]-vs;
        assert.equal(v, idx[face*3+j]);
        for (let k = 0; k < 3; k++) assert.ok(F[o+k] <= pos[3*v+k] && pos[3*v+k] <= F[o+k+4]);
      }
    }
  }
  assert.equal(end, idx.length);
  assert.equal(drawn, idx.length/2, 'the remaining half of the faces is outside the view');
  pool.free(tile);
}

// Two tiles often need the same index size before the next draw.
{
  const add = (n = 3) => {
    const tile = terrainPack16();
    if (n > 3) {
      // Already cut, so both jobs really need a scratch array to widen the indices.
      tile.idx = new Uint16Array(n);
      tile.cut = new Uint32Array([0, 0, 0, 0, 0, 0, 0, n]);
    }
    return pool.prepare('terrain', material, true, false, tile, new Object3D(), false).next().value;
  };
  function buffers(items) {
    const set = new Set(items.map(r => r.q.at(-1)[2].buffer));
    assert.equal(set.size, items.length, 'concurrent uploads cannot share scratch storage');
    return set;
  }
  const a = [add(), add()], first = buffers(a);
  a.forEach(pool.free);
  const b = [add(), add()];
  for (const buf of buffers(b)) assert.ok(first.has(buf), 'reuse both cancelled index buffers');
  drain();
  for (const h of b) assert.deepEqual(values.get(h.is * 4), new Uint32Array([h.vs, h.vs + 1, h.vs + 2]));
  b.forEach(pool.free);
  const c = [add(), add()];
  for (const buf of buffers(c)) assert.ok(first.has(buf), 'reuse both uploaded index buffers');
  c.forEach(pool.free);

  // Two 1 MiB returns cannot both stay in the scratch pool.
  const big = () => [add(131073), add(131073)];
  const pair = big(), old = buffers(pair);
  for (const buf of old) assert.equal(buf.byteLength, 1 << 20);
  pair.forEach(pool.free);
  const next = big();
  assert.equal([...buffers(next)].filter(buf => old.has(buf)).length, 1);
  next.forEach(pool.free);
}

// Full metre grids keep every close face. Only the colour savings can
// pay for the extra indices. A turn must never draw a second surface.
{
  let flying = true;
  const view = new Scene(), shell = createShellPool(new Group(), view, undefined, () => flying);
  const cam = new PerspectiveCamera(65, 2, .1, 3000), spare = ['pos', 'norm', 'col', 'idx'];
  const fine = new Map();
  for (let z = 0; z < 6; z++) for (let x = 0; x < 4; x++) fine.set(2048 * x + z, new Int16Array(2601));
  const mesh = render => refineMeter({
    pos: new Float32Array(30603), col: new Float32Array(30603), idx: new Uint16Array(60000), bs: [500, 0, 500, 720],
  }, fine, 0, 0, 100, false, undefined, render);
  const source = mesh(false), pack = mesh(true), near = source.idx.length;
  assert.ok(!source.meter);
  for (const key of spare) assert.deepEqual(pack[key], source[key]);
  const make = ground => shell.prepare('terrain', material, true, false, ground, new Object3D(), true, spare);
  const flight = done(make(mesh(true)));
  assert.equal(flight.ni, near);
  assert.ok(!flight.bands && !flight.runs, 'show the original mesh before cutting it in flight');
  shell.free(flight);
  flying = false;
  const abort = make(mesh(true));
  for (let i = 0; i < 10; i++) assert.ok(!abort.next().done);
  abort.return();
  assert.equal(shell.pending, 0);
  function done(work) {
    let r;
    do r = work.next(); while (!r.done);
    return r.value;
  }
  const r = done(make(pack)), page = r.page.m, far = r.ni - near;
  assert.equal(near, r.bands.near);
  assert.ok(far && far * 4 <= r.nv * 9);
  view.onBeforeRender(renderer, view, cam);
  for (const attr of [...Object.values(page.geometry.attributes), page.geometry.index]) attr.onUploadCallback();
  view.onBeforeRender(renderer, view, cam);
  assert.ok(r.ok);
  const draw = (z, yaw = 0) => {
    cam.position.set(100, 8, z); cam.rotation.set(0, yaw, 0); cam.updateMatrixWorld();
    page.onBeforeRender(renderer, view, cam);
    let sum = 0;
    const spans = [];
    for (let i = 0; i < page._multiDrawCount; i++) {
      const a = page._multiDrawStarts[i] / 4 - r.is, b = a + page._multiDrawCounts[i];
      assert.ok(a >= 0 && b > a && b <= r.ni);
      for (const [l, h] of spans) assert.ok(a >= h || b <= l);
      spans.push([a, b]);
      sum += b - a;
    }
    return sum;
  };
  const base = 60000 - 24 * 150;
  assert.equal(draw(500), near);
  assert.equal(draw(600), near);
  const firstRow = base + far / 6 + 20 * 15000;
  assert.equal(draw(625), firstRow);
  assert.equal(draw(600), firstRow);
  assert.equal(draw(600, Math.PI), 0);
  assert.equal(draw(600, -.14), firstRow);
  assert.equal(draw(900), base + far);
  cam.fov = 30; cam.updateProjectionMatrix();
  assert.equal(draw(900), near);
  cam.fov = 65; cam.updateProjectionMatrix();
  assert.equal(draw(900), base + far);
  assert.equal(draw(500), near);
  const inside = draw(200);
  const edges = Array.from({ length: 5 }, (_, i) => Math.round(i * 50 / 4));
  let width = 0;
  for (let z = 0; z < 200; z += 50) for (let x = 0; x < 200; x += 50) {
    for (let r = 0; r < 4; r++) for (let s = 0; s < 4; s++) {
      const top = edges[r], left = edges[s], h = edges[r + 1] - top, w = edges[s + 1] - left;
      const depth = 200 - z - top, reach = 2 * Math.tan(cam.fov * Math.PI / 360) * depth;
      if (depth * Math.tan(cam.fov * Math.PI / 360) >= 8 && x + left <= 100 + reach && x + left + w >= 100 - reach) width += h * w;
    }
  }
  assert.equal(inside, base + 6 * width, 'partial view only visits intersecting near cells');
  // Model the last free slot on a page with many small neighbours.
  // The terrain must fall back to one range and retain every neighbour.
  const others = new Set(), slots = page._multiDrawStarts.length;
  const parts = draw(625);
  assert.ok(parts < near && page._multiDrawCount > 1);
  for (let i = 1; i < slots; i++) {
    const patch = { ...r, bands: null, runs: null, is: i * 3, ni: 3 };
    others.add(patch);
    r.page.ranges.add(patch);
  }
  page.onBeforeRender(renderer, view, cam);
  assert.equal(page._multiDrawCount, slots);
  assert.equal(page._multiDrawCounts[0], near);
  assert.equal(page._multiDrawStarts[slots - 1], (slots - 1) * 12);
  for (const patch of others) r.page.ranges.delete(patch);
  r.runs = new Float32Array((page._multiDrawStarts.length + 1) * 8);
  assert.equal(draw(900), near);
  shell.free(r);
  assert.equal(draw(500), 0);
  const hdr = mesh(true);
  hdr.col[3] = 1.5;
  const normal = done(make(hdr));
  assert.ok(!normal.bands && normal.ni === near);
  shell.free(normal);
}

// Low mobile survey. Even during flight each patch has one active range.
// Camera yaw does not pick the detail, and turning back reuses the upload.
{
  const world = new Scene(), group = new Group(), shell = createShellPool(group, world, undefined, () => true);
  const cam = new PerspectiveCamera(65, 2, .1, 2000), spare = ['pos', 'norm', 'col', 'idx'];
  const square = new Int16Array(2601);
  const mesh = () => refineMeter({
    pos: new Float32Array(30603), col: new Float32Array(30603), idx: new Uint16Array(60000), bs: [500, 0, 500, 720],
  }, new Map([[0, square], [1, square]]), 0, 0, 100, 'packed');
  const make = () => shell.prepare('terrain', material, true, false, mesh(), new Object3D(), true, spare);
  const partial = make(); assert.ok(!partial.next().done); partial.return();
  assert.equal(shell.pending, 0);
  const work = make();
  let step;
  do step = work.next(); while (!step.done);
  const r = step.value, page = r.page.m, index = page.geometry.index;
  assert.ok(r.bands && !r.ok);
  world.onBeforeRender(renderer, world, cam);
  for (const attr of [...Object.values(page.geometry.attributes), index]) attr.onUploadCallback();
  world.onBeforeRender(renderer, world, cam);
  assert.ok(r.ok && !shell.pending);
  const draw = (z, yaw = 0) => {
    cam.position.set(25, 8, z); cam.rotation.set(0, yaw, 0); cam.updateMatrixWorld();
    page.onBeforeRender(renderer, world, cam);
    let count = 0;
    for (let i = 0; i < page._multiDrawCount; i++) {
      const begin = page._multiDrawStarts[i] / 4, size = page._multiDrawCounts[i];
      assert.ok(size > 0 && begin >= r.is && begin + size <= r.is + r.ni);
      count += size;
    }
    return count;
  };
  const near = r.bands.near, far = r.ni - near, coarse = 60000 - 2*150;
  assert.ok(far && far < near - coarse);
  assert.equal(draw(380), near);
  assert.equal(draw(425), coarse + (far + near - coarse) / 2, 'far first, near second');
  assert.equal(draw(400), draw(425), 'hold detail in the transition band');
  assert.equal(draw(400, Math.PI), 0);
  assert.equal(draw(400, .1), draw(425));
  assert.equal(draw(550), coarse + far);
  cam.fov = 30; cam.updateProjectionMatrix();
  assert.equal(draw(550), near, 'zooming in keeps both squares in detail');
  cam.fov = 65; cam.updateProjectionMatrix();
  assert.equal(draw(550), coarse + far);
  assert.equal(draw(370), near);
  r.runs = new Float32Array((page._multiDrawStarts.length + 1) * 8);
  assert.equal(draw(550), near, 'fallback stops before the alternatives');
  shell.free(r);
  assert.equal(draw(380), 0);
  assert.deepEqual(r.page.xf, [[0, r.page.icap]]);
}

// Detailed mobile terrain pages can exceed 20 MiB each. Walking or
// teleporting away should not leave a string of empty pages in the scene.
{
  const previous = globalThis.__koopLite;
  let mobile;
  try {
    globalThis.__koopLite = true;
    mobile = await import('../src/shell-pool.js?phone');
  } finally {
    if (previous === undefined) delete globalThis.__koopLite;
    else globalThis.__koopLite = previous;
  }
  assert.equal(mobile.SMALL, 1);
  const world = new Scene(), root = new Group(), slots = new Map(), live = new Set();
  let now = 0;
  const shell = mobile.createShellPool(root, world, null, null, null, () => now);
  const spare = ['pos', 'norm', 'col', 'idx'], square = new Int16Array(2601);
  const reserve = (count, tint = .5) => {
    const fine = new Map();
    for (let i = 0; i < count; i++) fine.set((i % 20) * 2048 + Math.floor(i / 20), square);
    const tile = refineMeter({
      pos: new Float32Array(30603), col: new Float32Array(30603), idx: new Uint16Array(60000), bs: [500, 0, 500, 720],
    }, fine, 0, 0, 100, 'packed');
    tile.col.set([0, tint, 1]);
    const job = shell.prepare('terrain', material, true, false, tile, new Object3D(), false, spare);
    const r = job.next();
    assert.ok(r.done && r.value.bands);
    return r.value;
  };
  const gl = {
    ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, COPY_WRITE_BUFFER: 36663,
    FLOAT: 5126, UNSIGNED_INT: 5125, SHORT: 5122, UNSIGNED_BYTE: 5121, canvas: new EventTarget(), isContextLost: () => false,
    getParameter: k => slots.get(k - 2), bindBuffer: (target, b) => slots.set(target, b),
    createBuffer() { const b = { written: 0 }; live.add(b); return b; },
    deleteBuffer(b) { assert.ok(live.delete(b)); }, bufferData() {},
    bufferSubData(target, off, data) {
      const b = slots.get(target);
      assert.equal(off, b.written);
      assert.equal(off % data.BYTES_PER_ELEMENT, 0);
      assert.ok(data.byteLength > 0);
      b.written += data.byteLength;
    },
  };
  // The RGB stream ends between two 32-bit words. The index upload
  // crosses the frame cap and must resume at the next complete word.
  // A flat 4 m grid now fits many more squares under the same cap.
  const allSquares = 20 * 20, a = reserve(allSquares);
  const color = a.page.m.geometry.attributes.color;
  assert.equal(color.itemSize, 3);
  assert.ok(color.normalized && color.array instanceof Uint8Array);
  const data = a.q.find(job => job[0] === 'color')[2];
  assert.deepEqual([...data.subarray(0, 3)], [0, 128, 255]);
  assert.equal(data.length, a.nv * 3);
  const size = a.nv * 23 + a.ni * 4;
  assert.ok(size > 6 << 20 && size <= 12 << 20 && data.length % 4);
  await shell.prime({ getContext: () => gl }, camera, cb => cb());
  assert.equal(live.size, 4);
  assert.equal(color.type, gl.UNSIGNED_BYTE);
  assert.equal(color.elementSize, 1);
  assert.equal(color.buffer.written, a.nv * 3);
  assert.equal(a.page.m.geometry.index.buffer.written, a.ni * 4);
  assert.equal(a.page.stride, 23);
  assert.ok(a.ok);
  if (ArrayBuffer.prototype.transfer) assert.equal(data.byteLength, 0);
  let disposed = 0;
  a.page.m.geometry.addEventListener('dispose', () => disposed++);
  shell.free(a);
  const b = reserve(allSquares);
  assert.equal(b.page, a.page, 'reuse in the same batch');
  await Promise.resolve();
  assert.equal(disposed, 0, 'the next upload has a reservation');
  shell.free(b);
  const c = reserve(1);
  assert.notEqual(c.page, b.page, 'a small patch cannot hold the large empty buffers');
  assert.equal(disposed, 0, 'wait for the current render to finish');
  await Promise.resolve();
  assert.equal(disposed, 1);
  assert.equal(live.size, 0);
  assert.deepEqual(root.children, [c.page.m]);
  const d = reserve(1);
  assert.equal(c.page, d.page);
  const original = d.q.find(job => job[0] === 'color')[2];
  const repaint = new Float32Array(d.nv * 3).fill(.25);
  shell.recolor(d, repaint);
  const updated = d.q.filter(job => job[0] === 'color');
  assert.equal(updated.length, 1);
  assert.equal(updated[0][1], c.nv * 3);
  assert.equal(updated[0][2][0], 64);
  if (ArrayBuffer.prototype.transfer) assert.equal(original.byteLength, 0);
  shell.free(c);
  await Promise.resolve();
  assert.equal(root.children.length, 1, 'the shared page stays until its last tile leaves');
  shell.free(d);
  if (ArrayBuffer.prototype.transfer) assert.equal(updated[0][2].byteLength, 0);
  assert.equal(repaint.length, d.nv * 3);
  await Promise.resolve();
  assert.equal(root.children.length, 1, 'a small empty buffer stays available for local reuse');
  now += mobile.EMPTY_MS;
  shell.sweep();
  assert.equal(root.children.length, 0);
  assert.equal(shell.pending, 0);
  const hdr = reserve(1, 1.5);
  assert.ok(hdr.page !== c.page);
  assert.equal(hdr.ni, hdr.bands.near, 'no spare RGB bytes for extra indices');
  assert.ok(!hdr.bands.far.some(Boolean));
  assert.ok(hdr.page.m.geometry.attributes.color.array instanceof Float32Array);
  assert.equal(hdr.q.find(job => job[0] === 'color')[2][1], 1.5);
  shell.free(hdr);
  now += mobile.EMPTY_MS;
  shell.sweep();
  assert.equal(root.children.length, 0);
  console.log('[PASS] Survey buffers clear between phone frames after their last reservation');
}

// In flight the caller can cancel a prepared worker pack just after
// reserving a page. No upload, empty reservation and no spent normals.
{
  const sky = createShellPool(new Group(), new Scene(), undefined, () => true);
  const ready = { ...pack(6144), norm: new Float32Array(9), packed: new Uint32Array(6), cut: new Uint32Array(8) };
  const keep = ready.packed, flag = { visible: false, userData: {} };
  const pending = sky.prepare('wall', material, true, true, ready, flag, true);
  assert.equal(pending.next().done, false);
  const page = [...sky.pools.values()][0].pages[0];
  assert.equal(page.ranges.size, 1);
  assert.equal(sky.pending, 0);
  pending.return();
  assert.equal(ready.packed, keep);
  assert.equal(page.ranges.size, 0);
  assert.deepEqual(page.xf, [[0, page.icap]]);
  assert.deepEqual(page.vf, [[0, page.vcap]]);
  const h = sky.prepare('wall', material, true, true, ready, flag, false).next().value;
  assert.equal(h.vs, 0);
  assert.equal(h.is, 0);
  assert.equal(h.vis, flag);
  const second = { ...pack(6144), norm: ready.norm, packed: new Uint32Array(6), cut: ready.cut };
  let firstRead = false;
  second.idx = new Proxy(second.idx, { get(src, k) {
    if (k === '0') firstRead = true;
    return src[k];
  } });
  const job = sky.prepare('wall', material, true, true, second, new Object3D(), true);
  assert.equal(job.next().done, false);
  assert.equal(job.next().done, false);
  assert.equal(firstRead, false, 'a deadline check before the first rebase');
  job.return();
  assert.equal(page.ranges.size, 1);
  assert.ok(second.packed && second.idx[0] === 0);
  sky.free(h);
}
// A worker has already split these triangles. A wall without a second
// reader can keep its own array. A facade, partial view or road cannot.
{
  const scene = new Scene(), root = new Group(), pool = createShellPool(root, scene), seen = new Set(), values = new Map();
  const gl2 = { ...gl, canvas: new EventTarget(), bindBuffer() {},
    bufferSubData(_, offset, array) { if (array.length === 9216) values.set(offset, array.slice()); } };
  const drain = () => {
    for (let pass = 0; pass < 2; pass++) {
      scene.onBeforeRender({ getContext: () => gl2 }, scene, camera);
      for (const { geometry: g } of root.children) for (const a of [...Object.values(g.attributes), g.index]) if (!seen.has(a)) { seen.add(a); a.onUploadCallback(); }
    }
  };
  const ready = () => ({ ...pack(9216), norm: new Float32Array(9), packed: new Int16Array(12), cut: new Uint32Array(8) });
  const stage = (p, spare = ['idx'], facade = false) => pool.prepare('wall', material, true, true, p, new Object3D(), true, spare, facade);
  const finish = job => { let r; do r = job.next(); while (!r.done); return r.value; };
  const pinned = finish(stage(ready(), null));
  const own = ready(), ref = own.idx.slice(), full = finish(stage(own));
  assert.ok(full.vs > 0);
  assert.equal(full.q.at(-1)[2] === own.idx, true, 'do not copy a disposable worker array');
  assert.equal(full.q.at(-1)[3], false, 'do not recycle a worker buffer as scratch');
  const kept = ready(), shared = finish(stage(kept, null, true));
  const view = ready();
  view.idx = new Uint32Array(ref.length + 1).subarray(1);
  view.idx.set(ref);
  const part = finish(stage(view));
  const road = ready(), keptRoad = finish(stage(road, ['col']));
  const small = ready();
  small.idx = Uint16Array.from(ref);
  const wide = finish(stage(small));
  assert.deepEqual(kept.idx, ref);
  assert.deepEqual(view.idx, ref);
  drain();
  for (const r of [full, shared, part, keptRoad, wide]) assert.deepEqual(values.get(r.is*4), ref.map(i => i+r.vs));
  assert.deepEqual(view.idx, ref);
  assert.deepEqual(kept.idx, ref);
  assert.deepEqual(road.idx, ref);
  if (ArrayBuffer.prototype.transfer) assert.equal(own.idx.length, 0);
  for (const r of [full, shared, part, keptRoad, wide]) pool.free(r);

  const next = ready(), job = stage(next);
  let r;
  do { r = job.next(); } while (!r.done && !next.idx[0]);
  assert.equal(r.done, false, 'can stop part way through an owned array');
  job.return();
  if (ArrayBuffer.prototype.transfer) assert.equal(next.idx.length, 0);
  assert.equal(pool.pending, 0);
  const last = finish(stage(ready()));
  assert.equal(last.vs, full.vs);
  drain();
  assert.deepEqual(values.get(last.is*4), ref.map(i => i+last.vs));
  pool.free(last);
  pool.free(pinned);
}
// One crowded corner spans several pauses. Its lowest and highest
// points land in different slices, with a second cell in the same job.
{
  const pos = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 1, 0, -8, 0, 0, 47, 1,
    999, 2, 999, 1000, 2, 999, 999, 3, 1000]);
  const idx = new Uint32Array((3073 + 17) * 3);
  for (let i = 0; i < idx.length; i += 3) idx.set(i < 3073 * 3 ? [0, 1, 2] : [5, 6, 7], i);
  idx[0] = 3; idx[3073 * 3 - 1] = 4;
  const job = groundRuns(pos, idx, true);
  let step;
  do step = job.next(); while (!step.done);
  const [order, cuts] = step.value, box = new Float32Array(cuts.buffer);
  assert.deepEqual(step.value, groundRuns(pos, idx, false).next().value);
  assert.equal(order.length, idx.length);
  assert.equal(cuts.length, 16);
  assert.deepEqual([box[1], box[5], cuts[7]], [-8, 47, 3073 * 3]);
  assert.deepEqual([box[9], box[13], cuts[11], cuts[15]], [2, 3, 3073 * 3, 17 * 3]);
}

// A tile that comes in a fast flight goes up whole, in slices of 3072 indices only. It is cut once the flight is over.
{
  let fast = true;
  const world = new Scene(), group = new Group(), sky = createShellPool(group, world, undefined, () => fast);
  const n = 60, grid = { pos: new Float32Array((n + 1) ** 2 * 3), idx: new Uint16Array(n * n * 6), bs: [300, 0, 300, 430] };
  for (let z = 0, i = 0; z <= n; z++) for (let x = 0; x <= n; x++, i += 3) grid.pos.set([x * 10, 0, z * 10], i);
  for (let z = 0, i = 0; z < n; z++) for (let x = 0; x < n; x++, i += 6) { const a = z * (n + 1) + x; grid.idx.set([a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2], i); }
  const other = sky.prepare('terrain', material, true, false, terrainPack16(), new Object3D(), true); let step;
  do step = other.next(); while (!step.done);
  const job = sky.prepare('terrain', material, true, false, grid, new Object3D(), true); let slices = 0;
  while (!(step = job.next()).done) slices++;
  assert.equal(slices, 7, 'only the indices are sliced');
  const tile = step.value, pass = () => { world.onBeforeRender(renderer, world, camera); for (const m of group.children) { for (const at of [...Object.values(m.geometry.attributes), m.geometry.index]) if (!uploaded.has(at)) { uploaded.add(at); at.onUploadCallback(); } m.onBeforeRender(renderer, world, camera); } };
  values.clear(); pass(); pass(); pass();
  assert.ok(!tile.runs && tile.ok);
  const triangles = a => { const out = []; for (let i = 0; i < a.length; i += 3) out.push(a.slice(i, i + 3).join()); return out.sort(); };
  const whole = triangles([...values.get(tile.is * 4)]);
  // The sorted upload has a fresh array. A page offset must not require
  // another copy, overwrite the terrain input or pin either scratch array.
  const saved = grid.idx.slice(), send = gl.bufferSubData;
  let uploads = 0, sent;
  gl.bufferSubData = (target, off, a) => {
    if (off === tile.is * 4) { uploads++; sent = a; }
    send(target, off, a);
  };
  fast = false;
  try {
    for (let i = 0; i < 400 && !tile.runs; i++) pass();
  } finally {
    gl.bufferSubData = send;
  }
  assert.equal(uploads, 1, 'only the complete sorted indices reach the screen');
  if (ArrayBuffer.prototype.transfer) assert.equal(sent.byteLength, 0, 'release after the landing upload');
  assert.ok(tile.runs.length / 8 > 6, 'cut after the flight');
  const own = [...values.get(tile.is * 4)];
  assert.deepEqual(triangles(own), whole, 'the same triangles, only regrouped');
  for (let o = 0; o < tile.runs.length; o += 8) for (let i = tile.firsts[o + 3]; i < tile.firsts[o + 3] + tile.firsts[o + 7]; i++) {
    const v = (own[i] - tile.vs) * 3, x = grid.pos[v], z = grid.pos[v + 2];
    assert.ok(x >= tile.runs[o] && x <= tile.runs[o + 4] && z >= tile.runs[o + 2] && z <= tile.runs[o + 6]);
  }
  const normal = sky.prepare('terrain', material, true, false, grid, new Object3D(), true);
  do step = normal.next(); while (!step.done);
  const copy = step.value, indices = copy.q.at(-1)[2];
  assert.ok(copy.vs > tile.vs);
  assert.equal(indices.buffer.byteLength, indices.length * 4, 'use the sorted array without a second pooled copy');
  assert.deepEqual([...indices].map(i => i - copy.vs), own.map(i => i - tile.vs));
  sky.free(copy);
  if (ArrayBuffer.prototype.transfer) assert.equal(indices.byteLength, 0, 'release on cancellation');
  assert.deepEqual(grid.idx, saved);
  const old = { ...grid, idx: grid.idx.slice() };
  const next = sky.prepare('terrain', material, true, false, old, new Object3D(), false, ['idx']).next().value;
  if (ArrayBuffer.prototype.transfer) assert.equal(old.idx.length, 0, 'release superseded rows given up by the terrain');
  assert.equal(next.q.at(-1)[2].length, grid.idx.length);
  sky.free(next);
  bound = null;
}

console.log('[PASS] Shell preparation slices, cancellation, Uint16->Uint32 vs=0 terrain widening and visibility');

// A tile can leave and return between the tick and draw. Compare actual
// projection and view matrices, even when Three reuses the camera object.
{
  const cam = new PerspectiveCamera(60, 1, .1, 1200);
  const im = treeInstances(undefined, material, 24576);
  assert.equal(im.count, 0);
  assert.equal(im.instanceMatrix.count, 24576);
  assert.equal(im.instanceMatrix.array.at(-1), 0);
  const p = { im, hs: new Set() }, fill = treePacker([p]);
  function add(x, z) {
    const a = new Float32Array(16);
    a[0] = a[5] = a[10] = a[15] = 1;
    a[12] = x; a[14] = z;
    const h = { p, a, b: [x, 0, z, .1], on: false };
    attachTrees(h);
    return h;
  }
  const front = add(0, -30), back = add(0, 30);
  fill(cam, true);
  assert.deepEqual([im.count, im.instanceMatrix.array[14], p.near], [1, -30, 1]);
  const v = im.instanceMatrix.version;
  fill(cam, true);
  detachTrees(back);
  const side = add(50, -40);
  fill(cam, true);
  assert.equal(im.instanceMatrix.version, v, 'offscreen replacement should not upload');
  detachTrees(side);
  add(0, -180);
  fill(cam, true);
  assert.deepEqual([im.count, im.instanceMatrix.array[30], p.near], [2, -180, 1]);
  detachTrees(front);
  fill(cam, true);
  assert.deepEqual([im.count, im.instanceMatrix.array[14], p.near], [1, -180, 0]);
  add(50, -40);
  fill(cam, true);
  assert.equal(im.count, 1);
  cam.fov = 120;
  cam.updateProjectionMatrix();
  fill(cam, true);
  assert.deepEqual([im.count, im.instanceMatrix.array[14], p.near], [2, -40, 1]);
  fill(cam, false);
  assert.deepEqual([im.count, im.castShadow, p.near], [2, false, 0]);
  cam.rotation.y = Math.PI;
  cam.updateMatrixWorld();
  fill(cam, false);
  assert.equal(im.count, 0);
  assert.deepEqual(im.instanceMatrix.updateRanges, []);
  im.geometry.dispose();
  im.dispose();
}

// Interleaved cancellations create gaps of different sizes in the vertex
// and index buffers. Verify first-fit offsets and full coalescing in both.
{
  const isolated = createShellPool(new Group(), new Scene());
  const slot = i => isolated.prepare('wall', material, true, true, {
    ...pack(3 * (1 + i % 9)), pos: new Float32Array(3 * (3 + i % 7))
  }, new Object3D(), false).next().value;
  const ranges = Array.from({length: 97}, (_, i) => slot(i));
  const { page } = ranges[0];
  const end = list => list.at(-1)[0] + list.at(-1)[1];
  const v = end(page.vf), x = end(page.xf);
  const gaps = (offset, size, capacity) => {
    const out = [];
    let last = 0;
    for (const h of [...page.ranges].sort((a, b) => a[offset] - b[offset])) {
      assert.ok(h[offset] >= last);
      if (h[offset] > last) out.push([last, h[offset] - last]);
      last = h[offset] + h[size];
    }
    if (last < capacity) out.push([last, capacity - last]);
    return out;
  };
  for (let i = 0; i < ranges.length; i++) {
    const h = ranges[i * 41 % ranges.length];
    assert.equal(h.page, page);
    isolated.free(h);
    assert.deepEqual(page.vf, gaps('vs', 'nv', v));
    assert.deepEqual(page.xf, gaps('is', 'ni', x));
    if (i % 6 === 0) {
      const a = page.vf.find(f => f[1] >= h.nv)[0], b = page.xf.find(f => f[1] >= h.ni)[0];
      const j = slot(i * 41 % ranges.length);
      assert.deepEqual([j.vs, j.is], [a, b]);
      isolated.free(j);
    }
  }
  assert.deepEqual(page.vf, [[0, v]]);
  assert.deepEqual(page.xf, [[0, x]]);
  assert.equal(isolated.pending, 0);
}

// Charge GL bytes across both passes and all materials. A partial stream or
// rebased index tail never contributes a draw, even if its slot is reused.
{
  let fast = false, clock = 0, swap = 0;
  const present = batch => {
    for (const show of batch) show();
    clock += swap;
  };
  const scene = new Scene(), root = new Group(), pool = createShellPool(root, scene, present, () => fast, undefined, () => clock);
  const cap = 6 << 20, uploaded = new Set(), writes = [];
  let bytes = 0;
  const r = { ...renderer, info: { render: { frame: 0 } } };
  gl.bufferSubData = (_, off, data) => {
    assert.ok(data.length > 0);
    writes.push({ off, len: data.byteLength, first: data[0], last: data.at(-1) });
    bytes += data.byteLength;
  };
  const add = (kind, n, indices) => {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < pos.length; i++) pos[i] = i;
    return pool.prepare(kind, material, true, true, {
      pos, idx: Uint32Array.from({ length: indices }, (_, i) => i % n), bs: [0, 0, 0, 2]
    }, new Object3D(), false).next().value;
  };
  function draw() {
    bytes = writes.length = 0;
    scene.onBeforeRender(r, scene, camera);
    r.info.render.frame++;
    for (const m of root.children) {
      for (const attr of [m.geometry.attributes.position, m.geometry.index]) {
        if (!uploaded.has(attr)) { uploaded.add(attr); attr.onUploadCallback(); }
      }
      m.onBeforeShadow(r, scene, camera, camera);
      const shadows = m._multiDrawCount;
      m.onBeforeRender(r, scene, camera);
      assert.equal(m._multiDrawCount, shadows);
    }
    assert.ok(bytes <= cap, 'shell uploads in one frame: ' + bytes + ' > ' + cap);
    return root.children.map(m => m._multiDrawCount);
  }
  const large = add('wall', 600000, 3), other = add('road', 9, 9);
  assert.deepEqual(draw(), [0, 0]); // allocate the two pages
  assert.equal(bytes, 0);
  assert.deepEqual(draw(), [0, 0]);
  assert.equal(bytes, cap);
  assert.deepEqual(writes, [{ off: 0, len: cap, first: 0, last: cap / 4 - 1 }]);
  assert.deepEqual(draw(), [1, 1]);
  assert.deepEqual(writes[0], { off: cap, len: 7200000 - cap, first: cap / 4, last: 1799999 });
  assert.equal(bytes, 7200000 - cap + 12 + 144);
  pool.free(large); pool.free(other);

  // Leave only 12 bytes for the second range's rebased indices, cancel
  // before the next pass and immediately reuse the same allocation.
  const prefix = add('wall', 3, 3), partial = add('wall', 524283, 9);
  assert.deepEqual(draw(), [1, 0]);
  assert.equal(bytes, cap);
  assert.deepEqual(writes.at(-1), { off: 12, len: 12, first: 3, last: 5 });
  pool.free(partial);
  const replace = add('wall', 3, 3);
  assert.equal(replace.vs, partial.vs);
  assert.deepEqual(draw(), [2, 0]);
  assert.equal(bytes, 48);
  assert.deepEqual(writes.at(-1), { off: 12, len: 12, first: 3, last: 5 });
  pool.free(prefix); pool.free(replace);

  for (let cycle = 0; cycle < 2; cycle++) {
    const first = add('wall', 3, 3), tail = add('wall', 524283, 9);
    assert.deepEqual(draw(), [1, 0]);
    assert.equal(bytes, cap);
    assert.deepEqual(writes.at(-1), { off: 12, len: 12, first: 3, last: 5 });
    assert.deepEqual(draw(), [2, 0]);
    assert.deepEqual(writes, [{ off: 24, len: 24, first: 6, last: 11 }]);
    assert.equal(tail.ok, 1);
    pool.free(first); pool.free(tail);
  }

  const masks = new Set(), disposed = new Set(), map = new Group();
  const visual = createTilePresentation(scene, pool, node => {
    for (const h of node.userData.shell || []) h.p ? detachTrees(h) : pool.free(h);
  }, object => {
    if (!object) return;
    assert.ok(!disposed.has(object), 'disposed a visual twice');
    disposed.add(object);
  }, (e, on) => on ? masks.add(e.tx) : masks.delete(e.tx));
  const tree = () => ({ p: { hs: new Set() } });
  function stage(tx, handles, old, terrain) {
    const node = terrain ? handles[0].vis : new Group();
    const e = terrain ? { tx, tz: 0, mesh: node, lakeMesh: new Mesh() } : { tx, tz: 0, group: node };
    node.userData.shell = handles;
    map.add(node);
    if (terrain) map.add(e.lakeMesh);
    for (const h of handles) if (h.p) h.p.hs.add(h);
    visual.replace(e, old, terrain ? 1000 : 500);
    return e;
  }
  // At a teleport, the nearest tile wins even if a large distant wall was
  // queued first. Neither that wall nor the new tree should leak through.
  const farTree = tree(), far = stage(6, [add('wall', 530000, 3), add('road', 3, 3), farTree]);
  const near = stage(0, [add('road', 3, 3)]);
  assert.equal(masks.size, 0);
  assert.deepEqual(draw(), [0, 1]);
  assert.deepEqual([...masks], [0]);
  assert.ok(!isTilePresented(undefined) && !isTilePresented(far) && isTilePresented(near));
  assert.ok(!far.group.visible && !farTree.p.hs.size);
  assert.deepEqual(draw(), [1, 2]);
  assert.ok(far.group.visible && farTree.p.hs.has(farTree));
  assert.ok(!farTree.p.d, 'no forest upload for an unrevealed or culled patch');
  farTree.on = true; // becomes visible during treeFill
  assert.deepEqual([...masks], [0, 6]);
  visual.evict(far);
  assert.equal(farTree.p.d, 1, 'eviction unpacks a visible patch');
  assert.ok(!farTree.on && !farTree.p.hs.has(farTree));

  // Double replacement: partial B never appears, A remains until all of C is
  // ready. Only C lives under the CPU query root during that transition.
  const interim = stage(0, [add('road', 40000, 3), add('wall', 490000, 3)], near);
  assert.deepEqual(draw(), [0, 1]);
  assert.equal(near.group.parent, scene);
  assert.ok(!interim.group.visible);
  assert.ok(isTilePresented(interim), 'keep decorations mounted on the previous drawn host');
  const last = stage(0, [add('wall', 530000, 3)], interim);
  assert.deepEqual(map.children, [last.group]);
  assert.ok(disposed.has(interim.group));
  assert.deepEqual(draw(), [0, 1]);
  assert.ok(!disposed.has(near.group) && masks.has(0));
  assert.deepEqual(draw(), [1, 0]);
  assert.ok(disposed.has(near.group) && last.group.visible);
  visual.evict(last);

  // Paused cameras should not need to redraw the scene to settle uploads.
  const still = stage(0, [add('wall', 530000, 3)]);
  assert.ok(!isTilePresented(still));
  bytes = 0;
  assert.ok(pool.advance(r, camera));
  assert.equal(bytes, cap);
  assert.ok(!isTilePresented(still));
  bytes = 0;
  assert.ok(pool.advance(r, camera));
  assert.ok(bytes > 0 && bytes < cap && isTilePresented(still));
  assert.equal(pool.pending, 0);
  visual.evict(still);

  // A burst of small tiles must not all change the skyline in a single
  // fast frame. Old generations remain visible, with no lost jobs.
  const burst = [1,2,3,4,5,6,7].map(tx => stage(tx, [add('wall', 3, 3)]));
  draw();
  assert.ok(burst.every(isTilePresented));
  const nextBurst = burst.map(b => stage(b.tx, [add('wall', 3, 3), tree()], b));
  fast = true;
  draw();
  assert.equal(nextBurst.filter(b => !b.waiting).length, 3);
  for (const e of nextBurst) {
    assert.ok(isTilePresented(e));
    assert.equal(e.group.visible, !e.waiting);
    assert.equal(!!e.back, !!e.waiting);
  }
  // A second pass with the same frame id cannot spend the cap again.
  --r.info.render.frame;
  draw();
  assert.equal(pool.pending, 4);
  const cancel = nextBurst.find(b => b.waiting);
  visual.evict(cancel);
  assert.ok(!cancel.group.userData.shell[1].p.d, 'cancelled trees never reach the GPU');
  assert.ok(!masks.has(cancel.tx));
  draw();
  assert.equal(pool.pending, 0);
  for (const e of nextBurst) if (e !== cancel) {
    assert.ok(e.group.visible && !e.back);
    visual.evict(e);
  }
  // Count a crown, trunk and far draw of the same rows only once.
  // A forest uses the entire fast reveal allowance on entry and exit.
  const wood = n => {
    const a = new Float32Array(n * 16), lod = {};
    return ['pineC', 'pineT', 'farC'].map(treeSlot => ({ p: { im: { treeSlot }, hs: new Set() }, a, lod }));
  };
  const light = stage(1, [add('wall', 3, 3), ...wood(80)]);
  const grove128 = stage(2, [add('wall', 3, 3), ...wood(128)]);
  const hill = stage(3, [add('wall', 3, 3), ...wood(600)]);
  const edge = stage(4, [add('wall', 3, 3)]);
  draw();
  assert.ok(!light.waiting && !grove128.waiting && hill.waiting && edge.waiting);
  draw();
  assert.ok(!hill.waiting && edge.waiting);
  const bare = stage(3, [add('wall', 3, 3)], hill);
  draw();
  assert.ok(!bare.waiting && disposed.has(hill.group) && edge.waiting);
  draw();
  assert.ok(!edge.waiting);
  for (const e of [light, grove128, bare, edge]) visual.evict(e);
  assert.equal(pool.pending, 0);
  // A tree-only tile never waits for page uploads. It still costs a full
  // reveal when a new generation retires all of its trees.
  const forest = stage(1, wood(256));
  assert.ok(forest.group.visible && !forest.waiting);
  const clearing = stage(1, [add('wall', 3, 3)], forest);
  const nextEdge = stage(2, [add('wall', 3, 3)]);
  draw();
  assert.ok(!clearing.waiting && disposed.has(forest.group));
  assert.ok(nextEdge.waiting, 'retiring an immediately visible forest consumes the fast reveal budget');
  draw();
  assert.ok(!nextEdge.waiting);
  visual.evict(clearing);
  visual.evict(nextEdge);
  assert.equal(pool.pending, 0);

  // A slow skyline swap reduces the following frame's batch. While
  // recovering, even the frame that grants an increase keeps its old cap.
  const landing = Array.from({ length: 28 }, (_, i) => stage(i, [add('wall', 3, 3)]));
  function step(cost, count) {
    swap = cost;
    const before = pool.pending;
    draw();
    assert.equal(before - pool.pending, count);
    --r.info.render.frame;
    draw();
    assert.equal(before - pool.pending, count, 'second pass spent the next frame’s quota');
  }
  step(1.1, 3);
  step(1.6, 2);
  step(.6, 1);
  for (const n of [1, 2]) for (let i = 0; i < 4; i++) step(.2, n);
  step(2.5, 3);
  step(.2, 1);
  // A whole forest is heavier than the reduced quota. It must still
  // get a turn, even with other ready buildings in the same frame.
  const forestTile = stage(0, [add('wall', 3, 3), ...wood(600)]);
  step(.6, 1);
  assert.ok(!forestTile.waiting);
  visual.evict(forestTile);
  fast = false;
  draw();
  assert.ok(landing.every(isTilePresented));
  assert.equal(pool.pending, 0);
  for (const e of landing) visual.evict(e);
  swap = 0;

  fast = true;
  // One larger replacement at a time in flight. No tree is visible
  // ahead of its road even on a second render in the same frame.
  const street = [1,2,3].map(tx => stage(tx, [add('wall', 3, 3)]));
  draw();
  const dense = street.map(s => stage(s.tx, [add('wall', 3, 3), ...Array.from({ length: 8 }, tree)], s));
  draw();
  const visible = () => dense.filter(e => !e.waiting).length;
  assert.equal(visible(), 1);
  --r.info.render.frame;
  draw();
  assert.equal(visible(), 1);
  for (const e of dense) {
    assert.ok(isTilePresented(e));
    for (const h of e.group.userData.shell.slice(1)) assert.equal(h.p.hs.has(h), !e.waiting);
  }
  draw();
  assert.equal(visible(), 2);
  fast = false;
  draw();
  assert.equal(visible(), 3);
  for (const e of dense) visual.evict(e);
  assert.equal(pool.pending, 0);

  // Flying out of a dense street is expensive in the other direction:
  // each replacement has only one range, but retires a full set of trees.
  const blocks = [1, 2, 3].map(tx => stage(tx, [add('wall', 3, 3), ...Array.from({ length: 8 }, tree)]));
  draw();
  fast = true;
  const lighter = b => stage(b.tx, [add('wall', 3, 3)], b);
  const receding = blocks.map(lighter);
  // Superseding a waiting wall must still count the older visible block.
  receding[0] = lighter(receding[0]);
  for (let i = 1; i <= 3; i++) {
    draw();
    assert.equal(pool.pending, 3 - i);
    for (const [j, e] of receding.entries()) {
      assert.ok(isTilePresented(e));
      assert.equal(e.group.visible, j < i);
      assert.ok(e.back === (j < i ? null : blocks[j]));
      for (const h of blocks[j].group.userData.shell.slice(1)) assert.equal(h.p.hs.has(h), j >= i);
    }
    --r.info.render.frame;
    draw();
    assert.equal(pool.pending, 3 - i, 'shadow pass uses the same frame allowance');
  }
  fast = false;
  for (const e of receding) visual.evict(e);

  // Terrain and its lake transition together. Eviction must free both the
  // waiting generation and the one being drawn, including unuploaded bytes.
  const tile = stage(2, [add('terrain', 3, 3)], null, true);
  assert.equal(pool.advance(r, camera), false, 'new pages require a first draw');
  draw();
  assert.ok(!tile.lakeMesh.visible && !masks.has(2));
  assert.deepEqual(draw(), [0, 0, 1]);
  assert.ok(tile.lakeMesh.visible && masks.has(2));
  const next = stage(2, [add('terrain', 530000, 3)], tile, true);
  assert.ok(!next.lakeMesh.visible && tile.lakeMesh.visible);
  visual.evict(next);
  assert.equal(pool.pending, 0);
  assert.ok(disposed.has(next.lakeMesh.geometry) && disposed.has(tile.lakeMesh.geometry));
  // A lake (1), a new wall replacing four parts (1+4), and a small
  // street (3) can share a draw. Do not make the lake wait on its own.
  const row = (tx, n, prior) => stage(tx, [add('wall', 3, 3), ...Array.from({ length: n - 1 }, tree)], prior);
  const busy = row(1, 4);
  draw();
  assert.ok(busy.group.visible);
  fast = true;
  const lake = tx => stage(tx, [add('terrain', 3, 3)], null, true);
  const mixed = [lake(0), row(1, 1, busy), row(2, 3), row(3, 2), row(4, 2), row(5, 4), lake(6)];
  for (const count of [3, 6, 7]) {
    draw();
    assert.equal(pool.pending, mixed.length - count, 'spread street changes across flight frames');
    --r.info.render.frame;
    draw();
    assert.equal(disposed.has(busy.group), count >= 2);
    for (const [i, e] of mixed.entries()) {
      const node = e.group || e.mesh;
      assert.equal(node.visible, i < count);
      assert.equal(masks.has(i), i < count || i === 1);
      if (e.lakeMesh) assert.equal(e.lakeMesh.visible, i < count);
      for (const h of node.userData.shell) if (h.p) assert.equal(h.p.hs.has(h), i < count);
    }
  }
  fast = false;
  for (const e of mixed) visual.evict(e);
  // A three-part street replacing three can no longer fit beside a
  // five-part arrival. The closer street wins in both directions, even
  // if the farther upload reached the queue first.
  for (const replaceAt of [0, 1]) {
    const prior = row(replaceAt, 3);
    draw();
    fast = true;
    const enter = tx => tx === replaceAt ? row(tx, 3, prior) : row(tx, 5);
    const later = enter(1), first = enter(0);
    draw();
    assert.ok(first.group.visible && !later.group.visible);
    assert.equal(disposed.has(prior.group), replaceAt === 0);
    assert.equal(isTilePresented(later), replaceAt === 1);
    --r.info.render.frame;
    draw();
    assert.equal(pool.pending, 1, 'same shadow and main pass');
    draw();
    assert.ok(later.group.visible && disposed.has(prior.group));
    fast = false;
    visual.evict(first);
    visual.evict(later);
  }
  // A terrain mesh has no group. Its outgoing range still counts.
  for (const replace of [false, true]) {
    const previous = replace ? lake(0) : null;
    if (previous) draw();
    fast = true;
    const shore = stage(0, [add('terrain', 3, 3)], previous, true);
    const block = row(1, 8);
    draw();
    assert.ok(shore.mesh.visible && shore.lakeMesh.visible);
    assert.equal(block.waiting === true, replace);
    if (previous) {
      assert.ok(disposed.has(previous.lakeMesh.geometry));
      draw();
    }
    assert.ok(block.group.visible);
    fast = false;
    visual.evict(shore);
    visual.evict(block);
  }
  assert.equal(map.children.length + scene.children.length + masks.size, 0);
  assert.ok(draw().every(n => n === 0));
  assert.equal(bytes, 0);
  console.log('[PASS] Shell GL cap, close pavement first, atomic generation swaps, terrain, cancellation and recycling');

  // Several walls share one draw. The map can be older than the contents
  // of that draw, even if the geometry, index buffer and camera never moved.
  root.name = 'chunk-streamer';
  scene.add(root);
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.position.set(0, 0, 20);
  let saved = [], active = [], time = 10000;
  const key = h => h.page.m.id + '/' + h.is * 4;
  function pass(light, list) {
    const s = light.shadow;
    light.updateMatrixWorld();
    light.target.updateMatrixWorld();
    s.updateMatrices(light);
    s.getViewport(0);
    for (const m of root.children) if (m.castShadow && m.layers.test(s.camera.layers)) {
      m.onBeforeShadow(r, scene, camera, s.camera);
      for (let i = 0; i < m._multiDrawCount; i++) list.push(m.id + '/' + m._multiDrawStarts[i]);
    }
    s.needsUpdate = false;
  }
  // The cache and the sun each own a depth buffer. Losing either buffer
  // makes the live pass draw the walls until a copy is possible again.
  const buffers = new WeakMap();
  let read, cached, copies = 0;
  const shadowGl = {
    bindFramebuffer(target, buffer) { read = buffer; },
    blitFramebuffer() {
      assert.ok(read && read === buffers.get(cached) && read !== buffers.get(sun.shadow.map));
      copies++;
      active.push(...saved);
    },
  };
  const kept = createStillShadow({ THREE, scene, sun, renderer: {
    domElement: {}, getContext: () => shadowGl,
    properties: { get: t => ({ __webglFramebuffer: buffers.get(t) }) }, state: { buffers: { depth: { getReversed: () => false } } },
    initRenderTarget(t) { buffers.set(t, {}); },
    shadowMap: { enabled: true, render([light]) { cached = light.shadow.map; pass(light, saved = []); } },
  } });
  function check(want, dt = 16) {
    const now = performance.now;
    try {
      time += dt;
      performance.now = () => time;
      kept.update(1, time);
      // A late upload can finish here, after the shadow update.
      scene.onBeforeRender(r, scene, camera);
      r.info.render.frame++;
      pass(sun, active = []);
      assert.deepEqual(active.sort(), want.map(key).sort(), 'each current wall casts once');
    } finally { performance.now = now; }
  }
  const aw = add('wall', 3, 3), a = stage(0, [aw]);
  for (let i = 0; i < 4; i++) check([aw]);
  assert.equal(kept.count, 1);
  const bw = add('wall', 3, 3), b = stage(1, [bw]);
  check([aw, bw]); check([aw, bw], 200);
  visual.evict(a);
  check([bw]); check([bw], 200);
  const cw = add('wall', 3, 3), c = stage(1, [cw], b);
  assert.equal(cw.is, aw.is);
  check([cw]); check([cw], 200);
  const held = kept.count;
  const dw = add('wall', 3, 3);
  dw.x = 1800;
  const d = stage(4, [dw]);
  check([cw], 600);
  visual.evict(d);
  // A large sphere can touch the map while the tile box misses it.
  const wide = add('wall', 3, 3);
  wide.x = 14; wide.rad = 14;
  wide.box = [9, -8, -8, 19, 8, 8];
  const outside = stage(3, [wide]);
  check([cw], 300);
  visual.evict(outside);
  for (let i = 0; i < 32; i++) check([cw]);
  assert.equal(kept.count, held, 'distant changes leave the near map alone');
  assert.ok(copies > 0 && read === buffers.get(sun.shadow.map), 'return the read binding to the sun');
  // A sliced tile can be uploaded while the streamer still hides it.
  const ew = add('wall', 3, 3);
  ew.vis.visible = false;
  check([cw], 200);
  assert.equal(ew.q, null);
  ew.vis.visible = true;
  const e = stage(3, [ew]);
  check([cw, ew]);
  assert.equal(kept.count, held + 1);
  const previousCopies = copies;
  buffers.delete(sun.shadow.map);
  check([cw, ew]);
  assert.equal(copies, previousCopies, 'missing target draws the live shell exactly once');
  assert.equal(sun.shadow.camera.userData.shellCopy, 0);
  buffers.set(sun.shadow.map, {});
  check([cw, ew], 200);
  assert.equal(copies, previousCopies + 1, 'the replacement target can receive the cached shell');
  // Streamer packs det in wall. Fast flight hides it without replacing the tile.
  const fw = add('wall', 3, 3), f = stage(0, [fw]);
  f.group.userData.det = fw.vis;
  const tiles = new Map([[0, f]]);
  const zh = createZeroHitch({ scene, camera, renderer: {
    properties: { get: () => ({ currentProgram: null }) }, extensions: { has: () => true }, compile: () => [], shadowMap: { enabled: true },
  } });
  check([cw, ew, fw]); check([cw, ew, fw], 200);
  zh.cullChunkDetails(tiles, camera, 520, true);
  check([cw, ew]); check([cw, ew], 200);
  zh.cullChunkDetails(tiles, camera, 520, false);
  check([cw, ew, fw]);
  const updates = kept.count;
  for (let i = 0; i < 16; i++) {
    zh.cullChunkDetails(tiles, camera, 520, false);
    check([cw, ew, fw]);
  }
  assert.equal(kept.count, updates + 1);
  const orbit = camera.clone();
  for (const x of [679, 681]) {
    for (let i = 0; i < 360; i++) {
      const a = i * Math.PI / 180;
      orbit.position.set(x + 7.25 * Math.cos(a), 27, 100 + 7.25 * Math.sin(a));
      zh.cullChunkDetails(tiles, orbit, 520, false, x, 100);
      assert.equal(fw.vis.visible, x === 679, 'turning alone does not switch a tile');
    }
    check(x === 679 ? [cw, ew, fw] : [cw, ew]);
  }
  zh.dispose();
  visual.evict(f);
  assert.equal(fw.vis.userData.shellShade, undefined);
  visual.evict(e);
  visual.evict(c);
  check([], 200);
  console.log('[PASS] Shell shadows follow late uploads, replacement, eviction and slot reuse');
}

// Shop categories can arrive before the first draw, part way through the
// colour data, during a hold for other materials, or after a shop is visible.
{
  const scene = new Scene(), root = new Group(), pool = createShellPool(root, scene);
  const uploads = [], live = new Set(), cap = 6 << 20;
  const r = { ...renderer, info: { render: { frame: 0 } } };
  gl.bufferSubData = (_, off, data) => uploads.push([off, data.byteLength, data[0]]);
  function draw() {
    uploads.length = 0;
    ++r.info.render.frame;
    scene.onBeforeRender(r, scene, camera);
    for (const m of root.children) {
      for (const attr of [...Object.values(m.geometry.attributes), m.geometry.index]) {
        if (!live.has(attr)) { live.add(attr); attr.onUploadCallback(); }
      }
      m.onBeforeRender(r, scene, camera);
    }
    assert.ok(uploads.reduce((sum, [, size]) => sum + size, 0) <= cap);
  }
  const shop = (n = 4) => pool.prepare('shop', material, true, false, {
    ...pack(6), pos: new Float32Array(3*n), col: new Float32Array(3*n).fill(.5),
  }, new Object3D(), false).next().value;
  const colors = (h, tag) => new Float32Array(3*h.nv).fill(tag);
  const first = shop(), second = shop();
  pool.recolor(second, colors(second, -12));
  draw(); draw();
  assert.deepEqual(uploads.filter(a => a.at(-1) === -12), [[48, 48, -12]]);
  pool.recolor(first, colors(first, -4));
  pool.recolor(first, colors(first, -6));
  assert.equal(pool.pending, 1);
  draw();
  assert.deepEqual(uploads, [[0, 48, -6]]);
  assert.equal(root.children[0]._multiDrawCount, 2);
  pool.recolor(second, colors(second, -7));
  pool.free(second);
  const reused = shop();
  assert.equal(reused.vs, second.vs);
  pool.recolor(second, colors(second, -8));
  draw();
  assert.deepEqual(uploads[1], [48, 48, .5], 'a stale callback cannot write to the recycled slot');
  pool.free(first); pool.free(reused);

  const large = shop(262148), tail = shop(524288);
  pool.stage([large, tail], 0, 0, 500, () => { large.ok = tail.ok = 1; });
  draw(); draw();
  assert.deepEqual(uploads.at(-1), [0, cap / 2 - 48, .5]);
  pool.recolor(large, colors(large, -9));
  draw();
  assert.deepEqual(uploads[0], [0, cap / 2 + 48, -9], 'rewrites the whole colour stream');
  assert.equal(large.q, null);
  assert.equal(large.ok, 0, 'a fully written range still waits for the rest of the tile');
  pool.recolor(large, colors(large, -10));
  draw();
  assert.equal(large.ok, 0);
  for (let i = 0; i < 4 && pool.pending; ++i) draw();
  assert.equal([large, tail].every(h => h.ok && !h.q), true);
  assert.equal(pool.pending, 0);
  console.log('[PASS] Storefront colour jobs coalesce without releasing a tile or writing stale ranges');
}

// A cold start makes no city draw before the transition. Use Three's real
// attribute cache so accidentally allocating a fresh VBO on frame one fails.
{
  const { WebGLAttributes } = await import('three/src/renderers/webgl/WebGLAttributes.js');
  const root = new Group(), scene = new Scene(), pool = createShellPool(root, scene);
  const cap = 6 << 20, slots = new Map([[34962, {}], [34963, {}]]), old = new Map(slots);
  const bytes = [0], queue = [];
  let created = 0;
  const gl = {
    ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, COPY_WRITE_BUFFER: 36663,
    FLOAT: 5126, UNSIGNED_INT: 5125, canvas: new EventTarget(), isContextLost: () => false,
    getParameter: k => slots.get(k - 2), createBuffer: () => ({ id: ++created }),
    bindBuffer: (target, b) => slots.set(target, b),
    bufferData(target, size) { slots.get(target).bytes = size.byteLength ?? size; },
    bufferSubData(target, off, data) {
      assert.ok(off + data.byteLength <= slots.get(target).bytes);
      bytes[bytes.length - 1] += data.byteLength;
    },
  };
  const r = { getContext: () => gl, info: { render: { frame: 0 } } };
  const batch = ['wall', 'road'].map(kind => pool.prepare(kind, material, true, true, {
    ...pack(3), pos: new Float32Array(cap / 4),
  }, new Object3D(), false).next().value);
  pool.stage(batch, 0, 0, 500, () => { for (const h of batch) h.ok = 1; });
  const prime = pool.prime(r, camera, cb => queue.push(cb));
  for (const [target, buffer] of old) assert.equal(slots.get(target), buffer, 'restore active VAO bindings');
  assert.equal(created, 4);
  for (let i = 0; i < 2; i++) {
    assert.equal(queue.length, 1);
    bytes.push(0);
    queue.shift()();
    await Promise.resolve();
    assert.ok(batch.every(h => !h.ok), 'the index tail is still pending');
  }
  await prime;
  await pool.prime(r, camera, () => assert.fail('prime must be one-shot'));
  assert.deepEqual(bytes, [0, cap, cap]);
  bytes.push(0);
  scene.onBeforeRender(r, scene, camera);
  assert.deepEqual(bytes, [0, cap, cap, 24], 'only the remaining bytes on the first actual draw');
  assert.equal(pool.pending, 0);
  const update = cache => {
    for (const mesh of root.children) {
      const g = mesh.geometry;
      for (const at of [g.attributes.position, g.index]) {
        cache.update(at, at === g.index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER);
        assert.equal(cache.get(at).type, at === g.index ? gl.UNSIGNED_INT : gl.FLOAT);
        assert.equal(cache.get(at).bytesPerElement, 4);
      }
      mesh.onBeforeRender(r, scene, camera);
      assert.equal(mesh._multiDrawCount, 1, 'wall and road on the first draw');
    }
  };
  update(WebGLAttributes(gl));
  assert.equal(created, 4, 'Three reused every prewarmed buffer');
  gl.canvas.dispatchEvent(new Event('webglcontextlost'));
  update(WebGLAttributes(gl));
  assert.equal(created, 8, 'a restored context does not reuse lost VBOs');
  console.log('[PASS] Cold first city draw, startup upload budget, VAO bindings and context reset');
}

// Empty pages are released after EMPTY_MS (phone memory, src/shell-pool.js sweep); a page in use is kept.
{
  const { EMPTY_MS } = await import('../src/shell-pool.js');
  let t = 0;
  const root2 = new Group(), pool2 = createShellPool(root2, new Scene(), null, null, null, () => t);
  const a = pool2.prepare('wall', material, true, true, pack(3), new Object3D(), false).next().value;
  const b = pool2.prepare('glass', material, true, true, pack(3), new Object3D(), false).next().value;
  assert.equal(root2.children.length, 2);
  pool2.free(a); t += EMPTY_MS - 1; pool2.sweep();
  assert.equal(root2.children.length, 2, 'a page empty for less than EMPTY_MS stays');
  t += 2; pool2.sweep();
  assert.equal(root2.children.length, 1, 'an empty page is released');
  assert.equal([...pool2.pools.values()].reduce((n, p) => n + p.pages.length, 0), 1);
  t += EMPTY_MS * 3; pool2.sweep();
  assert.equal(root2.children.length, 1, 'a page in use is kept');
  const c = pool2.prepare('wall', material, true, true, pack(3), new Object3D(), false).next().value;
  assert.ok(c && root2.children.length === 2, 'the next tile makes a new page');
  pool2.free(b); pool2.free(c);
  console.log('[PASS] Empty shell pages are released after', EMPTY_MS / 1000, 's');
}

// Pages start small. Random tiles come and go on a GL that keeps real bytes, and every tile keeps its own.
{
  const root = new Group(), scene = new Scene(), pool = createShellPool(root, scene), slots = new Map(), live = new Set();
  const { WebGLAttributes } = await import('three/src/renderers/webgl/WebGLAttributes.js');
  const A = 34962, E = 34963, R = 36662, W = 36663, view = d => new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
  let copied = 0;
  const gl = {
    canvas: new EventTarget(), COPY_READ_BUFFER: R, COPY_WRITE_BUFFER: W, getParameter: k => slots.get(k - 2),
    ARRAY_BUFFER: A, FLOAT: 5126, UNSIGNED_INT: 5125, isContextLost: () => false,
    createBuffer: () => { const b = {}; live.add(b); return b; }, deleteBuffer: b => live.delete(b), ELEMENT_ARRAY_BUFFER: E,
    bindBuffer(t, b) { if (b && (t === A || t === E)) b.kind ??= t; slots.set(t, b); }, // the first target decides what a buffer may hold
    bufferData(t, d) { slots.get(t).data = new Uint8Array(d).fill(0xEE); }, // new storage holds nothing useful
    bufferSubData(t, off, d) { slots.get(t).data.set(view(d), off); },
    copyBufferSubData(a, b, x, y, n) { copied += n; assert.equal(slots.get(a).kind === E, slots.get(b).kind === E, 'indices only go to index buffers'); assert.ok(x + n <= slots.get(a).data.length && y + n <= slots.get(b).data.length); slots.get(b).data.set(slots.get(a).data.subarray(x, x + n), y); },
  };
  const r = { getContext: () => gl, info: { render: { frame: 0 } } }, rendered = WebGLAttributes(gl);
  const buffers = () => new Set([...pool.pools.values()].flatMap(p => p.pages.flatMap(page => [...page.buf.values()])));
  const draw = () => {
    scene.onBeforeRender(r, scene, camera); r.info.render.frame++;
    for (const m of root.children) {
      for (const at of [...Object.values(m.geometry.attributes), m.geometry.index])
        rendered.update(at, at === m.geometry.index ? E : A);
      m.onBeforeRender(r, scene, camera);
    }
  };
  let seed = 7; const rnd = n => (seed = Math.imul(seed, 48271) >>> 0) % n;
  const tiles = []; let grown = 0, small = Infinity;
  for (let step = 0; step < 220; step++) {
    if (tiles.length > 14 || tiles.length && rnd(3) === 0) pool.free(tiles.splice(rnd(tiles.length), 1)[0].h);
    else {
      const n = 3 + rnd(step % 40 ? 9000 : 200000), pos = Float32Array.from({ length: n * 3 }, () => rnd(1e6)), idx = Uint32Array.from({ length: 3 + rnd(n * 2) }, () => rnd(n));
      const h = pool.prepare('wall', material, true, true, { pos, idx, bs: [0, 0, 0, 2] }, new Object3D(), false).next().value;
      tiles.push({ h, pos, idx });
    }
    if (rnd(2)) draw();
    const page = root.children[0] && [...pool.pools.values()][0].pages[0];
    if (page) { small = Math.min(small, page.vcap); grown = Math.max(grown, page.vcap); assert.ok(page.vcap <= page.max.vcap && page.icap <= page.max.icap); }
    if (step % 20 && step !== 219) continue;
    while (pool.pending) draw();
    for (const { h, pos, idx } of tiles) {
      const { buf, m } = h.page, P = buf.get(m.geometry.attributes.position), I = buf.get(m.geometry.index);
      assert.equal(rendered.get(m.geometry.attributes.position).buffer, P);
      assert.equal(rendered.get(m.geometry.index).buffer, I);
      assert.ok(Buffer.from(view(pos)).equals(Buffer.from(P.data.subarray(h.vs * 12, (h.vs + h.nv) * 12))), 'vertices survive growth');
      assert.ok(Buffer.from(view(idx.map(i => i + h.vs))).equals(Buffer.from(I.data.subarray(h.is * 4, (h.is + h.ni) * 4))), 'indices survive growth');
      assert.equal(P.data.length, h.page.vcap * 12); assert.equal(I.data.length, h.page.icap * 4);
    }
  }
  assert.ok(grown > small, 'the page grew'); assert.deepEqual(live, buffers(), 'only current buffers are live');
  console.log('[PASS] Shell pages grow from', small, 'to', grown, 'vertices');

  // A page needs both slots. Do not copy its vertex buffers only to
  // discover the indices would run past the page limit.
  const glass = (nv, ni) => pool.prepare('glass', material, true, false, {
    pos: new Float32Array(nv * 3), idx: new Uint32Array(ni), bs: [0, 0, 0, 2],
  }, new Object3D(), false).next().value;
  const head = glass(3, 3), page = head.page;
  draw(); draw();
  const { vcap, icap } = page;
  copied = 0;
  const other = glass(vcap, page.max.icap);
  assert.notEqual(other.page, page);
  assert.equal(copied, 0, 'do not grow a page a tile cannot use');
  assert.equal(page.vcap, vcap);
  pool.free(other);

  // Only the first triangle has to survive the copy. Its trailing
  // free space may be thousands of times larger than the triangle.
  const fit = glass(vcap, icap);
  assert.equal(fit.page, page);
  assert.equal(copied, 3 * 12 + 3 * 4, 'copy the live prefix once even on an ordinary page');
  draw();
  for (const at of [page.m.geometry.attributes.position, page.m.geometry.index])
    assert.equal(rendered.get(at).buffer, page.buf.get(at));
  pool.free(head); pool.free(fit);
  copied = 0;
  const reuse = glass(page.vcap + 3, page.icap + 3);
  assert.equal(reuse.page, page);
  assert.equal(copied, 0, 'empty pages can be resized without preserving data');
  pool.free(reuse);
  assert.deepEqual(live, buffers());

  // A driver can refuse a replacement after the vertex reservation.
  // Keep the visible mesh intact, and give the unused slot back.
  const fixed = glass(3, 3), create = gl.createBuffer;
  draw(); draw();
  const boundElement = create(), index = page.m.geometry.index;
  gl.bindBuffer(E, boundElement);
  let left = 1;
  gl.createBuffer = () => left-- ? create() : null;
  assert.equal(glass(page.vcap, page.icap), null);
  gl.createBuffer = create;
  assert.equal(page.m.geometry.index, index);
  assert.equal(page.ranges.size, 1);
  assert.deepEqual(page.vf, [[3, page.vcap - 3]]);
  assert.deepEqual(page.xf, [[3, page.icap - 3]]);
  assert.equal(slots.get(R), null); assert.equal(slots.get(W), null);
  const retry = glass(3, page.icap);
  assert.equal(retry.vs, 3);
  assert.equal(slots.get(E), boundElement, 'leave another VAO alone');
  gl.deleteBuffer(boundElement);
  draw(); draw();
  pool.free(fixed); pool.free(retry);
  assert.deepEqual(live, buffers());

  // The pool owns prewarmed buffers. Keep the first upload intact,
  // resize with an upload in flight, then recolour the waiting range.
  const warm = createShellPool(new Group(), new Scene()), cache = WebGLAttributes(gl);
  const put = (nv, ni, value) => warm.prepare('shop', material, true, false, {
    pos: new Float32Array(nv * 3).fill(value), col: new Float32Array(nv * 3).fill(value),
    idx: new Uint32Array(ni).fill(1), bs: [0, 0, 0, 2],
  }, new Object3D(), false).next().value;
  const cold = put(3, 3, 1), g = cold.page.m.geometry;
  await warm.prime(r, camera, cb => cb());
  const original = [g.attributes.position, g.attributes.color, g.index];
  for (const at of original) cache.update(at, at === g.index ? E : A);
  const waiting = put(3, 3, 2);
  copied = 0;
  const big = put(cold.page.vcap, cold.page.icap, 3);
  assert.equal(big.page, cold.page);
  assert.equal(copied, 6 * (12 + 12 + 4), 'one copy per live prefix in prewarmed buffers');
  warm.recolor(waiting, new Float32Array(9).fill(7));
  while (warm.pending) assert.ok(warm.advance(r, camera));
  for (const at of [g.attributes.position, g.attributes.color, g.index]) {
    assert.ok(!original.includes(at), 'the new identity invalidates the old vertex array binding');
    cache.update(at, at === g.index ? E : A);
    const b = cache.get(at).buffer;
    assert.ok(live.has(b) && b === cold.page.buf.get(at));
    const words = at === g.index ? new Uint32Array(b.data.buffer) : new Float32Array(b.data.buffer);
    assert.deepEqual([words[0], words[3 * at.itemSize], words[6 * at.itemSize]],
      at === g.index ? [1, 4, 7] : [1, at === g.attributes.color ? 7 : 2, 3]);
  }
  assert.ok(original.every(at => !live.has(at.buffer)));
  gl.canvas.dispatchEvent(new Event('webglcontextlost'));
  const restored = WebGLAttributes(gl);
  for (const at of [g.attributes.position, g.attributes.color, g.index]) {
    restored.update(at, at === g.index ? E : A);
    assert.equal(cold.page.buf.get(at), restored.get(at).buffer, 'the replacement survives a context reset');
  }
}

// Arrays that the caller gives up are empty once the card has them. The others stay whole, and so does everything before the upload.
{
  const scene = new Scene(), root = new Group(), pool = createShellPool(root, scene), sent = [], seen = new Set();
  const gl2 = { ...gl, canvas: new EventTarget(), bindBuffer() {}, bufferSubData(_, offset, array) { sent.push([...array]); } };
  const draw = () => {
    scene.onBeforeRender({ getContext: () => gl2 }, scene, camera);
    for (const { geometry: g } of root.children) for (const a of [...Object.values(g.attributes), g.index]) if (!seen.has(a)) { seen.add(a); a.onUploadCallback(); }
  };
  const tile = () => ({ pos: Float32Array.of(1, 2, 3, 4, 5, 6, 7, 8, 9), norm: Float32Array.of(0, 1, 0, 0, 1, 0, 0, 1, 0), idx: Uint32Array.of(0, 1, 2), bs: [0, 0, 0, 2] });
  const given = tile(), kept = tile(), shared = tile();
  shared.pos = new Float32Array(new ArrayBuffer(72), 0, 9); // the other half belongs to somebody else
  pool.prepare('wall', material, true, true, given, new Object3D(), false, ['pos', 'norm', 'idx']).next();
  pool.prepare('wall', material, true, true, kept, new Object3D(), false).next();
  pool.prepare('wall', material, true, true, shared, new Object3D(), false, ['pos']).next();
  assert.equal(given.pos.length, 9, 'not emptied before the upload');
  draw(); draw();
  assert.ok(sent.some(a => a.join() === '1,2,3,4,5,6,7,8,9'));
  assert.deepEqual([given.pos, given.norm, given.idx].map(a => a.length), [0, 0, 0]);
  assert.deepEqual([kept.pos, kept.norm, kept.idx].map(a => a.length), [9, 9, 3]);
  assert.equal(shared.pos.length, 9);

  // Read by the facade parts as well: the last of the two empties the pack, whoever that is.
  const early = tile(), late = tile(), unread = tile(), full = p => p.pos.length + p.norm.length + p.idx.length;
  for (const p of [early, late, unread]) pool.prepare('wall', material, true, true, p, new Object3D(), false, null, true).next();
  wasRead(early); assert.equal(full(early), 21, 'the card still needs it');
  draw(); draw();
  assert.equal(full(early), 0); assert.equal(full(late), 21, 'the parts still need it');
  wasRead(late); assert.equal(full(late), 0);
  assert.equal(full(unread), 21);
  wasRead(null);

  // Let go before it went up: emptied at once too, and only what was given up.
  const left = tile(), half = tile(), all = ['pos', 'norm', 'idx'], one = (p, spare) => pool.prepare('wall', material, true, true, p, new Object3D(), false, spare).next().value;
  pool.free(one(left, all)); pool.free(one(half, ['norm']));
  assert.deepEqual([full(left), half.pos.length, half.idx.length, half.norm.length], [0, 9, 3, 0]);
}
{ // A large tile of a fast flight keeps its corners until it is cut, or until it is left behind.
  let fast = true; const scene = new Scene(), root = new Group(), pool = createShellPool(root, scene, undefined, () => fast), seen = new Set();
  const draw = () => { scene.onBeforeRender(renderer, scene, camera); for (const { geometry: g } of root.children) for (const a of [...Object.values(g.attributes), g.index]) if (!seen.has(a)) { seen.add(a); a.onUploadCallback(); } };
  const big = () => ({ pos: Float32Array.from({ length: 9000 }, (_, i) => i % 90), idx: Uint32Array.from({ length: 6000 }, (_, i) => i % 3000), bs: [0, 0, 0, 90] });
  const put = p => { const job = pool.prepare('wall', material, true, true, p, new Object3D(), true, ['pos', 'idx']); let s; while (!(s = job.next()).done); return s.value; };
  const passed = big(), stayed = big(), gone = put(passed), here = put(stayed);
  for (let i = 0; i < 4; i++) draw();
  assert.deepEqual([passed.pos.length, stayed.pos.length], [9000, 9000], 'still to be cut');
  pool.free(gone); assert.deepEqual([passed.pos.length, passed.idx.length], [0, 0]);
  fast = false; for (let i = 0; i < 400 && !here.runs; i++) draw();
  assert.ok(here.runs); assert.deepEqual([stayed.pos.length, stayed.idx.length], [0, 0]);
}
console.log('stream shell prepare: given up arrays ok');
