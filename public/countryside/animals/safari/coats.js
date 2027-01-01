// Coats of the safari animals: main, underside, dark parts, extra (mane, horns, tusks, humps) and tail, sRGB 0 to 1. ESTIMATED: the colour values.
/** Patterns that shader.js draws over a coat, fixed to the body; they go on from the ones of ../coats.js */
export const STRIPES = 3; // black bands across a tiger, broken up along the body
export const BANDS = 4; // a zebra: even bands, black and white
export const NET = 5; // a giraffe: brown fields with a pale net between them
export const SPOTS = 6; // a hyena

/** coat: the maker of ../coats.js */
export const safariCoats = coat => ({
  lion: coat([.72, .54, .32], [.84, .72, .54], [.2, .14, .1], [.36, .21, .12]),
  whiteLion: coat([.88, .83, .73], [.93, .9, .84], [.55, .47, .38], [.8, .72, .6]),
  tiger: coat([.79, .45, .17], [.93, .9, .83], [.09, .07, .06], [.93, .9, .83], STRIPES),
  whiteTiger: coat([.9, .88, .83], [.95, .94, .92], [.16, .13, .12], [.95, .94, .92], STRIPES),
  hyena: coat([.6, .5, .36], [.56, .47, .35], [.2, .16, .13], [.34, .27, .2], SPOTS),
  brownBear: coat([.36, .23, .14], [.3, .19, .12], [.13, .09, .07], [.4, .27, .17]),
  blackBear: coat([.1, .09, .09], [.12, .11, .11], [.06, .05, .05], [.86, .82, .72]),
  elephant: coat([.42, .39, .37], [.5, .44, .41], [.22, .2, .19], [.9, .86, .76]),
  rhino: coat([.52, .48, .43], [.47, .43, .39], [.27, .24, .22], [.4, .36, .32]),
  giraffe: coat([.6, .34, .15], [.88, .78, .6], [.22, .15, .11], [.5, .29, .15], NET),
  zebra: coat([.9, .88, .83], [.92, .9, .86], [.1, .09, .09], [.13, .12, .12], BANDS),
  eland: coat([.7, .53, .34], [.76, .62, .45], [.2, .15, .11], [.3, .25, .2]),
  camel: coat([.66, .49, .31], [.7, .55, .38], [.3, .22, .15], [.5, .34, .2]),
  barbary: coat([.7, .53, .34], [.8, .68, .5], [.34, .27, .2], [.45, .38, .3]),
});

/** Which coat a breed has, as in CHOICE of ../coats.js */
export const SAFARI_CHOICE = Object.fromEntries(Object.entries({
  lion: 'lion', lioness: 'lion', whiteLion: 'whiteLion', tiger: 'tiger', whiteTiger: 'whiteTiger', hyena: 'hyena', brownBear: 'brownBear', blackBear: 'blackBear',
  elephant: 'elephant', rhino: 'rhino', giraffe: 'giraffe', zebra: 'zebra', eland: 'eland', camel: 'camel', barbary: 'barbary',
}).map(([breed, name]) => [breed, [[0, name]]]));
