// Flat roofed office and research blocks over a mapped plan.
import { slab, walls, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { turned } from './parts.mjs';

/** Lit pane: reads as pale glass by day. */
export const LIT = 0x7d8a90;

/** Walls with recessed window bands. `pick(i)` returns changes for one edge. */
export function block({ b, d }, ring, { rng, y0 = 0, floors = 5, fh = 3.7, down = -4, wall = 0xd2cec4, band = wall, base = 0x9d988e, roof = 0x9b9a94, glass = 0x46586a, frame = 0xc9ccca, mod = 3.6, sill = 1, head = .45, pier = 0, parapet = 1, lit = .13, pick = () => ({}) }) {
  const top = y0 + floors * fh;
  walls(ring, (e, i) => {
    const o = { wall, band, sill, head, pier, mod, glass, lit, from: 0, blank: false, ...pick(i, e) };
    const cap = top + parapet;
    e.quad(b, 0, e.len, down, y0, 0, base);
    if (o.blank || e.len < 3) { e.quad(b, 0, e.len, y0, cap, 0, o.wall); for (let f = 1; f <= floors; f++) if (e.len > 1) e.quad(d, 0, e.len, y0 + f * fh - .03, y0 + f * fh, .012, 0x8f8b82); return; }
    const m = Math.min(.7, e.len * .12), cols = Math.max(1, Math.round((e.len - 2 * m) / o.mod)), w = (e.len - 2 * m) / cols;
    e.quad(b, 0, m, y0, cap, 0, o.wall); e.quad(b, e.len - m, e.len, y0, cap, 0, o.wall);
    for (let f = 0; f < floors; f++) {
      const y = y0 + f * fh, a = y + (f ? o.sill : Math.min(o.sill, .5)), t = y + fh - o.head;
      e.quad(b, m, e.len - m, f ? y - o.head : y, a, 0, f ? o.band : base);
      e.quad(b, m, e.len - m, a, t, -.18, o.glass, GLASS);
      b.pushQuad(0, e.p(m, a, 0), e.p(m, a, -.18), e.p(e.len - m, a, -.18), e.p(e.len - m, a, 0), frame, [0, 1, 0]);
      d.pushQuad(0, e.p(m, t, 0), e.p(m, t, -.18), e.p(e.len - m, t, -.18), e.p(e.len - m, t, 0), o.band, [0, -1, 0]);
      e.quad(d, m, e.len - m, a, a + .07, -.12, frame);
      if (t - a > 1.9) e.quad(d, m, e.len - m, t - .78, t - .72, -.12, frame);
      for (let c = 0; c < cols; c++) {
        const s = m + c * w;
        if (c) o.pier ? e.quad(b, s - o.pier / 2, s + o.pier / 2, a, t, 0, o.wall) : e.quad(b, s - .05, s + .05, a, t, -.1, frame);
        e.quad(d, s + w / 2 - .03, s + w / 2 + .03, a, t, -.12, frame);
        if (rng() < o.lit) e.quad(b, s + .2, s + w - .2, a + .1, t - .1, -.15, LIT, GLOW);
      }
    }
    e.quad(b, m, e.len - m, top - o.head, cap, 0, o.wall);
    e.bar(b, 0, e.len, cap - .12, cap + .06, -.25, .08, 0xb9bbb8);
  });
  slab(b, ring, top + .1, roof);
  return top;
}

/** Glass lobby standing out from a wall, with doors, steps and canopy. */
export function entrance({ b, d }, e, s, w, { h = 3.4, out = 2.4, y0 = 0, hex = 0x5b6468, canopy = 0xc9ccca, down = -3 } = {}) {
  const l = s - w / 2, r = s + w / 2;
  e.bar(b, l - 1, r + 1, down, y0 + .02, 0, out + 1.6, 0xb0aca2);
  e.bar(b, l - .4, r + .4, down, y0 - .16, out + 1.6, out + 2, 0xa5a197);
  e.quad(b, l, r, y0, y0 + h, out, 0x54697a, GLASS);
  for (const x of [l, r]) b.pushQuad(GLASS, e.p(x, y0, 0), e.p(x, y0 + h, 0), e.p(x, y0 + h, out), e.p(x, y0, out), 0x4c5f70);
  e.quad(b, l + .3, r - .3, y0 + h - .75, y0 + h - .2, out + .03, 0xb9b7ae, GLOW);
  e.bar(b, l - .8, r + .8, y0 + h, y0 + h + .42, 0, out + 1.5, canopy);
  const n = Math.max(3, Math.round(w / 1.3));
  for (let i = 0; i <= n; i++) { const x = l + (r - l) * i / n; e.quad(d, x - .045, x + .045, y0, y0 + h, out + .05, hex); }
  e.quad(d, l, r, y0 + 2.35, y0 + 2.45, out + .055, hex); e.quad(d, l, r, y0 + .02, y0 + .14, out + .055, hex);
  for (let i = Math.floor(n / 2) - 1; i < Math.floor(n / 2) + 1; i++) { const x = l + (r - l) * (i + .5) / n; e.quad(d, x - .025, x + .025, y0 + .8, y0 + 1.6, out + .1, 0xd8dad8); }
  for (const x of [l - .55, r + .55]) e.bar(b, x - .11, x + .11, y0, y0 + h, out + 1.05, out + 1.27, hex);
}

/** Stair head and cooling units on a flat roof. */
export function roofGear({ b, d }, list, top, a) {
  for (const [kind, x, z, w = 5, dd = 4, h = 2.8] of list) {
    if (kind === 'house') {
      turned(b, x, z, a, w, dd, top, top + h, 0xbdb9b0);
      turned(b, x, z, a, w + .4, dd + .4, top + h, top + h + .18, 0xa5a39c, { bottom: true });
      turned(d, x + Math.cos(a) * (w / 2 + .02), z + Math.sin(a) * (w / 2 + .02), a, .05, .95, top + .1, top + 2.1, 0x6b7478);
    } else for (let i = 0; i < w; i++) {
      const px = x + Math.cos(a) * i * 2.3, pz = z + Math.sin(a) * i * 2.3;
      turned(b, px, pz, a, 1.7, 1.1, top + .3, top + 1.9, 0xc4c7c5);
      turned(d, px, pz, a, 1.2, .8, top + 1.9, top + 1.94, 0x5e6567);
      ribbon(d, [[px - Math.sin(a) * .9, top + .35, pz + Math.cos(a) * .9], [px - Math.sin(a) * 2.2, top + .35, pz + Math.cos(a) * 2.2]], .12, 0x8d9496);
    }
  }
}
