// Stands of the trees a forest is known for, made of the trees of the game: its pools have a pine, a zelkova and a ginkgo with the leaves of the season, so the trees
// cost no draw call. The habit of each species comes from height, width and spacing. Pines keep trunk and bark of the pool; only two things are drawn here: the white
// bark of birches with its dark scars round the trunk of the pool, and the whole dawn redwood in winter, when it has dropped its needles.
// Documented (data/retreats/README.md): birch of Wondae-ri planted 1974 to 1995, now 20 to 30 m high; about 1,700 firs at Woljeongsa; dawn redwoods of Jangtaesan over 30 m.
// ESTIMATED: heights of the others, spacing, each tree's place. The pool has one form of conifer: cypress, cedar and fir are its pine, narrow and tall.
import { hash, mix, tint } from '../../nature/kit.js';

const TURN = Math.PI * 2;

/** pool: tree of the game. high: [from, to] metres, wide: width against a street tree, gap: metres between trees,
 *  bark: colours from foot to top where a trunk is drawn, bare: its share of the height, girth: radius at the foot per metre of height */
export const SPECIES = {
  birch: { pool: 'zelk', high: [17, 23], wide: .36, gap: 2.7, bark: [[.6, .57, .53], [.86, .85, .82]], bare: .52, girth: .0068, scars: true },
  redpine: { pool: 'pine', high: [18, 25], wide: .62, gap: 5 },
  seapine: { pool: 'pine', high: [10, 14], wide: .8, gap: 4.4 },
  koreanpine: { pool: 'pine', high: [18, 23], wide: .5, gap: 4.4 },
  cypress: { pool: 'pine', high: [16, 21], wide: .4, gap: 3.1 },
  cedar: { pool: 'pine', high: [19, 25], wide: .4, gap: 3.4 },
  fir: { pool: 'pine', high: [22, 31], wide: .5, gap: 5.6 },
  metasequoia: { pool: 'pine', high: [24, 31], wide: .42, gap: 4.6, bark: [[.36, .3, .26], [.46, .37, .3]], bare: .9, girth: .0125 },
};
/** These drop their needles or leaves: the pool of pines would stay green */
export const BARE_IN_WINTER = new Set(['metasequoia']);

/** The trees of one stand: a jittered lattice within r metres. Pure, for the test */
export function layout(piece, species) {
  const { gap, high } = SPECIES[species];
  const out = [];
  const reach = piece.r - .8;
  const n = Math.ceil(reach / gap);
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const q = k => hash(i, j, piece.seed % 9973 + k);
      const u = (i + (j & 1) * .5 + (q(1) - .5) * .5) * gap;
      const v = (j * .87 + (q(2) - .5) * .4) * gap;
      if (Math.hypot(u, v) > reach) continue;
      out.push({ x: piece.x + u, z: piece.z + v, high: high[0] + (high[1] - high[0]) * q(3), yaw: q(4) * TURN, lean: [(q(5) - .5) * .05, (q(6) - .5) * .05], q: q(7) });
    }
  }
  return out;
}

const RISE = [0, .05, .2, .5, 1]; // steps of the trunk: the bark of the foot gives way within a few metres

/** root: metres the trunk goes down below y, so that it stays in the ground on the low side of a slope */
function trunk(far, near, tree, y, root, { bark, bare, girth, scars }) {
  const { x, z, high, lean } = tree;
  const top = high * bare;
  const r = high * girth;
  far.at(x, y, z, tree.yaw);
  near.at(x, y, z, tree.yaw);
  const c = Math.cos(tree.yaw);
  const s = Math.sin(tree.yaw);
  const at = h => [(c * lean[0] - s * lean[1]) * h, h, (s * lean[0] + c * lean[1]) * h]; // the lean is given in the world, the frame is turned
  const thick = t => r * (1.25 - .35 * t + .35 * Math.max(0, 1 - t * 14));
  for (let i = 0; i + 1 < RISE.length; i++) {
    const [a, b] = [RISE[i], RISE[i + 1]];
    far.bar(i ? at(a * top) : [0, -root, 0], at(b * top), thick(a), thick(b), 7, tint(mix(...bark, Math.min(1, Math.sqrt(a) * 1.6)), .94 + .12 * tree.q));
  }
  if (!scars) return;
  for (let i = 0; i < 6; i++) { // where a branch has fallen: a dark brow
    const h = top * (.12 + .15 * i + .05 * tree.q);
    const a = i * 2.4 + tree.q * 6;
    const m = at(h);
    const k = r * (1.27 - .35 * h / top);
    const [p, d] = [[Math.sin(a), Math.cos(a)], [Math.cos(a), -Math.sin(a)]];
    const point = (e, up) => [m[0] + p[0] * k * 1.02 + d[0] * e * k * .7, h + up, m[2] + p[1] * k * 1.02 + d[1] * e * k * .7];
    near.quad(point(-1, 0), point(1, 0), point(1, .09), point(-1, .09), [.16, .15, .15]);
  }
}

/** The bare crown of a tree that drops its needles: short twigs all round the bole, longest near the foot of the crown */
function twigs(far, tree, y, { bare }) {
  const { x, z, high } = tree;
  far.at(x, y, z, tree.yaw);
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const h = high * (.25 + (bare - .25) * t);
    const a = i * 2.4;
    const long = high * .1 * (1 - .8 * t);
    far.bar([0, h, 0], [Math.sin(a) * long, h + long * .55, Math.cos(a) * long], .035, .01, 3, [.42, .31, .25]);
  }
}

/** most: how many trees at most */
export function* stands(piece, env, out, { species, most }) {
  const kind = SPECIES[species];
  const winter = BARE_IN_WINTER.has(species) && env.bare;
  let left = most;
  for (const tree of layout(piece, species)) {
    if (left <= 0) return;
    if (!env.free(tree.x, tree.z, .5)) continue;
    left--;
    const y = env.H(tree.x, tree.z);
    if (winter || kind.scars) {
      const low = Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([u, v]) => env.H(tree.x + u * .5, tree.z + v * .5)));
      trunk(out.far, out.near, tree, y, y - low + .5, kind);
    }
    if (winter) twigs(out.far, tree, y, kind);
    else out.crown(kind.pool, tree.x, y - .15, tree.z, tree.high, kind.wide, tree.yaw, ...tree.lean);
    out.solid(tree.x, tree.z, .3, y + 4);
    yield;
  }
}
