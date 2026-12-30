// Half round living room of two storeys: glazed wall in flat facets, a band of coloured stripes between the storeys, a canopy and a cone.
const { PI, cos, sin } = Math;

/**
 * Bay of radius r round (x, z), open to -z. y1: sill and up: head of the lower windows, sill to top - .1: upper windows, top: eave, roof: height of the
 * cone, whose tip leans back to apex so that it dies into the gable behind it.
 */
export function roundBay(k, x, z, r, { floor, y1, up, sill, top, roof, apex, cream, red, wood, tile, n = 10, lap = .35 }) {
  const a0 = -lap, a1 = PI + lap, at = (i, q = r) => { const a = a1 + (a0 - a1) * i / n; return [x + q * cos(a), z + q * sin(a)]; };
  const wall = (i, u, v, q, hex, bucket = 0) => { const [p, e] = [at(i, q), at(i + 1, q)]; k.poly([[p[0], u, p[1]], [e[0], u, e[1]], [e[0], v, e[1]], [p[0], v, p[1]]], hex, bucket); };
  const hoop = (u, v, q, hex) => { for (let i = 0; i < n; i++) { wall(i, u, v, q, hex); const [p, e, s, t] = [at(i, q), at(i + 1, q), at(i, r), at(i + 1, r)]; k.poly([[p[0], v, p[1]], [e[0], v, e[1]], [t[0], v, t[1]], [s[0], v, s[1]]], hex); k.poly([[s[0], u, s[1]], [t[0], u, t[1]], [e[0], u, e[1]], [p[0], u, p[1]]], k.v(hex).map(c => c * .6)); } };
  for (let i = 0; i < n; i++) {
    const p = at(i), q = at(i + 1), f = k.at(p[0], p[1], Math.atan2(p[1] - q[1], q[0] - p[0])), L = Math.hypot(q[0] - p[0], q[1] - p[1]), glazed = i > 0 && i < n - 1;
    wall(i, -3, floor, r + .06, '#a29d94'); wall(i, floor, glazed ? y1 : up + .1, r, cream); wall(i, up, sill, r, cream); wall(i, top - .12, top + .1, r, cream);
    if (!glazed) { wall(i, sill, top, r, cream); continue; }
    for (const [lo, hi, m] of [[y1, up, 0], [sill, top - .12, 1]]) {
      const lit = (i + m) % 3 === 0, fan = hi - .42, bar = (u, v, s, t, d, hex) => f.poly([[u, s, d], [v, s, d], [v, t, d], [u, t, d]], hex);
      f.poly([[0, lo, 0], [L, lo, 0], [L, hi, 0], [0, hi, 0]], lit ? '#a59a78' : '#55605f', lit ? 2 : 1);
      f.box(-.05, .07, lo, hi, 0, .08, wood, { skip: 'nbt' }); f.box(L - .07, L + .05, lo, hi, 0, .08, wood, { skip: 'nbt' }); f.box(0, L, fan - .05, fan + .05, 0, .07, wood, { skip: 'new' }); f.box(0, L, hi - .06, hi + .02, 0, .09, wood, { skip: 'new' }); f.box(0, L, lo - .06, lo + .03, 0, .12, m ? cream : wood, { skip: 'new' });
      for (const u of [L * .36, L * .5, L * .64]) bar(u - .014, u + .014, lo, hi, .02, '#e2dfd5'); for (const t of [.25, .5, .75]) bar(.07, L - .07, lo + (fan - lo) * t - .012, lo + (fan - lo) * t + .012, .024, '#e2dfd5');
    }
    // Stripes of red rough plaster, two a facet.
    for (const u of [.25, .75]) f.box(L * u - L * .13, L * u + L * .13, up + .5, sill - .22, 0, .035, red, { skip: 'n', amt: .1 });
  }
  hoop(up + .36, up + .48, r + .07, cream); hoop(sill - .2, sill - .06, r + .09, cream);
  // Canopy of sheet on slanting struts round the lower windows.
  const cy = up + .02; for (let i = 0; i < n; i++) { const [p, q, s, t] = [at(i, r + .95), at(i + 1, r + .95), at(i), at(i + 1)]; k.poly([[p[0], cy, p[1]], [q[0], cy, q[1]], [t[0], cy + .3, t[1]], [s[0], cy + .3, s[1]]], '#7b4a44'); k.poly([[s[0], cy + .24, s[1]], [t[0], cy + .24, t[1]], [q[0], cy - .06, q[1]], [p[0], cy - .06, p[1]]], '#4d3a35'); wall(i, cy - .08, cy, r + .95, '#4f6b70'); if (i % 2) k.beam([s[0], cy - .75, s[1]], [p[0] * .92 + s[0] * .08, cy - .04, p[1] * .92 + s[1] * .08], .06, .06, '#4f6b70', { ends: '' }); }
  // Cone in rings of shingles with a gutter at its foot.
  const R = r + .55, rings = 5, P = (i, t) => { const p = at(i, R); return [p[0] + (apex[0] - p[0]) * t, top - .02 + (roof - top) * t, p[1] + (apex[1] - p[1]) * t]; };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < rings; j++) k.poly([P(i, j / rings), P(i + 1, j / rings), P(i + 1, (j + 1) / rings), P(i, (j + 1) / rings)], k.v(tile, .07));
    const [p, q, s, t] = [at(i, R), at(i + 1, R), at(i), at(i + 1)]; k.poly([[s[0], top - .02, s[1]], [t[0], top - .02, t[1]], [q[0], top - .1, q[1]], [p[0], top - .1, p[1]]], '#6e5a4a'); wall(i, top - .14, top, R + .02, '#7d949b');
  }
}
