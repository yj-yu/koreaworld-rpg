// Catch and seaweed spread out to the sun: frames for laver, nets on trestles, mats on the ground, and the stove where anchovies are boiled first.
// A shape gets (pen, piece): see pen.js; piece.busy is false at night, when what would draw dew has been taken in.
// A sheet of laver is 19 by 21 cm. ESTIMATED: sizes of frames, trestles and mats, how much lies on them, the stove, colours.
import { hash, mix, tint } from '../../nature/kit.js';

const STRAW = [.72, .6, .36];
const POLE = [.55, .47, .34];
const PIPE = [.6, .62, .62];
const LAVER = [.1, .11, .12];
const MESH = [.16, .34, .42];
const MUSTARD = [[.2, .24, .13], [.13, .14, .1]];
const KELP = [[.28, .26, .12], [.16, .15, .09]];
const ANCHOVY = [.68, .7, .7];
const FISH = [.74, .69, .6];

/** Straw walls that lean back to the sun with four rows of laver pinned to them */
export function laver(pen, { n, busy }) {
  const [half, high, back] = [3.6, 1.65, .75];
  for (const z of [-2.3, .1, 2.5]) {
    if (!pen.spot(0, z, 0, .8)) continue;
    const on = (x, t, off = 0) => [x, .12 + high * t + off * .4, .4 - back * t + off];
    pen.far.quad(on(-half, 0), on(half, 0), on(half, 1), on(-half, 1), STRAW).quad(on(-half, 1), on(half, 1), on(half, 0), on(-half, 0), tint(STRAW, .7));
    for (const x of [-3.3, 0, 3.3]) {
      pen.far.bar([x, -.2, -1.25], [x, high * .86, -.32], .035, .03, 4, POLE).bar([x, -.2, .46], [x, high + .3, -.44], .035, .03, 4, POLE);
      pen.solid(x, -.3, .4, 1.6);
    }
    if (!busy) continue;
    for (let j = 0; j < 4; j++) {
      const t = .05 + j * .235;
      const from = -half + .1 + .5 * hash(n, j, z * 10);
      pen.far.quad(on(from, t, .012), on(half - .1, t, .012), on(half - .1, t + .2, .012), on(from, t + .2, .012), tint(LAVER, .9 + .5 * hash(n, j)));
    }
    for (let x = -half + .33; x < half - .1; x += .235) pen.near.quad(on(x - .012, .03, .02), on(x + .012, .03, .02), on(x + .012, .97, .02), on(x - .012, .97, .02), STRAW);
  }
}

/** Trestles at the height of a table, nets stretched over them. load(x0, x1, h) lays the goods on one of them */
function trestles(pen, rows, load) {
  const [half, wide, h] = [3.6, .62, .78];
  for (const z of rows) {
    if (!pen.spot(0, z, 0, .8)) continue;
    const P = [[-half, h, wide], [half, h, wide], [half, h, -wide], [-half, h, -wide]];
    pen.far.quad(...P, MESH).quad(P[3], P[2], P[1], P[0], tint(MESH, .6));
    for (const s of [-1, 1]) {
      pen.far.bar([-half, h - .02, s * wide], [half, h - .02, s * wide], .022, .022, 4, PIPE);
      for (const x of [-half + .2, 0, half - .2]) pen.near.bar([x, -.15, s * wide], [x, h - .02, s * wide], .02, .02, 4, PIPE);
    }
    for (const x of [-2.4, 0, 2.4]) pen.solid(x, 0, .55, h);
    load(half - .15, wide - .05, h + .015, z);
  }
}

/** Whole plants of sea mustard, laid side by side across the net and pressed into strips */
export function mustard(pen, { n }) {
  trestles(pen, [-2.6, 0, 2.6], (half, wide, h, z) => {
    for (let x = -half + .12, i = 0; x < half; x += .4, i++) {
      const q = hash(n, i, z * 10);
      if (q > .88) continue;
      const w = .13 + .04 * q;
      const c = mix(...MUSTARD, q);
      const long = wide - .12 * hash(n, i, 3);
      pen.far.quad([x - w, h, long], [x + w, h, long], [x + w * .8, h, -long], [x - w * .8, h, -long], c);
      pen.near.quad([x - .02, h + .01, long * .9], [x + .02, h + .01, long * .9], [x + .012, h + .01, -long * .9], [x - .012, h + .01, -long * .9], tint(c, 1.6)); // the rib
    }
  });
}

/** Fish split and laid out in rows, heads all one way */
export function fish(pen, { n }) {
  trestles(pen, [-1.6, 1.2], (half, wide, h, z) => {
    for (const row of [-.3, .3]) {
      for (let x = -half + .15, i = 0; x < half; x += .4, i++) {
        const c = tint(FISH, .82 + .3 * hash(n, i, z * 10 + row * 10));
        pen.far.quad([x, h, row + .22], [x + .1, h, row - .02], [x, h, row - .2], [x - .1, h, row - .02], c);
        pen.near.tri([x, h, row - .17], [x + .05, h, row - .26], [x - .05, h, row - .26], tint(c, .75));
      }
    }
  });
}

/** A mat that follows the ground, 7 by 1.8 m, its edge held by stones. Answers a function that puts a point on it */
function mat(pen, col, n) {
  const at = (x, z, up = 0) => [x, Math.max(.05, pen.ground(x, z) + .1) + up, z];
  for (const x of [-3.5, 0]) pen.far.quad(at(x, .9), at(x + 3.5, .9), at(x + 3.5, -.9), at(x, -.9), col);
  for (const [i, x] of [-3.4, -.1, 3.4].entries()) for (const z of [-.86, .86]) pen.near.rock(x, at(x, z)[1], z, .1, .07, .08, [.45, .44, .42], { seed: n + i, sunk: .2, sides: 5, rows: 1 });
  return at;
}

/** Boiled anchovies raked thin over dark nets */
export function anchovy(pen, { n, busy }) {
  for (const z of [-2.7, -.3, 2.1]) {
    if (!pen.spot(0, z, 0, .9)) continue;
    pen.far.mark(1);
    pen.near.mark(1);
    if (busy) {
      const at = mat(pen, MESH, n);
      const bed = tint(ANCHOVY, .86 + .14 * hash(n, z * 10));
      for (const x of [-3.25, .05]) pen.far.quad(at(x, .72, .012), at(x + 3.2, .72, .012), at(x + 3.2, -.72, .012), at(x, -.72, .012), bed);
      for (let i = 0; i < 13; i++) {
        const x = -3 + i * .5;
        pen.near.quad(at(x - .035, .7, .03), at(x + .035, .7, .03), at(x + .1, -.7, .03), at(x + .03, -.7, .03), tint(ANCHOVY, i & 1 ? .66 : 1.16));
      }
    } else pen.far.bar([-2.2, .16, 0], [2.2, .16, 0], .15, .15, 6, MESH, 2); // the nets rolled up, the fish indoors
    pen.far.mark();
    pen.near.mark();
  }
}

/** Kelp is up to 3 m long and dries on nets on the ground within a day */
export function kelp(pen, { n, busy }) {
  for (const z of [-2.7, -.3, 2.1]) {
    if (!pen.spot(0, z, 0, .9)) continue;
    pen.far.mark(1);
    if (busy) {
      const at = mat(pen, tint(MESH, .8), n);
      for (let i = 0; i < 17; i++) {
        const x = -3.3 + i * .41;
        const q = hash(n, i, z * 10);
        const w = .11 + .05 * q;
        const lean = .12 * (q - .5);
        pen.far.quad(at(x - w, .82, .012), at(x + w, .82, .012), at(x + w + lean, -.84, .012), at(x - w + lean, -.84, .012), mix(...KELP, q));
        pen.near.quad(at(x - .02, .8, .02), at(x + .02, .8, .02), at(x + .02 + lean, -.8, .02), at(x - .02 + lean, -.8, .02), tint(KELP[0], 1.5));
      }
    } else pen.far.box(0, 0, 0, 1.7, .42, .8, [.2, .36, .56], { taper: .85 }); // stacked under a sheet
    pen.far.mark();
  }
}

/** Boiling pot in a stove of blocks with a pipe, and the trays that go into it */
export function stove(pen, { n }) {
  if (!pen.spot(0, 0, 0, 1)) return;
  const wall = [.58, .56, .52];
  pen.far.box(0, 0, 0, 1.3, .72, 1.05, wall);
  pen.far.bar([0, .7, 0], [0, .8, 0], .46, .5, 10, [.24, .24, .25]).bar([0, .74, 0], [0, .765, 0], .46, .46, 10, [.5, .53, .5], 1);
  pen.far.bar([-.52, .7, -.38], [-.52, 2, -.38], .06, .06, 6, [.45, .4, .37], 1);
  pen.near.box(.05, .08, .5, .4, .32, .06, [.1, .09, .08]);
  for (let i = 0; i < 4 + n % 3; i++) pen.near.box(1.02, i * .09, 0, .5, .07, .72, tint(STRAW, .9 + .2 * hash(n, i)));
  pen.solid(0, 0, .6, .8);
}
