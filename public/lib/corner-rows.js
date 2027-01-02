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

// A box uses ABC ACD and the reverse fan uses ABC ADB. Try the
// corresponding corner of the preceding triangle. Never join across a
// change of material, colour, UV or surface direction, including -0.
const same32 = (a, b) => Object.is(Math.fround(a), Math.fround(b));
const triple = (v, a, b) => same32(v[a], v[b]) && same32(v[a + 1], v[b + 1]) && same32(v[a + 2], v[b + 2]);
const same = (p, n, uv, c, a, b) => triple(p, a * 3, b * 3) && triple(n, a * 3, b * 3) &&
  same32(uv[a * 2], uv[b * 2]) && same32(uv[a * 2 + 1], uv[b * 2 + 1]) && triple(c, a * 3, b * 3);

// Copy many small buildings straight into a few pages. Positions,
// normals, UVs and colours are finished separately, returning each
// column before allocating the next. Without release the catalog owns
// its source arrays and expects a flat list of corners.
export function cornerPage(sites, release) {
  const blocks = [], orders = [];
  let vertices = 0, corners = 0, block, order;
  function add(row, source) {
    if (!release) {
      row.start = vertices;
      row.count = source[0].length / 3;
      vertices += row.count;
      blocks.push({ data: source, used: row.count });
      return;
    }
    const { pos, nor, uv, col, count } = source;
    row.start = corners;
    row.count = count;
    corners += count;
    // Reserve about two boxes per remaining site. Near the end we
    // only need room for the vertices left in this building.
    const room = 64 * sites--;
    if (!order || order.used + count > order.data.length) {
      order = { data: new Uint32Array(Math.max(count, Math.min(8192, room))), used: 0 };
      orders.push(order);
    }
    const list = order.data, start = order.used;
    order.used += count;
    let next = vertices;
    for (let j = 0; j < count; j++) {
      const back = j % 3 === 0 ? 3 : j % 3 === 1 ? 2 : 4;
      list[start + j] = j >= back && same(pos, nor, uv, col, j, j - back) ? list[start + j - back] : vertices++;
    }
    for (let j = 0; j < count; j++) {
      if (list[start + j] !== next) continue;
      if (!block || block.used === block.width) {
        const width = Math.max(vertices - next, Math.min(4096, room));
        block = { data: [3, 3, 2, 3].map(n => new Float32Array(n * width)), width, used: 0 };
        blocks.push(block);
      }
      next++;
      const data = block.data, p = data[0], n = data[1], u = data[2], c = data[3];
      const k = block.used++, from = j * 3, to = k * 3;
      p[to] = pos[from]; p[to + 1] = pos[from + 1]; p[to + 2] = pos[from + 2];
      n[to] = nor[from]; n[to + 1] = nor[from + 1]; n[to + 2] = nor[from + 2];
      c[to] = col[from]; c[to + 1] = col[from + 1]; c[to + 2] = col[from + 2];
      u[2 * k] = uv[2 * j]; u[2 * k + 1] = uv[2 * j + 1];
    }
  }
  function column(i, size) {
    if (release && blocks.length === 1 && vertices === blocks[0].width) {
      const a = blocks[0].data[i];
      blocks[0].data[i] = null;
      return a;
    }
    const out = new Float32Array(vertices * size);
    let at = 0;
    for (const { data, used } of blocks) {
      const n = used * size, a = data[i];
      out.set(a.length === n ? a : a.subarray(0, n), at);
      at += n;
      if (release) { release(a); data[i] = null; }
    }
    return out;
  }
  // Multi-draw reads byte offsets. The largest short is a restart marker.
  function index(rows) {
    const out = vertices > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
    let at = 0;
    for (const { data, used } of orders) {
      out.set(data.subarray(0, used), at);
      at += used;
      release(data);
    }
    orders.length = 0;
    for (const row of rows) row.start *= out.BYTES_PER_ELEMENT;
    return out;
  }
  function discard() {
    if (!release) return;
    for (const { data } of blocks) for (const col of data) if (col) release(col);
    for (const { data } of orders) release(data);
  }
  return { add, column, index, discard, get vertices() { return vertices; } };
}
