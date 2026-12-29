// The ground of one campus as squares of one or two metres: what each of them is taken by. Places for things and ways between doors are looked for on it, which is
// many times faster than asking the national tiles for each place.
import { fromSegment } from '../shapes.mjs';

export const OUT = 0;     // not of the campus
export const FREE = 1;
export const KEEP = 2;    // left open: the way from the gate to the door, the room before a building
export const ROAD = 3;    // a road or path of the game
export const SPORT = 4;   // a pitch or playground of the map, or the yard that the game guesses
export const TAKEN = 5;   // another thing
export const BUILT = 6;
const FINE = 90000;       // square metres of a box above which its squares are two metres wide

const flatBox = (P, m) => {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, z] of P) {
    box[0] = Math.min(box[0], x - m);
    box[1] = Math.min(box[1], z - m);
    box[2] = Math.max(box[2], x + m);
    box[3] = Math.max(box[3], z + m);
  }
  return box;
};

export function createRaster(ring) {
  const [x0, z0, x1, z1] = flatBox(ring, 4);
  const size = (x1 - x0) * (z1 - z0) > FINE ? 2 : 1;
  const [w, h] = [Math.ceil((x1 - x0) / size), Math.ceil((z1 - z0) / size)];
  const of = new Uint8Array(w * h);
  const middle = (i, j) => [x0 + (i + .5) * size, z0 + (j + .5) * size];
  const cell = (x, z) => [Math.floor((x - x0) / size), Math.floor((z - z0) / size)];
  const at = (x, z) => {
    const [i, j] = cell(x, z);
    return i < 0 || j < 0 || i >= w || j >= h ? OUT : of[j * w + i];
  };

  /** Squares of a box for which is(x, z) holds become `what`, unless they are taken by something of a higher number */
  function mark([a, b, c, d], is, what) {
    const [i0, j0] = cell(a, b).map(v => Math.max(0, v));
    const [i1, j1] = [Math.min(w - 1, cell(c, d)[0]), Math.min(h - 1, cell(c, d)[1])];
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = j * w + i;
        if (of[k] && of[k] < what && is(...middle(i, j))) of[k] = what;
      }
    }
  }
  /** The same for the inside of a ring, row by row */
  function fill(P, what, over) {
    const box = flatBox(P, 0);
    const [first, last] = [Math.max(0, cell(0, box[1])[1]), Math.min(h - 1, cell(0, box[3])[1])];
    for (let j = first; j <= last; j++) {
      const z = z0 + (j + .5) * size;
      const cuts = [];
      for (let k = 0, q = P.length - 1; k < P.length; q = k++) {
        const [a, b] = [P[q], P[k]];
        if ((a[1] > z) !== (b[1] > z)) cuts.push((b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]);
      }
      cuts.sort((a, b) => a - b);
      for (let k = 0; k + 1 < cuts.length; k += 2) {
        const to = Math.min(w - 1, Math.ceil((cuts[k + 1] - x0) / size - .5) - 1);
        for (let i = Math.max(0, Math.ceil((cuts[k] - x0) / size - .5)); i <= to; i++) if (over(of[j * w + i])) of[j * w + i] = what;
      }
    }
  }
  const segment = (a, b, half, what) => mark(flatBox([a, b], half), (x, z) => fromSegment(x, z, a, b) < half, what);
  fill(ring, FREE, () => true);

  return {
    size, w, h, of, at, cell, middle, box: [x0, z0, x1, z1],
    /** A ring and gap metres round it */
    polygon(P, gap, what) {
      fill(P, what, c => c && c < what);
      if (gap) P.forEach((p, i) => segment(P.at(i - 1), p, gap, what));
    },
    segment,
    disc: (x, z, r, what) => mark([x - r, z - r, x + r, z + r], (a, b) => Math.hypot(a - x, b - z) < r, what),
    /** All squares under a rectangle of the world, grown by gap, pass the test */
    rect(x, z, yaw, wide, deep, gap = 0, pass = c => c === FREE) {
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      const [a, b] = [wide / 2 + gap, deep / 2 + gap];
      const [n, m] = [Math.max(1, Math.ceil(2 * a / size)), Math.max(1, Math.ceil(2 * b / size))];
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j <= m; j++) {
          const [u, v] = [(i / n * 2 - 1) * a, (j / m * 2 - 1) * b];
          if (!pass(at(x + c * u + s * v, z - s * u + c * v))) return false;
        }
      }
      return true;
    },
    area: what => of.reduce((n, c) => n + (c === what), 0) * size * size,
  };
}
