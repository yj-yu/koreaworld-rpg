// Ulsan Airport terminal. Read off an aerial view (viewed only): flat green roofs in steps, the
// taller north block with an eight sided tower, the raised south-west block, parapets, plant yards,
// the kerb canopy with two porches on the east and the boarding bridges on the apron side. Outline
// from OpenStreetMap (ODbL). Estimated: heights, glazing, wall panels, colours below the roof.
import { slab, walls, edge, tube, ribbon, ringWall, prism, grow, roof, panels, curtain, punched, plant, shade, GLASS, GLOW } from '../r7-a8/blocks.mjs';

const WHITE = 0xd4d4ce, PANEL = 0xc4c6c4, GREEN = 0x3c8c6c, GREEN2 = 0x4a9778, GL = 0x4d7084, STONE = 0xa39f95, DARK = 0x4c565c;
// The mapped outline is turned 2.3 degrees. e = east from the middle axis, n = south.
const c = Math.cos(.0402), q = Math.sin(.0402), at = (e, n) => [e * c + n * q, -e * q + n * c];
const box = (e0, e1, n0, n1) => [at(e0, n0), at(e1, n0), at(e1, n1), at(e0, n1)];
export const MAIN = [at(-23.6, -38.6), at(17.5, -38.6), at(17.5, -32), at(20.2, -32), at(20.2, 37.4), at(-19, 38.4), at(-19, 31), at(-23.6, 31)];
export const NORTH = box(-23.6, 10.4, -38.6, -18), SW = [at(-23.6, 17.2), at(.8, 17.2), at(.8, 36.6), at(-19, 37.4), at(-19, 31), at(-23.6, 31)];
export const HM = 13.2, HN = 16.4, HS = 19.2, TOWER = 25, OCT = [-7.6, -33];

export function airport(L) {
  const { b, d } = L, F = at, P = (e, y, n) => { const [x, z] = at(e, n); return [x, y, z]; };
  ringWall(b, grow(MAIN, .3), -3, .25, STONE); slab(b, box(20, 30.5, -36, 36), .16, 0xa9a59b); ringWall(b, box(20, 30.5, -36, 36), -2, .16, STONE);
  walls(MAIN, (e, i) => {
    if (i === 3) { // kerb front
      curtain(L, e, .25, HM, { floors: 3, bay: 5, band: 1.1, pier: .7, out: .45, hex: WHITE, glass: GL, lit: .16, fine: 3 });
      e.quad(b, 1, e.len - 1, .4, 3.7, .05, 0xaeb0a4, GLOW);
      for (const s of [8, 24, 40, 56]) for (let k = 0; k < 4; k++) { const a = s + k * 1.5; e.bar(d, a - .05, a + .05, .25, 2.9, .06, .2, DARK); e.quad(b, a + .06, a + 1.44, .3, 2.8, .12, GL, GLASS); }
    } else if (i === 7 || i === 6) curtain(L, e, .25, HM, { floors: 3, bay: 5, band: 1.4, pier: .6, out: .35, hex: PANEL, glass: GL, lit: .1 });
    else punched(L, e, .25, HM, [[1.6, 3.5], [5.8, 7.7], [9.9, 11.8]], { hex: PANEL, bay: 4.4, win: 2.5, glass: GL });
  });
  roof(L, MAIN, HM, { h: 1.1, cap: WHITE, hex: GREEN });
  // Raised blocks: white walls with a window strip, green roofs behind the parapet.
  for (const [R, h, cut] of [[NORTH, HN, 1], [SW, HS, 0]]) { walls(R, (e, i) => { const y0 = HM; panels(L, e, y0, h, { hex: WHITE, w: 5, h: 3.2, foot: false }); if (h - y0 > 4 || i === 1 || i === 2) { e.quad(b, 1.2, e.len - 1.2, h - 2.4, h - 1, .04, GL, GLASS); for (let s = 1.2; s < e.len - 1; s += 2.4) e.bar(d, s, s + .08, h - 2.4, h - 1, .02, .1, 0xaeb5b8); } }); roof(L, R, h, { h: 1, cap: WHITE, hex: cut ? GREEN2 : GREEN }); }
  prism(b, box(-6.2, -5.4, -38, -18.4), HN, HN + .9, WHITE);
  // Eight sided tower: stem, glazed cab under a broad ring roof with a green centre.
  const oct = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * Math.PI / 4; return at(OCT[0] + Math.cos(a) * r, OCT[1] + Math.sin(a) * r); });
  ringWall(b, oct(5.2), HN, 20.4, PANEL); walls(oct(6), e => { e.quad(b, 0, e.len, 20.4, 21.4, 0, WHITE); e.quad(b, 0, e.len, 21.4, 23.7, -.1, GL, GLASS); e.bar(b, 0, .16, 21.4, 23.7, -.1, .05, WHITE); for (const t of [.33, .67]) e.bar(d, e.len * t - .03, e.len * t + .03, 21.4, 23.7, -.1, 0, 0xaeb5b8); });
  slab(b, oct(6), 20.4, WHITE, { down: true }); ringWall(b, oct(7.3), 23.7, 24.5, 0xc8c4b6); slab(b, oct(7.3), 23.7, 0xb5b2a8, { down: true }); slab(b, oct(7.3), 24.5, 0xc2bca8, { holes: [oct(3.6)] }); ringWall(b, oct(3.6), 24, 24.5, 0xb5b2a8); slab(b, oct(3.6), 24.1, GREEN);
  for (const [x, z, h] of [[-9, -34, 4.2], [-6, -32, 3]]) tube(b, [P(x, 24.1, z), P(x, 24.1 + h, z)], .06, 0xb9bfc1, { sides: 4 }); for (let i = 0; i < 8; i++) { const r = oct(7), a = r[i], e = r[(i + 1) % 8]; for (const y of [25, 25.5]) ribbon(d, [[a[0], y, a[1]], [e[0], y, e[1]]], .04, 0x9aa3a6); ribbon(d, [[a[0], 24.5, a[1]], [a[0], 25.5, a[1]]], .05, 0x9aa3a6, { across: [1, 0, 0] }); }
  // Plant yards and stair heads on the big roof, the pale unit strip beside the north block.
  prism(b, box(11, 14.6, -31.5, -19), HM, HM + .7, WHITE); for (let k = 0; k < 6; k++) plant(L, F, 12.8, -30 + k * 2.1, 1.6, 1.4, HM + .6, 1.5);
  for (const [e, n, w, l, h] of [[-18.5, -6, 5.6, 12.5, 2], [14, -9, 5, 13, 1.8], [-9, 31, 5, 4, 1.7]]) { const y = e < -8 && n > 20 ? HS : HM; for (let k = 0; k < Math.round(l / 2.6); k++) for (const u of [-1, 1]) plant(L, F, e + u * w / 4, n - l / 2 + 1.3 + k * 2.6, 2.1, 2, y, h - (k % 2) * .4, 0x7e8a88); }
  for (const [e0, e1, n0, n1, h] of [[6.5, 13.6, -38, -32.6, 5], [14.2, 19.8, -31.6, -27, 4.4]]) { const r = box(e0, e1, n0, n1), m = at((e0 + e1) / 2, (n0 + n1) / 2); prism(b, r, HM, HM + h - 2, WHITE, { top: null }); walls(r, e => b.pushTri(0, e.p(0, HM + h - 2), e.p(e.len, HM + h - 2), [m[0], HM + h, m[1]], 0x5c6a6c)); }
  // Kerb side: long canopy on posts and two porches with green tops.
  { const r = box(20.4, 27.4, -21, 14); prism(b, r, 4.6, 5.1, 0x8f8878, { under: true }); for (let n = -20; n < 14; n += 1.4) ribbon(d, [P(20.6, 5.13, n), P(27.2, 5.13, n)], .12, 0x6f695d, { across: [0, 0, 1] }); for (let n = -19; n <= 13; n += 5.3) { tube(b, [P(26.4, .1, n), P(26.4, 4.6, n)], .2, 0xc3c7c7, { sides: 8 }); b.pushQuad(GLOW, P(23, 4.58, n + 2.2), P(24.6, 4.58, n + 2.2), P(24.6, 4.58, n + 2.5), P(23, 4.58, n + 2.5), 0xe6e0cc, [0, -1, 0]); } }
  for (const [n0, n1] of [[-33.4, -21], [14, 26.6]]) { const r = box(20.2, 26.8, n0, n1); walls(r, (e, i) => { if (i === 3) return; curtain(L, e, .16, 5.6, { floors: 1, bay: 3, band: .8, pier: .5, hex: WHITE, glass: GL, lit: .5 }); }); roof(L, r, 5.6, { h: .7, cap: WHITE, hex: GREEN2 }); plant(L, F, 24.8, n0 + 3, 1.8, 1.8, 5.6, 1.3); }
  // Boarding bridges: a fixed gallery, a lower tunnel toward the apron and its wheel frame.
  for (const n of [-25.5, 24.5]) { const e0 = -23.6, e1 = -34, e2 = -47, w = 1.6, y = 4.6;
    prism(b, box(e1, e0, n - w, n + w), y, y + 3, WHITE, { under: true }); for (const s of [-1, 1]) { b.pushQuad(GLASS, P(e0 - .6, y + 1, n + s * (w + .03)), P(e1 + .6, y + 1, n + s * (w + .03)), P(e1 + .6, y + 2.4, n + s * (w + .03)), P(e0 - .6, y + 2.4, n + s * (w + .03)), GL); for (let e = e1 + .6; e < e0; e += 2.4) ribbon(d, [P(e, y + 1, n + s * (w + .05)), P(e, y + 2.4, n + s * (w + .05))], .1, WHITE, { across: [1, 0, 0] }); }
    const Q = (e, h, v) => P(e, h - (e1 - e) * .06, v); for (const [a, k, h] of [[.0, 1, y + 2.7], [0, -1, y + .2]]) b.pushQuad(0, Q(e1, h, n - 1.3), Q(e2, h, n - 1.3), Q(e2, h, n + 1.3), Q(e1, h, n + 1.3), 0xc9cbc9, [a, k, 0]); for (const s of [-1.3, 1.3]) b.pushQuad(0, Q(e1, y + .2, n + s), Q(e1, y + 2.7, n + s), Q(e2, y + 2.7, n + s), Q(e2, y + .2, n + s), 0xb7bcbd); b.pushQuad(0, Q(e2, y + .2, n - 1.3), Q(e2, y + 2.7, n - 1.3), Q(e2, y + 2.7, n + 1.3), Q(e2, y + .2, n + 1.3), DARK);
    for (const s of [-1.1, 1.1]) { tube(b, [P(-43, 0, n + s), P(-43, y - .5, n + s)], .16, 0xa7a08a, { sides: 6 }); tube(b, [P(-43.4, .5, n + s * 1.1), P(-42.6, .5, n + s * 1.1)], .5, 0x33373a, { sides: 8 }); } for (const e of [-33, -27]) tube(b, [P(e, -1, n), P(e, y, n)], .35, 0xb5b7b4, { sides: 8 }); }
  // Lamps along the kerb.
  for (const n of [-30, -8, 14, 32]) { tube(b, [P(29.8, 0, n), P(29.8, 7, n), P(28.4, 7.4, n)], .08, 0x8f989c, { sides: 5 }); b.pushQuad(GLOW, P(28.1, 7.32, n - .15), P(28.9, 7.32, n - .15), P(28.9, 7.32, n + .15), P(28.1, 7.32, n + .15), 0xfff0cf, [0, -1, 0]); }
}
