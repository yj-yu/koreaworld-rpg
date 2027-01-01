// Drainage station (baesujang): it lifts the water of low fields over the bank into the river when the river stands too high for the gates. On the side of the fields
// the ditch ends in a basin with screens and their rake, then comes the hall, and a row of pipes with flaps leads down the bank.
import { hash, tint } from '../../nature/kit.js';
import { bankFrame } from './bank-frame.js';
import { dark, raked } from './calendar.js';
import { CONCRETE } from './palette.js';
import { board, rail } from './safety.js';
import { basin, flap, hall, heap, pipe, power, rake, screen } from './station-shapes.js';

const DEPTH = 6.4;
const HEIGHT = 5;
const BEHIND = 2.6; // metres from the top of the bank to the hall
const BASIN = 4.6;
const BAY = 2.1;    // metres from one pipe to the next

const pumps = seed => 3 + Math.floor(3 * hash(seed, 451));
const wide = seed => pumps(seed) * BAY + 1.6;

export function room({ crest }, seed) {
  const back = crest - BEHIND - DEPTH - BASIN - 1.5;
  return { v: (back + 2) / 2, r: Math.hypot(wide(seed) / 2 + 4.6, (2 - back) / 2) + 1 };
}

export function* drain(site, env, out) {
  const { bank, seed } = site;
  const { ground, put, lot, spot, words, block } = bankFrame(site, env, out);
  const { far, near } = out;
  const n = pumps(seed);
  const w = wide(seed);
  const v = bank.crest - BEHIND - DEPTH / 2;
  const b = lot(0, v, w, DEPTH);
  const inlet = v - DEPTH / 2 - .2 - BASIN / 2;
  const pit = lot(0, inlet, w - .8, BASIN);
  if (!b || !pit) return;
  yield;
  const y = b.hi + .05;
  // the door is in the narrow side, where the yard is
  put(0, v, y, Math.PI / 2);
  hall(far, near, { w: DEPTH, d: w, h: HEIGHT, deep: y - b.lo + .2, seed, lit: dark(env.hour) });
  words(site.name || '배수장', w / 2 + .08, v, Math.PI / 2, Math.min(2.4, (site.name || '배수장').length * .36), y + 3.55, .62, [.16, .24, .32]);
  block(0, v, w, DEPTH, y + HEIGHT);
  yield;

  const r = .4 + .2 * hash(seed, 452);
  const out1 = Math.max(bank.level + r + .15, ground(0, .9) + r + .1);
  put(0, 0, 0);
  for (let k = 0; k < n; k++) {
    const u = (k - (n - 1) / 2) * BAY;
    const high = Math.max(y + r + .25, ground(u, bank.crest) + r + .15);
    pipe(far, near, [[u, high, v + DEPTH / 2 - .1], [u, high, bank.crest + .4], [u, out1, .5], [u, out1, 1.1]], r, 6);
    flap(near, u, out1, 1.1, r);
    yield;
  }
  // the pipes rest on a beam at the top of the bank and come out of a wall at its foot
  const beam = Math.min(ground(-w / 2, bank.crest), ground(w / 2, bank.crest)) - .4;
  far.box(0, beam, bank.crest, w - .6, Math.max(y + .2, ground(0, bank.crest) + .1) - beam, .5, CONCRETE);
  far.box(0, bank.level - 1, .55, w - .6, out1 + r + .25 - bank.level + 1, .4, tint(CONCRETE, .9));
  block(0, bank.crest, w - .6, 1, y + 1);
  yield;

  const floor = pit.hi;
  const inside = w - 1.3;
  put(0, inlet, floor);
  basin(far, w - .8, BASIN, floor - pit.lo + .3, .75, .3);
  put(0, inlet + BASIN / 2 - 1.5, floor + .25);
  const bays = Math.min(3, n);
  for (let k = 0; k < bays; k++) screen(far, near, (k - (bays - 1) / 2) * inside / bays, inside / bays - .2, 1.9, .7);
  yield;
  put(0, inlet + BASIN / 2 - 1.2, floor + .5);
  rake(far, near, inside, 2.7);
  block(0, inlet, w - .8, BASIN, floor + .8);
  const side = w / 2 + 1.9;
  if (raked(env.day) && spot(side, inlet + 1.4, .9)) {
    put(side, inlet + 1.4, ground(side, inlet + 1.4));
    heap(near, seed);
  }
  put(0, 0, 0);
  const edge = inlet - BASIN / 2 - .3;
  rail(near, near, [-1, 0, 1].map(e => [e * (w / 2 - .5), ground(e * (w / 2 - .5), edge), edge]));
  yield;
  const pole = -w / 2 - 2.4;
  if (spot(pole, v, 1.4)) {
    put(pole, v, ground(pole, v), Math.PI / 2);
    power(far, near);
    for (const e of [-1, 1]) block(pole, v + e * 1.1, .5, .5, ground(pole, v) + 8);
  }
  const sign = -w / 2 - 1.4;
  if (spot(sign, inlet - 1.4, .7)) {
    const foot = ground(sign, inlet - 1.4);
    const [nx, nz] = [-Math.sin(bank.yaw), -Math.cos(bank.yaw)];
    board(out, () => put(sign, inlet - 1.4, foot, Math.PI), [...bank.at(sign, inlet - 1.4), nx, nz], foot);
  }
}
