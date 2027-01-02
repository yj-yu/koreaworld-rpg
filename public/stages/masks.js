// Masks of the stages near Seoul and of Hwanghae, simplified by eye from descriptions: the men of Eunyul have faces with ridges and three or four knobs, red for
//   servant and monks, white for noble, old man and young woman (Encyclopedia of Korean Culture E0042860); the old monk of the sandae plays is dark.
//   The masks of Hahoe are other pieces: visit/east/hahoe/masks.js.
const BLACK = 0x17130f, WHITE = 0xf3efe4, GOLD = 0xd6a63a, LIP = 0x9c2a22;
export const MASKS = {
  white: { c: WHITE, brow: BLACK, lip: LIP },
  red: { c: 0xa8322a, brow: GOLD, knobs: 4, mouth: 1 },
  servant: { c: 0x9a2a24, brow: BLACK, knobs: 3, mouth: 1, big: 1.12 },
  black: { c: 0x2a2523, brow: WHITE, knobs: 4, mouth: 1 },
  lady: { c: WHITE, brow: BLACK, lip: LIP, dots: 1, hair: 1 },
  noble: { c: 0xf0e8d8, brow: BLACK, knobs: 3, beard: 0x3a3632, mouth: 1 },
  old: { c: 0xe9dfca, brow: WHITE, knobs: 3, beard: 0xe6e2d8 },
  crone: { c: 0x4a4038, brow: WHITE, spots: 1, mouth: 1 },
};
/** m: one of MASKS, on the head h of figure.js */
export function mask(T, h, { c, brow, knobs = 0, mouth, lip, dots, beard, spots, hair, big = 1 }) {
  // the cloth behind the mask covers hair and neck
  T.skin(h, [[0, -.05, -.02, .062, .06, BLACK], [0, .08, -.035, .085, .075], [0, .2, -.03, .092, .09], [0, .29, -.015, .04, .045]], 8);
  T.skin(h, [[0, -.045, .045, .05 * big, .04, c], [0, .03, .06, .088 * big, .062], [0, .12, .058, .108 * big, .072], [0, .21, .05, .1 * big, .066], [0, .275, .035, .055 * big, .045]], 10);
  T.box(h, c, 0, .12, .135, .034, .08 * big, .045, { rx: -.15 });
  for (const s of [-1, 1]) {
    T.box(h, WHITE, s * .044, .157, .121, .04, .022, .012).box(h, BLACK, s * .044, .157, .128, .017, .017, .01);
    T.box(h, brow, s * .047, .196, .12, .062, .017, .016, { rz: s * (knobs ? .32 : -.12) });
    if (dots) T.box(h, LIP, s * .066, .09, .115, .02, .02, .01);
    if (knobs) T.skin(h, [[s * .07, .085, .1, .022, .022, c], [s * .074, .09, .13, .006, .006, GOLD]], 6, false);
  }
  if (knobs > 2) T.skin(h, [[0, .235, .09, .026, .026, c], [0, .242, .125, .007, .007, GOLD]], 6, false);
  if (knobs > 3) T.skin(h, [[0, .0, .1, .022, .022, c], [0, -.002, .125, .006, .006, GOLD]], 6, false);
  T.box(h, lip || BLACK, 0, .055, .123, mouth ? .07 : .034, mouth ? .024 : .014, .014);
  if (mouth) T.box(h, WHITE, 0, .06, .128, .05, .008, .01);
  if (beard) T.skin(h, [[0, .02, .115, .045, .015, beard], [0, -.07, .13, .05, .015], [0, -.17, .13, .008, .006]], 6);
  if (hair) T.skin(h, [[0, .235, -.02, .11, .1, BLACK], [0, .29, -.03, .08, .08], [0, .32, -.03, .02, .02]], 8).box(h, GOLD, 0, .17, -.12, .22, .016, .016);
  if (spots) for (let i = 0; i < 10; i++) T.box(h, i % 3 ? 0xd9c8a0 : LIP, Math.sin(i * 2.4) * .066, .03 + i * .021, .122 - Math.abs(Math.sin(i * 2.4)) * .02, .012, .012, .01);
}
