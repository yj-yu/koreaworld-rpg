import { assess, compare, priorities } from './tour-coach.js';
import { dates } from './tour-dates.js';
import { inspectRescue, rescue } from './tour-rescue.js';
import { cast } from './tour-booking.js';
import { take } from './band-record.js';
import { crowd, cues } from './band-score.js';
import { SONG_BEATS } from '../../journey/busk-core.js';

export const codeLimit = 5000;
const ids = group => group.members.map(m => m.ids);

// A completed incident rehearsal neither replaces the ordinary tour
// booking nor earns the ordinary booking's undelayed score.
export function drill(db, index, original, id, delay) {
  const job = dates[index];
  if (!Number.isInteger(index) || !job) return null;
  const run = rescue(db, job, original, id, delay);
  if (!run) return null;
  const blank = () => job.crew.map(() => null);
  let picks = blank(), priority = 'cost';
  const undo = [], redo = [];
  const ranks = new Map();
  function update(next) {
    if (next.every((v, i) => v === picks[i])) return false;
    undo.push(picks);
    if (undo.length > 40) undo.shift();
    redo.length = 0;
    picks = next;
    return true;
  }
  function travel(from, to) {
    if (!from.length) return false;
    to.push(picks);
    picks = from.pop();
    return true;
  }
  function lock(i, choice) {
    if (!Number.isInteger(i) || !job.crew[i] || (choice !== null && !run.lists[i].includes(choice))) return false;
    const next = picks.slice();
    next[i] = choice;
    return update(next);
  }
  function proposal() {
    if (!ranks.has(picks)) {
      if (ranks.size >= 10) ranks.delete(ranks.keys().next().value);
      ranks.set(picks, run.options(picks));
    }
    const { affordable, minimum } = ranks.get(picks);
    return { minimum, teams: affordable.slice().sort((a, b) => compare(a, b, priority)) };
  }
  function apply(i) {
    if (!Number.isInteger(i)) return false;
    const team = proposal().teams[i];
    return !!team && update(team.members.slice());
  }
  function review() {
    if (picks.some(v => !v)) return null;
    return inspectRescue(db, job, original, id, delay, picks.map(p => p.ids));
  }
  function reason() {
    const roles = picks.filter(p => p?.role).map(p => p.role);
    if (new Set(roles).size !== roles.length) return 'repeat';
    if (picks.every(Boolean) && roles.length < 2) return 'unfilled';
    const { minimum } = proposal();
    if (!Number.isFinite(minimum)) return 'stranded';
    if (minimum > job.budget) return 'money';
    return picks.every(Boolean) ? 'done' : 'open';
  }
  return {
    run, job, lock, apply, proposal, review, reason,
    get priority() { return priority; },
    sort(key) { if (priorities.includes(key)) priority = key; },
    get picks() { return picks.slice(); },
    get canUndo() { return !!undo.length; }, get canRedo() { return !!redo.length; },
    undo: () => travel(undo, redo), redo: () => travel(redo, undo), clear: () => update(blank()),
  };
}

export function report(db, index, original, id, delay, revised, taps) {
  if (!Number.isInteger(index) || !dates[index] || !Array.isArray(taps) || taps.length > cues.length) return null;
  const result = inspectRescue(db, dates[index], original, id, delay, revised);
  if (!result || assess(result.event.board, dates[index], original)?.complete) return null;
  const claps = take();
  for (const t of taps) if (!Number.isInteger(t) || !claps.press(t / 1000)) return null;
  const stage = cast(dates[index], result.group);
  const stats = crowd(stage, claps.hits, SONG_BEATS);
  const key = JSON.stringify([db.sample, db.hash, index, ids(result.base), id, delay]);
  const code = 'SOS1' + JSON.stringify([db.sample, db.hash, index, ids(result.base), id, delay, ids(result.group), claps.taps]);
  if (code.length > codeLimit) return null;
  return { index, ...result, stats, hits: claps.hits, stage, key, code };
}

export function readReport(db, input) {
  if (typeof input !== 'string' || input.length > codeLimit) return null;
  const code = input.trim();
  if (!code.startsWith('SOS1[')) return null;
  let row;
  try { row = JSON.parse(code.slice(4)); } catch { return null; }
  if (!Array.isArray(row) || row.length !== 8 || row[0] !== db.sample || row[1] !== db.hash) return null;
  const record = report(db, ...row.slice(2));
  return record?.code === code ? record : null;
}

export function compareDrill(a, b) {
  if (a.key !== b.key) return null;
  return a.group.cost - b.group.cost || b.stats.points - a.stats.points ||
    b.group.margin - a.group.margin || a.group.minutes - b.group.minutes;
}
