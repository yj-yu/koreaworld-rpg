// What stands in a farmyard and where. Pure rules, no ground and no season: a yard keeps its things all year, seasons.js says what is on them today.
// Local metres of a yard: z towards the house, x across. The way to the house along x = 0 stays free.
// Everything stands with its back to the left or right edge and its front to the way.
// ESTIMATED: which yard has what (fixed draws), and the space each thing takes, from its usual size.
import { hash } from '../../nature/kit.js';
import { regionOf } from './regions.js';

/** Half width of the free way to the house */
export const WAY = .6;
const GAP = .3;
const MOST = { far: 420, near: 850 }; // triangles of a yard

/**
 * l: length along the edge, [from, to] or fixed; d: depth; place: 0 at the house, 1 at the lane; far, near: triangles it may take;
 * step: metres the ground may differ under it
 */
export const KINDS = {
  gas: { l: .9, d: .45, place: 0, far: 0, near: 144, step: .2 },
  tap: { l: 2.1, d: 1, place: .15, far: 0, near: 272, step: .2 },
  jars: { l: [1.7, 2.7], d: 1.35, place: .2, far: 200, near: 316, step: .3 },
  frame: { l: 2.3, d: .7, place: .3, far: 78, near: 292, step: .3 },
  boiler: { l: .95, d: .95, place: .35, far: 38, near: 40, step: .2 },
  wood: { l: [1.4, 2.3], d: .55, place: .4, far: 22, near: 168, step: .3 },
  line: { l: 3.1, d: .8, place: .5, far: 40, near: 40, step: .4 },
  mat: { l: 2.6, d: 1.7, place: .55, far: 0, near: 0, step: .25 },
  dog: { l: .9, d: 1.25, place: .6, far: 0, near: 70, step: .15 },
  barrow: { l: 1.5, d: .7, place: .65, far: 0, near: 104, step: .12 },
  cart: { l: 2.5, d: 1.15, place: .7, far: 132, near: 92, step: .12 },
  patch: { l: [1.9, 2.8], d: 1.6, place: .75, far: 30, near: 390, step: .35 },
  tiller: { l: 4.1, d: 1.35, place: .8, far: 216, near: 254, step: .12 },
  tree: { l: 1, d: 1, place: 1, far: 152, near: 180, step: .4 },
};

const kinds = Object.keys(KINDS);
const share = region => ({
  gas: .55, tap: .6, jars: region.jars === 'west' ? .8 : .7, frame: region.gotgam || region.garlic ? .75 : .45, boiler: region.boiler, wood: region.wood,
  line: .55, mat: .5, dog: .3, barrow: .35, cart: .22, patch: .5, tiller: .3, tree: region.persimmon,
});

/** A whole number that stays the same for a yard */
export const seedOf = yard => Math.round(yard.x * 4) * 31 + Math.round(yard.z * 4);

/** [{ kind, x, z, yaw, l, d, draw }] of a yard, none overlapping */
export function layYard(yard, town, region = regionOf(town)) {
  const seed = seedOf(yard);
  const shares = share(region);
  const depth = yard.half - WAY;
  const sides = [-1, 1].map(side => ({ side, left: yard.half * 2, things: [] }));
  const sum = { far: 0, near: 0 };
  // what the county is known for finds room first, and hardly a yard is without its jars
  const wanted = [];
  for (let i = 0; i < kinds.length; i++) {
    const kind = kinds[i];
    if (hash(seed, i, 71) >= shares[kind]) continue;
    const first = hash(seed, i, 72);
    const weight = kind === 'jars' ? .4 : kind === 'frame' && (region.gotgam || region.garlic) ? 0 : 1;
    wanted.push({ kind, first, rank: first * weight });
  }
  wanted.sort((a, b) => a.rank - b.rank);
  for (const { kind, first } of wanted) {
    const { l: size, d, far, near } = KINDS[kind];
    const l = Array.isArray(size) ? size[0] + (size[1] - size[0]) * hash(seed, first * 1e6, 73) : size;
    if (d > depth || sum.far + far > MOST.far || sum.near + near > MOST.near) continue;
    const roomy = sides[0].left >= sides[1].left ? sides[0] : sides[1];
    if (l + GAP > roomy.left) continue;
    roomy.left -= l + GAP;
    sum.far += far;
    sum.near += near;
    roomy.things.push({ kind, l, d, draw: hash(seed, first * 1e6, 74) });
  }
  // These arrays live as long as the decoded village. Allocate only occupied slots.
  const out = new Array(sides[0].things.length + sides[1].things.length);
  let i = 0;
  for (const { side, left, things } of sides) {
    things.sort((a, b) => KINDS[a.kind].place - KINDS[b.kind].place);
    // what is left of the edge is shared between the gaps
    const gap = GAP + left / (things.length + 1);
    let z = yard.half - gap + GAP / 2;
    for (const { kind, l, d, draw } of things) {
      out[i++] = { kind, l, d, draw, x: side * (yard.half - d / 2), z: z - l / 2, yaw: -side * Math.PI / 2 };
      z -= l + gap;
    }
  }
  return out;
}
