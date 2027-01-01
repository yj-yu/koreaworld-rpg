// Catch hung up in the wind: squid on lines, croaker on frames. A shape gets (pen, piece): see pen.js. The rows face the noon sun; every row stands on its own ground.
// Squid are sold by twenty, so they are hung by twenty. ESTIMATED: heights and lengths of the rows, distance between them, colours.
import { hash, mix, tint } from '../../nature/kit.js';

const POLE = [.6, .53, .4];
const LINE = [.3, .42, .5];
const SQUID = [[.84, .74, .66], [.8, .58, .44]];
const FISH = [.72, .62, .38];
const LONG = 6.4;

/** Something flat that is seen from both sides: corners counter clockwise from the front */
function sheet(S, a, b, c, d, col) {
  S.quad(a, b, c, d, col).quad(d, c, b, a, tint(col, .82));
}

function posts(pen, tops, middle) {
  for (const x of middle ? [-LONG / 2, 0, LONG / 2] : [-LONG / 2, LONG / 2]) {
    pen.far.bar([x, -.25, 0], [x, tops, 0], .045, .035, 4, POLE, 1);
    pen.solid(x, 0, .1, tops);
  }
}

/** Two lines above each other, on each twenty squid split open: the mantle tapers up to the fins, the arms hang */
export function squid(pen, { n }) {
  [-1.9, .1, 2.1].forEach((z, row) => {
    if (!pen.spot(0, z, 0, .6)) return;
    posts(pen, 1.95, !row);
    for (const [k, y] of [1.85, 1.1].entries()) {
      if (row && k) continue; // the rows behind are half empty
      pen.far.bar([-LONG / 2, y, 0], [LONG / 2, y, 0], .012, .012, 3, LINE);
      for (let i = 0; i < 20; i++) {
        const x = (i - 9.5) * .31;
        const q = hash(n + row * 50, i, k);
        const c = mix(...SQUID, q);
        const swing = .07 * (q - .5);
        const low = y - .27;
        const S = row || k ? pen.near : pen.far; // from far away one line of them is enough
        sheet(S, [x - .085, low, swing], [x + .085, low, swing], [x + .05, y + .01, 0], [x - .05, y + .01, 0], c);
        if (row) continue;
        const arms = [[x - .05, low + .01, swing], [x, low - .16, swing * 1.6], [x + .05, low + .01, swing]];
        pen.near.tri(...arms, tint(c, .86));
        pen.near.tri(...arms.reverse(), tint(c, .74));
      }
    }
  });
}

/** Croaker tied in strings of ten on a tall frame of poles: one row under the ridge, one along each foot */
export function croaker(pen, { n }) {
  if (!pen.spot(0, 0, 0, .8)) return;
  const top = 2.5;
  for (const x of [-LONG / 2, 0, LONG / 2]) {
    for (const s of [-1, 1]) pen.far.bar([x, -.2, s * .85], [x, top, -s * .06], .05, .04, 4, POLE, 1);
    pen.solid(x, 0, .3, top);
  }
  for (const [y, z] of [[top - .1, 0], [1.35, .39], [1.35, -.39]]) {
    pen.far.bar([-LONG / 2 - .1, y, z], [LONG / 2 + .1, y, z], .03, .03, 3, POLE);
    for (let i = 0; i < 13; i++) {
      const x = (i - 6) * .47 + .1;
      const c = tint(FISH, .85 + .3 * hash(n, i, y * 10));
      const low = y - (z ? .85 : .95);
      sheet(z < 0 ? pen.near : pen.far, [x - .07, low, z], [x + .07, low, z], [x + .035, y, z], [x - .035, y, z], c);
      if (z > 0) for (let j = 0; j < 3; j++) pen.near.bar([x - .1, low + .14 + j * .26, z + .02], [x + .1, low + .18 + j * .26, z + .02], .03, .012, 3, tint(c, 1.15));
    }
  }
}
