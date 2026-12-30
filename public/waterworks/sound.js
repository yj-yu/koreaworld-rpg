// The sounds of a work, made on the spot: the roar of falling water that grows with what runs through the gates, the siren of a warning post, a chime before the
//   voice. Nothing is made while the sound of the game is off, and the roar is let go of when no water falls.
const { min, max } = Math;
const context = () => { const c = globalThis.__koopAC; return globalThis.__koopSfx?.on && c?.state === 'running' ? c : null; };

export function createRoar() {
  let run = null;
  function start(c) {
    const long = c.sampleRate * 3;
    const buffer = c.createBuffer(1, long, c.sampleRate);
    const data = buffer.getChannelData(0);
    let low = 0;
    for (let i = 0; i < long; i++) { low += (Math.random() * 2 - 1 - low) * .09; data[i] = low * 2.6 + (Math.random() - .5) * .16; }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; data[i] = data[i] * k + data[long - 4000 + i] * (1 - k); }
    const source = c.createBufferSource();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopEnd = (long - 4000) / c.sampleRate;
    filter.type = 'lowpass';
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(c.destination);
    source.start();
    return { c, source, filter, gain };
  }
  function stop() {
    if (!run) return;
    run.source.stop();
    run.gain.disconnect();
    run = null;
  }
  return {
    /** power: 0 to 1 at the water, far: metres to it */
    set(power, far) {
      const c = context();
      const loud = power > .01 ? min(1, .25 + power) * .5 / (1 + (far / 130) ** 2) : 0;
      if (!c || loud < .004) { stop(); return; }
      run ||= start(c);
      run.gain.gain.setTargetAtTime(loud, c.currentTime, .6);
      run.filter.frequency.setTargetAtTime(max(260, 2600 - far * 5), c.currentTime, .6); // air takes the high tones first
    },
    stop,
  };
}

/** A warning post: the tone climbs and falls again for some seconds */
export function siren(far, seconds) {
  const c = context();
  const loud = .16 / (1 + (far / 260) ** 2);
  if (!c || loud < .003) return null;
  const tone = c.createOscillator();
  const gain = c.createGain();
  const t = c.currentTime;
  tone.type = 'sawtooth';
  for (let i = 0; i * 6 < seconds; i++) {
    tone.frequency.setValueAtTime(330, t + i * 6);
    tone.frequency.linearRampToValueAtTime(660, t + i * 6 + 3);
    tone.frequency.linearRampToValueAtTime(330, t + i * 6 + 5.9);
  }
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(loud, t + .8);
  gain.gain.setValueAtTime(loud, t + seconds - 1);
  gain.gain.linearRampToValueAtTime(0, t + seconds);
  tone.connect(gain).connect(c.destination);
  tone.start(t);
  tone.stop(t + seconds);
  tone.onended = () => gain.disconnect();
  return () => { tone.stop(); };
}
/** Four notes before the voice speaks */
export function chime(far) {
  const c = context();
  const loud = .12 / (1 + (far / 200) ** 2);
  if (!c || loud < .003) return;
  [523, 659, 784, 1047].forEach((f, i) => {
    const tone = c.createOscillator();
    const gain = c.createGain();
    const t = c.currentTime + i * .34;
    tone.frequency.value = f;
    gain.gain.setValueAtTime(loud, t);
    gain.gain.exponentialRampToValueAtTime(.0002, t + 1.1);
    tone.connect(gain).connect(c.destination);
    tone.start(t);
    tone.stop(t + 1.15);
    tone.onended = () => gain.disconnect();
  });
}
