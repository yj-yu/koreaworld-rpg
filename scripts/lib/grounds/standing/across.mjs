// What stands across a road or path: how it is turned, how wide it has to be so that a road of the game runs through it, and whether its posts stand free
import { onBuilding, onRail } from '../clear.mjs';
import { roadsRound } from '../../country/ground.mjs';

const BESIDE = .45; // metres from the edge of a road of the game to a post
const LEAST = .15;  // and at least so far from any other road

/** The road of the game that runs over a place, or null */
export function roadAt(x, z) {
  let best = null;
  for (const q of roadsRound(x, z, 0)) if (!q.bridge && (!best || q.d < best.d)) best = q;
  if (!best) return null;
  const l = Math.hypot(best.bx - best.ax, best.bz - best.az) || 1;
  return { ...best, ux: (best.bx - best.ax) / l, uz: (best.bz - best.az) / l };
}

/** yaw of a thing that faces along (ux, uz), so that its width lies across it */
export const facing = (ux, uz) => Math.atan2(ux, uz);

/** World places of a thing: at(u, v) */
export const placer = (x, z, yaw) => {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return (u, v = 0) => [x + c * u + s * v, z - s * u + c * v];
};

/**
 * Where a thing across a way stands: { x, z, yaw, wide }, its middle on the way of the map or on the road of the game there. wide: between its posts.
 * most: metres it may be wide
 */
export function lie(x, z, way, wide, most) {
  const road = roadAt(x, z);
  if (!road) return { x, z, yaw: facing(way.ux, way.uz), wide };
  const t = (x - road.ax) * road.ux + (z - road.az) * road.uz;
  const need = 2 * (road.half + BESIDE);
  if (need > most) return null;
  return { x: road.ax + road.ux * t, z: road.az + road.uz * t, yaw: facing(road.ux, road.uz), wide: Math.max(wide, need) };
}

/** A post may stand here: no building, no rail, not on a road */
export function postFree(x, z) {
  if (onBuilding(x, z, .1) || onRail(x, z, 2.5)) return false;
  for (const q of roadsRound(x, z, LEAST)) if (!q.bridge) return false;
  return true;
}

/** A road of the game runs through it somewhere between its posts, also where its middle lies beside the road */
export function crossed({ x, z, yaw, wide }) {
  const place = placer(x, z, yaw);
  return Array.from({ length: 13 }, (_, i) => place((i / 12 - .5) * wide)).some(p => roadAt(...p));
}
