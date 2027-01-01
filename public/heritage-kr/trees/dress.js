// What stands at an old tree. Chosen by a hash of the place, by age and girth: the older and thicker, the more care it gets. An estimate:
// the register does not tell these things.
import { hash } from '../../nature/kit.js';
import { collar, stoneBench, stoneHeap, stoneRing } from './dress-stone.js';
import { deck, fence } from './dress-wood.js';
import { prop, rope, wire } from './dress-tree.js';
import { dir } from './skin.js';

const SHRINE = new Set(['pine', 'blackpine', 'zelkova', 'hackberry']);
const FEW = 640; // triangles near by: no more things after that

/** The state of the bole: null, 'hollow' or 'filled'. */
export function cavityOf(age, r, seed) {
  if (r < .55 || age < 250) return null;
  const luck = hash(seed, 1, 291);
  return luck < .3 ? 'filled' : luck < .42 ? 'hollow' : null;
}

/** Which things this tree has, from its facts alone. */
export function choose({ age, height, rank, seed }, T) {
  const luck = i => hash(seed, i, 292), old = age >= 200 || T.r > .55, shrine = old && SHRINE.has(T.F.key) && luck(1) < .16;
  const k = luck(2), foot = rank ? (k < .6 ? 'fence' : 'ring') : T.r < .2 ? (k < .3 ? 'ring' : null) : k < .24 ? 'ring' : k < .44 ? 'bench' : k < .58 ? 'fence' : null;
  return { foot, shrine, heap: shrine && luck(3) < .6, deck: !rank && old && foot !== 'fence' && luck(4) < .34, wire: height > 15 && luck(5) < (rank ? .4 : .1), props: i => hash(seed, i, 293) < .75 };
}

/** Puts them there. C: context of index.js; front: angle of the way in. Returns how far the things at the foot reach. Generator. */
export function* dress(C, wish, front) {
  const { T, plot, ground, x, z, seed, near } = C; let reach = T.r + .6;
  const posts = C.arms.map((path, i) => wish.props(i) && prop(C, path, i)).filter(Boolean);
  yield;
  if (wish.shrine) { rope(C); yield; }
  if (wish.wire) wire(C);
  if (wish.foot === 'bench' && plot.free(x, z, collar(T) + .7)) reach = stoneBench(C) || stoneRing(C);
  else if (wish.foot === 'fence' && plot.free(x, z, T.r + 2.3)) { reach = T.r + 2.2; yield* fence(C, reach, front); }
  else if (wish.foot) reach = stoneRing(C);
  yield;
  plot.claim(x, z, reach);
  for (const [u, v] of posts) plot.claim(x + u, z + v, .5);
  // the platform and the heap look for a free side, away from the front
  const beside = function* (r, put) {
    for (let i = 0; i < 6 && near.tris < FEW; i++) {
      const a = front + (i % 2 ? -1 : 1) * (1.2 + .4 * i), q = reach + r + .15, [u, v] = dir(a); yield;
      if (!plot.free(x + u * q, z + v * q, r) || Math.abs(ground(u * (q + r), v * (q + r)) - ground(u * (q - r), v * (q - r))) > .8) continue;
      plot.claim(x + u * q, z + v * q, r); put(u * q, v * q, a + Math.PI / 2); return;
    }
  };
  if (wish.deck) yield* beside(1.35, (u, v, yaw) => deck(C, u, v, yaw));
  if (wish.heap) yield* beside(.7, (u, v) => stoneHeap(C, u, v));
  return reach;
}
