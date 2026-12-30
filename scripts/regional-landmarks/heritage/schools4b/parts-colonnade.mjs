// Fronts of the 1950s and 1960s in which windows stand between concrete piers under a flat slab roof.
// A frame f(u, y, d) runs along the wall seen from outside (wallFrame of honam-kit), u to the right and d outwards.
import { GLOW, addBox, bar, jitter, panel, shade } from '../../../lib/honam-kit.mjs';
import { slab } from '../schools-west/parts-walls.mjs';

const { max, round } = Math;

/** One light with its frame: glass at depth d, `cols` upright and `rows` level divisions, blind = share covered by a drawn blind. */
export function light(b, f, u0, u1, y0, y1, d, { frame = 0x34393a, cols = 1, split = [], blind = 0, blindHex = 0x5f9a92, glass = 0x46545c, lit = .2 } = {}) {
  const on = b.rng() < lit, t = .045, cut = y1 - (y1 - y0) * blind;
  if (cut > y0 + .02) panel(b, f, u0, u1, y0, cut, d, on ? 0xc9b98f : jitter(b, glass, .1), on ? GLOW : 1);
  if (blind) panel(b, f, u0, u1, cut, y1, d, jitter(b, blindHex, .06), 1);
  for (let i = 0; i <= cols; i++) { const u = u0 + (u1 - u0) * i / cols; panel(b, f, max(u0, u - t), Math.min(u1, u + t), y0, y1, d + .03, frame); }
  for (const s of [0, ...split, 1]) { const y = y0 + (y1 - y0) * s; panel(b, f, u0, u1, max(y0, y - t), Math.min(y1, y + t), d + .035, frame); }
}

/**
 * Row of piers of width w from y0 to y1 between u0 and u1 with n fields. field(i, a, c) draws what stands between two piers at
 * depth -deep. Piers are cut into cast stone courses.
 */
export function pierRow(b, f, u0, u1, y0, y1, n, field, { w = .6, deep = .42, hex = 0xb5a88f, course = 1.05, out = 0 } = {}) {
  const s = (u1 - u0 - w) / n, rows = max(1, round((y1 - y0) / course));
  for (let i = 0; i <= n; i++) {
    const a = u0 + i * s;
    for (let r = 0; r < rows; r++) panel(b, f, a, a + w, y0 + (y1 - y0) * r / rows + .008, y0 + (y1 - y0) * (r + 1) / rows - .008, out, jitter(b, hex, .05));
    panel(b, f, a, a + w, y0, y1, out - .012, shade(hex, .6));
    for (const [u, p, q] of [[a, -deep, out], [a + w, out, -deep]]) b.pushQuad(0, f(u, y0, p), f(u, y0, q), f(u, y1, q), f(u, y1, p), shade(hex, .74));
    if (i < n) field(i, a + w, a + s);
  }
}

/** Flat roof slab with a drip edge over the rectangle x0..x1, z0..z1. */
export function flatRoof(b, x0, x1, z0, z1, y, { over = .5, h = .26, hex = 0xc8c3b6, top = 0x8f9189 } = {}) {
  addBox(b, x0 - over, x1 + over, y, y + h * .6, z0 - over, z1 + over, shade(hex, .92), 0, { bottom: true, top: false });
  addBox(b, x0 - over - .07, x1 + over + .07, y + h * .6, y + h, z0 - over - .07, z1 + over + .07, hex, 0, { bottom: true });
  b.pushQuad(0, [x0 - over + .3, y + h + .012, z1 + over - .3], [x1 + over - .3, y + h + .012, z1 + over - .3], [x1 + over - .3, y + h + .012, z0 - over + .3], [x0 - over + .3, y + h + .012, z0 - over + .3], top);
}

/** Canopy on a frame: fascia y0..y1 round u0..u1, reaching `out` from the wall, with a soffit that drops towards its middle. */
export function deepCanopy(b, f, u0, u1, y0, y1, out, { drop = .5, inset = 1.4, hex = 0xc4bfb0, soffit = 0x6f6a60 } = {}) {
  slab(b, f, u0, u1, y0, y1, out, hex);
  for (const [u, p, q] of [[u0, 0, out], [u1, out, 0]]) b.pushQuad(0, f(u, y0, p), f(u, y0, q), f(u, y1, q), f(u, y1, p), shade(hex, .88));
  const a = u0 + inset, c = u1 - inset, e = out - inset * .6, y = y0 - drop, q = (...P) => b.pushQuad(0, ...P.map(p => f(...p)), soffit);
  q([a, y, 0], [c, y, 0], [c, y, e], [a, y, e]); q([a, y, e], [c, y, e], [u1, y0, out], [u0, y0, out]);
  q([u0, y0, 0], [a, y, 0], [a, y, e], [u0, y0, out]); q([c, y, 0], [u1, y0, 0], [u1, y0, out], [c, y, e]);
}
/** Red braided pipe lamps that stand on a roof edge and look back at the front. */
export function roofLamp(b, x, y, z, { hex = 0x9d3b2c, reach = 1.5 } = {}) {
  bar(b, (u, h, d) => [x + u, y + h, z + d], -.11, .11, 0, .55, -.11, .11, hex);
  bar(b, (u, h, d) => [x + u, y + h, z + d], -.03, .03, .55, .8, -.03, reach, 0x6b6e6c); bar(b, (u, h, d) => [x + u, y + h, z + d], -.12, .12, .5, .74, reach - .1, reach + .16, 0x4a4d4c);
}
