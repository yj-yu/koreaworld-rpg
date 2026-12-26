// Resting place by a long cycle road on the levee: an open shelter with benches, a hand pump for tyres, a rack for bicycles, a blue board.
// Which counties the cycle roads pass: regions.js.
// ESTIMATED: a shelter of 3.6 by 2.6 m, pump and rack, that the road on the levee carries the cycle road, colours. No stamp booths: their places are known and are not these.
import { tint } from '../../nature/kit.js';
import { gable } from '../field/parts.js';
import { createPen } from '../harbour/pen.js';
import { createHand } from './hand.js';
import { DARK, STEEL, WOOD, board, oneOf } from './parts.js';

const BLUE = [.08, .27, .58];
const WHITE = [.94, .94, .92];
const ROOF = [[.36, .27, .22], [.24, .36, .32], [.42, .44, .46]];

function shelter(pen, out, seed) {
  if (!pen.spot(0, 0, 0, 2.3)) return false;
  const { far, near } = out;
  far.box(0, -.35, 0, 4, .43, 3, [.63, .62, .59]);
  for (const x of [-1.6, 1.6]) {
    for (const z of [-1.1, 1.1]) {
      far.box(x, .08, z, .14, 2.25, .14, WOOD);
      pen.solid(x, z, .1, 2.3);
    }
  }
  const col = oneOf(ROOF, seed, 1);
  gable(far, 0, 2.33, 0, 3.4, 2.4, .7, .3, col, tint(col, .6));
  for (const z of [-1.1, 1.1]) far.box(0, 2.2, z, 3.34, .13, .1, tint(WOOD, .85), { bottom: true });
  // benches along the back and one side, open towards the river
  far.box(0, .45, -.95, 2.8, .07, .42, tint(WOOD, 1.15), { bottom: true });
  far.box(0, .72, -1.17, 2.8, .32, .05, tint(WOOD, 1.1), { bottom: true });
  for (const x of [-1.2, 0, 1.2]) near.box(x, .08, -.95, .08, .37, .34, DARK);
  pen.solid(0, -.95, .3, .6);
  return true;
}

function pump(pen, out) {
  if (!pen.spot(3.1, .4, .3, .4)) return;
  const { far, near } = out;
  far.box(0, -.15, 0, .42, .2, .5, DARK).bar([0, .05, 0], [0, .92, 0], .055, .055, 6, [.86, .4, .1], 1);
  far.bar([0, .9, 0], [0, 1.18, 0], .02, .02, 4, STEEL).bar([-.24, 1.18, 0], [.24, 1.18, 0], .022, .022, 4, DARK, 2);
  const hose = [[.05, .2, .05], [.24, .06, .22], [.32, .3, .2], [.12, .62, .08]];
  for (let i = 1; i < hose.length; i++) near.bar(hose[i - 1], hose[i], .014, .014, 3, DARK);
  pen.solid(0, 0, .15, 1.1);
}

/** Three hoops of pipe, wide enough for a bicycle on either side */
function rack(pen, out) {
  for (const x of [-4.3, -3.5, -2.7]) {
    if (!pen.spot(x, 0, Math.PI / 2, .4)) continue;
    const hoop = [[-.4, -.1, 0], [-.4, .62, 0], [-.22, .8, 0], [.22, .8, 0], [.4, .62, 0], [.4, -.1, 0]];
    for (let i = 1; i < hoop.length; i++) out.far.bar(hoop[i - 1], hoop[i], .028, .028, 5, STEEL);
    pen.solid(0, 0, .3, .8);
  }
}

export function* cycle({ bank, seed }, env, out) {
  const hand = createHand(env, out, bank);
  // the first level ground behind the top of the bank that is not the road itself
  for (const back of [3.2, 5.5, 8, 10.5]) {
    const v = bank.crest - back;
    if (!hand.free(0, v, 2.6)) continue;
    const [x, z] = bank.at(0, v);
    const pen = createPen(env, out, x, z, bank.yaw);
    if (!shelter(pen, out, seed)) continue;
    yield;
    pump(pen, out);
    rack(pen, out);
    yield;
    if (pen.spot(2.7, 1.9, .2, .4)) {
      board(pen, { w: 1.3, h: .66, foot: 1.3, col: BLUE, border: WHITE, rows: [['자전거 쉼터', .2, WHITE], ['공기 주입기', .14, WHITE]] });
      pen.solid(0, 0, .3, 1.9);
    }
    return;
  }
}
