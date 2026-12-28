// What the animals of the park do through the day. The park opens at 10; the animals come out before that and go in when it closes.
// ESTIMATED: the hours and the shares. Big cats sleep most of the day and are about in the cool of the morning and the evening, the way zoos describe them;
// elephants and giraffes hardly ever lie down in front of people.
import { OPEN, CLOSE } from '../../../rides/everland/hours.js';

const { abs, max, min } = Math;
const EARLY = .5; // hours before opening
const CALM = { lion: .75, lioness: .65, whiteLion: .7, tiger: .5, whiteTiger: .55, hyena: .4, brownBear: .35, blackBear: .35, elephant: 0, giraffe: .04, rhino: .35, camel: .5 };

export const isOut = hour => hour >= OPEN - EARLY && hour < CLOSE;

/** Share of a breed that lies down at an hour: most in the early afternoon */
export function resting(breed, hour) {
  const calm = CALM[breed] ?? .25;
  return calm * (.45 + .55 * max(0, 1 - abs(hour - 14) / 4));
}

/** { lie, down, run } as doing() of ../calendar.js. draw: a fixed number of the animal */
export function safariDoing(breed, draw, hour) {
  if (draw < resting(breed, hour)) return { lie: 1, down: 0, run: 0 };
  // half of the others look for something on the ground, the rest walk with their heads up
  return { lie: 0, down: min(1, max(0, draw * 7 % 1 < .55 ? 1 : 0)), run: 1 };
}
