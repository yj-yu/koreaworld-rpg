// Sparse by 500 m worker cell. Three signed words per crossing, without
// keeping a nationwide graph, extra fetch or per-frame distance query.
import { cellKey } from './axis.js';

export function crossings(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 512) return null;
  const keys = new Int32Array(rows.length * 3);
  let o = 0, prev = -Infinity;
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 7 || !row.every(Number.isInteger)) return null;
    const [tx, tz, x, z, angle, length, width] = row;
    const key = cellKey(tx, tz);
    if (Math.abs(tx) > 2000 || Math.abs(tz) > 2000 || key <= prev) return null;
    if (x < 0 || z < 0 || x >= 5000 || z >= 5000 || angle < 0 || angle >= 1024) return null;
    if (length < 140 || length > 900 || width < 16 || width > 70) return null;
    keys[o++] = prev = key;
    keys[o++] = x * 8192 + z;
    keys[o++] = length * 131072 + width * 1024 + angle;
  }
  return keys;
}

export function crossingAt(keys, tx, tz) {
  if (!keys) return;
  const key = cellKey(tx, tz);
  let low = 0, high = keys.length / 3;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (keys[mid * 3] < key) low = mid + 1;
    else high = mid;
  }
  const i = low * 3;
  if (keys[i] !== key) return;
  const offset = keys[i + 1], shape = keys[i + 2];
  return [tx, tz, offset >>> 13, offset & 8191, shape & 1023, shape >>> 17, (shape >>> 10) & 127];
}
