// Each cell can have independent building, cover, school, road and crossing data.
// The catalogue keeps the original pairs for the large map. Streaming needs only
// membership. Never allocate a rectangle sized by a distant or corrupted outlier.
export function catalogueLayers(columns) {
  if (columns.length > 8) throw new RangeError('Too many regional layers');
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const pairs of columns) {
    if (pairs == null) continue;
    if (!Array.isArray(pairs) || pairs.length % 2) throw Error('Invalid regional coordinates');
    for (let i = 0; i < pairs.length; i += 2) {
      const x = pairs[i], z = pairs[i + 1];
      if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z)) throw Error('Invalid regional coordinates');
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      z0 = Math.min(z0, z);
      z1 = Math.max(z1, z);
    }
  }
  const width = x1 - x0 + 1, height = z1 - z0 + 1;
  if (width <= 0) return columns.map(() => () => false);
  if (width * height > 65536) return sparse(columns);

  const bits = new Uint8Array(width * height);
  return columns.map((pairs, layer) => {
    const mask = 1 << layer;
    for (let i = 0; i < (pairs?.length || 0); i += 2) {
      bits[(pairs[i + 1] - z0) * width + pairs[i] - x0] |= mask;
    }
    return (x, z) => x >= x0 && z >= z0 && x <= x1 && z <= z1 &&
      (bits[(z - z0) * width + x - x0] & mask) !== 0;
  });
}

function sparse(columns) {
  const rows = new Map();
  return columns.map((pairs, layer) => {
    const mask = 1 << layer;
    for (let i = 0; i < (pairs?.length || 0); i += 2) {
      const x = pairs[i], z = pairs[i + 1];
      if (!rows.has(z)) rows.set(z, new Map());
      const row = rows.get(z);
      row.set(x, (row.get(x) || 0) | mask);
    }
    return (x, z) => (rows.get(z)?.get(x) & mask) !== 0;
  });
}

// The JSON keeps [cell offset, decimetres] pairs for map tools. A running
// client needs their order and exact values, not thousands of tiny arrays.
// Leave any extended or fractional row intact for the ordinary pair reader.
export function packTerraces(pads) {
  if (!Array.isArray(pads)) return;
  rows: for (const row of pads) {
    const cells = row[3];
    if (!Array.isArray(cells) || !cells.length) continue;
    const pairs = new Int16Array(cells.length * 2);
    for (let i = 0; i < cells.length; i++) {
      const pair = cells[i];
      if (!Array.isArray(pair) || pair.length !== 2 ||
          pair[0] !== (pair[0] << 16 >> 16) || pair[1] !== (pair[1] << 16 >> 16)) continue rows;
      pairs[2 * i] = pair[0];
      pairs[2 * i + 1] = pair[1];
    }
    row[3] = pairs;
  }
}
