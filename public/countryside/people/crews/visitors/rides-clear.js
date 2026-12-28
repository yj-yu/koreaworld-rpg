// Whether a place in an amusement or water park is free of the rides, stalls, frames and pools round it, by the numbers of their rows
import { boxOf } from '../../../../grounds/rides/format.js';
import { store } from '../../../../grounds/rides/real.js';

const { abs, cos, hypot, sin } = Math;
const MARGIN = .4;
const TRACK = 2.4; // metres from the points of a track, slide or chute

/** own: the thing that is not asked itself, a pool its bathers are in or a stall its guests are at */
export const clearOfRides = (own, x, z) => store.near(x, z, 1).every(s => {
  if (s === own) return true;
  if (s.kind === 'pool') return own.kind === 'pool' || hypot(s.x - x, s.z - z) > s.r;
  if (s.points) return s.points.every(p => hypot(p.x - x, p.z - z) > TRACK);
  const [w, d] = boxOf(s);
  const [c, q, dx, dz] = [cos(s.yaw), sin(s.yaw), x - s.x, z - s.z];
  return abs(c * dx - q * dz) > w / 2 + MARGIN || abs(q * dx + c * dz) > d / 2 + MARGIN;
});
