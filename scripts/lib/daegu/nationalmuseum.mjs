// Daegu National Museum: long low brick galleries side by side under green copper gables and a barrel vault,
// flat green roofs at the north end, five storey pagoda on the lawn. Plan and roof forms read from an aerial view.
import { createLeveled, addBox, addStrut, addTaperedBox, ribbon } from '../leveled-kit.mjs';
import { doors, slab, GLASS, GLOW } from './facade.mjs';
import { steps } from './shapes.mjs';
import { turned, brickWall, tone } from '../r7-a3/kit.mjs';

const F = -1.4; // ground floor; the lawn on the east lies 2 to 4 m under the origin
export function nationalMuseum() {
  const L = createLeveled({ flat: true, matte: { rough: .88, metal: .02 }, emissive: [1, .88, .66] }), { b, d } = L, G = turned(L, .194), at = G.T;
  const C = { brick: 0x855c4d, cap: 0xbab3a6, stone: 0xa7a297, cop: 0x557f73, copD: 0x4d6052, copL: 0x7aa091, grass: 0x55886f, dark: 0x41574d, grey: 0x9aa0a3, frame: 0x5d6163, gran: 0xaaa79f, white: 0xcfd0cb };
  const slit = [.55, F + 3.4, F + 6.1], band = [1.9, F + 1.1, F + 3.6];
  // Brick blocks: rectangle, wall top, windows per side (north, east, south, west).
  const block = (p0, p1, r0, r1, top, win = []) => G.sides(p0, p1, r0, r1).forEach((e, i) => brickWall(L, e, { y0: -10, y1: top, F, win: (k, n, w) => win[i]?.(k, n, w), lit: k => k % 3 === 1 }));
  const every = (q, m = 2, o = 0) => k => (k % m === o ? q : null);
  // West gallery: shallow brown-green west slope, steep copper east slope.
  block(-31.4, -10, -15.4, 42.6, 6.4, [null, null, every(slit), every(slit, 3, 1)]);
  G.rim(-31.4, -10, -15.4, 42.6, 5.9, .9, C.cap, 0x7b7a70); G.along([[-30, 6.6], [-20.9, 9.4], [-19.6, 9.4], [-12.2, 6.5]], -13.4, 40.6, [C.copD, C.dark, C.cop], { seam: 1.3 });
  // Middle row: three gables in line, the one to the south with a grey east slope.
  block(-7.8, 8, -44.6, 57.8, 6.2, [null, null, every(band, 1), null]); G.flat(b, -7.8, 8, -44.6, 57.8, 5.6, 0x7b7a70);
  G.along([[-6.6, 6.7], [-.6, 10.3], [1.2, 10.3], [7.5, 6.7]], -43.4, -14.3, [C.copD, C.dark, C.cop], { seam: 1.7 }); G.along([[-7.9, 7.1], [-.6, 10.9], [.8, 10.9], [8, 7.1]], -14.2, 25, [C.cop, C.dark, C.copD], { seam: 1.7 }); G.along([[-7.7, 6.7], [-1.2, 10.3], [.2, 10.3], [6.9, 6.7]], 25.6, 57.4, [C.cop, C.dark, C.grey], { seam: 1.7 });
  // East gallery: barrel vault with white rib frames and roof lights near both ends.
  block(10.4, 24.7, -24.2, 51.2, 6, [every(band, 1), k => (k < 3 || k > 9 ? band : slit), every(band, 1), null]);
  const vault = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8); return [17.6 + Math.cos(a) * 6.7, 6.1 + Math.sin(a) * 4.1]; });
  G.rim(10.4, 24.7, -24.2, 51.2, 5.5, .8, C.cap, 0x7b7a70); G.along(vault, -22.8, 49.8, C.cop, { seam: 1.8, end: C.brick });
  for (const r0 of [-18, 28.5]) for (let k = 0; k < 4; k++) { const r = r0 + k * 4.6; ribbon(b, vault.slice(1, 8).map(([p, y]) => G.P(p, y + .3, r)), .5, C.white, { across: G.N(0, 0, 1) }); for (const s of [-.25, .25]) ribbon(d, vault.slice(1, 8).map(([p, y]) => G.P(p, y + .15, r + s)), .35, C.white); if (k === 3) continue; for (const [i, j] of [[2, 3], [4, 5]]) { const f = (m, q) => G.P(vault[m][0], vault[m][1] + .32, r + q); b.pushQuad(GLASS, f(i, .8), f(i, 3.8), f(j, 3.8), f(j, .8), 0x5f7a80, [0, 1, 0]); } for (const i of [2, 6]) ribbon(b, [G.P(vault[i][0], vault[i][1] + .33, r), G.P(vault[i][0], vault[i][1] + .33, r + 4.6)], .35, C.white, { across: G.N(1, 0, 0) }); }
  // North end: flat green roofs, grey hall, glazed grid over the lobby.
  block(-31.2, -8, -61.2, -15.6, 5.4, [null, null, null, every(slit, 2, 1)]); G.flat(b, -31.2, -8, -61.2, -41.8, 5, C.grass); G.rim(-31.4, -8.2, -41.8, -16, 5.3, .8, C.cap, C.dark);
  block(-24, -6, -75.7, -61.2, 5.4, [every(slit), null, null, every(slit)]); G.flat(b, -24, -6, -75.7, -61.2, 5, C.grass); G.flat(b, -8, -5.6, -63, -46, 5, C.grass);
  block(-6.2, 8.6, -76, -63.4, 6.6, [every(band, 1), every(band, 1), null, null]); G.rim(-6.2, 8.6, -76, -63.4, 6, .7, C.cap, 0xaeb3b4);
  block(-7.8, 8.6, -63.4, -44.6, 5.6, []); G.flat(b, -7.8, 8.6, -63.4, -44.6, 5.5, C.dark);
  { G.box(b, -7, 8, -59.2, -48.8, 5.4, 6.7, C.white, 0x40535a); for (let k = 0; k <= 7; k++) { const p = -7 + 15 * k / 7; G.flat(b, p - .13, p + .13, -59.2, -48.8, 6.78, C.cop); } for (let k = 0; k <= 5; k++) { const r = -59.2 + 10.4 * k / 5; G.flat(b, -7, 8, r - .12, r + .12, 6.8, C.cop); } }
  block(8, 21.6, -63, -34.5, 6.8, [every(band, 1), null, every(band, 1), null]); G.rim(8, 21.6, -63, -34.5, 6.2, .7, C.cap, C.dark); block(8.2, 22.4, -34.5, -24.2, 4.6, [null, every(band, 1), null, null]); G.rim(8.2, 22.4, -34.5, -24.2, 4.1, .6, C.cap, 0x84857d);
  // Entrance: glass box and porch lid toward the paved court.
  { const S = G.sides(21.4, 26, -59.4, -49.6); for (const i of [0, 1, 2]) { const e = S[i]; e.quad(b, 0, e.len, -10, F, 0, C.stone); e.quad(b, 0, e.len, F, 4.6, 0, 0x4b5c66, GLASS); const n = Math.round(e.len / 1.6); for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .06, Math.max(.06, k * e.len / n)); e.bar(k % 2 ? d : b, s - .06, s + .06, F, 4.6, 0, .12, C.white); } for (const y of [F + 3, 3.1]) e.bar(b, 0, e.len, y, y + .14, 0, .1, C.white); }
    G.box(b, 21.4, 28.4, -61, -48, 4.6, 5.2, C.white); G.quad(b, [21.4, 4.6, -61], [28.4, 4.6, -61], [28.4, 4.6, -48], [21.4, 4.6, -48], C.white, [0, -1, 0]); for (const r of [-60, -49]) G.box(b, 27.4, 27.9, r - .25, r + .25, -6, 4.6, C.white, null);
    const e = S[1]; doors(L, e, e.len / 2, 4.4, F, 2.6, .14); e.quad(b, 1.2, e.len - 1.2, F + 3.3, F + 3.8, .06, 0xd8cfb8, GLOW);
    e.bar(b, -1, e.len + 1, -10, F, 0, 5, C.stone); steps(b, e, -1, e.len + 1, F, 8, { o: 5, rise: .16, run: .4, hex: 0xb0aba0 }); }
  // South annexes.
  block(-6.1, 4, 57.8, 68, 4.6, [null, null, every(band, 1), every(slit, 1)]); G.rim(-6.1, 4, 57.8, 68, 4.1, .6, C.cap, 0x4f9689); block(10.4, 20.4, 51.2, 65, 4.2, [null, every(band, 1), every(band, 1), null]); G.along([[10, 4.4], [15.3, 6], [20.8, 4.4]], 52.4, 65.4, 0x7a5a4c, { seam: 1.2 });
  block(4, 20.4, 65, 75.8, 3.6, [null, every(band, 1), every(band, 1), every(slit, 1)]); G.rim(4, 20.4, 65, 75.8, 3.1, .5, C.cap, 0xaab2b8);
  // Five storey granite pagoda moved here from Jeongdosa temple site.
  { const [x, z] = at(43.2, 17.7), y0 = -4.1; const bx = (h, y, t, hex = C.gran) => addBox(b, x - h, x + h, y, y + t, z - h, z + h, hex); bx(2.6, y0 - 3, 3.25, C.stone); bx(1.25, y0 + .25, .3); bx(1, y0 + .55, .75); bx(1.2, y0 + 1.3, .18); bx(.85, y0 + 1.48, .7); bx(1.12, y0 + 2.18, .18); let y = y0 + 2.36;
    [[.62, .8], [.54, .36], [.47, .32], [.4, .28], [.34, .25]].forEach(([w, h], k) => { bx(w, y, h); y += h; for (let j = 0; j < 3; j++) addBox(d, x - w - .06 - j * .06, x + w + .06 + j * .06, y + j * .05 - .1, y + j * .05 - .05, z - w - .06 - j * .06, z + w + .06 + j * .06, 0x9b988f); const e = w + .36; addBox(b, x - e, x + e, y, y + .1, z - e, z + e, C.gran); addTaperedBox(b, x - e, x + e, z - e, z + e, x - w + .06, x + w - .06, z - w + .06, z + w - .06, y + .1, y + .34, 0x9f9c94); y += .34; }); bx(.14, y, .4);
    for (const [a, r] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const w = 2.5; ribbon(d, [[x + a * w - r * w, y0 + .8, z + r * w + a * w], [x + a * w + r * w, y0 + .8, z + r * w - a * w]], .05, C.frame); addStrut(d, [x + a * w - r * w, y0, z + r * w + a * w], [x + a * w - r * w, y0 + .85, z + r * w + a * w], .04, C.frame); } }
  const r1 = v => +v.toFixed(1), ring = (...a) => G.ring(...a).map(p => p.map(r1));
  L.coll = [[-31.4, -10, -15.4, 42.6, 7], [-7.8, 8, -44.6, 57.8, 8], [10.4, 24.7, -24.2, 51.2, 7], [-31.2, -8, -61.2, -15.6, 5.4], [-24, 8.6, -76, -61.2, 5.6], [-8, 21.6, -63.4, -34.5, 6], [8, 26, -59.4, -49.6, 5], [8.2, 22.4, -34.5, -24.2, 4.6], [-6.1, 4, 57.8, 68, 4.6], [10.4, 20.4, 51.2, 75.8, 4], [4, 10.4, 65, 75.8, 3.6]].map(([a, c, e, f, h]) => ({ pts: ring(a, c, e, f), h })); { const [x, z] = at(43.2, 17.7); L.coll.push([r1(x - 1.3), r1(x + 1.3), r1(z - 1.3), r1(z + 1.3), 1]); }
  L.plat = [{ pts: ring(26, 31, -60.4, -48.6), h: F }];
  L.site = [[-33, -63], [-25.5, -63], [-25.5, -78], [10, -78], [10, -65], [23, -65], [32, -62], [32, -47], [26, -46], [26.5, 77.5], [-8, 77.5], [-8, 45], [-33, 45]].map(q => at(...q).map(r1));
  return L;
}
