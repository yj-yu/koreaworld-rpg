import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeRoadStructures } from '../public/lib/road-structures.js';
import { packRoadStructures } from '../scripts/lib/road-structure-codec.mjs';

const bytes = buffer => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
const unpack = packed => Buffer.from(decodeRoadStructures(bytes(packed)));

function rawFile(records, tail = []) {
  const size = records.reduce((sum, r) => sum + 4 + 10 * r.points.length, 8);
  const raw = Buffer.alloc(size + tail.length);
  raw.write('RSTR');
  raw.writeUInt32LE(records.length, 4);
  let offset = 8;
  for (const { type, width, points } of records) {
    raw[offset] = type;
    raw[offset + 1] = width;
    raw.writeUInt16LE(points.length, offset + 2);
    offset += 4;
    for (const [x, z, y] of points) {
      raw.writeInt32LE(x, offset);
      raw.writeInt32LE(z, offset + 4);
      raw.writeInt16LE(y, offset + 8);
      offset += 10;
    }
  }
  raw.set(tail, offset);
  return raw;
}

// Independent wire fixture. An encoder and decoder with the same mistake
// could otherwise agree while breaking cached RST2 files.
const raw = rawFile([
  { type: 3, width: 50, points: [[1, -1, 0], [65, -66, 2]] },
  { type: 4, width: 90, points: [[0, 0, -1]] },
], [0, 255, 42]);
const packed = Buffer.from([
  82, 83, 84, 50, 2, 0, 0, 0,
  3, 4, 50, 90, 2, 1, 0, 0,
  3, 0, 0, 0, 0, 255, 42,
  2, 1, 0,
  128, 1, 129, 1, 4,
  1, 2, 1,
]);
assert.deepEqual(packRoadStructures(raw), packed);
assert.deepEqual(unpack(packed), raw);
const original = bytes(raw);
assert.equal(decodeRoadStructures(original), original, 'plain RSTR needs no copy');

function roundTrip(input) {
  const before = Buffer.from(input);
  const encoded = packRoadStructures(input);
  assert.deepEqual(input, before, 'source file stays unchanged');
  const snapshot = Buffer.from(encoded);
  assert.deepEqual(unpack(encoded), before);
  assert.deepEqual(encoded, snapshot, 'decoder leaves response bytes intact');
}

roundTrip(rawFile([]));
roundTrip(rawFile([], [0, 1, 255]));
roundTrip(rawFile([
  { type: 1, width: 0, points: [[-2147483648, 2147483647, -32768]] },
  { type: 2, width: 255, points: [] },
  { type: 3, width: 9, points: [[2147483647, -2147483648, 32767], [0, 0, 0]] },
]));
// Exercise both bytes of the point count and runs of zero deltas.
roundTrip(rawFile([{
  type: 2, width: 50,
  points: Array.from({ length: 257 }, (_, i) => [i % 2 ? 8192 : -8192, 0, 0]),
}]));
const production = readFileSync(new URL('../public/data/road-structures.bin', import.meta.url));
roundTrip(production);
const slab = Buffer.concat([Buffer.alloc(13), production, Buffer.alloc(3)]);
roundTrip(slab.subarray(13, 13 + production.length));

// Reject incomplete records before allocating an output from declared counts.
for (let end = 4; end < packed.length; end++) {
  assert.throws(() => unpack(packed.subarray(0, end)), Error, 'cut at byte ' + end);
}
for (let end = 0; end < raw.length - 3; end++) {
  assert.throws(() => packRoadStructures(raw.subarray(0, end)), /RSTR/);
}
const missingTail = Buffer.from(packed);
missingTail.writeUInt32LE(0xffffffff, 16);
assert.throws(() => unpack(missingTail), /Truncated/);
const missingPoints = Buffer.from(packed);
missingPoints[14] = 255;
assert.throws(() => unpack(missingPoints), /Truncated/);
const unfinished = Buffer.from(packed);
unfinished[unfinished.length - 1] = 128;
assert.throws(() => unpack(unfinished), /delta/);
const tooLong = Buffer.concat([packed.subarray(0, 23), Buffer.alloc(5, 128), packed.subarray(23)]);
assert.throws(() => unpack(tooLong), /delta/);
assert.throws(() => unpack(Buffer.concat([packed, Buffer.of(0)])), /Unexpected/);
assert.throws(() => packRoadStructures(packed), /Expected/);
console.log('[PASS] RSTR and RST2 wire fixture, full road data, coordinate limits, metadata and truncated records');
