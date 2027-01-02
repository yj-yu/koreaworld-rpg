// Colours of the animals and of the things around them: main coat, underside, dark parts, extra (horns, mane, legs of hens) and tail feathers, as sRGB 0 to 1.
// Hanwoo are yellow brown. Jeju horses come in ten named colours (Wikipedia, Jeju horse); the common five are here. Jeju black cattle are black all over.
// ESTIMATED: the colour values.
import { ZOO_CHOICE, zooCoats } from '../../gardens/zoo/breeds.js';
import { SAFARI_CHOICE, SPOTS, safariCoats } from './safari/coats.js';
import { ZOO_CHOICE as PEN_CHOICE, zooCoats as penCoats } from './zoo/coats.js';

export const PLAIN = 0;
export const PATCHES = 1; // black on white, no two alike
export const WOOL = 2;

const coat = (main, under, dark, extra, pattern = PLAIN, tail = dark) => ({ colours: [main, under, dark, extra, tail], pattern });

export const COATS = {
  hanwoo: coat([.62, .4, .21], [.72, .52, .33], [.24, .16, .11], [.66, .58, .44]),
  hanwooDark: coat([.53, .32, .16], [.64, .44, .27], [.2, .13, .09], [.62, .54, .4]),
  calf: coat([.68, .46, .26], [.76, .57, .38], [.27, .18, .12], [.68, .46, .26]),
  heugu: coat([.13, .11, .1], [.18, .15, .13], [.07, .06, .06], [.45, .41, .35]),
  holstein: coat([.86, .84, .8], [.83, .77, .73], [.16, .15, .15], [.82, .66, .61], PATCHES),
  bay: coat([.42, .23, .12], [.45, .28, .17], [.1, .08, .07], [.1, .08, .07]),
  chestnut: coat([.55, .31, .16], [.6, .4, .24], [.22, .16, .12], [.55, .36, .2]),
  dun: coat([.64, .52, .36], [.7, .6, .45], [.18, .14, .11], [.2, .15, .12]),
  black: coat([.13, .11, .11], [.18, .15, .14], [.08, .07, .07], [.09, .08, .08]),
  grey: coat([.66, .65, .63], [.72, .7, .68], [.28, .27, .27], [.45, .44, .44]),
  wool: coat([.86, .82, .73], [.84, .78, .7], [.25, .22, .2], [.6, .55, .47], WOOL),
  goat: coat([.11, .1, .1], [.15, .13, .13], [.07, .06, .06], [.36, .33, .29]),
  brownHen: coat([.55, .29, .14], [.65, .4, .22], [.74, .13, .1], [.83, .62, .2]),
  yellowHen: coat([.72, .52, .28], [.78, .62, .4], [.76, .14, .1], [.6, .56, .42]),
  blackHen: coat([.14, .13, .14], [.2, .18, .19], [.72, .12, .1], [.42, .4, .36]),
  rooster: coat([.52, .2, .08], [.8, .48, .16], [.8, .1, .08], [.83, .62, .2], PLAIN, [.06, .11, .1]),
  fawnDog: coat([.76, .56, .33], [.88, .78, .62], [.1, .09, .09], [.76, .56, .33]),
  whiteDog: coat([.88, .84, .76], [.91, .88, .82], [.1, .09, .09], [.88, .84, .76]),
  tanDog: coat([.15, .13, .12], [.66, .45, .26], [.08, .07, .07], [.15, .13, .12]),
  gingerCat: coat([.78, .5, .24], [.9, .84, .76], [.62, .36, .16], [.78, .5, .24]),
  tabbyCat: coat([.44, .4, .35], [.72, .67, .6], [.2, .18, .16], [.44, .4, .35]),
  blackCat: coat([.12, .11, .12], [.88, .87, .85], [.09, .08, .09], [.12, .11, .12]),
  steel: coat([.5, .52, .53], [.62, .64, .65], [.3, .3, .3], [.5, .5, .5]),
  wood: coat([.42, .33, .25], [.55, .45, .34], [.3, .24, .18], [.5, .4, .3]),
  feed: coat([.6, .54, .33], [.5, .46, .28], [.4, .36, .22], [.5, .46, .28]),
  coop: coat([.52, .4, .28], [.4, .31, .22], [.1, .09, .08], [.24, .4, .56]),
  ...safariCoats(coat),
  ...penCoats(coat),
  ...zooCoats(coat, SPOTS),
};
export const COAT_NAMES = Object.keys(COATS);
export const TONES = 5; // colours of a coat
export const coatIndex = name => COAT_NAMES.indexOf(name);

/** Which coats a kind can have, with shares. [from, name]: the draw 0 to 1 it starts at */
const CHOICE = {
  hanwoo: [[0, 'hanwoo'], [.6, 'hanwooDark']],
  calf: [[0, 'calf']],
  heugu: [[0, 'heugu']],
  dairy: [[0, 'holstein']],
  horse: [[0, 'bay'], [.36, 'chestnut'], [.6, 'dun'], [.76, 'black'], [.9, 'grey']],
  racer: [[0, 'bay'], [.55, 'chestnut'], [.88, 'grey']],
  sheep: [[0, 'wool']],
  goat: [[0, 'goat']],
  hen: [[0, 'brownHen'], [.6, 'yellowHen'], [.82, 'blackHen']],
  rooster: [[0, 'rooster']],
  dog: [[0, 'fawnDog'], [.55, 'whiteDog'], [.9, 'tanDog']],
  cat: [[0, 'gingerCat'], [.38, 'tabbyCat'], [.75, 'blackCat']],
  parkDog: [[0, 'fawnDog'], [.4, 'tanDog'], [.7, 'whiteDog']],
  lapDog: [[0, 'whiteDog'], [.55, 'fawnDog'], [.8, 'tanDog']],
  ...SAFARI_CHOICE,
  ...PEN_CHOICE, ...ZOO_CHOICE,
};
export const coatOf = (breed, draw) => CHOICE[breed].filter(([from]) => draw >= from).at(-1)[1];

/** Colours of all coats, linear, TONES texels for each. The fourth number of the main colour is the pattern of the whole coat */
export const coatNumbers = () => COAT_NAMES.flatMap(name => {
  const { colours, pattern } = COATS[name];
  return colours.flatMap((c, i) => [...c.map(v => v ** 2.2), i ? PLAIN : pattern]);
});
