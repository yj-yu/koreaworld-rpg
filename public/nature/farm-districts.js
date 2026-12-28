// Farm rows are positional. Detect an older district index paired with a
// new county order, including districts that have the same short name.
export function farmRegistryKey(data) {
  let value = 17;
  for (let i = 0; i < data.names.length; i++) {
    const name = data.names[i], offset = i * data.cols.length;
    for (let j = 0; j < name.length; j++) value = Math.imul(value, 31) + name.charCodeAt(j);
    value = Math.imul(value, 31) + data.at[offset];
    value = Math.imul(value, 31) + data.at[offset + 1];
  }
  return value >>> 0;
}

// FRG1 stores a row directory and runs of (exclusive end, one-based county).
// Read directly from the inflated buffer instead of expanding the grid.
export function readFarmDistricts(buffer, data, cell = 240) {
  const view = new DataView(buffer);
  const x0 = view.getInt16(4, true), z0 = view.getInt16(6, true);
  const width = view.getUint16(8, true), height = view.getUint16(10, true);
  const offset = row => view.getUint32(20 + row * 4, true);
  if (view.getUint32(0, true) !== 0x31475246 || !width || !height ||
      view.getUint16(12, true) !== cell || view.getUint16(14, true) !== data.names.length ||
      view.getUint32(16, true) !== farmRegistryKey(data) ||
      offset(0) !== 20 + 4 * (height + 1) || offset(height) !== view.byteLength) {
    throw Error('Incompatible farm district index');
  }
  // Validate row bounds once. A teleport only needs the destination row.
  for (let row = 0; row < height; row++) {
    const size = offset(row + 1) - offset(row);
    if (size < 0 || size % 3 || size > width * 3) throw Error('Invalid district row');
  }
  return function districtAt(x, z) {
    const col = Math.floor(x / cell) - x0, row = Math.floor(z / cell) - z0;
    if (!(col >= 0 && col < width && row >= 0 && row < height)) return -1;
    let lo = offset(row);
    const end = offset(row + 1);
    let hi = end;
    while (lo < hi) {
      const mid = lo + Math.floor((hi - lo) / 6) * 3;
      if (view.getUint16(mid, true) <= col) lo = mid + 3;
      else hi = mid;
    }
    if (lo === end) return -1;
    const index = view.getUint8(lo + 2) - 1;
    return index < data.names.length ? index : -1;
  };
}
