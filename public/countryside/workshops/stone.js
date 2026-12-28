// Stone yard: raw blocks with the marks of the drill, the gang saw that cuts them into slabs, slabs on their rack, kerbs on pallets, stones for monuments without a word on them.
// Sources: Hwangdeung in Iksan makes kerb stones and bridge name posts of granite in its own industrial park (jjan.kr 20030326087626); Ungcheon in Boryeong works the black
//   stone and makes tomb and memorial stones, Geochang and Pocheon granite (list of stone works, ifactoryhub.com); kerbs of 150 by 150 by 1000 mm, 30 to a pallet
//   (offer of a dealer, cafe.daum.net/cjsrudtntjr).
// ESTIMATED: sizes of blocks and machines, the shades of the stone.
import { hash, tint } from '../../nature/kit.js';
import { DARK, LAYER, STEEL, field, sideField } from '../town/forms.js';
import { deck } from './stacks.js';

export const STONES = { pale: [.78, .77, .75], grey: [.66, .66, .66], black: [.26, .27, .29] };
const TIMBER = [.42, .34, .25];

/** Three raw blocks on timbers and a fourth on top */
export function rawblocks(h, { stone }) {
  const { far, near, seed } = h;
  const col = STONES[stone];
  [[-1.45, 0, 0, 0], [.1, 0, -.1, 0], [1.6, 0, .1, 0], [-.7, 1.28, -.05, .1]].forEach(([x, y, z, yaw], i) => {
    const q = k => hash(seed + i, k, 66);
    const [w, tall, l] = [1.2 + .15 * q(1), y ? 1 : 1.1, 2.1 + .3 * q(2)];
    const c = tint(col, .9 + .16 * q(3));
    const foot = y || .12;
    for (const e of [-.7, .7]) near.box(x, y ? y - .08 : -h.drop, z + e, w, y ? .08 : .12 + h.drop, .16, TIMBER);
    far.box(x, foot, z, w, tall, l, c, { taper: .97, yaw, bottom: true, top: tint(c, 1.08) });
    // half pipes left by the drill, along the top of the front
    if (!yaw) for (let k = 0; k < 6; k++) near.box(x - w * .4 + k * w * .16, foot + tall * .52, z + l * .488 + .025, .035, tall * .44, .035, tint(c, .72));
  });
  for (const x of [-1.45, .1, 1.6]) for (const z of [-.6, .6]) h.solid(x, z, .65, x < 1 ? 2.2 : 1.2);
}

/** Gang saw: a frame of blades that swings to and fro over a block, driven by a rod from a fly wheel */
export function gangsaw(h, { stone }) {
  const { far, near } = h;
  const paint = [.22, .4, .5];
  const y = -h.drop - .1;
  for (const x of [-1.1, 1.1]) for (const z of [-.9, .9]) {
    far.box(x, y, z, .26, 3.3 - y, .26, paint);
    near.box(x, 1.5, z, .36, .3, .36, DARK, { bottom: true });
    h.solid(x, z, .2, 3.2);
  }
  for (const z of [-.9, .9]) far.box(0, 3.3, z, 2.5, .24, .24, paint, { bottom: true });
  for (const x of [-1.1, 1.1]) near.box(x, 3.32, 0, .2, .2, 1.6, paint, { bottom: true });
  // blades in their frame, half way through the block on its trolley
  far.box(0, y, 0, 1.9, .3 - y, 1.3, DARK);
  far.box(0, .3, 0, 1.6, 1.25, 1.1, STONES[stone], { top: tint(STONES[stone], 1.08) });
  for (const x of [-1.2, 1.2]) far.box(x * .8, 1.62, 0, .1, .22, 1.5, STEEL, { bottom: true });
  for (let i = 0; i < 8; i++) near.box(0, 1.3, -.49 + i * .14, 1.95, .42, .035, [.44, .36, .3], { bottom: true });
  // fly wheel and rod
  far.box(-2.15, y, .45, .5, .95 - y, .5, [.5, .5, .48]);
  far.bar([-2.15, 1.35, .22], [-2.15, 1.35, .36], .62, .62, 12, paint, 2);
  near.bar([-2.15, 1.35, .14], [-2.15, 1.35, .44], .12, .12, 6, DARK, 2);
  near.bar([-2.15, 1.75, .13], [-1, 1.7, .13], .05, .05, 4, STEEL, 2);
  h.solid(-2.15, .4, .5, 1.9);
  h.solid(0, 0, .8, 1.8);
}

/** Sawn slabs that lean on both sides of a frame like a tent, along z */
export function slabs(h, { stone }) {
  const { far, near, seed } = h;
  const col = STONES[stone];
  for (const z of [-.8, .8]) {
    near.box(0, -h.drop, z, 1.7, .14 + h.drop, .12, STEEL);
    for (const e of [-1, 1]) near.bar([e * .42, .1, z], [0, 1.75, z], .04, .04, 4, STEEL);
  }
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) {
    // a slab is a thin box pushed over: its top lies nearer to the middle than its foot
    const x = e * (.5 + i * .075);
    const tall = 1.35 + .25 * hash(seed, i + (e > 0 ? 4 : 0), 67);
    const half = 1 + .12 * hash(seed, i + (e > 0 ? 14 : 10), 67);
    const lean = -e * tall * .24;
    const [a, b] = [x - .027, x + .027];
    const p = (u, up, w) => [u + (up ? lean : 0), .14 + up * tall, w];
    const c = tint(col, .95 + .05 * i);
    far.quad(p(a, 0, half), p(b, 0, half), p(b, 1, half), p(a, 1, half), c);
    far.quad(p(b, 0, -half), p(a, 0, -half), p(a, 1, -half), p(b, 1, -half), c);
    far.quad(p(a, 1, half), p(b, 1, half), p(b, 1, -half), p(a, 1, -half), tint(c, 1.1));
    if (i === 3) {
      const u = e > 0 ? b : a;
      far.quad(...(e > 0 ? [p(u, 0, half), p(u, 0, -half), p(u, 1, -half), p(u, 1, half)] : [p(u, 0, -half), p(u, 0, half), p(u, 1, half), p(u, 1, -half)]), c);
    }
  }
  for (const z of [-.6, 0, .6]) h.solid(0, z, .7, 1.5);
}

/** Kerb stones on a pallet, five by six, with two steel bands */
export function kerbs(h, { stone }) {
  const { far, near } = h;
  const col = STONES[stone];
  deck(h, 0, 0);
  far.box(0, .15, 0, .8, .92, 1, col, { top: tint(col, 1.08) });
  for (let i = 1; i < 6; i++) field(near, 0, .15 + i * .153 - .012, .5 + LAYER, .8, .024, tint(col, .55));
  for (let i = 1; i < 5; i++) field(near, -.4 + i * .16, .15, .5 + LAYER, .024, .92, tint(col, .55));
  for (const e of [-1, 1]) for (const z of [-.3, .3]) sideField(near, e * (.4 + LAYER), .15, z, .035, .92, DARK);
  h.solid(0, 0, .55, 1.05);
}

/** Polished stones for monuments, waiting for their words */
export function steles(h, { stone }) {
  const { far, near } = h;
  const col = tint(STONES[stone], 1.05);
  [[-1.05, 1.5], [0, 1.75], [1.05, 1.3]].forEach(([x, tall]) => {
    far.box(x, -h.drop, 0, .8, .32 + h.drop, .56, tint(STONES.pale, .92), { taper: .94 });
    far.box(x, .32, 0, .5, tall, .24, col, { top: tint(col, 1.15) });
    field(near, x, .42, .12 + LAYER, .4, tall - .2, tint(col, 1.18)); // the polished face
    h.solid(x, 0, .4, tall);
  });
}
