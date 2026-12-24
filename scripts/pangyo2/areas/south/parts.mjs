// Facades of the south area. World metres and metres above sea level, like ../../site.mjs.
import { fin, along, GLASS, GLOW } from '../../site.mjs';
import { stairs } from '../../facades.mjs';

const step = (e, s, y, o) => { const p = e.p(s, y, o), q = e.p(s, y, o + 1); return q.map((v, i) => v - p[i]); };

/** Tall panels that lean out of the glass to one side, two storeys a row. Every other row is shifted by half a bay. */
export function leaning(a, e, { s0 = 0, s1 = e.len, y0, rows, h, bay = 2.68, width = 1.28, out = .5, wall = 0xe9eaea, glass = 0x486479, spandrel = 0x8b979f, lit = .11, glow = 0x566a73, gap = 0x5b6468 }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, normal = step(e, 0, 0, 0);
  e.quad(a.b, s0, s1, a.up(y0), a.up(y0) + rows * 2 * h, -.3, glass, GLASS);
  for (let r = 0; r < rows; r++) {
    const y = a.up(y0) + r * 2 * h, top = y + 2 * h;
    e.quad(a.b, s0, s1, y + h - .45, y + h + .35, -.26, spandrel);
    fin(a.b, e, s0, s1, top - .38, top, -.3, .1, r % 2 ? 0xd4d8d9 : gap);
    for (let c = -1; c < n; c++) {
      const s = s0 + (c + (r % 2 ? .62 : .12)) * w, p = Math.max(s0, s), q = Math.min(s1, s + width);
      if (q - p > .12) {
        a.b.pushQuad(0, e.p(p, y, -.02), e.p(p, top - .38, -.02), e.p(q, top - .38, out), e.p(q, y, out), wall, normal);
        a.b.pushQuad(0, e.p(q, y, out), e.p(q, top - .38, out), e.p(q, top - .38, -.3), e.p(q, y, -.3), 0xc9cdce, step(e, q, y, 0).map((_, i) => e.p(1, 0)[i] - e.p(0, 0)[i]));
        e.quad(a.d, p, q, y + h - .03, y + h + .03, out * .5 + .02, 0xa9afb1);
      }
      for (const f of [0, 1]) if (a.rnd() < lit && s + width > s0 && s + w < s1) e.quad(a.b, s + width + .06, s + w - .06, y + f * h + .4, y + (f + 1) * h - .5, -.24, glow, GLOW);
    }
  }
}
/** Deep white frames round windows that step up and down by half a storey from bay to bay. */
export function stepped(a, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 2.15, out = .55, wall = 0xeceded, pale = 0xb7c9ce, glass = 0x3d5b75, lit = .11, glow = 0x566a73 }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, lo = a.up(y0), hi = lo + floors * h;
  e.quad(a.b, s0, s1, lo, hi, 0, glass, GLASS);
  fin(a.b, e, s0, s1, lo - .35, lo + .3, 0, out + .1, wall); fin(a.b, e, s0, s1, hi - .3, hi + .3, 0, out + .1, wall);
  for (let c = 0; c <= n; c++) fin(a.b, e, Math.max(s0, s0 + c * w - .17), Math.min(s1, s0 + c * w + .17), lo, hi, 0, out, wall);
  for (let c = 0; c < n; c++) for (let f = 0; f < floors; f++) {
    const y = lo + f * h + (c % 2 ? h / 2 : 0), p = s0 + c * w + .17, q = s0 + (c + 1) * w - .17;
    if (y > lo + .5) { e.quad(a.b, p, q, y - .24, y + .24, out + .08, wall); a.b.pushQuad(0, e.p(p, y - .24, 0), e.p(p, y - .24, out + .08), e.p(q, y - .24, out + .08), e.p(q, y - .24, 0), wall, [0, -1, 0]); }
    e.quad(a.b, p, q, y + .24, Math.min(hi - .3, y + h * .42), .03, pale);
    if (a.rnd() < lit && y + h < hi) e.quad(a.b, p, q, y + h * .45, y + h - .3, .03, glow, GLOW);
  }
}
/** Slim upright fins over blue glass. They break at a different height in every bay. */
export function upright(a, e, { s0 = 0, s1 = e.len, y0, y1, h = 4.2, bay = 2.6, width = .78, out = .34, wall = 0xdfe3e5, glass = 0x506976, line = 0x9fb0b8, lit = .11, glow = 0x566a73 }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, lo = a.up(y0), hi = a.up(y1), floors = Math.max(1, Math.round((y1 - y0) / h)), H = (hi - lo) / floors;
  e.quad(a.b, s0, s1, lo, hi, 0, glass, GLASS);
  for (let f = 0; f <= floors; f++) e.quad(a.b, s0, s1, Math.max(lo, lo + f * H - .14), Math.min(hi, lo + f * H + .14), .03, line);
  for (let c = 0; c < n; c++) {
    const s = s0 + c * w + (w - width) * .5, cuts = [lo];
    for (let y = lo + H * (1 + Math.floor(a.rnd() * 4)); y < hi - H; y += H * 4) cuts.push(y);
    cuts.push(hi + .5);
    for (let i = 0; i + 1 < cuts.length; i++) { const k = i % 2 ? width * .45 : 0; fin(a.b, e, s + k, s + k + width * .82, cuts[i] + (i ? .18 : 0), cuts[i + 1], 0, out, wall); }
    for (let f = 0; f < floors; f++) if (a.rnd() < lit) e.quad(a.b, s + width + .1, Math.min(s1, s + w - .06), lo + f * H + .3, lo + (f + 1) * H - .3, .02, glow, GLOW);
  }
}
/** Stone wall with punched windows. */
export function punched(a, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 3.4, wide = 1.8, tall = 1.5, sill = .95, wall = 0xc9c3b8, glass = 0x33485a, lit = .2, glow = 0x7d7663 }) {
  const n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n, lo = a.up(y0);
  e.quad(a.b, s0, s1, lo, lo + floors * h, 0, wall);
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < n; c++) {
      const s = s0 + (c + .5) * w - wide / 2 + ((f + c) % 2 ? .25 : -.25), y = lo + f * h + sill, on = a.rnd() < lit;
      e.quad(a.b, s, s + wide, y, y + tall, .02, on ? glow : glass, on ? GLOW : GLASS);
      if (c % 2 === f % 2) e.quad(a.d, s + wide * .62, s + wide * .62 + .06, y, y + tall, .04, 0xc4c6c4);
    }
    e.quad(a.d, s0, s1, lo + f * h - .02, lo + f * h + .02, .015, 0xa09a8f);
  }
}
/** Stair with blocks under it, so that nobody walks in from the side. */
export function climb(a, from, to, y0, y1, width, low = y0 - 3) {
  stairs(a, from, to, y0, y1, width);
  const w = width / 2;
  for (const t of [.25, .5, .75]) a.mass([along(from, to, t, w), along(from, to, 1, w), along(from, to, 1, -w), along(from, to, t, -w)], low, y0 + (y1 - y0) * t, 0xc9c6bd, { box: false });
}
