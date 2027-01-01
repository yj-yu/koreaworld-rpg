import { assess, compare, passes, priorities, solutions } from './tour-coach.js';
import { dates } from './tour-dates.js';
import { take } from './band-record.js';
import { crowd, cues } from './band-score.js';
import { SONG_BEATS } from '../../journey/busk-core.js';

export const ticketLimit = 2600;
export const cast = (job, group) => ({
  mask: job.crew.reduce((m, p) => m | (1 << p.part), 0),
  practiced: group.margin >= 15,
});

export function encores(db, index, picks, taps) {
  const job = dates[index];
  if (!Number.isInteger(index) || !job || !Array.isArray(taps) || taps.length > cues.length) return null;
  const group = assess(db, job, picks);
  if (!group?.complete) return null;
  const stage = cast(job, group);
  const claps = take();
  for (const tick of taps) {
    if (!Number.isInteger(tick) || !claps.press(tick / 1000)) return null;
  }
  const ids = group.members.map(p => p.ids);
  const stats = crowd(stage, claps.hits, SONG_BEATS);
  const code = 'GIG1' + JSON.stringify([db.sample, db.hash, index, ids, claps.taps]);
  if (code.length > ticketLimit) return null;
  return { index, group, stage, stats, ids, taps: claps.taps, hits: claps.hits, code };
}

export function readGig(db, input) {
  if (typeof input !== 'string' || input.length > ticketLimit) return null;
  const code = input.trim();
  if (!code.startsWith('GIG1[')) return null;
  let data;
  try { data = JSON.parse(code.slice(4)); } catch { return null; }
  if (!Array.isArray(data) || data.length !== 5 || data[0] !== db.sample || data[1] !== db.hash) return null;
  const result = encores(db, data[2], data[3], data[4]);
  return result?.code === code ? result : null;
}

export function compareShow(a, b) {
  return b.stats.points - a.stats.points || b.stats.streak - a.stats.streak ||
    b.stats.listeners - a.stats.listeners || compare(a.group, b.group, 'cost');
}

// Completed itineraries are deliberately separate from the draft. A
// player can test an alternative without losing the best performance.
export function booking(db, index, restored = null) {
  const job = dates[index];
  let offers;
  const lists = () => offers ||= job.crew.map((_, i) => passes(db, job, i));
  const empty = () => job.crew.map(() => null);
  const history = [], future = [];
  let picks = empty(), best = null, last = null, cached, whole;
  let delay = 0, priority = 'cost';
  const clone = ids => ids.map(row => row && [row[0], row[1].slice(), row[2].slice()]);
  if (restored) {
    const { states, cursor, recent, high } = restored;
    if (!Array.isArray(states) || states.length > 41 || !Number.isInteger(cursor) || cursor < 0 ||
        cursor >= states.length || !priorities.includes(restored.priority) ||
        !Number.isInteger(restored.delay) || restored.delay < 0 || restored.delay > 360 ||
        states.some(row => !assess(db, job, row))) throw new RangeError('Invalid tour draft');
    if (high !== null || recent !== null) {
      best = readGig(db, high);
      last = readGig(db, recent);
      if (best?.index !== index || last?.index !== index || compareShow(best, last) > 0) {
        throw new RangeError('Invalid tour results');
      }
    }
    priority = restored.priority;
    delay = restored.delay;
    history.push(...states.slice(0, cursor).map(clone));
    picks = clone(states[cursor]);
    future.push(...states.slice(cursor + 1).reverse().map(clone));
  }
  function snapshot() {
    return {
      states: [...history, picks, ...future.slice().reverse()].map(clone), cursor: history.length,
      priority, delay, high: best?.code ?? null, recent: last?.code ?? null,
    };
  }
  function install(ids) {
    if (!assess(db, job, ids) || JSON.stringify(ids) === JSON.stringify(picks)) return false;
    history.push(picks);
    if (history.length > 40) history.shift();
    future.length = 0;
    picks = clone(ids);
    cached = null;
    return true;
  }
  function change(i, pass) {
    if (!Number.isInteger(i) || !job.crew[i] || (pass !== null && pass?.i !== i)) return false;
    const ids = picks.slice();
    ids[i] = pass?.ids ?? null;
    return install(ids);
  }
  function options(reset = false) {
    if (reset || picks.every(v => v === null)) return whole ||= solutions(lists());
    if (!cached) {
      const fixed = empty();
      for (const p of assess(db, job, picks).members) fixed[p.i] = p;
      cached = solutions(lists(), fixed);
    }
    return cached;
  }
  function plans(reset = false) {
    const all = options(reset);
    const affordable = all.filter(g => g.cost <= job.budget);
    const within = affordable.filter(g => g.margin >= delay).sort((a, b) => compare(a, b, priority));
    const cheapest = all.reduce((n, g) => Math.min(n, g.cost), Infinity);
    const safest = affordable.reduce((n, g) => Math.max(n, g.margin), -1);
    return { within, cheapest, safest };
  }
  function travel(source, destination) {
    if (!source.length) return false;
    destination.push(picks);
    picks = source.pop();
    cached = null;
    return true;
  }
  function finish(taps) {
    const result = encores(db, index, picks, taps);
    if (!result || result.group.margin < delay) return null;
    last = result;
    if (!best || compareShow(result, best) < 0) best = result;
    return result;
  }
  return {
    job, plans, change, install, finish, snapshot,
    get lists() { return lists(); },
    get picks() { return clone(picks); },
    get current() { return assess(db, job, picks); },
    get best() { return best; }, get last() { return last; },
    get priority() { return priority; },
    prefer(key) { if (priorities.includes(key)) priority = key; },
    get delay() { return delay; },
    protect(minutes) { if (Number.isInteger(minutes) && minutes >= 0 && minutes <= 360) delay = minutes; },
    get canUndo() { return !!history.length; }, get canRedo() { return !!future.length; },
    undo: () => travel(history, future), redo: () => travel(future, history),
    clear: () => install(empty()),
  };
}
