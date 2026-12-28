// A combined cycle block: air filter house, gas turbine in its hood, the boiler that makes steam from the hot exhaust, and its own short chimney.
//   hrsg [height of the chimney, unit]. cells [cells, first unit, units]: cooling cells of a station without the sea beside it.
//   ESTIMATED: all sizes; one block for every 150 to 300 MW of a station.
import { C, beam, drum, frame, lights, sides } from '../industry/kit.js';
import { cooler } from '../industry/refinery.js';
export const BLOCK = [17, 58];
export function hrsg(S, [h], lod) {
  const n = sides(lod, 6, 10, 18);
  S.box(0, 9, -23, 15, 10, 9, C.white, { bottom: true });
  S.box(0, 15, -15, 6, 4, 9, C.pale, { bottom: true });
  for (const i of [-1, 1]) for (const j of [-1, 1]) S.box(i * 6, -1, -23 + j * 3.6, 0.8, 10, 0.8, C.steel);
  S.box(0, -1, -11, 9, 9, 14, C.sky);
  // the duct widens from the turbine to the tubes
  S.quad([-3, 1, -4], [3, 1, -4], [7, 1, 4], [-7, 1, 4], C.grey).quad([-7, 24, 4], [7, 24, 4], [3, 7, -4], [-3, 7, -4], C.grey);
  S.quad([-7, 1, 4], [-7, 24, 4], [-3, 7, -4], [-3, 1, -4], C.grey).quad([3, 1, -4], [3, 7, -4], [7, 24, 4], [7, 1, 4], C.grey);
  S.box(0, -1, 11, 14, 25, 14, C.pale);
  drum(S, 0, 22.6, 3.3, 3.1, -2, h, n, C.pale, 0);
  drum(S, 0, 22.6, 3.15, 3.15, h * 0.86, h * 0.93, n, C.red, 0);
  drum(S, 0, 22.6, 3.12, 3.12, h - 0.3, h - 0.2, n, C.black);
  if (!lod) return S;
  for (const x of [-4, 0, 4]) S.bar([x, 25.4, 5], [x, 25.4, 17], 1, 1, sides(lod, 4, 6, 10), C.steel, 2); // steam drums
  for (const y of [6, 12, 18]) S.box(0, y, 11, 14.5, 0.5, 14.5, C.steel, { bottom: true });
  if (lod < 2) return S;
  for (const s of [-1, 1]) for (const z of [6, 11, 16]) S.box(s * 7.2, -1, z, 0.6, 25, 0.6, C.steel);
  frame(S, 9, 11, 3.4, 7, -1, 26, 5, C.steel, 1);
  drum(S, 0, 22.6, 4.5, 4.5, h * 0.62, h * 0.62 + 0.2, 18, C.steel);
  for (let k = 0; k < 4; k++) S.box(0, 10.2 + k * 2.2, -27.7, 14, 1.2, 0.5, C.grey, { bottom: true });
  beam(S, [4.5, 8, -16], [9, 8, -16], 0.8, C.steel);
  return lights(S, [[7.6, 6, 4], [-7.6, 6, 18], [9, 26, 11], [0, 8.6, -18], [5, 8.4, -11]], 0.5);
}
export const cells = (S, [n], lod) => cooler(S, [n], lod);
