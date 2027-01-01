// Who sits on a bench: old people from the houses round it most of all, on free days others too. ESTIMATED: the shares.
import { hash } from '../../../../nature/kit.js';
import { wearOn } from '../../visitors/dress.js';
import { SITS } from '../../visitors/poses.js';
import { pick, seated } from './place.js';

const APART = .62; // metres from one to the next on a bench
const PARK = [['seatedGranny', 3], ['seatedGrandpa', 3], ['seatedWoman', 2], ['seatedMan', 1.5]];
const PLAY = [['seatedWoman', 5], ['seatedGranny', 2.5], ['seatedGrandpa', 1], ['seatedMan', 1.5]];
const WHO = { seatedWoman: 'woman', seatedMan: 'man' };
const wear = (role, day) => (WHO[role] ? { wear: wearOn(WHO[role], day) } : {});

/** Those on a bench whose middle is u, v in the frame f (at, yaw): one to `most` side by side, facing `turn` from the front. wide: metres of the seat, top: its height */
export function* onBench({ at, yaw }, { u = 0, v = 0, wide, top, turn = 0, most = 3, parents = false }, day, seed, daily) {
  const room = Math.max(1, Math.min(most, Math.floor((wide - .2) / APART)));
  const n = 1 + Math.floor(daily * room);
  const shift = (hash(seed, 1, 211) - .5) * (wide - .4 - (n - 1) * APART);
  for (let k = 0; k < n; k++) {
    const role = pick(parents ? PLAY : PARK, hash(seed, k, 212));
    yield seated(role, at(u + shift + (k - (n - 1) / 2) * APART, v), top, SITS.bench, yaw + turn + .3 * (hash(seed, k, 213) - .5), seed + k, wear(role, day));
  }
}

