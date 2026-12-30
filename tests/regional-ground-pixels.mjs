import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { groundPixels } from '../src/atlas-ground.js';

// ImageData reads bytes in RGBA order, regardless of native word order.
const colors = [
  'f8f6f1ff', 'c4e2b2ff', 'dcf0c9ff', 'a8d2f4ff', 'f2e4c7ff',
  'dcedc7ff', 'e5e4dfff', 'd4edbfff', 'f4e8ceff', 'e1dacaff',
  'b6d9bcff', 'edf0cdff', 'eee8dbff', 'a8d2f4ff', 'a8d2f4ff',
].map(hex => Buffer.from(hex, 'hex'));

function check(tile) {
  const pixels = groundPixels(tile);
  assert.ok(pixels instanceof Uint8ClampedArray);
  assert.equal(pixels.byteLength, 400 * 400 * 4);
  assert.equal(pixels.buffer.byteLength, pixels.byteLength);
  const expected = new Uint8ClampedArray(pixels.length);
  for (let i = 0; i < 400 * 400; i++) {
    const color = colors[tile[8 + i]];
    if (color) expected.set(color, 4 * i);
  }
  assert.deepEqual(pixels, expected);
  return pixels;
}

// Busan, Jeju, Gangneung, Gwangju, Daejeon, Daegu, Ulleung and the southwest coast.
const keys = ['11_16', '-3_28', '10_-2', '-1_16', '2_8', '8_11', '21_0', '-3_20'];
for (const key of keys) check(inflateRawSync(readFileSync('public/korea/lc_' + key + '.bin')));

// A view with an unaligned offset and all 256 possible class codes.
// Unknown classes must stay transparent, including the last pixel.
const data = new Uint8Array(160012).subarray(3, 160011);
data.set([83, 75, 76, 67, 144, 1, 40, 0]);
for (let i = 8; i < data.length; i++) data[i] = (i - 8) & 255;
const original = data.slice();
const first = check(data);
assert.deepEqual(data, original);
data.fill(0, 8);
const second = check(data);
assert.notEqual(first.buffer, second.buffer);
assert.equal(first.at(-1), 0);
assert.equal(second.at(-1), 255);
assert.throws(() => groundPixels(data.subarray(0, -1)), /Invalid ground/);
for (const i of [0, 4, 6]) {
  data[i] ^= 1;
  assert.throws(() => groundPixels(data), /Invalid ground/);
  data[i] ^= 1;
}
console.log('[PASS] Regional ground RGBA, real tiles, class codes and buffer ownership');
