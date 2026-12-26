// Pots and jars that lie in stacks on the quay. A shape gets (pen, piece): see pen.js.
// Sizes: pots of the snow crab may be up to 1.2 m, others up to 1 m in every direction (rules for fishing gear quoted in koreascience.kr/article/JAKO202428940160570);
//   whelk pots of Jukbyeon are 62 cm wide at the foot and 35 cm at the top, wire hoops under a net (Encyclopedia of Korean Culture, encykorea.aks.ac.kr/Article/E0059324).
// ESTIMATED: heights, wall of the stacks, colours, conger tubes of 60 x 14 cm, octopus jars of 26 x 18 cm.
import { hash, mix, tint } from '../../nature/kit.js';

const NET = [[.16, .3, .27], [.2, .27, .4], [.36, .27, .2]];
const STEEL = [.44, .4, .37];
const PLASTIC = [.13, .13, .14];
const CLAY = [.52, .33, .22];
const SHELL = [.68, .6, .49];
const ROPE = [.62, .56, .42];

/** Six sided face that looks along +z */
function disc(S, x, y, z, r, col) {
  const at = i => [x + r * Math.cos(i * Math.PI / 3), y + r * Math.sin(i * Math.PI / 3), z];
  for (let i = 1; i < 5; i++) S.tri(at(0), at(i), at(i + 1), col);
}

/** Truncated cones, one put over the other: the stack grows by a hand's breadth with every pot */
export function crab(pen, { n }) {
  const net = NET[n % 3];
  [[-.62, -.36], [.62, -.36], [0, .72]].forEach(([x, z], k) => {
    if (!pen.spot(x, z, .4 * k, .55)) return;
    const pots = k < 2 ? 3 + Math.floor(hash(n, k) * 3) : 2;
    const top = .52 + (pots - 1) * .17;
    pen.far.bar([0, 0, 0], [0, top - .5, 0], .57, .53, 6, net).bar([0, top - .5, 0], [0, top, 0], .54, .27, 6, tint(net, 1.12));
    for (let i = 0; i < pots; i++) pen.near.bar([0, i * .17, 0], [0, i * .17 + .045, 0], .585, .575, 6, STEEL);
    pen.near.bar([0, top - .02, 0], [0, top + .01, 0], .29, .28, 6, STEEL, 1);
    pen.solid(0, 0, .5, top);
  });
}

/** Black plastic tubes for conger, laid crosswise in a crate of bars */
export function tubes(pen, { n }) {
  if (!pen.spot(0, 0, 0, 1)) return;
  const rows = 3 + n % 3;
  const h = rows * .15;
  pen.far.box(0, .06, 0, 1.6, h, .56, tint(PLASTIC, .8), { top: tint(PLASTIC, 1.4) });
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < 5; i++) {
      const x = -.66 + i * .33 + (j & 1 ? .07 : -.07);
      const y = .14 + j * .15;
      disc(pen.near, x, y, .29, .072, tint(PLASTIC, 1.7 + hash(n, i, j)));
      disc(pen.near, x, y, .295, .045, tint(PLASTIC, .5));
    }
  }
  for (const x of [-.84, .84]) for (const z of [-.3, .3]) pen.near.box(x, 0, z, .05, h + .22, .05, STEEL);
  for (const x of [-.84, .84]) pen.near.box(x, h + .16, 0, .04, .04, .6, STEEL);
  pen.solid(0, 0, .6, h + .1);
}

/** Clay jars for octopus on their sides in rows, mouths to the front, one row fewer with every layer */
export function jars(pen, { n }) {
  if (!pen.spot(0, 0, 0, .9)) return;
  const wide = 4 + n % 2;
  for (let j = 0; j < 3; j++) {
    const w = (wide - j) * .2;
    pen.far.box(0, .02 + j * .165, -.14, w, .165, .3, tint(CLAY, .72));
    for (let i = 0; i < wide - j; i++) {
      const x = (i - (wide - j - 1) / 2) * .2;
      const y = .1 + j * .165;
      const c = tint(CLAY, .85 + .35 * hash(n, i, j));
      pen.near.bar([x, y, -.02], [x, y, .14], .095, .075, 6, c);
      disc(pen.near, x, y, .14, .075, tint(CLAY, .32));
    }
  }
  pen.near.bar([-.5, .03, .34], [.45, .03, .42], .02, .02, 3, ROPE);
  pen.solid(0, -.1, .5, .5);
}

/** Large whelk shells knotted into a long rope, heaped up: webfoot octopus creep into them to lay */
export function shells(pen, { n }) {
  if (!pen.spot(0, 0, 0, 1)) return;
  const heap = [.95, .52, .7];
  pen.far.rock(0, 0, 0, ...heap, tint(SHELL, .82), { seed: n, rough: .16, sunk: .32, sides: 8, rows: 3 });
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    const q = Math.sqrt((i + .5) / 14) * .92;
    const y = .19 + heap[1] * .86 * Math.sqrt(1 - q * q);
    const x = Math.cos(a) * q * heap[0];
    const z = Math.sin(a) * q * heap[2];
    const t = hash(n, i) * 6;
    pen.near.bar([x, y, z], [x + .13 * Math.cos(t), y + .03, z + .13 * Math.sin(t)], .06, .01, 4, mix(SHELL, [.86, .8, .7], hash(n, i, 2)), 2);
  }
  pen.solid(0, 0, .75, .55);
}
