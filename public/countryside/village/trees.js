// The shade tree of the village, one old broad tree: zelkova, hackberry, ginkgo or pine. The leaves are those of crowns.js, here is what a street tree lacks:
// the thick bole with grown together stems, roots above the ground, the rope of the village rite and the fallen leaves.
// Sizes: 26 protected trees of Changwon were 8 to 30 m high with the lowest branches at .6 to 5.1 m (koreascience.kr JAKO201107640649285), 16 to 20 m are usual.
// ESTIMATED: girth, flare and roots of each tree, how many stems it has.
import { hash, tint } from '../../nature/kit.js';
import { TURN, limb, patch, strawRope } from './forms.js';
import { crownOf } from './crowns.js';

const { cos, sin, min } = Math;

// high: height for a crown radius of one metre, girth: radius of the bole for it, bole: height up to which the stems are one
const FORMS = {
  zelkova: { bark: [.4, .365, .32], high: 1.75, girth: .105, bole: 2.6 },
  hackberry: { bark: [.45, .44, .41], high: 1.5, girth: .11, bole: 2 },
  ginkgo: { bark: [.42, .38, .33], high: 2.5, girth: .1, bole: 3.2 },
  pine: { bark: [.47, .31, .23], high: 2, girth: .06, bole: 3.4 },
};
const TALLEST = 19;

/** Size of a tree with a crown of this radius: { h, r } height of the tree and radius of the bole */
export function sizeOf(species, crown, age) {
  const f = FORMS[species];
  return { h: min(TALLEST, crown * f.high + 2), r: crown * f.girth * (.85 + .35 * age) };
}

function bole(F, species, r, seed, bark) {
  const f = FORMS[species];
  const lean = species === 'pine' ? .5 : .12;
  const top = [lean * (hash(seed, 11) - .5), f.bole, lean * (hash(seed, 12) - .5)];
  limb(F, [[0, -.5, 0, r * 1.6], [0, .3, 0, r * 1.18], [top[0] * .5, f.bole * .5, top[2] * .5, r * .96], [...top, r * .74]], 9, bark);
  // the stems part here: a rounded saddle closes the bole between them
  F.rock(...top, r * .73, r * .5, r * .73, bark, { seed, rough: .12, sunk: .5, sides: 7, rows: 2, smooth: true });
}

function roots(N, env, p, y, r, seed, bark) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i + .5 * hash(seed, i, 14)) / n * TURN + seed;
    const reach = r * (2 + .9 * hash(seed, i, 15));
    const end = [cos(a) * reach, 0, sin(a) * reach];
    end[1] = env.H(p.x + end[0], p.z + end[2]) - y - .1;
    N.bar([cos(a) * r * .75, r * .75, sin(a) * r * .75], end, r * .3, r * .1, 5, bark);
  }
}

/** p: { species, crown, age, rope, seat }, leaf: leafage() of season.js, paper: strips on the rope */
export function* tree(env, out, p, leaf, paper) {
  const seed = Math.round(p.x * 3) + Math.round(p.z);
  const y = env.H(p.x, p.z);
  const { h, r } = sizeOf(p.species, p.crown, p.age);
  const bark = tint(FORMS[p.species].bark, .92 + .16 * hash(seed, 1));
  const N = out.near.at(p.x, y, p.z);
  bole(out.far.at(p.x, y, p.z), p.species, r, seed, bark);
  if (p.seat !== 'ring') roots(N, env, p, y, r, seed, bark);
  yield;
  if (p.rope) strawRope(N, r * 1.06 + .04, 1.35, seed % 9, paper);
  if (leaf.carpet > .15 && p.seat !== 'ring') {
    N.at(0, 0, 0);
    yield* patch(N, env.H, p.x, p.z, r * 1.7, p.crown * (.5 + .4 * leaf.carpet), leaf.fallen, seed, 14);
  }
  for (const stem of crownOf(p.species, p.x, y, p.z, h, r, seed)) out.crown(...stem);
  out.solid(p.x, p.z, r * .95, y + 3);
}
