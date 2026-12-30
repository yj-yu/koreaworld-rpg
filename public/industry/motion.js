// Where the moving part of a machine is after s seconds of work: [dx, dy, dz, turn, x, z of the turning point] in the machine's own axes.
//   The clock of a yard only runs while it works, so a crane that stops for the night stands where it stopped. Speeds are usual ones (ESTIMATED).
import { hash } from '../nature/kit.js';
const { floor, sin, max } = Math;
/** To and fro over -a..a at v m/s with a wait of w seconds at both ends */
export function shuttle(s, a, v, w) {
  const run = (2 * a) / v,
    c = 2 * (run + w),
    t = ((s % c) + c) % c;
  return t < run ? -a + v * t : t < run + w ? a : t < 2 * run + w ? a - v * (t - run - w) : -a;
}
/** Moving parts of kinds that public/powersites/kinds.js brings: kind -> (a, seconds, part, out) */
export const MOVES = {};
/** Writes the state of moving part k (from 0) into out, so that a frame makes no garbage */
export function moves(kind, a, seed, s, k = 0, out = [0, 0, 0, 0, 0, 0]) {
  const t = s + hash(seed, 17) * 900;
  out.fill(0);
  switch (kind) {
    case 'goliath':
      out[0] = k ? shuttle(t * 1.1 + 200, a[0] * 0.22, 0.5, 90) : shuttle(t, a[0] * 0.28, 0.6, 70);
      break;
    case 'jib':
      out[3] = shuttle(t, 1.3, 0.035, 45) + hash(seed, 5) * 6.28;
      break;
    case 'carrier':
      out[2] = shuttle(t, a[3] / 2, 1.1, 120);
      break;
    case 'coke':
      out[2] = floor(shuttle(t, a[0] * 0.4, 0.5, 60) / 2.6) * 2.6;
      break;
    case 'stacker':
      out[2] = shuttle(t, a[1] / 2, 0.35, 150);
      out[3] = sin(t * 0.012) * 0.22 + (hash(seed, 2) < 0.5 ? 0 : 3.1416);
      break;
    case 'torpedo':
      out[2] = shuttle(t, max(1, a[0] / 2), 2.8, 180) - 27;
      break;
    default:
      MOVES[kind]?.(a, t, k, out);
  }
  return out;
}
export const MOVERS = { goliath: 2, jib: 1, carrier: 1, coke: 1, stacker: 1, torpedo: 1 };
