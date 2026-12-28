// Walls for urns (봉안담) of a memorial park: niches in five rows behind stone plates, a cap against the rain, a narrow shelf for flowers.
//   ESTIMATED: sizes (2.1 m high, .6 m deep), number of niches, stone. No name stands on a plate.
import { hash, tint } from '../../nature/kit.js';
import { bunch } from './graves.js';

const STONE = [.7, .69, .66];
const JOINT = [.42, .41, .4];
const CAP = [.36, .36, .37];
const FLOWER = [[.95, .93, .88], [.94, .78, .22], [.86, .42, .56]];
export const TALL = 2.1;
const DEEP = .6;
const ROWS = 5;
const NICHE = .62;
const FOOT = .3; // of the wall below the lowest row

/** A wall of a given length with its middle at the origin, its face to +z. visits: calendar.js */
export function urnWall(far, near, long, seed, visits) {
  far.box(0, -.15, 0, long, TALL + .15, DEEP, STONE);
  far.box(0, TALL, 0, long + .1, .12, DEEP + .24, CAP, { bottom: true, taper: .97 });
  const face = DEEP / 2 + .03;
  const strip = (x0, x1, y0, y1) => near.quad([x0, y0, face], [x1, y0, face], [x1, y1, face], [x0, y1, face], JOINT);
  const n = Math.max(1, Math.floor((long - .2) / NICHE));
  const w = (long - .2) / n;
  const h = (TALL - FOOT - .1) / ROWS;
  for (let i = 0; i <= ROWS; i++) strip(-long / 2 + .1, long / 2 - .1, FOOT + i * h - .02, FOOT + i * h + .02);
  for (let i = 0; i <= n; i++) strip(-long / 2 + .1 + i * w - .02, -long / 2 + .1 + i * w + .02, FOOT, TALL - .1);
  near.box(0, FOOT - .12, DEEP / 2 + .1, long, .08, .2, tint(STONE, .9), { bottom: true });
  for (let i = 0; i < n; i++) {
    if (hash(seed, i, 51) >= visits.share * .7) continue;
    const c = FLOWER[Math.floor(hash(seed, i, 52) * 3)];
    bunch(near, -long / 2 + .1 + (i + .5) * w, FOOT - .04, DEEP / 2 + .12, .2, .18, .4, [visits.fresh ? c : c.map(v => v * .6 + .25)]);
  }
}
