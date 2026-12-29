// Each occupied 8 x 8 block has a directory of offsets into one shared
// array of segment IDs. Keep the 30 m cell boundaries even in negative
// quadrants: two equidistant ways must be visited in input order.
const key = (i, j) => (i >> 3) * 65536 + (j >> 3);
const slot = (i, j) => (i & 7) * 8 + (j & 7);

function cells(s, reach, size, visit) {
  const left = Math.floor((Math.min(s[0], s[2]) - reach) / size);
  const right = Math.floor((Math.max(s[0], s[2]) + reach) / size);
  const top = Math.floor((Math.min(s[1], s[3]) - reach) / size);
  const bottom = Math.floor((Math.max(s[1], s[3]) + reach) / size);
  for (let i = left; i <= right; i++) {
    for (let j = top; j <= bottom; j++) visit(key(i, j), slot(i, j));
  }
}

export function indexSegments(segs, reach, size) {
  const blocks = new Map();
  function count(id, pos) {
    let offsets = blocks.get(id);
    if (!offsets) blocks.set(id, offsets = new Uint32Array(65));
    offsets[pos]++;
  }
  for (const s of segs) cells(s, reach, size, count);

  // Inclusive ends become starts as reverse insertion fills each span.
  // The extra offset remains the end of the last cell in a block.
  let total = 0;
  for (const offsets of blocks.values()) {
    for (let i = 0; i < offsets.length; i++) offsets[i] = total += offsets[i];
  }
  if (total > 0xffffffff) throw new RangeError('Too many speed segment references');
  const ids = new Uint32Array(total);
  for (let k = segs.length - 1; k >= 0; k--) {
    cells(segs[k], reach, size, (id, pos) => { ids[--blocks.get(id)[pos]] = k; });
  }

  function at(x, z) {
    const i = Math.floor(x / size), j = Math.floor(z / size);
    const offsets = blocks.get(key(i, j));
    if (!offsets) return;
    const pos = slot(i, j);
    if (offsets[pos] !== offsets[pos + 1]) return ids.subarray(offsets[pos], offsets[pos + 1]);
  }
  return { segs, at };
}
