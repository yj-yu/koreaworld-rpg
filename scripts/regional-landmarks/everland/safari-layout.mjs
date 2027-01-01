// What stands in the fields of the two safaris, in metres on the frame of plan.mjs. Shared by the models and by spread-herds.mjs, which keeps the animals off it.
// ESTIMATED: every place, chosen between the mapped roads.
import { hypot, min } from './kit.mjs';

/** Rocks; r: radius on the ground, h: height */
export const ROCKS = [
  { part: 'safari', at: [700, 324], r: 4.2, h: 3.4 }, { part: 'safari', at: [681, 325], r: 2.6, h: 1.8 }, { part: 'safari', at: [625, 330], r: 3.4, h: 2.6 },
  { part: 'safari', at: [571, 281], r: 4, h: 3.2 }, { part: 'safari', at: [552, 318], r: 3.4, h: 2.4 }, { part: 'safari', at: [584, 312], r: 3, h: 2.2 },
  { part: 'safari', at: [462, 290], r: 3.8, h: 3 }, { part: 'safari', at: [425, 291], r: 3.2, h: 2.4 }, { part: 'safari', at: [372, 283], r: 3, h: 2.6 }, { part: 'safari', at: [399, 288], r: 2.4, h: 1.6 },
  { part: 'valley', at: [574, 194], r: 3.2, h: 2.4 }, { part: 'valley', at: [607, 200], r: 2.6, h: 1.8 }, { part: 'valley', at: [624, 208], r: 3, h: 2.6 },
  { part: 'valley', at: [688, 250], r: 2.2, h: 1.6 }, { part: 'valley', at: [680, 264], r: 3, h: 2.4 }, { part: 'valley', at: [738, 284], r: 3.6, h: 3 }, { part: 'valley', at: [752, 280], r: 2.8, h: 2.2 },
  { part: 'valley', at: [786, 289], r: 2.8, h: 4.4 }, { part: 'valley', at: [762, 285], r: 2.4, h: 3.2 },
];
/** Frames of logs where bears and tigers climb, and pools [x, z, radius] */
export const FRAMES = [[429, 284], [470, 297], [392, 294], [582, 290], [548, 306]];
export const POOLS = [[573, 312, 3.4], [441, 294, 3], [671, 332, 2.6]];
/** Racks for hay on tall posts, where the giraffes eat, and a shade roof for the elephants */
export const RACKS = [[588, 209], [600, 212]], SHADE = [685, 256];
/** Fences between the fields; tour-road.mjs leaves them open where a road passes */
export const FENCES = {
  safari: [[[362, 249], [392, 247], [470, 253], [520, 256]], [[349, 306], [398, 309], [445, 313], [486, 327]], [[531, 256], [580, 257], [602, 268], [622, 283]], [[640, 330], [660, 341], [700, 344.5], [732, 340], [731, 326], [718, 314]], [[486, 327], [540, 342], [586, 356], [617, 356], [618, 330]]],
  valley: [[[548, 186], [547, 208], [553, 222], [576, 240], [600, 249], [622, 250]], [[641, 175], [660, 183], [686, 196], [710, 200], [732, 212]], [[757, 256], [784, 264], [812, 275], [818, 290], [806, 309]]],
};

const toLine = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return hypot(x - ax - dx * t, z - az - dz * t); };
/** Metres from a point to the nearest of all these things */
export function clearOf(x, z) {
  const spots = [...ROCKS.map(({ at, r }) => [...at, r]), ...FRAMES.map(p => [...p, 2.8]), ...POOLS.map(([u, v, r]) => [u, v, r + .6]), ...RACKS.map(p => [...p, 1]), [...SHADE, 3.8]];
  const rails = Object.values(FENCES).flat().flatMap(line => line.slice(1).map((q, i) => toLine(x, z, line[i], q) - .3));
  return min(...spots.map(([u, v, r]) => hypot(u - x, v - z) - r), ...rails);
}
