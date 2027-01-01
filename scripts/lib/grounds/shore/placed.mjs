// The ground that runs have taken already, as the pieces between their stations
import { inside } from '../shapes.mjs';

const SQUARE = 40;

export function createPlaced() {
  const squares = new Map();
  return {
    /** stations: [lx, lz, rx, rz, ...] each. of: whose they are */
    put(stations, of) {
      for (let i = 1; i < stations.length; i++) {
        const [a, b] = [stations[i - 1], stations[i]];
        const ring = [[a[0], a[1]], [a[2], a[3]], [b[2], b[3]], [b[0], b[1]]];
        const [xs, zs] = [0, 1].map(k => ring.map(p => p[k] / SQUARE));
        for (let u = Math.floor(Math.min(...xs)); u <= Math.floor(Math.max(...xs)); u++) {
          for (let v = Math.floor(Math.min(...zs)); v <= Math.floor(Math.max(...zs)); v++) {
            const k = u + ',' + v;
            if (!squares.has(k)) squares.set(k, []);
            squares.get(k).push({ of, ring });
          }
        }
      }
    },
    /** Whose ground lies here, but for `own`: null if nobody's */
    at(x, z, own) {
      for (const q of squares.get(Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE)) || []) if (q.of !== own && inside(x, z, q.ring)) return q.of;
      return null;
    },
  };
}
