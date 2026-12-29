// The fog signal: a deep horn that sounds while there is fog. That a station has one is from the Lighthouse Directory.
// ESTIMATED: tone and rhythm, one blast of 5 s in a minute; the rhythm of the real horns is given in one source only.
export const EVERY = 60;
const BLAST = 5;
const FAR = 1400; // metres after which it is not heard

const context = () => { const c = globalThis.__koopAC; return globalThis.__koopSfx?.on && c?.state === 'running' ? c : null; };

/** Is it so thick that the horn is switched on */
export const foggy = weather => !!weather?.foggy || weather?.mode === 'fog';

export function createHorn() {
  let last = -1;
  let hush = null;
  function blast(c, far) {
    const loud = .3 / (1 + (far / 220) ** 2);
    if (loud < .004) return;
    const gain = c.createGain();
    const filter = c.createBiquadFilter();
    const t = c.currentTime;
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(loud, t + .5);
    gain.gain.setValueAtTime(loud, t + BLAST - .7);
    gain.gain.linearRampToValueAtTime(0, t + BLAST);
    const tones = [118, 177.6].map(f => {
      const tone = c.createOscillator();
      tone.type = 'sawtooth';
      tone.frequency.value = f;
      tone.connect(filter);
      tone.start(t);
      tone.stop(t + BLAST);
      return tone;
    });
    filter.connect(gain).connect(c.destination);
    tones[0].onended = () => { gain.disconnect(); hush = null; };
    hush = () => { for (const tone of tones) tone.stop(); };
  }
  return {
    /** now: seconds of the clock, the same for every player */
    step(on, now, far) {
      const turn = Math.floor(now / EVERY);
      if (!on || far > FAR || turn === last) return;
      const c = context();
      if (!c) return;
      if (now % EVERY < 1.5) blast(c, far);
      last = turn;
    },
    stop() { hush?.(); hush = null; },
  };
}
