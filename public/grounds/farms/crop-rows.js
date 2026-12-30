// One row of a crop inside a greenhouse, from u = a to b: strawberries on benches, vines on the ground, tall plants on strings, beds of leaves, trays of seedlings.
//   Benches of 0.9 m for strawberries stand on pipes with the fruit hanging over their edge. ESTIMATED: all sizes, how many leaves are drawn.
import { hash, mix, tint } from '../../nature/kit.js';
import { sheet } from '../../countryside/hill/frame.js';
import { LIFT } from '../drape.js';

const SOIL = [.4, .32, .24];
const FILM = [.16, .17, .17];     // black film against weeds
const BENCH = [.82, .83, .81];
const PIPE = [.6, .62, .62];
const TRAY = [.2, .22, .21];

/** A bank of constant section along the row: [[across, up] ...] */
const bank = (S, { a, b, v, floor }, L, colour) => sheet(S, [a, b].map(u => L.map(([w, y]) => [u, floor(u) + y, v + w])), colour);

const ROWS = {
  bench(S, row, crop, count) {
    const { a, b, v, floor, seed } = row;
    bank(S, row, [[-.16, .62], [-.17, .9], [.17, .9], [.16, .62]], BENCH);
    for (let k = 0; k < 3; k++) {
      const u = a + (k + .5) / 3 * (b - a);
      for (const e of [-.13, .13]) S.bar([u, floor(u) - .02, v + e], [u, floor(u) + .64, v + e], .017, .017, 3, PIPE);
    }
    for (let i = 0; i < count; i++) {
      const [p, q] = [hash(seed, i, 422), hash(seed, i, 423)];
      const u = a + (i + .5) / count * (b - a);
      const side = i % 2 ? 1 : -1;
      const h = (.1 + crop.high) * (.45 + .55 * crop.grown);
      S.blade(u, floor(u) + .89, v + side * .06, h, .26, p * 6.3, .2, tint(crop.leaf, .8 + .5 * q));
      if (crop.ripe && i % 2) S.bar([u, floor(u) + .74, v + side * .21], [u, floor(u) + .8, v + side * .2], .004, .026, 4, crop.fruit, 1); // it hangs over the edge
    }
  },
  vine(S, row, crop, count) {
    const { a, b, v, floor, seed } = row;
    bank(S, row, [[-.6, LIFT - .04], [-.42, .16], [.42, .16], [.6, LIFT - .04]], FILM);
    for (let i = 0; i < count; i++) {
      const [p, q] = [hash(seed, i, 424), hash(seed, i, 425)];
      const u = a + (i + .5) / count * (b - a);
      const w = (p - .5) * 1.3 * crop.grown;
      S.blade(u, floor(u) + .12, v + w, crop.high * (.4 + .6 * crop.grown), .5 * (.4 + .6 * crop.grown), q * 6.3, .22, tint(crop.leaf, .75 + .5 * q));
      if (crop.ripe && i % 5 === 0) S.rock(u, floor(u) + .14, v + w * .8, .1, .07, .07, crop.fruit, { sides: 5, rows: 1, rough: 0, sunk: .1, smooth: true });
    }
  },
  wall(S, row, crop, count) {
    const { a, b, v, floor, seed } = row;
    bank(S, row, [[-.35, LIFT - .04], [-.25, .18], [.25, .18], [.35, LIFT - .04]], FILM);
    const high = crop.high * (.25 + .75 * crop.grown);
    for (let i = 0; i < count; i++) {
      const [p, q] = [hash(seed, i, 426), hash(seed, i, 427)];
      const u = a + (i + .5) / count * (b - a);
      const y = .15 + (high - .3) * ((i * .618) % 1);
      S.blade(u, floor(u) + y, v + (p - .5) * .3, .42, .5, p * 6.3, .16 * (q > .5 ? 1 : -1), tint(crop.leaf, .7 + .5 * q));
      if (crop.ripe && i % 4 === 0) S.bar([u, floor(u) + y * .7 + .2, v + (p - .5) * .4], [u, floor(u) + y * .7 + .3, v + (p - .5) * .4], .045, .035, 4, crop.fruit, 2);
    }
    for (let k = 0; k < 4; k++) { // strings and the stems on them
      const u = a + (k + .5) / 4 * (b - a);
      S.bar([u, floor(u) + .1, v], [u, floor(u) + high, v], .02, .012, 3, tint(crop.leaf, .8));
    }
  },
  bed(S, row, crop, count) {
    const { a, b, v, floor, seed } = row;
    bank(S, row, [[-.62, LIFT - .04], [-.5, .15], [.5, .15], [.62, LIFT - .04]], tint(SOIL, 1 - .1 * row.draw));
    const high = crop.high * (.25 + .75 * crop.grown);
    for (let i = 0; i < count; i++) {
      const [p, q] = [hash(seed, i, 428), hash(seed, i, 429)];
      const u = a + (i + .5) / count * (b - a);
      const red = crop.form === 'bed' && crop.fruit && crop.ripe && i % 3 === 0;
      S.blade(u, floor(u) + .12, v + ((i % 4) - 1.5) * .28, high * (.8 + .4 * p), .34, q * 6.3, .1, red ? mix(crop.leaf, crop.fruit, .75) : tint(crop.leaf, .8 + .45 * q));
    }
  },
  tray(S, row, crop, count) {
    const { a, b, floor, v, seed } = row;
    bank(S, row, [[-.6, .5], [-.6, .56], [.6, .56], [.6, .5]], TRAY);
    for (let k = 0; k < 2; k++) for (const e of [-.5, .5]) S.bar([a + (k + .5) / 2 * (b - a), floor(a), v + e], [a + (k + .5) / 2 * (b - a), floor(a) + .54, v + e], .02, .02, 3, PIPE);
    if (crop.grown < .08) return;
    for (let i = 0; i < count; i++) S.blade(a + (i + .5) / count * (b - a), floor(a) + .55, v + (i % 5 - 2) * .22, .05 + crop.high * crop.grown, .16, hash(seed, i, 431) * 6.3, .02, tint(crop.leaf, .85 + .35 * hash(seed, i, 432)));
  },
};
const COUNT = { bench: 18, vine: 16, wall: 21, bed: 21, tray: 20 };

/** row: { a, b, v, floor(u), seed, draw, share: less of it where there are many rows } */
export const drawRow = (S, crop, row) => ROWS[crop.form](S, row, crop, Math.max(4, Math.round(COUNT[crop.form] * row.share)));
