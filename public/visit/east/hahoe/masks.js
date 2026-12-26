// The masks of Hahoe as small heads, and the dress of who wears them. Form and colour after descriptions of the originals (National Treasure 121):
// ten kinds, eleven pieces. The faces are simplified by eye.
import { player, HEAD, PLAYER, ARM_R } from '../people.js';

const BLACK = 0x17130f, DEEP = 0x3a1c12, WHITE = 0xf0ece0, LIP = 0x9c2a22;
// [colour, brow, eyes (slit bent up 1 to laugh, 0 straight, -1 stern), nose length, chin (0: none), hair]
const FACE = {
  gaksi: { c: 0xe8dcc8, eye: .3, nose: .8, chin: 1, lip: 1, dots: 1, hair: 'braids' }, yangban: { c: 0x9a5a34, eye: 1, nose: 1.15, chin: 1, brow: 1, hair: 'hat' }, seonbi: { c: 0x8f5236, eye: -1, nose: 1.2, chin: 1, brow: 1.4, cheek: 1, hair: 'horsehair' },
  jung: { c: 0xa8573a, eye: 1, nose: 1.1, chin: 1, brow: .7, bump: 1, hair: 'cowl' }, choraengi: { c: 0x8a4a30, eye: -.4, nose: .75, chin: .8, brow: 1, crooked: 1, hair: 'band' }, imae: { c: 0x9c6240, eye: 1.3, nose: 1, chin: 0, brow: .8, hair: 'band' },
  bune: { c: 0xead9c4, eye: .7, nose: .85, chin: .9, lip: .8, dots: 1, hair: 'bun' }, baekjeong: { c: 0x7e3f28, eye: .9, nose: 1.1, chin: 1, brow: 1.5, scar: 1, hair: 'loose' }, halmi: { c: 0x5a4334, eye: .5, nose: .8, chin: .7, spots: 1, hair: 'towel' },
};
function mask(T, b, f) {
  T.skin(b, [[0, -.02, -.01, .055, .055, 0xc99474], [0, .1, -.02, .075, .08, BLACK], [0, .24, -.02, .095, .1, BLACK], [0, .31, -.01, .05, .055, BLACK]], 7);
  // the shield of the face, a little larger than the head
  T.skin(b, [[0, f.chin ? -.05 : .045, .05, .035 + .02 * f.chin, .035, f.c], [0, .03, .055, .088, .062, f.c], [0, .13, .05, .115, .075, f.c], [0, .23, .045, .108, .068, f.c], [0, .3, .03, .06, .05, f.c]], 9);
  T.box(b, f.c, 0, .135, .13, .034, .075 * f.nose, .045, { rx: -.12 });
  for (const s of [-1, 1]) {
    for (const [u, v] of [[-.02, 0], [0, 1], [.02, 0]]) T.box(b, BLACK, s * .046 + u, .178 + v * .008 * f.eye + s * (f.crooked || 0) * .008, .118 - Math.abs(u) * .4, .022, .011, .012, { rz: -Math.sign(u) * .5 * f.eye }); T.box(b, f.c, s * .05, .118, .108, .05, .035, .03, { rz: s * .4 });
    if (f.brow) T.box(b, DEEP, s * .046, .208, .116, .062, .014 * f.brow, .014, { rz: s * (f.eye < 0 ? -.35 : .3) }); if (f.cheek) T.box(b, DEEP, s * .076, .09, .1, .012, .06, .02);
    if (f.dots) T.box(b, LIP, s * .066, .105, .108, .02, .02, .01);
  }
  T.box(b, f.lip ? LIP : BLACK, (f.crooked || 0) * .014, .056, .112, .06, .016, .014, { rz: (f.crooked || 0) * .4 }); if (f.chin && !f.lip) T.box(b, f.c, 0, .02, .1, .07, .022, .035);
  if (f.lip) T.box(b, LIP, 0, .235, .112, .018, .018, .01); if (f.bump) T.box(b, DEEP, 0, .245, .105, .028, .028, .02); if (f.scar) T.box(b, DEEP, .03, .232, .108, .06, .008, .01, { rz: .5 });
  if (f.spots) for (let i = 0; i < 12; i++) T.box(b, i % 3 ? 0xc9a27a : LIP, Math.sin(i * 2.4) * .07, .05 + i * .017, .115 - Math.abs(Math.sin(i * 2.4)) * .025, .012, .012, .01);
  HAIR[f.hair](T, b);
}
const HAIR = {
  braids(T, b) { for (const s of [-1, 1]) T.skin(b, [[s * .06, .33, .02, .05, .05, BLACK], [s * .13, .28, .03, .045, .045, BLACK], [s * .145, .12, .04, .035, .035, BLACK], [s * .13, .0, .05, .02, .02, BLACK]], 6, false); T.box(b, BLACK, 0, .33, .02, .2, .06, .1).box(b, LIP, 0, .37, .03, .05, .03, .05); },
  hat(T, b) { T.skin(b, [[0, .29, 0, .24, .24, BLACK], [0, .305, 0, .1, .1, BLACK], [0, .43, 0, .085, .085, BLACK], [0, .435, 0, .01, .01, BLACK]], 12); },
  horsehair(T, b) { for (const s of [-1, 1]) T.box(b, 0x2a2420, s * .06, .37, 0, .02, .2, .2, { rz: s * .32 }); T.box(b, 0x2a2420, 0, .3, 0, .22, .06, .22); },
  cowl(T, b) { T.skin(b, [[0, .02, -.05, .12, .1, 0xcfc8b6], [0, .22, -.03, .13, .13, 0xcfc8b6], [0, .36, -.03, .07, .08, 0xcfc8b6], [0, .47, -.05, .01, .01, 0xcfc8b6]], 7); },
  band(T, b) { T.skin(b, [[0, .245, .01, .118, .112, WHITE], [0, .285, .01, .112, .106, WHITE]], 9).skin(b, [[0, .34, -.03, .04, .04, BLACK], [0, .39, -.03, .025, .025, BLACK]], 6); },
  bun(T, b) { T.skin(b, [[0, .31, -.02, .09, .08, BLACK], [0, .36, -.02, .11, .09, BLACK], [0, .41, -.02, .05, .05, BLACK]], 7).box(b, 0xc9a03a, 0, .35, -.12, .26, .016, .016); },
  loose(T, b) { T.skin(b, [[0, .3, -.03, .1, .09, BLACK], [0, .1, -.1, .11, .05, BLACK], [0, -.03, -.1, .06, .03, BLACK]], 7); },
  towel(T, b) { T.skin(b, [[0, .23, -.02, .122, .12, WHITE], [0, .33, -.02, .08, .09, WHITE], [0, .36, -.02, .01, .01, WHITE]], 8).box(b, WHITE, 0, .16, -.13, .12, .18, .02); },
};

export const CAST = ['gaksi', 'juji', 'juji2', 'baekjeong', 'halmi', 'bune', 'jung', 'yangban', 'choraengi', 'seonbi', 'imae', 'bearer', 'gong', 'drum', 'jing'];
export const WHO = Object.fromEntries(CAST.map((k, i) => [k, i]));
const DRESS = {
  gaksi: { robe: 0x2f6f4a, skirt: 0xb8343a, sleeves: WHITE }, baekjeong: { robe: 0xd8d2c0, sash: 0x3a3a3a, hem: .74 }, halmi: { robe: 0xcfc8b4, skirt: 0xa39a84 }, bune: { robe: 0xe5c54a, skirt: 0xc03a56, sleeves: WHITE }, jung: { robe: 0x9a9c98, sash: 0x6a2a2a, hem: .3 },
  yangban: { robe: 0xf0eee6, sash: 0x7a2f3a, hem: .28, belly: .05 }, choraengi: { robe: 0x6f86a0, sash: 0xb8343a, hem: .82 }, seonbi: { robe: 0xcfd8dc, sash: 0x22303f, hem: .28 }, imae: { robe: 0xe2dccb, sash: 0x4a6a8a, hem: .8 }, bearer: { robe: WHITE, sash: 0x2458a8, hem: .8 },
  gong: { robe: WHITE, sash: 0xc2262c, hem: .8, vest: 0x22303f }, drum: { robe: WHITE, sash: 0x2458a8, hem: .8, vest: 0x22303f }, jing: { robe: WHITE, sash: 0xd9a21f, hem: .8, vest: 0x22303f },
};
/** the beast: a man in a sack of cloth with a board of a head, feathers and a beak that he opens with his hands */
function juji(T, b, c, spot) {
  player(T, b, { robe: 0x6a4a2c, legs: 0x6a4a2c, hem: .4, sleeves: 0x6a4a2c }); const h = b + HEAD; T.skin(h, [[0, -.1, 0, .16, .15, 0x6a4a2c], [0, .15, .02, .17, .16, 0x6a4a2c], [0, .34, .04, .1, .1, 0x6a4a2c]], 8);
  T.box(h, c, 0, .34, .2, .22, .42, .05, { rx: -.2 }).box(h, c, 0, .2, .42, .16, .06, .38).box(h, c, 0, .1, .4, .14, .05, .32, { rx: .16 }).box(h, LIP, 0, .15, .4, .1, .03, .28); for (const s of [-1, 1]) T.box(h, 0xf3ead2, s * .06, .4, .235, .05, .05, .02).box(h, BLACK, s * .06, .4, .25, .02, .025, .01);
  for (let i = 0; i < 7; i++) T.box(h, i & 1 ? spot : 0x2c2a28, (i - 3) * .045, .62 - Math.abs(i - 3) * .02, .14, .03, .26, .012, { rz: -(i - 3) * .16 });
}
/** all shapes of one of the cast at bone b */
export function dress(T, b, who) {
  if (who === 'juji' || who === 'juji2') return juji(T, b, who === 'juji' ? 0x9a3f22 : 0x3f6a4a, who === 'juji' ? 0xd8b13a : 0xc2502a);
  player(T, b, DRESS[who]); if (FACE[who]) mask(T, b + HEAD, FACE[who]); else { T.skin(b + HEAD, [[0, -.02, 0, .055, .055, 0xc99474], [0, .08, .015, .066, .08, 0xc99474], [0, .18, .01, .08, .095, 0xc99474], [0, .27, 0, .06, .075, BLACK]], 7).skin(b + HEAD, [[0, .2, 0, .087, .1, WHITE], [0, .24, 0, .085, .098, WHITE], [0, .5, -.02, .01, .01, WHITE]], 8); }
  const hand = b + ARM_R;
  if (who === 'baekjeong') T.skin(hand, [[0, -.6, -.2, .016, .016, 0x7a5535], [0, -.6, .42, .016, .016, 0x7a5535]], 5, false).box(hand, 0x8f969b, 0, -.66, .38, .02, .2, .1);
  if (who === 'halmi') T.skin(hand, [[0, -.63, .14, .02, .02, 0xc79a4a], [0, -.6, .14, .1, .1, 0xc79a4a], [0, -.55, .14, .115, .115, 0xb98a3a]], 8);
  if (who === 'yangban' || who === 'seonbi') for (let i = 0; i < 5; i++) T.box(hand, WHITE, (i - 2) * .05, -.74 + Math.abs(i - 2) * .02, .12, .045, .24, .006, { rz: -(i - 2) * .22 });
  if (who === 'gong') T.skin(hand, [[-.2, -.5, .3, .012, .012, 0x7a5535], [-.05, -.58, .1, .012, .012, 0x7a5535]], 4, false).skin(b, [[.2, 1.04, .33, .1, .1, 0xc9992f], [.23, 1.05, .36, .1, .1, 0xc9992f]], 9, false);
  if (who === 'drum') { T.skin(b, [[-.33, .74, .36, .17, .17, WHITE], [-.31, .74, .36, .18, .18, 0x9a3a22], [0, .74, .36, .08, .08, 0x9a3a22], [.31, .74, .36, .18, .18, 0x9a3a22], [.33, .74, .36, .17, .17, WHITE]], 9, false); }
  if (who === 'jing') T.skin(hand, [[-.16, -.5, .3, .014, .014, 0x7a5535], [-.05, -.58, .1, .014, .014, 0x7a5535]], 4, false).skin(b, [[.2, .92, .34, .2, .2, 0xb98a2a], [.25, .92, .39, .2, .2, 0xb98a2a]], 10, false);
}
