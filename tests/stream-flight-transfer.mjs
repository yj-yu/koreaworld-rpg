// A jump while the lane markings are loading must not copy or transfer
// streets and terrain buffers for a view that is already gone.
import assert from 'node:assert/strict';
import { THREE, S, manifest, overviewBuf, createZeroHitch, tick } from '../scripts/stream-test-world.mjs';

// Simulate the start screen's longer wait for road markings so the
// main-thread test can deterministically preempt the paused jobs.
const { patience } = await import(new URL('traffic-ext/hd-roads.js', document.baseURI));
patience(12000);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16/9, 1, 30000);
globalThis.location.search = '?pool=0';
const read = globalThis.fetch, slice = ArrayBuffer.prototype.slice, post = Worker.prototype.postMessage;
const original = new Set(), copies = new Set(), sent = [];
const wait = Promise.withResolvers();
const files = new Map();
let paused = 0;
globalThis.fetch = async (u, options) => {
  const path = new URL(u, document.baseURI).pathname;
  if (/\/chunks\/c_-?\d+_-?\d+\.bin$/.test(path)) {
    files.set(path, (files.get(path) || 0) + 1);
    await new Promise(done => setImmediate(done));
  }
  if (String(u).includes('/data/hd/')) {
    paused++;
    await wait.promise;
  }
  const response = await read(u, options);
  if (!String(u).includes('chunks/') || !response.ok) return response;
  const bytes = response.arrayBuffer;
  response.arrayBuffer = async () => {
    const a = await bytes.call(response);
    original.add(a);
    return a;
  };
  return response;
};
ArrayBuffer.prototype.slice = function (...p) {
  const a = slice.apply(this, p);
  if (original.has(this)) copies.add(a);
  return a;
};
Worker.prototype.postMessage = function (m, xf) {
  if (m.type === 'build') {
    sent.push(m.key);
    for (const a of xf) {
      assert.ok(!original.has(a), 'cache still owns this buffer');
      copies.delete(a);
    }
  }
  return post.call(this, m, xf);
};

const stream = S.createChunkStreamer(scene, manifest, overviewBuf, null, createZeroHitch({ scene, camera }));
// At a tile centre the four diagonal tiles are 707 m away. Include
// them in the near ring even on a four-worker host. Mid tiles have no
// road paint to wait for and would legitimately finish before the jump.
stream.setQuality('high');
const here = new THREE.Vector3(250, 40, 250);
try {
  stream.update(here, null, true);
  const active = () => stream.inFlight().filter(f => f.lod);
  const held = () => active().length && active().every(f => f.stage === 'hd');
  for (let i = 0; i < 300 && !held(); ++i) {
    stream.flushCommits(0);
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.ok(held() && paused && original.size, 'real streets waiting for road paint');
  assert.ok(active().every(f => f.lod === 'near'));
  assert.equal(sent.length, 0);
  assert.equal(copies.size, 0, 'no transfer copies before the job can run');
  assert.ok(files.size >= 9);
  for (const [path, count] of files) assert.equal(count, 1, path + ' read twice by neighbouring streets');
  stream.preempt(10800, 7300);
  wait.resolve();
  for (let i = 0; i < 500 && active().length; ++i) {
    await tick();
    stream.flushCommits(0);
  }
  assert.equal(active().length, 0);
  assert.equal(sent.length, 0, 'no obsolete job on a worker');
  assert.equal(copies.size, 0);

  stream.setQuality('low');
  await stream.ensureInitial(here.x, here.z);
  assert.ok(sent.length >= 9);
  assert.ok(sent.includes('0,0') && stream.isChunkLoaded(0, 0, true));
  assert.ok([...original].every(a => a.byteLength));
  assert.equal(copies.size, 0);
  // Quality can change without another trip. Check the actual meshes
  // loaded on Low, including the walls and glass at the starting point.
  stream.setQuality('high');
  const walls = [], roads = [];
  stream.root.traverse(m => {
    if (m.isMesh && (m.material === stream.mats.wall || m.material === stream.mats.glass)) walls.push(m);
    if (m.isMesh && m.material === stream.mats.road) roads.push(m);
  });
  assert.ok(walls.length && roads.length);
  assert.ok(walls.every(m => m.castShadow && m.receiveShadow), 'walls loaded on Low must cast shadows on High');
  assert.ok(roads.every(m => !m.castShadow && m.receiveShadow), 'roads receive the same shadows');
} finally {
  wait.resolve();
  patience();
  globalThis.fetch = read;
  ArrayBuffer.prototype.slice = slice;
  Worker.prototype.postMessage = post;
}
console.log('Cancelled street jobs leave no transfer copies. The original nine tiles load on return.');
