// Hanwha Future Technology Institute, Pangyo-ro 305 (7 storeys): broad upright metal panels with dark slits;
// on the street side floor bands climb over them in steps toward the east. Seen from the west in a photograph, so the east and north sides are estimates.
import { groundSpan, offset, rect, roundCorner, parapet, fin, GLASS, GLOW } from '../../site.mjs';
import { beds } from '../../../lib/district/offices.mjs';
import { shopfront } from '../../../lib/district/facades.mjs';
import { roofBox } from '../avenue-south/sk.mjs';

const box = rect(11459.6, 11527.6, 18051.7, 18093.1);
export const lot = offset(box, 4);
export function build(a) {
  let ring = box.map(p => [...p]); for (const i of [3, 2, 1, 0]) ring = roundCorner(ring, i, 9, 4);
  const [low, base] = groundSpan(box), lo = low - 2, y0 = base + .15 + 4.6, h = 4, n = 7, top = y0 + (n - 1) * h + 1.4, PANEL = 0x9a9b97, SLIT = 0x3a474d;
  // How many of the lower floors show bands at a point of the wall.
  const step = (x, z) => z > 18072 ? Math.max(0, Math.min(6, Math.floor((x - 11474) / 7.5))) : x > 11512 ? 6 : 0;
  a.walls(offset(ring, -.6), e => shopfront(a, e, { low: lo, top: y0, bay: 3, lit: .5, wall: PANEL }));
  a.walls(ring, e => {
    const k = Math.max(1, Math.round(e.len / 3.4)), w = e.len / k;
    e.quad(a.b, 0, e.len, a.up(y0), a.up(top), -.3, SLIT, GLASS);
    for (let c = 0; c < k; c++) {
      const s = c * w, m = e.p(s + w / 2, 0), up = step(m[0] + a.X, m[2] + a.Z), y = y0 + up * h;
      for (let f = 0; f < up; f++) { fin(a.b, e, s, s + w, a.up(y0 + f * h), a.up(y0 + f * h + 1.5), -.3, .22, 0x8d9091); if (a.rnd() < .2) e.quad(a.b, s + .1, s + w - .1, a.up(y0 + f * h + 1.6), a.up(y0 + (f + 1) * h - .1), -.27, 0x6b7375, GLOW); }
      if (top - y > 1) { const g = Math.min(1.1, w * .3); fin(a.b, e, s + g, s + w, a.up(y), a.up(top), -.3, .05, PANEL); for (let f = up + 1; f < n; f++) e.quad(a.d, s + g, s + w, a.up(y0 + f * h), a.up(y0 + f * h) + .04, .07, 0x76777a); }
    }
  });
  parapet(a.b, a.ring(ring), a.up(top), .9, PANEL, 0x8f8f8a); roofBox(a, rect(11476, 11512, 18060, 18082), top, 3.8, 0x8c8d8a); a.slab(rect(11466, 11474, 18060, 18084), top + .1, 0x66794a);
  a.mass(ring, lo, top + .9, 0x838683); beds(a, box, 2, 3, [[.3, .5], [.68, .9]]);
  return { h: top + .9 - base };
}
