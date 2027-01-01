// Sliding glass of the corridors (engawa) of Japanese houses: tall leaves whose bars frame a clear middle pane with narrow frosted ones round it.
const face = (f, a, c, y0, y1, z, hex, bucket) => f.poly([[a, y0, z], [c, y0, z], [c, y1, z], [a, y1, z]], hex, bucket);

/** Leaves between x0 and x1 on the wall plane of f: boards below up to the share `foot`, glass above. */
export function corridorBay(f, x0, x1, y0, y1, { leaves = 2, wood = '#41342b', glass = '#46535a', frost = '#b9c4c2', foot = .2, lit = false } = {}) {
  const w = (x1 - x0) / leaves, Y = y0 + (y1 - y0) * foot, H = y1 - Y;
  for (let i = 0; i < leaves; i++) {
    const a = x0 + i * w, c = a + w, z = .015 + (i % 2) * .02, s = .045, l = a + w * .2, r = c - w * .2, lo = Y + H * .2, hi = Y + H * .8;
    face(f, a, c, y0, Y, z, f.v(wood, .1)); for (const t of [.33, .66]) face(f, a + w * t - .012, a + w * t + .012, y0, Y, z + .008, '#1f1914');
    face(f, a, c, Y, y1, z, frost, 1); face(f, l, r, lo, hi, z + .006, lit ? '#b7a678' : glass, lit ? 2 : 1); face(f, a, l, Y + H * .55, hi, z + .006, glass, 1); face(f, r, c, lo, Y + H * .45, z + .006, glass, 1);
    const bar = (p, q, u, v) => face(f, p, q, u, v, z + .014, f.v(wood, .05));
    bar(a, a + s, y0, y1); bar(c - s, c, y0, y1); bar(a, c, y0, y0 + s); bar(a, c, y1 - s, y1); bar(a, c, Y - s, Y + s * .6);
    for (const x of [l, r]) bar(x - .016, x + .016, Y, y1); for (const y of [lo, hi]) bar(a, c, y - .016, y + .016); bar((l + r) / 2 - .012, (l + r) / 2 + .012, lo, hi); bar(a, l, Y + H * .55 - .012, Y + H * .55 + .012); bar(r, c, Y + H * .45 - .012, Y + H * .45 + .012);
  }
  for (const x of [x0, x1]) f.box(x - .05, x + .05, y0, y1, 0, .1, wood, { skip: 'nbt' });
}
