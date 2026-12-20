// RST2 stores the four header bytes in separate planes. Each polyline
// starts relative to the first point of the previous non-empty line.
// The worker and the tunnel renderer both consume the original RSTR layout.
export function decodeRoadStructures(buffer) {
  const view = new DataView(buffer);
  if (buffer.byteLength < 4 || view.getUint32(0, true) !== 0x32545352) return buffer;

  const bytes = new Uint8Array(buffer);
  const count = view.getUint32(4, true);
  const tail = 12 + 4 * count;
  const length = view.getUint32(tail - 4, true);
  let cursor = tail + length;
  let points = 0;
  for (let i = 0; i < count; i++) {
    points += bytes[8 + 2 * count + i] | bytes[8 + 3 * count + i] << 8;
  }
  // At least one byte per axis, even when the delta is zero.
  if (cursor + 3 * points > bytes.length) throw Error('Truncated RST2');

  const out = new DataView(new ArrayBuffer(8 + 4 * count + 10 * points + length));
  const raw = new Uint8Array(out.buffer);
  out.setUint32(0, 0x52545352, true);
  out.setUint32(4, count, true);
  function delta() {
    let value = 0;
    for (let scale = 1; scale <= 2 ** 28; scale *= 128) {
      const b = bytes[cursor++];
      if (b === undefined) break;
      value += (b & 127) * scale;
      if (b < 128) return value % 2 ? -(value + 1) / 2 : value / 2;
    }
    throw Error('Invalid RST2 delta');
  }

  let offset = 8, px = 0, pz = 0, py = 0;
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 4; k++) raw[offset + k] = bytes[8 + k * count + i];
    const size = out.getUint16(offset + 2, true);
    offset += 4;
    let x = px, z = pz, y = py;
    for (let j = 0; j < size; j++, offset += 10) {
      x += delta();
      z += delta();
      y += delta();
      out.setInt32(offset, x, true);
      out.setInt32(offset + 4, z, true);
      out.setInt16(offset + 8, y, true);
      if (!j) { px = x; pz = z; py = y; }
    }
  }
  if (cursor !== bytes.length) throw Error('Unexpected RST2 data');
  raw.set(bytes.subarray(tail, tail + length), offset);
  return out.buffer;
}
