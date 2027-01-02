// The four instruments before the services of dawn and evening, stroke by stroke in real seconds, and the wooden bell of the round of the dawn.
// Sources (Dongguk University, Korean Buddhist Culture Portal; Bulgyo Shinmun 78857): the order, which differs by temple; the drum in three rounds; the bell 28 times at
//   dawn and 33 times in the evening; wooden fish and cloud plate three rounds at dawn, one in the evening; each round swells from soft to loud at dawn and sinks
//   from loud to soft in the evening. The round of the dawn begins with the wooden bell rising and falling three times (Unmunsa, Weekly Kyunghyang 2007).
//   Some temples count 33 at dawn and 28 in the evening (National Gugak Center), an old book has 36: the common count is taken.
// ESTIMATED: strokes in a round of drum, fish and plate, and their pace. Between two strokes of the bell pass two beats of its hum, as where the player strikes it
//   (public/journey/bell-core.js). Where the clock runs as in Korea the wait is stretched up to LONG seconds, as in a temple.
import { BEAT_HZ, MIN_BEATS, SERVICES } from '../journey/bell-core.js';

export const BELL_GAP = MIN_BEATS / BEAT_HZ;
export const BELLS = { dawn: SERVICES[0][3], evening: SERVICES[1][3] };
const ROUNDS = { drum: { dawn: 3, evening: 3 }, fish: { dawn: 3, evening: 1 }, cloud: { dawn: 3, evening: 1 } };
const ROUND = { drum: { n: 26, slow: .46, fast: .17 }, fish: { n: 18, slow: .5, fast: .13 }, cloud: { n: 13, slow: .85, fast: .24 } };
const [REST, PAUSE] = [2.6, 1.1]; // seconds between two instruments, between two rounds
const LONG = 20;
const TAIL = 7; // the last stroke rings out before the service begins

/** Seconds between two strokes of the bell so that the set fills the time there is before the service */
export function bellGap(which, seconds) {
  const { seconds: whole } = sequence(which, 'drum fish cloud bell');
  return Math.max(BELL_GAP, Math.min(LONG, BELL_GAP + (seconds - whole) / BELLS[which]));
}

/** which: 'dawn' | 'evening'. order: 'drum fish cloud bell' as in the file. Answers { strokes: [{ t, what, gain }], parts: [{ what, from, to }], seconds } */
export function sequence(which, order, gap = BELL_GAP) {
  const strokes = [];
  const parts = [];
  let t = 0;
  for (const what of order.split(' ')) {
    const from = t;
    if (what === 'bell') {
      for (let i = 0; i < BELLS[which]; i++) { strokes.push({ t, what, gain: 1 }); t += gap; }
    } else {
      const { n, slow, fast } = ROUND[what];
      for (let r = 0; r < ROUNDS[what][which]; r++) {
        for (let i = 0; i < n; i++) {
          const loud = (which === 'dawn' ? i : n - 1 - i) / (n - 1);
          strokes.push({ t, what, gain: .25 + .75 * loud });
          t += slow + (fast - slow) * i / (n - 1);
        }
        t += PAUSE;
      }
    }
    parts.push({ what, from, to: t });
    t += REST;
  }
  return { strokes, parts, seconds: t - REST + TAIL };
}

const SWELL = 11; // strokes from the softest to the loudest
const STEADY = 1.05; // one stroke with every other step
/** When the wooden bell of the round sounds: strokes [{ t, gain }] for so many seconds */
export function roundStrokes(seconds) {
  const out = [];
  let t = 0;
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 2 * SWELL - 1; i++) {
      const loud = 1 - Math.abs(i - SWELL + 1) / (SWELL - 1);
      out.push({ t, gain: .12 + .88 * loud });
      t += .52 - .3 * loud;
    }
    t += .5;
  }
  for (; t < seconds; t += STEADY) out.push({ t, gain: .7 });
  return out.filter(s => s.t < seconds);
}

/** Plays a list by its clock: step(t) calls play(stroke) for each stroke whose time has come, only the last one after a jump */
export function createPlayer(strokes, play) {
  let next = 0;
  return {
    get left() { return strokes.length - next; },
    step(t) {
      let due = null;
      while (next < strokes.length && strokes[next].t <= t) due = strokes[next++];
      if (due) play(due);
      return due;
    },
  };
}
