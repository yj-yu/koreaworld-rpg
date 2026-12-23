// Roof and wall helpers for the Daegu buildings redrawn from aerial views: a turned local frame
// (p along the building's own east, r toward its south), gable, vault and hip roofs with seams.
import { ribbon, slab, edge, GLASS, GLOW } from '../leveled-kit.mjs';

export const lerp = (a, c, t) => a + (c - a) * t;
export const tone = (hex, k) => [16, 8, 0].reduce((v, s) => v | Math.max(0, Math.min(255, Math.round((hex >> s & 255) * k))) << s, 0);
export function turned(L, angle, ox = 0, oz = 0) {
  const { b, d } = L, c = Math.cos(angle), s = Math.sin(angle);
  const T = (p, r) => [ox + p * c - r * s, oz + p * s + r * c], P = (p, y, r) => { const [x, z] = T(p, r); return [x, y, z]; }, N = (p, y, r) => [p * c - r * s, y, p * s + r * c];
  const ring = (p0, p1, r0, r1) => [T(p0, r0), T(p1, r0), T(p1, r1), T(p0, r1)];
  const poly = pts => pts.map(q => T(...q));
  const quad = (B, a, e, f, g, hex, n, bucket = 0) => B.pushQuad(bucket, P(...a), P(...e), P(...f), P(...g), hex, n && N(...n));
  const flat = (B, p0, p1, r0, r1, y, hex, bucket = 0) => quad(B, [p0, y, r0], [p0, y, r1], [p1, y, r1], [p1, y, r0], hex, [0, 1, 0], bucket);
  // Outward edges of a rectangle: north, east, south, west.
  const sides = (p0, p1, r0, r1) => [[[p0, r0], [p1, r0]], [[p1, r0], [p1, r1]], [[p1, r1], [p0, r1]], [[p0, r1], [p0, r0]]].map(([a, e]) => edge(T(...a), T(...e), 1));
  const box = (B, p0, p1, r0, r1, y0, y1, hex, top = hex) => { sides(p0, p1, r0, r1).forEach(e => e.quad(B, 0, e.len, y0, y1, 0, hex)); if (top !== null) flat(B, p0, p1, r0, r1, y1, top); };
  /** Parapet around a rectangle: rim outside, inside and cap. */
  const rim = (p0, p1, r0, r1, y, up, hex, top, { t = .45, out = .15 } = {}) => {
    flat(b, p0 + t, p1 - t, r0 + t, r1 - t, y, top); const O = [p0 - out, p1 + out, r0 - out, r1 + out], I = [p0 + t, p1 - t, r0 + t, r1 - t];
    sides(...O).forEach(e => e.quad(b, 0, e.len, y - .6, y + up, 0, hex)); slab(b, ring(...O), y + up, hex, { holes: [ring(...I)] });
    sides(...I).forEach(e => e.quad(b, 0, e.len, y, y + up, 0, tone(hex, .85)));
  };
  /** Roof with its ridge or crown along r. prof = [[p, y], ...] from west to east. */
  const along = (prof, r0, r1, hex, { seam = 1.2, seamHex = tone(Array.isArray(hex) ? hex[0] : hex, .8), end = null, base = null, thick = .25, wide = .06 } = {}) => {
    for (let i = 0; i + 1 < prof.length; i++) { const [a, c2] = [prof[i], prof[i + 1]], h = Array.isArray(hex) ? hex[i % hex.length] : hex, n = [a[1] - c2[1], c2[0] - a[0], 0];
      quad(b, [a[0], a[1], r0], [a[0], a[1], r1], [c2[0], c2[1], r1], [c2[0], c2[1], r0], h, n); }
    for (const [q, k] of [[prof[0], -1], [prof.at(-1), 1]]) quad(b, [q[0], q[1] - thick, r0], [q[0], q[1], r0], [q[0], q[1], r1], [q[0], q[1] - thick, r1], tone(seamHex, 1.1), [k, 0, 0]);
    for (const [r, k] of [[r0, -1], [r1, 1]]) for (let i = 0; i + 1 < prof.length; i++) { const [a, c2] = [prof[i], prof[i + 1]], lo = base ?? Math.min(prof[0][1], prof.at(-1)[1]) - thick; quad(b, [a[0], lo, r - k * .05], [a[0], a[1], r - k * .05], [c2[0], c2[1], r - k * .05], [c2[0], lo, r - k * .05], end ?? seamHex, [0, 0, k]); }
    if (seam) { const m = Math.round((r1 - r0) / seam); for (let i = 1; i < m; i++) { const r = lerp(r0, r1, i / m); ribbon(d, prof.map(([p, y]) => P(p, y + .06, r)), wide * 2, seamHex, { across: N(0, 0, 1) }); } }
  };
  return { T, P, N, ring, poly, quad, flat, sides, box, rim, along };
}
/** Brick wall: base, coping, shallow piers, courses up close, a few narrow windows. win(k) gives null or [half width, y0, y1]. */
export function brickWall({ b, d }, e, { y0, y1, F, hex = 0x82594b, pier = 6, cap = 0xbdb6a8, win = () => null, lit = () => false, coping = .5 } = {}) {
  e.quad(b, 0, e.len, F, y1, 0, hex); e.quad(b, 0, e.len, y0, F, .12, 0x99948a); b.pushQuad(0, e.p(0, F), e.p(0, F, .12), e.p(e.len, F, .12), e.p(e.len, F), 0xa7a297, [0, 1, 0]);
  if (coping) e.bar(b, 0, e.len, y1 - coping, y1, 0, .26, cap);
  const n = Math.max(1, Math.round(e.len / pier)), w = e.len / n;
  for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .3, Math.max(.3, k * w)); e.bar(b, s - .3, s + .3, F, y1 - coping, 0, .22, tone(hex, .9)); }
  for (let y = F + .4; y < y1 - coping; y += .4) e.quad(d, 0, e.len, y, y + .03, .015, tone(hex, .8));
  for (let k = 0; k < n; k++) { const m = (k + .5) * w, q = win(k, n, w); if (!q) continue; const [hw, a, c] = q, on = lit(k); e.quad(b, m - hw, m + hw, a, c, .03, on ? 0x77786c : 0x46555d, on ? GLOW : GLASS); e.bar(b, m - hw - .12, m + hw + .12, a - .2, a, 0, .2, cap); e.quad(d, m - hw - .1, m + hw + .1, c, c + .25, .05, cap);
    for (let t = 1; t < Math.max(2, Math.round(hw * 2 / 1.1)); t++) { const s = m - hw + t * 2 * hw / Math.max(2, Math.round(hw * 2 / 1.1)); e.quad(d, s - .04, s + .04, a, c, .07, 0x5b5f60); } if (c - a > 2) e.quad(d, m - hw, m + hw, lerp(a, c, .62), lerp(a, c, .62) + .07, .07, 0x5b5f60); }
}
