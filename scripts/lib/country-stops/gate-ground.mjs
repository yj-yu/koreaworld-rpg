// What stands at the way into a cemetery: the stone with its name, the car park and the office, on free ground near the first lane.
//   ESTIMATED: all of it. The office is the nearest building of the right size where there is one.
import { LANE } from '../../../public/countryside/cemetery/format.js';
import { areaOf, frontOf } from './fronts.mjs';
import { share } from './raster.mjs';

const REACH = 170; // metres from the beginning of the first lane
const FIRM = new Set([0, 2, 11, 12]);
export const STONE = 2.2;  // radius of the ground of the stone
export const PARK = 9.5;   // of the car park
export const HUT = 5.5;    // of an office built where there is no building

const firm = (raster, x, z, r) => share(x, z, r, (a, b) => FIRM.has(raster.cover(a, b))) >= .8;

/** The stone, beside the beginning of a lane, looking to the road the lane comes from: { x, z, yaw } or null. The first lane with room for it */
export function stoneOf(raster, lanes) {
  for (const { points: [[ax, az], [bx, bz]] } of lanes) {
    const a = Math.atan2(bx - ax, bz - az);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    for (const t of [4.5, 6, 3.5, 8, 10]) {
      for (const off of [LANE + STONE, LANE + STONE + 1.5, LANE + STONE + 4]) {
        for (const e of [1, -1]) {
          const [x, z] = [ax + s * t + c * e * off, az + c * t - s * e * off];
          if (raster.clear(x, z, STONE - 1.6)) return { x, z, yaw: a + Math.PI };
        }
      }
    }
  }
  return null;
}

/** Free ground by a road near the gate for a circle of radius r: { x, z, yaw: towards the road } or null */
export function roadside(raster, [gx, gz], r) {
  let best = null;
  for (const q of raster.roads) {
    if (q.bridge || q.c > 6) continue;
    const l = Math.hypot(q.bx - q.ax, q.bz - q.az);
    if (l < 2) continue;
    for (let t = l / 2 % 6; t < l; t += 6) {
      const [px, pz] = [q.ax + (q.bx - q.ax) * t / l, q.az + (q.bz - q.az) * t / l];
      for (const e of [1, -1]) {
        const [nx, nz] = [-(q.bz - q.az) / l * e, (q.bx - q.ax) / l * e];
        const off = q.half + r + 4;
        const [x, z] = [px + nx * off, pz + nz * off];
        const d = Math.hypot(x - gx, z - gz);
        if (d > REACH || best && (d > best.d || d === best.d && x >= best.x) || !raster.clear(x, z, r) || !firm(raster, x, z, r)) continue;
        best = { x, z, yaw: Math.atan2(-nx, -nz), d };
      }
    }
  }
  return best;
}

/** A building that can be the office: { P, front, h } or null */
export function officeOf(raster, [gx, gz]) {
  const near = raster.buildings.map(b => ({ b, d: Math.hypot(b.x - gx, b.z - gz), area: Math.abs(areaOf(b.P)) }))
    .filter(({ b, d, area }) => d < REACH && (b.kind === 3 || b.kind === 4) && b.h <= 13 && area > 60 && area < 1600)
    .sort((a, b) => a.d - b.d || a.b.x - b.b.x);
  for (const { b } of near) {
    const front = frontOf(b, raster);
    if (front >= 0) return { P: b.P, front, h: b.h };
  }
  return null;
}
