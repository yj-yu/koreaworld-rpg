// Block yards only mark occupied cells. The order of independent circles
// doesn't matter, but rounding a coordinate can change the nearest cell.
// Pack doubles by kilometre column and keep the widest radius as a halo.
const SIDE = 1000;
const COLUMNS = 1024;

export function yardCircles(rows) {
  const packed = new Float64Array(rows.length * 3);
  const starts = new Uint32Array(COLUMNS + 1);
  const column = x => Math.floor(x / SIDE) & (COLUMNS - 1);
  let widest = 0;
  for (const row of rows) {
    starts[column(row[0])] += 3;
    widest = Math.max(widest, row[2]);
  }
  for (let i = 1; i <= COLUMNS; i++) starts[i] += starts[i - 1];
  for (const row of rows) {
    const col = column(row[0]);
    starts[col] -= 3;
    const i = starts[col];
    packed[i] = row[0];
    packed[i + 1] = row[1];
    packed[i + 2] = row[2];
  }

  return (x0, z0, size, out) => {
    const x1 = x0 + size, z1 = z0 + size;
    const first = Math.floor((x0 - widest) / SIDE);
    const last = Math.min(first + COLUMNS - 1, Math.floor((x1 + widest) / SIDE));
    for (let cell = first; cell <= last; cell++) {
      const col = cell & (COLUMNS - 1);
      for (let i = starts[col]; i < starts[col + 1]; i += 3) {
        const x = packed[i], z = packed[i + 1], r = packed[i + 2];
        if (x + r > x0 && x - r < x1 && z + r > z0 && z - r < z1) out.push([x, z, r]);
      }
    }
    return out;
  };
}
