// Fish of the day on ice and salted fish, dried fish and seaweed, tubs of salted shrimps and pickles.
// ESTIMATED: which fish lie there, and how they are laid out.
import { hash, tint } from '../../nature/kit.js';
import { FOAM, RED_TUB, counter, face, heap, pick, sack, tag, tub, varied } from './parts.js';

const SKINS = [[.36, .44, .5], [.72, .74, .74], [.8, .62, .5], [.5, .5, .46]];

/** A fish that lies on its side, its head to the left of the seller */
function one(S, x, y, z, long, col, seed) {
  const w = long * .13;
  const turn = (hash(seed, 1, 53) - .5) * .3;
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const at = (t, u, high) => [x + c * t * long + s * u, y + high, z - s * t * long + c * u];
  const back = tint(col, .75);
  S.tri(at(-.5, 0, .01), at(-.1, w, .01), at(-.1, 0, w * .6), col).tri(at(-.1, -w, .01), at(-.5, 0, .01), at(-.1, 0, w * .6), back);
  S.tri(at(-.1, w, .01), at(.4, 0, .02), at(-.1, 0, w * .6), col).tri(at(.4, 0, .02), at(-.1, -w, .01), at(-.1, 0, w * .6), back);
  S.tri(at(.36, 0, .02), at(.52, w * .8, .01), at(.52, -w * .8, .01), back);
}

export function fish(h, { goods }) {
  const { far, near, seed } = h;
  const top = counter(h, [.2, .44, .6], { high: .66 });
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .6;
    far.box(x, top, .1, .54, .12, .66, FOAM, { top: [.8, .86, .88] });
    const col = SKINS[(seed + i) % SKINS.length];
    const n = goods === 2 ? 6 : 3;
    for (let k = 0; k < n; k++) one(near, x + (hash(seed, i * 9 + k, 54) - .5) * .06, top + .12 + (k > 3 ? .03 : 0), -.12 + (k % 4) * .14, .42, varied(col, seed + i, k), seed + k);
  }
  far.box(.2, .02, -.72, 1.1, .36, .4, FOAM); // boxes with ice behind
  near.box(.05, .38, -.72, .54, .2, .38, tint(FOAM, .94));
  near.box(-1.05, 0, -.6, .3, .62, .3, RED_TUB); // pail for the knife
  near.bar([-.9, top, -.2], [-.9, top + .05, -.2], .16, .16, 8, [.7, .56, .38], 1); // chopping block
  tag(h, pick(['생물 고등어', '동태', '조기', '갈치'], seed), .6, top + .34, .48);
}

export function dried(h, { goods }) {
  const { far, near, seed } = h;
  const top = counter(h, [.86, .84, .76]);
  const TAN = [.82, .7, .48];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .8;
    far.box(x, top, .16, .7, .12, .56, [.72, .6, .42], { top: pick([[.72, .74, .74], TAN, [.2, .24, .2]], seed + i) });
    if (goods === 2 || i) heap(near, x, top + .12, .16, .28, .14, pick([[.74, .76, .76], TAN, [.2, .24, .2]], seed + i), seed + i, 8);
  }
  // pollack hang in a row, laver lies in sheets
  for (const x of [-1.1, 1.1]) near.bar([x, top, -.3], [x, 1.75, -.3], .02, .02, 4, [.6, .5, .36]);
  near.bar([-1.12, 1.73, -.3], [1.12, 1.73, -.3], .015, .015, 3, [.6, .5, .36]);
  for (let i = 0; i < 8; i++) near.bar([(i - 3.5) * .27, 1.7, -.3], [(i - 3.5) * .27, 1.24, -.28], .02, .06, 4, varied(TAN, seed, i), 1);
  far.box(0, 1.26, -.31, 2, .42, .05, tint(TAN, .8), { bottom: true });
  for (let i = 0; i < 3; i++) near.box(-.8 + i * .05, top + .13 + i * .03, .3, .3, .03, .22, [.1, .14, .1], { yaw: i * .1 });
  tag(h, pick(['건어물', '황태', '마른 멸치', '돌미역'], seed), 0, top + .4, .46);
}

const PICKLES = [[.8, .4, .32], [.7, .14, .08], [.36, .44, .2], [.66, .5, .26], [.78, .62, .5], [.5, .2, .12]];
export function jeotgal(h, { goods }) {
  const { far, near, seed } = h;
  const top = counter(h, [.9, .9, .86], { d: 1, high: .62 });
  for (let i = 0; i < 8; i++) {
    const [x, z] = [(i % 4 - 1.5) * .58, i < 4 ? .34 : -.14];
    const fill = PICKLES[(seed + i) % PICKLES.length];
    far.box(x, top, z, .44, .16, .4, [.86, .88, .9], { top: fill });
    tub(near, x, top + .02, z, .25, .2, [.9, .9, .92], fill, 8);
    if (goods === 2) heap(near, x, top + .19, z, .2, .08, fill, seed + i, 6);
    near.bar([x, top + .18, z], [x + .16, top + .34, z - .1], .012, .012, 3, [.7, .72, .74]); // ladle
  }
  sack({ ...h, seed }, 1.1, -.75, [.95, .95, .95], { r: .17, high: .4, col: [.9, .9, .92] }); // salt
  face(near, [[-1.2, .9, .56], [-.7, .9, .56], [-.7, 1.05, .52], [-1.2, 1.05, .52]], [.9, .84, .4], [0, 0, 1]);
  tag(h, pick(['새우젓', '반찬', '장아찌', '멸치젓'], seed), .3, top + .42, .56);
}
