// Shrines and gates of honour (정려각, 효자각, 열녀각, 삼강문, 정려비): parts/shrine.js draws them. They stood at the way into the village, so
// the front looks at the nearest way. The gate of the army training camp on Jeju (1951) is a pair of stone posts instead.
import { hash, tint } from '../../nature/kit.js';
import { BASALT, worn } from '../stone.js';
import { shrineGate } from '../parts/shrine.js';

export const way = true;
const isCamp = name => /훈련소|정문$/.test(name) && !/삼강|효|묘/.test(name);
export const foot = ({ name = '' }) => isCamp(name) ? [4.4, 1] : [3.9, 3.7];

/** Two square posts of lava stone with a flat cap. */
function* camp({ far, near, out, at }, seed) {
  for (const e of [-1, 1]) {
    const x = e * 1.8, g = at.ground(x, 0);
    far.box(x, g - .4, 0, .8, 3, .8, worn(BASALT, seed, e + 2));
    far.box(x, g + 2.6, 0, 1, .16, 1, tint(BASALT, 1.5), { bottom: true });
    for (let k = 0; k < 24; k++) {
      const row = k / 3 | 0, u = x + (k % 3 - 1) * .25 + (row % 2 ? .04 : -.04);
      for (const z of [.41, -.41]) near.box(u, g + .05 + row * .31, z, .21, .26, .02, worn([.4, .39, .38], seed, k));
    }
    out.solid(...at.at(x, 0), .45, at.y + g + 2.7);
    yield;
  }
}

export function* make({ far, near, out, at, seed, name = '' }) {
  far.at(at.x, at.y, at.z, at.yaw); near.at(at.x, at.y, at.z, at.yaw);
  const P = { far, near, out, at };
  if (isCamp(name)) yield* camp(P, hash(seed, 1) * 1e6 | 0);
  else yield* shrineGate(P, { seed, name });
}
