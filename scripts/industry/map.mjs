// The ground of one industrial site as a grid of 2 m cells, from the map that the game itself draws: building footprints and roads (public/korea m_, r_),
//   rails (rw_) and land cover (lc_). The planners ask it for free rectangles; what they place is entered too, so nothing ever stands on anything else.
import fs from 'node:fs';
import { cellOf, railOf } from '../lib/korea-cells.mjs';
import { lcAt } from '../lib/korea-landcover.mjs';
const { floor, ceil, hypot, sin, cos, min, max, PI } = Math;
export const CELL = 2,
  BUILT = 1,
  WAY = 2,
  RAIL = 4,
  WATER = 8,
  WOOD = 16,
  TAKEN = 32,
  OUTSIDE = 64;
const SOLID = BUILT | WAY | RAIL | WATER | TAKEN;
export const inside = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
  return c;
};
/** Middles of the cars that the game parks round here (public/data/parking-kr, 6 km tiles, 0.15 m) */
export function parked(x, z, r) {
  const out = [];
  for (let i = floor((x - r) / 6000); i <= floor((x + r) / 6000); i++)
    for (let j = floor((z - r) / 6000); j <= floor((z + r) / 6000); j++) {
      const f = new URL(`../../public/data/parking-kr/p_${i}_${j}.bin`, import.meta.url);
      if (!fs.existsSync(f)) continue;
      const b = fs.readFileSync(f);
      for (let k = 0, n = b.readUInt32LE(4); k < n; k++) out.push([i * 6000 + b.readUInt16LE(8 + k * 6) * 0.15, j * 6000 + b.readUInt16LE(10 + k * 6) * 0.15]);
    }
  return out.filter(p => hypot(p[0] - x, p[1] - z) < r);
}
export function groundOf(x, z, r) {
  const x0 = x - r,
    z0 = z - r,
    n = ceil((2 * r) / CELL),
    G = new Uint8Array(n * n),
    roads = [];
  const mark = (ax, az, bx, bz, test, bit) => {
    for (let j = max(0, floor((az - z0) / CELL)); j <= min(n - 1, ceil((bz - z0) / CELL)); j++)
      for (let i = max(0, floor((ax - x0) / CELL)); i <= min(n - 1, ceil((bx - x0) / CELL)); i++)
        if (test(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL)) G[j * n + i] |= bit;
  };
  const line = (ax, az, bx, bz, w, bit) => {
    const dx = bx - ax,
      dz = bz - az,
      L = dx * dx + dz * dz || 1;
    mark(
      min(ax, bx) - w,
      min(az, bz) - w,
      max(ax, bx) + w,
      max(az, bz) + w,
      (px, pz) => {
        const t = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / L));
        return hypot(ax + dx * t - px, az + dz * t - pz) < w;
      },
      bit,
    );
  };
  for (let j = 0; j < n; j += 5)
    for (let i = 0; i < n; i += 5) {
      const c = lcAt(x0 + (i + 2.5) * CELL, z0 + (j + 2.5) * CELL),
        bit = c === 13 ? WATER : c === 1 ? WOOD : 0;
      if (bit) for (let b = j; b < min(n, j + 5); b++) for (let a = i; a < min(n, i + 5); a++) G[b * n + a] |= bit;
    }
  for (let tx = floor(x0 / 500); tx <= floor((x + r) / 500); tx++)
    for (let tz = floor(z0 / 500); tz <= floor((z + r) / 500); tz++) {
      const c = cellOf(tx, tz);
      for (const P of c.b) {
        const Q = [];
        let a = 1e9,
          b = 1e9,
          d = -1e9,
          e = -1e9;
        for (let k = 0; k < P.length; k += 2) {
          Q.push([P[k], P[k + 1]]);
          a = min(a, P[k]);
          d = max(d, P[k]);
          b = min(b, P[k + 1]);
          e = max(e, P[k + 1]);
        }
        mark(a, b, d, e, (px, pz) => inside(px, pz, Q), BUILT);
        for (let k = 0; k < Q.length; k++) line(...Q[k], ...Q[(k + 1) % Q.length], 1.5, BUILT);
      }
      for (const [hw, P, cls, bridge] of c.r) {
        if (!bridge) roads.push({ P, hw, cls });
        for (let k = 0; k + 3 < P.length; k += 2) line(P[k], P[k + 1], P[k + 2], P[k + 3], hw + 1.5, WAY);
      }
      for (const [ax, az, bx, bz] of railOf(tx, tz)) line(ax, az, bx, bz, 3.5, RAIL);
    }
  for (const [a, b] of parked(x, z, r)) line(a, b, a, b, 3.5, WAY);
  const at = (px, pz) => {
    const i = floor((px - x0) / CELL),
      j = floor((pz - z0) / CELL);
    return i < 0 || j < 0 || i >= n || j >= n ? OUTSIDE : G[j * n + i];
  };
  const cells = (q, f) => {
    const s = sin(q.yaw),
      c = cos(q.yaw),
      nu = max(1, ceil((q.w * 1.25) / CELL)),
      nv = max(1, ceil((q.l * 1.25) / CELL));
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = (i / nu - 0.5) * q.w,
          v = (j / nv - 0.5) * q.l;
        if (f(q.x + c * u + s * v, q.z - s * u + c * v)) return true;
      }
    return false;
  };
  const M = {
    at,
    roads,
    x,
    z,
    r,
    /** Marks what lies in none of these outlines as OUTSIDE */
    close(P) {
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) if (!P.some(L => inside(x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL, L))) G[j * n + i] |= OUTSIDE;
    },
    free: (q, bits = SOLID) => !cells(q, (a, b) => at(a, b) & bits),
    take(q, pad = 0) {
      cells({ ...q, w: q.w + pad * 2, l: q.l + pad * 2 }, (a, b) => {
        const i = floor((a - x0) / CELL),
          j = floor((b - z0) / CELL);
        if (i >= 0 && j >= 0 && i < n && j < n) G[j * n + i] |= TAKEN;
      });
      return q;
    },
    /** The free rectangle nearest to q within far metres, entered as taken; null when there is none. turn: headings to try besides q.yaw */
    fit(q, far = 60, { pad = 2, bits = SOLID, turn = [0], step = 6 } = {}) {
      const R = [];
      for (let i = -ceil(far / step); i <= far / step; i++)
        for (let j = -ceil(far / step); j <= far / step; j++) {
          const d = hypot(i, j) * step;
          if (d <= far) R.push([d, i * step, j * step]);
        }
      R.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      for (const [, dx, dz] of R)
        for (const t of turn) {
          const p = { ...q, x: q.x + dx, z: q.z + dz, yaw: q.yaw + t };
          if (M.free(p, bits)) return M.take(p, pad);
        }
      return null;
    },
  };
  return M;
}
export const deg = a => (a * PI) / 180;
