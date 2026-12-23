// Gimcheon (Gumi) station: a tall white hall whose roof rolls down over the city front, lower ribbed wings on both
// sides, a lower part toward the viaduct, a low flat block in the east, twin walkway canopies on the forecourt.
// Frame: x along the front (east-south-east), -z the city front. Outlines and roof forms read on an aerial view;
// heights, glazing and doors are estimated.
import { createLeveled, addBox, addStrut, ribbon, edge, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts } from './hanok.mjs';
import { write, textWidth } from './letters.mjs';

export const F = { x: 4.8, z: -.8, ry: -.3571 };
const W = 0xd5d6d3, SEAM = 0xb4b8b8, GREY = 0x9ca2a4, DARK = 0x565d62, GL = 0x55707c, GL2 = 0x64828e, LIT = 0x8a9ca0, STONE = 0x9b978d, TAN = 0xc9c3ae, WALL = 0xb9bdbb;
// Hall roof from the front eave over the crown to the back.
const PROF = [[-26.4, 10.2], [-26, 12.2], [-24.8, 14.1], [-22.6, 15.8], [-19.4, 17.2], [-15, 18.2], [-9, 18.7], [0, 18.5], [11, 17.6], [22.6, 16.4]];
const M0 = -24.6, M1 = 5.1, ZF = -23.4, ZB = 22.4;
const roofY = z => { for (let i = 0; i + 1 < PROF.length; i++) { const [a, u] = PROF[i], [c, v] = PROF[i + 1]; if (z <= c) return u + (v - u) * Math.max(0, z - a) / (c - a); } return PROF.at(-1)[1]; };
export const TOP = 18.7;

export function station() {
  const L = createLeveled({ matte: { rough: .5, metal: .12 }, glass: { rough: .15, metal: .4 }, emissive: [1, .86, .62], seed: 31 });
  place(L, F, L => {
    const { b, d } = L, rng = mulberry32(5), N = PROF.length, T = 1;
    const out = (p, q, n) => { const e = edge(p, q, 1), a = e.p(0, 0), c = e.p(0, 0, 1); return (c[0] - a[0]) * n[0] + (c[2] - a[2]) * n[1] > 0 ? e : edge(p, q, -1); };
    // Hall roof: skin, lining, side fascias, panel seams.
    const x0 = M0 - .8, x1 = M1 + .8;
    for (let i = 0; i + 1 < N; i++) { const [p, q] = [PROF[i], PROF[i + 1]], n = [0, q[0] - p[0], -(q[1] - p[1])], t = i < 2 ? .4 : T;
      for (let k = 0; k < 2; k++) b.pushQuad(0, [x0 + (x1 - x0) * k / 2, p[1], p[0]], [x0 + (x1 - x0) * (k + 1) / 2, p[1], p[0]], [x0 + (x1 - x0) * (k + 1) / 2, q[1], q[0]], [x0 + (x1 - x0) * k / 2, q[1], q[0]], (i + k) % 2 ? 0xdcddda : 0xd7d8d5, n);
      if (i < 6) b.pushQuad(0, [x0, p[1] - t, p[0] + .5], [x1, p[1] - t, p[0] + .5], [x1, q[1] - T, q[0] + .5], [x0, q[1] - T, q[0] + .5], 0xc3c4c0, n.map(v => -v));
      for (const [x, k] of [[x0, -1], [x1, 1]]) b.pushQuad(0, [x, p[1] - t, p[0] + .3], [x, p[1], p[0]], [x, q[1], q[0]], [x, q[1] - T, q[0] + .3], 0xcfd1ce, [k, 0, 0]);
      for (let k = 1; k < 14; k++) { const x = x0 + (x1 - x0) * k / 14; d.pushQuad(0, [x - .05, p[1] + .04, p[0]], [x + .05, p[1] + .04, p[0]], [x + .05, q[1] + .04, q[0]], [x - .05, q[1] + .04, q[0]], SEAM, n); } }
    b.pushQuad(0, [x0, 9.8, -26.4], [x1, 9.8, -26.4], [x1, 10.2, -26.4], [x0, 10.2, -26.4], W, [0, 0, -1]);
    // Wall with two window bands and white mullions.
    const band = (g, top, k, { s0 = 0, s1 = g.len, hex = WALL, rows = [[1.2, 4.2], [6.6, 9.6]] } = {}) => { g.quad(b, s0, s1, -3, top, 0, hex); for (const [y0, y1] of rows) if (y1 < top - .4) { g.quad(b, s0 + 1, s1 - 1, y0, y1, .04, y0 > 5 ? GL2 : GL, GLASS); g.bar(d, s0 + 1, s1 - 1, y0 - .15, y0, 0, .16, W); for (let i = 1; i < k; i++) { const s = s0 + 1 + (s1 - s0 - 2) * i / k; g.quad(d, s - .06, s + .06, y0, y1, .08, W); } } };
    // City front of the hall: tall glass between white mullions.
    const e = out([M0, ZF], [M1, ZF], [0, -1]), n = 10, w = e.len / n, top = roofY(ZF) - T;
    for (let i = 0; i < n; i++) { const s0 = i * w, s1 = s0 + w, lo = rng() < .75, up = rng() < .3;
      e.quad(b, s0, s1, .35, 5.1, 0, lo ? LIT : GL, lo ? GLOW : GLASS); e.quad(b, s0, s1, 6, 11.4, 0, up ? LIT : i % 2 ? GL : GL2, up ? GLOW : GLASS); e.quad(b, s0, s1, 11.4, top, 0, i % 3 ? GL2 : GL, GLASS);
      e.bar(b, s0 - .13, s0 + .13, 0, top, 0, .24, W); for (const y of [2.6, 7.8, 9.6, 13.2]) e.quad(d, s0, s1, y - .05, y + .05, .06, SEAM); e.quad(d, s0 + w / 2 - .04, s0 + w / 2 + .04, .35, top, .05, SEAM); }
    e.bar(b, 0, e.len, -3, .35, 0, .3, STONE); e.bar(b, 0, e.len, 5.1, 6, -.1, .45, W); e.bar(b, 0, e.len, 11.2, 11.6, 0, .3, W);
    for (const x of [-21, -14.5, -5, 1.5]) { addStrut(b, [x, 0, ZF - 1.4], [x - 1.6, 11.6, -25.6], .22, W); addStrut(b, [x, 0, ZF - 1.4], [x + 1.6, 11.6, -25.6], .22, W); addBox(d, x - .5, x + .5, -.3, .35, ZF - 1.9, ZF - .9, STONE); }
    // Middle entrance, then the name on its board.
    { const x = (M0 + M1) / 2; addBox(b, x - 3.2, x + 3.2, 0, 3.4, ZF - 2.6, ZF, GL, GLASS); b.pushQuad(GLOW, [x - 1.5, .1, ZF - 2.64], [x + 1.5, .1, ZF - 2.64], [x + 1.5, 2.5, ZF - 2.64], [x - 1.5, 2.5, ZF - 2.64], LIT, [0, 0, -1]); for (const q of [-3.2, -1.5, 0, 1.5, 3.2]) addBox(d, x + q - .05, x + q + .05, 0, 3.4, ZF - 2.72, ZF - 2.6, W);
      const name = '김천구미역', size = 2.2, tw = textWidth(name, size); addBox(b, x - tw / 2 - 1, x + tw / 2 + 1, 6.1, 9.6, ZF - 1.35, ZF - .3, 0x28405c, 0, { bottom: true }); write(b, edge([M1, ZF - 1.4], [M0, ZF - 1.4], 1), name, { s: M1 - x - tw / 2, y: 6.75, size, hex: 0xf0ece0, w: .06, o: 0, bucket: GLOW }); }
    // Hall sides above the wings, back wall.
    for (const [x, k] of [[M0, -1], [M1, 1]]) for (let i = 2; i + 1 < N; i++) { const [p, q] = [PROF[i], PROF[i + 1]], a = Math.max(p[0], ZF), c = Math.min(q[0], ZB); if (c <= a) continue; const lo = c <= -16 ? -3 : 10; b.pushQuad(0, [x, lo, a], [x, lo, c], [x, roofY(c) - T + .1, c], [x, roofY(a) - T + .1, a], WALL, [k, 0, 0]); if (a > -16) b.pushQuad(GLASS, [x + k * .05, 12.6, a + .3], [x + k * .05, 12.6, c - .3], [x + k * .05, 14.6, c - .3], [x + k * .05, 14.6, a + .3], GL2, [k, 0, 0]); }
    out([M0, ZB], [M1, ZB], [0, 1]).quad(b, 0, M1 - M0, 9, roofY(ZB) - T + .1, 0, WALL);
    // Ribbed wing roofs: shallow fall away from the hall, cream panels, white edge toward the outside.
    for (const [a, c, k] of [[-45.5, M0, -1], [M1, 24.7, 1]]) { const hi = 11.6, lo = 10.4, o = k < 0 ? a : c, h = k < 0 ? c : a, y = x => hi + (lo - hi) * Math.abs(x - h) / Math.abs(o - h), zf = -16.6, zb = 22.2, n1 = 7;
      for (let i = 0; i < n1; i++) { const p = h + (o - h) * i / n1, q = h + (o - h) * (i + 1) / n1; b.pushQuad(0, [p, y(p), zf], [q, y(q), zf], [q, y(q), zb], [p, y(p), zb], i === n1 - 1 ? W : i % 2 ? TAN : 0xcfcab7, [k * .06, 1, 0]); if (i) for (const z of [0]) addBox(b, q - .12, q + .12, y(q) - .1, y(q) + .22, zf, zb, 0xbab4a0, 0, { bottom: true }); }
      for (let z = zf + 4.3; z < zb; z += 4.3) ribbon(d, [[h, hi + .04, z], [o, lo + .04, z]], .12, 0xb5af9b, { across: [0, 0, 1] });
      b.pushQuad(0, [o, lo - .8, zf], [o, lo - .8, zb], [o, lo, zb], [o, lo, zf], W, [k, 0, 0]); for (const [z, f] of [[zf, -1], [zb, 1]]) b.pushQuad(0, [h, hi - .9, z], [h, hi, z], [o, lo, z], [o, lo - .8, z], W, [0, 0, f]);
      const ox = o - k * .4, f = out([a, zf + .4], [c, zf + .4], [0, -1]), g = out([a, zb - .4], [c, zb - .4], [0, 1]), q = out([ox, zf + .4], [ox, zb - .4], [k, 0]);
      f.quad(b, 0, f.len, -3, hi - .5, 0, WALL); for (let i = 0; i < 6; i++) { const s0 = i * f.len / 6 + .2, s1 = (i + 1) * f.len / 6 - .2; for (const [y0, y1] of [[.4, 4.2], [5.2, 9.3]]) { const on = y0 < 1 && rng() < .5; f.quad(b, s0, s1, y0, y1, .05, on ? LIT : i % 2 ? GL : GL2, on ? GLOW : GLASS); f.quad(d, (s0 + s1) / 2 - .05, (s0 + s1) / 2 + .05, y0, y1, .1, W); f.quad(d, s0, s1, (y0 + y1) / 2 - .04, (y0 + y1) / 2 + .04, .1, W); } }
      band(g, lo - .3, 9); band(q, lo - .3, 16); }
    // White canopy before the west wing and the low annex beside it.
    addBox(b, -45.6, -25.4, 5, 5.7, -23.4, -16.4, W, 0, { bottom: true }); for (const x of [-44.6, -38.4, -32.2, -26.2]) addBox(b, x - .2, x + .2, -1.5, 5, -22.8, -22.4, GREY, 0, { top: false });
    const block = (x0, x1, z0, z1, h, top, k) => { const R = [[[x0, z0], [x1, z0], [0, -1]], [[x1, z0], [x1, z1], [1, 0]], [[x1, z1], [x0, z1], [0, 1]], [[x0, z1], [x0, z0], [-1, 0]]]; R.forEach(([p, q, o]) => { const g = out(p, q, o); band(g, h, Math.round(g.len / k)); }); addBox(b, x0 - .3, x1 + .3, h - .4, h + .4, z0 - .3, z1 + .3, W, 0); b.pushQuad(0, [x0 + .3, h + .43, z0 + .3], [x1 - .3, h + .43, z0 + .3], [x1 - .3, h + .43, z1 - .3], [x0 + .3, h + .43, z1 - .3], top, [0, 1, 0]); };
    block(-57, -45.1, 4.5, 21, 5.2, 0xd7d8d5, 2.4); block(30.2, 48.8, -25.4, 21.6, 5.4, 0x97928a, 3);
    // Lower part toward the platforms, with a cream strip on its roof.
    block(-24.2, 1.4, 22, 41.2, 11.4, 0xdadbd8, 2.4); b.pushQuad(0, [-16, 11.87, 23.4], [-7, 11.87, 23.4], [-7, 11.87, 40.4], [-16, 11.87, 40.4], TAN, [0, 1, 0]);
    // Glazed cover between the walkways and the hall.
    for (const x of [-20.6, -12.6, -4.6]) { addBox(b, x - .5, x + .5, 3.9, 4.2, -39, -26, W, 0, { bottom: true }); for (const z of [-37, -29]) addBox(b, x - .12, x + .12, -1, 3.9, z - .12, z + .12, GREY, 0, { top: false }); }
    for (const [a, c] of [[-20.1, -13.1], [-12.1, -5.1]]) { b.pushQuad(GLASS, [a, 4, -39], [c, 4, -39], [c, 4, -26], [a, 4, -26], GL2, [0, 1, 0]); b.pushQuad(GLASS, [a, 3.96, -39], [c, 3.96, -39], [c, 3.96, -26], [a, 3.96, -26], GL2, [0, -1, 0]); for (let z = -36.4; z < -27; z += 2.6) ribbon(d, [[a, 4.05, z], [c, 4.05, z]], .1, W, { across: [0, 0, 1] }); }
    // Forecourt: two covered walks joined in the middle, thin steel roofs.
    for (const [x0, x1, z0, z1] of [[-88.8, 28, -54, -50], [-88.8, 28, -42.8, -38.6], [-20.9, -.2, -50, -42.8]]) addBox(b, x0, x1, 3.6, 3.95, z0, z1, 0xc6cac9, 0, { bottom: true });
    for (let i = 0; i < 17; i++) { const x = -87 + i * 7.1; for (const z of [-52, -40.7]) { addBox(b, x - .11, x + .11, -1, 3.6, z - .11, z + .11, GREY, 0, { top: false }); for (const q of [-1, 1]) addStrut(d, [x, 2.7, z], [x, 3.6, z + q * 1.5], .06, GREY); if (i % 2) b.pushQuad(GLOW, [x + 2.4, 3.58, z - .14], [x + 4.6, 3.58, z - .14], [x + 4.6, 3.58, z + .14], [x + 2.4, 3.58, z + .14], LIT, [0, -1, 0]);
      if (i % 3 === 1) { addBox(d, x + 1.6, x + 3.6, .42, .5, z - .25, z + .25, 0x8a6a4a); for (const q of [1.8, 3.4]) addBox(d, x + q - .05, x + q + .05, 0, .42, z - .2, z + .2, DARK); } } }
  });
  const c = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h });
  return { L, coll: [c(M0, M1, ZF, ZB, 16), c(-45.5, M0, -16.4, 22, 10.5), c(M1, 24.7, -16.4, 22, 10.5), c(-57, -45.1, 4.5, 21, 5.6), c(30.2, 48.8, -25.4, 21.6, 5.8), c(-24.2, 1.4, 22, 41.2, 11.8)], poly: [[-58, 22], [-58, 3], [-47, 3], [-47, -37], [-91, -37], [-91, -56], [30, -56], [30, -27], [50, -27], [50, 23], [3, 23], [3, 42.5], [-25.5, 42.5], [-25.5, 23]].map(p => at(F, p)) };
}
