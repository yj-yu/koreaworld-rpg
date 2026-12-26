// Floating cabin of anglers (좌대) on a reservoir: a raft with a small house, a porch towards open water, rail and rod rests, held by four poles, with the punt that brings them.
// Sources: such cabins are let by the night for two people (seoul.co.kr/news/2005/03/31/20050331058001); where they are: regions.js.
// ESTIMATED: a raft of 4.6 by 5.6 m, 35 cm over the water; the house of 3 by 2.4 m; colours; its distance of some 20 m from the shore.
import { hash, tint } from '../../nature/kit.js';
import { rods } from './angling.js';
import { createHand } from './hand.js';
import { CLOTH, DARK, STEEL, WOOD, chair, lantern, oneOf } from './parts.js';
import { fringe } from './reeds.js';

const WALL = [[.82, .82, .78], [.55, .66, .7], [.72, .62, .45]];
const ROOF = [[.2, .34, .5], [.5, .22, .17], [.25, .38, .28]];
const DRUM = [.16, .32, .5];
const DECK = .35; // metres over the water
const W = 4.6;
const L = 5.6;

function house(far, near, seed, lit) {
  const wall = oneOf(WALL, seed, 1);
  const roof = oneOf(ROOF, seed, 2);
  far.box(0, DECK, -1.3, 3, 2.05, 2.4, wall);
  // flat roof that leans to the back and reaches over the porch
  const slope = (z, up) => DECK + 2.32 + .09 * z + up;
  const [a, b] = [-2.75, .75];
  const edge = up => [[-1.7, slope(b, up), b], [1.7, slope(b, up), b], [1.7, slope(a, up), a], [-1.7, slope(a, up), a]];
  const top = edge(.07);
  const low = edge(0);
  far.quad(...top, roof).quad(low[3], low[2], low[1], low[0], tint(wall, .7));
  for (let i = 0; i < 4; i++) far.quad(low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i], tint(roof, .8));
  for (const x of [-1.6, 1.6]) far.bar([x, DECK, .65], [x, DECK + 2.36, .65], .035, .035, 4, STEEL);
  far.box(.55, DECK + .02, -.12, .8, 1.8, .1, tint(wall, .6));
  far.mark(0, lit ? .8 : 0).box(-.75, DECK + .85, -.12, .85, .7, .1, lit ? [1, .85, .55] : [.24, .31, .35], { bottom: true }).mark();
  near.box(.86, DECK + .9, -.05, .05, .14, .05, DARK);
}

function punt(far, near, x, z) {
  const hull = [[-.55, -1.5], [.55, -1.5], [.6, .8], [.32, 1.75], [-.32, 1.75], [-.6, .8]].map(([a, b]) => [x + a, z + b]);
  const inner = [[-.42, -1.35], [.42, -1.35], [.46, .75], [.22, 1.5], [-.22, 1.5], [-.46, .75]].map(([a, b]) => [x + a, z + b]);
  far.slab(hull, -.12, .3, [.2, .38, .46], { top: [.62, .68, .68] });
  near.slab(inner, .2, .345, [.3, .36, .38]);
  near.box(x, .3, z - .5, .95, .09, .22, WOOD).box(x, .3, z + .55, .95, .09, .22, WOOD);
}

export function* cabin({ bank, seed }, env, out, { reeds: season, state }) {
  const hand = createHand(env, out, bank);
  const { far, near } = out;
  const v = 19;
  if (hand.open(0, v, 6.5)) {
    const turn = (hash(seed, 3) - .5) * .5;
    hand.put(0, v, bank.level, turn);
    far.box(0, DECK - .12, 0, W, .12, L, tint(WOOD, .75), { top: tint(WOOD, 1.1), bottom: true });
    for (const x of [-1.7, 0, 1.7]) far.box(x, -.3, 0, .62, DECK + .18, L - .3, DRUM);
    for (const x of [-1, 1]) for (const z of [-1, 1]) far.bar([x * (W / 2 + .08), -1, z * 2.4], [x * (W / 2 + .08), 1.7, z * 2.4], .045, .045, 5, STEEL, 1);
    yield;
    house(far, near, seed, state === 'night');
    yield;
    for (const x of [-1, 1]) {
      const side = x * (W / 2 - .06);
      for (const h of [.45, .85]) near.bar([side, DECK + h, -2.7], [side, DECK + h, 2.7], .022, .022, 4, STEEL);
      for (const z of [-2.7, -.9, .9, 2.7]) near.bar([side, DECK, z], [side, DECK + .87, z], .025, .025, 4, STEEL);
    }
    punt(far, near, W / 2 + .85, -.4);
    yield;
    if (state) {
      hand.put(0, v, bank.level + DECK, turn);
      for (const x of [-1, 1]) chair(far, near, x, 1.35, 0, tint(oneOf(CLOTH, seed, 4), .85));
      rods(near, 0, 2.55, -DECK, state === 'night');
      if (state === 'night') lantern(near, 1.9, .9, 0);
    }
    for (const [a, b, r] of [[0, v, 2.3], [0, v - 1.6, 1.6]]) hand.solid(a, b, r, bank.level + (r < 2 ? 2.4 : DECK));
  }
  yield;
  yield* fringe(env, out, bank, season, [-10, 10], seed, { blades: 9 });
}
