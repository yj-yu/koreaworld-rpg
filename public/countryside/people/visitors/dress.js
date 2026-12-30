// What visitors and workers of the grounds wear, rows for the wardrobes of ../dress.js. The visitors have clothes for three seasons: short sleeves from June to the
// middle of September, padded coats in the winter.
//   Workers on a building site have to wear a helmet (Rules on Occupational Safety and Health Standards, 산업안전보건기준에 관한 규칙, article 32), over it a vest of orange or
//   yellow green with pale bands is usual. In water parks people bathe in long-sleeved shirts and caps. ESTIMATED: all colours, how often each is worn.
import { on, within } from '../days.js';

const [BLACK, GREY, WHITE] = [[.09, .08, .08], [.42, .41, .4], [.82, .81, .79]];
const BROWN = [.2, .13, .09];
const BARE = [.76, .56, .43]; // forearms and shins without cloth; the hips always have some, for they share the colour of the thighs
const [JEANS, SAND, DARK] = [[.2, .26, .38], [.45, .45, .41], [.16, .17, .2]];
const [SHOE, PALE] = [[.22, .21, .21], [.78, .77, .74]];
const RUBBER = [.12, .12, .13];
export const GLOW = 2; // in the pattern of the load: it shines by itself

/** outfit(hair, top, sleeve, legs, boot, hat, more) of ../dress.js */
export function visitorWardrobe(outfit) {
  const plain = (hair, top, legs, boot, more) => outfit(hair, top, top, legs, boot, hair, { gear: RUBBER, ...more });
  const short = (hair, top, legs, boot, more) => outfit(hair, top, BARE, legs, boot, hair, { gear: RUBBER, ...more });
  const site = (hair, vest, sleeve, legs, hat) => outfit(hair, vest, sleeve, legs, [.3, .24, .18], hat, { gear: [.76, .77, .74], load: [.8, .1, .07] });
  return {
    kid: [plain(BLACK, [.74, .5, .2], JEANS, PALE), plain(BLACK, [.5, .62, .7], DARK, SHOE), plain(BROWN, [.72, .44, .5], SAND, PALE)],
    kidSummer: [short(BLACK, [.8, .72, .4], SAND, PALE), short(BROWN, [.42, .6, .62], JEANS, PALE)],
    kidWinter: [plain(BLACK, [.2, .28, .46], DARK, SHOE), plain(BLACK, [.62, .3, .32], JEANS, SHOE)],
    woman: [plain(BLACK, [.68, .62, .54], JEANS, PALE, { load: [.3, .3, .34] }), plain(BROWN, [.46, .52, .5], DARK, SHOE, { load: [.74, .7, .64] }), plain(BLACK, [.62, .5, .54], SAND, PALE, { load: [.34, .4, .5] })],
    womanSummer: [short(BLACK, [.8, .78, .72], SAND, PALE, { load: [.3, .3, .34] }), short(BROWN, [.56, .64, .6], JEANS, PALE, { load: [.74, .7, .64] })],
    womanWinter: [plain(BLACK, [.16, .16, .18], DARK, SHOE, { load: [.34, .4, .5] }), plain(BROWN, [.58, .52, .44], JEANS, SHOE, { load: [.3, .3, .34] })],
    man: [plain(BLACK, [.34, .4, .46], JEANS, SHOE, { load: [.75, .73, .7] }), plain(BLACK, [.58, .56, .52], DARK, PALE, { load: [.2, .2, .22] }), plain(GREY, [.4, .44, .36], SAND, SHOE, { load: [.6, .24, .2] })],
    manSummer: [short(BLACK, [.72, .73, .72], JEANS, PALE, { load: [.2, .2, .22] }), short(BLACK, [.28, .36, .44], SAND, SHOE, { load: [.75, .73, .7] })],
    manWinter: [plain(BLACK, [.14, .15, .17], DARK, SHOE, { load: [.75, .73, .7] }), plain(GREY, [.26, .3, .36], JEANS, SHOE, { load: [.2, .2, .22] })],
    hiker: [outfit(GREY, [.62, .26, .24], [.62, .26, .24], DARK, [.34, .28, .22], [.3, .32, .36], { load: [.26, .34, .3] }), outfit(BLACK, [.26, .42, .52], [.26, .42, .52], [.3, .3, .32], [.34, .28, .22], [.7, .66, .58], { load: [.5, .24, .18] }),
      outfit(GREY, [.56, .5, .3], [.3, .32, .32], DARK, [.3, .27, .24], [.24, .3, .28], { load: [.2, .24, .34] })],
    builder: [site(BLACK, [.84, .4, .13], [.3, .33, .38], [.27, .29, .32], [.84, .83, .79]), site(GREY, [.66, .72, .22], [.24, .28, .38], [.35, .33, .3], [.8, .64, .16]), site(BLACK, [.8, .36, .12], [.45, .44, .4], [.22, .24, .3], [.8, .64, .16])],
    welder: [outfit(BLACK, [.4, .32, .24], [.46, .37, .27], [.26, .27, .3], [.3, .24, .18], [.8, .64, .16], { gear: [.1, .1, .11] })],
    nightAngler: [outfit(BLACK, [.24, .26, .28], [.24, .26, .28], [.2, .21, .23], SHOE, [.3, .32, .3], { load: [.35, 1, .3], glow: GLOW })],
    bather: [outfit(BLACK, [.14, .2, .32], [.14, .2, .32], DARK, BARE, [.8, .8, .77]), outfit(BLACK, [.7, .34, .36], [.7, .34, .36], [.2, .2, .24], BARE, [.2, .26, .4]), outfit(BLACK, [.24, .5, .52], [.24, .5, .52], [.22, .3, .34], BARE, [.74, .62, .3])],
  };
}

const SUMMER = [on(6, 1), on(9, 15)];
/** Name of the wardrobe of a day for 'kid', 'woman' or 'man' */
export const wearOn = (who, day) => who + (within(day, ...SUMMER) ? 'Summer' : day < on(3, 10) || day > on(11, 15) ? 'Winter' : '');
