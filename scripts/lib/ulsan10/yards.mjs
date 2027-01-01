// Gantry cranes of three shipyards. Rail lines, spans, foot spread, girder ends, trolley places and colours.
// `ground` holds rail level and the lowest ground at each leg against the origin (from the height map). All places
// are read from an aerial view; the lean of the tops against the feet was taken out.
import { createLeveled } from '../leveled-kit.mjs';
import { crane } from './crane.mjs';

const RED = 0xc95a3a, ORANGE = 0xd0813c, YELLOW = 0xd2a73a, WHITE = 0xd2cfc7;
export const YARDS = {
  // Origin between the two docks. Heights are estimates: about 100 m to the girder top.
  'ulsan-shipyard-cranes': [
    { a: [-149.8, -6], h: [-11.3, -6], top: 98, footA: 34, footH: 34, overA: 14, overH: 2, color: RED, trolley: 22, lower: 92, ground: [3.3, 2.7, -1.7] },
    { a: [68.5, -9], h: [208, -9], top: 98, footA: 29, footH: 29, overA: 30, overH: 2, color: RED, trolley: 60, lower: 104, ground: [4, 2.1, 2.6] },
    { a: [68.5, 20], h: [208, 20], top: 92, depth: 8, width: 8.5, footA: 26, footH: 29, sillA: 31, sillH: 31, overA: 6, overH: 2, color: RED, trolley: 18, lower: 62, ground: [5.5, 2.5, 3.6] },
    { a: [-149.8, 140], h: [-13.7, 140], top: 94, depth: 8, width: 9, footA: 31, footH: 31, overA: 10, overH: 2, color: RED, pale: 0xc79a80, trolley: 10, lower: 70, ground: [3.8, 3.3, -4.6] },
  ],
  // Origin halfway between the cranes of the two docks.
  'geoje-okpo-cranes': [
    { a: [-125.8, 99.6], h: [-283.2, -28], top: 95, depth: 11, width: 11.8, twin: 5, mono: true, footH: 41, sillA: 61, sillH: 46, overA: 5.6, overH: 12, color: ORANGE, house: YELLOW, trolley: 55, lower: 82, ground: [6.1, 1, 4.5] },
    { a: [268.2, 17.5], h: [140.8, -88.9], top: 62, depth: 8, width: 11, twin: 4.6, mono: true, footH: 38, sillA: 62, sillH: 44, overA: 5.6, overH: 13, color: ORANGE, leg: YELLOW, pale: 0xc9b98e, house: YELLOW, trolley: 53, lower: 78, hook: 18, ground: [1.9, 1.3, -0.2] },
  ],
};
// Tile pictures of 220 m, 660 px, around points 2.3636 m a pixel from the yard centre.
// `yard` is the origin of each half against that centre, `lift` its ground against the centre's.
const jang = ({ yard: [cx, cz], lift }, px, py, A, H, o) => {
  const at = ([u, v]) => [(px - 550) * 2.3636 + (u - 330) / 3 + 285 - cx, (py - 550) * 2.3636 + (v - 330) / 3 + 380 - cz];
  return { a: at(A), h: at(H), width: 9.5, depth: 8.5, footA: 32, footH: 32, color: RED, pale: WHITE, leg: o.color || RED, hook: 22, lower: 100, ...o, ground: o.ground.map(y => +(y - lift).toFixed(2)) };
};
const WEST = { yard: [-262, -30], lift: -.65 }, EAST = { yard: [328, 50], lift: 1.07 };
YARDS['geoje-jangpyeong-cranes-west'] = [
  jang(WEST, 230, 328, [151, 377], [634, 312], { top: 84, overA: 24, overH: 3, trolley: 16, ground: [-0.5, -0.9, -6.9] }),
  jang(WEST, 254, 460, [126, 382], [617, 318], { top: 75, overA: 8, overH: 2, trolley: 37, color: ORANGE, ground: [3.4, 3.3, -0.4] }),
  jang(WEST, 390, 290, [131, 383], [631, 315], { top: 79, overA: 13, overH: 1, footH: 37, trolley: 14, color: YELLOW, twin: 3.6, width: 11, ground: [1.5, -4, -0.1] }),
];
YARDS['geoje-jangpyeong-cranes-east'] = [
  jang(EAST, 490, 325, [638, 328], [121, 403], { top: 71, overA: 1, overH: 7, trolley: 42, twin: 3.8, width: 11, ground: [4.4, 0.6, -2.7] }),
  jang(EAST, 625, 385, [128, 391], [645, 318], { top: 80, overA: 18, overH: 1, trolley: 14, ground: [2.5, 1.2, 0.8] }),
  jang(EAST, 635, 478, [131, 392], [617, 322], { top: 77, overA: 16, overH: 1, trolley: 74, lower: 128, ground: [4.7, 0.9, 1.8] }),
];
export const feet = {};
export function build(id) {
  const L = createLeveled({ flat: 'all', matte: { rough: .62, metal: .1 } });
  feet[id] = YARDS[id].map(c => crane(L, c));
  return L;
}
