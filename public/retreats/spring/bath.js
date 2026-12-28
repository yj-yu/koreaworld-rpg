// The public foot bath of a hot spring town: a long shallow basin of stone under an open roof, planks to sit on at both sides, warm water that runs in from a spout,
// a low tap to wash the feet first, and shelves for shoes.
// Documented: free, in the open, water kept at 39 to 42 degrees, feet washed first (Yuseong-gu, yuseong.go.kr); a dragon's head as the spout at Dongnae (Busan).
// ESTIMATED: size and form of the basin and roof; water 35 cm deep, seat 40 cm over the floor of the basin.
import { tint } from '../../nature/kit.js';
import { DARKWOOD, PAPER, PLANK, SHINGLE, STEEL, STONE, lamp, saddle } from '../wood.js';
import { stand } from '../stand.js';

export const BASIN = { long: 5.4, wide: 1.1, rim: .42, water: .32, seat: .75 }; // seat: metres from the middle line to the middle of the plank
const WATER = [.36, .55, .53];
const DRY = [.5, .49, .46];

export function* bath(piece, env, out, { open, dark }) {
  const h = stand(env, out, piece, { half: [3.4, 1.9], fall: 1.5 });
  if (!h) return;
  const { far, near } = h;
  const { long, wide, rim, water } = BASIN;
  const [a, b] = [long / 2, wide / 2];
  // paved floor round it
  far.box(0, -h.drop - .3, 0, long + 2, h.drop + .36, 4.2, STONE, { top: tint(STONE, 1.12) });
  yield;
  for (const e of [-1, 1]) {
    far.box(0, .06, e * (b + .12), long + .5, rim - .06, .24, tint(STONE, .85));
    far.box(e * (a + .13), .06, 0, .26, rim - .06, wide, tint(STONE, .9));
    far.box(0, rim, e * (b + .2), long + .2, .05, .44, PLANK, { bottom: true });
    for (let i = 0; i < 5; i++) near.quad([(i - 2) * 1.1 - .01, rim + .056, e * (b + .2) + .22], [(i - 2) * 1.1 + .01, rim + .056, e * (b + .2) + .22], [(i - 2) * 1.1 + .01, rim + .056, e * (b + .2) - .22], [(i - 2) * 1.1 - .01, rim + .056, e * (b + .2) - .22], tint(PLANK, .5));
  }
  const y = open ? water : .08;
  far.quad([-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b], open ? WATER : DRY);
  yield;
  for (const x of [-a - .3, a + .3]) for (const z of [-1.75, 1.75]) far.box(x, .06, z, .16, 2.5, .16, DARKWOOD);
  saddle(far, long + .6, 3.5, 2.55, .95, SHINGLE, { over: .4, gable: tint(PLANK, .9) });
  yield;
  // the spout, and the low tap beside the way in
  near.box(-a - .05, rim, 0, .34, .5, .5, tint(STONE, .7), { taper: .8 }).bar([-a + .1, rim + .3, 0], [-a + .34, rim + .24, 0], .05, .045, 7, STEEL, 1);
  if (open) near.bar([-a + .36, rim + .2, 0], [-a + .42, water, 0], .02, .03, 5, [.8, .88, .88]);
  near.box(a + .75, -h.drop, 1.4, .3, .65 + h.drop, .3, STONE).bar([a + .75, .55, 1.4], [a + .5, .5, 1.4], .02, .02, 4, STEEL);
  near.box(a + .55, .06, -1.5, .4, 1, .9, PLANK);
  for (const s of [.35, .7]) near.box(a + .34, s, -1.5, .02, .28, .8, DARKWOOD);
  if (dark) for (const x of [-1.6, 1.6]) lamp(near, x, 2.35, 0, .2);
  yield;
  near.box(0, 2.1, 1.83, 2.1, .34, .05, DARKWOOD, { bottom: true });
  h.text('무료 족욕장', 0, 1.86, .8, 2.17, .2, PAPER);
  for (const e of [-1, 1]) h.wall(-a, e * b, a, e * b, .25, .2);
  for (const x of [-a - .3, a + .3]) for (const z of [-1.75, 1.75]) h.solid(x, z, .12, 2.5);
}

/** Places on the planks, looking over the water: { u, v, turn } in the frame of the piece */
export const SEATS = [-1.65, -.55, .55, 1.65].flatMap(u => [{ u, v: BASIN.seat, turn: Math.PI }, { u, v: -BASIN.seat, turn: 0 }]);
