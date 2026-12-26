// Granite and the shapes cut from it: weathered colours, squared courses, turned and eight sided parts, lotus petals, cracks and lichen.
// All shapes go through a sculpt() of public/nature/kit.js, in its current frame, metres, +y up.
import { hash, mix, tint } from '../nature/kit.js';
const { PI, cos, sin, max, min } = Math;

export const GRANITE = [.66, .64, .59], PALE = [.74, .72, .67], DARK = [.47, .46, .43], BASALT = [.33, .33, .33], MARBLE = [.8, .79, .75], MOSS = [.42, .45, .32], EARTH = [.42, .34, .25];

/** Colour of one stone: a little lighter or darker than its neighbour, greener towards the foot when old. */
export const worn = (base, seed, i = 0, moss = 0) => tint(moss ? mix(base, MOSS, moss * (.4 + .6 * hash(seed, i, 2))) : base, .9 + .18 * hash(seed, i, 1));

/** Squared slab centred on the frame: foot y, height h, half sizes from the full widths. bevel cuts the upper edge. */
export function slab(S, y, h, sx, sz, col, { bevel = 0, top = tint(col, 1.06) } = {}) {
  if (!bevel) return S.box(0, y, 0, sx, h, sz, col, { top });
  S.box(0, y, 0, sx, h - bevel, sz, col);
  const lo = ring4(sx / 2, sz / 2, y + h - bevel), hi = ring4(sx / 2 - bevel, sz / 2 - bevel, y + h);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; S.quad(lo[i], lo[j], hi[j], hi[i], top); }
  return S.quad(hi[0], hi[1], hi[2], hi[3], top);
}
// corners counter clockwise seen from above
const ring4 = (a, b, y) => [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]];

/** Body turned round the y axis from [[radius, height], ...]; sides 8 with flat true gives the octagon of Buddhist stone work. */
export function turned(S, profile, sides, col, { flat = false, twist = 0, cx = 0, cz = 0, sz = 1 } = {}) {
  const pt = (r, y, i) => { const a = (i / sides) * 2 * PI + twist; return [cx + sin(a) * r, y, cz + cos(a) * r * sz]; };
  for (let k = 0; k + 1 < profile.length; k++) {
    const [r0, y0] = profile[k], [r1, y1] = profile[k + 1], c = Array.isArray(col[0]) ? col[min(k, col.length - 1)] : col, dy = y1 - y0, dr = r0 - r1;
    for (let i = 0; i < sides; i++) {
      const n = flat ? null : [i, i + 1, i + 1, i].map(j => { const a = j / sides * 2 * PI + twist, l = Math.hypot(dy, dr) || 1; return [sin(a) * dy / l, dr / l, cos(a) * dy / l]; });
      if (r0 < 1e-4) S.tri(pt(0, y0, 0), pt(r1, y1, i + 1), pt(r1, y1, i), c, n && [n[0], n[2], n[3]]);
      else if (r1 < 1e-4) S.tri(pt(r0, y0, i), pt(r0, y0, i + 1), pt(0, y1, 0), c, n && [n[0], n[1], n[2]]);
      else S.quad(pt(r0, y0, i), pt(r0, y0, i + 1), pt(r1, y1, i + 1), pt(r1, y1, i), c, n);
    }
  }
  return S;
}

/** Ring of lotus petals standing up (h > 0) or lying down (h < 0) round radius r at height y. */
export function lotus(S, y, r, n, h, out, col) {
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI, w = PI / n * .92, p = (b, q, v) => [sin(a + b) * q, v, cos(a + b) * q];
    const foot = [p(-w, r, y), p(w, r, y)], mid = [p(-w * .9, r + out, y + h * .55), p(w * .9, r + out, y + h * .55)], tip = p(0, r + out * 1.25, y + h);
    const c = worn(col, n, i);
    if (h > 0) { S.quad(foot[0], foot[1], mid[1], mid[0], c); S.tri(mid[0], mid[1], tip, tint(c, 1.06)); } else { S.quad(foot[1], foot[0], mid[0], mid[1], c); S.tri(mid[1], mid[0], tip, tint(c, .94)); }
  }
  return S;
}

/** Courses of rough blocks along a face of width w from -w/2, at depth z, looking to +z. */
export function courses(S, y, h, w, z, rows, block, col, seed) {
  for (let r = 0; r < rows; r++) {
    const y0 = y + h * r / rows, y1 = y + h * (r + 1) / rows - .015; let u = -w / 2, i = 0;
    while (u < w / 2 - .02) {
      const l = min(w / 2 - u, block * (.7 + .7 * hash(seed, r * 31 + i, 4))), v = z + .03 * hash(seed, r * 31 + i, 5);
      S.quad([u + .01, y0, v], [u + l - .01, y0, v], [u + l - .01, y1, v], [u + .01, y1, v], worn(col, seed, r * 31 + i, max(0, .5 - r / rows)));
      u += l; i++;
    }
  }
  return S;
}

/** Steps going up towards -z: the lowest edge at z = depth of the flight. */
export function steps(S, w, y0, y1, z, col, { rise = .18, tread = .3 } = {}) {
  const n = max(1, Math.round((y1 - y0) / rise)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) S.box(0, y0 - .3, z + (n - i - .5) * tread, w, .3 + h * (i + 1), tread, worn(col, n, i));
  return n * tread;
}
