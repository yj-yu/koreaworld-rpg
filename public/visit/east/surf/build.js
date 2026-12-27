// The shapes of a surf beach: the rack of rental boards with its sign, a soft longboard, people who wait on their boards outside the break,
// and the waves as short pieces of crest that the module moves, sinks and swaps for foam. Each is bound to one bone of the mesh
// (../../rig.js); z of a bone looks ahead. Drawn from general knowledge, not from one shop: sizes and colours are ESTIMATES.
import { figure } from '../para/build.js';
import { BOARD } from './plan.js';
const WOOD = 0x8a6a48, WHITE = 0xf4f4ee, DARK = 0x2a3036, SKIN = 0xd9b08c, SUIT = 0x1d2126, FOAM = 0xf2f6f6;
const DECKS = [0x4aa3c7, 0xf2d24b, 0xe8552d, 0x7fc8a9, 0xf4f4ee];
const { sin, cos, PI, hypot } = Math, lin = hex => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255].map(c => c ** 2.2);

/** a soft longboard lying on the origin, nose along +z, with its fin */
export function board(T, b, deck = DECKS[0], L = BOARD.long, x = 0, y = 0, z = 0) {
  const h = L / 2; T.skin(b, [[x, y + .05, z - h, .02, .01, deck], [x, y + .04, z - h + .12, .2, .035, deck], [x, y + .04, z - h * .4, .27, .04, deck], [x, y + .04, z + h * .3, .28, .04, deck], [x, y + .05, z + h - .3, .19, .035, deck], [x, y + .08, z + h, .02, .01, deck]], 8, false);
  T.box(b, WHITE, x, y + .082, z, .03, .004, L * .86).box(b, DARK, x, y - .07, z - h + .28, .012, .16, .18, { rx: -.5 });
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

/** how high the built piece of crest is: the module sinks it until as much shows as the wave is high */
export const CREST = 2.6;
/** One piece of an unbroken crest, `long` metres along x, travelling along +z: a long back, a steeper face, the sea's colours. */
export function crest(T, b, long, back = 0x7896ad, face = 0x4d7888, lip = 0x9fc0cc) {
  const P = [[-10, -.1, back], [-5.5, .42, back], [-1.8, .9, back], [0, 1, lip], [1.3, .78, face], [2.6, .32, face], [3.6, -.1, back]].map(([z, y, c]) => [z, y * CREST, lin(c)]), h = long / 2 + .05, pos = [], nor = [], col = [];
  const n = P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], dz = c[0] - a[0], dy = c[1] - a[1], L = hypot(dz, dy); return [0, dz / L, -dy / L]; });
  const v = (i, x) => { pos.push(x, P[i][1], P[i][0]); nor.push(...n[i]); col.push(...P[i][2]); };
  for (let i = 0; i + 1 < P.length; i++) { v(i, -h); v(i + 1, -h); v(i + 1, h); v(i, -h); v(i + 1, h); v(i, h); }
  // the ends are closed: the piece beside it is a little lower or already foam
  for (const x of [-h, h]) for (let i = 1; i + 2 < P.length; i++) for (const k of [0, i, i + 1]) { pos.push(x, P[k][1], P[k][0]); nor.push(x < 0 ? -1 : 1, 0, 0); col.push(...P[k][2]); }
  T.raw(b, pos, nor, col);
}
/** One piece of broken wave: a lumpy roll of white water that tumbles before the crest. seed: so that no two pieces look alike */
export function foam(T, b, long, seed) {
  let n = seed * 2654435761 % 4294967296; const rnd = () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; }, h = long / 2, rings = [[-h - .4, -.2, .6, .05, .05, FOAM]];
  for (let i = 0; i <= 3; i++) rings.push([-h + long * i / 3, -.14 + .2 * rnd(), .3 + 1.1 * rnd(), .34 + .3 * rnd(), 1.3 + .9 * rnd(), FOAM]);
  rings.push([h + .4, -.2, .6, .05, .05, FOAM]); T.skin(b, rings, 6, false);
}
