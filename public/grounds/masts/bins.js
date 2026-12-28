// Bins for feed on legs beside a cow shed or pig house, filled from a lorry, with the auger that carries the feed inside. The tall silos for grain and cement are all
// buildings of the game (public/props/tanks.js). ESTIMATED: heights, colours and all that is fixed to a bin.
import { tint } from '../../nature/kit.js';
import { strip } from '../barriers/lay.js';
import { blockRound, level } from '../stand.js';
import { CONCRETE, DARK, WHITE, ZINC, pick } from './colours.js';
import { ladder, lathe, ring } from './round.js';

const BIN = [[.8, .81, .78], [.66, .68, .69], [.72, .75, .62], [.62, .7, .74]];

export function* bin({ mast }, f, out) {
  const { half: r, high, look } = mast;
  const { far, near, high: ground, drop } = level(f, out, r);
  const colour = pick(BIN, look);
  const n = 12;
  const [low, eaves] = [.7, high - r * .55];
  const waist = low + Math.min(r * 1.5, (eaves - low) * .45);
  lathe(far, [[.16, low], [r, waist], [r, eaves], [.25, high - .1], [.25, high], [0, high]], n, i => tint(colour, [.85, 1, 1.05, .8, .9][i]));
  yield;
  for (const [x, , z] of ring(r * .96, 0, 4)) {
    far.bar([x, -drop, z], [x, waist + .3, z], .05, .05, 4, ZINC);
    near.box(x, -drop, z, .35, drop + .08, .35, pick(CONCRETE, look));
  }
  const legs = ring(r * .96, 0, 4);
  legs.forEach(([x, , z], i) => strip(near, [x, .3, z], [legs[(i + 1) % 4][0], waist * .8, legs[(i + 1) % 4][2]], .025, [0, 1, 0], ZINC));
  yield;
  for (let y = waist + .8; y < eaves; y += .8) lathe(near, [[r + .012, y], [r + .012, y + .05]], n, tint(colour, .82));
  ladder(near, r + .1, .5, eaves, ZINC);
  // the auger leaves below and rises to the shed
  far.bar([0, low - .1, 0], [r + 1.3, low + 1.5, 0], .07, .07, 5, pick([ZINC, WHITE, DARK], look), 1);
  blockRound(f, out, 0, 0, r * .9, ground + high);
}
