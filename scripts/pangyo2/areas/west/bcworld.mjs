// BC World Pharm headquarters: 12 storeys above ground. Mapped outline (OpenStreetMap, ODbL).
// White bands that swell and close the ribbon windows in places, rounded corners, a low glass front with a terrace,
// after a published rendering and a photograph (looked at, not copied). Storey heights and levels are estimated.
import { offset, groundSpan, roundCorner, fin, GLASS, GLOW } from '../../site.mjs';
import { shopfront, planter } from '../../facades.mjs';
import { roof } from './parts.mjs';

const T = [[9977.6, 17641.2], [9981.4, 17661.8], [10018, 17653.2], [10020.6, 17630.1]], LOW = [[9980.8, 17658.5], [9982, 17662.2], [10014.5, 17668.3], [10017.2, 17665.9], [10018.6, 17650.5]];
export const lot = [[9973, 17639], [9977, 17665], [10015, 17673], [10021, 17668], [10026, 17627]];
const WHITE = 0xeff0ee;
/** One storey: glass behind a white sheet whose upper and lower edges close in at the pinches. */
function wave(a, e, y, h, pins) {
  const n = Math.max(2, Math.round(e.len / 2.1)), at = s => pins.reduce((m, p) => Math.max(m, Math.max(0, 1 - Math.abs(s - p) / 2.6)), 0), smooth = k => k * k * (3 - 2 * k);
  const sill = s => a.up(y) + 1.05 + smooth(at(s)) * .95, head = s => a.up(y) + h - .55 - smooth(at(s)) * .95;
  for (let i = 0; i < n; i++) {
    const s = e.len * i / n, t = e.len * (i + 1) / n, o = .4, f = [e.p(0, 0, 1), e.p(0, 0, 0)].reduce((p, q) => p.map((v, k) => v - q[k])), lo = a.up(y), hi = lo + h;
    if (at(s) === at(t) && i && at(s) === 0 && at(e.len * (i - 1) / n) === 0) continue;
    let j = i; if (at(s) === 0 && at(t) === 0) while (j + 1 < n && at(e.len * (j + 2) / n) === 0) j++;
    const u = e.len * (j + 1) / n;
    a.b.pushQuad(0, e.p(s, lo, o), e.p(s, sill(s), o), e.p(u, sill(u), o), e.p(u, lo, o), WHITE, f); a.b.pushQuad(0, e.p(s, head(s), o), e.p(s, hi, o), e.p(u, hi, o), e.p(u, head(u), o), WHITE, f);
    a.b.pushQuad(0, e.p(s, sill(s), 0), e.p(s, sill(s), o), e.p(u, sill(u), o), e.p(u, sill(u), 0), WHITE, [0, 1, 0]); a.b.pushQuad(0, e.p(s, head(s), 0), e.p(s, head(s), o), e.p(u, head(u), o), e.p(u, head(u), 0), 0xcfd1cf, [0, -1, 0]);
    if (at((s + u) / 2) === 0 && a.rnd() < .3) { const w = Math.min(u - s, 3 + a.rnd() * 5); e.quad(a.b, s + .1, s + w - .1, a.up(y) + 1.05, a.up(y) + h - .55, .02, 0x566a73, GLOW); }
  }
  for (let s = 3; s < e.len; s += 3) e.quad(a.d, s - .03, s + .03, a.up(y) + 1, a.up(y) + h - .5, .03, 0x87939a);
}
export function build(a) {
  const G = 62.2, H = 4.1, y0 = G + 9.4, F = 10, TOP = y0 + F * H, lo = groundSpan(LOW)[0] - 2;
  let r = T; for (const [p, k, n] of [[T[0], 5, 4], [T[1], 7, 4], [T[2], 7, 4], [T[3], 4, 4]]) r = roundCorner(r, r.indexOf(p), k, n);
  a.walls(r, e => { e.quad(a.b, 0, e.len, a.up(y0), a.up(TOP), 0, 0x3c5566, GLASS); for (let f = 0; f < F; f++) wave(a, e, y0 + f * H, H, e.len < 12 ? (e.len > 6 ? [e.len / 2] : []) : [e.len * .36, e.len * .36 + 6.4, e.len * .36 + 12.8].filter(s => s < e.len - 2)); });
  a.slab(offset(r, .4), y0, WHITE, { down: true }); roof(a, offset(r, .4), TOP, { hex: WHITE, h: 1.7, core: [[9990.2, 17638.6], [9993, 17648.4], [10007.1, 17644.7], [10004.4, 17634.8]] });
  // Two tall storeys of glass and the terrace on the south side.
  a.walls(offset(r, -1), e => shopfront(a, e, { low: lo, top: y0, bay: 2.2, lit: .6 }));
  let s = LOW; s = roundCorner(s, 2, 3, 3);
  a.walls(s, (e, i) => { if (i === s.length - 1) return; shopfront(a, e, { low: lo, top: y0 - 1.4, bay: 2, lit: .7, o: -.3 }); fin(a.b, e, 0, e.len, a.up(y0 - 1.4), a.up(y0 + .9), -.3, .5, WHITE); fin(a.b, e, 0, e.len, a.up(G + 4), a.up(G + 4.8), -.3, .5, WHITE); });
  a.slab(s, y0 - .2, 0xb8b2a4); planter(a, [9992, 17662.8], [10010, 17666], y0 - .1, { w: 1.4 });
  a.mass(T, lo, TOP + 1.7, 0xd6d9d8); a.mass(LOW, lo, y0 - .2, 0xb9c5c8);
  return { h: TOP + 1.7 - G };
}
