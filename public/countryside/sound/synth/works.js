// Machines in the fields, the chime of the village loudspeaker, the bell under the eaves of a temple and wind in bamboo.
// ESTIMATED: all numbers. A power tiller has one big cylinder that fires some 15 times a second at work, a combine a four cylinder diesel and the drum that threshes,
// a grass cutter a small two-stroke engine at about 7,000 turns a minute. A horn loudspeaker carries little below 400 Hz and above 4 kHz.
import { band, swell, throat, tone } from './tools.js';

const { cos, exp, PI, round, sin } = Math;

export function* tiller(track, rnd) {
  const { rate, seconds } = track;
  const fires = round(15 * seconds);
  for (let k = 0; k < fires; k++) {
    const loud = .8 + .35 * rnd();
    const clatter = band(rate, 1150, 2);
    yield* track.put(k * seconds / fires, .12, t => loud * swell(t, .12, .003, .05) * (
      exp(-26 * t) * sin(2 * PI * 118 * t) + .6 * exp(-34 * t) * sin(2 * PI * 265 * t) + 1.3 * exp(-60 * t) * clatter(2 * rnd() - 1)));
  }
}

export function* combine(track, rnd) {
  const { rate, seconds } = track;
  const hz = round(84 * seconds) / seconds;
  const engine = tone(rate, throat(hz, 14, [[170, 110, 1], [520, 260, .5]]), () => hz);
  const shake = round(9 * seconds) / seconds;
  yield* track.put(0, seconds, t => (.85 + .15 * cos(2 * PI * shake * t)) * engine(t));
  const drum = [band(rate, 640, .9), band(rate, 1900, 1.1)];
  yield* track.wash(t => { const x = 2 * rnd() - 1; return (1.7 + .5 * sin(2 * PI * shake * t)) * (drum[0](x) + .8 * drum[1](x)); });
}

export function* grassCutter(track, rnd) {
  const { rate, seconds } = track;
  const partials = throat(116, 24, [[380, 260, .7], [1100, 520, 1], [2200, 500, .45]]);
  const turns = round(116 * seconds);
  const slow = 2 * PI / seconds;
  // the engine speeds up at the end of each stroke and labours in the grass; after the loop it is where it began
  const phase = t => 2 * PI * turns * t / seconds + 22 * sin(slow * t) + 9 * sin(3 * slow * t + 1);
  yield* track.put(0, seconds, t => {
    const p = phase(t);
    let s = 0;
    for (let k = 0; k < partials.length; k++) s += partials[k] * sin((k + 1) * p + k * k);
    return (.8 + .2 * cos(slow * t)) * s;
  });
  const blade = band(rate, 2600, 1.4);
  yield* track.wash(() => 1.6 * blade(2 * rnd() - 1));
}

export function* chime(track) {
  const { rate } = track;
  for (const [k, hz] of [523.3, 659.3, 784, 1046.5].entries()) {
    const horn = tone(rate, throat(hz, 4, [[1300, 900, 1]]), () => hz);
    // the last note hangs over the fields, then the hill answers
    const long = k === 3 ? 1.5 : .95;
    for (const [late, loud] of [[0, 1], [.34, .16]]) {
      yield* track.put(.02 + k * .52 + late, long, t => loud * swell(t, long, .008, .3) * exp(-2.3 * t) * horn(t));
    }
  }
}

export function* windBell(track, rnd) {
  const strokes = [[.02, 1], [.62 + .2 * rnd(), .45], [1.1 + .3 * rnd(), .7]];
  for (const [at, loud] of strokes) {
    const long = track.seconds - at - .02;
    yield* track.put(at, long, t => {
      let s = 0;
      for (const [hz, much, dies] of [[2140, 1, 2.6], [2152, .5, 2.4], [4930, .35, 6], [8060, .12, 14]]) s += much * exp(-dies * t) * sin(2 * PI * hz * t);
      return loud * swell(t, long, .002, .4) * s;
    });
  }
}

export function* bamboo(track, rnd) {
  const { rate, seconds } = track;
  const leaves = [band(rate, 2300, .8), band(rate, 4600, 1)];
  const gust = t => .6 - .3 * cos(2 * PI * t / seconds) + .1 * sin(6 * PI * t / seconds);
  yield* track.wash(t => { const x = 2 * rnd() - 1; return gust(t) * (leaves[0](x) + .9 * leaves[1](x)); }, .3);
  // stems that knock against each other
  for (let k = 0; k < 3; k++) {
    const hz = 380 + 220 * rnd();
    yield* track.put(rnd() * seconds, .09, t => .3 * swell(t, .09, .002, .03) * exp(-45 * t) * sin(2 * PI * hz * t));
  }
}
