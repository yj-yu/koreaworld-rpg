// Before the office: the map of the town, the electronic board for notices, and the parcel lockers.
// ESTIMATED: all sizes and colours, after what the counties usually put up: a map of 1.9 by 1.25 m between two posts, a board of light diodes of 1.7 by .8 m on one
//   pole over head height, a row of lockers 1.7 m wide under a small roof. The map is a picture of a river, a main road and fields, not of the town.
import { hash, tint } from '../../nature/kit.js';
import { DARK, LAYER, STEEL, WHITE, board, face, field, post } from './forms.js';

const FRAME = [[.2, .34, .42], [.36, .27, .2], [.24, .4, .3]];

/** Strip across the map through points [x, y], w metres high */
function strip(S, pts, w, z, col) {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    face(S, [[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1] + w, z], [a[0], a[1] + w, z]], col, [0, 0, 1]);
  }
}

export function mapBoard(h, { town, county }) {
  const { far, near, seed } = h;
  const col = FRAME[seed % 3];
  const q = k => hash(seed, k, 41);
  for (const e of [-1, 1]) {
    post(far, e * .92, 0, 2.2, .06, h.drop, col);
    h.solid(e * .92, 0, .1, 2.2);
  }
  board(far, 0, .8, 0, 1.76, 1.2, .08, col);
  // small roof against the sun
  for (const e of [-1, 1]) face(far, [[-1.05, 2.12, e * .3], [1.05, 2.12, e * .3], [1.05, 2.3, 0], [-1.05, 2.3, 0]], tint(col, .8), [0, 1, e]);
  face(near, [[-1.05, 2.12, -.3], [1.05, 2.12, -.3], [1.05, 2.12, .3], [-1.05, 2.12, .3]], tint(col, .5), [0, -1, 0]);
  const z = .04 + LAYER;
  field(near, 0, .86, z, 1.64, .84, [.8, .86, .68]);
  const y = 1 + .3 * q(1);
  // hills along the top, a river, the main road, blocks of the centre
  for (let i = 0; i < 4; i++) {
    const x = -.6 + i * .4;
    face(near, [[x - .2, 1.5, z + LAYER], [x + .2, 1.5, z + LAYER], [x + .06 * q(i), 1.58 + .1 * q(i + 4), z + LAYER]], [.45, .62, .38], [0, 0, 1]);
  }
  strip(near, [[-.82, y], [-.3, y + .12 * q(2)], [.25, y - .08 * q(3)], [.82, y + .1]], .06, z + LAYER, [.42, .62, .82]);
  strip(near, [[-.82, 1.38], [0, 1.3], [.82, 1.42]], .035, z + LAYER, [.92, .72, .3]);
  for (let i = 0; i < 5; i++) field(near, -.3 + (i % 3) * .2, 1.19 + (i > 2 ? .26 : 0) - .03 * q(i + 9), z + LAYER, .1, .07, [.86, .5, .4]);
  h.text(town + ' 안내도', 0, .04 + LAYER, .62, 1.76, .17, WHITE);
  h.text(county, .6, z + LAYER * 2, .2, .9, .09, [.2, .28, .22]);
}

/** The words glow by the field behind them: letters themselves have no light of their own */
export function led(h, { town, text, col }) {
  const { far, near } = h;
  post(far, 0, 0, 2.5, .08, h.drop, STEEL, 6);
  board(far, 0, 2.5, 0, 1.9, 1, .16, DARK);
  near.box(0, 0, 0, .34, .06, .34, tint(STEEL, .8));
  near.box(0, 1, .12, .3, .45, .16, [.72, .73, .72], { bottom: true }); // switch box
  const z = .08 + LAYER;
  far.mark(0, .55);
  field(far, 0, 2.6, z, 1.72, .46, col);
  field(far, 0, 3.1, z, 1.72, .3, tint(col, .55));
  far.mark();
  h.text(text, 0, z + LAYER, .8, 2.72, .2, [.06, .06, .07]);
  h.text(town, 0, z + LAYER, .5, 3.16, .18, WHITE);
  // a small siren for the civil defence on top
  near.bar([0, 3.5, 0], [0, 3.62, 0], .05, .05, 6, STEEL).bar([0, 3.62, 0], [0, 3.74, 0], .13, .11, 6, [.8, .3, .16], 2);
  h.solid(0, 0, .14, 3.5);
}

export function lockers(h) {
  const { far, near, seed } = h;
  const col = [[.24, .4, .6], [.3, .5, .42], [.86, .62, .2]][seed % 3];
  far.box(0, -h.drop - .1, 0, 1.76, h.drop + .2, .6, [.62, .61, .58]);
  far.box(0, .1, 0, 1.7, 1.75, .5, [.84, .85, .84]);
  far.box(0, 2.02, .12, 1.9, .07, .95, tint(col, .8), { bottom: true });
  for (const e of [-1, 1]) near.bar([e * .8, 1.85, -.1], [e * .8, 2.02, -.1], .03, .03, 4, STEEL);
  const z = .25 + LAYER;
  // two sizes of doors to both sides of the screen
  for (const x of [-.66, -.3, .3, .66]) {
    const rows = Math.abs(x) > .5 ? 5 : 3;
    const step = 1.55 / rows;
    for (let i = 0; i < rows; i++) field(near, x, .2 + i * step, z, .32, step - .045, i % 2 ? col : tint(col, 1.18));
  }
  field(near, 0, .2, z, .2, .85, tint(col, .7));
  near.mark(0, .5);
  field(near, 0, 1.2, z, .2, .28, [.55, .75, .85]);
  near.mark();
  h.text('무인택배함', 0, .12 + .475 + LAYER, .45, 1.99, .11, WHITE);
  for (const x of [-.6, 0, .6]) h.solid(x, 0, .32, 1.9);
}
