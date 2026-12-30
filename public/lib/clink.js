// The sound of a part of the suit closing when its recording has not arrived (src/suit-up.js). Fetched only then: outside the bundle.
let ac = null;
export function clink(k) {
  const AC = window.AudioContext; if (!AC) return;
  try {
    const c = ac ||= globalThis.__koopAC ||= new AC(); if (c.state !== 'running') return void c.resume?.();
    const o = c.createOscillator(), g = c.createGain(), n = c.currentTime;
    o.type = 'square'; o.frequency.setValueAtTime(1400 + k * 160, n); o.frequency.exponentialRampToValueAtTime(380, n + .09);
    g.gain.setValueAtTime(k < 4 ? .026 : .055, n); g.gain.exponentialRampToValueAtTime(.001, n + .14); o.connect(g).connect(c.destination); o.start(n); o.stop(n + .15);
  } catch {}
}
