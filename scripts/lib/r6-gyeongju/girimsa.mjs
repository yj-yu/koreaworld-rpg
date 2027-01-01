// Girimsa: the main hall Daejeokgwangjeon (Treasure 833) with Jinnamnu and the two small halls beside it.
// Published: main hall 5 by 3 bays, gable roof with wind boards, multi-bracket rows with 3 outer steps,
// flower lattice front (4 leaves a bay, 3 at the corners), plank doors behind (encykorea.aks.ac.kr
// E0008201). Roof outlines: OpenStreetMap (ODbL). Which outline belongs to which hall follows from
// size and place. Estimated: all heights, bay widths, colours, the side halls and the front pavilion.
import { createLeveled } from '../leveled-kit.mjs';
import { place, boxPts } from './hanok.mjs';
import { hall } from './halls.mjs';
import { P } from './parts.mjs';

const old = { wood: 0x7a6450, board: 0x5f6d60, arm: 0x7b8573, tip: 0xb79a6c, plaster: 0xcbbfa6, paper: 0xd2c4a4, bar: 0x8c7352, frame: 0x6a5442 };
export const F = {
  main: { x: 0, z: 0, ry: .233 },
  front: { x: 7.9, z: 39.3, y: -1.6, ry: .184 },
  east: { x: 21.6, z: -1.7, y: -3.2, ry: .229 },
  west: { x: -29.2, z: 4.2, y: 3.3, ry: .176 },
};
export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .74, .42], matte: { rough: .86, metal: .02 } });
  place(L, F.main, () => hall(L, { ...old, xs: [-8.7, -5.4, -1.9, 1.9, 5.4, 8.7], zs: [-5.7, -2.1, 2.1, 5.7], floor: 1.1, foot: -3.4, head: 5.3, r: .3, X: 11.2, Z: 8.9, y: 7, h: 4.6, base: 1.6,
    sides: { front: 'door', back: ['plank', 'wall', 'plank', 'wall', 'plank'], left: ['wall', 'wall', 'door'], right: ['door', 'wall', 'wall'] }, leaves: [3, 4, 4, 4, 3], bg: 1.45, bout: 1.5, lit: k => k === 2, roof: { lift: .35, gap: .8, rafters: .9, ridgeH: .6, nu: 6 } }));
  // Long pavilion that closes the court to the south: open front and boarded sides.
  place(L, F.front, () => hall(L, { ...old, xs: [-9.6, -6.86, -4.11, -1.37, 1.37, 4.11, 6.86, 9.6], zs: [-3.3, 0, 3.3], floor: .55, foot: -4, head: 3.7, r: .22, X: 11.1, Z: 5.7, y: 4.3, h: 2.9, base: .9, stair: 0,
    sides: { front: 'plank', back: 'open', left: 'plank', right: 'plank' }, bg: 5.4, bout: .6, near: false, roof: { lift: .25, gap: 1.5, rafters: 2.4 } }));
  for (const [f, foot] of [[F.east, -3.5], [F.west, -4]]) place(L, f, () => hall(L, { wood: P.red, xs: [-3.6, -1.3, 1.3, 3.6], zs: [-2.9, 0, 2.9], floor: .8, foot, head: 3.8, r: .2, X: 5.2, Z: 5, y: 4.7, h: 2.9, base: .9, stair: 2.2,
    sides: { front: 'door', back: 'wall', left: 'wall', right: 'wall' }, leaves: 2, bg: 2.4, bout: .8, roof: { lift: .25, gap: 1.2, rafters: 1.8 } }));
  return L;
}
export const coll = [
  { pts: boxPts(F.main, -8.9, 8.9, -5.9, 5.9), h: 11.5 }, { pts: boxPts(F.main, -10.3, 10.3, -7.3, 7.3), h: 1.1 },
  { pts: boxPts(F.front, -9.8, 9.8, -3.5, 3.5), h: 5.6 },
  { pts: boxPts(F.east, -3.8, 3.8, -3.1, 3.1), h: 4.4 }, { pts: boxPts(F.west, -3.8, 3.8, -3.1, 3.1), h: 10.9 },
];
