// Paving and parking places on the ground of a campus. ESTIMATED: where; a parking place is 2.5 by 5 m (주차장법 시행규칙, article 3).
import { hash, tint } from '../../nature/kit.js';
import { LIFT, PAINT, line, rectangle } from '../drape.js';
import { STALL } from './format.js';

const PAVING = [[.6, .59, .56], [.62, .5, .43], [.63, .61, .55]]; // concrete, blocks, slabs of stone
const TAR = [.36, .36, .36];
const WHITE = [.86, .86, .83];
const USE = [WHITE, [.74, .24, .2], [.84, .68, .24]]; // cars, ambulances, taxis

export function* path(site, f, out) {
  const { long, wide, paving, seed } = site;
  const colour = PAVING[paving];
  const step = rectangle(out.far, f, { long, wide, lift: LIFT - .02 }, (i, j) => tint(colour, .96 + .07 * hash(seed + i, j, 31)));
  yield;
  if (long < 3) return;
  const n = Math.min(10, Math.floor(long / 2));
  for (let i = 1; i < n; i++) line(out.near, f, [[(i / n - .5) * long, -wide / 2 + .1], [(i / n - .5) * long, wide / 2 - .1]], .03, tint(colour, .72), { step, lift: LIFT });
}

export function* bay(site, f, out) {
  const { count, use } = site;
  const [w, d] = [count * STALL[0], STALL[1]];
  const step = rectangle(out.far, f, { long: w + .3, wide: d + .4 }, TAR);
  yield;
  const paint = USE[use];
  for (let i = 0; i <= count; i++) line(out.far, f, [[-w / 2 + i * STALL[0], -d / 2], [-w / 2 + i * STALL[0], d / 2]], .12, paint, { step, lift: LIFT + PAINT });
  line(out.far, f, [[-w / 2, -d / 2], [w / 2, -d / 2]], .12, paint, { step, lift: LIFT + PAINT });
  yield;
  if (use === 1) for (let i = 0; i < count; i++) {
    const u = -w / 2 + (i + .5) * STALL[0];
    line(out.near, f, [[u - .55, 0], [u + .55, 0]], .3, paint, { step, lift: LIFT + PAINT });
    line(out.near, f, [[u, -.55], [u, .55]], .3, paint, { step, lift: LIFT + PAINT * 1.5 });
  }
}
