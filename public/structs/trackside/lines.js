// The regional tracks of one 16 km tile (public/korea/rw_*.json) as segments by 500 m chunk, for things that must keep
// clear of a railway. Plain arrays: a tile of a big junction has some 20,000 points.
export const TILE = 16000, CHUNK = 500;
const { floor, max, min } = Math;

export function trackCells(tile, reach) {
  const cells = new Map();
  const add = (ax, az, bx, bz) => {
    for (let i = floor((min(ax, bx) - reach) / CHUNK); i <= floor((max(ax, bx) + reach) / CHUNK); i++) for (let j = floor((min(az, bz) - reach) / CHUNK); j <= floor((max(az, bz) + reach) / CHUNK); j++) {
      const k = i + ',' + j; (cells.get(k) || cells.set(k, []).get(k)).push(ax, az, bx, bz);
    }
  };
  for (const [, a] of tile?.t || []) {
    let x = 0, z = 0;
    for (let i = 0; i < a.length; i += 3) { const px = x, pz = z; x += a[i]; z += a[i + 1]; if (i) add(px / 10, pz / 10, x / 10, z / 10); }
  }
  for (const [k, v] of cells) cells.set(k, Float32Array.from(v));
  return cells;
}

// Is (x, z) within r metres of a segment of S ([ax, az, bx, bz, ...])?
export function besideTrack(S, x, z, r) {
  for (let i = 0; i < S.length; i += 4) {
    const ax = S[i], az = S[i + 1], dx = S[i + 2] - ax, dz = S[i + 3] - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < r * r) return true;
  }
  return false;
}
