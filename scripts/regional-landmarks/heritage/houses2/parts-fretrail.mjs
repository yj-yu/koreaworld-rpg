// Railing of the twentieth century with fields of fret work and crossed diamonds between short posts.
/** Along a line of corners [x, z] on the floor y. */
export function fretRail(k, line, y, { gap = 0.95, h = 0.6, c = '#8a6243', w = 0.032 } = {}) {
  line.slice(1).forEach(([x1, z1], i) => {
    const [x0, z0] = line[i], L = Math.hypot(x1 - x0, z1 - z0), f = k.at(x0, z0, Math.atan2(-(z1 - z0), x1 - x0), y), n = Math.max(1, Math.round(L / gap)), g = L / n, col = f.v(c, 0.05);
    const bar = (a, b, p, q) => f.poly([[a, p, 0], [b, p, 0], [b, q, 0], [a, q, 0]], col), slant = (a, p, b, q) => { const s = w * 0.7; f.poly([[a - s, p, 0.004], [a + s, p, 0.004], [b + s, q, 0.004], [b - s, q, 0.004]], col); };
    f.beam([-0.05, h + 0.12, 0], [L + 0.05, h + 0.12, 0], 0.08, 0.08, c, { ends: 'both' }); for (const v of [0.04, h]) f.box(0, L, v - 0.03, v + 0.03, -0.03, 0.03, c, { skip: 'ewb' });
    for (let j = 0; j <= n; j++) f.box(g * j - 0.035, g * j + 0.035, 0, h + 0.1, -0.035, 0.035, c, { skip: 'tb' });
    for (let j = 0; j < n; j++) {
      const a = g * j, m = a + g / 2, v = h * 0.52, e = w / 2, u = g * 0.24, t = h * 0.24;
      if (j % 2) { slant(m - u, v, m, v + t * 1.5); slant(m, v + t * 1.5, m + u, v); slant(m - u, v, m, v - t * 1.5); slant(m, v - t * 1.5, m + u, v); bar(a, m - u, v - e, v + e); bar(m + u, a + g, v - e, v + e); }
      else { for (const q of [1, -1]) { bar(m - u, m + u, v + q * t - e, v + q * t + e); bar(m + q * u - e, m + q * u + e, v - t, v + t); bar(Math.min(m + q * u, m + q * g / 2), Math.max(m + q * u, m + q * g / 2), v - e, v + e); bar(m - e, m + e, Math.min(v + q * t, v + q * h / 2), Math.max(v + q * t, v + q * h / 2)); } }
    }
  });
}
