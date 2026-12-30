// Plays a schedule with a hard limit on the number of sources, those that are fading out included. Beds run while their place is near, and leave some sources free
// for calls, which come with pauses. Every source has its own low pass, volume and place between left and right, moved twice a second.
import { airCut, gainOf, panOf } from './hearing.js';

const { hypot, max, round } = Math;
export const CAP = 6;
export const CAP_LOW = 3;
const BEDS = 4;      // of CAP
const BEDS_LOW = 2;
const HOLD = 4;      // dB by which a new bed has to be louder than one that sounds
const FADE = .12;    // seconds, time constant
const LEFT = 150;     // metres that somebody may go away from a call before it breaks off
const FORGET = 180;  // seconds after which the pauses of a place that is gone are forgotten

export function createMixer({ ctx, out, edges = b => [0, b.duration], bank, rnd = Math.random }) {
  const bus = ctx.createGain();
  const muffle = ctx.createBiquadFilter();
  const playing = new Map(); // key -> slot
  const fading = new Set();
  const due = new Map(); // key of a call -> { at, seen }
  const state = {}; // what the volume and the low pass of all were set to last
  let ended = false;
  bus.gain.value = 1;
  muffle.type = 'lowpass';
  muffle.frequency.value = 18000;
  bus.connect(muffle);
  muffle.connect(out);

  const ramp = (p, slot, name, v, tau) => {
    if (Math.abs((slot[name] ?? NaN) - v) <= Math.abs(v) * .02) return;
    p.setTargetAtTime(v, ctx.currentTime, tau);
    slot[name] = v;
  };
  const sounding = () => playing.size + fading.size;

  function gone(slot) {
    fading.delete(slot);
    if (playing.get(slot.key) === slot) playing.delete(slot.key);
    slot.src.disconnect();
    slot.panner.disconnect();
    if (ended && !sounding()) muffle.disconnect();
  }

  function stop(slot) {
    playing.delete(slot.key);
    if (ctx.state !== 'running') { // no time passes, so nothing would ever fade
      slot.src.onended = null;
      slot.src.stop();
      return gone(slot);
    }
    fading.add(slot);
    slot.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 3);
    slot.src.stop(ctx.currentTime + FADE * 2);
  }

  function place(slot, c, ear, tau) {
    const { voice } = slot;
    ramp(slot.gain.gain, slot, 'g', gainOf(c.level, slot.loud), tau);
    ramp(slot.air.frequency, slot, 'f', airCut(c.d), tau);
    if (slot.panner.pan) ramp(slot.panner.pan, slot, 'p', panOf(c.x - ear.x, c.z - ear.z, ear.right, voice.wide), .15);
    slot.c = c;
  }

  function start(c, ear, held) {
    const { voice, key } = c;
    const src = ctx.createBufferSource();
    const air = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner?.() || ctx.createGain();
    const slot = { key, voice, src, air, gain, panner, loud: held.loud, c };
    src.buffer = held.buffer;
    air.type = 'lowpass';
    src.connect(air);
    air.connect(gain);
    gain.connect(panner);
    panner.connect(bus);
    src.onended = () => gone(slot);
    playing.set(key, slot);
    const now = ctx.currentTime;
    if (voice.bed) {
      src.loop = true;
      gain.gain.value = 0;
      air.frequency.value = airCut(c.d);
      place(slot, c, ear, .6);
      src.start(now, rnd() * held.buffer.duration);
      return Infinity;
    }
    // its own envelope begins at zero, so it may start at full volume
    gain.gain.value = slot.g = gainOf(c.level, held.loud);
    air.frequency.value = slot.f = airCut(c.d);
    if (panner.pan) panner.pan.value = slot.p = panOf(c.x - ear.x, c.z - ear.z, ear.right, voice.wide);
    const [least, most] = voice.again;
    const rounds = least + round((most - least) * rnd());
    // no two animals of a kind have the same voice
    src.playbackRate.value = .97 + .06 * rnd();
    const long = held.buffer.duration * rounds / src.playbackRate.value;
    if (rounds > 1) {
      src.loop = true;
      src.start(now);
      src.stop(now + long);
    } else src.start(now, voice.shared ? edges(held.buffer)[0] : 0);
    return long;
  }

  function beds(list, ear, room) {
    const held = c => c.level + (playing.has(c.key) ? HOLD : 0);
    const count = {};
    const chosen = list.filter(c => c.voice.bed).sort((a, b) => held(b) - held(a))
      .filter(c => (count[c.voice.id] = (count[c.voice.id] || 0) + 1) <= c.voice.most).slice(0, room);
    const keys = new Set(chosen.map(c => c.key));
    for (const slot of [...playing.values()]) if (slot.voice.bed && !keys.has(slot.key)) stop(slot);
    return chosen;
  }

  function calls(list, ear, cap) {
    const now = ctx.currentTime;
    for (const c of list) {
      const { voice, key } = c;
      if (voice.bed) continue;
      const pause = (voice.every || 0) / max(.15, c.strength);
      let t = due.get(key);
      if (!t) due.set(key, t = { at: voice.once ? now : now + pause * rnd() });
      t.seen = now;
      if (now < t.at || playing.has(key) || sounding() >= cap) continue;
      if ([...playing.values()].filter(s => s.voice === voice).length >= voice.most) continue;
      const held = bank.get(voice);
      if (!held) continue;
      const long = start(c, ear, held);
      t.at = voice.once ? Infinity : now + long + pause * (.6 + .8 * rnd());
    }
    for (const [key, t] of due) if (now - t.seen > FORGET && t.at !== Infinity) due.delete(key);
    while (due.size > 200) due.delete(due.keys().next().value);
  }

  return {
    get sounding() { return sounding(); },
    playing,
    /** list: from schedule(). ear: { x, z, right: [x, z] }. low: weak device. inside: 0 in the open, 1 behind walls or in a car */
    play(list, ear, { low = false, inside = 0, soft = 1 } = {}) {
      const cap = low ? CAP_LOW : CAP;
      ramp(bus.gain, state, 'g', soft * (1 - .65 * inside), .2);
      ramp(muffle.frequency, state, 'f', inside ? 1100 : 18000, .2);
      const chosen = beds(list, ear, low ? BEDS_LOW : BEDS);
      const now = new Map(list.map(c => [c.key, c]));
      for (const slot of [...playing.values()]) {
        const c = now.get(slot.key);
        if (c) place(slot, c, ear, slot.voice.bed ? .5 : .2);
        // a bird that has moved on finishes its round
        else if (hypot(slot.c.x - ear.x, slot.c.z - ear.z) > slot.c.d + LEFT) stop(slot);
      }
      bank.work([...chosen, ...list.filter(c => !c.voice.bed)].map(c => c.voice), new Set([...playing.values(), ...fading].map(s => s.voice.id)));
      // one source after another when the device turns weak
      for (const slot of [...playing.values()].slice(0, max(0, sounding() - cap))) stop(slot);
      for (const c of chosen) {
        const held = !playing.has(c.key) && sounding() < cap && bank.get(c.voice);
        if (held) start(c, ear, held);
      }
      calls(list, ear, cap);
    },
    silence() {
      for (const slot of [...playing.values()]) stop(slot);
    },
    dispose() {
      ended = true;
      this.silence();
      due.clear();
      if (!sounding()) muffle.disconnect();
    },
  };
}
