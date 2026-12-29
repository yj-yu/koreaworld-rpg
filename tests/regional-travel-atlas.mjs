// Run one atlas worker message through real pack validation and decompression.
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';

function pack(signature, cells) {
  const table = Buffer.alloc(4 + 1025 * 4);
  table.write(signature);
  const parts = [table];
  let offset = table.length;
  for (let slot = 0; slot < 1024; slot++) {
    table.writeUInt32LE(offset, 4 + slot * 4);
    const cell = cells.get(slot);
    if (!cell) continue;
    parts.push(cell);
    offset += cell.length;
  }
  table.writeUInt32LE(offset, table.length - 4);
  return 'data:application/octet-stream;base64,' + deflateRawSync(Buffer.concat(parts)).toString('base64');
}

function buildings(heights, signs = []) {
  const bytes = [heights.length, 0];
  for (const h of heights) bytes.push(0, 0, h, 0, 0, 64, 0, 64, 4, 8);
  bytes.push(signs.length);
  for (const name of signs) {
    const encoded = Buffer.from(name);
    bytes.push(0, 64, 0, 64, 0, encoded.length, ...encoded);
  }
  if (bytes.length % 2) bytes.push(0);
  return Buffer.from(bytes);
}

let paths = 0, decoded = 0, result;
const draws = [];
globalThis.Path2D = class {
  constructor() { paths++; }
  starts = [];
  moveTo(x, y) { this.starts.push([x, y]); }
  lineTo() {}
  closePath() {}
};
globalThis.OffscreenCanvas = class {
  getContext() { return this; }
  scale() {}
  fill(path) { draws.push([this.fillStyle, path.starts]); }
  stroke(path) { draws.push([this.lineWidth, path.starts]); }
  transferToImageBitmap() { return {}; }
};
globalThis.self = { postMessage(message) { result = message; } };
globalThis.TextDecoder = class extends TextDecoder {
  decode(bytes) { decoded++; return super.decode(bytes); }
};
await import('../src/regional-worker.js');
const parcels = pack('SKRB', new Map([
  [0, buildings([10, 17], ['x', '바닷가', '중복상점'])],
  [1, buildings([100, 32, 1])],
  [32, buildings([], ['마을회관'])],
  [1023, buildings([10])],
]));
const roads = pack('SKRR', new Map([
  [0, Buffer.from([1, 0, 3, 0, 0, 0, 2, 0, 0, 0, 0, 0, 20, 0, 20, 0])],
]));
await self.onmessage({ data: { key: '-3_28', urls: [null, parcels, roads, null] } });
assert.equal(result.partial, false);
assert.deepEqual(result.labels, [['바닷가', 'shop', 6, 6], ['마을회관', 'shop', 6, 506]]);
assert.deepEqual(draws, [
  ['#deddd9', [[5, 4], [5, 4]]],
  ['#deddd9', [[505, 4]]],
  ['#cacfd5', [[505, 4]]],
  ['#b5c4d5', [[505, 4]]],
  ['#deddd9', [[15505, 15504]]],
  [25, [[250, 250]]],
  [16, [[250, 250]]],
]);
assert.equal(paths, 6, 'one path per occupied cell band or road class');
assert.equal(decoded, 3, 'only search for a label until its grid square has one');
