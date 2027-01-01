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
  function stop() { hush?.(); }
  function blast(c, far) {
    const loud = .3 / (1 + (far / 220) ** 2);
    if (loud < .004) return;
    const port = globalThis.__koopSfx.port?.();
    if (!port?.out || port.ctx !== c) return;
    stop();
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
    filter.connect(gain).connect(port.out); // obey the same sound switch as other place sounds
    function finish() {
      gain.disconnect();
      if (hush === cancel) hush = null;
    }
    function cancel() {
      tones[0].onended = null;
      finish();
      for (const tone of tones) tone.stop();
    }
    tones[0].onended = finish;
    hush = cancel;
  }
  return {
    /** now: seconds of the clock, the same for every player */
    step(on, now, far) {
      if (!on || far > FAR) { hush?.(); return; }
      const turn = Math.floor(now / EVERY);
      if (turn === last && !hush) return;
      const c = context();
      if (!c) return stop();
      if (turn === last) return;
      if (now % EVERY < 1.5) blast(c, far);
      last = turn;
    },
    stop,
  };
}
