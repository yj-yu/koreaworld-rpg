// The motor of a turning dome: a low hum with the rumble of its wheels on the rail, made on the spot while the sound of the game is on.
const context = () => { const c = globalThis.__koopAC; return globalThis.__koopSfx?.on && c?.state === 'running' ? c : null; };

export function createMotor() {
  let run = null;
  function start(c) {
    const hum = c.createOscillator();
    const wheels = c.createOscillator();
    const beat = c.createGain();
    const soft = c.createBiquadFilter();
    const gain = c.createGain();
    hum.type = 'sawtooth';
    hum.frequency.value = 58;
    wheels.frequency.value = 3.4;
    beat.gain.value = 5;
    wheels.connect(beat).connect(hum.frequency);
    soft.type = 'lowpass';
    soft.frequency.value = 230;
    gain.gain.value = 0;
    hum.connect(soft).connect(gain).connect(c.destination);
    hum.start();
    wheels.start();
    return { hum, wheels, gain, c };
  }
  function stop() {
    if (!run) return;
    run.hum.stop();
    run.wheels.stop();
    run.gain.disconnect();
    run = null;
  }
  return {
    /** far: metres to the dome */
    set(moving, far) {
      const c = context();
      const loud = moving ? .11 / (1 + (far / 16) ** 2) : 0;
      if (!c || loud < .0015) return stop();
      run ||= start(c);
      run.gain.gain.setTargetAtTime(loud, c.currentTime, .4);
    },
    stop,
  };
}
