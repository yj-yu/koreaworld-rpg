// The model loader lets go of a file and its body as soon as the model stands, and hands packed pictures over without a copy.
import assert from 'node:assert/strict';
import G from '../src/gltf-three.js';

globalThis.__koopGL = G;
globalThis.self ??= globalThis;
globalThis.ProgressEvent ??= class { constructor(type, init) { Object.assign(this, { type }, init); } };
const { GLTFLoader } = await import('../public/lib/gltf-loader.js');

const pad = (b, fill) => Buffer.concat([b, Buffer.alloc(-b.length & 3, fill)]);
const points = new Float32Array([0, 0, 0, 1, 0, 0, 0, 2, 0]), picture = Buffer.from('picture!');
const bin = pad(Buffer.concat([Buffer.from(points.buffer), picture]), 0);
const json = pad(Buffer.from(JSON.stringify({
  asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], buffers: [{ byteLength: bin.length }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 2, 0] }],
  bufferViews: [{ buffer: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 8 }],
})), 0x20);
const u32 = (...v) => Buffer.from(new Uint32Array(v).buffer);
const glb = Buffer.concat([u32(0x46546c67, 2, 28 + json.length + bin.length, json.length, 0x4e4f534a), json, u32(bin.length, 0x004e4942), bin]);
const url = 'data:model/gltf-binary;base64,' + glb.toString('base64');

const freed = [], transfer = ArrayBuffer.prototype.transfer;
ArrayBuffer.prototype.transfer = function (n) { freed.push(this.byteLength); return transfer.call(this, n); };

let seen;
const parsers = []; // a loading step that keeps the parser, as picture-release.js does
const loader = new GLTFLoader().register(parser => ({
  name: 'look', async afterRoot() {
    parsers.push(parser);
    const bytes = await parser.viewBytes(1);
    seen = { text: Buffer.from(bytes).toString(), whole: bytes.buffer.byteLength };
  },
}));
// Two requests at once for the same file share its bytes.
const models = await Promise.all([loader.loadAsync(url), loader.loadAsync(url)]);
await new Promise(r => setTimeout(r));
for (const { scene } of models) assert.deepEqual([...scene.children[0].geometry.attributes.position.array], [...points], 'the shape keeps its own numbers');
assert.equal(seen.text, 'picture!');
assert.equal(seen.whole, bin.length, 'the picture is read in place, not copied');
assert.equal(freed.filter(n => n === bin.length).length, 2, 'both bodies are let go');
assert.ok(freed.includes(glb.length), 'the file is let go');
assert.equal(parsers.length, 2);
for (const p of parsers) {
  assert.equal(p.cache.get('bufferView:0'), undefined, 'a kept parser does not keep the numbers of the shapes');
  assert.deepEqual([Object.keys(p.nodeCache), Object.keys(p.primitiveCache)], [[], []]);
}

// Bytes given by the caller stay the caller's.
const own = new Uint8Array(glb).buffer;
await loader.parseAsync(own, '');
assert.equal(own.byteLength, glb.length);

// A browser without transfer still loads.
ArrayBuffer.prototype.transfer = undefined;
assert.equal((await loader.loadAsync(url)).scene.children[0].geometry.attributes.position.count, 3);
ArrayBuffer.prototype.transfer = transfer;
console.log('[PASS] model loader releases files, reads pictures in place, shared requests and old browsers load');
