// Hahoe World Mask Museum at the mouth of Hahoe village, Andong.
// Plan: aerial view and OpenStreetMap (ODbL). Front: photograph on korean.visitkorea.or.kr.
// Estimated: heights (from the doors in the photograph), the back and the side wings.
import { createLeveled, ribbon } from '../leveled-kit.mjs';
import { frame } from './frame.mjs';
import { tiled, plaster } from './tiled.mjs';

const WOOD = 0x7c4c31, WHITE = 0xdad7cf, CREAM = 0xc9bd9c, STONE = 0xa89e8c, PAVE = 0xb5aea0;

export function build() {
  const L = createLeveled({ flat: 'all', seed: 7, matte: { rough: .85, metal: 0 } }), { b, d } = L, P = 1.05;
  const C = 8.2, base = (F, u0, u1, v0, v1, h = P) => F.sides(u0, u1, v0, v1).forEach(e => {
    e.quad(b, 0, e.len, -3, h, 0, STONE); b.pushQuad(0, e.p(0, h, 0), e.p(e.len, h, 0), e.p(e.len - .9, h, -.9), e.p(.9, h, -.9), PAVE, [0, 1, 0]);
    for (let s = .2, k = 0; s < e.len - .5; k++) { const w = 1.1 + (k * 37 % 5) * .18; e.quad(d, s, Math.min(e.len, s + w), .12 + (k % 2) * .1, h - .14 - (k % 3) * .07, .03, [0xb9ad98, 0x9a917f, 0xaea08a, 0x8f8a7d][k % 4]); s += w + .1; }
  });

  // Upper hall behind the front row: white band and rails under a wide hipped gable roof.
  const U = frame(C, -.4, 1, 0);
  U.sides(-13, 13, -4.9, 4.9).forEach((e, i) => plaster(L, e, { y0: i === 2 ? 0 : 5.4, y1: 9.7, bay: i % 2 ? 3.9 : 4.4, base: 0, win: k => k % 2 === 0 }));
  tiled(L, U, { eu: 15.8, ev: 8, ru: 10.4, split: .42, y0: 9.6, y1: 14, wu: 13, wv: 4.9, lift: 1, ridge: .5, nu: 8, rib: 2.1 });

  // Front row, 42 m long, with a hipped corner at each end.
  const R = frame(9.6, 4.3, 1, 0);
  base(R, -20.9, 20.9, -4.5, 4.5);
  R.sides(-20, 20, -3.4, 3.4).forEach((e, i) => { if (i === 2) return; plaster(L, e, { y0: P, y1: 4.7, bay: 3.7, base: .35, win: k => i || k < 4 || k > 6 }); });
  tiled(L, R, { eu: 21.6, ev: 4.9, ru: 17.4, split: 1, y0: 4.6, y1: 7, wu: 20, wv: 3.4, lift: .45, nu: 8, rib: 2.1, ridge: .35 });
  // Side wings that run back beside the hall, and the low flat house at the rear.
  for (const [x, z0, z1] of [[27.2, -11, 1], [-9, -14, 1]]) {
    const W = frame(x, (z0 + z1) / 2, 0, 1), h = (z1 - z0) / 2;
    W.sides(-h, h, -2.4, 2.4).forEach((e, i) => { if (i === 1) return; e.quad(b, 0, e.len, -3, P, .3, STONE); plaster(L, e, { y0: P, y1: 4.2, bay: 3.9, base: .3 }); });
    tiled(L, W, { eu: h + .8, ev: 3.6, ru: h + .8, split: 0, y0: 4.2, y1: 6.2, wu: h, wv: 2.4, lift: 0, nu: 4, rib: 2.1, rafters: 0, fine: 0, ridge: .3 });
  }
  U.box(b, -11.5, 13, -3, 3.6, -15.6, -4.9, 0xb9b5a9); U.box(b, -11, 12.5, 3.6, 4.1, -15.1, -9, 0x73857a);

  // Porch: four stone posts, glazed bays with lattice bands, a dark board without letters, broad steps.
  const K = frame(C, 8.7, 1, 0);
  base(K, -6.9, 6.9, -2, 2.1);
  K.quad(b, [K.p(-6.9, P, -2), K.p(6.9, P, -2), K.p(6.9, P, 2.1), K.p(-6.9, P, 2.1)], PAVE, [0, 1, 0]);
  for (let k = 0; k < 4; k++) K.box(b, -7, 4.2, -2, P * (1 - (k + 1) / 5), 2.1 + k * .42, 2.52 + k * .42, k % 2 ? 0xb3ada0 : 0xa9a396);
  K.quad(b, [K.p(4.3, P, 2.1), K.p(12.5, .1, 2.1), K.p(12.5, .1, 3.8), K.p(4.3, P, 3.8)], 0xb9b5ab, [0, 1, 0]); K.quad(b, [K.p(4.3, -1, 3.8), K.p(12.5, -1, 3.8), K.p(12.5, .1, 3.8), K.p(4.3, P, 3.8)], 0xc3beb3, [0, 0, 1]);
  for (const y of [.5, .95]) ribbon(b, [K.p(4.3, P + y, 3.7), K.p(12.5, .1 + y, 3.7)], .06, 0x8d9194);
  for (let x = 4.3; x < 12.6; x += 1.35) ribbon(d, [K.p(x, P - (x - 4.3) * .116, 3.7), K.p(x, P + .95 - (x - 4.3) * .116, 3.7)], .05, 0x8d9194, { across: [1, 0, 0] });
  for (const x of [-6.2, -2.35, 2.35, 6.2]) { K.box(b, x - .26, x + .26, P, 5, .9, 1.42, CREAM, { top: false }); K.box(b, x - .36, x + .36, P, P + .28, .8, 1.52, 0xb7ab8c); }
  K.sides(-6.2, 6.2, -2, .95).forEach((e, i) => {
    if (i === 2) return;
    if (i) { e.quad(b, 0, e.len, P, 5, 0, 0x4b534f); e.quad(b, 0, e.len, 4.4, 5, .05, WOOD); return; }
    for (const [s, w] of [[0, 3.85], [8.55, 3.85]]) {
      e.quad(b, s, s + w, P, 5, -.05, 0x47514c);
      for (const y of [P + .1, 4.25]) { e.quad(b, s + .3, s + w - .3, y, y + .45, 0, 0xcfcdc4); for (let x = s + .42; x < s + w - .5; x += .42) for (const [p, q, r, t] of [[0, .3, .08, .14], [.14, .2, .2, .45], [.14, .36, .3, .36]]) e.quad(d, x + p, x + q, y + r, y + t, .02, 0x58605a); }
      e.quad(d, s + w / 2 - .03, s + w / 2 + .03, P, 5, 0, 0x9ba09a);
    }
    e.quad(b, 3.85, 8.55, P, 5, -.4, 0x2d2b28); e.bar(b, 3.95, 8.45, 3.85, 5.05, 0, .16, 0x4a342a);
    for (const [x, w] of [[5.05, 1.05], [6.3, 1.05]]) { e.quad(b, x, x + w, P + .1, 3.55, -.34, 0x56605c); e.quad(b, x, x + .09, P, 3.6, -.3, 0xb9bcba); e.quad(b, x + w - .09, x + w, P, 3.6, -.3, 0xb9bcba); }
    for (const x of [4.1, 7.6]) { e.quad(b, x, x + .75, P + .1, 3.55, -.34, 0x4b4437); for (let y = P + .5; y < 3.4; y += .55) e.quad(d, x + .15, x + .6, y, y + .06, -.3, 0xb5a985); for (const f of [.2, .5]) e.quad(d, x + f, x + f + .05, P + .3, 3.4, -.3, 0xb5a985); }
    e.quad(b, 0, e.len, 5.05, 5.5, .5, WOOD);
  });
  tiled(L, K, { eu: 7.6, ev: 3.4, ru: 5.7, split: .4, y0: 5.35, y1: 7.6, wu: 6.2, wv: 1.2, lift: .55, nu: 6, rib: 1.6, back: false, ridge: .38 });

  // Long gabled house to the west.
  const G = frame(-25.4, 0, 0, 1);
  base(G, -11.4, 11.4, -6, 6, .7);
  G.sides(-10.8, 10.8, -5.3, 5.3).forEach((e, i) => plaster(L, e, { y0: .7, y1: 4, bay: 3.6, base: .3, win: k => i !== 1 || k % 2 === 0 }));
  tiled(L, G, { eu: 11.8, ev: 6.5, ru: 11.8, split: 0, y0: 3.9, y1: 7.1, wu: 10.8, wv: 5.3, lift: 0, nu: 4, rafters: 0, fine: 2, fineRib: .75, rib: 2.1, ridge: .4 });
  return L;
}
