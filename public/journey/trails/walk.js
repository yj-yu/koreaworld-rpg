import { discover } from './guidance.js';
import { distance, bearing } from './line.js';

export function begin(line, kept) {
  const compatible = kept?.revision === line.row.revision;
  const at = compatible && Number.isSafeInteger(kept.at) && kept.at >= 0 && kept.at <= line.length ? kept.at : 0;
  const done = compatible && at === Math.floor(line.length) && Number.isSafeInteger(kept.day) && kept.day > 0 && kept.day < 1000000;
  const seen = compatible && Array.isArray(kept.seen) ? kept.seen : [];
  return {
    at: done ? line.length : at,
    day: done ? kept.day : null,
    seen: line.stops.filter(s => s.kind === 'viewpoint' && seen.includes(s.id)).map(s => s.id),
    last: null,
    reason: done ? 'done' : at ? 'resume' : 'start'
  };
}
export function record(line, state) {
  return { revision: line.row.revision, at: Math.floor(state.at), day: state.day, seen: [...state.seen] };
}
export function heading(line, at) {
  const here = line.point(at), ahead = line.point(at + 30);
  const rise = ahead.height - here.height;
  const grade = ahead.at - here.at >= 20 ? Math.round(100 * rise / (ahead.at - here.at)) : null;
  return { here, ahead, grade, turn: nextTurn(line, at), bearing: bearing(here, ahead) };
}

// Keep the full preview on the map. Only the six samples from 10 to
// 35 m can trigger a walking alert, which needs neither grade nor heading.
export function nextTurn(line, at, limit = Infinity) {
  let turn = null;
  for (let s = at + 10; s + 12 < Math.min(at + 105, line.length) && s <= at + limit; s += 5) {
    const mid = line.point(s);
    const change = (bearing(mid, line.point(s + 16)) - bearing(line.point(s - 16), mid) + 540) % 360 - 180;
    if (Math.abs(change) >= 38) {
      turn = { in: Math.round(s - at), side: Math.abs(change) > 145 ? 'back' : change > 0 ? 'right' : 'left' };
      break;
    }
  }
  return turn;
}

// A sample may only extend the already walked prefix. No active sampling
// history survives a pause, actor switch, invalid travel mode or long gap.
export function step(line, prev, { pos, mode, time, day }) {
  if (prev.day !== null) return prev;
  const bike = line.row.group === 'cycle';
  const stop = reason => ({ at: prev.at, seen: prev.seen, day: null, last: null, reason });
  if (!pos || !Number.isFinite(time) || !Number.isSafeInteger(day)) return stop('waiting');
  if (mode !== 'foot' && !(bike && mode === 'cycle')) return stop('mode');
  if (![pos.lat, pos.lon].every(Number.isFinite)) return stop('waiting');
  const dt = prev.last ? (time - prev.last.time) / 1000 : 0;
  const last = dt > 0 && dt <= 4 ? prev.last : null;
  const moved = last ? distance(last, pos) : 0;
  if (last && moved > (mode === 'cycle' ? 22 : 11) * dt + 2) return stop('jump');
  const start = line.point(prev.at);
  const radius = prev.at === 0 ? 12 : 18;
  function detour() {
    if (!prev.at && !last) return stop('start');
    const earlier = line.match(pos, 0, prev.at, prev.at);
    if (earlier && earlier.d <= 18 && prev.at - earlier.at > 18) {
      return { ...stop('retrace'), backAt: earlier.at };
    }
    // A lookout may be mapped up to 60 m off the path. A short walking
    // excursion can discover it but cannot extend the certified prefix.
    if ((last || prev.excursion) && distance(start, pos) < 90) {
      return { ...stop('return'), excursion: true, seen: discover(line, prev.at, prev.seen, pos) };
    }
    return { ...stop('return'), excursion: false };
  }
  if (!last && distance(start, pos) > radius) return detour();
  // Along-track distance exceeds the direct chord at sharp bends. Allow
  // one bounded sample of catch-up after a restart or a tight switchback.
  const speedLimit = mode === 'cycle' ? 22 : 11;
  const allowance = last ? Math.min(speedLimit * dt + 2, 2 * moved + 5) + (last.offset || 0) : 0;
  const hit = line.match(pos, prev.at - 28, prev.at + allowance + (last ? 0 : radius), prev.at + moved);
  if (!hit || hit.d > 20) return detour();
  // The first fix only anchors the player. Reopening or standing still never
  // advances the certificate, even on overlapping sections.
  const at = last && moved >= .02 ? Math.max(prev.at, hit.at) : prev.at;
  const done = line.length - at <= 8 && distance(pos, line.points.at(-1)) <= 9;
  const seen = discover(line, at, prev.seen, pos);
  return {
    at: done ? line.length : at, day: done ? day : null, seen,
    last: done ? null : { lat: pos.lat, lon: pos.lon, time, offset: Math.max(0, hit.at - at) },
    reason: done ? 'done' : 'on'
  };
}
