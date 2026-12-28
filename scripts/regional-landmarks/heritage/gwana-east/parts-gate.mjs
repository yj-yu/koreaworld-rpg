// Gates of the offices: tall tapered stones under the posts, board leaves with the red and blue disc.

/** Square stone that tapers to the foot of a post. w0 and w1: width at the ground and at the top. */
export function tallBase(k, x, z, y0, y1, { w0 = 0.72, w1 = 0.46, hex = '#c9bda3', deep = 0.8 } = {}) {
  const a = w0 / 2, b = w1 / 2, c = k.v(hex, 0.08), lo = c.map(v => v * 0.72), f = k.at(x, z);
  const u = a + (a - b) * deep / (y1 - y0); // the faces run on below the ground
  for (let i = 0; i < 4; i++) f.at(0, 0, i * Math.PI / 2).poly([[-u, y0 - deep, u], [u, y0 - deep, u], [b, y1, b], [-b, y1, b]], [lo, lo, c, c]);
  f.poly([[-b, y1, b], [b, y1, b], [b, y1, -b], [-b, y1, -b]], c);
}

/** Disc of two swirling halves on the plane z, radius r, turned by `turn` radians. */
export function taegeuk(f, x, y, z, r, { red = '#b0392c', blue = '#2d4f8f', rim = '#d9c9a4', turn = 0.45, n = 11 } = {}) {
  const c = Math.cos(turn), s = Math.sin(turn), P = (u, v, d) => [x + u * c - v * s, y + u * s + v * c, d], ring = (q, d, hex) => f.poly(Array.from({ length: 2 * n }, (_, i) => P(q * Math.cos(i * Math.PI / n), q * Math.sin(i * Math.PI / n), d)), hex);
  ring(r * 1.06, z, rim); ring(r, z + 0.006, red);
  const low = u => -Math.sqrt(Math.max(0, r * r - u * u)), mid = u => Math.sign(-u) * Math.sqrt(Math.max(0, r * r / 4 - (Math.abs(u) - r / 2) ** 2));
  for (let i = 0; i < n; i++) { const a = -r * Math.cos(Math.PI * i / n), b = -r * Math.cos(Math.PI * (i + 1) / n); f.poly([P(a, low(a), z + 0.012), P(b, low(b), z + 0.012), P(b, mid(b), z + 0.012), P(a, mid(a), z + 0.012)], blue); }
}

/** Closed pair of board leaves between two posts, frame included; disc: radius of the painted disc over the joint. */
export function gateLeaves(f, x0, x1, y0, y1, { hex = '#8c2f27', wood = '#6d2a22', disc = 0, boards = 5, z = 0 } = {}) {
  const w = x1 - x0, n = boards * 2;
  for (let i = 0; i < n; i++) f.poly([[x0 + w * i / n, y0, z], [x0 + w * (i + 1) / n, y0, z], [x0 + w * (i + 1) / n, y1, z], [x0 + w * i / n, y1, z]], f.v(hex, 0.07));
  for (const u of [x0 + 0.06, x1 - 0.06]) f.box(u - 0.06, u + 0.06, y0, y1, z, z + 0.09, wood, { skip: 'nbt' });
  for (const v of [y0 + 0.06, y1 - 0.06]) f.box(x0, x1, v - 0.07, v + 0.07, z, z + 0.1, wood, { skip: 'new' });
  f.poly([[(x0 + x1) / 2 - 0.012, y0, z + 0.004], [(x0 + x1) / 2 + 0.012, y0, z + 0.004], [(x0 + x1) / 2 + 0.012, y1, z + 0.004], [(x0 + x1) / 2 - 0.012, y1, z + 0.004]], '#3a1512');
  if (disc) taegeuk(f, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.012, disc);
}
