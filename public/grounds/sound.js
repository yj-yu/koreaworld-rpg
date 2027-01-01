// The voice of the stands, made on the spot: a murmur that grows with the number of people and swells for a while at a goal or a hit, and the whistle of a referee.
//   Nothing is made while the sound of the game is off. The rushing sound under it is the one of the waterworks (createRoar), tuned as a crowd.
import { createRoar } from '../waterworks/sound.js';

const { min } = Math;
const context = () => { const c = globalThis.__koopAC; return globalThis.__koopSfx?.on && c?.state === 'running' ? c : null; };

export function createVoice() {
  const roar = createRoar();
  return {
    /** share of the seats taken, joy 0 to 1, far: metres to the middle of the ground */
    set(share, joy, far) { roar.set(share <= .06 ? 0 : min(1, share * (.12 + .88 * joy)), 60 + far); },
    stop: roar.stop,
  };
}

/** Blasts of a whistle, each [start, length] in seconds */
export function whistle(far, blasts) {
  const c = context();
  const loud = .07 / (1 + (far / 70) ** 2);
  if (!c || loud < .002) return;
  for (const [from, long] of blasts) {
    const tone = c.createOscillator();
    const pea = c.createOscillator(); // the ball in the whistle makes the tone tremble
    const deep = c.createGain();
    const gain = c.createGain();
    const t = c.currentTime + from;
    tone.type = 'triangle';
    tone.frequency.value = 2900;
    pea.frequency.value = 38;
    deep.gain.value = 190;
    pea.connect(deep).connect(tone.frequency);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(loud, t + .02);
    gain.gain.setValueAtTime(loud, t + long - .04);
    gain.gain.linearRampToValueAtTime(0, t + long);
    tone.connect(gain).connect(c.destination);
    tone.start(t);
    pea.start(t);
    tone.stop(t + long);
    pea.stop(t + long);
    tone.onended = () => gain.disconnect();
  }
}
export const KICK_OFF = [[0, .5]];
export const FULL_TIME = [[0, .3], [.45, .3], [.9, 1]];
