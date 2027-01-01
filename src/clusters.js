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

// Keep the hot loop outside the generator. A dense cell may cross
// several pauses. Continue from its previous bounds each time.
function measure(pos, idx, start, end, box, n) {
  let ax = box[n], ay = box[n+1], az = box[n+2], bx = box[n+4], by = box[n+5], bz = box[n+6];
  for (let i = start; i < end; i++) {
    const k = 3 * idx[i], x = pos[k], y = pos[k+1], z = pos[k+2];
    if (x < ax) ax = x; if (y < ay) ay = y; if (z < az) az = z;
    if (x > bx) bx = x; if (y > by) by = y; if (z > bz) bz = z;
  }
  box[n] = ax; box[n+1] = ay; box[n+2] = az;
  box[n+4] = bx; box[n+5] = by; box[n+6] = bz;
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
  let next = pause ? 3072 : Infinity;
  first = 0;
  for (let r = 0; r < count; r++) {
    const end = ends[r], n = r*8;
    box[n] = box[n+1] = box[n+2] = Infinity; data[n+3] = first*3;
    box[n+4] = box[n+5] = box[n+6] = -Infinity; data[n+7] = (end-first)*3;
    for (let i = first*3; i < end*3;) {
      if (i === next) { next += 3072; yield; }
      const stop = Math.min(next, end*3);
      measure(pos, idx, i, stop, box, n);
      i = stop;
    }
    first = end;
  }
  return [idx, data];
}
