// Hands in the quarries and landfills of public/grounds/pits: at the weighbridge, the crusher, the cut blocks, and one who shows the compactor its way over the waste.
// ESTIMATED: hours as on a building site, the shares. In the brownfields nobody works.
import { store } from '../../../../grounds/pits/real.js';
import { boxOf } from '../../../../grounds/pits/format.js';
import { frame } from '../../../field/ground.js';
import { building } from '../../visitors/hours.js';
import { once, planAt, standing } from './place.js';

const { abs, cos, hypot, PI, sin } = Math;
// [share, [role, place beside the box: across and before it, turn] ...]
const HANDS = {
  scale: [.5, [['guide', 1.3, -8, 0]]],
  crusher: [.6, [['foreman', 1.4, 2, -PI / 2], ['builder', -1.4, 1, PI / 2]]],
  screen: [.3, [['foreman', 1.4, 3, -PI / 2]]],
  blocks: [.35, [['builder', 1.1, 0, -PI / 2]]],
  loader: [.2, [['guide', 3.5, 5, -2.3]]],
  compactor: [.7, [['guide', 4, 5, -2.3]]],
  waste: [.4, [['builder', 1.2, 0, -PI / 2]]],
  flare: [.1, [['foreman', 1.2, 0, -PI / 2]]],
};

/** Whether no other thing of the place lies there */
const clear = (own, x, z) => store.near(x, z, 1).every(s => {
  if (s === own || s.kind === 'weeds') return true;
  const [w, d] = boxOf(s);
  const [c, q, dx, dz] = [cos(s.yaw), sin(s.yaw), x - s.x, z - s.z];
  return hypot(Math.max(0, abs(c * dx - q * dz) - w / 2), Math.max(0, abs(q * dx + c * dz) - d / 2)) > .4;
});

function* hands(site, put, env, { seed, daily }) {
  const f = frame(site.x, site.z, site.yaw);
  const [w] = boxOf(site);
  for (const [k, [role, off, v, turn]] of HANDS[site.kind][1].entries()) {
    const at = f.at(Math.sign(off) * (w / 2 + abs(off)), v);
    yield;
    if (k && daily(2) < .5 || !clear(site, ...at)) continue;
    const a = standing(env, role, at, site.yaw + turn, seed + k, { uneven: .4 });
    if (a) put(a);
  }
}

const plansOf = once(site => (HANDS[site.kind]
  ? [planAt(site, 'pit', site.r + 5, (clock, sun) => (building(clock, sun) === 'work' ? HANDS[site.kind][0] : 0), (put, env, clock, draws) => hands(site, put, env, draws))]
  : []));

export const inPits = (x, z, r) => store.near(x, z, r).flatMap(plansOf);
