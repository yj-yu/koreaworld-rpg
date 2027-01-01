// Stone things in the yards of the group: towers of stacked slabs, table stones, a half round flight, a sunk panel for tower bases.
const { PI, sin, cos, max, round } = Math;

/** Square blocks on top of each other: S = [[half width below, half width above, height, colour?], ...]. Returns the height reached. */
export function stack(k, x, z, y, S, hex = '#a8a295', { deep = 1.2, turn = 0, ragged = 0 } = {}) {
  const f = k.at(x, z, turn, y); let h = 0;
  f.box(-S[0][0], S[0][0], -deep, .01, -S[0][0], S[0][0], S[0][3] ?? hex, { skip: 'tb' });
  S.forEach(([a, b, t, c = hex], i) => {
    const q = () => (k.rng() - .5) * ragged, C = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => { const e = q(), g = q(); return [[u * a + e, v * a + g], [u * b + e, v * b + g]]; });
    const tone = k.v(c, .1), low = tone.map(v => v * .8), above = S[i + 1]?.[0] ?? 0, below = S[i - 1]?.[1] ?? 9;
    C.forEach((p, j) => { const n = C[(j + 1) % 4]; f.poly([[p[0][0], h, p[0][1]], [n[0][0], h, n[0][1]], [n[1][0], h + t, n[1][1]], [p[1][0], h + t, p[1][1]]], [low, low, tone, tone]); });
    if (above < b) f.poly(C.map(p => [p[1][0], h + t, p[1][1]]), tone);
    if (below < a) f.poly(C.map(p => [p[0][0], h, p[0][1]]).reverse(), low.map(v => v * .7));
    h += t;
  });
  return h;
}
/** Two sunk panels on each side of a square tower base, r half its width, between y0 and y1. */
export function sunkPanels(k, x, z, y0, y1, r, hex = '#8c8577') {
  for (let i = 0; i < 4; i++) { const f = k.at(x, z, i * PI / 2); for (const s of [-1, 1]) f.poly([[s * r * .46 - r * .32, y0, r + .012], [s * r * .46 + r * .32, y0, r + .012], [s * r * .46 + r * .32, y1, r + .012], [s * r * .46 - r * .32, y1, r + .012]], f.v(hex, .05)); }
}
/** Table stone that once carried fire for the yard: a post under a broad round plate with a hollow underside. */
export function fireTable(k, x, z, y, { h = 1.35, r = .58, post = .2, sides = 8, hex = '#b2a994' } = {}) {
  const f = k.at(x, z, 0, y);
  f.cyl(0, 0, -.8, .14, post * 1.7, post * 1.6, 4, hex, { cap: true }); f.cyl(0, 0, .14, h - .26, post, post * .88, sides, hex);
  for (const [a, b, p, q] of [[h - .26, h - .1, post * .95, r * .9], [h - .1, h, r, r * .96]]) f.cyl(0, 0, a, b, p, q, 12, hex, { low: .75, cap: b === h });
}
/** Flight of half oval steps before a wall at z 0 of the frame. r: half width of the top step, grow: how much each step is wider than the one above. */
export function roundFlight(k, x, z, y1, y0, { r = 1.5, grow = .11, tread = .3, rise = .2, hex = '#b8ae97', seg = 12, deep = 1 } = {}) {
  const f = k.at(x, z), n = max(1, round((y1 - y0) / rise)), h = (y1 - y0) / n, at = (j, i) => { const a = PI * i / seg; return [-(r + grow * j) * cos(a), tread * (j + 1.6) * sin(a) ** .7]; };
  for (let j = 0; j < n; j++) {
    const top = y1 - h * j - (j ? 0 : .006), foot = j === n - 1 ? y0 - deep : top - h;
    for (let i = 0; i < seg; i++) {
      const [a, b] = [at(j, i), at(j, i + 1)], c = k.v(hex, .09), low = c.map(v => v * .78);
      f.poly([[a[0], foot, a[1]], [b[0], foot, b[1]], [b[0], top, b[1]], [a[0], top, a[1]]], [low, low, c, c]);
      const [d, e] = j ? [at(j - 1, i), at(j - 1, i + 1)] : [[0, 0], [0, 0]];
      f.poly([[a[0], top, a[1]], [b[0], top, b[1]], [e[0], top, e[1]], ...(j ? [[d[0], top, d[1]]] : [])], c);
    }
  }
  return tread * (n + .6);
}
