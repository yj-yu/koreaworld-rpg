// Ground works: fieldstone and dressed terraces, steps, paths.
import { C, floor, quad } from './parts-site.mjs';

/** Fieldstone or dressed face from y0 to y1 in frame f at plane z, with a dark skirt down to -deep. */
export function stoneFace(f, x0, x1, y0, y1, z, { size = 0.6, row = 0.36, hex = C.stone, dressed = false, deep = 4, joint = '#67625a', amt = 0.2 } = {}) {
  const L = x1 - x0, m = Math.max(1, Math.round((y1 - y0) / row)), h = (y1 - y0) / m, jit = dressed ? 0 : 0.28 * Math.min(size, row), g = dressed ? 0.012 : 0.03;
  quad(f, x0, x1, -deep, y1, z - 0.05, joint);
  for (let j = 0; j < m; j++) {
    let x = x0; const Y = y0 + h * j;
    while (x < x1 - 0.05) {
      let e = x + size * (0.7 + f.rng() * 0.7); if (x1 - e < size * 0.5) e = x1;
      const r = () => (f.rng() - 0.5) * jit, a = x + g, b = e - g, p = Y + g, q = Y + h - g, mid = (a + b) / 2, o = f.rng() * (dressed ? 0 : 0.05);
      f.poly(dressed ? [[a, p, z], [b, p, z], [b, q, z], [a, q, z]] : [[a, p + 0.02 + Math.abs(r()), z], [mid + r(), p, z + o], [b, p + 0.02 + Math.abs(r()), z], [b, q - Math.abs(r()), z], [mid + r(), q, z + o], [a, q - Math.abs(r()), z]], f.v(hex, amt));
      x = e;
    }
  }
}

/** Raised yard or podium. faces: letters of the sides that show stones; the others get a plain skirt. */
export function terrace(k, x0, x1, z0, z1, y, { bottom = 0, faces = 'sew', cope = 0, copeHex = C.stoneHi, top = C.earth, deep = 4, hole = null, ...stone } = {}) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x1 - x0) / 2, Z = (z1 - z0) / 2;
  for (const [s, r, half, d] of [['s', 0, X, Z], ['e', Math.PI / 2, Z, X], ['n', Math.PI, X, Z], ['w', -Math.PI / 2, Z, X]]) {
    const f = k.at(cx, cz, r), b = typeof bottom === 'function' ? bottom(s) : bottom;
    if (faces.includes(s) && y - cope - b > 0.12) stoneFace(f, -half, half, b, y - cope, d, { deep, ...stone }); else quad(f, -half, half, -deep, y - cope, d, C.stoneDark);
    if (cope) { const n = Math.max(1, Math.round(half / Math.max(0.9, (stone.size ?? 0) * 0.75))); for (let i = 0; i < n; i++) f.box(-half - 0.04 + (2 * half + 0.08) * i / n, -half - 0.04 + (2 * half + 0.08) * (i + 1) / n - 0.012, y - cope, y, d - 0.5, d + 0.05, copeHex, { skip: 'new', amt: 0.1 }); }
  }
  floor(k, x0 + (cope ? 0.4 : 0), x1 - (cope ? 0.4 : 0), z0 + (cope ? 0.4 : 0), z1 - (cope ? 0.4 : 0), y - (cope ? 0.01 : 0), top);
}

/** Flight of steps whose top edge is at z 0 of frame f, going down to y0 towards +z. cheek: '' none, 'slab' sloped side stones, 'round' curved ones. */
export function steps(f, w, y1, y0, { rise = 0.18, tread = 0.32, cheek = 'slab', hex = C.stoneHi, deep = 1.2 } = {}) {
  const n = Math.max(1, Math.round((y1 - y0) / rise)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) f.box(-w / 2, w / 2, i === n - 1 ? y0 - deep : y1 - h * (i + 2), y1 - h * i - (i ? 0 : 0.005), tread * i - 0.05, tread * (i + 1), hex, { skip: cheek ? 'nbew' : 'nb', amt: 0.12, low: 0.75 });
  const L = n * tread;
  if (cheek) for (const s of [1, -1]) {
    const a = s * w / 2, b = s * (w / 2 + 0.3), [l, r] = s > 0 ? [a, b] : [b, a], m = cheek === 'round' ? 6 : 1, c = f.v(C.stone, 0.05), d = c.map(v => v * 0.75);
    const Y = t => (cheek === 'round' ? y0 + (y1 - y0 + 0.12) * Math.sqrt(Math.max(0, 1 - (t * 0.96) ** 2.6)) : y1 + 0.06 - (y1 - y0) * t), Q = t => -0.05 + (L + 0.25) * t;
    for (let i = 0; i < m; i++) {
      const t0 = i / m, t1 = (i + 1) / m, za = Q(t0), zb = Q(t1);
      f.poly([[l, Y(t1), zb], [r, Y(t1), zb], [r, Y(t0), za], [l, Y(t0), za]], c);
      f.poly([[r, y0 - deep, zb], [r, y0 - deep, za], [r, Y(t0), za], [r, Y(t1), zb]], d); f.poly([[l, y0 - deep, za], [l, y0 - deep, zb], [l, Y(t1), zb], [l, Y(t0), za]], d);
    }
    quad(f, l, r, y0 - deep, Y(1), Q(1), d);
  }
  return L;
}

/** Path of slabs between z0 and z1. irregular gives fieldstones, otherwise dressed slabs in courses. */
export function path(k, x, w, z0, z1, y, { irregular = false, step = 0.9, hex = C.stoneHi, cols = 1 } = {}) {
  const n = Math.max(1, Math.round((z1 - z0) / step)), Y = typeof y === 'function' ? y : () => y;
  for (let i = 0; i < n; i++) for (let j = 0; j < cols; j++) {
    const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n - 0.03, l = x - w / 2 + w * j / cols, r = l + w / cols - 0.03, q = () => (irregular ? (k.rng() - 0.5) * 0.3 * Math.min(step, w / cols) : 0);
    const P = [[l + q(), b + q()], [r + q(), b + q()], [r + q(), a + q()], [l + q(), a + q()]].map(([u, v]) => [u, Y(u, v), v]); k.poly(P, k.v(hex, irregular ? 0.18 : 0.07));
    if (!irregular) quad(k, l, r, P[0][1] - 0.3, P[0][1], b, k.v(C.stoneDark, 0.05));
  }
}
