// How open the water lies on either side of a mole: metres to the next land or the next mole, on the 40 m land cover with its sea bit (public/korea/lc_*.bin, ESA WorldCover)
import { landAt } from '../../../bake-salt-pans.mjs';
import { fromSegment } from '../shapes.mjs';
import { middleOf } from './axis.mjs';

const MOST = 16000; // metres
const NEAR = 1200;  // metres in which other moles count
const RAYS = [-60, -30, 0, 30, 60].map(d => d * Math.PI / 180); // to either side of straight ahead
const SQUARE = 60;
const THICK = 12;  // metres from its middle line that a mole takes

/** runs: [[lx, lz, rx, rz] ...] each. Answers ahead(x, z, ux, uz, own): mean metres of open water in that direction, own: the run that does not stand in its own way */
export function createOpen(runs) {
  const squares = new Map();
  runs.forEach((run, n) => {
    for (let i = 2; i < run.length; i += 2) {
      const s = { n, a: middleOf(run[i - 2]), b: middleOf(run[i]) };
      const [xs, zs] = [0, 1].map(k => [s.a[k], s.b[k]]);
      for (let u = Math.floor((Math.min(...xs) - THICK) / SQUARE); u <= Math.floor((Math.max(...xs) + THICK) / SQUARE); u++) {
        for (let v = Math.floor((Math.min(...zs) - THICK) / SQUARE); v <= Math.floor((Math.max(...zs) + THICK) / SQUARE); v++) {
          const k = u + ',' + v;
          if (!squares.has(k)) squares.set(k, []);
          squares.get(k).push(s);
        }
      }
    }
  });
  const mole = (x, z, own) => (squares.get(Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE)) || []).some(s => s.n !== own && fromSegment(x, z, s.a, s.b) < THICK);
  const far = (x, z, ux, uz, own) => {
    for (let d = 40; d < MOST; d += d < NEAR ? 20 : 120) {
      const [a, b] = [x + ux * d, z + uz * d];
      if (d > 60 && !landAt(a, b)?.sea) return d;
      if (d < NEAR && mole(a, b, own)) return d;
    }
    return MOST;
  };
  return (x, z, ux, uz, own) => RAYS.reduce((sum, t) => {
    const [s, c] = [Math.sin(t), Math.cos(t)];
    return sum + far(x, z, ux * c - uz * s, ux * s + uz * c, own);
  }, 0) / RAYS.length;
}
