// Salted seafood and ginseng: drums with shrimp in brine, tubs, the trolley for a drum; the washing place, drying frames with trays, rolls of the black net that shades the plants.
// Sources: Gwangcheon in Hongseong ripens some 2,500 t of shrimp a year in tunnels (knnews.co.kr 1376622), Ganggyeong sells its seafood by the drum (seoul.co.kr 1996-11-06).
//   Most of the country's ginseng is traded at Geumsan, white dried ginseng to 70 or 80 percent (rda.go.kr webzine 2023-10).
// ESTIMATED: a drum of 200 l, .58 m across and .93 m tall; frames, trays and colours.
import { hash, tint } from '../../nature/kit.js';
import { DARK, STEEL, wheel } from '../town/forms.js';
import { lathe, tray } from '../yard/parts.js';

const BLUE = [.14, .32, .58];
const PINK = [.86, .66, .6];
const ROOT = [.88, .78, .58];
const TALL = .93;

/** Drums in two rows of five at most */
export function drums(h, { n }) {
  const { far, near, seed } = h;
  for (let i = 0; i < n; i++) {
    const q = k => hash(seed + i, k, 78);
    const x = (i % 5 - 2) * .63 + (q(1) - .5) * .04;
    const z = i < 5 ? -.33 : .32;
    const c = tint(BLUE, .85 + .35 * q(2));
    lathe(far, x, 0, z, [[.28, -h.drop], [.29, TALL * .5], [.27, TALL], [0, TALL]], 7, [c, c, tint(c, 1.15)]);
    for (const y of [.3, .6]) near.bar([x, y, z], [x, y + .05, z], .31, .31, 7, tint(c, .8), 2);
    near.bar([x, TALL - .08, z], [x, TALL + .03, z], .31, .31, 7, q(3) < .7 ? [.1, .1, .11] : [.86, .86, .82], 2);
    h.solid(x, z, .28, TALL);
  }
}

/** Two open tubs: shrimp and coarse salt */
export function tubs(h) {
  const { far } = h;
  [[-.5, PINK, [.62, .16, .12]], [.5, [.93, .93, .92], [.62, .16, .12]]].forEach(([x, full, col]) => {
    lathe(far, x, 0, 0, [[.32, -h.drop], [.44, .42], [.41, .42], [.38, .33], [0, .37]], 9, [col, tint(col, 1.2), tint(col, .7), full]);
    h.solid(x, 0, .4, .42);
  });
}

/** Two wheeled trolley that takes one drum, leaning on its handles */
export function trolley(h) {
  const { far, near } = h;
  const c = [.76, .28, .14];
  for (const e of [-1, 1]) {
    far.bar([e * .2, .1, .16], [e * .2, 1.25, -.28], .03, .03, 4, c, 1);
    wheel(far, e * .3, .06, .14, .07);
  }
  for (const [y, z] of [[.35, .06], [.75, -.09], [1.1, -.22]]) near.box(0, y, z, .42, .05, .05, c, { bottom: true });
  far.box(0, .06, .3, .44, .035, .3, STEEL, { bottom: true });
}

/** Washing place for the roots: a trough of steel on legs, a tap, baskets under it */
export function washing(h) {
  const { far, near, seed } = h;
  tray(far, 0, .55, 0, 2.2, .32, .8, { t: .04, col: STEEL, inside: [.4, .5, .54] });
  for (const x of [-1, 1]) for (const z of [-.32, .32]) near.bar([x, -h.drop, z], [x, .56, z], .035, .035, 4, STEEL);
  near.quad([-1.05, .78, .35], [1.05, .78, .35], [1.05, .78, -.35], [-1.05, .78, -.35], [.42, .54, .58]);
  far.bar([.2, -h.drop, -.55], [.2, 1.25, -.55], .035, .035, 4, STEEL);
  near.bar([.2, 1.22, -.55], [.2, 1.22, -.2], .035, .035, 4, STEEL, 1);
  for (let i = 0; i < 3; i++) {
    const x = -.75 + i * .75;
    lathe(near, x, 0, .75, [[.2, -h.drop], [.28, .26], [.26, .26], [0, .18]], 8, [[.2, .44, .3], [.24, .5, .34], [.2, .4, .3], tint(ROOT, .85 + .2 * hash(seed, i, 79))]);
  }
  for (const x of [-.7, 0, .7]) h.solid(x, 0, .42, .9);
}

/** Drying frame: three rows of trays that rise to the back, with roots on them while the sun is out */
export function drying(h, { full }) {
  const { far, near, seed } = h;
  const rise = [[.55, .8], [.85, 0], [1.15, -.8]];
  for (const x of [-1.45, 1.45]) {
    for (const [y, z] of rise) far.bar([x, -h.drop - .05, z], [x, y, z], .035, .035, 4, STEEL);
    near.bar([x, .5, .85], [x, 1.15, -.88], .035, .035, 4, STEEL, 2);
  }
  rise.forEach(([y, z], row) => {
    far.box(0, y, z, 3, .05, .62, [.52, .44, .32], { bottom: true, top: full ? [.8, .7, .5] : [.34, .36, .34] });
    if (full) for (let i = 0; i < 14; i++) {
      const q = k => hash(seed + row * 14 + i, k, 80);
      const x = -1.38 + i * .212;
      near.bar([x, y + .075, z - .26 + q(1) * .05], [x + (q(2) - .5) * .1, y + .07, z + .16 + q(1) * .1], .05, .025, 4, tint(ROOT, .9 + .2 * q(3)), 2);
    }
  });
  for (const x of [-1.1, 0, 1.1]) for (const z of [-.6, .3]) h.solid(x, z, .4, 1.1);
}

/** Rolls of black net and a bundle of posts for the beds */
export function shadenets(h) {
  const { far, near } = h;
  for (const [x, y] of [[-.34, .17], [0, .17], [.34, .17], [-.17, .46], [.17, .46]]) {
    far.bar([x, y, -.95], [x, y, .95], .165, .165, 7, [.12, .13, .13], 2);
    near.bar([x, y, .95], [x, y, .97], .07, .07, 6, [.4, .42, .42], 1);
  }
  far.box(-.34, -h.drop, 0, .1, h.drop + .02, 1.7, DARK);
  for (let i = 0; i < 6; i++) near.bar([.68 + (i % 3) * .09, .05 + Math.floor(i / 3) * .09, -.9], [.68 + (i % 3) * .09, .05 + Math.floor(i / 3) * .09, .9], .042, .042, 4, [.58, .47, .32], 2);
  for (const z of [-.6, 0, .6]) h.solid(0, z, .45, .6);
}
