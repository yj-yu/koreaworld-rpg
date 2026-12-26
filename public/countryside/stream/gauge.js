// Water level station: staff gauges that step down the bank, one metre each, and a pole with a level sensor on an arm, its box and a solar panel.
// ESTIMATED: boards of 20 by 100 cm with a mark every 10 cm, the pole of 4.2 m. The figures count metres from the foot of the lowest board, not a real datum.
import { createHand } from './hand.js';
import { DARK, STEEL } from './parts.js';
import { fringe } from './reeds.js';

const WHITE = [.94, .94, .92];
const BLUE = [.1, .24, .5];
const RED = [.75, .12, .1];
const FACE = .1; // metres of the board before the middle of its post

function* boards(hand, out, bank) {
  const count = Math.min(4, Math.ceil(bank.rise + .5));
  let v = 1.2;
  for (let k = 0; k < count; k++) {
    const foot = bank.level - .5 + k;
    // up the bank to where the board just stands clear of the ground
    while (v > bank.crest - 1 && hand.ground(0, v) < foot - .05) v -= .2;
    if (v <= bank.crest - 1) return;
    hand.put(0, v, foot);
    out.far.box(0, hand.ground(0, v) - foot - .5, 0, .1, foot + 1.55 - hand.ground(0, v), .1, STEEL);
    out.far.box(0, 0, FACE - .02, .24, 1, .03, WHITE, { bottom: true });
    for (let i = 0; i < 10; i++) {
      const long = i % 5 ? .1 : .2;
      out.near.box(long / 2 - .11, i * .1 + .005, FACE + .02, long, .045, .01, k === count - 1 ? RED : BLUE);
    }
    const [x, z] = bank.at(.06, v + FACE + .045);
    out.text(String(k + 1), x, z, Math.sin(bank.yaw), Math.cos(bank.yaw), .05, foot + .62, .13, DARK);
    yield;
  }
}

function station(hand, out, bank) {
  const [u, v] = [2.4, bank.crest - .8];
  if (!hand.pen.spot(u, v, 0, .7)) return;
  const { far, near } = out;
  far.box(0, -.2, 0, .8, .32, .8, [.62, .61, .57]).bar([0, .1, 0], [0, 4.2, 0], .07, .055, 6, STEEL, 1);
  far.bar([0, 3.6, 0], [0, 3.6, 2.1], .035, .035, 4, STEEL, 2); // the arm reaches out over the bank
  far.box(0, 3.4, 2, .2, .22, .2, WHITE, { bottom: true });
  far.box(0, 1.2, .17, .46, .62, .22, [.8, .81, .78], { bottom: true });
  near.box(.16, 1.45, .285, .03, .12, .02, DARK);
  // solar panel turned to the south
  const s = Math.sin(-bank.yaw);
  const c = Math.cos(-bank.yaw);
  const at = (a, y, b) => [c * a + s * b, y, -s * a + c * b];
  const panel = [at(-.45, 4.16, .3), at(.45, 4.16, .3), at(.45, 4.66, -.2), at(-.45, 4.66, -.2)];
  far.quad(...panel, [.08, .12, .22]).quad(panel[1], panel[0], panel[3], panel[2], STEEL);
  hand.pen.solid(0, 0, .3, 4);
}

export function* gauge({ bank, seed }, env, out, { reeds: season }) {
  const hand = createHand(env, out, bank);
  if (hand.clear(0, bank.crest / 2, 3)) yield* boards(hand, out, bank);
  yield;
  station(hand, out, bank);
  yield* fringe(env, out, bank, season, [-8, 8], seed, { keep: u => Math.abs(u) > 1.4, blades: 8 });
}
