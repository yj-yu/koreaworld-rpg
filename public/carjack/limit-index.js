// The regional graph replaces the suffix of edges in place. A rebuild may
// have exactly the old length. A weak identity check at the tail catches it
// without holding any part of the retired road network through the badge.
const cell = n => Math.floor(n / 128);
const key = (x, z) => x * 65536 + z;

// Midpoint samples every 192 m leave at most 96 m of error per axis.
// Any point within 30 m is in the same or a neighbouring 128 m cell.
function spans(p, j) {
  const d = Math.max(Math.abs(p[j + 2] - p[j]), Math.abs(p[j + 3] - p[j + 1]));
  return Number.isFinite(d) ? Math.max(1, Math.ceil(d / 192)) : 0;
}

export function createLimitIndex() {
  let length = -1, identity;
  const heads = new Map();
  let rows = null;
  function rebuild(edges) {
    heads.clear();
    length = edges.length;
    identity = new WeakSet([edges]);
    if (length) identity.add(edges[length - 1]);
    let size = 0;
    for (const e of edges) if (e.vl && !e.ys) {
      for (let j = 0; j + 3 < e.pts.length; j += 2) size += spans(e.pts, j);
    }
    // One-based offsets, with zero marking the end of a cell's chain.
    // Reuse the buffer between similarly sized regions.
    const need = 1 + 3 * size;
    if (!rows || rows.length < need || rows.length > need * 2) rows = new Uint32Array(need);
    let next = 1;
    // Prepend in reverse so ties still select the first road in the graph.
    for (let id = length - 1; id >= 0; id--) {
      const e = edges[id];
      if (!e.vl || e.ys) continue;
      const p = e.pts;
      for (let j = (p.length & ~1) - 4; j >= 0; j -= 2) {
        const count = spans(p, j);
        let previous;
        for (let s = 0; s < count; s++) {
          const f = (s + .5) / count;
          const x = p[j] + (p[j + 2] - p[j]) * f;
          const z = p[j + 1] + (p[j + 3] - p[j + 1]) * f;
          const k = key(cell(x), cell(z));
          if (previous === k) continue;
          previous = k;
          rows[next] = id;
          rows[next + 1] = j;
          rows[next + 2] = heads.get(k) || 0;
          heads.set(k, next);
          next += 3;
        }
      }
    }
  }
  function nearest(edges, x, z) {
    if (length !== edges.length || !identity.has(edges) ||
        (length && !identity.has(edges[length - 1]))) rebuild(edges);
    let distance = 900, best = null;
    const cx = cell(x), cz = cell(z);
    for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gz = cz - 1; gz <= cz + 1; gz++) {
      for (let i = heads.get(key(gx, gz)); i; i = rows[i + 2]) {
        const e = edges[rows[i]];
        if (e.dead || !e.vl || e.ys) continue;
        const p = e.pts, j = rows[i + 1], ax = p[j], az = p[j + 1];
        const dx = p[j + 2] - ax, dz = p[j + 3] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        const d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2;
        if (d < distance) { distance = d; best = e; }
      }
    }
    return best;
  }
  function clear() {
    length = -1;
    identity = rows = null;
    heads.clear();
  }
  return { nearest, clear };
}
