// Small helpers for buildings that stand at an angle to the map axes.
import { slab, walls, tube, MATTE } from '../leveled-kit.mjs';

/** Frame with origin [x, z] and unit axes u and w. Returns points and solids in world axes. */
export function frame([ox, oz], [ax, az], [bx, bz] = [-az, ax]) {
  const at = (u, y, w) => [ox + u * ax + w * bx, y, oz + u * az + w * bz];
  const flat = ring => ring.map(([u, w]) => { const p = at(u, 0, w); return [p[0], p[2]]; });
  const uw = (x, z) => [(x - ox) * ax + (z - oz) * az, (x - ox) * bx + (z - oz) * bz];
  return {
    at, flat, uw,
    box(b, u0, u1, y0, y1, w0, w1, hex, bucket = MATTE, opts) { prism(b, flat([[u0, w0], [u1, w0], [u1, w1], [u0, w1]]), y0, y1, hex, { bucket, ...opts }); },
    prism(b, ring, y0, y1, hex, opts) { prism(b, flat(ring), y0, y1, hex, opts); },
    quad(b, a, c, d, e, hex, bucket = MATTE) { b.pushQuad(bucket, at(...a), at(...c), at(...d), at(...e), hex); },
    line(b, pts, r, hex, o) { tube(b, pts.map(p => at(...p)), r, hex, { sides: 4, ...o }); },
  };
}

/** Upright solid over a ring. y1 may be a function of the corner index. */
export function prism(b, ring, y0, y1, hex, { bucket = MATTE, top = hex, bottom = null, topRing = ring } = {}) {
  const y = typeof y1 === 'function' ? y1 : () => y1, n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    b.pushQuad(bucket, [ring[i][0], y0, ring[i][1]], [ring[j][0], y0, ring[j][1]], [topRing[j][0], y(j), topRing[j][1]], [topRing[i][0], y(i), topRing[i][1]], hex);
  }
  if (top !== false) {
    if (typeof y1 !== 'function') slab(b, topRing, y1, top, { bucket });
    else { // sloped lid from the middle
      const c = topRing.reduce((s, p, i) => [s[0] + p[0] / n, s[1] + y(i) / n, s[2] + p[1] / n], [0, 0, 0]);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.pushTri(bucket, [topRing[i][0], y(i), topRing[i][1]], c, [topRing[j][0], y(j), topRing[j][1]], top); }
    }
  }
  if (bottom) slab(b, ring, y0, bottom, { bucket, down: true });
}

/** Glass storefront along a wall edge: panes, mullions, head and sill, a few lit panes. */
export function shopfront({ b, d }, e, { s0 = 0, s1 = e.len, y0 = 0, y1, bay = 3, o = 0, glass = 0x4f6a78, frame: f = 0x5b6468, lit = () => false, rails = 1 }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) {
    const on = lit(i);
    e.quad(b, s0 + i * w, s0 + (i + 1) * w, y0, y1, o, on ? 0xf2dcae : glass, on ? 2 : 1);
    e.bar(d, s0 + i * w - .05, s0 + i * w + .05, y0, y1, o, o + .12, f);
  }
  for (let r = 1; r <= rails; r++) { const y = y0 + (y1 - y0) * r / (rails + 1); e.bar(d, s0, s1, y - .04, y + .04, o, o + .09, f); }
  e.bar(b, s0, s1, y1 - .18, y1, o, o + .16, f);
  e.bar(b, s0, s1, y0, y0 + .18, o, o + .16, f);
}

export { walls };
