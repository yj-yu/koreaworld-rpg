// Cuts one indexed mesh into runs of up to 128 neighbouring triangles, each with a box.
// The worker writes one house or road piece after another, so a run in the original order is
// already compact, and coplanar faces keep their drawing order.
export const TRIANGLES = 128;
const LONG = 40, SHORTEST = 32; // metres, triangles

// Triangles or vertices handled between two pauses: a tile arrives in slices of a frame, and a slow machine needs short ones.
const STEP = 1023;

// A terrain tile is written in long rows. Heights never overlap, so its triangles may be regrouped into squares.
// With a supplied square grid, entries of order are destination cells.
// After scattering, each start has advanced to the end of its cell.
export function* regroup(pos, idx, pause, order, ends) {
  const nt = idx.length / 3, side = order ? Math.sqrt(order.length) : Math.max(1, Math.round(Math.sqrt(nt / (TRIANGLES * .8))));
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0, n = 1; i < pos.length; i += 3, n++) {
    if (pause && !(n & STEP)) yield;
    const x = pos[i], z = pos[i + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const sx = side / 3 / (x1 - x0 || 1), sz = side / 3 / (z1 - z0 || 1);
  const cell = side <= 256 ? new Uint16Array(nt) : new Uint32Array(nt);
  const start = ends || new Uint32Array(side * side + 1), out = new Uint32Array(idx.length);
  if (pause) yield;
  for (let t = 0, i = 0; t < nt; t++, i += 3) {
    if (pause && !(t + 1 & STEP)) yield;
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const u = Math.min(side - 1, (pos[a] + pos[b] + pos[c] - 3 * x0) * sx | 0), v = Math.min(side - 1, (pos[a + 2] + pos[b + 2] + pos[c + 2] - 3 * z0) * sz | 0);
    // By default every second row runs backwards, so a run crossing a cell border stays compact.
    const bin = order ? order[v * side + u] : v * side + (v & 1 ? side - 1 - u : u);
    cell[t] = bin; start[bin + 1]++;
  }
  for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
  if (pause) yield;
  for (let t = 0, i = 0; t < nt; t++) {
    if (pause && !(t + 1 & STEP)) yield;
    let o = start[cell[t]]++ * 3; out[o++] = idx[i++]; out[o++] = idx[i++]; out[o] = idx[i++];
  }
  if (pause) yield;
  return out;
}

// solid(vertex) tells whether the surface at that vertex may hide things behind it.
// Returns { n, data } in the layout of the Cluster struct, with first counted from this mesh's own first index.
// The WebGL pool (src/shell-pool.js) asks for larger runs: every run it draws is one more call for the driver.
export function* split(pos, idx, solid, pause, most = TRIANGLES, fewest = SHORTEST, long = LONG) {
  const nt = idx.length / 3;
  let room = Math.ceil(nt / 48) + 4, buffer = new ArrayBuffer(room * 32), F = new Float32Array(buffer), U = new Uint32Array(buffer);
  let n = 0, first = 0, count = 0, opaque = true;
  let ax = Infinity, ay = Infinity, az = Infinity, bx = -Infinity, by = -Infinity, bz = -Infinity;
  const close = end => {
    if (n === room) { room *= 2; const b = new ArrayBuffer(room * 32); new Uint32Array(b).set(U); buffer = b; F = new Float32Array(b); U = new Uint32Array(b); }
    const o = n++ * 8;
    F[o] = ax; F[o + 1] = ay; F[o + 2] = az; U[o + 3] = first * 3;
    F[o + 4] = bx; F[o + 5] = by; F[o + 6] = bz; U[o + 7] = count * 3 | (opaque && solid ? 512 : 0);
    first = end; count = 0; opaque = true;
    ax = ay = az = Infinity; bx = by = bz = -Infinity;
  };
  for (let t = 0; t < nt; t++) {
    let lx = Infinity, ly = Infinity, lz = Infinity, hx = -Infinity, hy = -Infinity, hz = -Infinity, s = true;
    for (let k = 0; k < 3; k++) {
      const v = idx[t * 3 + k], x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      if (x < lx) lx = x; if (x > hx) hx = x; if (y < ly) ly = y; if (y > hy) hy = y; if (z < lz) lz = z; if (z > hz) hz = z;
      if (solid && !solid(v)) s = false;
    }
    if (count) {
      const now = Math.max(bx - ax, by - ay, bz - az), next = Math.max(Math.max(bx, hx) - Math.min(ax, lx), Math.max(by, hy) - Math.min(ay, ly), Math.max(bz, hz) - Math.min(az, lz));
      if (count === most || count >= fewest && (next > long && next > now * 1.2 || solid && s !== opaque)) close(t);
    }
    if (lx < ax) ax = lx; if (ly < ay) ay = ly; if (lz < az) az = lz; if (hx > bx) bx = hx; if (hy > by) by = hy; if (hz > bz) bz = hz;
    opaque &&= s; count++;
    if (pause && !(t + 1 & STEP)) yield;
  }
  if (count) close(nt);
  if (pause) yield;
  return { n, data: U.slice(0, n * 8) };
}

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
