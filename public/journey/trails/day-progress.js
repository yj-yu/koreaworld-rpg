import { finished } from './journal.js';

// The trail journal owns every earned metre. A plan stores no progress of
// its own and cannot unlock a later part of a partially walked stage.
export function dayProgress(day, legs) {
  let walked = 0, resume = null;
  for (const section of day.legs) {
    const { row, offset, target, length } = section;
    const record = legs[row.key];
    const done = finished(row, record);
    const valid = record?.revision === row.revision && Number.isSafeInteger(record.at) && record.at <= length;
    const at = done ? length : valid ? Math.max(0, record.at) : 0;
    walked += Math.max(0, Math.min(at, target ?? length) - offset);
    if (!resume && !done && (target == null || at < target)) {
      resume = { row, at, missing: Math.max(0, offset - at) };
    }
  }
  return { walked: Math.min(day.length, walked), resume, complete: !resume };
}

export function dayGoal(days, ordinal, anchor) {
  const { legs, breakAt, lookout, duration, travel } = days[ordinal - 1];
  const { row, target } = legs.at(-1);
  const first = legs[0].row;
  return {
    anchor, ordinal, total: days.length, key: row.key, revision: row.revision, target,
    first: first.part, last: row.part, firstOffset: legs[0].offset,
    suggestions: [duration > travel && breakAt, lookout].filter(Boolean)
  };
}

export function sameGoal(a, b) {
  return a === b || !!a && !!b && a.anchor === b.anchor && a.key === b.key &&
    a.revision === b.revision && a.ordinal === b.ordinal && a.total === b.total &&
    a.target === b.target && a.first === b.first && a.firstOffset === b.firstOffset;
}

// Resolve at most two hints when a stage starts. Reaching a turnoff only
// offers a detour. The walker's proximity checks still own all discoveries.
export function approachHints(goal, line, state) {
  const candidates = [];
  for (const hint of goal?.suggestions ?? []) {
    if (hint.key !== line.row.key || hint.local < state.at) continue;
    const spot = line.stops.find(s => s.id === hint.id && s.kind === hint.kind);
    if (!spot || state.seen.includes(spot.id)) continue;
    candidates.push(spot);
  }
  candidates.sort((a, b) => a.at - b.at);
  let next = 0;
  return current => {
    while (next < candidates.length) {
      const spot = candidates[next];
      if (spot.at - current.at > 65) break;
      next++;
      if (current.at > spot.at + 5 || current.seen.includes(spot.id)) continue;
      return spot.kind === 'viewpoint' ? '추천 전망대 갈림점이 가까워요.' : '계획한 휴식 지점이 가까워요.';
    }
    return null;
  };
}

// Never allow stale or cross-run boundaries to control another trip.
export function validGoal(goal, row, chain) {
  if (!goal) return false;
  const end = chain.find(item => item.key === goal.key);
  if (!end || end.revision !== goal.revision || end.part !== goal.last ||
      !Number.isInteger(goal.first) || goal.first < 1 || goal.first > row.part ||
      row.part > goal.last || row.key.replace(/-\d+$/, '-' + end.part) !== end.key) return false;
  return goal.target === null ||
    Number.isSafeInteger(goal.target) && goal.target > 0 && goal.target < end.length - 8;
}

export function reached(goal, row, state) {
  return goal && goal.key === row.key && goal.revision === row.revision &&
    (state.day != null || goal.target != null && state.at >= goal.target);
}

export function remaining(goal, row, at, chain) {
  if (!validGoal(goal, row, chain)) return null;
  let length = -at;
  for (const item of chain) {
    if (item.part < row.part || item.part > goal.last) continue;
    length += item.part === goal.last ? goal.target ?? item.length : item.length;
  }
  return Math.max(0, length);
}
