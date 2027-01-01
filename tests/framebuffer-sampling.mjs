import assert from 'node:assert/strict';
import { measureAssetFrame } from './support/asset-frame.mjs';

const w = 61, h = 47;
const pixels = Uint8Array.from({ length: w * h * 4 }, (_, i) => (i * 37 + (i >> 5)) & 255);
let reads = 0;
const gl = {
  drawingBufferWidth: w, drawingBufferHeight: h,
  isContextLost: () => false,
  readPixels(x, y, width, height, format, type, output) {
    assert.deepEqual([x, y, width, height], [0, 0, w, h]);
    reads++;
    output.set(pixels);
  },
};
const g = {
  env: { applyTod() {} }, tick() {},
  landmarks: { get: () => ({ nearGroup: { visible: true, children: [] } }), mats: { glow: { emissiveIntensity: 0 } }, stats: () => ({}) },
  renderer: { getContext: () => gl, render() {}, info: { render: {} } },
};
globalThis.window = { __game: g };
let measured;
try {
  measured = measureAssetFrame(0);
} finally {
  delete globalThis.window;
}
const samples = [];
for (let j = 1; j < 24; j++) for (let i = 1; i < 32; i++) {
  const p = 4 * (Math.floor(h * j / 24) * w + Math.floor(w * i / 32));
  samples.push(0.2126 * pixels[p] + 0.7152 * pixels[p + 1] + 0.0722 * pixels[p + 2]);
}
const mean = samples.reduce((sum, v) => sum + v, 0) / samples.length;
const variance = samples.reduce((sum, v) => sum + v * v, 0) / samples.length - mean * mean;
assert.equal(reads, 1);
assert.equal(measured.lum, +mean.toFixed(1));
assert.equal(measured.lumStd, +Math.sqrt(variance).toFixed(1));
console.log('[PASS] A14 framebuffer metrics preserve all 713 samples with one readback');
