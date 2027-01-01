import { midiHz } from '../../journey/busk-core.js';

// Each session owns its context. Queue only a short slice so tab changes,
// pausing and leaving the notebook cannot leave a song playing behind it.
export function player(score, environment = globalThis) {
  let ctx, master, channels, offset = 0, origin = 0, cursor = 0, limit = score.beats;
  let live = false, volume = .65;
  const muted = new Set();
  const seconds = () => ctx ? ctx.currentTime : environment.performance.now() / 1000;
  const position = () => live ? Math.min(limit, offset + (seconds() - origin) / score.seconds) : offset;
  function close() {
    live = false;
    const previous = ctx;
    ctx = master = channels = null;
    if (previous && previous.state !== 'closed') previous.close().catch(() => {});
  }
  function pause() {
    offset = position();
    close();
  }
  function seek(beat) {
    if (!Number.isFinite(beat)) return;
    pause();
    offset = Math.max(0, Math.min(score.beats, beat));
  }
  function start(sound, end = score.beats) {
    pause();
    limit = end;
    if (offset >= limit) offset = 0;
    if (sound) {
      const Audio = environment.AudioContext || environment.webkitAudioContext;
      try {
        ctx = new Audio();
        master = ctx.createGain();
        master.gain.value = volume * .16;
        master.connect(ctx.destination);
        channels = Array.from({ length: 6 }, (_, i) => {
          const bus = ctx.createGain();
          bus.gain.value = muted.has(i) ? 0 : 1;
          bus.connect(master);
          return bus;
        });
        const current = ctx;
        current.resume().catch(() => {
          if (current === ctx) start(false, end);
        });
      } catch {
        close();
      }
    }
    origin = seconds();
    cursor = 0;
    while (cursor < score.events.length && score.events[cursor].beat < offset) cursor++;
    live = true;
    return !!ctx;
  }
  function tick() {
    const beat = position();
    if (live && ctx) {
      while (cursor < score.events.length) {
        const e = score.events[cursor];
        if (e.beat >= limit || e.beat > beat + .2 / score.seconds) break;
        cursor++;
        if (e.beat < beat - .08) continue;
        voice(ctx, channels[e.part], score.seconds, e, Math.max(ctx.currentTime, origin + (e.beat - offset) * score.seconds));
      }
    }
    if (beat >= limit) pause();
    return beat;
  }
  function toggle(index) {
    if (muted.has(index)) muted.delete(index);
    else muted.add(index);
    if (channels) channels[index].gain.setTargetAtTime(muted.has(index) ? 0 : 1, ctx.currentTime, .012);
    return !muted.has(index);
  }
  function level(value) {
    if (!Number.isFinite(value)) return;
    volume = Math.max(0, Math.min(1, value));
    if (master) master.gain.setTargetAtTime(volume * .16, ctx.currentTime, .012);
  }
  return { start, pause, seek, tick, position, toggle, level, close, audible: () => !!ctx };
}

export function voice(ctx, output, secondsPerBeat, e, when) {
  const wave = ctx.createOscillator(), amp = ctx.createGain();
  const { part } = e;
  const freq = midiHz(e.pitch);
  const duration = e.length * secondsPerBeat;
  wave.type = ['triangle', 'sawtooth', 'sine', 'triangle', 'sine', 'sine'][part];
  wave.frequency.setValueAtTime(freq, when);
  if (part === 2) wave.frequency.exponentialRampToValueAtTime(freq / 3, when + duration);
  if (part === 1) {
    wave.frequency.setValueAtTime(freq * .986, when);
    wave.frequency.linearRampToValueAtTime(freq, when + .07);
  }
  const attack = part === 1 ? .06 : .008;
  const gain = e.level * (part === 1 ? .34 : 1);
  amp.gain.setValueAtTime(0, when);
  amp.gain.linearRampToValueAtTime(gain, when + attack);
  if (part === 1 || part === 4) amp.gain.linearRampToValueAtTime(gain * .7, when + duration * .76);
  amp.gain.exponentialRampToValueAtTime(.0001, when + duration);
  wave.connect(amp);
  amp.connect(output);
  wave.onended = () => { wave.disconnect(); amp.disconnect(); };
  wave.start(when);
  wave.stop(when + duration + .01);
}
