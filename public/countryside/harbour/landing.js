// What stands about where the catch is landed: boxes, tubs, a cart, and the light buoy that waits to be moored again. A shape gets (pen, piece): see pen.js.
// ESTIMATED: every size and colour. Boxes are of the usual kinds: flat plastic or wooden ones for fish, white foam with a lid for ice.
import { hash, tint } from '../../nature/kit.js';

const CRATES = [[.86, .66, .14], [.16, .4, .66], [.66, .5, .33]];
const FOAM = [.92, .93, .92];
const RUBBER = [[.62, .16, .13], [.15, .33, .6]];
const WATER = [.2, .29, .31];
const STEEL = [.55, .57, .58];
const DARK = [.12, .12, .13];
const YELLOW = [.88, .68, .1];

/** Three stacks of empty fish boxes, 60 by 40 cm, open at the top */
export function crates(pen, { n }) {
  [[-.72, -.1], [0, .05], [.7, -.05]].forEach(([x, z], k) => {
    if (!pen.spot(x, z, .3 * (hash(n, k) - .5), .4)) return;
    const c = CRATES[(n + (k >> 1)) % 3];
    const count = 3 + Math.floor(hash(n, k, 1) * 5);
    const h = count * .16;
    pen.far.box(0, 0, 0, .57, h - .03, .37, tint(c, .72), { top: tint(c, .5) });
    for (let i = 1; i <= count; i++) pen.near.box(0, i * .16 - .045, 0, .61, .045, .41, tint(c, 1 + .1 * (hash(n, k, i) - .5)), { top: i < count ? c : tint(c, .5) });
    pen.solid(0, 0, .28, h);
  });
}

/** Foam boxes with lids, one stack tied up and one low */
export function boxes(pen, { n }) {
  [[-.4, 0, 3 + n % 3], [.38, .08, 1 + n % 2]].forEach(([x, z, count], k) => {
    if (!pen.spot(x, z, .2 * (hash(n, k) - .5), .4)) return;
    pen.far.box(0, 0, 0, .56, count * .26 - .01, .38, tint(FOAM, .9), { top: FOAM });
    for (let i = 0; i < count; i++) pen.near.box(0, i * .26 + .19, 0, .59, .062, .41, FOAM);
    if (!k) pen.near.box(0, 0, 0, .03, count * .26 + .005, .425, [.2, .4, .6]);
    pen.solid(0, 0, .28, count * .26);
  });
}

/** Round tub with straight inner wall and something wet in it */
function basin(pen, r, h, c, fill) {
  const sides = 8;
  pen.far.bar([0, 0, 0], [0, h, 0], r * .82, r, sides, c);
  const rim = i => [Math.cos(i / sides * 2 * Math.PI), Math.sin(i / sides * 2 * Math.PI)];
  for (let i = 0; i < sides; i++) {
    const [a, b] = rim(i);
    const [d, e] = rim(i + 1);
    const q = r * .92;
    pen.far.tri([0, h - .09, 0], [d * q, h - .09, e * q], [a * q, h - .09, b * q], fill);
    pen.near.quad([a * r, h, b * r], [a * q, h, b * q], [d * q, h, e * q], [d * r, h, e * r], tint(c, 1.2));
    pen.near.quad([a * q, h - .09, b * q], [d * q, h - .09, e * q], [d * q, h, e * q], [a * q, h, b * q], tint(c, .7));
  }
}

/** The big rubber tubs in which fish are washed and gutted, with a low stool */
export function tub(pen, { n }) {
  if (pen.spot(-.35, 0, 0, .55)) {
    basin(pen, .5, .36, RUBBER[n % 2], WATER);
    pen.solid(0, 0, .42, .36);
  }
  if (pen.spot(.65, .15, 0, .45)) basin(pen, .36, .27, RUBBER[(n + 1) % 2], n % 3 ? WATER : [.68, .7, .7]);
  if (pen.spot(.3, .85, .4, .2)) pen.near.box(0, 0, 0, .3, .22, .22, [.8, .3, .25], { taper: .85 });
}

/** Square insulated tank for live or iced fish with its lid half off */
export function vat(pen, { n }) {
  if (!pen.spot(0, 0, 0, .8)) return;
  const c = n % 2 ? [.2, .42, .62] : [.8, .45, .16];
  for (const x of [-.42, .42]) pen.far.box(x, 0, 0, .16, .13, .9, DARK);
  pen.far.box(0, .13, 0, 1.2, .66, 1, c, { taper: 1.04, top: WATER });
  pen.near.box(.3, .79, .05, .72, .06, 1.1, tint(c, 1.15), { bottom: true });
  for (const x of [-.35, 0, .35]) pen.near.box(x, .2, .51, .1, .45, .03, tint(c, .85));
  pen.solid(0, 0, .62, .82);
}

/** Flat hand cart with a bent handle, boxes on it */
export function cart(pen, { n }) {
  if (!pen.spot(0, 0, 0, .9)) return;
  pen.far.box(0, .24, 0, .75, .06, 1.25, STEEL, { bottom: true });
  for (const x of [-.3, .3]) {
    for (const z of [-.45, .45]) pen.near.bar([x - .03, .12, z], [x + .03, .12, z], .12, .12, 7, DARK, 2);
    pen.far.bar([x, .3, -.6], [x, 1.02, -.78], .018, .018, 4, STEEL);
  }
  pen.far.bar([-.3, 1.02, -.78], [.3, 1.02, -.78], .018, .018, 4, STEEL, 2);
  const c = CRATES[n % 3];
  for (let i = 0; i < 2 + n % 2; i++) {
    pen.far.box(0, .3 + i * .16, .22, .6, .15, .4, tint(c, 1 - .08 * i), { top: tint(c, .5) });
    pen.near.box(0, .41 + i * .16, .22, .64, .035, .44, c, { top: tint(c, .6) });
  }
  pen.solid(0, 0, .5, .7);
}

/** Plastic pallets, 1.1 m square, with the gaps for the fork */
export function pallets(pen, { n }) {
  if (!pen.spot(0, 0, 0, .8)) return;
  const count = 2 + n % 5;
  const c = n % 3 ? [.18, .36, .58] : [.3, .3, .31];
  pen.far.box(0, 0, 0, 1.02, count * .15 - .02, 1.02, tint(c, .4), { top: c });
  for (let i = 0; i < count; i++) pen.near.box(0, i * .15 + .1, 0, 1.1, .045, 1.1, tint(c, 1 + .16 * (hash(n, i) - .5)));
  pen.solid(0, 0, .55, count * .15);
}

/** Light buoy on land for repair: float, frame, day mark of two crossed boards and the lamp, which shines when it is dark */
export function beacon(pen, { n }) {
  if (!pen.spot(0, 0, 0, .8)) return;
  const c = n % 3 ? YELLOW : [.72, .14, .1]; // yellow marks a special area, red one side of the way in
  pen.far.bar([0, 0, 0], [0, .16, 0], .36, .36, 6, DARK).bar([0, .16, 0], [0, .62, 0], .62, .62, 8, c, 2);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2;
    pen.far.bar([.45 * Math.cos(a), .62, .45 * Math.sin(a)], [.14 * Math.cos(a), 2.1, .14 * Math.sin(a)], .03, .025, 3, c);
  }
  pen.far.box(0, 2.08, 0, .34, .05, .34, c, { bottom: true });
  for (const yaw of [Math.PI / 4, -Math.PI / 4]) pen.near.box(0, 1.35, 0, .42, .42, .02, c, { yaw, bottom: true });
  pen.far.mark(0, .7).bar([0, 2.13, 0], [0, 2.32, 0], .08, .07, 5, [.95, .85, .5], 1).mark();
  pen.solid(0, 0, .6, 2.1);
}

/** Board that warns of the gaps between tetrapods; its face looks inland */
export function warning(pen) {
  if (!pen.spot(0, 0, 0, .4)) return;
  for (const x of [-.4, .4]) pen.far.bar([x, -.3, -.03], [x, 1.75, -.03], .03, .03, 5, STEEL, 1);
  pen.far.box(0, .95, .02, 1.1, .72, .04, YELLOW, { bottom: true });
  pen.near.box(0, 1.0, .045, 1.02, .3, .01, DARK);
  pen.text('추락 위험', 0, .06, .4, 1.36, .22, DARK);
  pen.text('출입금지', 0, .065, .34, 1.05, .2, YELLOW);
  pen.solid(0, 0, .12, 1.7);
}
