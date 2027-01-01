// The buildings of the game on an industrial site, with their walls as places to put things along
import { cellOf, railOf } from '../../korea-cells.mjs';
import { area, centroid } from '../shapes.mjs';

const CELL = 500;
const SHORT = 6;      // metres of the shortest wall that anything is put along
const LONGEST = 400;  // metres of the longest building

const pairs = P => Array.from({ length: P.length / 2 }, (_, i) => [P[2 * i], P[2 * i + 1]]);

/** Sides of an outline as { x, z (middle), long, ux, uz (along), nx, nz, yaw }. out: 1 for the way out of it, -1 for the way in. yaw: the frame whose +v looks that way */
export function sidesOf(P, out = 1, short = SHORT) {
  const way = Math.sign(area(P)) * out;
  return P.flatMap((a, i) => {
    const b = P[(i + 1) % P.length];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < short) return [];
    const [nx, nz] = [(b[1] - a[1]) / long * way, (a[0] - b[0]) / long * way];
    // +u of a frame is [cos yaw, -sin yaw] where +v is [sin yaw, cos yaw]
    return [{ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, long, ux: nz, uz: -nx, nx, nz, yaw: Math.atan2(nx, nz) }];
  }).sort((p, q) => q.long - p.long);
}

/** A box w by d with its back `gap` metres before a side, t metres from the middle of it */
export const before = (side, t, gap, { w, d }) => ({ x: side.x + side.ux * t + side.nx * (gap + d / 2), z: side.z + side.uz * t + side.nz * (gap + d / 2), yaw: side.yaw, w, d });

/** Everything of the national tiles in a box: { buildings: [{ P, high, size, x, z }], roads: [{ half, P, kind }], rails: [[[x, z], [x, z]]] } */
export function groundIn([x0, z0, x1, z1]) {
  const [buildings, roads, rails] = [[], [], []];
  for (let i = Math.floor((x0 - LONGEST / 2) / CELL); i <= Math.floor((x1 + LONGEST / 2) / CELL); i++) {
    for (let j = Math.floor((z0 - LONGEST / 2) / CELL); j <= Math.floor((z1 + LONGEST / 2) / CELL); j++) {
      const c = cellOf(i, j);
      for (const [ax, az, bx, bz] of railOf(i, j)) rails.push([[ax, az], [bx, bz]]);
      c.b.forEach((B, k) => {
        const P = pairs(B);
        if (P.every(p => p[0] < x0) || P.every(p => p[0] > x1) || P.every(p => p[1] < z0) || P.every(p => p[1] > z1)) return;
        const [x, z] = centroid(P);
        buildings.push({ P, high: c.bm[k]?.[1] ?? 8, size: Math.abs(area(P)), x, z });
      });
      for (const [half, flat, kind, bridge] of c.r) if (!bridge) roads.push({ half, P: pairs(flat), kind });
    }
  }
  return { buildings: buildings.sort((a, b) => b.size - a.size || a.x - b.x || a.z - b.z), roads, rails };
}
