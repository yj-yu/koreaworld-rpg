// Woorim W-City (block SA-1, "Tepia") and the Mando Global R&D Center north of it: pale glass slabs on tall columns over a low podium with a deck on top.
// Mando (Junglim Architecture, 2012: nine storeys, three below, 56,690 m2, built-up area 5,172 m2) follows the architect's photographs, looked at only: orange panels below,
// two slabs of glass with white frames and pale bands along the top and the bottom, a glass hall between them.
// W-City (same architect, 2012: nine storeys, three below, 123,379 m2) follows the architect's renderings. No photograph of its finished walls was found, so they may differ.
// Outlines and mapped heights: OpenStreetMap, ODbL. Storey heights, openings and deck level are estimates.
import { offset, along, edge, fin, GLASS, GLOW } from '../../site.mjs';
import { shopfront, columns, rail, planter } from '../../../lib/district/facades.mjs';
import { punched, roof } from '../../../lib/district/offices.mjs';

const POD = 12.9, FOOT = 15.1, H = 4.3, WOOD = 0x8f7150;
/** Smooth pale glass with thin white joints and here and there a cloudier pane. */
function veil(a, e, y0, floors, notch, pale) {
  const hi = y0 + floors * H, n = Math.max(1, Math.round(e.len / 2.9)), w = e.len / n;
  e.quad(a.b, 0, e.len, y0, hi, 0, 0x7f9cab, GLASS); fin(a.b, e, 0, e.len, y0 - .35, y0 + .25, 0, .12, 0xdfe5e7); fin(a.b, e, 0, e.len, hi - .3, hi + .1, 0, .12, 0xdfe5e7);
  for (let f = 1; f < floors; f++) e.quad(a.b, 0, e.len, y0 + f * H - .06, y0 + f * H + .06, .05, 0xd3dde1);
  for (let c = 0; c <= n; c++) { e.quad(a.b, Math.max(0, c * w - .05), Math.min(e.len, c * w + .05), y0, hi, .06, 0xd9e2e5); if (c < n) e.quad(a.d, (c + .5) * w - .03, (c + .5) * w + .03, y0, hi, .06, 0xc7d3d8); }
  if (pale) for (const [l, u] of [[y0 + .25, y0 + 2.6], [hi - 2.4, hi - .3]]) e.quad(a.b, 0, e.len, l, u, .04, 0xdbe3e6);
  for (let f = pale ? 1 : 0; f < floors - (pale ? 1 : 0); f++) for (let c = 0; c < n; c++) { const r = a.rnd(); if (r < .1) e.quad(a.b, c * w + .06, (c + 1) * w - .06, y0 + f * H + .1, y0 + (f + 1) * H - .1, .03, 0xa9bec8, GLASS); else if (r < .19) e.quad(a.b, c * w + .06, (c + 1) * w - .06, y0 + f * H + .9, y0 + (f + 1) * H - .2, .03, 0x566a73, GLOW); }
  if (notch && e.len > 14) { // tall slot of deep colour near one end
    const s = notch.at * e.len, l = y0 + H * notch.from;
    e.quad(a.b, s, s + notch.w, l, hi - .3, .08, notch.hex, GLASS); for (const v of [s, s + notch.w]) fin(a.b, e, v - .12, v + .12, l, hi, 0, .3, 0xe6ebec); for (let f = Math.ceil(notch.from) + 1; f < floors; f++) fin(a.b, e, s, s + notch.w, y0 + f * H - .15, y0 + f * H + .15, 0, .22, 0xdfe5e7);
  }
}
function slabBlock(a, ring, G, floors, parts, notches, pale) {
  const top = G + FOOT + floors * H; a.walls(ring, (e, i) => { if (e.len < 1) return; veil(a, e, a.up(G + FOOT), floors, notches[i], pale); });
  a.slab(ring, G + FOOT, 0xa9aeb0, { down: true }); roof(a, ring, top, { hex: 0xdfe5e7, floor: pale ? 0x8b9070 : 0x8a6f55, h: 1.1 });
  // Garden and timber roofs as in aerial photographs, a pale strip of lift houses in the middle.
  const post = offset(ring, -3.2); post.forEach((p, i) => { const q = post[(i + 1) % post.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 22)); columns(a, Array.from({ length: n }, (_, k) => along(p, q, k / n)), G - 2, G + FOOT, .45, 0xc9cbc9); });
  for (const p of parts) a.mass(p, G + FOOT, top + 1.1, 0xa3b7c1, { open: true });
  for (const p of parts) { const [s, t, u, v] = p, m = (i, j) => [s, t, u, v].reduce((c, q, k) => { const w = [(1 - i) * (1 - j), (1 - i) * j, i * j, i * (1 - j)][k]; return [c[0] + q[0] * w, c[1] + q[1] * w]; }, [0, 0]), box = [m(.3, .32), m(.3, .68), m(.72, .68), m(.72, .32)]; a.walls(box, e => e.quad(a.b, 0, e.len, a.up(top), a.up(top + 2.6), 0, 0xbfc2bd)); a.slab(box, top + 2.6, 0xd2d2c8); a.cap(box, top, top + 2.6); }
  return top + 1.1 - a.groundSpan(ring)[1];
}
/** Brown podium: glass on the street, two storeys of tall windows, a timber deck with planters. */
function podium(a, ring, G, parts, beds, { wall = WOOD, joint = 0x6f573d, bay = 3.8, edgeHex = 0xb08d62 } = {}) {
  const lo = a.groundSpan(ring)[0] - 2, y = G + 4.5;
  a.walls(ring, e => { if (e.len < 4) return e.quad(a.b, 0, e.len, a.up(lo), a.up(G + POD), 0, wall); shopfront(a, e, { low: lo, top: y, bay: 3.4, lit: .6, wall: joint, frame: 0x3c342b }); punched(a, e, { y0: y, floors: 2, h: (POD - 4.5) / 2, bay, win: .42, tall: .72, wall, glass: 0x3a4a50, joint }); fin(a.b, e, 0, e.len, a.up(G + POD) - .35, a.up(G + POD) + .15, 0, .3, edgeHex); rail(a, [e.p(.2, a.up(G + POD), -.3), e.p(e.len - .2, a.up(G + POD), -.3)], { gap: 5 }); });
  a.slab(ring, G + POD, 0xb0926b); for (const p of parts) a.mass(p, lo, G + POD, 0x8b7356);
  for (const [p, q] of beds) planter(a, p, q, G + POD, { w: 1.6 });
}
/** Dark louvred core between two slabs. */
function core(a, ring, G, top) { a.walls(ring, e => { e.quad(a.b, 0, e.len, a.up(G + POD), a.up(G + top), 0, 0x59646b); for (let y = G + POD + 1; y < G + top; y += 2.15) e.quad(a.b, 0, e.len, a.up(y), a.up(y) + .3, .05, 0x8a959a); }); a.slab(ring, G + top, 0x8f9696); a.cap(ring, G + POD, G + top); }

const BLUE = { at: .72, w: 3, from: 1, hex: 0x4a6791 }, GREEN = { at: .1, w: 5, from: 2, hex: 0x7c9a78 };
const west = [[10719.5, 18025.6], [10704.9, 18046.2], [10704.3, 18052.7], [10744.8, 18094.8], [10778.5, 18080], [10766.6, 18066.3], [10777.9, 18050.6], [10795.7, 18063.5], [10810.5, 18043.3], [10742.3, 17994], [10727.7, 18014.3], [10733.1, 18018.2], [10724.8, 18029.4]];
const north = [[10800.8, 17925.2], [10783.8, 17943.9], [10801, 17959.6], [10791.9, 17972.5], [10773.9, 17959.6], [10759.3, 17980], [10820.7, 18024.3], [10835.3, 18003.6], [10825.6, 17996.7], [10834.7, 17983.8], [10846.7, 17990.6], [10859.3, 17968.4], [10831, 17952.6]];
const quads = { t1a: [[10800.8, 17925.2], [10783.8, 17943.9], [10815.8, 17973.3], [10831, 17952.6]], t1b: [[10831, 17952.6], [10815.8, 17973.3], [10854.8, 17995.1], [10867.5, 17973]], t2: [[10773.9, 17959.6], [10759.3, 17980], [10828.3, 18029.8], [10843.1, 18009.2]], t3: [[10742.3, 17994], [10727.7, 18014.3], [10799.8, 18066.4], [10814.5, 18046.2]], t4a: [[10719.5, 18025.6], [10704.9, 18046.2], [10740, 18070.3], [10753.5, 18051]], t4b: [[10753.5, 18051], [10740, 18070.3], [10754.9, 18090.8], [10773.9, 18074.7]] };
export const wcity = { lot: offset([[10719.5, 18025.6], [10704, 18049], [10744.8, 18094.8], [10778.5, 18080], [10768.5, 18066.3], [10779, 18052], [10799.8, 18066.4], [10814.5, 18046.2], [10742.3, 17994]], 2.5), build(a) {
  const G = 47.7;
  podium(a, west, G, [[[10719.5, 18025.6], [10704.3, 18049], [10744.8, 18094.8], [10778.5, 18080], [10753.5, 18051]], [[10724.8, 18029.4], [10766.6, 18066.3], [10777.9, 18050.6], [10733.1, 18018.2]], [[10742.3, 17994], [10727.7, 18014.3], [10795.7, 18063.5], [10810.5, 18043.3]]], [[[10760, 18086], [10773, 18080]], [[10713, 18057], [10728, 18073]]]);
  core(a, [[10755.1, 18034.1], [10746.8, 18045], [10754.4, 18052.1], [10763.5, 18040.2]], G, 34);
  const T4 = [[10719.5, 18025.6], [10704.9, 18046.2], [10740, 18070.3], [10754.9, 18090.8], [10773.9, 18074.7], [10753.5, 18051]];
  slabBlock(a, T4, G, 5, [quads.t4a, quads.t4b], { 1: { ...GREEN, at: .55 }, 3: BLUE });
  return { h: slabBlock(a, quads.t3, G, 7, [quads.t3], { 0: GREEN, 1: { ...GREEN, at: .7 }, 2: BLUE, 3: { ...GREEN, at: .2 } }) };
} };
export const mando = { lot: offset([[10800.8, 17925.2], [10783.8, 17943.9], [10795, 17957], [10788, 17969], [10773.9, 17959.6], [10759.3, 17980], [10828.3, 18029.8], [10843.1, 18009.2], [10833, 17999], [10838, 17986], [10854.8, 17995.1], [10867.5, 17973], [10831, 17952.6]], 2.5), build(a) {
  const G = 47.4;
  podium(a, north, G, [[[10800.8, 17925.2], [10783.8, 17943.9], [10815.8, 17973.3], [10831, 17952.6]], [[10831, 17952.6], [10815.8, 17973.3], [10846.7, 17990.6], [10859.3, 17968.4]], [[10773.9, 17959.6], [10759.3, 17980], [10820.7, 18024.3], [10835.3, 18003.6]], [[10801, 17959.6], [10791.9, 17972.5], [10825.6, 17996.7], [10834.7, 17983.8]]], [], { wall: 0xd58a45, joint: 0xb06f34, bay: 5.6, edgeHex: 0xd9d6cd });
  const hall = [[10801, 17959.6], [10791.9, 17972.5], [10825.6, 17996.7], [10834.7, 17983.8], [10815.8, 17973.3]]; // roof light of the hall
  a.cap(hall, G + POD, G + POD + 1.6);
  a.walls(hall, e => { e.quad(a.b, 0, e.len, a.up(G + POD), a.up(G + POD) + 1.6, 0, 0x6d8894, GLASS); }); a.slab(hall, G + POD + 1.6, 0x93a7ae); for (let i = 1; i < 9; i++) { const e = edge(a.at(along(hall[1], hall[2], i / 9)), a.at(along(hall[0], [10832, 17982], i / 9))); a.b.pushQuad(0, e.p(0, a.up(G + POD) + 1.64, -.12), e.p(0, a.up(G + POD) + 1.64, .12), e.p(e.len, a.up(G + POD) + 1.64, .12), e.p(e.len, a.up(G + POD) + 1.64, -.12), 0xd4d9da, [0, 1, 0]); }
  slabBlock(a, [[10800.8, 17925.2], [10783.8, 17943.9], [10815.8, 17973.3], [10854.8, 17995.1], [10867.5, 17973], [10831, 17952.6]], G, 7, [quads.t1a, quads.t1b], {}, true);
  return { h: slabBlock(a, quads.t2, G, 7, [quads.t2], {}, true) };
} };
