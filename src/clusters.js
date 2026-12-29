// The city builders cut tiles too, so the code lives in public/ where a worker can load it.
import { regroup } from '../public/lib/clusters.js';
export * from '../public/lib/clusters.js';

// Visit adjacent 1/64 cells along a Hilbert curve. Consecutive aligned
// groups of 4, 16 and 64 cover a square even at a change of direction.
let sequence;
function tileOrder() {
  if (sequence) return sequence;
  const table = new Uint16Array(4096);
  for (let i = 0; i < 4096; i++) {
    let x = 0, z = 0;
    for (let q = i, s = 1; s < 64; s *= 2, q >>= 2) {
      const a = q >> 1 & 1, b = (q ^ a) & 1;
      if (!b) {
        const prev = x;
        x = a ? s-1-z : z; z = a ? s-1-prev : prev;
      }
      x += a*s; z += b*s;
    }
    table[z*64 + x] = i;
  }
  sequence = table;
  return table;
}
// Shared WebGL terrain: a dense square gets its own range. Join up
// neighbouring squares with few faces. Build exact world bounds from
// all corners, including triangles spanning more than one cell.
export function* groundRuns(pos, idx, pause) {
  const ends = new Uint32Array(4097);
  idx = yield* regroup(pos, idx, pause, tileOrder(), ends);
  // Compact the ranges into the part of the cell table already consumed.
  // This lets us allocate just the bounds we keep, even on a sparse tile.
  let count = 0, first = 0;
  for (let cell = 0; cell < 4096;) {
    // Try 8 by 8, 4 by 4, 2 by 2, a pair, then a single cell.
    let width = 64;
    while (width > 1 && (cell % width || ends[cell+width-1]-first > 1024))
      width /= width > 4 ? 4 : 2;
    cell += width;
    const end = ends[cell-1];
    if (end === first) continue;
    ends[count++] = end; first = end;
  }
  // The table counts triangles. The upload ranges count indices.
  const data = new Uint32Array(count*8), box = new Float32Array(data.buffer);
  let next = 3072;
  first = 0;
  for (let r = 0; r < count; r++) {
    const end = ends[r], n = r*8;
    let ax = Infinity, ay = Infinity, az = Infinity, bx = -Infinity, by = -Infinity, bz = -Infinity;
    for (let i = first*3; i < end*3; i++) {
      if (pause && i === next) { next += 3072; yield; }
      const k = 3 * idx[i], x = pos[k], y = pos[k+1], z = pos[k+2];
      if (x < ax) ax = x; if (y < ay) ay = y; if (z < az) az = z;
      if (x > bx) bx = x; if (y > by) by = y; if (z > bz) bz = z;
    }
    box[n] = ax; box[n+1] = ay; box[n+2] = az; data[n+3] = first*3;
    box[n+4] = bx; box[n+5] = by; box[n+6] = bz; data[n+7] = (end-first)*3;
    first = end;
  }
  return [idx, data];
}
