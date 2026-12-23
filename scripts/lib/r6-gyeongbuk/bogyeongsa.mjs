// Bogyeongsa, Pohang: gate of the Four Kings, Jeokgwangjeon and Daeungjeon in one line up the slope.
// Map (OpenStreetMap, ODbL): three eave outlines in line, 10 x 7, 12 x 9 and 15 x 10 m, their places and angles.
// Known: Jeokgwangjeon, three by two bays, gable roof with multi brackets, on a dressed stone base; Daeungjeon behind it has a
// hip and gable roof; the gate, the five storey pagoda and the two halls follow each other (recalled facts; reference page not opened: https://encykorea.aks.ac.kr/Article/E0023210).
// Estimated: which outline is which (from size and order), bay widths, heights, terraces, stairs, windows and colours.
// The five storey pagoda is a model of its own, so its spot in the court is left free.
import { createLeveled, addBox } from '../leveled-kit.mjs';
import { place, boxPts } from './hanok.mjs';
import { hall, stairs, stoneBase, rubbleTerrace, P } from './temple.mjs';

const D = { x: -.1, y: 3.3, z: -26, ry: -.147 }, J = { x: 0, y: .6, z: .2, ry: -.1 }, G = { x: -3.5, y: -2.85, z: 22.6, ry: -.1 };
export const SITE = { lat: 36.252228, lon: 129.317842, dem: 108.6, h: 12, near: 800 };
export const POLY = [[-7.9, -33], [8.6, -30.6], [7.2, -20], [7.2, 5.6], [2.4, 27], [-9.4, 26], [-8.4, 18.6], [-6.8, 4.4], [-9, -20.5]];
const OLD = { ...P, post: 0x6d4839, green: 0x587566, greenDark: 0x465f54, blue: 0x56707f, red: 0x855243, door: 0x66776a, soffit: 0x697e72, plaster: 0xccc1a8, board: 0x84523f };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82 } });
  place(L, J, () => {
    stoneBase(L, -5.7, 5.7, -4, 4, -4, 0); stairs(L, -1.3, 1.3, 4.06, 6, -1.15, 0);
    hall(L, { xs: [-4.45, -1.6, 1.6, 4.45], zs: [-2.75, 0, 2.75], y0: 0, colH: 3.1, br: 1.05, over: 1.85, rise: 3, kind: 'matbae', pal: OLD, plaque: 1.7, r: .24, lift: .35, per: 1.05, gap: .52, raf: .6, out: .75,
      sides: { front: 'door', right: ['wall', 'door'], left: ['door', 'wall'], back: ['wall', 'window', 'wall'] } });
    // Low stone blocks either side of the middle door.
    for (const s of [-1, 1]) addBox(L.b, s * 1.6 - .2, s * 1.6 + .2, 0, .3, 2.85, 3.5, 0xaaa499);
  });
  place(L, D, () => {
    rubbleTerrace(L, -10, 10, 4.4, 7.6, -5, -1, { seed: 9 }); stairs(L, -1.6, 1.6, 7.66, 9.6, -1.95, -1, { down: 1 });
    stoneBase(L, -6.6, 6.6, -4.2, 4.4, -4, 0); stairs(L, -1.4, 1.4, 4.46, 6, -1, 0, { down: .1 });
    hall(L, { xs: [-5.4, -1.95, 1.95, 5.4], zs: [-3, 0, 3], y0: 0, colH: 3.4, br: 1.1, over: 2.1, rise: 3.5, plaque: 2, r: .25, lift: .6, per: 1.05, gap: .55, raf: .6, out: .8,
      sides: { front: 'door', right: ['wall', 'door'], left: ['door', 'wall'], back: 'wall' } });
  });
  place(L, G, () => {
    stoneBase(L, -4.6, 4.6, -2.8, 2.8, -3, 0);
    hall(L, { xs: [-3.7, -1.3, 1.3, 3.7], zs: [-1.95, 0, 1.95], y0: 0, colH: 2.9, br: .55, over: 1.6, rise: 2.4, kind: 'matbae', pal: OLD, plaque: 1.5, r: .2, lift: .3, per: 1.2, gap: .6, raf: .7, out: .5, inner: true,
      sides: { front: ['wall', 'open', 'wall'], back: ['wall', 'open', 'wall'], left: 'wall', right: 'wall' } });
    // Dark red pales in front of the guardians, walls of the passage.
    for (const s of [-1, 1]) { const x = s * 1.32; L.b.pushQuad(0, [x, 0, -1.9], [x, 0, 1.9], [x, .8, 1.9], [x, .8, -1.9], OLD.post, [-s, 0, 0]); addBox(L.b, x - .05, x + .05, 2.2, 2.35, -1.9, 1.9, OLD.post); for (let i = 0; i < 9; i++) { const z = -1.7 + i * .425; L.d.pushQuad(0, [x, .8, z - .04], [x, .8, z + .04], [x, 2.2, z + .04], [x, 2.2, z - .04], OLD.red, [-s, 0, 0]); } addBox(L.b, s * 2.5 - .75, s * 2.5 + .75, 0, 2.3, -.8, .8, s > 0 ? 0x4d5f66 : 0x6c4a3f); }
  });
  return L;
}
export const COLL = () => [
  { pts: boxPts(J, -5.7, 5.7, -4, 4), h: .6 }, { pts: boxPts(J, -4.6, 4.6, -2.9, 2.9), h: 8 },
  { pts: boxPts(D, -10, 10, 4.4, 7.6), h: 2.3 }, { pts: boxPts(D, -6.6, 6.6, -4.2, 4.4), h: 3.3 }, { pts: boxPts(D, -5.6, 5.6, -3.2, 3.2), h: 11 },
  { pts: boxPts(G, -3.9, -1.3, -2.1, 2.1), h: 2 }, { pts: boxPts(G, 1.3, 3.9, -2.1, 2.1), h: 2 }];
