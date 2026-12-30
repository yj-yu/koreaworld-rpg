// The siren of Memorial Day: one steady tone for a minute (public/npc/memorial-minute.js), unlike the rising and falling one of an air raid.
// It comes from loudspeakers all over town, so it has no single direction and does not fade with the distance walked. Synthesised:
// the pitch, the level, the run up and down and the echoes are estimates.
import { memorialMinute, SECONDS } from '../npc/memorial-minute.js';

export const NAME = 'memorial_siren', LEVEL = .3, UP = 4, DOWN = 5, PITCH = 440;
/** { gain, rate } at t seconds after the start: the motor runs up, holds, and runs down inside the minute */
export function sirenAt(t) {
  if (!(t >= 0 && t < SECONDS)) return { gain: 0, rate: 1 };
  const k = Math.min(1, t / UP, (SECONDS - t) / DOWN);
  return { gain: LEVEL * k, rate: .45 + .55 * Math.sqrt(k) };
}
/** Two horns slightly out of tune and the late echo from the buildings. out: an AudioNode */
export function synthSiren(out) {
  const ctx = out.context, near = ctx.createGain(), low = ctx.createBiquadFilter(), late = ctx.createDelay(1), echo = ctx.createGain(), horns = [1, 1.006].map(k => {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = PITCH * .45 * k; o.connect(low); o.start(); return [o, k];
  });
  low.type = 'lowpass'; low.frequency.value = 1500; near.gain.value = .35; late.delayTime.value = .46; echo.gain.value = .4;
  low.connect(near); low.connect(late); late.connect(echo); echo.connect(near); near.connect(out);
  return {
    stop() { for (const [o] of horns) try { o.stop(); } catch { /* already stopped */ } },
    disconnect() { near.disconnect(); },
    setRate(r) { for (const [o, k] of horns) o.frequency.setTargetAtTime(PITCH * r * k, ctx.currentTime, .15); },
  };
}
/** play: world-sounds.js. env: how much of the outside is heard here. north: no siren there */
export function memorialSiren(play, env, north = false, minute = memorialMinute) {
  const at = minute.at, s = sirenAt(at ?? -1);
  play(NAME, north ? 0 : s.gain * env, synthSiren, s.rate, .2);
}
