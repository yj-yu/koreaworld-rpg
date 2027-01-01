// Frogs of the paddies, each a small chorus that runs round in a loop.
//   Tree frog (Dryophytes japonicus): loudest at 2,860 to 3,050 Hz over the regions of Korea (Jang et al. 2011, PLoS ONE 6: e23297), ground tone about 1.7 kHz
//     (Animals 15: 3141, 2025). Notes of one or more pulses, given in long rows by many males at a time.
//   Black-spotted pond frog (Pelophylax nigromaculatus): loudest at 1,932 Hz, give or take 367 (Animals 15: 3141).
//   Narrow-mouthed toad (Kaloula borealis): neighbours take turns, one higher and one lower, which is heard as "maeng" and "kkong".
// ESTIMATED: length of the notes, notes and pulses per second, how many call, and all numbers of the narrow-mouthed toad.
import { band, swell, throat, tone } from './tools.js';

const { abs, PI, sin } = Math;

export function* treeFrogs(track, rnd) {
  const { rate, seconds } = track;
  for (let male = 0; male < 9; male++) {
    const half = 1475 * (.96 + .08 * rnd());
    const loud = .25 + .75 * rnd() ** 2;
    const apart = .165 + .03 * rnd();
    const pulses = 105 + 25 * rnd();
    const notes = 9 + Math.floor(9 * rnd());
    let at = rnd() * seconds;
    for (let k = 0; k < notes; k++) {
      const long = .07 + .02 * rnd();
      const sing = tone(rate, [.32, 1, .06], t => half * (.97 + .5 * t));
      // a row begins softly
      const level = loud * Math.min(1, .4 + k * .2);
      yield* track.put(at % seconds, long, t => level * swell(t, long, .012, .03) * (.35 + .65 * abs(sin(PI * pulses * t))) * sing(t));
      at += apart * (.96 + .08 * rnd());
    }
  }
}

export function* pondFrogs(track, rnd) {
  const { rate, seconds } = track;
  for (let male = 0; male < 5; male++) {
    const hz = 1930 * (.88 + .24 * rnd());
    const loud = .35 + .65 * rnd();
    let at = seconds * (male + rnd()) / 5;
    // "kkureureureuk": pulses that come faster and swell to the end
    const pulses = 5 + Math.floor(4 * rnd());
    for (let k = 0; k < pulses; k++) {
      const long = .1 - .005 * k;
      const rough = band(rate, hz, 5);
      const sing = tone(rate, [1], () => hz * (1 + .03 * k / pulses));
      const beat = 58 + 8 * rnd();
      const level = loud * (.45 + .55 * k / pulses);
      yield* track.put(at % seconds, long, t => level * swell(t, long, .015, .04) * (.3 + .7 * abs(sin(PI * beat * t))) * (.75 * sing(t) + 1.3 * rough(2 * rnd() - 1)));
      at += long * .92;
    }
  }
}

export function* narrowMouths(track, rnd) {
  const { rate, seconds } = track;
  const PAIRS = 3;
  for (let pair = 0; pair < PAIRS; pair++) {
    const turns = 5 + pair; // a whole number of turns in the loop
    const beat = seconds / turns;
    const first = beat * rnd();
    const loud = [1, .6, .35][pair];
    for (let k = 0; k < turns * 2; k++) {
      const high = k % 2 === 0;
      const ground = (high ? 212 : 168) * (.98 + .04 * rnd());
      const long = high ? .2 : .17;
      const sing = tone(rate, throat(ground, 8, high ? [[1050, 260, 1], [430, 160, .35]] : [[740, 220, 1], [350, 140, .4]]), t => ground * (1 + (high ? .25 : -.35) * t));
      yield* track.put((first + k * beat / 2) % seconds, long, t => loud * swell(t, long, .025, .07) * sing(t));
    }
  }
}
