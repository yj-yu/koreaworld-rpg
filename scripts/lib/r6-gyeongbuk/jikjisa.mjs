// Jikjisa, Gimcheon: main hall Daeungjeon, twin stone pagodas in its court and the Manseru pavilion.
// Map (OpenStreetMap, ODbL): eave outlines 23.4 x 17.5 m and 21 x 11.5 m, their places and angles.
// Known: hall of 1735, five by three bays, hip and gable roof, multi bracket; two three storey pagodas about 9 m
// high with restored finials stand in front (recalled facts; reference page not opened: https://encykorea.aks.ac.kr/Article/E0054540).
// Estimated: bay widths, heights, terraces, stairs, pavilion bays and colours. The terrace is taller than the real one
// because the game's ground slopes where the real court is level.
import { createLeveled } from '../leveled-kit.mjs';
import { place, boxPts } from './hanok.mjs';
import { hall, stairs, rubbleTerrace, stoneBase, pagoda, P } from './temple.mjs';

const H = { x: -.25, z: -.15, ry: .183 }, M = { x: 9.3, z: 49.8, ry: .222 };
export const SITE = { lat: 36.117025, lon: 128.004472, dem: 217, h: 11.6, near: 900 };
export const EXCL = [{ f: H, r: [-12.5, 12.5, -9.5, 25] }, { f: M, r: [-11.2, 11.2, -6.6, 6.6] }];
export const POLY = [[-13.8, -8], [10, -12.4], [14, 9], [16.5, 24], [22, 53], [-.6, 58.6], [-3.6, 46.2], [-9.5, 28], [-10.4, 11.4]];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82 } });
  place(L, H, () => {
    const fy = 1.3;
    stoneBase(L, -11, 11, -7.9, 7.9, -4, fy);
    rubbleTerrace(L, -15, 15, 7.9, 22.6, -6.5, -1.55, {});
    stairs(L, -2, 2, 7.96, 13.2, -1.55, fy, { down: .2 }); stairs(L, -2, 2, 22.66, 26.4, -4, -1.55);
    hall(L, { xs: [-8.9, -5.5, -1.95, 1.95, 5.5, 8.9], zs: [-6, -2.3, 2.3, 6].map(v => v * .98), y0: fy, colH: 3.9, br: 1.25, over: 2.75, rise: 4.5,
      sides: { front: 'door', right: ['wall', 'wall', 'door'], left: ['door', 'wall', 'wall'], back: 'wall' }, plaque: 2.4, lift: .75, nu: 8 });
    for (const x of [-9.2, 9.2]) pagoda(L, x, 16.4, -1.55, { H: 9, base: 3.1 });
  });
  place(L, M, () => {
    const y = -5.2;
    stoneBase(L, -9.2, 9.2, -4.5, 4.5, y - 3, y + .25);
    const xs = [-7.9, -4.9, -1.7, 1.7, 4.9, 7.9], zs = [-3.4, 0, 3.4], up = y + 2.95;
    for (const [i, x] of xs.entries()) for (const z of zs) L.b.pushQuad && post(L, x, z, y + .25, up - .3, i);
    floor(L, 8.7, 4.2, up);
    hall(L, { xs, zs, y0: up, colH: 2.7, br: .75, over: 2, rise: 3.1, sides: { front: 'open', back: 'open', left: 'open', right: 'open' }, plaque: 2, r: .2, per: 1.6, out: .6, nu: 6, gap: .75, inner: true, footing: false, lift: .55, head: .36 });
    rails(L, 8.55, 4.05, up);
  });
  return L;
}
import { addPolyFrustum, addBox } from '../leveled-kit.mjs';
import { balustrade } from './hanok.mjs';
function post({ b }, x, z, y0, y1) { addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0: .3, r1: .26, sides: 8, hex: P.post, capTop: false }); }
function floor({ b }, X, Z, y) { addBox(b, -X, X, y - .3, y, -Z, Z, 0x7a5a48); }
function rails(L, X, Z, y) { balustrade(L, [[-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z], [-X, y, Z]], { h: .8, gap: 3, wood: 0x84523f }); }
export const COLL = () => [
  { pts: boxPts(H, -11, 11, -7.9, 7.9), h: 1.3 }, { pts: boxPts(H, -9, 9, -6, 6), h: 9 }, { pts: boxPts(H, -15, 15, 7.9, 22.6), h: -1.55 },
  ...[-9.2, 9.2].map(x => ({ pts: boxPts(H, x - 1.7, x + 1.7, 14.7, 18.1), h: 5 }))];
