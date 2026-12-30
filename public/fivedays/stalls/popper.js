// The rice popper: an iron drum over a gas flame that turns for some minutes until the pressure is right, then it is opened into a long wire cage with a bang.
//   Beside it stand bags of what is ready and tins with the rice and maize that people bring themselves.
// Sources: the drum is heated to a pressure of about ten bar and opened at once, and before it the man calls out so that nobody is frightened.
// ESTIMATED: sizes. The times are in bang.js.
import { hash, tint } from '../../nature/kit.js';
import { STEEL, face, gas, heap, pick, tag, varied } from './parts.js';

const IRON = [.2, .2, .21];
const PUFF = [.95, .9, .78];
/** Mouth of the drum in the frame of the stall: where the steam and the bang come from */
export const MOUTH = [0, .62, .42];

export function popper(h, { goods }) {
  const { far, near, seed, solid } = h;
  // frame, drum with its long neck, crank and gauge, gas ring
  far.bar([0, .6, -.42], [0, .64, .16], .23, .23, 9, IRON, 2);
  far.bar([0, .64, .16], [0, .62, .4], .16, .12, 8, tint(IRON, 1.3), 1);
  for (const [x, z] of [[-.28, -.4], [.28, -.4], [-.28, .1], [.28, .1]]) near.bar([x, -h.drop, z], [x * .6, .58, z], .02, .02, 4, STEEL);
  near.bar([0, .6, -.42], [0, .6, -.62], .025, .025, 5, STEEL).bar([0, .6, -.62], [.14, .5, -.62], .015, .015, 4, STEEL).bar([.14, .5, -.62], [.14, .5, -.74], .02, .02, 4, [.5, .2, .1], 1);
  near.bar([.12, .84, .1], [.12, .87, .1], .06, .06, 8, [.9, .9, .88], 1);
  near.bar([0, .12, -.14], [0, .18, -.14], .2, .2, 9, [.35, .33, .3]);
  // the cage: hoops and netting, 1.5 m long, open towards the drum
  const hoop = z => Array.from({ length: 8 }, (_, i) => [Math.cos(i / 8 * 2 * Math.PI) * .34, .5 + Math.sin(i / 8 * 2 * Math.PI) * .34, z]);
  const cage = [hoop(.5), hoop(1), hoop(1.55)];
  cage.forEach((ring, k) => ring.forEach((p, i) => {
    near.bar(p, ring[(i + 1) % 8], .012, .012, 3, STEEL);
    if (k) near.bar(cage[k - 1][i], p, .008, .008, 3, tint(STEEL, .9));
  }));
  heap(near, 0, .18, 1.1, .26, .16, PUFF, seed);
  solid(0, -.1, .34, .9);
  solid(0, .9, .36, .8);
  gas(h, .62, -.7);
  // clear bags with a red tie, tins in a row for the next loads
  const n = goods === 2 ? 7 : 3;
  for (let i = 0; i < n; i++) {
    const [x, z] = [1 + (i % 2) * .34, -.62 + Math.floor(i / 2) * .36];
    (i < 2 ? far : near).box(x, 0, z, .3, .5, .26, varied(pick([PUFF, [.9, .72, .4], [.94, .92, .88]], seed + i), seed, i), { taper: .8 });
    near.box(x, .5, z, .09, .1, .08, [.8, .2, .2]);
  }
  for (let i = 0; i < 4; i++) near.bar([-1.1 + i * .02, 0, -.6 + i * .34], [-1.1 + i * .02, .24, -.6 + i * .34], .1, .1, 8, [.72, .68, .5]).bar([-1.1 + i * .02, .22, -.6 + i * .34], [-1.1 + i * .02, .221, -.6 + i * .34], .095, .095, 8, i % 2 ? [.92, .76, .3] : [.93, .92, .86], 1);
  face(near, [[-1.35, .7, .2], [-.75, .7, .2], [-.75, .98, .16], [-1.35, .98, .16]], [.93, .9, .8], [0, 0, 1]);
  h.text('뻥튀기', -1.05, .22, .27, .76, .15, [.7, .1, .08]);
  tag(h, hash(seed, 3, 67) < .5 ? '쌀, 옥수수' : '강냉이', .95, .82, .5);
  solid(1.1, -.2, .5, .6);
}
