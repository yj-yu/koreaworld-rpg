// Trail entrance of Mireuksan above the end of the Yonghwasa road in Tongyeong.
// The road end, side roads and slope come from the map and terrain model. The stone terrace, guide hut,
// gate, boards and all sizes are estimated.
import { createLeveled, addBox, addStrut } from '../leveled-kit.mjs';
import { C, place, boxPts, at, tone, rect, floor, faces, stones, steps, bench, board, gable, opening, cladding, logGate, fingerPost, woodRail, steelRail, lamp, nameStone } from './parts.mjs';

export const SITE = { base: [34.8219, 128.4146], off: [5, 50], dem: 85.3, h: 4.7, r: 22, near: 900 };
const F = { ry: Math.PI };
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .84, .56], seed: 54 });
  place(L, F, L => {
    const { b, d } = L, x0 = -9, x1 = 8, z0 = -10, z1 = 10;
    floor(L, x0, x1, z0, z1, { y: .06, y0: -.12, hex: 0xa1977f, joint: 60 }); addBox(b, x0 + .05, x1 - .05, -4.5, -.12, z0 + .05, z1 - .05, C.stone, 0, { top: false });
    // Dry stone front of the terrace with a granite cap, open at the stairs.
    const [f, r, , l] = faces(x0, x1, z0, z1); for (const [e, s] of [[f, 1], [r, 5], [l, 9]]) stones(L, e, -4, -.12, { seed: s, h: .52 });
    for (const [a, c] of [[x0, 1.2], [5.2, x1]]) addBox(b, a, c, .04, .2, z1 - .4, z1 + .06, tone(C.granite, 1.08));
    steps(L, 1.4, 5, z1 + .06, .06, z1 + 5.4, -1.95, { n: 12 });
    for (const x of [1.4, 5]) steelRail(L, [[x, .06, z1 + .06], [x, -1.95, z1 + 5.4]], { hex: 0x8a8f8e, h: .95 });
    steelRail(L, [[1.1, .2, z1 - .15], [x0 + .15, .2, z1 - .15], [x0 + .15, .06, z0 + 1]], { hex: 0x8a8f8e, h: 1 });
    // Guide hut: timber boarded, shingled gable, counter window toward the yard.
    { const a = -8, c = -3.6, e0 = -.6, e1 = 2.8, y = .22, H = 2.75; addBox(b, a - .15, c + .15, -.3, y, e0 - .15, e1 + .15, C.granite);
      const E = faces(a, c, e0, e1); E.forEach((e, i) => { e.quad(b, 0, e.len, y, y + H, 0, i % 2 ? 0xa3805e : C.wood); cladding(d, e, y, y + H, C.wood); for (const s of [0, e.len - .14]) e.bar(b, s, s + .14, y, y + H, 0, .04, C.woodDark); });
      const front = E[0].p(0, 0)[0] < E[0].p(1, 0)[0] ? s => s : s => E[0].len - s, o = (s, t) => [Math.min(front(s), front(t)), Math.max(front(s), front(t))];
      opening(L, E[0], ...o(.5, 2.4), y + .95, y + 2, { lit: true, bars: 1 }); opening(L, E[0], ...o(3, 3.9), y, y + 2.1, { door: true, bars: 0 }); E[0].bar(b, ...o(.35, 2.55), y + .78, y + .85, 0, .38, 0xb99a74);
      opening(L, E[1], 1.1, 2.3, y + 1, y + 2, { bars: 1 }); opening(L, E[3], 1.1, 2.3, y + 1, y + 2, { bars: 1 });
      gable(L, a, c, e0, e1, y + H, 1.15, { over: .75, end: .5, wall: 0xa3805e }); addBox(b, a + .6, a + 2.8, y + 2.2, y + 2.55, e1 + .02, e1 + .08, C.brown, 0, { bottom: true }); }
    logGate(L, { x: 3.2, y: .06, z: -6.5 }, { w: 3.6, name: '미륵산', size: .4 });
    // Log steps lead off between rope rails.
    for (let i = 0; i < 7; i++) { const z = z0 - i * 1.15, y = .06 + i * .07; rect(b, 1.9, 4.5, z - 1.15, z, y, tone(C.earth, 1 + (i % 2) * .04)); addBox(b, 1.8, 4.6, y - .6, y + .03, z - .09, z + .09, C.log); for (const [x, s] of [[1.9, -1], [4.5, 1]]) b.pushQuad(0, [x, y - 1.4, z - 1.15], [x, y - 1.4, z], [x, y, z], [x, y, z - 1.15], C.earth, [s, 0, 0]); }
    for (const x of [1.65, 4.75]) woodRail(L, [[x, .06, z0 + .2], [x, .5, z0 - 8]], { rope: true, h: 1, gap: 2 });
    board(L, { x: -1, y: .06, z: -5.2, ry: .15 }, { w: 3.2, h: 1.8, y0: .8, title: '한려해상국립공원', roof: true, ground: 0xb9c3a0, lines: [{ pts: [[0, .15], [.2, .3], [.35, .2], [.5, .28], [1, .1]], hex: 0x6f9fc0, t: .16 }, { pts: [[.2, .9], [.3, .7], [.42, .72], [.5, .55]], hex: C.red, t: .03 }, { pts: [[.75, .85], [.62, .75], [.5, .55]], hex: 0xc58a2e, t: .03 }] });
    nameStone(L, { x: 6.5, y: .06, z: 5.8, ry: -.35 }, { w: 1.7, h: 1.9, t: .6, name: '미륵산', size: .36 });
    fingerPost(L, { x: 6.6, y: .06, z: -4.6 }); bench(L, -6, -5.4, 2, .06, true); bench(L, -6.4, 6.6, 2, .06); lamp(L, 7.4, 9, 4, -1);
  });
  return L;
}
export const coll = [[-8, -3.6, -.6, 2.8, 4], [1.2, 1.55, -6.7, -6.3, 3.2], [4.85, 5.2, -6.7, -6.3, 3.2], [-2.7, .7, -5.6, -4.8, 2.8], [5.6, 7.4, 5.2, 6.4, 2]].concat([[-9, 8, -10, 10, .06]], Array.from({ length: 6 }, (_, i) => [1.4, 5, 10.06 + i * .89, 10.95 + i * .89, -.19 - i * .335]), Array.from({ length: 4 }, (_, i) => [1.9, 4.5, -12.01 - i * 2.01, -10 - i * 2.01, .1 + i * .12])).map(([a, c, e, f, h]) => ({ pts: boxPts(F, a, c, e, f), h: +h.toFixed(2) }));
export const poly = [[-9, -10], [1.6, -10], [1.6, -18], [4.8, -18], [4.8, -10], [8, -10], [8, 10], [5.2, 10], [5.2, 15.4], [1.2, 15.4], [1.2, 10], [-9, 10]].map(p => at(F, p));
