// How the Gangnam blocks are joined (public/app-ext/block-draw.js): numbers copied in one piece equal those copied one by one, resting
// numbers come from disk and never from the graphics card, and a block that arrives later finds room in the picture array.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fill, join, createBlockDraw } from '../public/app-ext/block-draw.js';

const all = steps => { for (const _ of steps); };
const noise = (T, n) => T.from({ length: n }, (_, i) => T === Float32Array ? i * .37 : i * 31 % 251 - (T === Int8Array ? 125 : 0));
{
  const n = 9001, padded = noise(Uint16Array, n * 4); for (let i = 3; i < padded.length; i += 4) padded[i] = 0; // as in the model files
  const cases = [
    [new THREE.BufferAttribute(noise(Float32Array, n * 4), 4), 4], [new THREE.BufferAttribute(noise(Uint16Array, n * 2), 2, true), 2],
    [new THREE.BufferAttribute(noise(Int8Array, n * 3), 3, true), 4], [new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(padded, 4), 3, 0), 4],
    [new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(noise(Float32Array, n * 8), 8), 3, 3), 3],
  ];
  for (const [a, wide] of cases) {
    const T = (a.data || a).array.constructor, got = new T((n + 9) * wide), want = new T(got.length), src = (a.data || a).array, step = a.data?.stride || a.itemSize;
    for (let i = 0; i < n; i++) for (let k = 0; k < a.itemSize; k++) want[(i + 5) * wide + k] = src[i * step + (a.offset || 0) + k];
    all(fill(got, 5, wide, a)); assert.deepEqual(got, want);
  }
  const src = noise(Uint16Array, 40000), got = new Uint32Array(40010), want = new Uint32Array(40010); src.forEach((v, i) => { want[i + 7] = v + 70000; });
  all(join(got, 7, src, src.length, 70000)); assert.deepEqual(got, want);
}

const frames = []; globalThis.requestAnimationFrame = f => frames.push(f);
const settle = async () => { for (let i = 0; i < 3000 && frames.length; i++) { frames.shift()(); if (!(i % 5)) await 0; } };
const scene = new THREE.Scene(), root = new THREE.Group(); root.name = 'seoul-hero-landmarks'; scene.add(root);
const block = (id, x) => {
  const g = new THREE.Group(), map = new THREE.Texture({ width: 64, height: 64 }); g.name = 'lm-near-gangnam-' + id; g.position.x = x; map.flipY = false;
  for (const name of ['Window frames', 'Recessed lights', 'Masonry']) { const m = new THREE.MeshStandardMaterial({ name, map }); m.onBeforeCompile = () => {}; g.add(new THREE.Mesh(new THREE.BoxGeometry(), m)); }
  root.add(g); scene.updateMatrixWorld(true); return g;
};
const copied = [], state = new Map(), props = k => state.get(k) || (state.set(k, {}), state.get(k));
const renderer = { properties: { get: props }, extensions: { has: () => true }, domElement: new EventTarget(), state: { bindTexture() {}, unbindTexture() {} },
  initTexture() {}, copyTextureToTexture: (a, b, r, at) => copied.push([a, b, at.z]), compile() {}, getContext: () => ({ generateMipmap() {} }) };
const entry = (id, x, nearLoaded = false) => ({ id: 'gangnam-' + id, x, z: 0, nearLoaded, nearGroup: { children: [] } });
globalThis.__game = { camera: { position: new THREE.Vector3() }, landmarks: { entries: [entry('a', 0, true), entry('b', 9, true), entry('c', 700), entry('far', 900), entry('x-street', 5)] } };

// Numbers at rest: the first look starts the reads, and nothing is copied before they are back.
let reads = 0, back = false;
globalThis.__koopRest = { type: a => a.array.constructor, whole(g, pending) { if (back) return true; if (pending) { reads++; pending.push(Promise.resolve().then(() => { back = true; })); } else assert.fail('asked the card'); return false; } };
const blocks = [block('a', 0), block('b', 9)], draw = createBlockDraw({ THREE, scene, renderer });
let now = 0; const build = async () => { for (let i = 0; i < 3; i++) draw.tick(now += 1000); await settle(); assert.ok(!draw.busy); };
await build();
assert.equal(reads, 4, 'one read for each part, all at once');
const pages = () => draw.pages.map(p => p.kind + p.items.length).join();
assert.equal(pages(), 'frames4', 'two stones are too few');
const array = copied[0][1];
assert.equal(array.image.depth, 3, 'room for the block on its way, not for one out of reach or a street');

// The third block takes the free layer. The sheets already there stay as they are, and every block is drawn exactly once all the time.
const shown = b => b.children.filter(o => o.material.name !== 'Masonry').every(o => (o.layers.mask === 1) !== draw.pages.some(p => p.live && p.items.some(e => e.mesh === o && e.on)));
blocks.push(block('c', 20));
for (let i = 0; i < 3; i++) draw.tick(now += 1000);
while (frames.length) { frames.shift()(); await 0; assert.ok(blocks.every(shown)); }
assert.equal(pages(), 'frames6,stone3');
assert.deepEqual(copied.map(c => c[2]), [0, 1, 2]); assert.ok(copied.every(c => c[1] === array));

// A flight may replace several joined pages before the next collection.
const inputs = blocks.flatMap(b => b.children.map(m => m.geometry.attributes.position.array));
const originals = inputs.map(a => a.slice());
let soil = 0;
for (const { mesh: { geometry: g } } of draw.pages) {
  for (const [key, a] of [...Object.entries(g.attributes), ['', g.index]]) {
    const source = a.array, count = a.count;
    assert.ok(source.byteLength > 0);
    a.onUploadCallback();
    if (key === 'aSoil') {
      assert.equal(a.array, source);
      a.setX(0, .25);
      assert.equal(a.getX(0), .25);
      soil++;
    } else {
      assert.equal(a.count, count);
      assert.equal(a.array.constructor, source.constructor);
      assert.equal(a.array.length, 0);
      if (ArrayBuffer.prototype.transfer) assert.equal(source.buffer.byteLength, 0, 'joined ' + (key || 'index'));
      a.onUploadCallback(); // no second transfer of a detached buffer
    }
  }
}
assert.equal(soil, 1);
assert.deepEqual(inputs, originals);

// One that has left gives its layer to the next at once.
const [gone] = blocks.splice(0, 1); gone.removeFromParent(); gone.clear();
blocks.push(block('d', 30)); await build();
assert.deepEqual(copied.map(c => c[2]), [0, 1, 2, 0]); assert.equal(copied[3][1], array); assert.ok(blocks.every(shown));
draw.dispose();

// Retirement is temporary. Retry the same visible list with the freed slot,
// without encoding the two surviving layers again.
for (const b of blocks) {
  const t = b.children[0].material.map;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
}
const puts = [];
renderer.properties.remove = t => state.delete(t);
renderer.getContext = () => ({ texParameteri() {}, deleteTexture() {} });
renderer.texPack = { array: () => ({ tex: {}, put(t, i) {
  const stale = puts.length === 0;
  puts.push([t, i]);
  return { stale, done: () => true, finish: () => !stale };
} }) };
const retry = createBlockDraw({ THREE, scene, renderer });
for (let i = 0; i < 3; i++) retry.tick(now += 1000);
await settle();
assert.equal(puts.length, 3);
retry.tick(now += 1000); await settle();
assert.equal(puts.length, 4);
assert.equal(puts[3][0], puts[0][0]);
assert.deepEqual(puts.map(p => p[1]).sort(), [0, 0, 1, 2]);
assert.ok(retry.pages.some(p => p.kind === 'stone' && p.items.length === 3));
retry.dispose();
console.log('[PASS] Gangnam blocks: same numbers, no reads from the card, no sheet packed twice');
process.exit(0);
