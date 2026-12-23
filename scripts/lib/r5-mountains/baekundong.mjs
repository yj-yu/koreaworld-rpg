// Baegundong visitor support centre, Gayasan national park, at the foot of the Yonggigol trail.
// Position: the Baegundong district of the park at Gayasan Sikmulwon-gil, Suryun-myeon (tour listing at
// ktriptips.com/kor/tourspot/126023), set beside the mapped trail road west of the car park (OpenStreetMap,
// ODbL). The building is not in the map, so its exact spot is estimated.
// Estimated: plan 16 by 7 m, stone, timber and dark metal as usual for park buildings, tall lobby bay,
// porch, trail gate, map board, clean-shoe stand and colours. No published drawing was found.
// Frame: x along the front, +z toward the trail road in the south.
import { createLeveled, addBox, addStrut, addPolyFrustum, ribbon, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, faces, glazing, rail, bench, floor, steps, tone, rubble, shedRoof, lamp } from './parts.mjs';

export const F = { ry: -.03 };
const STONE = 0xa29a8d, WOOD = 0x8f6a49, LOG = 0x7d5b3f, PLASTER = 0xcfc8b8, ROOF = 0x4e5a56, DARK = 0x3b4142, GREEN = 0x4c6450;

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, emissive: [1, .77, .47], seed: 56 });
  place(L, F, L => {
    const { b, d } = L, X0 = -3, X1 = 8, Z0 = -3.6, Z1 = 3.2, H = 3.2, [f, r, k] = faces(X0, X1, Z0, Z1);
    // Low wing: stone plinth, lying boards, ranger counter window and display room.
    for (const [e, i] of [[f, 0], [r, 1], [k, 2]]) {
      e.quad(b, 0, e.len, -5, 0, .06, tone(STONE, .85)); rubble(L, e, { y0: 0, y1: 1, course: .34, len: .6, hex: STONE, seed: 5 + i, o: .05 }); e.bar(b, 0, e.len, 1, 1.1, 0, .11, 0xbab2a4); e.quad(b, 0, e.len, 1.1, H + .25, 0, WOOD);
      for (let y = 1.32; y < H + .2; y += .22) e.quad(d, 0, e.len, y, y + .022, .012, tone(WOOD, .66)); for (const s of [.08, e.len - .08]) e.bar(b, s - .1, s + .1, 1.1, H + .2, 0, .08, LOG);
    }
    glazing(L, f, { s0: .8, s1: 4.4, y0: 1.15, y1: 2.75, n: 3, o: .05, frame: 0x4f4034, lit: j => j < 2, rows: [] }); f.bar(b, .6, 4.6, 1.02, 1.14, 0, .42, 0x9b7a58); // counter shelf
    glazing(L, f, { s0: 6, s1: 9.9, y0: 1.35, y1: 2.75, n: 4, o: .05, frame: 0x4f4034, lit: j => j === 2, rows: [] }); glazing(L, r, { s0: 1.6, s1: 5.2, y0: 1.35, y1: 2.75, n: 3, o: .05, frame: 0x4f4034, rows: [] }); for (const s of [1.4, 5, 8.4]) glazing(L, k, { s0: s, s1: s + 1.5, y0: 2.1, y1: 2.8, n: 2, o: .05, frame: 0x4f4034, rows: [], near: true });
    shedRoof(L, { x0: X0 - .1, x1: X1 + .9, z0: -4.6, z1: 5.2, zr: -.4, y0: 2.95, yr: 5.15, y2: 3.12, hex: ROOF, under: 0x9a7b5a }); b.pushTri(0, [X1, H, Z0], [X1, H, Z1], [X1, 5.05, -.4], PLASTER, [1, 0, 0]); for (const z of [-2.2, -.4, 1.4]) addBox(b, X1, X1 + .08, H - .05, 5.05 - Math.abs(z + .4) * .48, z - .08, z + .08, LOG); addBox(b, X1, X1 + .1, H - .1, H + .1, Z0, Z1, LOG);
    for (const x of [-2.4, 1.2, 4.8, 8.4]) { addPolyFrustum(b, { cx: x, cz: 4.75, y0: -1.5, y1: 3.02, r0: .14, r1: .12, sides: 8, hex: LOG }); addPolyFrustum(d, { cx: x, cz: 4.75, y0: 0, y1: .22, r0: .24, r1: .2, sides: 8, hex: STONE }); addStrut(d, [x, 2.2, 4.75], [x, 3.25, 3.9], .06, LOG); } addBox(b, -2.6, 8.7, 2.86, 3.04, 4.65, 4.85, LOG, 0, { bottom: true });
    // Tall lobby bay with a one-way roof rising to the front.
    const T0 = -8, z0 = -4, z1 = 3.8, w = faces(T0, X0, z0, z1), top = z => 4.75 + (z - z0) / (z1 - z0) * 1.45;
    w.forEach((e, i) => { e.quad(b, 0, e.len, -5, 0, .06, tone(STONE, .85)); if (i === 0) return; rubble(L, e, { y0: 0, y1: i === 1 ? 3 : 4.75, course: .46, len: .8, hex: STONE, seed: 15 + i }); if (i === 1) e.quad(b, 0, e.len, 3, 4.75, 0, PLASTER); });
    for (const x of [T0, X0]) b.pushQuad(0, [x, 4.75, z0], [x, 4.75, z1], [x, top(z1), z1], [x, 4.75, z0], WOOD, [x < -4 ? -1 : 1, 0, 0]);
    const g = w[0]; for (const s of [0, 4.55]) { g.quad(b, s, s + .45, 0, 6.2, 0, STONE); rubble(L, g, { s0: s, s1: s + .45, y0: 0, y1: 6.1, course: .4, len: .6, seed: 30 + s, hex: STONE }); }
    glazing(L, g, { s0: .45, s1: 4.55, y0: .04, y1: 2.6, n: 4, o: -.06, frame: 0x4f4034, lit: j => j === 1 || j === 2, rows: [] }); g.bar(b, .45, 4.55, 2.6, 2.9, -.06, .14, LOG); glazing(L, g, { s0: .45, s1: 4.55, y0: 2.9, y1: 6, n: 4, o: -.06, frame: 0x4f4034, lit: j => j === 2, rows: [.5] }); g.bar(b, .45, 4.55, 6, 6.2, -.06, .05, LOG); for (const s of [2.4, 2.6]) g.bar(d, s - .02, s + .02, .85, 1.55, .02, .09, 0xc9ccca);
    { const a = T0 - .7, c = X0 + .7, za = z0 - .7, zb = z1 + 1.7, y = z => top(z) + .03, q = (h, hex, n) => b.pushQuad(0, [a, y(za) + h, za], [c, y(za) + h, za], [c, y(zb) + h, zb], [a, y(zb) + h, zb], hex, n); q(.26, ROOF, [0, 1, -.18]); q(0, 0x9a7b5a, [0, -1, .18]); for (const [z, n] of [[za, -1], [zb, 1]]) b.pushQuad(0, [a, y(z), z], [c, y(z), z], [c, y(z) + .26, z], [a, y(z) + .26, z], DARK, [0, 0, n]); for (const [x, n] of [[a, -1], [c, 1]]) b.pushQuad(0, [x, y(za), za], [x, y(zb), zb], [x, y(zb) + .26, zb], [x, y(za) + .26, za], DARK, [n, 0, 0]); for (let x = a + .5; x < c; x += .5) d.pushQuad(0, [x, y(za) + .275, za], [x + .04, y(za) + .275, za], [x + .04, y(zb) + .275, zb], [x, y(zb) + .275, zb], tone(ROOF, 1.2), [0, 1, -.18]); for (let x = a + .5; x < c; x += .8) addBox(d, x, x + .1, y(zb) - .22, y(zb) - .1, z1, zb - .1, LOG, 0, { bottom: true }); }
    // Slim glazed return and the west window of the lobby.
    glazing(L, w[3], { s0: 2.4, s1: 5.6, y0: 1.3, y1: 3.4, n: 3, o: .05, frame: 0x4f4034, lit: j => j === 1, rows: [.5] });
    g.bar(b, .7, 4.3, 2.62, 3.12, .16, .24, GREEN); // blank green name board
    // Stone paved forecourt with a low step, lamps under the eaves.
    addBox(b, -8.6, 8.7, -4.5, .02, 3.1, 6.2, 0xa79f92); for (let x = -7.6; x < 8.6; x += 1.2) d.pushQuad(0, [x, .028, 6.2], [x + .03, .028, 6.2], [x + .03, .028, 3.9], [x, .028, 3.9], 0x7b7469, [0, 1, 0]); d.pushQuad(0, [-8.6, .028, 5.05], [8.7, .028, 5.05], [8.7, .028, 5.02], [-8.6, .028, 5.02], 0x7b7469, [0, 1, 0]);
    for (const x of [-.6, 3, 6.6]) b.pushQuad(GLOW, [x - .16, 3.02, 4.1], [x + .16, 3.02, 4.1], [x + .16, 3.02, 4.4], [x - .16, 3.02, 4.4], 0xf0dfba, [0, -1, 0]); bench(L, 3, 3.9, .02); bench(L, 6.6, 3.9, .02);
    // Air blower stand for cleaning shoes, trail map board with a relief of the ridge.
    place(L, { x: -10.6, y: 1.4, z: 4.4, ry: .35 }, ({ b, d }) => { for (const s of [-1, 1]) addPolyFrustum(b, { cx: s * 1.7, cz: 0, y0: -1.6, y1: 2.5, r0: .12, r1: .1, sides: 7, hex: LOG }); addBox(b, -1.6, 1.6, .8, 2.2, -.06, .06, 0xc9c3b0, 0, { bottom: true }); shedRoof({ b, d }, { x0: -2.1, x1: 2.1, z0: -.5, z1: .5, y0: 2.4, yr: 2.8, t: .1, seam: 0, hex: ROOF }); const q = (p, hex, z) => b.pushQuad(0, ...p.map(([x, y]) => [x, y, z]), hex, [0, 0, 1]); q([[-1.5, .88], [1.5, .88], [1.5, 1.3], [-1.5, 1.5]], 0x7d8a64, .068); q([[-1.5, 1.35], [-.7, 1.9], [-.1, 1.65], [.1, 1.1]], 0x66795a, .074); q([[-.4, 1.2], [.5, 2.05], [.95, 1.75], [1.5, 1.2]], 0x71836a, .071); d.pushQuad(0, [-1.1, 1, .08], [-1.05, 1, .08], [.52, 1.95, .08], [.47, 1.95, .08], 0xb0543c, [0, 0, 1]); });
    place(L, { x: 8, y: .02, z: 5.3, ry: -.4 }, ({ b, d }) => { addBox(b, -.35, .35, -1.8, 1.25, -.25, .25, GREEN); addBox(b, -.42, .42, 1.25, 1.33, -.32, .32, DARK, 0, { bottom: true }); for (const s of [-.2, .2]) ribbon(d, [[s, 1, .26], [s, .5, .42], [s + .05, .25, .3]], .05, 0x2a2d2e); });
    // Timber trail gate beside the road; hikers pass under it going west.
    place(L, { x: 11.6, y: -1.5, z: 6.7, ry: Math.PI / 2 - .05 }, ({ b, d }) => { for (const s of [-1, 1]) { addBox(b, s * 1.7 - .32, s * 1.7 + .32, -1.6, .5, -.32, .32, STONE); addPolyFrustum(b, { cx: s * 1.7, cz: 0, y0: .5, y1: 3.5, r0: .19, r1: .16, sides: 9, hex: LOG }); addStrut(b, [s * 1.7, 2.5, 0], [s * .95, 3.3, 0], .08, LOG); } addBox(b, -2.3, 2.3, 3.3, 3.55, -.13, .13, LOG, 0, { bottom: true }); addBox(b, -1.3, 1.3, 2.62, 3.12, -.05, .05, GREEN, 0, { bottom: true }); for (const s of [-1, 1]) ribbon(d, [[s, 3.12, 0], [s, 3.3, 0]], .05, DARK, { across: [1, 0, 0] }); shedRoof({ b, d }, { x0: -2.6, x1: 2.6, z0: -.75, z1: .75, y0: 3.55, yr: 4.05, t: .12, hex: ROOF, seam: .5 }); });
    rail(b, [[-8.4, .02, 6.1], [-6.6, .02, 6.1]], { hex: LOG, gap: 1.8, r: .05 }); rail(b, [[8.6, .02, 3.4], [8.6, .02, 6.1], [5.2, .02, 6.1]], { hex: LOG, gap: 1.7, r: .05 }); lamp(L, 9.6, 6.4, -1, 3.4);
  });
  const c = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h });
  return { L, plat: [{ pts: boxPts(F, -8.6, 8.7, 3.8, 6.2), h: .02 }], coll: [c(-3, 8, -3.6, 3.2, 5.1), c(-8, -3, -4, 3.8, 6.2), c(7.6, 8.4, 4.9, 5.7, 1.4), c(-12.3, -9, 4, 4.9, 4), c(11.2, 12, 4.6, 5.4, 2.6), c(11.2, 12, 8, 8.8, 2.6)],
    poly: [[-9, -5], [9.2, -5], [12.8, 3.5], [12.8, 9], [10.5, 9], [9, 6.6], [-9, 6.6], [-12.8, 5.5], [-12.6, 3.4]].map(p => at(F, p)) };
}
