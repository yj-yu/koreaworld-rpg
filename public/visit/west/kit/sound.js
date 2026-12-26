// Sounds of the west, made on the spot: nothing is fetched. They fall off with the distance and are silent while the game's sound effects are off.
let hiss = null;
const context = () => { const c = globalThis.__koopAC; return globalThis.__koopSfx?.on && c?.state === 'running' ? c : null; };
function noise(c) {
  if (hiss?.sampleRate === c.sampleRate) return hiss;
  hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = hiss.getChannelData(0); let s = 20261226;
  for (let i = 0; i < d.length; i++) { s = Math.imul(s, 1664525) + 1013904223 | 0; d[i] = s / 2147483648; }
  return hiss;
}

/** near: the player's place { x, z }, read at every call */
export function createSounds(near) {
  const loud = (x, z, reach) => { const p = near(), d = Math.hypot(p.x - x, p.z - z); return 1 / (1 + (d / reach) ** 2); };
  function play(x, z, reach, gain, seconds, make, delay = 0) {
    const c = context(), g0 = gain * loud(x, z, reach); if (!c || g0 < .003) return;
    const at = c.currentTime + delay, env = c.createGain(); env.gain.setValueAtTime(0, at); env.connect(c.destination); const last = make(c, env, at, g0);
    last.onended = () => env.disconnect(); last.stop(at + seconds);
  }
  const strike = (g, at, g0, s) => { g.gain.setValueAtTime(g0, at); g.gain.exponentialRampToValueAtTime(.0006, at + s); };
  const tone = (x, z, { from, to = from, seconds = .3, gain = .2, reach = 9, type = 'sine', delay = 0 }) => play(x, z, reach, gain, seconds, (c, env, at, g0) => {
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + seconds * .7); strike(env, at, g0, seconds); o.connect(env); o.start(at); return o;
  }, delay);
  const rush = (x, z, { hz, q = 1, seconds = .2, gain = .2, reach = 9, delay = 0, rise = 0, type = 'bandpass' }) => play(x, z, reach, gain, seconds + rise, (c, env, at, g0) => {
    const b = c.createBufferSource(), f = c.createBiquadFilter(); b.buffer = noise(c); b.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q;
    if (rise) { env.gain.linearRampToValueAtTime(g0, at + rise); env.gain.exponentialRampToValueAtTime(.0006, at + rise + seconds); } else strike(env, at, g0, seconds);
    b.connect(f).connect(env); b.start(at, (x * 7 + z * 3 + at) % .8 + .001); return b;
  }, delay);
  return {
    tone, rush,
    stone(x, z, gain = .25) { rush(x, z, { hz: 1700, q: 3, seconds: .05, gain }); tone(x, z, { from: 520, to: 260, seconds: .07, gain: gain * .5, type: 'triangle' }); },
    thud(x, z, gain = .4) { tone(x, z, { from: 120, to: 46, seconds: .22, gain }); rush(x, z, { hz: 380, seconds: .09, gain: gain * .5 }); },
    straw(x, z, gain = .16) { for (let i = 0; i < 3; i++) rush(x, z, { hz: 3600 + i * 900, q: .8, seconds: .09, rise: .03, gain: gain * (1 - i * .2), delay: i * .06 }); },
    drum(x, z, gain = .6, rate = 1) { tone(x, z, { from: 104 * rate, to: 50 * rate, seconds: 1.1, gain, reach: 26 }); tone(x, z, { from: 330 * rate, to: 90, seconds: .08, gain: gain * .5, reach: 26, type: 'triangle' }); },
    creak(x, z, gain = .1, hz = 210) { tone(x, z, { from: hz, to: hz * 1.35, seconds: .34, gain, type: 'sawtooth', reach: 7 }); },
    pop(x, z, gain = .25) { rush(x, z, { hz: 900, q: .7, seconds: .05, gain }); tone(x, z, { from: 760, to: 190, seconds: .06, gain: gain * .8 }); },
    crackle(x, z, gain = .08) { rush(x, z, { hz: 2600, q: 2, seconds: .025, gain }); },
    fizz(x, z, seconds = 1, gain = .1) { rush(x, z, { hz: 5200, q: .6, seconds, rise: .08, gain }); },
    ice(x, z, gain = .1) { tone(x, z, { from: 2900, to: 2100, seconds: .3, gain }); tone(x, z, { from: 4300, seconds: .2, gain: gain * .5, delay: .03 }); },
    bell(x, z, gain = .2) { for (const [k, v] of [[1, 1], [2.76, .4], [5.4, .2]]) tone(x, z, { from: 1320 * k, seconds: 1.2 / k, gain: gain * v, reach: 14 }); },
  };
}
