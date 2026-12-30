// A patch of an orchard: up to six rows of trees, some 24 m of them. From far every row is one body, nearer its crowns stand out, near by there are trees, fruit and wires.
//   theme.js says which of the three it is (site.detail), body.js and trees.js draw.
import { FRUITS } from './fruits.js';
import { NOTE } from './format.js';
import { orchardOn } from './calendar.js';
import { NET_HIGH, covered, film, hedge, net, wood } from './body.js';
import { block } from '../stand.js';
import { SORTS, vines } from '../plots/vines.js';
import { single } from './trees.js';

export const [FAR, MIDDLE, NEAR] = [0, 1, 2];
const TIGHT = 2;    // metres from tree to tree up to which nobody walks through a row
const TRUNK = .14;

/** Trees or wires that stop a walker */
function solids(site, f, { solid, ...out }, kind, trees) {
  if (kind.step <= TIGHT) {
    for (const { v, from, to } of site.rows) {
      const top = Math.min(f.ground(from, v), f.ground(to, v)) + 1.9;
      block(out, [[from, v - .15], [to, v - .15], [to, v + .15], [from, v + .15]].map(p => f.world(...p)), top);
    }
  } else for (const { u, v, y } of trees) solid(...f.world(u, v), kind.form === 'round' ? .5 : TRUNK, y + 1.7);
}

/** The vineyards of ../plots draw the vines near by: two rows of the same length */
function* vineyard(site, f, env, out) {
  const { from, to } = site.rows[0];
  const middle = (from + to) / 2;
  const [x, z] = f.world(middle, 0);
  const own = { ...site, x, z, long: to - from, rows: 2, look: site.look % (SORTS.length - 1) };
  yield* vines(own, { ...f, world: (u, v) => f.world(u + middle, v), ground: (u, v) => f.ground(u + middle, v), zero: S => S.at(x, 0, z, site.yaw) }, env, out);
}

export function* rows(site, f, env, out) {
  const kind = FRUITS[site.fruit];
  const now = orchardOn(site.fruit, site.look, env.day, site.z);
  const { far } = out;
  if (kind.form === 'roofed' && site.detail === NEAR && site.rows.length === 2) return yield* vineyard(site, f, env, out);
  const netted = site.notes & NOTE.net;
  if (site.detail === NEAR && kind.form !== 'roofed') {
    const trees = yield* single(site, f, out, kind, now, netted ? NET_HIGH : kind.tall * .88);
    solids(site, f, out, kind, trees);
  } else {
    for (const row of site.rows) {
      if (covered(now)) hedge(far, f, kind, now, site, row, site.detail > FAR);
      else wood(far, f, kind, site, row, site.detail > FAR ? 3 : 2);
      yield;
    }
  }
  for (const row of site.rows) {
    if (now.film) film(far, f, kind, row);
    if (netted) net(far, f, row, kind.pitch, now.net);
  }
}
