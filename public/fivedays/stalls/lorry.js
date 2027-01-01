// The one tonne lorry of a trader (public/countryside/town/truck.js) at the pitch: while the boxes come down, and behind the stall for those who stay with it.
import { hash, tint } from '../../nature/kit.js';
import { truck } from '../../countryside/town/truck.js';
import { CARD, FOAM, RED_TUB } from './parts.js';

const BOXES = [CARD, FOAM, [.2, .4, .62], RED_TUB, [.24, .5, .34]];

/** Boxes and crates piled up on the ground, n of them */
export function boxes({ far, near, seed, drop, solid }, n, x = 0, z = .3) {
  for (let i = 0; i < n; i++) {
    const S = i < 3 ? far : near;
    const col = tint(BOXES[(seed + i) % BOXES.length], .85 + .25 * hash(seed, i, 31));
    const level = Math.floor(i / 3);
    S.box(x + (i % 3 - 1) * .56 + (hash(seed, i, 32) - .5) * .1, level ? level * .32 : -drop, z + (hash(seed, i, 33) - .5) * .2, .5, .3 + (level ? 0 : drop), .38, col, { yaw: (hash(seed, i, 34) - .5) * .3 });
  }
  solid(x, z, .7, .6);
}

/** at: the hand of the pitch moved to where the lorry stands, along the lane */
export const lorry = (h, full) => truck(h, { load: full ? 'bags' : null });
