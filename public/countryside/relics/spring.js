// Mineral spring by a road (약수터): a stone basin fed by a spout under a small open roof, dippers on hooks, a drain, and benches.
// ESTIMATED: all of it. Nothing says how the water tastes, what it holds or whether it is fit to drink.
import { hash, tint } from '../../nature/kit.js';
import { hall } from '../../heritage-kr/parts/hall.js';
import { block } from '../../heritage-kr/parts/lay.js';
import { OLD, WOOD, plaque } from '../../heritage-kr/parts/timber.js';
import { DARK, GRANITE, worn } from '../../heritage-kr/stone.js';

const WATER = [.36, .47, .48];
const DIPPERS = [[.78, .24, .2], [.25, .45, .7], [.86, .74, .3]];

export function* basin(h, { w, d }) {
  const { far, near, out, at, seed } = h;
  const [a, b] = [w - 1.5, d - 1.7];
  const B = yield* hall(h, { w: a, d: b, terrace: .12, high: 2.2, wood: WOOD, thick: .17, seed, roof: { form: hash(seed, 1) < .5 ? 'gable' : 'hip', over: .65 } });
  plaque(near, out, at, 0, B.beam - .3, b / 2 + .12, '약수터', { high: .3 });
  yield;
  const y = B.stage;
  // rough stones behind, the spout in the middle one
  for (const [k, u] of [-.68, 0, .66].entries()) far.rock(u, y, -b / 2 + .32, .42, k === 1 ? .8 : .52, .28, worn(DARK, seed, k + 1), { seed: seed % 991 + k, sides: 7, rows: 3, sunk: .2 });
  near.bar([0, y + .72, -b / 2 + .5], [0, y + .67, -.12], .035, .035, 6, [.5, .42, .28], 1);
  near.bar([0, y + .66, -.13], [0, y + .36, -.08], .014, .02, 5, [.7, .8, .82]);
  // the basin: four sides and the water in it
  const [bw, bd, high] = [1.25, .72, .46];
  const z = .05;
  const stone = worn(GRANITE, seed, 9);
  for (const e of [-1, 1]) {
    far.box(0, y, z + e * (bd / 2 - .06), bw, high, .12, stone);
    far.box(e * (bw / 2 - .06), y, z, .12, high, bd - .24, stone);
  }
  far.quad([-bw / 2 + .1, y + .37, z + bd / 2 - .1], [bw / 2 - .1, y + .37, z + bd / 2 - .1], [bw / 2 - .1, y + .37, z - bd / 2 + .1], [-bw / 2 + .1, y + .37, z - bd / 2 + .1], WATER);
  near.box(0, y + .004, z + bd / 2 + .2, bw, .012, .16, tint(DARK, .6)); // the drain in front
  yield;
  // a rail between the posts with the dippers on it
  const rail = y + 1.35;
  near.bar([-a / 2, rail, -b / 2 + .12], [a / 2, rail, -b / 2 + .12], .025, .025, 5, OLD);
  for (let k = 0; k < 4; k++) {
    const x = (k < 2 ? -1 : 1) * (.45 + .32 * (k % 2));
    const col = DIPPERS[Math.floor(hash(seed, k, 3) * 3)];
    near.bar([x, rail, -b / 2 + .17], [x, rail - .3, -b / 2 + .19], .012, .012, 4, col);
    near.bar([x, rail - .42, -b / 2 + .2], [x, rail - .3, -b / 2 + .2], .05, .075, 8, col, 2);
  }
  block(out, at, 0, z, .62, 1);
}

/** Bench of planks on two stones */
export function* bench({ far, near, out, at, seed }, { w }) {
  const long = w - .2;
  const g = Math.max(at.ground(-long / 2, 0), at.ground(long / 2, 0));
  for (const e of [-1, 1]) far.box(e * long * .32, -.3, 0, .3, g + .68, .4, worn(GRANITE, seed, e + 2));
  for (const z of [-.14, .14]) far.box(0, g + .38, z, long, .07, .25, tint(OLD, .95 + z / 2), { bottom: true });
  for (const e of [-1, 1]) for (const z of [-.14, .14]) near.box(e * long * .32, g + .45, z, .04, .008, .04, [.5, .5, .5]);
  block(out, at, 0, 0, .4, .5);
  yield;
}
