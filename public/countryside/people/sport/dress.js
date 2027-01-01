// What people wear for sport, and the colours of balls and carts, as rows of ../dress.js. The shapes of sport/figures.js read some of the nine colours in their
// own way: `sleeve` is the short sleeve, `load` the skin of forearms and knees (BARE) or a long layer under the shirt in the cold, `hat` the socks of those without a cap.
//   Two teams of a morning club wear bibs over what they came in, red on one side and blue on the other; keepers another colour (IFAB law 4).
//   Korean archers wear white at meetings. ESTIMATED: all colours. No kit, badge or mark of any real side, school or maker is meant.
export const BARE = 'bare';

const BLACK = [.09, .08, .08];
const GREY = [.5, .49, .48];
const WHITE = [.86, .86, .84];
const NAVY = [.13, .16, .27];
const DARK = [.13, .14, .16];
const [RED, BLUE, LIME, ORANGE] = [[.76, .16, .14], [.14, .3, .62], [.68, .8, .2], [.88, .44, .13]];
const STEEL = [.5, .51, .53];

const kit = (hair, top, sleeve, legs, boot, socks, { load = BARE, gear = STEEL } = {}) => ({ hair, top, sleeve, legs, boot, hat: socks, gear, load, pattern: 0 });
const thing = (body, second = body, third = DARK) => ({ hair: third, top: body, sleeve: second, legs: body, boot: DARK, hat: third, gear: second, load: third, pattern: 0 });

export const SPORT_WARDROBE = {
  redSide: [kit(BLACK, RED, [.8, .8, .78], DARK, [.75, .77, .2], RED), kit(BLACK, RED, [.3, .33, .38], NAVY, WHITE, WHITE)],
  blueSide: [kit(BLACK, BLUE, [.8, .8, .78], NAVY, [.85, .35, .2], BLUE), kit(BLACK, BLUE, [.42, .44, .46], DARK, WHITE, DARK)],
  redCold: [kit(BLACK, RED, [.2, .22, .26], DARK, [.75, .77, .2], DARK, { load: DARK })],
  blueCold: [kit(BLACK, BLUE, [.45, .46, .48], NAVY, WHITE, NAVY, { load: DARK })],
  keeper: [kit(BLACK, LIME, LIME, DARK, WHITE, LIME, { load: DARK }), kit(BLACK, ORANGE, ORANGE, DARK, DARK, DARK, { load: DARK })],
  official: [kit(BLACK, BLACK, BLACK, BLACK, BLACK, BLACK)],
  runner: [kit(BLACK, [.2, .62, .66], [.2, .62, .66], DARK, [.9, .5, .2], WHITE), kit(BLACK, WHITE, WHITE, NAVY, [.4, .8, .5], WHITE), kit(BLACK, [.9, .55, .5], [.9, .55, .5], DARK, WHITE, WHITE)],
  runnerCold: [kit(BLACK, [.2, .3, .42], [.2, .3, .42], DARK, [.2, .2, .23], DARK, { load: DARK }), kit(BLACK, [.5, .22, .3], [.5, .22, .3], DARK, [.3, .3, .32], DARK, { load: DARK })],
  racket: [kit(BLACK, WHITE, WHITE, NAVY, WHITE, WHITE, { gear: [.75, .3, .16] }), kit(GREY, [.3, .5, .72], [.3, .5, .72], WHITE, WHITE, WHITE, { gear: DARK }), kit(BLACK, [.84, .78, .34], [.84, .78, .34], DARK, WHITE, WHITE, { gear: [.2, .4, .6] })],
  golfer: [kit(GREY, WHITE, WHITE, [.7, .64, .52], [.6, .54, .44], WHITE), kit(BLACK, [.2, .3, .5], [.2, .3, .5], [.82, .81, .78], [.74, .73, .7], NAVY), kit(BLACK, [.72, .4, .42], [.72, .4, .42], DARK, BLACK, DARK)],
  caddie: [kit(BLACK, [.74, .34, .4], [.86, .85, .83], [.3, .31, .34], WHITE, [.88, .86, .82])],
  homeNine: [kit(BLACK, WHITE, NAVY, WHITE, BLACK, NAVY, { gear: [.5, .3, .16] })],
  awayNine: [kit(BLACK, [.42, .44, .47], RED, [.55, .56, .58], BLACK, RED, { gear: [.42, .25, .14] })],
  gateball: [kit([.8, .79, .77], [.84, .3, .24], [.85, .85, .82], [.4, .41, .43], WHITE, WHITE, { gear: [.62, .5, .33] }), kit([.7, .69, .67], [.86, .86, .84], [.55, .6, .66], [.3, .3, .32], DARK, [.74, .72, .62], { gear: [.3, .45, .6] })],
  archer: [kit(GREY, WHITE, WHITE, WHITE, WHITE, WHITE, { gear: [.3, .2, .13] })],
  schoolkid: [kit(BLACK, [.2, .42, .5], WHITE, [.2, .28, .38], WHITE, WHITE, { load: [.2, .42, .5] }), kit(BLACK, WHITE, [.2, .42, .5], [.2, .28, .38], [.8, .4, .45], WHITE)],
  skater: [kit(BLACK, [.3, .3, .32], [.3, .3, .32], [.52, .46, .36], DARK, WHITE, { gear: [.72, .56, .36] }), kit(BLACK, [.8, .62, .3], WHITE, [.22, .27, .38], WHITE, WHITE, { gear: [.3, .32, .35] })],
  whiteBall: [thing(WHITE, [.12, .12, .13])],
  plainBall: [thing(WHITE, [.82, .82, .78])],
  orangeBall: [thing([.76, .36, .14], [.6, .26, .1])],
  greenBall: [thing([.78, .86, .2], [.72, .8, .18])],
  cart: [thing([.88, .88, .85], [.3, .33, .36], [.2, .2, .22])],
};
