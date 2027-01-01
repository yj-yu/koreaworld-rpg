// Plant nurseries (묘목장, 조경수 포지): rows of young trees of one sort, some of them seedlings on a mulched bed under a shade net.
// Beds of trials are 1 m wide and mulched with fabric (JAKO202032254873570). ESTIMATED: distances, heights and sorts of the trees, height of the nets.
import { hash, mix, tint } from '../../nature/kit.js';
import { ridge } from '../../countryside/field/parts.js';
import { leaves } from '../../nature/farmland-plan.js';
import { strip } from '../barriers/lay.js';
import { rectangle } from '../drape.js';
import { PITCH } from './format.js';

const SOIL = [.45, .37, .28];
const FABRIC = [.19, .2, .19];
const NET = [.12, .15, .13];
const BARK = [.38, .32, .27];
const POST = [.58, .6, .6];
const AUTUMN = [.62, .38, .16];
const HIGH = 2.1;
// cone: conifers. round: clipped evergreens. bare: these lose their leaves
export const TREES = [
  { form: 'cone', high: 1.5, wide: .38, gap: 1.1, leaf: [.2, .33, .19] },
  { form: 'round', high: .8, wide: .34, gap: .9, leaf: [.23, .36, .17] },
  { form: 'round', high: 2.1, wide: .48, gap: 1.5, stem: .9, bare: true, leaf: [.29, .43, .19] },
];
export const SHADED = TREES.length; // look of the seedlings under a net

function tree(far, near, sort, y, u, v, q, day, bare) {
  const h = sort.high * (.8 + .35 * q);
  const stem = sort.stem || .1;
  if (sort.stem) far.bar([u, y - .1, v], [u, y + h * .8, v], .025, .012, 3, BARK);
  if (sort.bare && (bare || leaves(day) < .15)) {
    for (let k = 0; k < 3; k++) near.bar([u, y + h * (.45 + .1 * k), v], [u + .3 * Math.sin(k * 2.1 + q * 6), y + h * (.75 + .08 * k), v + .3 * Math.cos(k * 2.1 + q * 6)], .01, .005, 3, BARK);
    return;
  }
  const colour = tint(sort.bare ? mix(sort.leaf, AUTUMN, Math.max(0, Math.min(1, (day - 285) / 25))) : sort.leaf, .85 + .3 * q);
  for (let k = 0; k < 5; k++) { // loose shoots, so that the crown has no hard edge near by
    const [a, t] = [k * 2.4 + q * 6, (k + .5) / 5];
    const r = sort.wide * (sort.form === 'cone' ? 1 - t : .8 * Math.sin(Math.PI * (.15 + .7 * t)));
    near.blade(u + r * Math.sin(a), y + stem + (h - stem) * t * .9, v + r * Math.cos(a), .2, .13, a, .1, tint(colour, 1 + .3 * hash(k, Math.floor(q * 99), 84)));
  }
  if (sort.form === 'cone') far.bar([u, y + stem, v], [u, y + h, v], sort.wide * (.85 + .3 * q), .02, 5, colour);
  else far.rock(u, y + stem, v, sort.wide, (h - stem) / 2, sort.wide, colour, { seed: 1 + Math.floor(q * 90), sides: 5, rows: 1, rough: .15, sunk: 0, smooth: true, top: tint(colour, 1.15) });
}

/** Strips of net with narrow gaps on posts, darker than it is on the ground below */
function net(site, f, { far, solid }) {
  const { long, wide } = site;
  const at = (u, v) => [u, f.ground(u, v) + HIGH, v];
  f.zero(far);
  for (const u of [-long / 2 + .1, 0, long / 2 - .1]) {
    for (const v of [-wide / 2 + .1, wide / 2 - .1]) {
      const y = f.ground(u, v);
      far.bar([u, y - .2, v], [u, y + HIGH + .05, v], .03, .03, 4, POST);
      const [x, z] = f.world(u, v);
      solid(x, z, .1, y + HIGH);
    }
  }
  const n = Math.max(3, Math.round(wide / .85));
  for (let i = 0; i < n; i++) {
    const v = ((i + .5) / n - .5) * (wide - .2);
    for (const e of [-1, 1]) strip(far, at(e * (long / 2 - .1), v), at(0, v), (wide / n) * .4, [0, 0, 1], tint(NET, .9 + .3 * (i % 2)));
  }
}

export function* nursery(site, f, env, out) {
  const { far, near } = out;
  const { long, wide, rows, look, seed } = site;
  rectangle(far, f, { long, wide }, SOIL);
  yield;
  const shaded = look === SHADED;
  const sort = TREES[shaded ? 0 : look];
  const n = Math.max(2, Math.round(long / 3.5));
  for (let j = 0; j < rows; j++) {
    const v = (j - (rows - 1) / 2) * PITCH.nursery;
    f.zero(far);
    f.zero(near);
    if (shaded) {
      ridge(far, Array.from({ length: n + 1 }, (_, i) => (i / n - .5) * (long - .3)).map(t => ({ t, y: f.ground(t, v) })), v, .5, .42, .16, FABRIC);
      for (let i = 0; i < 60; i++) {
        const [q, s] = [hash(seed + j, i, 81), hash(seed + j, i, 82)];
        const u = ((i + .5) / 60 - .5) * (long - .6);
        near.blade(u, f.ground(u, v) + .15, v + (i % 3 - 1) * .27, .2 + .12 * q, .09, s * 6, .03, tint(sort.leaf, .9 + .4 * q));
      }
    } else {
      const count = Math.min(Math.floor((long - .3) / sort.gap), Math.floor(380 / rows / (sort.stem ? 26 : 20)));
      for (let i = 0; i < count; i++) {
        const u = ((i + .5) / count - .5) * (long - .3);
        tree(far, near, sort, f.ground(u, v), u, v, hash(seed + j, i, 83), env.day, env.bare);
      }
    }
    yield;
  }
  if (shaded) net(site, f, out);
}
