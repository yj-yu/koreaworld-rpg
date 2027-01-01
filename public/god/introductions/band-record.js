import { SONG_BEATS } from '../../journey/busk-core.js';
import { nights, trace, ready } from './band-walk.js';
import { clap, crowd, cues } from './band-score.js';

export const codeLimit = 720;
const resolution = 1000;
export function take() {
  const taps = [], hits = new Map();
  function press(beat) {
    if (!Number.isFinite(beat) || beat < 0 || beat >= SONG_BEATS) return null;
    const tick = Math.round(beat * resolution);
    if (tick <= taps.at(-1)) return null;
    const value = clap(hits, tick / resolution);
    if (value) taps.push(tick);
    return value;
  }
  return { taps, hits, press };
}

// The recording carries walking decisions and successful tap times.
// Rebuild the cast, rehearsal bonus, streak and attendance locally.
// This is a friendly replay format, not an authenticated leaderboard.
export function recording(index, ids, taps) {
  if (!Number.isInteger(index) || !nights[index] || !Array.isArray(taps) || taps.length > cues.length) return null;
  const night = nights[index];
  const path = trace(night, ids);
  if (!path || !ready(night, path.at(-1))) return null;
  const session = take();
  for (const tick of taps) {
    if (!Number.isInteger(tick) || !session.press(tick / resolution)) return null;
  }
  const state = path.at(-1);
  const code = 'BAND1' + JSON.stringify([index, ids, session.taps]);
  if (code.length > codeLimit) return null;
  const stats = crowd(state, session.hits, SONG_BEATS);
  return { index, state, path, ids: ids.slice(), ...sessionData(session), code, stats };
}

function sessionData(session) {
  const { hits, taps } = session;
  const offsets = cues.map(() => null);
  for (const tick of taps) {
    const bar = Math.floor(tick / (4 * resolution));
    offsets[bar] = tick - cues[bar] * resolution;
  }
  return { hits, taps, offsets };
}

export function readRecording(input) {
  if (typeof input !== 'string' || input.length > codeLimit) return null;
  const code = input.trim();
  if (!code.startsWith('BAND1[')) return null;
  let row;
  try { row = JSON.parse(code.slice(5)); } catch { return null; }
  if (!Array.isArray(row) || row.length !== 3) return null;
  const result = recording(...row);
  return result?.code === code ? result : null;
}

export function compare(a, b) {
  return b.stats.points - a.stats.points || b.stats.streak - a.stats.streak ||
    b.stats.listeners - a.stats.listeners || a.state.walked - b.state.walked;
}

export function album() {
  const recent = [];
  const best = new Map();
  function keep(record) {
    const item = readRecording(record?.code);
    if (!item) return false;
    const prior = recent.indexOf(item.code);
    if (prior >= 0) recent.splice(prior, 1);
    recent.unshift(item.code);
    if (recent.length > 8) recent.pop();
    const old = readRecording(best.get(item.index));
    if (old && compare(old, item) <= 0) return false;
    best.set(item.index, item.code);
    return true;
  }
  return {
    keep, latest: () => recent.map(readRecording),
    leaders: () => nights.map((_, i) => readRecording(best.get(i))).filter(Boolean),
  };
}

export function split(record, bar) {
  if (!Number.isInteger(bar) || bar < 0 || bar >= cues.length) return null;
  return {
    ...crowd(record.state, record.hits, (bar + 1) * 4),
    offset: record.offsets[bar], value: record.hits.get(bar) || 0,
  };
}

export function section(score, first, bars, speed = 1) {
  if (!Number.isInteger(first) || first < 0 || ![1, 2, 4].includes(bars) ||
      first + bars > cues.length || ![.5, .75, 1].includes(speed)) return null;
  const from = first * 4, to = from + bars * 4;
  const events = score.events.filter(e => e.beat >= from && e.beat < to).map(e =>
    ({ ...e, beat: e.beat - from, length: Math.min(e.length, to - e.beat) }));
  return { events, beats: to - from, bpm: score.bpm * speed, seconds: score.seconds / speed };
}

export function timing(offset, seconds) {
  return offset === null ? null : Math.round(offset * seconds);
}

export function focusBars(record, bars = 4) {
  if (![1, 2, 4].includes(bars)) return null;
  let first = 0, worst = Infinity;
  for (let i = 0; i <= cues.length - bars; i++) {
    let total = 0;
    for (let j = i; j < i + bars; j++) total += record.hits.get(j) || 0;
    if (total < worst) {
      first = i;
      worst = total;
    }
  }
  return first;
}
