// Sangpunggyo stamp stop at the west head of the bridge between Sangju and Yecheon.
// The bridge line and side roads come from the map. The pavilion, booth place and sizes are estimated.
import { createLeveled, addBox, addStrut, ribbon, tube } from '../leveled-kit.mjs';
import { C, place, boxPts, at, tone, rect, floor, deck, booth, bike, racks, bench, board, nameStone, lamp, pump, woodRail, fingerPost } from './parts.mjs';

export const SITE = { base: [36.4978, 128.2665], off: [-62, 62], dem: 55.25, h: 4.9, r: 13, near: 900 };
const F = { ry: Math.PI + .41 };
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .86, .6], seed: 53 });
  place(L, F, L => {
    const { b, d } = L;
    floor(L, -10.5, 10.5, -5.5, 6, { y: .08, hex: 0xa39f94, y0: -2.5 });
    rect(b, -10.5, 10.5, 4.9, 5.05, .105, C.blue);
    booth(L, { x: -2.2, y: .08, z: 1.4 });
    // Square rest pavilion: raised floor, four round posts, hipped shingle roof with a finial.
    { const x = 5.6, z = -1.4, h = 2.3, ey = 3.15, R = 3.15, y = .55;
      place(L, { x, z }, L => {
        deck(L, -h, h, -h, h, { y, y0: -.2, step: 2.3 });
        for (const i of [-1, 1]) for (const j of [-1, 1]) { tube(b, [[i * 2.05, y, j * 2.05], [i * 2.05, 3.2, j * 2.05]], .13, C.log, { sides: 8 }); addBox(b, i * 2.05 - .22, i * 2.05 + .22, -.1, .2, j * 2.05 - .22, j * 2.05 + .22, C.granite); }
        for (const s of [-1, 1]) { addBox(b, -2.4, 2.4, 2.95, 3.17, s * 2.05 - .09, s * 2.05 + .09, C.woodDark, 0, { bottom: true }); addBox(b, s * 2.05 - .09, s * 2.05 + .09, 2.95, 3.17, -2.4, 2.4, C.woodDark, 0, { bottom: true }); }
        const lift = u => .22 * Math.abs(u) ** 2.4, top = 4.62;
        for (let k = 0; k < 4; k++) place(L, { ry: k * Math.PI / 2 }, () => { const n = 6;
          for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, c = -1 + 2 * (i + 1) / n, P = (u, t, dy = 0) => [u * R * t, ey + lift(u) * t + (top - ey) * (1 - t) ** 1.25 + dy, R * t];
            for (const [t0, t1] of [[1, .55], [.55, .06]]) { b.pushQuad(0, P(a, t0, .12), P(c, t0, .12), P(c, t1, .12), P(a, t1, .12), t0 === 1 ? 0x5d5750 : 0x645e56, [0, 1, .5]); }
            b.pushQuad(0, P(a, 1, -.02), P(c, 1, -.02), P(c, .3, -.02), P(a, .3, -.02), C.wood, [0, -1, 0]); b.pushQuad(0, P(a, 1, -.02), P(c, 1, -.02), P(c, 1, .12), P(a, 1, .12), C.woodDark, [0, 0, 1]);
            for (const t of [.88, .76, .64, .52, .4, .28]) ribbon(d, [P(a, t, .165), P(c, t, .165)], .035, 0x46423d, { across: [0, .5, .85] }); }
          for (let i = 0; i < 9; i++) { const u = -.9 + i * .225; addStrut(d, [u * R * .98, ey + lift(u) - .08, R * .98], [u * R * .6, 3.5, R * .6], .045, C.log); }
          const c = u => [u * R, ey + lift(1) * u + (top - ey) * (1 - u) ** 1.25 + .15, u * R]; tube(b, [c(1), c(.7), c(.4), c(.06)], .08, 0x4c4741, { sides: 5 }); });
        tube(b, [[0, 4.6, 0], [0, 4.95, 0]], t => .2 - t * .12, 0x4c4741, { sides: 8 });
        woodRail(L, [[-2.05, y, 2.05], [-2.05, y, -2.05], [2.05, y, -2.05], [2.05, y, 2.05]], { h: .75, gap: 2 });
        for (const [px, pz, w, q] of [[0, -1.75, 3.4, 0], [-1.75, 0, 0, 2.8], [1.75, 0, 0, 2.8]]) addBox(b, px - (w / 2 || .2), px + (w / 2 || .2), y + .4, y + .46, pz - (q / 2 || .2), pz + (q / 2 || .2), C.wood, 0, { bottom: true });
        addBox(b, -.9, .9, .05, .32, 2.3, 2.65, C.granite); }); }
    nameStone(L, { x: -6.4, y: .08, z: .8, ry: -.1 }, { w: 2.5, h: 1.5, t: .65, name: '상풍교', size: .44 });
    racks(L, -9.4, 5, -3.6, 1.1); bike(L, -9.22, -3.55, 0xb34a32); bike(L, -7.02, -3.55, 0x2e3437); bike(L, -5.92, -3.55, 0xc9c6bd, Math.PI);
    board(L, { x: -2.2, y: .08, z: -4.4 }, { w: 2.8, h: 1.5, title: '낙동강 자전거길', frame: 0x44525a, lines: [{ pts: [[.5, 1], [.46, .75], [.55, .6], [.42, .4], [.5, .2], [.44, 0]], hex: 0x6f9fc0, t: .12 }, { pts: [[.55, 1], [.51, .75], [.6, .6], [.47, .4], [.55, .2], [.49, 0]], hex: C.red, t: .035 }, { pts: [[.3, .55], [.62, .72]], hex: C.dark, t: .04 }] });
    fingerPost(L, { x: .6, y: .08, z: 4.1 }); bench(L, 1.1, -2.4, 1.7, .08, true); pump(L, -4, 3.4); lamp(L, -10, 1.8, 4);
    for (let i = 0; i < 7; i++) { const x = -10 + i * 3.33; addBox(b, x - .07, x + .07, 0, .85, 5.55, 5.69, C.woodDark); d.pushQuad(0, [x - .07, .62, 5.695], [x + .07, .62, 5.695], [x + .07, .7, 5.695], [x - .07, .7, 5.695], C.cream, [0, 0, 1]); }
  });
  return L;
}
export const coll = [[-10.5, 10.5, -5.5, 6, .08], [-2.9, -1.5, .7, 1.9, 2.8], [3.3, 7.9, -3.7, .9, .55], [-7.8, -5, .3, 1.3, 1.7], [-3.7, -.7, -4.55, -4.25, 2.5]].map(([a, c, e, f, h]) => ({ pts: boxPts(F, a, c, e, f), h }));
export const poly = [[-10.5, -5.5], [10.5, -5.5], [10.5, 6], [-10.5, 6]].map(p => at(F, p));
