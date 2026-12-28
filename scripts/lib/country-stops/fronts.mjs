// The front of a building: the side people come in by. The longest side that looks at a near road over open ground.
import { inPoly, segD } from '../korea-cells.mjs';

const LEAST = 5;            // metres, a side for a door and a sign
const ROAD = 80;            // metres from the wall to the road
const AHEAD = [1.5, 3, 5];  // metres before the wall that have to be open

export const areaOf = P => {
  let a = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) a += P[j] * P[i + 1] - P[i] * P[j + 1];
  return a / 2;
};

/** Side number i of an outline: { ax, az, bx, bz, nx, nz (outward), long } */
export function side(P, i) {
  const n = P.length / 2;
  const j = (i + 1) % n;
  const [ax, az, bx, bz] = [P[2 * i], P[2 * i + 1], P[2 * j], P[2 * j + 1]];
  const long = Math.hypot(bx - ax, bz - az);
  const s = (areaOf(P) > 0 ? 1 : -1) / (long || 1);
  return { ax, az, bx, bz, nx: (bz - az) * s, nz: -(bx - ax) * s, long };
}

/** Number of the front side, or -1. raster: createRaster() round the building */
export function frontOf(b, raster) {
  let best = -1;
  let most = 0;
  for (let i = 0; i < b.P.length / 2; i++) {
    const { ax, az, bx, bz, nx, nz, long } = side(b.P, i);
    if (long < LEAST) continue;
    const [mx, mz] = [(ax + bx) / 2, (az + bz) / 2];
    const shut = AHEAD.some(d => [-.3, 0, .3].some(k => {
      const [x, z] = [mx + (bx - ax) * k + nx * d, mz + (bz - az) * k + nz * d];
      return raster.buildings.some(q => q !== b && Math.hypot(q.x - x, q.z - z) < 90 && inPoly(x, z, q.P));
    }));
    if (shut) continue;
    // the road this side looks at: the next one before the wall
    let road = Infinity;
    for (const q of raster.roads) {
      const ahead = ((q.ax + q.bx) / 2 - mx) * nx + ((q.az + q.bz) / 2 - mz) * nz;
      if (ahead > 0) road = Math.min(road, segD(mx + nx * 2, mz + nz * 2, q.ax, q.az, q.bx, q.bz) - q.half);
    }
    if (road > ROAD) continue;
    const value = Math.min(long, 30) - road * .4 + 20;
    if (value > most) {
      most = value;
      best = i;
    }
  }
  return best;
}
