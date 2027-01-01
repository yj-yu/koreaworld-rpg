// Reads the corners of a shape straight from their array. three's getX, getY, getZ and getComponent fetch the array again for every
// number (it is a getter in this game, see geometry-rest.js) and ask each time whether it is normalized. Joining and fitting a palace
// reads a million numbers that way. The values are those three gives, to the last bit.
const WHOLE = new Map([[Int8Array, 127], [Uint8Array, 255], [Uint8ClampedArray, 255], [Int16Array, 32767], [Uint16Array, 65535], [Int32Array, 2147483647], [Uint32Array, 4294967295]]);

// Where the numbers of an attribute lie: row[from + i * step + c], divided by `by` when it is not 0. null: only the attribute knows (half floats).
export function rowOf(a) {
  const woven = a.isInterleavedBufferAttribute, row = woven ? a.data.array : a.array;
  if (a.isFloat16BufferAttribute || !ArrayBuffer.isView(row)) return null;
  const by = a.normalized && !(row instanceof Float32Array) ? WHOLE.get(row.constructor) : 0;
  return by === undefined ? null : { row, by, step: woven ? a.data.stride : a.itemSize, from: woven ? a.offset : 0 };
}

// Corners `at` to `end` of an attribute, `size` numbers each, into out from place `to` on. Numbers the attribute does not have become `none`.
export function copyRow(a, at, end, size, out, to = 0, none = 0) {
  const r = rowOf(a), own = Math.min(size, a.itemSize);
  if (!r) { for (let i = at; i < end; i++) for (let c = 0; c < size; c++) out[to++] = c < own ? a.getComponent(i, c) : none; return; }
  const { row, by, step } = r;
  for (let k = r.from + at * step, last = r.from + end * step; k < last; k += step, to += size) {
    if (by) for (let c = 0; c < own; c++) out[to + c] = Math.max(row[k + c] / by, -1);
    else for (let c = 0; c < own; c++) out[to + c] = row[k + c];
    for (let c = own; c < size; c++) out[to + c] = none;
  }
}

// The numbers of an index, or null when it is no plain list.
export const orderOf = ix => ix && !ix.isInterleavedBufferAttribute && !ix.normalized && ix.itemSize === 1 && ArrayBuffer.isView(ix.array) ? ix.array : null;

// The box and the ball three would put round n corners of `size` numbers each, a slice of corners at a time.
export function* boundsOf(row, n, size, slice = 16384) {
  let ax = Infinity, ay = Infinity, az = Infinity, bx = -Infinity, by = -Infinity, bz = -Infinity, far = 0;
  for (let a = 0; a < n; a += slice) {
    for (let k = a * size, end = Math.min(n, a + slice) * size; k < end; k += size) {
      const x = row[k], y = row[k + 1], z = row[k + 2];
      ax = Math.min(ax, x); ay = Math.min(ay, y); az = Math.min(az, z);
      bx = Math.max(bx, x); by = Math.max(by, y); bz = Math.max(bz, z);
    }
    yield;
  }
  const cx = n ? (ax + bx) * .5 : 0, cy = n ? (ay + by) * .5 : 0, cz = n ? (az + bz) * .5 : 0;
  for (let a = 0; a < n; a += slice) {
    for (let k = a * size, end = Math.min(n, a + slice) * size; k < end; k += size) {
      const x = cx - row[k], y = cy - row[k + 1], z = cz - row[k + 2];
      far = Math.max(far, x * x + y * y + z * z);
    }
    yield;
  }
  return { min: [ax, ay, az], max: [bx, by, bz], center: [cx, cy, cz], radius: Math.sqrt(far) };
}
// The same in one go
export function bounds(row, n, size) { const it = boundsOf(row, n, size, Infinity); let r; while (!(r = it.next()).done); return r.value; }
