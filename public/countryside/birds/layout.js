// The place of every bird in its flock: on the ground or the water, and in the air. All steady for the same flock, in metres round the middle of the flock.
//   Geese fly in skeins with a longer and a shorter arm, cranes and swans in a slanting line, teal and waders in a cloud that is dense in the middle.
//   Cranes feed in families: a pair with one or two young, well apart from the next family.
import { draw } from './calendar.js';

const { sin, cos, sqrt, cbrt, ceil, floor, PI } = Math;
const GOLDEN = 2.399963;
const SKEIN = 26; // birds of one V, more of them make a second V behind it

/** Radius that a flock of n covers on the ground */
export const spread = (kind, n) => kind.gap * .56 * sqrt(kind.family ? ceil(n / kind.family) : n) + (kind.family ? 3 : 0);

/** [[x, z], ...] for n birds on the ground */
export function resting(kind, n, seed) {
  const jitter = (i, k) => draw(i + 1, seed * 13 + k) - .5;
  const ring = (i, gap) => {
    const r = gap * .56 * sqrt(i + .4);
    const a = i * GOLDEN + seed;
    return [r * cos(a) + jitter(i, 1) * gap * .5, r * sin(a) + jitter(i, 2) * gap * .5];
  };
  return Array.from({ length: n }, (_, i) => {
    if (!kind.family) return ring(i, kind.gap);
    const [x, z] = ring(floor(i / kind.family), kind.gap);
    const a = (i % kind.family) / kind.family * 2 * PI + 6 * jitter(floor(i / kind.family), 3);
    return [x + 2.1 * cos(a), z + 2.1 * sin(a)];
  });
}

/** Metres from its place that a feeding bird walks */
export const steps = kind => (kind.family ? .8 : kind.gap * .12);

/** [[x, y, z, delay], ...] for n birds in the air, +z ahead. delay: seconds that a bird leaves after the first */
export function flying(kind, n, seed) {
  const jitter = (i, k) => draw(i + 1, seed * 17 + k) - .5;
  const span = kind.half * 2;
  if (kind.air === 'cloud') {
    // a cloud of 1,000 teal is some 200 m long, 90 m high and 140 m deep
    const size = cbrt(n / 1000) * sqrt(kind.half / .33);
    return Array.from({ length: n }, (_, i) => {
      const up = 1 - 2 * ((i * .618034 + .5) % 1);
      const a = i * GOLDEN + seed;
      const r = draw(i + 1, seed + 5) ** .45;
      const flat = r * sqrt(1 - up * up);
      return [100 * size * flat * cos(a), 45 * size * r * up, 70 * size * flat * sin(a), 5 * draw(i + 1, seed + 6) * size];
    });
  }
  if (kind.air === 'line') {
    const lean = seed % 2 < 1 ? 1 : -1;
    return Array.from({ length: n }, (_, i) => [
      lean * (i - (n - 1) / 2) * span * .95, .6 * sin(i * .7 + seed), -(i - (n - 1) / 2) * span * 1.05 + jitter(i, 4) * .3 * span, .04 * i,
    ]);
  }
  const long = .5 + .17 * draw(seed, 7); // share of the longer arm
  const lean = draw(seed, 8) < .5 ? 1 : -1;
  return Array.from({ length: n }, (_, i) => {
    const group = floor(i / SKEIN);
    const k = i % SKEIN;
    const onLong = floor(k * long + long) > floor((k - 1) * long + long); // deals the birds out to the arms
    const before = floor(k * long + long) - floor(long);
    const rank = k === 0 ? 0 : onLong ? before : k - before;
    const side = (onLong ? 1 : -1) * lean;
    return [
      side * rank * span * .95 + group * 14 * lean + jitter(i, 4) * .2 * span, .8 * jitter(i, 5) - group * 3,
      -rank * span * 1.15 - group * 34 + jitter(i, 6) * .35 * span, .035 * k + .6 * group,
    ];
  });
}
