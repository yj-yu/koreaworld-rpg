// A paved bank with steps to the water: concrete blocks with grass in the holes on the plains, a row of gabions (stones in wire baskets) at the foot in the hills.
// ESTIMATED: blocks of 1 m, baskets of 2 by 1 by .5 m, steps of 15 to 20 cm, which bank has which.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet } from '../hill/frame.js';
import { createHand } from './hand.js';
import { CONCRETE, STEEL } from './parts.js';
import { fringe } from './reeds.js';

const GRASS = [.4, .45, .26];
const STONE = [.52, .51, .48];
const WIRE = [.42, .44, .44];
const HALF = 6;     // metres of paved bank to either side
const STAIR = .85;  // half width of the steps
const HILLS = 60;   // metres above the sea
const { ceil, max } = Math;

/** Skin of the bank on one side of the steps: a rough sheet from afar, single blocks near by */
function* paving(hand, out, bank, side, seed) {
  const rows = max(2, ceil((.6 - bank.crest) / 1.5));
  const vAt = i => bank.crest + (.6 - bank.crest) * i / rows;
  const us = [STAIR, 2.6, 4.3, HALF].map(u => u * side);
  const { x, z, yaw } = bank;
  const point = (u, v, lift) => [u, hand.ground(u, v) + lift, v];
  out.far.at(x, 0, z, yaw);
  out.near.at(x, 0, z, yaw);
  const grid = Array.from({ length: rows + 1 }, (_, i) => us.map(u => point(u, vAt(i), .1)));
  sheet(out.far, grid, (i, j) => tint(mix(CONCRETE, GRASS, .45), .92 + .16 * hash(seed + i, j)), { flat: true });
  yield;
  const across = 5;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < across; j++) {
      const cell = (HALF - STAIR) / across;
      const [a, b] = [STAIR + (j + .1) * cell, STAIR + (j + .9) * cell].map(u => u * side);
      const [c, d] = [vAt(i + .1), vAt(i + .9)];
      sheet(out.near, [[point(a, c, .15), point(b, c, .15)], [point(a, d, .15), point(b, d, .15)]], tint(CONCRETE, .88 + .2 * hash(seed + i, j, side)), { flat: true });
    }
    yield;
  }
}

function* stairs(hand, out, bank, env) {
  const { crest, rise, level } = bank;
  const count = ceil((rise + .1) / .18);
  const run = (.3 - crest) / count;
  const way = [];
  for (let i = 0; i < count; i++) {
    const v = crest + (i + .5) * run;
    // never below the ground, which is a little hollow or full between its points
    const y = max(hand.ground(0, v - run / 2), hand.ground(0, v + run / 2), level) + .12;
    hand.put(0, v, y);
    out.far.box(0, -.5, 0, STAIR * 2, .5, run + .02, tint(CONCRETE, i % 2 ? .98 : 1.05), { top: tint(CONCRETE, 1.12) });
    way.push([v, y]);
    if (i % 5 === 4) yield;
  }
  const [x, z] = bank.at(0, 0);
  out.path(x, z, 0, bank.yaw - Math.PI / 2, way, STAIR);
  // hand rail on one side
  const rail = [way[0], way[way.length >> 1], way.at(-1)];
  hand.put(-STAIR - .06, 0, 0);
  for (const [v, y] of rail) out.far.bar([0, y - .4, v], [0, y + .9, v], .025, .025, 4, STEEL, 1);
  for (let i = 1; i < 3; i++) out.far.bar([0, rail[i - 1][1] + .88, rail[i - 1][0]], [0, rail[i][1] + .88, rail[i][0]], .025, .025, 4, STEEL);
}

function* gabions(hand, out, bank, seed) {
  for (const u of [-5, -2.9, 2.9, 5]) {
    const { low, high } = hand.range(u, -.3, 1, .5);
    const y = max(high - .1, bank.level + .1);
    hand.put(u, -.3, low);
    const top = y - low + .3;
    out.far.box(0, -.3, 0, 1.98, top + .3, .98, tint(STONE, .85), { top: STONE });
    for (let i = 0; i < 6; i++) {
      const col = tint(STONE, .8 + .5 * hash(seed + i, u * 10));
      out.near.rock((i % 3 - 1) * .62, top - .06, i < 3 ? -.24 : .24, .3, .12, .22, col, { seed: seed + i, rough: .3, sunk: .4, sides: 5, rows: 1 });
    }
    for (const x of [-1, -.33, .33, 1]) out.near.bar([x, 0, .52], [x, top + .05, .52], .013, .013, 3, WIRE);
    for (const h of [.08, top / 2, top + .04]) out.near.bar([-1, h, .52], [1, h, .52], .013, .013, 3, WIRE);
    yield;
  }
}

export function* steps({ bank, seed }, env, out, { reeds: season }) {
  const hand = createHand(env, out, bank);
  const middle = bank.crest / 2;
  if (!hand.clear(0, middle, HALF) || !hand.free(0, bank.crest, 2)) return;
  yield* stairs(hand, out, bank, env);
  yield;
  if (bank.level > HILLS) yield* gabions(hand, out, bank, seed);
  else for (const side of [-1, 1]) yield* paving(hand, out, bank, side, seed);
  yield* fringe(env, out, bank, season, [-9, 9], seed, { keep: u => Math.abs(u) > HALF + .6, blades: 8 });
}
