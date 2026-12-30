// A quiet house: the breath of the ventilation and now and then a step on the boards. Nothing is made while the sound of the game is off.
const context = () => { const c = globalThis.__koopAC; return globalThis.__koopSfx?.on && c?.state === 'running' ? c : null; };

export function createHush() {
  let run = null, wait = 0;
  function start(c) {
    const n = c.sampleRate * 2, buffer = c.createBuffer(1, n, c.sampleRate), data = buffer.getChannelData(0), source = c.createBufferSource(), dull = c.createBiquadFilter(), gain = c.createGain();
    let low = 0;
    for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * .04; data[i] = low * Math.min(1, i / 3000, (n - i) / 3000); }
    source.buffer = buffer; source.loop = true; dull.type = 'lowpass'; dull.frequency.value = 240; gain.gain.value = .03;
    source.connect(dull).connect(gain).connect(c.destination); source.start();
    return { source, gain };
  }
  function tap(c) {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(60, t + .05);
    g.gain.setValueAtTime(.012, t); g.gain.exponentialRampToValueAtTime(.0002, t + .09);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + .1); o.onended = () => g.disconnect();
  }
  const stop = () => { run?.source.stop(); run?.gain.disconnect(); run = null; };
  return {
    step(dt, steps) {
      const c = context();
      if (!c) { stop(); return; }
      run ||= start(c);
      if ((wait -= dt) > 0 || !steps) return;
      wait = .52 + Math.random() * .2; tap(c);
    },
    stop,
  };
}
