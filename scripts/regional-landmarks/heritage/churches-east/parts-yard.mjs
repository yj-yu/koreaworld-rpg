// Things that stand round the churches: flights of steps, terraces, statues, clipped shrubs, pots, boards and lamps.
import { addBlob } from '../../../lib/heritage-park-kit.mjs';
import { lathe, tube } from '../../../lib/modern-kit.mjs';

const { max, min, round, hypot, atan2, PI, sin, cos } = Math;

/** Paved platform with faced sides down to -deep. P counter clockwise seen from above is not needed, it is sorted here. */
export function terrace(k, P, y, { deep = 4, top = '#a79f90', side = '#8d867a', rim = '#b9b2a4', lip = .12 } = {}) {
  const A = P.reduce((s, [x, z], i) => { const [X, Z] = P[(i + 1) % P.length]; return s + x * Z - X * z; }, 0), Q = A > 0 ? [...P].reverse() : P;
  k.poly(Q.map(([x, z]) => [x, y, z]), top);
  Q.forEach(([x, z], i) => { const [X, Z] = Q[(i + 1) % Q.length]; k.poly([[x, y - deep, z], [X, y - deep, Z], [X, y - lip, Z], [x, y - lip, z]], k.v(side, .05)); k.poly([[x, y - lip, z], [X, y - lip, Z], [X, y, Z], [x, y, z]], rim); });
}
/** Steps falling towards +z from y1 to y0, with side blocks on request. */
export function flight(k, x0, x1, z, y1, y0, { rise = .16, tread = .32, hex = '#a49c8f', nose = null, cheek = 0, cheekHex = hex, deep = 1.5 } = {}) {
  const n = max(1, round((y1 - y0) / rise)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const t = y1 - h * i, a = z + tread * i, c = k.v(hex, .06);
    k.poly([[x0, t - h, a + tread], [x1, t - h, a + tread], [x1, t, a + tread], [x0, t, a + tread]], c.map(v => v * .72)); k.poly([[x0, t, a + tread], [x1, t, a + tread], [x1, t, a], [x0, t, a]], c);
    if (nose) k.poly([[x0, t - .05, a + tread + .008], [x1, t - .05, a + tread + .008], [x1, t, a + tread + .008], [x0, t, a + tread + .008]], nose);
  }
  const e = z + tread * n, S = x => [[x, y0 - deep, z], [x, y0 - deep, e], [x, y0, e], [x, y1, z]];
  if (!cheek) { k.poly(S(x0), cheekHex); k.poly(S(x1).reverse(), cheekHex); k.poly([[x0, y0 - deep, e], [x1, y0 - deep, e], [x1, y0, e], [x0, y0, e]], cheekHex); return e; }
  for (const [a, b] of [[x0 - cheek, x0], [x1, x1 + cheek]]) {
    const u = .14, c = k.v(cheekHex, .04); k.poly([[a, y0 - deep, z], [a, y0 - deep, e], [a, y0 + u, e], [a, y1 + u, z]], c); k.poly([[b, y0 - deep, e], [b, y0 - deep, z], [b, y1 + u, z], [b, y0 + u, e]], c);
    k.poly([[a, y0 + u, e], [b, y0 + u, e], [b, y1 + u, z], [a, y1 + u, z]], c.map(v => min(1, v * 1.08))); k.poly([[a, y0 - deep, e], [b, y0 - deep, e], [b, y0 + u, e], [a, y0 + u, e]], c);
  }
  return e;
}
/** Steel handrail along points [x, y, z] of the ground. */
export function handrail(k, pts, { h = .9, hex = '#c9ccce', r = .03, step = 1.6, mid = true } = {}) {
  const up = (p, d) => k.w([p[0], p[1] + d, p[2]]), line = d => tube(k.b, pts.map(p => up(p, d)), r, hex, { sides: 4 });
  line(h); if (mid) line(h * .5);
  for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], n = max(1, round(hypot(...p.map((v, j) => q[j] - v)) / step)); for (let j = i ? 1 : 0; j <= n; j++) { const s = p.map((v, m) => v + (q[m] - v) * j / n); tube(k.b, [up(s, -.1), up(s, h)], r, hex, { sides: 4 }); } }
}
/** Robed figure of h metres on a pedestal. A plain silhouette, no likeness. */
export function statue(k, x, z, y, { h = 1.7, base = 1.2, w = .8, stone = '#c9c5bb', robe = '#eeece4', arms = true } = {}) {
  k.box(x - w * .7, x + w * .7, y - .4, y + base * .2, z - w * .7, z + w * .7, stone); k.box(x - w / 2, x + w / 2, y + base * .2, y + base * .92, z - w / 2, z + w / 2, stone); k.box(x - w * .6, x + w * .6, y + base * .92, y + base, z - w * .6, z + w * .6, stone, { skip: '' });
  const [X, Y, Z] = k.w([x, y + base, z]), s = h / 1.7; lathe(k.b, X, Z, [[.3, 0], [.25, .35], [.2, .85], [.24, 1.15], [.21, 1.33], [.08, 1.41], [.125, 1.5], [.12, 1.62], [.02, 1.7]].map(([r, v]) => [r * s, Y + v * s]), robe, { sides: 8 });
  if (arms) for (const m of [-1, 1]) k.beam([x + m * .22 * s, y + base + 1.22 * s, z], [x + m * .34 * s, y + base + .82 * s, z + .2 * s], .1 * s, .12 * s, robe, { ends: 'both' });
}
export const shrub = (k, x, z, y, r, { h = r, hex = '#46603a', seed = 3 } = {}) => { const p = k.w([x, y + h * .75, z]); addBlob(k.b, { x: p[0], y: p[1], z: p[2], rx: r, ry: h, rz: r, hex, shadeHex: '#2f4429', sunHex: '#6b8250', jit: .1, sub: r > .9 ? 1 : 0, seed }); };
/** Clipped evergreen: a trunk with stacked round pads, as gardeners keep them in Korean church yards. */
export function clipped(k, x, z, y, h, { seed = 5, pads = 3, r = h * .3, hex = '#3f5b39' } = {}) {
  k.cyl(x, z, y - .3, y + h * .8, h * .035, h * .02, 5, '#5a4636');
  for (let i = 0; i < pads; i++) { const t = (i + 1) / pads, a = i * 2.4 + seed, q = i === pads - 1 ? 0 : r * .55; shrub(k, x + q * cos(a), z + q * sin(a), y + h * (.32 + .55 * t) - r * .3, r * (1.05 - .3 * t), { h: r * .5, hex, seed: seed + i }); }
}
export function pot(k, x, z, y, s = 1, hex = '#3d3230') { k.cyl(x, z, y - .05, y + .5 * s, .26 * s, .38 * s, 8, hex, { cap: true }); shrub(k, x, z, y + .45 * s, .36 * s, { h: .4 * s, seed: round(x * 7) + 40 }); }
/** Information board on two posts. */
export function board(k, x, z, y, ry = 0, { w = 1.4, h = .95, foot = .75, hex = '#4a4e50', face = '#d8d8d0' } = {}) {
  const f = k.at(x, z, ry, y); for (const s of [-1, 1]) f.box(s * (w / 2 - .06) - .04, s * (w / 2 - .06) + .04, -.5, foot + h, -.04, .04, hex);
  f.box(-w / 2, w / 2, foot, foot + h, -.03, .06, hex, { skip: '' }); f.poly([[-w / 2 + .06, foot + .06, .066], [w / 2 - .06, foot + .06, .066], [w / 2 - .06, foot + h - .06, .066], [-w / 2 + .06, foot + h - .06, .066]], face);
  for (let i = 0; i < 5; i++) f.poly([[-w / 2 + .16, foot + h * (.2 + .13 * i), .07], [w / 2 - .16 - (i % 2) * .2, foot + h * (.2 + .13 * i), .07], [w / 2 - .16 - (i % 2) * .2, foot + h * (.2 + .13 * i) + .035, .07], [-w / 2 + .16, foot + h * (.2 + .13 * i) + .035, .07]], '#6d6f6c');
}
/** Wall of natural boulders along [x, z, y] points. */
export function boulders(k, pts, { h = .7, size = .8, tones = ['#a39d90', '#8e897c', '#b5b0a4', '#7f7b70'] } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c] = pts[i], [p, q, r] = pts[i + 1], L = hypot(p - a, q - b), n = max(1, round(L / size)), f = k.at(a, b, atan2(-(q - b), p - a), c);
    for (let j = 0; j < n; j++) { const u = L * (j + .5) / n, s = size * (.42 + .16 * k.rng()), y = (r - c) * u / L, t = k.v(tones[Math.floor(k.rng() * tones.length)], .08), H = h * (.75 + .5 * k.rng()), z = (k.rng() - .5) * .2, d = s * .8;
      const lo = [[u - s, -d], [u + s, -d], [u + s, d], [u - s, d]], hi = lo.map(([m, v]) => [u + (m - u) * .62, v * .55]);
      for (let e = 0; e < 4; e++) { const g = (e + 1) % 4; f.poly([[lo[g][0], y - .9, z + lo[g][1]], [lo[e][0], y - .9, z + lo[e][1]], [hi[e][0], y + H, z + hi[e][1]], [hi[g][0], y + H, z + hi[g][1]]], [t.map(v => v * .7), t.map(v => v * .7), t, t]); }
      f.poly([...hi].reverse().map(([m, v]) => [m, y + H, z + v]), t.map(v => min(1, v * 1.1))); }
  }
}
export const quarter = PI / 2;
