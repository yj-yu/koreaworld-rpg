// The free foot bath by the road: a long trough between two benches on a deck, under an open roof.
//   ESTIMATED: that this place has one and where, form and size (deck 7 by 4.2 m, trough 5 by .9 m).
import { hash, tint } from '../../nature/kit.js';
import { frame } from '../hill/frame.js';
import { LAYER, WHITE } from '../town/forms.js';
import { groundRange } from '../village/forms.js';
import { longRoof } from '../village/roofs.js';

const WOOD = [.56, .41, .27];
const DECK = [.63, .5, .36];
const STONE = [.6, .59, .56];
const WATER = [.42, .6, .6];
const TILE = [.24, .26, .28];
export const [W, D] = [7, 4.2];
const TROUGH = [5, .9];
const UNEVEN = 1; // metres of height under the deck
const RIM = .42;
const LEVEL = .3; // of the water above the deck

/** Height of the deck, or null where the ground falls away too much */
export function deckAt(site, H) {
  const { low, high } = groundRange(H, site.x, site.z, 4);
  return high - low > UNEVEN ? null : { y: high + .14, drop: high - low + .14 };
}
export const waterAt = deck => deck.y + LEVEL;

export function* buildFootbath(site, env, out) {
  const deck = deckAt(site, env.H);
  if (!deck) return;
  const f = frame(site, env);
  if (![-3, 0, 3].every(u => [-1.7, 1.7].every(v => f.free(u, v, .5)))) return;
  const { y, drop } = deck;
  const [far, near] = [out.far, out.near].map(S => S.at(site.x, y, site.z, site.yaw));
  far.box(0, -drop - .2, 0, W, drop + .2, D, tint(DECK, .85), { top: DECK });
  // the trough: a rim of stone round the water
  const [l, b] = TROUGH;
  for (const e of [-1, 1]) {
    far.box(0, 0, e * (b / 2 + .11), l + .44, RIM, .22, STONE);
    far.box(e * (l / 2 + .11), 0, 0, .22, RIM, b, STONE);
  }
  far.quad([-l / 2, LEVEL, b / 2], [l / 2, LEVEL, b / 2], [l / 2, LEVEL, -b / 2], [-l / 2, LEVEL, -b / 2], WATER);
  yield;
  // benches: people sit along both sides with their feet in the water
  for (const e of [-1, 1]) {
    far.box(0, RIM, e * (b / 2 + .32), l, .07, .5, WOOD, { bottom: true });
    for (let i = 0; i < 4; i++) near.box(-l / 2 + .4 + i * (l - .8) / 3, 0, e * (b / 2 + .42), .1, RIM, .3, tint(WOOD, .75));
  }
  const posts = [-1, 0, 1].flatMap(i => [-1, 1].map(e => [i * (W / 2 - .35), e * (D / 2 - .3)]));
  for (const [u, v] of posts) {
    far.bar([u, 0, v], [u, 2.5, v], .085, .085, 4, tint(WOOD, .85));
    f.solid(out, u, v, .13, y - f.ground(u, v) + 2.4);
  }
  for (const u of [-1.7, 0, 1.7]) f.solid(out, u, 0, .72, RIM + drop);
  yield* longRoof(far, near, { hw: W / 2 + .5, hd: D / 2 + .5, y: 2.5, rise: 1.15, kind: 'gable', col: TILE, wood: tint(WOOD, .8) });
  yield;
  // spout, tap to rinse the feet, shoe rack, plate
  near.box(-l / 2 - .5, 0, 0, .5, .8, .5, STONE, { taper: .85 }).bar([-l / 2 - .3, .66, 0], [-l / 2 + .12, .6, 0], .045, .045, 5, [.5, .42, .3], 1);
  near.box(l / 2 + .75, 0, -.9, .3, .85, .3, tint(STONE, .9)).bar([l / 2 + .6, .7, -.9], [l / 2 + .4, .66, -.9], .03, .03, 4, [.7, .7, .7], 1);
  for (const h of [.1, .42]) near.box(l / 2 + .7, h, .95, .36, .05, 1.2, tint(WOOD, .9), { bottom: true });
  for (const z of [.38, 1.52]) near.box(l / 2 + .7, 0, z, .36, .65, .05, tint(WOOD, .75));
  for (let i = 0; i < 4; i++) if (hash(site.seed, i, 31) < .5) near.box(l / 2 + .66, .15, .55 + i * .28, .28, .09, .2, [[.2, .2, .22], [.7, .68, .64], [.5, .2, .2]][i % 3]);
  near.box(0, 2.24, D / 2 - .16, 2, .42, .08, tint(WOOD, .6), { bottom: true });
  const [x, z] = f.world(0, D / 2 - .12 + LAYER);
  out.text('족욕장', x, z, Math.sin(site.yaw), Math.cos(site.yaw), .8, y + 2.31, .29, WHITE);
  // a step down to the road, and the deck to walk on beside the trough
  near.box(0, -drop - .15, D / 2 + .2, 2.4, drop * .5 + .15, .42, tint(STONE, 1.04));
  for (const e of [-1, 1]) {
    const [a, c] = f.world(-W / 2, e * (D / 2 - .55));
    out.path(a, c, y, site.yaw, [[0, 0], [W / 2, 0], [W, 0]], .5);
  }
}
