// Two holes of park golf side by side on a river meadow, played in opposite directions: tee mats, cups with flags on their greens, white stakes along the edge, a bench and a board.
// Sources: a par 3 is 40 to 60 m long (Korea Park Golf Association in bravo.etoday.co.kr/view/atc_view/14715); 97 courses in Gyeongnam, 95 in Gyeongbuk: regions.js;
//   closed for the turf in March and April: calendar.js.
// ESTIMATED: which meadow has one, tee mats of 1.2 m, flag poles of 2 m, the spacing of the stakes, colours. Courses have 9 holes or more; two of them are drawn.
import { hash, tint } from '../../nature/kit.js';
import { sheet } from '../hill/frame.js';
import { patch } from '../village/forms.js';
import { lawn } from './calendar.js';
import { createHand } from './hand.js';
import { STEEL, WOOD, board, parasol } from './parts.js';

export const HOLE = [42, 56]; // metres from the tee to the cup
const LANE = 9;               // metres between the middles of the two holes
const FLAGS = [[.85, .12, .1], [.95, .78, .1]];
const WHITE = [.94, .94, .92];
const INK = [.1, .16, .12];
const SPACING = 9;

function tee(hand, out, u, v, dir, number, long, closed) {
  if (!hand.pen.spot(u, v, dir * Math.PI / 2, 1)) return;
  const { far, near } = out;
  far.box(0, -.2, 0, 1.7, .26, 1.7, [.5, .47, .4], { top: [.18, .42, .24] });
  near.box(0, .06, .2, .5, .03, .5, [.12, .3, .17]);
  near.bar([0, .08, .3], [0, .13, .3], .02, .025, 5, [.95, .5, .1], 1); // rubber tee
  for (const x of [-.7, .7]) near.rock(x, .06, .55, .07, .07, .07, FLAGS[0], { rough: 0, sunk: 0, sides: 5, rows: 1 });
  if (closed) { // a rope across it
    for (const x of [-.95, .95]) far.bar([x, -.2, .95], [x, .8, .95], .02, .02, 4, STEEL, 1);
    far.bar([-.95, .72, .95], [.95, .72, .95], .014, .014, 3, [.9, .7, .1]);
  }
  if (!hand.pen.spot(u, v + 1.9, dir * -Math.PI / 2, .4)) return;
  const rows = closed ? [['휴장', .26, FLAGS[0]], ['잔디 보호', .15, INK]] : [[`${number}번 홀`, .22, INK], [`파3 ${long}m`, .17, INK]];
  board(hand.pen, { w: .9, h: .62, foot: .75, col: WHITE, border: [.16, .42, .26], rows });
  hand.pen.solid(0, 0, .2, 1.3);
}

/** The mown lane between a tee and its green, a little lighter than the rough */
function lane(hand, out, v, half, turf, seed) {
  const n = 8;
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const u = (i / n * 2 - 1) * half;
    const wide = 2.2 + .7 * hash(seed, i, 21);
    return [-wide, wide].map(w => [u, hand.ground(u, v + w) + .05, v + w]);
  });
  if (rows.some(([a, b]) => !hand.free(a[0], (a[2] + b[2]) / 2, 1))) return;
  hand.put(0, 0, 0);
  out.far.mark(1);
  sheet(out.far, rows, i => tint(turf, i % 2 ? 1.02 : 1.08));
  out.far.mark();
}

function* green(hand, out, env, bank, u, v, turf, k, closed) {
  if (!hand.free(u, v, 3)) return;
  const [x, z] = bank.at(u, v);
  out.far.at(0, 0, 0, 0);
  yield* patch(out.far, env.H, x, z, 0, 3.4, tint(turf, 1.16), k + 3);
  hand.put(u, v, env.H(x, z));
  out.near.mark(1).slab(Array.from({ length: 8 }, (_, i) => [.12 * Math.cos(i * Math.PI / 4), .12 * Math.sin(i * Math.PI / 4)]), .03, .055, [.07, .07, .07]).mark();
  if (closed) return;
  out.far.bar([0, 0, 0], [0, 2, 0], .018, .014, 4, WHITE, 1);
  const cloth = [[0, 1.95, 0], [0, 1.55, 0], [.5, 1.72, .1]];
  out.far.tri(...cloth, FLAGS[k]).tri(cloth[0], cloth[2], cloth[1], FLAGS[k]);
}

export function* golf({ bank, seed }, env, out, { day, state }) {
  const hand = createHand(env, out, bank);
  const closed = state === 'rests';
  const turf = lawn(day);
  const middle = bank.crest - 14;
  for (let k = 0; k < 2; k++) {
    const long = Math.round(HOLE[0] + (HOLE[1] - HOLE[0]) * hash(seed, k));
    const dir = k ? -1 : 1;
    const v = middle + dir * LANE / 2;
    tee(hand, out, -dir * long / 2, v, dir, k + 1, long, closed);
    yield;
    lane(hand, out, v, long / 2 - 2.5, turf, seed + k);
    yield* green(hand, out, env, bank, dir * long / 2, v, turf, k, closed);
    yield;
  }
  for (const v of [middle - LANE - 1, middle + LANE + 1]) {
    for (let u = -3 * SPACING; u <= 3 * SPACING; u += SPACING) {
      if (!hand.free(u, v, .2)) continue;
      hand.put(u, v, hand.ground(u, v));
      out.far.bar([0, -.2, 0], [0, .5, 0], .03, .03, 4, WHITE, 1);
    }
    yield;
  }
  const { pen } = hand;
  if (!pen.spot(0, middle - LANE - 3, 0, 1)) return;
  out.far.box(0, .42, 0, 1.7, .06, .4, WOOD, { bottom: true }).box(0, .66, -.22, 1.7, .3, .05, WOOD, { bottom: true });
  for (const x of [-.65, .65]) out.near.box(x, -.1, 0, .06, .52, .36, STEEL);
  if (!closed) parasol(out.far, 1.15, 0, 0, [.2, .45, .32]);
  pen.solid(0, 0, .6, .9);
}
