// The middle of Hongdae Red Road's plaza (R1 and R2) and its red lane: [x, z, lane's middle in metres to the left], from the station to 홍익로.
// Small on its own, so that utility poles and lane lamps can keep out of the plaza without loading the street (red-road-plaza.js says how it was found).
import { onNaksan } from './naksan-ways.js';
export const PLAZA = [[-4572, 1112, -13.2], [-4598, 1120, -13], [-4640, 1135, -12.3], [-4665, 1141, -10], [-4692, 1149, -6.9], [-4727, 1168, -8.2], [-4752.6, 1185, -7.4], [-4767.5, 1198.7, -7], [-4780, 1212, -6.6], [-4809, 1238, -4.5], [-4822, 1252, -4.6], [-4834, 1267, -6.4], [-4851, 1290, -7.8], [-4862, 1306, -8.2], [-4876, 1331, -4.6], [-4882, 1343, -3], [-4891, 1355, -2.4]];
export const SIDE = 17.5, LANE = 2.1, KERB = LANE + .75; // clear width to each side at most, half the lane, its kerb's outer edge
// corners cut three times, so the paving turns without folds
export const plazaLine = () => { let P = PLAZA; for (let n = 0; n < 3; n++) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) for (const t of [.25, .75]) Q.push(P[i - 1].map((v, k) => v + (P[i][k] - v) * t)); Q.push(P.at(-1)); P = Q; } return P; };
/** on the open plaza: from the lane's kerb to the shops across (poles, wires and grey lane lamps stand along the lane only) */
export function onPlaza(x, z) {
  if (x < -4910 || x > -4555 || z < 1085 || z > 1370) return onNaksan(x, z);          // Naksan's wall way and square furnish themselves the same way
  let best = 1e9, d = 0, c = 0;
  for (let i = 1; i < PLAZA.length; i++) {
    const [ax, az, a] = PLAZA[i - 1], [bx, bz, b] = PLAZA[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L / L)), q = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (q < best) { best = q; d = ((x - ax) * -dz + (z - az) * dx) / L; c = a + (b - a) * t; }
  }
  return best < SIDE + 1 && d > c - LANE - .2;
}
