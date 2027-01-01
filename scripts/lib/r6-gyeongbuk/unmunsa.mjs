// Unmunsa, Cheongdo: the large new main hall, the wide open Manseru, the old main hall and its twin pagodas.
// Map (OpenStreetMap, ODbL): eave outlines 30 x 26.5 m, 35.5 x 21.5 m and 22 x 19 m, their places and angles.
// Recalled facts, not checked against a page: Manseru is a single storey open floor hall, one of the widest of its kind; the old hall is three by three bays, hip and
// gable roof with multi brackets, with two three storey pagodas 5.4 m high in front.
// Estimated: which outline is which hall (from size and order), bay widths, heights, podiums, stairs and colours.
import { createLeveled, addPolyFrustum, addBox } from '../leveled-kit.mjs';
import { place, boxPts, C } from './hanok.mjs';
import { hall, stairs, stoneBase, pagoda, P } from './temple.mjs';

const D = { x: 9.9, z: -48.2, ry: -.16 }, M = { x: 0, y: .45, z: 0, ry: -.161 }, B = { x: -49.2, z: .75, ry: -.083 };
export const SITE = { lat: 35.661282, lon: 128.96029, dem: 215.4, h: 14.2, near: 900 };
export const POLY = [[-61.5, -10.5], [-37.5, -8.5], [-19, -14.6], [-8.6, -39], [-4, -65.2], [28, -60], [23.6, -32], [20, -9], [16.8, 14.6], [-20, 8.8], [-38, 28], [-62, 26]];
const OLD = { ...P, post: 0x6f4a3c, green: 0x5f7b6c, greenDark: 0x4a6559, blue: 0x5b7180, red: 0x8a5647, door: 0x6d7c6c, soffit: 0x6f8175, plaster: 0xcabfa6 };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82 } }), open = { front: 'open', back: 'open', left: 'open', right: 'open' };
  place(L, D, () => {
    stoneBase(L, -13.4, 13.4, -11.4, 11.4, -4, 1.5); stairs(L, -2.4, 2.4, 11.46, 14.6, 0, 1.5);
    hall(L, { xs: [-11.6, -7.2, -2.6, 2.6, 7.2, 11.6], zs: [-9.6, -3.3, 3.3, 9.6], y0: 1.5, colH: 4.4, br: 1.4, over: 3.2, rise: 6.4, g: .46,
      sides: { front: 'door', right: ['wall', 'window', 'door'], left: ['door', 'window', 'wall'], back: 'wall' }, plaque: 3, r: .28, lift: .85, nu: 8, per: 2, gap: 1.35, raf: 2, leaves: 3, lattice: 'plain' });
  });
  place(L, M, () => {
    // Wide open floor hall on a low base: every inner post is seen.
    const xs = [-15.2, -10.9, -6.5, -2.2, 2.2, 6.5, 10.9, 15.2], zs = [-8, -2.8, 2.8, 8], fy = .95;
    stoneBase(L, -16.6, 16.6, -9.4, 9.4, -3, .3); addBox(L.b, -15.9, 15.9, fy - .28, fy, -8.7, 8.7, 0x81644d);
    for (const x of xs) for (const z of zs) addPolyFrustum(L.d, { cx: x, cz: z, y0: .3, y1: fy - .28, r0: .42, r1: .36, sides: 4, hex: C.granite, capTop: false, capBot: false });
    hall(L, { xs, zs, y0: fy, colH: 3.3, br: .55, over: 2.5, rise: 5, g: .42, sides: open, inner: true, footing: false, pal: OLD, plaque: 2.4, r: .25, lift: .6, nu: 8, per: 2.9, out: .5, gap: 1.4, raf: 3, head: .4, round: 6 });
    stairs(L, -1.4, 1.4, 9.46, 11, -.45, .3, { sides: false });
  });
  place(L, B, () => {
    const fy = 2.3;
    stoneBase(L, -9.2, 9.2, -7.8, 7.8, -5, fy); stairs(L, -1.6, 1.6, 7.86, 10.1, 1.1, fy);
    hall(L, { xs: [-7.6, -2.7, 2.7, 7.6], zs: [-6.2, -2.2, 2.2, 6.2], y0: fy, colH: 3.7, br: 1.2, over: 2.9, rise: 4.8, pal: OLD,
      sides: { front: 'door', right: ['wall', 'wall', 'door'], left: ['door', 'wall', 'wall'], back: ['wall', 'door', 'wall'] }, plaque: 2.2, r: .27, lift: .7, nu: 8, per: 1.7, gap: 1.3, raf: 2, leaves: 3, lattice: 'plain' });
    for (const x of [-6.2, 6.2]) pagoda(L, x, 18.4, 1.0, { H: 5.4, base: 2.7, bases: 2, finial: .24 });
  });
  return L;
}
export const COLL = () => [
  { pts: boxPts(D, -13.4, 13.4, -11.4, 11.4), h: 1.5 }, { pts: boxPts(D, -11.8, 11.8, -9.8, 9.8), h: 9 },
  { pts: boxPts(M, -16.6, 16.6, -9.4, 9.4), h: .75 }, { pts: boxPts(M, -15.9, 15.9, -8.7, 8.7), h: 1.4 },
  { pts: boxPts(B, -9.2, 9.2, -7.8, 7.8), h: 2.3 }, { pts: boxPts(B, -7.8, 7.8, -6.4, 6.4), h: 9 },
  ...[-6.2, 6.2].map(x => ({ pts: boxPts(B, x - 1.4, x + 1.4, 17, 19.8), h: 6 }))];
