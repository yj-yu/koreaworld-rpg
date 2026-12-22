// Textures that show one image share one picture on the graphics card. Runs without a browser.
import assert from 'node:assert/strict';
import { DataTexture, SRGBColorSpace } from 'three';
import { sharePictures } from '../src/webgpu/pictures.js';

const log = [], known = new Map();
const backend = {
  get(o) { if (!known.has(o)) known.set(o, {}); return known.get(o); }, delete: o => known.delete(o),
  createTexture(t) { log.push('create'); Object.assign(this.get(t), { texture: { n: log.length }, textureDescriptorGPU: {}, initialized: true }); },
  updateTexture() { log.push('upload'); }, generateMipmaps() { log.push('mips'); },
  destroyTexture(t) { log.push('destroy'); this.delete(t); },
};
const { createTexture } = backend, stats = sharePictures(backend);
assert.notEqual(backend.createTexture, createTexture);
const size = { width: 2, height: 2, depth: 1, levels: 2 };
const draw = (t, o = size) => { if (!backend.get(t).initialized) backend.createTexture(t, { ...o }); backend.updateTexture(t, o); backend.generateMipmaps(t); return backend.get(t).texture; };
const took = fn => { log.length = 0; const r = fn(); return [r, log.join(' ')]; };

const a = new DataTexture(new Uint8Array(16), 2, 2); a.needsUpdate = true;
const b = a.clone(), c = a.clone(); b.repeat.set(3, 3); c.colorSpace = SRGBColorSpace;
const [one, first] = took(() => draw(a));
assert.equal(first, 'create upload mips');
assert.deepEqual(took(() => draw(b)), [one, ''], 'a clone uploads nothing');
assert.equal(stats.saved, 1);
const [other, second] = took(() => draw(c));
assert.ok(other !== one && second === 'create upload mips', 'another colour space is another picture');
// A change made through one clone reaches the other, once.
b.image.data[0] = 9; b.needsUpdate = true;
assert.deepEqual([took(() => draw(b))[1], took(() => draw(a))[1]], ['upload mips', '']);
// The picture stays until the last texture is gone, and can come back.
assert.equal(took(() => backend.destroyTexture(a))[1], '');
assert.equal(backend.get(b).texture, one);
assert.equal(took(() => backend.destroyTexture(b))[1], 'destroy');
assert.equal(took(() => draw(a))[1], 'create upload mips');
// Pictures that the renderer draws into are left alone.
const target = new DataTexture(null, 2, 2); target.isRenderTargetTexture = true;
const twin = target.clone(); twin.isRenderTargetTexture = true;
assert.notEqual(draw(target), draw(twin));
console.log('webgpu pictures: ok');
