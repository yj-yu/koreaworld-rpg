// The buffers of the voices: drawn when they are first wanted, at most SLICE ms in one look, and never more than ROOM bytes of them. The one that was wanted
// longest ago makes room; one that is wanted now or sounding stays, and the newcomer waits.
import { createTrack, finish, random } from './synth/tools.js';
import { bytesOf } from './voices.js';

export const ROOM = 1.1e6; // bytes
export const SLICE = 2;    // ms

/** Draws a voice: a generator that answers { data, loud }. Pure */
export function* draw(voice) {
  let seed = 7;
  for (const c of voice.id) seed = seed * 31 + c.charCodeAt(0) >>> 0;
  const track = createTrack({ ...voice, loop: voice.bed });
  yield* voice.draw(track, random(seed));
  const loud = yield* finish(track);
  return { data: track.data, loud };
}

export function createBank({ ctx, sample = () => null, clock = () => performance.now() }) {
  const held = new Map(); // id -> { buffer, loud, bytes }, the one wanted last at the end
  const stats = { bytes: 0, drawn: 0, ms: 0 };
  let job = null; // { voice, steps }

  /** Makes room for a voice. busy: ids that have to stay */
  function room(voice, busy) {
    const need = bytesOf(voice);
    for (const [id, h] of held) {
      if (stats.bytes + need <= ROOM) return true;
      if (busy.has(id)) continue;
      held.delete(id);
      stats.bytes -= h.bytes;
    }
    return stats.bytes + need <= ROOM;
  }

  function keep(voice, { data, loud }) {
    const buffer = ctx.createBuffer(1, data.length, voice.rate);
    buffer.getChannelData(0).set(data);
    held.set(voice.id, { buffer, loud, bytes: bytesOf(voice) });
    stats.drawn++;
  }

  return {
    stats,
    /** { buffer, loud } or null while it is not there */
    get(voice) {
      if (voice.shared) {
        const buffer = sample(voice.shared);
        return buffer && { buffer, loud: .12 };
      }
      return held.get(voice.id) || null;
    },
    /** voices: wanted now, the most important first. busy: ids that are sounding */
    work(voices, busy = new Set()) {
      const from = clock();
      const stay = new Set(busy);
      for (const v of voices) stay.add(v.id);
      for (const v of voices) {
        const h = held.get(v.id);
        if (!h) continue;
        held.delete(v.id);
        held.set(v.id, h);
      }
      for (const v of voices) if (v.shared) sample(v.shared); // asks for the recording
      do {
        if (!job) {
          const voice = voices.find(v => !v.shared && !held.has(v.id) && room(v, stay));
          if (!voice) break;
          stats.bytes += bytesOf(voice); // counted from the beginning
          job = { voice, steps: draw(voice) };
        }
        const { done, value } = job.steps.next();
        if (!done) continue;
        keep(job.voice, value);
        job = null;
      } while (clock() - from < SLICE);
      stats.ms = Math.max(stats.ms, clock() - from);
    },
    clear() {
      held.clear();
      job = null;
      stats.bytes = 0;
    },
    has: id => held.has(id),
  };
}
