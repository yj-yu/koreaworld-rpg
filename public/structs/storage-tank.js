// The body of a storage tank outside Seoul: a plain round wall and a flat top, no windows. public/props/tanks.js stands the real shape around it.
// korea-stream.js hands it on as a filled block of kind 7 (header bit 14 of public/korea/m_*.bin, scripts/mark-korea-tanks.py).
const GREY = [0.5, 0.52, 0.52];
export const isTank = b => b?.k === 7 && (b.flags & 1) === 1;
export function storageTank(b, wall, coll, ht) {
  const P = b.pts, n = P.length >> 1;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, lo = Infinity, hi = -Infinity, sum = 0, cx = 0, cz = 0;
  for (let i = 0; i < n; i++) {
    const x = P[i * 2], z = P[i * 2 + 1], y = ht(x, z);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    lo = Math.min(lo, y); hi = Math.max(hi, y); sum += y; cx += x / n; cz += z / n;
  }
  // as other buildings outside Seoul: height above the mean ground, never sunk on a slope
  const base = lo - 1.2, top = Math.max(sum / n + b.h, hi + Math.min(b.h, 2.6));
  // nine corners: open at the top, the roof floats lower
  const y = n === 9 ? base + (top - base) * 0.7 : top, o = wall.p.length / 3;
  for (let i = 0; i <= n; i++) {
    const x = P[i % n * 2], z = P[i % n * 2 + 1], r = Math.hypot(x - cx, z - cz) || 1, nx = (x - cx) / r, nz = (z - cz) / r;
    wall.v(x, base, z, nx, 0, nz, GREY, 2); wall.v(x, y, z, nx, 0, nz, GREY, 2); wall.v(x, y, z, 0, 1, 0, GREY, 1e4);
  }
  for (let i = 0; i < n; i++) {
    const a = o + i * 3;
    wall.t(a, a + 3, a + 4); wall.t(a, a + 4, a + 1);
    if (i && i < n - 1) wall.t(o + 2, a + 2, a + 5);
  }
  if (coll) coll.push({ pts: P, x0, z0, x1, z1, top, vat: 1, fittedRoof: true });
  return true;
}
