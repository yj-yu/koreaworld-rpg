// Tongyeong Port passenger terminal: long hall by the quay with a white wing roof and a glass lattice roof light on the town side,
// and two square end blocks set corner-on. x along the hall, z toward the quay.
// Plan, roof division, end blocks and colours of the roofs from an aerial view (viewed only). Published floor areas 2,768, 1,724 and
// 196 m2 give three storeys at most. Heights, facades, posts and the quay fittings are estimated.
import { createLeveled, addBox, addStrut, tube, lathe, slab, railing, walls, steps, lamp, lampPost, placedL, block, curtain, fin, parapet, rect, GLASS, GLOW } from '../r7-a0/kit.mjs';

export const RY = .267;
const WHITE = 0xd8d6d0, GREY = 0x8a9499, GREEN = 0x4f8a5e, BLUE = 0x4a7a98, STEEL = 0xbcc3c6, STONE = 0xa7a196, PANE = 0x47636f;

export function ferryTerminal() {
  const R = createLeveled({ seed: 19, emissive: [1, .84, .58] }), L = placedL(R, { ry: RY }), { b, d } = L, y0 = .9, X = 31, Z0 = -16, Z1 = 14;
  // Hall: tall glass toward the quay, two storeys of windows toward the town.
  const hall = rect(-X, X, Z0, Z1), ridgeZ = -3.5, ridge = 14.2, roofS = z => ridge - (z - ridgeZ) * .28, roofN = z => ridge + (z - ridgeZ) * .24;
  walls(hall, (e, i) => {
    e.quad(b, 0, e.len, -4, y0, .05, STONE); if (i % 2) return;
    if (i === 2) { curtain(L, e, 0, e.len, y0, roofS(Z1) - .5, { step: 2.4, rows: 3, depth: .1, glass: PANE, frame: 0xc6caca, major: 3, lit: (c, r) => r === 0 ? c % 4 === 1 : (c * 3 + r) % 9 === 0, glow: 0xe6d2a6 });
      fin(b, e, 0, e.len, 4.5, 5.2, -.1, .3, WHITE); for (let k = 0; k < 5; k++) { const s = 6 + k * 12.4; e.bar(b, s - 2, s + 2, 3.5, 3.75, 0, 1.6, WHITE); e.quad(b, s - 1.5, s + 1.5, 3.8, 4.35, .12, [BLUE, 0x4f8a5e][k % 2]); for (const q of [-1.6, 0, 1.6]) fin(d, e, s + q - .05, s + q + .05, y0, 3.5, 0, .1, GREY); }
      return; }
    curtain(L, e, 0, e.len, y0, 4.7, { step: 2.4, rows: 2, depth: .12, glass: PANE, frame: 0xc6caca, major: 3, lit: (c, r) => !r && c % 5 === 2, glow: 0xe6d2a6 }); fin(b, e, 0, e.len, 4.7, 6.3, -.12, .2, WHITE);
    e.quad(b, 0, e.len, 6.3, roofN(Z0) - .4, -.1, 0x4b6874, GLASS); const n = 26; for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .12, Math.max(.12, e.len * k / n)); fin(k % 2 ? d : b, e, s - .1, s + .1, 6.3, roofN(Z0) - .4, -.1, .12, WHITE); } fin(b, e, 0, e.len, roofN(Z0) - .7, roofN(Z0) - .1, -.1, .3, WHITE);
  });
  slab(b, hall, y0, 0xa9a69e);
  // White wing roof over the quay side, wide eave on slanted posts.
  const E = 34.5, S1 = 19.8, q = (x, z, o = 0) => [x, roofS(z) + o, z], up = [0, 1, .28];
  b.pushQuad(0, q(-E, ridgeZ), q(E, ridgeZ), q(E, S1), q(-E, S1), WHITE, up); b.pushQuad(0, q(-E, ridgeZ, -.45), q(E, ridgeZ, -.45), q(E, S1, -.45), q(-E, S1, -.45), 0xbfbbb0, [0, -1, 0]);
  b.pushQuad(0, q(-E, S1, -.45), q(E, S1, -.45), q(E, S1), q(-E, S1), 0xc4c2bb, [0, 0, 1]); for (const s of [-1, 1]) b.pushQuad(0, q(s * E, ridgeZ, -.45), q(s * E, S1, -.45), q(s * E, S1), q(s * E, ridgeZ), 0xc4c2bb, [s, 0, 0]);
  for (let k = 1; k < 34; k++) { const x = -E + k * 2 * E / 34; d.pushQuad(0, q(x - .04, ridgeZ, .02), q(x + .04, ridgeZ, .02), q(x + .04, S1, .02), q(x - .04, S1, .02), 0xb3b2ac, up); }
  for (let k = 0; k < 9; k++) { const x = -30 + k * 7.5; for (const s of [-1, 1]) tube(b, [[x, y0 - .8, 16.6], [x + s * 2.4, roofS(18.8) - .4, 18.8]], .16, WHITE, { sides: 6 }); addBox(b, x - .45, x + .45, -3, y0, 16.1, 17.1, 0x9d998e); if (k % 2) addBox(b, x + 2.6, x + 4.6, roofS(16.8) - .62, roofS(16.8) - .52, 16.6, 16.9, 0xffe6b8, GLOW, { bottom: true }); }
  // Lattice roof light on the town side.
  const N0 = -17.2, p = (x, z, o = 0) => [x, roofN(z) + o, z]; b.pushQuad(GLASS, p(-E, N0), p(E, N0), p(E, ridgeZ), p(-E, ridgeZ), 0x9fb4be, [0, 1, -.24]); b.pushQuad(0, p(-E, N0, -.35), p(E, N0, -.35), p(E, N0), p(-E, N0), 0xc4c2bb, [0, 0, -1]);
  const W = 11, D = ridgeZ - N0; for (let x = -E - D * .8; x < E; x += W / 2) for (const s of [-1, 1]) { let a = [s > 0 ? x : x + D * .8, N0], c = [s > 0 ? x + D * .8 : x, ridgeZ]; const f = (u, v, X) => [X, u[1] + (v[1] - u[1]) * (X - u[0]) / (v[0] - u[0])]; for (const lim of [-E, E]) { if ((a[0] - lim) * (c[0] - lim) < 0) { const m = f(a, c, lim); if (Math.abs(a[0]) > E) a = m; else c = m; } } if (Math.abs(a[0]) > E + .01 || Math.abs(c[0]) > E + .01) continue; addStrut(b, p(...a, .04), p(...c, .04), .09, 0x59666c); }
  for (const z of [N0, ridgeZ]) addStrut(b, p(-E, z, .08), p(E, z, .08), .16, WHITE); for (const x of [-E, E]) { addStrut(b, p(x, N0, .05), p(x, ridgeZ, .05), .14, WHITE); b.pushTri(0, p(x * .9, N0 + 1), p(x * .9, ridgeZ), [x * .9, roofN(N0), ridgeZ], WHITE, [Math.sign(x), 0, 0]); b.pushQuad(0, [x * .9, 5, ridgeZ], [x * .9, 5, Z1], q(x * .9, Z1, -.4), q(x * .9, ridgeZ, -.4), WHITE, [Math.sign(x), 0, 0]); }
  // End blocks, corner-on, green roofs, a raised stair and lift core toward the hall.
  for (const s of [-1, 1]) {
    const c = s * 40, r = 14.2, ring = [[c - r, 0], [c, -r], [c + r, 0], [c, r]], top = block(L, ring, { y0, floors: 2, h: 4.1, low: -4, par: 1, wall: WHITE, bay: 4, band: 1.4, pierW: .6, roof: GREEN, seed: s + 2, base: STONE, skip: [] });
    const k = c - s * 6.2, core = [[k - 4.6, 0], [k, -4.6], [k + 4.6, 0], [k, 4.6]].map(([x, z]) => [x, z * 1.15]); walls(core, (e, i) => { e.quad(b, 0, e.len, top - .1, top + 4.2, 0, WHITE); e.quad(b, 1.4, e.len - 1.4, top + 1.6, top + 3, .03, PANE, GLASS); for (const v of [1.4, e.len / 2, e.len - 1.4]) fin(d, e, v - .05, v + .05, top + 1.6, top + 3, .03, .12, GREY); }); parapet(b, core, top + 4.2, .5, WHITE, GREEN);
    for (const [x, z] of [[c + s * 5, -3], [c + s * 5, 3]]) { addBox(b, x - 1.1, x + 1.1, top, top + 1.5, z - 1, z + 1, 0xa9aeac); for (let m = 1; m < 5; m++) addBox(d, x - 1.13, x + 1.13, top + m * .3, top + m * .3 + .05, z - 1.03, z + 1.03, 0x838987, 0, { top: false }); }
    // Doors on the two outer faces toward the quay and the town, blank sign panels.
    walls(ring, (e, i) => { if (s > 0 ? i === 2 : i === 3) { const m = e.len / 2; e.bar(b, m - 3.2, m + 3.2, 3.7, 4.05, .1, 2.6, WHITE); e.quad(b, m - 2.4, m + 2.4, y0, 3.6, .16, 0x6d8d97, GLASS); for (const v of [-2.4, -1.2, 0, 1.2, 2.4]) fin(d, e, m + v - .05, m + v + .05, y0, 3.6, .16, .24, GREY); e.bar(b, m - 4, m + 4, top - 1.05, top - .1, .15, .3, BLUE); e.bar(b, m - 2.6, m + 2.6, y0 - 3, y0, 0, 3, 0xb4afa3); } });
  }
  // Town side entrance: broad canopy with blank sign.
  addBox(b, -8, 8, 4.7, 5.1, -21.5, Z0, WHITE, 0, { bottom: true }); addBox(b, -8.1, 8.1, 4.6, 5.2, -21.7, -21.45, BLUE); for (const x of [-7, -2.4, 2.4, 7]) tube(b, [[x, -1, -20.8], [x, 4.7, -20.8]], .2, WHITE, { sides: 8 }); for (const x of [-4.8, 0, 4.8]) lamp(L, x, 4.6, -18.8, 1.2, .08, .3);
  addBox(b, -8.4, 8.4, -3, y0 - .02, -22, Z0, 0xb7b2a6); steps(b, { x: 0, y: y0 - .92, z: -23.5, n: 6, rise: .15, run: .25, w: 16.8, foot: -3, ry: Math.PI, hex: 0xbab5a9 });
  // Quay side floor, benches, bollards and lamp posts.
  addBox(b, -31, 31, -3, y0 - .02, Z1, 17.6, 0xb1ada2); addBox(b, -31, 31, -3, y0 - .32, 17.6, 18.2, 0xa8a499); for (let k = 0; k < 8; k++) { const x = -27 + k * 7.6; addBox(d, x - 1.4, x + 1.4, y0 + .4, y0 + .48, 15.2, 15.7, 0xa57f56); for (const o of [-1.1, 1.1]) addBox(d, x + o - .06, x + o + .06, y0, y0 + .4, 15.25, 15.65, GREY); }
  for (const x of [-22, 22]) lampPost(L, x, 21.4, 5.5, 0); for (let k = 0; k < 10; k++) lathe(d, -27 + k * 6, 20.4, [[.12, -.5], [.12, .7], [0, .78]], 0x9aa1a3, { sides: 7 });
  railing(d, [[-30.8, y0, 17.4], [-12, y0, 17.4]], { h: 1, gap: 2 }); railing(d, [[12, y0, 17.4], [30.8, y0, 17.4]], { h: 1, gap: 2 });
  return R;
}
