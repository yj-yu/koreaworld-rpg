// Eulsukdo stamp stop at the river end of the Nakdong bike path, by the barrage road junction.
// The junction, road angle and neighbours come from the map. Furniture, stone and sizes are estimated.
import { createLeveled, addBox, addStrut, ribbon } from '../leveled-kit.mjs';
import { C, place, boxPts, at, tone, rect, floor, booth, bike, racks, bench, board, nameStone, lamp, pump, tufts } from './parts.mjs';

export const SITE = { base: [35.1072, 128.9481], off: [8, -86], dem: 11, h: 4.4, r: 13, near: 900 };
const F = { ry: -.174 };
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .86, .6], seed: 51 });
  place(L, F, L => {
    const { b, d } = L;
    floor(L, -11, 11, -6, 7, { y: .1 });
    rect(b, -11, 11, 5.6, 5.78, .125, C.blue); rect(b, -10.8, 10.8, 3.4, 3.46, .125, 0xc9c5b8);
    booth(L, { x: -1.6, y: .1, z: 1.2 });
    nameStone(L, { x: -6.4, y: .1, z: .6, ry: .12 }, { w: 3.5, h: 1.75, t: .75, name: '낙동강하굿둑', size: .38 });
    // Shelter with a thin roof that lifts toward the river, on four leaning posts.
    const X0 = 1.9, X1 = 9.9, P = (x, u) => 2.75 + u * .75, prof = [[-4.9, 0], [-2.6, .35], [.2, 1]];
    for (let i = 0; i < 2; i++) { const [p, q] = [prof[i], prof[i + 1]]; for (const [t, hex, n] of [[.14, C.cream, 1], [0, 0xa9835c, -1]]) b.pushQuad(0, [X0, P(0, p[1]) + t, p[0]], [X1, P(0, p[1]) + t, p[0]], [X1, P(0, q[1]) + t, q[0]], [X0, P(0, q[1]) + t, q[0]], hex, [0, n, -.2 * n]); for (const [x, n] of [[X0, -1], [X1, 1]]) b.pushQuad(0, [x, P(0, p[1]), p[0]], [x, P(0, q[1]), q[0]], [x, P(0, q[1]) + .14, q[0]], [x, P(0, p[1]) + .14, p[0]], C.steel, [n, 0, 0]);
      for (let k = 1; k < 10; k++) { const x = X0 + (X1 - X0) * k / 10; ribbon(d, [[x, P(0, p[1]) + .15, p[0]], [x, P(0, q[1]) + .15, q[0]]], .05, 0x9ba0a0, { across: [1, 0, 0] }); ribbon(d, [[x, P(0, p[1]) - .01, p[0]], [x, P(0, q[1]) - .01, q[0]]], .03, 0x6d523b, { across: [1, 0, 0] }); } }
    for (const [z, u, n] of [[-4.9, 0, -1], [.2, 1, 1]]) b.pushQuad(0, [X0, P(0, u), z], [X1, P(0, u), z], [X1, P(0, u) + .14, z], [X0, P(0, u) + .14, z], C.steel, [0, 0, n]);
    for (const x of [X0 + 1, (X0 + X1) / 2, X1 - 1]) { addStrut(b, [x, .1, -3.7], [x, 2.75, -4.4], .07, C.dark); addStrut(b, [x, .1, -3.5], [x, 3.32, -.5], .07, C.dark); addBox(b, x - .2, x + .2, .1, .2, -3.85, -3.35, C.steel); }
    // Slatted wind screen on the back, benches in front of it.
    for (let i = 0; i < 9; i++) addBox(i % 2 ? d : b, X0 + 1.05, X1 - 1.05, .5 + i * .19, .6 + i * .19, -4.1, -4.05, tone(C.wood, i % 3 ? 1 : .88), 0, { bottom: true });
    bench(L, 4.3, -2.7, 2.2, .1); bench(L, 7.5, -2.7, 2.2, .1);
    racks(L, 2.2, 7, 2, 1.15); bike(L, 2.38, 2.05, C.blue); bike(L, 5.83, 2.05, 0xc9c6bd); bike(L, 8.13, 2.05, 0x2e3437, Math.PI);
    board(L, { x: -4.2, y: .1, z: -4.6 }, { w: 3.4, h: 1.7, title: '낙동강 자전거길', frame: 0x44525a, lines: [{ pts: [[.08, .92], [.2, .74], [.16, .56], [.3, .44], [.42, .46], [.52, .3], [.6, .28], [.66, .08]], hex: 0x6f9fc0, t: .1 }, { pts: [[.11, .92], [.23, .74], [.19, .56], [.3, .49], [.42, .51], [.54, .35], [.62, .31], [.69, .08]], hex: C.red, t: .035 }] });
    pump(L, .3, -4.6); lamp(L, -9.8, -5.2, 4.2); lamp(L, 10.5, -5.2, 4.2);
    tufts(L, [[-8.8, -5.2, 1.2], [-8.1, -4.9, 1], [-7.3, -5.3, 1.25], [-9.9, -4.1, 1], [-6.7, -5, .9]]); addBox(b, -10.4, -6.4, .1, .32, -5.7, -5.55, C.stone); addBox(b, -10.4, -6.4, .1, .32, -4.45, -4.3, C.stone); rect(b, -10.4, -6.4, -5.55, -4.45, .2, C.earth);
    for (let i = 0; i < 7; i++) { const x = -10 + i * 3.33; addBox(b, x - .07, x + .07, .1, .95, 6.5, 6.64, C.dark); rect(d, x - .07, x + .07, 6.5, 6.64, .955, 0xc9b752); d.pushQuad(0, [x - .07, .7, 6.645], [x + .07, .7, 6.645], [x + .07, .8, 6.645], [x - .07, .8, 6.645], 0xc9b752, [0, 0, 1]); }
  });
  return L;
}
export const coll = [[-11, 11, -6, 7, .1], [-2.3, -.9, .5, 1.6, 2.8], [-8.3, -4.5, -.2, 1.3, 1.9], [2.9, 8.9, -4.2, -2.4, 2.4], [-6, -2.4, -4.8, -4.4, 2.6]].map(([a, c, e, f, h]) => ({ pts: boxPts(F, a, c, e, f), h }));
export const poly = [[-11, -6], [11, -6], [11, 7], [-11, 7]].map(p => at(F, p));
