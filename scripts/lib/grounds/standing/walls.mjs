// The walls and fences of the game (public/data/grounds/barriers_*.bin) round a place: gates are set into them, everything else keeps off them
import { decodeBarrier } from '../../../../public/grounds/barriers/format.js';
import { rows } from '../barriers/drawn.mjs';
import { segD } from '../../korea-cells.mjs';
import { createSquares } from './squares.mjs';

/** near(x, z, r): straight parts within r metres: { ax, az, bx, bz, d, ends: which ends are ends of the barrier, piece } */
export function readWalls() {
  const squares = createSquares();
  const ends = new Map(); // pieces meet at their ends: an end that only one piece has is an opening, a corner of the outline or the end of a line
  const key = ([x, z]) => Math.round(x * 5) + ',' + Math.round(z * 5);
  const pieces = rows('barriers', decodeBarrier);
  for (const piece of pieces) for (const p of [piece.points[0], piece.points.at(-1)]) ends.set(key(p), (ends.get(key(p)) || 0) + 1);
  for (const piece of pieces) {
    const P = piece.points;
    for (let i = 1; i < P.length; i++) {
      const [[ax, az], [bx, bz]] = [P[i - 1], P[i]];
      const free = [i === 1 && ends.get(key(P[0])) === 1, i === P.length - 1 && ends.get(key(P.at(-1))) === 1];
      squares.put({ ax, az, bx, bz, free, piece }, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz));
    }
  }
  return {
    near: (x, z, r) => [...squares.near(x, z, r)].map(q => ({ ...q, d: segD(x, z, q.ax, q.az, q.bx, q.bz) })).filter(q => q.d < r).sort((a, b) => a.d - b.d || a.ax - b.ax || a.az - b.az),
  };
}
