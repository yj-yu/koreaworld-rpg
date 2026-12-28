// The shapes of a surf beach: the rack of rental boards with its sign, a soft longboard, people who wait on their boards outside the break,
// and the waves as connected strips of the sea and foam that move with the swell. Each is bound to the bones of the mesh
// (../../rig.js); z of a bone looks ahead. Drawn from general knowledge, not from one shop: sizes and colours are ESTIMATES.
import { figure } from '../para/build.js';
import { BOARD, profile, SPAN } from './plan.js';
const WOOD = 0x8a6a48, WHITE = 0xf4f4ee, DARK = 0x2a3036, SKIN = 0xd9b08c, SUIT = 0x1d2126, FOAM = 0xf2f6f6;
const DECKS = [0x4aa3c7, 0xf2d24b, 0xe8552d, 0x7fc8a9, 0xf4f4ee];
const { sin, cos, PI, hypot } = Math, lin = hex => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255].map(c => c ** 2.2);

/** A soft longboard, rounded nose along +z, turned-up tips and a fin under the tail. */
export function board(T, b, deck = DECKS[0], L = BOARD.long, x = 0, y = 0, z = 0) {
  const h = L / 2;
  T.skin(b, [[x, y + .07, z - h, .025, .012, deck], [x, y + .052, z - h + .085, .17, .03, WHITE],
    [x, y + .04, z - h * .4, .27, .04, deck], [x, y + .04, z + h * .3, .28, .04],
    [x, y + .057, z + h - .32, .244, .04], [x, y + .095, z + h - .075, .147, .03, WHITE],
    [x, y + .11, z + h, .02, .01, 0xf37840]], 8, false);
  T.box(b, WHITE, x, y + .082, z - h * .05, .024, .004, L * .35).box(b, DARK, x, y - .07, z - h + .28, .012, .16, .18, { rx: -.5 });
}
/** the rack of the rental: boards standing on their tails in a wooden frame, and a sign */
export function rack(T, b) {
  for (const s of [-1, 1]) T.box(b, WOOD, s * 1.5, .75, 0, .09, 1.5, .09).box(b, WOOD, s * 1.5, .75, -.6, .09, 1.5, .09, { rx: .25 });
  T.box(b, WOOD, 0, 1.35, 0, 3.1, .07, .07).box(b, WOOD, 0, .25, .12, 3.1, .07, .07);
  for (let i = 0; i < 5; i++) { const x = -1.2 + i * .6, L = BOARD.long; T.skin(b, [[x, .02, .34, .02, .01, DECKS[i]], [x, .14, .32, .2, .035], [x, L * .3, .25, .27, .04], [x, L * .65, .17, .28, .04], [x, L - .3, .1, .19, .035], [x, L, .06, .02, .01]], 8); }
  T.box(b, WOOD, 2.2, .7, 0, .08, 1.4, .08).box(b, 0x2c6e8f, 2.2, 1.5, 0, 1.0, .7, .06).box(b, WHITE, 2.2, 1.5, .034, .86, .56, .01).box(b, 0xe8552d, 2.2, 1.6, .041, .6, .1, .004).box(b, 0x2c6e8f, 2.2, 1.42, .041, .7, .05, .004);
}
/** somebody in a wetsuit who sits astride a board and waits for a set; the origin is the water under the middle of the board */
const SIT = { hip: [0, .14, -.1], chest: [0, .58, -.04], neck: [0, .76, -.02], head: [0, .9, 0], face: [0, 0, 1], back: [0, 0, -1], toe: [0, -.85, .5],
  shoulder: [.19, .68, -.03], elbow: [.25, .43, .08], hand: [.17, .2, .3], knee: [.33, .04, .22], foot: [.36, -.36, .2] };
export function sitter(T, b, i) { board(T, b, DECKS[(i + 1) % DECKS.length], BOARD.long - .3 * (i % 2), 0, -.02, .1); figure(T, b, SIT, { suit: SUIT, legs: SUIT, helm: [0x17130f, 0x3a2a1c, 0x17130f][i % 3], pack: 0, goggles: false, boot: SKIN, glove: SKIN }); }

// Alongshore strips. Put each row at its own crest height instead of sinking a full-size breaker until its tip shows.
// A row is shared at the join so that a peeling wave has no vertical gaps, even at the edge of the foam.
const row = (T, b, rows) => {
  const pos = [], nor = [], col = [];
  for (let j = 1; j < rows.length; j++) for (let i = 1; i < rows[j].length; i++) {
    const a = rows[j - 1], c = rows[j];
    for (const [x, y, z, colour, slope] of [a[i - 1], a[i], c[i - 1], c[i - 1], a[i], c[i]]) {
      const m = hypot(1, slope); pos.push(x, y, z); nor.push(0, 1 / m, -slope / m); col.push(...colour);
    }
  }
  T.raw(b, pos, nor, col);
};
const slopeAt = z => (profile(-z - .1) - profile(-z + .1)) / .2;
const FACE = [[-9, 0x4b7d95], [-7, 0x517e92], [-5, 0x55899f], [-3, 0x558fa2], [-1.6, 0x64a3b5], [-.6, 0x79b9bc], [0, 0x8fcac9],
  [.5, 0x69b3b9], [1.1, 0x358a94], [1.6, 0x237989], [2.1, 0x287888], [2.6, 0x387789], [3, 0x467e91], [3.2, 0x4b7d95]];
export function crest(T, b) {
  row(T, b, [0, SPAN].map(x => FACE.map(([z, c]) => [x, profile(-z), z, lin(c), slopeAt(z)])));
}
export function foam(T, b, seed) {
  let n; const rnd = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
  const rows = [];
  for (let i = 0; i <= 5; i++) {
    n = ((seed * 5 + i) * 1103515245) >>> 0; // same row on either side of a join
    const x = SPAN * i / 5;
    rows.push([[-.2 - rnd() * .4, -.08, 0x8ab5bf], [.25 + rnd() * .28, .08 + .17 * rnd(), FOAM], [1 + .6 * rnd(), .12, 0xe4f0ee], [2 + rnd(), -.04, 0x96c3c3]]
      .map(([z, d, c]) => [x, profile(-z) + d, z, lin(c), slopeAt(z)]));
  }
  row(T, b, rows);
}
/** Bind the two edges to neighbouring rows and interpolate the white water between them. Once, before upload. */
export function bindWaves(geometry, first) {
  const { position, skinIndex, skinWeight } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const b = skinIndex.getX(i); if (b < first) continue;
    const k = position.getX(i) / SPAN; position.setX(i, 0);
    skinIndex.setY(i, b + 1); skinWeight.setX(i, 1 - k); skinWeight.setY(i, k);
  }
}

/** The entry of each rail into the water throws a thin wake, opening and breaking up at the tail. */
export function wake(T, b, side) {
  const white = lin(FOAM), pale = lin(0x7aaebb), rows = [], spray = [], normals = [], colours = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, width = sin(PI * t), d = .246 + t * t * .21, z = .42 - 2.03 * t;
    const high = (.12 + .045 * sin(i * 4.62)) * width - t * t * .1;
    rows.push([[side * (d - .095), -.09, z, pale, -.4], [side * d, high, z, white, .04],
      [side * (d + .17 * width + .07 * sin(i * 11)), -.08, z - .16, pale, .4]]);
    const x = side * (d + (.14 + .12 * sin(13 * i)) * width), y = high * (.85 + sin(5 * i + side)) + .043;
    spray.push(x, y, z, x + .014, y - .018, z - .036, x - .018, y + .018, z - .082);
    for (let j = 0; j < 3; j++) { normals.push(0, 1, 0); colours.push(...white); }
  }
  row(T, b, rows); T.raw(b, spray, normals, colours);
}
