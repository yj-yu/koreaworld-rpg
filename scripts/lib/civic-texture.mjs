// A quantiser can assign different indices to equally frequent colours on
// different platforms. Pack the finished pixels in first-use order so an
// unchanged office atlas produces identical bytes, including its GLB.
import assert from 'node:assert/strict';
import { crc32 } from 'node:zlib';
import { PNG } from 'pngjs';
import { zlibSync } from 'three/addons/libs/fflate.module.js';

function chunk(type, data) {
  const result = Buffer.alloc(data.length + 12);
  result.writeUInt32BE(data.length);
  result.write(type, 4, 'ascii');
  result.set(data, 8);
  result.writeUInt32BE(crc32(result.subarray(4, -4)), data.length + 8);
  return result;
}

export function civicTexture(png) {
  const { width, height, data } = PNG.sync.read(png);
  const palette = new Map(), rgb = [];
  // Each row starts with filter 0. Each pixel is an 8-bit palette index.
  const rows = new Uint8Array((width + 1) * height);
  for (let y = 0, i = 0; y < height; ++y) {
    let out = y * (width + 1) + 1;
    for (let x = 0; x < width; ++x, i += 4) {
      if (data[i + 3] !== 255) throw Error('Expected opaque room artwork');
      const key = data.readUInt32BE(i);
      let index = palette.get(key);
      if (index === undefined) {
        index = palette.size;
        assert(index < 256, 'Quantise room colours before packing');
        palette.set(key, index);
        rgb.push(data[i], data[i + 1], data[i + 2]);
      }
      rows[out++] = index;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 3;
  return Buffer.concat([
    png.subarray(0, 8), chunk('IHDR', header), chunk('PLTE', rgb),
    chunk('IDAT', zlibSync(rows, { level: 9 })), chunk('IEND', []),
  ]);
}
