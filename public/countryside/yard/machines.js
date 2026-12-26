// Wheels of a farmyard: the power tiller (gyeongungi) with its trailer, the two wheeled handcart (rear-car) and the wheelbarrow.
// The tiller is the walking kind with a single flat cylinder in front, its trailer hitched behind and steered from the seat on the trailer.
// ESTIMATED: sizes from the usual ones, some 3.9 m by 1.3 m for tiller and trailer, bed of the handcart 1.5 by .85 m.
import { hash, tint } from '../../nature/kit.js';
import { rim, tray, wheel } from './parts.js';
import { block } from './ground.js';

const RUBBER = [.13, .13, .13];
const IRON = [.3, .31, .32];
const PIPE = [.5, .52, .53];
const PAINT = [[.72, .2, .12], [.16, .4, .28], [.18, .34, .56], [.78, .42, .12]];
const BED = [[.22, .38, .5], [.3, .42, .3], [.45, .44, .42]];
const RUST = [.45, .3, .2];

const begin = (out, at) => {
  out.far.at(at.x, at.y, at.z, at.yaw);
  out.near.at(at.x, at.y, at.z, at.yaw);
  return out;
};

/** Front towards +u. cargo: 'sacks', 'crates' or null */
export function tiller(out, at, t, { cargo }) {
  const { far, near } = begin(out, at);
  const paint = PAINT[Math.floor(t.draw * 4)];
  const bed = BED[Math.floor(t.draw * 97 % 3)];
  // tiller: wheels, gear case, engine with its water tank, belt cover
  for (const v of [-.36, .36]) {
    wheel(far, 1.15, 0, v, .3, .17, RUBBER);
    rim(near, 1.15, 0, v, .3, .17, .5, [.75, .73, .66]);
  }
  far.box(1.1, .22, 0, .5, .42, .26, IRON);
  far.box(1.6, .36, 0, .62, .4, .42, paint, { bottom: true, taper: .92 });
  near.bar([1.15, .3, -.29], [1.15, .3, .29], .04, .04, 5, IRON);
  near.box(1.35, .3, .27, .66, .4, .07, tint(paint, .8), { bottom: true });
  near.bar([1.7, .74, -.1], [1.7, 1, -.1], .03, .03, 5, IRON, 1);
  near.box(1.915, .5, 0, .03, .12, .14, [.92, .9, .78], { bottom: true });
  // the handles reach back to the seat
  for (const v of [-1, 1]) {
    far.bar([1, .6, v * .1], [.18, .95, v * .36], .02, .02, 4, PIPE);
    near.bar([.18, .95, v * .36], [.04, .95, v * .36], .026, .026, 5, RUBBER, 2);
  }
  // trailer: hitch, seat over it, open bed on two wheels
  far.box(.35, .34, 0, 1.2, .07, .1, IRON, { bottom: true });
  far.box(-.1, .4, 0, .3, .3, .7, IRON);
  near.box(-.1, .7, 0, .34, .07, .74, [.2, .2, .22]);
  tray(far, -1.1, .54, 0, 1.66, .36, 1.16, { t: .04, col: bed, inside: tint(bed, .75) });
  for (const v of [-.45, .45]) {
    wheel(far, -1.2, 0, v, .27, .15, RUBBER);
    rim(near, -1.2, 0, v, .27, .15, .5, [.75, .73, .66]);
  }
  near.bar([-1.2, .27, -.4], [-1.2, .27, .4], .03, .03, 4, IRON);
  near.box(-1.2, .27, 0, .3, .27, .7, IRON);
  if (cargo) load(near, cargo, t.draw);
  block(out, at, 3.8, 1.1, .9);
}

function load(S, cargo, draw) {
  const n = 3 + Math.floor(draw * 3);
  for (let i = 0; i < n; i++) {
    const u = -1.62 + (i % 3) * .52;
    const v = i < 3 ? -.27 : .27;
    const yaw = (hash(i, 7, 111) - .5) * .25;
    if (cargo === 'sacks') S.box(u, .58, v, .46, .22, .4, tint([.86, .84, .76], .9 + .15 * hash(i, 8, 111)), { taper: .84, yaw });
    else S.box(u, .58, v, .48, .3, .34, [[.85, .66, .15], [.25, .45, .65]][i % 2], { taper: 1.04, yaw: 0, top: [.4, .42, .25] });
  }
}

/** Handcart put down on its handle: the bed slopes to the front, +u */
export function handcart(out, at, t) {
  const { far, near } = begin(out, at);
  const axle = -.25;
  const y = u => .5 - .29 * (u - axle);
  const steel = t.draw < .5 ? PIPE : RUST;
  for (const v of [-.49, .49]) {
    wheel(far, axle, 0, v, .33, .06, RUBBER);
    rim(near, axle, 0, v, .33, .06, .75, [.6, .61, .6]);
  }
  // two long pipes, joined in front to the handle
  for (const v of [-.41, .41]) {
    far.bar([-1.05, y(-1.05), v], [1.12, y(1.12), v], .02, .02, 4, steel, 2);
    far.bar([-.95, y(-.95) + .26, v], [.5, y(.5) + .26, v], .016, .016, 3, steel, 2);
    for (const u of [-.95, -.22, .5]) near.bar([u, y(u), v], [u, y(u) + .26, v], .014, .014, 3, steel);
  }
  far.bar([1.12, y(1.12), -.43], [1.12, y(1.12), .43], .02, .02, 4, steel, 2);
  near.bar([axle, .33, -.46], [axle, .33, .46], .022, .022, 4, IRON);
  // boards of the bed
  for (let i = 0; i < 4; i++) {
    const a = -1 + i * .385;
    const b = a + .37;
    const [p, q] = [y(a) + .025, y(b) + .025];
    const col = tint([.58, .5, .38], .85 + .3 * hash(i, 9, 112));
    far.quad([a, p, .4], [b, q, .4], [b, q, -.4], [a, p, -.4], col);
    far.quad([a, p - .02, -.4], [b, q - .02, -.4], [b, q - .02, .4], [a, p - .02, .4], tint(col, .6));
  }
  block(out, at, 2, .85, .8);
}

/** One wheel in front (+u), the tub, two legs, two handles */
export function wheelbarrow(out, at, t) {
  const { near } = begin(out, at);
  const col = t.draw < .6 ? [.2, .42, .3] : [.62, .2, .14];
  wheel(near, .5, 0, 0, .18, .09, RUBBER, 8);
  tray(near, .05, .34, 0, .5, .26, .36, { flare: 1.45, t: .02, col, inside: tint(col, .7) });
  for (const v of [-1, 1]) {
    near.bar([.5, .18, v * .08], [-.05, .33, v * .2], .016, .016, 4, PIPE);
    near.bar([-.05, .33, v * .2], [-.68, .52, v * .27], .016, .016, 4, PIPE, 1);
    near.bar([-.2, 0, v * .24], [-.15, .36, v * .215], .014, .014, 3, PIPE);
  }
  block(out, at, 1, .55, .6);
}
