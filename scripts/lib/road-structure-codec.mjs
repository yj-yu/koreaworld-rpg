import { decodeRoadStructures } from '../../public/lib/road-structures.js';

// Pack only the distribution copy. Keep opaque trailing metadata intact.
// Coordinates span signed int32, so a zigzag delta can need 33 bits.
export function packRoadStructures(raw) {
  if (raw.length < 8 || raw.readUInt32LE(0) !== 0x52545352) {
    throw Error('Expected an RSTR road structure file');
  }
  const count = raw.readUInt32LE(4);
  if (count > (raw.length - 8) / 4) throw Error('Missing RSTR headers');
  const headers = Buffer.alloc(4 * count);
  const deltas = [];
  function put(delta) {
    let value = delta < 0 ? -2 * delta - 1 : 2 * delta;
    while (value >= 128) {
      deltas.push((value & 127) | 128);
      value = Math.floor(value / 128);
    }
    deltas.push(value);
  }

  let offset = 8, px = 0, pz = 0, py = 0;
  for (let i = 0; i < count; i++) {
    if (offset + 4 > raw.length) throw Error('Missing RSTR header at record ' + i);
    for (let k = 0; k < 4; k++) headers[k * count + i] = raw[offset + k];
    const size = raw.readUInt16LE(offset + 2);
    offset += 4;
    if (offset + 10 * size > raw.length) throw Error('Missing RSTR point at record ' + i);
    let lx = px, lz = pz, ly = py;
    for (let j = 0; j < size; j++, offset += 10) {
      const x = raw.readInt32LE(offset);
      const z = raw.readInt32LE(offset + 4);
      const y = raw.readInt16LE(offset + 8);
      put(x - lx);
      put(z - lz);
      put(y - ly);
      lx = x; lz = z; ly = y;
      if (!j) { px = x; pz = z; py = y; }
    }
  }

  const tail = raw.subarray(offset);
  const length = Buffer.alloc(4);
  length.writeUInt32LE(tail.length);
  const packed = Buffer.concat([raw.subarray(0, 8), headers, length, tail, Buffer.from(deltas)]);
  packed.writeUInt32LE(0x32545352, 0);
  const buffer = packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength);
  if (!Buffer.from(decodeRoadStructures(buffer)).equals(raw)) {
    throw Error('road structures v2 round trip mismatch');
  }
  return packed;
}
