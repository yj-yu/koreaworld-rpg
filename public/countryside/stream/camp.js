// Campers on the meadow of a river: dome tents and a tarp from spring to autumn, at weekends and in the summer holidays, with table, chairs and a fire bowl. The fire place of
// blackened stones stays when they are gone.
// ESTIMATED: which meadow, all sizes (a tent for two is 2.2 m wide and 1.25 m high), colours, number of tents.
import { hash, tint } from '../../nature/kit.js';
import { sheet } from '../hill/frame.js';
import { createHand } from './hand.js';
import { CLOTH, DARK, STEEL, WOOD, chair, coolBox, lantern, oneOf } from './parts.js';
import { fringe } from './reeds.js';

const { PI, cos, sin } = Math;
const TENT = [[.72, .4, .14], [.3, .42, .3], [.68, .62, .48], [.24, .38, .55]];
const ASH = [.2, .19, .18];

/** Dome over two crossed poles, its door towards +z. lit: a lamp inside shines through the cloth */
function dome(far, near, col, lit) {
  const [half, high, n] = [1.1, 1.25, 8];
  const rows = [0, .35, .7, 1].map(t => Array.from({ length: n }, (_, i) => {
    const a = (i + .5) / n * 2 * PI;
    const k = cos(t * PI / 2) * (t < 1 ? 1 : 0);
    return [sin(a) * half * k, -.03 + high * sin(t * PI / 2), cos(a) * half * 1.15 * k];
  }));
  far.mark(0, lit ? .45 : 0);
  sheet(far, rows, (i, j) => tint(col, (i > 1 ? 1.15 : 1) * (j % 2 ? .94 : 1.04)), { closed: true, flat: true });
  far.mark();
  // porch: two flaps before the door
  const [y, z] = [.95, 1.75];
  for (const e of [-1, 1]) {
    const flap = [[e * .75, 0, 1.05], [0, .02, z], [0, y, .92]];
    const c = tint(col, .8);
    far.tri(...flap, c).tri(flap[0], flap[2], flap[1], c);
    near.bar([e * 1.05, 0, .9], [e * 1.7, .02, 1.7], .012, .012, 3, [.85, .8, .6]);
  }
}

/** Tarp on two poles with the corners pulled down, table, chairs and cool box under it */
function tarp(far, near, seed, state) {
  const col = oneOf(CLOTH, seed, 5);
  const ridge = [[-1.7, 2.1, 0], [1.7, 2.1, 0]];
  const low = z => [[-2, 1.25, z], [2, 1.25, z]];
  for (const z of [-1.7, 1.7]) {
    const [a, b] = low(z);
    sheet(far, [[ridge[0], ridge[1]], [a, b]], z > 0 ? col : tint(col, 1.1), { flat: true });
    const under = z > 0 ? [ridge[0], ridge[1], b, a] : [ridge[1], ridge[0], a, b];
    far.quad(...under, tint(col, .65));
    for (const [x, y] of [a, b]) near.bar([x, y, z], [x * 1.15, 0, z * 1.25], .012, .012, 3, [.85, .8, .6]);
  }
  for (const [x, y] of ridge) far.bar([x, -.1, 0], [x, y, 0], .025, .025, 4, STEEL);
  far.box(0, .42, 0, 1.1, .04, .6, WOOD, { bottom: true });
  for (const x of [-.45, .45]) near.box(x, 0, 0, .04, .42, .5, DARK);
  chair(far, near, -.2, -.85, 0, oneOf(CLOTH, seed, 6));
  chair(far, near, .6, -.85, 0, oneOf(CLOTH, seed, 6));
  coolBox(near, -1.2, .3, 0, [.8, .78, .7]);
  if (state === 'night') lantern(near, .3, 0, .46);
}

function fire(far, near, seed, state) {
  far.bar([0, -.02, 0], [0, .03, 0], .42, .36, 8, ASH, 1);
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4;
    near.rock(.46 * cos(a), 0, .46 * sin(a), .15, .13, .13, tint([.42, .41, .39], .7 + .5 * hash(seed, i)), { seed: seed + i, rough: .3, sunk: .3, sides: 5, rows: 1 });
  }
  if (state !== 'night') return;
  far.mark(0, 1, .8); // flames flicker as grass sways
  for (let i = 0; i < 3; i++) far.blade(.1 * cos(i * 2), .03, .1 * sin(i * 2), .4, .2, i * 2, .06, [1, .5, .12]);
  far.mark();
}

export function* camp({ bank, seed }, env, out, { reeds: season, state }) {
  const hand = createHand(env, out, bank);
  const { pen, far, near } = hand;
  const middle = bank.crest - 7;
  if (pen.spot(1.2, middle + 3.4, 0, .6)) fire(far, near, seed, state);
  yield;
  if (state) {
    const many = 1 + Math.floor(hash(seed, 1) * 3);
    for (const [i, u, v, turn] of [[0, -4.2, -1, .5], [1, -8.4, .6, .8], [2, 7.6, -1.6, -.7]].slice(0, many)) {
      if (!pen.spot(u, middle + v, turn, 1.5)) continue;
      dome(far, near, oneOf(TENT, seed + i, 2), state === 'night');
      pen.solid(0, 0, .9, 1.2);
      yield;
    }
    if (pen.spot(1.6, middle - .8, .1, 2)) tarp(far, near, seed, state);
    yield;
  }
  yield* fringe(env, out, bank, season, [-9, 9], seed, { keep: u => Math.abs(u) > 2.4, blades: 8 });
}
