// Low concrete weir that dams a stream for the paddies beside it, with a stepped fishway along the near bank and a sluice gate at its head.
// ESTIMATED: a sill 1 m wide and 25 cm over the water, an apron behind it, pools of 1.2 by 1.4 m, the hand wheel of the gate.
import { hash, mix, tint } from '../../nature/kit.js';
import { createHand } from './hand.js';
import { CONCRETE, STEEL } from './parts.js';
import { fringe } from './reeds.js';

const WET = [.36, .37, .33];
const FOAM = [.8, .84, .84];
const GATE = [.18, .36, .52];
const { min } = Math;

export function* weir({ bank, seed }, env, out, { reeds: season }) {
  const hand = createHand(env, out, bank);
  const { width, level } = bank;
  if (!hand.clear(0, width / 2, width / 2 + 3)) return;
  const down = hash(seed, 1) < .5 ? -1 : 1; // which way along the shore the water goes
  const top = level + .25;
  const from = 1.7; // the fishway takes the strip along the bank
  const n = Math.ceil((width + 1.2 - from) / 4.5);
  const long = (width + 1.2 - from) / n;
  for (let i = 0; i < n; i++) {
    const v = from + (i + .5) * long;
    const foot = min(hand.ground(0, v), level - .5) - .2;
    const c = tint(CONCRETE, .9 + .14 * hash(seed, i, 2));
    hand.put(0, v, 0);
    out.far.box(0, foot, 0, 1, top - foot, long, WET, { top: c });
    out.far.box(down * 1.35, foot, 0, 1.7, level + .06 - foot, long, WET, { top: mix(c, WET, .5) });
    // white water over the apron, in ragged tongues
    for (let k = 0; k < 7; k++) {
      const z = (k + .5) / 7 * long - long / 2;
      const w = long / 14 * (.6 + hash(seed + i, k, 3));
      const [a, b] = [down * .55, down * (1.6 + 1.4 * hash(seed + i, k, 5))];
      const tip = z + (hash(seed + i, k, 4) - .5) * w;
      const c1 = tint(FOAM, .8 + .2 * hash(k, i));
      const y = level + .1;
      const [p, q, r] = [[a, y, z + w], [a, y, z - w], [b, y, tip]];
      if (down > 0) out.near.tri(p, r, q, c1);
      else out.near.tri(p, q, r, c1);
    }
    if (i % 3 === 2) yield;
  }
  yield;
  // fishway: two side walls and cross walls that step down with the water
  const floor = min(hand.ground(0, 1), level - .4) - .2;
  hand.put(down * 1.2, .9, 0);
  for (const z of [-.8, .75]) out.far.box(0, floor, z, 5.6, level + .45 - floor, .18, CONCRETE);
  for (let i = 0; i < 5; i++) out.far.box(down * (i * 1.1 - 2.2), floor, 0, .14, level + .28 - i * .06 - floor, 1.37, tint(CONCRETE, .9));
  yield;
  // sluice gate on the bank, where the canal of the fields begins
  const g = hand.ground(down * -3.2, -.4);
  if (hand.clear(down * -3.2, -.4, .8)) {
    hand.put(down * -3.2, -.4, g);
    for (const x of [-.55, .55]) out.far.box(x, -.6, 0, .18, 2, .4, CONCRETE);
    out.far.box(0, 1.4, 0, 1.28, .14, .4, CONCRETE, { bottom: true }).box(0, -.3, 0, .92, 1, .06, GATE, { bottom: true });
    out.far.bar([0, .7, 0], [0, 2.15, 0], .03, .03, 5, STEEL, 1);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i, i + 1].map(k => [.28 * Math.cos(k * Math.PI / 4), 2.02, .28 * Math.sin(k * Math.PI / 4)]);
      out.near.bar(a, b, .02, .02, 3, GATE);
      if (i % 2) out.near.bar([0, 2.02, 0], a, .014, .014, 3, GATE);
    }
    hand.solid(down * -3.2, -.4, .6, g + 1.5);
  }
  yield* fringe(env, out, bank, season, [-9, 9], seed, { keep: u => Math.abs(u) > 4.6, blades: 8 });
}
