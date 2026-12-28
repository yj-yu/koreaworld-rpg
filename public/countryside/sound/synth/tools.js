// What all the calls are drawn with: a fixed random series, a track that events are written into, envelopes, a sung tone with overtones and a band filter.
// Pure arithmetic on plain arrays. Everything that takes long is a generator that yields every STEP samples, so that bank.js can cut the work into slices.
const { ceil, cos, exp, max, PI, round, sin, sqrt } = Math;
const STEP = 256;
const PEAK = .8;

/** The same series of numbers 0 to 1 for the same seed */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6d2b79f5 >>> 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
}

/** Rises from 0 in `rise` seconds and is back at 0 after `long`, falling for `fall` seconds */
export function swell(t, long, rise, fall) {
  if (t <= 0 || t >= long) return 0;
  const up = t < rise ? .5 - .5 * cos(PI * t / rise) : 1;
  const left = long - t;
  return up * (left < fall ? .5 - .5 * cos(PI * left / fall) : 1);
}

/** Straight lines through [t, value] points */
export function line(points, t) {
  let k = 1;
  while (k < points.length - 1 && points[k][0] < t) k++;
  const [t0, a] = points[k - 1];
  const [t1, b] = points[k];
  return a + (b - a) * max(0, Math.min(1, (t - t0) / (t1 - t0)));
}

/** A tone with overtones whose pitch may move. partials: strength of the 1st, 2nd, ... harmonic; hz(t) */
export function tone(rate, partials, hz) {
  let phase = 0;
  return t => {
    phase += 2 * PI * hz(t) / rate;
    let s = 0;
    for (let k = 0; k < partials.length; k++) if (partials[k]) s += partials[k] * sin((k + 1) * phase);
    return s;
  };
}

/** Strength of the harmonics of hz when a throat or a housing rings at some places: formants [[Hz, width, strength], ...] */
export const throat = (hz, count, formants) => Array.from({ length: count }, (_, k) => {
  const f = (k + 1) * hz;
  return formants.reduce((sum, [at, wide, much]) => sum + much * exp(-(((f - at) / wide) ** 2)), 0);
});

/** Band filter: q is the middle divided by the width. Returns a function that takes sample after sample */
export function band(rate, hz, q) {
  const w = 2 * PI * hz / rate;
  const alpha = sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const [b, a1, a2] = [alpha / a0, -2 * cos(w) / a0, (1 - alpha) / a0];
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  return x => {
    const y = b * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

/** A piece of sound to write into. In a loop an event that runs over the end goes on at the beginning, so there is no joint to hear */
export function createTrack({ seconds, rate, loop = false }) {
  const n = round(seconds * rate);
  const data = new Float32Array(n);
  return {
    data, rate, seconds, loop,
    /** Adds sound(t) from `at` for `long` seconds, t counted from the beginning of the event */
    * put(at, long, sound) {
      const from = round(at * rate);
      const m = ceil(long * rate);
      for (let i = 0; i < m; i++) {
        const k = from + i;
        if (k < n) data[k] += sound(i / rate);
        else if (loop) data[k % n] += sound(i / rate);
        else return;
        if (i % STEP === STEP - 1) yield;
      }
    },
    /** Adds a steady noise over the whole track. A loop is drawn longer, and what is too long is blended into its beginning */
    * wash(sound, blend = .2) {
      const over = loop ? round(blend * rate) : 0;
      for (let i = 0; i < n + over; i++) {
        const s = sound(i / rate);
        if (i < over) data[i] += s * sqrt(i / over);
        else if (i < n) data[i] += s;
        else data[i - n] += s * sqrt(1 - (i - n) / over);
        if (i % STEP === STEP - 1) yield;
      }
    },
  };
}

/** Takes out what lies at 0 Hz, brings the loudest sample to PEAK and answers how loud the loud parts are (rms) */
export function* finish({ data, rate, loop }) {
  let sum = 0;
  for (const s of data) sum += s;
  const mean = loop ? sum / data.length : 0;
  let top = 1e-9;
  for (let i = 0; i < data.length; i++) {
    data[i] -= mean;
    top = max(top, Math.abs(data[i]));
  }
  yield;
  const size = round(rate * .05);
  const windows = [];
  for (let i = 0; i + size <= data.length; i += size) {
    let power = 0;
    for (let k = i; k < i + size; k++) {
      data[k] *= PEAK / top;
      power += data[k] ** 2;
    }
    windows.push(power / size);
  }
  for (let k = windows.length * size; k < data.length; k++) data[k] *= PEAK / top;
  windows.sort((a, b) => b - a);
  const loud = windows.slice(0, ceil(windows.length / 5));
  return sqrt(loud.reduce((a, b) => a + b, 0) / loud.length);
}
