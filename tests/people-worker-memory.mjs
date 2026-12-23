// The picture worker empties every finished step itself. It used to keep about 25 MB of them until its next clean up.
import assert from 'node:assert/strict';
import { createStore } from '../public/people/pack.js';
import { writePack } from '../scripts/people/kpl.mjs';

const freed = [], transfer = ArrayBuffer.prototype.transfer;
ArrayBuffer.prototype.transfer = function (n) { freed.push(this.byteLength); return transfer.call(this, n); };
const W = 16, H = 8, sent = [], pixels = Uint8ClampedArray.from({ length: W * H * 4 }, (_, i) => i * 7 & 255);
let canvas;
globalThis.self = { postMessage: (m, list) => sent.push([structuredClone(m), list]) };
globalThis.fetch = async () => new Response(new Uint8Array(4));
globalThis.createImageBitmap = async () => ({ width: W, height: H, close() {} });
globalThis.OffscreenCanvas = class {
  constructor(w, h) { Object.assign(this, { width: w, height: h }); canvas = this; }
  getContext() { return { canvas: this, drawImage() {}, getImageData: () => ({ data: pixels.slice() }) }; }
};
await import('../public/people/pictures-worker.js');

const steps = [512, 128, 32, 8, 4]; // 16x8, 8x4, 4x2, 2x1, 1x1
for (const kind of ['bc', 'astc']) {
  freed.length = 0; sent.length = 0;
  await self.onmessage({ data: { id: 1, url: 'http://x/a.webp', use: 'colour', kind } });
  const [{ out, error }] = sent[0];
  assert.equal(error, undefined);
  assert.deepEqual(out.map(l => [l.width, l.height, l.data.length]), [[16, 8, 128], [8, 4, 32], [4, 2, 16], [2, 1, 16], [1, 1, 16]]);
  assert.deepEqual(freed, steps, kind + ': every plain step is let go');
  assert.equal(canvas.width, 0);
}
// Not packed: the steps themselves are the result and must arrive whole.
freed.length = 0; sent.length = 0;
await self.onmessage({ data: { id: 2, url: 'http://x/a.webp', use: 'mask', kind: null } });
assert.deepEqual(freed, []);
assert.deepEqual(sent[0][0].out.map(l => l.data.length), steps);
assert.deepEqual([...sent[0][0].out[0].data], [...pixels]);
// A pack: its file and what came out of the unzipping go, the arrays stay whole.
const file = new Uint8Array(writePack({ head: { kind: 'piece' }, arrays: [{ name: 'p', type: 'i2', shape: [2, 2], v: Int16Array.of(1, -2, 300, 4) }] })).buffer, length = file.byteLength;
freed.length = 0;
const pack = await createStore('', async () => file)('x');
assert.ok(freed.includes(length) && freed.length >= 2);
assert.deepEqual([...Object.values(pack.a)[0]], [1, -2, 300, 4]);
console.log('[PASS] picture worker lets go of finished steps, results arrive whole');
