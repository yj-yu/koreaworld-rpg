// Changnyeong Haman weir stamp stop, on a railed lookout at the south end of the weir road.
// The weir road, the control building beside it and their angle come from the map. The lookout form,
// furniture and all sizes are estimated; the big building nearby stays the map building.
import { createLeveled, addBox, addStrut, ribbon, tube, GLASS } from '../leveled-kit.mjs';
import { C, place, boxPts, at, tone, rect, floor, faces, booth, bike, racks, bench, board, nameStone, lamp, pump, steelRail } from './parts.mjs';

export const SITE = { base: [35.3780, 128.5530], off: [-161, 48], dem: 17.7, h: 3.9, r: 12, near: 900 };
const F = { ry: -.332 };
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .86, .6], seed: 52 });
  place(L, F, L => {
    const { b, d } = L;
    // Concrete lookout: wall down to the bank with cast joints, timber boards along the rail.
    floor(L, -9, 9, -5, 5, { y: .08, y0: -5, side: 0xaeaba3 });
    for (const e of faces(-9, 9, -5, 5)) { for (let s = 2.25; s < e.len; s += 2.25) e.quad(b, s - .03, s + .03, -5, -.1, .015, 0x85837d); e.bar(b, 0, e.len, -.42, -.12, 0, .1, 0xbab7ae); }
    for (let i = 0; i < 9; i++) rect(b, -8.7 + i * 1.94, -8.7 + (i + 1) * 1.94, -4.7, -1.8, .11, tone(C.wood, i % 2 ? 1.06 : .98)); for (let z = -4.55; z < -1.8; z += .15) rect(d, -8.7, 8.75, z - .006, z + .006, .122, tone(C.wood, .55));
    steelRail(L, [[-8.85, .08, 3], [-8.85, .08, -4.85], [8.85, .08, -4.85], [8.85, .08, 4.8], [4.5, .08, 4.8]]);
    booth(L, { x: -4.6, y: .08, z: .6 });
    nameStone(L, { x: -1, y: .08, z: .3 }, { w: 3, h: 1.45, t: .7, name: '창녕함안보', size: .38 });
    // Two coin viewers toward the weir.
    for (const x of [-5.6, .6, 6.8]) { addStrut(b, [x, .1, -4.2], [x, 1.25, -4.2], .06, C.steel); addBox(b, x - .2, x + .2, 1.22, 1.5, -4.45, -4, 0x5e6d74, 0, { bottom: true }); for (const s of [-1, 1]) tube(b, [[x + s * .09, 1.38, -4.42], [x + s * .09, 1.4, -4.72]], .06, C.dark, { sides: 6 }); d.pushQuad(GLASS, [x - .1, 1.3, -3.995], [x + .1, 1.3, -3.995], [x + .1, 1.42, -3.995], [x - .1, 1.42, -3.995], C.glass, [0, 0, 1]); }
    // White steel canopy bent like a wing, over two benches.
    const wing = [[-3.4, 3.35], [-2.4, 3.08], [-1.2, 3], [0, 3.1], [1.1, 3.4], [2, 3.8]], X0 = 2.2, X1 = 8.2;
    for (let i = 0; i + 1 < wing.length; i++) { const [p, q] = [wing[i], wing[i + 1]], s = -(q[1] - p[1]) / (q[0] - p[0]); for (const [t, n, hex] of [[.1, 1, C.cream], [0, -1, 0xc3c1b8]]) b.pushQuad(0, [X0, p[1] + t, p[0]], [X1, p[1] + t, p[0]], [X1, q[1] + t, q[0]], [X0, q[1] + t, q[0]], hex, [0, n, s * n]); for (const [x, n] of [[X0, -1], [X1, 1]]) b.pushQuad(0, [x, p[1], p[0]], [x, q[1], q[0]], [x, q[1] + .1, q[0]], [x, p[1] + .1, p[0]], C.steel, [n, 0, 0]); for (let k = 1; k < 8; k++) { const x = X0 + (X1 - X0) * k / 8; ribbon(d, [[x, p[1] + .11, p[0]], [x, q[1] + .11, q[0]]], .04, 0xa0a3a0, { across: [1, 0, 0] }); }
      for (const x of [3.4, 7]) addStrut(b, [x, p[1] - .06, p[0]], [x, q[1] - .06, q[0]], .06, C.dark); }
    for (const [z, y, n] of [[-3.4, 3.35, -1], [2, 3.8, 1]]) b.pushQuad(0, [X0, y, z], [X1, y, z], [X1, y + .1, z], [X0, y + .1, z], C.steel, [0, 0, n]);
    for (const x of [3.4, 7]) { addStrut(b, [x, .08, -.8], [x, 2.95, -.8], .1, C.dark); addStrut(b, [x, 2.1, -.8], [x, 3.12, .4], .05, C.dark); addStrut(b, [x, 2.1, -.8], [x, 3, -2.1], .05, C.dark); addBox(b, x - .24, x + .24, .08, .17, -1.04, -.56, C.steel); }
    bench(L, 5.2, -.35, 2.6, .08, true); bench(L, 5.2, -2.2, 2.6, .08);
    racks(L, 2.8, 4, 3.3, 1.2); bike(L, 2.98, 3.35, 0xb9b5a6); bike(L, 5.38, 3.35, C.blue);
    board(L, { x: -7.9, y: .08, z: 1.6, ry: .5 }, { w: 1.9, h: 1.25, frame: 0x44525a, ground: 0xc6cfc6, lines: [{ pts: [[0, .7], [.3, .6], [.55, .62], [1, .4]], hex: 0x6f9fc0, t: .18 }, { pts: [[.5, .2], [.58, .9]], hex: C.dark, t: .05 }, { pts: [[0, .45], [.3, .42], [.54, .42], [1, .2]], hex: C.red, t: .03 }] });
    pump(L, -6.6, 3.6); lamp(L, -8.6, 4.5, 4, -1); lamp(L, 8.6, -4.6, 4);
  });
  return L;
}
export const coll = [[-9, 9, -5, 5, .08], [-5.3, -3.9, -.1, 1.1, 2.8], [-2.7, .7, -.2, .8, 1.7], [3.9, 6.5, -.7, 0, 1], [3.2, 3.6, -1, -.6, 3], [6.8, 7.2, -1, -.6, 3], [-9, 9, -5, -4.75, 1.2], [8.75, 9, -4.75, 5, 1.2], [-9, -8.75, -4.75, 3, 1.2]].map(([a, c, e, f, h]) => ({ pts: boxPts(F, a, c, e, f), h }));
export const poly = [[-9, -5], [9, -5], [9, 5], [-9, 5]].map(p => at(F, p));
