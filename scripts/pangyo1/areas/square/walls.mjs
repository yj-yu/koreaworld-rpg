// The smooth glass walls of this area. World metres and metres above sea level, like site.mjs.
import { fin, along, offset, GLASS, GLOW } from '../../site.mjs';
import { shopfront, prism, columns } from '../../../lib/district/facades.mjs';

/**
 * Flush curtain wall: panes of a few close tones, a slim floor line, uprights that stand a hand's breadth proud.
 * `tones` change by pane and storey, `lit` is the share of panes with the light on (an estimate, the same on every run).
 */
export function sheet(a, e, { s0 = 0, s1 = e.len, y0, floors, h, bay = 4.3, tones = [0x54738a, 0x4f6d83, 0x5a7a91], line = 0xb9c4ca, spandrel = 0x37536a, sill = .95, lit = .14, glow = 0x56707f, every = 1, proud = .16, post = 0x8fa0ab }) {
  const lo = a.up(y0), n = Math.max(1, Math.round((s1 - s0) / bay)), w = (s1 - s0) / n;
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h; let c = 0;
    e.quad(a.b, s0, s1, y, y + sill, 0, spandrel, GLASS); fin(a.b, e, s0, s1, y - .09, y + .09, 0, .1, line);
    while (c < n) {
      const k = Math.min(n - c, 1 + Math.floor(a.rnd() * 5)), tone = tones[Math.floor(a.rnd() * tones.length)];
      e.quad(a.b, s0 + c * w, s0 + (c + k) * w, y + sill, y + h, 0, tone, GLASS);
      if (a.rnd() < lit * 1.6) { const m = Math.min(k, 1 + Math.floor(a.rnd() * 2)); e.quad(a.b, s0 + c * w + .08, s0 + (c + m) * w - .08, y + sill + .08, y + h - .3, .02, glow, GLOW); }
      c += k;
    }
  }
  for (let c = 0; c <= n; c++) {
    const s = Math.min(s1 - .06, Math.max(s0 + .06, s0 + c * w));
    if (c % every === 0) fin(a.b, e, s - .06, s + .06, lo, lo + floors * h, 0, proud, post);
    if (c < n) for (const t of [1 / 3, 2 / 3]) e.quad(a.d, s0 + (c + t) * w - .03, s0 + (c + t) * w + .03, lo, lo + floors * h, .035, post);
  }
}
/** Glass doors under a thin canopy on two posts, in the middle of a stretch of wall. `y` is the pavement in front. */
export function entrance(a, ring, i, t, { w = 9, y, h = 4.4, out = 3.2, hex = 0xc9ced0 }) {
  const p = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), sign = a.outward(ring);
  const at = (s, o) => along(p, q, t + s / l, o * sign), plate = [at(-w / 2, -1.5), at(w / 2, -1.5), at(w / 2, out), at(-w / 2, out)];
  prism(a, plate, y + h, y + h + .35, hex, { roof: hex }); a.slab(plate, y + h, 0xaeb4b6, { down: true });
  columns(a, [at(-w / 2 + .5, out - .5), at(w / 2 - .5, out - .5)], y - 1, y + h, .16, hex);
}
export { shopfront, offset };
