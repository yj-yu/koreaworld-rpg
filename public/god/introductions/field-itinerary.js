import { doorPairs, railTime } from './field-metro.js';
import { sight } from './field-course.js';

// Walking metres and stops add exactly. Recompute the estimate from
// integer totals to avoid losing ties to accumulated rounding errors.
function elapsed({ walk, stops, changes, entries }) {
  return railTime(walk, stops, entries ? changes + 1 : 0) +
    Math.max(0, entries - 1) * railTime(0, 0, 1);
}

const criteria = ['walk', 'changes', 'entries', 'seconds'];
const dominates = (a,b) => criteria.every(k => a[k] <= b[k]);
function offer(set, item) {
  if (set.some(other => dominates(other,item))) return;
  for (let i = set.length - 1; i >= 0; i--) {
    if (dominates(item,set[i])) set.splice(i,1);
  }
  set.push(item);
}

const delay = () => new Promise(resolve => setTimeout(resolve, 0));

export async function trailOptions(index, points, options = {}) {
  const { limit = 1200, changes = 2, closed = new Set(), active = () => true,
    progress = () => {}, pause = delay } = options;
  if (!Array.isArray(points) || points.length < 2 || points.length > 6 ||
      points.some(p => !Number.isFinite(p?.lat) || !Number.isFinite(p?.lon)) ||
      !Number.isInteger(limit) || limit < 0 || limit > 3000 ||
      !Number.isInteger(changes) || changes < 0 || changes > 3) return null;
  const result = [];
  const settings = { limit, changes, closed: new Set(closed) };
  let since = performance.now();
  for (let i = 1; i < points.length; i++) {
    if (!active()) return null;
    const from = points[i-1], to = points[i];
    const walk = Math.ceil(sight(from, to).metres);
    const direct = { entries: 0, changes: 0, stops: 0, walk, seconds: railTime(walk,0,0), legs: [] };
    const rail = [];
    progress(i, points.length - 1);
    for (const group of doorPairs(index, from, to, settings)) {
      for (const ride of group) {
        const item = { ...ride, entries: 1, walk: Math.ceil(ride.walk) };
        item.seconds = elapsed(item);
        offer(rail, item);
      }
      if (performance.now() - since >= 12) {
        await pause();
        if (!active()) return null;
        since = performance.now();
      }
    }
    // Keep the two modes separate so players can insist on using a train
    // even where it loses to walking on every measure.
    result.push([direct, ...rail]);
  }
  return active() ? result : null;
}

export function planTrail(options, settings = {}) {
  const { modes = [], walk = Infinity, changes = Infinity, entries = Infinity, minutes = Infinity,
    goal = 'seconds' } = settings;
  if (!options?.length || !criteria.includes(goal) ||
      [walk,changes,entries,minutes].some(x => !(x >= 0))) return null;
  let plans = [{ walk: 0, stops: 0, changes: 0, entries: 0, seconds: 0, steps: [] }];
  for (const [i, choices] of options.entries()) {
    const next = [];
    for (const choice of choices) {
      if (modes[i] === 'walk' && choice.entries || modes[i] === 'rail' && !choice.entries) continue;
      for (const prev of plans) {
        const p = { walk: prev.walk + choice.walk, stops: prev.stops + choice.stops,
          changes: prev.changes + choice.changes, entries: prev.entries + choice.entries };
        if (p.walk > walk || p.changes > changes || p.entries > entries) continue;
        p.seconds = elapsed(p);
        if (p.seconds > minutes * 60) continue;
        p.steps = [...prev.steps, choice];
        offer(next,p);
      }
    }
    if (!next.length) return { failed: i, plans: [] };
    plans = next;
  }
  plans.sort((a,b) => a[goal] - b[goal] || a.seconds - b.seconds || a.walk - b.walk ||
    a.changes - b.changes || a.entries - b.entries);
  return { failed: null, plans };
}

// Report the cheapest repair on each axis while preserving every other
// constraint. Some conflicts cannot be repaired by a single relaxation.
export function relaxTrail(options, settings) {
  const fixes = [];
  for (const key of ['walk','changes','entries','minutes']) {
    if (!Number.isFinite(settings[key])) continue;
    const goal = key === 'minutes' ? 'seconds' : key;
    const p = planTrail(options, { ...settings, [key]: Infinity, goal }).plans[0];
    if (p) fixes.push({ key, value: key === 'minutes' ? Math.ceil(p.seconds / 60) : p[key] });
  }
  for (const [i,mode] of (settings.modes ?? []).entries()) {
    if (mode !== 'walk' && mode !== 'rail') continue;
    const modes = settings.modes.slice();
    modes[i] = 'auto';
    if (planTrail(options, { ...settings, modes }).plans.length) fixes.push({ key: 'mode', value: i });
  }
  return fixes;
}
