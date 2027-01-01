import { CELL, faceWindows } from './facade-relief.js';

// Project the current boards into this wall's axes. Include blades on the
// short returns, and allow room below them for the view from street level.
export function obstructions(f, signs, F) {
  const [x, z, rx, rz, nx, nz, y, h, width, , , count] = f, out = [];
  function add(data, stride) {
    if (!data) return;
    for (let i = 0; i < data.length; i += stride) {
      const hi = data[i + 3] - y;
      if (hi < h - .02) continue;
      const u = data[i] - x, v = data[i + 1] - z;
      const t = u * rx + v * rz, d = u * nx + v * nz;
      const side = stride === 7 ? data[i + 4] : 0;
      const along = side ? Math.abs(data[i + 6] * rx - data[i + 5] * rz) : 0;
      const across = side ? Math.abs(data[i + 6] * nx - data[i + 5] * nz) : 0;
      const gap = side ? side * along + .34 * across + .14 : .86;
      if (t + gap < 0 || t - gap > width * count || Math.abs(d) > 1.24 + side * across) continue;
      out.push([t - gap, t + gap, data[i + 2] - y - .56, hi + .12]);
    }
  }
  add(signs?.rects, 7);
  add(signs?.blades, 4);
  // Low quality and pending tiles use the measured openings above. Once
  // facade-relief has read the visible wall, recheck its actual apertures,
  // including any added rain pipe or brick window head. All spans fit in
  // one cell placed at the start of the wall, even when crossing a tile.
  const mid = width * count * .5;
  const key = Math.floor((x + rx * mid) / CELL) + ',' + Math.floor((z + rz * mid) / CELL);
  for (const i of F?.by?.get(key) || []) {
    if (Math.hypot(F[i] - x, F[i + 1] - z) > .055 || F[i + 12] * nx + F[i + 13] * nz < .98) continue;
    faceWindows(F, i, Math.min(x, F[i + 2]) - .2, Math.min(z, F[i + 3]) - .2, (u, v, dx, dz, bottom, top, glass, ...trim) => {
      const a = (u - x) * rx + (v - z) * rz, b = a + dx * rx + dz * rz;
      const pad = glass ? .008 : top > bottom ? .093 : .015;
      const below = glass ? .061 : top > bottom ? .02 : .055 * trim[16] + .008;
      out.push([a - pad, b + pad, bottom - y - below, top - y + .008]);
    });
  }
  return out;
}
