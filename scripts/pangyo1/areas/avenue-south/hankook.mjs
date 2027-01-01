// Hankook & Company Technoplex, Pangyo-ro 286 (2020): ten storeys round an atrium. Glass with dark floor lines and slim dark uprights, behind pale
// horizontal glass louvres that thin out before the shared rooms, a glass screen round the roof garden with its round skylight and a metal clad stair at the east end of the street front.
// After published photographs. The outline is mapped; storey heights, louvre spacing, the other two sides and the cafe are estimates.
import { outline, groundSpan, offset, rect, fin, GLASS, GLOW } from '../../site.mjs';
import { office } from '../../../lib/district/offices.mjs';
import { shopfront, planter } from '../../../lib/district/facades.mjs';

const ring = outline([11295, 18169.4]);
export const lot = offset(ring, 5);

function louvred(a, e, { y0, floors, h, i }) {
  const lo = a.up(y0), hi = lo + floors * h, P = 8, n = Math.round(e.len / P), w = e.len / n, LINE = 0x3c474d;
  e.quad(a.b, 0, e.len, lo, hi + 3, 0, 0x6d8088, GLASS);
  for (let f = 0; f < floors; f++) {
    const y = lo + f * h, open = (i * 3 + f) % n; // the open part climbs round the building with the floors inside
    fin(a.b, e, -.45, e.len + .45, y - .28, y + .28, 0, .5, LINE);
    e.quad(a.b, .2, e.len - .2, y + h - .62, y + h - .46, .04, 0xd9d3bd, GLOW);
    for (let p = 0; p < n; p++) {
      const wide = p === open || p === (open + 1) % n;
      if (a.rnd() < (wide ? .5 : .16)) e.quad(a.b, p * w + .1, (p + 1) * w - .1, y + .5, y + h - .7, .03, 0x78868a, GLOW);
      for (const [b, v] of wide ? [[a.b, .8]] : [[a.b, .3], [a.b, .55], [a.b, .8], [a.d, .42], [a.d, .68]]) b.pushQuad(0, e.p(p * w, y + v * h, .16), e.p(p * w, y + v * h + .24, .46), e.p((p + 1) * w, y + v * h + .24, .46), e.p((p + 1) * w, y + v * h, .16), 0xc8d3d5, [0, 1, 0]);
    }
  }
  fin(a.b, e, -.45, e.len + .45, hi - .28, hi + .28, 0, .5, LINE); fin(a.b, e, -.45, e.len + .45, hi + 2.7, hi + 3, 0, .5, 0x7e8d95);
  const m = n * 4; for (let c = 0; c <= m; c++) e.quad(c % 4 ? a.d : a.b, Math.max(0, c * e.len / m - .06), Math.min(e.len, c * e.len / m + .06), lo, hi + 2.8, .5, 0x59666d);
}
export function build(a) {
  const top = office(a, ring, { floors: 9, h: 4.3, lobby: 5.6, back: 2.6, skin: louvred, hex: 0x7e8d95, core: null, front: { bay: 4, lit: .85, glow: 0x958a6c }, posts: 11, far: 0x8f9da2, roofing: { h: 3, green: rect(11302, 11315, 18165, 18183) } });
  // Roof after an aerial picture: the round skylight of the atrium, a white pavilion along the north side and a garden to the east.
  const disc = Array.from({ length: 18 }, (_, i) => [11290 + Math.cos(i * Math.PI / 9) * 8.4, 18171 + Math.sin(i * Math.PI / 9) * 8.4]);
  a.walls(disc, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 1.1), 0, 0xd9dcdb)); a.slab(disc, top + 1.1, 0x86a0a9); a.mass(disc, top, top + 1.1, 0xb9c4c6, { box: false, open: true });
  const hall = rect(11282, 11315, 18151, 18163); a.walls(hall, e => shopfront(a, e, { low: top, top: top + 3.8, bay: 4, lit: .4, wall: 0xe3e6e5 })); a.slab(offset(hall, 1), top + 3.8, 0xdfe2e0); a.slab(offset(hall, 1), top + 3.6, 0xc4c6c2, { down: true }); a.mass(hall, top, top + 3.8, 0xc3cbcc, { open: true });
  a.cap(offset(hall, 1), top + 3.6, top + 3.8);
  const stair = rect(11319.4, 11326, 18144.6, 18152), lo = groundSpan(ring)[0] - 2;
  a.walls(stair, e => { e.quad(a.b, 0, e.len, a.up(lo), a.up(top - 1.2), 0, 0xaab4bd); for (let k = 1; k < 10; k++) e.quad(a.d, 0, e.len, a.up(lo + k * 4.4), a.up(lo + k * 4.4) + .05, .02, 0x838d96); });
  a.slab(stair, top - 1.2, 0x9aa4ac); a.mass(stair, lo, top - 1.2, 0xaab4bd, { box: false });
  for (const [s, t] of [[.06, .4], [.5, .82]]) { const at = u => [ring[2][0] + (ring[1][0] - ring[2][0]) * u, ring[1][1] - 4.2]; planter(a, at(s), at(t), Math.max(a.ground(...at(s)), a.ground(...at(t))) + .02); }
  return { h: top + 3.8 - groundSpan(ring)[1] };
}
