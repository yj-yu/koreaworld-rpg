// How the tracks are built. Sizes ESTIMATED from the usual ones: a steel coaster has two tubes about 1.1 m apart on ties and a spine below them, an alpine coaster two
// narrow tubes low over the ground, a pedal monorail one beam. All in metres; heights are counted from the middle between the rails.
import { BLUE, GREEN, RED, STEEL, WHITE, YELLOW } from '../paint.js';

export const STYLES = {
  coaster: { gauge: 1.1, rail: .07, spine: { down: .62, r: .24 }, tie: 1.3, post: .24, wide: 1.2 },
  small: { gauge: .8, rail: .05, spine: { down: .3, r: .1 }, tie: 1, post: .09, wide: .8 },
  alpine: { gauge: .56, rail: .045, spine: null, tie: 1.5, post: .05, wide: .5 },
  tube: { gauge: 0, rail: 0, spine: null, tie: 0, post: .11, wide: .6 },
  pedal: { gauge: 0, rail: 0, spine: { down: .25, r: .2 }, tie: 0, post: .13, wide: .5 },
};
/** Rails, spine and ties, supports */
const COLOURS = [
  [RED, tone(RED, .85), WHITE], [YELLOW, tone(YELLOW, .85), BLUE], [WHITE, tone(WHITE, .85), RED], [BLUE, tone(BLUE, .85), tone(WHITE, .9)], [GREEN, tone(GREEN, .85), YELLOW],
];
function tone(c, k) {
  return c.map(v => v * k);
}
export const coloursOf = (type, look) => (type === 'alpine' || type === 'tube' ? [STEEL, STEEL, tone(STEEL, .85)] : COLOURS[look % COLOURS.length]);
/** Metres from the middle of the rails down to where a support takes hold */
export const holdOf = style => (style.spine ? style.spine.down + style.spine.r * .6 : style.rail ? .08 : .5);
