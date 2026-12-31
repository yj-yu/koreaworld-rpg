// Baked shop fronts are illustrative. Reserve the same wall intervals for
// named shops on every quality setting, before splitting into 1 km tiles.
import { STORE } from '../../public/props-ext/shop-words.js';

// The baked position is rounded to 0.1 m, yaw to 0.01 rad. Use the sign's
// wall frame for depth, so a long board does not magnify the yaw error.
export function coversSign([, x, y, z, yaw, sx = 1, sy = 1], [f, t, hw, , bottom, top, floor], uv) {
  if (floor !== 1 || top <= y) return false;
  const nx = f[6], nz = f[7];
  if (Math.sin(yaw) * nx + Math.cos(yaw) * nz < .999) return false;
  const dx = x - f[0] - t * f[8], dz = z - f[1] - t * f[9];
  const along = dx * nz - dz * nx, half = sx * STORE[0];
  if (!(Math.abs(dx * nx + dz * nz) < .2 && Math.abs(along) < half + hw)) return false;
  if (bottom < y + sy * STORE[1]) return true;

  // The board can clear the roof while the display window covers the door.
  // Use the signed bay and alternating glass leaf from props/shop-fronts.js.
  const u = uv?.[2 * f[18]];
  if (!f[12] || f[11]?.glassLobby || !Number.isFinite(u) || Math.abs(y - f[2]) > .25) return false;
  const height = f[3] - f[2] - 1.8, n = Math.max(1, Math.round(f[10] / 4.5));
  const w = f[10] / n, j = Math.floor(t / w);
  if (height < 1.8 || height > 3.2 || w < 2.6 || j < 0 || j >= n) return false;
  const mid = (j + .5) * w, porch = f[11]?.porch;
  if (porch && Math.hypot(f[0] + f[8] * mid + nx * .2 - porch[0], f[1] + f[9] * mid + nz * .2 - porch[1]) < porch[2] + w / 2) return false;
  const dir = f[8] * nz - f[9] * nx < 0 ? -1 : 1;
  const door = dir * (mid - t) + (Math.round(u + j) & 1 ? -1 : 1) * (w / 2 - .8);
  return Math.abs(along - door) < half;
}

// Look up the stores, not the boards. A shop in the next chunk can have
// its wall on this side of the boundary. Keep the original rows as keys.
export function storeIndex(rows, slot) {
  const cells = new Map(), cell = x => Math.floor(x / 16), key = (i, j) => i * 65536 + j;
  let maxWidth = 0;
  for (const row of rows) if (row[0] === slot) {
    const id = key(cell(row[1]), cell(row[3]));
    if (!cells.has(id)) cells.set(id, []);
    cells.get(id).push(row);
    maxWidth = Math.max(maxWidth, STORE[0] * (row[5] ?? 1));
  }
  return (items, blocked = new Set(), uv) => {
    for (const item of items) {
      const [f, t, hw] = item;
      if (item[6] !== 1) continue;
      const x = f[0] + t * f[8], z = f[1] + t * f[9], r = hw + maxWidth + .2;
      for (let i = cell(x - r); i <= cell(x + r); i++) for (let j = cell(z - r); j <= cell(z + r); j++) {
        const here = cells.get(key(i, j));
        if (here) for (const row of here) if (coversSign(row, item, uv)) blocked.add(row);
      }
    }
    return blocked;
  };
}

// The aggregate keeps part labels, the renderer omits them. Refitting the
// ground can change the ordering of a single tile. Match complete rows,
// including repeated placements, and retain the renderer's drawing order.
export function keepTileRows(source, tile, blocked, file) {
  const stale = () => { throw Error('Outdated tile ' + file); };
  if (source.length !== tile.length) stale();
  const rows = new Map();
  for (const row of source) {
    const bare = typeof row.at(-1) === 'string' ? row.slice(0, -1) : row;
    const key = JSON.stringify(bare), remove = blocked.has(row), entry = rows.get(key);
    if (!entry) rows.set(key, { count: 1, remove });
    else {
      if (entry.remove !== remove) throw Error('Ambiguous placement in ' + file);
      entry.count++;
    }
  }
  return tile.filter(row => {
    const entry = rows.get(JSON.stringify(row));
    if (!entry || !entry.count) stale();
    entry.count--;
    return !entry.remove;
  });
}
