// A modelled block cut into parts that can be left out of the picture: everything within 32 m that faces the same way.
//
// The window frames of one block are up to 3,000 bars with 24,000 triangles. Drawn whole, nearly half of them lay beside the picture and
// a quarter faced away from the eye. Nothing is simplified here. A part is left out only when none of its triangles can be seen.
const CELL = 32, TURN = Math.PI / 8, LOOSE = .2, FEW = 160; // metres, radians, how far a normal may be from the mean of its part (1 = 57 degrees), triangles worth a part
export const PART = 12; // numbers a part: first, count, two corners, mean normal, how far normals stray from it (4 = seen from everywhere)

// index: the page's index, of which the block owns count from first on, sorted here in place. pos: corners, step numbers each.
// scale: metres in one unit of pos. Returns the parts and, for each, the least distance along its normal.
export function* split(index, first, count, pos, step, scale) {
  const n = count / 3, keys = new Int32Array(n), normals = new Float32Array(count), cell = CELL / scale, groups = new Map();
  for (let t = 0; t < n; t++) {
    const i = first + t * 3, a = index[i] * step, b = index[i + 1] * step, c = index[i + 2] * step;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    const l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
    normals[t * 3] = x; normals[t * 3 + 1] = y; normals[t * 3 + 2] = z;
    const way = y > .7 ? 16 : y < -.7 ? 17 : Math.round(Math.atan2(z, x) / TURN) & 15;
    const e = Math.floor(pos[a] / cell), s = Math.floor(pos[a + 2] / cell);
    keys[t] = way * 65536 + ((e & 255) << 8 | s & 255);
    if ((t & 4095) === 4095) yield;
  }
  // The mean of each group first, then who strays from it: those are kept in a group of their own that is drawn from every side.
  for (let t = 0; t < n; t++) { let g = groups.get(keys[t]); if (!g) groups.set(keys[t], g = [0, 0, 0]); for (let k = 0; k < 3; k++) g[k] += normals[t * 3 + k]; }
  for (const g of groups.values()) { const l = Math.hypot(...g) || 1; for (let k = 0; k < 3; k++) g[k] /= l; }
  yield;
  for (let t = 0; t < n; t++) {
    const g = groups.get(keys[t]);
    if (Math.hypot(normals[t * 3] - g[0], normals[t * 3 + 1] - g[1], normals[t * 3 + 2] - g[2]) > LOOSE) keys[t] = 18 * 65536 + (keys[t] & 65535); else g[3] = (g[3] || 0) + 1;
  }
  // Asking about a part costs time as well, so a few triangles join those of their square that stray.
  for (let t = 0; t < n; t++) if (keys[t] < 18 * 65536 && groups.get(keys[t])[3] < FEW) keys[t] = 18 * 65536 + (keys[t] & 65535);
  yield;
  const order = Uint32Array.from({ length: n }, (_, t) => t).sort((a, b) => keys[a] - keys[b] || a - b), old = index.slice(first, first + count);
  yield;
  const parts = [], least = [];
  let p = null, key = NaN;
  for (let o = 0; o < n; o++) {
    const t = order[o];
    if (keys[t] !== key) {
      key = keys[t]; const g = key >= 18 * 65536 ? null : groups.get(key);
      parts.push(p = [first + o * 3, 0, Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, ...g ? g.slice(0, 3) : [0, 1, 0], g ? 0 : 4]); least.push(Infinity);
    }
    const [, , , , , , , , nx, ny, nz] = p;
    p[1] += 3;
    if (p[11] < 4) p[11] = Math.max(p[11], Math.hypot(normals[t * 3] - nx, normals[t * 3 + 1] - ny, normals[t * 3 + 2] - nz));
    for (let c = 0; c < 3; c++) {
      const v = index[first + o * 3 + c] = old[t * 3 + c], x = pos[v * step], y = pos[v * step + 1], z = pos[v * step + 2];
      if (x < p[2]) p[2] = x; if (y < p[3]) p[3] = y; if (z < p[4]) p[4] = z; if (x > p[5]) p[5] = x; if (y > p[6]) p[6] = y; if (z > p[7]) p[7] = z;
      const d = x * nx + y * ny + z * nz; if (d < least[least.length - 1]) least[least.length - 1] = d;
    }
    if ((o & 4095) === 4095) yield;
  }
  return { list: new Float64Array(parts.flat()), least: new Float64Array(least) };
}

// Can anything of part i be seen from the eye? All in the units of the model. P: the planes of the picture, four numbers each, of any length.
// A triangle with normal n + s (s: how far it strays) faces the eye only if n * eye + |s| * distance > n * point for one of its points.
// This runs for hundreds of parts a frame: plain numbers only, and the side it faces first because that is the cheapest to ask.
export function seen({ list: L, least }, i, P, ex, ey, ez) {
  const o = i * PART, x0 = L[o + 2], y0 = L[o + 3], z0 = L[o + 4], x1 = L[o + 5], y1 = L[o + 6], z1 = L[o + 7], stray = L[o + 11];
  if (stray < 4) {
    const a = ex - x0, b = x1 - ex, c = ey - y0, d = y1 - ey, e = ez - z0, f = z1 - ez, dx = a > b ? a : b, dy = c > d ? c : d, dz = e > f ? e : f;
    if (L[o + 8] * ex + L[o + 9] * ey + L[o + 10] * ez + stray * Math.sqrt(dx * dx + dy * dy + dz * dz) + 1 <= least[i]) return false;
  }
  for (let k = 0; k < P.length; k += 4) {
    const x = P[k], y = P[k + 1], z = P[k + 2];
    if (x * (x < 0 ? x0 : x1) + y * (y < 0 ? y0 : y1) + z * (z < 0 ? z0 : z1) + P[k + 3] < -.01) return false;
  }
  return true;
}

// The parts in the world, as src/horizon.js asks for them: eight numbers each, two corners four apart.
export function places({ list: L }, m) {
  const n = L.length / PART, out = new Float32Array(n * 8), PAD = .05;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    let lo = m[12 + k], hi = lo;
    for (let j = 0; j < 3; j++) { const a = m[j * 4 + k] * L[i * PART + 2 + j], b = m[j * 4 + k] * L[i * PART + 5 + j]; lo += Math.min(a, b); hi += Math.max(a, b); }
    out[i * 8 + k] = lo - PAD; out[i * 8 + 4 + k] = hi + PAD;
  }
  return out;
}
