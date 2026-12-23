// Panel walls with recessed openings, shared by the two modern buildings of this set.
import { edge, GLASS, GLOW, ribbon } from '../leveled-kit.mjs';

/** One wall edge from y0 to y1. openings = [{ s0, s1, y0, y1, n, lit, door, fins }] left to right, not overlapping. */
export function face({ b, d }, e, y0, y1, hex, openings = [], { glass = 0x51636b, frame = 0x4a4d4f, joint = 0x8c877c, jx = 1.8, jy = 1.2, depth = .3, glow = 0xffdfa8 } = {}) {
  let s = 0; const wall = (a, c, u, v) => { if (c - a > .01 && v - u > .01) e.quad(b, a, c, u, v, 0, hex); };
  for (const o of openings) {
    const a = o.s0, c = o.s1, u = Math.max(y0, o.y0), v = Math.min(y1, o.y1); wall(s, a, y0, y1); wall(a, c, y0, u); wall(a, c, v, y1); s = c;
    const on = i => o.lit === true || Array.isArray(o.lit) && o.lit.includes(i), n = o.n ?? Math.max(1, Math.round((c - a) / 1.3));
    for (let i = 0; i < n; i++) e.quad(b, a + (c - a) * i / n, a + (c - a) * (i + 1) / n, u, v, -depth, on(i) ? glow : glass, on(i) ? GLOW : GLASS);
    b.pushQuad(0, e.p(a, u, 0), e.p(a, v, 0), e.p(a, v, -depth), e.p(a, u, -depth), hex, [e.dx, 0, e.dz]); b.pushQuad(0, e.p(c, u, 0), e.p(c, v, 0), e.p(c, v, -depth), e.p(c, u, -depth), hex, [-e.dx, 0, -e.dz]);
    b.pushQuad(0, e.p(a, v, 0), e.p(c, v, 0), e.p(c, v, -depth), e.p(a, v, -depth), frame, [0, -1, 0]); b.pushQuad(0, e.p(a, u, 0), e.p(c, u, 0), e.p(c, u, -depth), e.p(a, u, -depth), frame, [0, 1, 0]);
    const q = (k, l, r, w, t, off = .05) => e.quad(k, l, r, w, t, -depth + off, frame);
    for (let i = 1; i < n; i++) { const m = a + (c - a) * i / n; q(b, m - .035, m + .035, u, v); }
    q(d, a, a + .07, u, v); q(d, c - .07, c, u, v); q(d, a, c, u, u + .08); q(d, a, c, v - .08, v); if (v - u > 2.6) q(d, a, c, u + 2.2, u + 2.28);
    if (o.door) { const m = (a + c) / 2; for (const k of [-1, 1]) { e.bar(d, m + k * .12 - .02, m + k * .12 + .02, u + .8, u + 1.5, -depth + .06, -depth + .12, 0xb9bcbc); q(b, m + k * 1.1 - .05, m + k * 1.1 + .05, u, u + 2.3, .06); } q(b, m - .03, m + .03, u, u + 2.3, .06); }
    if (o.fins) for (let i = 0; i <= o.fins; i++) { const m = a + (c - a) * i / o.fins; e.bar(i % 2 ? d : b, m - .045, m + .045, u - .1, v + .1, .02, .24, o.finHex ?? 0x9a7350); }
  }
  wall(s, e.len, y0, y1);
  const hit = (a, c, u, v) => openings.some(o => o.s0 < c && o.s1 > a && o.y0 < v && o.y1 > u);
  if (jy) for (let y = Math.ceil(y0 / jy) * jy + (y0 % jy === 0 ? jy : 0); y < y1 - .1; y += jy) { let a = 0; const cuts = openings.filter(o => o.y0 < y + .02 && o.y1 > y - .02); for (const o of [...cuts, { s0: e.len, s1: e.len }]) { if (o.s0 - a > .1) e.quad(d, a, o.s0, y - .012, y + .012, .012, joint); a = o.s1; } }
  if (jx) for (let k = Math.max(1, Math.round(e.len / jx)), i = 1; i < k; i++) { const m = e.len * i / k; if (!hit(m - .02, m + .02, y0, y1)) e.quad(d, m - .012, m + .012, y0, y1, .012, joint); }
}
export { edge, GLASS, GLOW, ribbon };
