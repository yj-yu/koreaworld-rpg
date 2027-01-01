// Stepping stones over a narrow stream: one row of cut granite blocks with a gap of a step between them, and a few slabs up each bank.
// public/nature/stream-stones.js has those of Seoul; these are laid on whatever stream the game has drawn, so they measure its bed themselves.
// ESTIMATED: blocks of 80 by 100 cm, 30 cm apart, tops 30 cm over the water.
import { hash, mix, tint } from '../../nature/kit.js';
import { createHand } from './hand.js';
import { fringe } from './reeds.js';

const GRANITE = [.6, .585, .555];
const WET = [.27, .265, .235];
const PITCH = 1.12;
const OVER = .3;
const { abs, max, min } = Math;

/** One block: pale top, dark and wet at the water line */
function block(far, near, w, d, top, foot, seed) {
  const col = tint(GRANITE, .88 + .22 * hash(seed, 1));
  const yaw = (hash(seed, 2) - .5) * .12;
  far.box(0, foot, 0, w, top - foot, d, col, { taper: .93, yaw, top: tint(col, 1.1) });
  near.box(0, foot, 0, w + .05, top - .2 - foot, d + .05, WET, { yaw });
  const [a, b, y] = [w * .28, d * .26, top + .015];
  near.quad([-a, y, b], [a * .8, y, b * 1.2], [a, y, -b], [-a * .9, y, -b * .8], tint(col, 1.18)); // worn by feet
}

export function* stones({ bank, seed }, env, out, { reeds: season }) {
  const hand = createHand(env, out, bank);
  const { width, level } = bank;
  const count = Math.ceil((width + .6) / PITCH);
  const surface = v => min(level + .3, max(level - .3, hand.ground(0, max(3, min(width - 3, v))) + .25));
  if (!hand.clear(0, width / 2, width / 2 + 1)) return;
  const way = [];
  for (let i = 0; i <= count; i++) {
    const v = -.3 + i * PITCH;
    const top = max(surface(v) + OVER, hand.ground(0, v) + .1);
    hand.put((hash(seed, i, 3) - .5) * .16, v, 0);
    block(out.far, out.near, .95 + .2 * hash(seed, i, 4), PITCH - .3, top, min(hand.ground(0, v), top - .5) - .1, seed + i * 13);
    way.push([v, top]);
    if (i % 3 === 2) yield;
  }
  // slabs from the last block up the slope, on both sides
  for (const [start, dir] of [[-.3 - PITCH, -1], [-.3 + (count + 1) * PITCH, 1]]) {
    for (let k = 0; k < 9; k++) {
      const v = start + dir * k * .82;
      const h = hand.ground(0, v);
      if (h < level - .1 || v < bank.crest || !hand.clear(0, v, .5)) continue;
      const top = max(h + .08, level + .12);
      hand.put((hash(seed, k, 5 + dir) - .5) * .3, v, 0, hash(seed, k, 8) * .2);
      out.near.box(0, h - .25, 0, 1.15, top - h + .25, .66, mix(GRANITE, [.5, .47, .4], .3), { taper: .95 });
      way.push([v, top]);
    }
  }
  yield;
  way.sort((a, b) => a[0] - b[0]);
  const [x, z] = bank.at(0, 0);
  // local +x of a walkable strip has to run to the water
  out.path(x, z, 0, bank.yaw - Math.PI / 2, way, .55);
  yield* fringe(env, out, bank, season, [-6, 6], seed, { keep: u => abs(u) > 1.6, blades: 8 });
}
