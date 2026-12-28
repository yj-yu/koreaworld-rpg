// What the people wear: colours of nine things for each outfit, as sRGB 0 to 1. Loose work trousers with small flowers are what older women wear in the fields all
// over the country; with them long sleeves, cloth sleeves over the forearms and rubber boots, for the sun and the ticks. Divers wear black rubber suits.
// ESTIMATED: the colours, how often each is worn. Everyone here is made up; the outfits say nothing about a person or a place.
import { hash, mix } from '../../nature/kit.js';
import { BARE, SPORT_WARDROBE } from './sport/dress.js';
import { visitorWardrobe } from './visitors/dress.js';

export const SKIN = 0;
export const HAIR = 1;
export const TOP = 2;
export const SLEEVE = 3; // forearms: cloth sleeves, or the top again
export const LEGS = 4;
export const BOOT = 5;
export const HAT = 6;
export const GEAR = 7; // wood and steel of the tool
export const LOAD = 8; // what is carried or sat on
// the same for everybody
export const IRON = 9;
export const LEAF = 10;
export const STRAW = 11;
export const TONES = 12;

/** Pattern of the trousers, told with their colour */
export const PLAIN = 0;
export const FLOWERS = 1;

const TAN = [[.74, .54, .41], [.68, .48, .36], [.79, .6, .47]];
const [GREY, WHITE, BLACK] = [[.56, .55, .54], [.82, .81, .79], [.09, .08, .08]];
const [ASH, STEEL] = [[.62, .5, .33], [.5, .51, .53]];
const NAVY = [.15, .18, .27];
const RUBBER = [.12, .13, .15];

const outfit = (hair, top, sleeve, legs, boot, hat, { gear = ASH, load = [.6, .2, .16], pattern = PLAIN, glow = PLAIN } = {}) => ({ hair, top, sleeve, legs, boot, hat, gear, load, pattern, glow });
const flowery = { pattern: FLOWERS };

export const WARDROBE = {
  farmWoman: [
    outfit(GREY, [.72, .42, .5], [.87, .85, .8], [.44, .2, .36], [.7, .3, .34], [.86, .77, .66], flowery),
    outfit(GREY, [.55, .62, .72], [.3, .36, .55], [.24, .27, .46], RUBBER, [.74, .56, .62], flowery),
    outfit(WHITE, [.82, .74, .58], [.62, .3, .36], [.42, .24, .22], [.32, .46, .36], [.62, .7, .74], flowery),
    outfit(GREY, [.5, .42, .6], [.8, .78, .74], [.2, .3, .28], RUBBER, [.88, .84, .74], flowery),
    outfit(BLACK, [.4, .56, .52], [.42, .44, .48], [.2, .21, .25], [.74, .34, .36], [.8, .62, .5]),
  ],
  farmMan: [
    outfit(GREY, [.36, .44, .38], [.36, .44, .38], [.3, .3, .28], [.2, .3, .24], [.26, .36, .28]),
    outfit(GREY, [.58, .62, .66], [.85, .84, .8], NAVY, RUBBER, [.72, .68, .56]),
    outfit(BLACK, [.62, .54, .42], [.62, .54, .42], [.34, .32, .3], RUBBER, [.24, .28, .4]),
    outfit(WHITE, [.3, .36, .5], [.3, .36, .5], [.4, .38, .33], [.22, .3, .25], [.64, .24, .2]),
  ],
  elderWoman: [
    outfit(WHITE, [.62, .4, .52], [.62, .4, .52], [.36, .3, .44], [.44, .4, .42], WHITE, { ...flowery, gear: STEEL, load: [.36, .2, .24] }),
    outfit(GREY, [.76, .72, .62], [.76, .72, .62], [.5, .32, .36], [.3, .3, .34], GREY, { ...flowery, gear: STEEL, load: [.2, .3, .42] }),
    outfit(GREY, [.46, .58, .56], [.46, .58, .56], [.28, .28, .34], [.5, .34, .38], GREY, { gear: STEEL, load: [.24, .24, .26] }),
  ],
  elderMan: [
    outfit(WHITE, [.84, .84, .8], [.84, .84, .8], [.42, .42, .42], [.3, .28, .26], [.78, .75, .68], { load: [.24, .24, .26] }),
    outfit(GREY, [.52, .56, .5], [.52, .56, .5], [.34, .32, .3], [.24, .23, .23], [.36, .36, .34], { load: [.24, .24, .26] }),
  ],
  diver: [
    outfit(BLACK, RUBBER, RUBBER, RUBBER, [.16, .17, .19], RUBBER, { gear: [.24, .42, .36], load: [.9, .4, .1] }),
    outfit(BLACK, [.74, .3, .1], RUBBER, RUBBER, [.16, .17, .19], RUBBER, { gear: [.24, .42, .36], load: [.9, .4, .1] }),
  ],
  fisher: [
    outfit(GREY, [.32, .38, .5], [.7, .4, .14], [.72, .42, .14], [.8, .78, .72], [.24, .28, .38], { gear: [.18, .38, .32], load: [.5, .28, .18] }),
    outfit(GREY, [.6, .58, .54], [.6, .58, .54], [.16, .28, .3], RUBBER, [.66, .62, .52], { gear: [.2, .36, .5], load: [.3, .42, .24] }),
  ],
  angler: [
    outfit(BLACK, [.42, .42, .34], [.42, .42, .34], [.26, .27, .26], [.2, .19, .18], [.34, .36, .28]),
    outfit(GREY, [.24, .3, .38], [.24, .3, .38], [.38, .35, .3], [.2, .19, .18], [.2, .22, .26]),
    outfit(BLACK, [.62, .32, .2], [.3, .3, .32], [.2, .21, .23], [.24, .22, .2], [.18, .18, .2]),
  ],
  child: [
    outfit(BLACK, [.86, .72, .26], [.86, .72, .26], [.24, .3, .46], [.86, .85, .82], BLACK, { load: [.2, .42, .66] }),
    outfit(BLACK, [.56, .7, .82], [.56, .7, .82], [.3, .3, .33], [.72, .24, .26], BLACK, { load: [.66, .3, .46] }),
    outfit(BLACK, [.8, .8, .78], [.8, .8, .78], [.24, .36, .32], [.2, .22, .3], BLACK, { load: [.2, .22, .26] }),
  ],
  ...SPORT_WARDROBE,
  ...visitorWardrobe(outfit),
};

const FIRST = {};
const ALL = [];
for (const [name, list] of Object.entries(WARDROBE)) {
  FIRST[name] = ALL.length;
  ALL.push(...list);
}
export const OUTFITS = ALL.length;

/** Number of an outfit of a wardrobe. draw: 0 to 1 */
export const outfitOf = (name, draw) => FIRST[name] + Math.floor(draw * WARDROBE[name].length);

/** Colours of all outfits, linear, TONES texels for each; the fourth number of the trousers is their pattern, that of the load whether it shines */
export const outfitNumbers = () => ALL.flatMap((o, i) => {
  const skin = mix(TAN[i % TAN.length], [.62, .43, .32], .25 * hash(i, 1, 41));
  return [skin, o.hair, o.top, o.sleeve, o.legs, o.boot, o.hat, o.gear, o.load === BARE ? skin : o.load, STEEL, [.3, .55, .2], [.72, .6, .36]]
    .flatMap((c, k) => [...c.map(v => v ** 2.2), k === LEGS ? o.pattern : k === LOAD ? o.glow ?? PLAIN : PLAIN]);
});
