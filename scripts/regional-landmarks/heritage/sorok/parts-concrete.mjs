// Weathered concrete slabs over entrances and small rooms, their edges streaked by rain.
const { max, round } = Math;

/** Flat roof X by Z from y0 to y1 with an upstand `edge` high above its underside; a darker tray lies inside the rim. */
export function slabRoof(k, [x0, x1], [z0, z1], y0, y1, edge, { hex = '#a3a29b', rim = .16 } = {}) {
  const top = y0 + edge;
  k.box(x0, x1, y0, top, z0, z1, hex, { skip: 't', amt: .03 }); if (top <= y1 + .02) { k.poly([[x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0]], k.v(hex, .03)); return; }
  k.poly([[x0 + rim, y1, z1 - rim], [x1 - rim, y1, z1 - rim], [x1 - rim, y1, z0 + rim], [x0 + rim, y1, z0 + rim]], k.v(hex, .03).map(v => v * .72));
  for (const [a, b, c, d] of [[x0, x1, z1 - rim, z1], [x0, x1, z0, z0 + rim], [x0, x0 + rim, z0 + rim, z1 - rim], [x1 - rim, x1, z0 + rim, z1 - rim]]) k.box(a, b, y1, top, c, d, hex, { skip: a === x0 && b === x1 ? (c === z0 ? 'bnew' : 'bsew') : a === x0 ? 'bwsn' : 'besn', amt: .03 });
}
/** Dark runs of rain and a pale drip edge on the outer face of a slab, half width w. */
export function stainedEdge(f, w, y0, y1, hex, { step = .42 } = {}) {
  const n = max(2, round(2 * w / step)), c = f.v(hex, .02), h = y1 - y0;
  for (let i = 0; i < n; i++) {
    const a = -w + 2 * w * i / n, b = a + 2 * w / n, d = .52 + .4 * f.rng(), lo = y0 + h * (.12 + .5 * f.rng());
    f.poly([[a, lo, .012], [b, lo, .012], [b, y1, .012], [a, y1, .012]], [c, c, c.map(v => v * d), c.map(v => v * d)]);
  }
  f.box(-w, w, y0, y0 + .1, 0, .04, c.map(v => v * 1.12), { skip: 'n' });
}
