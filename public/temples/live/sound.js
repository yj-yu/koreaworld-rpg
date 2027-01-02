// What is to be heard at a temple, made on the spot but for the great bell, which is the recording of the game (public/sfx): wooden bell, drum, wooden fish, cloud
// plate, brooms, wind bells. ESTIMATED: the notes. The drum of a large temple is about 1.5 m across, so its note is low.
import { createSounds } from '../../visit/west/kit/sound.js';

const [LOUD, FAR, YARD] = [60, 45, 14]; // metres at which a sound has half its strength
const PLATE = [[1, 1], [1.52, .6], [2.37, .45], [3.1, .25]];
const NOTE = 610;

export function createVoices(near) {
  const S = createSounds(near);
  const voices = {
    knock(x, z, gain) {
      S.tone(x, z, { from: 690, to: 540, seconds: .16, gain: .34 * gain, reach: FAR, type: 'triangle' });
      S.rush(x, z, { hz: 1300, q: 2.5, seconds: .03, gain: .2 * gain, reach: FAR });
    },
    drum(x, z, gain) {
      S.tone(x, z, { from: 86, to: 47, seconds: 1, gain: .85 * gain, reach: LOUD });
      S.tone(x, z, { from: 190, to: 84, seconds: .1, gain: .4 * gain, reach: LOUD, type: 'triangle' });
      S.rush(x, z, { hz: 420, q: .7, seconds: .05, gain: .16 * gain, reach: LOUD });
    },
    fish(x, z, gain) {
      S.tone(x, z, { from: 335, to: 250, seconds: .1, gain: .4 * gain, reach: FAR, type: 'triangle' });
      S.rush(x, z, { hz: 760, q: 3, seconds: .05, gain: .3 * gain, reach: FAR });
    },
    cloud(x, z, gain) {
      for (const [k, v] of PLATE) S.tone(x, z, { from: NOTE * k, seconds: 1.7 / k ** .6, gain: .24 * v * gain, reach: FAR });
    },
    bell(x, z, gain) { globalThis.__koopSfx?.cue?.('temple_bell', .95 * gain, x, z, { late: true }); },
    broom(x, z) { S.rush(x, z, { hz: 3100, q: .5, seconds: .3, rise: .14, gain: .05, reach: YARD }); },
    shovel(x, z) { S.rush(x, z, { hz: 1500, q: .6, seconds: .34, rise: .1, gain: .08, reach: YARD }); },
    /** A wind bell at the corner of a roof, one to three strokes of its clapper */
    chime(x, z, gain, n) {
      for (let i = 0; i < n; i++) {
        const note = 2050 + 180 * Math.random();
        S.tone(x, z, { from: note, seconds: 1.5, gain: .06 * gain, reach: YARD * 1.6, delay: i * (.18 + .2 * Math.random()) });
        S.tone(x, z, { from: note * 2.7, seconds: .5, gain: .02 * gain, reach: YARD * 1.6, delay: i * .2 });
      }
    },
  };
  return voices;
}
