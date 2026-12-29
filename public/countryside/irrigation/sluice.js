// Gate in a river bank (baesumun): the ditches of the fields run out through it, and it is shut when the river rises. A culvert of concrete under
// the bank ends at the water in one or two openings with a steel leaf each; over them is a deck with the hoists, and a footbridge leads there from the top of the bank.
// ESTIMATED: openings of 1.5 m by up to 1.6 m, lower in low banks, and everything else.
import { hash, tint } from '../../nature/kit.js';
import { handWheel, panel } from '../field/parts.js';
import { bankFrame } from './bank-frame.js';
import { bankLift } from './calendar.js';
import { leaf } from './gates.js';
import { CONCRETE, DARK, GATE, STEEL, WHEEL } from './palette.js';
import { board, ladder, rail, staff } from './safety.js';

const OPEN = 1.5;
const PIER = .45;
const OUT = .9;     // metres the piers stand out before the wall
const FACE = -.4;   // place of the wall, a little up from the water line
const BODY = 2.2;   // metres of the culvert that show behind it
const BRIDGE = .9;  // width of the footbridge
const STEEP = .4;   // its steepest slope

const bays = seed => (hash(seed, 461) < .4 ? 2 : 1);
const wide = seed => bays(seed) * (OPEN + PIER) + PIER;

export function room({ crest }, seed) {
  return { v: crest / 2 - .4, r: Math.hypot(wide(seed) / 2 + 2, 1.4 - crest / 2) + .8 };
}

export function* sluice(site, env, out) {
  const { bank, seed } = site;
  const { ground, put, spot, block } = bankFrame(site, env, out);
  const { far, near } = out;
  if (bank.rise < 1.2 || bank.crest > FACE - 1.5 || !spot(0, bank.crest, 1)) return;
  const n = bays(seed);
  const w = wide(seed);
  const high = Math.max(1, Math.min(1.6, bank.rise * .6));
  const sill = bank.level - .15;
  const foot = Math.min(ground(-w / 2, FACE + OUT), ground(w / 2, FACE + OUT), sill) - .4;
  const deck = Math.max(sill + 2 * high + .4, ground(0, bank.crest) + .1);
  const [front, rear, end] = [FACE + OUT + .1, FACE - .5, bank.crest - .4];
  const landing = ground(0, end) + .08;
  if ((deck + .2 - landing) / (rear - end) > STEEP) return;
  const lift = bankLift(env.day, seed);
  yield;
  put(0, 0, 0);
  far.box(0, foot, FACE - BODY / 2, w, sill + high + .35 - foot, BODY, tint(CONCRETE, .95), { top: tint(CONCRETE, 1.04) });
  for (let k = 0; k <= n; k++) {
    const u = -w / 2 + PIER / 2 + k * (OPEN + PIER);
    far.box(u, foot, FACE + OUT / 2, PIER, deck - foot, OUT, CONCRETE);
  }
  far.box(0, deck, (front + rear) / 2, w + .5, .2, front - rear, tint(CONCRETE, 1.05), { bottom: true });
  yield;
  for (let k = 0; k < n; k++) {
    const u = -w / 2 + PIER + OPEN / 2 + k * (OPEN + PIER);
    put(u, FACE, sill);
    panel(far, 0, .05, 0, 0, OPEN, high, DARK); // the mouth of the culvert
    put(u, FACE + .4, sill);
    leaf(far, near, 0, OPEN, high, lift);
    put(u, FACE + .4, deck + .2);
    near.bar([0, sill - deck + high + lift * (high + .1) - .1, 0], [0, 1.15, 0], .035, .035, 5, STEEL, 1);
    far.box(0, 0, 0, .34, .75, .34, tint(GATE, 1.3));
    handWheel(near, 0, .95, 0, .28, WHEEL);
    yield;
  }
  put(0, 0, 0);
  const at = deck + .2;
  const [e, b] = [w / 2 + .15, BRIDGE / 2];
  rail(far, near, [[-e, at, rear + .1], [-e, at, front - .1], [e, at, front - .1], [e, at, rear + .1]]);
  // footbridge: a sloping slab with a rail on each side
  const slab = tint(CONCRETE, 1.02);
  const under = .16;
  far.quad([-b, at, rear], [b, at, rear], [b, landing, end], [-b, landing, end], slab);
  far.quad([-b, landing - under, end], [b, landing - under, end], [b, at - under, rear], [-b, at - under, rear], tint(slab, .8));
  far.quad([b, at - under, rear], [b, landing - under, end], [b, landing, end], [b, at, rear], slab);
  far.quad([-b, landing - under, end], [-b, at - under, rear], [-b, at, rear], [-b, landing, end], slab);
  for (const side of [-1, 1]) rail(near, near, [[side * (b - .04), landing, end + .1], [side * (b - .04), at, rear]]);
  out.path(...bank.at(0, rear), at, bank.yaw - Math.PI / 2, [[end - rear - .3, landing - .08 - at], [end - rear, landing - at], [0, 0], [front - rear, 0]], b, 1);
  yield;
  staff(near, -w / 2 + PIER / 2, FACE + OUT, sill, Math.min(3, deck - sill - .2));
  put(w / 2, FACE + OUT / 2, 0, Math.PI / 2);
  ladder(near, 0, 0, Math.max(sill, ground(w / 2, FACE + OUT / 2) - .1), deck);
  block(0, FACE + OUT / 2, w, OUT, deck);
  const [u, v] = [1.6, bank.crest - .5];
  if (spot(u, v, .7)) {
    const y = ground(u, v);
    board(out, () => put(u, v, y, Math.PI), [...bank.at(u, v), -Math.sin(bank.yaw), -Math.cos(bank.yaw)], y);
  }
}
