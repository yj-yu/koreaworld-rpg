// Reads and writes the packs of pack.py without touching a value: whole numbers in, the same whole numbers out.
import zlib from 'node:zlib';

const U = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array };
// arrays: [{ name, type, shape, step?, v }], v holds the stored whole numbers row by row, unsigned
export function readPack(b) {
  if (b.toString('latin1', 0, 4) !== 'KPL1') throw new Error('not a people pack');
  const n = b.readUInt32LE(4), head = JSON.parse(b.toString('utf8', 8, 8 + n)), raw = zlib.inflateRawSync(b.subarray(8 + n)); let at = 0;
  const arrays = head.arrays.map(({ name, type, shape, step, delta = 0, fold }) => {
    const size = +type[1], rows = shape[0], cols = shape.slice(1).reduce((a, x) => a * x, 1), len = rows * cols, v = new U[size](len);
    for (let k = 0; k < size; k++) for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) v[r * cols + c] |= raw[at++] << (8 * k);
    if (fold) for (let i = 0; i < len; i++) v[i] = (v[i] >>> 1) ^ -(v[i] & 1);
    if (delta) for (let i = cols * delta; i < len; i++) v[i] += v[i - cols * delta];
    return { name, type, shape, step, v };
  });
  delete head.arrays; return { head, arrays };
}

// Tries a few ways to foretell each column (nothing, the row before, the row of the strand's same side) and keeps the smallest.
export function writePack({ head, arrays }) {
  const parts = [], items = arrays.map(({ name, type, shape, step, v: given }) => {
    const size = +type[1], v = new U[size](given.buffer, given.byteOffset, given.length), rows = shape[0], cols = shape.slice(1).reduce((a, x) => a * x, 1), len = rows * cols; let best = null;
    for (const delta of type[0] === 'f' ? [0] : [0, 1, 2]) for (const fold of type[0] === 'f' ? [0] : [0, 1]) {
      const q = v.slice(), top = 2 ** (size * 8 - 1); if (delta) for (let i = len - 1; i >= cols * delta; i--) q[i] -= v[i - cols * delta];
      if (fold) for (let i = 0; i < len; i++) q[i] = q[i] >= top ? 2 * (2 * top - q[i]) - 1 : 2 * q[i];
      const planes = Buffer.alloc(len * size); let o = 0; for (let k = 0; k < size; k++) for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) planes[o++] = q[r * cols + c] >>> (8 * k) & 255;
      const z = zlib.deflateRawSync(planes, { level: 9 }).length; if (!best || z < best.z) best = { z, planes, delta, fold };
    }
    parts.push(best.planes); return { name, type, shape, ...(step ? { step } : {}), ...(best.delta ? { delta: best.delta } : {}), ...(best.fold ? { fold: 1 } : {}) };
  });
  const h = Buffer.from(JSON.stringify({ ...head, arrays: items })), size = Buffer.alloc(4); size.writeUInt32LE(h.length);
  return Buffer.concat([Buffer.from('KPL1'), size, h, zlib.deflateRawSync(Buffer.concat(parts), { level: 9, memLevel: 9 })]);
}
