// Pixelplus consortium building, Geumto-ro 40beon-gil 30: 11 storeys above ground, 5 below, 21,926 m2, finished 2024. Mapped outline (OpenStreetMap, ODbL).
// A chequered wall of small grey, silver and glass squares over a glass base, after photographs of its surroundings (looked at, not copied).
// The order of the squares, storey heights and levels are estimated.
import { offset, groundSpan, fin, GLASS, GLOW } from '../../site.mjs';
import { shopfront } from '../../facades.mjs';
import { ribbons, roof, beds } from './parts.mjs';

const R = [[9953.2, 17553], [9926.6, 17547.2], [9917.8, 17587.4], [9944.4, 17593.2]], GREY = [0xe1e4e5, 0xc3c8ca, 0xa5acb0, 0x858d92, 0x62696f];
export const lot = [[9958, 17549], [9923, 17541], [9913, 17591], [9949, 17599]];
export function build(a) {
  const G = 61.9, H = 4.15, LOB = 5.4, y0 = G + LOB + 2 * H, F = 8, TOP = y0 + F * H, lo = groundSpan(R)[0] - 2;
  a.walls(offset(R, -.8), e => { shopfront(a, e, { low: lo, top: G + LOB, bay: 2.4, lit: .6 }); ribbons(a, e, { y0: G + LOB, floors: 2, h: H, band: .5, out: .12, wall: 0x59636a, glass: 0x3f5a68, lit: .3 }); });
  a.slab(R, y0, 0x8f9699, { down: true });
  a.walls(R, e => {
    const n = Math.round(e.len / 2.1), w = e.len / n, m = F * 2, k = H / 2;
    e.quad(a.b, 0, e.len, a.up(y0), a.up(TOP), 0, 0x6c8492, GLASS);
    for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) {
      const t = a.rnd(), y = a.up(y0) + r * k, glass = r % 2 && t < .62 || t < .16;
      if (glass) { if (a.rnd() < .22) e.quad(a.b, c * w + .1, (c + 1) * w - .1, y + .08, y + k - .08, .02, 0x566a73, GLOW); } else e.quad(a.b, c * w + .03, (c + 1) * w - .03, y + .03, y + k - .03, .1, GREY[Math.floor(a.rnd() * GREY.length)]);
    }
    for (let c = 0; c <= n; c++) e.quad(a.d, Math.max(0, c * w - .03), Math.min(e.len, c * w + .03), a.up(y0), a.up(TOP), .11, 0x4c555b);
    for (let r = 0; r <= m; r++) e.quad(a.d, 0, e.len, a.up(y0) + r * k - .03, a.up(y0) + r * k + .03, .11, 0x4c555b);
    fin(a.b, e, 0, e.len, a.up(TOP), a.up(TOP + .5), 0, .15, 0xaab0b3);
  });
  roof(a, offset(R, .1), TOP + .4, { hex: 0xaab0b3, h: 1.4, core: [[9941, 17561], [9930, 17558.6], [9926, 17576.8], [9937, 17579.2]] });
  beds(a, R, 1, 3); beds(a, R, 3, 3);
  a.mass(R, lo, TOP + 1.8, 0xa3aaae);
  return { h: TOP + 1.8 - G };
}
