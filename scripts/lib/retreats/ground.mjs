// Free ground on the map of the game for the pieces of a retreat: roads, buildings and water keep their distance, and no two pieces share a spot.
import { ROLES } from '../../../public/retreats/places.js';
import { clear, roadsRound } from '../country/ground.mjs';
import { cellOf } from '../korea-cells.mjs';
import { lcAt } from '../korea-landcover.mjs';

const FOREST = 1;
const WATER = new Set([3, 10, 13]);
const TURN = Math.PI * 2;
const sizes = roles => role => roles.find(r => r.id === role).r;
export const radius = sizes(ROLES);

/** Buildings round a place: { x, z, area, high } */
export function buildings(x, z, r) {
  const out = [];
  for (let tx = Math.floor((x - r) / 500); tx <= Math.floor((x + r) / 500); tx++) {
    for (let tz = Math.floor((z - r) / 500); tz <= Math.floor((z + r) / 500); tz++) {
      const cell = cellOf(tx, tz);
      for (const [n, P] of cell.b.entries()) {
        let area = 0;
        let [mx, mz] = [0, 0];
        for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
          area += P[j] * P[i + 1] - P[i] * P[j + 1];
          mx += P[i] / (P.length / 2);
          mz += P[i + 1] / (P.length / 2);
        }
        if (Math.hypot(mx - x, mz - z) < r) out.push({ x: mx, z: mz, area: Math.abs(area) / 2, high: cell.bm[n]?.[1] || 0 });
      }
    }
  }
  return out;
}

const nearestOn = ({ ax, az, bx, bz }, x, z) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return [ax + dx * t, az + dz * t];
};

/** The place (x, z) and what is already taken there. roles: [{ id, r }], what a piece can be and its free radius; sizeOf: the radius of a role where a table is not enough */
export function createGround(x, z, { keep = [], roles = ROLES, sizeOf = sizes(roles) } = {}) {
  const taken = [...keep];
  const wet = (px, pz, r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => WATER.has(lcAt(px + a, pz + b)));
  const open = (px, pz, r) => taken.every(t => Math.hypot(t.x - px, t.z - pz) > t.r + r + .5);
  const ground = {
    taken,
    wood: (px, pz) => lcAt(px, pz) === FOREST,
    fits: (px, pz, r) => open(px, pz, r) && !wet(px, pz, r) && clear(px, pz, r),
    /** Roads a car can take round a point, nearest first, each with its foot (x, z) and direction */
    roads(px, pz, r) {
      const out = [];
      for (const road of roadsRound(px, pz, r)) {
        if (road.bridge) continue;
        const [fx, fz] = nearestOn(road, px, pz);
        out.push({ ...road, x: fx, z: fz, yaw: Math.atan2(road.bx - road.ax, road.bz - road.az) });
      }
      return out.sort((a, b) => a.d - b.d);
    },
    /** The direction in which the nearest road lies, or none within r */
    toRoad(px, pz, r) {
      const [road] = ground.roads(px, pz, r);
      return road ? Math.atan2(road.x - px, road.z - pz) : null;
    },
    take(role, px, pz, yaw, r = sizeOf(role)) {
      const piece = { role, x: Math.round(px), z: Math.round(pz), yaw, r };
      taken.push(piece);
      return piece;
    },
    /** Up to `count` spots from (cx, cz) outwards for which want(x, z) holds; each looks at the nearest road */
    *spread(role, count, cx, cz, from, to, want = () => true) {
      const r = sizeOf(role);
      const step = Math.max(2, r * .7);
      let left = count;
      for (let q = from; q <= to && left > 0; q += step) {
        const n = Math.max(1, Math.round(TURN * q / step));
        for (let i = 0; i < n && left > 0; i++) {
          const a = i / n * TURN + q;
          const [px, pz] = [Math.round(cx + q * Math.cos(a)), Math.round(cz + q * Math.sin(a))];
          if (!want(px, pz) || !ground.fits(px, pz, r)) continue;
          left--;
          yield ground.take(role, px, pz, ground.toRoad(px, pz, 80) ?? Math.atan2(cx - px, cz - pz));
        }
      }
    },
  };
  return ground;
}
