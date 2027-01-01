// Nets, floats, ropes and what marks them at sea. A shape gets (pen, piece): see pen.js. ESTIMATED: sizes within the usual range, colours.
import { hash, tint } from '../../nature/kit.js';

const NET = [[.17, .38, .32], [.18, .33, .5], [.47, .3, .19], [.3, .42, .24]];
const TARP = [[.16, .34, .58], [.24, .4, .26], [.62, .34, .14]];
const ROPE = [[.2, .4, .5], [.62, .56, .42], [.72, .5, .2]];
const FOAM = [.87, .87, .84];
const ORANGE = [.86, .36, .1];
const IRON = [.33, .25, .2];
const POLE = [.67, .6, .44];

/** A gill net in a heap with its corks showing, or tied down under a sheet */
export function heap(pen, { n }) {
  if (!pen.spot(0, 0, 0, 1)) return;
  const net = NET[n % 4];
  const size = [1.12, .5 + .16 * hash(n, 1), .82];
  if (n % 5 === 0) {
    const sheet = TARP[n % 3];
    pen.far.rock(0, 0, 0, ...size, sheet, { seed: n, rough: .2, sunk: .3, sides: 8, rows: 3, top: tint(sheet, 1.12) });
    const over = (x, a) => [x, size[1] * (.4 + .95 * Math.sin(a)), size[2] * .95 * Math.cos(a)];
    for (const x of [-.4, .35]) for (let k = 0; k < 5; k++) pen.near.bar(over(x, k * Math.PI / 5), over(x, (k + 1) * Math.PI / 5), .014, .014, 3, ROPE[1]);
  } else {
    pen.far.rock(0, 0, 0, ...size, net, { seed: n, rough: .3, sunk: .3, sides: 8, rows: 3, top: tint(net, 1.2) });
    pen.near.rock(.5, 0, .5, .6, .3, .45, tint(net, .85), { seed: n + 1, rough: .3, sunk: .25, sides: 7, rows: 2 });
    for (let i = 0; i < 6; i++) {
      const t = i * 1.05;
      const q = .25 + .09 * i;
      const x = Math.cos(t) * q * size[0];
      const z = Math.sin(t) * q * size[2];
      const y = size[1] * (.4 + .84 * Math.sqrt(1 - q * q));
      pen.near.bar([x, y, z], [x + .13 * Math.sin(t), y - .01, z - .13 * Math.cos(t)], .045, .045, 4, n % 2 ? FOAM : ORANGE, 2);
    }
  }
  pen.solid(0, 0, .85, size[1] * 1.3);
}

/** Net hung over a rail between posts to dry and to be mended: two sides that hang in folds */
export function hung(pen, { n }) {
  if (!pen.spot(0, 0, 0, .5)) return;
  const net = NET[(n >> 2) % 4];
  const H = 1.7;
  for (const x of [-2.2, 0, 2.2]) {
    pen.far.bar([x, -.25, 0], [x, H, 0], .04, .035, 4, POLE);
    pen.solid(x, 0, .1, H);
  }
  pen.far.bar([-2.35, H, 0], [2.35, H, 0], .03, .03, 4, POLE);
  for (const side of [-1, 1]) {
    const foot = i => [-2.1 + i * .7, .16 + .34 * hash(n, i, side), side * (.16 + (i & 1 ? .2 : .04))];
    const head = i => [-2.1 + i * .7, H + .03, side * .035];
    for (let i = 0; i < 6; i++) {
      const c = tint(net, i & 1 ? .82 : 1);
      const P = [foot(i), foot(i + 1), head(i + 1), head(i)];
      pen.far.quad(...P, c).quad(P[3], P[2], P[1], P[0], tint(c, .8));
    }
  }
  for (let i = 0; i < 5; i++) pen.near.bar([-1.8 + i * .9, H + .06, -.05], [-1.8 + i * .9, H + .06, .07], .045, .045, 5, FOAM, 2);
  pen.near.rock(.6, 0, .55, .7, .22, .4, tint(net, .85), { seed: n, sunk: .3, sides: 7, rows: 2 });
}

/** Coil of mooring rope, the middle open */
export function coil(pen, { n }) {
  if (!pen.spot(0, 0, 0, .55)) return;
  const c = ROPE[n % 3];
  const ring = (y, r, k) => pen.near.bar([0, y, 0], [0, y + .075, 0], r, r - .015, 10, tint(c, k));
  pen.far.bar([0, 0, 0], [0, .3, 0], .47, .45, 10, tint(c, .8), 1);
  ring(.03, .49, 1.1);
  ring(.13, .48, .95);
  ring(.23, .475, 1.1);
  pen.near.bar([0, .3, 0], [0, .306, 0], .2, .2, 8, tint(c, .35), 1).bar([.4, .04, .25], [1, .03, .55], .035, .035, 4, c, 1);
}

/** Stock anchor lying on its side: shank, crossed stock, two arms with flukes */
export function anchor(pen, { n }) {
  if (!pen.spot(0, 0, 0, .9)) return;
  const rust = tint(IRON, .9 + .3 * hash(n, 3));
  pen.far.bar([0, .09, -.75], [0, .16, .7], .05, .045, 4, rust, 2);
  for (const s of [-1, 1]) {
    pen.far.bar([0, .09, -.75], [s * .5, .08, -.36], .06, .035, 4, rust, 1);
    pen.near.box(s * .47, .02, -.36, .2, .13, .2, rust, { yaw: s * .9, taper: .6 });
  }
  pen.far.bar([0, 0, .55], [0, .95, .56], .032, .032, 4, rust, 2);
  for (let i = 0; i < 5; i++) pen.near.bar([.02 + i * .1, .04, .74 + i * .05], [.11 + i * .1, .04, .78 + i * .05], .035, .035, 4, tint(IRON, i & 1 ? 1.3 : .9), 2);
}

/** Round hard floats in a net bag and a few loose ones */
export function floats(pen, { n }) {
  if (!pen.spot(0, 0, 0, 1)) return;
  [[0, 0, 0], [.42, 0, .1], [-.38, 0, .22], [.05, 0, .46], [.05, .27, .16], [-.72, 0, -.3], [.8, 0, -.2]].forEach(([x, y, z], i) => {
    const c = hash(n, i) < .55 ? ORANGE : hash(n, i) < .8 ? [.88, .76, .2] : [.2, .2, .21];
    (i === 0 || i === 4 ? pen.far : pen.near).rock(x, y, z, .19, .19, .19, c, { rough: 0, sunk: 0, sides: 6, rows: 2, smooth: true });
  });
  pen.near.bar([-.72, .02, -.1], [.75, .02, .3], .015, .015, 3, ROPE[1]);
}

/** Floats of the sea farms: white foam drums of older years and blue hard ones, 60 cm by 1 m */
export function drums(pen, { n }) {
  if (!pen.spot(0, 0, 0, 1)) return;
  const c = n % 3 ? [.2, .4, .6] : FOAM;
  [[-.6, 0], [0, 0], [.6, 0], [-.3, 1], [.3, 1]].forEach(([x, up], i) => {
    const y = .29 + up * .5;
    const z = .12 * (hash(n, i) - .5);
    (up ? pen.near : pen.far).bar([x, y, z - .48], [x, y, z + .48], .29, .29, 7, tint(c, .85 + .2 * hash(n, i, 1)), 2);
    pen.near.bar([x, y, z - .03], [x, y, z + .03], .3, .3, 7, tint(c, .6));
  });
  pen.solid(0, 0, .75, 1);
}

/** Bamboo and plastic poles with flags that mark a net at sea, laid against a drum */
export function flags(pen, { n }) {
  if (!pen.spot(0, 0, 0, .8)) return;
  pen.far.bar([-.5, .3, -.3], [.5, .3, -.3], .3, .3, 7, [.23, .38, .55], 2);
  for (let i = 0; i < 5; i++) {
    const x = -.4 + i * .2;
    const lean = -.42 - .1 * hash(n, i);
    const tip = [x + .3 * (hash(n, i, 1) - .5), 2.5 + .4 * hash(n, i, 2), lean * 2.1];
    pen.far.bar([x, .02, .5], tip, .022, .014, 3, i & 1 ? POLE : [.75, .75, .72]);
    const c = i % 3 ? [.1, .1, .11] : [.75, .15, .1];
    const [tx, ty, tz] = tip;
    const cloth = [[tx, ty, tz], [tx + .34, ty - .22, tz + .05], [tx, ty - .36, tz + .1]];
    pen.far.tri(...cloth, c).tri(...cloth.reverse(), c);
    pen.near.bar([x, .28, .39], [x, .5, .31], .06, .06, 5, FOAM, 2);
  }
  pen.solid(0, -.2, .45, 1);
}
