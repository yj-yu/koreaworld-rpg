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

// Do not close a visible game's idle workers, lose pending pictures when
// switching tabs, or leave the helpers alive after the stage is gone.
{
  const { createPictures } = await import('../public/people/pictures.js');
  const page = new EventTarget(), all = [], replies = [];
  const show = visible => { page.hidden = !visible; page.dispatchEvent(new Event('visibilitychange')); };
  const worker = () => {
    const w = {
      stops: 0,
      postMessage({ id }) { assert.equal(this.stops, 0); replies.push(() => w.onmessage({ data: { id, out: id } })); },
      terminate() { this.stops++; },
    };
    all.push(w);
    return w;
  };
  const original = globalThis.document;
  globalThis.document = page;
  const pictures = createPictures({ base: 'https://test.invalid/', renderer: { writeLayer: true }, worker });
  const ask = () => pictures.open(new ArrayBuffer(4));
  show(true);
  const first = [ask(), ask(), ask()];
  assert.equal(all.length, 2);
  replies.splice(0).reverse().forEach(f => f());
  assert.deepEqual(await Promise.all(first), [1, 2, 3]);
  const next = ask();
  show(false);
  assert.ok(all.every(w => !w.stops));
  replies.shift()();
  assert.equal(await next, 4);
  assert.equal(pictures.waiting, 0);
  assert.ok(all.every(w => w.stops === 1));
  show(true);
  const again = ask();
  replies.shift()();
  assert.equal(await again, 5);
  assert.equal(all.length, 3);
  show(false);
  assert.equal(all[2].stops, 1, 'idle tab');
  show(true);
  const error = ask();
  replies.length = 0;
  all.at(-1).onerror({ message: 'broken' });
  await assert.rejects(error, /PackError worker broken/);
  const last = ask();
  replies.shift()();
  assert.equal(await last, 7);
  all.at(-1).postMessage = () => { throw Error('no transfer'); };
  await assert.rejects(ask(), /no transfer/);
  assert.equal(pictures.waiting, 0);
  // An abandoned transfer must settle. A fetch that finishes after
  // disposal must not start another worker.
  all.at(-1).postMessage = () => {};
  const abandoned = ask(), fetching = pictures.levels('eye');
  assert.equal(pictures.waiting, 1);
  const total = all.length;
  pictures.dispose();
  await assert.rejects(abandoned, /closed/);
  await assert.rejects(fetching, /closed/);
  assert.equal(pictures.waiting, 0);
  assert.equal(all.length, total);
  show(false);
  assert.ok(all.every(w => w.stops === 1));
  if (original === undefined) delete globalThis.document; else globalThis.document = original;
}

// Packs can fail on either side of the worker boundary. A retry starts
// with no listeners, textures or workers from the previous attempt.
{
  const THREE = await import('three');
  const { createLevels } = await import('../public/people/levels.js');
  const events = new Set(), refs = new Set(), requests = [];
  const target = {
    addEventListener(type, cb) { events.add(cb); },
    removeEventListener(type, cb) { events.delete(cb); },
  };
  const saved = globalThis.document;
  globalThis.document = { ...target, baseURI: 'https://test.invalid/' };
  const renderer = { domElement: target, getContext: () => null };
  const pictures = {
    kind: null,
    get(name) { refs.add(name); return { t: new THREE.Texture(), ready: Promise.resolve() }; },
    drop(name) { refs.delete(name); },
  };
  try {
    for (const fault of ['worker', 'face', 'deadline']) {
      let terminations = 0, stop;
      const deadline = new Promise((_, no) => { stop = no; });
      const worker = () => ({
        postMessage({ id }) {
          if (fault === 'worker') queueMicrotask(() => this.onmessage?.({ data: { id, error: 'worker' } }));
        },
        terminate() { terminations++; },
      });
      const people = { pack: async name => {
        requests.push(name);
        if (name === 'faces' && fault === 'face') throw Error('face');
      } };
      const loading = createLevels({ THREE, renderer, pictures, people, quality: 'lite', worker, deadline, base: '/', motion: '/m' });
      if (fault === 'deadline') stop(Error('deadline'));
      await assert.rejects(loading, e => e.message === fault);
      assert.equal(terminations, 1);
      assert.equal(events.size, 0);
      assert.equal(refs.size, 0);
      assert.deepEqual(requests.splice(0).sort(), ['body-f', 'faces']);
    }
  } finally {
    if (saved === undefined) delete globalThis.document;
    else globalThis.document = saved;
  }
}

// On the display side a full WebGL texture belongs to its worker
// reply. A smaller view can share a file, and a WebGPU upload can
// continue after the caller returns.
{
  const THREE = await import('three');
  const { createPictures } = await import('../public/people/pictures.js');
  const renderer = { getContext: () => ({ getExtension() { return null; } }) };
  const base = 'https://test.invalid/';
  const full = new Uint8Array(256), shared = new Uint8Array(64);
  const levels = [{ width: 8, height: 8, data: full }, { width: 2, height: 2, data: shared.subarray(8, 24) }];
  const worker = () => ({
    postMessage({ id }) { this.onmessage({ data: { id, out: levels } }); },
    terminate() {},
  });
  const gpu = createPictures({ THREE, renderer: { writeLayer() {} }, base, worker });
  gpu.releaseLevels(levels);
  assert.equal(full.byteLength, 256);
  gpu.dispose();

  const pictures = createPictures({ THREE, renderer, base, worker });
  const skin = await pictures.get('skin-f').ready;
  assert.equal(skin.image.data.byteLength, 256);
  assert.equal(pictures.bytes(), 272);
  skin.onUpdate();
  assert.equal(full.byteLength, 0);
  assert.equal(shared.byteLength, 64);
  assert.equal(skin.image.data, null);
  assert.equal(pictures.bytes(), 272, 'the picture still occupies graphics memory');
  skin.onUpdate();
  pictures.dispose();
}

console.log('[PASS] picture worker frees finished steps, delivers whole results and retires between sessions');
