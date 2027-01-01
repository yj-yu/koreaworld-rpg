// The cock and the cattle. The dogs are the recording that public/sfx already has.
// ESTIMATED: all numbers. A crow has four parts and lasts about two seconds, the last part is the longest. A cow lows with a ground tone of about 100 Hz, first with
// the mouth shut and then open.
import { band, line, swell, throat, tone } from './tools.js';

const { PI, sin } = Math;

export function* rooster(track, rnd) {
  const parts = [
    [.02, .2, [[0, 430], [.08, 560], [.2, 520]], .7],
    [.27, .13, [[0, 560], [.13, 600]], .7],
    [.46, .3, [[0, 600], [.12, 840], [.3, 790]], 1],
    [.79, 1.15, [[0, 700], [.12, 760], [.6, 690], [1.15, 430]], .95],
  ];
  for (const [at, long, pitch, loud] of parts) {
    const sing = tone(track.rate, throat(680, 6, [[1500, 750, 1], [2900, 700, .4], [680, 300, .45]]), t => line(pitch, t) * (1 + .006 * sin(2 * PI * 31 * t)));
    const rasp = band(track.rate, 2100, 1.5);
    yield* track.put(at, long, t => loud * swell(t, long, .03, long * .35) * (sing(t) + .5 * rasp(2 * rnd() - 1)));
  }
}

export function* cow(track, rnd) {
  const long = track.seconds - .1;
  const pitch = t => line([[0, 88], [.35, 104], [1.1, 128], [long, 92]], t) * (1 + .01 * sin(2 * PI * 5.5 * t));
  const shut = tone(track.rate, throat(104, 10, [[210, 120, 1]]), pitch);
  const open = tone(track.rate, throat(104, 14, [[330, 170, .8], [720, 240, .8]]), pitch);
  const breath = band(track.rate, 600, 1);
  yield* track.put(.03, long, t => {
    const mouth = swell(t - .3, long - .3, .45, .7);
    return swell(t, long, .25, .5) * ((1 - .7 * mouth) * .8 * shut(t) + mouth * (open(t) + .35 * breath(2 * rnd() - 1)));
  });
}
