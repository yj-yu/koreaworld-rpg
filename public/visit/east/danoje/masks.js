// Who plays in the Gwanno mask play and the band, as shapes on six bones each. Dress after the committee's description, faces drawn by eye.
import { player, PLAYER, HEAD, ARM_L, ARM_R } from '../people.js';

const { sin, cos, PI } = Math, BLACK = 0x17130f, WHITE = 0xf0ece0, SKIN = 0xc99474, GRASS = [0x2f4a30, 0x4a5a2c, 0x5b4a2e];
export const CAST = ['jang1', 'jang2', 'yangban', 'gaksi', 'sisi1', 'sisi2', 'gong', 'drum', 'jing'], WHO = Object.fromEntries(CAST.map((k, i) => [k, i]));
/** a sack over head and body, pushed out by a hoop at the belly, sea grass and rags on it */
function sack(T, b) {
  player(T, b, { robe: 0x76858f, legs: 0x76858f, hem: .3, sleeves: 0x76858f }); T.skin(b, [[0, .3, 0, .42, .42, 0x76858f], [0, .82, .03, .62, .6], [0, 1.0, .03, .6, .56], [0, 1.36, 0, .27, .22], [0, 1.5, 0, .16, .15]], 11, false);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = i % 2 ? .62 : .48, y = i % 2 ? .78 : 1.12; T.box(b, i % 7 === 3 ? 0xb8343a : GRASS[i % 3], sin(a) * r, y - .12, .03 + cos(a) * r, .05, .34, .02, { ry: a, rx: -.15 }); }
  T.skin(b + HEAD, [[0, -.06, 0, .16, .15, 0x76858f], [0, .14, .01, .17, .17], [0, .3, 0, .13, .13], [0, .46, -.02, .03, .03]], 8); for (const s of [-1, 1]) T.box(b + HEAD, BLACK, s * .06, .16, .165, .035, .035, .02); T.box(b + HEAD, 0x9c2a22, 0, .05, .165, .07, .02, .02).skin(b + HEAD, [[0, .4, 0, .05, .05, GRASS[0]], [.06, .62, 0, .02, .02]], 4);
}
function face(T, b, c, { brow = 0, eye = .02, lip = 0x9c2a22, wide = 1 } = {}) {
  T.skin(b, [[0, -.05, .01, .05, .05, SKIN], [0, -.01, .04, .05 * wide, .05, c], [0, .1, .045, .1 * wide, .08], [0, .2, .04, .1 * wide, .08], [0, .29, .02, .05, .05]], 9).box(b, c, 0, .12, .13, .03, .07, .04).box(b, lip, 0, .04, .115, .055 * wide, .018, .014);
  for (const s of [-1, 1]) { T.box(b, BLACK, s * .042 * wide, .165, .118, .034, eye, .012); if (brow) T.box(b, brow, s * .045 * wide, .205, .115, .06, .02, .014, { rz: s * -.35 }); }
}
export function dress(T, b, who) {
  const h = b + HEAD; if (who.startsWith('jang')) return sack(T, b);
  if (who === 'yangban') { // blue robe, tall pointed hat, a beard down to the belt, a long pipe
    player(T, b, { robe: 0x3f6f9a, sash: 0x7a2f3a, hem: .26, belly: .03 }); face(T, h, 0xd9b894, { brow: BLACK, eye: .014 }); T.skin(h, [[0, .22, 0, .16, .16, BLACK], [0, .24, 0, .12, .12], [0, .6, -.02, .015, .015]], 9).skin(h, [[0, .03, .1, .06, .03, 0x2a2622], [0, -.3, .16, .05, .02], [0, -.58, .18, .012, .01]], 6);
    return T.skin(b + ARM_R, [[0, -.6, .1, .01, .01, 0x7a5535], [0, -.42, .62, .01, .01]], 4, false).box(b + ARM_R, 0xb98a2a, 0, -.4, .64, .03, .05, .03);
  }
  if (who === 'gaksi') { player(T, b, { robe: 0xe5c54a, skirt: 0xe07a9a, sleeves: WHITE }); face(T, h, 0xf0e2d0, { eye: .014 }); for (const s of [-1, 1]) T.box(h, 0xd8434a, s * .07, .1, .11, .028, .028, .01); return T.skin(h, [[0, .08, -.03, .1, .09, BLACK], [0, .24, -.02, .115, .11], [0, .32, -.02, .05, .06]], 8).skin(h, [[0, .1, -.12, .05, .05, BLACK], [0, .02, -.14, .055, .05]], 6).box(h, 0xc9a03a, 0, .05, -.14, .2, .016, .016); }
  if (who.startsWith('sisi')) { const c = who === 'sisi1' ? 0x3a2a26 : 0x8a2a22; player(T, b, { robe: 0x2c3038, sash: 0xc2502a, hem: .74 }); face(T, h, c, { brow: 0xd8b13a, eye: .04, wide: 1.25, lip: 0xe0452f }); for (const s of [-1, 1]) T.box(h, WHITE, s * .03, .025, .125, .014, .035, .012); for (let i = 0; i < 9; i++) T.box(h, i % 2 ? 0x5a2a1a : BLACK, (i - 4) * .032, .32, .0, .024, .2, .03, { rz: -(i - 4) * .14 }); return T.skin(b + ARM_R, [[0, -.6, -.15, .018, .018, 0xc2502a], [0, -.6, .55, .018, .018]], 5, false); }
  player(T, b, { robe: WHITE, sash: 0x2458a8, hem: .8, vest: 0xc2262c }); T.skin(h, [[0, -.02, 0, .055, .055, SKIN], [0, .08, .015, .066, .08], [0, .18, .01, .08, .095], [0, .27, 0, .06, .075, BLACK]], 7).skin(h, [[0, .2, 0, .087, .1, WHITE], [0, .24, 0, .085, .098], [0, .5, -.02, .01, .01]], 8);
  if (who === 'drum') T.skin(b, [[-.31, .74, .36, .18, .18, 0x9a3a22], [0, .74, .36, .08, .08], [.31, .74, .36, .18, .18]], 9); else T.skin(b, [[.2, .95, .34, .16, .16, 0xb98a2a], [.24, .95, .38, .16, .16]], 10);
}
/** a wrestler: bare chest, short trousers, the cloth round waist and thigh in red or blue */
export function wrestler(T, b, cloth) {
  T.skin(b, [[0, .8, 0, .2, .17, 0xf0ece2], [0, 1.0, .02, .2, .18, SKIN], [0, 1.2, 0, .22, .15], [0, 1.4, -.01, .2, .11], [0, 1.48, 0, .07, .07]], 9).skin(b, [[0, .92, .01, .22, .19, cloth], [0, 1.0, .01, .22, .19]], 9, false); T.skin(b + HEAD, [[0, -.03, 0, .06, .06, SKIN], [0, .09, .015, .07, .085], [0, .19, .01, .082, .095], [0, .27, 0, .06, .075, BLACK], [0, .3, 0, .01]], 7);
  for (const a of [ARM_L, ARM_R]) T.skin(b + a, [[0, .02, 0, .06, .06, SKIN], [0, -.3, .02, .055, .055], [0, -.6, .06, .035, .035]], 6); for (const l of [4, 5]) T.skin(b + l, [[0, .02, 0, .11, .12, 0xf0ece2], [0, -.35, 0, .1, .11], [0, -.36, 0, .07, .075, SKIN], [0, -.76, 0, .045, .05]], 6).box(b + l, SKIN, 0, -.8, .05, .08, .06, .23);
}
