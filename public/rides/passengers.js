// A seated visitor uses the same pose at every park.
import { OPEN, CLOSE } from './cycle.js';
const { atan2, sin, cos } = Math;
export const SIT = .46, REACH = 75;
/** share of the usual crowd at an hour (estimate: fullest in the afternoon, thin before closing) */
export const crowd = h => (h < OPEN || h >= CLOSE ? 0 : h < 11 ? .5 : h < 13 ? .8 : h < 18 ? 1 : h < 20 ? .85 : h < 21.5 ? .55 : .25);

export const BARS = { name: 'hold_bars', hold: true, two: true }, LAP = { name: 'hands_lap', hold: true, two: true };
/** in a seat, tilted with it, and with the back against the rest */
export function sit(q, seat, b, act) {
  const f = seat.q, u = SIT, yaw = atan2(2 * (f.x * f.z + f.w * f.y), 1 - 2 * (f.x * f.x + f.y * f.y));
  q.x = seat.p.x - u * 2 * (f.x * f.y - f.w * f.z) - b * 2 * (f.x * f.z + f.w * f.y); q.y = seat.p.y - u * (1 - 2 * (f.x * f.x + f.z * f.z)) - b * 2 * (f.y * f.z - f.w * f.x); q.z = seat.p.z - u * 2 * (f.y * f.z + f.w * f.x) - b * (1 - 2 * (f.x * f.x + f.y * f.y));
  q.mode = 'sit'; q.an = 0; q.tableYaw = yaw; q.act = act; q.yaw = yaw; const c = cos(yaw / 2), n = -sin(yaw / 2); // what is left of the turn beside the yaw
  q.tip = [c * f.x + n * f.z, c * f.y + n * f.w, c * f.z - n * f.x, c * f.w - n * f.y];
}
