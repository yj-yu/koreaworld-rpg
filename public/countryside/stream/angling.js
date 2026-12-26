// A place of an angler: a gap in the reeds, and with somebody there a deck of aluminium on legs at the water line with parasol, chair, cool box, three rods on their rest and
// a keep net, at night a lantern and glowing floats.
// Sources: rods are counted in kan of 1.8 m, and three of 2, 2.5 and 3 kan are the usual set (seoul.co.kr/news/2005/03/31/20050331058001).
// ESTIMATED: the deck of 1.9 by 1.5 m, all other gear.
import { hash, tint } from '../../nature/kit.js';
import { createHand } from './hand.js';
import { CLOTH, STEEL, chair, coolBox, deck, lantern, oneOf, parasol } from './parts.js';
import { fringe } from './reeds.js';

const KAN = 1.8;
export const RODS = [2, 2.5, 3].map(n => n * KAN);
const BLANK = [.12, .13, .15];
const LIGHTS = [[.3, 1, .35], [1, .3, .2]];

/** Rods on a rest in a frame whose origin lies on the deck. water: height of the surface there. Also used by the cabins */
export function rods(near, x0, z, water, night) {
  near.bar([x0 - .75, .3, z], [x0 + .75, .3, z], .018, .018, 4, STEEL, 2);
  for (const x of [x0 - .7, x0 + .7]) near.bar([x, 0, z], [x, .32, z], .018, .018, 4, STEEL);
  RODS.forEach((long, i) => {
    const x = x0 + (i - 1) * .5;
    const spread = (i - 1) * .12;
    const tip = [x + spread * long, .33 + .05 * long, z + long * .93];
    near.bar([x - spread * .5, .28, z - .5], tip, .016, .007, 3, BLANK);
    // the float stands under the tip; two hands of line let it drift out a little
    const [fx, fz] = [tip[0] + spread, tip[2] + .5];
    near.mark(0, night ? 1 : 0).bar([fx, water - .02, fz], [fx, water + .16, fz], .017, .012, 3, night ? LIGHTS[i % 2] : [.9, .4, .1], 1).mark();
  });
}

function* seat(hand, out, bank, seed, night) {
  const { far, near } = out;
  const v = -.9;
  const { high } = hand.range(0, v, .95, .75);
  const top = Math.max(high + .08, bank.level + .3);
  if (!hand.clear(0, 0, 3) || !hand.free(0, bank.crest, 1) || top - bank.level > 1.6) return;
  hand.put(0, v, top);
  deck(far, near, 1.9, 1.5, 0, [.66, .68, .68], (x, z) => hand.ground(x, v + z) - top);
  const [x, z] = bank.at(-.95, v);
  out.path(x, z, top, bank.yaw, [[0, 0], [1.9, 0]], .75);
  yield;
  const cloth = oneOf(CLOTH, seed, 1);
  chair(far, near, 0, -.2, 0, tint(cloth, .8));
  parasol(far, -.62, -.45, 0, cloth, { tilt: .12 });
  coolBox(far, .7, -.42, 0, oneOf([[.75, .2, .15], [.18, .36, .55], [.86, .86, .83]], seed, 2), .2);
  rods(near, 0, .62, bank.level - top, night);
  near.bar([-.85, .05, .7], [-.85, bank.level - top - .1, 1], .16, .16, 6, [.2, .32, .28], 1); // keep net
  if (night) lantern(near, .7, -.42, .35);
  hand.solid(0, v - .2, .3, top + .8);
}

export function* angling({ bank, seed }, env, out, { reeds: season, state }) {
  const hand = createHand(env, out, bank);
  if (state) yield* seat(hand, out, bank, seed, state === 'night');
  yield;
  yield* fringe(env, out, bank, season, [-9, 9], seed, { keep: u => Math.abs(u) > 1.7 + hash(seed, 5), blades: 9 });
}
