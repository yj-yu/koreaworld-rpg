import { stages, cities, entry, exit } from './fan-stages.js';
import { journeys } from './tour-cover.js';

export const criteria = ['cost', 'home', 'rides', 'margin'];
const venueBit = id => 1 << cities.indexOf(id);
const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((id, i) => id === b[i]);

export function compareFan(a, b, goal = 'cost') {
  const value = {
    cost: a.cost - b.cost,
    home: a.at - b.at,
    rides: a.rides - b.rides,
    margin: b.margin - a.margin,
  };
  return value[goal] || value.cost || value.home || value.rides || value.margin || 0;
}

// The next departure window depends only on the last show. For the
// course finder, keep all non-dominated combinations of fare, number of
// boardings, cushion and (only on the last ride) arrival at home.
function dominates(a, b, home) {
  return a.cost <= b.cost && a.legs.length <= b.legs.length && a.margin >= b.margin &&
    (!home || a.end <= b.end);
}

export function fanMap(db) {
  const links = new Map();
  function options(from, to, open, close, home = false) {
    const key = [from, to, open, close, home].join('/');
    if (links.has(key)) return links.get(key);
    const list = [];
    if (open <= close) {
      if (from === to) list.push({
        ids: [], legs: [], start: open, end: open, cost: 0, margin: Infinity,
      });
      else list.push(...journeys(db, from, to, open, close));
    }
    list.sort((a, b) => a.cost - b.cost || a.end - b.end || a.legs.length - b.legs.length || b.start - a.start);
    const best = [];
    for (const link of list) {
      if (best.some(other => dominates(other, link, home))) continue;
      for (let i = best.length - 1; i >= 0; i--) if (dominates(link, best[i], home)) best.splice(i, 1);
      best.push(link);
    }
    const result = { list, best };
    links.set(key, result);
    return result;
  }
  return { options };
}

export function startFan(job) {
  return {
    city: job.home, at: job.start, cost: 0, rides: 0, mask: 0, visited: 0,
    margin: Infinity, rows: [], count: 0, done: false,
  };
}

export function choices(map, job, state, id, compact = false) {
  if (state.done) return { error: 'done', list: [] };
  const home = id === null;
  const target = stages[id];
  if (!home && (!Number.isInteger(id) || !target)) return { error: 'stage', list: [] };
  if (home && state.count !== job.count) return { error: 'more', list: [] };
  if (!home && state.count >= job.count) return { error: 'home', list: [] };
  if (!home && (state.visited & venueBit(target.venue))) return { error: 'seen', list: [] };
  if (home && (state.mask & job.parts) !== job.parts) return { error: 'parts', list: [] };
  if (home && job.must && !(state.visited & venueBit(job.must))) return { error: 'must', list: [] };
  const to = home ? job.home : target.venue;
  const due = home ? job.end : target.start - entry;
  if (due < state.at) return { error: 'late', list: [] };
  const offer = map.options(state.city, to, state.at, due, home);
  if (!offer.list.length) return { error: 'missing', list: [] };
  const safe = (compact ? offer.best : offer.list).filter(link => link.margin >= job.delay);
  if (!safe.length) return { error: 'delay', list: [] };
  const list = safe.filter(link => state.cost + link.cost <= job.budget);
  if (!list.length) return { error: 'budget', list, gap: safe[0].cost + state.cost - job.budget };
  return { error: null, list };
}

function take(state, job, id, link) {
  const home = id === null;
  const event = stages[id];
  return {
    city: home ? job.home : event.venue,
    at: home ? link.end : event.end + exit,
    cost: state.cost + link.cost,
    rides: state.rides + link.legs.length,
    mask: state.mask | (home ? 0 : event.mask),
    visited: state.visited | (home ? 0 : venueBit(event.venue)),
    margin: Math.min(state.margin, link.margin),
    rows: [...state.rows, { id, link }],
    count: state.count + Number(!home),
    done: home,
  };
}

export function traceFan(map, job, steps) {
  if (!Array.isArray(steps) || steps.length > job.count + 1) return null;
  let state = startFan(job);
  for (const step of steps) {
    if (!Array.isArray(step) || step.length !== 2) return null;
    const [id, ids] = step;
    const link = choices(map, job, state, id).list.find(option => same(ids, option.ids));
    if (!link) return null;
    state = take(state, job, id, link);
  }
  return state;
}

export const fanSteps = state => state.rows.map(({ id, link }) => [id, link.ids.slice()]);

function retain(list, state) {
  for (let i = list.length - 1; i >= 0; i--) {
    const other = list[i];
    if (other.cost <= state.cost && other.rides <= state.rides && other.margin >= state.margin) return;
    if (state.cost <= other.cost && state.rides <= other.rides && state.margin >= other.margin) list.splice(i, 1);
  }
  list.push(state);
}

export function findTours(map, job, initial = startFan(job)) {
  if (initial.done) return [initial];
  let layer = [[initial]];
  for (let n = initial.count; n < job.count; n++) {
    const next = new Map();
    for (const group of layer) {
      const first = group[0];
      for (const [id, stage] of stages.entries()) {
        if (stage.start < first.at + entry || stage.end + exit > job.end) continue;
        if (n + 1 === job.count) {
          if (((first.mask | stage.mask) & job.parts) !== job.parts) continue;
          if (job.must && !((first.visited | venueBit(stage.venue)) & venueBit(job.must))) continue;
        }
        for (const state of group) {
          const links = choices(map, job, state, id, true).list;
          for (const link of links) {
            const item = take(state, job, id, link);
            const key = [id, item.visited, item.mask].join('/');
            if (!next.has(key)) next.set(key, []);
            retain(next.get(key), item);
          }
        }
      }
    }
    layer = next.values();
  }
  const leaders = new Map();
  for (const group of layer) for (const state of group) {
    for (const link of choices(map, job, state, null, true).list) {
      const tour = take(state, job, null, link);
      for (const key of criteria) {
        if (!leaders.has(key) || compareFan(tour, leaders.get(key), key) < 0) leaders.set(key, tour);
      }
    }
  }
  return [...new Set(leaders.values())];
}
