import { songFor, SONG_BEATS } from '../../journey/busk-core.js';
import { has, roster } from './band-walk.js';

// Adapt the game's procedural busker tune. Keep the melody on the
// guitar. The bowed part answers in the gaps between the main phrases.
export function arrange(index, state) {
  return arrangeSong(songFor('neighbourhood/' + index), state);
}

export function arrangeSong(song, state) {
  const events = [];
  function note(part, beat, pitch, length, level) {
    if (has(state, part)) events.push({ part, beat, pitch, length: Math.min(length, song.beats - beat), level });
  }
  for (const [beat, pitch, length, strength, type] of song.notes) {
    if (type === 'm') {
      note(0, beat, pitch, length, strength);
      if (beat % 4 === 0 || beat % 4 === 3) note(1, beat, pitch - 12, beat % 4 === 0 ? 1.8 : .85, .55);
    } else {
      note(3, beat, pitch, length, strength);
      if (beat % 4 === 0) {
        const minor = beat % 16 === 8;
        for (const offset of [12, minor ? 15 : 16, 19]) note(4, beat + 1, pitch + offset, 1.7, .25);
      }
    }
  }
  for (let beat = 0; beat < song.beats; beat++) {
    note(2, beat, beat % 2 ? 55 : 43, .35, beat % 2 ? .52 : .8);
    note(5, beat + .5, 84 + song.key, .18, beat % 2 ? .24 : .14);
  }
  events.sort((a, b) => a.beat - b.beat || a.part - b.part);
  return { events, bpm: song.bpm, seconds: 60 / song.bpm, beats: song.beats };
}

export const cues = Array.from({ length: SONG_BEATS / 4 }, (_, i) => 2 + i * 4);
export function clap(hits, beat) {
  if (!Number.isFinite(beat) || beat < 0 || beat >= SONG_BEATS) return null;
  const i = Math.round((beat - 2) / 4);
  if (i < 0 || i >= cues.length || hits.has(i)) return null;
  const gap = Math.round(Math.abs(beat - cues[i]) * 1000) / 1000;
  if (gap > .55) return null;
  const value = gap <= .22 ? 2 : 1;
  hits.set(i, value);
  return value;
}

export function crowd(state, hits, beat) {
  const bars = Math.min(16, Math.max(0, Math.floor(beat / 4)));
  const members = roster(state).length;
  let points = 0, streak = 0, chain = 0;
  for (let i = 0; i < bars; i++) {
    const score = hits.get(i) || 0;
    points += score;
    chain = score ? chain + 1 : 0;
    streak = Math.max(streak, chain);
  }
  const listeners = Math.min(36, 1 + Math.floor(bars * (members + Number(state.practiced)) / 5) +
    Math.floor(points / 2) + Math.floor(streak / 4));
  return { listeners, points, streak, encore: bars === 16 && listeners >= 24 };
}
