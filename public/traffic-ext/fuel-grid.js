// The binary stores signed int32 decimetres, so either kilometre
// coordinate is within ±214749. Pack both into an exact JS integer.
const cell = (x, z) => x * 524288 + z;

export function fuelGrid({s, n}, stride) {
  const heads = new Map();
  // One-based links, zero for end of chain. Prepend backwards so ties
  // in a tile keep file order without an array for each sparse tile.
  const next = n <= 65535 ? new Uint16Array(n) : new Uint32Array(n);
  for (let i = n - 1; i >= 0; i--) {
    const k = cell(Math.floor(s[i * stride] / 1000), Math.floor(s[i * stride + 1] / 1000));
    next[i] = heads.get(k) || 0;
    heads.set(k, i + 1);
  }

  function nearby(x, z, visit, radius = 2000) {
    const right = Math.floor((x + radius) / 1000), bottom = Math.floor((z + radius) / 1000);
    for (let a = Math.floor((x - radius) / 1000); a <= right; a++) {
      for (let b = Math.floor((z - radius) / 1000); b <= bottom; b++) {
        for (let id = heads.get(cell(a, b)); id; id = next[id - 1]) visit(id - 1);
      }
    }
  }

  function nearest(x, z, inner = -1, outer = 1e9) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    let best = -1, distance = outer;
    function consider(i) {
      const offset = i * stride;
      if (s[offset + 6]) return; // charging bay
      const dx = s[offset] - x, dz = s[offset + 1] - z;
      if (Math.abs(dx) > distance || Math.abs(dz) > distance) return;
      const d = Math.hypot(dx, dz);
      if (d > inner && (d < distance || (d === distance && i < best))) {
        best = i;
        distance = d;
      }
    }
    // A tow requires a different forecourt, strictly inside both limits.
    // Its full 3.5 km search fits in at most eight rows and columns.
    const bounded = outer <= 3500;
    if (Math.abs(x) < 1e9 && Math.abs(z) < 1e9) nearby(x, z, consider, bounded ? outer : 2000);
    if (!bounded && distance >= 2000) for (let i = 0; i < n; i++) consider(i);
    return best < 0 ? null : {x: s[best * stride], z: s[best * stride + 1], d: distance};
  }

  return {nearby, nearest};
}
