// Where beside its stop a relic stands. The map does not say, so every choice is ESTIMATED.
//   The rule: the nearest free rectangle by the side of a road, its front to the road, on grass, field, bare or built-up ground of the land cover map, clear of
//   buildings, roads, rails, parked cars and bus shelters (scripts/rural-works/land.mjs). The larger size wins unless a smaller one lies STEP metres nearer.
//   Nothing within REACH of a stop: the place is left out.
import { kerbs, pavement } from '../lib/country/town-ground.mjs';
import { survey, yard } from '../rural-works/land.mjs';

const { atan2, cos, hypot, max, min, sin } = Math;
/** Ground of a kind, width along the road by depth, the largest first */
export const SIZES = {
  honour: [[9, 7.5], [7, 6.5]],
  steles: [[12, 6], [8, 5]],
  dolmen: [[16, 12], [11, 9]],
  beacon: [[17, 11]],
  tower: [[28, 24], [20, 17]],
  shrine: [[17, 17], [14, 14]],
  school: [[17, 14], [14, 11.5]],
  home: [[19, 16], [15.5, 13]],
  spring: [[10, 8], [7.5, 6.5]],
};
export const REACH = { honour: 130, steles: 130, dolmen: 200, beacon: 220, tower: 220, shrine: 170, school: 170, home: 200, spring: 150 };
const STEP = 30;
const ROOM = .8;               // metres kept free round the ground
const BACK = [1.8, 5, 10, 18]; // metres between the verge and the front

const toStops = (stops, x, z) => min(...stops.map(s => hypot(s.x - x, s.z - z)));

/** { x, z, yaw, w, d } or null. allowed(x, z): asked last, for the distance to other things */
export function choose(kind, stops, taken, allowed) {
  const [cx, cz] = ['x', 'z'].map(k => stops.reduce((q, s) => q + s[k], 0) / stops.length);
  const reach = REACH[kind];
  const wide = reach + max(...stops.map(s => hypot(s.x - cx, s.z - cz)));
  const land = survey(cx, cz, wide + 40, { taken, any: true });
  let best = null;
  for (const k of kerbs(cx, cz, wide)) {
    const yaw = atan2(-k.nx, -k.nz);
    SIZES[kind].forEach(([w, d], i) => {
      for (const back of BACK) {
        const off = k.half + pavement(k.c) + back + d / 2;
        const [x, z] = [k.px + k.nx * off, k.pz + k.nz * off];
        const cost = toStops(stops, x, z) + i * STEP + back;
        if (cost > reach || best && cost >= best.cost - 1e-6) continue;
        if (land.at(x, z) && yard(land, x, z, yaw, w + 2 * ROOM, d + 2 * ROOM) >= 0 && allowed(x, z)) best = { x, z, yaw, w, d, cost };
      }
    });
  }
  return best;
}

/** Corners of a ground, for tests and for the layers that keep off it */
export const corner = (p, i, j) => [p.x + cos(p.yaw) * i * p.w / 2 + sin(p.yaw) * j * p.d / 2, p.z - sin(p.yaw) * i * p.w / 2 + cos(p.yaw) * j * p.d / 2];
