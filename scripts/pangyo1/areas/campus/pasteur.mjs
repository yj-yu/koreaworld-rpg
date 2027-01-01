// Institut Pasteur Korea, Daewangpangyo-ro 712beon-gil 16, finished 2009. After the photographs of the firm that managed its construction (junglim.com), looked at only:
// a long laboratory block in grey metal panels, four storeys of green glass behind thin ledges, brown louvres at the west end and along the top, big round columns under its
// west end, a glass entrance hall, and a round glass block in front of it, lower down the slope. Mapped outline (OpenStreetMap, ODbL).
// Levels, storey heights, the walls at the back and which side faces which way are estimates. The sign is left out.
import { offset, fin, GLASS, GLOW } from '../../site.mjs';
import { columns } from '../../../lib/district/facades.mjs';
import { roof } from '../../../lib/district/offices.mjs';
import { strips } from './parts.mjs';

const GREY = 0x9ba0a7, LEDGE = 0x90969c, TEAL = 0x4a7878, LOUVRE = 0x4c423c, STONE = 0xa39f95;
const T = [[11017, 17709], [11017, 17731], [11100.8, 17731], [11100.8, 17709.4]], HALL = [[11063, 17731], [11063.2, 17745.2], [11081.6, 17745.4], [11081, 17731]];
const ROUND = [[11081.6, 17745.4], [11092.2, 17745.6], [11097.4, 17746.8], [11095.8, 17761.9], [11094.5, 17766], [11091, 17770.2], [11085.7, 17772.6], [11077.1, 17772.2], [11047.8, 17763.8], [11041.7, 17761.7], [11050.2, 17746.8], [11052.4, 17744.9]];
export const lot = offset([[11014, 17706], [11014, 17734], [11049, 17741], [11039, 17763], [11078, 17774], [11088, 17774], [11096, 17768], [11099, 17752], [11106, 17735], [11110, 17719], [11104, 17706]], 1);
export function build(a) {
  const G = 65, H = 4.3, B = G + 4.6, L = B + 4.4, ATTIC = L + 4 * H, TOP = ATTIC + 4, lo = a.groundSpan(T)[0] - 2;
  const base = [[11027, 17710.5], [11027, 17729.5], [11100, 17729.5], [11100, 17710.5]];
  // Stone street storey, a glazed storey set back over it, and the body on top, reaching out to the west.
  a.walls(offset(base, .8), e => { e.quad(a.b, 0, e.len, a.up(lo), a.up(B), 0, STONE); for (let y = G + .8; y < B; y += .8) e.quad(a.d, 0, e.len, a.up(y), a.up(y) + .03, .01, 0x98958c); for (let s = 8; s < e.len - 8; s += 14) e.quad(a.b, s, s + 6, a.up(G + 2.2), a.up(G + 3.2), .03, 0x5c5a56); });
  a.slab(offset(base, .8), B, 0xa5a29a); a.walls(base, e => { e.quad(a.b, 0, e.len, a.up(B), a.up(L), 0, TEAL, GLASS); const n = Math.round(e.len / 3.2); for (let c = 0; c <= n; c++) e.quad(a.b, Math.max(0, c * e.len / n - .06), Math.min(e.len, c * e.len / n + .06), a.up(B), a.up(L), .05, 0x7a8286); });
  a.slab(T, L, LEDGE, { down: true }); columns(a, [[11020, 17712.5], [11020, 17720], [11020, 17727.5]], lo, L, 1.1, 0xb4b8bd);
  a.walls(T, (e, i) => {
    const south = i === 1, y = v => a.up(v);
    if (i === 0 || i === 2) { // ends: grey frame, louvres, a column of deep openings on the street side
      e.quad(a.b, 0, e.len, y(L), y(TOP), 0, GREY); e.quad(a.b, 1.6, e.len - 7, y(L + 1.2), y(TOP - 2.4), .05, LOUVRE); for (let v = L + 1.7; v < TOP - 2.5; v += .9) e.quad(a.b, 1.6, e.len - 7, y(v), y(v) + .12, .08, 0x2f2925);
      for (let f = 0; f < 5; f++) e.quad(a.b, e.len - 5.4, e.len - 2.2, y(L + 1.2 + f * H * .92), y(L + 4.3 + f * H * .92), .05, 0x3c4347);
      return;
    }
    const w0 = south ? 10.5 : 4, w1 = south ? 8 : 4, s2 = e.len - 3; // slanted grey panel at the west end
    const p = (s, v, o) => e.p(south ? s : e.len - s, y(v), o), n = e.p(0, 0, 1).map((c, k) => c - e.p(0, 0, 0)[k]);
    a.b.pushQuad(0, p(0, L, .5), p(0, TOP, .5), p(w1, TOP - 1.8, .5), p(w0, L, .5), GREY, n); a.b.pushQuad(0, p(0, TOP, .5), p(e.len, TOP, .5), p(e.len, TOP - 1.8, .5), p(w1, TOP - 1.8, .5), GREY, n); a.b.pushQuad(0, p(s2, L, .5), p(s2, TOP - 1.8, .5), p(e.len, TOP - 1.8, .5), p(e.len, L, .5), GREY, n);
    a.b.pushQuad(0, p(w0, L, .5), p(w1, TOP - 1.8, .5), p(w1, TOP - 1.8, -1), p(w0, L, -1), LEDGE, p(1, L, 0).map((c, k) => c - p(0, L, 0)[k]));
    e.quad(a.b, 0, e.len, y(TOP - .1), y(TOP), .5, GREY); a.b.pushQuad(0, e.p(0, y(TOP), 0), e.p(0, y(TOP), .5), e.p(e.len, y(TOP), .5), e.p(e.len, y(TOP), 0), GREY, [0, 1, 0]);
    const bar = (s, t, u, v, o, hex, bucket = 0) => e.quad(a.b, south ? s : e.len - t, south ? t : e.len - s, y(u), y(v), o, hex, bucket);
    bar(0, e.len, L, L + 1.3, .5, GREY); bar(7, 16, L + 1.2, ATTIC, -.6, LOUVRE); bar(15, e.len, L + 1.2, ATTIC, 0, TEAL, GLASS); bar(7, e.len, ATTIC, TOP - 1.7, .1, LOUVRE);
    for (let v = L + 2; v < ATTIC; v += .85) bar(7, 15, v, v + .1, -.55, 0x2f2925); for (let v = ATTIC + .4; v < TOP - 1.8; v += .55) bar(7, e.len, v, v + .1, .13, 0x2f2925);
    for (let f = 1; f <= 4; f++) { const v = L + f * H; fin(a.b, e, south ? w1 : 3, south ? s2 : e.len - w1, y(v) - .22, y(v) + .12, 0, 1.1, 0xc3c7ca); }
    for (let c = 0, k = Math.round((e.len - 15) / 3.4), w = (e.len - 15) / k; c < k; c++) { const s = 15 + c * w; bar(s - .1, s + .1, L + 1.3, ATTIC, .35, 0xa9b0b4); for (let f = 0; f < 4; f++) { if (a.rnd() < .18) bar(s + .15, s + w - .15, L + f * H + 1.4, L + f * H + 3.7, .02, 0x566a73, GLOW); e.quad(a.d, s, s + w, y(L + f * H + 1.5), y(L + f * H + 1.56), .04, 0x7f9698); } }
    if (south) for (let s = 55; s < 58.5; s += 3.2) for (let f = 0; f < 4; f++) bar(s, s + 1.2, L + f * H + .3, L + (f + 1) * H - .3, .4, 0xd0d3d6); // grey panels in the middle of the glass
  });
  roof(a, offset(T, -.05), TOP - .1, { hex: GREY, h: 1, core: [[11040, 17715], [11040, 17725], [11080, 17725], [11080, 17715]], coreH: 2.6, coreHex: 0x8f9498 });
  // Glass entrance hall with a slanted lattice.
  a.walls(HALL, (e, i) => { if (i === 3) return; e.quad(a.b, 0, e.len, a.up(lo - 6), a.up(G + 6.6), 0, 0x5d8284, GLASS); fin(a.b, e, 0, e.len, a.up(G + 6.2), a.up(G + 6.7), 0, .25, LEDGE); for (let v = G + 1.3; v < G + 6; v += 1.6) e.quad(a.b, 0, e.len, a.up(v), a.up(v) + .06, .04, 0x8f999c); for (let s = 0; s < e.len - 2; s += 2.6) e.quad(a.b, s, s + .07, a.up(G - 4), a.up(G + 6.2), .05, 0x8f999c); });
  a.slab(HALL, G + 6.6, 0x8b979a);
  // Round block: three storeys of green glass between grey bands.
  strips(a, ROUND, { G: 56.6, lobby: 4.6, floors: 2, h: 4.4, band: 1.25, out: .7, wall: 0x9ea4a9, glass: TEAL, fins: 4.4, finHex: 0xa3aaae, core: [[11062, 17752], [11060, 17758], [11080, 17762], [11082, 17753]], box: 0x86a0a0 });
  a.mass(T, lo, TOP + 1, 0x9da3a8); a.mass(HALL, lo - 6, G + 6.6, 0x7b9494);
  return { h: TOP + 1 - a.groundSpan(T)[1] };
}
