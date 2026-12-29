// Pumping station (yangsujang) that a stop is named after: a hall on the bank, two suction pipes down to a cage in the river, and on the side of the fields the box
// from which the lifted water runs to the canals. The small stations without a name belong to ../field.
import { tint } from '../../nature/kit.js';
import { latitude } from '../field/calendar.js';
import { bankFrame } from './bank-frame.js';
import { dark, pumping } from './calendar.js';
import { CONCRETE, FOAM, STEEL } from './palette.js';
import { board, rail } from './safety.js';
import { basin, hall, pipe, power, screen } from './station-shapes.js';

const WIDE = 6.4;
const DEPTH = 5;
const HEIGHT = 3.9;
const BEHIND = 2.2;
const PIPES = [-1.1, 1.1];
const RADIUS = .22;
const BOX = 2.4;
const ASIDE = -WIDE / 2 - 2.6; // the box stands beside the hall, clear of its door

export function room({ crest }) {
  const back = crest - BEHIND - DEPTH - 3;
  return { v: (back + 2.5) / 2, r: Math.hypot(WIDE / 2 + 5.4, (2.5 - back) / 2) + 1 };
}

export function* lift(site, env, out) {
  const { bank, seed } = site;
  const { ground, put, lot, spot, words, block } = bankFrame(site, env, out);
  const { far, near } = out;
  const v = bank.crest - BEHIND - DEPTH / 2;
  const b = lot(0, v, WIDE, DEPTH);
  if (!b) return;
  yield;
  const y = b.hi + .05;
  put(0, v, y, Math.PI);
  hall(far, near, { w: WIDE, d: DEPTH, h: HEIGHT, deep: y - b.lo + .2, seed, lit: dark(env.hour) });
  const name = site.name || '양수장';
  words(name, 0, v - DEPTH / 2 - .08, Math.PI, Math.min(2.4, name.length * .3), y + 3.15, .52, [.16, .24, .32]);
  block(0, v, WIDE, DEPTH, y + HEIGHT);
  yield;

  // suction: over the edge of the bank and down into the cage
  put(0, 0, 0);
  const top = Math.max(y + .55, ground(0, bank.crest) + .5);
  const mouth = 1.6;
  const low = Math.max(bank.level, ground(0, mouth)) + .5;
  for (const u of PIPES) pipe(far, near, [[u, top, v + DEPTH / 2 - .1], [u, top, bank.crest + .3], [u, low, mouth - .5], [u, low - .7, mouth]], RADIUS, 7);
  for (const u of PIPES) far.box(u, ground(u, bank.crest) - .4, bank.crest, .7, top - RADIUS - ground(u, bank.crest) + .45, .5, CONCRETE);
  yield;
  const bed = Math.min(ground(-2.4, mouth), ground(2.4, mouth)) - .4;
  for (const e of [-1, 1]) far.box(e * 2.3, bed, mouth, .3, low + .5 - bed, 1.7, tint(CONCRETE, .92));
  far.box(0, low + .5, mouth, 4.9, .14, 1.7, tint(CONCRETE, 1.02), { bottom: true });
  put(0, mouth + .85, bank.level - .5, Math.PI);
  screen(far, near, 0, 4.3, low + .95 - bank.level, .25);
  put(0, 0, 0);
  const deck = low + .64;
  rail(far, near, [-2.3, 0, 2.3].map(u => [u, deck, mouth + .75]));
  yield;

  const running = pumping(env.day, env.hour, latitude(site.z));
  const box = lot(ASIDE, v, BOX, BOX);
  if (box) {
    put(ASIDE, v, box.hi);
    basin(far, BOX, BOX, box.hi - box.lo + .3, 1, running ? .78 : .2);
    pipe(far, near, [[BOX / 2 + 1.5, .7, 0], [BOX / 2 + .5, .7, 0], [BOX / 2 + .5, 1.35, 0], [.55, 1.35, 0]], RADIUS, 7);
    if (running) near.quad([.5, .79, .2], [.5, .79, -.2], [.56, 1.3, -.18], [.56, 1.3, .18], FOAM).quad([.5, .79, -.2], [.5, .79, .2], [.56, 1.3, .18], [.56, 1.3, -.18], FOAM);
    near.box(0, 1, BOX / 2 - .12, .5, .5, .1, STEEL);
    block(ASIDE, v, BOX, BOX, box.hi + 1);
  }
  const pole = WIDE / 2 + 2.4;
  if (spot(pole, v, 1.4)) {
    const foot = put(pole, v, ground(pole, v), Math.PI / 2);
    power(far, near);
    for (const e of [-1, 1]) block(pole, v + e * 1.1, .5, .5, foot + 8);
  }
  if (spot(3.8, bank.crest - .6, .7)) {
    const [u, w] = [3.8, bank.crest - .6];
    const foot = ground(u, w);
    board(out, () => put(u, w, foot, Math.PI), [...bank.at(u, w), -Math.sin(bank.yaw), -Math.cos(bank.yaw)], foot);
  }
}
