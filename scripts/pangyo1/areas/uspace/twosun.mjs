// Twosun World, 10 storeys, 53 m. Mapped outline, height and storeys (OpenStreetMap, ODbL).
// South and east walls after a photograph of 2016 or later on Wikimedia Commons (looked at, not copied): dark grey panels with pale uprights and deep
// windows, a mirror glass east front with one dark seam, a blank band and a rail frame on the roof, a tall colonnade with a low green glass hall.
// North and west walls, storey heights and levels are estimated.
import { offset, groundSpan, fin, GLASS, GLOW } from '../../site.mjs';
import { shopfront, prism, finned, planter } from '../../../lib/district/facades.mjs';
import { roof } from '../../../lib/district/offices.mjs';

const R = [[11537.2, 18379.3], [11595.9, 18379.3], [11595.9, 18411.4], [11537.2, 18411.4]], HALL = [[11541, 18411.4], [11575, 18411.4], [11575, 18416.4], [11541, 18416.4]];
export const lot = [[11534.5, 18376.5], [11599, 18376.5], [11599, 18414], [11578, 18418.5], [11550.5, 18418.5], [11534.5, 18418.5]];
const GREY = 0x53585c, PALE = 0x868b8e, DARK = 0x3b4348;
export function build(a) {
  const [lo, base] = groundSpan(R), y0 = base + 8.4, H = 4.3, F = 9, top = y0 + F * H, Y = a.up(y0);
  a.walls(R, (e, i) => {
    if (i === 1) { // east, towards the avenue
      finned(a, e, { y0, floors: F, h: H, bay: 1.6, band: .22, wall: 0x9a9384, glass: 0x7c8078, proud: .05, fins: false, lit: .1 });
      fin(a.b, e, e.len * .42, e.len * .42 + 1.3, Y, a.up(top), 0, .1, DARK); return;
    }
    const n = Math.round(e.len / 3.4), w = e.len / n;
    e.quad(a.b, 0, e.len, Y, a.up(top), -.45, 0x2f3e48, GLASS);
    for (let f = 0; f < F; f++) {
      fin(a.b, e, 0, e.len, Y + f * H, Y + f * H + 1.2, -.45, 0, GREY);
      for (let c = 0; c < n; c++) if (a.rnd() < .13) e.quad(a.b, c * w + .7, (c + 1) * w - .7, Y + f * H + 1.2, Y + (f + 1) * H, -.42, 0x566a73, GLOW);
      e.quad(a.d, 0, e.len, Y + f * H + .72, Y + f * H + .78, .015, 0x54595c);
    }
    for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .6, Math.max(.6, c * w)); fin(a.b, e, s - .5, s + .5, Y, a.up(top), -.45, .02, GREY); fin(a.b, e, s - .22, s + .22, Y, a.up(top), 0, .3, PALE); if (c < n) e.quad(a.d, (c + .5) * w - .04, (c + .5) * w + .04, Y, a.up(top), -.4, 0x596268); }
  });
  const band = offset(R, .1); a.walls(band, (e, i) => { fin(a.b, e, 0, e.len, a.up(top), a.up(top + 2.6), 0, .05, i === 1 ? 0x8d8c84 : GREY); });
  roof(a, band, top + 2.6, { hex: GREY, h: .5, core: [[11549, 18387], [11584, 18387], [11584, 18403], [11549, 18403]], coreH: 3.4 });
  // Rail frame above the roof edge.
  a.walls(offset(R, -1), e => { for (let s = .2; s < e.len; s += 4.6) fin(a.b, e, s, s + .16, a.up(top + 2.6), a.up(top + 5.6), 0, .16, PALE); fin(a.b, e, 0, e.len, a.up(top + 5.4), a.up(top + 5.6), 0, .2, PALE); });
  // Colonnade of two storeys and the green glass hall on the south side.
  a.walls(offset(R, -2.4), e => shopfront(a, e, { low: lo - 2, top: y0, bay: 3.2, lit: .6, frame: DARK }));
  a.slab(R, y0, 0x8b8f91, { down: true });
  a.walls(R, e => { fin(a.b, e, 0, e.len, Y - .8, Y, -.1, .25, 0xb7babb); const n = Math.round(e.len / 6.6); for (let c = 0; c <= n; c++) { const s = Math.min(e.len - .9, c * e.len / n); fin(a.b, e, s, s + .9, a.up(lo - 2), Y, -.9, 0, GREY); } });
  const g = groundSpan(HALL)[0] - 2, t = base + 5.2; a.walls(HALL, (e, i) => { if (!i) return; e.quad(a.b, 0, e.len, a.up(g), a.up(t), 0, 0x3f7a66, GLASS); for (let s = 0; s <= e.len + .01; s += e.len / Math.round(e.len / 2.4)) e.quad(a.b, Math.max(0, s - .05), Math.min(e.len, s + .05), a.up(g), a.up(t), .03, 0xb8c4bd); });
  a.slab(HALL, t, 0xa8b3ab);
  planter(a, [11600.4, 18384], [11600.4, 18393], a.ground(11600, 18388) + .05); planter(a, [11600.4, 18399], [11600.4, 18408], a.ground(11600, 18403) + .05);
  a.mass(R, lo - 2, top + 3.1, 0x70767a); a.mass(HALL, g, t, 0x55806f);
  return { h: top + 5.6 - base };
}
