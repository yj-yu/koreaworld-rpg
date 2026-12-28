// Cicadas, crickets and bush crickets.
//   Min-min cicada (Hyalessa fuscata): 4,169 Hz, give or take 370, the drum of its body beats 3,571 to 4,761 times a second; loud and soft in turn, "mee-em mee-em"
//     (Yoon et al. 2018, JAKO201831446782955; Gu et al. 2010, CFKO201030533381795).
//   Meimuna mongolica: nearly the same all the time and spread over a wide band (Gu et al. 2010); heard as "sseureum, sseureum".
//   Crickets sing nearly pure tones of 2 to 8 kHz, bush crickets make a wide band noise (Frontiers in Ecology and Evolution 9: 647786, 2021).
// The steady buzz of the robust cicada and the field crickets are not here: public/sfx/street.js has recordings that stand for them everywhere.
// The evening cicada (Tanna japonensis) is not one of the twelve cicadas of South Korea (Yoon et al. 2018). At dusk it is Platypleura kaempferi that goes on.
// ESTIMATED: the pitch of all kinds but the min-min cicada, and the rhythm of all.
import { band, line, swell, tone } from './tools.js';

const { abs, cos, exp, PI, sin } = Math;

/** The drum of a cicada: every beat of the muscle rings and dies away */
function drum(rate, rnd, hz, beats, { ring = 4, rough = .25 } = {}) {
  const low = tone(rate, [1], t => hz * (1 + .01 * sin(9 * t)));
  const side = tone(rate, [1], () => hz * 1.055);
  const hiss = band(rate, hz, 3);
  return t => exp(-ring * (t * beats % 1)) * (low(t) + .45 * side(t) + rough * 3 * hiss(2 * rnd() - 1));
}

export function* minMin(track, rnd) {
  const { rate } = track;
  // "miiin, min, min, min, miiii": each part swells, the last one dies away
  const parts = [[0, .95], [.93, .55], [1.46, .5], [1.94, .5], [2.42, .5], [2.9, 1.05]];
  for (const [k, [at, long]] of parts.entries()) {
    const last = k === parts.length - 1;
    const sing = drum(rate, rnd, last ? 4080 : 4190, 190, { rough: .15 });
    const pitch = [.75, 1, 1, 1, .95, .7][k];
    yield* track.put(at, long, t => pitch * swell(t, long, last ? .15 : long * .55, last ? .8 : .12) * sing(t));
  }
}

export function* opalifera(track, rnd) {
  const { rate } = track;
  // a buzz, then "tsukku tsukku" quicker and quicker, and a long falling end
  const start = drum(rate, rnd, 4700, 230, { rough: .4 });
  yield* track.put(0, .7, t => .45 * swell(t, .7, .3, .15) * start(t));
  let at = .72;
  for (let k = 0; k < 7; k++) {
    const gap = .36 - .02 * k;
    const click = drum(rate, rnd, 5100, 260, { rough: .5 });
    yield* track.put(at, .07, t => .7 * swell(t, .07, .01, .03) * click(t));
    const call = tone(rate, [1, .12], t => line([[0, 3900], [.1, 4700], [.2, 4300]], t));
    yield* track.put(at + .09, .2, t => swell(t, .2, .03, .08) * (.7 + .3 * abs(sin(PI * 120 * t))) * call(t));
    at += gap;
  }
  const end = drum(rate, rnd, 4500, 210, { rough: .3 });
  yield* track.put(at, .65, t => .6 * swell(t, .65, .06, .5) * end(t));
}

export function* mongolica(track, rnd) {
  const { rate, seconds } = track;
  const calls = 3;
  for (let k = 0; k < calls; k++) {
    const long = seconds / calls;
    const wide = [band(rate, 3400, 1.6), band(rate, 5600, 1.8)];
    const sing = drum(rate, rnd, 4300, 170, { rough: .3 });
    // "sseu" hisses, "reum" sings
    yield* track.put(k * long, long * .98, t => {
      const x = 2 * rnd() - 1;
      return .9 * swell(t, .34, .12, .1) * (wide[0](x) + wide[1](x)) + swell(t - .24, long * .95 - .24, .08, .16) * .4 * sing(t);
    });
  }
}

export function* platypleura(track, rnd) {
  const { rate, seconds } = track;
  // "jiii" that rises and sinks without a pause
  const sing = [band(rate, 5400, 4), band(rate, 6900, 5)];
  const waves = 2;
  yield* track.wash(t => {
    const x = 2 * rnd() - 1;
    const slow = .62 - .38 * cos(2 * PI * waves * t / seconds);
    return slow * (.45 + .55 * abs(sin(PI * 95 * t))) * (sing[0](x) + .7 * sing[1](x));
  });
}

export function* bellCricket(track, rnd) {
  const { rate, seconds } = track;
  // three males, each "riiing" a row of pulses that swells
  for (const [male, loud] of [1, .55, .3].entries()) {
    const hz = 4250 + 180 * (rnd() - .5) * 2;
    const calls = 3 + male % 2;
    const beat = seconds / calls;
    const first = rnd() * beat;
    for (let k = 0; k < calls; k++) {
      const long = beat * .74;
      const sing = tone(rate, [1], () => hz);
      yield* track.put((first + k * beat) % seconds, long, t => loud * swell(t, long, long * .5, .1) * (.5 - .5 * cos(2 * PI * 38 * t)) * sing(t));
    }
  }
}

export function* treeCricket(track, rnd) {
  const { rate, seconds } = track;
  // one long soft "ruuu" of even pulses; both the tone and the pulses fit the loop a whole number of times
  for (const loud of [1, .5]) {
    const hz = Math.round((2350 + 260 * rnd()) * seconds) / seconds;
    const pulses = Math.round((44 + 6 * rnd()) * seconds) / seconds;
    const shift = rnd();
    const sing = tone(rate, [1, .05], () => hz);
    yield* track.put(0, seconds, t => loud * (.55 - .45 * cos(2 * PI * (pulses * t + shift))) * sing(t));
  }
}

export function* bushCricket(track, rnd) {
  const { rate, seconds } = track;
  // "jjiiiii-chek"
  const hiss = [band(rate, 7600, 2.6), band(rate, 9000, 4)];
  const buzz = seconds - .5;
  const scrape = () => { const x = 2 * rnd() - 1; return hiss[0](x) + .6 * hiss[1](x); };
  yield* track.put(.05, buzz, t => swell(t, buzz, .25, .05) * (.3 + .7 * abs(sin(PI * 34 * t))) * scrape());
  yield* track.put(buzz + .1, .09, t => 1.6 * swell(t, .09, .006, .06) * scrape());
}
