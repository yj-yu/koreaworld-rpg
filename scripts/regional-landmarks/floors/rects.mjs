// Joins neighbouring cells of one height into as few upright rectangles as a greedy search finds.
const { round } = Math;

/** level[k] is a height or null. Returns [{ x0, x1, z0, z1, y, area }], largest first, of at least minArea square metres. */
export function rectangles({ nx, nz, size, x0, z0 }, level, { minArea = 2.5, step = .04, most = 12 } = {}) {
  const key = level.map(y => (y == null ? null : round(y / step))), out = [];
  while (out.length < most) {
    const best = largest(key, nx, nz);
    if (!best || best.n * size * size < minArea) break;
    let sum = 0;
    for (let j = best.j0; j <= best.j1; j++) for (let i = best.i0; i <= best.i1; i++) { sum += level[j * nx + i]; key[j * nx + i] = null; }
    out.push({ x0: x0 + best.i0 * size, x1: x0 + (best.i1 + 1) * size, z0: z0 + best.j0 * size, z1: z0 + (best.j1 + 1) * size, y: sum / best.n, area: best.n * size * size });
  }
  return out;
}

// Largest rectangle of one value: for every row the run of equal cells above each column, then the widest block under every column height.
function largest(key, nx, nz) {
  const run = new Int32Array(nx);
  let best = null;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) { const k = key[j * nx + i]; run[i] = k == null ? 0 : j && key[(j - 1) * nx + i] === k ? run[i] + 1 : 1; }
    for (let i = 0; i < nx; i++) if (run[i]) {
      const k = key[j * nx + i];
      let low = run[i];
      for (let e = i; e < nx && key[j * nx + e] === k; e++) {
        if (run[e] < low) low = run[e];
        const n = low * (e - i + 1);
        if (n > (best?.n ?? 0)) best = { n, i0: i, i1: e, j0: j - low + 1, j1: j };
      }
    }
  }
  return best;
}
