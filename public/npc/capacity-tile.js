// KCAP v1. The public decoder keeps ordinary mutable Maps for offline
// consumers. The regional worker may instead retain the decompressed bytes.
export const KCAP_MAGIC = 0x5041434b;
const HEADER = 8, STRIDE = 16, SLOTS = 32 * 32;
const TINY = 8, DENSE = 64;

function columns(view, offset, row) {
  row[0] = view.getUint32(offset + 2, true);
  row[1] = view.getUint32(offset + 6, true);
  row[2] = view.getUint16(offset + 10, true);
  row[3] = view.getUint16(offset + 12, true);
  row[4] = view.getUint16(offset + 14, true);
  return row;
}

class IndexedTile {
  constructor(view, offsets, size) {
    this.view = view;
    this.offsets = offsets;
    this.size = size;
  }

  // A plain get returns an independent row. The population loop supplies
  // a single local scratch row and copies its five numbers immediately.
  get(slot, scratch) {
    const dense = this.offsets.length === SLOTS;
    let offset = this.offsets[dense ? slot : slot >> 5];
    if (!dense && offset) {
      // Coastal tiles usually have 1-3 occupied cells per nonempty row.
      // Their directory points to the first occupied cell in each row.
      while (offset < this.view.byteLength && this.view.getUint16(offset, true) < slot) offset += STRIDE;
      if (offset === this.view.byteLength || this.view.getUint16(offset, true) !== slot) return;
    }
    if (offset) return columns(this.view, offset, scratch || [0, 0, 0, 0, 0]);
  }
}

function decode(ab, compact) {
  const view = new DataView(ab);
  if (view.byteLength < HEADER || view.getUint32(0, true) !== KCAP_MAGIC) return new Map();
  const n = view.getUint16(4, true);
  if (n > SLOTS || view.byteLength < HEADER + n * STRIDE) return new Map();
  if (compact && n >= TINY && view.byteLength === HEADER + n * STRIDE) {
    const dense = n >= DENSE;
    const offsets = new Uint16Array(dense ? SLOTS : 32);
    let previous = -1;
    for (let k = 0; k < n; k++) {
      const offset = HEADER + k * STRIDE;
      const slot = view.getUint16(offset, true);
      if (slot >= SLOTS || slot <= previous) return new Map();
      previous = slot;
      offsets[dense ? slot : slot >> 5] ||= offset; // zero indicates no record
    }
    return new IndexedTile(view, offsets, n);
  }
  const rows = new Map();
  for (let k = 0; k < n; k++) {
    const offset = HEADER + k * STRIDE;
    const slot = view.getUint16(offset, true);
    if (slot >= SLOTS || rows.has(slot)) return new Map();
    rows.set(slot, columns(view, offset, [0, 0, 0, 0, 0]));
  }
  return rows;
}

export function decodeKCap(ab) {
  return decode(ab, false);
}

export function packedKCap(ab) {
  return decode(ab, true);
}
