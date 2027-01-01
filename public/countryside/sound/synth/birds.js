// Birds of the hills, the barley fields and the winter plains. One call or one round of a song each.
//   Common cuckoo: "cu-coo", two notes with a silence between them, 400 to 900 Hz (PMC8799703).
//   Brown hawk owl (Ninox japonica): pairs of hollow notes of .1 to .25 s on one pitch, 500 to 850 Hz, .25 to .5 s apart, the next pair about half a second later
//     (King 2002, Bulletin of the British Ornithologists' Club).
// ESTIMATED: pitch and rhythm of the scops owl, the lesser cuckoo, the turtle dove, the pheasant, the skylark and the geese, after the way they are written down in Korean:
//   "sojjeokda", "jjokbak bakkwojwo", "guk-guk-gu-gu", "kkwong kkwong".
import { band, line, swell, throat, tone } from './tools.js';

const { abs, PI, sin } = Math;

/** A whistled note from one pitch over a second to a third */
function* note(track, at, long, [from, mid, to], loud = 1, partials = [1, .07, .02]) {
  const sing = tone(track.rate, partials, t => line([[0, from], [long / 2, mid], [long, to]], t));
  yield* track.put(at, long, t => loud * swell(t, long, long * .3, long * .45) * sing(t));
}

export function* cuckoo(track) {
  yield* note(track, .03, .15, [650, 690, 640], .85);
  yield* note(track, .31, .29, [525, 530, 500]);
}

export function* lesserCuckoo(track) {
  // the fourth note is the highest and the loudest
  const notes = [[.02, .12, 1150, .6], [.2, .12, 1240, .7], [.38, .13, 1330, .8], [.58, .2, 1720, 1], [.84, .15, 1400, .9], [1.04, .2, 1180, .7]];
  for (const [at, long, hz, loud] of notes) yield* note(track, at, long, [hz * .92, hz * 1.05, hz * .88], loud, [1, .16, .06]);
}

export function* scopsOwl(track) {
  yield* note(track, .03, .13, [930, 960, 940], .55);
  yield* note(track, .36, .2, [1130, 1180, 1120]);
  yield* note(track, .78, .24, [1010, 1020, 960], .9);
}

export function* hawkOwl(track) {
  for (const at of [.03, .5]) yield* note(track, at, .2, [690, 760, 735], 1, [1, .1, .03]);
}

export function* turtleDove(track, rnd) {
  // two rough notes, two clear ones
  for (const [at, long, hz, rough, loud] of [[.03, .36, 430, 1, .9], [.52, .36, 445, 1, 1], [1.02, .2, 505, 0, .8], [1.3, .24, 470, 0, .75]]) {
    const sing = tone(track.rate, [1, .22, .1], t => hz * (1 + .04 * sin(PI * t / long)));
    const breath = band(track.rate, hz * 1.3, 2);
    yield* track.put(at, long, t => loud * swell(t, long, .08, .12) * (1 - rough * .6 * abs(sin(PI * 27 * t))) * (sing(t) + .5 * breath(2 * rnd() - 1)));
  }
}

export function* pheasant(track, rnd) {
  for (const [at, long, loud] of [[.02, .15, 1], [.21, .2, .9]]) {
    const ground = 470;
    const sing = tone(track.rate, throat(ground, 8, [[1450, 480, 1], [2450, 500, .5], [600, 260, .3]]), t => line([[0, 420], [.04, 500], [long, 390]], t));
    const rasp = band(track.rate, 1700, 1.2);
    yield* track.put(at, long, t => loud * swell(t, long, .012, .08) * (.6 + .4 * sin(2 * PI * 88 * t)) * (sing(t) + 1.2 * rasp(2 * rnd() - 1)));
  }
  // he beats his wings right after the call
  for (let k = 0; k < 9; k++) {
    const air = band(track.rate, 260, 1.1);
    yield* track.put(.45 + k * .045, .035, t => .5 * (1 - k / 11) * swell(t, .035, .008, .02) * air(2 * rnd() - 1));
  }
}

export function* skylark(track, rnd) {
  const { seconds } = track;
  let at = 0;
  // short figures, each repeated a few times, without a breath between them
  while (at < seconds - .2) {
    const long = .035 + .06 * rnd();
    const hz = 2500 + 2500 * rnd();
    const bend = .75 + .5 * rnd();
    const kind = rnd();
    const loud = .5 + .5 * rnd();
    for (let k = 1 + Math.floor(5 * rnd()); k > 0 && at + long < seconds; k--) {
      const shape = kind < .3 ? [hz, hz * 1.12, hz] : [hz, hz * (1 + bend) / 2, hz * bend];
      yield* note(track, at, long, shape, loud, [1, .03]);
      at += long * (kind > .7 ? 1.3 : 1.05);
    }
  }
}

export function* geese(track, rnd) {
  const { rate, seconds } = track;
  // a flock that talks: white-fronted geese high and quick, bean geese lower
  for (let k = 0; k < 17; k++) {
    const bean = rnd() < .4;
    const ground = (bean ? 330 : 480) * (.92 + .16 * rnd());
    const loud = .2 + .8 * rnd() ** 2;
    let at = seconds * (k + rnd()) / 17;
    const partials = throat(ground, 7, [[ground * 2.2, ground * .9, 1], [2100, 500, .35]]);
    for (let n = bean ? 2 : 2 + Math.floor(2 * rnd()); n > 0; n--) {
      const long = bean ? .17 : .11;
      const high = n % 2 ? 1.18 : 1;
      const sing = tone(rate, partials, t => ground * high * line([[0, .8], [long * .35, 1.08], [long, .84]], t));
      yield* track.put(at % seconds, long, t => loud * swell(t, long, .015, .05) * (.8 + .2 * sin(2 * PI * 70 * t)) * sing(t));
      at += long + .035;
    }
  }
}
