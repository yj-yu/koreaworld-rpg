import { songFor } from '../../journey/busk-core.js';
import { arrangeSong } from './band-score.js';

export const maxClips = 8;
export const tempos = [72, 84, 90, 96, 102, 108, 120];
export const lengths = [1, 2, 4, 8, 16];
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
export const library = book => new Map(book.stops.filter(s => s.heard).map(s => [s.id, s]));

export function excerpt(stop) {
  return { id: stop.id, from: 0, bars: 16, mask: 9, shift: 0 };
}

function valid(shelf, clip) {
  return !!clip && shelf.has(clip.id) && lengths.includes(clip.bars) &&
    integer(clip.from, 0, 16 - clip.bars) && integer(clip.mask, 1, 63) && integer(clip.shift, -5, 5);
}

// All clips run on a common beat grid, so even a mix of slow and fast
// street shows has no gap or accumulated rounding error at the joins.
export function compile(day, shelf, tape) {
  if (!tempos.includes(tape.bpm) || !Array.isArray(tape.clips) || !tape.clips.length ||
      tape.clips.length > maxClips || !tape.clips.every(c => valid(shelf, c))) return null;
  const events = [], sections = [];
  let beats = 0;
  for (const clip of tape.clips) {
    const stop = shelf.get(clip.id);
    const song = songFor(stop.name + '|' + day);
    const start = clip.from * 4, end = start + clip.bars * 4;
    sections.push({ stop, start: beats, end: beats + end - start, clip: { ...clip } });
    const score = arrangeSong(song, clip);
    for (const e of score.events) {
      if (e.beat < start || e.beat >= end) continue;
      events.push({
        ...e, beat: beats + (e.beat - start), length: Math.min(e.length, end - e.beat),
        pitch: e.pitch + (e.part === 2 || e.part === 5 ? 0 : clip.shift),
      });
    }
    beats += end - start;
  }
  return { events, sections, bpm: tape.bpm, seconds: 60 / tape.bpm, beats };
}

export function editor(day, shelf) {
  let current = { bpm: 96, clips: [] };
  const back = [], forward = [];
  function edit(next) {
    if (next.clips.length > maxClips || !next.clips.every(c => valid(shelf, c)) ||
        !tempos.includes(next.bpm) || JSON.stringify(current) === JSON.stringify(next)) return false;
    back.push(current);
    if (back.length > 40) back.shift();
    current = next;
    forward.length = 0;
    return true;
  }
  function put(i, clip) {
    if (!integer(i, 0, current.clips.length)) return false;
    const clips = current.clips.slice();
    clips[i] = { ...clip };
    return edit({ ...current, clips });
  }
  function move(i, to) {
    if (!integer(i, 0, current.clips.length - 1) || !integer(to, 0, current.clips.length - 1)) return false;
    const clips = current.clips.slice();
    clips.splice(to, 0, ...clips.splice(i, 1));
    return edit({ ...current, clips });
  }
  function drop(i) {
    return edit({ ...current, clips: current.clips.filter((_, k) => i !== k) });
  }
  function travel(src, dest) {
    if (!src.length) return false;
    dest.push(current);
    current = src.pop();
    return true;
  }
  function single(clip) {
    return compile(day, shelf, { bpm: shelf.get(clip.id)?.bpm, clips: [clip] });
  }
  return {
    put, move, drop, single,
    restore(record) {
      if (record.day !== day || !compile(day, shelf, record.tape)) return false;
      return edit({ bpm: record.tape.bpm, clips: record.tape.clips.map(c => ({ ...c })) });
    },
    clear: () => edit({ ...current, clips: [] }),
    tempo: bpm => edit({ ...current, bpm }),
    undo: () => travel(back, forward),
    redo: () => travel(forward, back),
    get canUndo() { return !!back.length; },
    get canRedo() { return !!forward.length; },
    get tape() { return { ...current, clips: current.clips.map(c => ({ ...c })) }; },
    score: () => compile(day, shelf, current),
  };
}

// Keep the edit stack when navigating around the same notebook. New
// visits add to the shelf without invalidating a mix already in progress.
const sessions = new WeakMap();
export function session(guide, book) {
  let saved = sessions.get(guide);
  const shelf = library(book);
  if (saved?.day !== book.day) {
    const work = editor(book.day, shelf);
    saved = { day: book.day, shelf, work, results: new Map() };
    sessions.set(guide, saved);
  } else {
    for (const [id, stop] of shelf) saved.shelf.set(id, stop);
  }
  return saved;
}
