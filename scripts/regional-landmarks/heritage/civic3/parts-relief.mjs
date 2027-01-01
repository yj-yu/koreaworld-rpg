// Flat ornament and leaning walls: raised ribbons along a line, diamonds, wall frames that draw in towards the top, deep white reveals.
import { bar, panel, shade } from '../../../lib/honam-kit.mjs';
import { slab } from '../civic-west/parts-front.mjs';

const { hypot, min } = Math;

/** Ribbon of width w along the points [[u, y], ...] of a wall, mitred at the bends, standing out from d0 to d1. */
export function ribbon(b, f, pts, w, hex, { d0 = 0, d1 = .06, closed = false } = {}) {
  const n = pts.length, dir = (p, q) => { const l = hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  const edge = pts.map((p, i) => {
    const s = i || closed ? dir(pts[(i + n - 1) % n], p) : dir(p, pts[1]), t = i < n - 1 || closed ? dir(p, pts[(i + 1) % n]) : s, k = w / 2 / (1 + s[0] * t[0] + s[1] * t[1]), m = [-(s[1] + t[1]) * k, (s[0] + t[0]) * k];
    return [[p[0] + m[0], p[1] + m[1]], [p[0] - m[0], p[1] - m[1]]];
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, c] = edge[i], [e, g] = edge[(i + 1) % n], q = (hue, ...P) => b.pushQuad(0, ...P, hue);
    q(hex, f(...c, d1), f(...g, d1), f(...e, d1), f(...a, d1)); q(hex, f(...a, d1), f(...e, d1), f(...e, d0), f(...a, d0)); q(shade(hex, .7), f(...c, d0), f(...g, d0), f(...g, d1), f(...c, d1));
  }
}
/** Diamond set into brickwork. */
export const diamond = (b, f, u, y, r, hex, out = .05) => slab(b, f, [[u - r * .8, y], [u, y - r], [u + r * .8, y], [u, y + r]], 0, out, hex);

/** Frame of a wall of half width `half` that leans in by `lean` metres for every metre of height; both edges draw in alike. */
export const battered = (f, half, lean) => (u, y, d = 0) => f(u * (half - lean * y) / half, y, d - lean * y);

/** White jambs of a deep window that stand proud of rough stone, with a thick sill. */
export function whiteFrame(b, f, { u, y, w, h }, hex, { t = .09, out = .05, sill = .16 } = {}) {
  for (const s of [-1, 1]) bar(b, f, min(u + s * w / 2, u + s * (w / 2 + t)), min(u + s * w / 2, u + s * (w / 2 + t)) + t, y, y + h, -.05, out, hex);
  bar(b, f, u - w / 2 - t * 1.8, u + w / 2 + t * 1.8, y - sill, y, -.05, .16, hex);
}
/** Square vent in a white border. */
export function vent(b, f, u, y, s, hex) { bar(b, f, u - s / 2, u + s / 2, y - s / 2, y + s / 2, 0, .05, hex); panel(b, f, u - s * .24, u + s * .24, y - s * .24, y + s * .24, .056, 0x2a2c2d); }
