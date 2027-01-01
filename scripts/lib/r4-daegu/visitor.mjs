// Visitor centre on the road to Donghwasa, Palgongsan national park.
// Plan 20.5 by 11 m, height 6.5 m and position: OpenStreetMap footprint (ODbL).
// No published drawing was found: the walls, roof pitch, porch, deck, windows, map board
// and colours are estimated in the usual stone, timber and dark metal of park buildings.
// Frame: x along the front, +z toward the road.
import { createLeveled, addBox, addStrut, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, steps, tone, ramp } from './hanok.mjs';
import { faces, rubble, shedRoof, glazing, lamp, rail, bench } from './site.mjs';

export const F = { ry: .212 };
const WOOD = 0x9c7650, DARK = 0x3e4345, PLASTER = 0xcfcabd, STONE = 0xa0988a;

export function visitor() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: .03 }, emissive: [1, .76, .46], seed: 42 });
  place(L, F, L => {
    const { b, d } = L, X = 9.5, Zb = -4.6, Zf = 3.6, H = 3.5, B = -2.4;
    const [f, r, k, l] = faces(-X, X, Zb, Zf), yr = Zb + (Zf - Zb) * .5, top = 5.75, dep = -.02;
    // Foundation, floor line and the side and back walls.
    for (const e of [f, r, k, l]) rubble(L, e, { y0: B, y1: .45, o: .06, hex: tone(STONE, .92), seed: 3 });
    for (const [e, i] of [[r, 1], [l, 2]]) {
      rubble(L, e, { y0: .45, y1: 1.5, seed: 10 + i, o: .05, hex: STONE }); e.quad(b, 0, e.len, 1.5, H, 0, PLASTER); e.bar(b, 0, e.len, 1.5, 1.62, 0, .09, 0xb8b0a1);
      b.pushTri(0, e.p(0, H, 0), e.p(e.len, H, 0), e.p(e.len / 2, top - .1, 0), WOOD, [i === 1 ? 1 : -1, 0, 0]);
      for (let s = .5; s < e.len; s += .5) { const y = H + (top - .1 - H) * (1 - Math.abs(s - e.len / 2) / (e.len / 2)); e.quad(d, s - .012, s + .012, H, y, .012, tone(WOOD, .7)); }
      e.bar(b, 0, e.len, H - .12, H + .06, 0, .07, DARK);
      glazing(L, e, { s0: e.len / 2 - 1.5, s1: e.len / 2 + 1.5, y0: 1.75, y1: 3.1, n: 3, o: .02, lit: j => i === 1 && j === 1 });
    }
    k.quad(b, 0, k.len, .45, H + .4, 0, PLASTER); for (const s of [2, 6.5, 11, 15.5]) glazing(L, k, { s0: s, s1: s + 1.8, y0: 2.72, y1: 3.28, n: 2, o: .02, rows: [] });
    // Front: stone office on the left, glazed lobby in the middle, timber exhibition room on the right.
    rubble(L, f, { s0: 0, s1: 6, y0: .45, y1: 1.35, seed: 21, o: .05, hex: STONE }); f.quad(b, 0, 6, 1.35, H + .4, 0, PLASTER); f.bar(b, 0, 6, 1.35, 1.47, 0, .1, 0xb8b0a1);
    glazing(L, f, { s0: .9, s1: 5.1, y0: 1.6, y1: 3.05, n: 4, o: .03, lit: j => j > 1 }); f.bar(b, .7, 5.3, 3.05, 3.17, 0, .3, DARK);
    glazing(L, f, { s0: 6, s1: 12.2, y0: .02, y1: 3.5, n: 5, o: dep, lit: j => j === 1 || j === 3, rows: [.66] }); f.quad(b, 6, 12.2, 3.5, H + .4, 0, DARK);
    for (const s of [8.98, 9.22]) f.bar(d, s - .02, s + .02, .85, 1.6, .06, .12, 0xc4c7c6);
    f.quad(b, 12.2, 19, .45, H + .4, 0, WOOD); for (let s = 12.35; s < 19; s += .3) f.bar(b, s, s + .1, .5, H + .1, 0, .13, tone(WOOD, .88 + .16 * ((s * 7 | 0) % 3) / 2));
    f.quad(b, 13.2, 14.5, 1.3, 2.9, .15, 0x50646e, 1); f.quad(b, 16.6, 17.9, 1.3, 2.9, .15, 0x50646e, 1); for (const s of [13.2, 16.6]) for (const [a, c, u, v] of [[-.08, 1.38, 2.9, 3], [-.08, 1.38, 1.2, 1.3], [-.08, 0, 1.3, 2.9], [1.3, 1.38, 1.3, 2.9]]) f.bar(b, s + a, s + c, u, v, .1, .22, DARK);
    // Main roof along the front, deep eaves, rafters seen from below, gutter.
    shedRoof(L, { x0: -10.25, x1: 10.25, z0: -5.5, z1: 5, zr: (Zb + Zf) / 2, y0: 3.32, yr: top, y2: 3.42 });
    for (let x = -9.9; x < 10; x += .9) addBox(d, x - .05, x + .05, 3.3, 3.44, 3.7, 4.95, tone(WOOD, .8), 0, { bottom: true });
    addBox(b, -10.25, 10.25, 3.3, 3.42, 5, 5.12, DARK, 0, { bottom: true });
    for (const x of [-9.3, 9.3]) { addBox(b, x - .11, x + .11, -.1, 3.36, 4.35, 4.57, WOOD); addBox(d, x - .17, x + .17, -.1, .35, 4.29, 4.63, DARK); }
    // Gabled porch over the lobby doors, on four timber posts.
    { const x0 = -3.6, x1 = 2.9, xm = (x0 + x1) / 2, z1 = 5.75, y0 = 3.05, y1 = 5.05, z0 = .2;
      for (const s of [-1, 1]) { const xe = s < 0 ? x0 : x1, N = [s * (y1 - y0), Math.abs(xe - xm), 0];
        b.pushQuad(0, [xe, y0 + .2, z1], [xe, y0 + .2, z0], [xm, y1 + .2, z0], [xm, y1 + .2, z1], 0x4c5154, N); b.pushQuad(0, [xe, y0, z1], [xe, y0, 3.65], [xm, y1, 3.65], [xm, y1, z1], WOOD, N.map(v => -v));
        b.pushQuad(0, [xe, y0, z1], [xe, y0 + .2, z1], [xm, y1 + .2, z1], [xm, y1, z1], DARK, [0, 0, 1]); b.pushQuad(0, [xe, y0, z1], [xe, y0 + .2, z1], [xe, y0 + .2, z0], [xe, y0, z0], DARK, [s, 0, 0]);
        addBox(b, xe - s * .55 - .12, xe - s * .55 + .12, -.1, y0 + .28, 5.1, 5.34, WOOD); addBox(d, xe - s * .55 - .18, xe - s * .55 + .18, -.1, .4, 5.04, 5.4, STONE); addStrut(b, [xe - s * .55, 2.3, 5.22], [xe - s * 1.6, 3.32, 5.22], .07, WOOD); }
      addBox(b, x0 + .4, x1 - .4, 3.2, 3.44, 5.12, 5.32, WOOD, 0, { bottom: true }); addBox(b, xm - .1, xm + .1, 3.44, 4.95, 5.14, 5.3, WOOD); for (const s of [-1, 1]) addStrut(d, [xm, 3.6, 5.22], [xm + s * 1.6, 4.05, 5.22], .06, WOOD);
      addBox(b, xm - 1.5, xm + 1.5, 2.68, 3.12, 5.2, 5.28, 0x4e6250, 0, { bottom: true }); // blank green name board
      d.pushQuad(0, [xm - 1.4, 2.74, 5.29], [xm + 1.4, 2.74, 5.29], [xm + 1.4, 2.78, 5.29], [xm - 1.4, 2.78, 5.29], 0xd6d1c2, [0, 0, 1]);
      b.pushQuad(GLOW, [xm - .25, 3.6, 4.2], [xm + .25, 3.6, 4.2], [xm + .25, 3.6, 4.7], [xm - .25, 3.6, 4.7], 0xffe6b8, [0, -1, 0]); addBox(b, xm - .3, xm + .3, 3.61, 3.8, 4.15, 4.75, DARK); }
    // Timber deck, steps to the path, ramp on the right, rails.
    addBox(b, -9.6, 9.6, -.16, 0, 3.6, 6.1, 0x8f7354, 0, { bottom: true }); addBox(b, -9.5, 9.5, -2.2, -.16, 3.6, 5.95, 0x6c675e, 0, { top: false });
    for (let z = 3.85; z < 6.1; z += .32) d.pushQuad(0, [-9.6, .005, z], [9.6, .005, z], [9.6, .005, z + .025], [-9.6, .005, z + .025], 0x5a4632, [0, 1, 0]);
    steps(b, -2.6, 1.9, 6.1, 8.2, -1.35, -.02, 6, 0xaaa396);
    b.pushQuad(0, [2.6, -.03, 6.1], [9.6, -1.1, 6.1], [9.6, -1.1, 7.6], [2.6, -.03, 7.6], 0xa39c90, [.15, 1, 0]); b.pushQuad(0, [2.6, -2.4, 7.6], [9.6, -2.4, 7.6], [9.6, -1.1, 7.6], [2.6, -.03, 7.6], 0x8f897e, [0, 0, 1]); b.pushQuad(0, [2.6, -2.4, 7.6], [2.6, -2.4, 6.1], [2.6, -.03, 6.1], [2.6, -.03, 7.6], 0x8f897e, [-1, 0, 0]); addBox(b, 9.6, 11, -2.4, -1.1, 6.1, 7.6, 0xa39c90);
    rail(d, [[-9.5, 0, 3.8], [-9.5, 0, 6], [-2.7, 0, 6]], { hex: 0x5b4a38 }); rail(d, [[2.7, 0, 6], [9.5, 0, 6], [9.5, 0, 3.8]], { hex: 0x5b4a38 }); rail(d, [[2.7, 0, 7.55], [9.5, -1.05, 7.55]], { hex: 0x5b5f60, gap: 1.7 });
    bench(L, -6.4, 4.2); bench(L, 6.2, 4.2);
    // Trail map board by the path: posts, small roof, ridge line and trails.
    place(L, { x: -6.6, y: -1.3, z: 8 }, ({ b, d }) => {
      for (const s of [-1, 1]) addBox(b, s * 1.75 - .09, s * 1.75 + .09, -1, 2.7, -.09, .09, WOOD); addBox(b, -1.66, 1.66, .75, 2.35, -.05, .05, 0xcfc9b4, 0, { bottom: true });
      shedRoof({ b, d }, { x0: -2.1, x1: 2.1, z0: -.45, z1: .45, y0: 2.55, yr: 2.85, t: .08, seam: 0 });
      const q = (p, hex, z = .06) => b.pushQuad(0, ...p.map(([x, y]) => [x, y, z]), hex, [0, 0, 1]);
      q([[-1.55, .85], [1.55, .85], [1.55, 1.35], [-1.55, 1.25]], 0x7f9168); q([[-1.55, 1.25], [-.5, 1.95], [.2, 1.6], [-.2, 1.2]], 0x5f7a5c, .065); q([[-.3, 1.2], [.55, 2.1], [1.1, 1.75], [1.55, 1.35]], 0x6f8768, .062);
      for (const [p, r] of [[[-1.2, 1], [-.5, 1.7]], [[-.2, .95], [.55, 1.85]], [[.55, 1.85], [1.3, 1.2]]]) d.pushQuad(0, [p[0], p[1], .075], [p[0] + .04, p[1], .075], [r[0] + .04, r[1], .075], [r[0], r[1], .075], 0xb5543c, [0, 0, 1]);
    });
    lamp(L, 3.4, 9.2, -1.4, 3.2); lamp(L, -3.6, 9.2, -1.4, 3.2);
  });
  const c = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h });
  const plat = [{ pts: boxPts(F, -9.6, 9.6, 3.6, 6.1), h: 0 }, ramp(boxPts(F, -2.6, 1.9, 6.1, 8.2), at(F, [0, 6.1]), 0, at(F, [0, 8.2]), -1.35), ramp(boxPts(F, 2.6, 9.6, 6.1, 7.6), at(F, [2.6, 7]), 0, at(F, [9.6, 7]), -1.1), { pts: boxPts(F, 9.6, 11, 6.1, 7.6), h: -1.1 }];
  return { L, plat, coll: [c(-9.6, 9.6, -4.7, 3.7, 5.9), c(-8.5, -4.7, 7.8, 8.2, 1.6)], poly: [[-11, -6.2], [11, -6.2], [11.4, 8], [4, 9.8], [-9.2, 9.8], [-11, 6]].map(p => at(F, p)) };
}
